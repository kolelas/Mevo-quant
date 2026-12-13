import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../eaTestBench/components/ErrorBoundary';
import { useAuth } from '../context/AuthContext';
import { BUILD_ADMIN_USER, MEVO_BUILD_MODE } from '../config/buildMode';
import { StrategyLabMarketing } from '../components/strategyLab/StrategyLabMarketing';
import { StrategyLabWorkspace } from '../components/strategyLab/StrategyLabWorkspace';
import { OrchestratorLauncher } from '../components/orchestrator/OrchestratorLauncher';

export function StrategyLabPage() {
  const { user, loading } = useAuth();
  const buildPreviewEnabled = MEVO_BUILD_MODE || import.meta.env.VITE_STRATEGY_LAB_BUILD_PREVIEW === 'true';

  if (buildPreviewEnabled) {
    return (
      <section aria-label="MEVO Strategy Lab Build Preview" className="w-full">
        <div className="fixed bottom-5 right-5 z-[100]"><OrchestratorLauncher initialTerminal="strategy-lab" compact /></div>
        <ErrorBoundary>
          <Suspense fallback={<div className="min-h-screen bg-[#07040F] text-slate-200 flex items-center justify-center">Loading Strategy Lab workspace...</div>}>
            <StrategyLabWorkspace sessionUser={user ?? BUILD_ADMIN_USER} />
          </Suspense>
        </ErrorBoundary>
      </section>
    );
  }

  if (loading) {
    return <div className="min-h-screen bg-[#07040F] text-slate-200 flex items-center justify-center">Loading MEVO Strategy Lab...</div>;
  }

  if (!user) {
    return <StrategyLabMarketing />;
  }

  return (
    <section aria-label="MEVO Strategy Lab Workspace" className="w-full">
      <div className="fixed bottom-5 right-5 z-[100]"><OrchestratorLauncher initialTerminal="strategy-lab" compact /></div>
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#07040F] text-slate-200 flex items-center justify-center">Loading Strategy Lab workspace...</div>}>
          <StrategyLabWorkspace sessionUser={user} />
        </Suspense>
      </ErrorBoundary>
    </section>
  );
}

export default StrategyLabPage;
