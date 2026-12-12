import { Link } from 'react-router-dom';
import { MEVO_BUILD_MODE } from '../../config/buildMode';
import { ArrowLeft, ArrowRight, Layers } from 'lucide-react';
import { ProductDefinition, ProductFamilyDefinition } from '../../types/ecosystem';
import { StatusLabel } from '../ui/StatusLabel';

interface ProductFamilyOverviewViewProps {
  family: ProductFamilyDefinition;
  members: ProductDefinition[];
}

export function ProductFamilyOverviewView({
  family,
  members,
}: ProductFamilyOverviewViewProps) {
  return (
    <div className="bg-white text-[#100D18]">
      <section className="border-b border-slate-200 py-14 bg-white">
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

          <div className="max-w-3xl">
            <div className="flex items-center gap-3 text-xs mb-3">
              <span className="font-medium text-[#8755E8]">{family.categoryLabel}</span>
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <StatusLabel status={family.status} surface="light" />
            </div>

            <h1
              className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]"
              style={{ textWrap: 'balance' }}
            >
              {family.name}
            </h1>
            <p className="mt-4 text-lg font-medium text-slate-700">{family.tagline}</p>
            <p className="mt-4 text-base text-slate-600 leading-relaxed">{family.overview}</p>
          </div>
        </div>
      </section>

      <section className="py-16 bg-[#F5F3F8]/60 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <p className="text-xs font-mono text-[#8755E8] mb-1">Dedicated Product Pages</p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18]">
                Select an Individual Product Specification
              </h2>
            </div>
            <p className="text-sm text-slate-600 max-w-md">{family.comparisonNote}</p>
          </div>

          <div
            className={`grid grid-cols-1 gap-6 ${
              members.length === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3'
            }`}
          >
            {members.map((member) => (
              <article
                key={member.id}
                className="rounded-2xl mevo-dark-panel border border-[#352252] p-7 text-white flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-3 text-xs mb-4">
                    <span className="font-mono text-[#55D8F2]">
                      {member.editionLabel || member.categoryLabel}
                    </span>
                    <StatusLabel status={member.status} surface="dark" />
                  </div>

                  <h3 className="font-display text-2xl font-bold text-white">{member.name}</h3>
                  <p className="text-sm text-[#F5F3F8]/80 mt-2.5 leading-relaxed">
                    {member.shortDescription}
                  </p>

                  <ul className="mt-5 pt-4 border-t border-[#241638] space-y-2 text-xs text-[#F5F3F8]/85">
                    {member.highlights.map((highlight) => (
                      <li key={highlight}>· {highlight}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-4 border-t border-[#241638]">
                  <Link
                    to={member.canonicalPath}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Explore {member.name}</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <h2 className="font-display text-xl font-bold text-[#100D18]">
              {MEVO_BUILD_MODE ? 'All products are open during development' : 'Need central account licensing or bundle details?'}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              {MEVO_BUILD_MODE
                ? 'Open the owner workspace to access applications and the administration console.'
                : 'Review individual licenses and multi-product package structures on our Pricing page.'}
            </p>
          </div>
          <Link
            to={MEVO_BUILD_MODE ? '/admin' : '/pricing'}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#100D18] hover:bg-[#241638] rounded-lg transition-colors whitespace-nowrap"
          >
            <Layers className="w-4 h-4" aria-hidden="true" />
            <span>{MEVO_BUILD_MODE ? 'Open Admin Workspace' : 'View Pricing &amp; Licensing'}</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
