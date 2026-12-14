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
      'A unified local workspace for multi-profile topology previews, symbol-label mapping, configuration checks, and event history.',
    shortDescription:
      'Offline multi-profile routing previews, symbol-label normalization, local configuration review, and persistent audit history.',
    highlights: [
      'Multi-profile topology and routing previews',
      'Local symbol-label mapping and validation',
      'Per-profile review flags and configuration filters',
    ],
    fullDescription:
      'Mevo Trade-Copier Pro is the single MEVO copier product page and its current terminal is an offline simulation workspace. It provides local profile management, illustrative routing previews, symbol-label validation, configuration review, and event history. No external account connections or order transmission are available.',
    introduction: {
      positioning: 'Advanced Multi-Master Portfolio Execution & Risk Routing',
      audience: 'Users reviewing multi-profile routing concepts in an isolated local simulation.',
      problemSolved:
        'Comparing multiple local profile configurations and symbol labels can be difficult without a single workspace to inspect them consistently.',
      ecosystemRole:
        'Provides one browser-based workspace for offline profile configuration, topology previews, and validation history.',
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
        description: 'Displays illustrative routing decisions for local demo profiles and fixed sample data.',
      },
      {
        name: 'Symbol & Contract Translation Engine',
        description: 'Validates user-entered symbol labels in local demo configuration only.',
      },
      {
        name: 'Per-Follower Equity Circuit Breaker',
        description: 'Records local review states; it does not monitor accounts or enforce live risk limits.',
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
      'Keeps local profile metadata and symbol-label validation in one place.',
      'Makes simulated profile and routing configuration easier to inspect.',
      'Combines the copier's planned product scope under one Pro identity.',
    ],
    editionComparison: [],
    specs: [
      { label: 'Product', value: 'Mevo Trade-Copier Pro' },
      { label: 'Dedicated URL', value: '/products/trade-copier/pro' },
      { label: 'Workspace', value: 'Offline Multi-Profile Simulation' },
      { label: 'Configuration', value: 'Local Symbol Labels & Profile Validation' },
      { label: 'Order Transmission', value: 'Unavailable in current build' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Modern desktop or mobile browser for the local simulation workspace',
      'Profile settings and demonstration events are stored locally in this browser',
    ],
    pricingNote:
      'The product remains in development. The current terminal is an offline simulation and does not connect to external accounts or transmit orders.',
    faqs: [
      {
        question: 'What is available in the current Mevo Trade-Copier Pro workspace?',
        answer:
          'The current workspace supports local demo profiles, symbol-label validation, offline routing previews, and local event history. It does not connect to external accounts or transmit orders.',
      },
      {
        question: 'Can this workspace connect to a broker or transmit orders?',
        answer:
          'No. The current build is an offline simulation workspace. External connections, account access, and order transmission are unavailable.',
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
