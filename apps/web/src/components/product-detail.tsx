'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import { fetchProduct } from '@/lib/catalog';
import { cartLinesForProduct, defaultVariantSelections, useCart } from '@/lib/cart';
import { formatNumber, formatToman } from '@/lib/format';
import { Icon } from './icons';
import { VariantQuantitySelector } from './variant-quantity-selector';

export function ProductDetail({ initialProduct }: { initialProduct: CatalogProduct }) {
  const [product, setProduct] = useState(initialProduct);
  const [imageIndex, setImageIndex] = useState(0);
  const [selections, setSelections] = useState<Record<string, number>>(() => defaultVariantSelections(initialProduct));
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const { addItems, count } = useCart();

  useEffect(() => {
    let active = true;
    fetchProduct(initialProduct.slug || initialProduct.sku).then((fresh) => {
      if (active && fresh) setProduct(fresh);
    });
    return () => { active = false; };
  }, [initialProduct.slug, initialProduct.sku]);

  useEffect(() => {
    setSelections(defaultVariantSelections(product));
  }, [product.id]);

  const variant = useMemo(() => {
    const firstSelected = product.variants.find((item, index) => Number(selections[String(item.id || item.label || item.name || `standard-${index}`)]) > 0);
    return firstSelected || product.variants[0];
  }, [product.variants, selections]);
  const variantPrice = variant?.cashPriceToman ?? variant?.priceToman;
  const hasVisiblePrice = product.pricesVisible && (
    (variantPrice !== null && variantPrice !== undefined) ||
    (product.cashPriceToman !== null && product.cashPriceToman !== undefined)
  );
  const visiblePrice = hasVisiblePrice ? variantPrice ?? product.cashPriceToman : null;
  // Variant prices are already discounted by the API. Only use the product's
  // original price when the selected variant has no explicit price of its own.
  const originalVisiblePrice = product.pricesVisible && (variantPrice === null || variantPrice === undefined)
    ? product.originalCashPriceToman
    : null;
  const discountPercent = Number(product.amazingDiscountPercent || 0);
  const attributes = Object.entries(product.attributes || {});
  const isGlass = product.categoryId === 'glass' || product.category?.slug === 'glass' || product.categoryName === 'گلس موبایل';

  function addToCart() {
    const lines = cartLinesForProduct(product, selections, isGlass ? 'glass' : 'catalog');
    if (!lines.length) { setError('برای افزودن به سبد، حداقل یک مدل با تعداد معتبر انتخاب کنید.'); setNotice(''); return; }
    addItems(lines);
    setError('');
    setNotice(`${lines.length} مدل در سبد قرار گرفت. می‌توانید تعداد هر مدل را در سبد ویرایش کنید.`);
  }

  return (
    <main>
      <div className="container-page py-6 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">صفحه اصلی</Link><span className="mx-2">/</span><Link href={isGlass ? '/glass' : '/shop'} className="hover:text-brand-700">{isGlass ? 'گلس موبایل' : 'فروشگاه'}</Link><span className="mx-2">/</span><span className="text-slate-600">{product.name}</span></div>
      <section className="container-page grid items-start gap-8 pb-12 lg:grid-cols-[1.05fr_.95fr]">
        <div>
          <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-card">
            <img src={product.images[imageIndex] || product.images[0] || '/hero-wholesale.jpg'} alt={product.name} className="aspect-square w-full object-cover" />
          </div>
          {product.images.length > 1 && <div className="mt-3 flex gap-3 overflow-x-auto">{product.images.map((image, index) => <button key={image} onClick={() => setImageIndex(index)} className={`h-20 w-20 shrink-0 overflow-hidden rounded-xl border-2 ${imageIndex === index ? 'border-brand-600' : 'border-transparent'}`}><img src={image} alt="" className="h-full w-full object-cover" /></button>)}</div>}
        </div>
        <div>
          <div className="flex flex-wrap items-center gap-2"><span className="chip">{product.category?.name || product.categoryName || 'لوازم جانبی موبایل'}</span>{discountPercent > 0 && <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-rose-700">شگفت‌انگیزها · {discountPercent}٪ تخفیف</span>}<span className="text-xs text-slate-400">کد کالا: <span dir="ltr">{product.sku}</span></span></div>
          <h1 className="mt-4 text-2xl font-black leading-[1.5] text-ink sm:text-3xl">{product.name}</h1>
          <p className="mt-3 text-sm leading-7 text-muted">{product.description?.split('\n')[0]}</p>
          <div className="mt-5 flex flex-wrap gap-2">{product.features.slice(0, 4).map((feature) => <span key={feature} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{feature}</span>)}</div>

          <VariantQuantitySelector product={product} value={selections} onChange={setSelections} multi={isGlass || product.variants.length > 1} />

          <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
            {hasVisiblePrice ? <><p className="text-xs text-muted">قیمت عمده برای حساب تاییدشده</p>{originalVisiblePrice && originalVisiblePrice > Number(visiblePrice) && <p className="mt-1 text-sm text-slate-400 line-through">{formatToman(originalVisiblePrice)}</p>}<p className="mt-2 text-2xl font-black text-brand-700">{formatToman(Number(visiblePrice))}</p></> : <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700"><Icon name="lock" className="h-5 w-5" /></span><div><p className="text-sm font-extrabold text-brand-900">قیمت همکاری را مشاهده کنید</p><p className="mt-1 text-xs leading-6 text-brand-800">برای نمایش قیمت، وارد حساب تاییدشده شوید. قیمت در HTML و داده‌های عمومی صفحه نمایش داده نمی‌شود.</p><Link href="/login" className="mt-3 inline-flex text-xs font-bold text-brand-700">ورود / ثبت‌نام <Icon name="arrow-left" className="mr-1 h-3.5 w-3.5" /></Link></div></div>}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <button onClick={addToCart} className="btn-primary"><Icon name="cart" className="h-4 w-4" /> افزودن انتخاب‌ها به سبد</button>
              <Link href="/cart" className="btn-outline">سبد من ({formatNumber(count)})</Link>
            </div>
            <p className="mt-3 text-xs leading-5 text-muted">تعداد هر مدل جداگانه قابل تنظیم است؛ قیمت نهایی در مرحله ثبت سفارش محاسبه می‌شود.</p>
          </div>
          {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
          {notice && <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-700">{notice} <Link href="/checkout" className="font-bold underline">ادامه سفارش</Link></p>}
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-12"><div className="container-page grid gap-8 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-xs font-bold text-accent-600">مشخصات فنی</p><h2 className="mt-2 text-2xl font-black text-ink">ویژگی‌های محصول</h2></div><div className="overflow-hidden rounded-2xl border border-slate-200"><dl>{attributes.length ? attributes.map(([key, value]) => <div key={key} className="grid grid-cols-[1fr_1.5fr] gap-4 border-b border-slate-100 px-5 py-4 last:border-0"><dt className="text-xs font-bold text-slate-500">{key}</dt><dd className="text-sm leading-6 text-ink">{value}</dd></div>) : <div className="p-5 text-sm text-muted">مشخصات تکمیلی توسط فروشنده اعلام می‌شود.</div>}</dl></div></div></section>
      <section className="container-page py-12"><div className="rounded-2xl bg-slate-50 p-6"><h2 className="text-lg font-extrabold text-ink">توضیحات کامل</h2><div className="mt-4 whitespace-pre-line text-sm leading-8 text-muted">{product.description}</div>{product.features.length > 0 && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{product.features.map((feature) => <li key={feature} className="flex items-start gap-2 text-sm text-slate-600"><Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{feature}</li>)}</ul>}</div></section>
    </main>
  );
}
