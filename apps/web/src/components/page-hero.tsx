import Link from 'next/link';
import { Icon } from './icons';

export function PageHero({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return (
    <section className="relative overflow-hidden bg-brand-950 py-12 text-white sm:py-16">
      <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-brand-500/30 blur-3xl" />
      <div className="absolute -bottom-24 right-1/4 h-64 w-64 rounded-full bg-accent-500/10 blur-3xl" />
      <div className="container-page relative">
        <nav className="flex items-center gap-2 text-xs text-brand-200" aria-label="مسیر صفحه"><Link href="/" className="hover:text-white">صفحه اصلی</Link><span>/</span><span className="text-white">{title}</span></nav>
        <p className="mt-8 text-xs font-extrabold text-accent-300">{eyebrow}</p>
        <h1 className="mt-3 text-3xl font-black leading-[1.4] sm:text-4xl">{title}</h1>
        <p className="mt-4 max-w-3xl text-base leading-8 text-brand-100">{description}</p>
        <div className="mt-6 flex items-center gap-2 text-xs text-brand-200"><Icon name="shield" className="h-4 w-4 text-emerald-300" /> تضمین اصالت و پشتیبانی همسوکالا</div>
      </div>
    </section>
  );
}
