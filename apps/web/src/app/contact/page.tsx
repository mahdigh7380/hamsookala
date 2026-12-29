import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { getSiteConfig } from '@/lib/site-config';
import { phoneHref, whatsappUrl } from '@/lib/format';

export const metadata: Metadata = {
  title: 'تماس با همسوکالا',
  description: 'تماس با همسوکالا برای استعلام قیمت عمده لوازم جانبی موبایل، همکاری، پیگیری سفارش و دریافت راهنمایی.',
  alternates: { canonical: '/contact' },
};

export default async function ContactPage() {
  const siteConfig = await getSiteConfig();
  const { contact, brand } = siteConfig;
  return (
    <main>
      <PageHero eyebrow="ما در کنار شما هستیم" title="تماس با همسوکالا" description="برای استعلام قیمت، ثبت سفارش عمده یا همکاری با ما از یکی از راه‌های زیر استفاده کنید." />
      <section className="container-page py-14 sm:py-20">
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <a href={phoneHref(contact.phones[0])} className="card card-hover p-6"><Icon name="phone" className="h-7 w-7 text-brand-600" /><h2 className="mt-4 font-extrabold">تلفن تماس</h2><p className="mt-2 text-sm leading-7 text-muted" dir="ltr">{contact.phones.join('\n')}</p></a>
          <a href={`mailto:${contact.email}`} className="card card-hover p-6"><Icon name="mail" className="h-7 w-7 text-brand-600" /><h2 className="mt-4 font-extrabold">ایمیل</h2><p className="mt-2 break-all text-sm text-muted" dir="ltr">{contact.email}</p></a>
          <a href={contact.social.telegram || whatsappUrl(contact.whatsapp)} target="_blank" rel="noreferrer" className="card card-hover p-6"><Icon name="telegram" className="h-7 w-7 text-brand-600" /><h2 className="mt-4 font-extrabold">تلگرام و واتس‌اپ</h2><p className="mt-2 text-sm text-muted" dir="ltr">{contact.telegram}</p></a>
          <div className="card p-6"><Icon name="clock" className="h-7 w-7 text-brand-600" /><h2 className="mt-4 font-extrabold">ساعت کاری</h2><p className="mt-2 text-sm leading-7 text-muted">{contact.workingHours}</p></div>
        </div>
        <div className="mt-10 grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
          <div className="card p-6 sm:p-8"><h2 className="text-xl font-extrabold text-ink">نشانی {brand.nameFa}</h2><p className="mt-4 flex items-start gap-3 text-sm leading-7 text-muted"><Icon name="map-pin" className="mt-1 h-5 w-5 shrink-0 text-brand-600" />{contact.address}</p>{contact.googleMapsUrl && <a href={contact.googleMapsUrl} target="_blank" rel="noreferrer" className="btn-outline mt-6">مشاهده روی نقشه <Icon name="arrow-left" className="h-4 w-4" /></a>}<div className="mt-8 flex flex-wrap gap-3"><a href={whatsappUrl(contact.whatsapp, 'سلام همسوکالا، برای استعلام قیمت عمده راهنمایی می‌خواهم.')} target="_blank" rel="noreferrer" className="btn-accent"><Icon name="whatsapp" className="h-5 w-5" /> گفت‌وگو در واتس‌اپ</a><Link href="/glass" className="btn-primary">ثبت سفارش آنلاین <Icon name="arrow-left" className="h-4 w-4" /></Link></div></div>
          <div className="rounded-3xl bg-brand-950 p-6 text-white sm:p-8"><Icon name="headset" className="h-8 w-8 text-accent-300" /><h2 className="mt-4 text-xl font-extrabold">راهنمایی قبل از خرید</h2><p className="mt-3 text-sm leading-7 text-brand-100">اگر مدل گوشی یا تعداد موردنظرتان را نمی‌دانید، کارشناسان ما شما را راهنمایی می‌کنند.</p><ul className="mt-5 space-y-3 text-sm text-brand-100"><li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-emerald-300" /> استعلام قیمت عمده</li><li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-emerald-300" /> راهنمای انتخاب گلس</li><li className="flex items-center gap-2"><Icon name="check" className="h-4 w-4 text-emerald-300" /> پیگیری سفارش</li></ul></div>
        </div>
      </section>
    </main>
  );
}
