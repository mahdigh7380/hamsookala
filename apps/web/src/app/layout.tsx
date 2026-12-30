import type { Metadata, Viewport } from 'next';
import '@fontsource/vazirmatn/arabic-400.css';
import '@fontsource/vazirmatn/arabic-500.css';
import '@fontsource/vazirmatn/arabic-600.css';
import '@fontsource/vazirmatn/arabic-700.css';
import '@fontsource/vazirmatn/arabic-800.css';
import '@fontsource/vazirmatn/arabic-900.css';
import './globals.css';
import { SiteShell } from '@/components/site-shell';
import type { SiteConfig } from '@/content/site';
import { getSiteConfig } from '@/lib/site-config';
import { SiteConfigProvider } from '@/lib/use-site-config';
import { CartProvider } from '@/lib/cart';

export async function generateMetadata(): Promise<Metadata> {
  const siteConfig = await getSiteConfig();
  const ogImage = new URL(siteConfig.seo.ogImage, siteConfig.seo.siteUrl).toString();
  return {
    metadataBase: new URL(siteConfig.seo.siteUrl),
    title: {
      default: siteConfig.seo.defaultTitle,
      template: siteConfig.seo.titleTemplate,
    },
    description: siteConfig.seo.description,
    keywords: siteConfig.seo.keywords,
    applicationName: siteConfig.brand.nameFa,
    authors: [{ name: siteConfig.brand.nameFa, url: siteConfig.seo.siteUrl }],
    creator: siteConfig.brand.nameFa,
    publisher: siteConfig.brand.nameFa,
    alternates: { canonical: '/' },
    openGraph: {
      type: 'website',
      locale: 'fa_IR',
      url: '/',
      siteName: siteConfig.brand.nameFa,
      title: siteConfig.seo.defaultTitle,
      description: siteConfig.seo.description,
      images: [{ url: ogImage, width: 1200, height: 630, alt: siteConfig.brand.legalName }],
    },
    twitter: {
      card: 'summary_large_image',
      title: siteConfig.seo.defaultTitle,
      description: siteConfig.seo.description,
      images: [ogImage],
      creator: siteConfig.seo.twitterHandle,
    },
    robots: { index: true, follow: true },
    icons: { icon: '/favicon.svg', shortcut: '/favicon.svg', apple: '/favicon.svg' },
    manifest: '/manifest.json',
  };
}

export const viewport: Viewport = {
  themeColor: '#3a49d6',
  width: 'device-width',
  initialScale: 1,
};

function makeOrganizationJsonLd(config: SiteConfig) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: config.brand.nameFa,
    alternateName: config.brand.nameEn,
    url: config.seo.siteUrl,
    logo: new URL(config.brand.logo, config.seo.siteUrl).toString(),
    description: config.seo.description,
    telephone: config.contact.phones[0],
    email: config.contact.email,
    address: {
      '@type': 'PostalAddress',
      addressLocality: config.contact.city,
      addressRegion: config.contact.province,
      streetAddress: config.contact.address,
      addressCountry: 'IR',
    },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const config = await getSiteConfig();
  return (
    <html lang="fa" dir="rtl">
      <body className="min-h-screen antialiased">
        <SiteConfigProvider initialConfig={config}>
          <CartProvider>
            <SiteShell>{children}</SiteShell>
          </CartProvider>
        </SiteConfigProvider>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(makeOrganizationJsonLd(config)).replace(/</g, '\\u003c') }} />
      </body>
    </html>
  );
}
