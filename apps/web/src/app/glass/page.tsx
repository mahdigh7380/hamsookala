import type { Metadata } from 'next';
import Link from 'next/link';
import { GlassCatalog } from '@/components/glass-catalog';
import { Icon } from '@/components/icons';
import type { SiteConfig } from '@/content/site';
import { getSiteConfig } from '@/lib/site-config';
import { formatNumber } from '@/lib/format';

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  return {
    title: 'سفارش عمده گلس موبایل',
    description: 'خرید و سفارش عمده انواع گلس موبایل، گلس مات، پرایوی و ضدضربه برای تمام مدل‌های گوشی. انتخاب مدل، تعیین تعداد و ثبت آنلاین درخواست در همسوکالا.',
    keywords: ['گلس موبایل عمده', 'خرید عمده گلس گوشی', 'گلس مات', 'گلس پرایوی', 'گلس ضدضربه', 'پخش عمده گلس'],
    alternates: { canonical: '/glass' },
    openGraph: {
      title: 'سفارش عمده گلس موبایل | همسوکالا',
      description: 'هر مدل گوشی، هر تعداد؛ سفارش آنلاین گلس موبایل با قیمت عمده و ارسال سراسری.',
      url: '/glass',
      images: [{ url: new URL(siteConfig.seo.ogImage, siteConfig.seo.siteUrl).toString(), width: 1200, height: 630, alt: 'گلس موبایل همسوکالا' }],
    },
  };
}

// Deliberately no Offer/price data: pricing is disclosed only after server-side
// authentication and account approval.
function makeStructuredData(config: SiteConfig) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'گلس موبایل همسوکالا',
    numberOfItems: config.glass.models.length,
    itemListElement: config.glass.models.map((model, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      item: {
        '@type': 'Product',
        name: model.name,
        sku: model.sku,
        brand: { '@type': 'Brand', name: model.attributes['برند'] || 'همسوکالا' },
        image: model.images[0],
        url: `${config.seo.siteUrl}/glass/${encodeURIComponent(model.slug)}`,
      },
    })),
  };
}

export default async function GlassPage() {
  const siteConfig = await getSiteConfig();
  return (
    <main>
      <section className="relative overflow-hidden bg-brand-950 text-white">
        <img src="/glass-hero.jpg" alt="انواع گلس موبایل" className="absolute inset-0 h-full w-full object-cover opacity-35" />
        <div className="absolute inset-0 bg-gradient-to-l from-brand-950 via-brand-950/85 to-brand-900/40" />
        <div className="container-page relative py-12 sm:py-16">
          <nav className="flex items-center gap-2 text-xs text-brand-200" aria-label="مسیر صفحه"><Link href="/" className="hover:text-white">صفحه اصلی</Link><span>/</span><span className="text-white">سفارش گلس</span></nav>
          <div className="mt-8 grid items-end gap-8 lg:grid-cols-[1fr_auto]">
            <div className="max-w-3xl">
              <span className="chip-accent !bg-accent-500/15 !text-accent-300"><Icon name="sparkles" className="h-4 w-4" /> سفارش آنلاین و عمده</span>
              <h1 className="mt-5 text-3xl font-black leading-[1.4] sm:text-5xl">{siteConfig.glass.title}</h1>
              <p className="mt-5 max-w-2xl text-base leading-8 text-brand-100">{siteConfig.glass.subtitle}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 lg:min-w-[330px]">
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"><strong className="block text-2xl font-black">{formatNumber(siteConfig.glass.models.length)}+</strong><span className="mt-1 block text-[11px] text-brand-100">مدل گلس</span></div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"><strong className="block text-2xl font-black">هر تعداد</strong><span className="mt-1 block text-[11px] text-brand-100">سفارش عمده</span></div>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-4 text-center backdrop-blur"><strong className="block text-2xl font-black">سراسری</strong><span className="mt-1 block text-[11px] text-brand-100">ارسال سریع</span></div>
            </div>
          </div>
        </div>
      </section>

      <GlassCatalog />

      <section className="bg-white py-14 sm:py-20">
        <div className="container-page grid gap-10 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <p className="mb-2 text-xs font-extrabold text-accent-600">قبل از ثبت سفارش</p>
            <h2 className="section-title">سوالات متداول گلس موبایل</h2>
            <p className="section-sub">پاسخ‌های کوتاه درباره تعداد، اصالت کالا و ارسال.</p>
            <Link href="/contact" className="btn-outline mt-6">پرسش دیگری دارم <Icon name="arrow-left" className="h-4 w-4" /></Link>
          </div>
          <div className="space-y-3">
            {siteConfig.glass.faq.map((item, index) => (
              <details key={item.question} className="card group overflow-hidden" open={index === 0}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 text-sm font-extrabold text-ink">{item.question}<Icon name="chevron-down" className="h-4 w-4 shrink-0 text-brand-600 transition group-open:rotate-180" /></summary>
                <p className="border-t border-slate-100 px-5 py-4 text-sm leading-7 text-muted">{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(makeStructuredData(siteConfig)).replace(/</g, '\\u003c') }} />
    </main>
  );
}
