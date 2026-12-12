import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldAlert,
  ShieldCheck,
  Layers,
  Tags,
  Sliders,
  Users,
  KeyRound,
  FileText,
  Megaphone,
  Save,
  CheckCircle2,
  UserPlus,
} from 'lucide-react';
import { PRODUCTS } from '../data/products';
import { useAuth, type CentralUser, type PaidModuleCatalogItem } from '../context/AuthContext';
import { buildCentralAuthHeaders } from '../utils/centralSession';
import { MEVO_BUILD_MODE } from '../config/buildMode';

const ADMIN_MODULES = [
  { id: 'licences', label: 'Product Access & Licences', icon: KeyRound },
  { id: 'customers', label: 'Customer Accounts', icon: Users },
  { id: 'products', label: 'Product Listings & Editions', icon: Layers },
  { id: 'availability', label: 'Availability & Statuses', icon: Sliders },
  { id: 'pricing', label: 'Pricing, Plans & Bundles', icon: Tags },
  { id: 'promotions', label: 'Promotions & Announcements', icon: Megaphone },
  { id: 'docs', label: 'Documentation & Resources', icon: FileText },
];

interface AdminBoundaryState {
  authorized: boolean;
  hasAdmin: boolean;
  passcodeRequired: boolean;
  statusText: string;
}

