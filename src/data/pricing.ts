import { PricingTier } from '../types/ecosystem';

export const PRICING_TIERS: PricingTier[] = [
  {
    id: 'tier-free-starter',
    name: 'Community & Free Access',
    audience: 'For exploring MEVO documentation, academy & entry tools',
    description:
      'Free account tier where applicable for accessing MEVO Academy guides, selected public utilities, and release updates.',
    monthlyPlaceholder: 'Free',
    annualPlaceholder: 'Free',
    statusLabel: 'Free Access (Where Applicable)',
    includedProducts: [
      'Central MEVO Account (Phase 3)',
      'MEVO Academy & Core Documentation',
      'Selected Starter Utilities (Where Applicable)',
    ],
    entitlementScope: [
      'Public resource hub & technical specifications',
      'Product update notifications & roadmap access',
      'Upgradeable to individual subscriptions or licences',
    ],
    ctaLabel: 'Create Account',
    ctaPath: '/register',
  },
  {
    id: 'tier-pro-bundle',
    name: 'Individual & Bundle Packages',
    audience: 'For systematic traders authoring, testing & automating strategies',
    description:
      'Flexible structure covering individual product subscriptions, standalone product licences, and combined Quant Lab + Strategy Lab bundles.',
    monthlyPlaceholder: 'TBD / mo',
    annualPlaceholder: 'TBD / yr',
    statusLabel: 'Pending Commercial Release',
    highlighted: true,
    includedProducts: [
      'Quant Lab & Strategy Lab (In Development)',
      'Trade Copier Starter / Pro (Planned)',
      'Market Screeners, EAs & Indicators (Planned)',
    ],
    entitlementScope: [
      'Individual app subscriptions or bundled packages',
      'Central licence keys managed in Customer Dashboard',
      'Cross-app Strategy Lab → Quant Lab workflow entitlements',
    ],
    ctaLabel: 'Explore Products',
    ctaPath: '/products',
  },
  {
    id: 'tier-institutional',
    name: 'Enterprise & Custom Plans',
    audience: 'For trading desks, prop operations & multi-seat teams',
    description:
      'Organization-wide licensing structure supporting Institutional Trade Copiers, team seats, and custom integration limits.',
    monthlyPlaceholder: 'Custom',
    annualPlaceholder: 'Custom',
    statusLabel: 'Enterprise & Custom Inquiry',
    includedProducts: [
      'Multi-Seat Ecosystem Licensing',
      'Trade Copier Institutional (Planned)',
      'Dedicated Integration & Onboarding Support',
    ],
    entitlementScope: [
      'Organization seat, role & licence governance',
      'High-volume execution copying & audit trails',
      'Custom SLA & technical architecture review',
    ],
    ctaLabel: 'Contact Architecture Team',
    ctaPath: '/company',
  },
];
