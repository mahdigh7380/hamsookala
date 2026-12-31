'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import type { CatalogProduct } from '@/lib/catalog';
import { useSiteConfig } from '@/lib/use-site-config';
import { cartLinesForProduct, defaultVariantSelections, useCart } from '@/lib/cart';
import { Icon } from './icons';
import { formatNumber } from '@/lib/format';
import { VariantQuantitySelector } from './variant-quantity-selector';
import { CartSummary } from './cart-summary';

export function GlassCatalog() {
  const siteConfig = useSiteConfig();
  const models = siteConfig.glass.models as CatalogProduct[];
  const { addItems, count } = useCart();
  const brands = ['همه', ...Array.from(new Set(models.map((model) => model.attributes['برند'] || model.brand || 'دیگر')))];
  const types = ['همه', ...Array.from(new Set(models.flatMap((model) => [
    ...(model.attributes['نوع گلس'] || '').split(/[،,]/),
    ...(model.features || []),
  ].map((item) => item.trim()).filter(Boolean))))].slice(0, 16);
  const [brand, setBrand] = useState('همه');
  const [type, setType] = useState('همه');
  const [query, setQuery] = useState('');
  const [selections, setSelections] = useState<Record<string, Record<string, number>>>({});
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [customModel, setCustomModel] = useState('');
  const [customVariant, setCustomVariant] = useState('شیشه کامل');
  const [customQuantity, setCustomQuantity] = useState(10);

  const filteredModels = useMemo(() => {
    const normalizedQuery = query.trim().toLocaleLowerCase('fa');
    return models.filter((model) => {
      const modelBrand = model.attributes['برند'] || model.brand || 'دیگر';
      const haystack = [model.name, model.sku, model.description, model.brand, model.model, model.attributes['مدل'], model.attributes['نوع گلس'], ...model.features].join(' ').toLocaleLowerCase('fa');
      const modelTypes = (model.attributes['نوع گلس'] || '').split(/[،,]/).map((item) => item.trim());
      return (brand === 'همه' || modelBrand === brand) &&
        (type === 'همه' || modelTypes.includes(type) || model.features.includes(type)) &&
        (!normalizedQuery || haystack.includes(normalizedQuery));
    });
  }, [brand, query, type, models]);

  function selectionsFor(model: CatalogProduct) {
    return selections[model.id] || defaultVariantSelections(model, false);
  }

  function addModel(model: CatalogProduct) {
    const lines = cartLinesForProduct(model, selectionsFor(model), 'glass');
    if (!lines.length) { setError('برای افزودن، حداقل یک مدل با تعداد معتبر انتخاب کنید.'); return; }
    addItems(lines);
    setError(''); setNotice(`${model.name}: ${lines.length} مدل با تعداد دلخواه به سبد اضافه شد.`);
  }

  function addCustomModel(event: FormEvent) {
    event.preventDefault();
    if (!customModel.trim()) { setError('نام مدل گوشی را برای سفارش سفارشی وارد کنید.'); return; }
    const quantity = Math.min(100000, Math.max(1, Math.floor(customQuantity || 1)));
    const id = `custom:${Date.now()}`;
    addItems([{ key: id, productId: id, sku: 'CUSTOM', name: `گلس موبایل ${customModel.trim()}`, slug: id, variantId: 'custom', variantLabel: customVariant, quantity, kind: 'custom' }]);
    setCustomModel(''); setError(''); setNotice('مدل سفارشی اضافه شد؛ قیمت پس از استعلام اعلام می‌شود.');
  }

  return (
    <div className="container-page py-8 sm:py-12">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-bold text-brand-700">سفارش آسان گلس</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">نوع گلس و مدل گوشی را انتخاب کنید</h1><p className="mt-2 max-w-2xl text-sm leading-7 text-muted">می‌توانید چند مدل سازگار را هم‌زمان انتخاب کرده و برای هرکدام تعداد جداگانه تعیین کنید.</p></div>
        <Link href="/cart" className="btn-outline"><Icon name="cart" className="h-4 w-4" /> سبد من ({formatNumber(count)})</Link>
      </div>
      {notice && <p role="status" className="mb-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-700">{notice} <Link href="/cart" className="font-bold underline">مشاهده سبد</Link></p>}
      {error && <p role="alert" className="mb-4 rounded-xl bg-red-50 p-3 text-xs text-red-700">{error}</p>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          <section className="card p-4 sm:p-5" aria-label="جستجو و فیلتر گلس">
            <div className="grid gap-3 md:grid-cols-[1fr_180px_180px]">
              <label className="relative block"><span className="sr-only">جستجوی مدل گلس</span><Icon name="search" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className="input !pr-12" placeholder="جستجو بر اساس نوع، مدل گوشی، برند یا کد کالا…" /></label>
              <select value={brand} onChange={(event) => setBrand(event.target.value)} className="input" aria-label="فیلتر برند">{brands.map((item) => <option key={item} value={item}>{item === 'همه' ? 'همه برندها' : item}</option>)}</select>
              <select value={type} onChange={(event) => setType(event.target.value)} className="input" aria-label="فیلتر نوع گلس">{types.map((item) => <option key={item} value={item}>{item === 'همه' ? 'همه انواع' : item}</option>)}</select>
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

          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {filteredModels.map((model) => {
              const currentSelections = selectionsFor(model);
              return <article key={model.id} id={model.slug} className="card card-hover flex scroll-mt-28 flex-col overflow-hidden">
                <div className="aspect-[4/3] overflow-hidden bg-brand-50"><img src={model.images[0] || '/glass-hero.jpg'} alt={model.name} className="h-full w-full object-cover" loading="lazy" /></div>
                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2"><h2 className="text-sm font-extrabold leading-6 text-ink">{model.name}</h2><span className="shrink-0 rounded-full bg-brand-50 px-2 py-1 text-[10px] font-bold text-brand-700">{model.attributes['برند'] || model.brand || 'همسوکالا'}</span></div>
                  <p className="mt-1 text-xs text-slate-400">کد کالا: <span dir="ltr">{model.sku}</span></p>
                  <Link href={`/glass/${encodeURIComponent(model.slug)}`} className="mt-2 text-xs font-bold text-brand-700 hover:text-brand-900">مشخصات و گالری این مدل</Link>
                  <VariantQuantitySelector product={model} value={currentSelections} onChange={(value) => setSelections((current) => ({ ...current, [model.id]: value }))} compact />
                  <button onClick={() => addModel(model)} className="btn-primary mt-4 w-full">افزودن انتخاب‌ها به سبد</button>
                </div>
              </article>;
            })}
          </div>
          {filteredModels.length === 0 && <div className="card mt-6 py-16 text-center text-sm text-muted">مدلی با این فیلترها پیدا نشد.</div>}
        </div>
        <aside className="card scroll-mt-28 lg:sticky lg:top-24" aria-label="سبد و اطلاعات سفارش"><CartSummary compact /></aside>
      </div>
    </div>
  );
}
