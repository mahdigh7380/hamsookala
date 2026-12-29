'use client';

export interface StoredUser {
  id?: string;
  phone?: string;
  role?: string;
  status?: string;
  priceLevel?: string;
  fullName?: string;
  shopName?: string;
}

export const AUTH_CHANGED_EVENT = 'hamsookala-auth-changed';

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
