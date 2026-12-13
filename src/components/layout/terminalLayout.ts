/**
 * Routes that render as standalone terminal applications rather than inside
 * the marketing-site navigation and footer shell.
 */
export function isStandaloneTerminalPath(pathname: string): boolean {
  return (
    pathname === '/strategy-lab' ||
    pathname.startsWith('/strategy-lab/') ||
    pathname === '/integration/strategy-lab' ||
    pathname === '/quant-lab' ||
    pathname === '/integration/quant-lab' ||
    pathname === '/charting' ||
    pathname.startsWith('/charting/')
  );
}
