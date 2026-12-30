'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getAccessToken } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { money, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/order-labels';

const STAFF = ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT', 'WAREHOUSE_OPERATOR', 'SALES_MANAGER'];

export default function AdminOrdersPage() {
  const [token, setToken] = useState('');
  const [user, setUser] = useState<any>(null);
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [trackingCode, setTrackingCode] = useState('');
  const [discount, setDiscount] = useState('0');

  const load = useCallback(async (authToken: string) => {
    const response = await fetch(getApiUrl('/orders/admin'), { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) throw new Error('دسترسی مدیریت سفارش‌ها لازم است');
    const data = await response.json();
    setOrders(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    const stored = getAccessToken() || '';
    setToken(stored);
    if (!stored) { setLoading(false); return; }
    fetch(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${stored}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('دسترسی مدیریت لازم است');
        const current = await response.json();
        if (!STAFF.includes(current.role)) throw new Error('این نقش دسترسی مدیریت سفارش ندارد');
        setUser(current); await load(stored);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'خطا در دسترسی')).finally(() => setLoading(false));
  }, [load]);

  function openOrder(order: any) {
    setSelected(order); setTrackingCode(''); setDiscount(String(order.invoices?.[0]?.discountToman || 0)); setError(''); setMessage('');
  }

  async function action(path: string, body?: unknown) {
    if (!token) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl(path), { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: body === undefined ? undefined : JSON.stringify(body) });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'عملیات انجام نشد');
      setMessage('عملیات با موفقیت انجام شد.'); await load(token); setSelected(null);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در عملیات'); }
    finally { setBusy(false); }
  }

  if (loading) return <main className="min-h-screen bg-slate-50 p-16 text-center text-sm text-muted">در حال بارگذاری سفارش‌ها…</main>;
  if (!user) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود تیم فروش و انبار</h1><p className="mt-3 text-sm leading-7 text-muted">{error || 'برای مدیریت سفارش‌ها با نقش مجاز وارد شوید.'}</p><Link href="/admin" className="btn-primary mt-6">ورود مدیریت</Link></div></main>;

  const canVerify = ['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT'].includes(user.role);
  return <main className="min-h-screen bg-slate-50 py-8" dir="rtl"><div className="container-page max-w-7xl">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold text-brand-700">مدیریت همسوکالا</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">سفارش‌ها، پرداخت و ارسال</h1><p className="mt-2 text-sm text-muted">نقش: {user.role} · بررسی فاکتور، تایید پرداخت، جمع‌آوری و ارسال</p></div><div className="flex gap-2"><Link href="/admin" className="btn-outline">داشبورد</Link><Link href="/admin/catalog" className="btn-outline">کاتالوگ</Link></div></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</p>}
    <div className="mt-8 grid items-start gap-6 xl:grid-cols-[1fr_420px]">
      <section className="space-y-3">{orders.length === 0 ? <div className="card p-16 text-center text-muted">سفارشی ثبت نشده است.</div> : orders.map((order) => <article key={order.id} className="card p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs text-slate-400" dir="ltr">{order.orderNumber}</p><p className="mt-1 text-sm font-bold text-ink">{order.fullName || 'مشتری'} · {order.phone} · {money(order.invoices?.[0]?.finalAmountToman)} تومان</p></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{orderStatusLabel(order.status)}</span></div><button onClick={() => openOrder(order)} className="btn-outline mt-3 !py-2 text-xs">باز کردن سفارش</button></article>)}</section>
      <aside className="card p-5 xl:sticky xl:top-6">{!selected ? <><h2 className="text-lg font-extrabold text-ink">انتخاب سفارش</h2><p className="mt-3 text-xs leading-6 text-muted">برای مشاهده اقلام، فاکتور و انجام مراحل سفارش یکی را انتخاب کنید.</p></> : <div><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-slate-400" dir="ltr">{selected.orderNumber}</p><h2 className="mt-1 text-lg font-extrabold text-ink">جزئیات سفارش</h2></div><button onClick={() => setSelected(null)} className="text-xs text-slate-400">بستن</button></div><span className="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{orderStatusLabel(selected.status)}</span>
        <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs leading-6 text-slate-600"><p className="font-bold text-ink">{selected.fullName} · {selected.phone}</p><p>{selected.province} {selected.city}</p><p>{selected.address}</p></div>
        <div className="mt-4 space-y-2">{selected.items?.map((item: any) => <div key={item.id} className="rounded-xl border border-slate-100 p-3 text-xs"><p className="font-bold text-ink">{item.name} <span dir="ltr">({item.sku})</span></p><p className="mt-1 text-slate-500">{item.variantLabel || 'استاندارد'} · {item.quantity} عدد · {money(item.lineTotalToman)} تومان</p></div>)}</div>
        {selected.invoices?.[0] && <div className="mt-4 rounded-xl border border-slate-200 p-4 text-xs"><p className="font-bold">فاکتور {selected.invoices[0].invoiceNumber}</p><div className="mt-2 flex justify-between"><span>مجموع</span><strong>{money(selected.invoices[0].subtotalToman)}</strong></div><div className="mt-1 flex justify-between"><span>تخفیف</span><strong>{money(selected.invoices[0].discountToman)}</strong></div><div className="mt-1 flex justify-between"><span>قابل پرداخت</span><strong>{money(selected.invoices[0].finalAmountToman)} تومان</strong></div><div className="mt-1 flex justify-between"><span>پرداخت‌شده</span><strong>{money(selected.invoices[0].paidAmountToman)}</strong></div></div>}
        {selected.status === 'PENDING_REVIEW' && <button disabled={busy} onClick={() => action(`/orders/${selected.id}/review`)} className="btn-primary mt-4 w-full">بررسی و ارسال فاکتور برای مشتری</button>}
        {!['COMPLETED', 'CANCELLED', 'SHIPPED'].includes(selected.status) && <div className="mt-4 rounded-xl border border-slate-200 p-3"><label className="text-xs font-bold text-slate-600">تخفیف برای نسخه جدید (تومان)<input dir="ltr" value={discount} onChange={(event) => setDiscount(event.target.value)} className="input mt-2" /></label><button disabled={busy} onClick={() => action(`/orders/${selected.id}/revise`, { discountToman: discount })} className="btn-outline mt-2 w-full !py-2 text-xs">ایجاد نسخه جدید و نیاز به تایید مشتری</button></div>}
        {selected.invoices?.[0]?.payments?.length > 0 && <div className="mt-4"><h3 className="text-sm font-extrabold text-ink">پرداخت‌ها</h3><div className="mt-2 space-y-2">{selected.invoices[0].payments.map((payment: any) => <div key={payment.id} className="rounded-xl bg-slate-50 p-3 text-xs"><div className="flex justify-between gap-2"><span>{paymentMethodLabel(payment.method)} · {money(payment.amountToman)} تومان</span><strong>{paymentStatusLabel(payment.status)}</strong></div>{canVerify && payment.status === 'PENDING' && <div className="mt-2 grid grid-cols-2 gap-2"><button disabled={busy} onClick={() => action(`/orders/payments/${payment.id}/verify`)} className="btn-primary !py-2 text-xs">تایید پرداخت</button><button disabled={busy} onClick={() => { if (window.confirm('پرداخت ثبت‌شده رد شود؟')) action(`/orders/payments/${payment.id}/reject`); }} className="btn-outline !py-2 text-xs !text-red-700">رد پرداخت</button></div>}</div>)}</div></div>}
        {selected.status === 'PAYMENT_VERIFIED' && <button disabled={busy} onClick={() => action(`/orders/${selected.id}/picking`)} className="btn-primary mt-4 w-full">شروع جمع‌آوری کالا</button>}
        {selected.status === 'PICKING' && <div className="mt-4"><label className="text-xs font-bold text-slate-600">کد رهگیری<input required value={trackingCode} onChange={(event) => setTrackingCode(event.target.value)} className="input mt-2" dir="ltr" /></label><button disabled={busy || !trackingCode.trim()} onClick={() => action(`/orders/${selected.id}/ship`, { trackingCode })} className="btn-primary mt-2 w-full">ثبت ارسال به مشتری</button></div>}
        {selected.status === 'SHIPPED' && <p className="mt-4 rounded-xl bg-blue-50 p-3 text-xs text-blue-800">ارسال انجام شد؛ منتظر تایید دریافت مشتری بمانید.</p>}
      </div>}</aside>
    </div>
  </div></main>;
}
