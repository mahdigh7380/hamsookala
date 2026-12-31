'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';
import { AuthNotice } from './auth-notice';

const standalonePrefixes = ['/login', '/register', '/admin', '/dashboard'];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const standalone = standalonePrefixes.some((prefix) => pathname.startsWith(prefix));

  if (standalone) return <><AuthNotice />{children}</>;

  return (
    <>
      <AuthNotice />
      <SiteHeader />
      <div className="min-h-[60vh]">{children}</div>
      <SiteFooter />
    </>
  );
}
