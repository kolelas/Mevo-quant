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
        <div className="flex items-center justify-between gap-3 mb-3.5 text-xs text-[#F5F3F8]/70">
          <span className="font-medium text-[#AD78FF]">
            {product.familyLabel ? `${product.familyLabel} · ${product.editionLabel}` : product.categoryLabel}
          </span>
          <StatusLabel status={product.status} surface="dark" />
        </div>

        <h3 className="font-display text-xl font-semibold text-white tracking-tight">
          {product.name}
        </h3>

        <p className="text-sm text-[#F5F3F8]/80 mt-2.5 leading-relaxed">
          {product.shortDescription}
        </p>

        {product.highlights.length > 0 && (
          <ul className="mt-4 pt-3.5 border-t border-[#352252]/80 space-y-1.5 text-xs text-[#F5F3F8]/75">
            {product.highlights.slice(0, 3).map((item) => (
              <li key={item}>· {item}</li>
            ))}
          </ul>
        )}
      </div>

      <div className="mt-6 pt-4 border-t border-[#352252]/70 flex items-center justify-between gap-4">
        <span className="text-xs font-mono text-[#F5F3F8]/55">
          {product.isIndependentApp ? 'Independent App' : 'Ecosystem Product'}
        </span>

        <Link
          to={product.canonicalPath}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-white group-hover:text-[#55D8F2] transition-colors whitespace-nowrap shrink-0"
        >
          <span>View {product.name}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
