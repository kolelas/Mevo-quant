import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Layers,
  Lock,
  ShieldAlert,
} from 'lucide-react';
import {
  LEGACY_PRODUCT_ROUTE_REDIRECTS,
  PRODUCT_FAMILIES,
  PRODUCTS,
} from '../data/products';
import {
  getRelatedProducts,
  resolveProductRoute,
} from '../utils/catalog';
import { StatusLabel } from '../components/ui/StatusLabel';
import { ResilientImage } from '../components/ui/ResilientImage';
import { ProductCard } from '../components/products/ProductCard';
import { ProductFamilyOverviewView } from '../components/products/ProductFamilyOverviewView';
import { useAuth } from '../context/AuthContext';
import { MEVO_BUILD_MODE } from '../config/buildMode';

export function ProductDetailPage() {
  const location = useLocation();
  const { user, hasEntitlement } = useAuth();
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const resolution = resolveProductRoute(
    PRODUCTS,
    PRODUCT_FAMILIES,
    location.pathname,
    LEGACY_PRODUCT_ROUTE_REDIRECTS
  );

  useEffect(() => {
    setOpenFaqIndex(0);
  }, [location.pathname]);

  if (resolution.kind === 'redirect') {
    return <Navigate to={resolution.to} replace />;
  }

  if (resolution.kind === 'family') {
    return (
      <ProductFamilyOverviewView
        family={resolution.family}
        members={resolution.members}
      />
    );
  }

  if (resolution.kind === 'not-found') {
    return (
      <div className="bg-white py-24 px-4 text-center max-w-2xl mx-auto">
        <p className="text-xs font-mono text-[#8755E8] mb-2">404 · Unknown Product Route</p>
        <h1 className="font-display text-3xl font-bold text-[#100D18]">Product not found</h1>
        <p className="mt-3 text-slate-600 leading-relaxed">
          No product specification matches{' '}
          <code className="font-mono text-xs bg-[#F5F3F8] px-2 py-0.5 rounded text-[#241638]">
            {resolution.requestedPath}
          </code>{' '}
          in the MEVO QUANT catalogue.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/products"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Browse All Products</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#100D18] bg-[#F5F3F8] hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors"
          >
            <span>Return Home</span>
          </Link>
        </div>
      </div>
    );
  }

  const { product } = resolution;
  const relatedProducts = getRelatedProducts(PRODUCTS, product, 3);
  const terminalPath = product.integrationEntryPath ?? null;
  const userHasAccess = user
    ? hasEntitlement(product.slug) ||
      (product.slug === 'strategy-lab' && hasEntitlement('strategy-lab')) ||
      (product.slug === 'quant-lab' && hasEntitlement('quant-lab'))
    : false;

  const isStrategyLabInfo = product.slug === 'strategy-lab';
  const isChartingInfo = product.slug === 'charting';
  const isScreenerInfo = product.slug.startsWith('screener-');
  const isCopierInfo = product.slug.startsWith('trade-copier-');
  const heroPanelTheme =
    product.accentTone === 'cyan'
      ? 'mevo-strategy-panel border-[#55D8F2]/40'
      : 'mevo-dark-panel border-[#352252]';

  return (
    <div className="bg-white text-[#100D18]" data-product-slug={product.slug}>
      {/* Section 1: Breadcrumb & Product Introduction Hero */}
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <nav aria-label="Product breadcrumb" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-slate-500">
            <Link to="/products" className="hover:text-[#8755E8] transition-colors font-medium text-slate-600">
              All Products
            </Link>
            {product.familyLabel && product.familyPath && (
              <>
                <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
                <Link to={product.familyPath} className="hover:text-[#8755E8] transition-colors font-medium text-slate-600">
                  {product.familyLabel}
                </Link>
              </>
            )}
            <ChevronRight className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <span className="font-medium text-[#100D18]">{product.name}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-3 text-xs mb-3">
                  <span className="font-medium text-[#8755E8]">{product.categoryLabel}</span>
                  {product.editionLabel && (
                    <>
                      <span className="text-slate-300" aria-hidden="true">·</span>
                      <span className="font-mono text-slate-600">{product.editionLabel}</span>
                    </>
                  )}
                  <span className="text-slate-300" aria-hidden="true">·</span>
                  <StatusLabel status={product.status} surface="light" />
                </div>

                <h1
                  className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]"
                  style={{ textWrap: 'balance' }}
                >
                  {product.name}
                </h1>
                <p className="mt-3 text-sm font-mono text-[#7B3FE4]">
                  {product.introduction.positioning}
                </p>
                <p className="mt-4 text-lg text-slate-700 font-medium leading-snug">
                  {product.tagline}
                </p>
                <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                  {product.fullDescription}
                </p>

                <div className="mt-6 pt-5 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-mono text-slate-500">Intended Audience</p>
                    <p className="text-slate-700 mt-1 leading-relaxed">
                      {product.introduction.audience}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-mono text-slate-500">Availability &amp; Entitlement</p>
                    <p className="text-slate-700 mt-1 leading-relaxed">
                      {product.nextAction.availabilitySummary}
                    </p>
                  </div>
                </div>

                {product.integrationNote && (
                  <div className="mt-6 rounded-xl bg-[#F5F3F8] border border-slate-200 p-4 flex items-start gap-3">
                    <ShieldAlert className="w-5 h-5 text-[#8755E8] shrink-0 mt-0.5" aria-hidden="true" />
                    <div className="text-sm text-slate-700 leading-relaxed">
                      <span className="font-semibold text-[#100D18]">Architecture Boundary: </span>
                      {product.integrationNote}
                    </div>
                  </div>
                )}
              </div>

              {/* Next Actions */}
              <div className="mt-8 flex flex-wrap items-center gap-3.5">
                {terminalPath ? (
                  (MEVO_BUILD_MODE || (user && userHasAccess)) ? (
                    <Link
                      to={terminalPath}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:brightness-110 rounded-lg shadow-[0_0_24px_rgba(135,85,232,0.35)] transition-all whitespace-nowrap"
                    >
                      <span>
                        {isStrategyLabInfo ? 'Launch Strategy Lab Studio' : isChartingInfo ? 'Open Charting Terminal' : isScreenerInfo ? 'Open Screening Terminal' : isCopierInfo ? 'Open Trade Copier Demo' : 'Launch Quant Lab'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  ) : user ? (
                    <Link
                      to="/pricing"
                      className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-amber-950 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>License Required — View Pricing</span>
                    </Link>
                  ) : (
                    <Link
                      to={terminalPath}
                      className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:brightness-110 rounded-lg shadow-[0_0_24px_rgba(135,85,232,0.35)] transition-all whitespace-nowrap"
                    >
                      <span>
                        {isStrategyLabInfo ? 'Open Strategy Lab Application' : isChartingInfo ? 'Open Charting Terminal Preview' : isScreenerInfo ? 'Open Screening Terminal' : isCopierInfo ? 'Open Trade Copier Demo' : 'Access Quant Lab Workspace'}
                      </span>
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Link>
                  )
                ) : (
                  <Link
                    to={MEVO_BUILD_MODE ? '/dashboard' : product.nextAction.primaryPath}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>{MEVO_BUILD_MODE ? 'Open Build Dashboard' : product.nextAction.primaryLabel}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}

                {!MEVO_BUILD_MODE && (
                  <Link
                    to={product.nextAction.secondaryPath}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-[#100D18] bg-[#F5F3F8] hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>{product.nextAction.secondaryLabel}</span>
                  </Link>
                )}

                {terminalPath && (
                  <Link
                    to="/dashboard"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8755E8] hover:text-[#241638] px-2 py-2 whitespace-nowrap"
                  >
                    <span>Customer Dashboard</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Visual & Technical Specifications Summary */}
            <div className="lg:col-span-5 flex">
              <div
                className={`w-full rounded-2xl overflow-hidden border flex flex-col justify-between ${heroPanelTheme}`}
              >
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#241638]">
                  <ResilientImage
                    src={product.heroImage}
                    alt={`${product.name} architectural preview`}
                    className="w-full h-full object-cover"
                    fallbackTitle={product.name}
                  />
                </div>
                <div className="p-6 space-y-2.5 text-white">
                  <p className="text-xs font-mono text-[#55D8F2]">Technical Specifications</p>
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-start justify-between gap-4 text-xs py-1.5 border-b border-white/10 last:border-b-0"
                    >
                      <span className="text-[#F5F3F8]/70 shrink-0">{spec.label}</span>
                      <span className="font-mono text-white text-right">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Overview, Problem Solved & Ecosystem Role */}
      <section className="py-14 bg-[#F5F3F8]/60 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-xl bg-white border border-slate-200 p-7">
            <p className="text-xs font-mono text-[#8755E8] mb-2">Problem Addressed</p>
            <h2 className="font-display text-xl font-bold text-[#100D18]">
              Why {product.name} exists
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {product.introduction.problemSolved}
            </p>
          </div>
          <div className="rounded-xl bg-white border border-slate-200 p-7">
            <p className="text-xs font-mono text-[#8755E8] mb-2">Ecosystem Role</p>
            <h2 className="font-display text-xl font-bold text-[#100D18]">
              How it fits inside MEVO QUANT
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              {product.introduction.ecosystemRole}
            </p>
          </div>
        </div>
      </section>

      {/* Section 3: Core Capabilities & Modules */}
      <section className="py-16 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 space-y-12">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-6">
                Core Capabilities
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {product.features.map((feature) => (
                  <div
                    key={feature.title}
                    className="rounded-xl mevo-dark-panel border border-[#352252] p-6"
                  >
                    <h3 className="font-display text-lg font-semibold text-white">
                      {feature.title}
                    </h3>
                    <p className="text-sm text-[#F5F3F8]/80 mt-2.5 leading-relaxed">
                      {feature.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Modules & Controls */}
            <div>
              <h2 className="font-display text-2xl font-bold text-[#100D18] mb-5">
                Specific Modules &amp; Controls
              </h2>
              <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl bg-white">
                {product.modules.map((mod) => (
                  <div key={mod.name} className="p-5">
                    <h3 className="font-display text-base font-semibold text-[#100D18]">
                      {mod.name}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Benefits, Limitations & Requirements */}
          <div className="lg:col-span-4 space-y-6">
            <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                Key Advantages
              </h3>
              <ul className="space-y-3 text-sm text-slate-700">
                {product.benefits.map((benefit) => (
                  <li key={benefit} className="flex items-start gap-2.5 leading-relaxed">
                    <Check className="w-4 h-4 text-[#8755E8] shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </div>

            {product.limitations && product.limitations.length > 0 && (
              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-6">
                <h3 className="font-display text-lg font-semibold text-amber-950 mb-3">
                  Scope &amp; Edition Limitations
                </h3>
                <ul className="space-y-2.5 text-sm text-amber-900">
                  {product.limitations.map((item) => (
                    <li key={item} className="leading-relaxed">
                      · {item}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-xl bg-white border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                Requirements &amp; Compatibility
              </h3>
              <ul className="space-y-2.5 text-sm text-slate-600">
                {product.systemRequirements.map((req) => (
                  <li key={req} className="leading-relaxed">
                    · {req}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: How It Works & Use Cases */}
      <section className="py-16 bg-[#F5F3F8]/60 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">Workflow</p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-7">
              How {product.name} Works
            </h2>
            <div
              className={`grid grid-cols-1 gap-5 ${
                product.workflowSteps.length >= 4
                  ? 'md:grid-cols-2 lg:grid-cols-4'
                  : 'md:grid-cols-3'
              }`}
            >
              {product.workflowSteps.map((step) => (
                <div
                  key={step.step}
                  className="rounded-xl bg-white border border-slate-200 p-6"
                >
                  <span className="font-mono text-xs font-semibold text-[#8755E8] tabular-nums">
                    {step.step}.
                  </span>
                  <h3 className="font-display text-base font-bold text-[#100D18] mt-2">
                    {step.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    {step.description}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">Practical Application</p>
            <h2 className="font-display text-2xl font-bold text-[#100D18] mb-6">
              Use Cases
            </h2>
            <div
              className={`grid grid-cols-1 gap-6 ${
                product.useCases.length > 1 ? 'md:grid-cols-2' : 'max-w-3xl'
              }`}
            >
              {product.useCases.map((uc) => (
                <div
                  key={uc.title}
                  className="rounded-xl mevo-dark-panel border border-[#352252] p-6 text-white"
                >
                  <h3 className="font-display text-lg font-semibold text-white">{uc.title}</h3>
                  <p className="text-xs text-[#55D8F2] font-mono mt-3">Scenario</p>
                  <p className="text-sm text-[#F5F3F8]/80 mt-1 leading-relaxed">{uc.scenario}</p>
                  <p className="text-xs text-[#AD78FF] font-mono mt-4">Workflow Outcome</p>
                  <p className="text-sm text-[#F5F3F8]/90 mt-1 leading-relaxed">{uc.outcome}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Sibling Editions / Product-Family Differentiation (if in a family) */}
      {product.editionComparison && product.editionComparison.length > 0 && (
        <section className="py-16 border-b border-slate-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="text-xs font-mono text-[#8755E8] mb-1">
                  {product.familyLabel} Family Comparison
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18]">
                  How {product.name} Compares Within This Family
                </h2>
              </div>
              {product.familyPath && (
                <Link
                  to={product.familyPath}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638] whitespace-nowrap"
                >
                  <span>View {product.familyLabel} Overview</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              )}
            </div>

            <div
              className={`grid grid-cols-1 gap-5 ${
                product.editionComparison.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
              }`}
            >
              {product.editionComparison.map((row) => (
                <div
                  key={row.targetPath}
                  className={`rounded-xl p-6 border flex flex-col justify-between ${
                    row.isCurrent
                      ? 'mevo-quant-panel border-[#8755E8] text-white'
                      : 'bg-[#F5F3F8]/70 border-slate-200 text-[#100D18]'
                  }`}
                >
                  <div>
                    <p
                      className={`text-xs font-mono mb-2 ${
                        row.isCurrent ? 'text-[#55D8F2]' : 'text-[#8755E8]'
                      }`}
                    >
                      {row.isCurrent ? 'Current Page' : 'Dedicated Edition'}
                    </p>
                    <h3 className="font-display text-lg font-bold">{row.editionName}</h3>
                    <p
                      className={`text-sm mt-2 leading-relaxed ${
                        row.isCurrent ? 'text-[#F5F3F8]/85' : 'text-slate-600'
                      }`}
                    >
                      {row.summary}
                    </p>
                  </div>
                  <div className="mt-5 pt-4 border-t border-current/15">
                    {row.isCurrent ? (
                      <span className="text-xs font-mono text-[#35D6A0]">
                        Viewing specification
                      </span>
                    ) : (
                      <Link
                        to={row.targetPath}
                        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638]"
                      >
                        <span>Open {row.editionName}</span>
                        <ArrowRight className="w-4 h-4" aria-hidden="true" />
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Section 6: Product FAQs, Licensing, Documentation & Next Action */}
      <section className="py-16 border-b border-slate-200 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#100D18] mb-6">
              {product.name} — Frequently Asked Questions
            </h2>
            <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
              {product.faqs.map((faq, index) => {
                const isOpen = openFaqIndex === index;
                return (
                  <div key={faq.question} className="py-4">
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                      className="w-full flex items-center justify-between gap-4 text-left font-display text-base font-semibold text-[#100D18] cursor-pointer"
                    >
                      <span>{faq.question}</span>
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform ${
                          isOpen ? 'rotate-180 text-[#8755E8]' : 'text-slate-500'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {isOpen && (
                      <p className="mt-3 text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            {!MEVO_BUILD_MODE && (
            <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
              <div className="flex items-center justify-between gap-2 mb-2">
                <h3 className="font-display text-lg font-semibold text-[#100D18]">
                  Licensing &amp; Central Account
                </h3>
                <StatusLabel status={product.status} surface="light" />
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">{product.pricingNote}</p>
              <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-3">
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638]"
                >
                  <span>View Ecosystem Pricing</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
            )}

            <div className="rounded-xl bg-white border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                Documentation &amp; Guides
              </h3>
              <ul className="space-y-3">
                {product.documentationLinks.map((doc) => (
                  <li key={doc.path}>
                    <Link
                      to={doc.path}
                      className="inline-flex items-center gap-2 text-sm font-medium text-[#8755E8] hover:text-[#241638]"
                    >
                      <span>{doc.title}</span>
                      <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Section 7: Related Products (Canonical Routes Only) */}
      <section className="py-16 bg-[#F5F3F8]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono text-[#8755E8] mb-1">Explore Further</p>
              <h2 className="font-display text-2xl font-bold text-[#100D18]">
                Related Ecosystem Products
              </h2>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638]"
            >
              <Layers className="w-4 h-4" aria-hidden="true" />
              <span>Full Product Catalogue</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {relatedProducts.map((related) => (
              <ProductCard key={related.id} product={related} />
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
