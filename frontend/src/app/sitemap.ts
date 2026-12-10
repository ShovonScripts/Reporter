import type { MetadataRoute } from 'next';
import { getArticles, getCaseFiles, getProfile } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [profile, articlesRes, caseFiles] = await Promise.all([
    getProfile(),
    getArticles({ per_page: 500 }),
    getCaseFiles(),
  ]);

  const baseUrl = (
    profile?.seo_canonical_url ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'http://localhost:3000'
  ).replace(/\/+$/, '');

  const now = new Date();
  const entries: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${baseUrl}/archive`,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 0.9,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.5,
    },
  ];

  if (profile?.show_profile_page !== false) {
    entries.push({
      url: `${baseUrl}/profile`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    });
  }

  if (profile?.show_photography !== false) {
    entries.push({
      url: `${baseUrl}/photography`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.7,
    });
  }

  for (const article of articlesRes.data) {
    entries.push({
      url: `${baseUrl}/archive/${article.slug}`,
      lastModified: article.published_at ? new Date(article.published_at) : now,
      changeFrequency: 'weekly',
      priority: 0.8,
    });
  }

  for (const caseFile of caseFiles) {
    entries.push({
      url: `${baseUrl}/case-files/${caseFile.slug}`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.85,
    });
  }

  return entries;
}
