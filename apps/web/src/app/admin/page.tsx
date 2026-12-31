'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { notifyAuthChanged } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { normalizeDigits } from '@/lib/format';

type AdminTab = 'overview' | 'exchange' | 'rbac';

function apiError(data: any, fallback: string): string {
  return Array.isArray(data?.message) ? data.message.join(' ') : data?.message || fallback;
}

export default function AdminDashboardPage() {
  const [authorized, setAuthorized] = useState<'loading' | 'yes' | 'no'>('loading');
  const [tab, setTab] = useState<AdminTab>('overview');
  const [phone, setPhone] = useState('');
  const [code, setCode] = useState('');
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [loading, setLoading] = useState(false);
  const [currentRate, setCurrentRate] = useState<string | null>(null);
  const [manualRate, setManualRate] = useState('');
  const [roles, setRoles] = useState<any[]>([]);

  async function checkSession() {
    const token =
      typeof window !== 'undefined'
        ? localStorage.getItem('hamsookala_access_token')
        : null;
    if (!token) {
      setAuthorized('no');
      return;
    }
    try {
      const res = await fetch(getApiUrl('/auth/me'), {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setAuthorized('no');
        if (res.status >= 500) setErr('ارتباط با سرویس مدیریت برقرار نشد؛ لطفاً دوباره تلاش کنید.');
        return;
      }
      const user = await res.json();
      if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
        setAuthorized('yes');
        await loadAdminData(token);
      } else {
        setErr('حساب کاربری شما دسترسی مدیریت ندارد.');
        setAuthorized('no');
      }
    } catch {
      setAuthorized('no');
      setErr('ارتباط با سرویس مدیریت برقرار نشد؛ لطفاً دوباره تلاش کنید.');
    }
  }

  async function loadAdminData(token: string) {
    try {
      const [rateRes, rbacRes] = await Promise.all([
        fetch(getApiUrl('/admin/exchange-rate/current'), {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch(getApiUrl('/admin/rbac/roles'), {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);
      if (rateRes.ok) {
        const d = await rateRes.json();
        setCurrentRate(d.rate);
      } else if (rateRes.status >= 500) {
        setErr('دریافت نرخ درهم ناموفق بود؛ اطلاعات دیگر داشبورد همچنان در دسترس است.');
      }
      if (rbacRes.ok) {
        setRoles(await rbacRes.json());
      } else if (rbacRes.status >= 500) {
        setErr('دریافت نقش‌ها ناموفق بود؛ لطفاً صفحه را دوباره بارگذاری کنید.');
      }
    } catch {
      setErr('دریافت اطلاعات داشبورد ناموفق بود؛ اتصال را بررسی کنید.');
    }
  }

  useEffect(() => {
    checkSession();
  }, []);

  async function requestCode(): Promise<boolean> {
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const res = await fetch(getApiUrl('/auth/otp/request'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(apiError(data, 'خطا در ارسال کد'));
      setStep('otp');
      setMsg(data.devCode ? `کد تأیید: ${data.devCode}` : 'کد تأیید ارسال شد.');
      return true;
    } catch (caught) {
      setErr(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.');
      return false;
    } finally {
      setLoading(false);
    }
  }

  async function requestOtp(e: React.FormEvent) {
    e.preventDefault();
    await requestCode();
  }

  async function resendCode() {
    const sent = await requestCode();
    if (sent) setCode('');
  }

  async function verifyOtp(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setLoading(true);
    try {
      const res = await fetch(getApiUrl('/auth/otp/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(apiError(data, 'کد نامعتبر است'));
      if (data.user.role !== 'SUPER_ADMIN' && data.user.role !== 'ADMIN') {
        throw new Error('این شماره موبایل دسترسی مدیریت ندارد.');
      }
      localStorage.setItem('hamsookala_access_token', data.accessToken);
      localStorage.setItem('hamsookala_refresh_token', data.refreshToken);
      localStorage.setItem('hamsookala_user', JSON.stringify(data.user));
      notifyAuthChanged();
      setAuthorized('yes');
      await loadAdminData(data.accessToken);
    } catch (caught) {
      setErr(caught instanceof Error ? caught.message : 'کد نامعتبر است');
    } finally {
      setLoading(false);
    }
  }

  async function saveManualRate(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    setMsg('');
    setLoading(true);
    try {
      const token = localStorage.getItem('hamsookala_access_token') || '';
      const res = await fetch(getApiUrl('/admin/exchange-rate/manual'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ rate: manualRate }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(apiError(data, 'خطا در ثبت نرخ'));
      setCurrentRate(data.rate);
      setManualRate('');
      setMsg('نرخ درهم با موفقیت ثبت شد.');
    } catch (caught) {
      setErr(caught instanceof Error ? caught.message : 'خطا در ثبت نرخ');
    } finally {
      setLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('hamsookala_access_token');
    localStorage.removeItem('hamsookala_refresh_token');
    localStorage.removeItem('hamsookala_user');
    notifyAuthChanged();
    setAuthorized('no');
  }

  if (authorized === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        در حال بررسی دسترسی مدیریت...
      </div>
    );
  }

  if (authorized === 'no') {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-900 px-6">
        <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-xl">
          <h1 className="text-xl font-bold text-slate-900">ورود مدیر سیستم</h1>
          <p className="mt-1 text-sm text-slate-500">
            این بخش صرفاً برای مدیران مجاز همسوکالا قابل دسترسی است.
          </p>
          {err && <div className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{err}</div>}
          {msg && <div className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{msg}</div>}

          {step === 'phone' ? (
            <form onSubmit={requestOtp} className="mt-6 space-y-4">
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
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-left text-sm focus:border-blue-600 focus:outline-none"
                required
              />
              <button disabled={loading} className="w-full rounded-xl bg-slate-900 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {loading ? 'در حال ارسال…' : 'دریافت کد تأیید مدیر'}
              </button>
            </form>
          ) : (
            <form onSubmit={verifyOtp} className="mt-6 space-y-4">
              <input
                type="text"
                dir="ltr"
                placeholder="123456"
                value={code}
                onChange={(e) => setCode(normalizeDigits(e.target.value).replace(/\D/g, '').slice(0, 6))}
                className="w-full rounded-xl border border-slate-300 px-4 py-2.5 text-center text-lg tracking-widest focus:border-blue-600 focus:outline-none"
                required
              />
              <button disabled={loading} className="w-full rounded-xl bg-blue-600 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60">
                {loading ? 'در حال بررسی…' : 'تأیید و ورود به پنل'}
              </button>
              <div className="grid grid-cols-2 gap-2">
                <button type="button" disabled={loading} onClick={resendCode} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
                  {loading ? 'در حال ارسال…' : 'ارسال مجدد کد'}
                </button>
                <button type="button" disabled={loading} onClick={() => { setStep('phone'); setCode(''); setMsg(''); setErr(''); }} className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-60">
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

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="w-64 shrink-0 border-l border-slate-200 bg-white p-5">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 font-bold text-white">
            ه
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">مدیریت همسوکالا</div>
            <div className="text-xs text-slate-500">همسوکالا</div>
          </div>
        </div>
        <nav className="space-y-1">
          {[
            { id: 'overview', label: 'نمای کلی داشبورد' },
            { id: 'exchange', label: 'مدیریت نرخ درهم' },
            { id: 'rbac', label: 'نقش‌ها و دسترسی‌ها' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as AdminTab)}
              className={`w-full rounded-xl px-3 py-2.5 text-right text-sm font-medium transition ${
                tab === item.id
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <div className="mt-8 border-t border-slate-200 pt-4 space-y-2">
          <Link href="/admin/data" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">مشاهده و مدیریت داده‌ها</Link>
          <Link href="/admin/rewards" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">طرح پاداش ۳۰ روزه</Link>
          <Link href="/admin/users" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">مدیریت کاربران و عضویت</Link>
          <Link href="/admin/orders" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">مدیریت سفارش‌ها و پرداخت</Link>
          <Link href="/admin/catalog" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">مدیریت کاتالوگ و Excel</Link>
          <Link href="/admin/content" className="block rounded-xl px-3 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50">ویرایش بنرها و متن سایت</Link>
          <Link href="/" className="block rounded-xl px-3 py-2 text-sm text-slate-600 hover:bg-slate-50">
            مشاهده سایت
          </Link>
          <button
            onClick={logout}
            className="w-full rounded-xl px-3 py-2 text-right text-sm text-red-600 hover:bg-red-50"
          >
            خروج از حساب مدیریت
          </button>
        </div>
      </aside>

      <main className="flex-1 p-8">
        {err && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{err}</div>}
        {msg && <div className="mb-4 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-700">{msg}</div>}

        {tab === 'overview' && (
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'آخرین نرخ درهم', value: currentRate ? `${currentRate} تومان` : 'ثبت نشده' },
              { label: 'تعداد نقش‌های فعال', value: String(roles.length) },
              { label: 'وضعیت سرویس API', value: 'متصل و فعال' },
            ].map((card) => (
              <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <p className="text-sm text-slate-500">{card.label}</p>
                <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
              </div>
            ))}
          </section>
        )}

        {tab === 'exchange' && (
          <section className="max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-bold text-slate-900">تنظیم نرخ درهم (تومان)</h2>
            <p className="mt-1 text-sm text-slate-500">
              نرخ فعلی: <strong className="text-slate-900">{currentRate ?? 'ثبت نشده'}</strong>
            </p>
            <form onSubmit={saveManualRate} className="mt-5 flex gap-3">
              <input
                type="text"
                dir="ltr"
                placeholder="مثلاً 78500"
                value={manualRate}
                onChange={(e) => setManualRate(e.target.value)}
                className="flex-1 rounded-xl border border-slate-300 px-4 py-2 text-left text-sm focus:border-blue-600 focus:outline-none"
                required
              />
              <button className="rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700">
                ثبت دستی
              </button>
            </form>
          </section>
        )}

        {tab === 'rbac' && (
          <section className="grid gap-4 sm:grid-cols-2">
            {roles.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="font-bold text-slate-900">{r.nameFa}</div>
                <div className="mt-1 text-xs text-slate-500">{r.code}</div>
              </div>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
