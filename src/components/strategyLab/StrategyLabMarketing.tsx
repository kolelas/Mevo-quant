import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Blocks,
  Check,
  Code2,
  CreditCard,
  Layers,
  ShieldCheck,
  Sliders,
  Sparkles,
} from 'lucide-react';
import { StrategyLabTabletPreview } from '../home/LabPreviewMockups';

interface StrategyLabMarketingProps {
  signedInEmail?: string;
  entitlementNotice?: string;
}

type MarketingTabId = 'capabilities' | 'how-to-get' | 'editions' | 'specs';

const TABS: Array<{ id: MarketingTabId; label: string }> = [
  { id: 'capabilities', label: 'Studio Capabilities' },
  { id: 'how-to-get', label: 'How to Get Strategy Lab' },
  { id: 'editions', label: 'Plans & Payment Links' },
  { id: 'specs', label: 'Technical Specifications' },
];

const CAPABILITY_CARDS = [
  {
    icon: Blocks,
    title: 'Visual Strategy Builder',
    description:
      'Construct entry, confirmation, exit, and risk rules using modular nodes covering Trend, Momentum, Volatility, Volume, Price Action, and Logical gates.',
  },
  {
    icon: Sparkles,
    title: 'AI-Assisted Development',
    description:
      'Draft or refine rule logic collaboratively with structured AI proposals that validate cleanly against the Strategy Specification before applying changes.',
  },
  {
    icon: Code2,
    title: 'Direct MQL5 Source Studio',
    description:
      'Work directly in MQL5 source files for Expert Advisors and custom indicators with static syntax checks, volume normalization, and stops-level safeguards.',
  },
  {
    icon: Layers,
    title: 'Quant Lab Export Pipeline',
    description:
      'Package your structured strategy definition, parameter bounds, and canonical specification hash cleanly for historical backtesting and Monte Carlo testing in Quant Lab.',
  },
];

const ACQUISITION_STEPS = [
  {
    step: '01',
    title: 'Select a Plan on the Pricing & Payment Page',
    description:
      'Choose an individual Strategy Lab subscription, the combined Strategy Lab + Quant Lab Research Bundle, or an Enterprise multi-seat plan on the Pricing page.',
    actionLabel: 'Open Pricing & Payment',
    actionPath: '/pricing',
  },
  {
    step: '02',
    title: 'Activate Entitlement on Your Central Account',
    description:
      'Complete payment setup under your single MEVO QUANT account. Licenses are bound centrally—there are no separate product logins or terminal-only credentials.',
    actionLabel: 'Create Central Account',
    actionPath: '/register',
  },
  {
    step: '03',
    title: 'Launch Studio Directly From Strategy Lab',
    description:
      'Once your Strategy Lab license is active, visiting /strategy-lab or launching from your Customer Dashboard opens the full development workspace immediately.',
    actionLabel: 'View Licensing Options',
    actionPath: '/pricing',
  },
];

const EDITION_CARDS = [
  {
    badge: 'Standalone Studio',
    name: 'Strategy Lab Individual',
    audience: 'For MQL5 developers & algorithmic traders',
    summary:
      'Full access to Visual Strategy Building, AI-assisted specification drafting, Custom Indicator Builder, and MQL5 project export.',
    highlights: [
      'Unlimited EA, Strategy & Indicator specifications',
      'Visual <-> JSON Specification synchronization',
      '5-layer structural & static MQL5 validation',
    ],
    ctaLabel: 'Continue to Payment Options',
    ctaPath: '/pricing',
    featured: false,
  },
  {
    badge: 'Recommended Workflow',
    name: 'Strategy Lab + Quant Lab Bundle',
    audience: 'End-to-end build, test, and optimization pipeline',
    summary:
      'Pairs Strategy Lab authoring with Quant Lab backtesting, genetic/exhaustive optimization, Monte Carlo resampling, and walk-forward validation.',
    highlights: [
      'Everything in Strategy Lab Individual',
      'Direct structured package export into Quant Lab',
      'Unified central account entitlement key',
    ],
    ctaLabel: 'View Bundle & Payment Page',
    ctaPath: '/pricing',
    featured: true,
  },
  {
    badge: 'Team & Prop Desk',
    name: 'Enterprise Multi-Seat Plan',
    audience: 'For quantitative desks & systematic teams',
    summary:
      'Organization-wide licensing with multi-seat role management, custom onboarding support, and institutional ecosystem access.',
    highlights: [
      'Multi-seat central governance & audit history',
      'Priority MQL5 engineering & integration review',
      'Custom deployment & SLA terms',
    ],
    ctaLabel: 'Review Enterprise Pricing',
    ctaPath: '/pricing',
    featured: false,
  },
];

