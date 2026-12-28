import Link from 'next/link';

const KPI_CARDS = [
  { label: 'فروش روزانه', value: '— تومان' },
  { label: 'فروش ماهانه', value: '— تومان' },
  { label: 'سفارش‌های در انتظار بررسی', value: '۰' },
  { label: 'چک‌های در انتظار تأیید', value: '۰' },
  { label: 'مجموع اعتبار منفی', value: '۰ تومان' },
  { label: 'کالاهای ناموجود', value: '۰' },
];

export default function AdminDashboardPage() {
  return (
    <main className="mx-auto min-h-screen max-w-6xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">پنل مدیریت همسوکالا</h1>
          <p className="mt-1 text-sm text-slate-500">
            مدیریت کاربران، سطوح قیمت، لیست قیمت، فاکتورها، چک‌ها و نرخ درهم
          </p>
        </div>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          بازگشت به صفحه اصلی
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
  );
}
