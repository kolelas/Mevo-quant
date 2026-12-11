import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { ProductDefinition } from '../../types/ecosystem';
import { StatusLabel } from '../ui/StatusLabel';

interface ProductCardProps {
  product: ProductDefinition;
}

export function ProductCard({ product }: ProductCardProps) {
  return (
    <article className="group flex flex-col justify-between rounded-xl mevo-dark-panel border border-[#352252] hover:border-[#8755E8] p-6 transition-colors duration-150">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4 text-xs text-[#F5F3F8]/70">
          <span className="font-medium text-[#AD78FF]">{product.categoryLabel}</span>
          <StatusLabel status={product.status} surface="dark" />
        </div>

        <h3 className="font-display text-xl font-semibold text-white tracking-tight">
          {product.name}
        </h3>

        <p className="text-sm text-[#F5F3F8]/80 mt-2.5 leading-relaxed">
          {product.shortDescription}
        </p>

        {product.editions && product.editions.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[#352252]/80">
            <p className="text-xs text-[#F5F3F8]/60 mb-1.5">Editions & Modules</p>
            <p className="text-xs font-mono text-[#55D8F2]">
              {product.editions.map((ed) => ed.name).join(' · ')}
            </p>
          </div>
        )}
      </div>

      <div className="mt-6 pt-4 border-t border-[#352252]/70 flex items-center justify-between gap-4">
        <span className="text-xs font-mono text-[#F5F3F8]/55">
          {product.isIndependentApp ? 'Independent App' : 'Ecosystem Module'}
        </span>

        <Link
          to={`/products/${product.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white group-hover:text-[#55D8F2] transition-colors whitespace-nowrap shrink-0"
        >
          <span>View Product</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
