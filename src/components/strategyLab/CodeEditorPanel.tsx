import { useEffect, useMemo, useRef, useState } from 'react';
import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';
import editorWorker from 'monaco-editor/editor/editor.worker?worker';
import jsonWorker from 'monaco-editor/language/json/json.worker?worker';
import {
  Download,
  FileCode2,
  FileJson,
  RefreshCw,
  Search,
  Sparkles,
} from 'lucide-react';
import { SourceFileRecord, ValidationIssue } from '../../strategyLab/types';
import { Mql5SourceStatus } from '../../strategyLab/sourceSync';

// Configure Monaco offline with local Vite workers (zero external CDN scripts)
if (typeof self !== 'undefined' && !(self as unknown as Record<string, unknown>).MonacoEnvironment) {
  (self as unknown as Record<string, unknown>).MonacoEnvironment = {
    getWorker(_: string, label: string) {
      if (label === 'json') return new jsonWorker();
      return new editorWorker();
    },
  };
}
loader.config({ monaco });

let mql5Registered = false;
function ensureMql5LanguageRegistered(m: typeof monaco) {
  if (mql5Registered) return;
  mql5Registered = true;

  m.languages.register({ id: 'mql5' });
  m.languages.setMonarchTokensProvider('mql5', {
    keywords: [
      'input', 'extern', 'static', 'const', 'void', 'int', 'double', 'float',
      'bool', 'string', 'datetime', 'color', 'ulong', 'long', 'return', 'if',
      'else', 'for', 'while', 'switch', 'case', 'break', 'continue', 'true',
      'false', 'struct', 'enum', 'class', 'OnInit', 'OnDeinit', 'OnTick',
      'OnCalculate', 'INIT_SUCCEEDED', 'INIT_FAILED', 'INVALID_HANDLE',
      'MODE_EMA', 'MODE_SMA', 'MODE_LWMA', 'PRICE_CLOSE', 'PRICE_OPEN',
      'INDICATOR_DATA', 'DRAW_LINE', 'DRAW_HISTOGRAM', 'DRAW_ARROW',
      'STYLE_SOLID', 'STYLE_DASH', 'STYLE_DOT',
    ],
    builtins: [
      'iMA', 'iRSI', 'iCCI', 'iMACD', 'iStochastic', 'iATR', 'iBands', 'iADX',
      'iIchimoku', 'CopyBuffer', 'IndicatorRelease', 'ArraySetAsSeries',
      'SetIndexBuffer', 'PlotIndexSetInteger', 'PlotIndexSetString',
      'IndicatorSetString', 'SymbolInfoDouble', 'SymbolInfoInteger',
      'AccountInfoDouble', 'PositionSelectByTicket', 'PositionGetTicket',
      'PositionGetString', 'PositionGetInteger', 'PositionGetDouble',
      'PositionsTotal', 'iClose', 'iOpen', 'iHigh', 'iLow', 'iTime', 'iVolume',
      'NormalizeDouble', 'MathAbs', 'MathFloor', 'MathMax', 'MathMin', 'MathPow',
      'Print', 'Alert', 'TimeGMT', 'TimeToStruct',
    ],
    tokenizer: {
      root: [
        [/#(property|include|define)\b/, 'keyword.directive'],
        [/\/\/.*$/, 'comment'],
        [/\/\*/, 'comment', '@comment'],
        [/"([^"\\]|\\.)*"/, 'string'],
        [/\b\d+(\.\d+)?\b/, 'number'],
        [
          /[a-zA-Z_]\w*/,
          {
            cases: {
              '@keywords': 'keyword',
              '@builtins': 'type.identifier',
              '@default': 'identifier',
            },
          },
        ],
      ],
      comment: [
        [/[^/*]+/, 'comment'],
        [/\*\//, 'comment', '@pop'],
        [/[/*]/, 'comment'],
      ],
    },
  });

  m.editor.defineTheme('mevo-midnight', {
    base: 'vs-dark',
    inherit: true,
    rules: [
      { token: 'keyword.directive', foreground: 'A985E6', fontStyle: 'bold' },
      { token: 'keyword', foreground: 'C9A9F3', fontStyle: 'bold' },
      { token: 'type.identifier', foreground: '35D6A0' },
      { token: 'number', foreground: 'F6AD55' },
      { token: 'string', foreground: '9AE6B4' },
      { token: 'comment', foreground: '6B7280' },
    ],
    colors: {
      'editor.background': '#17131D',
      'editor.lineHighlightBackground': '#2B2436',
      'editorLineNumber.foreground': '#9588A5',
      'editor.selectionBackground': '#7350B555',
    },
  });
}

interface CodeEditorPanelProps {
  projectName: string;
  files: SourceFileRecord[];
  issues: ValidationIssue[];
  sourceStatus: Mql5SourceStatus;
  onFileContentChange: (path: string, nextContent: string) => void;
  onRegenerateMql5: () => void;
}

export function CodeEditorPanel({
  projectName,
  files,
  issues,
  sourceStatus,
  onFileContentChange,
  onRegenerateMql5,
}: CodeEditorPanelProps) {
  const [activePath, setActivePath] = useState<string>(files[0]?.path ?? 'src/Main.mq5');
  const editorRef = useRef<monaco.editor.IStandaloneCodeEditor | null>(null);

  const sourceStatusLabel: Record<Mql5SourceStatus, string> = {
    SYNCED: 'Synced',
    MANUAL_EDITS: 'Manual edits',
    OUT_OF_SYNC: 'Out of sync',
    NOT_GENERATED: 'Not generated',
  };
  const sourceStatusClass: Record<Mql5SourceStatus, string> = {
    SYNCED: 'text-[#35D6A0]',
    MANUAL_EDITS: 'text-amber-300',
    OUT_OF_SYNC: 'text-amber-300',
    NOT_GENERATED: 'text-white/50',
  };

  const activeFile = useMemo(
    () => files.find((f) => f.path === activePath) ?? files[0],
    [files, activePath]
  );

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor || !activeFile) return;
    const model = editor.getModel();
    if (!model) return;

    const fileIssues = issues.filter(
      (i) => !i.filePath || i.filePath === activeFile.path
    );
    const markers: monaco.editor.IMarkerData[] = fileIssues.map((issue) => ({
      severity:
        issue.severity === 'error'
          ? monaco.MarkerSeverity.Error
          : issue.severity === 'warning'
            ? monaco.MarkerSeverity.Warning
            : monaco.MarkerSeverity.Info,
      message: `[${issue.code}] ${issue.message}`,
      startLineNumber: issue.line ?? 1,
      endLineNumber: issue.line ?? 1,
      startColumn: 1,
      endColumn: 80,
    }));
    monaco.editor.setModelMarkers(model, 'mevo-validation', markers);
  }, [issues, activeFile]);

  const handleDownload = (file: SourceFileRecord) => {
    const safeName = projectName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const ext = file.language === 'mql5' ? 'mq5' : 'json';
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeName}-${file.path.split('/').pop() ?? `source.${ext}`}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[700px]">
      {/* File Tree */}
      <aside className="lg:col-span-3 rounded-xl bg-[#130E22] border border-[#2D1F4B] flex flex-col overflow-hidden">
        <div className="p-3 border-b border-[#2D1F4B] flex items-center justify-between">
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
            Project Files
          </h2>
          <span
            className={`text-[10px] font-mono ${sourceStatusClass[sourceStatus]}`}
          >
            {sourceStatusLabel[sourceStatus]}
          </span>
        </div>

        <div className="p-2 space-y-1 flex-1 overflow-y-auto">
          {files.map((file) => {
            const isSelected = file.path === activeFile?.path;
            return (
              <button
                key={file.path}
                type="button"
                onClick={() => setActivePath(file.path)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs flex items-center justify-between gap-2 transition-colors ${
                  isSelected
                    ? 'bg-[#8755E8]/25 border border-[#8755E8] text-white'
                    : 'text-white/75 hover:bg-[#1B1330] border border-transparent'
                }`}
              >
                <span className="inline-flex items-center gap-2 truncate font-mono">
                  {file.language === 'mql5' ? (
                    <FileCode2 className="w-3.5 h-3.5 text-[#55D8F2] shrink-0" aria-hidden="true" />
                  ) : (
                    <FileJson className="w-3.5 h-3.5 text-[#AD78FF] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{file.path}</span>
                </span>
                {file.readOnly && (
                  <span className="text-[10px] font-mono text-white/40">RO</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="p-3 border-t border-[#2D1F4B] space-y-2 bg-[#0E0A18]">
          <p className="text-[11px] text-white/60 leading-relaxed">
            {sourceStatus === 'SYNCED'
              ? 'Generated source matches the current Strategy Specification.'
              : sourceStatus === 'MANUAL_EDITS'
                ? 'Manual changes are protected. Visual or specification edits will not overwrite this source.'
                : sourceStatus === 'OUT_OF_SYNC'
                  ? 'The source no longer matches the current specification. Review validation and regenerate when ready.'
                  : 'No MQL5 source file is available in this project yet.'}
          </p>
        </div>
      </aside>

      {/* Monaco Editor Pane */}
      <div className="lg:col-span-9 rounded-xl bg-[#0B0814] border border-[#2D1F4B] flex flex-col overflow-hidden">
        <div className="px-3 py-2 bg-[#130E22] border-b border-[#2D1F4B] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-white font-medium">
              {activeFile?.path}
            </span>
            {activeFile?.manualOverride && (
              <span className="text-[10px] font-mono text-amber-300">
                Manual Edits Active
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => editorRef.current?.getAction('actions.find')?.run()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
            >
              <Search className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Find / Replace</span>
            </button>
            <button
              type="button"
              onClick={() => editorRef.current?.getAction('editor.action.formatDocument')?.run()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs text-white/85 bg-[#1B1330] hover:bg-[#241842] border border-[#352252]"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Format</span>
            </button>
            <button
              type="button"
              onClick={onRegenerateMql5}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#55D8F2] bg-[#1B1330] hover:bg-[#241842] border border-[#55D8F2]/40"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Regenerate from Spec</span>
            </button>
            {activeFile && (
              <button
                type="button"
                onClick={() => handleDownload(activeFile)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export {activeFile.language === 'mql5' ? '.mq5' : '.json'}</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 min-h-0" data-testid="monaco-editor-container">
          {activeFile && (
            <Editor
              height="100%"
              path={activeFile.path}
              language={activeFile.language === 'mql5' ? 'mql5' : 'json'}
              value={activeFile.content}
              theme="mevo-midnight"
              beforeMount={(m) => ensureMql5LanguageRegistered(m)}
              onMount={(editor) => {
                editorRef.current = editor;
              }}
              onChange={(value) => {
                if (!activeFile.readOnly && value !== undefined) {
                  onFileContentChange(activeFile.path, value);
                }
              }}
              options={{
                readOnly: Boolean(activeFile.readOnly),
                minimap: { enabled: true },
                fontSize: 13,
                fontFamily: 'IBM Plex Mono, ui-monospace, monospace',
                wordWrap: 'off',
                automaticLayout: true,
                scrollBeyondLastLine: false,
                renderValidationDecorations: 'on',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
