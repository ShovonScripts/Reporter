import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { formatDate, formatPeriod, getCaseFile, getProfile } from '@/lib/server-api';

interface CaseFilePageProps {
  params: Promise<{ slug: string }>;
}

const getCachedCaseFile = cache(getCaseFile);

export async function generateMetadata({ params }: CaseFilePageProps): Promise<Metadata> {
  const { slug } = await params;
  const caseFile = await getCachedCaseFile(slug);

  if (!caseFile) {
    return { title: 'Case file not found' };
  }

  return {
    title: caseFile.seo_title || caseFile.title,
    description: caseFile.seo_description || caseFile.deck || undefined,
    openGraph: {
      title: caseFile.seo_title || caseFile.title,
      description: caseFile.seo_description || caseFile.deck || undefined,
      type: 'article',
      images: caseFile.og_image
        ? [{ url: caseFile.og_image.url, alt: caseFile.og_image.alt_text || caseFile.title }]
        : undefined,
    },
  };
}

export default async function CaseFilePage({ params }: CaseFilePageProps) {
  const { slug } = await params;
  const [caseFile, profile] = await Promise.all([
    getCachedCaseFile(slug),
    getProfile(),
  ]);

  if (!caseFile) notFound();

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const period = formatPeriod(caseFile.period_start, caseFile.period_end);
  const isComplete = caseFile.case_status === 'complete';
  const hasTimeline = caseFile.timeline.length > 0;
  const hasDocuments = caseFile.documents.length > 0;

  const sections = [
    caseFile.overview_html ? { id: 'overview', label: 'Overview' } : null,
    caseFile.parts.length > 0 ? { id: 'series', label: 'The Series' } : null,
    hasTimeline ? { id: 'timeline', label: 'Timeline' } : null,
    hasDocuments ? { id: 'documents', label: 'Documents' } : null,
    caseFile.methods_html ? { id: 'methods', label: 'Methods' } : null,
    caseFile.impact_html ? { id: 'impact', label: 'Impact' } : null,
  ].filter((item): item is { id: string; label: string } => item !== null);

  return (
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <SiteHeader journalistName={journalistName} activeNav="case-files" compact />

      <header className="bg-manila border-b border-hairline py-10 md:py-12">
        <div className="max-w-5xl mx-auto px-4">
          <Link
            href="/archive?type=case-files"
            className="font-sans text-sm text-muted hover:text-ink min-h-[44px] inline-flex items-center"
          >
            ← All Case Files
          </Link>

          <div className="flex flex-wrap items-center gap-4 mt-3 mb-4 font-mono text-xs uppercase tracking-wider">
            <span className={isComplete ? 'text-muted' : 'text-accent font-medium'}>
              {isComplete ? 'Case Complete' : 'Ongoing Investigation'}
            </span>
            {period && <span className="text-muted">· {period}</span>}
          </div>
          <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-tight text-ink mb-4">
            {caseFile.title}
          </h1>
          {caseFile.deck && (
            <p className="text-lg md:text-xl text-muted font-serif measure-65 leading-relaxed">
              {caseFile.deck}
            </p>
          )}
        </div>
      </header>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 md:py-12">
        {/* Mobile horizontally scrolling section index */}
        {sections.length > 0 && (
          <nav
            aria-label="Case file sections"
            className="md:hidden flex items-center gap-5 overflow-x-auto border-b border-hairline pb-3 mb-8 font-sans text-sm font-medium whitespace-nowrap"
          >
            {sections.map((section) => (
              <a key={section.id} href={`#${section.id}`} className="text-ink hover:text-accent">
                {section.label}
              </a>
            ))}
          </nav>
        )}

        <div className="grid md:grid-cols-[200px_1fr] gap-10 md:gap-12">
          <nav aria-label="Case file sections" className="sticky top-8 self-start hidden md:block">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted mb-3">
              Contents
            </p>
            <ul className="space-y-3 font-sans text-sm font-medium border-l border-hairline pl-4">
              {sections.map((section) => (
                <li key={section.id}>
                  <a href={`#${section.id}`} className="text-ink hover:text-accent">
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <main className="font-serif space-y-14">
            {caseFile.overview_html && (
              <section id="overview">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  Overview
                </h2>
                <div
                  className="text-ink leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: caseFile.overview_html }}
                />
              </section>
            )}

            {caseFile.parts.length > 0 && (
              <section id="series">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  The Series
                </h2>
                <div className="space-y-4">
                  {caseFile.parts.map((part, index) => (
                    <div key={part.id} className="border border-hairline bg-white p-5">
                      <div className="flex items-baseline gap-3 mb-1.5">
                        <span className="font-mono text-xs text-accent font-medium">
                          PART {String(index + 1).padStart(2, '0')}
                        </span>
                        {part.article ? (
                          <Link
                            href={`/archive/${part.article.slug}`}
                            className="font-serif font-bold text-xl text-ink hover:text-accent no-underline hover:underline"
                          >
                            {part.article.title}
                          </Link>
                        ) : (
                          <span className="font-serif font-bold text-xl">Part {index + 1}</span>
                        )}
                      </div>
                      {(part.note || part.article?.summary) && (
                        <p className="text-muted text-base mt-1">{part.note || part.article?.summary}</p>
                      )}
                      {part.article && (part.article.original_url || part.article.archived_url) && (
                        <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-hairline font-sans text-xs">
                          {part.article.original_url && (
                            <a
                              href={part.article.original_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent hover:underline"
                            >
                              Original publication ↗
                            </a>
                          )}
                          {part.article.archived_url && (
                            <a
                              href={part.article.archived_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-muted hover:text-ink"
                            >
                              Archived copy ↗
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasTimeline && (
              <section id="timeline">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  Timeline
                </h2>
                <div className="divide-y divide-hairline border-b border-hairline">
                  {caseFile.timeline.map((event) => (
                    <div key={event.id} className="py-4 flex flex-col sm:flex-row gap-2 sm:gap-6">
                      <div className="font-mono text-xs text-accent w-32 flex-shrink-0 pt-1">
                        {formatDate(event.date)}
                      </div>
                      <p className="text-ink leading-relaxed">{event.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasDocuments && (
              <section id="documents">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  Documents &amp; Sources
                </h2>
                <ul className="divide-y divide-hairline border-b border-hairline">
                  {caseFile.documents.map((document) => {
                    const url = document.url || document.media?.url;
                    return (
                      <li
                        key={document.id}
                        className="flex justify-between items-center gap-4 py-3"
                      >
                        <span className="font-medium text-ink">{document.title}</span>
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-mono uppercase tracking-wider text-accent hover:underline flex-shrink-0"
                          >
                            Open ↗
                          </a>
                        ) : (
                          <span className="text-xs font-mono text-muted flex-shrink-0">Unavailable</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {caseFile.methods_html && (
              <section id="methods">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  Methods Note
                </h2>
                <div
                  className="text-muted leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: caseFile.methods_html }}
                />
              </section>
            )}

            {caseFile.impact_html && (
              <section id="impact">
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-5 border-b border-ink pb-2">
                  Impact
                </h2>
                <div
                  className="text-ink leading-relaxed space-y-4"
                  dangerouslySetInnerHTML={{ __html: caseFile.impact_html }}
                />
              </section>
            )}
          </main>
        </div>
      </div>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
