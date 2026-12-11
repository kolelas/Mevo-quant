import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Cloud,
  Cpu,
  GitBranch,
  Headphones,
  Layers,
  LineChart,
  Monitor,
  ShieldCheck,
  Sliders,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { PRICING_TIERS } from '../data/pricing';
import { RESOURCES } from '../data/resources';
import { ProductCard } from '../components/products/ProductCard';
import { HeroArtwork } from '../components/home/HeroArtwork';
import {
  QuantLabTabletPreview,
  StrategyLabTabletPreview,
} from '../components/home/LabPreviewMockups';
import { StatusLabel } from '../components/ui/StatusLabel';

const FEATURE_STRIP_ITEMS = [
  { icon: Zap, label: 'AI-Assisted Development' },
  { icon: BarChart3, label: 'Quantitative Analytics' },
  { icon: ShieldCheck, label: 'Walk-Forward Validation' },
  { icon: Cloud, label: 'Modular Cloud Ecosystem' },
  { icon: Headphones, label: 'MQL5 & Desk Support' },
];

const WHY_PILLARS = [
  {
    number: '01.',
    title: 'Strategy Development',
    description:
      'Compose trading logic visually, collaborate with AI synthesis, or write direct MQL5 code for Expert Advisors and indicators.',
  },
  {
    number: '02.',
    title: 'Quantitative Research',
    description:
      'Analyze structural edges, regime shifts, and distribution stability with statistical tools separated from strategy authoring.',
  },
  {
    number: '03.',
    title: 'Backtesting & Optimization',
    description:
      'Execute historical backtests, time-based optimization loops, and genetic or exhaustive parameter sweeps where supported.',
  },
  {
    number: '04.',
    title: 'Strategy Validation',
    description:
      'Stress-test candidates through Monte Carlo permutation analysis, walk-forward validation, and side-by-side strategy comparison.',
  },
  {
    number: '05.',
    title: 'Automated Trading Technology',
    description:
      'Prepare validated systems for deployment with broker constraint checks, Expert Advisors, and multi-edition Trade Copiers.',
  },
  {
    number: '06.',
    title: 'Trading Tools & Analytics',
    description:
      'Equip workflows with market screeners, technical and proprietary MEVO indicators, and structured signal channels.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Build in Strategy Lab',
    description:
      'Design rule logic visually, collaborate with AI, or write MQL5 code for an Expert Advisor or indicator.',
  },
  {
    step: '02',
    title: 'Transfer Configuration',
    description:
      'Export the structured strategy definition, parameters, and version metadata cleanly to Quant Lab.',
  },
  {
    step: '03',
    title: 'Backtest & Optimize',
    description:
      'Run historical backtests, time-based loops, and genetic or exhaustive parameter optimizations.',
  },
  {
    step: '04',
    title: 'Validate Performance',
    description:
      'Apply Monte Carlo stress analysis, walk-forward out-of-sample checks, and strategy comparisons.',
  },
  {
    step: '05',
    title: 'Refine in Strategy Lab',
    description:
      'Return diagnostic insights back to Strategy Lab to tighten risk rules and eliminate fragility.',
  },
  {
    step: '06',
    title: 'Prepare for Deployment',
    description:
      'Package the validated strategy or Expert Advisor cleanly for its intended trading environment.',
  },
];

const TRADING_TOOLKIT = [
  { name: 'Trend Indicators', detail: 'Adaptive moving averages, regime slopes, and directional filters' },
  { name: 'Momentum Indicators', detail: 'RSI, CCI, MACD, and rate-of-change oscillator modules' },
  { name: 'Volatility Indicators', detail: 'Bollinger Bands, ATR, and volatility contraction regimes' },
  { name: 'Volume & VWAP', detail: 'Volume analysis and institutional VWAP anchor benchmarks' },
  { name: 'Price-Action Tools', detail: 'Session ranges, structural swings, and bar-close rule primitives' },
  { name: 'Risk & Conditions', detail: 'Position sizing rules, drawdown ceilings, and execution guards' },
];

