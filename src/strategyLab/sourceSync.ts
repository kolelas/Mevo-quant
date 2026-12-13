import { computeSpecHash } from './schema';
import { SourceFileRecord, StrategySpecification } from './types';

export interface Mql5SourceDiffSummary {
  hasChanges: boolean;
  changedLines: number;
  addedLines: number;
  removedLines: number;
}

export type Mql5SourceStatus = 'SYNCED' | 'MANUAL_EDITS' | 'OUT_OF_SYNC' | 'NOT_GENERATED';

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
    files.find((file) => file.language === 'mql5' && /\.mq5$/i.test(file.path)) ??
    files.find((file) => file.language === 'mql5') ??
    files.find((file) => /\.mq5$/i.test(file.path))
  );
}

export function getMql5SourceStatus(
  spec: StrategySpecification,
  files: SourceFileRecord[]
): Mql5SourceStatus {
  const source = getPrimaryMql5File(files);
  if (!source) return 'NOT_GENERATED';
  if (source.manualOverride) return 'MANUAL_EDITS';
  return isMql5SourceInSync(spec, files) ? 'SYNCED' : 'OUT_OF_SYNC';
}

export function summarizeMql5SourceChange(
  currentContent: string,
  generatedContent: string
): Mql5SourceDiffSummary {
  if (currentContent === generatedContent) {
    return { hasChanges: false, changedLines: 0, addedLines: 0, removedLines: 0 };
  }

  const currentLines = currentContent.split(/\r?\n/);
  const generatedLines = generatedContent.split(/\r?\n/);
  let prefix = 0;
  while (
    prefix < currentLines.length &&
    prefix < generatedLines.length &&
    currentLines[prefix] === generatedLines[prefix]
  ) {
    prefix += 1;
  }

  let suffix = 0;
  while (
    suffix < currentLines.length - prefix &&
    suffix < generatedLines.length - prefix &&
    currentLines[currentLines.length - 1 - suffix] === generatedLines[generatedLines.length - 1 - suffix]
  ) {
    suffix += 1;
  }

  const currentMiddle = currentLines.length - prefix - suffix;
  const generatedMiddle = generatedLines.length - prefix - suffix;
  const changedLines = Math.min(currentMiddle, generatedMiddle);
  const addedLines = Math.max(0, generatedMiddle - currentMiddle);
  const removedLines = Math.max(0, currentMiddle - generatedMiddle);

  return { hasChanges: true, changedLines, addedLines, removedLines };
}

export function hasManualMql5Override(files: SourceFileRecord[]): boolean {
  return files.some(
    (file) =>
      (file.language === 'mql5' || /\.mq5$/i.test(file.path)) &&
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
    target && (target.language === 'mql5' || /\.mq5$/i.test(target.path))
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
