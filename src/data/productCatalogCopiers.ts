import { ProductDefinition } from '../types/ecosystem';

const COPIER_EDITION_COMPARISON = [
  {
    editionName: 'Trade Copier Starter',
    targetPath: '/products/trade-copier/starter',
    summary: 'Personal copying · 1 Master → up to 3 Followers · standard lot scaling',
  },
  {
    editionName: 'Trade Copier Pro',
    targetPath: '/products/trade-copier/pro',
    summary: 'Multi-master routing · symbol & contract mapping · per-follower risk guards',
  },
  {
    editionName: 'Trade Copier Institutional',
    targetPath: '/products/trade-copier/institutional',
    summary: 'High-capacity desk distribution · execution audit logs · organizational governance & API',
  },
];

export const COPIER_PRODUCTS: ProductDefinition[] = [
  {
    id: 'prod-trade-copier-starter',
    slug: 'trade-copier-starter',
    canonicalPath: '/products/trade-copier/starter',
    name: 'Trade Copier Starter',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    familyId: 'trade-copiers',
    familyLabel: 'Trade Copiers',
    familyPath: '/products/trade-copiers',
    editionLabel: 'Starter Edition',
    entitlementCode: 'COPIER_STARTER',
    tagline:
      'Essential single-master trade replication built for individual traders mirroring positions across personal accounts.',
    shortDescription:
      'Personal multi-account replication from 1 master account to up to 3 follower accounts with straightforward lot scaling.',
    highlights: [
      '1 Master account to up to 3 Follower accounts',
      'Fixed lot, balance-ratio & equity-proportional sizing',
      'Essential slippage threshold & copy-direction toggles',
    ],
    fullDescription:
      'Trade Copier Starter is engineered specifically for individual traders managing a small group of personal or evaluation trading accounts. It provides reliable single-master to multi-follower trade replication with clear lot-scaling presets while intentionally omitting complex multi-master routing matrices and enterprise audit tooling.',
    introduction: {
      positioning: 'Entry Personal Multi-Account Trade Replication',
      audience: 'Individual retail and systematic traders copying a single primary strategy across 1 to 3 personal follower accounts.',
      problemSolved:
        'Manually repeating entries and stop adjustments across personal accounts introduces execution lag and sizing mistakes. Starter automates single-master mirroring cleanly.',
      ecosystemRole:
        'Replicates positions produced by personal manual execution or MEVO Expert Advisors across personal accounts licensed under one central MEVO account.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    integrationEntryPath: '/trade-copier',
    heroImage: '/src/assets/images/ecosystem_execution_nodes_1796906012691.jpg',
    accentTone: 'emerald',
    features: [
      {
        title: '1-to-3 Master-to-Follower Topology',
        description:
          'Connect a single primary master account to as many as three personal follower accounts simultaneously.',
      },
      {
        title: 'Core Allocation & Lot-Sizing Methods',
        description:
          'Choose between Fixed Lot, Balance-Proportional, Equity-Proportional, or fixed multiplier sizing per follower.',
      },
      {
        title: 'Slippage & Spread Threshold Guards',
        description:
          'Skip delayed entries automatically if current follower spread or price deviation exceeds your configured points cap.',
      },
      {
        title: 'Stop-Loss & Take-Profit Synchronization',
        description:
          'Mirror trade openings, partial closes, SL/TP edits, and full position exits deterministically.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Bind Central MEVO License Key',
        description:
          'Activate your Trade Copier Starter license from your central MEVO QUANT account inside your local terminal setup.',
      },
      {
        step: '02',
        title: 'Assign 1 Master & Up to 3 Followers',
        description:
          'Select one source master account and map up to three target personal follower accounts.',
      },
      {
        step: '03',
        title: 'Select Lot-Sizing Method',
        description:
          'Configure fixed lot, multiplier, or equity-proportional allocation alongside basic slippage limits.',
      },
      {
        step: '04',
        title: 'Monitor Personal Mirroring',
        description:
          'Entries, modifications, and closes from the master stream synchronously to the connected follower accounts.',
      },
    ],
    modules: [
      {
        name: 'Single-Master Listener',
        description: 'Monitors ticket opens, SL/TP updates, partial exits, and closes on one master account.',
      },
      {
        name: 'Lot-Sizing Normalizer',
        description: 'Calculates follower order volume and rounds cleanly to each follower broker SYMBOL_VOLUME_STEP.',
      },
      {
        name: 'Slippage Protection Gate',
        description: 'Prevents stale fills when market price moves past your tolerance before follower execution.',
      },
    ],
    useCases: [
      {
        title: 'Mirroring One Primary Strategy Across Two Personal Brokers',
        scenario: 'An individual trader runs an Expert Advisor on a primary account and mirrors trades to two secondary accounts.',
        outcome:
          'Positions synchronize automatically with each follower scaled proportionally to its own account equity.',
      },
    ],
    limitations: [
      'Strictly capped at 1 Master source and a maximum of 3 Follower accounts.',
      'Does not include multi-master portfolio routing or conflict-resolution rules (available in Pro).',
      'Does not include cross-broker symbol suffix remapping tables or per-follower equity circuit breakers (available in Pro).',
      'Does not include desk-wide audit logs, organizational sub-user roles, or external API hooks (available in Institutional).',
    ],
    benefits: [
      'Simple personal setup without complex desk routing matrices.',
      'Automatic broker lot-step normalization prevents invalid volume rejections.',
      'Upgrades cleanly to Pro or Institutional within your central MEVO account.',
    ],
    editionComparison: COPIER_EDITION_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Trade Copier Starter',
    })),
    specs: [
      { label: 'Edition Tier', value: 'Starter (Personal Use)' },
      { label: 'Dedicated URL', value: '/products/trade-copier/starter' },
      { label: 'Master Account Limit', value: '1 Master' },
      { label: 'Follower Capacity', value: 'Up to 3 Follower Accounts' },
      { label: 'Allocation Methods', value: 'Fixed Lot, Multiplier, Balance / Equity Ratio' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Supported MetaTrader 5 terminal environment (local desktop or Windows VPS)',
      'Active MEVO QUANT account with Starter license upon release',
      'Matching standard symbol naming on connected personal broker feeds',
    ],
    pricingNote:
      'Trade Copier Starter pricing will be published prior to release as an accessible personal tier.',
    faqs: [
      {
        question: 'Can Starter connect multiple master accounts into one follower?',
        answer:
          'No. Multi-master routing and per-strategy signal filtering require Trade Copier Pro or Institutional.',
      },
      {
        question: 'What happens if my follower broker uses symbol suffixes like EURUSD.pro?',
        answer:
          'Starter targets standard matching symbols. Cross-broker custom symbol mapping and contract-size normalization are part of Trade Copier Pro.',
      },
      {
        question: 'Can I upgrade from Starter to Pro later?',
        answer:
          'Yes. Because licenses are tied to your single central MEVO QUANT account, upgrades apply without recreating separate accounts.',
      },
    ],
    documentationLinks: [
      { title: 'Central MEVO Licensing Architecture', path: '/resources?item=licensing-architecture' },
      { title: 'Compare All Trade Copier Editions', path: '/products/trade-copiers' },
    ],
    nextAction: {
      primaryLabel: 'View Pricing & Tiers',
      primaryPath: '/pricing',
      secondaryLabel: 'Compare Pro Edition',
      secondaryPath: '/products/trade-copier/pro',
      availabilitySummary: 'Coming Soon. Starter license registration opens upon Trade Copier release.',
    },
  },
  {
    id: 'prod-trade-copier-pro',
    slug: 'trade-copier-pro',
    canonicalPath: '/products/trade-copier/pro',
    name: 'Trade Copier Pro',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    familyId: 'trade-copiers',
    familyLabel: 'Trade Copiers',
    familyPath: '/products/trade-copiers',
    editionLabel: 'Pro Edition',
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
    editionComparison: COPIER_EDITION_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Trade Copier Pro',
    })),
    specs: [
      { label: 'Edition Tier', value: 'Pro (Multi-Account & Routing)' },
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
      primaryLabel: 'Compare Starter vs Institutional',
      primaryPath: '/products/trade-copiers',
      secondaryLabel: 'View Licensing Plans',
      secondaryPath: '/pricing',
      availabilitySummary: 'Coming Soon. Pro capabilities are finalized in specification ahead of commercial release.',
    },
  },
  {
    id: 'prod-trade-copier-institutional',
    slug: 'trade-copier-institutional',
    canonicalPath: '/products/trade-copier/institutional',
    name: 'Trade Copier Institutional',
    categoryId: 'execution-copying',
    categoryLabel: 'Execution & Trade Copying',
    familyId: 'trade-copiers',
    familyLabel: 'Trade Copiers',
    familyPath: '/products/trade-copiers',
    editionLabel: 'Institutional Edition',
    entitlementCode: 'COPIER_INSTITUTIONAL',
    tagline:
      'High-capacity multi-account distribution, execution auditability, organizational controls, and API integration for desks and firms.',
    shortDescription:
      'Planned institutional distribution architecture built for prop firms, PAMM/MAM desks, and multi-operator organizations.',
    highlights: [
      'High-capacity master-to-follower execution scaling',
      'Immutable execution audit logs & slippage telemetry',
      'Organizational multi-operator governance & API hooks',
    ],
    fullDescription:
      'Trade Copier Institutional is designed specifically for trading desks, proprietary operations, and asset managers requiring scalable multi-account trade distribution, organizational access controls, full audit trails, and programmatic API integration—capabilities explicitly absent from Starter and Pro.',
    introduction: {
      positioning: 'Enterprise & Desk Execution Distribution Infrastructure',
      audience: 'Proprietary trading firms, PAMM/MAM operators, quant funds, and multi-desk trading organizations.',
      problemSolved:
        'Individual copiers break down at high follower counts and lack verifiable execution audit logs, operator permissions, and enterprise API integration.',
      ecosystemRole:
        'Completes the top tier of the MEVO execution architecture, connecting institutional Strategy Lab EAs and central licensing governance to high-volume desk environments.',
    },
    status: 'Coming Soon',
    featured: false,
    isIndependentApp: false,
    integrationEntryPath: '/trade-copier',
    heroImage: '/src/assets/images/ecosystem_execution_nodes_1796906012691.jpg',
    accentTone: 'cyan',
    features: [
      {
        title: 'High-Capacity Follower Distribution',
        description:
          'Architected for concurrent execution fan-out across large pools of managed or proprietary follower accounts.',
      },
      {
        title: 'Verifiable Execution Audit Logs',
        description:
          'Record timestamps, master signals, requested vs. filled follower prices, slippage deltas, and risk-guard interventions for compliance review.',
      },
      {
        title: 'Organizational Role & Sub-Seat Controls',
        description:
          'Manage trader desks, risk officers, and read-only observers through centralized MEVO administrative governance.',
      },
      {
        title: 'Programmatic Monitoring & Webhook APIs',
        description:
          'Planned REST/webhook integration hooks to connect follower health, equity alerts, and copy status into internal desk tooling.',
      },
    ],
    workflowSteps: [
      {
        step: '01',
        title: 'Provision Organization Entitlements',
        description:
          'Assign organization-wide master and high-capacity follower quotas via the MEVO central administration portal.',
      },
      {
        step: '02',
        title: 'Define Desk Governance & Routing Policies',
        description:
          'Establish standardized risk ceilings, symbol normalization templates, and operator permissions across desks.',
      },
      {
        step: '03',
        title: 'Execute & Fan-Out at Scale',
        description:
          'Distribute master fills across follower pools with automated broker-constraint and drawdown enforcement.',
      },
      {
        step: '04',
        title: 'Export Execution Audits & Telemetry',
        description:
          'Review fill latency, slippage dispersion, and compliance logs or stream alerts via planned organizational API hooks.',
      },
    ],
    modules: [
      {
        name: 'High-Throughput Fan-Out Dispatcher',
        description: 'Prioritized order broadcast scheduler engineered for large follower account pools.',
      },
      {
        name: 'Immutable Execution Audit Store',
        description: 'Structured chronological ledger of every master trigger, follower order, and risk override.',
      },
      {
        name: 'Organization Governance & API Bridge',
        description: 'Centralized role permissions and external webhook/API telemetry endpoints.',
      },
    ],
    useCases: [
      {
        title: 'Proprietary Firm Desk Standardization',
        scenario: 'A trading desk distributes approved systematic strategies across dozens of funded sub-accounts.',
        outcome:
          'Risk officers enforce organization-wide drawdown ceilings and retain searchable fill audit records per sub-account.',
      },
    ],
    benefits: [
      'Purpose-built for firm-level capacity, governance, and auditability.',
      'Replaces fragmented multi-VPS setups with central MEVO license control.',
      'Includes dedicated onboarding and architecture review.',
    ],
    editionComparison: COPIER_EDITION_COMPARISON.map((row) => ({
      ...row,
      isCurrent: row.editionName === 'Trade Copier Institutional',
    })),
    specs: [
      { label: 'Edition Tier', value: 'Institutional (Desk & Organizational)' },
      { label: 'Dedicated URL', value: '/products/trade-copier/institutional' },
      { label: 'Capacity Target', value: 'High-Volume Managed & Prop Pools' },
      { label: 'Difference vs Starter & Pro', value: 'Adds Scale, Audit Logs, Org Governance & APIs' },
      { label: 'Licensing Arrangement', value: 'Custom Enterprise / Organization Agreement' },
      { label: 'Current Stage', value: 'Planned — Coming Soon' },
    ],
    systemRequirements: [
      'Dedicated Windows Server / co-located MT5 execution infrastructure',
      'Enterprise MEVO QUANT organizational license & onboarding review',
    ],
    pricingNote:
      'Institutional licensing is structured around account capacity, desk seats, and SLA requirements via the Architecture Team.',
    faqs: [
      {
        question: 'How does Institutional differ from Trade Copier Starter and Pro?',
        answer:
          'Starter covers personal 1-to-3 copying, and Pro adds multi-master routing plus cross-broker symbol mapping for individual/portfolio operators. Institutional adds high-capacity follower scaling, formal execution audit logs, organizational operator permissions, and planned API integration.',
      },
      {
        question: 'Can we engage MEVO QUANT for pre-release architecture planning?',
        answer:
          'Yes. Institutional desks can contact our architecture team directly via the Company page to discuss planned capacity and integration requirements.',
      },
    ],
    documentationLinks: [
      { title: 'Central MEVO Licensing Architecture', path: '/resources?item=licensing-architecture' },
      { title: 'Enterprise Architecture Contact', path: '/company' },
    ],
    nextAction: {
      primaryLabel: 'Contact Architecture Team',
      primaryPath: '/company',
      secondaryLabel: 'Review Enterprise Tier',
      secondaryPath: '/pricing',
      availabilitySummary:
        'Coming Soon. Custom institutional onboarding inquiries are accepted via the Company & Architecture page.',
    },
  },
];
