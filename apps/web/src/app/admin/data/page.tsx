'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { getAccessToken } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { orderStatusLabel } from '@/lib/order-labels';
import { userRoleLabel, userStatusLabel } from '@/lib/user-labels';

const COLUMN_LABELS: Record<string, string> = {
  id: 'شناسه', sku: 'کد کالا', name: 'نام', fullName: 'نام و نام خانوادگی', shopName: 'نام فروشگاه',
  username: 'نام کاربری', phone: 'تماس', status: 'وضعیت', role: 'نقش', categoryId: 'دسته', parentId: 'دسته والد',
  orderNumber: 'شماره سفارش', reference: 'کد استعلام', fileName: 'نام فایل', mode: 'روش import',
  errorCount: 'خطا', isActive: 'فعال', isAvailable: 'موجود', createdAt: 'تاریخ ثبت',
  expiresAt: 'انقضا', consumedAt: 'مصرف‌شده در',
};

const INQUIRY_STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: 'در انتظار بررسی مدیر',
  CONTACTED: 'با مشتری تماس گرفته شد',
  QUOTED: 'پیش‌فاکتور ارسال شده',
  CONVERTED: 'به سفارش تبدیل شده',
  CANCELLED: 'لغو شده',
  EXPIRED: 'منقضی شده',
};

const TABLE_LABELS: Record<string, string> = {
  users: 'کاربران',
  products: 'محصولات',
  categories: 'دسته‌بندی‌ها',
  orders: 'سفارش‌ها',
  order_inquiries: 'استعلام‌های مهمان',
  catalog_import_batches: 'بچ‌های ایمپورت Excel',
  otp_codes: 'کدهای OTP موقت',
};