export function HomePage() {
  const additionalProducts = PRODUCTS.filter(
    (p) => !['quant-lab', 'strategy-lab', 'charting'].includes(p.slug)
  );

  return (
    <div className="bg-white text-[#100D18]">
      {/* Section 1 — Hero (Reference Composition on Clean White) */}
      <section className="bg-white pt-5 pb-9 lg:pt-8 lg:pb-11 overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-6 relative z-10">
              <h1
                className="font-display font-bold tracking-tight text-[#0B0D24] leading-[1.06]"
                style={{ fontSize: 'clamp(2.2rem, 3.95vw, 3.55rem)', textWrap: 'balance' }}
              >
                The Complete Quantitative Trading{' '}
                <span className="bg-gradient-to-r from-[#7B3FE4] via-[#5E72EB] to-[#24B4F2] bg-clip-text text-transparent">
                  Ecosystem
                </span>
              </h1>

              <p className="mt-4 font-display text-lg sm:text-xl font-bold text-[#0B0D24]">
                Build. Test. Optimise. Trade Smarter.
              </p>

              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
                From rigorous quantitative validation in Quant Lab to AI-assisted strategy and
                MQL5 engineering in Strategy Lab, MEVO QUANT connects every stage of systematic
                trading technology.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#7B3FE4] to-[#AD78FF] hover:brightness-110 rounded-full shadow-[0_10px_28px_-6px_rgba(123,63,228,0.65)] transition-all whitespace-nowrap shrink-0"
                >
                  <span>Explore Products</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#100D18] hover:bg-[#241638] border border-[#352252] rounded-full shadow-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroArtwork />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 — Dual Showcase Panels (Quant Lab Purple + Strategy Lab Cyan, Side-by-Side) */}
      <section className="bg-white pb-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Left Panel — QUANT LAB (Purple) */}
            <article className="rounded-2xl mevo-quant-panel border border-[#9D6BFF]/50 p-6 sm:p-7 text-white flex flex-col justify-between">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#8755E8]/30 border border-[#AD78FF]/55 shadow-[0_0_22px_rgba(135,85,232,0.45)] flex items-center justify-center shrink-0">
                      <BarChart3 className="w-5 h-5 text-[#AD78FF]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight text-white">
                        QUANT LAB
                      </h2>
                      <p className="text-xs font-medium text-[#AD78FF]">
                        Research &amp; Validation · In Development
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#F5F3F8]/85 leading-relaxed">
                    Independent research platform for backtesting, parameter optimization, and
                    statistical stress testing.
                  </p>

                  <ul className="mt-4 space-y-2.5 text-xs text-[#F5F3F8]/90">
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#8755E8]/35 border border-[#AD78FF]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#AD78FF]" aria-hidden="true" />
                      </span>
                      <span>Backtesting &amp; Optimization Loops</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#8755E8]/35 border border-[#AD78FF]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#AD78FF]" aria-hidden="true" />
                      </span>
                      <span>Monte Carlo &amp; Walk-Forward Analysis</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#8755E8]/35 border border-[#AD78FF]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#AD78FF]" aria-hidden="true" />
                      </span>
                      <span>Strategy Comparison &amp; AI Research</span>
                    </li>
                  </ul>

                  <div className="mt-5">
                    <Link
                      to="/products/quant-lab"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#100D18]/85 hover:bg-[#8755E8] border border-[#AD78FF]/60 rounded-full transition-colors whitespace-nowrap"
                    >
                      <span>Explore Quant Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="sm:col-span-6">
                  <QuantLabTabletPreview />
                </div>
              </div>
            </article>

            {/* Right Panel — STRATEGY LAB (Cyan) */}
            <article className="rounded-2xl mevo-strategy-panel border border-[#55D8F2]/45 p-6 sm:p-7 text-white flex flex-col justify-between">
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-5 items-center">
                <div className="sm:col-span-6">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-11 h-11 rounded-xl bg-[#55D8F2]/20 border border-[#55D8F2]/50 shadow-[0_0_22px_rgba(85,216,242,0.35)] flex items-center justify-center shrink-0">
                      <GitBranch className="w-5 h-5 text-[#55D8F2]" aria-hidden="true" />
                    </div>
                    <div>
                      <h2 className="font-display text-lg font-bold tracking-tight text-white">
                        STRATEGY LAB
                      </h2>
                      <p className="text-xs font-medium text-[#55D8F2]">
                        Strategy Studio (Non-Charting) · In Development
                      </p>
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-[#F5F3F8]/85 leading-relaxed">
                    Build Expert Advisors, indicators, and rule logic visually, with AI, or via
                    manual MQL5 coding.
                  </p>

                  <ul className="mt-4 space-y-2.5 text-xs text-[#F5F3F8]/90">
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#55D8F2]/25 border border-[#55D8F2]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#55D8F2]" aria-hidden="true" />
                      </span>
                      <span>Visual Strategy &amp; Condition Builder</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#55D8F2]/25 border border-[#55D8F2]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#55D8F2]" aria-hidden="true" />
                      </span>
                      <span>AI-Assisted EA &amp; Indicator Creation</span>
                    </li>
                    <li className="flex items-center gap-2.5">
                      <span className="w-4 h-4 rounded-full bg-[#55D8F2]/25 border border-[#55D8F2]/60 flex items-center justify-center shrink-0">
                        <Check className="w-2.5 h-2.5 text-[#55D8F2]" aria-hidden="true" />
                      </span>
                      <span>Manual MQL5 Editing &amp; Validation</span>
                    </li>
                  </ul>

                  <div className="mt-5">
                    <Link
                      to="/products/strategy-lab"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0B111E]/90 hover:bg-[#55D8F2] hover:text-[#100D18] border border-[#55D8F2]/60 rounded-full transition-colors whitespace-nowrap"
                    >
                      <span>Explore Strategy Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                <div className="sm:col-span-6">
                  <StrategyLabTabletPreview />
                </div>
              </div>
            </article>
          </div>

          {/* Horizontal Feature-and-Benefits Strip (Matching Reference) */}
          <div className="mt-8 py-5 border-y border-slate-200/80 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6 lg:gap-0 lg:divide-x lg:divide-slate-200/80">
            {FEATURE_STRIP_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.label}
                  className="flex items-center justify-start lg:justify-center gap-3 px-2 lg:px-4"
                >
                  <Icon className="w-5 h-5 text-[#6C42E8] shrink-0" aria-hidden="true" />
                  <span className="font-display text-xs sm:text-sm font-semibold text-[#0B0D24]">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Wide Dark MEVO CHARTING Promotional Banner (Matching Reference) */}
          <div className="relative overflow-hidden mt-8 rounded-2xl mevo-charting-banner border border-[#9D6BFF]/45 px-6 py-6 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-white">
            {/* Subtle candlestick silhouette backdrop */}
            <svg
              viewBox="0 0 400 80"
              aria-hidden="true"
              className="pointer-events-none hidden md:block absolute left-1/3 top-0 h-full w-auto opacity-20"
            >
              {[18, 42, 66, 90, 114, 138, 162, 186, 210, 234, 258, 282].map((x, idx) => {
                const h = 16 + ((idx * 11) % 34);
                const y = 52 - h;
                return (
                  <g key={x} fill="#8755E8">
                    <rect x={x + 4} y={y - 8} width="2" height={h + 16} />
                    <rect x={x} y={y} width="10" height={h} rx="2" />
                  </g>
                );
              })}
            </svg>

            <div className="relative z-10 flex items-start sm:items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-[#8755E8]/30 border border-[#AD78FF]/55 shadow-[0_0_20px_rgba(135,85,232,0.45)] flex items-center justify-center shrink-0">
                <Monitor className="w-6 h-6 text-[#AD78FF]" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-3">
                  <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-white">
                    MEVO CHARTING
                  </h2>
                  <StatusLabel status="Coming Soon" surface="dark" />
                </div>
                <p className="text-xs sm:text-sm text-[#F5F3F8]/80 mt-1">
                  A future independent charting platform—separate from Strategy Lab.
                </p>
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-1 gap-1.5 text-xs text-[#F5F3F8]/90">
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#AD78FF] shrink-0" aria-hidden="true" />
                <span>Multi-Timeframe Market Visualization</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#AD78FF] shrink-0" aria-hidden="true" />
                <span>Drawing Tools &amp; Custom Indicator Overlays</span>
              </div>
              <div className="flex items-center gap-2">
                <Check className="w-3.5 h-3.5 text-[#AD78FF] shrink-0" aria-hidden="true" />
                <span>Connected to Central MEVO Ecosystem</span>
              </div>
            </div>

            <Link
              to="/products/charting"
              className="relative z-10 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-xs sm:text-sm font-medium text-white bg-[#100D18]/80 hover:bg-[#8755E8] border border-[#AD78FF]/60 rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              <span>View Roadmap</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3 — Why MEVO QUANT */}
      <section className="bg-white py-16 border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-10">
            <p className="text-sm font-medium text-[#7B3FE4] mb-2">Why MEVO QUANT</p>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#0B0D24]">
              Purpose-built platforms connected by central architecture
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Every discipline in systematic trading—authoring, statistical testing, charting, and
              execution—receives its own dedicated environment while sharing one MEVO account.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WHY_PILLARS.map((pillar) => (
              <div
                key={pillar.number}
                className="rounded-xl mevo-soft-glow-card p-6 transition-shadow hover:shadow-[0_14px_34px_-12px_rgba(135,85,232,0.28)]"
              >
                <span className="font-mono text-sm font-semibold text-[#7B3FE4] tabular-nums">
                  {pillar.number}
                </span>
                <h3 className="font-display text-lg font-semibold text-[#0B0D24] mt-2">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {pillar.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sections 4 & 5 — Strategy Lab & Quant Lab Deep Dive */}
      <section className="bg-white py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* Strategy Lab Deep Panel */}
          <div className="rounded-2xl mevo-strategy-panel border border-[#55D8F2]/35 p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-white">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 text-xs mb-3">
                <span className="font-medium text-[#55D8F2]">Strategy Development Studio</span>
                <span className="text-[#F5F3F8]/40" aria-hidden="true">·</span>
                <StatusLabel status="In Development" surface="dark" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Strategy Lab: Modular Building, AI Assistance &amp; MQL5 Code
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#F5F3F8]/80 leading-relaxed">
                Strategy Lab is strictly a strategy, Expert Advisor, and indicator development
                studio—never a charting application. Combine technical indicators and trading
                conditions visually, collaborate with AI, or write and validate MQL5 code directly.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#F5F3F8]/85">
                <div className="flex items-start gap-2.5">
                  <Terminal className="w-4 h-4 text-[#55D8F2] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Visual strategy builder &amp; modular conditions</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Terminal className="w-4 h-4 text-[#55D8F2] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Expert Advisor &amp; custom indicator creation</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Terminal className="w-4 h-4 text-[#55D8F2] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>AI-assisted drafting &amp; independent manual coding</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Terminal className="w-4 h-4 text-[#55D8F2] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>MQL5 code editing &amp; structural validation</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <Link
                to="/products/strategy-lab"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#100D18] bg-[#55D8F2] hover:bg-white rounded-full transition-colors whitespace-nowrap"
              >
                <span>Open Strategy Lab Specification</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Quant Lab Deep Panel */}
          <div className="rounded-2xl mevo-quant-panel border border-[#8755E8]/40 p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-white">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3 text-xs mb-3">
                <span className="font-medium text-[#AD78FF]">Quantitative Research Environment</span>
                <span className="text-[#F5F3F8]/40" aria-hidden="true">·</span>
                <StatusLabel status="In Development" surface="dark" />
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Quant Lab: Backtesting, Optimization &amp; Validation
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#F5F3F8]/80 leading-relaxed">
                Evaluate strategy behavior across historical regimes with time-based optimization
                loops, genetic and exhaustive parameter searches, Monte Carlo analysis, walk-forward
                validation, strategy comparison, and AI-assisted research—without unsupported
                performance claims.
              </p>
              <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm text-[#F5F3F8]/85">
                <div className="flex items-start gap-2.5">
                  <Sliders className="w-4 h-4 text-[#AD78FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Historical backtesting &amp; time-based loops</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sliders className="w-4 h-4 text-[#AD78FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Genetic &amp; exhaustive parameter optimization</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sliders className="w-4 h-4 text-[#AD78FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Monte Carlo &amp; walk-forward validation</span>
                </div>
                <div className="flex items-start gap-2.5">
                  <Sliders className="w-4 h-4 text-[#AD78FF] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>Strategy comparison &amp; performance analytics</span>
                </div>
              </div>
            </div>
            <div className="lg:col-span-5 flex lg:justify-end">
              <Link
                to="/products/quant-lab"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] hover:brightness-110 rounded-full transition-all whitespace-nowrap"
              >
                <span>Open Quant Lab Specification</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 6 — How the Ecosystem Works (6-Step Connected Loop) */}
      <section className="bg-[#F5F3F8]/60 py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">
                How the Ecosystem Works
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#100D18]">
                A structured loop from authoring to validation and deployment
              </h2>
            </div>
            <Link
              to="/solutions"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Inspect Integration Architecture</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-xl mevo-dark-panel border border-[#352252] p-6 text-white"
              >
                <span className="font-mono text-xs text-[#55D8F2]">Step {item.step}</span>
                <h3 className="font-display text-lg font-semibold mt-2">{item.title}</h3>
                <p className="text-sm text-[#F5F3F8]/75 mt-2 leading-relaxed">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Sections 7 & 8 — AI-Powered Development + Trading Tools & Capabilities */}
      <section className="bg-white py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* AI-Powered Development */}
          <div className="lg:col-span-5 rounded-2xl mevo-quant-panel border border-[#8755E8]/40 p-8 text-white">
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#55D8F2] mb-3">
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>AI-Assisted Engineering</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              AI as a development and research assistant
            </h2>
            <p className="mt-4 text-sm text-[#F5F3F8]/80 leading-relaxed">
              Across Strategy Lab and Quant Lab, AI supports rule drafting, MQL5 debugging,
              parameter diagnostics, and research exploration. AI is built strictly as an
              engineering and analytical assistant—never as a promise of trading profitability.
            </p>
            <ul className="mt-6 pt-5 border-t border-[#352252] space-y-2.5 text-sm text-[#F5F3F8]/85">
              <li>· Translate strategy ideas into structured conditions</li>
              <li>· Assist with MQL5 syntax checks and debugging</li>
              <li>· Highlight parameter sensitivity in research logs</li>
            </ul>
          </div>

          {/* Trading Tools & Capabilities */}
          <div className="lg:col-span-7">
            <p className="text-sm font-medium text-[#8755E8] mb-2">
              Trading Tools &amp; Capabilities
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#100D18]">
              Technical indicators, price-action tools, and risk rules
            </h2>
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {TRADING_TOOLKIT.map((tool) => (
                <div
                  key={tool.name}
                  className="rounded-xl bg-[#F5F3F8]/70 border border-slate-200 p-5"
                >
                  <h3 className="font-display text-base font-semibold text-[#100D18]">
                    {tool.name}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{tool.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 10 — Wider Product Ecosystem Expansion */}
      <section className="bg-white py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">
                Expandable Product Catalogue
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Trade Copiers, Screeners, Expert Advisors, Indicators &amp; Signals
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Browse Full Catalogue (8 Categories)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {additionalProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {/* Section 11 — Pricing & Subscriptions */}
      <section className="bg-[#F5F3F8]/60 py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">
                Pricing &amp; Subscriptions
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#100D18]">
                Structured for free access, licences, bundles &amp; enterprise plans
              </h2>
              <p className="mt-3 text-base text-slate-600">
                Commercial pricing will be published prior to product launches. No unconfirmed
                prices or simulated checkout flows are active.
              </p>
            </div>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Compare Tiers &amp; Editions</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`rounded-2xl p-7 flex flex-col justify-between border ${
                  tier.highlighted
                    ? 'mevo-quant-panel border-[#8755E8]/60 text-white'
                    : 'bg-white border-slate-200 text-[#100D18]'
                }`}
              >
                <div>
                  <span
                    className={`text-xs font-medium ${
                      tier.highlighted ? 'text-[#55D8F2]' : 'text-[#8755E8]'
                    }`}
                  >
                    {tier.statusLabel}
                  </span>
                  <h3 className="font-display text-xl font-bold mt-2">{tier.name}</h3>
                  <p
                    className={`text-xs mt-1 ${
                      tier.highlighted ? 'text-[#F5F3F8]/70' : 'text-slate-500'
                    }`}
                  >
                    {tier.audience}
                  </p>
                  <p className="font-mono text-2xl font-semibold mt-5 tabular-nums">
                    {tier.monthlyPlaceholder}
                  </p>
                  <p
                    className={`text-sm mt-3 leading-relaxed ${
                      tier.highlighted ? 'text-[#F5F3F8]/80' : 'text-slate-600'
                    }`}
                  >
                    {tier.description}
                  </p>

                  <ul className="mt-6 pt-5 border-t border-current/15 space-y-2 text-sm">
                    {tier.entitlementScope.map((item) => (
                      <li
                        key={item}
                        className={tier.highlighted ? 'text-[#F5F3F8]/85' : 'text-slate-600'}
                      >
                        · {item}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8">
                  <Link
                    to={tier.ctaPath}
                    className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-full transition-colors ${
                      tier.highlighted
                        ? 'bg-gradient-to-r from-[#8755E8] to-[#AD78FF] text-white hover:brightness-110'
                        : 'bg-[#100D18] hover:bg-[#241638] text-white'
                    }`}
                  >
                    <span>{tier.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 12 — Resources & Final CTA */}
      <section className="bg-white py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">
                Resources, MEVO Academy &amp; Release Notes
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Documentation, tutorials, FAQs, and technical articles
              </h2>
            </div>
            <Link
              to="/resources"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Open Resource Hub</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-16">
            {RESOURCES.slice(0, 3).map((item) => (
              <article
                key={item.id}
                className="rounded-xl bg-white border border-slate-200 hover:border-[#8755E8] p-6 flex flex-col justify-between transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mb-3">
                    <span className="font-medium text-[#8755E8]">{item.kind}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.readTime}</span>
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#100D18]">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.summary}</p>
                </div>
                <div className="mt-5 pt-4 border-t border-slate-100">
                  <Link
                    to={`/resources?item=${item.slug}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#100D18] hover:text-[#8755E8]"
                  >
                    <BookOpen className="w-4 h-4" aria-hidden="true" />
                    <span>Read Brief</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>

          {/* Final Gateway CTA */}
          <div className="rounded-2xl mevo-charting-banner border border-[#8755E8]/45 p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#55D8F2] mb-2">
                MEVO QUANT Ecosystem Gateway
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Explore the complete architecture and account foundation
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#F5F3F8]/80">
                Inspect all 8 product categories, review decoupled integration boundaries, or preview
                the central customer and administration dashboards.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-4 shrink-0">
              <Link
                to="/products"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] hover:brightness-110 rounded-full transition-all whitespace-nowrap"
              >
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>Explore Catalogue</span>
              </Link>
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#100D18]/80 hover:bg-[#241638] border border-[#352252] rounded-full transition-colors whitespace-nowrap"
              >
                <LineChart className="w-4 h-4" aria-hidden="true" />
                <span>Customer Dashboard</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
