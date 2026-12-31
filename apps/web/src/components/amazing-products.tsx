'use client';

import { useCallback, useEffect, useState } from 'react';
import { AUTH_CHANGED_EVENT } from '@/lib/auth';
import { fetchCatalog, type CatalogProduct } from '@/lib/catalog';
import { ProductCard } from './product-card';
import { SectionHeading } from './section-heading';
import { Icon } from './icons';

/** A small, API-backed offers section. Server HTML is guest-safe; the browser
 * refreshes it with the current token after login or approval. */
export function AmazingProducts({ initialProducts }: { initialProducts: CatalogProduct[] }) {
  const [products, setProducts] = useState(initialProducts);

  const reload = useCallback(async () => {
    const result = await fetchCatalog(new URLSearchParams({
      amazing: 'true',
      limit: '8',
      sort: 'newest',
    }));
    setProducts((current) => result.source === 'api' || current.length === 0 ? result.items : current);
  }, []);

  useEffect(() => {
    reload().catch(() => undefined);
    const onAuthChanged = () => { reload().catch(() => undefined); };
    window.addEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
    window.addEventListener('storage', onAuthChanged);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, onAuthChanged);
      window.removeEventListener('storage', onAuthChanged);
    };
  }, [reload]);

  return (
    <section className="section container-page" aria-labelledby="amazing-products-title">
      <SectionHeading
        eyebrow="پیشنهادهای انتخاب‌شده توسط همسوکالا"
        title="شگفت‌انگیزها"
        description="کالاهای منتخب با تخفیف ویژه؛ قیمت نهایی برای حساب‌های تاییدشده در همین کارت‌ها نمایش داده می‌شود."
        href="/shop?amazing=true"
        linkLabel="همه پیشنهادهای ویژه"
      />
      <span id="amazing-products-title" className="sr-only">شگفت‌انگیزها</span>
      {products.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-rose-200 bg-rose-50/40 px-6 py-12 text-center">
          <Icon name="sparkles" className="mx-auto mb-3 h-7 w-7 text-rose-400" />
          <p className="text-sm font-bold text-ink">در حال حاضر محصولی با تخفیف شگفت‌انگیز انتخاب نشده است.</p>
          <p className="mt-2 text-xs leading-6 text-muted">مدیر فروش می‌تواند از بخش مدیریت کاتالوگ، درصد تخفیف محصولات را تعیین کند.</p>
        </div>
      )}
    </section>
  );
}