function displayValue(value: any, key: string, table: string): string {
  if (value === null || value === undefined || value === '') return '—';
  if (key === 'status') {
    if (table === 'users') return userStatusLabel(String(value));
    if (table === 'orders') return orderStatusLabel(String(value));
    if (table === 'order_inquiries') return INQUIRY_STATUS_LABELS[String(value)] || 'وضعیت نامشخص';
    const labels: Record<string, string> = { PREVIEW: 'پیش‌نمایش', COMMITTED: 'اعمال شده', FAILED: 'ناموفق' };
    return labels[String(value)] || 'وضعیت نامشخص';
  }
  if (key === 'role' && typeof value === 'object') return userRoleLabel(value.code);
  if (key === 'mode') return value === 'FULL_LIST' ? 'لیست کامل' : value === 'PARTIAL' ? 'بخشی' : 'نامشخص';
  if (typeof value === 'boolean') return value ? 'بله' : 'خیر';
  if (key.endsWith('At') && !Number.isNaN(Date.parse(String(value)))) return new Date(value).toLocaleString('fa-IR');
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

export default function AdminDataPage() {
  const [token, setToken] = useState('');
  const [allowed, setAllowed] = useState(false);
  const [overview, setOverview] = useState<any[]>([]);
  const [table, setTable] = useState('users');
  const [records, setRecords] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadOverview = useCallback(async (authToken: string) => {
    const response = await fetch(getApiUrl('/admin/data/overview'), { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) throw new Error('دریافت اطلاعات دیتابیس انجام نشد');
    setOverview(await response.json());
  }, []);

  const loadTable = useCallback(async (name: string, authToken: string) => {
    const response = await fetch(getApiUrl(`/admin/data/${name}`), { headers: { Authorization: `Bearer ${authToken}` } });
    if (!response.ok) throw new Error('دریافت رکوردها انجام نشد');
    setRecords(await response.json());
  }, []);

  useEffect(() => {
    const stored = getAccessToken() || '';
    setToken(stored);
    if (!stored) { setLoading(false); return; }
    fetch(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${stored}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('دسترسی مدیریت لازم است.');
        const user = await response.json();
        if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) throw new Error('این صفحه مخصوص مدیر است.');
        setAllowed(true);
        await Promise.all([loadOverview(stored), loadTable('users', stored)]);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'دسترسی مدیریت لازم است.'))
      .finally(() => setLoading(false));
  }, [loadOverview, loadTable]);

  async function selectTable(name: string) {
    if (!token) return;
    setTable(name); setLoading(true); setError(''); setMessage('');
    try { await loadTable(name, token); } catch (caught) { setError(caught instanceof Error ? caught.message : 'دریافت رکوردها انجام نشد'); } finally { setLoading(false); }
  }

  async function removeRecord(name: string, id: string) {
    if (!window.confirm(`حذف فیزیکی رکورد ${id} از ${TABLE_LABELS[name] || name} انجام شود؟ این عملیات غیرقابل بازیابی است.`)) return;
    setBusyId(id); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl(`/admin/data/${name}/${id}`), { method: 'DELETE', headers: { Authorization: `Bearer ${token}`, 'X-Confirm-Hard-Delete': 'DELETE' } });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.message || 'حذف انجام نشد');
      setMessage('رکورد موقت با موفقیت حذف شد و عملیات در لاگ مدیر ثبت شد.');
      await Promise.all([loadTable(name, token), loadOverview(token)]);
    } catch (caught) { setError(caught instanceof Error ? caught.message : 'حذف انجام نشد'); } finally { setBusyId(''); }
  }

  if (loading && !allowed) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-muted">در حال بررسی دسترسی…</main>;
  if (!allowed) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود مدیر</h1><p className="mt-3 text-sm leading-7 text-muted">{error || 'برای مشاهده داده‌ها وارد حساب مدیر شوید.'}</p><Link href="/admin" className="btn-primary mt-6">ورود مدیریت</Link></div></main>;

  const selected = overview.find((item) => item.table === table);
  const columns = Object.keys(records[0] || {}).slice(0, 8);

  return (
    <main className="min-h-screen bg-slate-50 py-8" dir="rtl">
      <div className="container-page max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold text-brand-700">مدیریت همسوکالا</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">مشاهده و مدیریت داده‌ها</h1><p className="mt-2 text-sm text-muted">جدول‌های مجاز را ببینید؛ حذف فیزیکی فقط برای رکوردهای موقت غیرحساس با تایید شما انجام می‌شود.</p></div><Link href="/admin" className="btn-outline">داشبورد مدیر</Link></div>
        {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}
        <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{overview.map((item) => <button key={item.table} onClick={() => selectTable(item.table)} className={`rounded-2xl border p-4 text-right transition ${table === item.table ? 'border-brand-600 bg-brand-50' : 'border-slate-200 bg-white hover:border-brand-300'}`}><div className="flex items-center justify-between gap-2"><span className="text-xs font-bold text-ink">{TABLE_LABELS[item.table] || item.table}</span><strong className="text-xl text-brand-700">{item.count}</strong></div><span className="mt-2 block text-[11px] text-muted">{item.deletable ? 'حذف موقت مجاز' : 'فقط مشاهده'}</span></button>)}</div>
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-extrabold text-ink">{TABLE_LABELS[table] || table}</h2><p className="mt-1 text-xs text-muted">۱۰۰ رکورد آخر؛ برای حذف، فقط دکمه‌های مشخص‌شده فعال هستند.</p></div>{selected?.deletable && <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700">حذف فیزیکی مجاز برای این جدول</span>}</div>
          <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[700px] text-right text-xs"><thead className="bg-slate-50 text-slate-500"><tr>{columns.map((column) => <th key={column} className="p-3">{COLUMN_LABELS[column] || column}</th>)}<th className="p-3">عملیات</th></tr></thead><tbody>{records.map((record) => <tr key={record.id} className="border-t border-slate-100"><>{columns.map((column) => <td key={column} className="max-w-56 truncate p-3 text-slate-600" title={displayValue(record[column], column, table)}>{displayValue(record[column], column, table)}</td>)}</><td className="p-3">{selected?.deletable ? <button disabled={busyId === record.id} onClick={() => removeRecord(table, record.id)} className="rounded-lg bg-red-50 px-3 py-1 font-bold text-red-700 disabled:opacity-50">{busyId === record.id ? 'در حال حذف…' : 'حذف فیزیکی'}</button> : <span className="text-slate-400">محافظت‌شده</span>}</td></tr>)}</tbody></table>{records.length === 0 && <p className="py-10 text-center text-sm text-muted">رکوردی در این جدول وجود ندارد.</p>}</div>
        </section>
        <div className="mt-5 rounded-xl bg-slate-100 p-4 text-xs leading-6 text-slate-600"><strong>نکته امنیتی:</strong> کاربران، سفارش‌ها، پرداخت‌ها و اطلاعات شخصی حذف فیزیکی نمی‌شوند. برای مشاهده مستقیم با ابزار Prisma می‌توانید از `npx prisma studio` با `DATABASE_URL` محیط خود استفاده کنید؛ هرگز credential را در کد یا مرورگر قرار ندهید.</div>
      </div>
    </main>
  );
}
