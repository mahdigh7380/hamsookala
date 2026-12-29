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
        const contentResponse = await fetch(`${apiBase}/content/site`);
        const content = contentResponse.ok ? await contentResponse.json().catch(() => null) : null;
        const hasContent = content && typeof content === 'object' && !Array.isArray(content) && Object.keys(content).length > 0;
        setJson(JSON.stringify(hasContent ? content : siteConfig, null, 2));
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
      <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-ink">محتوای کامل (JSON)</h2><p className="mt-2 text-xs leading-6 text-muted">ساختار فایل را حفظ کنید. قیمت محصول در این فایل قرار ندهید؛ قیمت از کاتالوگ و API مدیریت می‌شود.</p></div><button disabled={saving} className="btn-primary">{saving ? 'در حال ذخیره…' : 'ذخیره و انتشار محتوا'}</button></div><textarea dir="ltr" value={json} onChange={(event) => setJson(event.target.value)} spellCheck={false} className="input mt-5 min-h-[560px] font-mono text-xs leading-5" /></form>
    </div></main>;
}
