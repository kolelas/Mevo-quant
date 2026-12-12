import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown, Menu, X, ArrowRight, LogOut, LayoutDashboard, Shield } from 'lucide-react';
import { PRODUCTS } from '../../data/products';
import { useAuth } from '../../context/AuthContext';
import { MEVO_BUILD_MODE } from '../../config/buildMode';

export function MevoLogoMark() {
  return (
    <svg
      width="28"
      height="22"
      viewBox="0 0 36 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <defs>
        <linearGradient id="mevoMarkGrad" x1="0" y1="0" x2="36" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#55D8F2" />
          <stop offset="50%" stopColor="#8755E8" />
          <stop offset="100%" stopColor="#AD78FF" />
        </linearGradient>
      </defs>
      <path
        d="M3 25L9.5 4H14.5L18 14.5L21.5 4H26.5L33 25H27.5L23.5 11.5L19.8 22H16.2L12.5 11.5L8.5 25H3Z"
        fill="url(#mevoMarkGrad)"
      />
    </svg>
  );
}

const NAV_PRODUCT_GROUPS = [
  {
    title: 'Core Platforms',
    slugs: ['quant-lab', 'strategy-lab', 'charting'],
  },
  {
    title: 'Trade Copiers',
    slugs: ['trade-copier-starter', 'trade-copier-pro', 'trade-copier-institutional'],
  },
  {
    title: 'Market Screeners',
    slugs: ['screener-stocks', 'screener-crypto', 'screener-forex'],
  },
  {
    title: 'Automation, Indicators & Signals',
    slugs: ['ea-directional', 'ea-grid', 'indicators', 'signals'],
  },
];

