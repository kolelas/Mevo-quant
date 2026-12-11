import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, ShieldAlert } from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { getProductBySlug } from '../utils/catalog';
import { StatusLabel } from '../components/ui/StatusLabel';
import { ResilientImage } from '../components/ui/ResilientImage';

export function ProductDetailPage() {
  const { slug = '' } = useParams();
  const product = getProductBySlug(PRODUCTS, slug);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  if (!product) {
    return (
      <div className="bg-white py-24 px-4 text-center max-w-2xl mx-auto">
        <h1 className="font-display text-3xl font-bold text-[#100D18]">Product not found</h1>
        <p className="mt-3 text-slate-600">
          The requested product specification could not be located in the MEVO QUANT catalogue.
        </p>
        <Link
          to="/products"
          className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Return to Catalogue</span>
        </Link>
      </div>
    );
  }

  return (
    <div className="bg-white text-[#100D18]">
      {/* Breadcrumb + Product Hero */}
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#8755E8] transition-colors"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              <span>All Products</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-3 text-xs mb-3">
                <span className="font-medium text-[#8755E8]">{product.categoryLabel}</span>
                <span className="text-slate-300" aria-hidden="true">·</span>
                <StatusLabel status={product.status} surface="light" />
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]">
                {product.name}
              </h1>
              <p className="mt-4 text-lg text-slate-700 font-medium">{product.tagline}</p>
              <p className="mt-4 text-base text-slate-600 leading-relaxed max-w-2xl">
                {product.fullDescription}
              </p>

              {product.integrationNote && (
                <div className="mt-6 rounded-xl bg-[#F5F3F8] border border-slate-200 p-4 flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-[#8755E8] shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="text-sm text-slate-700 leading-relaxed">
                    <span className="font-semibold text-[#100D18]">Integration Architecture: </span>
                    {product.integrationNote}
                  </div>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-4">
                {product.slug === 'strategy-lab' && (
                  <Link
                    to="/strategy-lab"
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-gradient-to-r from-[#6D28D9] to-[#4F46E5] hover:brightness-110 rounded-lg shadow-[0_0_24px_rgba(135,85,232,0.4)] transition-all whitespace-nowrap"
                  >
                    <span>Open Strategy Lab Studio</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                )}
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>
                    {product.status === 'Available'
                      ? 'Get Started'
                      : 'Request Release Updates'}
                  </span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <Link
                  to="/pricing"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium text-[#100D18] bg-[#F5F3F8] hover:bg-slate-200 border border-slate-200 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>View Licensing Info</span>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 flex">
              <div className="w-full rounded-2xl overflow-hidden mevo-dark-panel border border-[#352252] flex flex-col justify-between">
                <div className="aspect-[4/3] w-full overflow-hidden border-b border-[#241638]">
                  <ResilientImage
                    src={product.heroImage}
                    alt={`${product.name} architectural preview`}
                    className="w-full h-full object-cover"
                    fallbackTitle={product.name}
                  />
                </div>
                <div className="p-6 space-y-3">
                  <p className="text-xs font-mono text-[#55D8F2]">Technical Profile</p>
                  {product.specs.map((spec) => (
                    <div
                      key={spec.label}
                      className="flex items-center justify-between gap-4 text-xs py-1.5 border-b border-[#241638] last:border-b-0"
                    >
                      <span className="text-[#F5F3F8]/65">{spec.label}</span>
                      <span className="font-mono text-white text-right">{spec.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Features & Benefits */}
      <section className="py-16 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
              Core Capabilities
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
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

          <div className="lg:col-span-4 space-y-8">
            <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                Key Benefits
              </h3>
              <ul className="space-y-3 text-sm text-slate-700">
                {product.benefits.map((benefit) => (
                  <li key={benefit} className="leading-relaxed">
                    · {benefit}
                  </li>
                ))}
              </ul>
            </div>

            {product.systemRequirements && (
              <div className="rounded-xl bg-white border border-slate-200 p-6">
                <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                  System Requirements
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  {product.systemRequirements.map((req) => (
                    <li key={req}>· {req}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Editions & Sub-Modules (if present) */}
      {product.editions && product.editions.length > 0 && (
        <section className="py-16 border-b border-slate-200 bg-[#F5F3F8]/60">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
              Editions & Licensing Breakdown
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {product.editions.map((edition) => (
                <div
                  key={edition.id}
                  className="rounded-xl mevo-dark-panel border border-[#352252] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs mb-3">
                      <span className="font-mono text-[#55D8F2]">{edition.entitlementCode}</span>
                      <StatusLabel status={edition.status} surface="dark" />
                    </div>
                    <h3 className="font-display text-xl font-bold text-white">{edition.name}</h3>
                    <p className="text-xs text-[#AD78FF] mt-1">{edition.targetAudience}</p>
                    <p className="text-sm text-[#F5F3F8]/80 mt-3 leading-relaxed">
                      {edition.summary}
                    </p>
                    <ul className="mt-5 pt-4 border-t border-[#241638] space-y-2 text-xs text-[#F5F3F8]/80">
                      {edition.highlights.map((item) => (
                        <li key={item}>· {item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-6 pt-4 border-t border-[#241638] flex items-center justify-between text-xs">
                    <span className="text-[#F5F3F8]/60">Pricing</span>
                    <span className="font-mono text-white">{edition.pricingPlaceholder}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Licensing Note + Documentation + FAQs */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-[#100D18] mb-6">
              Frequently Asked Questions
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
                      className="w-full flex items-center justify-between gap-4 text-left font-display text-base font-semibold text-[#100D18]"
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
            <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18]">
                Pricing & Entitlement Notice
              </h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{product.pricingNote}</p>
            </div>

            <div className="rounded-xl bg-white border border-slate-200 p-6">
              <h3 className="font-display text-lg font-semibold text-[#100D18] mb-4">
                Related Documentation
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
    </div>
  );
}
