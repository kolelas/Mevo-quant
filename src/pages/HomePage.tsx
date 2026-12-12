import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Check,
  Cloud,
  GitBranch,
  Headphones,
  Layers,
  LineChart,
  Monitor,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { PRODUCT_FAMILIES, PRODUCTS } from '../data/products';
import { PRICING_TIERS } from '../data/pricing';
import { MEVO_BUILD_MODE } from '../config/buildMode';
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

const CORE_DIFFERENTIATORS = [
  {
    number: '01.',
    title: 'Separated Authoring & Validation',
    description:
      'Strategy design happens in Strategy Lab while skeptical out-of-sample testing lives independently in Quant Lab.',
  },
  {
    number: '02.',
    title: 'Specialised Market & Execution Tools',
    description:
      'Dedicated editions and asset-class modules—so Starter copiers, Pro routing, Stock/Crypto/Forex scanners, and Directional vs. Grid EAs stay clearly defined.',
  },
  {
    number: '03.',
    title: 'Single Central Account Architecture',
    description:
      'One MEVO QUANT identity governs licensing and entitlements across every standalone web workspace and MetaTrader module.',
  },
];

const ECOSYSTEM_FLOW = [
  {
    step: '01',
    title: 'Design in Strategy Lab',
    description:
      'Compose rule logic visually, collaborate with AI, or author MQL5 code in a dedicated non-charting studio.',
    ctaLabel: 'Explore Strategy Lab',
    to: '/products/strategy-lab',
  },
  {
    step: '02',
    title: 'Validate in Quant Lab',
    description:
      'Stress-test exported strategies with historical optimization, walk-forward analysis, and Monte Carlo checks.',
    ctaLabel: 'Explore Quant Lab',
    to: '/products/quant-lab',
  },
  {
    step: '03',
    title: 'Deploy & Scale cleanly',
    description:
      'Pair validated Expert Advisors, indicators, market screeners, and Trade Copier editions under one central account.',
    ctaLabel: 'View Architecture',
    to: '/solutions',
  },
];

