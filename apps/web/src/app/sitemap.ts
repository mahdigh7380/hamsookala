import type { MetadataRoute } from 'next';
import {
  getLocalCategories,
  getLocalProducts,
  type CatalogCategory,
  type CatalogProduct,
} from '@/lib/catalog';
import { getSiteConfig } from '@/lib/site-config';
import { getApiBaseUrl } from '@/lib/api-url';

type SitemapRoute = {
  path: string;
  priority: number;
  changeFrequency: 'daily' | 'weekly';
};

async function fetchJson(url: string): Promise<any> {
  const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
  if (!response.ok) throw new Error(`Sitemap catalog request failed: ${response.status}`);
  return response.json();
}

async function getCatalogForSitemap(): Promise<{ products: CatalogProduct[]; categories: CatalogCategory[] }> {
  const local = { products: getLocalProducts(), categories: getLocalCategories() };
  const apiBase = getApiBaseUrl();
  // Node fetch cannot use the browser's relative Next rewrite. In that case,
  // retain the price-free local snapshot until API_INTERNAL_URL is configured.
  if (apiBase.startsWith('/')) return local;
  try {
    const first = await fetchJson(`${apiBase}/products/catalog?limit=100&page=1&sort=sku`);
    const products: CatalogProduct[] = [...(first.items || [])];
    const totalPages = Math.max(1, Number(first.totalPages) || 1);
    if (totalPages > 1) {
      const pages = await Promise.all(
        Array.from({ length: totalPages - 1 }, (_, index) =>
          fetchJson(`${apiBase}/products/catalog?limit=100&page=${index + 2}&sort=sku`),
        ),
      );
      for (const page of pages) products.push(...(page.items || []));
    }
    return {
      products,
      categories: Array.isArray(first.categories) ? first.categories : local.categories,
    };
  } catch {
    return local;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [config, catalog] = await Promise.all([getSiteConfig(), getCatalogForSitemap()]);
  const base = config.seo.siteUrl.replace(/\/$/, '');
  const routes = new Map<string, SitemapRoute>();
  const add = (path: string, priority: number, changeFrequency: 'daily' | 'weekly' = 'weekly') => {
    if (path.startsWith('/') && !routes.has(path)) routes.set(path, { path, priority, changeFrequency });
  };

  add('', 1, 'daily');
  add('/glass', 0.9, 'daily');
  add('/shop', 0.8, 'daily');
  add('/about', 0.6);
  add('/contact', 0.6);
  add('/blog', 0.7);

  for (const category of catalog.categories) {
    if (category.slug) add(`/shop?categorySlug=${encodeURIComponent(category.slug)}`, 0.7);
  }
  for (const product of catalog.products) {
    const slug = product.slug || product.sku;
    if (!slug) continue;
    const categorySlug = product.category?.slug || catalog.categories.find((category) =>
      category.id === product.categoryId || category.slug === product.categoryId,
    )?.slug;
    const isGlass = product.categoryId === 'glass' || categorySlug === 'glass';
    add(`${isGlass ? '/glass' : '/products'}/${encodeURIComponent(slug)}`, 0.6);
  }
  for (const model of config.glass.models) {
    if (model.slug) add(`/glass/${encodeURIComponent(model.slug)}`, 0.7);
  }
  for (const post of config.blog) add(post.href, 0.6);

  const lastModified = new Date();
  return Array.from(routes.values()).map((route) => ({
    url: `${base}${route.path}`,
    lastModified,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
