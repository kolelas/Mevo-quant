import { ProductDefinition } from '../types/ecosystem';

const SCREENER_FAMILY_COMPARISON = [
  {
    editionName: 'Stock Screener',
    targetPath: '/products/screeners/stocks',
    summary: 'Equities coverage · relative volume, market liquidity, volatility & gap/momentum scans',
  },
  {
    editionName: 'Crypto Screener',
    targetPath: '/products/screeners/crypto',
    summary: '24/7 digital assets · realized volatility, spot/perp liquidity & cross-pair correlation',
  },
  {
    editionName: 'Forex Screener',
    targetPath: '/products/screeners/forex',
    summary: 'Currency strength matrix · trading session behavior, spreads & range conditions',
  },
];

export const SCREENER_PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-screener-stocks',
    slug: 'screener-stocks',
    canonicalPath: '/products/screeners/stocks',
    name: 'Stock Screener',
    categoryId: 'market-intelligence',
    categoryLabel: 'Market Screeners',
    familyId: 'market-screeners',
    familyLabel: 'Market Screeners',
    familyPath: '/products/market-screeners',
    editionLabel: 'Equities Scanner',
    entitlementCode: 'SCREENER_STOCK',
    tagline:
      'Quantitative equities scanner focused on institutional liquidity, relative volume, momentum dispersion, and volatility regimes.',
    shortDescription:
      'Filter global equity universes by relative volume, dollar liquidity, ATR volatility compression, and structured watchlist exports.',
    highlights: [
      'Relative volume (RVOL), dollar turnover & spread liquidity gates',
      'Volatility contraction (ATR/BB squeeze) & multi-timeframe momentum',
      'Dynamic equity watchlists synchronized to systematic workflows',
    ],
    fullDescription:
      'The MEVO Stock Screener is built specifically for equity and CFD stock traders who need quantitative pre-market and intraday filtering without manual chart flipping. It evaluates equities across institutional liquidity floors, unusual relative volume spikes, momentum rank dispersion, and volatility regimes.',
    introduction: {
      positioning: 'Equities Liquidity, Relative Volume & Volatility Screening Module',
      audience: 'Systematic equity traders, momentum swing traders, and intraday stock desk operators.',
      problemSolved:
        'Scanning thousands of listed equities manually wastes session time and exposes strategies to illiquid tickers with wide spreads.',
      ecosystemRole:
        'Supplies clean, liquidity-qualified equity watchlists to Strategy Lab model templates, Quant Lab symbol pools, and upcoming MEVO Charting workspaces.',
    },
    status: 'In Development',
    featured: false,
    isIndependentApp: true,
    integrationEntryPath: '/screeners/stocks',
    heroImage: '/src/assets/images/hero_quant_architecture_1796906009563.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Relative Volume & Dollar Liquidity Filters',
        description:
          'Screen stocks against 20-day average volume ratios, minimum daily dollar turnover, and pre-market activity thresholds.',
      },
      {
        title: 'Equity Momentum & Gap Ranking',
        description:
          'Rank tickers by opening gap %, multi-period rate-of-change, relative strength vs. sector benchmarks, and trend alignment.',
      },
      {
        title: 'Volatility Compression & Regime Detection',
        description:
          'Identify equities exhibiting ATR contraction or normalized volatility expansion suited to breakout or mean-reversion EAs.',
      },
      {
        title: 'Structured Watchlist Export',
        description:
          'Save named screen presets and export filtered symbol baskets cleanly for downstream testing or terminal watchlists.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Select Equity Exchange Universe',
        description:
          'Choose major US or global equity universes alongside baseline market-cap and liquidity floors.',
      },
      {
        step: '02',
        title: 'Combine Technical & Liquidity Criteria',
        description:
          'Stack relative volume thresholds, ATR%, moving-average trend alignment, and gap filters.',
      },
      {
        step: '03',
        title: 'Rank Candidates Live',
        description:
          'Sort qualified stocks dynamically by relative strength, volatility score, or volume surge.',
      },
      {
        step: '04',
        title: 'Export Qualified Watchlist',
        description:
          'Push screened tickers into saved watchlists or compatible MEVO strategy configurations.',
      },
    ],
    modules: [
      {
        name: 'Equity Liquidity & RVOL Engine',
        description: 'Filters illiquid tickers out by enforcing average dollar-volume and spread thresholds.',
      },
      {
        name: 'Multi-Factor Equities Filter Matrix',
        description: 'Combines trend, momentum, gap %, and volatility percentile filters in one query builder.',
      },
      {
        name: 'Watchlist & Preset Manager',
        description: 'Stores repeatable institutional screening templates synchronized to your MEVO account.',
      },
    ],
    useCases: [
      {
        title: 'Pre-Market High Relative Volume Breakout List',
        scenario: 'Before market open, an equity trader wants only liquid stocks moving on at least 2.5x normal volume.',
        outcome:
          'Stock Screener narrows thousands of tickers to an actionable 12-symbol liquid watchlist in seconds.',
      },
    ],
    benefits: [
      'Focuses exclusively on equity-specific mechanics such as sessions, gaps, and dollar volume.',
      'Replaces cluttered browser tabs with repeatable quantitative filter presets.',
    ],
    editionComparison: SCREENER_FAMILY_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Stock Screener',
    })),
    specs: [
      { label: 'Asset Coverage', value: 'Equities / Stock Universe' },
      { label: 'Dedicated URL', value: '/products/screeners/stocks' },
      { label: 'Primary Metrics', value: 'Relative Volume, Liquidity, Momentum, ATR%' },
      { label: 'Workflow Output', value: 'Saved Presets & Structured Watchlists' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Modern desktop web browser',
      'Central MEVO QUANT account with Stock Screener entitlement when released',
    ],
    pricingNote: 'Available standalone or inside multi-screener packages upon release.',
    faqs: [
      {
        question: 'Why does Stock Screener have a dedicated module separate from Crypto and Forex?',
        answer:
          'Equities trade within market sessions with opening gaps, share float/turnover liquidity, and sector benchmarks that differ fundamentally from 24/7 crypto pairs or FX currency strength matrices.',
      },
    ],
    documentationLinks: [
      { title: 'Compare All Market Screeners', path: '/products/market-screeners' },
      { title: 'Ecosystem Roadmap', path: '/resources?item=ecosystem-roadmap' },
    ],
    nextAction: {
      primaryLabel: 'View Screener Licensing Tiers',
      primaryPath: '/pricing',
      secondaryLabel: 'Explore Crypto Screener',
      secondaryPath: '/products/screeners/crypto',
      availabilitySummary: 'Coming Soon. Stock Screener joins the MEVO intelligence suite in an upcoming release.',
    },
  },
  {
    id: 'prod-screener-crypto',
    slug: 'screener-crypto',
    canonicalPath: '/products/screeners/crypto',
    name: 'Crypto Screener',
    categoryId: 'market-intelligence',
    categoryLabel: 'Market Screeners',
    familyId: 'market-screeners',
    familyLabel: 'Market Screeners',
    familyPath: '/products/market-screeners',
    editionLabel: 'Digital Assets Scanner',
    entitlementCode: 'SCREENER_CRYPTO',
    tagline:
      '24/7 digital asset scanner tracking realized volatility, cross-pair correlation, momentum regimes, and market depth liquidity.',
    shortDescription:
      'Continuous 24/7 screening across crypto spot and perpetual pairs for volatility shifts, liquidity depth, and BTC/ETH correlation.',
    highlights: [
      '24/7 continuous screening across major crypto pairs',
      'Realized volatility spikes, ATR expansion & momentum bursts',
      'Cross-asset correlation divergence & order-book liquidity checks',
    ],
    fullDescription:
      'The MEVO Crypto Screener addresses the nonstop, high-beta structure of digital asset markets. Rather than reusing equity session metrics, it screens pairs by 24-hour realized volatility, liquidity depth, rolling correlation against BTC/ETH anchors, and momentum decoupling.',
    introduction: {
      positioning: '24/7 Digital Asset Volatility, Liquidity & Correlation Scanner',
      audience: 'Crypto quantitative traders, perpetual futures traders, and multi-pair momentum operators.',
      problemSolved:
        'Altcoin markets rotate rapidly 24/7 while thin liquidity traps wipe out naive momentum bots. Crypto Screener isolates liquid pairs breaking correlation cleanly.',
      ecosystemRole:
        'Provides continuous regime and pair-selection intelligence linked into MEVO systematic research workflows and future trading signal feeds.',
    },
    status: 'In Development',
    featured: false,
    isIndependentApp: true,
    integrationEntryPath: '/screeners/crypto',
    heroImage: '/src/assets/images/hero_quant_architecture_1796906009563.jpg',
    accentTone: 'violet',
    features: [
      {
        title: '24/7 Realized Volatility & Expansion Scans',
        description:
          'Detect digital assets transitioning from compressed ranges into high-volatility expansion across 15m, 1H, 4H, and Daily windows.',
      },
      {
        title: 'Liquidity & Slippage-Safe Filtering',
        description:
          'Exclude thinly traded pairs automatically using 24-hour quote volume and top-of-book spread sanity rules.',
      },
      {
        title: 'Rolling Anchor Correlation Analysis',
        description:
          'Spot pairs diverging from or tightly tracking BTC and ETH benchmarks to isolate idiosyncratic momentum or hedge candidates.',
      },
      {
        title: 'Momentum & Funding Context Flags',
        description:
          'Monitor directional trend persistence and extreme extension conditions across major digital asset venues.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Define Quote-Currency & Liquidity Floor',
        description:
          'Filter to major USDT/USD pairs meeting minimum 24h turnover thresholds.',
      },
      {
        step: '02',
        title: 'Configure Volatility & Correlation Criteria',
        description:
          'Set rolling correlation bounds against BTC alongside RSI/momentum and ATR volatility filters.',
      },
      {
        step: '03',
        title: 'Surface Decoupling Leaders',
        description:
          'Rank digital assets showing clean independent momentum without thin-book anomalies.',
      },
      {
        step: '04',
        title: 'Save Dynamic Crypto Watchlists',
        description:
          'Feed qualified symbols into research backtests or active execution terminals.',
      },
    ],
    modules: [
      {
        name: '24/7 Volatility & Momentum Monitor',
        description: 'Continuous rolling window calculations with zero market-close boundary gaps.',
      },
      {
        name: 'Correlation Matrix Screener',
        description: 'Computes rolling Pearson correlation of candidate pairs against BTC/ETH benchmarks.',
      },
      {
        name: 'Digital Liquidity Qualifier',
        description: 'Prevents low-cap illiquid pairs from cluttering systematic candidate lists.',
      },
    ],
    useCases: [
      {
        title: 'Isolating Idiosyncratic Altcoin Breakouts',
        scenario: 'BTC trades sideways in a tight range while select sector tokens begin expanding on high turnover.',
        outcome:
          'Crypto Screener ranks high-liquidity pairs with dropping BTC correlation and rising realized volatility.',
      },
    ],
    benefits: [
      'Purpose-built for continuous 24/7 crypto market microstructure.',
      'Prevents wasting optimization compute on correlated or illiquid altcoin noise.',
    ],
    editionComparison: SCREENER_FAMILY_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Crypto Screener',
    })),
    specs: [
      { label: 'Asset Coverage', value: 'Digital Assets (Spot & Perpetual Pairs)' },
      { label: 'Dedicated URL', value: '/products/screeners/crypto' },
      { label: 'Primary Metrics', value: 'Realized Volatility, Liquidity, Correlation, Momentum' },
      { label: 'Market Schedule', value: '24/7 Continuous Evaluation' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Modern desktop web browser',
      'Central MEVO QUANT account with Crypto Screener entitlement upon release',
    ],
    pricingNote: 'Available standalone or bundled inside multi-asset Screener plans upon release.',
    faqs: [
      {
        question: 'Does Crypto Screener execute orders automatically?',
        answer:
          'No. Crypto Screener is a market-intelligence and pair-selection tool. Automated trade execution belongs to Expert Advisors and Trade Copiers.',
      },
    ],
    documentationLinks: [
      { title: 'Compare All Market Screeners', path: '/products/market-screeners' },
      { title: 'Ecosystem Roadmap', path: '/resources?item=ecosystem-roadmap' },
    ],
    nextAction: {
      primaryLabel: 'View Screener Licensing Tiers',
      primaryPath: '/pricing',
      secondaryLabel: 'Explore Forex Screener',
      secondaryPath: '/products/screeners/forex',
      availabilitySummary: 'Coming Soon. Crypto Screener is planned for upcoming intelligence releases.',
    },
  },
  {
    id: 'prod-screener-forex',
    slug: 'screener-forex',
    canonicalPath: '/products/screeners/forex',
    name: 'Forex Screener',
    categoryId: 'market-intelligence',
    categoryLabel: 'Market Screeners',
    familyId: 'market-screeners',
    familyLabel: 'Market Screeners',
    familyPath: '/products/market-screeners',
    editionLabel: 'FX Currency Scanner',
    entitlementCode: 'SCREENER_FOREX',
    tagline:
      'Currency strength intelligence, session range behavior, spread diagnostics, and FX regime screening across major and cross pairs.',
    shortDescription:
      'Analyze relative currency strength across G8 majors, London/New York session behavior, average spreads, and FX volatility conditions.',
    highlights: [
      'G8 relative currency strength matrix (USD, EUR, GBP, JPY, etc.)',
      'Tokyo, London & New York session range & volatility tracking',
      'Live spread-to-ATR efficiency & trend/range classification',
    ],
    fullDescription:
      'The MEVO Forex Screener is specifically constructed for foreign exchange pairs where each symbol prices two competing currencies across distinct global sessions. It pairs a multi-timeframe currency strength matrix with session expansion metrics, spread costs, and trend-vs-range classification.',
    introduction: {
      positioning: 'Currency Strength, Session Behavior & FX Regime Screener',
      audience: 'FX algorithmic developers, MQL5 EA operators, and discretionary currency traders.',
      problemSolved:
        'Evaluating 28 major and cross pairs individually obscures which individual currencies are driving moves and which pairs suffer excessive rollover spreads.',
      ecosystemRole:
        'Guides pair selection and session filters for Directional and Grid Expert Advisors built inside Strategy Lab.',
    },
    status: 'In Development',
    featured: false,
    isIndependentApp: true,
    integrationEntryPath: '/screeners/forex',
    heroImage: '/src/assets/images/hero_quant_architecture_1796906009563.jpg',
    accentTone: 'emerald',
    features: [
      {
        title: 'Multi-Timeframe Currency Strength Matrix',
        description:
          'Decompose USD, EUR, GBP, JPY, CHF, CAD, AUD, and NZD into composite strength rankings to pair the strongest vs. weakest currencies.',
      },
      {
        title: 'FX Session Behavior Analytics',
        description:
          'Track Asian range compression, London open breakouts, and New York overlap expansion across 28+ currency pairs.',
      },
      {
        title: 'Spread-to-ATR Cost Efficiency',
        description:
          'Avoid pairs where broker spread consumes too large a fraction of intraday pip range, protecting EA expectancy.',
      },
      {
        title: 'Trend vs. Mean-Reversion Condition Tagging',
        description:
          'Classify FX pairs into directional momentum or bounded range conditions aligned with Directional or Grid EAs.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Inspect G8 Currency Strength Rankings',
        description:
          'Identify diverging strong and weak currencies across H1, H4, and D1 horizons.',
      },
      {
        step: '02',
        title: 'Evaluate Session Range & Spread Cost',
        description:
          'Check whether target pairs offer clean pip room above current broker spreads during the active session.',
      },
      {
        step: '03',
        title: 'Filter by Market Condition',
        description:
          'Separate trending pairs suited to Directional EAs from oscillating pairs suited to bounded range frameworks.',
      },
      {
        step: '04',
        title: 'Apply Insights to MT5 Watchlists',
        description:
          'Configure Strategy Lab session filters and pair universes based on verified currency conditions.',
      },
    ],
    modules: [
      {
        name: 'Composite Currency Strength Matrix',
        description: 'Scores all eight major FX currencies simultaneously rather than isolated pairs.',
      },
      {
        name: 'Session Volatility Profiler',
        description: 'Benchmarks current session pip expansion against historical Tokyo, London, and NY averages.',
      },
      {
        name: 'Spread & Range Efficiency Filter',
        description: 'Highlights low-cost high-efficiency pairs and flags rollover spread spikes.',
      },
    ],
    useCases: [
      {
        title: 'Matching Pairs to EA Architecture',
        scenario: 'An operator runs both Directional EAs and Grid EAs across G8 FX pairs.',
        outcome:
          'Forex Screener pairs strong-vs-weak currencies for Directional EAs while isolating compressed range pairs for bounded Grid frameworks.',
      },
    ],
    benefits: [
      'Captures FX-native concepts like composite currency strength and session behavior.',
      'Directly informs symbol and session filtering on MetaTrader 5 Expert Advisors.',
    ],
    editionComparison: SCREENER_FAMILY_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Forex Screener',
    })),
    specs: [
      { label: 'Asset Coverage', value: 'Major, Minor & Cross Currency Pairs' },
      { label: 'Dedicated URL', value: '/products/screeners/forex' },
      { label: 'Primary Metrics', value: 'Currency Strength, Session Range, Spread/ATR' },
      { label: 'Downstream Synergy', value: 'Directional & Grid Expert Advisors' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Modern desktop web browser',
      'Central MEVO QUANT account with Forex Screener entitlement upon release',
    ],
    pricingNote: 'Available standalone or inside cross-market Screener bundles upon launch.',
    faqs: [
      {
        question: 'How does Forex Screener help Expert Advisor selection?',
        answer:
          'By measuring composite currency strength, session behavior, and spread-to-ATR ratios, it helps operators match trending regimes to Directional EAs and range-bound conditions carefully.',
      },
    ],
    documentationLinks: [
      { title: 'Compare All Market Screeners', path: '/products/market-screeners' },
      { title: 'Explore Directional vs Grid EAs', path: '/products/expert-advisors' },
    ],
    nextAction: {
      primaryLabel: 'Explore Directional EAs',
      primaryPath: '/products/expert-advisors/directional',
      secondaryLabel: 'View Screener Pricing',
      secondaryPath: '/pricing',
      availabilitySummary: 'Coming Soon. Forex Screener is scheduled alongside MEVO market-intelligence rollouts.',
    },
  },
];
