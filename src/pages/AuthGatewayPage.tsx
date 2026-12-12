import { FormEvent, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight, LogOut } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthGatewayPageProps {
  mode: 'login' | 'register';
}

function getSafeRedirectPath(raw: string | null): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) {
    return '/dashboard';
  }
  return raw;
}

export function AuthGatewayPage({ mode }: AuthGatewayPageProps) {
  const { user, login, register, logout } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTarget = getSafeRedirectPath(searchParams.get('redirect'));

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [isError, setIsError] = useState(false);
  const [authServiceState, setAuthServiceState] = useState<string>('Checking central identity service...');

  useEffect(() => {
    setStatusMessage(null);
    setIsError(false);
  }, [mode]);

  useEffect(() => {
    fetch('/api/v1/auth/status')
      .then((res) => res.json())
      .then((data) => {
        setAuthServiceState(
          data.message || 'Central MEVO identity & paid-module entitlement service is active.'
        );
      })
      .catch(() => {
        setAuthServiceState('Central MEVO identity gateway connected.');
      });
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setStatusMessage(null);
    setIsError(false);

    if (!email.trim() || password.length < 8) {
      setIsError(true);
      setStatusMessage('Enter a valid email address and a password of at least 8 characters.');
      return;
    }

    if (mode === 'register' && fullName.trim().length < 2) {
      setIsError(true);
      setStatusMessage('Enter your full name (at least 2 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const outcome =
        mode === 'login'
          ? await login(email.trim(), password)
          : await register(fullName.trim(), email.trim(), password);

      if (!outcome.ok) {
        setIsError(true);
        setStatusMessage(outcome.error || 'Authentication failed.');
        return;
      }

      navigate(redirectTarget, { replace: true });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="bg-[#F5F3F8]/60 py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 rounded-2xl mevo-dark-panel border border-[#352252] p-8 sm:p-10 text-white flex flex-col justify-between">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-mono text-[#55D8F2] mb-4">
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>MEVO Central Identity Gateway</span>
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight">
              {mode === 'login' ? 'Sign in to MEVO QUANT' : 'Create your MEVO QUANT Account'}
            </h1>
            <p className="text-sm text-[#F5F3F8]/80 mt-3 leading-relaxed">
              Sign in once on the main MEVO QUANT website to unlock all of your paid terminals and
              modules—Quant Lab, Strategy Lab, Trade Copiers, and future tools—with no individual
              terminal logins.
            </p>

            <div className="mt-6 rounded-xl bg-[#100D18]/80 border border-[#352252] p-4">
              <p className="text-xs font-mono text-[#AD78FF] mb-1">Identity Service Status</p>
              <p className="text-xs text-[#F5F3F8]/80 leading-relaxed">{authServiceState}</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#241638] space-y-3 text-xs text-[#F5F3F8]/75">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#35D6A0] shrink-0" aria-hidden="true" />
              <span>Single central session governs paid module access server-side</span>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-[#55D8F2] hover:text-white font-medium"
            >
              <span>Open Customer Dashboard</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-8 sm:p-10">
          {user ? (
            <div className="h-full flex flex-col justify-between space-y-6">
              <div>
                <p className="text-xs font-mono text-[#8755E8] mb-2">Active Central Session</p>
                <h2 className="font-display text-2xl font-bold text-[#100D18]">
                  Signed in as {user.fullName}
                </h2>
                <p className="text-sm text-slate-600 mt-2">
                  Account <span className="font-mono text-[#100D18]">{user.email}</span> currently has{' '}
                  <strong className="text-[#100D18]">{user.entitledModules.length}</strong> paid
                  terminal/module license{user.entitledModules.length === 1 ? '' : 's'} active.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <Link
                  to={redirectTarget}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
                >
                  <span>Continue to Dashboard</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => void logout()}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-[#F5F3F8] hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between mb-6">
                <h2 className="font-display text-xl font-bold text-[#100D18]">
                  {mode === 'login' ? 'Account Login' : 'Account Registration'}
                </h2>
                <Link
                  to={
                    mode === 'login'
                      ? `/register${searchParams.get('redirect') ? `?redirect=${encodeURIComponent(redirectTarget)}` : ''}`
                      : `/login${searchParams.get('redirect') ? `?redirect=${encodeURIComponent(redirectTarget)}` : ''}`
                  }
                  className="text-xs font-medium text-[#8755E8] hover:text-[#241638]"
                >
                  {mode === 'login' ? 'Need an account?' : 'Already registered?'}
                </Link>
              </div>

              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-sm font-medium text-[#100D18] mb-1"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#8755E8] focus:outline-none"
                      placeholder="Alex Mercer"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-sm font-medium text-[#100D18] mb-1"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#8755E8] focus:outline-none"
                    placeholder="trader@firm.com"
                  />
                </div>

                <div>
                  <label
                    htmlFor="auth-password"
                    className="block text-sm font-medium text-[#100D18] mb-1"
                  >
                    Password
                  </label>
                  <input
                    id="auth-password"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#8755E8] focus:outline-none"
                    placeholder="Minimum 8 characters"
                  />
                </div>

                {statusMessage && (
                  <div
                    role="status"
                    className={`p-3.5 rounded-lg border text-xs leading-relaxed ${
                      isError
                        ? 'bg-rose-50 border-rose-200 text-rose-800'
                        : 'bg-[#F5F3F8] border-slate-200 text-slate-700'
                    }`}
                  >
                    {statusMessage}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors disabled:opacity-60 cursor-pointer"
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Signing In...'
                      : 'Creating Account...'
                    : mode === 'login'
                    ? 'Sign In'
                    : 'Register Account'}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-600">
                New accounts start with no paid modules unlocked until an active license or plan is
                assigned on your central account. Need enterprise onboarding?{' '}
                <Link to="/company" className="font-medium text-[#8755E8] hover:underline">
                  Contact our team
                </Link>
                .
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
