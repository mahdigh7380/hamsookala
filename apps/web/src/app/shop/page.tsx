import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CatalogBrowser } from '@/components/catalog-browser';
import { fetchCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'فروشگاه عمده لوازم جانبی موبایل',
  description: 'کاتالوگ Excel همسوکالا برای خرید عمده کابل، شارژر، تبدیل، هدفون، پاوربانک و لوازم جانبی موبایل با قیمت برای مشتریان تاییدشده.',
  alternates: { canonical: '/shop' },
};

interface ShopPageProps {
  searchParams: Record<string, string | string[] | undefined>;
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? value[0] || '' : value || '';
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(searchParams)) {
    const normalized = first(value);
    if (!normalized) continue;
    // Accept old bookmarks as well as the canonical categorySlug filter.
    params.set(key === 'cat' || key === 'category' ? 'categorySlug' : key, normalized);
  }
  const data = await fetchCatalog(params);
  return <Suspense fallback={<div className="container-page py-20 text-center text-sm text-muted">در حال بارگذاری کاتالوگ…</div>}><CatalogBrowser initialData={data} /></Suspense>;
}
