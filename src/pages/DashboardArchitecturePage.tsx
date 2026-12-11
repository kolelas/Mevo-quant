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
} from 'lucide-react';

const DASHBOARD_SECTIONS = [
  { id: 'overview', label: 'Account Overview', icon: LayoutDashboard },
  { id: 'products', label: 'My Products', icon: Package },
  { id: 'subscriptions', label: 'My Subscriptions', icon: CreditCard },
  { id: 'licences', label: 'My Licences', icon: KeyRound },
  { id: 'billing', label: 'Billing and Payments', icon: Receipt },
  { id: 'downloads', label: 'Downloads', icon: Download },
  { id: 'documentation', label: 'Documentation', icon: BookOpen },
  { id: 'support', label: 'Support Tickets', icon: LifeBuoy },
  { id: 'notifications', label: 'Notifications', icon: Bell },
  { id: 'security', label: 'Profile & Security', icon: Shield },
];

export function DashboardArchitecturePage() {
  const [activeTab, setActiveTab] = useState('overview');
  const [apiBoundaryMessage, setApiBoundaryMessage] = useState<string>('Verifying session boundary...');

  useEffect(() => {
    fetch('/api/v1/account/boundary')
      .then((res) => res.json())
      .then((data) => {
        setApiBoundaryMessage(data.statusText || 'Server-side session required (HTTP 401 enforced)');
      })
      .catch(() => {
        setApiBoundaryMessage('Account API requires authenticated Phase 3 session.');
      });
  }, []);

  const currentSection =
    DASHBOARD_SECTIONS.find((s) => s.id === activeTab) ?? DASHBOARD_SECTIONS[0];

  return (
    <div className="bg-[#F5F3F8]/60 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">
              Phase 3 Architectural Foundation
            </p>
            <h1 className="font-display text-3xl font-bold text-[#100D18]">
              Customer Account Dashboard
            </h1>
          </div>
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg mevo-dark-panel text-xs font-mono text-[#55D8F2] border border-[#352252]">
            <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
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
                <p className="text-xs font-mono text-[#8755E8]">Module Specification</p>
                <h2 className="font-display text-2xl font-bold text-[#100D18] mt-1">
                  {currentSection.label}
                </h2>
              </div>
              <Link
                to="/login"
                className="inline-flex items-center justify-center px-4 py-2 text-xs font-medium text-white bg-[#100D18] hover:bg-[#241638] rounded-lg whitespace-nowrap"
              >
                Open Identity Gateway
              </Link>
            </div>

            <div className="mt-6 space-y-6">
              <div className="rounded-xl bg-[#F5F3F8] border border-slate-200 p-6">
                <h3 className="font-display text-base font-semibold text-[#100D18]">
                  Entitlement-Driven Product Surface
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  No hardcoded customer data or simulated session is active. Once Phase 3
                  authentication and billing are provisioned,{' '}
                  <span className="font-semibold text-[#100D18]">{currentSection.label}</span>{' '}
                  will dynamically render products and license keys matching your verified server
                  entitlements—automatically surfacing independent apps such as Quant Lab and
                  Strategy Lab when unlocked.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-slate-200 p-5">
                  <p className="text-xs font-mono text-slate-500">Quant Lab Entry Point</p>
                  <p className="font-display text-base font-semibold text-[#100D18] mt-1">
                    Awaiting Entitlement & App Repo
                  </p>
                  <Link
                    to="/products/quant-lab"
                    className="inline-block mt-3 text-xs font-medium text-[#8755E8] hover:underline"
                  >
                    View Quant Lab Integration Boundary
                  </Link>
                </div>

                <div className="rounded-xl border border-slate-200 p-5">
                  <p className="text-xs font-mono text-slate-500">Strategy Lab Entry Point</p>
                  <p className="font-display text-base font-semibold text-[#100D18] mt-1">
                    Awaiting Entitlement & Studio Repo
                  </p>
                  <Link
                    to="/products/strategy-lab"
                    className="inline-block mt-3 text-xs font-medium text-[#8755E8] hover:underline"
                  >
                    View Strategy Lab Integration Boundary
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
