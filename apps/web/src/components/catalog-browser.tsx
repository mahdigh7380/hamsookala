'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { fetchCatalog, type CatalogCategory, type CatalogProduct, type CatalogResponse } from '@/lib/catalog';
import { ProductCard } from './product-card';
import { Icon } from './icons';

const PAGE_SIZE = 24;

function queryFromParams(params: URLSearchParams): URLSearchParams {
  const query = new URLSearchParams(params);
  if (!query.has('categorySlug') && query.has('cat')) query.set('categorySlug', query.get('cat')!);
  query.set('limit', String(PAGE_SIZE));
  return query;
}

function withRouteCategory(params: URLSearchParams, categorySlug?: string): URLSearchParams {
  const result = new URLSearchParams(params);
  if (categorySlug && !result.has('categorySlug')) result.set('categorySlug', categorySlug);
  return result;
}

export function CatalogBrowser({ initialData, initialCategorySlug }: { initialData: CatalogResponse; initialCategorySlug?: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const routeCategorySlug = initialCategorySlug || searchParams.get('categorySlug') || searchParams.get('cat') || searchParams.get('category') || '';
  const [data, setData] = useState(initialData);
  const [loading, setLoading] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [selectedVariant, setSelectedVariant] = useState<Record<string, string>>({});
  const [searchValue, setSearchValue] = useState(searchParams.get('search') || '');
  const currentSearch = searchParams.get('search') || '';

  useEffect(() => setSearchValue(currentSearch), [currentSearch]);

  const reload = useCallback(async (params: URLSearchParams, includeRouteCategory = true) => {
    setLoading(true);
    try {
      setData(await fetchCatalog(queryFromParams(withRouteCategory(params, includeRouteCategory ? initialCategorySlug : undefined))));
    } finally {
      setLoading(false);
    }
  }, [initialCategorySlug]);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  useEffect(() => {
    // Server rendering is intentionally guest-only. Refresh with the browser's
    // JWT after hydration so an approved customer sees their server-issued prices.
    reload(new URLSearchParams(searchParams.toString()));
    const authChanged = () => reload(new URLSearchParams(searchParams.toString()));
    window.addEventListener('hamsookala-auth-changed', authChanged);
    window.addEventListener('storage', authChanged);
    return () => {
      window.removeEventListener('hamsookala-auth-changed', authChanged);
      window.removeEventListener('storage', authChanged);
    };
  }, [reload, searchParams]);

  function update(key: string, value: string | null, extra?: Record<string, string | null>) {
    const params = withRouteCategory(new URLSearchParams(searchParams.toString()), initialCategorySlug);
    if (value) params.set(key, value); else params.delete(key);
    if (key === 'categorySlug') {
      params.delete('cat');
      params.delete('category');
    }
    if (extra) {
      for (const [extraKey, extraValue] of Object.entries(extra)) {
        if (extraValue) params.set(extraKey, extraValue); else params.delete(extraKey);
      }
    }
    if (key !== 'page') params.delete('page');

    const currentCategory = key === 'categorySlug'
      ? value || ''
      : params.get('categorySlug') || initialCategorySlug || '';
    const targetParams = new URLSearchParams(params);
    targetParams.delete('categorySlug');
    targetParams.delete('cat');
    targetParams.delete('category');
    const query = targetParams.toString();
    const target = currentCategory
      ? `/shop/category/${encodeURIComponent(currentCategory)}${query ? `?${query}` : ''}`
      : `/shop${query ? `?${query}` : ''}`;
    router.push(target, { scroll: false });
    reload(params, key === 'categorySlug' && !value ? false : true);
  }

  const selectedCategory = data.categories.find((category) => category.slug === routeCategorySlug);
  const activeFilterCount = ['attribute', 'value', 'brand', 'search'].filter((key) => searchParams.get(key)).length;

  return (
    <main>
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page py-8 sm:py-10">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="mb-2 text-xs font-bold text-brand-700">کاتالوگ عمده</p>
              <h1 className="text-2xl font-black text-ink sm:text-3xl">{selectedCategory?.name || 'همه محصولات'}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{selectedCategory?.description || 'محصولات را بر اساس دسته، برند و ویژگی فیلتر کنید. قیمت فقط برای حساب‌های تاییدشده نمایش داده می‌شود.'}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <form
                role="search"
                aria-label="جست‌وجوی کالا در کاتالوگ"
                className="flex min-w-0 flex-1 items-center gap-2"
                onSubmit={(event) => {
                  event.preventDefault();
                  update('search', searchValue.trim() || null);
                }}
              >
                <label htmlFor="catalog-search" className="sr-only">جست‌وجوی کالا</label>
                <input
                  id="catalog-search"
                  type="search"
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="نام کالا، کد کالا یا ویژگی…"
                  className="input h-11 min-w-0 flex-1 sm:w-72"
                />
                <button type="submit" className="btn-primary h-11 shrink-0 !px-4">
                  <Icon name="search" className="h-4 w-4" />
                  جست‌وجو
                </button>
              </form>
              <button onClick={() => setMobileFilters(!mobileFilters)} className="btn-secondary h-11 shrink-0 lg:hidden"><Icon name="filter" className="h-4 w-4" /> فیلتر</button>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-8 sm:py-12">
        <div className="mb-6 flex flex-wrap gap-2" dir="rtl">
          <button onClick={() => update('categorySlug', null)} className={`rounded-full border px-4 py-2 text-xs font-bold transition ${!selectedCategory ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300'}`}>همه دسته‌ها</button>
          {data.categories.map((category) => (
            <button key={category.id} onClick={() => update('categorySlug', category.slug)} title={category.parentId ? 'زیر دسته' : 'دسته اصلی'} className={`rounded-full border px-4 py-2 text-xs font-bold transition ${category.parentId ? 'mr-4 border-dashed' : ''} ${selectedCategory?.id === category.id ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-brand-300'}`}>
              {category.parentId ? '↳ ' : ''}{category.name} <span className="opacity-60">({category.productCount || 0})</span>
            </button>
          ))}
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[260px_1fr]">
          <aside className={`${mobileFilters ? 'block' : 'hidden'} rounded-2xl border border-slate-200 bg-white p-4 lg:sticky lg:top-24 lg:block`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="flex items-center gap-2 text-sm font-extrabold text-ink"><Icon name="filter" className="h-4 w-4" /> فیلتر ویژگی‌ها</h2>
              {activeFilterCount > 0 && <button onClick={() => { router.push('/shop'); reload(new URLSearchParams()); }} className="text-xs font-bold text-brand-700">پاک کردن</button>}
            </div>
            {data.filters.length === 0 ? <p className="text-xs leading-6 text-muted">ویژگی خاصی برای فیلتر موجود نیست.</p> : data.filters.slice(0, 6).map((filter) => (
              <details key={filter.key} className="group border-t border-slate-100 py-3" open={Boolean(searchParams.get('attribute') === filter.key)}>
                <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-bold text-slate-700">{filter.key}<Icon name="chevron-down" className="h-4 w-4 transition group-open:rotate-180" /></summary>
                <div className="mt-3 flex max-h-56 flex-col gap-1 overflow-y-auto pl-1">
                  {filter.values.map((option) => (
                    <button key={option.value} onClick={() => {
                      if (searchParams.get('attribute') === filter.key && searchParams.get('value') === option.value) {
                        const params = new URLSearchParams(searchParams.toString()); params.delete('attribute'); params.delete('value'); router.push(`/shop?${params}`); reload(params);
                      } else update('attribute', filter.key, { value: option.value });
                    }} className={`rounded-lg px-3 py-2 text-right text-xs transition ${searchParams.get('attribute') === filter.key && searchParams.get('value') === option.value ? 'bg-brand-50 font-bold text-brand-700' : 'text-slate-600 hover:bg-slate-50'}`}>
                      <span>{option.value}</span><span className="float-left text-slate-400">({option.count})</span>
                    </button>
                  ))}
                </div>
              </details>
            ))}
            <div className="mt-4 rounded-xl bg-brand-50 p-4 text-xs leading-6 text-brand-900">
              <Icon name="lock" className="mb-2 h-5 w-5" />
              برای مشاهده قیمت همکاری، حساب خود را بسازید و منتظر تایید فروشنده بمانید.
            </div>
          </aside>

          <section aria-busy={loading}>
            <div className="mb-5 flex items-center justify-between gap-3">
              <p className="text-sm text-muted"><strong className="text-ink">{data.total}</strong> محصول{data.warning && <span className="mr-2 text-xs">(منبع: {data.source === 'api' ? 'دیتابیس' : 'فایل Excel'})</span>}</p>
              <select value={searchParams.get('sort') || 'newest'} onChange={(event) => update('sort', event.target.value)} className="input h-10 w-auto py-0 text-xs" aria-label="ترتیب محصولات">
                <option value="newest">جدیدترین</option><option value="name">نام محصول</option><option value="sku">کد محصول</option><option value="featured">پیشنهاد ویژه</option>
              </select>
            </div>
            {loading && <div className="mb-4 h-1 overflow-hidden rounded-full bg-brand-100"><div className="h-full w-1/2 animate-pulse bg-brand-600" /></div>}
            {data.items.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-20 text-center"><Icon name="search" className="mx-auto mb-4 h-8 w-8 text-slate-300" /><h2 className="font-bold text-ink">محصولی با این فیلترها پیدا نشد</h2><button onClick={() => { router.push('/shop'); reload(new URLSearchParams()); }} className="btn-secondary mt-4">حذف همه فیلترها</button></div>
            ) : <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{data.items.map((product: CatalogProduct) => <ProductCard key={product.id} product={product} />)}</div>}
            {data.totalPages > 1 && <nav className="mt-10 flex items-center justify-center gap-2" aria-label="صفحه‌بندی">
              <button disabled={data.page <= 1} onClick={() => update('page', String(data.page - 1))} className="btn-secondary h-10 disabled:opacity-40">قبلی</button>
              <span className="px-4 text-xs font-bold text-slate-600">صفحه {data.page} از {data.totalPages}</span>
              <button disabled={data.page >= data.totalPages} onClick={() => update('page', String(data.page + 1))} className="btn-secondary h-10 disabled:opacity-40">بعدی</button>
            </nav>}
          </section>
        </div>
      </div>
    </main>
  );
}
