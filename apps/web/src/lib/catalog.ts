import catalogJson from '@/content/catalog.json';
import { canViewPrices, getAccessToken } from './auth';
import { scrubPublicContent } from './public-content';
import { getApiUrl } from './api-url';
import { siteConfig } from '@/content/site';
import { getSiteConfig } from './site-config';

export interface CatalogCategory {
  id: string;
  name: string;
  slug: string;
  parentId?: string | null;
  description?: string | null;
  imageUrl?: string | null;
  image?: string;
  productCount?: number;
  children?: string[];
}

export interface CatalogVariant {
  id?: string;
  label?: string;
  name?: string;
  sku?: string;
  compatibleModels?: string | string[];
  stockQuantity?: number | null;
  priceToman?: number;
  cashPriceToman?: number;
  chequePriceToman?: number;
  [key: string]: unknown;
}

export interface CatalogProduct {
  id: string;
  sku: string;
  slug: string;
  name: string;
  description?: string | null;
  category?: CatalogCategory | null;
  categoryId?: string;
  categoryName?: string;
  images: string[];
  stockQuantity?: number | null;
  isAvailable: boolean;
  isFeatured?: boolean;
  amazingDiscountPercent?: number;
  isAmazing?: boolean;
  originalCashPriceToman?: number | null;
  originalChequePriceToman?: number | null;
  brand?: string | null;
  model?: string | null;
  weightGrams?: number | null;
  attributes: Record<string, string>;
  features: string[];
  variants: CatalogVariant[];
  pricesVisible: boolean;
  priceLoginRequired: boolean;
  cashPriceToman?: number | null;
  chequePriceToman?: number | null;
  currency?: string;
  priceLevel?: string;
  sourceRow?: number;
}

export interface CatalogFilter {
  key: string;
  values: Array<{ value: string; count: number }>;
}

export interface CatalogResponse {
  items: CatalogProduct[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  filters: CatalogFilter[];
  categories: CatalogCategory[];
  source: 'api' | 'local';
  warning?: string;
}

const localData = scrubPublicContent(catalogJson) as unknown as {
  categories: CatalogCategory[];
  products: Array<Omit<CatalogProduct, 'category' | 'pricesVisible' | 'priceLoginRequired' | 'variants'> & { variants?: CatalogVariant[] }>;
};

const localCategories: CatalogCategory[] = localData.categories.map((category) => ({
  ...category,
  imageUrl: category.imageUrl || category.image || '/categories/cat-other.jpg',
}));

function descendantCategoryIds(categories: CatalogCategory[], categoryId: string): Set<string> {
  const result = new Set<string>();
  const pending = [categoryId];
  while (pending.length) {
    const current = pending.pop()!;
    if (result.has(current)) continue;
    result.add(current);
    categories.filter((item) => item.parentId === current).forEach((item) => pending.push(item.id));
  }
  return result;
}

const localProducts: CatalogProduct[] = localData.products.map((product) => ({
  ...product,
  category: localCategories.find((category) => category.slug === product.categoryId) || null,
  variants: product.variants || [],
  // Never ship prices in the public local snapshot.
  pricesVisible: false,
  priceLoginRequired: true,
}));

export function getLocalCategories(): CatalogCategory[] {
  return localCategories;
}

export function getLocalProducts(): CatalogProduct[] {
  return localProducts;
}

export function findLocalProduct(identifier: string): CatalogProduct | undefined {
  let decoded = identifier;
  try { decoded = decodeURIComponent(identifier); } catch { /* keep the raw identifier */ }
  const matches = (product: CatalogProduct) => product.slug === decoded || product.sku === decoded || product.id === decoded;
  return localProducts.find(matches) || (siteConfig.glass.models as CatalogProduct[]).find(matches);
}

const INTERNAL_PRICE_KEY = /(^|_)(aedbaseprice|bascashpricetoman|basecashpricetoman|basechequepricetoman|exchangerate|pricetoman|cashpricetoman|chequepricetoman)$/i;

function scrubValue(value: unknown, allowed: boolean, key = ''): unknown {
  if (INTERNAL_PRICE_KEY.test(key) && (!allowed || /aedbaseprice|basecash|basecheque|exchangerate/i.test(key))) return undefined;
  if (Array.isArray(value)) return value.map((item) => scrubValue(item, allowed)).filter((item) => item !== undefined);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>)
      .map(([childKey, childValue]) => [childKey, scrubValue(childValue, allowed, childKey)] as const)
      .filter(([, childValue]) => childValue !== undefined));
  }
  if (!allowed && typeof value === 'string') {
    return value.replace(/(?:\d[\d,.]*\s*(?:تومان|درهم)|(?:تومان|درهم)\s*\d[\d,.]*)/gi, '[قیمت مخفی]');
  }
  return value;
}

