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
  }

  return {
    valid: errors.length === 0,
    errors,
  };
}
