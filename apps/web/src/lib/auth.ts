// Shared by browser components and server catalog loaders. Every browser API
// access is guarded so importing this module during SSR remains safe.
export interface StoredUser {
  id?: string;
  phone?: string;
  username?: string;
  role?: string;
  status?: string;
  priceLevel?: string;
  fullName?: string;
  shopName?: string;
}

export const AUTH_CHANGED_EVENT = 'hamsookala-auth-changed';
export const AUTH_NOTICE_EVENT = 'hamsookala-auth-notice';
export const AUTH_NOTICE_KEY = 'hamsookala_auth_notice';

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('hamsookala_access_token');
}

export function getStoredUser(): StoredUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem('hamsookala_user');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function canViewPrices(): boolean {
  return Boolean(getAccessToken() && getStoredUser()?.status === 'APPROVED');
}

export function notifyAuthChanged(): void {
  if (typeof window !== 'undefined') window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function setAuthNotice(message: string): void {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(AUTH_NOTICE_KEY, message);
  window.dispatchEvent(new Event(AUTH_NOTICE_EVENT));
}
