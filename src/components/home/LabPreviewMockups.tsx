import { BarChart3, Blocks, Code2, GitCompareArrows, LineChart, ShieldCheck, SlidersHorizontal, Sparkles } from 'lucide-react';

export function QuantLabTabletPreview() {
  const bars = [28, 42, 34, 58, 49, 72, 64, 84, 55, 68, 76, 46];
  const railIcons = [LineChart, SlidersHorizontal, GitCompareArrows, BarChart3];

  return (
    <div
      aria-label="Quant Lab statistical validation and equity analytics preview"
      className="relative w-full select-none"
    >
      <div className="rounded-xl bg-[#0D0916] border border-[#AD78FF]/60 shadow-[0_20px_48px_rgba(135,85,232,0.42)] p-3.5 transform lg:-rotate-1 transition-transform duration-300">
        {/* Top Chrome */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#241638]">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#FF657A]/80" />
            <span className="w-2 h-2 rounded-full bg-[#AD78FF]/80" />
            <span className="w-2 h-2 rounded-full bg-[#35D6A0]/80" />
          </div>
          <span className="font-mono text-[10px] text-[#AD78FF] whitespace-nowrap">
            Quant Lab · Validation
          </span>
        </div>

        {/* Workspace Layout */}
        <div className="flex gap-2.5">
          {/* Slim Icon Rail */}
          <div className="w-8 shrink-0 flex flex-col items-center gap-2 bg-[#150F24] rounded-lg py-2 border border-[#241638]">
            {railIcons.map((Icon, idx) => (
              <div
                key={idx}
                className={`w-6 h-6 rounded flex items-center justify-center ${
                  idx === 0
                    ? 'bg-[#8755E8]/40 text-white border border-[#AD78FF]/50'
                    : 'text-[#F5F3F8]/55'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            ))}
          </div>

          {/* Main Charts Area */}
          <div className="flex-1 min-w-0 space-y-2.5">
            {/* Equity Curve Card */}
            <div className="rounded-lg bg-[#150F24] border border-[#241638] p-2.5">
              <div className="flex items-center justify-between gap-2 text-[10px] mb-1.5">
                <span className="text-[#F5F3F8]/80 font-medium whitespace-nowrap">Equity Curve</span>
                <span className="font-mono text-[#35D6A0] tabular-nums whitespace-nowrap">WF Pass</span>
              </div>
              <svg viewBox="0 0 240 66" className="w-full h-14" fill="none">
                <defs>
                  <linearGradient id="qlArea" x1="0" y1="0" x2="0" y2="66" gradientUnits="userSpaceOnUse">
                    <stop offset="0%" stopColor="#8755E8" stopOpacity="0.5" />
                    <stop offset="100%" stopColor="#8755E8" stopOpacity="0" />
                  </linearGradient>
                </defs>
                <path
                  d="M0 54 L22 48 L44 51 L68 38 L92 40 L118 28 L144 30 L172 18 L204 14 L240 6 L240 66 L0 66 Z"
                  fill="url(#qlArea)"
                />
                <path
                  d="M0 54 L22 48 L44 51 L68 38 L92 40 L118 28 L144 30 L172 18 L204 14 L240 6"
                  stroke="#AD78FF"
                  strokeWidth="2"
                />
                <path
                  d="M0 58 L35 54 L70 46 L115 38 L160 29 L240 19"
                  stroke="#55D8F2"
                  strokeWidth="1.2"
                  strokeDasharray="3 3"
                />
              </svg>
            </div>

            {/* Bottom Split: Histogram & Distribution Ring */}
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-7 rounded-lg bg-[#150F24] border border-[#241638] p-2">
                <p className="text-[10px] text-[#F5F3F8]/75 mb-1.5 whitespace-nowrap">Monte Carlo</p>
                <div className="flex items-end gap-1 h-10">
                  {bars.map((height, idx) => (
                    <div
                      key={idx}
                      style={{ height: `${height}%` }}
                      className={`flex-1 rounded-t-sm ${
                        idx >= 4 && idx <= 8
                          ? 'bg-gradient-to-t from-[#8755E8] to-[#AD78FF]'
                          : 'bg-[#352252]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <div className="col-span-5 rounded-lg bg-[#150F24] border border-[#241638] p-2 flex flex-col items-center justify-center">
                <svg viewBox="0 0 48 48" className="w-10 h-10">
                  <circle cx="24" cy="24" r="17" stroke="#241638" strokeWidth="6" fill="none" />
                  <circle
                    cx="24"
                    cy="24"
                    r="17"
                    stroke="#8755E8"
                    strokeWidth="6"
                    strokeDasharray="72 108"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <circle
                    cx="24"
                    cy="24"
                    r="17"
                    stroke="#55D8F2"
                    strokeWidth="6"
                    strokeDasharray="24 108"
                    strokeDashoffset="-76"
                    strokeLinecap="round"
                    fill="none"
                  />
                </svg>
                <span className="font-mono text-[9px] text-[#F5F3F8]/70 mt-1 whitespace-nowrap">Regime</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function StrategyLabTabletPreview() {
  const railIcons = [Blocks, Sparkles, Code2, ShieldCheck];
  const nodes = [
    { label: 'Trend Filter', detail: 'EMA 50 > 200', accent: 'border-[#55D8F2]/60 text-[#55D8F2]' },
    { label: 'Entry Rule', detail: 'RSI > 30', accent: 'border-[#8755E8]/60 text-[#AD78FF]' },
    { label: 'Risk Guard', detail: 'ATR Stop', accent: 'border-[#55D8F2]/60 text-[#55D8F2]' },
    { label: 'MQL5 Output', detail: 'EA & Indicator', accent: 'border-[#35D6A0]/70 bg-[#35D6A0]/15 text-[#35D6A0]' },
  ];

  return (
    <div
      aria-label="Strategy Lab visual builder and MQL5 validation preview"
      className="relative w-full select-none"
    >
      <div className="rounded-xl bg-[#0B111E] border border-[#55D8F2]/60 shadow-[0_20px_48px_rgba(85,216,242,0.32)] p-3.5 transform lg:rotate-1 transition-transform duration-300">
        {/* Top Chrome */}
        <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-[#1E2A45]">
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="w-2 h-2 rounded-full bg-[#FF657A]/80" />
            <span className="w-2 h-2 rounded-full bg-[#55D8F2]/80" />
            <span className="w-2 h-2 rounded-full bg-[#35D6A0]/80" />
          </div>
          <span className="font-mono text-[10px] text-[#55D8F2] whitespace-nowrap">
            Strategy Lab · MQL5
          </span>
        </div>

        <div className="flex gap-2.5">
          {/* Slim Studio Icon Rail */}
          <div className="w-8 shrink-0 flex flex-col items-center gap-2 bg-[#10182B] rounded-lg py-2 border border-[#1E2A45]">
            {railIcons.map((Icon, idx) => (
              <div
                key={idx}
                className={`w-6 h-6 rounded flex items-center justify-center ${
                  idx === 0
                    ? 'bg-[#55D8F2]/20 text-[#55D8F2] border border-[#55D8F2]/50'
                    : 'text-[#F5F3F8]/55'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
              </div>
            ))}
          </div>

          {/* Visual Flow Canvas */}
          <div className="flex-1 min-w-0 rounded-lg bg-[#10182B] border border-[#1E2A45] p-2.5 flex flex-col items-center space-y-1.5">
            {nodes.map((node, index) => (
              <div key={node.label} className="w-full flex flex-col items-center">
                <div
                  className={`w-full rounded-md border px-2.5 py-1.5 bg-[#0B111E] flex items-center justify-between gap-2 ${node.accent}`}
                >
                  <span className="font-display text-[10px] font-semibold text-white whitespace-nowrap">
                    {node.label}
                  </span>
                  <span className="font-mono text-[9px] whitespace-nowrap">{node.detail}</span>
                </div>
                {index < nodes.length - 1 && (
                  <div className="w-px h-2 bg-[#55D8F2]/55" aria-hidden="true" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

