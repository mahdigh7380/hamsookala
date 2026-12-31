import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import { formatNumber, formatToman } from '@/lib/format';
import { productHref } from '@/lib/catalog';
import { Icon } from './icons';

export function ProductCard({ product }: { product: CatalogProduct | (CatalogProduct & { href?: string }) }) {
  const href = 'href' in product && product.href ? product.href : productHref(product);
  const name = product.name;
  const image = product.images?.[0] || '/hero-wholesale.jpg';
  return (
    <article className="card card-hover group flex h-full flex-col overflow-hidden">
      <Link href={href} className="relative block aspect-[4/3] overflow-hidden bg-brand-50">
        <img src={image} alt={name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        {product.isFeatured && <span className="absolute right-3 top-3 rounded-full bg-accent-500 px-3 py-1 text-xs font-bold text-white shadow-sm">پیشنهاد همسوکالا</span>}
        {(product.isAmazing || Number(product.amazingDiscountPercent || 0) > 0) && <span className="absolute left-3 top-3 rounded-full bg-rose-600 px-3 py-1 text-xs font-bold text-white shadow-sm">شگفت‌انگیزها · {formatNumber(Number(product.amazingDiscountPercent || 0))}٪</span>}
      </Link>
      <div className="flex flex-1 flex-col p-4">
        <Link href={href} className="text-sm font-extrabold leading-6 text-ink transition hover:text-brand-700">{name}</Link>
        <p className="mt-1 text-xs text-slate-400">کد کالا: <span dir="ltr">{product.sku}</span></p>
        <p className="mt-2 line-clamp-2 min-h-10 text-xs leading-5 text-slate-500">
          {product.description?.split('\n')[0] || 'برای دیدن مشخصات و شرایط سفارش، جزئیات کالا را باز کنید.'}
        </p>
        <div className="mt-auto flex items-end justify-between gap-2 pt-4">
          <div>
            {product.pricesVisible && product.cashPriceToman !== null && product.cashPriceToman !== undefined ? (
              <>
                <p className="text-[11px] text-slate-400">قیمت عمده</p>
                {product.originalCashPriceToman !== null && product.originalCashPriceToman !== undefined && product.originalCashPriceToman > product.cashPriceToman && <p className="mt-1 text-[11px] text-slate-400 line-through">{formatToman(product.originalCashPriceToman)}</p>}
                <p className="mt-1 text-sm font-extrabold text-brand-700">{formatToman(product.cashPriceToman)}</p>
              </>
            ) : (
              <Link href="/login" className="inline-flex items-center gap-1 text-xs font-bold text-brand-700 hover:text-brand-800">
                <Icon name="lock" className="h-3.5 w-3.5" /> ورود برای مشاهده قیمت
              </Link>
            )}
          </div>
          <Link href={href} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white" aria-label={`مشاهده ${name}`}>
            <Icon name="arrow-left" className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
