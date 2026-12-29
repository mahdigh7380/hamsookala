import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetail } from '@/components/product-detail';
import { fetchProduct } from '@/lib/catalog';
import { getSiteConfig } from '@/lib/site-config';

interface GlassProductPageProps { params: { slug: string } }

export async function generateStaticParams() {
  const config = await getSiteConfig();
  return config.glass.models.map((model) => ({ slug: model.slug }));
}

export async function generateMetadata({ params }: GlassProductPageProps): Promise<Metadata> {
  const product = await fetchProduct(params.slug);
  if (!product) return { title: 'گلس یافت نشد | همسوکالا' };
  return {
    title: `${product.name} | سفارش عمده همسوکالا`,
    description: product.description?.split('\n')[0] || `مشخصات و سفارش عمده ${product.name}`,
    alternates: { canonical: `/glass/${product.slug}` },
  };
}

export default async function GlassProductPage({ params }: GlassProductPageProps) {
  const product = await fetchProduct(params.slug);
  if (!product) notFound();
  const config = await getSiteConfig();
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    image: product.images,
    description: product.description,
    brand: { '@type': 'Brand', name: product.attributes['برند'] || config.brand.nameFa },
  };
  return <><ProductDetail initialProduct={product} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} /></>;
}
