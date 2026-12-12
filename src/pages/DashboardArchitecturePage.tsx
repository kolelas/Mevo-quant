import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  CreditCard,
  KeyRound,
  Receipt,
  Download,
  BookOpen,
  LifeBuoy,
  Bell,
  Shield,
  Lock,
  Unlock,
  ArrowRight,
  LogOut,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { useAuth } from '../context/AuthContext';
import { buildCentralAuthHeaders } from '../utils/centralSession';
import { ProductDefinition } from '../types/ecosystem';
import { MEVO_BUILD_MODE } from '../config/buildMode';

const DASHBOARD_SECTIONS = [
  { id: 'overview', label: 'Build Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Applications & Modules', icon: Package },
  { id: 'subscriptions', label: 'Workspace Access', icon: CreditCard },
  { id: 'licences', label: 'Module Availability', icon: KeyRound },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'documentation', label: 'Documentation', icon: BookOpen },
  { id: 'support', label: 'Support Workspace', icon: LifeBuoy },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Profile & Security', icon: Shield },
];

function resolveModuleLaunchPath(product: ProductDefinition): string {
  if (product.slug === 'quant-lab') return '/integration/quant-lab';
  if (product.slug === 'strategy-lab') return '/strategy-lab';
  return product.canonicalPath;
}

