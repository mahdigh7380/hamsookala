'use client';

import Link from 'next/link';
import { useSiteConfig } from '@/lib/use-site-config';
import { Icon } from './icons';
import { phoneHref, whatsappUrl } from '@/lib/format';

export function SiteFooter() {
  const siteConfig = useSiteConfig();
  const { brand, contact, footer } = siteConfig;
  return (
    <footer className="mt-16 bg-ink text-slate-300">
      <div className="container-page grid gap-10 py-12 md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr_1fr]">
        <div>
          <Link href="/" className="inline-block rounded-xl bg-white p-2">
            <img src={brand.logo} alt={brand.nameFa} width={250} height={64} className="h-14 w-auto" />
          </Link>
          <p className="mt-5 max-w-sm text-sm leading-7 text-slate-400">{footer.about}</p>
          <div className="mt-5 flex items-center gap-2">
            {contact.social.instagram && (
              <a href={contact.social.instagram} target="_blank" rel="noreferrer" aria-label="اینستاگرام" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 transition hover:bg-brand-600 hover:text-white">
                <Icon name="instagram" />
              </a>
            )}
            {contact.social.telegram && (
              <a href={contact.social.telegram} target="_blank" rel="noreferrer" aria-label="تلگرام" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 transition hover:bg-brand-600 hover:text-white">
                <Icon name="telegram" />
              </a>
            )}
            <a href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noreferrer" aria-label="واتس‌اپ" className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 transition hover:bg-emerald-600 hover:text-white">
              <Icon name="whatsapp" />
            </a>
          </div>
        </div>

        {footer.columns.map((column) => (
          <div key={column.title}>
            <h2 className="text-sm font-extrabold text-white">{column.title}</h2>
            <ul className="mt-4 space-y-3">
              {column.links.map((link) => (
                <li key={`${column.title}-${link.label}`}>
                  <Link href={link.href} className="text-sm text-slate-400 transition hover:text-accent-300">
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="border-t border-white/10">
        <div className="container-page grid gap-5 py-6 text-sm md:grid-cols-3">
          <a href={phoneHref(contact.phones[0])} className="flex items-center gap-2 text-slate-300 transition hover:text-white" dir="ltr">
            <Icon name="phone" className="h-4 w-4 text-accent-400" />
            {contact.phones[0]}
          </a>
          <a href={`mailto:${contact.email}`} className="flex items-center gap-2 text-slate-300 transition hover:text-white" dir="ltr">
            <Icon name="mail" className="h-4 w-4 text-accent-400" />
            {contact.email}
          </a>
          <span className="flex items-center gap-2 text-slate-400">
            <Icon name="map-pin" className="h-4 w-4 text-accent-400" />
            {contact.address}
          </span>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="container-page flex flex-col gap-2 py-5 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {brand.sinceYear} {footer.copyright}</p>
          <p className="flex items-center gap-1.5"><Icon name="shield" className="h-4 w-4 text-brand-300" /> تضمین اصالت و کیفیت کالا</p>
        </div>
      </div>
    </footer>
  );
}
