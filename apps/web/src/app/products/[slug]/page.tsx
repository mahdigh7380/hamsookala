import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductDetail } from '@/components/product-detail';
import { fetchProduct } from '@/lib/catalog';
import { getSiteConfig } from '@/lib/site-config';

export const dynamic = 'force-dynamic';

interface ProductPageProps { params: { slug: string } }

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const [product, config] = await Promise.all([fetchProduct(params.slug), getSiteConfig()]);
  if (!product) return { title: `محصول یافت نشد | ${config.brand.nameFa}` };
  const base = product.categoryId === 'glass' ? '/glass' : '/products';
  return {
    title: `${product.name} | ${config.brand.nameFa}`,
    description: product.description?.split('\n')[0] || `مشخصات و سفارش عمده ${product.name}`,
    alternates: { canonical: `${base}/${product.slug}` },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const [product, config] = await Promise.all([fetchProduct(params.slug), getSiteConfig()]);
  if (!product) notFound();
  const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    sku: product.sku,
    image: product.images,
    description: product.description,
    brand: { '@type': 'Brand', name: product.attributes['برند'] || product.brand || config.brand.nameFa },
  };
  return <><ProductDetail initialProduct={product} /><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, '\\u003c') }} /></>;
}
