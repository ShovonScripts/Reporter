import type { MetadataRoute } from 'next';
import { getProfile } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function robots(): Promise<MetadataRoute.Robots> {
  const profile = await getProfile();
  const baseUrl = (
    profile?.seo_canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');

  const allowIndex = profile?.seo_robots_index !== false;
  const extraLines = (profile?.seo_robots_txt_extra || '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith('Disallow:') || line.startsWith('Allow:'));

  const customDisallows = extraLines
    .filter((line) => line.startsWith('Disallow:'))
    .map((line) => line.replace(/^Disallow:\s*/i, '').trim())
    .filter(Boolean);

  if (!allowIndex) {
    return {
      rules: {
        userAgent: '*',
        disallow: '/',
      },
      sitemap: `${baseUrl}/sitemap.xml`,
    };
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/admin/', ...customDisallows],
    },
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
