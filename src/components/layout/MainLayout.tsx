import { ReactNode, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { isChartingTerminalPath, isStandaloneTerminalPath } from './terminalLayout';

interface MainLayoutProps {
  children: ReactNode;
}

export function MainLayout({ children }: MainLayoutProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);

  if (isStandaloneTerminalPath(pathname)) {
    return (
      <div className={isChartingTerminalPath(pathname) ? 'min-h-screen w-full bg-[#050916]' : 'min-h-screen w-full bg-[#07040F] text-slate-100'}>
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