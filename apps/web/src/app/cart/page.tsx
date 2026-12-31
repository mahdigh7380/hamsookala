'use client';

import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { formatNumber } from '@/lib/format';
import { Icon } from '@/components/icons';

export default function CartPage() {
  const { items, count, ready, updateQuantity, removeItem, clearCart } = useCart();
  return (
    <main className="min-h-screen bg-slate-50 py-8 sm:py-12" dir="rtl">
      <div className="container-page">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold text-brand-700">خرید عمده</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">سبد سفارش</h1><p className="mt-2 text-sm text-muted">تعداد هر مدل را ویرایش کنید و سپس برای ثبت سفارش ادامه دهید.</p></div>
          <Link href="/shop" className="btn-outline"><Icon name="arrow-left" className="h-4 w-4" /> ادامه خرید لوازم جانبی</Link>
        </div>
        {!ready ? <div className="card mt-8 p-10 text-center text-sm text-muted">در حال بارگذاری سبد…</div> : items.length === 0 ? (
          <div className="card mt-8 py-20 text-center"><Icon name="cart" className="mx-auto h-12 w-12 text-slate-300" /><h2 className="mt-4 text-lg font-extrabold text-ink">سبد شما خالی است</h2><p className="mt-2 text-sm text-muted">از کاتالوگ لوازم جانبی یا بخش گلس انتخاب کنید.</p><div className="mt-6 flex justify-center gap-3"><Link href="/shop" className="btn-primary">فروشگاه لوازم جانبی</Link><Link href="/glass" className="btn-outline">سفارش گلس</Link></div></div>
        ) : (
          <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_320px]">
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-slate-100 p-5"><h2 className="font-extrabold text-ink">{formatNumber(count)} کالا در سبد</h2><button onClick={clearCart} className="text-xs text-red-500">خالی کردن سبد</button></div>
              <div className="divide-y divide-slate-100">
                {items.map((item) => <article key={item.key} className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center">
                  <img src={item.image || (item.kind === 'glass' ? '/glass-hero.jpg' : '/hero-wholesale.jpg')} alt="" className="h-24 w-24 shrink-0 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 className="text-sm font-extrabold text-ink">{item.name}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] text-slate-500">{item.kind === 'catalog' ? 'لوازم جانبی' : item.kind === 'glass' ? 'گلس' : 'سفارش سفارشی'}</span></div><p className="mt-1 text-xs text-slate-500">{item.variantLabel}</p><p className="mt-1 text-[11px] text-slate-400">کد کالا: <span dir="ltr">{item.sku}</span></p></div>
                  <div className="flex items-center gap-3"><label className="text-xs text-slate-500">تعداد<input type="number" min={1} max={100000} value={item.quantity} onChange={(event) => updateQuantity(item.key, Number(event.target.value))} className="input mt-1 h-10 w-28" /></label><button onClick={() => removeItem(item.key)} className="text-xs font-bold text-red-500">حذف</button></div>
                </article>)}
              </div>
            </section>
            <aside className="card p-5 lg:sticky lg:top-24"><h2 className="text-lg font-extrabold text-ink">مرحله بعدی</h2><p className="mt-3 text-xs leading-6 text-muted">برای حساب تاییدشده، سفارش لوازم جانبی با فاکتور و روش پرداخت ثبت می‌شود. گلس و مدل‌های سفارشی برای استعلام قیمت جداگانه بررسی می‌شوند.</p><Link href="/checkout" className="btn-primary mt-5 w-full">ادامه و ثبت سفارش</Link><Link href="/glass" className="btn-outline mt-2 w-full">افزودن گلس</Link></aside>
          </div>
        )}
      </div>
    </main>
  );
}
