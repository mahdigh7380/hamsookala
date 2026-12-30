'use client';

import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { formatNumber } from '@/lib/format';
import { Icon } from './icons';

export function CartSummary({ compact = false }: { compact?: boolean }) {
  const { items, count, updateQuantity, removeItem } = useCart();
  return (
    <div>
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
        <h2 className="flex items-center gap-2 text-base font-extrabold text-ink"><Icon name="cart" className="h-5 w-5 text-brand-600" /> سبد سفارش</h2>
        <span className="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700">{formatNumber(count)} کالا</span>
      </div>
      <div className={compact ? 'max-h-80 overflow-y-auto p-4' : 'p-4'}>
        {items.length === 0 ? <p className="py-8 text-center text-xs text-slate-400">سبد سفارش خالی است.</p> : items.map((item) => (
          <div key={item.key} className="mb-3 rounded-xl bg-slate-50 p-3">
            <div className="flex items-start justify-between gap-2">
              <div><p className="text-xs font-bold leading-5 text-ink">{item.name}</p><p className="mt-1 text-[11px] text-slate-400">{item.variantLabel}</p></div>
              <button type="button" onClick={() => removeItem(item.key)} className="text-xs text-red-500" aria-label={`حذف ${item.name}`}>حذف</button>
            </div>
            <div className="mt-2 flex items-center justify-between gap-2">
              <input type="number" min={1} max={100000} value={item.quantity} onChange={(event) => updateQuantity(item.key, Number(event.target.value))} className="input h-8 w-24 py-0 text-xs" aria-label={`ویرایش تعداد ${item.name}`} />
              <span className="text-xs text-muted">{formatNumber(item.quantity)} عدد</span>
            </div>
          </div>
        ))}
      </div>
      <div className="border-t border-slate-100 p-4">
        <Link href="/checkout" className="btn-primary w-full">ادامه و ثبت سفارش</Link>
        <Link href="/cart" className="btn-outline mt-2 w-full !py-2 text-xs">ویرایش سبد</Link>
        <p className="mt-3 text-center text-[11px] leading-5 text-slate-400">قیمت نهایی و روش پرداخت پس از ثبت سفارش محاسبه می‌شود.</p>
      </div>
    </div>
  );
}