const SPEC_ROWS = [
  { label: 'Application Scope', value: 'Strategy, Expert Advisor & Custom Indicator Studio (Non-Charting)' },
  { label: 'Target Platform & Language', value: 'MetaTrader 5 / MQL5' },
  { label: 'Specification Standard', value: 'MEVO Strategy Specification v1.0.0 (JSON Schema Draft 2020-12)' },
  { label: 'Authoring Modes', value: 'Visual Node Builder, AI Collaboration, Direct MQL5 Editor' },
  { label: 'Execution & Risk Safeguards', value: 'Volume Step Normalization, Stops-Level Checks, Session & Spread Filters' },
  { label: 'Downstream Integration', value: 'Deterministic Export Package to MEVO Quant Lab' },
];

export function StrategyLabMarketing({
  signedInEmail,
  entitlementNotice,
}: StrategyLabMarketingProps) {
  const [activeTab, setActiveTab] = useState<MarketingTabId>('capabilities');

  return (
    <div className="bg-white text-[#100D18]">
      {/* Hero Section */}
      <section className="border-b border-slate-200 bg-white py-12 lg:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {signedInEmail && (
            <div className="mb-8 rounded-xl bg-[#F5F3F8] border border-[#8755E8]/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CreditCard className="w-5 h-5 text-[#8755E8] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="text-sm text-slate-700">
                  <span className="font-semibold text-[#100D18]">
                    Signed in as {signedInEmail}:
                  </span>{' '}
                  {entitlementNotice ||
                    'Your account does not currently include an active Strategy Lab license. Review the plans below or proceed to Pricing & Payment to unlock access.'}
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Go to Payment Page</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center px-4 py-2 text-xs font-medium text-[#100D18] bg-white border border-slate-200 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>My Dashboard</span>
                </Link>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7">
              <p className="text-sm font-medium text-[#8755E8] mb-3">
                MEVO Strategy Lab · Strategy, EA &amp; Indicator Studio
              </p>

              <h1
                className="font-display font-bold tracking-tight text-[#0B0D24] leading-[1.08]"
                style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.4rem)', textWrap: 'balance' }}
              >
                Build Systematic Trading Strategies, Expert Advisors &amp; Custom Indicators
              </h1>

              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Strategy Lab is a dedicated MetaTrader 5 engineering studio combining visual rule
                design, AI-collaborative synthesis, and direct MQL5 code validation on one
                authoritative Strategy Specification. Built strictly for strategy development—kept
                cleanly separate from charting.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-[#8755E8] to-[#5E72EB] hover:brightness-110 rounded-xl shadow-[0_12px_28px_-8px_rgba(135,85,232,0.55)] transition-all whitespace-nowrap"
                >
                  <span>Get Strategy Lab — View Payment &amp; Plans</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/products/quant-lab"
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#100D18] bg-[#F5F3F8] hover:bg-slate-200 border border-slate-200 rounded-xl transition-colors whitespace-nowrap"
                >
                  <span>See Quant Lab Workflow</span>
                </Link>
              </div>

              <div className="mt-8 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="font-mono text-xs text-[#8755E8]">Shared Foundation</p>
                  <p className="font-display font-semibold text-[#100D18] mt-1">
                    Visual + AI + MQL5
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#8755E8]">Target Environment</p>
                  <p className="font-display font-semibold text-[#100D18] mt-1">
                    MetaTrader 5 Native
                  </p>
                </div>
                <div>
                  <p className="font-mono text-xs text-[#8755E8]">Account Licensing</p>
                  <p className="font-display font-semibold text-[#100D18] mt-1">
                    Single Central MEVO Key
                  </p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-2xl mevo-strategy-panel p-6 sm:p-7 border border-[#55D8F2]/30 text-white">
                <StrategyLabTabletPreview />
                <div className="mt-6 pt-5 border-t border-[#1E2A45] grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-mono text-[#55D8F2]">Specification Engine</p>
                    <p className="mt-1 text-[#F5F3F8]/80">JSON Schema Draft 2020-12</p>
                  </div>
                  <div>
                    <p className="font-mono text-[#55D8F2]">Studio Focus</p>
                    <p className="mt-1 text-[#F5F3F8]/80">Non-Charting Development</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Tabs Section: Info, Acquisition Steps & Payment Links */}
      <section className="py-14 bg-[#F5F3F8]/65 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="space-y-5 mb-8">
            <div>
              <p className="text-xs font-mono uppercase tracking-wider text-[#8755E8]">
                Product Guide &amp; Acquisition
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mt-1.5">
                Explore Strategy Lab &amp; Choose Your Path to Access
              </h2>
            </div>

            <div
              role="tablist"
              aria-label="Strategy Lab information and payment navigation tabs"
              className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-slate-200 shadow-xs max-w-full"
            >
              {TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    id={`tab-${tab.id}`}
                    aria-selected={selected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTab(tab.id)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      selected
                        ? 'bg-[#241638] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#100D18] hover:bg-[#F5F3F8]'
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tab Panel 1: Capabilities */}
          {activeTab === 'capabilities' && (
            <div
              role="tabpanel"
              id="panel-capabilities"
              aria-labelledby="tab-capabilities"
              className="space-y-6"
            >
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {CAPABILITY_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.title}
                      className="rounded-2xl mevo-dark-panel border border-[#352252] p-6 sm:p-7 text-white"
                    >
                      <div className="w-10 h-10 rounded-xl bg-[#8755E8]/25 border border-[#8755E8]/50 flex items-center justify-center text-[#55D8F2] mb-4">
                        <Icon className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <h3 className="font-display text-xl font-bold">{card.title}</h3>
                      <p className="mt-2.5 text-sm text-[#F5F3F8]/80 leading-relaxed">
                        {card.description}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-2xl bg-white border border-slate-200 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-display text-lg font-bold text-[#100D18]">
                    Ready to unlock Strategy Lab on your account?
                  </h3>
                  <p className="text-sm text-slate-600 mt-1">
                    Compare standalone and bundled packages on the MEVO QUANT Pricing &amp; Payment
                    page.
                  </p>
                </div>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Proceed to Pricing &amp; Payment</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {/* Tab Panel 2: How to Get Strategy Lab */}
          {activeTab === 'how-to-get' && (
            <div
              role="tabpanel"
              id="panel-how-to-get"
              aria-labelledby="tab-how-to-get"
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {ACQUISITION_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-2xl bg-white border border-slate-200 p-6 sm:p-7 flex flex-col justify-between"
                >
                  <div>
                    <span className="font-mono text-xs font-semibold text-[#8755E8]">
                      Step {item.step}
                    </span>
                    <h3 className="font-display text-xl font-bold text-[#100D18] mt-2">
                      {item.title}
                    </h3>
                    <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <div className="mt-6 pt-5 border-t border-slate-100">
                    <Link
                      to={item.actionPath}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-[#8755E8] hover:text-[#241638] transition-colors"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tab Panel 3: Plans & Payment Links */}
          {activeTab === 'editions' && (
            <div
              role="tabpanel"
              id="panel-editions"
              aria-labelledby="tab-editions"
              className="grid grid-cols-1 lg:grid-cols-3 gap-6"
            >
              {EDITION_CARDS.map((edition) => (
                <div
                  key={edition.name}
                  className={`rounded-2xl p-7 flex flex-col justify-between border ${
                    edition.featured
                      ? 'mevo-dark-panel border-[#8755E8] text-white'
                      : 'bg-white border-slate-200 text-[#100D18]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-mono ${
                        edition.featured ? 'text-[#55D8F2]' : 'text-[#8755E8]'
                      }`}
                    >
                      {edition.badge}
                    </p>
                    <h3 className="font-display text-xl font-bold mt-2">{edition.name}</h3>
                    <p
                      className={`text-xs mt-1 ${
                        edition.featured ? 'text-[#F5F3F8]/70' : 'text-slate-500'
                      }`}
                    >
                      {edition.audience}
                    </p>
                    <p
                      className={`mt-4 text-sm leading-relaxed ${
                        edition.featured ? 'text-[#F5F3F8]/85' : 'text-slate-600'
                      }`}
                    >
                      {edition.summary}
                    </p>
                    <ul className="mt-5 pt-5 border-t border-current/15 space-y-2.5 text-sm">
                      {edition.highlights.map((h) => (
                        <li key={h} className="flex items-start gap-2">
                          <Check
                            className={`w-4 h-4 shrink-0 mt-0.5 ${
                              edition.featured ? 'text-[#35D6A0]' : 'text-[#8755E8]'
                            }`}
                            aria-hidden="true"
                          />
                          <span className={edition.featured ? 'text-[#F5F3F8]/90' : 'text-slate-700'}>
                            {h}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="mt-7">
                    <Link
                      to={edition.ctaPath}
                      className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg transition-colors ${
                        edition.featured
                          ? 'bg-[#8755E8] hover:bg-[#AD78FF] text-white'
                          : 'bg-[#100D18] hover:bg-[#241638] text-white'
                      }`}
                    >
                      <span>{edition.ctaLabel}</span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Tab Panel 4: Technical Specifications */}
          {activeTab === 'specs' && (
            <div
              role="tabpanel"
              id="panel-specs"
              aria-labelledby="tab-specs"
              className="rounded-2xl bg-white border border-slate-200 overflow-hidden"
            >
              <div className="p-6 sm:p-7 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <Sliders className="w-5 h-5 text-[#8755E8]" aria-hidden="true" />
                  <div>
                    <h3 className="font-display text-lg font-bold text-[#100D18]">
                      Strategy Lab Architecture &amp; Validation Profile
                    </h3>
                    <p className="text-xs text-slate-500">
                      Authoritative MetaTrader 5 specification engineering standards
                    </p>
                  </div>
                </div>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <span>Go to Pricing &amp; Payment</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
              <dl className="divide-y divide-slate-200">
                {SPEC_ROWS.map((row) => (
                  <div
                    key={row.label}
                    className="px-6 sm:px-7 py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 text-sm"
                  >
                    <dt className="sm:col-span-4 font-medium text-slate-600">{row.label}</dt>
                    <dd className="sm:col-span-8 font-mono text-xs sm:text-sm text-[#100D18]">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </section>

      {/* Bottom Payment & Ecosystem CTA */}
      <section className="py-14 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-2xl mevo-dark-panel border border-[#352252] p-8 sm:p-10 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="max-w-2xl">
              <div className="inline-flex items-center gap-2 text-xs font-mono text-[#55D8F2] mb-2">
                <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                <span>Unified Central Entitlements</span>
              </div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold">
                One MEVO QUANT Account Unlocks Your Licensed Modules
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#F5F3F8]/80 leading-relaxed">
                Select a standalone Strategy Lab license or a combined Strategy Lab + Quant Lab
                package on our pricing and payment page to enable studio access automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/pricing"
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-xl transition-colors whitespace-nowrap"
              >
                <span>Open Pricing &amp; Payment Page</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#F5F3F8] border border-[#352252] hover:border-[#8755E8] rounded-xl transition-colors whitespace-nowrap"
              >
                <span>Create Account</span>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
