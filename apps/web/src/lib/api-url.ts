/** Browser uses the Next rewrite; server components use the internal API URL. */
export function getApiBaseUrl(): string {
  const publicBase = process.env.NEXT_PUBLIC_API_URL || '/api/v1';
  if (typeof window === 'undefined' && process.env.API_INTERNAL_URL) {
    const internal = process.env.API_INTERNAL_URL.replace(/\/$/, '');
    return internal.endsWith('/api/v1') ? internal : `${internal}/api/v1`;
  }
  return publicBase.replace(/\/$/, '');
}

export function getApiUrl(path: string): string {
  return `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
}
