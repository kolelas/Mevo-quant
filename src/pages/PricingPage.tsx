import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info } from 'lucide-react';
import { PRICING_TIERS } from '../data/pricing';
import { PRODUCTS } from '../data/products';

export function PricingPage() {
  const [cadence, setCadence] = useState<'monthly' | 'annual'>('monthly');
  const copierEditions = PRODUCTS.filter((p) => p.familyId === 'trade-copiers');

  return (
    <div className="bg-white text-[#100D18]">
      <section className="border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">
                Pricing & Entitlements
              </p>
              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]">
                Modular licensing designed for independent tools and bundles
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Final commercial figures are not yet published. This page documents our planned
                subscription structure and entitlement boundaries prior to Phase 3 billing
                activation.
              </p>
            </div>

            {/* Cadence Toggle */}
            <div
              role="group"
              aria-label="Billing cadence preview"
              className="inline-flex items-center p-1 bg-[#F5F3F8] border border-slate-200 rounded-lg shrink-0"
            >
              <button
                type="button"
                onClick={() => setCadence('monthly')}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  cadence === 'monthly'
                    ? 'bg-[#241638] text-white'
                    : 'text-slate-600 hover:text-[#100D18]'
                }`}
              >
                Monthly Preview
              </button>
              <button
                type="button"
                onClick={() => setCadence('annual')}
                className={`px-4 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  cadence === 'annual'
                    ? 'bg-[#241638] text-white'
                    : 'text-slate-600 hover:text-[#100D18]'
                }`}
              >
                Annual Preview
              </button>
            </div>
          </div>

          <div className="mt-8 rounded-xl bg-[#F5F3F8] border border-slate-200 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-[#8755E8] shrink-0 mt-0.5" aria-hidden="true" />
            <p className="text-sm text-slate-700">
              Commercial checkout is intentionally disabled during Phase 1–2. No simulated
              payments or unconfirmed pricing commitments are processed here.
            </p>
          </div>
        </div>
      </section>

      {/* Tiers Grid */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {PRICING_TIERS.map((tier) => (
            <div
              key={tier.id}
              className={`rounded-2xl p-8 flex flex-col justify-between border ${
                tier.highlighted
                  ? 'mevo-dark-panel border-[#8755E8] text-white'
                  : 'bg-white border-slate-200 text-[#100D18]'
              }`}
            >
              <div>
                <p
                  className={`text-xs font-medium mb-2 ${
                    tier.highlighted ? 'text-[#55D8F2]' : 'text-[#8755E8]'
                  }`}
                >
                  {tier.statusLabel}
                </p>
                <h2 className="font-display text-2xl font-bold">{tier.name}</h2>
                <p
                  className={`text-xs mt-1 ${
                    tier.highlighted ? 'text-[#F5F3F8]/70' : 'text-slate-500'
                  }`}
                >
                  {tier.audience}
                </p>

                <div className="mt-6">
                  <span className="font-mono text-3xl font-bold tabular-nums">
                    {cadence === 'monthly' ? tier.monthlyPlaceholder : tier.annualPlaceholder}
                  </span>
                  <span
                    className={`ml-2 text-xs ${
                      tier.highlighted ? 'text-[#F5F3F8]/60' : 'text-slate-500'
                    }`}
                  >
                    ({cadence} schedule placeholder)
                  </span>
                </div>

                <p
                  className={`text-sm mt-4 leading-relaxed ${
                    tier.highlighted ? 'text-[#F5F3F8]/80' : 'text-slate-600'
                  }`}
                >
                  {tier.description}
                </p>

                <div
                  className={`mt-6 pt-6 border-t ${
                    tier.highlighted ? 'border-[#352252]' : 'border-slate-200'
                  }`}
                >
                  <p className="text-xs font-semibold mb-3">Included Modules</p>
                  <ul className="space-y-2 text-sm mb-5">
                    {tier.includedProducts.map((item) => (
                      <li
                        key={item}
                        className={tier.highlighted ? 'text-[#55D8F2]' : 'text-[#8755E8]'}
                      >
                        · {item}
                      </li>
                    ))}
                  </ul>
                  <p className="text-xs font-semibold mb-3">Entitlement Scope</p>
                  <ul className="space-y-2 text-sm">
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
              </div>

              <div className="mt-8">
                <Link
                  to={tier.ctaPath}
                  className={`w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-lg transition-colors ${
                    tier.highlighted
                      ? 'bg-[#8755E8] hover:bg-[#AD78FF] text-white'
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
      </section>

      {/* Trade Copier Editions Comparison */}
      {copierEditions.length > 0 && (
        <section className="py-16 bg-[#F5F3F8]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-2">
                  Trade Copier Edition Entitlement Matrix
                </h2>
                <p className="text-sm text-slate-600 max-w-2xl">
                  Trade Copiers will launch across three structured licensing editions tied to
                  central MEVO account keys, each with its own dedicated product page.
                </p>
              </div>
              <Link
                to="/products/trade-copiers"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap shrink-0"
              >
                <span>Compare All Copier Editions</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {copierEditions.map((edition) => (
                <div
                  key={edition.id}
                  className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs mb-2">
                      <span className="font-mono text-[#8755E8]">
                        {edition.entitlementCode ?? edition.editionLabel}
                      </span>
                      <span className="text-slate-500">{edition.status}</span>
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#100D18]">
                      {edition.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-2">{edition.shortDescription}</p>
                    <ul className="mt-4 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-700">
                      {edition.highlights.map((h) => (
                        <li key={h}>· {h}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                    <p className="font-mono text-xs text-slate-500">{edition.pricingNote}</p>
                    <Link
                      to={edition.canonicalPath}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8755E8] hover:text-[#241638]"
                    >
                      <span>View {edition.name}</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
