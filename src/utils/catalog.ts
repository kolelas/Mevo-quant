import {
  ProductCategoryId,
  ProductDefinition,
  ProductStatus,
  ResourceItem,
  ResourceKind,
} from '../types/ecosystem';

export interface ProductFilterOptions {
  categoryId?: ProductCategoryId | 'all';
  status?: ProductStatus | 'all';
  query?: string;
}

export function filterProducts(
  products: ProductDefinition[],
  options: ProductFilterOptions
): ProductDefinition[] {
  const category = options.categoryId ?? 'all';
  const status = options.status ?? 'all';
  const normalizedQuery = (options.query ?? '').trim().toLowerCase();

  return products.filter((product) => {
    if (category !== 'all' && product.categoryId !== category) {
      return false;
    }

    if (status !== 'all' && product.status !== status) {
      return false;
    }

    if (!normalizedQuery) {
      return true;
    }

    const haystack = [
      product.name,
      product.categoryLabel,
      product.tagline,
      product.shortDescription,
      ...(product.editions?.map((edition) => `${edition.name} ${edition.summary}`) ?? []),
      ...(product.features.map((feature) => `${feature.title} ${feature.description}`)),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getProductBySlug(
  products: ProductDefinition[],
  slug: string
): ProductDefinition | undefined {
  const normalized = slug.trim().toLowerCase();
  return products.find((item) => item.slug.toLowerCase() === normalized);
}

export function summarizeCatalogueCounts(products: ProductDefinition[]) {
  return {
    total: products.length,
    available: products.filter((p) => p.status === 'Available').length,
    inDevelopment: products.filter((p) => p.status === 'In Development').length,
    comingSoon: products.filter((p) => p.status === 'Coming Soon').length,
    independentApps: products.filter((p) => p.isIndependentApp).length,
  };
}

export function filterResources(
  resources: ResourceItem[],
  kind: ResourceKind | 'All',
  query: string
): ResourceItem[] {
  const q = query.trim().toLowerCase();
  return resources.filter((item) => {
    if (kind !== 'All' && item.kind !== kind) {
      return false;
    }
    if (!q) {
      return true;
    }
    return (
      item.title.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q)
    );
  });
}

export interface ContactInquiryInput {
  fullName: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
}

export function validateContactInquiry(input: ContactInquiryInput): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.fullName.trim() || input.fullName.trim().length < 2) {
    errors.fullName = 'Please enter your full name.';
  }

  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailPattern.test(input.email.trim())) {
    errors.email = 'Please provide a valid work or personal email address.';
  }

  if (!input.topic.trim()) {
    errors.topic = 'Please select an inquiry topic.';
  }

  if (!input.message.trim() || input.message.trim().length < 15) {
    errors.message = 'Please include at least 15 characters describing your inquiry.';
  }

  return errors;
}
