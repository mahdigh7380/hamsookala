'use client';

import { useEffect, useState } from 'react';
import { AUTH_NOTICE_EVENT, AUTH_NOTICE_KEY } from '@/lib/auth';
import { Icon } from './icons';

export function AuthNotice() {
  const [message, setMessage] = useState('');

  useEffect(() => {
    const read = () => setMessage(window.sessionStorage.getItem(AUTH_NOTICE_KEY) || '');
    read();
    window.addEventListener(AUTH_NOTICE_EVENT, read);
    window.addEventListener('storage', read);
    return () => {
      window.removeEventListener(AUTH_NOTICE_EVENT, read);
      window.removeEventListener('storage', read);
    };
  }, []);

  if (!message) return null;

  function close() {
    window.sessionStorage.removeItem(AUTH_NOTICE_KEY);
    setMessage('');
  }

  return (
    <div className="border-b border-brand-200 bg-brand-50 px-4 py-3 text-sm text-brand-900" role="status">
      <div className="container-page flex items-start justify-between gap-4">
        <p className="flex items-start gap-2 leading-6">
          <Icon name="user" className="mt-1 h-4 w-4 shrink-0 text-brand-600" />
          {message}
        </p>
        <button type="button" onClick={close} className="shrink-0 rounded-lg px-2 py-1 text-xs font-bold hover:bg-brand-100" aria-label="بستن پیام">
          بستن
        </button>
      </div>
    </div>
  );
}
