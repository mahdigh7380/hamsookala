import Link from 'next/link';

const QUICK_ITEMS = [
  { title: 'لیست محصولات', desc: 'مشاهده قیمت نقدی و چکی متناسب با سطح شما و جستجوی سریع SKU' },
  { title: 'سفارش‌ها و فاکتورها', desc: 'پیگیری وضعیت سفارش‌ها، تأیید نسخه‌های اصلاح‌شده و چاپ فاکتور PDF' },
  { title: 'کیف پول و گردش حساب', desc: 'مشاهده موجودی، حد اعتبار منفی و تمام تراکنش‌های دفتر کل' },
  { title: 'شبکه زیرمجموعه‌ها و پورسانت', desc: 'مشاهده فروش زیرمجموعه‌ها و پورسانت دو سطحی (۵٪ و ۳٪)' },
];

export default function CustomerDashboardPage() {
  return (
    <main className="mx-auto min-h-screen max-w-5xl px-6 py-10">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">پنل همکار / مشتری</h1>
          <p className="mt-1 text-sm text-slate-500">
            پخش عمده لوازم جانبی موبایل مجموعه لیام
          </p>
        </div>
        <Link
          href="/"
          className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          بازگشت
        </Link>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        {QUICK_ITEMS.map((item) => (
          <div
            key={item.title}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
          >
            <h2 className="text-lg font-semibold text-slate-900">{item.title}</h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">{item.desc}</p>
          </div>
        ))}
      </section>
    </main>
  );
}
