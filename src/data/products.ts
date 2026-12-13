import {
  IntegrationContract,
  ProductCategory,
  ProductDefinition,
  ProductFamilyDefinition,
} from '../types/ecosystem';
import { LAB_PRODUCTS } from './productCatalogLabs';
import { COPIER_PRODUCTS } from './productCatalogCopiers';
import { SCREENER_PRODUCTS } from './productCatalogScreeners';
import { SYSTEM_AND_MODULE_PRODUCTS } from './productCatalogSystems';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: 'research-validation',
    name: 'Quantitative Research',
    description:
      'Historical strategy backtesting, optimization loops, Monte Carlo stress testing, and walk-forward analytics.',
  },
  {
    id: 'strategy-engineering',
    name: 'Strategy Engineering',
    description:
      'AI-assisted strategy design, visual rule composition, MQL5 editing, and Expert Advisor development.',
  },
  {
    id: 'execution-copying',
    name: 'Execution & Trade Copying',
    description:
      'Dedicated Starter, Pro, and Institutional multi-account trade copier editions.',
  },
  {
    id: 'market-intelligence',
    name: 'Market Screeners',
    description:
      'Dedicated Stock, Crypto, and Forex quantitative market scanners.',
  },
  {
    id: 'automated-systems',
    name: 'Expert Advisors',
    description:
      'Separate Directional and Grid MetaTrader 5 Expert Advisor families engineered for explicit risk.',
  },
  {
    id: 'indicators-analytics',
    name: 'Indicators',
    description:
      'Technical indicators, custom MEVO indicators, and future AI-developed indicators.',
  },
  {
    id: 'signal-services',
    name: 'Trading Signals',
    description:
      'Forex, Crypto, Stocks, and strategy-specific trading signal feeds.',
  },
  {
    id: 'charting-visualization',
    name: 'Charting',
    description:
      'Standalone multi-asset charting platform planned as an independent product.',
  },
];

export const PRODUCT_FAMILIES: ProductFamilyDefinition[] = [
  {
    id: 'trade-copiers',
    slug: 'trade-copiers',
    canonicalPath: '/products/trade-copiers',
    name: 'MEVO Trade Copiers',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    tagline: 'Compare Starter, Pro, and Institutional trade replication editions.',
    overview:
      'Each MEVO Trade Copier tier serves a distinct operational scale—from 1-to-3 personal account copying (Starter), to multi-master cross-broker routing (Pro), up to high-capacity desk distribution with audit trails and API hooks (Institutional). Select the dedicated edition page below for complete specs and limitations.',
    status: 'Coming Soon',
    memberSlugs: ['trade-copier-starter', 'trade-copier-pro', 'trade-copier-institutional'],
    comparisonNote:
      'Starter, Pro, and Institutional are independent product pages with separate specifications and capabilities.',
  },
  {
    id: 'market-screeners',
    slug: 'market-screeners',
    canonicalPath: '/products/market-screeners',
    name: 'MEVO Market Screeners',
    categoryId: 'market-intelligence',
    categoryLabel: 'Market Screeners',
    tagline: 'Compare Stock, Crypto, and Forex quantitative scanners.',
    overview:
      'Each market behaves differently. MEVO splits market screening into three specialized products covering equity relative volume & liquidity (Stock Screener), 24/7 digital asset volatility & correlation (Crypto Screener), and G8 currency strength & session spreads (Forex Screener).',
    status: 'In Development',
    memberSlugs: ['screener-stocks', 'screener-crypto', 'screener-forex'],
    comparisonNote:
      'Each asset-class screener carries its own dedicated metrics and information page.',
  },
  {
    id: 'expert-advisors',
    slug: 'expert-advisors',
    canonicalPath: '/products/expert-advisors',
    name: 'MEVO Expert Advisors',
    categoryId: 'automated-systems',
    categoryLabel: 'Expert Advisors',
    tagline: 'Compare Directional Expert Advisors vs. Grid Expert Advisors.',
    overview:
      'Directional EAs and Grid EAs use fundamentally different risk architectures. Directional systems enforce mandatory per-trade stop-losses without basket averaging, whereas Grid systems manage volatility-spaced ranges bounded by strict level caps and equity circuit breakers.',
    status: 'Coming Soon',
    memberSlugs: ['ea-directional', 'ea-grid'],
    comparisonNote:
      'Review each Expert Advisor family page separately before choosing an execution profile.',
  },
];

export const PRODUCTS: ProductDefinition[] = [
  ...LAB_PRODUCTS,
  ...COPIER_PRODUCTS,
  ...SCREENER_PRODUCTS,
  ...SYSTEM_AND_MODULE_PRODUCTS,
];

export const LEGACY_PRODUCT_ROUTE_REDIRECTS: Record<string, string> = {
  '/products/trading-signals': '/products/signals',
  '/products/trade-copiers/starter': '/products/trade-copier/starter',
  '/products/trade-copiers/pro': '/products/trade-copier/pro',
  '/products/trade-copiers/institutional': '/products/trade-copier/institutional',
};

export const INTEGRATION_CONTRACTS: IntegrationContract[] = [
  {
    productId: 'prod-quant-lab',
    productName: 'Quant Lab',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Central Identity & Paid Entitlement Session',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Connected via Central Account Gate',
  },
  {
    productId: 'prod-strategy-lab',
    productName: 'Strategy Lab',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Central Identity & Paid Entitlement Session',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Active Studio Boundary — /strategy-lab',
  },
  {
    productId: 'prod-charting',
    productName: 'MEVO Charting',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Central Identity & Paid Entitlement Session',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Roadmap — Coming Soon',
  },
  {
    productId: 'prod-trade-copier-institutional',
    productName: 'Trade Copiers (Starter / Pro / Institutional)',
    runtimeModel: 'Desktop / Terminal Module',
    authProtocol: 'Central License Key Verification API',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Schema Prepared — Coming Soon',
  },
];
