'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { useSiteConfig } from '@/lib/use-site-config';
import { Icon } from './icons';
import { phoneHref, formatNumber } from '@/lib/format';
import { useCart } from '@/lib/cart';
import {
  AUTH_CHANGED_EVENT,
  getAccessToken,
  getStoredUser,
  type StoredUser,
} from '@/lib/auth';
import { userDisplayName, userUsername } from '@/lib/user-labels';
import { getApiUrl } from '@/lib/api-url';
import { getLocalCategories } from '@/lib/catalog';

type MenuCategory = {
  id: string;
  name: string;
  slug?: string;
  parentId?: string | null;
  href?: string;
};

function categoryHref(category: MenuCategory): string {
  if (category.slug === 'glass' || category.href === '/glass') return '/glass';
  if (category.slug) return `/shop/category/${encodeURIComponent(category.slug)}`;
  return category.href || '/shop';
}

function CategoryLinks({ categories, parentId = null, depth = 0 }: { categories: MenuCategory[]; parentId?: string | null; depth?: number }) {
  return <>{categories.filter((category) => (category.parentId || null) === parentId).map((category) => {
    const hasChildren = categories.some((candidate) => candidate.parentId === category.id);
    return <div key={category.id} className={depth ? 'mr-3 border-r border-dashed border-slate-200 pr-2' : ''}>
      <Link href={categoryHref(category)} className="block rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-brand-50 hover:text-brand-700">
        {depth > 0 ? '↳ ' : ''}{category.name}
      </Link>
      {hasChildren && <div className="mr-2"><CategoryLinks categories={categories} parentId={category.id} depth={depth + 1} /></div>}
    </div>;
  })}</>;
}

