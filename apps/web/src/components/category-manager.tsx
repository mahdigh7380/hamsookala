'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';

const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

type Category = { id: string; name: string; slug: string; parentId?: string | null; description?: string | null; imageUrl?: string | null; sortOrder?: number; productCount?: number };
type Draft = { id?: string; name: string; slug: string; parentId: string; description: string; imageUrl: string; sortOrder: number };
const emptyDraft: Draft = { name: '', slug: '', parentId: '', description: '', imageUrl: '', sortOrder: 0 };

export function CategoryManager({ token, onChanged }: { token: string; onChanged: () => void }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`${apiBase}/categories`, { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) setCategories(await response.json());
  }, [token]);

  useEffect(() => {
    if (token) load().catch(() => setError('دریافت دسته‌ها انجام نشد.'));
  }, [load, token]);

  async function save(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(`${apiBase}/categories${draft.id ? `/${draft.id}` : ''}`, {
        method: draft.id ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: draft.name, slug: draft.slug || undefined, parentId: draft.parentId || null, description: draft.description || undefined, imageUrl: draft.imageUrl || undefined, sortOrder: Number(draft.sortOrder) }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ذخیره دسته انجام نشد.');
      setMessage(draft.id ? 'دسته به‌روزرسانی شد.' : 'دسته/زیر دسته جدید ساخته شد.');
      setDraft(emptyDraft); await load(); onChanged();
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در ذخیره دسته'); }
    finally { setBusy(false); }
  }

  return <section className="rounded-2xl border border-slate-200 bg-white p-6">
    <div className="flex items-center justify-between"><div><h2 className="text-lg font-extrabold text-ink">دسته‌ها و زیر دسته‌ها</h2><p className="mt-1 text-xs text-muted">برای ایجاد hierarchy، دسته والد را انتخاب کنید.</p></div><button onClick={() => setDraft(emptyDraft)} className="btn-outline !py-2 text-xs">دسته جدید</button></div>
    {message && <p className="mt-4 rounded-lg bg-emerald-50 p-3 text-xs text-emerald-700">{message}</p>}{error && <p className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
    <div className="mt-4 flex flex-wrap gap-2">{categories.map((category) => <button key={category.id} onClick={() => setDraft({ id: category.id, name: category.name, slug: category.slug, parentId: category.parentId || '', description: category.description || '', imageUrl: category.imageUrl || '', sortOrder: category.sortOrder || 0 })} className="rounded-full border border-slate-200 px-3 py-2 text-xs hover:border-brand-400">{category.name} <span className="text-slate-400">({category.productCount || 0})</span></button>)}</div>
    <form onSubmit={save} className="mt-5 grid gap-3 md:grid-cols-2">
      <label className="text-xs font-bold text-slate-600">نام<input required value={draft.name} onChange={(event) => setDraft({ ...draft, name: event.target.value })} className="input mt-2" /></label>
      <label className="text-xs font-bold text-slate-600">Slug اختیاری<input value={draft.slug} onChange={(event) => setDraft({ ...draft, slug: event.target.value })} className="input mt-2" dir="ltr" /></label>
      <label className="text-xs font-bold text-slate-600">دسته والد<select value={draft.parentId} onChange={(event) => setDraft({ ...draft, parentId: event.target.value })} className="input mt-2"><option value="">بدون والد (دسته اصلی)</option>{categories.filter((category) => category.id !== draft.id).map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></label>
      <label className="text-xs font-bold text-slate-600">ترتیب<input type="number" min={0} value={draft.sortOrder} onChange={(event) => setDraft({ ...draft, sortOrder: Number(event.target.value) })} className="input mt-2" /></label>
      <label className="text-xs font-bold text-slate-600 md:col-span-2">توضیح<textarea value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} className="input mt-2 min-h-20" /></label>
      <label className="text-xs font-bold text-slate-600 md:col-span-2">تصویر (آدرس عمومی)<input value={draft.imageUrl} onChange={(event) => setDraft({ ...draft, imageUrl: event.target.value })} className="input mt-2" dir="ltr" /></label>
      <button disabled={busy} className="btn-primary md:col-span-2">{busy ? 'در حال ذخیره…' : draft.id ? 'ذخیره دسته' : 'ساخت دسته'}</button>
    </form>
  </section>;
}
