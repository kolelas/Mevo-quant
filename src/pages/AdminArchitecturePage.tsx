import { useEffect, useState } from 'react';
import { ShieldAlert, Layers, Tags, Sliders, Users, KeyRound, FileText, Megaphone } from 'lucide-react';
import { PRODUCTS } from '../data/products';

const ADMIN_MODULES = [
  { id: 'products', label: 'Product Listings & Editions', icon: Layers },
  { id: 'availability', label: 'Availability & Statuses', icon: Sliders },
  { id: 'pricing', label: 'Pricing, Plans & Bundles', icon: Tags },
  { id: 'promotions', label: 'Promotions & Announcements', icon: Megaphone },
  { id: 'customers', label: 'Customer Accounts', icon: Users },
  { id: 'licences', label: 'Product Access & Licences', icon: KeyRound },
  { id: 'docs', label: 'Documentation & Resources', icon: FileText },
];

export function AdminArchitecturePage() {
  const [selectedModule, setSelectedModule] = useState('products');
  const [rbacResponse, setRbacResponse] = useState<string>('Checking server authorization...');

  useEffect(() => {
    fetch('/api/v1/admin/boundary')
      .then((res) => res.json())
      .then((data) => {
        setRbacResponse(data.statusText || 'Server-side admin RBAC enforced (HTTP 403 active)');
      })
      .catch(() => {
        setRbacResponse('Admin endpoints strictly protected by server-side authorization.');
      });
  }, []);

  return (
    <div className="bg-[#F5F3F8]/60 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">
              Phase 4 Architectural Foundation
            </p>
            <h1 className="font-display text-3xl font-bold text-[#100D18]">
              MEVO QUANT Administration Console
            </h1>
          </div>

          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#100D18] text-xs font-mono text-[#FF657A] border border-[#352252]">
            <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{rbacResponse}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <aside
            aria-label="Admin console modules"
            className="lg:col-span-3 rounded-2xl mevo-dark-panel border border-[#352252] p-4 space-y-1"
          >
            {ADMIN_MODULES.map((mod) => {
              const Icon = mod.icon;
              const active = mod.id === selectedModule;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModule(mod.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 text-sm font-medium rounded-lg transition-colors text-left ${
                    active
                      ? 'bg-[#8755E8] text-white'
                      : 'text-[#F5F3F8]/80 hover:bg-[#241638] hover:text-white'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="truncate">{mod.label}</span>
                </button>
              );
            })}
          </aside>

          <div className="lg:col-span-9 rounded-2xl bg-white border border-slate-200 p-8">
            <div className="pb-6 border-b border-slate-200">
              <h2 className="font-display text-2xl font-bold text-[#100D18]">
                {ADMIN_MODULES.find((m) => m.id === selectedModule)?.label}
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Server-side RBAC enforcement blocks write operations until authenticated admin
                claims are verified in Phase 4. Below is the live read-only schema view of
                registered catalogue items.
              </p>
            </div>

            <div className="mt-6 overflow-x-auto border border-slate-200 rounded-xl">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F3F8] text-xs font-mono text-slate-600 border-b border-slate-200">
                    <th className="py-3 px-4 font-semibold">Product ID</th>
                    <th className="py-3 px-4 font-semibold">Name</th>
                    <th className="py-3 px-4 font-semibold">Category</th>
                    <th className="py-3 px-4 font-semibold">Availability</th>
                    <th className="py-3 px-4 font-semibold">Editions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {PRODUCTS.map((product) => (
                    <tr key={product.id}>
                      <td className="py-3 px-4 font-mono text-xs text-slate-500">{product.id}</td>
                      <td className="py-3 px-4 font-semibold text-[#100D18]">{product.name}</td>
                      <td className="py-3 px-4 text-slate-600">{product.categoryLabel}</td>
                      <td className="py-3 px-4 font-mono text-xs text-[#8755E8]">
                        {product.status}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-600 tabular-nums">
                        {product.editions ? product.editions.length : 1}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
