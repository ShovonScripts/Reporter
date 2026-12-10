import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import Script from 'next/script';
import { Newsreader, Plus_Jakarta_Sans, IBM_Plex_Mono } from 'next/font/google';
import { getProfile } from '@/lib/server-api';
import './globals.css';

const newsreader = Newsreader({
  subsets: ['latin'],
  variable: '--font-newsreader',
  display: 'swap',
  style: ['normal', 'italic'],
  weight: ['400', '500', '600', '700'],
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-ibm-mono',
  display: 'swap',
  weight: ['400', '500'],
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const siteName =
    profile?.seo_site_title ||
    profile?.site_name ||
    profile?.journalist_name ||
    'Editorial Archive';
  const titleTemplate =
    profile?.seo_title_template && profile.seo_title_template.includes('%s')
      ? profile.seo_title_template
      : `%s | ${siteName}`;
  const description =
    profile?.seo_default_description ||
    profile?.site_description ||
    profile?.positioning_line ||
    'Independent journalism archive and publishing platform.';
  const siteUrl = (
    profile?.seo_canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');
  const keywords = (profile?.seo_keywords || '')
    .split(',')
    .map((k) => k.trim())
    .filter(Boolean);
  const ogImage = profile?.seo_og_image_url || profile?.portrait_url || undefined;
  const twitterHandle = profile?.seo_twitter_handle?.trim() || undefined;
  const allowIndex = profile?.seo_robots_index !== false;
  const allowFollow = profile?.seo_robots_follow !== false;

  const verification: Metadata['verification'] = {};
  if (profile?.seo_google_verification) {
    verification.google = profile.seo_google_verification;
  }
  if (profile?.seo_bing_verification) {
    verification.other = { 'msvalidate.01': profile.seo_bing_verification };
  }

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: siteName,
      template: titleTemplate,
    },
    description,
    ...(keywords.length > 0 ? { keywords } : {}),
    authors: [{ name: profile?.journalist_name || siteName }],
    creator: profile?.journalist_name || siteName,
    publisher: siteName,
    robots: {
      index: allowIndex,
      follow: allowFollow,
    },
    ...(Object.keys(verification).length > 0 ? { verification } : {}),
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: siteUrl,
      siteName,
      title: siteName,
      description,
      ...(ogImage ? { images: [{ url: ogImage }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: siteName,
      description,
      ...(twitterHandle ? { creator: twitterHandle, site: twitterHandle } : {}),
      ...(ogImage ? { images: [ogImage] } : {}),
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#FAF9F6' },
    { media: '(prefers-color-scheme: dark)', color: '#0E0E0E' },
  ],
  width: 'device-width',
  initialScale: 1,
  maximumScale: 5,
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const profile = await getProfile();
  const accentColor =
    profile?.accent_color && /^#[0-9A-Fa-f]{6}$/.test(profile.accent_color)
      ? profile.accent_color
      : undefined;

  const siteUrl = (
    profile?.seo_canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');
  const schemaType = profile?.seo_schema_type || 'Person';
  const sameAs = Array.isArray(profile?.social_links)
    ? profile.social_links
        .map((item) => {
          if (typeof item === 'string') return item;
          if (item && typeof item === 'object' && 'url' in item) {
            return String((item as { url?: unknown }).url || '');
          }
          return '';
        })
        .filter((u) => u.startsWith('http'))
    : [];

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': schemaType,
    name: profile?.journalist_name || profile?.site_name || 'Editorial Archive',
    url: siteUrl,
    description:
      profile?.seo_default_description ||
      profile?.site_description ||
      profile?.positioning_line ||
      undefined,
    image: profile?.seo_og_image_url || profile?.portrait_url || undefined,
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${newsreader.variable} ${plusJakarta.variable} ${ibmPlexMono.variable}`}
      style={accentColor ? ({ '--color-accent': accentColor } as CSSProperties) : undefined}
    >
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-paper text-ink font-sans antialiased">
        <Script id="theme-init" strategy="beforeInteractive">
          {`(function(){try{var t=localStorage.getItem('theme');var d=t==='dark'||(!t&&window.matchMedia('(prefers-color-scheme: dark)').matches);if(d)document.documentElement.classList.add('dark');}catch(e){}})();`}
        </Script>
        {children}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </body>
    </html>
  );
}
