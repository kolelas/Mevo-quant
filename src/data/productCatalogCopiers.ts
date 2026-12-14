import { ProductDefinition } from '../types/ecosystem';

export const COPIER_PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-mevo-trade-copier-pro',
    slug: 'trade-copier-pro',
    canonicalPath: '/products/trade-copier/pro',
    name: 'Mevo Trade-Copier Pro',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    entitlementCode: 'COPIER_PRO',
    tagline:
      'Advanced multi-account copying with multi-master routing, custom symbol mapping, and granular per-follower risk controls.',
    shortDescription:
      'Multi-master execution routing, cross-broker symbol and contract normalization, and per-follower drawdown & session safeguards.',
    highlights: [
      'Multi-master routing rules & expanded follower capacity',
      'Cross-broker symbol suffix & contract-size mapping',
      'Per-follower equity stops, reverse copy & session filters',
    ],
    fullDescription:
      'Trade Copier Pro is built for active multi-account traders and portfolio operators who outgrow single-master replication. Unlike Starter, Pro introduces multi-master routing matrices, custom cross-broker symbol mapping, reverse-copy options, and automated per-follower risk protections.',
    introduction: {
      positioning: 'Advanced Multi-Master Portfolio Execution & Risk Routing',
      audience: 'Active portfolio traders, multi-strategy operators, and account managers running heterogeneous brokers.',
      problemSolved:
        'Combining multiple master strategies across brokers with differing symbol suffixes, contract specifications, and risk budgets breaks simple copiers. Pro handles routing and normalization cleanly.',
      ecosystemRole:
        'Connects multiple strategy streams (manual, Strategy Lab EAs, or signal accounts) into customized follower portfolios with centralized MEVO licensing.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    integrationEntryPath: '/trade-copier',
    heroImage: '/src/assets/images/ecosystem_execution_nodes_1796906012691.jpg',
    accentTone: 'violet',
    features: [
      {
        title: 'Multi-Master & Conditional Routing',
        description:
          'Route orders from multiple master accounts to selected follower groups, filtered by magic number, symbol, or comment tag.',
      },
      {
        title: 'Cross-Broker Symbol & Contract Mapping',
        description:
          'Map differing broker suffixes (e.g. XAUUSD vs GOLD.i) and normalize contract sizes cleanly across brokers.',
      },
      {
        title: 'Granular Per-Follower Risk Controls',
        description:
          'Enforce per-follower daily equity stops, maximum open exposure caps, reverse-copying, and trading-hour windows.',
      },
      {
        title: 'Flexible Sizing Beyond Starter',
        description:
          'Includes risk-percentage-per-trade sizing alongside fixed, multiplier, and equity-ratio modes.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Register Master & Follower Portfolios',
        description:
          'Connect multiple master feeds and expand beyond Starter follower capacity inside your central account.',
      },
      {
        step: '02',
        title: 'Configure Routing Matrix & Symbol Maps',
        description:
          'Define magic-number filters, symbol translation aliases, and contract-size multipliers across different brokers.',
      },
      {
        step: '03',
        title: 'Attach Per-Follower Risk Guards',
        description:
          'Apply max daily drawdown halts, spread thresholds, and trading session masks independently per follower.',
      },
      {
        step: '04',
        title: 'Monitor Execution & Alerts',
        description:
          'Track routing matches, normalized volume calculations, and risk-guard status continuously.',
      },
    ],
    modules: [
      {
        name: 'Multi-Master Routing Matrix',
        description: 'Filters and routes streams by source account, magic number, or instrument group.',
      },
      {
        name: 'Symbol & Contract Translation Engine',
        description: 'Resolves broker naming differences, tick values, and non-standard CFD contract sizes.',
      },
      {
        name: 'Per-Follower Equity Circuit Breaker',
        description: 'Halts copying or decouples specific followers if daily drawdown limits are reached.',
      },
    ],
    useCases: [
      {
        title: 'Combining Three Strategy Masters Across Different Brokers',
        scenario: 'A portfolio trader runs a directional EURUSD master, an index master, and a gold master on separate brokers.',
        outcome:
          'Pro filters by magic number, translates broker symbol aliases automatically, and assigns distinct risk percentages per follower.',
      },
    ],
    limitations: [
      'Designed for active individual/portfolio operators rather than organization-wide multi-desk administration.',
      'Does not include team sub-user RBAC permissions, compliance export audit logs, or external REST/webhook distribution APIs (reserved for Institutional).',
    ],
    benefits: [
      'Solves real cross-broker symbol mismatches and contract discrepancies cleanly.',
      'Protects individual follower accounts with automated drawdown circuit breakers.',
      'Differentiates clearly above Starter with multi-master routing.',
    ],
    editionComparison: [],
    specs: [
      { label: 'Product', value: 'Mevo Trade-Copier Pro' },
      { label: 'Dedicated URL', value: '/products/trade-copier/pro' },
      { label: 'Master Topology', value: 'Multi-Master with Magic/Symbol Routing' },
      { label: 'Difference vs Starter', value: 'Adds Multi-Master, Symbol Mapping, Equity Guards' },
      { label: 'Risk Allocation', value: 'Fixed, Ratio, Risk-% Based' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'MetaTrader 5 desktop or low-latency Windows VPS environment',
      'Central MEVO QUANT account with Pro edition entitlement upon launch',
    ],
    pricingNote:
      'Pro licensing will be offered via subscription tiers detailed on the Pricing page prior to commercial activation.',
    faqs: [
      {
        question: 'How does Trade Copier Pro differ from Starter?',
        answer:
          'Starter supports 1 master to up to 3 personal followers on matching symbols. Pro unlocks multi-master routing, magic-number filtering, custom symbol/contract mapping across different brokers, risk-% sizing, and per-follower equity stops.',
      },
      {
        question: 'When should I choose Institutional instead of Pro?',
        answer:
          'Choose Institutional if you manage high-capacity desk follower pools, require formal execution audit logs, need team-level role governance, or require external API distribution hooks.',
      },
    ],
    documentationLinks: [
      { title: 'Central MEVO Licensing Architecture', path: '/resources?item=licensing-architecture' },
      { title: 'Compare All Trade Copier Editions', path: '/products/trade-copiers' },
    ],
    nextAction: {
      primaryLabel: 'Open Mevo Trade-Copier Pro',
      primaryPath: '/products/trade-copier/pro',
      secondaryLabel: 'Return to Products',
      secondaryPath: '/products',
      availabilitySummary: 'Coming Soon. Pro capabilities are finalized in specification ahead of commercial release.',
    },
  },
];
