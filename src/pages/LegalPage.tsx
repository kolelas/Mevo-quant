import { Link, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

interface LegalDocContent {
  title: string;
  updated: string;
  sections: { heading: string; body: string }[];
}

const LEGAL_DOCS: Record<string, LegalDocContent> = {
  privacy: {
    title: 'Privacy Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Data Collection & Central Account Architecture',
        body: 'MEVO QUANT collects only the information necessary to manage inquiries, customer accounts, product licences, and subscription entitlements. Passwords are never stored in plaintext.',
      },
      {
        heading: 'Service Boundaries & Telemetry',
        body: 'Independent applications such as Quant Lab and Strategy Lab receive scoped identity and entitlement tokens without exposing unrelated personal profile records.',
      },
    ],
  },
  terms: {
    title: 'Terms and Conditions',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Ecosystem Software & Licensing',
        body: 'Access to MEVO QUANT software tools, subscriptions, and terminal modules is governed by active account entitlements and product-specific licence terms.',
      },
      {
        heading: 'Pre-Release Product Availability',
        body: 'Modules labeled In Development or Coming Soon are presented for architectural and product specification visibility and do not constitute an active commercial service obligation.',
      },
    ],
  },
  'risk-disclaimer': {
    title: 'Risk Disclaimer',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Trading & Quantitative Research Risk',
        body: 'Algorithmic trading, leveraged derivatives, forex, equities, and digital assets carry substantial risk of loss. Historical backtests, Monte Carlo simulations, and walk-forward optimizations do not guarantee future performance.',
      },
      {
        heading: 'AI-Assisted Tools',
        body: 'AI features within Strategy Lab and Quant Lab function strictly as engineering and analytical assistants and do not constitute financial advice or profit guarantees.',
      },
    ],
  },
  cookies: {
    title: 'Cookie Policy',
    updated: 'December 2026',
    sections: [
      {
        heading: 'Essential Session & Preference Storage',
        body: 'MEVO QUANT uses strictly necessary browser storage and session cookies when authentication is active to preserve secure login state and user interface navigation.',
      },
    ],
  },
};

export function LegalPage() {
  const { docType = 'privacy' } = useParams();
  const doc = LEGAL_DOCS[docType] ?? LEGAL_DOCS.privacy;

  return (
    <div className="bg-white text-[#100D18] py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-3xl mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#8755E8] hover:text-[#241638] mb-8"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Home</span>
        </Link>

        <p className="text-xs font-mono text-slate-500">Last Updated · {doc.updated}</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight mt-2">
          {doc.title}
        </h1>

        <div className="mt-8 space-y-6 border-t border-slate-200 pt-8">
          {doc.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="font-display text-xl font-semibold text-[#100D18]">
                {section.heading}
              </h2>
              <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
                {section.body}
              </p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
