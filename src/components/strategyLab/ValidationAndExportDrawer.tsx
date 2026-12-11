import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  History,
  Info,
  PackageCheck,
  RotateCcw,
  Save,
  ShieldAlert,
} from 'lucide-react';
import {
  QuantLabExportPackage,
  StrategyLabProject,
  ValidationReport,
} from '../../strategyLab/types';

interface ValidationAndExportDrawerProps {
  project: StrategyLabProject;
  report: ValidationReport;
  exportPackage: QuantLabExportPackage | null;
  busy: boolean;
  onSaveVersion: (label: string) => Promise<void>;
  onRestoreVersion: (versionId: string) => Promise<void>;
  onPrepareQuantLabExport: () => Promise<void>;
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

  const handleDownloadPackage = () => {
    const pkg = exportPackage ?? project.lastExportedPackage;
    if (!pkg) return;
    const blob = new Blob([JSON.stringify(pkg, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-quant-lab-export.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const activePkg = exportPackage ?? project.lastExportedPackage ?? null;

  return (
    <div className="space-y-6">
      {/* 5-Layer Validation Report */}
      <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#241638]">
          <div>
            <h2 className="font-display text-base font-semibold text-white">
              5-Layer Validation &amp; Verification Status
            </h2>
            <p className="text-xs text-white/60">
              Separates specification, graph logic, static MQL5 syntax, compiler connectivity, and Quant Lab execution.
            </p>
          </div>
          <span className="text-xs font-mono text-[#55D8F2]">Hash: {report.specHash}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Layer 1: Specification */}
          <div className="rounded-xl bg-[#0B0814] border border-[#2D1F4B] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-white/60">Layer 1 · Specification</span>
              {report.specification.valid ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#35D6A0]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Valid
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Invalid
                </span>
              )}
            </div>
            <p className="text-xs text-white/75">
              JSON Schema 2020-12 structural verification.
            </p>
            {report.specification.issues.map((i) => (
              <p key={i.id} className="text-[11px] text-rose-300 font-mono">
                {i.message}
              </p>
            ))}
          </div>

          {/* Layer 2: Logical Consistency */}
          <div className="rounded-xl bg-[#0B0814] border border-[#2D1F4B] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-white/60">Layer 2 · Logical Graph</span>
              {report.logical.valid ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#35D6A0]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Consistent
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Errors
                </span>
              )}
            </div>
            {report.logical.issues.length === 0 ? (
              <p className="text-xs text-white/75">No missing entries, cycles, or broken node refs.</p>
            ) : (
              <ul className="space-y-1 max-h-28 overflow-y-auto">
                {report.logical.issues.map((i) => (
                  <li
                    key={i.id}
                    className={`text-[11px] ${
                      i.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
                    }`}
                  >
                    [{i.code}] {i.message}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Layer 3: Static Code */}
          <div className="rounded-xl bg-[#0B0814] border border-[#2D1F4B] p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-white/60">Layer 3 · Static MQL5</span>
              {report.staticCode.valid ? (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-[#35D6A0]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" /> Syntax OK
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-400">
                  <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" /> Issues
                </span>
              )}
            </div>
            <div className="text-[11px] font-mono text-[#55D8F2]">
              Spec-Source Sync: {report.staticCode.specSourceInSync ? 'In Sync' : 'Drift Detected'}
            </div>
            {report.staticCode.issues.map((i) => (
              <p
                key={i.id}
                className={`text-[11px] ${
                  i.severity === 'error' ? 'text-rose-300' : 'text-amber-300'
                }`}
              >
                {i.message}
              </p>
            ))}
          </div>

          {/* Layer 4: MetaEditor Compiler */}
          <div className="rounded-xl bg-[#0B0814] border border-amber-500/35 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-white/60">Layer 4 · MetaEditor Compiler</span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-amber-300">
                <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" /> Not Connected
              </span>
            </div>
            <p className="text-xs text-amber-200/85 leading-relaxed">{report.compiler.message}</p>
          </div>

          {/* Layer 5: Runtime Simulation */}
          <div className="rounded-xl bg-[#0B0814] border border-[#55D8F2]/35 p-4 space-y-2 md:col-span-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-mono text-white/60">Layer 5 · Runtime Simulation</span>
              <span className="inline-flex items-center gap-1 text-xs font-mono text-[#55D8F2]">
                <Info className="w-3.5 h-3.5" aria-hidden="true" /> Deferred to Quant Lab
              </span>
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              {report.runtimeSimulation.message}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Version History */}
        <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#241638]">
            <div className="flex items-center gap-2">
              <History className="w-4 h-4 text-[#AD78FF]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Project Versions (Current v{project.currentVersionNumber})
              </h2>
            </div>
          </div>

          <form onSubmit={handleSave} className="flex items-center gap-2">
            <label className="flex-1">
              <span className="sr-only">Version snapshot label</span>
              <input
                type="text"
                value={versionLabel}
                onChange={(e) => setVersionLabel(e.target.value)}
                placeholder="Snapshot label (e.g. Added RSI confirmation)"
                className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white"
              />
            </label>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] disabled:opacity-45"
            >
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Save Version</span>
            </button>
          </form>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {project.versions.map((ver) => (
              <div
                key={ver.versionId}
                className="rounded-lg bg-[#0B0814] border border-[#2D1F4B] p-3 flex items-center justify-between gap-3"
              >
                <div>
                  <div className="text-xs font-medium text-white">
                    <span className="font-mono text-[#55D8F2] mr-2">v{ver.versionNumber}</span>
                    {ver.label}
                  </div>
                  <div className="text-[11px] font-mono text-white/45 mt-0.5">
                    {new Date(ver.createdAt).toLocaleString()}
                  </div>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onRestoreVersion(ver.versionId)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
                >
                  <RotateCcw className="w-3 h-3" aria-hidden="true" />
                  <span>Restore</span>
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Quant Lab Integration Contract Export */}
        <section className="rounded-xl bg-[#130E22] border border-[#2D1F4B] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-[#241638]">
            <div className="flex items-center gap-2">
              <PackageCheck className="w-4 h-4 text-[#35D6A0]" aria-hidden="true" />
              <h2 className="font-display text-sm font-semibold text-white">
                Quant Lab Integration Contract
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={onPrepareQuantLabExport}
                className="px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] disabled:opacity-45"
              >
                Generate Export Package
              </button>
              {activePkg && (
                <button
                  type="button"
                  onClick={handleDownloadPackage}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium text-[#55D8F2] bg-[#1B1330] border border-[#55D8F2]/40 hover:bg-[#241842]"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>JSON</span>
                </button>
              )}
            </div>
          </div>

          {!activePkg ? (
            <p className="text-xs text-white/65 leading-relaxed">
              Generate a structured <code>QuantLabExportPackage</code> containing the validated Strategy Specification, indicators, entry/exit logic, parameter ranges, and MQL5 reference for handoff to MEVO Quant Lab.
            </p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2 text-xs font-mono bg-[#0B0814] border border-[#2D1F4B] p-3 rounded-lg">
                <span className="text-white/50">Target Application</span>
                <span className="text-[#55D8F2]">{activePkg.targetApplication}</span>
                <span className="text-white/50">Transport State</span>
                <span className="text-[#35D6A0]">{activePkg.transportState}</span>
                <span className="text-white/50">Spec Hash</span>
                <span className="text-white">{activePkg.sourceCodeReference.specHash}</span>
                <span className="text-white/50">MQL5 Size</span>
                <span className="text-white">{activePkg.sourceCodeReference.mql5ByteLength} bytes</span>
              </div>
              <pre className="text-[11px] font-mono text-white/75 bg-[#0B0814] border border-[#2D1F4B] rounded-lg p-3 max-h-40 overflow-auto">
                {JSON.stringify(activePkg, null, 2)}
              </pre>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
