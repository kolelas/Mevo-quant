import { Link } from 'react-router-dom';
import { PRODUCTS } from '../../data/products';
import { MevoLogoMark } from './Navbar';

export function Footer() {
  return (
    <footer className="bg-gradient-to-b from-[#150E26] to-[#100D18] text-[#F5F3F8] border-t border-[#2D1D48]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-[#241638]">
          {/* Brand Column */}
          <div className="lg:col-span-2">
            <Link
              to="/"
              className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white"
            >
              <MevoLogoMark />
              <span>MEVO QUANT</span>
            </Link>
            <p className="text-sm text-[#F5F3F8]/70 mt-4 leading-relaxed max-w-sm">
              Modular quantitative research, algorithmic strategy engineering, and trading
              automation infrastructure built as an interconnected commercial ecosystem.
            </p>
          </div>

          {/* Ecosystem Column */}
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Products
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F3F8]/75">
              {PRODUCTS.map((product) => (
                <li key={product.id}>
                  <Link
                    to={`/products/${product.slug}`}
                    className="hover:text-[#55D8F2] transition-colors"
                  >
                    {product.slug === 'charting' ? 'Charting (Coming Soon)' : product.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Resources & Company Column */}
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Resources &amp; Company
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F3F8]/75">
              <li>
                <Link to="/resources" className="hover:text-[#55D8F2] transition-colors">
                  Documentation &amp; Tutorials
                </Link>
              </li>
              <li>
                <Link
                  to="/resources?item=research-to-automation-workflow"
                  className="hover:text-[#55D8F2] transition-colors"
                >
                  MEVO Academy
                </Link>
              </li>
              <li>
                <Link
                  to="/resources?item=ecosystem-roadmap"
                  className="hover:text-[#55D8F2] transition-colors"
                >
                  Release Notes
                </Link>
              </li>
              <li>
                <Link to="/company" className="hover:text-[#55D8F2] transition-colors">
                  About MEVO &amp; Contact
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-[#55D8F2] transition-colors">
                  Customer Dashboard &amp; Support
                </Link>
              </li>
              <li>
                <Link to="/admin" className="hover:text-[#55D8F2] transition-colors">
                  Administration Console
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal & Compliance Column */}
          <div>
            <h3 className="font-display text-sm font-semibold text-white mb-4">
              Legal &amp; Governance
            </h3>
            <ul className="space-y-2 text-sm text-[#F5F3F8]/75">
              <li>
                <Link to="/legal/privacy" className="hover:text-[#55D8F2] transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/legal/terms" className="hover:text-[#55D8F2] transition-colors">
                  Terms and Conditions
                </Link>
              </li>
              <li>
                <Link to="/legal/risk-disclaimer" className="hover:text-[#55D8F2] transition-colors">
                  Risk Disclaimer
                </Link>
              </li>
              <li>
                <Link to="/legal/cookies" className="hover:text-[#55D8F2] transition-colors">
                  Cookie Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#F5F3F8]/60">
          <p>© 2026 mevoAi. All rights reserved.</p>
          <p className="max-w-xl leading-relaxed">
            Risk &amp; Product Notice: Algorithmic trading and quantitative research tools carry
            market risk. Products marked In Development or Coming Soon are not yet live for
            commercial onboarding.
          </p>
        </div>
      </div>
    </footer>
  );
}
