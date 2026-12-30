'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

type Tab = 'products' | 'orders' | 'wallet' | 'referral';

export default function CustomerDashboardPage() {
  const [tab, setTab] = useState<Tab>('products');
  const [user, setUser] = useState<any>(null);
  const [products, setProducts] = useState<any[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const rawUser = localStorage.getItem('hamsookala_user');
    const token = localStorage.getItem('hamsookala_access_token');
    if (rawUser) setUser(JSON.parse(rawUser));
    const headers: Record<string, string> = {};
    if (token) headers['Authorization'] = `Bearer ${token}`;
    fetch('/api/v1/products', { headers })
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => setProducts(Array.isArray(data) ? data : []))
      .catch(() => {});
  }, []);

  const filtered = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(search.toLowerCase()) ||
      p.sku?.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">پنل همکار همسوکالا</h1>
            <p className="text-xs text-slate-500">
              {user ? `${user.phone} — وضعیت: ${user.status}` : 'برای مشاهده قیمت‌ها وارد شوید'}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {!user && (
              <Link
                href="/login"
                className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                ورود با شماره موبایل
              </Link>
            )}
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              صفحه اصلی
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex flex-wrap gap-2">
          {[
            { id: 'products', label: 'لیست محصولات' },
            { id: 'orders', label: 'سفارش‌ها و فاکتورها' },
            { id: 'wallet', label: 'کیف پول و گردش حساب' },
            { id: 'referral', label: 'شبکه زیرمجموعه‌ها و پورسانت' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id as Tab)}
              className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === item.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {tab === 'products' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">لیست محصولات</h2>
              <input
                type="text"
                placeholder="جستجو بر اساس نام یا SKU..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-4 py-2 text-sm focus:border-blue-500 focus:outline-none sm:w-72"
              />
            </div>
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                {user
                  ? 'هنوز محصولی ثبت نشده یا حساب شما در انتظار تأیید مدیر است.'
                  : 'لطفاً برای مشاهده محصولات و قیمت‌های سطح خود ابتدا وارد شوید.'}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((p) => (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-4">
                    <div className="text-xs text-slate-500">SKU: {p.sku}</div>
                    <div className="mt-1 font-bold text-slate-900">{p.name}</div>
                    {p.pricesVisible ? (
                      <div className="mt-3 space-y-1 text-sm">
                        <div className="text-emerald-700">نقدی: {p.cashPriceToman} تومان</div>
                        <div className="text-blue-700">چکی: {p.chequePriceToman} تومان</div>
                      </div>
                    ) : (
                      <div className="mt-3 text-xs text-amber-700">
                        قیمت پس از تأیید مدیر نمایش داده می‌شود
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'orders' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-sm text-slate-600">
            <h2 className="text-lg font-bold text-slate-900">سفارش‌ها و فاکتورها</h2>
            <p className="mt-3 leading-7">وضعیت سفارش، تایید فاکتور، ثبت پرداخت، جمع‌آوری و ارسال در پنل اختصاصی سفارش‌ها انجام می‌شود.</p>
            <Link href="/orders" className="mt-5 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700">مشاهده و پیگیری سفارش‌ها</Link>
          </section>
        )}

        {tab === 'wallet' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-sm text-slate-600">
            موجودی کیف پول، سقف اعتبار منفی و تمام تراکنش‌های دفتر کل دوطرفه در این بخش قابل مشاهده است.
          </section>
        )}

        {tab === 'referral' && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm text-sm text-slate-600">
            ساختار شبکه زیرمجموعه‌ها و پورسانت دو سطحی (۵٪ مستقیم و ۳٪ سطح دوم) در این بخش نمایش داده می‌شود.
          </section>
        )}
      </main>
    </div>
  );
}
