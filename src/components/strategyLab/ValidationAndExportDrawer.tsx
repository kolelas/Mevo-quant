import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  History,
  Info,
  PackageCheck,
  RotateCcw,
  Save,
  ShieldAlert,
  X,
} from 'lucide-react';
import {
  QuantLabExportPackage,
  StrategyLabProject,
  ValidationReport,
} from '../../strategyLab/types';
import { MetaEditorCompilerPanel } from './MetaEditorCompilerPanel';

interface ValidationAndExportDrawerProps {
  project: StrategyLabProject;
  report: ValidationReport;
  exportPackage: QuantLabExportPackage | null;
  busy: boolean;
  onSaveVersion: (label: string) => Promise<void>;
  onRestoreVersion: (versionId: string) => Promise<void>;
  onPrepareQuantLabExport: () => Promise<void>;
}

function HelpTip({ label, children }: { label: string; children: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-flex shrink-0">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        title={label}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-[#DDE3EA] bg-white text-[#697789] transition-colors hover:border-[#7357C8] hover:text-[#7357C8] focus:outline-none focus:ring-2 focus:ring-[#7357C8]/30"
      >
        <Info className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      {open && (
        <div
          role="tooltip"
          className="absolute right-0 top-full z-50 mt-2 w-60 rounded-lg border border-[#DDE3EA] bg-white p-3 text-[11px] leading-relaxed text-[#344253] shadow-2xl"
        >
          <div className="mb-1 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wide text-[#7357C8]">
            <span>{label}</span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close help"
              className="rounded p-0.5 text-[#8793A1] hover:text-[#1B2634]"
            >
              <X className="h-3 w-3" aria-hidden="true" />
            </button>
          </div>
          {children}
        </div>
      )}
    </span>
  );
}

function StatusRow({
  title,
  status,
  tone,
  help,
}: {
  title: string;
  status: string;
  tone: 'success' | 'warning' | 'error' | 'neutral';
  help: string;
}) {
  const toneClass = {
    success: 'border-emerald-500/25 bg-emerald-500/10 text-[#35D6A0]',
    warning: 'border-amber-500/25 bg-amber-500/10 text-amber-300',
    error: 'border-rose-500/25 bg-rose-500/10 text-rose-300',
    neutral: 'border-[#DDE3EA] bg-white text-[#697789]',
  }[tone];

  const Icon =
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'error'
          ? ShieldAlert
          : Info;

  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2.5">
      <Icon
        className={`h-4 w-4 shrink-0 ${
          tone === 'success'
            ? 'text-[#35D6A0]'
            : tone === 'warning'
              ? 'text-amber-300'
              : tone === 'error'
                ? 'text-rose-300'
                : 'text-[#7357C8]'
        }`}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1 text-xs font-medium text-[#344253]">{title}</span>
      <span className={`rounded-md border px-2 py-1 text-[10px] font-medium ${toneClass}`}>
        {status}
      </span>
      <HelpTip label={`About ${title}`}>{help}</HelpTip>
    </div>
  );
}

