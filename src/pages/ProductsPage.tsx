import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, RotateCcw, ArrowRight } from 'lucide-react';
import { PRODUCT_CATEGORIES, PRODUCT_FAMILIES, PRODUCTS } from '../data/products';
import { ProductCategoryId, ProductStatus } from '../types/ecosystem';
import { filterProducts, summarizeCatalogueCounts } from '../utils/catalog';
import { ProductCard } from '../components/products/ProductCard';

const STATUS_OPTIONS: (ProductStatus | 'all')[] = [
  'all',
  'Available',
  'In Development',
  'Coming Soon',
];

export function ProductsPage() {
  const [selectedCategory, setSelectedCategory] = useState<ProductCategoryId | 'all'>('all');
  const [selectedStatus, setSelectedStatus] = useState<ProductStatus | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const summary = useMemo(() => summarizeCatalogueCounts(PRODUCTS), []);

  const filteredProducts = useMemo(
    () =>
      filterProducts(PRODUCTS, {
        categoryId: selectedCategory,
        status: selectedStatus,
        query: searchQuery,
      }),
    [selectedCategory, selectedStatus, searchQuery]
  );

  const hasActiveFilters =
    selectedCategory !== 'all' || selectedStatus !== 'all' || searchQuery.trim() !== '';

  function resetFilters() {
    setSelectedCategory('all');
    setSelectedStatus('all');
    setSearchQuery('');
  }

  return (
    <div className="bg-white text-[#100D18]">
      {/* Page Header */}
      <section className="border-b border-slate-200 bg-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <div className="max-w-2xl">
              <p className="text-sm font-medium text-[#8755E8] mb-2">Product Catalogue</p>
              <h1 className="font-display text-4xl font-bold tracking-tight text-[#100D18]">
                MEVO QUANT Ecosystem Products &amp; Editions
              </h1>
              <p className="mt-4 text-base text-slate-600 leading-relaxed">
                Every platform, Trade Copier tier, asset-class Market Screener, Expert Advisor
                architecture, indicator suite, and signal channel has its own dedicated URL and
                detailed product page.
              </p>
            </div>

            <div className="grid grid-cols-3 gap-6 border border-slate-200 rounded-xl p-5 bg-[#F5F3F8]/70 shrink-0">
              <div>
                <p className="text-xs text-slate-500">Product Pages</p>
                <p className="font-mono text-xl font-semibold text-[#100D18] mt-1 tabular-nums">
                  {summary.total}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">In Development</p>
                <p className="font-mono text-xl font-semibold text-[#8755E8] mt-1 tabular-nums">
                  {summary.inDevelopment}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Coming Soon</p>
                <p className="font-mono text-xl font-semibold text-slate-700 mt-1 tabular-nums">
                  {summary.comingSoon}
                </p>
              </div>
            </div>
          </div>

          {/* Family Comparison Quick Links */}
          <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4">
            {PRODUCT_FAMILIES.map((family) => (
              <Link
                key={family.id}
                to={family.canonicalPath}
                className="rounded-xl border border-slate-200 bg-[#F5F3F8]/60 hover:border-[#8755E8] px-4 py-3 flex items-center justify-between gap-3 transition-colors"
              >
                <div>
                  <p className="text-[11px] font-mono text-[#8755E8]">Compare Editions</p>
                  <p className="font-display text-sm font-semibold text-[#100D18]">{family.name}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#8755E8] shrink-0" aria-hidden="true" />
              </Link>
            ))}
          </div>

          {/* Interactive Search & Filter Bar */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
            <div className="lg:col-span-4 relative">
              <label htmlFor="catalogue-search" className="sr-only">
                Search products, editions, or capabilities
              </label>
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                id="catalogue-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products or editions..."
                className="w-full pl-10 pr-4 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#100D18] placeholder:text-slate-400 focus:border-[#8755E8] focus:outline-none"
              />
            </div>

            <div className="lg:col-span-3">
              <label htmlFor="category-filter" className="sr-only">
                Filter by category
              </label>
              <select
                id="category-filter"
                value={selectedCategory}
                onChange={(e) =>
                  setSelectedCategory(e.target.value as ProductCategoryId | 'all')
                }
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white text-[#100D18] focus:border-[#8755E8] focus:outline-none"
              >
                <option value="all">All Categories (8)</option>
                {PRODUCT_CATEGORIES.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="lg:col-span-5 flex flex-wrap sm:flex-nowrap items-center gap-1 p-1 bg-[#F5F3F8] rounded-lg">
              {STATUS_OPTIONS.map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setSelectedStatus(status)}
                  className={`flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    selectedStatus === status
                      ? 'bg-[#241638] text-white'
                      : 'text-slate-600 hover:text-[#100D18]'
                  }`}
                >
                  {status === 'all' ? 'All' : status}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Catalogue Grid */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between mb-6 text-sm text-slate-600">
            <p className="tabular-nums">
              Showing <span className="font-semibold text-[#100D18]">{filteredProducts.length}</span>{' '}
              of {PRODUCTS.length} products
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8755E8] hover:text-[#241638]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            )}
          </div>

          {filteredProducts.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-[#F5F3F8]/60 p-12 text-center">
              <h2 className="font-display text-xl font-semibold text-[#100D18]">
                No matching products found
              </h2>
              <p className="text-sm text-slate-600 mt-2 max-w-md mx-auto">
                No ecosystem products match your current category, status, or keyword filters.
              </p>
              <button
                type="button"
                onClick={resetFilters}
                className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
              >
                <span>Show All Products</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          {/* Future Bundles & Editions Notice */}
          <div className="mt-16 rounded-2xl mevo-dark-panel border border-[#352252] p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-mono text-[#55D8F2] mb-2">
                Ecosystem Editions & Bundles
              </p>
              <h2 className="font-display text-2xl font-bold text-white">
                Looking for multi-product bundles or Trade Copier editions?
              </h2>
              <p className="text-sm text-[#F5F3F8]/80 mt-2">
                Inspect individual product specifications for Starter, Pro, and Institutional
                breakdowns, or review planned commercial bundle structures on our Pricing page.
              </p>
            </div>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>View Pricing Structure</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