export function SiteHeader() {
  const siteConfig = useSiteConfig();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [user, setUser] = useState<StoredUser | null>(null);
  const [authenticated, setAuthenticated] = useState(false);
  const [apiCategories, setApiCategories] = useState<MenuCategory[]>([]);
  const { count } = useCart();

  const navItems = [...(siteConfig.nav || [])]
    .filter((item) => item.href !== '/glass' && item.href !== '/dashboard')
    .sort((a, b) => {
      const rank = (href: string) => href === '/' ? -1 : href === '/shop' ? 0 : 1;
      return rank(a.href) - rank(b.href);
    });
  const localCategories = getLocalCategories();
  const categories: MenuCategory[] = [...(apiCategories.length
    ? apiCategories
    : localCategories.length ? localCategories : siteConfig.categories)]
    .filter((category) => category.slug !== 'glass' && !('href' in category && category.href === '/glass'));
  const displayName = user ? userUsername(user) : userDisplayName(user);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    const refreshAuth = () => {
      const nextUser = getStoredUser();
      setUser(nextUser);
      setAuthenticated(Boolean(getAccessToken() && nextUser));
    };
    refreshAuth();
    window.addEventListener(AUTH_CHANGED_EVENT, refreshAuth);
    window.addEventListener('storage', refreshAuth);
    return () => {
      window.removeEventListener(AUTH_CHANGED_EVENT, refreshAuth);
      window.removeEventListener('storage', refreshAuth);
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetch(getApiUrl('/categories'))
      .then((response) => response.ok ? response.json() : [])
      .then((data) => { if (active && Array.isArray(data)) setApiCategories(data); })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href.split('?')[0]);
  };

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const value = query.trim();
    setOpen(false);
    router.push(value ? `/shop?search=${encodeURIComponent(value)}` : '/shop');
  }

  return (
    <header className="relative z-40">
      <div className="topbar hidden text-white md:block">
        <div className="container-page flex h-9 items-center justify-between text-xs">
          <div className="flex items-center gap-5">
            <a href={phoneHref(siteConfig.contact.phones[0])} className="flex items-center gap-2 transition hover:text-brand-100" dir="ltr">
              <Icon name="phone" className="h-3.5 w-3.5" />
              <span>{siteConfig.contact.phones[0]}</span>
            </a>
            <span className="flex items-center gap-2 text-brand-100">
              <Icon name="clock" className="h-3.5 w-3.5" />
              {siteConfig.contact.workingHours}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1.5">
              <Icon name="truck" className="h-4 w-4 text-accent-300" />
              ارسال سریع به سراسر کشور
            </span>
            {authenticated ? (
              <Link href="/dashboard" className="flex items-center gap-1.5 font-semibold text-white transition hover:text-accent-200">
                <Icon name="user" className="h-3.5 w-3.5" />
                <span>{displayName} · پنل کاربری</span>
              </Link>
            ) : (
              <Link href="/login" className="font-semibold text-white transition hover:text-accent-200">
                ورود / ثبت‌نام
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="container-page flex min-h-[76px] items-center justify-between gap-4 py-3">
          <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="همسوکالا — صفحه اصلی">
            <img src={siteConfig.brand.logo} alt="همسوکالا" width={250} height={64} className="h-12 w-auto sm:h-14" />
          </Link>

          <nav className="hidden items-center gap-1 xl:flex" aria-label="منوی اصلی">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-lg px-3 py-2 text-sm font-semibold transition ${
                  isActive(item.href)
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-brand-700'
                }`}
              >
                {item.label}
              </Link>
            ))}
            <details className="group relative">
              <summary className="flex cursor-pointer list-none items-center gap-1 rounded-lg px-3 py-2 text-sm font-semibold text-slate-600 transition hover:bg-slate-50 hover:text-brand-700">
                دسته‌بندی‌ها
                <Icon name="chevron-down" className="h-4 w-4 transition group-open:rotate-180" />
              </summary>
              <div className="absolute right-0 top-full z-50 mt-2 grid max-h-96 w-72 gap-1 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-3 shadow-card">
                <CategoryLinks categories={categories} />
                <Link href="/shop" className="mt-1 border-t border-slate-100 px-3 py-2 text-sm font-bold text-brand-700">همه محصولات</Link>
              </div>
            </details>
            {authenticated && (
              <Link href="/dashboard" className="rounded-lg bg-brand-50 px-3 py-2 text-sm font-semibold text-brand-700">
                پنل کاربری
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/cart" className="btn-outline relative hidden !px-4 !py-2.5 sm:inline-flex" aria-label={`سبد سفارش، ${formatNumber(count)} کالا`}>
              <Icon name="cart" className="h-4 w-4" />
              سبد سفارش
              {count > 0 && <span className="absolute -left-2 -top-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-black text-white">{formatNumber(count)}</span>}
            </Link>
            <button
              type="button"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-700 transition hover:bg-brand-50 hover:text-brand-700 xl:hidden"
              onClick={() => setOpen((value) => !value)}
              aria-expanded={open}
              aria-label={open ? 'بستن منو' : 'باز کردن منو'}
            >
              <Icon name={open ? 'close' : 'menu'} className="h-6 w-6" />
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 bg-slate-50/70">
          <div className="container-page py-3">
            <form onSubmit={submitSearch} className="flex items-center gap-2" role="search" aria-label="جست‌وجوی کالا در سایت">
              <label htmlFor="site-search" className="sr-only">جست‌وجوی کالا</label>
              <div className="relative min-w-0 flex-1">
                <Icon name="search" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  id="site-search"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="جست‌وجوی نام کالا، کد کالا یا ویژگی…"
                  className="input h-11 w-full !pr-12"
                />
              </div>
              <button type="submit" className="btn-primary h-11 shrink-0 !px-5">
                <Icon name="search" className="h-4 w-4" />
                جست‌وجو
              </button>
            </form>
          </div>
        </div>

        {open && (
          <div className="border-t border-slate-100 bg-white xl:hidden">
            <nav className="container-page grid gap-1 py-4" aria-label="منوی موبایل">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`rounded-xl px-4 py-3 text-sm font-semibold ${
                    isActive(item.href) ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
              <details className="rounded-xl border border-slate-200">
                <summary className="cursor-pointer list-none px-4 py-3 text-sm font-semibold text-slate-700">دسته‌بندی‌ها</summary>
                <div className="grid gap-1 border-t border-slate-100 p-2">
                  <CategoryLinks categories={categories} />
                  <Link href="/shop" className="rounded-lg px-3 py-2 text-sm font-bold text-brand-700">همه محصولات</Link>
                </div>
              </details>
              {authenticated ? (
                <Link href="/dashboard" className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-bold text-brand-700">
                  پنل کاربری · {displayName}
                </Link>
              ) : (
                <Link href="/login" className="rounded-xl bg-brand-50 px-4 py-3 text-sm font-bold text-brand-700">ورود / ثبت‌نام</Link>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/cart" className="btn-outline !py-2.5">سبد سفارش ({formatNumber(count)})</Link>
                <Link href="/shop" className="btn-primary !py-2.5">همه محصولات</Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
