import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CatalogBrowser } from '@/components/catalog-browser';
import { fetchCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

interface CategoryPageProps {
  params: { slug: string };
}

async function categoryData(slug: string) {
  return fetchCatalog(new URLSearchParams({ categorySlug: slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const data = await categoryData(params.slug);
  const category = data.categories.find((item) => item.slug === params.slug);
  const name = category?.name || 'دسته محصولات';
  return {
    title: `${name} | فروشگاه عمده همسوکالا`,
    description: category?.description || `خرید عمده ${name} از همسوکالا؛ مشاهده مشخصات، کد کالا و شرایط سفارش.`,
    alternates: { canonical: `/shop/category/${encodeURIComponent(params.slug)}` },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const data = await categoryData(params.slug);
  return <Suspense fallback={<div className="container-page py-20 text-center text-sm text-muted">در حال بارگذاری دسته…</div>}><CatalogBrowser initialData={data} initialCategorySlug={params.slug} /></Suspense>;
}
