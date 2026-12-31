'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { notifyAuthChanged, setAuthNotice } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { normalizeDigits } from '@/lib/format';
import { userStatusLabel, userUsername } from '@/lib/user-labels';

function apiError(data: any, fallback: string): string {
  return Array.isArray(data?.message) ? data.message.join(' ') : data?.message || fallback;
}

export default function LoginPage() {
  const router = useRouter();
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function requestCode(): Promise<boolean> {
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/otp/request'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiError(data, 'خطا در ارسال کد تأیید'));
      setStep('otp');
      setMessage(data.devCode
        ? `کد ارسال شد (حالت توسعه: ${data.devCode})`
        : 'کد تأیید به شماره موبایل شما ارسال شد');
      return true;
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function handleRequestOtp(event: React.FormEvent) {
    event.preventDefault();
    await requestCode();
  }

  async function handleResendCode() {
    const sent = await requestCode();
    if (sent) setCode('');
  }

  async function handleVerifyOtp(event: React.FormEvent) {
    event.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const response = await fetch(getApiUrl('/auth/otp/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(apiError(data, 'کد تأیید نامعتبر است'));

      window.localStorage.setItem('hamsookala_access_token', data.accessToken);
      window.localStorage.setItem('hamsookala_refresh_token', data.refreshToken);
      window.localStorage.setItem('hamsookala_user', JSON.stringify(data.user));
      notifyAuthChanged();

      if (data.isNewUser || data.requiresProfile) {
        setAuthNotice('شماره شما تأیید شد. برای ادامه، اطلاعات فروشگاه و مغازه را تکمیل کنید.');
        router.push('/register');
        return;
      }

      const name = userUsername(data.user);
      const status = data.user.status === 'APPROVED'
        ? 'حساب شما تایید شده است.'
        : `وضعیت عضویت: ${userStatusLabel(data.user.status)}.`;
      setAuthNotice(`خوش آمدید، ${name}! ${status}`);
      router.push('/');
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'کد تأیید نامعتبر است');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6 py-10">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">ورود یا ثبت‌نام در همسوکالا</h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          با شماره موبایل وارد شوید؛ اگر حساب ندارید، اطلاعات فروشگاه شما برای بررسی مدیر ثبت می‌شود.
        </p>

        {error && <div role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div>}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-phone" className="mb-1 block text-sm font-medium text-slate-700">شماره موبایل</label>
              <input
                id="login-phone"
                type="tel"
                dir="ltr"
                inputMode="numeric"
                maxLength={11}
                minLength={11}
                pattern="09[0-9]{9}"
                placeholder="09123456789"
                value={phone}
                onChange={(event) => setPhone(normalizeDigits(event.target.value).replace(/\D/g, '').slice(0, 11))}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-left text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">
              {loading ? 'در حال ارسال…' : 'دریافت کد تأیید'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-code" className="mb-1 block text-sm font-medium text-slate-700">کد تأیید ۶ رقمی</label>
              <input
                id="login-code"
                type="text"
                dir="ltr"
                inputMode="numeric"
                placeholder="123456"
                value={code}
                onChange={(event) => setCode(normalizeDigits(event.target.value).replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-lg tracking-widest focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">
              {loading ? 'در حال بررسی…' : 'تأیید و ادامه'}
            </button>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" disabled={loading} onClick={handleResendCode} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                {loading ? 'در حال ارسال…' : 'ارسال مجدد کد'}
              </button>
              <button type="button" disabled={loading} onClick={() => { setStep('phone'); setCode(''); setMessage(''); setError(''); }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                تغییر شماره موبایل
              </button>
            </div>
          </form>
        )}
        <Link href="/" className="mt-6 block text-center text-xs font-semibold text-slate-500 hover:text-brand-700">بازگشت به صفحه اصلی</Link>
      </div>
    </main>
  );
}
