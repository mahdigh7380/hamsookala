'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { siteConfig } from '@/content/site';

const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

export default function AdminContentPage() {
  const [token, setToken] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [json, setJson] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [products, setProducts] = useState<any[]>([]);
  const [latestSelection, setLatestSelection] = useState<string[]>([]);
  const [productQuery, setProductQuery] = useState('');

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
        const [contentResponse, productsResponse] = await Promise.all([
          fetch(`${apiBase}/content/site`),
          fetch(`${apiBase}/products/admin`, { headers: { Authorization: `Bearer ${stored}` } }),
        ]);
        const contentResponseData = contentResponse.ok ? await contentResponse.json().catch(() => null) : null;
        const content = contentResponseData?.data && typeof contentResponseData.data === 'object'
          ? contentResponseData.data
          : contentResponseData;
        const hasContent = content && typeof content === 'object' && !Array.isArray(content) && Object.keys(content).length > 0;
        const initialContent = hasContent ? content : siteConfig;
        setJson(JSON.stringify(initialContent, null, 2));
        if (productsResponse.ok) {
          const productData = await productsResponse.json().catch(() => []);
          const productList = Array.isArray(productData) ? productData : productData.items || [];
          setProducts(productList);
          const configured = initialContent.showcase?.latest || [];
          setLatestSelection(configured.map((selected: any) => {
            const product = productList.find((item: any) => item.id === selected.id || item.sku === selected.id || item.slug === selected.id);
            return String(product?.sku || product?.id || selected.id);
          }));
        }
      })
      .catch(() => setError('دسترسی مدیریت لازم است.'))
      .finally(() => setChecking(false));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault(); setSaving(true); setError(''); setMessage('');
    try {
      const data = JSON.parse(json);
      const response = await fetch(`${apiBase}/content/site`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(result.message) ? result.message.join(' ') : result.message || 'ذخیره انجام نشد.');
      const savedContent = result.data && typeof result.data === 'object' ? result.data : data;
      setJson(JSON.stringify(savedContent, null, 2));
      setMessage('محتوا ذخیره شد و در بخش‌های عمومی سایت اعمال می‌شود.');
      window.dispatchEvent(new Event('hamsookala-content-changed'));
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'JSON معتبر نیست.'); }
    finally { setSaving(false); }
  }

  function updateQuickField(path: string[], value: string) {
    try {
      const data = JSON.parse(json);
      let target = data;
      for (const key of path.slice(0, -1)) target = target[key];
      target[path[path.length - 1]] = value;
      setJson(JSON.stringify(data, null, 2));
    } catch { setError('برای ویرایش سریع، ابتدا JSON معتبر وارد کنید.'); }
  }

  function toggleLatest(product: any) {
    const key = String(product.sku || product.id);
    const checked = latestSelection.includes(key);
    if (!checked && latestSelection.length >= 8) {
      setError('برای بخش جدیدترین محصولات حداکثر ۸ کالا انتخاب کنید.');
      return;
    }
    const next = checked ? latestSelection.filter((id) => id !== key) : [...latestSelection, key];
    try {
      const data = JSON.parse(json);
      data.showcase = { ...(data.showcase || {}), latest: next.map((id) => {
        const selected = products.find((item) => String(item.sku || item.id) === id);
        return selected ? {
          id: String(selected.sku || selected.id),
          name: selected.name,
          href: `/products/${encodeURIComponent(selected.slug || selected.sku || selected.id)}`,
          image: selected.images?.[0]?.url || selected.images?.[0] || '',
        } : null;
      }).filter(Boolean) };
      setLatestSelection(next);
      setJson(JSON.stringify(data, null, 2));
      setError('');
    } catch {
      setError('برای انتخاب محصول، ابتدا JSON معتبر وارد کنید.');
    }
  }

  const filteredProducts = products.filter((product) => {
    const query = productQuery.trim().toLocaleLowerCase('fa');
    return !query || [product.name, product.sku, product.brand, product.model].filter(Boolean).join(' ').toLocaleLowerCase('fa').includes(query);
  });

  if (checking) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">در حال بررسی دسترسی…</main>;
  if (!allowed) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود مدیر</h1><p className="mt-3 text-sm leading-7 text-muted">ویرایش بنرها و متن‌ها فقط برای مدیران مجاز است.</p><Link href="/login" className="btn-primary mt-6">ورود به حساب</Link></div></main>;

  return <main className="min-h-screen bg-slate-50" dir="rtl"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5"><div><h1 className="text-xl font-black text-ink">ویرایش محتوای سایت</h1><p className="mt-1 text-xs text-muted">بنرها، متن درباره ما، تماس، فوتر و بخش‌های اطلاع‌رسانی</p></div><div className="flex gap-2"><Link href="/admin/catalog" className="btn-outline !py-2 text-xs">مدیریت کاتالوگ</Link><Link href="/admin" className="btn-outline !py-2 text-xs">داشبورد</Link></div></div></header>
    <div className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {error && <div role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}{message && <div role="status" className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
      <section className="rounded-2xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-extrabold text-ink">ویرایش سریع بنر اول و متن درباره ما</h2><p className="mt-2 text-xs leading-6 text-muted">این فیلدها میان‌بر هستند؛ ویرایش پیشرفته همه بخش‌ها در JSON زیر انجام می‌شود.</p><div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="text-xs font-bold text-slate-600">عنوان بنر اول<textarea value={(() => { try { return JSON.parse(json).heroSlides?.[0]?.title || ''; } catch { return ''; } })()} onChange={(event) => updateQuickField(['heroSlides', '0', 'title'], event.target.value)} className="input mt-2 min-h-20" /></label>
        <label className="text-xs font-bold text-slate-600">تصویر بنر اول<input value={(() => { try { return JSON.parse(json).heroSlides?.[0]?.image || ''; } catch { return ''; } })()} onChange={(event) => updateQuickField(['heroSlides', '0', 'image'], event.target.value)} className="input mt-2" dir="ltr" /></label>
        <label className="text-xs font-bold text-slate-600 md:col-span-2">متن معرفی درباره ما<textarea value={(() => { try { return JSON.parse(json).about?.intro || ''; } catch { return ''; } })()} onChange={(event) => updateQuickField(['about', 'intro'], event.target.value)} className="input mt-2 min-h-24" /></label>
      </div></section>
      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-extrabold text-ink">انتخاب دستی «جدیدترین محصولات»</h2><p className="mt-2 text-xs leading-6 text-muted">از محصولات موجود انتخاب کنید؛ حداکثر ۸ کالا. انتخاب شما در آرایه showcase.latest ذخیره می‌شود و قیمت در این بخش قرار نمی‌گیرد.</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{latestSelection.length} از ۸ انتخاب</span></div>
        <input value={productQuery} onChange={(event) => setProductQuery(event.target.value)} placeholder="جست‌وجوی نام یا کد کالا…" className="input mt-5 max-w-md" />
        <div className="mt-4 grid max-h-96 gap-2 overflow-y-auto sm:grid-cols-2 lg:grid-cols-3">{filteredProducts.map((product) => { const key = String(product.sku || product.id); const checked = latestSelection.includes(key); return <label key={product.id} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-xs ${checked ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300'}`}><input type="checkbox" checked={checked} onChange={() => toggleLatest(product)} className="mt-0.5 h-4 w-4" /><span><strong className="block text-ink">{product.name}</strong><span className="mt-1 block text-slate-500" dir="ltr">کد کالا: {product.sku}</span></span></label>; })}</div>
        {filteredProducts.length === 0 && <p className="py-8 text-center text-sm text-muted">محصولی با این جست‌وجو پیدا نشد.</p>}
      </section>
      <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-ink">محتوای کامل (JSON)</h2><p className="mt-2 text-xs leading-6 text-muted">ساختار فایل را حفظ کنید. برای انتخاب دستی «جدیدترین محصولات»، آرایه showcase.latest را با کد کالا یا شناسه محصولات موجود ویرایش کنید. قیمت محصول در این فایل قرار ندهید؛ قیمت از کاتالوگ و API مدیریت می‌شود.</p></div><button disabled={saving} className="btn-primary">{saving ? 'در حال ذخیره…' : 'ذخیره و انتشار محتوا'}</button></div><textarea dir="ltr" value={json} onChange={(event) => setJson(event.target.value)} spellCheck={false} className="input mt-5 min-h-[560px] font-mono text-xs leading-5" /></form>
    </div></main>;
}
