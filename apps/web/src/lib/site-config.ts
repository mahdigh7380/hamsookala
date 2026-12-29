import { siteConfig as fallbackConfig, type SiteConfig } from '@/content/site';
import { getApiUrl } from './api-url';

function mergeContent<T>(base: T, override: unknown): T {
  // API content is a partial override: scalar values and arrays replace the
  // corresponding fallback value, while plain objects are merged recursively.
  if (override === undefined) return base;
  if (Array.isArray(override)) return override as T;
  if (!override || typeof override !== 'object') return override as T;
  if (!base || typeof base !== 'object' || Array.isArray(base)) return override as T;
  const result: Record<string, unknown> = { ...(base as Record<string, unknown>) };
  for (const [key, value] of Object.entries(override as Record<string, unknown>)) {
    result[key] = key in result ? mergeContent(result[key], value) : value;
  }
  return result as T;
}

export function mergeSiteContent(content: unknown): SiteConfig {
  return mergeContent(fallbackConfig, content);
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const url = getApiUrl('/content/site');
  // A relative URL is only valid in the browser, where Next proxies it.
  // Server components use API_INTERNAL_URL when it is configured.
  if (url.startsWith('/') && typeof window === 'undefined') return fallbackConfig;
  try {
    const response = await fetch(url, { cache: 'no-store', signal: AbortSignal.timeout(3000) });
    if (!response.ok) return fallbackConfig;
    const content = await response.json();
    return content ? mergeSiteContent(content) : fallbackConfig;
  } catch {
    return fallbackConfig;
  }
}