function stripPrices(product: CatalogProduct, allowed: boolean): CatalogProduct {
  const clean = scrubValue(product, allowed) as CatalogProduct;
  if (!allowed || !product.pricesVisible) {
    delete clean.originalCashPriceToman;
    delete clean.originalChequePriceToman;
  }
  if (allowed && product.pricesVisible) return clean;
  const { cashPriceToman: _cashPrice, chequePriceToman: _chequePrice, ...withoutPrices } = clean;
  return {
    ...withoutPrices,
    pricesVisible: false,
    priceLoginRequired: true,
    variants: (clean.variants || []).map((variant) => {
      const copy = scrubValue(variant, false) as CatalogVariant;
      delete copy.priceToman;
      delete copy.cashPriceToman;
      delete copy.chequePriceToman;
      return copy;
    }),
  };
}

function normalizeApiProduct(product: any): CatalogProduct {
  const allowed = canViewPrices();
  // Do not spread the raw API record: internal base prices/rates must not
  // accidentally become part of the browser payload.
  const normalized: CatalogProduct = {
    id: String(product.id ?? product.sku),
    sku: String(product.sku ?? product.id),
    slug: product.slug || String(product.sku ?? product.id),
    name: String(product.name ?? ''),
    description: product.description || null,
    category: product.category || null,
    categoryId: product.categoryId || product.category?.id,
    categoryName: product.categoryName,
    images: Array.isArray(product.images) ? product.images : [],
    stockQuantity: product.stockQuantity ?? null,
    isAvailable: product.isAvailable !== false,
    isFeatured: Boolean(product.isFeatured),
    amazingDiscountPercent: Number(product.amazingDiscountPercent || 0),
    isAmazing: Boolean(product.isAmazing || Number(product.amazingDiscountPercent || 0) > 0),
    brand: product.brand || null,
    model: product.model || null,
    weightGrams: product.weightGrams ?? null,
    attributes: product.attributes && typeof product.attributes === 'object' ? product.attributes : {},
    features: Array.isArray(product.features) ? product.features : [],
    variants: Array.isArray(product.variants) ? product.variants : [],
    pricesVisible: allowed && Boolean(product.pricesVisible),
    priceLoginRequired: !allowed,
    ...(allowed && product.pricesVisible ? {
      cashPriceToman: product.cashPriceToman ?? null,
      chequePriceToman: product.chequePriceToman ?? null,
      ...(Number(product.amazingDiscountPercent || 0) > 0 ? {
        originalCashPriceToman: product.originalCashPriceToman ?? null,
        originalChequePriceToman: product.originalChequePriceToman ?? null,
      } : {}),
    } : {}),
    currency: product.currency,
    priceLevel: product.priceLevel,
  };
  return stripPrices(normalized, allowed && normalized.pricesVisible);
}

async function apiRequest(path: string): Promise<Response> {
  const token = getAccessToken();
  return fetch(getApiUrl(path), {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    cache: 'no-store',
  });
}

function localResponse(query: URLSearchParams): CatalogResponse {
  const search = (query.get('search') || '').trim().toLocaleLowerCase('fa');
  const categorySlug = query.get('categorySlug') || query.get('cat') || query.get('category') || '';
  const category = localCategories.find((item) => item.slug === categorySlug);
  const categoryIds = new Set<string>();
  if (category) {
    const pending = [category.id];
    const visited = new Set<string>();
    while (pending.length) {
      const categoryId = pending.pop()!;
      if (visited.has(categoryId)) continue;
      visited.add(categoryId);
      categoryIds.add(categoryId);
      localCategories.filter((item) => item.parentId === categoryId).forEach((item) => pending.push(item.id));
    }
  } else if (categorySlug) {
    categoryIds.add('__invalid_category__');
  }
  const attribute = query.get('attribute') || '';
  const value = (query.get('value') || '').toLocaleLowerCase('fa');
  const brand = (query.get('brand') || '').toLocaleLowerCase('fa');
  const amazingOnly = query.get('amazing') === 'true';
  let items = localProducts.filter((product) => {
    if (categoryIds.size && !categoryIds.has(product.categoryId || product.category?.id || '')) return false;
    if (amazingOnly && Number(product.amazingDiscountPercent || 0) <= 0) return false;
    if (search) {
      const haystack = [product.sku, product.name, product.description, product.brand, product.model, ...Object.entries(product.attributes).flat()]
        .join(' ').toLocaleLowerCase('fa');
      if (!haystack.includes(search)) return false;
    }
    if (brand && String(product.brand || '').toLocaleLowerCase('fa') !== brand) return false;
    if (attribute) {
      const actual = product.attributes[attribute];
      if (!actual || (value && !actual.toLocaleLowerCase('fa').includes(value))) return false;
    }
    return true;
  });
  const sort = query.get('sort') || 'newest';
  items = [...items].sort((a, b) => {
    if (sort === 'name') return a.name.localeCompare(b.name, 'fa');
    if (sort === 'sku') return a.sku.localeCompare(b.sku, 'fa', { numeric: true });
    if (sort === 'featured') return Number(Boolean(b.isFeatured)) - Number(Boolean(a.isFeatured));
    return (b.sourceRow || 0) - (a.sourceRow || 0);
  });
  const page = Math.max(1, Number(query.get('page')) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.get('limit')) || 24));
  const total = items.length;
  const filterMap = new Map<string, Map<string, number>>();
  for (const product of localProducts) {
    for (const [key, attributeValue] of Object.entries(product.attributes)) {
      if (!filterMap.has(key)) filterMap.set(key, new Map());
      const values = filterMap.get(key)!;
      values.set(attributeValue, (values.get(attributeValue) || 0) + 1);
    }
  }
  const filters = Array.from(filterMap.entries()).map(([key, values]) => ({
    key,
    values: Array.from(values.entries()).map(([filterValue, count]) => ({ value: filterValue, count })),
  }));
  return {
    items: items.slice((page - 1) * limit, page * limit),
    total,
    page,
    limit,
    totalPages: Math.max(1, Math.ceil(total / limit)),
    filters,
    categories: localCategories.map((item) => ({
      ...item,
      productCount: localProducts.filter((product) => descendantCategoryIds(localCategories, item.id).has(product.categoryId || product.category?.id || '')).length,
    })),
    source: 'local',
    warning: 'کاتالوگ از فایل Excel بارگذاری شد؛ برای قیمت‌های سطح همکاری وارد شوید.',
  };
}

