/**
 * Public site content is edited in site.content.json (no component changes needed).
 * Product prices are never stored here; they come only from the authenticated API.
 */
import content from './site.content.json';
import type { CatalogProduct } from '@/lib/catalog';
import { scrubPublicContent } from '@/lib/public-content';

export interface NavItem { label: string; href: string }
export interface Slide {
  id: string;
  title: string;
  subtitle?: string;
  cta?: string;
  href?: string;
  image: string;
  textColor?: 'light' | 'dark';
}
export interface Feature { id: string; title: string; desc: string; icon: string }
export interface Category {
  id: string;
  name: string;
  slug?: string;
  parentId?: string | null;
  href: string;
  image: string;
}
export interface ShowcaseProduct {
  id: string;
  name: string;
  href: string;
  image: string;
  priceToman?: number;
  badge?: string;
  rating?: number;
}
export interface Testimonial { id: string; name: string; role: string; text: string; avatar?: string }
export interface BlogPost { id: string; title: string; excerpt: string; href: string; image: string; tag: string; date: string }
export interface FaqItem { question: string; answer: string }

// Kept as aliases for older imports; new catalog code uses CatalogProduct.
export interface GlassVariant { id: string; label: string; priceToman?: number; stock?: string }
export interface GlassModel extends CatalogProduct {}

export interface SiteConfig {
  brand: typeof content.brand;
  contact: typeof content.contact;
  about: typeof content.about;
  nav: NavItem[];
  heroSlides: Slide[];
  featureStrip: Feature[];
  categories: Category[];
  showcase: { latest: ShowcaseProduct[]; bestsellers: ShowcaseProduct[] };
  testimonials: Testimonial[];
  blog: BlogPost[];
  newsletter: typeof content.newsletter;
  glass: Omit<typeof content.glass, 'models'> & { models: CatalogProduct[] };
  footer: typeof content.footer;
  seo: typeof content.seo;
}

export const siteConfig = scrubPublicContent(content) as unknown as SiteConfig;
export type { CatalogProduct } from '@/lib/catalog';
