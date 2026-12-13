import { computeSpecHash, validateSpecAgainstSchema } from './schema';
import { QuantLabExportPackage, StrategyLabProject } from './types';

export function buildQuantLabExportPackage(project: StrategyLabProject): QuantLabExportPackage {
  const entryFile =
    project.files.find((f) => f.path === project.spec.sourceAssociations.entryFilePath) ?? project.files[0];
  const specHash = computeSpecHash(project.spec);

  return {
    packageVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    sourceApplication: 'MEVO Strategy Lab',
    targetApplication: 'MEVO Quant Lab',
    transportState: 'fixture-validated-awaiting-quant-lab-repo',
    projectId: project.id,
    projectVersionNumber: project.currentVersionNumber,
    projectName: project.name,
    projectType: project.projectType,
    targetPlatform: project.spec.targetPlatform,
    languageTarget: project.spec.languageTarget,
    strategySpecification: project.spec,
    indicators: project.spec.indicators,
    entryAndExitLogic: {
      buyEntryRules: project.spec.buyEntryRules,
      sellEntryRules: project.spec.sellEntryRules,
      confirmationRules: project.spec.confirmationRules,
      exitRules: project.spec.exitRules,
    },
    parameterDefinitions: project.spec.inputParameters,
    sourceCodeReference: {
      entryFilePath: entryFile?.path ?? 'src/Main.mq5',
      specHash,
      mql5ByteLength: Buffer.byteLength ? Buffer.byteLength(entryFile?.content ?? '', 'utf8') : (entryFile?.content ?? '').length,
    },
    platformRequirements: [
      'MetaTrader 5 build >= 3800 for MQL5 compilation',
      `Primary Timeframe: ${project.spec.primaryTimeframe}`,
      `Symbols: ${project.spec.symbols.join(', ')}`,
      `Execution Constraints: barCloseOnly=${project.spec.executionConstraints.barCloseOnly}, volumeStep=${project.spec.executionConstraints.checkVolumeStep}, stopsLevel=${project.spec.executionConstraints.checkStopsLevel}`,
    ],
  };
}

function stablePackageValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(stablePackageValue);
  if (typeof value !== 'object' || value === null) return value;
  return Object.fromEntries(
    Object.keys(value as Record<string, unknown>)
      .sort()
      .map((key) => [key, stablePackageValue((value as Record<string, unknown>)[key])])
  );
}

function packageValuesMatch(left: unknown, right: unknown): boolean {
  return JSON.stringify(stablePackageValue(left)) === JSON.stringify(stablePackageValue(right));
}

export function validateQuantLabPackage(pkg: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (typeof pkg !== 'object' || pkg === null) {
    return { valid: false, errors: ['Export package must be an object.'] };
  }
  const p = pkg as Partial<QuantLabExportPackage>;

  if (p.packageVersion !== '1.0.0') errors.push('Unsupported packageVersion.');
  if (p.sourceApplication !== 'MEVO Strategy Lab') errors.push('Invalid sourceApplication.');
  if (p.targetApplication !== 'MEVO Quant Lab') errors.push('Invalid targetApplication.');
  if (!p.projectId) errors.push('Missing projectId.');
  if (!p.sourceCodeReference?.entryFilePath || !p.sourceCodeReference?.specHash) {
    errors.push('Missing sourceCodeReference metadata.');
  }

  const specCheck = validateSpecAgainstSchema(p.strategySpecification);
  if (!specCheck.valid) {
    errors.push(...specCheck.errors.map((e) => `Specification invalid (${e.path}): ${e.message}`));
  } else if (p.strategySpecification) {
    const spec = p.strategySpecification;

    if (p.projectType !== spec.projectType) {
      errors.push('projectType does not match the embedded strategy specification.');
    }
    if (p.projectName !== spec.name) {
      errors.push('projectName does not match the embedded strategy specification name.');
    }
    if (p.targetPlatform !== spec.targetPlatform) {
      errors.push('targetPlatform does not match the embedded strategy specification.');
    }
    if (p.languageTarget !== spec.languageTarget) {
      errors.push('languageTarget does not match the embedded strategy specification.');
    }
    if (!packageValuesMatch(p.indicators, spec.indicators)) {
      errors.push('Exported indicators do not match the embedded strategy specification.');
    }
    if (!packageValuesMatch(p.parameterDefinitions, spec.inputParameters)) {
      errors.push('Exported parameter definitions do not match the embedded strategy specification.');
    }
    if (!packageValuesMatch(p.entryAndExitLogic, {
      buyEntryRules: spec.buyEntryRules,
      sellEntryRules: spec.sellEntryRules,
      confirmationRules: spec.confirmationRules,
      exitRules: spec.exitRules,
    })) {
      errors.push('Exported entry/exit logic does not match the embedded strategy specification.');
    }
    if (p.sourceCodeReference?.specHash !== computeSpecHash(spec)) {
      errors.push('Source specification hash does not match the embedded strategy specification.');
    }
    if (p.sourceCodeReference?.entryFilePath !== spec.sourceAssociations.entryFilePath) {
      errors.push('Source entry file path does not match the specification source association.');
    }
  }

  if (!Number.isSafeInteger(p.projectVersionNumber) || (p.projectVersionNumber ?? 0) < 1) {
    errors.push('projectVersionNumber must be a positive safe integer.');
  }
  if (
    typeof p.exportedAt !== 'string' ||
    !Number.isFinite(Date.parse(p.exportedAt))
  ) {
    errors.push('exportedAt must be a valid date-time string.');
  }
  if (
    !Number.isSafeInteger(p.sourceCodeReference?.mql5ByteLength) ||
    (p.sourceCodeReference?.mql5ByteLength ?? -1) < 0
  ) {
    errors.push('sourceCodeReference.mql5ByteLength must be a non-negative safe integer.');
  }
  if (!Array.isArray(p.platformRequirements) || p.platformRequirements.some((item) => typeof item !== 'string')) {
    errors.push('platformRequirements must be an array of strings.');
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
