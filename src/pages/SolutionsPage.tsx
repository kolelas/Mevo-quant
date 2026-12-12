import { Link } from 'react-router-dom';
import { ArrowRight, GitMerge, ShieldCheck, Layers } from 'lucide-react';
import { INTEGRATION_CONTRACTS } from '../data/products';

const USER_PROFILES = [
  {
    title: 'Systematic & Quantitative Traders',
    description:
      'Validate hypotheses in Quant Lab with walk-forward windows and Monte Carlo distributions before assigning capital.',
    recommendedPath: '/products/quant-lab',
    cta: 'Explore Quant Lab',
  },
  {
    title: 'MQL5 & Expert Advisor Developers',
    description:
      'Combine visual rule composition, AI synthesis, and strict MQL5 syntax & broker validation inside Strategy Lab.',
    recommendedPath: '/products/strategy-lab',
    cta: 'Explore Strategy Lab',
    secondaryPath: '/strategy-lab',
    secondaryCta: 'Open Studio App',
  },
  {
    title: 'Multi-Account Managers & Desks',
    description:
      'Synchronize master execution across follower accounts using Starter, Pro, and Institutional Trade Copier editions.',
    recommendedPath: '/products/trade-copiers',
    cta: 'Compare Trade Copiers',
  },
];

export function SolutionsPage() {
  return (
    <div className="bg-white text-[#100D18]">
      <section className="border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#8755E8] mb-2">
              Solutions & Ecosystem Architecture
            </p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]">
              Decoupled applications unified by shared identity and quantitative rigor
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              MEVO QUANT deliberately separates strategy authoring, quantitative validation, live
              market charting, and account execution into independent applications that exchange
              structured artifacts cleanly.
            </p>
          </div>
        </div>
      </section>

      {/* Workflow Architecture */}
      <section className="py-16 border-b border-slate-200 bg-[#F5F3F8]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
            The Four-Stage Engineering Loop
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="rounded-xl mevo-dark-panel border border-[#352252] p-7">
              <div className="flex items-center gap-2 text-xs font-mono text-[#55D8F2] mb-3">
                <Layers className="w-4 h-4" aria-hidden="true" />
                <span>01 → 02 · Authoring to Verification</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Strategy Lab feeds Quant Lab
              </h3>
              <p className="text-sm text-[#F5F3F8]/80 mt-3 leading-relaxed">
                Draft rules visually or in MQL5 within Strategy Lab. Rather than relying on single
                curve-fitted backtests, export strategy parameters into Quant Lab for isolated
                walk-forward and Monte Carlo testing.
              </p>
            </div>

            <div className="rounded-xl mevo-dark-panel border border-[#352252] p-7">
              <div className="flex items-center gap-2 text-xs font-mono text-[#AD78FF] mb-3">
                <GitMerge className="w-4 h-4" aria-hidden="true" />
                <span>03 → 04 · Stress Test to Refinement</span>
              </div>
              <h3 className="font-display text-xl font-bold text-white">
                Quant Lab informs Strategy Improvement
              </h3>
              <p className="text-sm text-[#F5F3F8]/80 mt-3 leading-relaxed">
                Diagnose parameter cliffs, regime sensitivity, and execution slippage in Quant Lab,
                then iterate rules inside Strategy Lab before releasing updated Expert Advisors or
                routing through Trade Copiers.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Integration Boundaries Table */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-sm font-medium text-[#8755E8] mb-1">
                Integration Readiness
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18]">
                Independent Application Contracts
              </h2>
            </div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#8755E8]" aria-hidden="true" />
              <span>Central Identity & Entitlement Boundary</span>
            </div>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-xl">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#100D18] text-white text-xs font-mono">
                  <th className="py-3.5 px-4 font-semibold">Product</th>
                  <th className="py-3.5 px-4 font-semibold">Runtime Model</th>
                  <th className="py-3.5 px-4 font-semibold">Authentication Contract</th>
                  <th className="py-3.5 px-4 font-semibold">API Boundary</th>
                  <th className="py-3.5 px-4 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {INTEGRATION_CONTRACTS.map((contract) => (
                  <tr key={contract.productId} className="hover:bg-[#F5F3F8]/50">
                    <td className="py-3.5 px-4 font-display font-semibold text-[#100D18]">
                      {contract.productName}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{contract.runtimeModel}</td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                      {contract.authProtocol}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-[#8755E8]">
                      {contract.entitlementEndpoint}
                    </td>
                    <td className="py-3.5 px-4 text-xs font-medium text-slate-700">
                      {contract.integrationState}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Trader & Desk Profiles */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
            Built for Distinct Trading Disciplines
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {USER_PROFILES.map((profile) => (
              <div
                key={profile.title}
                className="rounded-xl bg-white border border-slate-200 p-6 flex flex-col justify-between"
              >
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#100D18]">
                    {profile.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2.5 leading-relaxed">
                    {profile.description}
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                  <Link
                    to={profile.recommendedPath}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8755E8] hover:text-[#241638]"
                  >
                    <span>{profile.cta}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                  {'secondaryPath' in profile && profile.secondaryPath && (
                    <Link
                      to={profile.secondaryPath}
                      className="text-xs font-medium text-slate-600 hover:text-[#100D18]"
                    >
                      {profile.secondaryCta}
                    </Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
