import { FormEvent, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { validateContactInquiry } from '../utils/catalog';

const PRINCIPLES = [
  {
    number: '01.',
    title: 'Honest Engineering Transparency',
    detail:
      'We clearly distinguish operational software from modules in development or coming soon, and we never fabricate trading returns or backtest guarantees.',
  },
  {
    number: '02.',
    title: 'Separation of Concerns',
    detail:
      'Quant Lab, Strategy Lab, and MEVO Charting remain independent applications connected through central MEVO identity and entitlement services.',
  },
  {
    number: '03.',
    title: 'Security & Server-Side Controls',
    detail:
      'Account permissions, licensing keys, and administrative operations are designed around verified server-side authorization rather than client-side checks.',
  },
];

export function CompanyPage() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [topic, setTopic] = useState('Ecosystem Partnership & Integration');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setServerError(null);

    const validation = validateContactInquiry({
      fullName,
      email,
      organization,
      topic,
      message,
    });
    setErrors(validation);
    if (Object.keys(validation).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/v1/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fullName, email, organization, topic, message }),
      });
      const payload = await response.json();
      if (!response.ok) {
        setServerError(payload.error || 'Unable to submit inquiry right now.');
      } else {
        setSubmittedRef(payload.referenceId);
        setFullName('');
        setEmail('');
        setOrganization('');
        setMessage('');
      }
    } catch {
      setServerError('Network error while contacting the MEVO QUANT API.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-white text-[#100D18]">
      <section className="border-b border-slate-200 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p className="text-sm font-medium text-[#8755E8] mb-2">Company & Engineering</p>
            <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-[#100D18]">
              Building durable quantitative infrastructure for modern systematic traders
            </h1>
            <p className="mt-4 text-base sm:text-lg text-slate-600 leading-relaxed">
              MEVO QUANT is architected as a commercial trading technology ecosystem—combining
              independent research platforms, strategy engineering studios, execution copiers, and
              centralized account governance.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16 border-b border-slate-200 bg-[#F5F3F8]/60">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18] mb-8">
            Operating Principles
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {PRINCIPLES.map((item) => (
              <div
                key={item.number}
                className="rounded-xl mevo-dark-panel border border-[#352252] p-6"
              >
                <span className="font-mono text-sm font-semibold text-[#55D8F2]">
                  {item.number}
                </span>
                <h3 className="font-display text-lg font-semibold text-white mt-3">
                  {item.title}
                </h3>
                <p className="text-sm text-[#F5F3F8]/80 mt-2.5 leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Contact & Institutional Inquiries */}
      <section className="py-16">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#100D18]">
            Contact & Architectural Inquiries
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Reach out regarding institutional licensing, API integration readiness, or early-access
            documentation.
          </p>

          {submittedRef ? (
            <div className="mt-8 rounded-2xl mevo-dark-panel border border-[#35D6A0]/50 p-8 text-white">
              <div className="flex items-center gap-2.5 text-[#35D6A0] mb-3">
                <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                <span className="font-display font-semibold">Inquiry Recorded</span>
              </div>
              <p className="text-sm text-[#F5F3F8]/85 leading-relaxed">
                Your inquiry has been validated and logged by the MEVO QUANT backend service.
                Reference ID: <span className="font-mono text-[#55D8F2]">{submittedRef}</span>.
              </p>
              <button
                type="button"
                onClick={() => setSubmittedRef(null)}
                className="mt-6 px-4 py-2 text-xs font-medium bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg"
              >
                Send Another Message
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-5">
              {serverError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700"
                >
                  {serverError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-name" className="block text-sm font-medium text-[#100D18] mb-1.5">
                    Full Name
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
                    placeholder="Jane Doe"
                  />
                  {errors.fullName && (
                    <p className="text-xs text-[#FF657A] mt-1">{errors.fullName}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="contact-email" className="block text-sm font-medium text-[#100D18] mb-1.5">
                    Email Address
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
                    placeholder="name@firm.com"
                  />
                  {errors.email && <p className="text-xs text-[#FF657A] mt-1">{errors.email}</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label htmlFor="contact-org" className="block text-sm font-medium text-[#100D18] mb-1.5">
                    Organization (Optional)
                  </label>
                  <input
                    id="contact-org"
                    type="text"
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
                    placeholder="Trading Desk or Independent"
                  />
                </div>

                <div>
                  <label htmlFor="contact-topic" className="block text-sm font-medium text-[#100D18] mb-1.5">
                    Inquiry Topic
                  </label>
                  <select
                    id="contact-topic"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
                  >
                    <option value="Ecosystem Partnership & Integration">
                      Ecosystem Partnership & Integration
                    </option>
                    <option value="Quant Lab & Strategy Lab Updates">
                      Quant Lab & Strategy Lab Updates
                    </option>
                    <option value="Institutional Trade Copier Licensing">
                      Institutional Trade Copier Licensing
                    </option>
                    <option value="Support & Technical Questions">
                      Support & Technical Questions
                    </option>
                  </select>
                  {errors.topic && <p className="text-xs text-[#FF657A] mt-1">{errors.topic}</p>}
                </div>
              </div>

              <div>
                <label htmlFor="contact-message" className="block text-sm font-medium text-[#100D18] mb-1.5">
                  Message
                </label>
                <textarea
                  id="contact-message"
                  rows={4}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:border-[#8755E8] focus:outline-none"
                  placeholder="Share details about your trading workflow or licensing inquiry..."
                />
                {errors.message && <p className="text-xs text-[#FF657A] mt-1">{errors.message}</p>}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-6 py-3 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] disabled:opacity-60 rounded-lg transition-colors"
              >
                {submitting ? 'Submitting Inquiry...' : 'Submit Inquiry'}
              </button>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}
