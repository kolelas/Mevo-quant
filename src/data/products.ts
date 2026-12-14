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
      'One unified Pro multi-account trade copier product.',
  },
  {
    id: 'market-intelligence',
    name: 'Market Screeners',
    description:
      'One combined terminal that scans equities, digital assets, and foreign exchange with category filters.',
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
  ...SCREENER_PRODUCTS.slice(0, 1),
  ...SYSTEM_AND_MODULE_PRODUCTS,
];

export const LEGACY_PRODUCT_ROUTE_REDIRECTS: Record<string, string> = {
  '/products/trading-signals': '/products/signals',
  '/products/screeners/stocks': '/products/market-screeners',
  '/products/screeners/crypto': '/products/market-screeners',
  '/products/screeners/forex': '/products/market-screeners',
  '/trade-copier': '/products/trade-copier/pro',
  '/products/trade-copiers': '/products/trade-copier/pro',
  '/products/trade-copiers/starter': '/products/trade-copier/pro',
  '/products/trade-copiers/pro': '/products/trade-copier/pro',
  '/products/trade-copiers/institutional': '/products/trade-copier/pro',
  '/products/trade-copier/starter': '/products/trade-copier/pro',
  '/products/trade-copier/institutional': '/products/trade-copier/pro',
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
    productId: 'prod-mevo-trade-copier-pro',
    productName: 'Mevo Trade-Copier Pro',
    runtimeModel: 'Desktop / Terminal Module',
    authProtocol: 'Central License Key Verification API',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Local simulation terminal — /products/trade-copier/pro',
  },
];
