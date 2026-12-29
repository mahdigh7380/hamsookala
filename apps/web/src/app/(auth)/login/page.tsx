'use client';

import { useState } from 'react';
import { notifyAuthChanged } from '@/lib/auth';
import { normalizeDigits } from '@/lib/format';

export default function LoginPage() {
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'otp' | 'done'>('phone');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';

  async function handleRequestOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/auth/otp/request`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'خطا در ارسال کد تأیید');
      setStep('otp');
      setMessage(
        data.devCode
          ? `کد ارسال شد (حالت توسعه: ${data.devCode})`
          : 'کد تأیید به شماره موبایل شما ارسال شد',
      );
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch(`${apiBase}/auth/otp/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'کد تأیید نامعتبر است');
      if (typeof window !== 'undefined') {
        localStorage.setItem('hamsookala_access_token', data.accessToken);
        localStorage.setItem('hamsookala_refresh_token', data.refreshToken);
        localStorage.setItem('hamsookala_user', JSON.stringify(data.user));
        notifyAuthChanged();
      }
      setStep('done');
      const displayName = data.user.fullName || data.user.phone;
      setMessage(`خوش آمدید، ${displayName}! ورود شما با موفقیت انجام شد (وضعیت حساب: ${data.user.status}).`);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <h1 className="text-2xl font-bold text-slate-900">ورود به همسوکالا</h1>
        <p className="mt-2 text-sm text-slate-500">
          ورود و ثبت‌نام همکاران عمده‌فروش از طریق شماره موبایل
        </p>

        {error && (
          <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}
        {message && (
          <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        {step === 'phone' && (
          <form onSubmit={handleRequestOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                شماره موبایل
              </label>
              <input
                type="tel"
                dir="ltr"
                inputMode="numeric"
                maxLength={11}
                minLength={11}
                pattern="09[0-9]{9}"
                placeholder="09123456789"
                value={phone}
                onChange={(e) => setPhone(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 11))}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-left text-sm focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'در حال ارسال...' : 'دریافت کد تأیید'}
            </button>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerifyOtp} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">
                کد تأیید ۶ رقمی
              </label>
              <input
                type="text"
                dir="ltr"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-lg tracking-widest focus:border-blue-500 focus:outline-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60"
            >
              {loading ? 'در حال بررسی...' : 'تأیید و ورود'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="mt-6 flex flex-col gap-3">
            <a
              href="/dashboard"
              className="w-full rounded-xl bg-blue-600 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-blue-700"
            >
              ورود به پنل همکار / مشتری
            </a>
          </div>
        )}
      </div>
    </main>
  );
}