export function DashboardArchitecturePage() {
  const { user, loading, hasEntitlement, logout, refreshSession } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [apiBoundaryMessage, setApiBoundaryMessage] = useState<string>(MEVO_BUILD_MODE ? 'Build Mode — all modules unlocked for owner' : 'Verifying central session...');

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    if (MEVO_BUILD_MODE) {
      setApiBoundaryMessage('Build Mode — full owner access enabled; no login or payment gates.');
      return;
    }
    fetch('/api/v1/account/boundary', {
      credentials: 'include',
      headers: buildCentralAuthHeaders(),
    })
      .then((res) => res.json())
      .then((data) => {
        setApiBoundaryMessage(
          data.statusText || 'Protected — Central website login required (HTTP 401 enforced)'
        );
      })
      .catch(() => {
        setApiBoundaryMessage('Central account API requires verified session.');
      });
  }, [user]);

  const currentSection =
    DASHBOARD_SECTIONS.find((s) => s.id === activeTab) ?? DASHBOARD_SECTIONS[0];

  const isProductUnlocked = (product: ProductDefinition): boolean =>
    hasEntitlement(product.slug) ||
    (product.familyId ? hasEntitlement(product.familyId) : false) ||
    (product.slug === 'signals' && hasEntitlement('trading-signals'));

  const unlockedProducts = user ? PRODUCTS.filter(isProductUnlocked) : [];
  const lockedProducts = user ? PRODUCTS.filter((p) => !isProductUnlocked(p)) : PRODUCTS;

  return (
    <div className="bg-[#F5F3F8]/60 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">
              MEVO Build Workspace
            </p>
            <h1 className="font-display text-3xl font-bold text-[#100D18]">
              Application & Admin Dashboard
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg mevo-dark-panel text-xs font-mono text-[#55D8F2] border border-[#352252]">
            {user ? (
              <ShieldCheck className="w-3.5 h-3.5 shrink-0 text-[#35D6A0]" aria-hidden="true" />
            ) : (
              <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            )}
            <span>{apiBoundaryMessage}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Sidebar */}
          <aside
            aria-label="Customer dashboard modules"
            className="lg:col-span-3 rounded-2xl mevo-dark-panel border border-[#352252] p-4 space-y-1"
          >
            {DASHBOARD_SECTIONS.map((section) => {
              const Icon = section.icon;
              const isActive = section.id === activeTab;
              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => setActiveTab(section.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                    isActive
                      ? 'bg-[#8755E8] text-white'
                      : 'text-[#F5F3F8]/80 hover:bg-[#241638] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{section.label}</span>
                </button>
              );
            })}
          </aside>

          {/* Main Viewport */}
          <div className="lg:col-span-9 rounded-2xl bg-white border border-slate-200 p-8">
            <div className="pb-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-xs font-mono text-[#8755E8]">
                  {MEVO_BUILD_MODE ? 'Owner Build Access — all modules open' : user ? `Signed in as ${user.fullName} (${user.email})` : 'Central Identity Required'}
                </p>
                <h2 className="font-display text-2xl font-bold text-[#100D18] mt-1">
                  {currentSection.label}
                </h2>
              </div>

              {user ? (
                <div className="flex flex-wrap items-center gap-2.5">
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-[#8755E8] bg-[#F5F3F8] hover:bg-[#8755E8]/10 border border-[#8755E8]/30 rounded-lg whitespace-nowrap"
                    >
                      Admin Entitlements Console
                    </Link>
                  )}
                  {!MEVO_BUILD_MODE && (
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#100D18] hover:bg-[#241638] rounded-lg whitespace-nowrap"
                    >
                      <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Sign Out</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-2.5">
                  <Link
                    to="/login?redirect=/dashboard"
                    className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg whitespace-nowrap"
                  >
                    Sign In on Main Site
                  </Link>
                  <Link
                    to="/register?redirect=/dashboard"
                    className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-[#100D18] bg-[#F5F3F8] hover:bg-slate-200 border border-slate-200 rounded-lg whitespace-nowrap"
                  >
                    Create Account
                  </Link>
                </div>
              )}
            </div>

            {loading ? (
              <div className="py-12 text-center text-sm text-slate-500 font-mono">
                Loading central session and module entitlements...
              </div>
            ) : !user ? (
              <div className="mt-6 space-y-6">
                <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
                  <h3 className="font-display text-base font-semibold text-[#100D18]">
                    Single Central Sign-In for All Paid Terminals
                  </h3>
                  <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                    Sign in once on the main MEVO QUANT website to access every terminal and module
                    included on your paid plan—including Quant Lab and Strategy Lab—with no separate
                    login prompts inside individual terminals.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-3">
                    <Link
                      to="/login?redirect=/dashboard"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg"
                    >
                      <span>Sign In</span>
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                    <Link
                      to="/register?redirect=/dashboard"
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#100D18] bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
                    >
                      <span>Register Account</span>
                    </Link>
                  </div>
                </div>
              </div>
            ) : (
              <div className="mt-6 space-y-8">
                {/* Account Summary Strip */}
                <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-[#8755E8]/15 border border-[#8755E8]/30 flex items-center justify-center shrink-0">
                      <UserCheck className="w-5 h-5 text-[#8755E8]" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-xs font-mono text-slate-500">Central Identity Active</p>
                      <p className="font-display text-base font-semibold text-[#100D18]">
                        {user.fullName}{' '}
                        <span className="font-mono text-xs font-normal text-slate-500">
                          ({user.email})
                        </span>
                      </p>
                      <p className="text-xs text-slate-600 mt-0.5">
                        {MEVO_BUILD_MODE ? 'Build Mode: all applications unlocked' : (
                          <>
                            Role: <span className="font-mono font-semibold">{user.role}</span> · Active paid modules:{' '}
                            <span className="font-mono font-semibold text-[#8755E8]">
                              {unlockedProducts.length} / {PRODUCTS.length}
                            </span>
                          </>
                        )}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Unlocked / Paid Terminals & Modules */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-display text-lg font-semibold text-[#100D18] flex items-center gap-2">
                      <Unlock className="w-4 h-4 text-[#35D6A0]" aria-hidden="true" />
                      <span>Your Applications &amp; Modules ({unlockedProducts.length})</span>
                    </h3>
                  </div>

                  {unlockedProducts.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-sm text-slate-600">
                      <p className="font-medium text-[#100D18]">
                        No paid terminals or modules are active on this account yet.
                      </p>
                      <p className="mt-1">
                        Only modules with an active paid entitlement can be launched from your
                        account. Compare plans or contact your administrator to activate module
                        access.
                      </p>
                      <Link
                        to="/pricing"
                        className="inline-flex items-center gap-1.5 mt-3 text-xs font-semibold text-[#8755E8] hover:underline"
                      >
                        <span>View Plans &amp; Licensing</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {unlockedProducts.map((product) => {
                        const launchPath = resolveModuleLaunchPath(product);
                        const isTerminal =
                          product.slug === 'quant-lab' || product.slug === 'strategy-lab';
                        return (
                          <div
                            key={product.id}
                            className="rounded-xl mevo-dark-panel border border-[#35D6A0]/50 p-5 text-white flex flex-col justify-between"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono text-[#55D8F2]">
                                  {product.categoryLabel}
                                </span>
                                <span className="font-mono text-[#35D6A0] bg-[#35D6A0]/15 px-2 py-0.5 rounded">
                                  Available in Build Mode
                                </span>
                              </div>
                              <h4 className="font-display text-lg font-semibold mt-2">
                                {product.name}
                              </h4>
                              <p className="text-xs text-[#F5F3F8]/75 mt-1.5 leading-relaxed">
                                {product.tagline}
                              </p>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#241638] flex items-center justify-between gap-3">
                              <span className="text-[11px] font-mono text-[#F5F3F8]/60">
                                Direct workspace entry
                              </span>
                              <Link
                                to={launchPath}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg whitespace-nowrap"
                              >
                                <span>{isTerminal ? `Launch ${product.name}` : 'Open Module'}</span>
                                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                              </Link>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {!MEVO_BUILD_MODE && (
                <div>
                  <h3 className="font-display text-lg font-semibold text-[#100D18] flex items-center gap-2 mb-3">
                    <Lock className="w-4 h-4 text-slate-500" aria-hidden="true" />
                    <span>Locked / Unpurchased Modules ({lockedProducts.length})</span>
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {lockedProducts.map((product) => (
                      <div
                        key={product.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-mono text-slate-500">
                              {product.categoryLabel}
                            </span>
                            <span className="font-mono text-amber-700 bg-amber-100 px-2 py-0.5 rounded">
                              Paid Access Required
                            </span>
                          </div>
                          <h4 className="font-display text-base font-semibold text-[#100D18] mt-2">
                            {product.name}
                          </h4>
                          <p className="text-xs text-slate-600 mt-1">{product.tagline}</p>
                        </div>
                        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                          <Link
                            to={product.canonicalPath}
                            className="text-xs font-medium text-slate-700 hover:text-[#8755E8]"
                          >
                            View Specification
                          </Link>
                          <Link
                            to="/pricing"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#8755E8] hover:underline"
                          >
                            <span>Upgrade Plan</span>
                            <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

