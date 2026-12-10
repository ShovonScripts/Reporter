import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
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
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <ReadingProgressBar />
      <SiteHeader journalistName={journalistName} activeNav="archive" compact />

      <article className="flex-1">
        <header className="border-b border-hairline bg-paper">
          <div className="max-w-3xl mx-auto px-4 pt-8 pb-10">
            <Link
              href="/archive"
              className="font-sans text-sm text-muted hover:text-ink min-h-[44px] inline-flex items-center"
            >
              ← Back to Archive
            </Link>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-muted mt-3 mb-4 font-mono uppercase tracking-wider">
              <span className={article.type === 'external' ? 'text-muted' : 'text-accent font-medium'}>
                {article.type === 'external' ? 'External Publication' : 'Original Article'}
              </span>
              {article.publication && <span>· {article.publication.name}</span>}
              {article.published_at && (
                <time dateTime={article.published_at}>· {formatDate(article.published_at)}</time>
              )}
              {article.reading_minutes ? <span>· {article.reading_minutes} min read</span> : null}
            </div>

            <h1 className="font-serif text-3xl md:text-4xl lg:text-5xl font-bold leading-tight text-ink mb-4">
              {article.title}
            </h1>

            {article.summary && (
              <p className="text-lg md:text-xl text-muted measure-65 mb-6 font-serif leading-relaxed">
                {article.summary}
              </p>
            )}

            {article.show_image && article.featured_image && (
              <figure className="mb-8">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={article.featured_image.url}
                  alt={article.featured_image.alt_text || article.title}
                  className="w-full max-w-3xl mx-auto border border-hairline"
                />
                {(article.featured_image.caption || article.featured_image.credit) && (
                  <figcaption className="font-sans text-xs text-muted mt-2 text-center">
                    {article.featured_image.caption}
                    {article.featured_image.caption && article.featured_image.credit && ' — '}
                    {article.featured_image.credit}
                  </figcaption>
                )}
              </figure>
            )}

            {(article.categories.length > 0 || article.tags.length > 0 || article.original_url) && (
              <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-muted border-t border-hairline pt-4 font-sans">
                <div className="flex flex-wrap items-center gap-3">
                  {article.categories.map((category) => (
                    <Link
                      key={category.id}
                      href={`/archive?category=${category.slug}`}
                      className="text-accent font-medium hover:underline"
                    >
                      {category.name}
                    </Link>
                  ))}
                  {article.tags.map((tag) => (
                    <span key={tag.id} className="font-mono text-xs px-2 py-0.5 border border-hairline bg-manila/40">
                      {tag.name}
                    </span>
                  ))}
                </div>
                {article.original_url && (
                  <a
                    href={article.original_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline font-mono text-xs uppercase tracking-wider"
                  >
                    Original ↗
                  </a>
                )}
              </div>
            )}
          </div>
        </header>

        <main className="max-w-3xl mx-auto px-4 py-10 md:py-12 article-column">
          {article.body_html ? (
            <div
              className="font-serif text-ink leading-relaxed space-y-5"
              dangerouslySetInnerHTML={{ __html: article.body_html }}
            />
          ) : (
            <div className="bg-manila border border-hairline p-6 md:p-8 font-serif text-ink leading-relaxed space-y-4">
              <p className="font-mono text-xs uppercase tracking-wider text-muted">
                External Dispatch
              </p>
              {article.summary && <p className="text-lg">{article.summary}</p>}
              <div className="flex flex-wrap items-center gap-4 pt-2 font-sans text-sm">
                {article.original_url ? (
                  <a
                    href={article.original_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-4 py-2.5 bg-ink text-paper hover:bg-accent transition-colors no-underline"
                  >
                    Read at original publication ↗
                  </a>
                ) : (
                  <p className="text-muted">The full text of this article is not available.</p>
                )}
                {article.archived_url && (
                  <a
                    href={article.archived_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    View archived copy ↗
                  </a>
                )}
              </div>
            </div>
          )}

          <section className="mt-14 pt-8 border-t border-hairline">
            <div className="flex items-start gap-4">
              <div
                aria-hidden="true"
                className="w-12 h-12 rounded-none bg-manila border border-hairline flex items-center justify-center font-serif font-bold text-ink flex-shrink-0"
              >
                {journalistName.charAt(0).toUpperCase()}
              </div>
              <div>
                <p className="font-sans font-bold text-ink">{journalistName}</p>
                <p className="font-sans text-sm text-muted mt-0.5">
                  {profile?.positioning_line || 'Professional journalist'}
                </p>
              </div>
            </div>
          </section>

          {continueReading.length > 0 && (
            <section className="mt-12 pt-8 border-t-2 border-ink">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-4">
                Continue Reading
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                {continueReading.map((item) => (
                  <Link
                    key={item.id}
                    href={`/archive/${item.slug}`}
                    className="block border border-hairline bg-white p-5 hover:border-ink transition-colors no-underline"
                  >
                    {item.published_at && (
                      <time className="font-mono text-xs text-muted">{formatDate(item.published_at)}</time>
                    )}
                    <h3 className="font-serif text-lg font-bold text-ink mt-1.5">{item.title}</h3>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </main>
      </article>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
