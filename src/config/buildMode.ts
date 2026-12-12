import type { CentralUser } from '../context/AuthContext';

/**
 * Temporary development switch.
 * Build Mode is enabled unless VITE_MEVO_BUILD_MODE is explicitly set to "false".
 * Disable it only when the website is ready for its launch authentication and billing flows.
 */
export const MEVO_BUILD_MODE = import.meta.env.VITE_MEVO_BUILD_MODE !== 'false';

export const BUILD_ADMIN_USER: CentralUser = {
  id: 'mevo-build-owner',
  email: 'owner@mevo.local',
  fullName: 'MEVO Build Administrator',
  role: 'admin',
  entitledModules: [
    'quant-lab',
    'strategy-lab',
    'trade-copiers',
    'market-screeners',
    'expert-advisors',
    'indicators',
    'trading-signals',
    'charting',
  ],
  createdAt: '2026-12-12T00:00:00.000Z',
};
