'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { SiteHeader } from './site-header';
import { SiteFooter } from './site-footer';

const standalonePrefixes = ['/login', '/admin', '/dashboard'];

export function SiteShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const standalone = standalonePrefixes.some((prefix) => pathname.startsWith(prefix));

  if (standalone) return <>{children}</>;

  return (
    <>
      <SiteHeader />
      <div className="min-h-[60vh]">{children}</div>
      <SiteFooter />
    </>
  );
}
