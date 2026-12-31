'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { getAccessToken } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { normalizeDigits } from '@/lib/format';
import { RewardCard } from '@/components/reward-card';

export default function AdminRewardsPage() {
  const [token, setToken] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [threshold, setThreshold] = useState('0');
  const [reward, setReward] = useState('0');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const stored = getAccessToken() || '';
    setToken(stored);
    if (!stored) { setLoading(false); return; }
    fetch(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${stored}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('دسترسی مدیریت لازم است.');
        const user = await response.json();
        if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) throw new Error('این بخش مخصوص مدیر است.');
        setAllowed(true);
        const settingsResponse = await fetch(getApiUrl('/rewards/admin/settings'), { headers: { Authorization: `Bearer ${stored}` } });
        if (!settingsResponse.ok) throw new Error('دریافت تنظیمات پاداش انجام نشد.');
        const settings = await settingsResponse.json();
        setEnabled(Boolean(settings.enabled));
        setThreshold(String(settings.thresholdToman || '0'));
        setReward(String(settings.rewardToman || '0'));
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'دسترسی مدیریت لازم است.'))
      .finally(() => setLoading(false));
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    setSaving(true); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl('/rewards/admin/settings'), {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ enabled, thresholdToman: threshold, rewardToman: reward }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ذخیره تنظیمات انجام نشد');
      setMessage('تنظیمات پاداش ذخیره شد. مشتریان واجد شرایط هنگام تأیید تحویل یا بررسی جایزه، اعتبار را دریافت می‌کنند.');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ذخیره انجام نشد');
    } finally {
      setSaving(false);
    }
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-muted">در حال بارگذاری…</main>;
  if (!allowed) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود مدیر</h1><p className="mt-3 text-sm leading-7 text-muted">{error || 'برای مدیریت طرح پاداش وارد حساب مدیر شوید.'}</p><Link href="/admin" className="btn-primary mt-6">ورود مدیریت</Link></div></main>;

  const numericThreshold = Number(threshold || 0);
  const previewTotal = numericThreshold > 0 ? Math.round(numericThreshold * 0.75) : 0;

  return (
    <main className="min-h-screen bg-slate-50 py-8" dir="rtl">
      <div className="container-page max-w-6xl">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold text-brand-700">مدیریت همسوکالا</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">طرح پاداش ۳۰ روزه</h1><p className="mt-2 text-sm text-muted">سقف خرید و مبلغ اعتبار کیف پول را تعیین کنید و ظاهر جایزه را برای مشتری ببینید.</p></div><Link href="/admin" className="btn-outline">داشبورد مدیر</Link></div>
        {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
        <div className="mt-7 grid items-start gap-6 lg:grid-cols-[1fr_1.1fr]">
          <form onSubmit={save} className="rounded-2xl border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-extrabold text-ink">تنظیمات طرح</h2>
            <label className="mt-5 flex items-center gap-3 rounded-xl bg-brand-50 p-4 text-sm font-bold text-brand-900"><input type="checkbox" checked={enabled} onChange={(event) => setEnabled(event.target.checked)} className="h-4 w-4" /> فعال بودن طرح پاداش ۳۰ روزه</label>
            <label className="mt-5 block text-xs font-bold text-slate-600">سقف مبلغ خرید در ۳۰ روز گذشته (تومان)<input required inputMode="numeric" dir="ltr" value={threshold} onChange={(event) => setThreshold(normalizeDigits(event.target.value).replace(/\D/g, ''))} className="input mt-2" /></label>
            <label className="mt-5 block text-xs font-bold text-slate-600">مبلغ اعتبار کیف پول به‌عنوان جایزه (تومان)<input required inputMode="numeric" dir="ltr" value={reward} onChange={(event) => setReward(normalizeDigits(event.target.value).replace(/\D/g, ''))} className="input mt-2" /></label>
            <div className="mt-5 rounded-xl bg-slate-50 p-4 text-xs leading-6 text-muted"><p>• فقط سفارش‌های تکمیل‌شده‌ای که در ۳۰ روز گذشته تحویل یا تکمیل شده‌اند شمارش می‌شوند؛ هیچ ماه تقویمی ملاک نیست.</p><p>• مجموع مبلغ فاکتورها باید به سقف تعیین‌شده برسد.</p><p>• برای هر کاربر، حداکثر یک اعتبار در هر چرخه ۳۰ روزه در دفتر کل ثبت می‌شود.</p></div>
            <button disabled={saving} className="btn-primary mt-6 w-full">{saving ? 'در حال ذخیره…' : 'ذخیره و انتشار طرح'}</button>
          </form>
          <div><RewardCard preview reward={{ enabled, eligible: false, claimed: false, orderTotalToman: previewTotal, thresholdToman: threshold, rewardToman: reward, remainingToThresholdToman: Math.max(0, numericThreshold - previewTotal) }} /><p className="mt-3 text-xs leading-6 text-muted">این کارت همان ظاهری است که مشتری در پنل خود می‌بیند؛ مقادیر بالا فقط پیش‌نمایش هستند.</p></div>
        </div>
      </div>
    </main>
  );
}