export function Navbar() {
  const { user, logout } = useAuth();
  const [megaOpen, setMegaOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    setMegaOpen(false);
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setMegaOpen(false);
        setMobileOpen(false);
      }
    }
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMegaOpen(false);
      }
    }
    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 ${
      isActive
        ? 'bg-gradient-to-b from-[#8755E8]/65 to-[#3D1E7A]/70 text-white border border-[#AD78FF]/60 shadow-[0_0_20px_rgba(135,85,232,0.5)]'
        : 'text-[#F5F3F8]/85 hover:text-white hover:bg-[#241638]/75 border border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-50 bg-white/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 py-2.5">
        <div className="rounded-2xl bg-gradient-to-r from-[#0B0715] via-[#1B1035] to-[#0B0715] border border-[#6C46C7]/45 shadow-[0_14px_36px_-12px_rgba(32,14,68,0.68)] px-4 sm:px-6 h-14 flex items-center justify-between gap-6">
          {/* Zone 1: Brand Wordmark */}
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 font-display text-base sm:text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            <MevoLogoMark />
            <span>MEVO QUANT</span>
          </Link>

          {/* Zone 2: Primary Navigation */}
          <nav
            aria-label="Primary navigation"
            className="hidden lg:flex items-center gap-2"
          >
            <NavLink to="/" end className={navLinkClass}>
              Home
            </NavLink>

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                aria-expanded={megaOpen}
                aria-haspopup="true"
                onClick={() => setMegaOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${
                  megaOpen || location.pathname.startsWith('/products')
                    ? 'bg-gradient-to-b from-[#8755E8]/65 to-[#3D1E7A]/70 text-white border border-[#AD78FF]/60 shadow-[0_0_20px_rgba(135,85,232,0.5)]'
                    : 'text-[#F5F3F8]/85 hover:text-white hover:bg-[#241638]/75 border border-transparent'
                }`}
              >
                <span>Products</span>
                <ChevronDown
                  className={`w-4 h-4 transition-transform duration-150 ${
                    megaOpen ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
              </button>

              {megaOpen && (
                <div
                  role="region"
                  aria-label="Products menu"
                  className="absolute left-1/2 -translate-x-1/2 top-full mt-3 w-[820px] rounded-2xl bg-[#100D18] border border-[#352252] shadow-2xl p-6"
                >
                  <div className="flex items-center justify-between pb-4 mb-5 border-b border-[#241638]">
                    <div>
                      <h2 className="font-display text-sm font-semibold text-white">
                        MEVO QUANT Product Directory
                      </h2>
                      <p className="text-xs text-[#F5F3F8]/65 mt-0.5">
                        13 dedicated product pages across research, authoring, copying, screeners, and execution
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <Link
                        to="/strategy-lab"
                        onClick={() => setMegaOpen(false)}
                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#8755E8]/25 border border-[#8755E8] text-xs font-medium text-white hover:bg-[#8755E8] transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>Open Studio App</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                      <Link
                        to="/products"
                        onClick={() => setMegaOpen(false)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#55D8F2] hover:text-white transition-colors whitespace-nowrap shrink-0"
                      >
                        <span>All Products</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-5">
                    {NAV_PRODUCT_GROUPS.map((group) => {
                      const items = group.slugs
                        .map((slug) => PRODUCTS.find((p) => p.slug === slug))
                        .filter((p): p is NonNullable<typeof p> => Boolean(p));
                      return (
                        <div key={group.title} className="space-y-2">
                          <p className="text-[11px] font-mono text-[#55D8F2] px-1">
                            {group.title}
                          </p>
                          <div className="space-y-1.5">
                            {items.map((product) => (
                              <Link
                                key={product.id}
                                to={product.canonicalPath}
                                onClick={() => setMegaOpen(false)}
                                className="group flex items-center justify-between gap-2 rounded-lg px-3 py-2 bg-[#241638]/55 hover:bg-[#241638] border border-[#352252]/70 hover:border-[#8755E8] transition-colors"
                              >
                                <span className="font-display text-xs font-semibold text-white group-hover:text-[#AD78FF] transition-colors whitespace-nowrap">
                                  {product.name}
                                </span>
                                <span className="text-[10px] font-mono text-[#F5F3F8]/60 whitespace-nowrap">
                                  {product.status}
                                </span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <NavLink to="/solutions" className={navLinkClass}>
              Solutions
            </NavLink>
            <NavLink to="/resources" className={navLinkClass}>
              Resources
            </NavLink>
            <NavLink to="/company" className={navLinkClass}>
              Company
            </NavLink>
          </nav>

          {/* Zone 3: Account Actions */}
          <div className="hidden lg:flex items-center gap-2.5 shrink-0">
            {user ? (
              <>
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-white bg-[#241638] hover:bg-[#352252] border border-[#6C46C7]/50 rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#55D8F2]" aria-hidden="true" />
                  <span>Dashboard</span>
                </Link>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-200 border border-amber-400/40 hover:bg-amber-400/15 rounded-xl transition-colors whitespace-nowrap shrink-0"
                  >
                    <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Admin</span>
                  </Link>
                )}
{!MEVO_BUILD_MODE && (
                <button
                  type="button"
                  onClick={() => {
                    void logout().then(() => navigate('/'));
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-[#F5F3F8]/85 hover:text-white border border-[#352252] hover:border-[#8755E8] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              )}
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-1.5 text-sm font-medium text-[#F5F3F8] hover:text-white border border-[#352252] hover:border-[#8755E8] rounded-xl transition-colors whitespace-nowrap shrink-0"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 text-sm font-medium text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] hover:brightness-110 rounded-xl shadow-[0_0_20px_rgba(135,85,232,0.45)] transition-all whitespace-nowrap shrink-0"
                >
                  <span>Get Started</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-xl text-white hover:bg-[#241638] transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden mt-2 rounded-2xl bg-[#100D18] border border-[#352252] shadow-2xl px-4 py-5 space-y-4 max-h-[80vh] overflow-y-auto">
            <div className="flex flex-col space-y-2">
              <Link to="/" className="py-2 text-sm font-medium text-white">
                Home
              </Link>
              <Link to="/products" className="py-2 text-sm font-medium text-white">
                All Products Directory
              </Link>
              <div className="pl-3 border-l border-[#352252] space-y-3 py-1">
                {NAV_PRODUCT_GROUPS.map((group) => {
                  const items = group.slugs
                    .map((slug) => PRODUCTS.find((p) => p.slug === slug))
                    .filter((p): p is NonNullable<typeof p> => Boolean(p));
                  return (
                    <div key={group.title} className="space-y-1">
                      <p className="text-[11px] font-mono text-[#AD78FF]">{group.title}</p>
                      {items.map((product) => (
                        <Link
                          key={product.id}
                          to={product.canonicalPath}
                          className="py-1 text-xs text-[#F5F3F8]/80 hover:text-white flex items-center justify-between gap-2"
                        >
                          <span>{product.name}</span>
                          <span className="font-mono text-[10px] text-[#55D8F2]">
                            {product.status}
                          </span>
                        </Link>
                      ))}
                    </div>
                  );
                })}
              </div>
              <Link to="/solutions" className="py-2 text-sm font-medium text-white">
                Solutions
              </Link>
              <Link to="/resources" className="py-2 text-sm font-medium text-white">
                Resources
              </Link>
              <Link to="/company" className="py-2 text-sm font-medium text-white">
                Company
              </Link>
            </div>

            <div className="pt-4 border-t border-[#241638] flex items-center gap-3">
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    className="flex-1 text-center py-2.5 text-sm font-medium text-white bg-[#241638] border border-[#6C46C7]/50 rounded-xl"
                  >
                    Dashboard
                  </Link>
{!MEVO_BUILD_MODE && (
                    <button
                      type="button"
                      onClick={() => {
                        setMobileOpen(false);
                        void logout().then(() => navigate('/'));
                      }}
                      className="flex-1 text-center py-2.5 text-sm font-medium text-white border border-[#352252] rounded-xl"
                    >
                      Sign Out
                    </button>
                  )}
                  {user.role === 'admin' && (
                    <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex-1 text-center py-2.5 text-sm font-medium text-amber-100 border border-amber-400/40 rounded-xl">
                      Admin
                    </Link>
                  )}
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    className="flex-1 text-center py-2.5 text-sm font-medium text-white border border-[#352252] rounded-xl hover:bg-[#241638]"
                  >
                    Login
                  </Link>
                  <Link
                    to="/register"
                    className="flex-1 text-center py-2.5 text-sm font-medium text-white bg-gradient-to-r from-[#8755E8] to-[#AD78FF] rounded-xl"
                  >
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
