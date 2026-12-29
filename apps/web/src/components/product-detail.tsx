'use client';

import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import { fetchProduct } from '@/lib/catalog';
import { formatNumber, formatToman } from '@/lib/format';
import { Icon } from './icons';

export function ProductDetail({ initialProduct }: { initialProduct: CatalogProduct }) {
  const [product, setProduct] = useState(initialProduct);
  const [imageIndex, setImageIndex] = useState(0);
  const [variantId, setVariantId] = useState(initialProduct.variants[0]?.id || '');
  const [quantity, setQuantity] = useState(1);
  const [customer, setCustomer] = useState({ fullName: '', shopName: '', phone: '', address: '', notes: '' });
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [reference, setReference] = useState('');

  useEffect(() => {
    let active = true;
    fetchProduct(initialProduct.slug || initialProduct.sku).then((fresh) => {
      if (active && fresh) setProduct(fresh);
    });
    return () => { active = false; };
  }, [initialProduct.slug, initialProduct.sku]);

  useEffect(() => {
    if (!product.variants.some((item) => item.id === variantId)) {
      setVariantId(product.variants[0]?.id || '');
    }
  }, [product.variants, variantId]);

  const variant = useMemo(() => product.variants.find((item) => item.id === variantId) || product.variants[0], [product.variants, variantId]);
  const visiblePrice = product.pricesVisible && (product.cashPriceToman || variant?.cashPriceToman || variant?.priceToman);
  const attributes = Object.entries(product.attributes || {});
  const isGlass = product.categoryId === 'glass' || product.category?.slug === 'glass';

  async function submitOrder(event: FormEvent) {
    event.preventDefault(); setError(''); setMessage(''); setReference('');
    if (!quantity || quantity < 1) { setError('تعداد معتبر وارد کنید.'); return; }
    setSubmitting(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
      const response = await fetch(`${apiBase}/orders/intake`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...customer, items: [{ modelId: product.id, sku: product.sku, name: product.name, variantId: variant?.id || 'standard', variantLabel: variant?.label || variant?.name || 'استاندارد', quantity }] }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ثبت درخواست انجام نشد.');
      setReference(data.reference || data.inquiry?.reference || data.id || 'ثبت شد'); setMessage('درخواست شما برای بررسی و اعلام قیمت ثبت شد.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.'); }
    finally { setSubmitting(false); }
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
          <div className="flex flex-wrap items-center gap-2"><span className="chip">{product.category?.name || product.categoryName || 'لوازم جانبی موبایل'}</span><span className="text-xs text-slate-400" dir="ltr">SKU: {product.sku}</span></div>
          <h1 className="mt-4 text-2xl font-black leading-[1.5] text-ink sm:text-3xl">{product.name}</h1>
          <p className="mt-3 text-sm leading-7 text-muted">{product.description?.split('\n')[0]}</p>
          <div className="mt-5 flex flex-wrap gap-2">{product.features.slice(0, 4).map((feature) => <span key={feature} className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{feature}</span>)}</div>

          {product.variants.length > 0 && <div className="mt-6"><label className="mb-2 block text-sm font-extrabold text-ink">انتخاب مدل / سازگاری</label><div className="flex flex-wrap gap-2">{product.variants.map((item) => <button key={item.id} onClick={() => setVariantId(item.id || '')} className={`rounded-xl border px-4 py-2 text-xs font-bold ${variantId === item.id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-slate-200 bg-white text-slate-600'}`}>{item.label || item.name || item.id}</button>)}</div></div>}

          <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/60 p-5">
            {visiblePrice ? <><p className="text-xs text-muted">قیمت عمده برای حساب تاییدشده</p><p className="mt-2 text-2xl font-black text-brand-700">{formatToman(Number(visiblePrice))}</p></> : <div className="flex items-start gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700"><Icon name="lock" className="h-5 w-5" /></span><div><p className="text-sm font-extrabold text-brand-900">قیمت همکاری را مشاهده کنید</p><p className="mt-1 text-xs leading-6 text-brand-800">برای نمایش قیمت، وارد حساب تاییدشده شوید. قیمت در HTML و داده‌های عمومی صفحه نمایش داده نمی‌شود.</p><Link href="/login" className="mt-3 inline-flex text-xs font-bold text-brand-700">ورود / ثبت‌نام <Icon name="arrow-left" className="mr-1 h-3.5 w-3.5" /></Link></div></div>}
            <div className="mt-5 flex items-end gap-3"><label><span className="mb-1 block text-xs font-bold text-slate-600">تعداد (عدد)</span><input type="number" min={1} max={100000} value={quantity} onChange={(event) => setQuantity(Math.max(1, Number(event.target.value)))} className="input h-11 w-32" /></label><span className="pb-3 text-xs text-muted">تعداد دلخواه قابل ثبت است</span></div>
          </div>

          <form onSubmit={submitOrder} className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-extrabold text-ink">ثبت درخواست سفارش</h2>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {([['fullName', 'نام و نام خانوادگی'], ['shopName', 'نام فروشگاه'], ['phone', 'شماره موبایل'], ['address', 'نشانی']] as const).map(([key, label]) => <label key={key} className={key === 'address' ? 'sm:col-span-2' : ''}><span className="mb-1 block text-xs font-bold text-slate-600">{label}</span><input required={['fullName', 'phone', 'address'].includes(key)} value={customer[key]} onChange={(event) => setCustomer((current) => ({ ...current, [key]: event.target.value }))} className="input h-10 py-0 text-xs" /></label>)}
              <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-600">توضیحات</span><textarea value={customer.notes} onChange={(event) => setCustomer((current) => ({ ...current, notes: event.target.value }))} className="input min-h-20 py-2 text-xs" /></label>
            </div>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
            {message && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message} کد: <span dir="ltr">{reference}</span></p>}
            <button type="submit" disabled={submitting} className="btn-primary mt-4 w-full">{submitting ? 'در حال ثبت…' : 'ثبت درخواست استعلام'}</button>
          </form>
        </div>
      </section>

      <section className="border-y border-slate-200 bg-white py-12"><div className="container-page grid gap-8 lg:grid-cols-[.7fr_1.3fr]"><div><p className="text-xs font-bold text-accent-600">مشخصات فنی</p><h2 className="mt-2 text-2xl font-black text-ink">ویژگی‌های محصول</h2></div><div className="overflow-hidden rounded-2xl border border-slate-200"><dl>{attributes.length ? attributes.map(([key, value]) => <div key={key} className="grid grid-cols-[1fr_1.5fr] gap-4 border-b border-slate-100 px-5 py-4 last:border-0"><dt className="text-xs font-bold text-slate-500">{key}</dt><dd className="text-sm leading-6 text-ink">{value}</dd></div>) : <div className="p-5 text-sm text-muted">مشخصات تکمیلی توسط فروشنده اعلام می‌شود.</div>}</dl></div></div></section>
      <section className="container-page py-12"><div className="rounded-2xl bg-slate-50 p-6"><h2 className="text-lg font-extrabold text-ink">توضیحات کامل</h2><div className="mt-4 whitespace-pre-line text-sm leading-8 text-muted">{product.description}</div>{product.features.length > 0 && <ul className="mt-5 grid gap-2 sm:grid-cols-2">{product.features.map((feature) => <li key={feature} className="flex items-start gap-2 text-sm text-slate-600"><Icon name="check" className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />{feature}</li>)}</ul>}</div></section>
    </main>
  );
}
