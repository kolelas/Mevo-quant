import { computeSpecHash } from './schema';
import { SourceFileRecord, StrategySpecification } from './types';

export interface Mql5SourceSyncResult {
  spec: StrategySpecification;
  files: SourceFileRecord[];
  sourceUpdated: boolean;
  manualOverrideProtected: boolean;
}

export function getPrimaryMql5File(
  files: SourceFileRecord[]
): SourceFileRecord | undefined {
  return (
    files.find((file) => file.language === 'mql5' && /\\.mq5$/i.test(file.path)) ??
    files.find((file) => file.language === 'mql5') ??
    files.find((file) => /\\.mq5$/i.test(file.path))
  );
}

export function hasManualMql5Override(files: SourceFileRecord[]): boolean {
  return files.some(
    (file) =>
      (file.language === 'mql5' || /\\.mq5$/i.test(file.path)) &&
      Boolean(file.manualOverride)
  );
}

export function isMql5SourceInSync(
  spec: StrategySpecification,
  files: SourceFileRecord[]
): boolean {
  const source = getPrimaryMql5File(files);
  if (!source || source.manualOverride) return false;

  const expectedHash = computeSpecHash(spec);
  return (
    Boolean(spec.sourceAssociations.lastSyncedSpecHash) &&
    spec.sourceAssociations.lastSyncedSpecHash === expectedHash &&
    spec.sourceAssociations.syncState !== 'DRIFT_DETECTED' &&
    spec.sourceAssociations.syncState !== 'UNGENERATED'
  );
}

export function markMql5SourceManualEdit(
  spec: StrategySpecification,
  files: SourceFileRecord[],
  path: string,
  content: string,
  updatedAt = new Date().toISOString()
): { spec: StrategySpecification; files: SourceFileRecord[] } {
  const target = files.find((file) => file.path === path);
  const isMql5 = Boolean(
    target && (target.language === 'mql5' || /\\.mq5$/i.test(target.path))
  );

  return {
    spec: isMql5
      ? {
          ...spec,
          sourceAssociations: {
            ...spec.sourceAssociations,
            syncState: 'DRIFT_DETECTED',
          },
        }
      : spec,
    files: files.map((file) =>
      file.path === path
        ? {
            ...file,
            content,
            manualOverride: isMql5 ? true : file.manualOverride,
            updatedAt,
          }
        : file
    ),
  };
}

export function syncGeneratedMql5Source(
  spec: StrategySpecification,
  files: SourceFileRecord[],
  content: string,
  updatedAt = new Date().toISOString(),
  forceManualOverride = false
): Mql5SourceSyncResult {
  const source = getPrimaryMql5File(files);

  if (!source) {
    return {
      spec: {
        ...spec,
        sourceAssociations: {
          ...spec.sourceAssociations,
          syncState: 'UNGENERATED',
        },
      },
      files,
      sourceUpdated: false,
      manualOverrideProtected: false,
    };
  }

  if (source.manualOverride && !forceManualOverride) {
    return {
      spec: {
        ...spec,
        sourceAssociations: {
          ...spec.sourceAssociations,
          syncState: 'DRIFT_DETECTED',
        },
      },
      files,
      sourceUpdated: false,
      manualOverrideProtected: true,
    };
  }

  const specHash = computeSpecHash(spec);
  return {
    spec: {
      ...spec,
      sourceAssociations: {
        ...spec.sourceAssociations,
        lastSyncedSpecHash: specHash,
        syncState: 'IN_SYNC',
        lastSyncedAt: updatedAt,
      },
    },
    files: files.map((file) =>
      file.path === source.path
        ? {
            ...file,
            content,
            manualOverride: false,
            updatedAt,
          }
        : file
    ),
    sourceUpdated: true,
    manualOverrideProtected: false,
  };
}
