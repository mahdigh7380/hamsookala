'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

const KPI_CARDS = [
  { label: 'فروش روزانه', value: '۰ تومان' },
  { label: 'فروش ماهانه', value: '۰ تومان' },
  { label: 'سفارش‌های در انتظار بررسی', value: '۰' },
  { label: 'چک‌های در انتظار تأیید', value: '۰' },
  { label: 'مجموع اعتبار منفی', value: '۰ تومان' },
  { label: 'کالاهای ناموجود', value: '۰' },
];

const NAV_ITEMS = [
  { label: 'نمای کلی داشبورد', active: true },
  { label: 'مدیریت کاربران و سطوح قیمت', active: false },
  { label: 'محصولات و آپلود Excel', active: false },
  { label: 'نرخ درهم (TGJU)', active: false },
  { label: 'سفارش‌ها و فاکتورها', active: false },
  { label: 'چک‌ها و پرداخت‌ها', active: false },
  { label: 'کیف پول و دفتر کل', active: false },
  { label: 'شبکه فروش و پورسانت', active: false },
];

export default function AdminDashboardPage() {
  const [apiStatus, setApiStatus] = useState<'checking' | 'ok' | 'error'>('checking');

  useEffect(() => {
    fetch('/api/v1/health')
      .then((res) => (res.ok ? setApiStatus('ok') : setApiStatus('error')))
      .catch(() => setApiStatus('error'));
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-white p-5 lg:block">
        <div className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 font-bold text-white">
            ه
          </div>
          <div>
            <div className="text-sm font-bold text-slate-900">مدیریت همسوکالا</div>
            <div className="text-xs text-slate-500">مجموعه لیام</div>
          </div>
        </div>
        <nav className="space-y-1">
          {NAV_ITEMS.map((item) => (
            <div
              key={item.label}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium ${
                item.active
                  ? 'bg-blue-50 text-blue-700'
                  : 'text-slate-600 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </div>
          ))}
        </nav>
      </aside>

      <main className="flex-1 px-6 py-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-slate-900">داشبورد مدیریت</h1>
            <p className="mt-1 text-sm text-slate-500">
              گزارش یکپارچه فروش، مشتریان، محصولات، کیف پول و شبکه همسوکالا
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                apiStatus === 'ok'
                  ? 'bg-emerald-50 text-emerald-700'
                  : apiStatus === 'error'
                  ? 'bg-red-50 text-red-700'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {apiStatus === 'ok'
                ? 'API متصل و فعال'
                : apiStatus === 'error'
                ? 'خطا در اتصال به API'
                : 'در حال بررسی API...'}
            </span>
            <Link
              href="/api/docs"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              مستندات API
            </Link>
            <Link
              href="/"
              className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              صفحه اصلی
            </Link>
          </div>
        </div>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {KPI_CARDS.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <p className="text-sm text-slate-500">{card.label}</p>
              <p className="mt-2 text-2xl font-bold text-slate-900">{card.value}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
