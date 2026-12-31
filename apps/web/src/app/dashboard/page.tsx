'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getAccessToken, getStoredUser, notifyAuthChanged } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { money, orderStatusLabel } from '@/lib/order-labels';
import { userDisplayName, userStatusLabel, userUsername } from '@/lib/user-labels';
import { ProductCard } from '@/components/product-card';
import { Icon } from '@/components/icons';
import { RewardCard } from '@/components/reward-card';

type Tab = 'overview' | 'products' | 'orders' | 'wallet' | 'referral';
type ReferralNode = {
  id: string;
  username?: string;
  fullName?: string | null;
  shopName?: string | null;
  status?: string;
  isSample?: boolean;
  children?: ReferralNode[];
};

function ReferralTreeNode({ node, depth = 0 }: { node: ReferralNode; depth?: number }) {
  return (
    <li className={depth ? 'relative pr-5' : ''}>
      <div className="rounded-xl border border-slate-200 bg-white p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div><strong className="block text-sm text-ink" dir="ltr">{userUsername(node)}</strong><span className="mt-1 block text-xs text-muted">{node.fullName || node.shopName || 'کاربر همسوکالا'}</span>{node.shopName && node.fullName && <span className="mt-0.5 block text-[11px] text-slate-400">{node.shopName}</span>}</div>
          <div className="flex items-center gap-2">{node.isSample && <span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-bold text-amber-700">نمونه</span>}{node.status && <span className="rounded-full bg-slate-50 px-2 py-1 text-[10px] text-slate-600">{userStatusLabel(node.status)}</span>}</div>
        </div>
      </div>
      {node.children?.length ? <ul className="mt-2 space-y-2 border-r border-dashed border-brand-200 pr-3">{node.children.map((child) => <ReferralTreeNode key={child.id} node={child} depth={depth + 1} />)}</ul> : null}
    </li>
  );
}

export default function CustomerDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('overview');
  const [user, setUser] = useState<any>(null);
  const [token, setToken] = useState('');
  const [products, setProducts] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [wallet, setWallet] = useState<any>(null);
  const [referral, setReferral] = useState<any>(null);
  const [reward, setReward] = useState<any>(null);
  const [rewardBusy, setRewardBusy] = useState(false);
  const [rewardMessage, setRewardMessage] = useState('');
  const [referralMode, setReferralMode] = useState<'real' | 'sample'>('real');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (authToken: string) => {
    const headers = { Authorization: `Bearer ${authToken}` };
    const [meResponse, productsResponse, ordersResponse, walletResponse, referralResponse, rewardResponse] = await Promise.all([
      fetch(getApiUrl('/auth/me'), { headers }).catch(() => null),
      fetch(getApiUrl('/products/catalog?limit=100'), { headers }).catch(() => null),
      fetch(getApiUrl('/orders/me'), { headers }).catch(() => null),
      fetch(getApiUrl('/wallet/me'), { headers }).catch(() => null),
      fetch(getApiUrl(`/referral/me/tree?mode=${referralMode}`), { headers }).catch(() => null),
      fetch(getApiUrl('/rewards/me'), { headers }).catch(() => null),
    ]);
    if (meResponse?.ok) {
      const me = await meResponse.json();
      setUser(me);
      window.localStorage.setItem('hamsookala_user', JSON.stringify(me));
    } else if (meResponse) {
      throw new Error('اطلاعات حساب شما دریافت نشد');
    }
    if (productsResponse?.ok) {
      const data = await productsResponse.json();
      setProducts(Array.isArray(data) ? data : data.items || []);
    }
    if (ordersResponse?.ok) setOrders(await ordersResponse.json());
    if (walletResponse?.ok) setWallet(await walletResponse.json());
    if (referralResponse?.ok) setReferral(await referralResponse.json());
    if (rewardResponse?.ok) setReward(await rewardResponse.json());
  }, [referralMode]);

  useEffect(() => {
    const storedToken = getAccessToken() || '';
    const storedUser = getStoredUser();
    setToken(storedToken);
    if (storedUser) setUser(storedUser);
    if (!storedToken) { setLoading(false); return; }
    setLoading(true);
    load(storedToken).catch((caught) => setError(caught instanceof Error ? caught.message : 'دریافت اطلاعات پنل انجام نشد')).finally(() => setLoading(false));
  }, [load]);

  const filteredProducts = useMemo(() => {
    const normalized = search.trim().toLocaleLowerCase('fa');
    if (!normalized) return products;
    return products.filter((product) => [product.name, product.sku, product.brand, product.model, ...Object.values(product.attributes || {})].join(' ').toLocaleLowerCase('fa').includes(normalized));
  }, [products, search]);

  const completedOrders = orders.filter((order) => order.status === 'COMPLETED').length;
  const paidTotal = orders.reduce((total, order) => total + Number(order.invoices?.[0]?.paidAmountToman || 0), 0);

  async function evaluateReward() {
    if (!token) return;
    setRewardBusy(true); setRewardMessage(''); setError('');
    try {
      const response = await fetch(getApiUrl('/rewards/me/evaluate'), {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'بررسی جایزه انجام نشد');
      setRewardMessage(data.credited ? `جایزه ${money(data.creditedAmountToman)} تومان به کیف پول شما اضافه شد.` : data.claimed ? 'جایزه این چرخه ۳۰ روزه قبلاً برای شما ثبت شده است.' : 'هنوز به سقف خرید ۳۰ روزه نرسیده‌اید یا طرح غیرفعال است.');
      await load(token);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'بررسی جایزه انجام نشد');
    } finally {
      setRewardBusy(false);
    }
  }

  function logout() {
    localStorage.removeItem('hamsookala_access_token');
    localStorage.removeItem('hamsookala_refresh_token');
    localStorage.removeItem('hamsookala_user');
    notifyAuthChanged();
    router.push('/');
  }

  if (!token) {
    return <main className="min-h-screen bg-slate-50 px-6 py-16"><div className="mx-auto max-w-lg rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm"><Icon name="user" className="mx-auto h-10 w-10 text-brand-600" /><h1 className="mt-4 text-2xl font-black text-ink">پنل کاربری همسوکالا</h1><p className="mt-3 text-sm leading-7 text-muted">برای دیدن سفارش‌ها، کیف پول، شبکه معرفی و قیمت‌های اختصاصی وارد حساب خود شوید.</p><div className="mt-6 flex justify-center gap-3"><Link href="/login" className="btn-primary">ورود / ثبت‌نام</Link><Link href="/" className="btn-outline">صفحه اصلی</Link></div></div></main>;
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-muted">در حال بارگذاری پنل کاربری…</main>;

  const tabs = [
    { id: 'overview' as Tab, label: 'نمای کلی' },
    { id: 'products' as Tab, label: 'خرید محصولات' },
    { id: 'orders' as Tab, label: 'سفارش‌ها' },
    { id: 'wallet' as Tab, label: 'کیف پول' },
    { id: 'referral' as Tab, label: 'شبکه معرفی' },
  ];

  return (
    <div className="min-h-screen bg-slate-50" dir="rtl">
      <header className="border-b border-slate-200 bg-white">
        <div className="container-page flex max-w-7xl flex-wrap items-center justify-between gap-4 py-5">
          <div><p className="text-xs font-bold text-brand-700">همسوکالا</p><h1 className="mt-1 text-xl font-black text-ink">پنل کاربری · <span dir="ltr">{userUsername(user)}</span></h1><p className="mt-1 text-xs text-muted">{userDisplayName(user)} · وضعیت عضویت: {userStatusLabel(user?.status)}</p></div>
          <div className="flex flex-wrap items-center gap-2"><Link href="/register" className="btn-outline !py-2 text-xs">اطلاعات مغازه</Link><Link href="/" className="btn-outline !py-2 text-xs">صفحه اصلی</Link><button onClick={logout} className="rounded-xl px-3 py-2 text-xs font-bold text-red-600 hover:bg-red-50">خروج</button></div>
        </div>
      </header>

      <main className="container-page max-w-7xl py-8">
        {user && user.status !== 'APPROVED' && <div className={`mb-5 rounded-xl p-4 text-sm leading-7 ${user.status === 'REJECTED' ? 'bg-red-50 text-red-800' : 'bg-amber-50 text-amber-900'}`} role="status">
          وضعیت عضویت شما: <strong>{userStatusLabel(user.status)}</strong>. {user.status === 'REJECTED' ? 'می‌توانید اطلاعات را اصلاح و برای بررسی مجدد ارسال کنید.' : 'تا تایید مدیر، ثبت سفارش، پرداخت و دریافت جایزه فعال نیست.'} <Link href="/register" className="font-bold underline">بررسی اطلاعات مغازه</Link>
        </div>}
        {error && <div role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {rewardMessage && <div role="status" className="mb-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{rewardMessage}</div>}
        <div className="mb-6 flex flex-wrap gap-2">{tabs.map((item) => <button key={item.id} onClick={() => setTab(item.id)} className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === item.id ? 'bg-brand-600 text-white shadow-sm' : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'}`}>{item.label}</button>)}</div>

        {tab === 'overview' && <section className="space-y-6">
          {reward && <RewardCard reward={reward} onEvaluate={user?.status === 'APPROVED' ? evaluateReward : undefined} busy={rewardBusy} />}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-muted">سفارش‌های من</p><strong className="mt-2 block text-2xl font-black text-ink">{orders.length}</strong></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-muted">سفارش‌های تکمیل‌شده</p><strong className="mt-2 block text-2xl font-black text-emerald-700">{completedOrders}</strong></div>
            <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-muted">مبلغ پرداخت‌شده</p><strong className="mt-2 block text-xl font-black text-ink">{money(paidTotal)} تومان</strong></div>
            <div className="rounded-2xl border border-brand-100 bg-brand-50 p-5"><p className="text-xs text-brand-700">موجودی کیف پول</p><strong className="mt-2 block text-xl font-black text-brand-800">{money(wallet?.balanceToman)} تومان</strong></div>
          </div>
          <div className="grid gap-4 md:grid-cols-3"><Link href="/shop" className="card card-hover p-5"><Icon name="grid" className="h-6 w-6 text-brand-600" /><h2 className="mt-3 font-extrabold text-ink">خرید سریع از کاتالوگ</h2><p className="mt-2 text-xs leading-6 text-muted">محصول موردنظر را جست‌وجو کنید و مستقیم به سبد اضافه کنید.</p></Link><Link href="/orders" className="card card-hover p-5"><Icon name="card" className="h-6 w-6 text-brand-600" /><h2 className="mt-3 font-extrabold text-ink">پرداخت و پیگیری</h2><p className="mt-2 text-xs leading-6 text-muted">فاکتورها، پرداخت و وضعیت ارسال را یکجا ببینید.</p></Link><button onClick={() => setTab('referral')} className="card card-hover p-5 text-right"><Icon name="user" className="h-6 w-6 text-brand-600" /><h2 className="mt-3 font-extrabold text-ink">شبکه معرفی من</h2><p className="mt-2 text-xs leading-6 text-muted">زیرمجموعه‌ها و پورسانت‌ها را بررسی کنید.</p></button></div>
          <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><h2 className="font-extrabold text-ink">سفارش‌های اخیر</h2><Link href="/orders" className="text-xs font-bold text-brand-700">همه سفارش‌ها</Link></div>{orders.length ? <div className="mt-4 space-y-2">{orders.slice(0, 4).map((order) => <div key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs"><span dir="ltr">{order.orderNumber}</span><span>{orderStatusLabel(order.status)}</span><strong>{money(order.invoices?.[0]?.finalAmountToman)} تومان</strong></div>)}</div> : <p className="mt-4 text-sm text-muted">هنوز سفارشی ثبت نکرده‌اید.</p>}</section>
        </section>}

        {tab === 'products' && <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-bold text-ink">خرید محصولات</h2><p className="mt-1 text-xs text-muted">نام یا کد کالا را جست‌وجو کنید؛ جزئیات و قیمت پس از تایید حساب نمایش داده می‌شود.</p></div><Link href="/cart" className="btn-outline !py-2 text-xs">مشاهده سبد</Link></div><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="جست‌وجو بر اساس نام یا کد کالا…" className="input mt-5 max-w-md" />{filteredProducts.length ? <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{filteredProducts.map((product) => <ProductCard key={product.id} product={product} />)}</div> : <p className="py-10 text-center text-sm text-muted">محصولی با این جست‌وجو پیدا نشد.</p>}</section>}

        {tab === 'orders' && <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-bold text-ink">سفارش‌ها و فاکتورها</h2><Link href="/orders" className="btn-primary !py-2 text-xs">مدیریت و پرداخت</Link></div><div className="mt-5 space-y-3">{orders.length ? orders.map((order) => <div key={order.id} className="rounded-xl border border-slate-100 p-4"><div className="flex flex-wrap justify-between gap-2"><span dir="ltr" className="text-xs text-slate-400">{order.orderNumber}</span><span className="text-xs font-bold text-brand-700">{orderStatusLabel(order.status)}</span></div><p className="mt-2 text-sm text-ink">{money(order.invoices?.[0]?.finalAmountToman)} تومان · {order.items?.length || 0} قلم</p></div>) : <p className="py-8 text-center text-sm text-muted">هنوز سفارشی ثبت نشده است.</p>}</div></section>}

        {tab === 'wallet' && <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold text-ink">کیف پول و اعتبار</h2>{reward && <div className="mt-5"><RewardCard reward={reward} onEvaluate={user?.status === 'APPROVED' ? evaluateReward : undefined} busy={rewardBusy} /></div>}<div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-2xl bg-brand-50 p-5"><p className="text-xs text-brand-700">موجودی قابل استفاده</p><strong className="mt-2 block text-2xl font-black text-brand-800">{money(wallet?.balanceToman)} تومان</strong></div><div className="rounded-2xl bg-slate-50 p-5"><p className="text-xs text-muted">سقف اعتبار منفی</p><strong className="mt-2 block text-2xl font-black text-ink">{money(wallet?.creditLimitToman)} تومان</strong></div></div><p className="mt-5 text-sm leading-7 text-muted">برای پرداخت فاکتور، به بخش سفارش‌ها بروید. تراکنش‌های مالی پس از تایید مدیر/حسابدار اعمال می‌شوند.</p><Link href="/orders" className="btn-primary mt-5">رفتن به پرداخت سفارش</Link></section>}

        {tab === 'referral' && <section className="space-y-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold text-ink">شبکه معرفی و زیرمجموعه‌ها</h2><p className="mt-1 text-xs text-muted">درخت واقعی از روابط ثبت‌شده کاربران ساخته می‌شود؛ حالت نمونه صرفاً برای مشاهده طراحی است.</p></div><div className="flex gap-2"><button onClick={() => setReferralMode('real')} className={`rounded-xl px-3 py-2 text-xs font-bold ${referralMode === 'real' ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white'}`}>واقعی</button><button onClick={() => setReferralMode('sample')} className={`rounded-xl px-3 py-2 text-xs font-bold ${referralMode === 'sample' ? 'bg-brand-600 text-white' : 'border border-slate-200 bg-white'}`}>نمونه آزمایشی</button></div></div>{referral?.isSample && <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">این درخت نمونه است و هیچ داده واقعی را تغییر نمی‌دهد.</div>}<div className="grid gap-4 sm:grid-cols-3"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">معرف‌های مستقیم</p><strong className="mt-1 block text-xl text-ink">{referral?.stats?.directReferrals || 0}</strong></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-muted">کل زیرمجموعه‌ها</p><strong className="mt-1 block text-xl text-ink">{referral?.stats?.totalReferrals || 0}</strong></div><div className="rounded-xl bg-emerald-50 p-4"><p className="text-xs text-emerald-700">پورسانت ثبت‌شده</p><strong className="mt-1 block text-xl text-emerald-800">{money(referral?.stats?.commissionToman)} تومان</strong></div></div><div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">{referral?.root ? <ul><ReferralTreeNode node={referral.root} /></ul> : <p className="py-8 text-center text-sm text-muted">درختی برای نمایش وجود ندارد.</p>}</div></section>}
      </main>
    </div>
  );
}
