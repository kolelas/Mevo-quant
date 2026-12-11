import { ResourceItem } from '../types/ecosystem';

export const RESOURCES: ResourceItem[] = [
  {
    id: 'res-quant-lab-arch',
    slug: 'quant-lab-architecture',
    title: 'Quant Lab Architecture & Validation Pipeline',
    kind: 'Documentation',
    category: 'Quantitative Research',
    publishedDate: 'December 2026',
    readTime: '6 min read',
    summary:
      'How Quant Lab isolates in-sample parameter optimization from walk-forward out-of-sample testing and Monte Carlo stress analysis.',
    body: [
      'Quant Lab is engineered as an independent quantitative research application within the MEVO QUANT ecosystem. Rather than coupling statistical validation directly inside a marketing portal or charting terminal, Quant Lab operates behind clean identity and entitlement boundaries.',
      'Its core research pipeline evaluates strategy robustness across sequential stages: historical backtesting with realistic spread/slippage assumptions, time-based and genetic/exhaustive parameter optimization, rolling walk-forward validation, and Monte Carlo resampling.',
      'Once the Quant Lab repository is connected to the central MEVO identity layer, authenticated users with active research entitlements will launch directly into their workspace from the customer dashboard.',
    ],
    relatedProductSlug: 'quant-lab',
  },
  {
    id: 'res-strategy-lab-spec',
    slug: 'strategy-lab-spec',
    title: 'Strategy Lab Engineering Specification',
    kind: 'Documentation',
    category: 'Strategy Engineering',
    publishedDate: 'December 2026',
    readTime: '5 min read',
    summary:
      'Understanding Strategy Lab’s modular node composition, AI collaboration workflow, and MQL5 code validation—distinct from charting.',
    body: [
      'Strategy Lab is purpose-built for designing automated trading logic, Expert Advisors, and custom indicators. It intentionally excludes live price charting so the engineering canvas remains dedicated to logic composition, code integrity, and execution rules.',
      'Developers can transition seamlessly between visual logic blocks, AI-assisted structural synthesis, and manual MQL5 code editing with broker-constraint validation checks.',
      'Exported strategy packages follow a standardized schema that feeds directly into Quant Lab for statistical testing.',
    ],
    relatedProductSlug: 'strategy-lab',
  },
  {
    id: 'res-mql5-validation',
    slug: 'mql5-validation-standards',
    title: 'MQL5 Volume Normalization & Stop-Level Validation',
    kind: 'Tutorial',
    category: 'Algorithmic Trading',
    publishedDate: 'December 2026',
    readTime: '7 min read',
    summary:
      'Essential broker execution safeguards for Expert Advisors: tick-size rounding, lot-step normalization, and minimum freeze-level checks.',
    body: [
      'Production Expert Advisors fail most frequently on live broker accounts not because of entry logic, but because of unhandled symbol specifications—invalid lot steps, unnormalized stop prices, or spread spikes during rollovers.',
      'Every MQL5 system produced or validated through MEVO tools enforces SYMBOL_VOLUME_STEP normalization, SYMBOL_TRADE_STOPS_LEVEL checks, and explicit execution error handling.',
    ],
    relatedProductSlug: 'expert-advisors',
  },
  {
    id: 'res-academy-workflow',
    slug: 'research-to-automation-workflow',
    title: 'From Hypothesis to Validated Automation: The MEVO Workflow',
    kind: 'MEVO Academy',
    category: 'Quantitative Methodology',
    publishedDate: 'December 2026',
    readTime: '8 min read',
    summary:
      'A structured curriculum on moving systematically from Strategy Lab composition to Quant Lab validation before deployment.',
    body: [
      'Robust systematic trading requires separating creative strategy construction from skeptical statistical falsification. Mixing both in a single step encourages curve-fitting.',
      'In the MEVO Academy model, Strategy Lab serves as the structured drafting bench, while Quant Lab acts as the independent verification laboratory—stress-testing every parameter before an Expert Advisor reaches deployment.',
    ],
    relatedProductSlug: 'quant-lab',
  },
  {
    id: 'res-licensing-arch',
    slug: 'licensing-architecture',
    title: 'Central MEVO Licensing, Subscriptions & Entitlements',
    kind: 'Article',
    category: 'Platform Architecture',
    publishedDate: 'December 2026',
    readTime: '4 min read',
    summary:
      'How a single MEVO QUANT account governs access across independent web workspaces and terminal-bound execution modules.',
    body: [
      'As the MEVO QUANT ecosystem expands across Quant Lab, Strategy Lab, Trade Copiers, Screeners, and Charting, customers manage everything from one central account.',
      'Subscriptions grant explicit product and edition entitlements (for example, Trade Copier Pro or Quant Lab Research) that independent applications verify via server-side tokens.',
    ],
    relatedProductSlug: 'trade-copiers',
  },
  {
    id: 'res-roadmap-update',
    slug: 'ecosystem-roadmap',
    title: 'Release Notes: Ecosystem Foundation & Visual Architecture',
    kind: 'Product Update',
    category: 'Release Notes',
    publishedDate: 'December 2026',
    readTime: '3 min read',
    summary:
      'Launch of the central MEVO QUANT web platform, dark-purple & white visual system, 8-category product catalogue, and integration boundary APIs.',
    body: [
      'Release 1.0 establishes the public MEVO QUANT website, modular product catalogue across all 8 ecosystem categories, reusable product specification pages, and documented integration boundaries.',
      'Upcoming milestones introduce central customer authentication, license entitlement management, the administration console, and direct repository integrations for Quant Lab and Strategy Lab.',
    ],
  },
];

export const GENERAL_FAQS = [
  {
    question: 'Are Quant Lab and Strategy Lab part of the same application?',
    answer:
      'No. Quant Lab and Strategy Lab are independent applications designed to work together cleanly. Strategy Lab handles strategy, EA, and indicator authoring (without charting), while Quant Lab performs backtesting, optimization, and statistical validation.',
  },
  {
    question: 'Is MEVO Charting included inside Strategy Lab?',
    answer:
      'No. MEVO Charting is a separate future product clearly marked Coming Soon. Strategy Lab is strictly a strategy, Expert Advisor, and indicator development studio.',
  },
  {
    question: 'Are commercial prices and subscriptions live right now?',
    answer:
      'Not yet. All pricing blocks on this site display clearly labeled pre-release placeholders. No simulated checkout or unconfirmed billing claims are active.',
  },
  {
    question: 'How does AI fit into Strategy Lab and Quant Lab?',
    answer:
      'AI acts strictly as a development assistant and quantitative research tool—helping structure rules, debug MQL5 code, and surface parameter diagnostics. It never guarantees trading profitability.',
  },
];
