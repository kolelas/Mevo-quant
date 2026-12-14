/**
 * Routes that render as standalone terminal applications rather than inside
 * the marketing-site navigation and footer shell.
 */
export function isChartingTerminalPath(pathname: string): boolean {
  return pathname === '/charting' || pathname.startsWith('/charting/');
}

export function isScreeningTerminalPath(pathname: string): boolean {
  return pathname === '/screeners' || pathname.startsWith('/screeners/');
}

export function isTradeCopierTerminalPath(pathname: string): boolean {\n  return pathname === '/trade-copier' || pathname.startsWith('/trade-copier/');\n}\n\nexport function isStandaloneTerminalPath(pathname: string): boolean {
  return (
    pathname === '/strategy-lab' ||
    pathname.startsWith('/strategy-lab/') ||
    pathname === '/integration/strategy-lab' ||
    pathname === '/quant-lab' ||
    pathname === '/integration/quant-lab' ||
    isChartingTerminalPath(pathname) ||
    isScreeningTerminalPath(pathname) ||\n    isTradeCopierTerminalPath(pathname)
  );
}
