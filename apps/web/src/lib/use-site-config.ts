'use client';

import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { siteConfig as fallbackConfig, type SiteConfig } from '@/content/site';
import { mergeSiteContent } from './site-config';

const SiteConfigContext = createContext<SiteConfig | null>(null);

async function requestSiteConfig(apiBase: string): Promise<SiteConfig | null> {
  const response = await fetch(`${apiBase.replace(/\/$/, '')}/content/site`, { cache: 'no-store' });
  if (!response.ok) return null;
  const content = await response.json();
  return content ? mergeSiteContent(content) : null;
}

/**
 * Share the server-rendered content with client components. This keeps the
 * first HTML and hydration render in sync with admin edits; the subsequent
 * request only refreshes the content after hydration or navigation.
 */
export function SiteConfigProvider({ initialConfig, children }: { initialConfig: SiteConfig; children: ReactNode }) {
  const [config, setConfig] = useState<SiteConfig>(initialConfig);
  const pathname = usePathname();

  useEffect(() => setConfig(initialConfig), [initialConfig]);

  useEffect(() => {
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
    const reload = () => {
      requestSiteConfig(apiBase)
        .then((content) => { if (active && content) setConfig(content); })
        .catch(() => undefined);
    };
    reload();
    window.addEventListener('hamsookala-content-changed', reload);
    return () => {
      active = false;
      window.removeEventListener('hamsookala-content-changed', reload);
    };
  }, [pathname]);

  return createElement(SiteConfigContext.Provider, { value: config }, children);
}

export function useSiteConfig(): SiteConfig {
  const context = useContext(SiteConfigContext);
  const [localConfig, setLocalConfig] = useState<SiteConfig>(fallbackConfig);

  // Keep the hook usable in isolation (and in tests) without a provider.
  useEffect(() => {
    if (context) return;
    let active = true;
    const apiBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
    const reload = () => {
      requestSiteConfig(apiBase)
        .then((content) => { if (active && content) setLocalConfig(content); })
        .catch(() => undefined);
    };
    reload();
    window.addEventListener('hamsookala-content-changed', reload);
    return () => {
      active = false;
      window.removeEventListener('hamsookala-content-changed', reload);
    };
  }, [context]);

  return context ?? localConfig;
}
