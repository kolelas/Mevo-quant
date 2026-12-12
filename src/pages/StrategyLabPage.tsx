import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../eaTestBench/components/ErrorBoundary';
import { ModuleAccessGate } from '../components/auth/ModuleAccessGate';
import { StrategyLabMarketing } from '../components/strategyLab/StrategyLabMarketing';

const EaTestBenchApp = lazy(() => import('../eaTestBench/EaTestBenchApp'));

interface StrategyLabPageProps {
  moduleSlug?: 'quant-lab' | 'strategy-lab';
}

export function StrategyLabPage({ moduleSlug = 'strategy-lab' }: StrategyLabPageProps) {
  const moduleName = moduleSlug === 'quant-lab' ? 'Quant Lab' : 'Strategy Lab';
  const isStrategyLab = moduleSlug === 'strategy-lab';

  return (
    <section aria-label={`MEVO ${moduleName} Workspace`} className="w-full">
      <ModuleAccessGate
        moduleSlug={moduleSlug}
        moduleName={moduleName}
        unauthenticatedFallback={isStrategyLab ? <StrategyLabMarketing /> : undefined}
        unpaidFallback={
          isStrategyLab
            ? ({ user, message }) => (
                <StrategyLabMarketing
                  signedInEmail={user.email}
                  entitlementNotice={message}
                />
              )
            : undefined
        }
      >
        {(user) => (
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="min-h-[calc(100vh-80px)] bg-[#061322] text-slate-200 flex items-center justify-center p-6">
                  <div className="text-center space-y-2">
                    <div className="text-sm font-bold tracking-wider text-cyan-300">
                      MEVO QUANT · {moduleName.toUpperCase()}
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Loading workspace...
                    </div>
                  </div>
                </div>
              }
            >
              <EaTestBenchApp
                moduleSlug={moduleSlug}
                sessionUser={{
                  id: user.id,
                  email: user.email,
                  displayName: user.fullName,
                  isAdmin: user.role === 'admin',
                }}
              />
            </Suspense>
          </ErrorBoundary>
        )}
      </ModuleAccessGate>
    </section>
  );
}
