import { ProductDefinition } from '../types/ecosystem';

export const LAB_PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-quant-lab',
    slug: 'quant-lab',
    canonicalPath: '/products/quant-lab',
    name: 'Quant Lab',
    categoryId: 'research-validation',
    categoryLabel: 'Quantitative Research',
    entitlementCode: 'QUANT_LAB',
    tagline:
      'Dedicated quantitative research and validation platform for backtesting, parameter optimization, Monte Carlo stress testing, and walk-forward analysis.',
    shortDescription:
      'Independent research application for historical strategy testing, parameter optimization, Monte Carlo resampling, and walk-forward validation.',
    highlights: [
      'Historical backtesting with configurable spread & slippage',
      'Time-based, genetic & exhaustive parameter optimization',
      'Monte Carlo stress analysis & rolling walk-forward validation',
    ],
    fullDescription:
      'Quant Lab is a dedicated quantitative strategy research and validation application built separately from strategy authoring. It focuses on historical strategy testing, parameter optimization, configurable market execution conditions, Monte Carlo robustness resampling, walk-forward out-of-sample verification, and structured performance reporting.',
    introduction: {
      positioning: 'Independent Quantitative Research & Validation Application',
      audience: 'Systematic traders, quantitative analysts, and EA developers verifying robustness prior to live deployment.',
      problemSolved:
        'Single in-sample backtests hide curve-fitting, spread sensitivity, and regime decay. Quant Lab isolates statistical verification into a rigorous validation bench.',
      ecosystemRole:
        'Receives structured strategy configurations exported from Strategy Lab, stress-tests their statistical durability, and feeds diagnostic metrics back for strategy refinement.',
    },
    status: 'In Development',
    featured: true,
    isIndependentApp: true,
    integrationEntryPath: '/integration/quant-lab',
    integrationNote:
      'Quant Lab runs as an independent research workspace accessible through central MEVO account authorization once licensed on a user plan.',
    heroImage: '/src/assets/images/product_quant_lab_1796906010039.jpg',
    accentTone: 'violet',
    features: [
      {
        title: 'Configurable Historical Backtesting',
        description:
          'Simulate historical execution across realistic market conditions including configurable spread assumptions, commission structures, and execution slippage models.',
      },
      {
        title: 'Parameter Optimization Loops',
        description:
          'Evaluate strategy sensitivity across multi-parameter spaces using time-bounded search loops, genetic algorithms, or exhaustive sweeps where appropriate.',
      },
      {
        title: 'Monte Carlo Resampling',
        description:
          'Permute trade sequences and randomize execution perturbations to estimate drawdown confidence intervals and tail-risk distributions.',
      },
      {
        title: 'Walk-Forward Validation & Reporting',
        description:
          'Partition historical series into rolling in-sample training and out-of-sample verification windows with structured equity, drawdown, and stability reports.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Import Strategy Configuration & Market Data',
        description:
          'Load a strategy package authored in Strategy Lab or supply compatible tick and historical bar datasets.',
      },
      {
        step: '02',
        title: 'Configure Execution Assumptions',
        description:
          'Set baseline spreads, slippage tolerances, account equity assumptions, and in-sample / out-of-sample date partitions.',
      },
      {
        step: '03',
        title: 'Run Backtests & Optimization Loops',
        description:
          'Execute historical simulation and parameter optimization sweeps while monitoring parameter plateau stability rather than isolated peaks.',
      },
      {
        step: '04',
        title: 'Apply Monte Carlo & Walk-Forward Stress Checks',
        description:
          'Evaluate trade-order sensitivity and rolling out-of-sample performance to detect overfitting before deployment.',
      },
    ],
    modules: [
      {
        name: 'Backtest Simulation Engine',
        description:
          'Chronological bar/tick evaluation engine supporting realistic spread, slippage, and lot-sizing constraints.',
      },
      {
        name: 'Optimization Search Controller',
        description:
          'Time-bounded parameter search, genetic optimization, and exhaustive grid exploration with configurable search bounds.',
      },
      {
        name: 'Monte Carlo & Risk Perturbation Analyzer',
        description:
          'Randomized trade sequence resampling to surface confidence bands around peak-to-trough drawdown and recovery factors.',
      },
      {
        name: 'Walk-Forward Matrix & Comparison View',
        description:
          'Side-by-side comparison of candidate configurations across rolling out-of-sample splits and performance telemetry.',
      },
    ],
    useCases: [
      {
        title: 'Detecting Curve-Fitted EA Parameters',
        scenario: 'An Expert Advisor performs strongly on a 2-year in-sample window with narrow moving-average periods.',
        outcome:
          'Walk-forward windows and parameter heatmaps reveal sharp performance cliffs outside narrow thresholds, prompting rule simplification in Strategy Lab.',
      },
      {
        title: 'Sizing Capital Reserves for Drawdown Volatility',
        scenario: 'A directional system shows modest historical drawdown on a single chronological backtest.',
        outcome:
          'Monte Carlo resampling quantifies 95th-percentile drawdown expectations so position risk can be scaled prudently.',
      },
    ],
    benefits: [
      'Maintains strict separation between strategy authoring and skeptical statistical testing.',
      'Highlights spread sensitivity and out-of-sample degradation before capital is committed.',
      'Integrates into the single MEVO QUANT account and entitlement system.',
    ],
    specs: [
      { label: 'Product Classification', value: 'Independent Research Web Application' },
      { label: 'Dedicated URL', value: '/products/quant-lab' },
      { label: 'Optimization Modes', value: 'Time-Based, Genetic, Exhaustive' },
      { label: 'Validation Techniques', value: 'Backtest, Walk-Forward, Monte Carlo' },
      { label: 'Workflow Partner', value: 'Strategy Lab (Planned Export Pipeline)' },
      { label: 'Current Stage', value: 'In Active Development' },
    ],
    systemRequirements: [
      'Modern desktop web browser (Chromium, Firefox, or Safari)',
      'Central MEVO QUANT account with active Quant Lab entitlement when enabled',
      'Compatible historical CSV/tick datasets or Strategy Lab export artifacts',
    ],
    pricingNote:
      'Quant Lab will be offered both as an individual workspace license and in bundled packages alongside Strategy Lab. Commercial pricing is pending release confirmation.',
    faqs: [
      {
        question: 'Does Quant Lab guarantee that a passing strategy will be profitable live?',
        answer:
          'No. Quantitative backtesting, Monte Carlo simulation, and walk-forward checks help identify fragile assumptions and statistical risks, but historical validation cannot guarantee future live returns.',
      },
      {
        question: 'How does Quant Lab connect with Strategy Lab?',
        answer:
          'Strategy Lab focuses on authoring strategies, EAs, and indicators. Structured specifications exported from Strategy Lab are designed to pass into Quant Lab for historical and statistical validation.',
      },
      {
        question: 'Is Quant Lab already open for general commercial sign-ups?',
        answer:
          'Quant Lab is currently marked In Development. Account entitlement gating is prepared centrally, and authorized testers open the workspace via the customer dashboard.',
      },
    ],
    documentationLinks: [
      { title: 'Quant Lab Architecture & Validation Pipeline', path: '/resources?item=quant-lab-architecture' },
      { title: 'From Hypothesis to Validated Automation', path: '/resources?item=research-to-automation-workflow' },
      { title: 'Ecosystem Architecture Overview', path: '/solutions' },
    ],
    nextAction: {
      primaryLabel: 'View Plans & Licensing',
      primaryPath: '/pricing',
      secondaryLabel: 'Open Customer Dashboard',
      secondaryPath: '/dashboard',
      availabilitySummary:
        'In active development. Authorized central accounts can open Quant Lab through the customer dashboard.',
    },
  },
  {
    id: 'prod-strategy-lab',
    slug: 'strategy-lab',
    canonicalPath: '/products/strategy-lab',
    name: 'Strategy Lab',
    categoryId: 'strategy-engineering',
    categoryLabel: 'Strategy Engineering',
    entitlementCode: 'STRATEGY_LAB',
    tagline:
      'Dedicated strategy, Expert Advisor, and indicator development studio unifying visual building, AI collaboration, and manual MQL5 coding.',
    shortDescription:
      'Non-charting engineering studio combining visual strategy blocks, AI-assisted drafting, EA & indicator building, and MQL5 validation.',
    highlights: [
      'Visual rule builder backed by an authoritative Strategy Specification',
      'AI-assisted strategy, EA & custom indicator synthesis',
      'Dedicated MQL5 code editing & validation (not a charting app)',
    ],
    fullDescription:
      'Strategy Lab is a dedicated algorithmic development environment built specifically for creating trading strategies, MetaTrader 5 Expert Advisors, and custom technical indicators. It integrates three workflows—visual rule assembly, AI-collaborative drafting, and manual MQL5 coding—around one shared specification, while remaining cleanly separate from live market charting.',
    introduction: {
      positioning: 'Non-Charting Strategy, Expert Advisor & Custom Indicator Studio',
      audience: 'Algorithmic traders, MQL5 engineers, and system builders who want unified visual, AI, and code workflows.',
      problemSolved:
        'Disconnected drag-and-drop generators produce unmaintainable code while raw hand-coding slows structural iteration. Strategy Lab synchronizes visual rules, AI drafting, and MQL5 source around one formal specification.',
      ecosystemRole:
        'Serves as the primary engineering bench inside MEVO QUANT—producing structured specifications and MQL5 projects ready for planned Quant Lab validation and downstream MT5 execution.',
    },
    status: 'In Development',
    featured: true,
    isIndependentApp: true,
    integrationEntryPath: '/strategy-lab',
    integrationNote:
      'This page (/products/strategy-lab) is the public product specification. The Strategy Lab studio itself runs on its dedicated application route for licensed MEVO QUANT accounts.',
    heroImage: '/src/assets/images/product_strategy_lab_1796906010324.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'Visual Strategy Builder',
        description:
          'Construct buy, sell, confirmation, and exit logic using typed indicator, price, constant, and input-parameter nodes synchronized with the Strategy Specification.',
      },
      {
        title: 'AI-Assisted Development',
        description:
          'Draft new strategy rules, inspect parameter assumptions, and refine MQL5 structures collaboratively through structured AI proposals that validate before saving.',
      },
      {
        title: 'EA Builder & Indicator Builder',
        description:
          'Configure directional or grid EA risk parameters, position sizing, and stop rules, or author custom multi-buffer MQL5 indicators.',
      },
      {
        title: 'Manual MQL5 Coding & Validation',
        description:
          'Edit MQL5 source directly with static syntax analysis, spec-to-source drift detection, and broker-constraint checks such as volume step and stops-level verification.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Define Project Specification',
        description:
          'Start a Strategy, Expert Advisor, or Custom Indicator project defining target symbols, timeframes, input parameters, and indicators.',
      },
      {
        step: '02',
        title: 'Author Visually, with AI, or in MQL5 Code',
        description:
          'Compose nested AND/OR/NOT rule trees visually, iterate with AI assistance, or edit MQL5 source code directly on one synchronized project model.',
      },
      {
        step: '03',
        title: 'Run Structural & MQL5 Safeguard Checks',
        description:
          'Validate schema integrity, indicator/buffer references, stop-loss constraints, volume normalization, and spec-to-code synchronization.',
      },
      {
        step: '04',
        title: 'Export to Quant Lab & MT5',
        description:
          'Package validated MQL5 projects and structured specification files for MetaTrader 5 compilation or planned Quant Lab testing.',
      },
    ],
    modules: [
      {
        name: 'Strategy Specification Engine',
        description:
          'JSON Schema Draft 2020-12 validated schema with canonical deterministic hashing, version migration, and rule-tree reference checking.',
      },
      {
        name: 'Visual Node & Rule Composer',
        description:
          'Interactive builder for indicators, logical operators, entry/exit blocks, and typed node compatibility.',
      },
      {
        name: 'EA & Custom Indicator Configurators',
        description:
          'Structured modules for risk-per-trade, trailing/breakeven stops, trading sessions, grid controls, and custom indicator plot buffers.',
      },
      {
        name: 'MQL5 Editor & Static Checker',
        description:
          'Source-level editor tracking spec hash parity, syntax cleanliness, and MT5 execution safeguards.',
      },
    ],
    useCases: [
      {
        title: 'Rapid Prototype-to-MQL5 EA Workflow',
        scenario: 'A trader wants to translate a multi-timeframe EMA trend filter + RSI trigger into an MQL5 Expert Advisor.',
        outcome:
          'Rules are assembled visually, refined with structured parameters and risk rules, and checked before MT5 compilation.',
      },
      {
        title: 'Maintaining Code Parity Across Iterations',
        scenario: 'A developer edits MQL5 logic manually while keeping project risk parameters synchronized.',
        outcome:
          'Deterministic spec hashing flags drift between specification parameters and generated code so edits stay aligned.',
      },
    ],
    benefits: [
      'Eliminates rebuilding from scratch when moving between visual building, AI drafting, and manual code.',
      'Keeps Strategy Lab fast and focused by omitting heavy charting canvases.',
      'Produces portable specifications built for Quant Lab validation workflows.',
    ],
    specs: [
      { label: 'Product Scope', value: 'Strategy, EA & Indicator Studio (Non-Charting)' },
      { label: 'Public Product Page', value: '/products/strategy-lab' },
      { label: 'Studio Workspace Route', value: '/strategy-lab (Authorized Accounts)' },
      { label: 'Supported Project Types', value: 'Strategy, Expert Advisor, Custom Indicator' },
      { label: 'Target Code Output', value: 'MetaTrader 5 (MQL5)' },
      { label: 'Current Stage', value: 'In Active Development' },
    ],
    systemRequirements: [
      'Desktop browser environment (1280px+ recommended for multi-panel editing)',
      'Central MEVO QUANT account with active Strategy Lab entitlement',
      'MetaTrader 5 / MetaEditor installation for local live compilation and broker execution',
    ],
    pricingNote:
      'Planned standalone Strategy Lab access and combined Strategy Lab + Quant Lab bundle packages are outlined on the Pricing page.',
    faqs: [
      {
        question: 'Is Strategy Lab a charting application?',
        answer:
          'No. Strategy Lab is strictly a strategy, Expert Advisor, and indicator development studio. Price charting and drawing tools belong to MEVO Charting, a separate upcoming product.',
      },
      {
        question: 'What is the difference between /products/strategy-lab and /strategy-lab?',
        answer:
          '/products/strategy-lab is the public product information page detailing Strategy Lab features and requirements. /strategy-lab is the dedicated application workspace route for authorized customers.',
      },
      {
        question: 'Do I need a separate login for Strategy Lab?',
        answer:
          'No. Strategy Lab uses your single central MEVO QUANT account and automatically unlocks once your account holds an active paid Strategy Lab entitlement.',
      },
    ],
    documentationLinks: [
      { title: 'Strategy Lab Engineering Specification', path: '/resources?item=strategy-lab-spec' },
      { title: 'MQL5 Volume & Stop-Level Validation', path: '/resources?item=mql5-validation-standards' },
      { title: 'Connected Ecosystem Workflow', path: '/solutions' },
    ],
    nextAction: {
      primaryLabel: 'Open Strategy Lab Workspace',
      primaryPath: '/strategy-lab',
      secondaryLabel: 'View Plans & Payment Options',
      secondaryPath: '/pricing',
      availabilitySummary:
        'In active development. Authorized accounts enter directly at /strategy-lab using central website sign-in.',
    },
  },
];
