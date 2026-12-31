'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { CategoryManager } from '@/components/category-manager';

const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

type Product = {
  id: string; sku: string; name: string; categoryId?: string | null; aedBasePrice?: string;
  stockQuantity?: number | null; isActive?: boolean; amazingDiscountPercent?: number; attributes?: Record<string, string>;
  features?: string[]; images?: Array<{ url: string }>;
};
type PreviewRow = {
  rowNumber: number; sku: string; name: string; categoryName?: string | null;
  aedBasePrice?: string; cashPriceToman?: string | null; chequePriceToman?: string | null;
  images?: string[];
};
type Batch = { id: string; status: string; addedCount: number; updatedCount: number; disabledCount: number; errorCount: number; errors?: Array<{ rowNumber: number; message: string }>; previewData?: PreviewRow[]; categories?: Array<{ name: string; sortOrder: number }> };

export default function AdminCatalogPage() {
  const [token, setToken] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [selected, setSelected] = useState<Product | null>(null);
  const [draft, setDraft] = useState<any>(null);
  const [file, setFile] = useState<File | null>(null);
  const [mode, setMode] = useState('PARTIAL');
  const [batch, setBatch] = useState<Batch | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const headers = () => ({ Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' });

  useEffect(() => {
    const stored = localStorage.getItem('hamsookala_access_token') || '';
    setToken(stored);
    if (!stored) { setChecking(false); return; }
    fetch(`${apiBase}/auth/me`, { headers: { Authorization: `Bearer ${stored}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('invalid');
        const user = await response.json();
        if (!['ADMIN', 'SUPER_ADMIN'].includes(user.role)) throw new Error('forbidden');
        setAllowed(true);
      })
      .catch(() => setError('دسترسی مدیریت لازم است.'))
      .finally(() => setChecking(false));
  }, []);

  useEffect(() => {
    if (!allowed || !token) return;
    Promise.all([
      fetch(`${apiBase}/products/admin`, { headers: headers() }).then((r) => r.ok ? r.json() : []),
      fetch(`${apiBase}/categories`, { headers: headers() }).then((r) => r.ok ? r.json() : []),
    ]).then(([productData, categoryData]) => { setProducts(productData); setCategories(categoryData); }).catch(() => setError('دریافت فهرست کاتالوگ انجام نشد.'));
  }, [allowed, token]);

  function edit(product: Product) {
    setSelected(product);
    setDraft({
      ...product,
      categoryId: product.categoryId || '',
      attributesJson: JSON.stringify(product.attributes || {}, null, 2),
      featuresJson: JSON.stringify(product.features || [], null, 2),
      imagesText: (product.images || []).map((image) => image.url).join('\n'),
    });
    setMessage(''); setError('');
  }

  function createNew() {
    setSelected(null);
    setDraft({ sku: '', name: '', categoryId: '', aedBasePrice: '', stockQuantity: null, isActive: true, amazingDiscountPercent: 0, attributesJson: '{}', featuresJson: '[]', imagesText: '' });
    setMessage(''); setError('');
  }

  async function saveProduct(event: FormEvent) {
    event.preventDefault(); if (!draft) return;
    setBusy(true); setError(''); setMessage('');
    try {
      let attributes; let features;
      try { attributes = JSON.parse(draft.attributesJson || '{}'); features = JSON.parse(draft.featuresJson || '[]'); }
      catch { throw new Error('ویژگی‌ها و امکانات باید JSON معتبر باشند.'); }
      const payload = {
        ...(selected ? {} : { sku: draft.sku }),
        name: draft.name, categoryId: draft.categoryId || null, aedBasePrice: draft.aedBasePrice,
        stockQuantity: draft.stockQuantity === '' || draft.stockQuantity === null ? null : Number(draft.stockQuantity),
        isActive: Boolean(draft.isActive),
        amazingDiscountPercent: Number(draft.amazingDiscountPercent || 0),
        attributes, features,
        images: draft.imagesText.split('\n').map((line: string) => line.trim()).filter(Boolean),
      };
      const response = await fetch(selected ? `${apiBase}/products/${selected.id}` : `${apiBase}/products`, { method: selected ? 'PATCH' : 'POST', headers: headers(), body: JSON.stringify(payload) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ویرایش انجام نشد.');
      setMessage('محصول ذخیره شد.'); setSelected(null); setDraft(null);
      if (selected) setProducts((current) => current.map((item) => item.id === selected.id ? { ...item, ...data } : item));
      else setProducts((current) => [data, ...current]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در ذخیره'); }
    finally { setBusy(false); }
  }

  async function uploadExcel(event: FormEvent) {
    event.preventDefault(); if (!file) { setError('فایل Excel را انتخاب کنید.'); return; }
    setBusy(true); setError(''); setMessage(''); setBatch(null);
    try {
      const body = new FormData(); body.append('file', file); body.append('mode', mode);
      const response = await fetch(`${apiBase}/admin/catalog-import/upload`, { method: 'POST', headers: { Authorization: `Bearer ${token}` }, body });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'آپلود انجام نشد.');
      setBatch(data); setMessage('پیش‌نمایش آماده است؛ قبل از اعمال تغییرات خطاها را بررسی کنید.');
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در آپلود'); }
    finally { setBusy(false); }
  }

  async function commit() {
    if (!batch) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${apiBase}/admin/catalog-import/${batch.id}/commit`, { method: 'POST', headers: headers() });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'اعمال تغییرات انجام نشد.');
      setMessage('تغییرات Excel با موفقیت اعمال شد.'); setBatch(null); setFile(null);
      const [productResponse, categoryResponse] = await Promise.all([
        fetch(`${apiBase}/products/admin`, { headers: headers() }),
        fetch(`${apiBase}/categories`, { headers: headers() }),
      ]);
      if (productResponse.ok) setProducts(await productResponse.json());
      if (categoryResponse.ok) setCategories(await categoryResponse.json());
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در اعمال'); }
    finally { setBusy(false); }
  }

  if (checking) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">در حال بررسی دسترسی…</main>;
  if (!allowed) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود مدیر</h1><p className="mt-3 text-sm leading-7 text-muted">برای ویرایش کاتالوگ باید با حساب ADMIN یا SUPER_ADMIN وارد شوید.</p>{error && <p className="mt-4 text-sm text-red-600">{error}</p>}<Link href="/login" className="btn-primary mt-6">ورود به حساب</Link><Link href="/admin" className="btn-outline mt-3">ورود مخصوص مدیر</Link></div></main>;

  return <main className="min-h-screen bg-slate-50" dir="rtl">
    <header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-5"><div><h1 className="text-xl font-black text-ink">مدیریت کاتالوگ همسوکالا</h1><p className="mt-1 text-xs text-muted">محصولات، ویژگی‌ها، دسته‌ها و ایمپورت Excel</p></div><div className="flex gap-2"><Link href="/admin/content" className="btn-outline !py-2 text-xs">ویرایش محتوای سایت</Link><Link href="/admin" className="btn-outline !py-2 text-xs">داشبورد مدیریت</Link></div></div></header>
    <div className="mx-auto max-w-7xl space-y-8 px-6 py-8">
      {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

      <section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-lg font-extrabold text-ink">ایمپورت فایل Excel</h2><p className="mt-2 text-xs leading-6 text-muted">فایل price_list.xlsx را آپلود کنید. ابتدا پیش‌نمایش می‌گیرد و با تایید شما در تراکنش اتمیک اعمال می‌شود.</p></div><Link href="/admin/catalog" className="text-xs text-slate-400">فایل نمونه: price_list.xlsx در ریشه پروژه</Link></div>
        <form onSubmit={uploadExcel} className="mt-5 grid gap-3 md:grid-cols-[1fr_180px_auto]"><input type="file" accept=".xlsx,.xls" onChange={(event) => setFile(event.target.files?.[0] || null)} className="input" /><select value={mode} onChange={(event) => setMode(event.target.value)} className="input"><option value="PARTIAL">افزودن/به‌روزرسانی ردیف‌های فایل</option><option value="FULL_LIST">هماهنگ‌سازی لوازم جانبی (گلس حفظ می‌شود)</option></select><button disabled={busy} className="btn-primary">{busy ? 'در حال پردازش…' : 'ساخت پیش‌نمایش'}</button></form>
        {batch && <div className="mt-5 rounded-xl border border-brand-100 bg-brand-50 p-5">
          <div className="flex flex-wrap gap-5 text-sm">
            <span>جدید: <strong>{batch.addedCount}</strong></span>
            <span>به‌روزرسانی: <strong>{batch.updatedCount}</strong></span>
            <span>غیرفعال‌سازی: <strong>{batch.disabledCount}</strong></span>
            <span>خطا: <strong className={batch.errorCount ? 'text-red-600' : ''}>{batch.errorCount}</strong></span>
          </div>
          {batch.categories && batch.categories.length > 0 && <div className="mt-4"><p className="text-xs font-bold text-slate-600">دسته‌های شناسایی‌شده ({batch.categories.length}):</p><div className="mt-2 flex flex-wrap gap-2">{batch.categories.map((category) => <span key={category.name} className="rounded-full bg-white px-3 py-1 text-[11px] text-brand-700">{category.name} · {batch.previewData?.filter((item) => item.categoryName === category.name).length || 0} محصول</span>)}</div></div>}
          {batch.errors && batch.errors.length > 0 && <><p className="mt-3 text-xs font-bold text-red-700">اعمال تغییرات تا رفع خطاها متوقف است.</p><ul className="mt-3 max-h-48 overflow-auto text-xs text-red-700">{batch.errors.map((item, index) => <li key={index}>ردیف {item.rowNumber}: {item.message}</li>)}</ul></>}
          {batch.previewData && batch.previewData.length > 0 && <div className="mt-5">
            <h3 className="text-sm font-extrabold text-ink">پیش‌نمایش ردیف‌های قابل اعمال</h3>
            <p className="mt-1 text-xs text-muted">تمام {batch.previewData.length} ردیف معتبر در این پیش‌نمایش نمایش داده می‌شود.</p>
            <div className="mt-3 max-h-80 overflow-auto rounded-xl border border-brand-100 bg-white">
              <table className="w-full text-right text-xs">
                <thead className="sticky top-0 bg-slate-50 text-slate-500"><tr><th className="p-3">ردیف</th><th className="p-3">کد کالا</th><th className="p-3">نام</th><th className="p-3">دسته</th><th className="p-3">پایه درهم</th><th className="p-3">نقدی / چکی</th><th className="p-3">تصاویر</th></tr></thead>
                <tbody>{batch.previewData.map((item) => <tr key={`${item.rowNumber}-${item.sku}`} className="border-t border-slate-100"><td className="p-3 text-slate-400">{item.rowNumber}</td><td className="p-3 font-bold" dir="ltr">{item.sku}</td><td className="p-3 text-ink">{item.name}</td><td className="p-3 text-muted">{item.categoryName || '—'}</td><td className="p-3" dir="ltr">{item.aedBasePrice || '—'}</td><td className="p-3 text-muted">{item.cashPriceToman || '—'} / {item.chequePriceToman || '—'}</td><td className="p-3 text-muted">{item.images?.length || 0}</td></tr>)}</tbody>
              </table>
            </div>
          </div>}
          <button onClick={commit} disabled={busy || batch.status !== 'PREVIEW' || batch.errorCount > 0 || !batch.previewData?.length} className="btn-primary mt-4 disabled:opacity-50">تایید و اعمال تغییرات</button>
        </div>}
      </section>

      <section className="rounded-2xl border border-brand-100 bg-brand-50/50 p-6"><h2 className="text-lg font-extrabold text-ink">راهنمای آپلود انواع گلس، جنس و برند</h2><ol className="mt-3 list-decimal space-y-2 pr-5 text-xs leading-6 text-slate-600"><li>فایل <strong>price_list.xlsx</strong> مخصوص لوازم جانبی را در همین بخش آپلود کنید و پس از بررسی ۱۳ دسته و ردیف‌ها، تغییرات را تأیید کنید.</li><li>برای گلس، از <Link href="/admin/content" className="font-bold text-brand-700 underline">ویرایش محتوای سایت</Link> بخش <code dir="ltr">glass.models</code> استفاده کنید. هر مدل نام، کد کالا، برند، نوع/جنس، تصاویر و آرایه‌ای از تنوع‌ها با <code dir="ltr">id</code> و <code dir="ltr">label</code> دارد.</li><li>برای چند مدل سازگار، تنوع‌های همان مدل را با labelهای مدل گوشی کامل کنید؛ رابط کاربری اجازه انتخاب چندگانه و تعداد جداگانه می‌دهد. قیمت گلس را در این JSON قرار ندهید.</li><li>پس از ذخیره، صفحه گلس را بازبینی کنید. برند و نوع از attributes و features خوانده می‌شوند.</li></ol></section>

      <CategoryManager token={token} onChanged={() => {
        fetch(`${apiBase}/categories`, { headers: headers() }).then((response) => response.ok ? response.json() : []).then(setCategories);
      }} />

      <section className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between"><div><h2 className="text-lg font-extrabold text-ink">محصولات ({products.length})</h2><p className="mt-1 text-xs text-muted">برای ویرایش دستی، ردیف محصول را انتخاب کنید.</p></div><div className="flex items-center gap-3"><span className="text-xs text-slate-400">قیمت‌ها فقط در این پنل مدیریتی قابل مشاهده‌اند</span><button onClick={createNew} className="btn-primary !py-2 text-xs">افزودن محصول</button></div></div>
        <div className="mt-5 max-h-[520px] overflow-auto rounded-xl border border-slate-100"><table className="w-full text-right text-xs"><thead className="sticky top-0 bg-slate-50 text-slate-500"><tr><th className="p-3">کد کالا</th><th className="p-3">نام محصول</th><th className="p-3">دسته</th><th className="p-3">وضعیت</th><th className="p-3"></th></tr></thead><tbody>{products.map((product) => <tr key={product.id} className="border-t border-slate-100"><td className="p-3" dir="ltr">{product.sku}</td><td className="p-3 font-bold text-ink">{product.name}</td><td className="p-3 text-muted">{categories.find((category) => category.id === product.categoryId)?.name || '—'}</td><td className="p-3">{product.isActive ? <span className="text-emerald-600">فعال</span> : <span className="text-slate-400">غیرفعال</span>}</td><td className="p-3"><button onClick={() => edit(product)} className="font-bold text-brand-700">ویرایش</button></td></tr>)}</tbody></table></div>
      </section>

      {draft && <section className="rounded-2xl border border-brand-200 bg-white p-6"><div className="flex items-center justify-between"><h2 className="text-lg font-extrabold text-ink">{selected ? `ویرایش ${selected.name}` : 'افزودن محصول جدید'}</h2><button onClick={() => { setDraft(null); setSelected(null); }} className="text-sm text-slate-400">بستن</button></div><form onSubmit={saveProduct} className="mt-5 grid gap-4 md:grid-cols-2">
        {!selected && <label className="text-xs font-bold text-slate-600">کد کالا<input required dir="ltr" value={draft.sku || ''} onChange={(event) => setDraft({ ...draft, sku: event.target.value })} className="input mt-2" /></label>}
        <label className="text-xs font-bold text-slate-600">نام محصول<input value={draft.name || ''} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="input mt-2" /></label>
        <label className="text-xs font-bold text-slate-600">دسته<input list="category-options" value={draft.categoryId || ''} onChange={(event) => setDraft({ ...draft, categoryId: event.target.value })} className="input mt-2" /><datalist id="category-options">{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</datalist></label>
        <label className="text-xs font-bold text-slate-600">قیمت پایه درهم<input dir="ltr" value={draft.aedBasePrice || ''} onChange={(event) => setDraft({ ...draft, aedBasePrice: event.target.value })} className="input mt-2" /></label>
        <label className="text-xs font-bold text-slate-600">موجودی<input type="number" value={draft.stockQuantity ?? ''} onChange={(event) => setDraft({ ...draft, stockQuantity: event.target.value })} className="input mt-2" /></label>
        <label className="flex items-center gap-2 text-xs font-bold text-slate-600"><input type="checkbox" checked={Boolean(draft.isActive)} onChange={(event) => setDraft({ ...draft, isActive: event.target.checked })} /> فعال در کاتالوگ</label>
        <label className="text-xs font-bold text-slate-600">تخفیف «شگفت‌انگیزها» (درصد)<input type="number" min={0} max={100} step={1} dir="ltr" value={draft.amazingDiscountPercent ?? 0} onChange={(event) => setDraft({ ...draft, amazingDiscountPercent: event.target.value })} className="input mt-2" /><span className="mt-1 block text-[11px] font-normal leading-5 text-muted">۰ یعنی غیرفعال؛ برای نمایش در بخش شگفت‌انگیزها، عددی بین ۱ تا ۱۰۰ وارد کنید.</span></label>
        <label className="text-xs font-bold text-slate-600 md:col-span-2">ویژگی‌ها (JSON)<textarea dir="ltr" value={draft.attributesJson} onChange={(event) => setDraft({ ...draft, attributesJson: event.target.value })} className="input mt-2 min-h-32 font-mono text-xs" /></label>
        <label className="text-xs font-bold text-slate-600 md:col-span-2">امکانات (JSON آرایه)<textarea dir="ltr" value={draft.featuresJson} onChange={(event) => setDraft({ ...draft, featuresJson: event.target.value })} className="input mt-2 min-h-24 font-mono text-xs" /></label>
        <label className="text-xs font-bold text-slate-600 md:col-span-2">تصاویر (هر آدرس در یک خط)<textarea value={draft.imagesText} onChange={(event) => setDraft({ ...draft, imagesText: event.target.value })} className="input mt-2 min-h-24 font-mono text-xs" dir="ltr" /></label>
        <button disabled={busy} className="btn-primary md:col-span-2">{busy ? 'در حال ذخیره…' : selected ? 'ذخیره تغییرات محصول' : 'افزودن محصول'}</button>
      </form></section>}
    </div>
  </main>;
}
