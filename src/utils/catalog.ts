import {
  ProductCategoryId,
  ProductDefinition,
  ProductFamilyDefinition,
  ProductStatus,
  ResourceItem,
  ResourceKind,
} from '../types/ecosystem';

export interface ProductFilterOptions {
  categoryId?: ProductCategoryId | 'all';
  status?: ProductStatus | 'all';
  query?: string;
}

export function normalizeRoutePath(rawPath: string): string {
  const withoutQuery = rawPath.split('?')[0].split('#')[0].trim().toLowerCase();
  if (withoutQuery.length > 1 && withoutQuery.endsWith('/')) {
    return withoutQuery.slice(0, -1);
  }
  return withoutQuery || '/';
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
      product.familyLabel ?? '',
      product.editionLabel ?? '',
      product.tagline,
      product.shortDescription,
      ...product.highlights,
      ...product.features.map((feature) => `${feature.title} ${feature.description}`),
    ]
      .join(' ')
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function getProductBySlug(
  products: ProductDefinition[],
  slugOrPath: string
): ProductDefinition | undefined {
  const normalized = slugOrPath.trim().toLowerCase().replace(/\/+$/, '');
  return products.find(
    (item) =>
      item.slug.toLowerCase() === normalized ||
      item.canonicalPath.toLowerCase() === normalized ||
      item.canonicalPath.toLowerCase() === `/products/${normalized}`
  );
}

export function getProductByCanonicalPath(
  products: ProductDefinition[],
  pathname: string
): ProductDefinition | undefined {
  const normalized = normalizeRoutePath(pathname);
  return products.find((item) => item.canonicalPath.toLowerCase() === normalized);
}

export function getProductCanonicalPath(
  products: ProductDefinition[],
  slugOrId: string
): string {
  const normalized = slugOrId.trim().toLowerCase();
  const match = products.find(
    (item) =>
      item.slug.toLowerCase() === normalized ||
      item.id.toLowerCase() === normalized ||
      item.canonicalPath.toLowerCase() === normalized
  );
  if (match) {
    return match.canonicalPath;
  }
  if (normalized === 'trading-signals' || normalized === 'signals') {
    return '/products/signals';
  }
  return `/products/${normalized.replace(/^\/products\//, '')}`;
}

export type ProductRouteResolution =
  | { kind: 'product'; product: ProductDefinition }
  | {
      kind: 'family';
      family: ProductFamilyDefinition;
      members: ProductDefinition[];
    }
  | { kind: 'redirect'; to: string }
  | { kind: 'not-found'; requestedPath: string };

export function resolveProductRoute(
  products: ProductDefinition[],
  families: ProductFamilyDefinition[],
  pathname: string,
  legacyRedirects: Record<string, string> = {}
): ProductRouteResolution {
  const normalized = normalizeRoutePath(pathname);

  const redirectTarget = legacyRedirects[normalized];
  if (redirectTarget) {
    return { kind: 'redirect', to: redirectTarget };
  }

  const directProduct = getProductByCanonicalPath(products, normalized);
  if (directProduct) {
    return { kind: 'product', product: directProduct };
  }

  const family = families.find((f) => f.canonicalPath.toLowerCase() === normalized);
  if (family) {
    const members = family.memberSlugs
      .map((slug) => products.find((p) => p.slug === slug))
      .filter((p): p is ProductDefinition => Boolean(p));
    return { kind: 'family', family, members };
  }

  return { kind: 'not-found', requestedPath: normalized };
}

export function getRelatedProducts(
  products: ProductDefinition[],
  currentProduct: ProductDefinition,
  limit = 3
): ProductDefinition[] {
  const sameFamily = currentProduct.familyId
    ? products.filter(
        (p) => p.familyId === currentProduct.familyId && p.id !== currentProduct.id
      )
    : [];
  const remaining = products.filter(
    (p) =>
      p.id !== currentProduct.id &&
      !sameFamily.some((sibling) => sibling.id === p.id)
  );
  return [...sameFamily, ...remaining].slice(0, limit);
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
