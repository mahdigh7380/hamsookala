'use client';

import Link from 'next/link';

export default function AdminError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12" dir="rtl">
      <div className="w-full max-w-lg rounded-2xl border border-red-100 bg-white p-8 text-center shadow-sm">
        <h1 className="text-xl font-black text-ink">خطا در صفحه مدیریت</h1>
        <p className="mt-3 text-sm leading-7 text-muted">
          بارگذاری این بخش انجام نشد. اطلاعات شما حذف نشده است؛ تلاش مجدد کنید یا به صفحه ورود مدیر برگردید.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <button onClick={reset} className="btn-primary">تلاش مجدد</button>
          <Link href="/admin" className="btn-outline">ورود دوباره به مدیریت</Link>
          <Link href="/" className="btn-outline">بازگشت به صفحه اصلی</Link>
        </div>
      </div>
    </main>
  );
}
