import type { MetadataRoute } from 'next';
import { getSiteConfig } from '@/lib/site-config';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const config = await getSiteConfig();
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/admin', '/dashboard', '/api/'] },
    sitemap: `${config.seo.siteUrl.replace(/\/$/, '')}/sitemap.xml`,
  };
}