export async function fetchCatalog(query: URLSearchParams): Promise<CatalogResponse> {
  const params = new URLSearchParams(query);
  if (!params.has('categorySlug')) {
    const legacyCategory = params.get('cat') || params.get('category');
    if (legacyCategory) params.set('categorySlug', legacyCategory);
  }
  params.delete('cat');
  params.delete('category');
  params.set('limit', params.get('limit') || '24');
  try {
    const response = await apiRequest(`/products/catalog?${params.toString()}`);
    if (!response.ok) throw new Error('Catalog request failed');
    const data = await response.json();
    return {
      ...data,
      items: (data.items || []).map(normalizeApiProduct),
      source: 'api',
    };
  } catch {
    return localResponse(query);
  }
}

/**
 * Fetch every page for server-rendered sections that need the whole catalog
 * (for example, the home page's latest and bestseller selections). The shop
 * page continues to use fetchCatalog so its pagination remains intact.
 */
export async function fetchAllCatalog(query: URLSearchParams): Promise<CatalogResponse> {
  const firstParams = new URLSearchParams(query);
  firstParams.set('limit', '100');
  firstParams.set('page', '1');
  const first = await fetchCatalog(firstParams);
  if (first.totalPages <= 1) return first;

  const remaining = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, index) => {
      const params = new URLSearchParams(firstParams);
      params.set('page', String(index + 2));
      return fetchCatalog(params);
    }),
  );
  return {
    ...first,
    items: [first, ...remaining].flatMap((page) => page.items),
  };
}

async function findDynamicGlassProduct(identifier: string): Promise<CatalogProduct | null> {
  const config = await getSiteConfig();
  let decoded = identifier;
  try { decoded = decodeURIComponent(identifier); } catch { /* keep the raw identifier */ }
  const product = config.glass.models.find((item) =>
    item.slug === decoded || item.sku === decoded || item.id === decoded,
  );
  if (!product) return null;
  // Glass models are editable sample content, not Excel products. They must
  // never acquire an invented price while an administrator edits their text.
  return { ...product, pricesVisible: false, priceLoginRequired: true };
}

export async function fetchProduct(identifier: string): Promise<CatalogProduct | null> {
  const local = findLocalProduct(identifier);
  try {
    const response = await apiRequest(`/products/${encodeURIComponent(identifier)}`);
    if (response.ok) return normalizeApiProduct(await response.json());
    if (response.status === 404) {
      // The API is the source of truth after an import. Do not resurrect an
      // Excel product that was deactivated by FULL_LIST; only editable glass
      // sample content may fall back to the local content store on a 404.
      return findDynamicGlassProduct(identifier);
    }
    throw new Error('Product request failed');
  } catch {
    return (await findDynamicGlassProduct(identifier)) || local || null;
  }
}

export function productHref(product: CatalogProduct, glass = false): string {
  const isGlass = glass || product.categoryId === 'glass' || product.category?.slug === 'glass';
  const base = isGlass ? '/glass' : '/products';
  return `${base}/${encodeURIComponent(product.slug || product.sku)}`;
}
