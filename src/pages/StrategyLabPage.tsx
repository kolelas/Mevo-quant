import { lazy, Suspense } from 'react';
import { ErrorBoundary } from '../eaTestBench/components/ErrorBoundary';
import { useAuth, type CentralUser } from '../context/AuthContext';
import { StrategyLabMarketing } from '../components/strategyLab/StrategyLabMarketing';
import { StrategyLabWorkspace } from '../components/strategyLab/StrategyLabWorkspace';

const BUILD_PREVIEW_USER: CentralUser = {
  id: 'strategy-lab-build-preview',
  email: 'build-preview@mevo.local',
  fullName: 'MEVO Strategy Lab Build Preview',
  role: 'admin',
  entitledModules: ['strategy-lab', 'quant-lab'],
  createdAt: new Date(0).toISOString(),
};

export function StrategyLabPage() {
  const { user, loading } = useAuth();
  // Build access is enabled by default so the owner can use the workspace without a paid account or repeated login during development.
  // Set VITE_STRATEGY_LAB_BUILD_PREVIEW=false only when the product is ready to enforce central account access.
  const buildPreviewEnabled = import.meta.env.VITE_STRATEGY_LAB_BUILD_PREVIEW !== 'false';

  if (buildPreviewEnabled) {
    return (
      <section aria-label="MEVO Strategy Lab Build Preview" className="w-full">
        <ErrorBoundary>
          <Suspense fallback={<div className="min-h-screen bg-[#07040F] text-slate-200 flex items-center justify-center">Loading Strategy Lab workspace...</div>}>
            <StrategyLabWorkspace sessionUser={user ?? BUILD_PREVIEW_USER} />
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
      <ErrorBoundary>
        <Suspense fallback={<div className="min-h-screen bg-[#07040F] text-slate-200 flex items-center justify-center">Loading Strategy Lab workspace...</div>}>
          <StrategyLabWorkspace sessionUser={user} />
        </Suspense>
      </ErrorBoundary>
    </section>
  );
}

export default StrategyLabPage;
