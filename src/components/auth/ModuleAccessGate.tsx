import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { useAuth, type CentralUser } from '../../context/AuthContext';
import { buildCentralAuthHeaders } from '../../utils/centralSession';
import { BUILD_ADMIN_USER, MEVO_BUILD_MODE } from '../../config/buildMode';

interface ModuleAccessGateProps {
  moduleSlug: 'quant-lab' | 'strategy-lab';
  moduleName: string;
  unauthenticatedFallback?: ReactNode;
  unpaidFallback?: (context: { user: CentralUser; message: string }) => ReactNode;
  children: (user: CentralUser) => ReactNode;
}

type ServerGateState =
  | { status: 'checking' }
  | { status: 'unauthenticated' }
  | { status: 'unpaid'; message: string }
  | { status: 'granted' };

export function ModuleAccessGate({
  moduleSlug,
  moduleName,
  unauthenticatedFallback,
  unpaidFallback,
  children,
}: ModuleAccessGateProps) {
  const { user, loading } = useAuth();
  const location = useLocation();
  const [gateState, setGateState] = useState<ServerGateState>({ status: 'checking' });

  useEffect(() => {
    if (MEVO_BUILD_MODE) {
      setGateState({ status: 'granted' });
      return;
    }
    if (loading) {
      setGateState({ status: 'checking' });
      return;
    }
    if (!user) {
      setGateState({ status: 'unauthenticated' });
      return;
    }

    let cancelled = false;
    setGateState({ status: 'checking' });

    fetch(`/api/v1/entitlements/check/${encodeURIComponent(moduleSlug)}`, {
      credentials: 'include',
      headers: buildCentralAuthHeaders(undefined, moduleSlug),
    })
      .then(async (resp) => {
        if (cancelled) return;
        const data = (await resp.json().catch(() => ({}))) as {
          entitled?: boolean;
          authenticated?: boolean;
          error?: string;
        };
        if (resp.status === 401 || !data.authenticated) {
          setGateState({ status: 'unauthenticated' });
          return;
        }
        if (!resp.ok || !data.entitled) {
          setGateState({
            status: 'unpaid',
            message:
              data.error ||
              `${moduleName} requires an active paid license on your MEVO QUANT account.`,
          });
          return;
        }
        setGateState({ status: 'granted' });
      })
      .catch(() => {
        if (!cancelled) {
          if (user.role === 'admin') {
            setGateState({ status: 'granted' });
            return;
          }
          setGateState({
            status: 'unpaid',
            message: `Unable to verify your paid license for ${moduleName}.`,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [loading, user, moduleSlug, moduleName]);

  if (MEVO_BUILD_MODE) {
    return <>{children(BUILD_ADMIN_USER)}</>;
  }

  if (loading || gateState.status === 'checking') {
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#061322] text-slate-200 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="text-sm font-bold tracking-wider text-cyan-300">
            MEVO QUANT · {moduleName.toUpperCase()}
          </div>
          <div className="text-xs font-mono text-slate-400">
            Checking your central account &amp; paid module license...
          </div>
        </div>
      </div>
    );
  }

  if (gateState.status === 'unauthenticated' || !user) {
    if (unauthenticatedFallback !== undefined) {
      return <>{unauthenticatedFallback}</>;
    }
    const returnTarget = encodeURIComponent(`${location.pathname}${location.search}`);
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#F5F3F8]/70 py-16 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full rounded-2xl mevo-dark-panel border border-[#352252] p-8 text-white shadow-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#55D8F2] mb-3">
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>MEVO Central Account Required</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Sign in on the main site to open {moduleName}
          </h1>
          <p className="mt-3 text-sm text-[#F5F3F8]/80 leading-relaxed">
            Terminals do not have separate logins. Sign in once with your main MEVO QUANT account
            to unlock all of your paid terminals and modules automatically.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/login?redirect=${returnTarget}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
            >
              <span>Sign In on Main Site</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to={`/register?redirect=${returnTarget}`}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#F5F3F8] border border-[#352252] hover:border-[#8755E8] rounded-lg transition-colors"
            >
              <span>Create Account</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (gateState.status === 'unpaid') {
    if (unpaidFallback) {
      return <>{unpaidFallback({ user, message: gateState.message })}</>;
    }
    return (
      <div className="min-h-[calc(100vh-80px)] bg-[#F5F3F8]/70 py-16 px-4 flex items-center justify-center">
        <div className="max-w-lg w-full rounded-2xl bg-white border border-slate-200 p-8 shadow-xl">
          <div className="inline-flex items-center gap-2 text-xs font-mono text-[#8755E8] mb-3">
            <CreditCard className="w-4 h-4" aria-hidden="true" />
            <span>Paid Terminal Access Required</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-[#100D18]">
            {moduleName} is not unlocked on your plan
          </h1>
          <div className="mt-4 rounded-xl bg-[#F5F3F8] border border-slate-200 p-4 text-xs text-slate-700 flex items-center gap-2.5">
            <ShieldCheck className="w-4 h-4 text-[#35D6A0] shrink-0" aria-hidden="true" />
            <span>
              Signed in centrally as <strong className="text-[#100D18]">{user.email}</strong>
            </span>
          </div>
          <p className="mt-4 text-sm text-slate-600 leading-relaxed">
            {gateState.message} You can only launch terminals and modules included in your active
            paid entitlements.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#100D18] hover:bg-[#241638] rounded-lg transition-colors"
            >
              <span>View My Entitled Modules</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/pricing"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
            >
              <span>View Plans &amp; Pricing</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children(user)}</>;
}
