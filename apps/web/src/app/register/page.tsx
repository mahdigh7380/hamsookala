'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAccessToken, getStoredUser, notifyAuthChanged, setAuthNotice } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { normalizeDigits } from '@/lib/format';
import { userStatusLabel, userUsername } from '@/lib/user-labels';

const initialForm = {
  username: '',
  fullName: '',
  shopName: '',
  province: '',
  city: '',
  address: '',
  postalCode: '',
  guildInfo: '',
  referrerUsername: '',
};

export default function RegisterPage() {
  const router = useRouter();
  const [token, setToken] = useState('');
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const storedToken = getAccessToken() || '';
    const storedUser = getStoredUser();
    setToken(storedToken);
    if (storedUser) {
      setForm((current) => ({
        ...current,
        username: storedUser.username || (storedUser.id ? userUsername(storedUser) : ''),
        fullName: storedUser.fullName || '',
        shopName: storedUser.shopName || '',
      }));
      setStatus(storedUser.status || '');
    }
  }, []);

  function update(key: keyof typeof initialForm, value: string) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!token) { setError('برای تکمیل ثبت‌نام ابتدا وارد شوید.'); return; }
    setLoading(true); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl('/users/me/profile'), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(form),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ذخیره اطلاعات انجام نشد');
      const stored = getStoredUser();
      window.localStorage.setItem('hamsookala_user', JSON.stringify({ ...stored, ...data }));
      notifyAuthChanged();
      setMessage('اطلاعات مغازه ثبت شد و برای بررسی مدیر ارسال شد.');
      setAuthNotice(`درخواست عضویت شما ثبت شد. وضعیت: ${userStatusLabel(data.status)}. مدیر پس از بررسی نتیجه را اعلام می‌کند.`);
      router.push('/dashboard');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.');
    } finally {
      setLoading(false);
    }
  }

  if (!token) {
    return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ثبت‌نام با شماره موبایل</h1><p className="mt-3 text-sm leading-7 text-muted">ابتدا شماره موبایل خود را با کد تأیید وارد کنید.</p><Link href="/login" className="btn-primary mt-6">ورود / ثبت‌نام</Link></div></main>;
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-10" dir="rtl">
      <div className="mx-auto max-w-3xl rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div><p className="text-xs font-bold text-brand-700">تکمیل عضویت همکار</p><h1 className="mt-2 text-2xl font-black text-ink">اطلاعات فروشگاه و مغازه</h1><p className="mt-2 text-sm leading-7 text-muted">این اطلاعات برای بررسی درخواست عضویت توسط مدیر استفاده می‌شود.{status && <span className="mt-2 block">وضعیت فعلی: {userStatusLabel(status)}</span>}</p></div>
          <Link href="/" className="text-xs font-bold text-slate-500 hover:text-brand-700">بازگشت به سایت</Link>
        </div>
        {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
        <form onSubmit={save} className="mt-7 grid gap-5 sm:grid-cols-2">
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">نام کاربری<input required dir="ltr" pattern="[A-Za-z0-9_.-]{3,50}" maxLength={50} value={form.username} onChange={(event) => update('username', event.target.value.trim())} placeholder="customer_test" className="input mt-2" /><span className="mt-1 block text-[11px] font-normal leading-5 text-slate-400">این نام در پنل و شبکه معرفی نمایش داده می‌شود و با شماره موبایل یکسان نیست.</span></label>
          <label className="text-xs font-bold text-slate-600">نام و نام خانوادگی<input required value={form.fullName} onChange={(event) => update('fullName', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600">نام فروشگاه<input required value={form.shopName} onChange={(event) => update('shopName', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600">استان<input required value={form.province} onChange={(event) => update('province', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600">شهر<input required value={form.city} onChange={(event) => update('city', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">نشانی کامل<input required value={form.address} onChange={(event) => update('address', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600">کد پستی<input dir="ltr" value={form.postalCode} onChange={(event) => update('postalCode', normalizeDigits(event.target.value).replace(/\D/g, '').slice(0, 10))} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600">اطلاعات صنف / پروانه<input value={form.guildInfo} onChange={(event) => update('guildInfo', event.target.value)} className="input mt-2" /></label>
          <label className="text-xs font-bold text-slate-600 sm:col-span-2">نام کاربری معرف (اختیاری)<input dir="ltr" value={form.referrerUsername} onChange={(event) => update('referrerUsername', event.target.value.trim())} placeholder="customer_test" className="input mt-2" /><span className="mt-1 block text-[11px] font-normal text-slate-400">برای سازگاری، شماره موبایل معرف نیز قابل وارد کردن است.</span></label>
          <div className="sm:col-span-2"><button disabled={loading} className="btn-primary w-full sm:w-auto">{loading ? 'در حال ذخیره…' : 'ارسال برای بررسی مدیر'}</button><p className="mt-3 text-xs leading-6 text-muted">تا زمان تایید مدیر، قیمت‌های اختصاصی همکار نمایش داده نمی‌شود.</p></div>
        </form>
      </div>
    </main>
  );
}
