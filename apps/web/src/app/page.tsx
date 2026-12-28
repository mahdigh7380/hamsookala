import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-4xl flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-4 inline-flex items-center rounded-full bg-blue-50 px-4 py-1 text-sm font-medium text-blue-700">
        فاز ۱: زیرساخت آماده است
      </div>
      <h1 className="text-4xl font-bold tracking-tight text-slate-900">
        همسوکالا — پخش عمده لیام
      </h1>
      <p className="mt-4 max-w-xl text-base leading-7 text-slate-600">
        سامانه جامع فروش عمده لوازم جانبی موبایل با قیمت‌گذاری چندسطحی، کیف پول و
        دفتر کل دوطرفه، مدیریت چک، شبکه فروش و اتصال به ربات تلگرام.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/login"
          className="rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
        >
          ورود همکاران (OTP)
        </Link>
        <a
          href="/api/v1/health"
          className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
        >
          وضعیت API
        </a>
      </div>
    </main>
  );
}
