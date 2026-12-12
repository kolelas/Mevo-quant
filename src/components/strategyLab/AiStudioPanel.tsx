import { useEffect, useState } from 'react';
import { Bot, Check, Send, Sparkles, X } from 'lucide-react';
import { AiProposal } from '../../strategyLab/types';

interface AiStudioPanelProps {
  proposals: AiProposal[];
  loading: boolean;
  errorMessage: string | null;
  onSubmitPrompt: (mode: 'build-with-ai' | 'build-together', prompt: string) => Promise<void>;
  onAcceptProposal: (proposalId: string) => Promise<void>;
  onRejectProposal: (proposalId: string) => Promise<void>;
  initialPrompt?: string;
  initialPromptKey?: string;
}

export function AiStudioPanel({
  proposals,
  loading,
  errorMessage,
  onSubmitPrompt,
  onAcceptProposal,
  onRejectProposal,
  initialPrompt,
  initialPromptKey,
}: AiStudioPanelProps) {
  const [mode, setMode] = useState<'build-with-ai' | 'build-together' | 'manual'>('build-together');
  const [prompt, setPrompt] = useState('');

  useEffect(() => {
    if (initialPromptKey && initialPrompt) {
      setMode('build-with-ai');
      setPrompt(initialPrompt);
    }
  }, [initialPrompt, initialPromptKey]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'manual' || !prompt.trim() || loading) return;
    await onSubmitPrompt(mode, prompt.trim());
    setPrompt('');
  };

  return (
    <div className="rounded-xl bg-[#130E22] border border-[#2D1F4B] flex flex-col h-full overflow-hidden">
      <div className="p-3.5 border-b border-[#2D1F4B] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-[#AD78FF]" aria-hidden="true" />
          <h2 className="font-display text-xs font-semibold uppercase tracking-wider text-white">
            AI Engineering Studio
          </h2>
        </div>
        <span className="text-[10px] font-mono text-[#55D8F2]">Reviewable Diffs</span>
      </div>

      {/* Mode Selector */}
      <div className="p-3 border-b border-[#241638] grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={() => setMode('build-with-ai')}
          className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
            mode === 'build-with-ai'
              ? 'bg-[#8755E8] text-white'
              : 'bg-[#0B0814] text-white/70 hover:text-white border border-[#2D1F4B]'
          }`}
        >
          Build with AI
        </button>
        <button
          type="button"
          onClick={() => setMode('build-together')}
          className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
            mode === 'build-together'
              ? 'bg-[#8755E8] text-white'
              : 'bg-[#0B0814] text-white/70 hover:text-white border border-[#2D1F4B]'
          }`}
        >
          Build Together
        </button>
        <button
          type="button"
          onClick={() => setMode('manual')}
          className={`px-2 py-1.5 rounded-lg text-[11px] font-medium transition-colors ${
            mode === 'manual'
              ? 'bg-[#35D6A0]/25 text-[#35D6A0] border border-[#35D6A0]/50'
              : 'bg-[#0B0814] text-white/70 hover:text-white border border-[#2D1F4B]'
          }`}
        >
          Manual Only
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3">
        {mode === 'manual' && (
          <div className="rounded-lg bg-[#0B0814] border border-[#2D1F4B] p-3 text-xs text-white/75 leading-relaxed">
            AI generation is paused in <strong className="text-white">Manual Only</strong> mode. Edit nodes visually, tune EA/Indicator configs, or write MQL5 directly in the Code Editor.
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg bg-rose-950/75 border border-rose-500/40 p-3 text-xs text-rose-200 leading-relaxed"
          >
            {errorMessage}
          </div>
        )}

        {proposals.length === 0 && mode !== 'manual' && (
          <div className="rounded-lg bg-[#0B0814] border border-[#2D1F4B] p-3 space-y-2 text-xs text-white/70">
            <div className="flex items-center gap-1.5 text-[#55D8F2] font-medium">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                {mode === 'build-with-ai' ? 'Draft Complete Specification' : 'Co-Edit Existing Project'}
              </span>
            </div>
            <p className="leading-relaxed">
              {mode === 'build-with-ai'
                ? 'Describe your trading logic, timeframe, indicators, and risk target. AI drafts a schema-validated Strategy Specification for your approval.'
                : 'Request targeted modifications (e.g., "Add ATR volatility filter and raise SL to 50 pips"). Changes arrive as reviewable diffs before touching your project.'}
            </p>
          </div>
        )}

        {proposals.map((prop) => (
          <div
            key={prop.id}
            className="rounded-xl bg-[#0B0814] border border-[#352252] p-3 space-y-2.5 text-xs"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] text-[#55D8F2] uppercase">{prop.mode}</span>
              <span
                className={`font-mono text-[10px] px-2 py-0.5 rounded ${
                  prop.status === 'accepted'
                    ? 'bg-[#35D6A0]/20 text-[#35D6A0]'
                    : prop.status === 'rejected'
                      ? 'bg-rose-500/20 text-rose-300'
                      : prop.status === 'clarification-needed'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-[#8755E8]/25 text-[#AD78FF]'
                }`}
              >
                {prop.status}
              </span>
            </div>

            <div className="font-medium text-white">{prop.summary}</div>
            <p className="text-white/70 leading-relaxed">{prop.explanation}</p>

            {prop.clarificationQuestions && prop.clarificationQuestions.length > 0 && (
              <ul className="space-y-1 pl-3 border-l-2 border-amber-400/50 text-amber-200">
                {prop.clarificationQuestions.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ul>
            )}

            {prop.diffSummary.length > 0 && (
              <ul className="space-y-1 pt-1 border-t border-[#241638] text-[11px] font-mono text-[#55D8F2]">
                {prop.diffSummary.map((line) => (
                  <li key={line}>+ {line}</li>
                ))}
              </ul>
            )}

            {prop.status === 'pending' && prop.proposedSpec && (
              <div className="flex items-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onAcceptProposal(prop.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#35D6A0] text-[#081A14] font-semibold hover:brightness-110"
                >
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Accept Change</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRejectProposal(prop.id)}
                  className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1B1330] text-rose-300 border border-rose-500/40 hover:bg-rose-950/60"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </div>
            )}
          </div>
        ))}
      </div>

      {mode !== 'manual' && (
        <form onSubmit={handleSubmit} className="p-3 border-t border-[#2D1F4B] bg-[#0E0A18] space-y-2">
          <label className="block">
            <span className="sr-only">AI strategy prompt</span>
            <textarea
              rows={2}
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder={
                mode === 'build-with-ai'
                  ? 'e.g., H1 EURUSD EMA 50 > 200 trend + RSI crosses 30...'
                  : 'e.g., Add trailing stop 30 pips and switch to BOTH directions...'
              }
              className="w-full px-3 py-2 text-xs rounded-lg bg-[#0B0814] border border-[#352252] text-white placeholder:text-white/35 focus:border-[#8755E8] focus:outline-none"
            />
          </label>
          <button
            type="submit"
            disabled={loading || prompt.trim().length < 4}
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-medium text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] hover:brightness-110 disabled:opacity-40"
          >
            <Send className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{loading ? 'Generating Proposal...' : 'Generate Reviewable Proposal'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
