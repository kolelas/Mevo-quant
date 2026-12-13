import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../eaTestBench/components/ErrorBoundary';
import { ModuleAccessGate } from '../components/auth/ModuleAccessGate';
import { OrchestratorLauncher } from '../components/orchestrator/OrchestratorLauncher';

const EaTestBenchApp = lazy(() => import('../eaTestBench/EaTestBenchApp'));

export function QuantLabPage() {
  return (
    <section aria-label="MEVO Quant Lab Workspace" className="w-full">
      <div className="fixed bottom-5 right-5 z-[100]"><OrchestratorLauncher initialTerminal="quant-lab" compact /></div>
      <ModuleAccessGate
        moduleSlug="quant-lab"
        moduleName="Quant Lab"
      >
        {(user) => (
          <ErrorBoundary>
            <Suspense
              fallback={
                <div className="min-h-[calc(100vh-80px)] bg-[#061322] text-slate-200 flex items-center justify-center p-6">
                  <div className="text-center space-y-2">
                    <div className="text-sm font-bold tracking-wider text-cyan-300">
                      MEVO QUANT · QUANT LAB
                    </div>
                    <div className="text-xs font-mono text-slate-400">
                      Loading research terminal &amp; backtesting engine...
                    </div>
                  </div>
                </div>
              }
            >
              <EaTestBenchApp
                moduleSlug="quant-lab"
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

export default QuantLabPage;
