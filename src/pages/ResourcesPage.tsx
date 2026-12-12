import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookOpen, ChevronDown, Search, ArrowRight } from 'lucide-react';
import { GENERAL_FAQS, RESOURCES } from '../data/resources';
import { PRODUCT_FAMILIES, PRODUCTS } from '../data/products';
import { ResourceKind } from '../types/ecosystem';
import { filterResources, getProductCanonicalPath } from '../utils/catalog';

const KINDS: (ResourceKind | 'All')[] = [
  'All',
  'Documentation',
  'Tutorial',
  'MEVO Academy',
  'Article',
  'Product Update',
];

export function ResourcesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedKind, setSelectedKind] = useState<ResourceKind | 'All'>('All');
  const [query, setQuery] = useState('');
  const [activeSlug, setActiveSlug] = useState<string>(
    searchParams.get('item') || RESOURCES[0].slug
  );
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  useEffect(() => {
    const paramSlug = searchParams.get('item');
    if (paramSlug) {
      setActiveSlug(paramSlug);
    }
  }, [searchParams]);

  const filtered = useMemo(
    () => filterResources(RESOURCES, selectedKind, query),
    [selectedKind, query]
  );

  const selectedArticle =
    RESOURCES.find((r) => r.slug === activeSlug) ?? filtered[0] ?? RESOURCES[0];

  function selectArticle(slug: string) {
    setActiveSlug(slug);
    setSearchParams({ item: slug });
  }

  return (
    <div className="bg-white text-[#100D18]">
      <section className="border-b border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <p className="text-sm font-medium text-[#8755E8] mb-2">
            Documentation, Tutorials & MEVO Academy
          </p>
          <h1 className="font-display text-4xl font-bold tracking-tight text-[#100D18]">
            MEVO QUANT Resource Hub
          </h1>
          <p className="mt-3 text-base text-slate-600 max-w-2xl">
            Technical documentation, quantitative methodology guides, MQL5 engineering standards,
            and platform announcements.
          </p>

          <div className="mt-8 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F5F3F8] rounded-lg">
              {KINDS.map((kind) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => setSelectedKind(kind)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    selectedKind === kind
                      ? 'bg-[#241638] text-white'
                      : 'text-slate-600 hover:text-[#100D18]'
                  }`}
                >
                  {kind}
                </button>
              ))}
            </div>

            <div className="relative w-full lg:w-80">
              <label htmlFor="resource-search" className="sr-only">
                Search resources
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="resource-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search docs, academy, or updates..."
                className="w-full pl-10 pr-4 py-2 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Split Master-Detail Reader */}
      <section className="py-14 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-5 space-y-3">
            {filtered.length === 0 ? (
              <div className="rounded-xl border border-slate-200 p-6 text-sm text-slate-600">
                No matching resources found. Clear search terms to view all items.
              </div>
            ) : (
              filtered.map((item) => {
                const isSelected = item.slug === selectedArticle.slug;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectArticle(item.slug)}
                    className={`w-full text-left rounded-xl p-5 border transition-colors ${
                      isSelected
                        ? 'mevo-dark-panel border-[#8755E8] text-white'
                        : 'bg-white border-slate-200 hover:border-[#8755E8] text-[#100D18]'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 text-xs mb-2 ${
                        isSelected ? 'text-[#55D8F2]' : 'text-[#8755E8]'
                      }`}
                    >
                      <span className="font-medium">{item.kind}</span>
                      <span aria-hidden="true">·</span>
                      <span className={isSelected ? 'text-[#F5F3F8]/65' : 'text-slate-500'}>
                        {item.readTime}
                      </span>
                    </div>
                    <h2 className="font-display text-base font-semibold">{item.title}</h2>
                    <p
                      className={`text-xs mt-1.5 line-clamp-2 ${
                        isSelected ? 'text-[#F5F3F8]/75' : 'text-slate-600'
                      }`}
                    >
                      {item.summary}
                    </p>
                  </button>
                );
              })
            )}
          </div>

          <div className="lg:col-span-7">
            <article className="rounded-2xl border border-slate-200 bg-[#F5F3F8]/40 p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mb-3">
                <span className="font-medium text-[#8755E8]">{selectedArticle.kind}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedArticle.category}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedArticle.publishedDate}</span>
                <span aria-hidden="true">·</span>
                <span>{selectedArticle.readTime}</span>
              </div>

              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18]">
                {selectedArticle.title}
              </h2>

              <div className="mt-6 space-y-4 text-base text-slate-700 leading-relaxed">
                {selectedArticle.body.map((paragraph, idx) => (
                  <p key={idx}>{paragraph}</p>
                ))}
              </div>

              {selectedArticle.relatedProductSlug && (
                <div className="mt-8 pt-6 border-t border-slate-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-sm text-slate-600">
                    <BookOpen className="w-4 h-4 text-[#8755E8]" aria-hidden="true" />
                    <span>Related Product Specification</span>
                  </div>
                  <Link
                    to={
                      PRODUCT_FAMILIES.find((f) => f.slug === selectedArticle.relatedProductSlug)
                        ?.canonicalPath ??
                      getProductCanonicalPath(PRODUCTS, selectedArticle.relatedProductSlug)
                    }
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#8755E8] hover:text-[#241638]"
                  >
                    <span>Open Product Page</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              )}
            </article>
          </div>
        </div>
      </section>

      {/* General FAQs */}
      <section className="py-16">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
            Ecosystem Frequently Asked Questions
          </h2>
          <div className="divide-y divide-slate-200 border-t border-b border-slate-200">
            {GENERAL_FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.question} className="py-4">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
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
      </section>
    </div>
  );
}
