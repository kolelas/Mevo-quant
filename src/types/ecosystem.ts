export type ProductStatus = 'Available' | 'In Development' | 'Coming Soon';

export type ProductCategoryId =
  | 'research-validation'
  | 'strategy-engineering'
  | 'execution-copying'
  | 'market-intelligence'
  | 'automated-systems'
  | 'indicators-analytics'
  | 'signal-services'
  | 'charting-visualization';

export interface ProductCategory {
  id: ProductCategoryId;
  name: string;
  description: string;
}

export interface ProductEdition {
  id: string;
  name: string;
  summary: string;
  targetAudience: string;
  status: ProductStatus;
  pricingPlaceholder: string;
  entitlementCode: string;
  highlights: string[];
}

export interface TechnicalSpec {
  label: string;
  value: string;
}

export interface ProductFaq {
  question: string;
  answer: string;
}

export interface ProductDefinition {
  id: string;
  slug: string;
  name: string;
  categoryId: ProductCategoryId;
  categoryLabel: string;
  tagline: string;
  shortDescription: string;
  fullDescription: string;
  status: ProductStatus;
  featured: boolean;
  isIndependentApp: boolean;
  integrationEntryPath?: string;
  integrationNote?: string;
  heroImage?: string;
  accentTone: 'violet' | 'cyan' | 'emerald';
  features: {
    title: string;
    description: string;
  }[];
  benefits: string[];
  editions?: ProductEdition[];
  specs: TechnicalSpec[];
  systemRequirements?: string[];
  faqs: ProductFaq[];
  documentationLinks: {
    title: string;
    path: string;
  }[];
  pricingNote: string;
}

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  description: string;
  monthlyPlaceholder: string;
  annualPlaceholder: string;
  statusLabel: string;
  highlighted?: boolean;
  includedProducts: string[];
  entitlementScope: string[];
  ctaLabel: string;
  ctaPath: string;
}

export type ResourceKind =
  | 'Documentation'
  | 'Tutorial'
  | 'MEVO Academy'
  | 'Article'
  | 'Product Update';

export interface ResourceItem {
  id: string;
  slug: string;
  title: string;
  kind: ResourceKind;
  category: string;
  publishedDate: string;
  readTime: string;
  summary: string;
  body: string[];
  relatedProductSlug?: string;
}

export interface AccountEntitlement {
  id: string;
  productId: string;
  productName: string;
  editionName: string;
  licenseStatus: 'Pending Provisioning' | 'Active' | 'Suspended';
  boundApp: string;
}

export interface IntegrationContract {
  productId: string;
  productName: string;
  runtimeModel: 'Independent Web Application' | 'Desktop / Terminal Module' | 'Hosted API Service';
  authProtocol: string;
  entitlementEndpoint: string;
  integrationState: string;
}