function downloadTextFile(filename: string, content: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function ValidationAndExportDrawer({
  project,
  report,
  exportPackage,
  busy,
  onSaveVersion,
  onRestoreVersion,
  onPrepareQuantLabExport,
}: ValidationAndExportDrawerProps) {
  const [versionLabel, setVersionLabel] = useState('');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveVersion(versionLabel.trim() || `Snapshot v${project.currentVersionNumber + 1}`);
    setVersionLabel('');
  };

  const activePkg = exportPackage ?? project.lastExportedPackage ?? null;
  const mql5File =
    project.files.find((file) => file.language === 'mql5') ??
    project.files.find((file) => file.path.toLowerCase().endsWith('.mq5'));

  const issueGroups = [
    { title: 'Specification', issues: report.specification.issues },
    { title: 'Logical graph', issues: report.logical.issues },
    { title: 'Static MQL5', issues: report.staticCode.issues },
  ];
  const issueCount = issueGroups.reduce((count, group) => count + group.issues.length, 0);
  const validationReady =
    report.specification.valid && report.logical.valid && report.staticCode.valid;

  const handleDownloadPackage = () => {
    if (!activePkg) return;
    const filename = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-quant-lab-export.json`;
    downloadTextFile(filename, JSON.stringify(activePkg, null, 2), 'application/json');
  };

  const handleDownloadMql5 = () => {
    if (!mql5File) return;
    const filename = mql5File.path.split('/').pop() || `${project.name}.mq5`;
    downloadTextFile(filename, mql5File.content, 'text/plain;charset=utf-8');
  };

  return (
    <div className="space-y-4">
      {/* Validation summary */}
      <section className="rounded-xl border border-[#DDE3EA] bg-white p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-[#7357C8]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#1B2634]">Validation</h2>
          </div>
          <span
            className={`rounded-md border px-2 py-1 text-[10px] font-semibold ${
              validationReady
                ? 'border-emerald-500/30 bg-emerald-500/10 text-[#35D6A0]'
                : 'border-rose-500/30 bg-rose-500/10 text-rose-300'
            }`}
          >
            {validationReady ? 'Ready' : `${issueCount} issue${issueCount === 1 ? '' : 's'}`}
          </span>
        </div>

        <div className="space-y-2">
          <StatusRow
            title="Specification"
            status={report.specification.valid ? 'Valid' : 'Issues'}
            tone={report.specification.valid ? 'success' : 'error'}
            help="Checks the Strategy Specification against the project's structural schema and required fields."
          />
          <StatusRow
            title="Logical graph"
            status={report.logical.valid ? 'Consistent' : 'Issues'}
            tone={report.logical.valid ? 'success' : 'error'}
            help="Checks graph connections, entry and exit logic, missing references, and logical consistency."
          />
          <StatusRow
            title="Static MQL5"
            status={
              !report.staticCode.valid
                ? 'Issues'
                : report.staticCode.specSourceInSync
                  ? 'Synced'
                  : 'Drift'
            }
            tone={
              !report.staticCode.valid
                ? 'error'
                : report.staticCode.specSourceInSync
                  ? 'success'
                  : 'warning'
            }
            help={`Checks generated source and specification synchronisation. Source state: ${report.staticCode.specSourceInSync ? 'in sync' : 'drift detected'}.`}
          />
          <StatusRow
            title="Runtime simulation"
            status="Quant Lab"
            tone="neutral"
            help="Runtime and historical simulation are performed by MEVO Quant Lab after the project is exported. This status does not claim a backtest has run."
          />
        </div>

        {issueCount > 0 && (
          <details className="mt-3 rounded-lg border border-rose-500/25 bg-rose-950/20">
            <summary className="cursor-pointer list-none px-3 py-2 text-xs font-medium text-rose-200">
              View {issueCount} validation issue{issueCount === 1 ? '' : 's'}
            </summary>
            <div className="space-y-3 border-t border-rose-500/20 px-3 py-3">
              {issueGroups
                .filter((group) => group.issues.length > 0)
                .map((group) => (
                  <div key={group.title} className="space-y-1.5">
                    <h3 className="text-[10px] font-semibold uppercase tracking-wide text-[#697789]">
                      {group.title}
                    </h3>
                    {group.issues.map((issue) => (
                      <p
                        key={issue.id}
                        className={`text-[11px] leading-relaxed ${
                          issue.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {issue.message}
                      </p>
                    ))}
                  </div>
                ))}
            </div>
          </details>
        )}
        <div className="mt-3 flex items-center justify-between text-[10px] font-mono text-[#96A1AF]">
          <span>Checked {new Date(report.checkedAt).toLocaleTimeString()}</span>
          <span title={report.specHash}>Spec {report.specHash.slice(0, 10) || '—'}</span>
        </div>
      </section>

      <MetaEditorCompilerPanel project={project} />

      {/* Version history */}
      <section className="rounded-xl border border-[#DDE3EA] bg-white p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <History className="h-4 w-4 text-[#7357C8]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#1B2634]">Versions</h2>
            <span className="text-[10px] font-mono text-[#8793A1]">v{project.currentVersionNumber}</span>
          </div>
          <HelpTip label="About project versions">
            Save a named snapshot before making a major change. Restore loads that saved project version into the workspace.
          </HelpTip>
        </div>

        <form onSubmit={handleSave} className="flex items-center gap-2">
          <label className="min-w-0 flex-1">
            <span className="sr-only">Version snapshot label</span>
            <input
              type="text"
              value={versionLabel}
              onChange={(e) => setVersionLabel(e.target.value)}
              placeholder="Version label (optional)"
              className="w-full rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2.5 text-xs text-[#1B2634] placeholder:text-[#96A1AF] focus:border-[#7357C8] focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={busy}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-[#7357C8]/40 bg-[#7357C8] px-3 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#9A6AF0] disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save
          </button>
        </form>

        <div className="mt-3 max-h-48 space-y-2 overflow-y-auto pr-1">
          {project.versions.length === 0 ? (
            <p className="rounded-lg border border-dashed border-[#DDE3EA] px-3 py-4 text-center text-[11px] text-[#8793A1]">
              No saved versions
            </p>
          ) : (
            project.versions.map((version) => (
              <div
                key={version.versionId}
                className="flex items-center gap-2 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate text-xs font-medium text-[#344253]">
                    <span className="mr-1.5 font-mono text-[#7357C8]">v{version.versionNumber}</span>
                    {version.label}
                  </div>
                  <div className="mt-0.5 text-[10px] text-[#8793A1]">
                    {new Date(version.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onRestoreVersion(version.versionId)}
                  title={`Restore version ${version.versionNumber}`}
                  aria-label={`Restore version ${version.versionNumber}`}
                  className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#DDE3EA] bg-white text-[#697789] transition-colors hover:border-[#7357C8] hover:text-[#1B2634] disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Quant Lab export */}
      <section className="rounded-xl border border-[#DDE3EA] bg-white p-3.5">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <PackageCheck className="h-4 w-4 text-[#35D6A0]" aria-hidden="true" />
            <h2 className="text-sm font-semibold text-[#1B2634]">Export to Quant Lab</h2>
          </div>
          <HelpTip label="About Quant Lab export">
            Creates a structured handoff package with the validated specification, strategy rules, indicator definitions, parameters, and MQL5 source reference for MEVO Quant Lab.
          </HelpTip>
        </div>

        <button
          type="button"
          disabled={busy || !validationReady}
          title={validationReady ? 'Prepare a versioned offline Quant Lab package' : 'Resolve validation errors before exporting'}
          onClick={() => void onPrepareQuantLabExport()}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-[#7357C8]/40 bg-gradient-to-r from-[#7357C8] to-[#5F46AC] px-3 py-2.5 text-xs font-semibold text-white shadow-md shadow-[#7357C8]/10 transition-all hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-45"
        >
          <PackageCheck className="h-4 w-4" aria-hidden="true" />
          {validationReady ? 'Generate Export Package' : 'Resolve Validation Issues'}
        </button>

        <div className="mt-2 grid grid-cols-2 gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!activePkg}
              onClick={handleDownloadPackage}
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#D9D0EF] bg-[#F1EDFA] px-2 py-2.5 text-[11px] font-semibold text-[#7357C8] transition-colors hover:bg-[#E8E1F6] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              JSON
            </button>
            <HelpTip label="Download JSON">
              Downloads the generated Quant Lab handoff package as a JSON file.
            </HelpTip>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!mql5File}
              onClick={handleDownloadMql5}
              className="inline-flex min-w-0 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#DDE3EA] bg-white px-2 py-2.5 text-[11px] font-semibold text-[#344253] transition-colors hover:border-[#7357C8] hover:text-[#1B2634] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <FileCode2 className="h-3.5 w-3.5" aria-hidden="true" />
              MQL5
            </button>
            <HelpTip label="Download MQL5 source">
              Downloads the project's current MQL5 source file from the code workspace.
            </HelpTip>
          </div>
        </div>

        {activePkg && (
          <div className="mt-3 rounded-lg border border-emerald-500/20 bg-emerald-500/5 p-3">
            <div className="mb-2 flex items-center gap-2 text-xs font-semibold text-[#35D6A0]">
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              Export package ready
            </div>
            <div className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 text-[10px]">
              <span className="text-[#8793A1]">Target</span>
              <span className="truncate text-[#344253]">{activePkg.targetApplication}</span>
              <span className="text-[#8793A1]">Transport</span>
              <span className="truncate text-[#344253]">{activePkg.transportState}</span>
              <span className="text-[#8793A1]">Source size</span>
              <span className="text-[#344253]">
                {activePkg.sourceCodeReference.mql5ByteLength.toLocaleString()} bytes
              </span>
            </div>
            <div className="mt-2 truncate border-t border-emerald-500/15 pt-2 font-mono text-[9px] text-[#96A1AF]" title={activePkg.sourceCodeReference.specHash}>
              Hash: {activePkg.sourceCodeReference.specHash}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
