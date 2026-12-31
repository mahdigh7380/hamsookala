'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { type Slide } from '@/content/site';
import { useSiteConfig } from '@/lib/use-site-config';
import { Icon } from './icons';
import { toPersianDigits } from '@/lib/format';

export function HeroSlider({ slides }: { slides: Slide[] }) {
  const config = useSiteConfig();
  const items = config.heroSlides?.length ? config.heroSlides : slides;
  const [active, setActive] = useState(0);

  useEffect(() => {
    if (items.length < 2) return;
    const timer = window.setInterval(() => setActive((value) => (value + 1) % items.length), 6500);
    return () => window.clearInterval(timer);
  }, [items.length]);

  if (!items.length) return null;
  const slide = items[active] || items[0];
  const go = (direction: number) => setActive((value) => (value + direction + items.length) % items.length);

  return (
    <section className="relative overflow-hidden bg-brand-950" aria-label="بنرهای همسوکالا">
      <div className="absolute inset-0">
        {items.map((item, index) => (
          <img
            key={item.id}
            src={item.image}
            alt=""
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${index === active ? 'opacity-100' : 'opacity-0'}`}
            aria-hidden={index !== active}
          />
        ))}
        <div className="absolute inset-0 bg-gradient-to-l from-brand-950/95 via-brand-950/65 to-brand-950/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-950/60 via-transparent to-transparent" />
      </div>

      <div className="container-page relative flex min-h-[320px] items-center py-10 sm:min-h-[360px] sm:py-12">
        <div key={slide.id} className="max-w-2xl animate-fade-up text-white">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold text-brand-100 backdrop-blur">
            <Icon name="sparkles" className="h-4 w-4 text-accent-300" />
            {config.brand.heroBadge}
          </div>
          <h1 className="text-2xl font-black leading-[1.35] tracking-tight sm:text-4xl sm:leading-[1.3]">{slide.title}</h1>
          {slide.subtitle && <p className="mt-3 max-w-xl text-sm leading-7 text-brand-100 sm:text-base">{slide.subtitle}</p>}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            {slide.cta && slide.href && (
              <Link href={slide.href} className="btn-accent !px-6 !py-3.5">
                {slide.cta}
                <Icon name="arrow-left" className="h-5 w-5" />
              </Link>
            )}
            <Link href="/shop" className="btn !border !border-white/30 !bg-white/10 !px-6 !py-3.5 !text-white backdrop-blur transition hover:bg-white/20">
              <Icon name="grid" className="h-5 w-5" />
              مشاهده همه کالاها
            </Link>
          </div>
          <div className="mt-5 flex items-center gap-3 text-xs text-brand-200">
            <span className="flex items-center gap-1.5"><Icon name="shield" className="h-4 w-4" /> کالای اصل</span>
            <span className="h-4 w-px bg-white/20" />
            <span className="flex items-center gap-1.5"><Icon name="truck" className="h-4 w-4" /> تحویل سریع</span>
          </div>
        </div>
      </div>

      <div className="container-page absolute inset-x-0 bottom-4 flex items-center justify-between">
        <div className="flex items-center gap-2" aria-label="انتخاب بنر">
          {items.map((item, index) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActive(index)}
              className={`h-2.5 rounded-full transition-all ${index === active ? 'w-8 bg-accent-400' : 'w-2.5 bg-white/45 hover:bg-white'}`}
              aria-label={`بنر ${toPersianDigits(index + 1)}`}
              aria-current={index === active ? 'true' : undefined}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="ml-2 text-xs text-white/70" dir="ltr">{toPersianDigits(active + 1)} / {toPersianDigits(items.length)}</span>
          <button type="button" onClick={() => go(-1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition hover:bg-white/15" aria-label="بنر قبلی"><Icon name="arrow-right" className="h-4 w-4" /></button>
          <button type="button" onClick={() => go(1)} className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 text-white transition hover:bg-white/15" aria-label="بنر بعدی"><Icon name="arrow-left" className="h-4 w-4" /></button>
        </div>
      </div>
    </section>
  );
}
