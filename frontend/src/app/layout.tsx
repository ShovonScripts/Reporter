import type { Metadata, Viewport } from 'next';
import type { CSSProperties } from 'react';
import { Source_Serif_4, Public_Sans, IBM_Plex_Mono } from 'next/font/google';
import { getProfile } from '@/lib/server-api';
import './globals.css';

// Use Google Fonts for development (will self-host in production)
const sourceSerif4 = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
  weight: ['400', '500', '600', '700'],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
  weight: ['400', '500', '600'],
});

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const siteName = profile?.site_name || profile?.journalist_name || 'Editorial Archive';
  const description =
    profile?.site_description ||
    profile?.positioning_line ||
    'Independent journalism archive and publishing platform.';
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: siteName,
      template: `%s | ${siteName}`,
    },
    description,
    authors: [{ name: profile?.journalist_name || siteName }],
    creator: profile?.journalist_name || siteName,
    publisher: siteName,
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    openGraph: {
      type: 'website',
      locale: 'en_US',
      url: siteUrl,
      siteName,
      title: siteName,
      description,
    },
    twitter: {
      card: 'summary_large_image',
      title: siteName,
      description,
    },
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F6F2EA' },
    { media: '(prefers-color-scheme: dark)', color: '#16130F' },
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

  return (
    <html
      lang="en"
      className={`${sourceSerif4.variable} ${publicSans.variable} ${ibmPlexMono.variable}`}
      style={accentColor ? ({ '--color-accent': accentColor } as CSSProperties) : undefined}
    >
      <head>
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-paper text-ink font-serif antialiased">
        {children}
      </body>
    </html>
  );
}