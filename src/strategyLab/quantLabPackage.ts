import { computeSpecHash, validateSpecAgainstSchema } from './schema';
import {
  QuantLabExportPackage,
  QuantLabValidationMetadata,
  StrategyLabProject,
} from './types';

export interface QuantLabPackageBuildOptions {
  handoffId: string;
  projectVersionId: string;
  projectContentHash: string;
  sourceSha256: string;
  validationMetadata: QuantLabValidationMetadata;
  integrityStatus: 'server-verified';
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

export function buildQuantLabExportPackage(
  project: StrategyLabProject,
  options?: QuantLabPackageBuildOptions
): QuantLabExportPackage {
  const entryFile =
    project.files.find((f) => f.path === project.spec.sourceAssociations.entryFilePath) ?? project.files[0];
  const specHash = computeSpecHash(project.spec);
  const latestSnapshot = project.versions.find(
    (version) => version.versionNumber === project.currentVersionNumber
  );
  const metadata: QuantLabValidationMetadata = options?.validationMetadata ?? {
    status: 'client_precheck_only',
    checkedAt: new Date().toISOString(),
    specificationValid: true,
    logicalValid: true,
    staticCodeValid: true,
    warningCount: 0,
    compilerStatus: 'not_executed',
    runtimeSimulationStatus: 'deferred_to_quant_lab',
  };

  return {
    packageVersion: '1.0.0',
    exportedAt: new Date().toISOString(),
    sourceApplication: 'MEVO Strategy Lab',
    targetApplication: 'MEVO Quant Lab',
    transportState: 'fixture-validated-awaiting-quant-lab-repo',
    integrityStatus: options?.integrityStatus ?? 'local-preview',
    handoffId: options?.handoffId ?? `local-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    projectId: project.id,
    projectVersionId: options?.projectVersionId ?? latestSnapshot?.versionId ?? `${project.id}-v${project.currentVersionNumber}`,
    projectVersionNumber: project.currentVersionNumber,
    projectContentHash: options?.projectContentHash ?? `local-preview-${specHash}`,
    projectName: project.name,
    projectType: project.projectType,
    targetPlatform: project.spec.targetPlatform,
    languageTarget: project.spec.languageTarget,
    strategySpecification: clone(project.spec),
    indicators: clone(project.spec.indicators),
    entryAndExitLogic: clone({
      buyEntryRules: project.spec.buyEntryRules,
      sellEntryRules: project.spec.sellEntryRules,
      confirmationRules: project.spec.confirmationRules,
      exitRules: project.spec.exitRules,
    }),
    parameterDefinitions: clone(project.spec.inputParameters),
    sourceFiles: clone(project.files),
    validationMetadata: clone(metadata),
    sourceCodeReference: {
      entryFilePath: entryFile?.path ?? 'src/Main.mq5',
      specHash,
      sourceSha256: options?.sourceSha256 ?? 'local-preview-unverified',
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
  if (typeof pkg !== 'object' || pkg === null) return { valid: false, errors: ['Export package must be an object.'] };
  const p = pkg as Partial<QuantLabExportPackage>;

  if (p.packageVersion !== '1.0.0') errors.push('Unsupported packageVersion.');
  if (p.sourceApplication !== 'MEVO Strategy Lab') errors.push('Invalid sourceApplication.');
  if (p.targetApplication !== 'MEVO Quant Lab') errors.push('Invalid targetApplication.');
  if (typeof p.projectId !== 'string' || !p.projectId) errors.push('Missing projectId.');
  if (typeof p.handoffId !== 'string' || !p.handoffId) errors.push('Missing handoffId.');
  if (typeof p.projectVersionId !== 'string' || !p.projectVersionId) errors.push('Missing projectVersionId.');
  if (p.integrityStatus !== 'server-verified' && p.integrityStatus !== 'local-preview') errors.push('Invalid integrityStatus.');
  if (typeof p.projectContentHash !== 'string' || !p.projectContentHash) {
    errors.push('Missing projectContentHash.');
  } else if (p.integrityStatus === 'server-verified' && !/^[a-f0-9]{64}$/i.test(p.projectContentHash)) {
    errors.push('Server-verified projectContentHash must be a SHA-256 hex digest.');
  }
  if (!p.sourceCodeReference?.entryFilePath || !p.sourceCodeReference?.specHash) errors.push('Missing sourceCodeReference metadata.');
  if (typeof p.sourceCodeReference?.sourceSha256 !== 'string' || !p.sourceCodeReference.sourceSha256) {
    errors.push('Missing sourceCodeReference.sourceSha256.');
  } else if (p.integrityStatus === 'server-verified' && !/^[a-f0-9]{64}$/i.test(p.sourceCodeReference.sourceSha256)) {
    errors.push('Server-verified sourceSha256 must be a SHA-256 hex digest.');
  }
  if (!Array.isArray(p.sourceFiles)) errors.push('sourceFiles must contain the immutable source-file snapshot.');
  if (!p.validationMetadata || !['passed', 'client_precheck_only'].includes(p.validationMetadata.status)) {
    errors.push('Missing or invalid validationMetadata.');
  } else if (
    p.integrityStatus === 'server-verified' &&
    (p.validationMetadata.status !== 'passed' ||
      !p.validationMetadata.specificationValid ||
      !p.validationMetadata.logicalValid ||
      !p.validationMetadata.staticCodeValid)
  ) {
    errors.push('Server-verified packages require successful server validation metadata.');
  }

  const specCheck = validateSpecAgainstSchema(p.strategySpecification);
  if (!specCheck.valid) {
    errors.push(...specCheck.errors.map((e) => `Specification invalid (${e.path}): ${e.message}`));
  } else if (p.strategySpecification) {
    const spec = p.strategySpecification;
    if (p.projectId !== spec.id) errors.push('projectId does not match the embedded strategy specification id.');
    if (p.projectType !== spec.projectType) errors.push('projectType does not match the embedded strategy specification.');
    if (p.projectName !== spec.name) errors.push('projectName does not match the embedded strategy specification name.');
    if (p.targetPlatform !== spec.targetPlatform) errors.push('targetPlatform does not match the embedded strategy specification.');
    if (p.languageTarget !== spec.languageTarget) errors.push('languageTarget does not match the embedded strategy specification.');
    if (!packageValuesMatch(p.indicators, spec.indicators)) errors.push('Exported indicators do not match the embedded strategy specification.');
    if (!packageValuesMatch(p.parameterDefinitions, spec.inputParameters)) errors.push('Exported parameter definitions do not match the embedded strategy specification.');
    if (!packageValuesMatch(p.entryAndExitLogic, {
      buyEntryRules: spec.buyEntryRules,
      sellEntryRules: spec.sellEntryRules,
      confirmationRules: spec.confirmationRules,
      exitRules: spec.exitRules,
    })) errors.push('Exported entry/exit logic does not match the embedded strategy specification.');
    if (p.sourceCodeReference?.specHash !== computeSpecHash(spec)) errors.push('Source specification hash does not match the embedded strategy specification.');
    if (p.sourceCodeReference?.entryFilePath !== spec.sourceAssociations.entryFilePath) errors.push('Source entry file path does not match the specification source association.');
  }

  const entrySource = Array.isArray(p.sourceFiles)
    ? p.sourceFiles.find((file) => file.path === p.sourceCodeReference?.entryFilePath)
    : undefined;
  if (!entrySource || typeof entrySource.content !== 'string') {
    errors.push('Entry source file is missing from the exported sourceFiles snapshot.');
  } else {
    const bytes = Buffer.byteLength ? Buffer.byteLength(entrySource.content, 'utf8') : entrySource.content.length;
    if (bytes !== p.sourceCodeReference?.mql5ByteLength) errors.push('Entry source byte length does not match the exported source file.');
  }

  if (!Number.isSafeInteger(p.projectVersionNumber) || (p.projectVersionNumber ?? 0) < 1) errors.push('projectVersionNumber must be a positive safe integer.');
  if (typeof p.exportedAt !== 'string' || !Number.isFinite(Date.parse(p.exportedAt))) errors.push('exportedAt must be a valid date-time string.');
  if (!Number.isSafeInteger(p.sourceCodeReference?.mql5ByteLength) || (p.sourceCodeReference?.mql5ByteLength ?? -1) < 0) errors.push('sourceCodeReference.mql5ByteLength must be a non-negative safe integer.');
  if (!Array.isArray(p.platformRequirements) || p.platformRequirements.some((item) => typeof item !== 'string')) errors.push('platformRequirements must be an array of strings.');

  return { valid: errors.length === 0, errors };
}
