import { ProductDefinition } from '../types/ecosystem';

const EA_FAMILY_COMPARISON = [
  {
    editionName: 'Directional Expert Advisors',
    targetPath: '/products/expert-advisors/directional',
    summary: 'Single/scaled directional entries · mandatory stop-loss · trend & regime filtering',
  },
  {
    editionName: 'Grid Expert Advisors',
    targetPath: '/products/expert-advisors/grid',
    summary: 'Bounded grid basket spacing · max level caps · equity circuit breakers',
  },
];

export const SYSTEM_AND_MODULE_PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-ea-directional',
    slug: 'ea-directional',
    canonicalPath: '/products/expert-advisors/directional',
    name: 'Directional Expert Advisors',
    categoryId: 'automated-systems',
    categoryLabel: 'Expert Advisors',
    familyId: 'expert-advisors',
    familyLabel: 'Expert Advisors',
    familyPath: '/products/expert-advisors',
    editionLabel: 'Directional Architecture',
    entitlementCode: 'EA_DIRECTIONAL',
    tagline:
      'Systematic directional MetaTrader 5 Expert Advisors built around defined entry/exit logic, trend filters, and strict per-trade stop-loss protection.',
    shortDescription:
      'Rule-driven directional EAs featuring regime filters, hard stop-loss enforcement, trailing management, and broker validation.',
    highlights: [
      'Mandatory per-position stop-loss & fixed risk-% sizing',
      'Multi-timeframe trend & volatility regime entry filters',
      'Spread, session & broker stops-level safeguards',
    ],
    fullDescription:
      'MEVO Directional Expert Advisors automate trend-following, momentum pullback, and volatility breakout strategies with strict per-trade risk accountability. Unlike Grid systems that manage multi-level baskets, every directional trade carries an explicit invalidation stop-loss and defined risk-to-reward management.',
    introduction: {
      positioning: 'Defined-Risk Directional Algorithmic Systems (MT5 / MQL5)',
      audience: 'Systematic FX and index traders and funded/prop-account operators requiring hard per-trade stop-losses.',
      problemSolved:
        'Discretionary execution suffers hesitation and inconsistent stop placement, while unguarded automated scripts fail prop-firm daily loss limits or broker symbol rules.',
      ecosystemRole:
        'Follows MEVO Strategy Lab MQL5 standards and Quant Lab walk-forward risk practices—delivered as ready-to-configure MT5 automated modules.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    heroImage: '/src/assets/images/product_strategy_lab_1796906010324.jpg',
    accentTone: 'violet',
    features: [
      {
        title: 'Structured Entry, Confirmation & Exit Logic',
        description:
          'Separates primary directional triggers from higher-timeframe trend confirmation and bar-close exit rules.',
      },
      {
        title: 'Mandatory Stop-Loss & Risk-Per-Trade Sizing',
        description:
          'Sizes every trade dynamically from account balance/equity, configured risk %, and exact stop-loss distance (fixed points or ATR multiple).',
      },
      {
        title: 'Breakeven & Trailing Stop Modules',
        description:
          'Optional profit-locking rules move stops to breakeven or trail behind volatility swings once favorable excursion targets trigger.',
      },
      {
        title: 'Spread, Session & Volume Normalization',
        description:
          'Rejects entries during wide spreads or outside approved session hours, and normalizes volume cleanly to SYMBOL_VOLUME_STEP.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Bind MT5 Account License',
        description:
          'Authorize your MT5 trading account through your central MEVO QUANT dashboard entitlement.',
      },
      {
        step: '02',
        title: 'Configure Risk & Session Parameters',
        description:
          'Set risk % per trade, ATR or point stop-loss rules, max spread points, and permitted trading hours.',
      },
      {
        step: '03',
        title: 'Validate on Broker Demo / Strategy Tester',
        description:
          'Verify symbol stop-levels and volume increments on your specific broker feed before deploying live.',
      },
      {
        step: '04',
        title: 'Monitor Execution & Daily Limits',
        description:
          'Built-in daily drawdown limits pause new signals automatically if daily risk caps are reached.',
      },
    ],
    modules: [
      {
        name: 'Regime & Trend Filter Gate',
        description: 'Blocks counter-trend triggers when higher-timeframe structure fails filter criteria.',
      },
      {
        name: 'Hard Risk & Position Sizer',
        description: 'Enforces exact stop-loss placement on every ticket with dynamic lot-step rounding.',
      },
      {
        name: 'Trade Management Controller',
        description: 'Handles breakeven, trailing stops, and bar-close signal exits without orphaned positions.',
      },
    ],
    useCases: [
      {
        title: 'Prop-Firm Compliant Systematic Execution',
        scenario: 'An account rule prohibits uncapped grid averaging and requires a hard stop-loss plus daily drawdown limit.',
        outcome:
          'Directional EA guarantees every entry carries an explicit stop-loss and enforces automatic daily loss cutoffs.',
      },
    ],
    benefits: [
      'Capped single-trade loss profile suited to strict risk mandates.',
      'Full transparency of strategy mechanics and broker safety checks.',
    ],
    editionComparison: EA_FAMILY_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Directional Expert Advisors',
    })),
    specs: [
      { label: 'EA Family', value: 'Directional Trading (Defined Stop-Loss)' },
      { label: 'Dedicated URL', value: '/products/expert-advisors/directional' },
      { label: 'Risk Profile', value: 'Bounded Per-Trade Stop Loss (No Averaging Basket)' },
      { label: 'Target Platform', value: 'MetaTrader 5 (MQL5 Native)' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'MetaTrader 5 desktop terminal (64-bit Windows / VPS)',
      'Central MEVO QUANT account with Directional EA license upon release',
    ],
    pricingNote: 'Account-bound licensing details will be announced prior to Expert Advisor launch.',
    faqs: [
      {
        question: 'How do Directional EAs differ from Grid EAs?',
        answer:
          'Directional EAs take discrete directional positions protected by an individual stop-loss and never open unhedged multi-level averaging baskets. Grid EAs deploy bounded price grids suited to range regimes and require strict basket exposure caps.',
      },
      {
        question: 'Do MEVO Directional EAs guarantee profitable returns?',
        answer:
          'No. All trading carries risk of capital loss, and no automated software can guarantee profits across changing market regimes.',
      },
    ],
    documentationLinks: [
      { title: 'MQL5 Validation Standards', path: '/resources?item=mql5-validation-standards' },
      { title: 'Compare Directional vs Grid EAs', path: '/products/expert-advisors' },
    ],
    nextAction: {
      primaryLabel: 'Compare Grid Expert Advisors',
      primaryPath: '/products/expert-advisors/grid',
      secondaryLabel: 'View Licensing Plans',
      secondaryPath: '/pricing',
      availabilitySummary: 'Coming Soon. Account-bound MT5 licensing opens upon EA suite launch.',
    },
  },
  {
    id: 'prod-ea-grid',
    slug: 'ea-grid',
    canonicalPath: '/products/expert-advisors/grid',
    name: 'Grid Expert Advisors',
    categoryId: 'automated-systems',
    categoryLabel: 'Expert Advisors',
    familyId: 'expert-advisors',
    familyLabel: 'Expert Advisors',
    familyPath: '/products/expert-advisors',
    editionLabel: 'Bounded Grid Architecture',
    entitlementCode: 'EA_GRID',
    tagline:
      'Volatility-adjusted Grid MetaTrader 5 Expert Advisors engineered with strict level caps, exposure limits, and equity circuit breakers.',
    shortDescription:
      'Bounded grid execution frameworks combining ATR-normalized grid spacing, maximum basket levels, and mandatory equity protection.',
    highlights: [
      'Volatility-adjusted or fixed grid spacing configuration',
      'Strict maximum grid levels & lot-multiplier ceilings',
      'Hard account equity circuit breaker & spread guards',
    ],
    fullDescription:
      'MEVO Grid Expert Advisors are purpose-built for range-bound and mean-reverting regimes using structured multi-level order baskets—paired with mandatory capital safeguards. Unlike reckless unbounded martingale bots, MEVO Grid architectures enforce explicit max-level ceilings, controlled lot multipliers, ATR-adaptive spacing, and automated equity circuit breakers.',
    introduction: {
      positioning: 'Exposure-Capped Grid Execution Systems (MT5 / MQL5)',
      audience: 'Experienced systematic traders operating range-regime portfolios who explicitly understand grid drawdown mechanics.',
      problemSolved:
        'Traditional grid EAs blow accounts during sustained directional trends because spacing ignores volatility and baskets lack hard level or equity stops.',
      ecosystemRole:
        'Pairs with Forex Screener range-condition filtering and Quant Lab Monte Carlo stress testing so grid limits are calibrated honestly before deployment.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    heroImage: '/src/assets/images/product_strategy_lab_1796906010324.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'ATR-Adaptive & Fixed Grid Spacing',
        description:
          'Prevent tight clustering during volatility spikes by scaling grid step distance dynamically from market ATR alongside configurable minimum step points.',
      },
      {
        title: 'Hard Maximum Level & Exposure Ceilings',
        description:
          'Enforce an unbreakable maximum number of grid levels and total basket lot cap—preventing runaway compounding.',
      },
      {
        title: 'Equity Circuit Breaker Protection',
        description:
          'Automatically liquidates or halts the basket if floating drawdown reaches your configured account equity percentage limit.',
      },
      {
        title: 'Regime & Spread Halt Filters',
        description:
          'Pause new grid cycles automatically when trend filters detect strong breakout regimes or spreads widen beyond limits.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Select Bounded Grid Strategy & License',
        description:
          'Activate your Grid EA entitlement on the target MT5 account via the central MEVO dashboard.',
      },
      {
        step: '02',
        title: 'Calibrate Spacing, Max Levels & Multiplier',
        description:
          'Set baseline grid step points, maximum allowed basket levels, conservative lot multiplier, and equity stop %. ',
      },
      {
        step: '03',
        title: 'Verify Maximum Margin Exposure',
        description:
          'Confirm worst-case basket margin and drawdown under your broker leverage prior to enabling live execution.',
      },
      {
        step: '04',
        title: 'Monitor Active Cycles & Protection State',
        description:
          'Automated basket targets close cycles cleanly while equity circuit breakers guard against trend tail events.',
      },
    ],
    modules: [
      {
        name: 'Volatility Grid Spacing Engine',
        description: 'Adjusts order step intervals using ATR regimes so volatile swings do not exhaust levels prematurely.',
      },
      {
        name: 'Basket Exposure & Level Cap Controller',
        description: 'Caps open level count and cumulative position size across long/short cycles.',
      },
      {
        name: 'Account Equity Circuit Breaker',
        description: 'Hard drawdown stop protecting total account capital from uncontained trend continuation.',
      },
    ],
    useCases: [
      {
        title: 'Range-Regime Currency Pair Automation',
        scenario: 'Cross currency pairs fluctuate within persistent multi-week horizontal ranges.',
        outcome:
          'Grid EA scales bounded basket entries across swings while ATR spacing and equity stops cap tail-risk exposure.',
      },
    ],
    limitations: [
      'Grid strategies carry inherently higher tail-drawdown risk during sustained one-way breakouts than single-stop Directional EAs.',
      'Not appropriate for accounts or funded programs whose rules strictly prohibit multi-level averaging baskets.',
    ],
    benefits: [
      'Forces hard level caps and equity circuit breakers into every grid configuration.',
      'Transparent risk disclosures—no hidden martingale illusions.',
    ],
    editionComparison: EA_FAMILY_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Grid Expert Advisors',
    })),
    specs: [
      { label: 'EA Family', value: 'Grid Trading (Exposure-Capped Basket)' },
      { label: 'Dedicated URL', value: '/products/expert-advisors/grid' },
      { label: 'Risk Controls', value: 'Max Levels, Lot Multiplier Cap, Equity Circuit Breaker' },
      { label: 'Target Platform', value: 'MetaTrader 5 (MQL5 Native)' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'MetaTrader 5 desktop terminal (64-bit Windows / VPS)',
      'Sufficient margin buffer sized for maximum configured grid levels',
      'Central MEVO QUANT account with Grid EA license upon release',
    ],
    pricingNote: 'Account-bound licensing terms will be published ahead of EA release.',
    faqs: [
      {
        question: 'Why are Grid EAs documented separately from Directional EAs?',
        answer:
          'Grid EAs carry fundamentally different drawdown and margin exposure dynamics than single-stop directional strategies. Separating them ensures traders clearly understand spacing, level limits, and circuit-breaker risks before selecting a system.',
      },
      {
        question: 'Can Grid EAs avoid losses completely if equity protection is enabled?',
        answer:
          'No. The equity circuit breaker caps maximum drawdown at a predefined loss threshold rather than letting a losing grid blow up the account—realized stop-outs remain possible during sharp trends.',
      },
    ],
    documentationLinks: [
      { title: 'Compare Directional vs Grid EAs', path: '/products/expert-advisors' },
      { title: 'MQL5 Validation Standards', path: '/resources?item=mql5-validation-standards' },
    ],
    nextAction: {
      primaryLabel: 'Compare Directional EAs',
      primaryPath: '/products/expert-advisors/directional',
      secondaryLabel: 'View Licensing Plans',
      secondaryPath: '/pricing',
      availabilitySummary: 'Coming Soon. Planned for release with built-in risk disclosures and bounded basket controls.',
    },
  },
  {
    id: 'prod-indicators',
    slug: 'indicators',
    canonicalPath: '/products/indicators',
    name: 'Indicators',
    categoryId: 'indicators-analytics',
    categoryLabel: 'Indicators',
    entitlementCode: 'INDICATORS',
    tagline:
      'Deterministic technical indicators, proprietary custom MEVO indicators, and future AI-developed indicators built for MetaTrader 5 and Strategy Lab.',
    shortDescription:
      'Modular non-repainting indicators spanning standard studies, custom MEVO volatility/regime tools, and future AI-synthesized modules.',
    highlights: [
      'Non-repainting standard technical indicators (RSI, VWAP, ATR, MACD)',
      'Proprietary custom MEVO regime & structure overlays',
      'Standardized output buffers for direct Strategy Lab & EA use',
    ],
    fullDescription:
      'The MEVO Indicators suite delivers deterministic, bar-close-reliable technical calculations engineered specifically for algorithmic and discretionary reliability. It encompasses core classical indicators, proprietary MEVO quantitative indicators, and a planned future pipeline of AI-assisted analytical indicators.',
    introduction: {
      positioning: 'Algorithmic-Grade Technical, Custom MEVO & Future AI Indicators',
      audience: 'MQL5 developers, Strategy Lab authors, and disciplined traders requiring non-repainting indicator buffers.',
      problemSolved:
        'Public indicator scripts frequently repaint historical bars, leak future data into backtests, or lack structured MQL5 buffer indexing for automated EAs.',
      ecosystemRole:
        'Provides reliable building blocks referenced inside Strategy Lab rule trees, mounted on future MEVO Charting canvases, and compiled cleanly into Expert Advisors.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    heroImage: '/src/assets/images/product_strategy_lab_1796906010324.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Core Technical Indicator Suite',
        description:
          'Clean MQL5 implementations of EMA, SMA, WMA, RSI, CCI, MACD, Stochastic, Bollinger Bands, ATR, VWAP, and Ichimoku components.',
      },
      {
        title: 'Custom MEVO Indicators',
        description:
          'Proprietary MEVO trend-regime classifiers, normalized volatility oscillators, and multi-timeframe buffer modules.',
      },
      {
        title: 'Future AI-Developed Indicators (Planned)',
        description:
          'Roadmap pipeline for adaptive statistical regime filters developed and walk-forward verified alongside Quant Lab research.',
      },
      {
        title: 'Zero-Repainting Bar-Close Contract',
        description:
          'Every indicator enforces strict shift=1 / bar-close stability so backtest buffers match live EA readings.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Select Indicator Package',
        description:
          'Browse standard technical packs, custom MEVO overlays, or future AI indicator releases inside the catalogue.',
      },
      {
        step: '02',
        title: 'Reference in Strategy Lab or MT5',
        description:
          'Attach standardized indicator buffers directly into Strategy Lab entry/confirmation conditions or MT5 charts.',
      },
      {
        step: '03',
        title: 'Inspect Buffer Outputs',
        description:
          'Consume explicit numeric buffers (MAIN, SIGNAL, UPPER, LOWER, HISTOGRAM) without opaque visual-only drawings.',
      },
    ],
    modules: [
      {
        name: 'Standard Quantitative Library',
        description: 'Deterministic implementations of trend, momentum, volatility, and volume studies.',
      },
      {
        name: 'Custom MEVO Regime Suite',
        description: 'Proprietary multi-timeframe regime and volatility normalization buffers.',
      },
      {
        name: 'Future AI Research Indicators (Planned)',
        description: 'Upcoming research-driven statistical indicators clearly separated until verified.',
      },
    ],
    useCases: [
      {
        title: 'Eliminating Backtest-to-Live Discrepancies',
        scenario: 'An EA built around a third-party chart indicator diverges sharply between Strategy Tester and live execution.',
        outcome:
          'Replacing the script with a bar-close-locked MEVO indicator restores exact buffer reproducibility.',
      },
    ],
    benefits: [
      'Strict bar-close integrity prevents false backtest optimism.',
      'Direct buffer schema compatibility with Strategy Lab Indicator Builder.',
    ],
    specs: [
      { label: 'Dedicated URL', value: '/products/indicators' },
      { label: 'Target Platform', value: 'MetaTrader 5 & Strategy Lab Studio' },
      { label: 'Catalogue Tracks', value: 'Technical, Custom MEVO & Future AI (Planned)' },
      { label: 'Data Integrity', value: 'Non-Repainting Deterministic Buffers' },
      { label: 'Current Stage', value: 'Coming Soon' },
    ],
    systemRequirements: [
      'MetaTrader 5 terminal or active Strategy Lab workspace',
      'Central MEVO QUANT account with Indicators pack entitlement upon release',
    ],
    pricingNote: 'Planned standalone indicator packs and bundled Strategy Lab inclusions.',
    faqs: [
      {
        question: 'Are the AI-developed indicators already operational?',
        answer:
          'No. Future AI-developed indicators are clearly marked as planned roadmap modules and will only ship once validated through walk-forward testing.',
      },
      {
        question: 'Can I build my own custom indicators inside MEVO QUANT?',
        answer:
          'Yes—Strategy Lab includes an Indicator Builder module specifically designed for authoring custom multi-buffer MQL5 indicators.',
      },
    ],
    documentationLinks: [
      { title: 'Strategy Lab Engineering Specification', path: '/resources?item=strategy-lab-spec' },
      { title: 'Explore Strategy Lab Product Page', path: '/products/strategy-lab' },
    ],
    nextAction: {
      primaryLabel: 'Explore Strategy Lab Studio',
      primaryPath: '/products/strategy-lab',
      secondaryLabel: 'View Planned Pricing',
      secondaryPath: '/pricing',
      availabilitySummary: 'Coming Soon. Planned technical & custom MEVO indicator suites ahead of full launch.',
    },
  },
  {
    id: 'prod-trading-signals',
    slug: 'signals',
    canonicalPath: '/products/signals',
    name: 'Trading Signals',
    categoryId: 'signal-services',
    categoryLabel: 'Trading Signals',
    entitlementCode: 'SIGNALS',
    tagline:
      'Planned structured trading signal channels segmented across Forex, Crypto, Stocks, and strategy-specific quantitative feeds.',
    shortDescription:
      'Transparent, timestamped signal alerts with explicit stop invalidation, asset-class channels, and optional Trade Copier delivery.',
    highlights: [
      'Dedicated Forex, Crypto, Stocks & strategy-specific feeds',
      'Every signal carries entry zone, invalidation stop & regime context',
      'Planned integration with customer dashboard & Trade Copiers',
    ],
    fullDescription:
      'MEVO Trading Signals is a planned distribution service providing structured, timestamped trade alerts across Forex, Crypto, Stocks, and strategy-specific models. Each feed emphasizes transparent stop-loss invalidation and verifiable track records once live—never unsubstantiated marketing claims.',
    introduction: {
      positioning: 'Structured Multi-Asset & Strategy-Specific Signal Channels (Planned)',
      audience: 'Traders seeking structured systematic trade ideas or optional follower execution aligned to specific markets.',
      problemSolved:
        'Conventional signal channels lack clear stop-loss levels, mix asset classes arbitrarily, and hide losing streaks.',
      ecosystemRole:
        'Completes the MEVO service tier by surfacing vetted strategy alerts directly in the central customer dashboard and connecting optionally to planned Trade Copier channels.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    heroImage: '/src/assets/images/ecosystem_execution_nodes_1796906012691.jpg',
    accentTone: 'emerald',
    features: [
      {
        title: 'Segmented Market Channels',
        description:
          'Subscribe strictly to Forex, Crypto, Stocks, or individual strategy-specific models rather than noisy blended feeds.',
      },
      {
        title: 'Mandatory Risk & Invalidation Metadata',
        description:
          'Every alert specifies instrument, direction, stop-loss invalidation price, and target/exit parameters.',
      },
      {
        title: 'Multi-Channel Delivery (Planned)',
        description:
          'Planned dispatch via the MEVO central customer dashboard, webhook alerts, and optional Trade Copier synchronization.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Select Market or Strategy Channel',
        description:
          'Choose Forex, Crypto, Stocks, or strategy-specific subscriptions within your central MEVO account.',
      },
      {
        step: '02',
        title: 'Receive Timestamped Signal Alerts',
        description:
          'Inspect entry parameters, stop invalidation level, and regime notes upon signal publication.',
      },
      {
        step: '03',
        title: 'Execute Manually or via Copier (Planned)',
        description:
          'Act on signals manually on your preferred broker or route through licensed Trade Copier workflows.',
      },
    ],
    modules: [
      {
        name: 'Asset-Class Signal Feeds',
        description: 'Isolated channels covering Forex, Crypto, Stocks, and distinct strategy archetypes.',
      },
      {
        name: 'Signal Transparency Ledger (Planned)',
        description: 'Chronological publication log preserving historical entries, stops, and outcomes.',
      },
      {
        name: 'Dashboard & Copier Delivery Bridge (Planned)',
        description: 'Routes active channel subscriptions straight to authorized MEVO accounts.',
      },
    ],
    useCases: [
      {
        title: 'Following Systematic FX Signals Without Blind Guesswork',
        scenario: 'A part-time trader wants disciplined session-based alerts with clear stop invalidation.',
        outcome:
          'Forex channel notifications provide exact risk boundaries and position context without monitoring charts all day.',
      },
    ],
    benefits: [
      'Disciplined structure prioritizing stop-loss clarity over hype.',
      'Subscription-managed seamlessly through one central MEVO account.',
    ],
    specs: [
      { label: 'Dedicated URL', value: '/products/signals' },
      { label: 'Signal Categories', value: 'Forex, Crypto, Stocks, Strategy-Specific' },
      { label: 'Delivery Targets', value: 'Dashboard Feed, Alerts, Trade Copier Bridge (Planned)' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Active MEVO QUANT central account and channel subscription upon launch',
      'Optional Trade Copier license if automating follower execution (planned)',
    ],
    pricingNote: 'Per-channel and bundle subscription schedules will be published once signal validation milestones complete.',
    faqs: [
      {
        question: 'Are Trading Signals live or publishing past performance claims right now?',
        answer:
          'No. Trading Signals is a planned service currently marked Coming Soon. No live signal streams or historical return claims are presented before launch.',
      },
    ],
    documentationLinks: [
      { title: 'Central Licensing & Subscriptions', path: '/resources?item=licensing-architecture' },
      { title: 'Ecosystem Roadmap', path: '/resources?item=ecosystem-roadmap' },
    ],
    nextAction: {
      primaryLabel: 'Review Subscription Architecture',
      primaryPath: '/pricing',
      secondaryLabel: 'Read Ecosystem Roadmap',
      secondaryPath: '/resources?item=ecosystem-roadmap',
      availabilitySummary: 'Coming Soon. Planned for rollout after Quant Lab, Strategy Lab, and Execution modules.',
    },
  },
  {
    id: 'prod-charting',
    slug: 'charting',
    canonicalPath: '/products/charting',
    name: 'MEVO Charting',
    categoryId: 'charting-visualization',
    categoryLabel: 'Charting',
    entitlementCode: 'CHARTING',
    tagline:
      'Planned standalone high-precision multi-asset charting and market visualization workspace—architecturally independent from Strategy Lab.',
    shortDescription:
      'Future multi-timeframe market visualization, technical drawing suite, and indicator overlay workspace kept cleanly separate from Strategy Lab.',
    highlights: [
      'Independent multi-timeframe charting & drawing architecture',
      'Direct overlay support for MEVO technical & custom indicators',
      'Strictly separate product from non-charting Strategy Lab',
    ],
    fullDescription:
      'MEVO Charting is planned as a dedicated, high-frame-rate market visualization and technical charting platform within the MEVO QUANT ecosystem. It is deliberately separated from Strategy Lab so charting performance, drawing tools, and multi-monitor layouts evolve independently from automated strategy code engineering.',
    introduction: {
      positioning: 'Standalone Multi-Asset Market Visualization Platform (Coming Soon)',
      audience: 'Technical traders, quantitative researchers inspecting setups, and visual market analysts across MEVO.',
      problemSolved:
        'Bundling heavy interactive charting inside strategy-coding studios degrades both code ergonomics and canvas rendering performance.',
      ecosystemRole:
        'Forms the visual analysis pillar of MEVO QUANT—planned to display custom MEVO indicators, Screener hits, and Quant Lab trade markers under one central login.',
    },
    status: 'In Development',
    featured: true,
    isIndependentApp: true,
    integrationEntryPath: '/charting',
    integrationNote: 'The Charting Terminal is a standalone educational workspace using simulated or historical data. It remains separate from Strategy Lab and Quant Lab.',
    heroImage: '/src/assets/images/product_charting_preview_1796906009655.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Multi-Timeframe Canvas Engine (Planned)',
        description:
          'Responsive zoom, smooth panning, crosshair synchronization, and multi-chart grid layouts.',
      },
      {
        title: 'Technical Drawing & Annotation Tools (Planned)',
        description:
          'Trendlines, Fibonacci measurements, session boxes, and risk/reward visual planners saved to your MEVO account.',
      },
      {
        title: 'MEVO Indicator & Trade Overlay Integration (Planned)',
        description:
          'Render custom MEVO indicators alongside backtest entry/exit annotations exported from Quant Lab.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Launch Independent Charting Workspace',
        description:
          'Access MEVO Charting directly from the central MEVO customer dashboard once released.',
      },
      {
        step: '02',
        title: 'Load Screener Watchlists & Timeframes',
        description:
          'Sync screened Stock, Crypto, or Forex symbols across synchronized multi-timeframe panes.',
      },
      {
        step: '03',
        title: 'Overlay Indicators & Backtest Executions',
        description:
          'Inspect historical entries, stops, and custom indicator buffers visually.',
      },
    ],
    modules: [
      {
        name: 'High-FPS Candlestick & Layout Canvas (Planned)',
        description: 'Dedicated rendering engine optimized independently of Strategy Lab.',
      },
      {
        name: 'Synced Annotation & Drawing Layer (Planned)',
        description: 'Cloud-saved chart studies tied to your central MEVO identity.',
      },
      {
        name: 'Ecosystem Overlay Bridge (Planned)',
        description: 'Connects future MEVO Indicators, Screeners, and Quant Lab fills.',
      },
    ],
    useCases: [
      {
        title: 'Inspecting Quant Lab Executions Without Bloating Strategy Lab',
        scenario: 'After running a validation pass in Quant Lab, a researcher wants clean multi-timeframe price context around drawdown clusters.',
        outcome:
          'MEVO Charting renders fills and custom indicators cleanly while Strategy Lab stays lean and code-focused.',
      },
    ],
    benefits: [
      'Preserves Strategy Lab as a fast, distraction-free strategy development environment.',
      'Unified single sign-on with all other MEVO QUANT applications.',
    ],
    specs: [
      { label: 'Product Classification', value: 'Independent Charting Application' },
      { label: 'Dedicated URL', value: '/products/charting' },
      { label: 'Relationship to Strategy Lab', value: 'Strictly Separate Products' },
      { label: 'Current Stage', value: 'In Development — Educational Preview' },
    ],
    systemRequirements: [
      'Modern desktop web browser with hardware-accelerated canvas support',
      'Central MEVO QUANT account upon commercial release',
    ],
    pricingNote: 'Planned free/bundled chart tiers and premium overlay plans—Coming Soon.',
    faqs: [
      {
        question: 'Is MEVO Charting part of Strategy Lab?',
        answer:
          'No. MEVO Charting is a separate application. This development preview uses simulated or historical educational data and is not connected to a brokerage or live order execution.',
      },
      {
        question: 'Does clicking Charting redirect to another application?',
        answer:
          'The product information page remains at /products/charting. The dedicated development workspace opens separately at /charting.',
      },
    ],
    documentationLinks: [
      { title: 'Ecosystem Roadmap & Release Cadence', path: '/resources?item=ecosystem-roadmap' },
      { title: 'Why Strategy Lab Is Separate', path: '/products/strategy-lab' },
    ],
    nextAction: {
      primaryLabel: 'Review Ecosystem Roadmap',
      primaryPath: '/resources?item=ecosystem-roadmap',
      secondaryLabel: 'Explore Full Product Catalogue',
      secondaryPath: '/products',
      availabilitySummary:
        'Development preview available. Chart functionality is being added in phases using simulated or historical educational data.',
    },
  },
];
