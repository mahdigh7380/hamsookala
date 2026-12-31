import Link from 'next/link';
import { getSiteConfig } from '@/lib/site-config';
import { HeroSlider } from '@/components/hero-slider';
import { SectionHeading } from '@/components/section-heading';
import { CategoryCard } from '@/components/category-card';
import { ProductCard } from '@/components/product-card';
import { AmazingProducts } from '@/components/amazing-products';
import { Icon } from '@/components/icons';
import { phoneHref, whatsappUrl } from '@/lib/format';
import { fetchAllCatalog, fetchCatalog, getLocalCategories } from '@/lib/catalog';

// Catalog and admin-managed content must be read at request time, not baked
// into a static build with fallback data.
export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [siteConfig, catalog, amazingCatalog] = await Promise.all([
    getSiteConfig(),
    fetchAllCatalog(new URLSearchParams({ sort: 'newest' })),
    fetchCatalog(new URLSearchParams({ amazing: 'true', limit: '8', sort: 'newest' })),
  ]);
  const { about, brand, contact, glass, newsletter, testimonials, blog } = siteConfig;
  const localCategories = getLocalCategories();
  const excelCategories = catalog.categories.map((category) => {
    const local = localCategories.find((item) => item.slug === category.slug || item.name === category.name);
    return {
      ...category,
      href: `/shop/category/${encodeURIComponent(category.slug)}`,
      image: category.imageUrl || local?.imageUrl || local?.image || '/categories/cat-other.jpg',
    };
  });
  // Accessories imported from the price list are the primary storefront;
  // glass stays available as a compact, separate ordering path.
  const categories = [...excelCategories, { id: 'glass', name: 'گلس موبایل', href: '/glass', image: '/categories/cat-glass.jpg' }];
  const products = catalog.items;
  const configuredLatest = siteConfig.showcase?.latest || [];
  const configuredProducts = configuredLatest.flatMap((selected) => {
    const product = products.find((item) =>
      item.id === selected.id || item.sku === selected.id || item.slug === selected.id,
    );
    return product ? [product] : [];
  }).slice(0, 8);
  const latest = configuredProducts.length ? configuredProducts : products.slice(0, 8);
  const bestsellers = [...products].sort((a, b) => Number(Boolean(b.attributes['برند'])) - Number(Boolean(a.attributes['برند']))).slice(0, 4);

  return (
    <main className="overflow-hidden">
      <HeroSlider slides={siteConfig.heroSlides} />

      {/* مزیت‌های اصلی فروشگاه */}
      <section className="container-page relative z-10 -mt-2 py-6" aria-label="مزیت‌های همسوکالا">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {siteConfig.featureStrip.map((feature) => (
            <div key={feature.id} className="card flex items-center gap-4 p-4">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <Icon name={feature.icon} className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-ink">{feature.title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted">{feature.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* انتخاب سریع دسته‌بندی */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="خرید آسان‌تر"
            title="دسته‌بندی محصولات"
            description="کالای موردنظر خود را انتخاب کنید؛ از گلس موبایل تا کابل و هدفون، با قیمت عمده و تحویل سریع."
            href="/shop"
            linkLabel="مشاهده فروشگاه"
          />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {categories.map((category, index) => (
              <CategoryCard key={category.id} category={category} index={index} />
            ))}
          </div>
        </div>
      </section>

      <AmazingProducts initialProducts={amazingCatalog.items} />

      {/* جدیدترین‌ها */}
      <section className="section container-page">
        <SectionHeading
          eyebrow="تازه‌های همسوکالا"
          title="جدیدترین محصولات"
            description="کابل، شارژر، هندزفری، هدفون و سایر لوازم جانبی موبایل را با شرایط همکاری عمده مشاهده کنید."
          href="/shop"
          linkLabel="همه محصولات"
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {latest.map((product) => <ProductCard key={product.id} product={product} />)}
        </div>
      </section>

      {/* ویترین ویژه گلس */}
      <section className="bg-brand-950 py-14 text-white sm:py-20">
        <div className="container-page grid items-center gap-10 lg:grid-cols-2">
          <div className="relative order-2 lg:order-1">
            <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-brand-500/30 blur-3xl" />
            <img src="/glass-hero.jpg" alt="گلس موبایل همسوکالا" className="relative aspect-[4/3] w-full rounded-3xl border border-white/10 object-cover shadow-2xl" />
            <div className="absolute -bottom-5 right-5 rounded-2xl bg-white p-4 text-ink shadow-card-hover">
              <p className="text-xs font-bold text-brand-700">ضمانت اصالت</p>
              <p className="mt-1 flex items-center gap-1 text-xs text-muted"><Icon name="shield" className="h-4 w-4 text-emerald-500" /> کنترل کیفیت پیش از ارسال</p>
            </div>
          </div>
          <div className="order-1 lg:order-2">
            <span className="chip-accent !bg-accent-500/15 !text-accent-300"><Icon name="sparkles" className="h-4 w-4" /> پیشنهاد ویژه</span>
            <h2 className="mt-5 text-3xl font-black leading-[1.4] sm:text-4xl">گلس موبایل؛ محافظت مطمئن برای هر مدل گوشی</h2>
            <p className="mt-5 max-w-xl text-base leading-8 text-brand-100">{glass.intro}</p>
            <ul className="mt-6 grid gap-3 text-sm text-brand-100 sm:grid-cols-2">
              {['شیشه کامل و مات', 'پرایوی و ضدضربه', 'مناسب تمام برندها', 'قیمت پلکانی عمده'].map((item) => (
                <li key={item} className="flex items-center gap-2"><span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-400/20 text-emerald-300"><Icon name="check" className="h-3 w-3" /></span>{item}</li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/glass" className="btn-accent !px-6 !py-3.5">سفارش آنلاین گلس <Icon name="arrow-left" className="h-5 w-5" /></Link>
              <a href={whatsappUrl(contact.whatsapp, 'سلام همسوکالا، برای سفارش عمده گلس راهنمایی می‌خواهم.')} target="_blank" rel="noreferrer" className="btn !border !border-white/25 !bg-white/10 !px-6 !py-3.5 !text-white hover:bg-white/20"><Icon name="whatsapp" className="h-5 w-5" /> مشاوره تلفنی</a>
            </div>
          </div>
        </div>
      </section>

      {/* درباره ما */}
      <section id="about" className="section container-page scroll-mt-28">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-extrabold text-accent-600">داستان همسوکالا</p>
            <h2 className="section-title">{about.title}</h2>
            <p className="mt-5 text-base leading-8 text-muted">{about.intro}</p>
            {about.paragraphs.map((paragraph) => <p key={paragraph} className="mt-4 text-sm leading-7 text-slate-500">{paragraph}</p>)}
            <Link href="/about" className="btn-outline mt-7">بیشتر درباره ما <Icon name="arrow-left" className="h-4 w-4" /></Link>
          </div>
          <div className="relative">
            <img src="/hero-wholesale.jpg" alt="فعالیت عمده‌فروشی همسوکالا" className="aspect-[4/3] w-full rounded-3xl object-cover shadow-card" />
            <div className="absolute -bottom-6 -right-2 grid max-w-xs grid-cols-2 gap-3 rounded-2xl bg-white p-4 shadow-card-hover sm:-right-6">
              {about.stats.slice(0, 2).map((stat) => (
                <div key={stat.label} className="rounded-xl bg-brand-50 p-3 text-center">
                  <strong className="block text-xl font-black text-brand-700">{stat.value}</strong>
                  <span className="mt-1 block text-[11px] leading-4 text-muted">{stat.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-16 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {about.stats.map((stat) => (
            <div key={stat.label} className="rounded-2xl border border-slate-100 bg-white p-5 text-center shadow-card">
              <strong className="block text-2xl font-black text-brand-700">{stat.value}</strong>
              <span className="mt-2 block text-xs text-muted">{stat.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {about.whyUs.map((item) => (
            <div key={item.title} className="rounded-2xl bg-brand-50/70 p-5">
              <Icon name={item.icon} className="h-6 w-6 text-brand-600" />
              <h3 className="mt-3 text-sm font-extrabold text-ink">{item.title}</h3>
              <p className="mt-2 text-xs leading-6 text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* پرفروش‌ترین‌ها */}
      <section className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading
            eyebrow="انتخاب همکاران"
            title="پرفروش‌ترین‌های هفته"
            description="پرفروش‌ترین لوازم جانبی موبایل در میان فروشگاه‌های همکار همسوکالا."
            href="/shop"
            linkLabel="مشاهده لوازم جانبی"
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {bestsellers.map((product) => <ProductCard key={product.id} product={product} />)}
          </div>
        </div>
      </section>

      {/* نظرات مشتریان */}
      <section className="section container-page">
        <SectionHeading eyebrow="اعتماد شما" title="نظرات مشتریان همسوکالا" description="تجربه همکارانی که از خدمات ما استفاده کرده‌اند." />
        <div className="grid gap-4 md:grid-cols-3">
          {testimonials.map((testimonial) => (
            <figure key={testimonial.id} className="card flex flex-col p-6">
              <div className="flex gap-1 text-amber-400" aria-label="امتیاز ۵ از ۵">
                {Array.from({ length: 5 }).map((_, index) => <Icon key={index} name="star" className="h-4 w-4 fill-current" />)}
              </div>
              <blockquote className="mt-4 flex-1 text-sm leading-7 text-slate-600">«{testimonial.text}»</blockquote>
              <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-100 text-brand-700"><Icon name="user" className="h-5 w-5" /></span>
                <div><strong className="block text-sm text-ink">{testimonial.name}</strong><span className="mt-1 block text-xs text-slate-400">{testimonial.role}</span></div>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* وبلاگ */}
      <section id="blog" className="bg-white py-14 sm:py-20">
        <div className="container-page">
          <SectionHeading eyebrow="دانستنی‌های خرید" title="وبلاگ همسوکالا" description="راهنمای انتخاب و استفاده از لوازم جانبی موبایل." href="/blog" linkLabel="همه مقالات" />
          <div className="grid gap-5 md:grid-cols-3">
            {blog.map((post) => (
              <article key={post.id} className="card card-hover overflow-hidden">
                <Link href={post.href} className="block aspect-[16/10] overflow-hidden"><img src={post.image} alt={post.title} loading="lazy" className="h-full w-full object-cover transition duration-500 hover:scale-105" /></Link>
                <div className="p-5">
                  <div className="flex items-center justify-between text-xs"><span className="chip">{post.tag}</span><time className="text-slate-400">{post.date}</time></div>
                  <h3 className="mt-4 text-base font-extrabold leading-7 text-ink"><Link href={post.href} className="transition hover:text-brand-700">{post.title}</Link></h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{post.excerpt}</p>
                  <Link href={post.href} className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-brand-700">ادامه مطلب <Icon name="arrow-left" className="h-3.5 w-3.5" /></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* خبرنامه و تماس */}
      <section className="container-page py-14 sm:py-20">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-brand-700 via-brand-600 to-brand-500 px-6 py-10 text-white shadow-card-hover sm:px-10">
          <div className="absolute -left-16 -top-20 h-64 w-64 rounded-full bg-accent-400/20 blur-3xl" />
          <div className="relative grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
            <div>
              <span className="flex items-center gap-2 text-xs font-bold text-brand-100"><Icon name="send" className="h-4 w-4" /> اطلاع‌رسانی هوشمند</span>
              <h2 className="mt-3 text-2xl font-black sm:text-3xl">{newsletter.title}</h2>
              <p className="mt-3 max-w-xl text-sm leading-7 text-brand-100">{newsletter.subtitle}</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row lg:justify-end">
              <a href={`mailto:${contact.email}?subject=${encodeURIComponent('درخواست اطلاع‌رسانی همسوکالا')}`} className="btn !bg-white !px-5 !py-3.5 !text-brand-700 hover:!bg-brand-50"><Icon name="mail" className="h-5 w-5" /> دریافت از طریق ایمیل</a>
              <Link href="/contact" className="btn !border !border-white/30 !bg-white/10 !px-5 !py-3.5 !text-white hover:bg-white/20">تماس با ما</Link>
            </div>
          </div>
        </div>
      </section>

      <section id="contact" className="container-page scroll-mt-28 pb-4">
        <SectionHeading eyebrow="همیشه در دسترس" title="تماس با همسوکالا" description="برای استعلام قیمت عمده، همکاری یا پیگیری سفارش با ما در ارتباط باشید." />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <a href={phoneHref(contact.phones[0])} className="card card-hover p-5" dir="rtl"><Icon name="phone" className="h-6 w-6 text-brand-600" /><h3 className="mt-3 text-sm font-extrabold">تلفن تماس</h3><p className="mt-2 text-sm text-muted" dir="ltr">{contact.phones.join(' · ')}</p></a>
          <a href={`mailto:${contact.email}`} className="card card-hover p-5" dir="rtl"><Icon name="mail" className="h-6 w-6 text-brand-600" /><h3 className="mt-3 text-sm font-extrabold">ایمیل</h3><p className="mt-2 break-all text-sm text-muted" dir="ltr">{contact.email}</p></a>
          <div className="card p-5"><Icon name="map-pin" className="h-6 w-6 text-brand-600" /><h3 className="mt-3 text-sm font-extrabold">نشانی</h3><p className="mt-2 text-sm leading-6 text-muted">{contact.address}</p></div>
          <div className="card p-5"><Icon name="clock" className="h-6 w-6 text-brand-600" /><h3 className="mt-3 text-sm font-extrabold">ساعت کاری</h3><p className="mt-2 text-sm leading-6 text-muted">{contact.workingHours}</p></div>
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-brand-100 bg-brand-50 p-5">
          <p className="text-sm font-bold text-brand-900">برای خرید عمده لوازم جانبی، کاتالوگ را ببینید و سبد خود را بسازید.</p>
          <div className="flex gap-2"><a href={whatsappUrl(contact.whatsapp)} target="_blank" rel="noreferrer" className="btn-outline !py-2.5"><Icon name="whatsapp" className="h-4 w-4" /> واتس‌اپ</a><Link href="/shop" className="btn-primary !py-2.5">مشاهده کاتالوگ <Icon name="arrow-left" className="h-4 w-4" /></Link></div>
        </div>
      </section>

      {/* متن سئو طبیعی برای موتورهای جستجو */}
      <section className="container-page py-12">
        <div className="rounded-2xl border border-slate-100 bg-white p-6 text-sm leading-8 text-slate-500 shadow-card sm:p-8">
          <h2 className="text-lg font-extrabold text-ink">خرید عمده لوازم جانبی موبایل از همسوکالا</h2>
          <p className="mt-3">همسوکالا به‌عنوان پخش عمده و واردکننده مستقیم لوازم جانبی موبایل، انواع گلس موبایل، قاب گوشی، کابل شارژ، هدفون، ایرپاد و پاوربانک را با قیمت رقابتی عرضه می‌کند. اگر به دنبال <strong className="text-brand-700">عمده‌فروشی گلس موبایل</strong>، <strong className="text-brand-700">خرید عمده قطعات موبایل</strong> یا تامین کالا برای فروشگاه خود هستید، می‌توانید مدل موردنظر را انتخاب و تعداد دلخواه را در صفحه سفارش گلس ثبت کنید. ارسال به سراسر ایران و پشتیبانی قبل و بعد از خرید از مزیت‌های همکاری با {brand.nameFa} است.</p>
        </div>
      </section>
    </main>
  );
}
