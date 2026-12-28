import Link from 'next/link';

export default function HomePage() {
  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-lg font-bold text-white">
              ه
            </div>
            <div>
              <h1 className="text-lg font-bold text-slate-900">همسوکالا</h1>
              <p className="text-xs text-slate-500">پخش عمده لوازم جانبی موبایل لیام</p>
            </div>
          </div>
          <nav className="flex items-center gap-3 text-sm font-medium">
            <Link
              href="/dashboard"
              className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              پنل همکاران
            </Link>
            <Link
              href="/admin"
              className="rounded-lg px-3 py-2 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              پنل مدیریت
            </Link>
            <Link
              href="/login"
              className="rounded-xl bg-blue-600 px-4 py-2 text-white shadow-sm transition hover:bg-blue-700"
            >
              ورود / ثبت‌نام
            </Link>
          </nav>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-16 text-center">
        <h2 className="text-3xl font-bold leading-snug text-slate-900 sm:text-4xl">
          سامانه جامع فروش عمده لوازم جانبی موبایل لیام
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-base leading-8 text-slate-600">
          قیمت‌گذاری چندسطحی لحظه‌ای بر اساس نرخ درهم، کیف پول و دفتر کل دوطرفه،
          پرداخت نقدی و چکی تا ۱۰۰ روز، شبکه فروش با پورسانت دو سطحی و اتصال به ربات تلگرام.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href="/login"
            className="rounded-xl bg-blue-600 px-7 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
          >
            ورود همکاران با شماره موبایل
          </Link>
          <Link
            href="/dashboard"
            className="rounded-xl border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ورود به پنل مشتری
          </Link>
          <Link
            href="/admin"
            className="rounded-xl border border-slate-300 bg-white px-7 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            ورود به پنل مدیریت
          </Link>
        </div>

        <div className="mt-14 grid gap-4 text-right sm:grid-cols-2 lg:grid-cols-4">
          {[
            { title: 'قیمت‌گذاری ۳ سطحی', desc: 'محاسبه خودکار قیمت نقدی و چکی بر اساس سطح مشتری و گرد کردن ۱۰۰۰ تومانی' },
            { title: 'کیف پول و دفتر کل', desc: 'حسابداری دوطرفه، اعتبار منفی کنترل‌شده و جلوگیری از تراکنش تکراری' },
            { title: 'چک کاغذی و دیجیتال', desc: 'پشتیبانی از تسویه ترکیبی چندچکه تا سررسید حداکثر ۱۰۰ روزه' },
            { title: 'شبکه فروش و پورسانت', desc: 'ساختار درختی ضد چرخه با پورسانت ۵٪ سطح اول و ۳٪ سطح دوم' },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
