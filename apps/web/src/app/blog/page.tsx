import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHero } from '@/components/page-hero';
import { Icon } from '@/components/icons';
import { getSiteConfig } from '@/lib/site-config';

export const metadata: Metadata = {
  title: 'وبلاگ لوازم جانبی موبایل',
  description: 'مقالات و راهنمای خرید گلس، قاب، هدفون و سایر لوازم جانبی موبایل از همسوکالا.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage() {
  const siteConfig = await getSiteConfig();
  return (
    <main>
      <PageHero eyebrow="دانستنی‌های خرید" title="وبلاگ همسوکالا" description="راهنمای انتخاب، استفاده و نگهداری از لوازم جانبی موبایل؛ نوشته شده برای خریداران و فروشگاه‌ها." />
      <section className="container-page py-14 sm:py-20">
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {siteConfig.blog.map((post) => <article key={post.id} className="card card-hover overflow-hidden"><Link href={post.href} className="block aspect-[16/10] overflow-hidden"><img src={post.image} alt={post.title} className="h-full w-full object-cover transition duration-500 hover:scale-105" /></Link><div className="p-5"><div className="flex items-center justify-between text-xs"><span className="chip">{post.tag}</span><time className="text-slate-400">{post.date}</time></div><h2 className="mt-4 text-base font-extrabold leading-7"><Link href={post.href} className="hover:text-brand-700">{post.title}</Link></h2><p className="mt-2 text-sm leading-7 text-muted">{post.excerpt}</p><Link href={post.href} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700">ادامه مطلب <Icon name="arrow-left" className="h-3.5 w-3.5" /></Link></div></article>)}
        </div>
      </section>
    </main>
  );
}
