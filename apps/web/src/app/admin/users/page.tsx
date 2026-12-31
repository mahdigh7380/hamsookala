'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { getAccessToken, getStoredUser } from '@/lib/auth';
import { getApiUrl } from '@/lib/api-url';
import { userDisplayName, userRoleLabel, userStatusLabel, userUsername } from '@/lib/user-labels';

const STATUS_ACTIONS = [
  { value: 'APPROVED', label: 'تایید عضویت' },
  { value: 'REJECTED', label: 'رد عضویت' },
  { value: 'PENDING', label: 'بازگرداندن به انتظار' },
  { value: 'BLOCKED', label: 'مسدود کردن' },
];

export default function AdminUsersPage() {
  const [token, setToken] = useState('');
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [users, setUsers] = useState<any[]>([]);
  const [roles, setRoles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const load = useCallback(async (authToken: string) => {
    const [usersResponse, rolesResponse] = await Promise.all([
      fetch(getApiUrl('/users/admin'), { headers: { Authorization: `Bearer ${authToken}` } }),
      fetch(getApiUrl('/users/admin/roles'), { headers: { Authorization: `Bearer ${authToken}` } }),
    ]);
    if (!usersResponse.ok || !rolesResponse.ok) throw new Error('دریافت اطلاعات کاربران انجام نشد');
    setUsers(await usersResponse.json());
    setRoles(await rolesResponse.json());
  }, []);

  useEffect(() => {
    const storedToken = getAccessToken() || '';
    setToken(storedToken);
    if (!storedToken) { setLoading(false); setError('برای مدیریت کاربران وارد حساب مدیر شوید.'); return; }
    fetch(getApiUrl('/auth/me'), { headers: { Authorization: `Bearer ${storedToken}` } })
      .then(async (response) => {
        if (!response.ok) throw new Error('دسترسی مدیریت لازم است.');
        const user = await response.json();
        if (!['SUPER_ADMIN', 'ADMIN'].includes(user.role)) throw new Error('این صفحه مخصوص مدیر سیستم است.');
        setCurrentUser(user);
        await load(storedToken);
      })
      .catch((caught) => setError(caught instanceof Error ? caught.message : 'دسترسی مدیریت لازم است.'))
      .finally(() => setLoading(false));
  }, [load]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('fa');
    return users.filter((user) => {
      const roleCode = typeof user.role === 'string' ? user.role : user.role?.code;
      const haystack = [user.username, user.fullName, user.shopName, roleCode].filter(Boolean).join(' ').toLocaleLowerCase('fa');
      return (!normalized || haystack.includes(normalized)) && (!statusFilter || user.status === statusFilter);
    });
  }, [query, statusFilter, users]);

  async function action(id: string, path: string, body: unknown, success: string) {
    if (!token) return;
    setBusyId(id); setError(''); setMessage('');
    try {
      const response = await fetch(getApiUrl(path), {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(Array.isArray(data.message) ? data.message.join(' ') : data.message || 'عملیات انجام نشد');
      setMessage(success);
      await load(token);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'عملیات انجام نشد');
    } finally {
      setBusyId('');
    }
  }

  function changeStatus(user: any, status: string) {
    const reason = status === 'REJECTED' ? 'درخواست عضویت توسط مدیر رد شد' : status === 'BLOCKED' ? 'حساب توسط مدیر مسدود شد' : undefined;
    action(user.id, `/users/admin/${user.id}/status`, { status, reason }, `وضعیت ${userDisplayName(user)} به‌روز شد.`);
  }

  if (loading) return <main className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-muted">در حال بارگذاری کاربران…</main>;
  if (!token || !currentUser) return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-6"><div className="card max-w-md p-8 text-center"><h1 className="text-xl font-black text-ink">ورود مدیر</h1><p className="mt-3 text-sm leading-7 text-muted">{error || 'برای مدیریت کاربران وارد حساب مدیر شوید.'}</p><Link href="/admin" className="btn-primary mt-6">ورود مدیریت</Link></div></main>;

  const pending = users.filter((user) => user.status === 'PENDING').length;
  const approved = users.filter((user) => user.status === 'APPROVED').length;

  return (
    <main className="min-h-screen bg-slate-50 py-8" dir="rtl">
      <div className="container-page max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="text-xs font-bold text-brand-700">مدیریت همسوکالا</p><h1 className="mt-2 text-2xl font-black text-ink sm:text-3xl">کاربران و درخواست‌های عضویت</h1><p className="mt-2 text-sm text-muted">اطلاعات مغازه، وضعیت عضویت و نقش هر کاربر را بررسی و تعیین تکلیف کنید.</p></div>
          <div className="flex gap-2"><Link href="/admin" className="btn-outline">داشبورد مدیر</Link><Link href="/admin/orders" className="btn-outline">سفارش‌ها</Link></div>
        </div>
        {error && <div role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</div>}
        {message && <div role="status" className="mt-5 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-700">{message}</div>}

        <div className="mt-7 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5"><p className="text-xs text-muted">کل کاربران</p><strong className="mt-2 block text-2xl font-black text-ink">{users.length}</strong></div>
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5"><p className="text-xs text-amber-800">در انتظار بررسی</p><strong className="mt-2 block text-2xl font-black text-amber-900">{pending}</strong></div>
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5"><p className="text-xs text-emerald-800">عضویت تاییدشده</p><strong className="mt-2 block text-2xl font-black text-emerald-900">{approved}</strong></div>
        </div>

        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 text-xs font-bold text-slate-600">جست‌وجوی کاربر<input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="نام کاربری، نام یا فروشگاه…" className="input mt-2" /></label>
            <label className="text-xs font-bold text-slate-600">وضعیت<select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} className="input mt-2"><option value="">همه وضعیت‌ها</option>{STATUS_ACTIONS.map((item) => <option key={item.value} value={item.value}>{userStatusLabel(item.value)}</option>)}</select></label>
          </div>
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[900px] text-right text-xs">
              <thead className="bg-slate-50 text-slate-500"><tr><th className="p-3">کاربر / فروشگاه</th><th className="p-3">نام کاربری</th><th className="p-3">مکان</th><th className="p-3">وضعیت عضویت</th><th className="p-3">نقش</th><th className="p-3">اقدامات</th></tr></thead>
              <tbody>{filtered.map((user) => {
                const roleCode = typeof user.role === 'string' ? user.role : user.role?.code;
                return <tr key={user.id} className="border-t border-slate-100 align-top">
                  <td className="p-3"><strong className="block text-sm text-ink">{userDisplayName(user)}</strong>{user.shopName && user.fullName && <span className="mt-1 block text-slate-500">{user.shopName}</span>}<span className="mt-1 block text-[11px] text-slate-400">ثبت: {user.createdAt ? new Date(user.createdAt).toLocaleDateString('fa-IR') : '—'}</span></td>
                  <td className="p-3" dir="ltr"><span className="font-bold text-brand-700">{userUsername(user)}</span></td>
                  <td className="p-3 text-slate-600">{[user.province, user.city].filter(Boolean).join('، ') || '—'}{user.address && <span className="mt-1 block max-w-52 truncate text-[11px] text-slate-400" title={user.address}>{user.address}</span>}</td>
                  <td className="p-3"><span className={`rounded-full px-3 py-1 font-bold ${user.status === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : user.status === 'REJECTED' ? 'bg-red-50 text-red-700' : user.status === 'BLOCKED' ? 'bg-slate-200 text-slate-700' : 'bg-amber-50 text-amber-700'}`}>{userStatusLabel(user.status)}</span></td>
                  <td className="p-3"><select aria-label={`نقش ${userDisplayName(user)}`} value={roleCode || ''} disabled={busyId === user.id} onChange={(event) => action(user.id, `/users/admin/${user.id}/role`, { roleCode: event.target.value }, 'نقش کاربر تغییر کرد.')} className="input h-9 min-w-36 py-0 text-xs"><option value={roleCode || ''}>{userRoleLabel(roleCode)}</option>{roles.filter((role) => role.code !== roleCode && (currentUser.role === 'SUPER_ADMIN' || role.code !== 'SUPER_ADMIN')).map((role) => <option key={role.id} value={role.code}>{role.nameFa || userRoleLabel(role.code)}</option>)}</select></td>
                  <td className="p-3"><div className="flex max-w-52 flex-wrap gap-1">{STATUS_ACTIONS.filter((item) => item.value !== user.status).map((item) => <button key={item.value} disabled={busyId === user.id} onClick={() => changeStatus(user, item.value)} className={`rounded-lg px-2 py-1 text-[11px] font-bold disabled:opacity-50 ${item.value === 'APPROVED' ? 'bg-emerald-50 text-emerald-700' : item.value === 'REJECTED' ? 'bg-red-50 text-red-700' : 'bg-slate-100 text-slate-600'}`}>{item.label}</button>)}</div></td>
                </tr>;
              })}</tbody>
            </table>
            {filtered.length === 0 && <p className="py-10 text-center text-sm text-muted">کاربری با این فیلترها پیدا نشد.</p>}
          </div>
        </section>
        <p className="mt-4 text-xs leading-6 text-muted">تغییر نقش مدیر ارشد فقط توسط مدیر ارشد انجام می‌شود. برای حفظ امنیت، حذف فیزیکی کاربران و اسناد مالی در این صفحه انجام نمی‌شود.</p>
      </div>
    </main>
  );
}
