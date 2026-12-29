'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { CatalogProduct, CatalogVariant } from '@/lib/catalog';
import { useSiteConfig } from '@/lib/use-site-config';
import { Icon } from './icons';
import { formatNumber } from '@/lib/format';

type CartItem = {
  key: string;
  modelId: string;
  sku: string;
  name: string;
  variantId: string;
  variantLabel: string;
  quantity: number;
  custom?: boolean;
};

function variantFor(model: CatalogProduct, id: string): CatalogVariant | undefined {
  return model.variants.find((variant) => variant.id === id) || model.variants[0];
}

export function GlassCatalog() {
  const siteConfig = useSiteConfig();
  const models = siteConfig.glass.models as CatalogProduct[];
  const brands = ['همه', ...Array.from(new Set(models.map((model) => model.attributes['برند'] || model.brand || 'دیگر')))];
  const types = ['همه', ...Array.from(new Set(models.flatMap((model) => model.features || [])))].slice(0, 12);
  const [brand, setBrand] = useState('همه');
  const [type, setType] = useState('همه');
  const [query, setQuery] = useState('');
  const [selectedVariants, setSelectedVariants] = useState<Record<string, string>>({});
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [cart, setCart] = useState<CartItem[]>([]);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [customVariant, setCustomVariant] = useState('شیشه کامل');
  const [customQuantity, setCustomQuantity] = useState(10);
  const [customer, setCustomer] = useState({ fullName: '', shopName: '', phone: '', province: '', city: '', address: '', notes: '' });

  const filteredModels = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('fa');
    return models.filter((model) => {
      const modelBrand = model.attributes['برند'] || model.brand || 'دیگر';
      const haystack = [model.name, model.sku, model.description, model.brand, model.model, model.attributes['مدل'], ...model.features].join(' ').toLocaleLowerCase('fa');
      return (brand === 'همه' || modelBrand === brand) &&
        (type === 'همه' || model.features.includes(type)) &&
        (!normalizedQuery || haystack.includes(normalizedQuery));
    });
  }, [brand, query, type]);

  function addModel(model: CatalogProduct) {
    const variantId = selectedVariants[model.id] || model.variants[0]?.id || 'standard';
    const variant = variantFor(model, variantId);
    const quantity = Math.min(100000, Math.max(1, Math.floor(quantities[model.id] || 1)));
    const label = variant?.label || variant?.name || 'استاندارد';
    const key = `${model.id}:${variantId}`;
    setCart((current) => {
      const existing = current.find((item) => item.key === key);
      if (existing) return current.map((item) => item.key === key ? { ...item, quantity: Math.min(100000, item.quantity + quantity) } : item);
      return [...current, { key, modelId: model.id, sku: model.sku, name: model.name, variantId, variantLabel: label, quantity }];
    });
    setReference(''); setError(''); setNotice(`${model.name} (${formatNumber(quantity)} عدد) به سبد سفارش اضافه شد.`);
  }

  function addCustomModel(event: FormEvent) {
    event.preventDefault();
    if (!customModel.trim()) { setError('نام مدل گوشی را برای سفارش سفارشی وارد کنید.'); return; }
    const quantity = Math.min(100000, Math.max(1, Math.floor(customQuantity || 1)));
    setCart((current) => [...current, { key: `custom:${Date.now()}`, modelId: `custom:${Date.now()}`, sku: 'CUSTOM', name: `گلس موبایل ${customModel.trim()}`, variantId: 'custom', variantLabel: customVariant, quantity, custom: true }]);
    setCustomModel(''); setReference(''); setError(''); setNotice('مدل سفارشی اضافه شد؛ قیمت پس از استعلام اعلام می‌شود.');
  }

  function updateCart(key: string, quantity: number) {
    setCart((current) => current.map((item) => item.key === key ? { ...item, quantity: Math.min(100000, Math.max(1, quantity)) } : item));
  }

  async function submitOrder(event: FormEvent) {
    event.preventDefault();
    if (submitting) return;
    setError(''); setNotice('');
    if (!cart.length) { setError('برای ثبت سفارش، ابتدا یک مدل یا مدل سفارشی اضافه کنید.'); return; }
    setSubmitting(true);
    try {
      const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
      const response = await fetch(`${apiBase}/orders/intake`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...customer,
          items: cart.map((item) => ({ modelId: item.modelId, sku: item.sku, name: item.name, variantId: item.variantId, variantLabel: item.variantLabel, quantity: item.quantity })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ثبت سفارش انجام نشد.');
      setReference(data.reference || data.inquiry?.reference || data.id || 'ثبت شد');
      setCart([]);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.');
    } finally { setSubmitting(false); }
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
        <div className="min-w-0">
          <section className="card p-4 sm:p-5" aria-label="جستجو و فیلتر گلس">
            <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
              <label className="relative block"><span className="sr-only">جستجوی مدل گلس</span><Icon name="search" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="input !pr-12" placeholder="جستجو بر اساس مدل گوشی، برند یا SKU…" /></label>
              <select value={brand} onChange={(event) => setBrand(event.target.value)} className="input" aria-label="فیلتر برند">{brands.map((item) => <option key={item} value={item}>{item === 'همه' ? 'همه برندها' : item}</option>)}</select>
              <select value={type} onChange={(event) => setType(event.target.value)} className="input" aria-label="فیلتر نوع گلس">{types.map((item) => <option key={item} value={item}>{item === 'همه' ? 'همه ویژگی‌ها' : item}</option>)}</select>
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted">نمایش <strong className="text-brand-700">{formatNumber(filteredModels.length)}</strong> مدل از {formatNumber(models.length)} مدل</p>{(brand !== 'همه' || type !== 'همه' || query) && <button onClick={() => { setBrand('همه'); setType('همه'); setQuery(''); }} className="text-xs font-bold text-brand-700">پاک کردن فیلترها</button>}</div>
          </section>

          <details className="card mt-4 overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 p-4 text-sm font-extrabold text-ink sm:p-5"><span className="flex items-center gap-2"><Icon name="plus" className="h-5 w-5 text-brand-600" /> مدل موردنظرتان در لیست نیست؟ سفارش سفارشی ثبت کنید</span><Icon name="chevron-down" className="h-4 w-4 text-slate-400" /></summary>
            <form onSubmit={addCustomModel} className="grid gap-3 border-t border-slate-100 bg-brand-50/40 p-4 sm:grid-cols-[1fr_150px_110px_auto] sm:p-5">
              <input value={customModel} onChange={(event) => setCustomModel(event.target.value)} className="input" placeholder="برند و مدل گوشی (مثلاً سامسونگ A55)" aria-label="مدل سفارشی" />
              <select value={customVariant} onChange={(event) => setCustomVariant(event.target.value)} className="input" aria-label="نوع گلس سفارشی">{['شیشه کامل', 'مات', 'پرایوی', 'ضدضربه', 'طبق استعلام'].map((item) => <option key={item}>{item}</option>)}</select>
              <input type="number" min={1} max={100000} value={customQuantity} onChange={(event) => setCustomQuantity(Number(event.target.value))} className="input" aria-label="تعداد سفارشی" />
              <button type="submit" className="btn-primary whitespace-nowrap">افزودن به سبد</button>
            </form>
          </details>

          <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filteredModels.map((model) => {
              const variantId = selectedVariants[model.id] || model.variants[0]?.id || 'standard';
              const variant = variantFor(model, variantId);
              return <article key={model.id} id={model.slug} className="card card-hover flex scroll-mt-28 flex-col overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden bg-brand-50"><img src={model.images[0] || '/glass-hero.jpg'} alt={model.name} className="h-full w-full object-cover" loading="lazy" /></div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2"><h2 className="text-sm font-extrabold leading-6 text-ink">{model.name}</h2><span className="shrink-0 rounded-full bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">{model.attributes['برند'] || model.brand || 'همسوکالا'}</span></div>
                  <p className="mt-1 text-xs text-slate-400" dir="ltr">{model.sku}</p>
                  <Link href={`/glass/${encodeURIComponent(model.slug)}`} className="mt-2 text-xs font-bold text-brand-700 hover:text-brand-900">مشخصات، گالری و سفارش این مدل</Link>
                  {model.variants.length > 0 && <select value={variantId} onChange={(event) => setSelectedVariants((current) => ({ ...current, [model.id]: event.target.value }))} className="input mt-3 h-10 py-0 text-xs" aria-label={`نوع ${model.name}`}>{model.variants.map((item) => <option key={item.id} value={item.id}>{item.label || item.name || item.id}</option>)}</select>}
                  <div className="mt-3 flex gap-2"><input type="number" min={1} max={100000} value={quantities[model.id] || 1} onChange={(event) => setQuantities((current) => ({ ...current, [model.id]: Number(event.target.value) }))} className="input h-10 w-24 py-0" aria-label={`تعداد ${model.name}`} /><button onClick={() => addModel(model)} className="btn-primary h-10 flex-1 py-0 text-xs">افزودن به سبد</button></div>
                  <p className="mt-3 text-xs leading-5 text-muted">وضعیت: {variant?.stockQuantity === 0 ? 'ناموجود' : 'قابل سفارش'} · قیمت پس از ورود و تایید حساب</p>
                </div>
              </article>;
            })}
          </div>
          {filteredModels.length === 0 && <div className="card mt-6 py-16 text-center text-sm text-muted">مدلی با این فیلترها پیدا نشد.</div>}
        </div>

        <aside id="order" className="card scroll-mt-28 lg:sticky lg:top-24" aria-label="سبد و اطلاعات سفارش">
          <div className="border-b border-slate-100 p-5"><h2 className="flex items-center gap-2 text-base font-extrabold text-ink"><Icon name="cart" className="h-5 w-5 text-brand-600" /> سبد سفارش</h2><p className="mt-2 text-xs leading-5 text-muted">تعداد هر مدل را آزادانه تعیین کنید؛ حداقل تعداد ثابت ندارید.</p></div>
          <div className="max-h-72 overflow-y-auto p-4">
            {cart.length === 0 ? <p className="py-8 text-center text-xs text-slate-400">سبد سفارش خالی است.</p> : cart.map((item) => <div key={item.key} className="mb-3 rounded-xl bg-slate-50 p-3"><div className="flex items-start justify-between gap-2"><p className="text-xs font-bold leading-5 text-ink">{item.name}</p><button onClick={() => setCart((current) => current.filter((cartItem) => cartItem.key !== item.key))} className="text-xs text-red-500" aria-label="حذف از سبد">حذف</button></div><p className="mt-1 text-[11px] text-slate-400">{item.variantLabel}</p><div className="mt-2 flex items-center justify-between"><input type="number" min={1} max={100000} value={item.quantity} onChange={(event) => updateCart(item.key, Number(event.target.value))} className="input h-8 w-24 py-0 text-xs" /><span className="text-xs text-muted">{formatNumber(item.quantity)} عدد</span></div></div>)}
          </div>
          <form onSubmit={submitOrder} className="border-t border-slate-100 p-4">
            <div className="grid grid-cols-2 gap-2">
              {([['fullName', 'نام و نام خانوادگی'], ['shopName', 'نام فروشگاه'], ['phone', 'شماره موبایل'], ['province', 'استان'], ['city', 'شهر'], ['address', 'نشانی']] as const).map(([key, label]) => <label key={key} className={key === 'address' ? 'col-span-2' : ''}><span className="mb-1 block text-[11px] font-bold text-slate-600">{label}</span><input required={['fullName', 'phone', 'address'].includes(key)} value={customer[key]} onChange={(event) => setCustomer((current) => ({ ...current, [key]: event.target.value }))} className="input h-10 py-0 text-xs" /></label>)}
              <label className="col-span-2"><span className="mb-1 block text-[11px] font-bold text-slate-600">توضیحات</span><textarea value={customer.notes} onChange={(event) => setCustomer((current) => ({ ...current, notes: event.target.value }))} className="input min-h-20 py-2 text-xs" /></label>
            </div>
            {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-xs leading-5 text-red-700">{error}</p>}
            {notice && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs leading-5 text-emerald-700">{notice}</p>}
            {reference && <p role="status" className="mt-3 rounded-lg bg-emerald-50 p-3 text-xs font-bold text-emerald-700">درخواست ثبت شد. کد پیگیری: <span dir="ltr">{reference}</span></p>}
            <button type="submit" disabled={submitting || !cart.length} className="btn-primary mt-4 w-full disabled:opacity-50">{submitting ? 'در حال ثبت…' : 'ثبت درخواست استعلام'}</button>
            <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">پس از بررسی، قیمت و موجودی توسط تیم فروش اعلام می‌شود.</p>
          </form>
        </aside>
      </div>
    </div>
  );
}
