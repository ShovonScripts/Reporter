import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight, Clock } from 'lucide-react';
import ReadingProgressBar from '@/components/ReadingProgressBar';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { formatDate, getArticle, getArticles, getProfile } from '@/lib/server-api';

interface ArticlePageProps {
  params: Promise<{ slug: string }>;
}

const getCachedArticle = cache(getArticle);

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getCachedArticle(slug);

  if (!article) {
    return { title: 'Article not found' };
  }

  return {
    title: article.seo_title || article.title,
    description: article.seo_description || article.summary || undefined,
    alternates: article.canonical_url ? { canonical: article.canonical_url } : undefined,
    openGraph: {
      title: article.seo_title || article.title,
      description: article.seo_description || article.summary || undefined,
      type: 'article',
      publishedTime: article.published_at || undefined,
      images: article.og_image ? [{ url: article.og_image.url, alt: article.og_image.alt_text || article.title }] : undefined,
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getCachedArticle(slug);

  if (!article) notFound();

  const [recentResponse, profile] = await Promise.all([
    getArticles({ per_page: 4 }),
    getProfile(),
  ]);

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const continueReading = recentResponse.data.filter((item) => item.id !== article.id).slice(0, 2);

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <ReadingProgressBar />
      <SiteHeader
        journalistName={journalistName}
        activeNav="archive"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      <article className="flex-1">
        <header className="border-b border-hairline">
          <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-12 animate-editorial-enter">
            <Link
              href="/archive"
              className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 mb-6"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to archive</span>
            </Link>

            <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-muted mb-5">
              <span className="px-3 py-1 rounded-full bg-manila text-ink">
                {article.type === 'external' ? 'External dispatch' : 'Original long read'}
              </span>
              {article.publication && <span>{article.publication.name}</span>}
              {article.published_at && (
                <time dateTime={article.published_at}>· {formatDate(article.published_at)}</time>
              )}
              {article.reading_minutes ? (
                <span className="inline-flex items-center gap-1">
                  · <Clock className="w-3 h-3" /> {article.reading_minutes} min read
                </span>
              ) : null}
            </div>

            <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium leading-[1.12] tracking-tight text-ink mb-5">
              {article.title}
            </h1>

            {article.summary && (
              <p className="font-serif text-lg md:text-xl text-muted leading-relaxed mb-8">
                {article.summary}
              </p>
            )}

            {article.show_image && article.featured_image && (
              <figure className="mb-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.featured_image.url}
                  alt={article.featured_image.alt_text || article.title}
                  className="w-full rounded-2xl border border-hairline"
                />
                {(article.featured_image.caption || article.featured_image.credit) && (
                  <figcaption className="text-xs text-muted mt-3 text-center">
                    {article.featured_image.caption}
                    {article.featured_image.caption && article.featured_image.credit && ' — '}
                    {article.featured_image.credit}
                  </figcaption>
                )}
              </figure>
            )}

            {(article.categories.length > 0 || article.tags.length > 0 || article.original_url) && (
              <div className="flex flex-wrap items-center justify-between gap-4 text-xs pt-5 border-t border-hairline">
                <div className="flex flex-wrap items-center gap-2">
                  {article.categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/archive?category=${category.slug}`}
                      className="px-3 py-1 rounded-full bg-manila text-accent font-medium hover:bg-hairline transition-colors"
                    >
                      {category.name}
                    </Link>
                  ))}
                  {article.tags.map((tag) => (
                    <span key={tag.id} className="px-3 py-1 rounded-full border border-hairline text-muted">
                      {tag.name}
                    </span>
                  ))}
                </div>
                {article.original_url && (
                  <a
                    href={article.original_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-accent font-medium hover:opacity-80"
                  >
                    <span>Original publication</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12 md:py-16">
          <div className="article-column">
            {article.body_html ? (
              <div
                className="editorial-prose editorial-dropcap"
                dangerouslySetInnerHTML={{ __html: article.body_html }}
              />
            ) : (
              <div className="rounded-2xl bg-manila p-8 md:p-10 space-y-5">
                <span className="inline-block px-3 py-1 rounded-full bg-white text-xs font-medium text-muted">
                  External dispatch
                </span>
                {article.summary && (
                  <p className="font-serif text-lg md:text-xl text-ink leading-relaxed">{article.summary}</p>
                )}
                <div className="flex flex-wrap items-center gap-4 pt-2 text-sm font-medium">
                  {article.original_url ? (
                    <a
                      href={article.original_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#B91C1C] text-white hover:bg-[#991B1B] hover:-translate-y-0.5 shadow-sm hover:shadow-md transition-all"
                    >
                      <span>Read at original publication</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </a>
                  ) : (
                    <p className="text-muted">The full text of this article is not available.</p>
                  )}
                  {article.archived_url && (
                    <a
                      href={article.archived_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-accent hover:opacity-80"
                    >
                      <span>View archived copy</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>
            )}

            {/* Author Block */}
            <section className="mt-16 rounded-2xl bg-manila p-6 flex items-center gap-4">
              {profile?.portrait_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={profile.portrait_url}
                  alt={journalistName}
                  className="w-14 h-14 rounded-full object-cover object-top border border-hairline flex-shrink-0"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="w-12 h-12 rounded-full bg-ink text-paper flex items-center justify-center font-serif text-lg font-medium flex-shrink-0"
                >
                  {journalistName.charAt(0).toUpperCase()}
                </div>
              )}
              <div>
                <p className="font-serif text-lg font-medium text-ink">{journalistName}</p>
                <p className="text-sm text-muted">
                  {profile?.positioning_line || 'Independent journalist'}
                </p>
              </div>
            </section>

            {/* Continue Reading */}
            {continueReading.length > 0 && (
              <section className="mt-14 pt-10 border-t border-hairline">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5">
                  Continue reading
                </h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {continueReading.map((item) => (
                    <Link
                      key={item.id}
                      href={`/archive/${item.slug}`}
                      className="editorial-card p-6 block"
                    >
                      {item.published_at && (
                        <time className="text-xs text-muted">{formatDate(item.published_at)}</time>
                      )}
                      <h3 className="font-serif text-xl font-medium text-ink mt-1.5">{item.title}</h3>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      </article>

      <SiteFooter
        journalistName={journalistName}
        footerText={footerText}
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />
    </div>
  );
}
