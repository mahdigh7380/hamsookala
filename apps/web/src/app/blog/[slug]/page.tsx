import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/icons';
import { getSiteConfig } from '@/lib/site-config';

interface BlogPostPageProps { params: { slug: string } }

export async function generateStaticParams() {
  const config = await getSiteConfig();
  return config.blog.map((post) => ({ slug: post.href.split('/').pop() ?? '' }));
}

export async function generateMetadata({ params }: BlogPostPageProps): Promise<Metadata> {
  const config = await getSiteConfig();
  const post = config.blog.find((item) => item.href.split('/').pop() === params.slug);
  if (!post) return { title: 'مقاله یافت نشد' };
  return { title: post.title, description: post.excerpt, alternates: { canonical: post.href } };
}

export default async function BlogPostPage({ params }: BlogPostPageProps) {
  const config = await getSiteConfig();
  const post = config.blog.find((item) => item.href.split('/').pop() === params.slug);
  if (!post) notFound();
  return (
    <main className="container-page py-10 sm:py-16">
      <nav className="flex items-center gap-2 text-xs text-slate-400"><Link href="/" className="hover:text-brand-700">صفحه اصلی</Link><span>/</span><Link href="/blog" className="hover:text-brand-700">وبلاگ</Link><span>/</span><span className="text-slate-600">{post.tag}</span></nav>
      <article className="mx-auto mt-8 max-w-4xl">
        <span className="chip">{post.tag}</span><h1 className="mt-5 text-3xl font-black leading-[1.5] text-ink sm:text-4xl">{post.title}</h1><div className="mt-4 flex items-center gap-3 text-xs text-slate-400"><time>{post.date}</time><span>·</span><span>همسوکالا</span></div><img src={post.image} alt={post.title} className="mt-8 aspect-[16/9] w-full rounded-3xl object-cover shadow-card" /><p className="mt-8 text-lg font-bold leading-9 text-slate-700">{post.excerpt}</p><div className="mt-6 space-y-5 text-base leading-9 text-slate-600"><p>انتخاب صحیح لوازم جانبی موبایل نقش مهمی در کارایی روزمره و محافظت از گوشی دارد. در همسوکالا توصیه می‌کنیم پیش از خرید، مدل دقیق گوشی، نوع استفاده و شرایط گارانتی را در نظر بگیرید.</p><p>برای دریافت مشاوره و استعلام قیمت عمده، می‌توانید از صفحه تماس با ما اقدام کنید یا مدل موردنظر را در صفحه سفارش گلس انتخاب نمایید.</p></div><div className="mt-10 flex flex-wrap gap-3 rounded-2xl bg-brand-50 p-6"><Link href="/contact" className="btn-primary">مشاوره خرید <Icon name="arrow-left" className="h-4 w-4" /></Link><Link href="/blog" className="btn-outline">بازگشت به وبلاگ</Link></div>
      </article>
    </main>
  );
}