export function AdminArchitecturePage() {
  const { user, claimAdmin, refreshSession } = useAuth();
  const [selectedModule, setSelectedModule] = useState('licences');
  const [boundary, setBoundary] = useState<AdminBoundaryState>({
    authorized: MEVO_BUILD_MODE,
    hasAdmin: true,
    passcodeRequired: false,
    statusText: MEVO_BUILD_MODE ? 'Build Mode — Owner Administrator Access Enabled' : 'Checking server authorization...',
  });

  const [users, setUsers] = useState<CentralUser[]>([]);
  const [catalog, setCatalog] = useState<PaidModuleCatalogItem[]>([]);
  const [draftEntitlements, setDraftEntitlements] = useState<Record<string, string[]>>({});
  const [savingUserId, setSavingUserId] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);
  const [adminError, setAdminError] = useState<string | null>(null);

  // First-run / Passcode Admin Setup form state
  const [setupFullName, setSetupFullName] = useState('');
  const [setupEmail, setSetupEmail] = useState('');
  const [setupPassword, setSetupPassword] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupError, setSetupError] = useState<string | null>(null);
  const [setupSubmitting, setSetupSubmitting] = useState(false);

  const loadAdminBoundary = useCallback(async () => {
    if (MEVO_BUILD_MODE) {
      setBoundary({
        authorized: true,
        hasAdmin: true,
        passcodeRequired: false,
        statusText: 'Build Mode — Owner Administrator Access Enabled',
      });
      return;
    }
    try {
      const resp = await fetch('/api/v1/admin/boundary', {
        credentials: 'include',
        headers: buildCentralAuthHeaders(),
      });
      const data = (await resp.json()) as Partial<AdminBoundaryState>;
      setBoundary({
        authorized: Boolean(data.authorized),
        hasAdmin: data.hasAdmin !== false,
        passcodeRequired: Boolean(data.passcodeRequired),
        statusText:
          data.statusText || 'Protected — Verified administrator role required (HTTP 403 active)',
      });
    } catch {
      setBoundary({
        authorized: false,
        hasAdmin: true,
        passcodeRequired: false,
        statusText: 'Admin endpoints strictly protected by server-side authorization.',
      });
    }
  }, []);

  const loadUsers = useCallback(async () => {
    if (MEVO_BUILD_MODE) {
      setUsers([]);
      setCatalog(PRODUCTS.map((product) => ({
        slug: product.slug,
        name: product.name,
        categoryLabel: product.categoryLabel,
        launchPath: product.canonicalPath,
      })));
      return;
    }
    try {
      const resp = await fetch('/api/v1/admin/users', {
        credentials: 'include',
        headers: buildCentralAuthHeaders(),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        users?: CentralUser[];
        catalog?: PaidModuleCatalogItem[];
      };
      const loadedUsers = Array.isArray(data.users) ? data.users : [];
      setUsers(loadedUsers);
      if (Array.isArray(data.catalog)) {
        setCatalog(data.catalog);
      }
      const nextDraft: Record<string, string[]> = {};
      for (const account of loadedUsers) {
        nextDraft[account.id] = [...account.entitledModules];
      }
      setDraftEntitlements(nextDraft);
    } catch {
      setAdminError('Failed to load customer accounts.');
    }
  }, []);

  useEffect(() => {
    void loadAdminBoundary();
  }, [loadAdminBoundary, user]);

  useEffect(() => {
    if (boundary.authorized && user?.role === 'admin') {
      void loadUsers();
    } else {
      setUsers([]);
    }
  }, [boundary.authorized, user, loadUsers]);

  const handleSetupAdmin = async (e: FormEvent) => {
    e.preventDefault();
    setSetupError(null);
    setSetupSubmitting(true);
    const result = await claimAdmin({
      fullName: setupFullName,
      email: setupEmail,
      password: setupPassword,
      passcode: setupPasscode || undefined,
    });
    setSetupSubmitting(false);
    if (!result.ok) {
      setSetupError(result.error || 'Administrator setup failed.');
      return;
    }
    setSetupPassword('');
    setSetupPasscode('');
    await loadAdminBoundary();
    await loadUsers();
  };

  const toggleModuleForUser = (userId: string, moduleSlug: string) => {
    setSavedMessage(null);
    setAdminError(null);
    setDraftEntitlements((prev) => {
      const current = prev[userId] ?? [];
      const exists = current.includes(moduleSlug);
      const updated = exists
        ? current.filter((item) => item !== moduleSlug)
        : [...current, moduleSlug];
      return { ...prev, [userId]: updated };
    });
  };

  const saveEntitlementsForUser = async (account: CentralUser) => {
    setSavingUserId(account.id);
    setSavedMessage(null);
    setAdminError(null);
    const entitledModules = draftEntitlements[account.id] ?? [];
    try {
      const resp = await fetch(`/api/v1/admin/users/${encodeURIComponent(account.id)}/entitlements`, {
        method: 'PUT',
        credentials: 'include',
        headers: buildCentralAuthHeaders({ 'Content-Type': 'application/json' }),
        body: JSON.stringify({ entitledModules }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        user?: CentralUser;
        error?: string;
      };
      if (!resp.ok || !data.user) {
        setAdminError(data.error || 'Failed to save paid module entitlements.');
        return;
      }
      setUsers((prev) => prev.map((u) => (u.id === data.user!.id ? data.user! : u)));
      setDraftEntitlements((prev) => ({
        ...prev,
        [data.user!.id]: [...data.user!.entitledModules],
      }));
      setSavedMessage(
        `Updated paid modules for ${data.user.email} (${data.user.entitledModules.length} active).`
      );
      await refreshSession();
    } catch {
      setAdminError('Network error while saving customer entitlements.');
    } finally {
      setSavingUserId(null);
    }
  };

  const showSetupCard =
    !MEVO_BUILD_MODE && user?.role !== 'admin' && (!boundary.hasAdmin || boundary.passcodeRequired);
  const showEntitlementManager =
    !MEVO_BUILD_MODE && boundary.authorized &&
    user?.role === 'admin' &&
    (selectedModule === 'licences' || selectedModule === 'customers');

  return (
    <div className="bg-[#F5F3F8]/60 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-mono text-[#8755E8] mb-1">
              Build Mode · Full Owner Access
            </p>
            <h1 className="font-display text-3xl font-bold text-[#100D18]">
              MEVO QUANT Administration Console
            </h1>
          </div>

          <div
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#100D18] text-xs font-mono border border-[#352252] ${
              boundary.authorized ? 'text-[#35D6A0]' : 'text-[#FF657A]'
            }`}
          >
            {boundary.authorized ? (
              <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span>{boundary.statusText}</span>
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
                {MEVO_BUILD_MODE
                  ? 'All applications and admin sections are open to the owner while the MEVO ecosystem is being built. Login, subscriptions, and payment checks are disabled.'
                  : boundary.authorized
                    ? 'Manage customer module access and ecosystem settings.'
                    : 'Administrator access is required.'}
              </p>
            </div>

            {MEVO_BUILD_MODE && (selectedModule === 'licences' || selectedModule === 'customers' || selectedModule === 'pricing') ? (
              <div className="mt-6 rounded-xl border border-violet-200 bg-violet-50 p-6 text-sm text-violet-950">
                <h3 className="font-semibold">Build Mode — Controls Open</h3>
                <p className="mt-2 text-sm leading-relaxed">Authentication, customer licensing, subscriptions, and payment workflows are switched off during construction. The owner has full access to every application and admin section. These commercial controls can be reintroduced after the product build and testing are complete.</p>
              </div>
            ) : showSetupCard ? (
              <div className="mt-6 rounded-xl border border-[#8755E8]/30 bg-[#F5F3F8] p-6">
                <div className="flex items-center gap-2 text-xs font-mono text-[#8755E8] mb-2">
                  <UserPlus className="w-4 h-4" aria-hidden="true" />
                  <span>
                    {boundary.hasAdmin
                      ? 'Administrator Registration (Passcode Protected)'
                      : 'First-Run Administrator Account Setup'}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-[#100D18]">
                  {boundary.hasAdmin
                    ? 'Authorize Administrator Access'
                    : 'Establish the Initial Administrator Account'}
                </h3>
                <p className="text-xs text-slate-600 mt-1 mb-5">
                  {boundary.hasAdmin
                    ? 'Enter your details and administrator setup passcode, or sign in with an existing admin account.'
                    : 'No administrator exists yet on this server. Create the initial admin account to manage customer paid module entitlements. This setup locks permanently after creation.'}
                </p>

                {setupError && (
                  <div
                    role="alert"
                    className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700"
                  >
                    {setupError}
                  </div>
                )}

                <form onSubmit={handleSetupAdmin} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="admin-setup-name"
                      className="block text-xs font-medium text-[#100D18] mb-1"
                    >
                      Administrator Full Name
                    </label>
                    <input
                      id="admin-setup-name"
                      type="text"
                      required
                      value={setupFullName}
                      onChange={(e) => setSetupFullName(e.target.value)}
                      placeholder="Admin Operator"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#100D18] focus:border-[#8755E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-setup-email"
                      className="block text-xs font-medium text-[#100D18] mb-1"
                    >
                      Administrator Email
                    </label>
                    <input
                      id="admin-setup-email"
                      type="email"
                      required
                      value={setupEmail}
                      onChange={(e) => setSetupEmail(e.target.value)}
                      placeholder="admin@company.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#100D18] focus:border-[#8755E8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="admin-setup-password"
                      className="block text-xs font-medium text-[#100D18] mb-1"
                    >
                      Password (min. 8 characters)
                    </label>
                    <input
                      id="admin-setup-password"
                      type="password"
                      required
                      minLength={8}
                      value={setupPassword}
                      onChange={(e) => setSetupPassword(e.target.value)}
                      placeholder="Create a strong password"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#100D18] focus:border-[#8755E8] focus:outline-none"
                    />
                  </div>
                  {boundary.passcodeRequired && (
                    <div>
                      <label
                        htmlFor="admin-setup-passcode"
                        className="block text-xs font-medium text-[#100D18] mb-1"
                      >
                        Server Admin Passcode
                      </label>
                      <input
                        id="admin-setup-passcode"
                        type="password"
                        required
                        value={setupPasscode}
                        onChange={(e) => setSetupPasscode(e.target.value)}
                        placeholder="Enter ADMIN_PASSCODE"
                        className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-[#100D18] focus:border-[#8755E8] focus:outline-none"
                      />
                    </div>
                  )}
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="submit"
                      disabled={setupSubmitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] disabled:opacity-60 rounded-lg"
                    >
                      <span>{setupSubmitting ? 'Creating Admin...' : 'Establish Admin Account'}</span>
                    </button>
                    {!user && (
                      <Link
                        to="/login?redirect=/admin"
                        className="text-xs font-medium text-[#8755E8] hover:underline"
                      >
                        Already an admin? Sign in here
                      </Link>
                    )}
                  </div>
                </form>
              </div>
            ) : !boundary.authorized ? (
              <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-950">
                <p className="font-semibold">Administrator Privileges Required</p>
                <p className="mt-1 text-xs leading-relaxed text-amber-900">
                  {user
                    ? `Signed in as ${user.email} (${user.role}). Customer accounts cannot modify module licences or platform administration settings.`
                    : 'Sign in with an administrator account to assign paid terminal licences and manage customer entitlements.'}
                </p>
                {!user && (
                  <Link
                    to="/login?redirect=/admin"
                    className="inline-block mt-3 px-4 py-2 text-xs font-semibold text-white bg-[#100D18] rounded-lg"
                  >
                    Sign In as Administrator
                  </Link>
                )}
              </div>
            ) : showEntitlementManager ? (
              <div className="mt-6 space-y-4">
                {savedMessage && (
                  <div
                    role="status"
                    className="rounded-lg bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs text-emerald-800 flex items-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{savedMessage}</span>
                  </div>
                )}
                {adminError && (
                  <div
                    role="alert"
                    className="rounded-lg bg-red-50 border border-red-200 px-4 py-2.5 text-xs text-red-700"
                  >
                    {adminError}
                  </div>
                )}

                <div className="space-y-4">
                  {users.map((account) => {
                    const currentDraft = draftEntitlements[account.id] ?? account.entitledModules;
                    return (
                      <div
                        key={account.id}
                        className="rounded-xl border border-slate-200 bg-slate-50/60 p-5"
                      >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-display text-base font-semibold text-[#100D18]">
                                {account.fullName}
                              </span>
                              <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#100D18] text-[#55D8F2]">
                                {account.role}
                              </span>
                            </div>
                            <p className="text-xs font-mono text-slate-600 mt-0.5">
                              {account.email}
                            </p>
                          </div>
                          <button
                            type="button"
                            disabled={savingUserId === account.id}
                            onClick={() => {
                              void saveEntitlementsForUser(account);
                            }}
                            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#8755E8] hover:bg-[#AD78FF] disabled:opacity-60 rounded-lg whitespace-nowrap"
                          >
                            <Save className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {savingUserId === account.id ? 'Saving...' : 'Save Paid Modules'}
                            </span>
                          </button>
                        </div>

                        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                          {(catalog.length > 0
                            ? catalog
                            : PRODUCTS.map((p) => ({
                                slug: p.slug,
                                name: p.name,
                                categoryLabel: p.categoryLabel,
                                launchPath: null,
                              }))
                          ).map((mod) => {
                            const checked = currentDraft.includes(mod.slug);
                            const checkboxId = `entitle-${account.id}-${mod.slug}`;
                            return (
                              <label
                                key={checkboxId}
                                htmlFor={checkboxId}
                                className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs cursor-pointer transition-colors ${
                                  checked
                                    ? 'border-[#8755E8] bg-[#8755E8]/10 text-[#100D18] font-semibold'
                                    : 'border-slate-200 bg-white text-slate-600'
                                }`}
                              >
                                <input
                                  id={checkboxId}
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => toggleModuleForUser(account.id, mod.slug)}
                                  className="accent-[#8755E8] rounded"
                                />
                                <span className="truncate">{mod.name}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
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
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

