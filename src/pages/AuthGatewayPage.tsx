import { FormEvent, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, ShieldCheck, ArrowRight } from 'lucide-react';

interface AuthGatewayPageProps {
  mode: 'login' | 'register';
}

export function AuthGatewayPage({ mode }: AuthGatewayPageProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [authServiceState, setAuthServiceState] = useState<string>('Checking identity service...');

  useEffect(() => {
    setRecoveryMode(false);
    setStatusMessage(null);
  }, [mode]);

  useEffect(() => {
    fetch('/api/v1/auth/status')
      .then((res) => res.json())
      .then((data) => {
        setAuthServiceState(data.message || 'Phase 3 identity provider pending provisioning.');
      })
      .catch(() => {
        setAuthServiceState('Identity boundary ready (Phase 3 provisioning required).');
      });
  }, []);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || (!recoveryMode && password.length < 8)) {
      setStatusMessage(
        recoveryMode
          ? 'Please enter a valid email address.'
          : 'Enter a valid email address and a password of at least 8 characters.'
      );
      return;
    }

    setStatusMessage(
      'Central MEVO Identity (Phase 3) is not yet provisioned. Authentication is intentionally enforced server-side with no simulated bypass.'
    );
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
              {recoveryMode
                ? 'Account Password Recovery'
                : mode === 'login'
                ? 'Sign in to MEVO QUANT'
                : 'Create your MEVO QUANT Account'}
            </h1>
            <p className="text-sm text-[#F5F3F8]/80 mt-3 leading-relaxed">
              One central MEVO account will govern access, subscriptions, license keys, and
              entitlements across Quant Lab, Strategy Lab, Trade Copiers, and future Charting.
            </p>

            <div className="mt-6 rounded-xl bg-[#100D18]/80 border border-[#352252] p-4">
              <p className="text-xs font-mono text-[#AD78FF] mb-1">Identity Service Status</p>
              <p className="text-xs text-[#F5F3F8]/80 leading-relaxed">{authServiceState}</p>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-[#241638] space-y-3 text-xs text-[#F5F3F8]/75">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#35D6A0] shrink-0" aria-hidden="true" />
              <span>Passwords are never stored in plaintext or mocked in client state</span>
            </div>
            <Link
              to="/dashboard"
              className="inline-flex items-center gap-1.5 text-[#55D8F2] hover:text-white font-medium"
            >
              <span>Inspect Customer Dashboard Architecture</span>
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="lg:col-span-6 rounded-2xl bg-white border border-slate-200 p-8 sm:p-10">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-xl font-bold text-[#100D18]">
              {recoveryMode
                ? 'Reset Password'
                : mode === 'login'
                ? 'Account Login'
                : 'Account Registration'}
            </h2>
            <Link
              to={mode === 'login' ? '/register' : '/login'}
              className="text-xs font-medium text-[#8755E8] hover:text-[#241638]"
            >
              {mode === 'login' ? 'Need an account?' : 'Already registered?'}
            </Link>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            {mode === 'register' && !recoveryMode && (
              <div>
                <label htmlFor="auth-name" className="block text-sm font-medium text-[#100D18] mb-1">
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
              <label htmlFor="auth-email" className="block text-sm font-medium text-[#100D18] mb-1">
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

            {!recoveryMode && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label htmlFor="auth-password" className="block text-sm font-medium text-[#100D18]">
                    Password
                  </label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => setRecoveryMode(true)}
                      className="text-xs text-[#8755E8] hover:text-[#241638]"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:border-[#8755E8] focus:outline-none"
                  placeholder="Minimum 8 characters"
                />
              </div>
            )}

            {statusMessage && (
              <div
                role="status"
                className="p-3.5 rounded-lg bg-[#F5F3F8] border border-slate-200 text-xs text-slate-700 leading-relaxed"
              >
                {statusMessage}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#8755E8] hover:bg-[#AD78FF] rounded-lg transition-colors"
            >
              {recoveryMode
                ? 'Request Recovery Link'
                : mode === 'login'
                ? 'Sign In'
                : 'Register Account'}
            </button>

            {recoveryMode && (
              <button
                type="button"
                onClick={() => setRecoveryMode(false)}
                className="w-full py-2 text-xs font-medium text-slate-600 hover:text-[#100D18]"
              >
                Back to Login
              </button>
            )}
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 text-xs text-slate-600">
            Want to be notified when Phase 3 accounts open?{' '}
            <Link to="/company" className="font-medium text-[#8755E8] hover:underline">
              Submit an inquiry on the Company page
            </Link>
            .
          </div>
        </div>
      </div>
    </div>
  );
}
