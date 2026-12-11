import { IntegrationContract, ProductCategory, ProductDefinition } from '../types/ecosystem';

export const PRODUCT_CATEGORIES: ProductCategory[] = [
  {
    id: 'research-validation',
    name: 'Quantitative Research',
    description: 'Historical strategy backtesting, optimization loops, Monte Carlo stress testing, and walk-forward analytics.',
  },
  {
    id: 'strategy-engineering',
    name: 'Strategy Engineering',
    description: 'AI-assisted strategy design, visual rule composition, MQL5 editing, and Expert Advisor development.',
  },
  {
    id: 'execution-copying',
    name: 'Execution & Trade Copying',
    description: 'Multi-account synchronization editions scaled for individual traders and desks.',
  },
  {
    id: 'market-intelligence',
    name: 'Market Screeners',
    description: 'Cross-asset quantitative screening across Stock, Crypto, and Forex markets.',
  },
  {
    id: 'automated-systems',
    name: 'Expert Advisors',
    description: 'Systematic directional and grid trading Expert Advisors engineered for disciplined risk.',
  },
  {
    id: 'indicators-analytics',
    name: 'Indicators',
    description: 'Technical indicators, custom MEVO indicators, and future AI-developed indicators.',
  },
  {
    id: 'signal-services',
    name: 'Trading Signals',
    description: 'Forex, Crypto, Stocks, and strategy-specific trading signal feeds.',
  },
  {
    id: 'charting-visualization',
    name: 'Charting',
    description: 'Standalone multi-asset charting platform planned as an independent product.',
  },
];

