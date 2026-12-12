import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../eaTestBench/components/ErrorBoundary';
import { ModuleAccessGate } from '../components/auth/ModuleAccessGate';
import { StrategyLabMarketing } from '../components/strategyLab/StrategyLabMarketing';
import { StrategyLabWorkspace } from '../components/strategyLab/StrategyLabWorkspace';

export function StrategyLabPage() {
  return (
    <section aria-label="MEVO Strategy Lab Workspace" className="w-full">
      <ModuleAccessGate
        moduleSlug="strategy-lab"
        moduleName="Strategy Lab"
        unauthenticatedFallback={<StrategyLabMarketing />}
        unpaidFallback={({ user, message }) => (
          <StrategyLabMarketing
            signedInEmail={user.email}
            entitlementNotice={message}
          />
        )}
      >
        {(user) => (
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="min-h-[calc(100vh-80px)] bg-[#0B0814] text-slate-200 flex items-center justify-center p-6">
                  <div className="text-center space-y-2">
                    <div className="text-sm font-bold tracking-wider text-[#55D8F2]">
                      MEVO QUANT · STRATEGY LAB
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Loading Strategy Engineering workspace...
                    </div>
                  </div>
                </div>
              }
            >
              <StrategyLabWorkspace sessionUser={user} />
            </Suspense>
          </ErrorBoundary>
        )}
      </ModuleAccessGate>
    </section>
  );
}

export default StrategyLabPage;
