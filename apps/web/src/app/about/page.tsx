import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { getSiteConfig } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'درباره همسوکالا',
  description: 'آشنایی با همسوکالا، شبکه پخش عمده و واردات مستقیم لوازم جانبی موبایل با سال‌ها تجربه و ارسال سراسری.',
  alternates: { canonical: '/about' },
};

export default async function AboutPage() {
  const siteConfig = await getSiteConfig();
  const { about, brand, contact } = siteConfig;
  return (
    <main>
      <PageHero eyebrow="داستان و تجربه" title={about.title} description={about.intro} />
      <section className="container-page py-14 sm:py-20">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <img src="/hero-wholesale.jpg" alt="همسوکالا — پخش عمده لوازم جانبی" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-card" />
          <div>
            <h2 className="section-title">همراه مطمئن فروشگاه‌های ایران</h2>
            {about.paragraphs.map((paragraph) => <p key={paragraph} className="mt-5 text-sm leading-8 text-muted">{paragraph}</p>)}
            <div className="mt-7 flex flex-wrap gap-3"><Link href="/glass" className="btn-primary">مشاهده گلس موبایل <Icon name="arrow-left" className="h-4 w-4" /></Link><Link href="/contact" className="btn-outline">تماس با ما</Link></div>
          </div>
        </div>
        <div className="mt-16 grid grid-cols-2 gap-4 lg:grid-cols-4">
          {about.stats.map((stat) => <div key={stat.label} className="card p-6 text-center"><strong className="block text-3xl font-black text-brand-700">{stat.value}</strong><span className="mt-2 block text-sm text-muted">{stat.label}</span></div>)}
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {about.whyUs.map((item) => <div key={item.title} className="card p-6"><Icon name={item.icon} className="h-7 w-7 text-brand-600" /><h2 className="mt-4 font-extrabold text-ink">{item.title}</h2><p className="mt-2 text-sm leading-7 text-muted">{item.desc}</p></div>)}
        </div>
      </section>
      <section className="bg-white py-12"><div className="container-page flex flex-col items-start justify-between gap-5 rounded-3xl bg-brand-50 p-8 sm:flex-row sm:items-center"><div><h2 className="text-xl font-extrabold text-ink">برای همکاری با {brand.nameFa} آماده‌اید؟</h2><p className="mt-2 text-sm text-muted">{contact.workingHours} · {contact.address}</p></div><Link href="/contact" className="btn-accent">تماس و همکاری <Icon name="arrow-left" className="h-4 w-4" /></Link></div></section>
    </main>
  );
}
