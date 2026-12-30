'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useCart } from '@/lib/cart';
import { getAccessToken, getStoredUser } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { formatNumber } from '@/lib/format';

const emptyCustomer = { fullName: '', shopName: '', phone: '', province: '', city: '', address: '', postalCode: '', notes: '' };

export default function CheckoutPage() {
  const { items, count, ready, clearCart } = useCart();
  const [user, setUser] = useState<any>(null);
  const [customer, setCustomer] = useState(emptyCustomer);
  const [pricingBasis, setPricingBasis] = useState<'CASH' | 'CHEQUE'>('CASH');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<{ reference?: string; orderNumber?: string; message?: string } | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    if (stored) setCustomer((current) => ({ ...current, fullName: stored.fullName || '', shopName: stored.shopName || '', phone: stored.phone || '' }));
    const token = getAccessToken();
    if (!token) return;
    fetch(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${token}` } })
      .then(async (response) => { if (response.ok) setUser(await response.json()); })
      .catch(() => setUser(null));
  }, []);

  const hasQuotationItems = items.some((item) => item.kind !== 'catalog');
  const fullCheckout = Boolean(user?.status === 'APPROVED' && !hasQuotationItems);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy || !items.length) return;
    setBusy(true); setError(''); setResult(null);
    try {
      const token = getAccessToken();
      const response = await fetch(getApiUrl(fullCheckout ? '/orders' : '/orders/intake'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
        body: JSON.stringify({
          ...customer,
          ...(fullCheckout ? { pricingBasis } : {}),
          items: items.map((item) => ({ modelId: item.productId, sku: item.sku, name: item.name, variantId: item.variantId, variantLabel: item.variantLabel, quantity: item.quantity })),
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'ثبت سفارش انجام نشد.');
      setResult(data);
      clearCart();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'ارتباط با سامانه برقرار نشد.');
    } finally { setBusy(false); }
  }

  if (result) return <main className="min-h-screen bg-slate-50 px-6 py-16" dir="rtl"><div className="mx-auto max-w-xl card p-8 text-center"><div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-2xl text-emerald-700">✓</div><h1 className="mt-5 text-2xl font-black text-ink">سفارش شما ثبت شد</h1><p className="mt-3 text-sm leading-7 text-muted">{result.message || 'درخواست شما برای بررسی تیم فروش ثبت شد.'}</p>{result.orderNumber && <p className="mt-4 rounded-xl bg-brand-50 p-4 text-sm font-bold text-brand-800">شماره سفارش: <span dir="ltr">{result.orderNumber}</span></p>}{result.reference && <p className="mt-4 rounded-xl bg-brand-50 p-4 text-sm font-bold text-brand-800">کد پیگیری: <span dir="ltr">{result.reference}</span></p>}<div className="mt-6 flex justify-center gap-3">{result.orderNumber && <Link href="/orders" className="btn-primary">پیگیری سفارش و پرداخت</Link>}<Link href="/shop" className="btn-outline">ادامه خرید</Link></div></div></main>;

  return <main className="min-h-screen bg-slate-50 py-8 sm:py-12" dir="rtl"><div className="container-page max-w-5xl">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold text-brand-700">تکمیل سفارش</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">{fullCheckout ? 'ثبت سفارش و فاکتور' : 'درخواست استعلام و سفارش'}</h1><p className="mt-2 text-sm text-muted">{formatNumber(count)} کالا در سبد شماست.</p></div><Link href="/cart" className="btn-outline">بازگشت به سبد</Link></div>
    {!ready ? <div className="card mt-8 p-10 text-center text-sm text-muted">در حال بارگذاری…</div> : items.length === 0 ? <div className="card mt-8 p-16 text-center"><p className="text-muted">سبد شما خالی است.</p><Link href="/shop" className="btn-primary mt-5">رفتن به فروشگاه</Link></div> : <div className="mt-8 grid items-start gap-6 lg:grid-cols-[1fr_300px]">
      <form onSubmit={submit} className="card p-5 sm:p-6">
        {!fullCheckout && <div className="mb-5 rounded-xl bg-amber-50 p-4 text-xs leading-6 text-amber-800">{user ? 'حساب شما برای صدور فاکتور تایید نشده است؛ درخواست استعلام ثبت می‌شود.' : 'برای پرداخت آنلاین باید وارد حساب تاییدشده شوید. فعلاً می‌توانید درخواست استعلام را برای گلس یا مدل سفارشی ثبت کنید.'}</div>}
        <h2 className="text-lg font-extrabold text-ink">اطلاعات گیرنده و ارسال</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {([['fullName', 'نام و نام خانوادگی', true], ['shopName', 'نام فروشگاه', false], ['phone', 'شماره موبایل', true], ['province', 'استان', false], ['city', 'شهر', false], ['postalCode', 'کد پستی', false], ['address', 'نشانی کامل', true]] as const).map(([key, label, required]) => <label key={key} className={key === 'address' ? 'sm:col-span-2' : ''}><span className="mb-1 block text-xs font-bold text-slate-600">{label}</span><input required={required} dir={key === 'phone' || key === 'postalCode' ? 'ltr' : undefined} value={customer[key]} onChange={(event) => setCustomer((current) => ({ ...current, [key]: event.target.value }))} className="input" /></label>)}
          <label className="sm:col-span-2"><span className="mb-1 block text-xs font-bold text-slate-600">توضیحات سفارش</span><textarea value={customer.notes} onChange={(event) => setCustomer((current) => ({ ...current, notes: event.target.value }))} className="input min-h-24" /></label>
        </div>
        {fullCheckout && <div className="mt-6 rounded-xl border border-slate-200 p-4"><h3 className="text-sm font-extrabold text-ink">روش محاسبه فاکتور</h3><div className="mt-3 grid gap-2 sm:grid-cols-2"><label className="flex items-center gap-2 text-xs"><input type="radio" name="pricingBasis" checked={pricingBasis === 'CASH'} onChange={() => setPricingBasis('CASH')} /> نقدی</label><label className="flex items-center gap-2 text-xs"><input type="radio" name="pricingBasis" checked={pricingBasis === 'CHEQUE'} onChange={() => setPricingBasis('CHEQUE')} /> چکی</label></div><p className="mt-2 text-[11px] leading-5 text-muted">قیمت‌ها در سرور و بر اساس سطح حساب شما محاسبه می‌شوند؛ مبلغ از مرورگر ارسال نمی‌شود.</p></div>}
        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-xs text-red-700">{error}</p>}
        <button disabled={busy} className="btn-primary mt-6 w-full disabled:opacity-50">{busy ? 'در حال ثبت…' : fullCheckout ? 'ثبت سفارش و دریافت فاکتور' : 'ثبت درخواست استعلام'}</button>
      </form>
      <aside className="card p-5"><h2 className="font-extrabold text-ink">خلاصه سبد</h2><div className="mt-4 max-h-72 space-y-3 overflow-auto">{items.map((item) => <div key={item.key} className="border-b border-slate-100 pb-3 text-xs"><p className="font-bold text-ink">{item.name}</p><p className="mt-1 text-slate-500">{item.variantLabel} · {formatNumber(item.quantity)} عدد</p></div>)}</div><p className="mt-4 text-[11px] leading-5 text-muted">پس از ثبت، وضعیت سفارش و مراحل تأیید را از پنل سفارش‌ها پیگیری کنید.</p></aside>
    </div>}
  </div></main>;
}