export const PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-quant-lab',
    slug: 'quant-lab',
    name: 'Quant Lab',
    categoryId: 'research-validation',
    categoryLabel: 'Quantitative Research',
    tagline: 'Historical backtesting, optimization loops, Monte Carlo analysis, and walk-forward validation.',
    shortDescription:
      'Independent quantitative research platform for historical strategy backtesting, time-based, genetic and exhaustive optimization, Monte Carlo analysis, and AI-assisted research.',
    fullDescription:
      'Quant Lab is a dedicated quantitative strategy research and validation platform built as an independent application within the MEVO QUANT ecosystem. It separates statistical validation from strategy authoring—supporting historical backtesting, time-based optimization loops, genetic and exhaustive parameter optimization, Monte Carlo analysis, walk-forward validation, and strategy comparison.',
    status: 'In Development',
    featured: true,
    isIndependentApp: true,
    integrationEntryPath: '/integration/quant-lab',
    integrationNote:
      'Quant Lab is an independent application currently under active development. Its dedicated repository will connect through MEVO Identity & Entitlement APIs without coupling to this marketing portal.',
    heroImage: '/src/assets/images/product_quant_lab_1796906010039.jpg',
    accentTone: 'violet',
    features: [
      {
        title: 'Historical Backtesting & Strategy Comparison',
        description:
          'Evaluate execution fidelity across historical regimes with configurable spread, slippage, and side-by-side strategy comparison metrics.',
      },
      {
        title: 'Time-Based, Genetic & Exhaustive Optimization',
        description:
          'Run structured parameter sweeps and time-based optimization loops using genetic search or exhaustive grids where supported.',
      },
      {
        title: 'Monte Carlo & Walk-Forward Validation',
        description:
          'Quantify drawdown confidence intervals via resampling and isolate out-of-sample stability across rolling forward windows.',
      },
      {
        title: 'AI-Assisted Quantitative Research',
        description:
          'Surface regime sensitivity, parameter cliffs, and diagnostic anomalies as a research aid—never as an unsupported prediction guarantee.',
      },
    ],
    benefits: [
      'Separates rigorous statistical validation from initial strategy generation.',
      'Quantifies out-of-sample degradation before deploying automated capital.',
      'Connects directly to MEVO central licensing and account entitlements upon release.',
    ],
    specs: [
      { label: 'Application Architecture', value: 'Independent Web Application' },
      { label: 'Optimization Modes', value: 'Time-Based, Genetic, Exhaustive' },
      { label: 'Validation Methods', value: 'Backtest, Walk-Forward, Monte Carlo' },
      { label: 'Current Stage', value: 'In Active Development (Repo Pending)' },
    ],
    systemRequirements: [
      'Modern desktop web browser (Chromium, Firefox, Safari)',
      'Active MEVO QUANT central account (Phase 3 rollout)',
      'Compatible strategy configuration or trade-history datasets',
    ],
    faqs: [
      {
        question: 'Is Quant Lab already live for public onboarding?',
        answer:
          'No. Quant Lab is currently in active development as an independent codebase. This page serves as the official product specification and future integration entry point.',
      },
      {
        question: 'Can Quant Lab test strategies built inside Strategy Lab?',
        answer:
          'Yes. The MEVO workflow is designed so structured strategy configurations created in Strategy Lab can pass into Quant Lab for backtesting, optimization, and statistical validation.',
      },
    ],
    documentationLinks: [
      { title: 'Quant Lab Architecture Overview', path: '/resources?item=quant-lab-architecture' },
      { title: 'Connected Research Workflow', path: '/solutions' },
    ],
    pricingNote: 'Commercial tiers and seat entitlements are pending finalization ahead of public release.',
  },
  {
    id: 'prod-strategy-lab',
    slug: 'strategy-lab',
    name: 'Strategy Lab',
    categoryId: 'strategy-engineering',
    categoryLabel: 'Strategy Engineering',
    tagline: 'Visual strategy builder, AI-assisted development, Expert Advisors, indicators, and MQL5 validation.',
    shortDescription:
      'Dedicated strategy development studio combining visual strategy building, AI-assisted coding, EA and indicator creation, manual coding, and MQL5 validation—not a charting app.',
    fullDescription:
      'Strategy Lab is an engineering studio built specifically for designing, structuring, and validating automated trading strategies, Expert Advisors, and indicators. It is strictly a strategy development environment—not a charting application—supporting modular visual building, AI-collaborative synthesis, manual coding, and MQL5 code editing and validation.',
    status: 'In Development',
    featured: true,
    isIndependentApp: true,
    integrationEntryPath: '/integration/strategy-lab',
    integrationNote:
      'Strategy Lab operates as an independent studio application connected to central MEVO accounts, licensing, and downstream Quant Lab validation pipelines.',
    heroImage: '/src/assets/images/product_strategy_lab_1796906010324.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Visual Strategy Building',
        description:
          'Assemble modular entry conditions, technical indicators, session filters, and risk-management rules in a structured node canvas.',
      },
      {
        title: 'AI-Assisted Strategy & Indicator Development',
        description:
          'Collaborate with AI to draft rule logic, debug conditions, and generate MQL5 structures while maintaining full developer control.',
      },
      {
        title: 'MQL5 Code Editing & Validation',
        description:
          'Edit Expert Advisors and custom indicators manually with syntax verification and broker-constraint safeguards.',
      },
      {
        title: 'Structured Export to Quant Lab',
        description:
          'Transfer strategy definitions, parameter ranges, and version metadata cleanly to Quant Lab for statistical testing.',
      },
    ],
    benefits: [
      'Bridges modular visual rule design and direct MQL5 engineering in one dedicated studio.',
      'Keeps strategy authoring modular and distinct from charting terminals.',
      'Feeds structured strategy definitions into Quant Lab for stress testing.',
    ],
    specs: [
      { label: 'Application Scope', value: 'Strategy, EA & Indicator Studio (Non-Charting)' },
      { label: 'Code Targets', value: 'MQL5 Expert Advisors & Indicators' },
      { label: 'Authoring Modes', value: 'Visual Builder, AI Collaboration, Manual Code' },
      { label: 'Current Stage', value: 'In Active Development' },
    ],
    systemRequirements: [
      'Desktop browser environment (1280px+ recommended)',
      'MEVO QUANT central account and studio entitlement (upon release)',
      'MetaTrader 5 compiler / terminal for local MQL5 deployment',
    ],
    faqs: [
      {
        question: 'Does Strategy Lab include an interactive price charting workspace?',
        answer:
          'No. Strategy Lab focuses exclusively on strategy, Expert Advisor, and indicator engineering. Charting will be delivered separately through MEVO Charting.',
      },
      {
        question: 'Who is Strategy Lab built for?',
        answer:
          'Algorithmic traders, MQL5 developers, and systematic desks who want structured iteration across visual logic, AI-assisted drafting, and manual code control.',
      },
    ],
    documentationLinks: [
      { title: 'Strategy Lab Engineering Specification', path: '/resources?item=strategy-lab-spec' },
      { title: 'MQL5 Validation Standards', path: '/resources?item=mql5-validation-standards' },
    ],
    pricingNote: 'Studio subscription plans will be published alongside the commercial release schedule.',
  },
  {
    id: 'prod-trade-copiers',
    slug: 'trade-copiers',
    name: 'Trade Copiers',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    tagline: 'Multi-account order replication across Starter, Pro, and Institutional editions.',
    shortDescription:
      'Synchronize master execution across follower accounts with configurable lot scaling, risk multipliers, and edition-based entitlements.',
    fullDescription:
      'MEVO Trade Copiers provide deterministic order routing and risk-normalized position mirroring across trading accounts. Built around three clear editions—Starter, Pro, and Institutional—the architecture maps directly to MEVO central license keys and entitlement tiers.',
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    accentTone: 'emerald',
    features: [
      {
        title: 'Flexible Allocation Modes',
        description:
          'Configure fixed lot, balance-proportional, equity-ratio, or risk-percentage scaling per follower account.',
      },
      {
        title: 'Symbol & Broker Mapping',
        description:
          'Normalize suffix differences, contract sizes, and minimum step increments across heterogeneous broker feeds.',
      },
      {
        title: 'Drawdown & Exposure Safeguards',
        description:
          'Enforce per-account maximum slippage thresholds, equity stops, and automated decoupling protections.',
      },
    ],
    benefits: [
      'Clean separation into Starter, Pro, and Institutional editions.',
      'Unified license enforcement through the central MEVO account dashboard.',
      'Designed for personal multi-account setups through prop and fund desks.',
    ],
    editions: [
      {
        id: 'copier-starter',
        name: 'Starter',
        summary: 'Essential single-master replication for personal multi-account workflows.',
        targetAudience: 'Individual systematic traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'COPIER_STARTER',
        highlights: [
          '1 Master to up to 3 Follower accounts',
          'Fixed and equity-proportional lot scaling',
          'Standard slippage guard controls',
        ],
      },
      {
        id: 'copier-pro',
        name: 'Pro',
        summary: 'Multi-master routing, symbol mapping, and granular risk controls.',
        targetAudience: 'Active portfolio traders & signal managers',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'COPIER_PRO',
        highlights: [
          'Multiple Master sources with routing rules',
          'Custom symbol suffix and contract normalization',
          'Per-follower equity stop and session filters',
        ],
      },
      {
        id: 'copier-institutional',
        name: 'Institutional',
        summary: 'High-capacity desk distribution with audit logging and priority support.',
        targetAudience: 'Proprietary desks, PAMM/MAM operators & funds',
        status: 'Coming Soon',
        pricingPlaceholder: 'Custom / Pending Release',
        entitlementCode: 'COPIER_INSTITUTIONAL',
        highlights: [
          'High-volume follower account scaling',
          'Dedicated execution audit logs and API hooks',
          'Centralized organization license management',
        ],
      },
    ],
    specs: [
      { label: 'Planned Editions', value: 'Starter, Pro, Institutional' },
      { label: 'Licensing Model', value: 'Account-bound MEVO License Keys' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    faqs: [
      {
        question: 'Can I purchase a Trade Copier license today?',
        answer:
          'Not yet. All three Trade Copier editions are currently scheduled for upcoming release and are clearly marked Coming Soon.',
      },
    ],
    documentationLinks: [
      { title: 'Ecosystem Licensing Architecture', path: '/resources?item=licensing-architecture' },
    ],
    pricingNote: 'Edition pricing for Starter, Pro, and Institutional will be announced prior to launch.',
  },
  {
    id: 'prod-market-screeners',
    slug: 'market-screeners',
    name: 'Market Screeners',
    categoryId: 'market-intelligence',
    categoryLabel: 'Market Screeners',
    tagline: 'Dedicated Stock, Crypto, and Forex screening modules powered by quantitative filters.',
    shortDescription:
      'Scan global equities, digital assets, and currency pairs using volatility regimes, multi-timeframe structure, and statistical anomalies.',
    fullDescription:
      'MEVO Market Screeners organize cross-asset opportunity discovery into three focused scanners—Stock Screener, Crypto Screener, and Forex Screener—so traders isolate regimes and setups aligned with their systematic rules.',
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    accentTone: 'cyan',
    features: [
      {
        title: 'Stock Screener',
        description:
          'Filter equities by relative volume, ATR compression, momentum dispersion, and institutional liquidity thresholds.',
      },
      {
        title: 'Crypto Screener',
        description:
          'Track perpetual funding divergence, realized vs. implied volatility shifts, and cross-exchange liquidity regimes.',
      },
      {
        title: 'Forex Screener',
        description:
          'Identify currency strength divergence, session range expansion, and macro spread normalization windows.',
      },
    ],
    benefits: [
      'Eliminates manual chart flipping across hundreds of instruments.',
      'Aligns watchlist generation with quantitative entry criteria.',
    ],
    editions: [
      {
        id: 'screener-stock',
        name: 'Stock',
        summary: 'Equities factor, volatility, and liquidity screening engine.',
        targetAudience: 'Equity & swing systematic traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'SCREENER_STOCK',
        highlights: ['Factor & volatility filters', 'Watchlist export', 'Custom alert thresholds'],
      },
      {
        id: 'screener-crypto',
        name: 'Crypto',
        summary: 'Digital asset momentum, funding, and regime scanner.',
        targetAudience: 'Crypto quantitative traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'SCREENER_CRYPTO',
        highlights: ['24/7 regime tracking', 'Pair correlation scans', 'Liquidity filters'],
      },
      {
        id: 'screener-forex',
        name: 'Forex',
        summary: 'Currency strength, session volatility, and spread intelligence.',
        targetAudience: 'FX algorithmic & discretionary traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'SCREENER_FOREX',
        highlights: ['Major & cross pair matrix', 'Session ATR filters', 'Carry & range metrics'],
      },
    ],
    specs: [
      { label: 'Asset Coverage', value: 'Stock, Crypto, Forex' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    faqs: [
      {
        question: 'Will each screener be available individually or bundled?',
        answer:
          'The MEVO catalogue supports both individual screener entitlements and multi-asset bundle plans.',
      },
    ],
    documentationLinks: [
      { title: 'Product Roadmap & Release Cadence', path: '/resources?item=ecosystem-roadmap' },
    ],
    pricingNote: 'Screener bundles and standalone access pricing are pending release confirmation.',
  },
  {
    id: 'prod-expert-advisors',
    slug: 'expert-advisors',
    name: 'Expert Advisors',
    categoryId: 'automated-systems',
    categoryLabel: 'Expert Advisors',
    tagline: 'Systematic Directional Trading and Grid Trading EAs engineered with strict risk controls.',
    shortDescription:
      'Production-structured MetaTrader 5 Expert Advisors categorized across directional trading models and bounded grid execution frameworks.',
    fullDescription:
      'MEVO Expert Advisors deliver transparent execution rules, broker-constraint validation, and configurable risk ceilings across two core families: Directional trading and Grid trading.',
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    accentTone: 'violet',
    features: [
      {
        title: 'Directional Trading EAs',
        description:
          'Single-position and scaled-entry trend, mean-reversion, and volatility breakout systems with explicit stop-loss enforcement.',
      },
      {
        title: 'Grid Trading EAs',
        description:
          'Exposure-capped grid execution engines with volatility-adjusted spacing, maximum level limits, and equity circuit breakers.',
      },
      {
        title: 'Broker & Prop-Firm Risk Guards',
        description:
          'Built-in spread filters, volume normalization, daily drawdown limits, and news-window halts.',
      },
    ],
    benefits: [
      'Every EA includes documented strategy mechanics and risk parameters.',
      'No unverified profitability promises—full validation methodologies disclosed.',
    ],
    editions: [
      {
        id: 'ea-directional',
        name: 'Directional Trading',
        summary: 'Systematic directional algorithms with hard stop-loss and regime filtering.',
        targetAudience: 'Automated MT5 traders & prop accounts',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'EA_DIRECTIONAL',
        highlights: ['Fixed stop-loss architecture', 'Session & spread validation', 'MT5 native'],
      },
      {
        id: 'ea-grid',
        name: 'Grid Trading',
        summary: 'Bounded grid execution with strict drawdown and exposure ceilings.',
        targetAudience: 'Range-regime automated traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release Pricing',
        entitlementCode: 'EA_GRID',
        highlights: ['Dynamic ATR grid spacing', 'Hard equity protection', 'Max basket cap'],
      },
    ],
    specs: [
      { label: 'Target Platform', value: 'MetaTrader 5 (MQL5)' },
      { label: 'Categories', value: 'Directional Trading, Grid Trading' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    faqs: [
      {
        question: 'Do MEVO Expert Advisors guarantee fixed monthly returns?',
        answer:
          'No. MEVO QUANT never makes fabricated profitability claims. All EAs are engineered as disciplined execution tools subject to market risk.',
      },
    ],
    documentationLinks: [
      { title: 'MQL5 Validation Standards', path: '/resources?item=mql5-validation-standards' },
    ],
    pricingNote: 'EA licensing will be managed per MT5 account through the MEVO customer portal.',
  },
  {
    id: 'prod-indicators',
    slug: 'indicators',
    name: 'Indicators',
    categoryId: 'indicators-analytics',
    categoryLabel: 'Indicators',
    tagline: 'Technical indicators, custom MEVO indicators, and future AI-developed indicators.',
    shortDescription:
      'A curated catalogue of non-repainting technical indicators, custom MEVO indicators, and planned AI-developed analytical modules.',
    fullDescription:
      'The MEVO Indicators catalogue provides modular, deterministic indicators spanning standard technical studies, proprietary custom MEVO indicators, and future AI-developed indicators—built for direct programmatic use inside Strategy Lab and Expert Advisors.',
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    accentTone: 'cyan',
    features: [
      {
        title: 'Technical Indicators',
        description:
          'Clean, deterministic implementations of VWAP, RSI, CCI, MACD, Moving Averages, Bollinger Bands, ATR, and volume analysis.',
      },
      {
        title: 'Custom MEVO Indicators',
        description:
          'Proprietary MEVO structure, volatility regime, and buffer-exposed indicators built for Strategy Lab integration.',
      },
      {
        title: 'Future AI-Developed Indicators',
        description:
          'Planned research pipeline for adaptive statistical overlays developed and validated with AI-assisted quantitative workflows.',
      },
    ],
    benefits: [
      'Deterministic bar-close calculation with zero hidden repainting.',
      'Unified buffer conventions for seamless Strategy Lab & EA integration.',
    ],
    editions: [
      {
        id: 'ind-technical',
        name: 'Technical Indicators',
        summary: 'Core momentum, trend, volatility, and volume indicator suite.',
        targetAudience: 'All systematic & MQL5 developers',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'IND_TECHNICAL',
        highlights: ['RSI, CCI, MACD, ATR, VWAP', 'Non-repainting buffers', 'Strategy Lab compatible'],
      },
      {
        id: 'ind-custom',
        name: 'Custom MEVO Indicators',
        summary: 'Proprietary quantitative overlays and regime filters.',
        targetAudience: 'Systematic traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'IND_CUSTOM',
        highlights: ['Proprietary regime filters', 'Multi-timeframe buffers', 'MT5 & Studio ready'],
      },
      {
        id: 'ind-ai',
        name: 'Future AI-Developed Indicators',
        summary: 'Next-generation indicators synthesized and stress-tested via MEVO research.',
        targetAudience: 'Quant Lab & Strategy Lab users',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'IND_AI_FUTURE',
        highlights: ['AI-assisted research pipeline', 'Walk-forward verified', 'Roadmap module'],
      },
    ],
    specs: [
      { label: 'Catalogue Scope', value: 'Technical, Custom MEVO & Future AI Indicators' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    faqs: [
      {
        question: 'Can MEVO indicators be referenced inside Strategy Lab?',
        answer:
          'Yes. Indicators in the catalogue are designed with standardized signal buffers for Strategy Lab.',
      },
    ],
    documentationLinks: [
      { title: 'Strategy Lab Engineering Specification', path: '/resources?item=strategy-lab-spec' },
    ],
    pricingNote: 'Individual indicator packs and all-access bundles are planned.',
  },
  {
    id: 'prod-trading-signals',
    slug: 'trading-signals',
    name: 'Trading Signals',
    categoryId: 'signal-services',
    categoryLabel: 'Trading Signals',
    tagline: 'Structured Forex, Crypto, Stocks, and strategy-specific signal feeds.',
    shortDescription:
      'Dedicated framework for future verified signal feeds across Forex, Crypto, Stocks, and strategy-specific execution channels.',
    fullDescription:
      'MEVO Trading Signals will deliver structured, timestamped trade alerts across Forex, Crypto, Stocks, and strategy-specific channels—complete with invalidation levels, risk metadata, and optional Trade Copier synchronization.',
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    accentTone: 'emerald',
    features: [
      {
        title: 'Multi-Asset Coverage',
        description:
          'Structured feeds segmented across Forex, Crypto, Stocks, and strategy-specific quantitative models.',
      },
      {
        title: 'Transparent Signal Metadata',
        description:
          'Every alert includes instrument, direction, stop invalidation level, and regime context rather than blind calls.',
      },
      {
        title: 'Multi-Channel Delivery',
        description:
          'Planned routing across customer dashboard feeds, webhooks, and Trade Copier automation.',
      },
    ],
    benefits: [
      'Designed around disciplined risk parameters and transparent historical tracking.',
      'Integrated with MEVO account subscriptions.',
    ],
    editions: [
      {
        id: 'sig-forex',
        name: 'Forex',
        summary: 'Major and cross currency pair systematic signal feeds.',
        targetAudience: 'FX traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'SIG_FOREX',
        highlights: ['Session-scoped alerts', 'Explicit stop & target metadata'],
      },
      {
        id: 'sig-crypto',
        name: 'Crypto',
        summary: 'Digital asset momentum and volatility breakout signal streams.',
        targetAudience: 'Crypto traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'SIG_CRYPTO',
        highlights: ['24/7 digital asset monitoring', 'Regime-tagged signals'],
      },
      {
        id: 'sig-stocks',
        name: 'Stocks & Strategy-Specific',
        summary: 'Equity and model-specific quantitative signal subscriptions.',
        targetAudience: 'Equity & portfolio traders',
        status: 'Coming Soon',
        pricingPlaceholder: 'Pending Release',
        entitlementCode: 'SIG_STOCKS_STRAT',
        highlights: ['Equities & model channels', 'Copier bridge planned'],
      },
    ],
    specs: [
      { label: 'Signal Channels', value: 'Forex, Crypto, Stocks, Strategy-Specific' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    faqs: [
      {
        question: 'Are signal subscriptions open yet?',
        answer:
          'Trading Signals are planned for a future phase after core research and execution infrastructure launches.',
      },
    ],
    documentationLinks: [
      { title: 'Ecosystem Roadmap & Release Cadence', path: '/resources?item=ecosystem-roadmap' },
    ],
    pricingNote: 'Subscription structure pending signal service launch.',
  },
  {
    id: 'prod-charting',
    slug: 'charting',
    name: 'MEVO Charting',
    categoryId: 'charting-visualization',
    categoryLabel: 'Charting',
    tagline: 'Future independent multi-asset charting and market visualization platform.',
    shortDescription:
      'An independent high-precision charting workspace currently on the roadmap—architecturally separate from Strategy Lab.',
    fullDescription:
      'MEVO Charting is planned as a standalone market visualization and multi-timeframe charting application. It is purposefully separated from Strategy Lab so strategy engineering and live market charting each maintain clean, specialized architectures.',
    status: 'Coming Soon',
    featured: true,
    isIndependentApp: true,
    heroImage: '/src/assets/images/product_charting_preview_1796906009655.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Standalone High-FPS Rendering',
        description:
          'Purpose-built canvas architecture for responsive zooming, multi-chart synchronization, and custom indicator overlays.',
      },
      {
        title: 'Workspace Separation',
        description:
          'Maintains strict architectural boundaries from Strategy Lab while sharing MEVO account authentication.',
      },
    ],
    benefits: [
      'Dedicated charting performance without bloating strategy development tools.',
      'Future integration with MEVO Indicators and Quant Lab trade visualizations.',
    ],
    specs: [
      { label: 'Application Scope', value: 'Independent Charting Platform' },
      { label: 'Relationship to Strategy Lab', value: 'Strictly Separate Products' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    faqs: [
      {
        question: 'Why is Charting a separate product from Strategy Lab?',
        answer:
          'Keeping Strategy Lab focused on logic composition, AI-assisted development, and MQL5 validation ensures both applications stay fast, modular, and independently maintainable.',
      },
    ],
    documentationLinks: [
      { title: 'Ecosystem Roadmap & Release Cadence', path: '/resources?item=ecosystem-roadmap' },
    ],
    pricingNote: 'Planned standalone and bundled access tiers—Coming Soon.',
  },
];

export const INTEGRATION_CONTRACTS: IntegrationContract[] = [
  {
    productId: 'prod-quant-lab',
    productName: 'Quant Lab',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Identity OIDC / Signed Session JWT',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Boundary Ready — Awaiting Repository',
  },
  {
    productId: 'prod-strategy-lab',
    productName: 'Strategy Lab',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Identity OIDC / Signed Session JWT',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Boundary Ready — Awaiting Repository',
  },
  {
    productId: 'prod-charting',
    productName: 'MEVO Charting',
    runtimeModel: 'Independent Web Application',
    authProtocol: 'MEVO Identity OIDC / Signed Session JWT',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Roadmap — Coming Soon',
  },
  {
    productId: 'prod-trade-copiers',
    productName: 'Trade Copiers',
    runtimeModel: 'Desktop / Terminal Module',
    authProtocol: 'License Key Verification API',
    entitlementEndpoint: '/api/v1/integration/boundary',
    integrationState: 'Schema Prepared — Coming Soon',
  },
];
