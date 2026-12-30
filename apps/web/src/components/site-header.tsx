'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useSiteConfig } from '@/lib/use-site-config';
import { Icon } from './icons';
import { phoneHref, formatNumber } from '@/lib/format';
import { useCart } from '@/lib/cart';

export function SiteHeader() {
  const siteConfig = useSiteConfig();
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { count } = useCart();
  const navItems = [...siteConfig.nav].sort((a, b) => {
    const rank = (href: string) => href === '/shop' ? 0 : href === '/glass' ? 2 : href === '/' ? -1 : 1;
    return rank(a.href) - rank(b.href);
  });

  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href.split('?')[0]);
  };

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
            <Link href="/login" className="font-semibold text-white transition hover:text-accent-200">
              ورود همکاران
            </Link>
          </div>
        </div>
      </div>

      <div className="border-b border-slate-100 bg-white/95 shadow-sm backdrop-blur">
        <div className="container-page flex h-[76px] items-center justify-between gap-4">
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
          </nav>

          <div className="flex items-center gap-2">
            <Link href="/cart" className="btn-outline relative hidden !px-4 !py-2.5 sm:inline-flex" aria-label={`سبد سفارش، ${formatNumber(count)} کالا`}>
              <Icon name="cart" className="h-4 w-4" />
              سبد سفارش
              {count > 0 && <span className="absolute -left-2 -top-2 flex min-h-5 min-w-5 items-center justify-center rounded-full bg-accent-500 px-1 text-[10px] font-black text-white">{formatNumber(count)}</span>}
            </Link>
            <Link href="/glass" className="btn-accent hidden !px-4 !py-2.5 md:inline-flex">
              <Icon name="sparkles" className="h-4 w-4" />
              سفارش گلس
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
              <div className="mt-2 grid grid-cols-2 gap-2">
                <Link href="/cart" className="btn-outline !py-2.5">سبد سفارش ({formatNumber(count)})</Link>
                <Link href="/login" className="btn-primary !py-2.5">ورود همکاران</Link>
              </div>
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}
