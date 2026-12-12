import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Plug,
  ShieldCheck,
  Terminal,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { StrategyLabProject } from '../../strategyLab/types';
import {
  connectMetaEditorBridge,
  compileWithMetaEditor,
  DEFAULT_METAEDITOR_BRIDGE_URL,
  downloadCompiledEx5,
  MetaEditorBridgeHealth,
  MetaEditorCompileResult,
} from '../../strategyLab/metaEditorBridge';

type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

function compilerStatus(result: MetaEditorCompileResult) {
  if (result.status === 'success') return { label: 'Compile passed', tone: 'success' as const };
  if (result.status === 'failed') return { label: 'Compile failed', tone: 'error' as const };
  if (result.status === 'timeout') return { label: 'Timed out', tone: 'warning' as const };
  return { label: 'Result unknown', tone: 'warning' as const };
}

export function MetaEditorCompilerPanel({ project }: { project: StrategyLabProject }) {
  const sourceFile =
    project.files.find((file) => file.language === 'mql5') ??
    project.files.find((file) => file.path.toLowerCase().endsWith('.mq5'));

  const [bridgeUrl, setBridgeUrl] = useState(DEFAULT_METAEDITOR_BRIDGE_URL);
  const [pairingToken, setPairingToken] = useState('');
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const [health, setHealth] = useState<MetaEditorBridgeHealth | null>(null);
  const [connectionError, setConnectionError] = useState<string | null>(null);
  const [isCompiling, setIsCompiling] = useState(false);
  const [compileResult, setCompileResult] = useState<MetaEditorCompileResult | null>(null);

  const connect = async () => {
    setConnectionState('connecting');
    setConnectionError(null);
    setCompileResult(null);
    try {
      const result = await connectMetaEditorBridge(bridgeUrl, pairingToken);
      setHealth(result);
      setConnectionState('connected');
      if (!result.compileSupported) {
        setConnectionError(
          result.compilerFound
            ? 'MetaEditor was found, but the MQL5 Include folder was not detected. Open MT5 once and restart the bridge.'
            : 'The bridge is running, but MetaEditor was not detected. Open MT5 and restart the bridge.'
        );
      }
    } catch (error) {
      setHealth(null);
      setConnectionState('error');
      setConnectionError(error instanceof Error ? error.message : 'Could not connect to MetaEditor.');
    }
  };

  const compile = async () => {
    if (!sourceFile || !health?.compileSupported) return;
    setIsCompiling(true);
    setCompileResult(null);
    setConnectionError(null);
    try {
      const fileName = sourceFile.path.split('/').pop() || (project.name + '.mq5');
      const result = await compileWithMetaEditor(bridgeUrl, pairingToken, {
        fileName,
        source: sourceFile.content,
      });
      setCompileResult(result);
    } catch (error) {
      setConnectionError(error instanceof Error ? error.message : 'MetaEditor compilation request failed.');
    } finally {
      setIsCompiling(false);
    }
  };

  const connected = connectionState === 'connected' && Boolean(health?.bridgeReady);
  const compileReady = connected && Boolean(health?.compileSupported);
  const resultStatus = compileResult ? compilerStatus(compileResult) : null;
  const connectionBadgeClass =
    connected && health?.compileSupported
      ? 'border-[#C9E4D8] bg-[#EAF5F0] text-[#1F8968]'
      : connectionState === 'connecting'
        ? 'border-[#D9D0EF] bg-[#F1EDFA] text-[#5F46AC]'
        : 'border-amber-500/25 bg-amber-500/10 text-[#A9782D]';

  return (
    <section className="rounded-xl border border-[#DDE3EA] bg-white p-3.5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Terminal className="h-4 w-4 text-[#5F46AC]" aria-hidden="true" />
          <h2 className="text-sm font-semibold text-[#1B2634]">MetaEditor Compiler</h2>
        </div>
        <span className={'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[10px] font-semibold ' + connectionBadgeClass}>
          {connected && health?.compileSupported ? (
            <Wifi className="h-3 w-3" aria-hidden="true" />
          ) : (
            <WifiOff className="h-3 w-3" aria-hidden="true" />
          )}
          {connectionState === 'connecting'
            ? 'Connecting'
            : connectionState === 'error'
              ? 'Disconnected'
              : connected && health?.compileSupported
                ? 'Ready'
                : connected
                  ? 'Bridge connected'
                  : 'Not connected'}
        </span>
      </div>

      <p className="mb-3 text-[11px] leading-relaxed text-[#697789]">
        Compile the current MQL5 source with the MetaEditor installed on this Windows PC. Source is sent to the local bridge, not to a MEVO server.
      </p>

      <div className="space-y-2">
        <label className="block">
          <span className="mb-1 block text-[10px] font-medium text-[#697789]">Local bridge address</span>
          <input
            value={bridgeUrl}
            onChange={(event) => {
              setBridgeUrl(event.target.value);
              setConnectionState('disconnected');
              setHealth(null);
              setCompileResult(null);
            }}
            spellCheck={false}
            className="w-full rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2.5 text-xs text-[#1B2634] focus:border-[#7357C8] focus:outline-none"
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-[10px] font-medium text-[#697789]">Bridge pairing token</span>
          <input
            type="password"
            value={pairingToken}
            onChange={(event) => {
              setPairingToken(event.target.value);
              setConnectionState('disconnected');
              setHealth(null);
              setCompileResult(null);
            }}
            autoComplete="off"
            spellCheck={false}
            placeholder="Paste token from the PowerShell window"
            className="w-full rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2.5 text-xs text-[#1B2634] placeholder:text-[#96A1AF] focus:border-[#7357C8] focus:outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={connectionState === 'connecting' || !pairingToken.trim()}
            onClick={() => void connect()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DDE3EA] bg-white px-3 py-2.5 text-xs font-semibold text-[#344253] hover:border-[#7357C8] hover:text-[#1B2634] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Plug className="h-3.5 w-3.5" aria-hidden="true" />
            {connectionState === 'connecting' ? 'Connecting…' : 'Connect'}
          </button>
          <button
            type="button"
            disabled={!compileReady || !sourceFile || isCompiling}
            onClick={() => void compile()}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#7357C8]/40 bg-[#7357C8] px-3 py-2.5 text-xs font-semibold text-[#1B2634] hover:bg-[#5F46AC] disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            {isCompiling ? 'Compiling…' : 'Compile MQL5'}
          </button>
        </div>
        <a
          href="/MEVO-MQL5-Compiler-Bridge.ps1"
          download="MEVO-MQL5-Compiler-Bridge.ps1"
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#D9D0EF] bg-[#F1EDFA] px-3 py-2.5 text-xs font-semibold text-[#5F46AC] transition-colors hover:bg-[#E8E1F6]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          Download Windows Bridge
        </a>
      </div>

      <details className="mt-3 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA]">
        <summary className="cursor-pointer px-3 py-2.5 text-[11px] font-semibold text-[#344253]">
          Windows setup instructions
        </summary>
        <ol className="list-decimal space-y-1.5 border-t border-[#DDE3EA] px-7 py-3 text-[10px] leading-relaxed text-[#697789]">
          <li>On the Windows PC with MT5 installed, open MT5 once.</li>
          <li>Download the bridge script and run it in PowerShell. Keep that window open.</li>
          <li>Copy the pairing token printed in the PowerShell window into the token field above.</li>
          <li>Click Connect, then Compile MQL5. Allow the browser's local-network permission if prompted.</li>
        </ol>
      </details>

      {health?.compilerPath && (
        <div className="mt-3 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] px-3 py-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-[#8793A1]">Detected MetaEditor</div>
          <div className="mt-1 break-all font-mono text-[10px] text-[#697789]">{health.compilerPath}</div>
        </div>
      )}

      {connectionError && (
        <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/25 bg-amber-500/10 px-3 py-2.5 text-[11px] leading-relaxed text-[#91651F]">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{connectionError}</span>
        </div>
      )}

      {compileResult && resultStatus && (
        <div className="mt-3 rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {compileResult.status === 'success' ? (
                <CheckCircle2 className="h-4 w-4 text-[#1F8968]" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-[#A9782D]" aria-hidden="true" />
              )}
              <span className="text-xs font-semibold text-[#1B2634]">{resultStatus.label}</span>
            </div>
            <span
              className={
                'rounded-md border px-2 py-1 text-[10px] font-semibold ' +
                (resultStatus.tone === 'success'
                  ? 'border-[#C9E4D8] bg-[#EAF5F0] text-[#1F8968]'
                  : resultStatus.tone === 'error'
                    ? 'border-rose-500/30 bg-rose-500/10 text-rose-300'
                    : 'border-amber-500/25 bg-amber-500/10 text-[#A9782D]')
              }
            >
              {compileResult.errorCount === null
                ? 'No verdict'
                : compileResult.errorCount + ' errors · ' + (compileResult.warningCount ?? 0) + ' warnings'}
            </span>
          </div>
          <p className="mt-2 text-[11px] leading-relaxed text-[#697789]">{compileResult.message}</p>
          {compileResult.compiledFileBase64 && (
            <button
              type="button"
              onClick={() => downloadCompiledEx5(compileResult)}
              className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#C9E4D8] bg-[#EAF5F0] px-3 py-2.5 text-xs font-semibold text-[#1F8968] hover:bg-emerald-500/15"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Download compiled EX5
            </button>
          )}
          {compileResult.log && (
            <details className="mt-3">
              <summary className="cursor-pointer text-[10px] font-semibold text-[#5F46AC]">
                View MetaEditor compile log
              </summary>
              <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg border border-[#DDE3EA] bg-[#F6F8FA] p-2.5 font-mono text-[10px] leading-relaxed text-[#1B2634]/70">
                {compileResult.log}
              </pre>
            </details>
          )}
        </div>
      )}

      {!sourceFile && (
        <p className="mt-3 text-[10px] text-[#91651F]/80">
          This project does not currently contain an .mq5 source file to compile.
        </p>
      )}
      {sourceFile && (
        <p className="mt-3 text-[10px] text-[#96A1AF]">
          Source: {sourceFile.path} · Compilation only; the generated program is not run or attached to a trading account.
        </p>
      )}
    </section>
  );
}
