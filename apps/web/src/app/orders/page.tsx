'use client';

import { useCallback, useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { getAccessToken } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { invoiceStatusLabel, money, orderStatusLabel, paymentMethodLabel, paymentStatusLabel } from '@/lib/order-labels';

const methods = [
  { id: 'WALLET', label: 'کیف پول' },
  { id: 'CARD_TO_CARD', label: 'کارت‌به‌کارت' },
  { id: 'CHEQUE_PAPER', label: 'چک کاغذی' },
  { id: 'CHEQUE_DIGITAL', label: 'چک دیجیتال' },
  { id: 'COMBINED', label: 'ترکیبی (کیف پول + چک)' },
];

export default function CustomerOrdersPage() {
  const [token, setToken] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [selected, setSelected] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [method, setMethod] = useState('WALLET');
  const [amount, setAmount] = useState('');
  const [cashAmount, setCashAmount] = useState('');
  const [chequeAmount, setChequeAmount] = useState('');
  const [dueDate, setDueDate] = useState('');
  const [receiptUrl, setReceiptUrl] = useState('');

  const load = useCallback(async (authToken: string) => {
    const response = await fetch(getApiUrl('/orders/me'), { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) throw new Error('دریافت سفارش‌ها انجام نشد');
    const data = await response.json();
    setOrders(Array.isArray(data) ? data : []);
  }, []);

  useEffect(() => {
    const stored = getAccessToken() || '';
    setToken(stored);
    if (!stored) { setLoading(false); return; }
    load(stored).catch((caught) => setError(caught instanceof Error ? caught.message : 'خطا در دریافت سفارش‌ها')).finally(() => setLoading(false));
  }, [load]);

  function openOrder(order: any) {
    setSelected(order); setError(''); setMessage('');
    const invoice = order.invoices?.[0];
    const remaining = Math.max(0, Number(invoice?.finalAmountToman || 0) - Number(invoice?.paidAmountToman || 0));
    setAmount(String(remaining)); setCashAmount(''); setChequeAmount(''); setDueDate(''); setReceiptUrl(''); setMethod('WALLET');
  }

  async function action(path: string, body?: unknown) {
    if (!token) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl(path), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'عملیات انجام نشد');
      setMessage('عملیات با موفقیت انجام شد.');
      await load(token); setSelected(null);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'خطا در عملیات'); }
    finally { setBusy(false); }
  }

  async function submitPayment(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    const body: Record<string, unknown> = { method, amountToman: amount };
    if (receiptUrl) body.receiptUrl = receiptUrl;
    if (method === 'COMBINED') {
      body.cashAmountToman = cashAmount;
      body.cheques = [{ amountToman: chequeAmount, dueDate }];
    } else if (method.startsWith('CHEQUE')) body.cheques = [{ amountToman: chequeAmount, dueDate }];
    await action(`/orders/${selected.id}/payments`, body);
  }

  if (loading) return <main className="min-h-screen bg-slate-50 p-16 text-center text-sm text-muted">در حال بارگذاری سفارش‌ها…</main>;
  if (!token) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود به پنل سفارش‌ها</h1><p className="mt-3 text-sm leading-7 text-muted">برای مشاهده فاکتور، تایید سفارش، پرداخت و پیگیری ارسال وارد شوید.</p><Link href="/login" className="btn-primary mt-6">ورود با موبایل</Link></div></main>;

  return <main className="min-h-screen bg-slate-50 py-8 sm:py-12" dir="rtl"><div className="container-page max-w-6xl">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold text-brand-700">پنل مشتری / همکار</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">سفارش‌ها و فاکتورها</h1><p className="mt-2 text-sm text-muted">تایید نسخه فاکتور، ثبت پرداخت و تایید دریافت کالا در همین بخش انجام می‌شود.</p></div><div className="flex gap-2"><Link href="/cart" className="btn-outline">سبد سفارش</Link><Link href="/dashboard" className="btn-outline">پنل کاربری</Link></div></div>
    {error && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}{message && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</p>}
    <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
      <section className="space-y-4">{orders.length === 0 ? <div className="card p-16 text-center"><p className="text-muted">هنوز سفارشی ثبت نشده است.</p><Link href="/shop" className="btn-primary mt-5">رفتن به فروشگاه</Link></div> : orders.map((order) => <article key={order.id} className="card p-5"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs text-slate-400" dir="ltr">{order.orderNumber}</p><h2 className="mt-1 text-lg font-extrabold text-ink">{order.items?.length || 0} مدل · {money(order.invoices?.[0]?.finalAmountToman)} تومان</h2></div><span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{orderStatusLabel(order.status)}</span></div><div className="mt-4 flex flex-wrap gap-3"><button onClick={() => openOrder(order)} className="btn-primary !py-2 text-xs">جزئیات و اقدام</button>{order.trackingCode && <span className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">رهگیری: <span dir="ltr">{order.trackingCode}</span></span>}</div></article>)}</section>
      <aside className="card p-5 lg:sticky lg:top-24">{!selected ? <><h2 className="text-lg font-extrabold text-ink">انتخاب سفارش</h2><p className="mt-3 text-xs leading-6 text-muted">برای دیدن اقلام، فاکتور، پرداخت و اقدامات بعدی یکی از سفارش‌ها را انتخاب کنید.</p></> : <div><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-slate-400" dir="ltr">{selected.orderNumber}</p><h2 className="mt-1 text-lg font-extrabold text-ink">جزئیات سفارش</h2></div><button onClick={() => setSelected(null)} className="text-xs text-slate-400">بستن</button></div><span className="mt-3 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-bold text-brand-700">{orderStatusLabel(selected.status)}</span>
        <div className="mt-5 space-y-2">{selected.items?.map((item: any) => <div key={item.id} className="rounded-xl bg-slate-50 p-3 text-xs"><p className="font-bold text-ink">{item.name}</p><p className="mt-1 text-slate-500">{item.variantLabel || 'استاندارد'} · {item.quantity} عدد · {money(item.lineTotalToman)} تومان</p></div>)}</div>
        {selected.invoices?.[0] && <div className="mt-5 rounded-xl border border-slate-200 p-4 text-xs"><div className="flex justify-between"><span>مبلغ فاکتور</span><strong>{money(selected.invoices[0].finalAmountToman)} تومان</strong></div><div className="mt-2 flex justify-between"><span>پرداخت‌شده</span><strong>{money(selected.invoices[0].paidAmountToman)} تومان</strong></div><div className="mt-2 flex justify-between"><span>وضعیت فاکتور</span><strong>{invoiceStatusLabel(selected.invoices[0].status)}</strong></div></div>}
        {selected.invoices?.[0]?.payments?.length > 0 && <div className="mt-5 rounded-xl bg-slate-50 p-4"><h3 className="text-xs font-extrabold text-ink">پرداخت‌های ثبت‌شده</h3><div className="mt-2 space-y-2">{selected.invoices[0].payments.map((payment: any) => <div key={payment.id} className="border-t border-slate-200 pt-2 text-xs"><div className="flex justify-between gap-2"><span>{paymentMethodLabel(payment.method)} · {money(payment.amountToman)} تومان</span><strong className={payment.status === 'REJECTED' ? 'text-red-700' : payment.status === 'VERIFIED' ? 'text-emerald-700' : 'text-amber-700'}>{paymentStatusLabel(payment.status)}</strong></div>{payment.notes && <p className="mt-1 leading-5 text-slate-500">{payment.notes}</p>}</div>)}</div></div>}
        {selected.status === 'PENDING_CUSTOMER_CONFIRM' && <button disabled={busy} onClick={() => action(`/orders/${selected.id}/confirm`)} className="btn-primary mt-5 w-full">تایید نسخه فعلی فاکتور</button>}
        {selected.status === 'APPROVED_FOR_PAYMENT' && <form onSubmit={submitPayment} className="mt-5 border-t border-slate-100 pt-5"><h3 className="text-sm font-extrabold text-ink">ثبت پرداخت</h3><label className="mt-3 block text-xs font-bold text-slate-600">روش پرداخت<select value={method} onChange={(event) => setMethod(event.target.value)} className="input mt-2">{methods.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label><label className="mt-3 block text-xs font-bold text-slate-600">مبلغ پرداخت (تومان)<input required dir="ltr" value={amount} onChange={(event) => setAmount(event.target.value)} className="input mt-2" /></label>{method === 'CARD_TO_CARD' && <label className="mt-3 block text-xs font-bold text-slate-600">آدرس رسید<input value={receiptUrl} onChange={(event) => setReceiptUrl(event.target.value)} className="input mt-2" dir="ltr" /></label>}{method === 'COMBINED' && <label className="mt-3 block text-xs font-bold text-slate-600">بخش کیف پول/نقدی<input required dir="ltr" value={cashAmount} onChange={(event) => setCashAmount(event.target.value)} className="input mt-2" /></label>}{method.startsWith('CHEQUE') || method === 'COMBINED' ? <div className="mt-3 grid gap-3"><label className="text-xs font-bold text-slate-600">مبلغ چک<input required dir="ltr" value={chequeAmount} onChange={(event) => setChequeAmount(event.target.value)} className="input mt-2" /></label><label className="text-xs font-bold text-slate-600">سررسید چک<input required type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} className="input mt-2" /></label></div> : null}<p className="mt-2 text-[11px] leading-5 text-muted">پرداخت کارت‌به‌کارت و چک پس از بررسی مدیر تایید می‌شود. کیف پول نیز پس از تایید حسابدار کسر می‌شود.</p><button disabled={busy} className="btn-primary mt-4 w-full">{busy ? 'در حال ثبت…' : 'ثبت پرداخت برای تایید'}</button></form>}
        {selected.status === 'SHIPPED' && <button disabled={busy} onClick={() => action(`/orders/${selected.id}/delivery-confirm`)} className="btn-primary mt-5 w-full">تایید دریافت کالا</button>}
        {selected.status === 'PENDING_REVIEW' && <p className="mt-5 rounded-xl bg-amber-50 p-3 text-xs leading-6 text-amber-800">مدیر سفارش را بررسی می‌کند؛ پس از آن می‌توانید فاکتور را تایید کنید.</p>}
        {selected.status === 'PAYMENT_SUBMITTED' && <p className="mt-5 rounded-xl bg-blue-50 p-3 text-xs leading-6 text-blue-800">پرداخت شما ثبت شد و در انتظار تایید مدیر/حسابدار است.</p>}
        {selected.status === 'PAYMENT_VERIFIED' && <p className="mt-5 rounded-xl bg-emerald-50 p-3 text-xs leading-6 text-emerald-800">پرداخت تایید شد؛ سفارش برای جمع‌آوری کالا آماده است.</p>}
        {selected.status === 'PICKING' && <p className="mt-5 rounded-xl bg-blue-50 p-3 text-xs leading-6 text-blue-800">کالا در حال جمع‌آوری است؛ کد رهگیری پس از ارسال نمایش داده می‌شود.</p>}
      </div>}</aside>
    </div>
  </div></main>;
}