export function HomePage() {
  const ecosystemDirectoryProducts = PRODUCTS.filter(
    (p) => !['quant-lab', 'strategy-lab', 'charting'].includes(p.slug)
  );

  return (
    <div className="bg-white text-[#100D18]">
      {/* Section 1 — Hero (Ecosystem Introduction & Value Proposition) */}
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
                MEVO QUANT connects strategy engineering, independent quantitative validation,
                multi-account trade copying, and market intelligence across dedicated, purpose-built
                products.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-4">
                <Link
                  to="/products"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#7B3FE4] to-[#AD78FF] hover:brightness-110 rounded-full shadow-[0_10px_28px_-6px_rgba(123,63,228,0.65)] transition-all whitespace-nowrap shrink-0"
                >
                  <span>Explore All Products</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/admin"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#100D18] hover:bg-[#241638] border border-[#352252] rounded-full shadow-md transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Open Admin Workspace</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6">
              <HeroArtwork />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2 — Featured Platforms Showcase (Quant Lab + Strategy Lab) */}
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
                    Independent research environment for historical backtesting, optimization, and
                    statistical robustness checks.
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
                      <span>Strategy Comparison &amp; Research Logs</span>
                    </li>
                  </ul>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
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
                    Dedicated studio to build Expert Advisors, custom indicators, and rule logic
                    visually, with AI, or in MQL5.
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

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <Link
                      to="/products/strategy-lab"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0B111E]/90 hover:bg-[#55D8F2] hover:text-[#100D18] border border-[#55D8F2]/60 rounded-full transition-colors whitespace-nowrap"
                    >
                      <span>Explore Strategy Lab</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/strategy-lab"
                      className="text-xs font-medium text-[#55D8F2] hover:text-white transition-colors whitespace-nowrap"
                    >
                      Open Studio App
                    </Link>
                  </div>
                </div>

                <div className="sm:col-span-6">
                  <StrategyLabTabletPreview />
                </div>
              </div>
            </article>
          </div>

          {/* Horizontal Feature-and-Benefits Strip */}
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

          {/* Wide Dark MEVO CHARTING Roadmap Banner */}
          <div className="relative overflow-hidden mt-8 rounded-2xl mevo-charting-banner border border-[#9D6BFF]/45 px-6 py-6 sm:px-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 text-white">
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
              <span>Explore MEVO Charting</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Section 3 — Concise Differentiators */}
      <section className="bg-white py-14 border-y border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#7B3FE4] mb-1.5">Why MEVO QUANT</p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#0B0D24]">
                Purpose-built products connected by central architecture
              </h2>
            </div>
            <Link
              to="/company"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#7B3FE4] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>About MEVO QUANT</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {CORE_DIFFERENTIATORS.map((pillar) => (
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

      {/* Section 4 — Brief How the Products Work Together */}
      <section className="bg-[#F5F3F8]/60 py-14 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-9">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-1.5">
                How the Ecosystem Connects
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Author, validate, and deploy across dedicated tools
              </h2>
            </div>
            <Link
              to="/solutions"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Explore Ecosystem Architecture</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ECOSYSTEM_FLOW.map((item) => (
              <div
                key={item.step}
                className="rounded-xl mevo-dark-panel border border-[#352252] p-6 text-white flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-xs text-[#55D8F2]">Stage {item.step}</span>
                  <h3 className="font-display text-lg font-semibold mt-2">{item.title}</h3>
                  <p className="text-sm text-[#F5F3F8]/75 mt-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-[#352252]/80">
                  <Link
                    to={item.to}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55D8F2] hover:text-white transition-colors"
                  >
                    <span>{item.ctaLabel}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section 5 — Concise Product Directory Linking to Every Dedicated Product Page */}
      <section className="bg-white py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-1.5">
                Dedicated Product Suite ({PRODUCTS.length} Products)
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Every product, edition, and tool has its own dedicated page
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Inspect full capabilities, workflows, system requirements, and honest status
                details on each product’s individual information page.
              </p>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Filter Full Catalogue ({PRODUCTS.length} Products)</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          {/* Family Comparison Quick-Links */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
            {PRODUCT_FAMILIES.map((family) => (
              <Link
                key={family.id}
                to={family.canonicalPath}
                className="rounded-xl bg-[#F5F3F8]/70 hover:bg-[#F5F3F8] border border-slate-200 hover:border-[#8755E8] px-5 py-4 flex items-center justify-between gap-4 transition-colors"
              >
                <div>
                  <p className="text-xs font-mono text-[#8755E8]">Family Comparison</p>
                  <p className="font-display text-base font-semibold text-[#100D18] mt-0.5">
                    {family.name}
                  </p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8755E8] shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>

          {/* Concise Cards for Every Dedicated Execution, Screener, EA, Indicator & Signal Page */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {ecosystemDirectoryProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </div>
      </section>

      {!MEVO_BUILD_MODE && (
      <>
      {/* Section 6 — Concise Pricing Overview */}
      <section className="bg-[#F5F3F8]/60 py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-1.5">
                Pricing &amp; Licensing Overview
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Modular licensing for individuals, bundles, and desks
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600">
                Commercial pricing will be published prior to product launches. No unconfirmed
                prices or simulated checkout flows are active.
              </p>
            </div>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
            >
              <span>Compare Plans &amp; Copier Editions</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {PRICING_TIERS.map((tier) => (
              <div
                key={tier.id}
                className={`rounded-2xl p-6 flex flex-col justify-between border ${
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
                  <p className="font-mono text-2xl font-semibold mt-4 tabular-nums">
                    {tier.monthlyPlaceholder}
                  </p>
                  <p
                    className={`text-sm mt-2.5 leading-relaxed ${
                      tier.highlighted ? 'text-[#F5F3F8]/80' : 'text-slate-600'
                    }`}
                  >
                    {tier.description}
                  </p>
                </div>

                <div className="mt-6">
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
      </>
      )}

      {/* Section 7 — Resources Preview & Ecosystem Gateway */}
      <section className="bg-white py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-1.5">
                MEVO Academy &amp; Documentation
              </p>
              <h2 className="font-display text-3xl font-bold tracking-tight text-[#100D18]">
                Technical guides and ecosystem updates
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

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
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
          <div className="rounded-2xl mevo-charting-banner border border-[#8755E8]/45 p-8 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-8 text-white">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#55D8F2] mb-2">
                MEVO QUANT Ecosystem Gateway
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
                Explore dedicated product specifications or open your central account
              </h2>
              <p className="mt-2.5 text-sm sm:text-base text-[#F5F3F8]/80">
                Browse all {PRODUCTS.length} product pages across 8 categories or manage active
                terminal entitlements inside the Customer Dashboard.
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
