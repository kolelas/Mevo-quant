import { ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  const isStrategyLabApplication =
    pathname === '/strategy-lab' ||
    pathname.startsWith('/strategy-lab/') ||
    pathname === '/integration/strategy-lab';
  const isChartingApplication = pathname === '/charting';

  if (isStrategyLabApplication || isChartingApplication) {
    return (
      <div className={isChartingApplication ? 'min-h-screen w-full bg-[#050916]' : 'min-h-screen w-full bg-[#07040F] text-slate-100'}>
        <main className="min-h-screen w-full">{children}</main>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#100D18]">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}