'use client';

import Link from 'next/link';

const SECTIONS = [
  {
    title: 'لیست محصولات و جستجوی SKU',
    desc: 'مشاهده قیمت نقدی و چکی متناسب با سطح کاربری شما (بدون نمایش قیمت درهم).',
    badge: 'آماده اتصال',
  },
  {
    title: 'سفارش‌ها و فاکتورها',
    desc: 'ثبت سفارش، مشاهده تاریخچه نسخه‌های اصلاح‌شده و چاپ فاکتور PDF با SKU خوانا.',
    badge: 'آماده اتصال',
  },
  {
    title: 'کیف پول و گردش حساب',
    desc: 'شارژ نقدی و چکی (÷ ۱.۱۲)، مشاهده حد اعتبار منفی و تمام تراکنش‌های دفتر کل.',
    badge: 'آماده اتصال',
  },
  {
    title: 'شبکه زیرمجموعه‌ها و پورسانت',
    desc: 'مشاهده زیرمجموعه‌ها، فروش شبکه و پورسانت دو سطحی (۵٪ مستقیم و ۳٪ سطح دوم).',
    badge: 'آماده اتصال',
  },
];

export default function CustomerDashboardPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div>
            <h1 className="text-lg font-bold text-slate-900">پنل همکار / مشتری همسوکالا</h1>
            <p className="text-xs text-slate-500">پخش عمده لوازم جانبی موبایل مجموعه لیام</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              ورود با شماره موبایل
            </Link>
            <Link
              href="/"
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              صفحه اصلی
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-10">
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          برای مشاهده قیمت‌های اختصاصی سطح خودتان و ثبت سفارش، ابتدا با شماره موبایل وارد شوید. تا پیش از تأیید مدیر، قیمت‌ها نمایش داده نمی‌شوند.
        </div>

        <section className="grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900">{item.title}</h2>
                <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700">
                  {item.badge}
                </span>
              </div>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.desc}</p>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
