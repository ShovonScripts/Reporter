import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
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
    caseFile.parts.length > 0 ? { id: 'series', label: 'The series' } : null,
    hasTimeline ? { id: 'timeline', label: 'Timeline' } : null,
    hasDocuments ? { id: 'documents', label: 'Documents' } : null,
    caseFile.methods_html ? { id: 'methods', label: 'Methods' } : null,
    caseFile.impact_html ? { id: 'impact', label: 'Impact' } : null,
  ].filter((item): item is { id: string; label: string } => item !== null);

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        activeNav="case-files"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      {/* Dark Obsidian Dossier Header */}
      <header className="bg-obsidian text-obsidian-ink py-14 md:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <Link
            href="/archive?type=case-files"
            className="text-sm text-obsidian-ink/70 hover:text-obsidian-ink inline-flex items-center gap-1.5 mb-6"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All case files</span>
          </Link>

          <div className="flex flex-wrap items-center gap-3 mb-5 text-xs">
            <span
              className={`px-3 py-1 rounded-full font-medium ${
                isComplete ? 'bg-white/10 text-obsidian-ink/80' : 'bg-accent text-white'
              }`}
            >
              {isComplete ? 'Case complete' : 'Ongoing investigation'}
            </span>
            {period && <span className="text-obsidian-ink/65">{period}</span>}
          </div>

          <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-obsidian-ink mb-4 max-w-4xl">
            {caseFile.title}
          </h1>
          {caseFile.deck && (
            <p className="text-lg md:text-xl text-obsidian-ink/75 leading-relaxed max-w-2xl">
              {caseFile.deck}
            </p>
          )}
        </div>
      </header>

      <div className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16">
        {/* Mobile horizontally scrolling pill nav */}
        {sections.length > 0 && (
          <nav
            aria-label="Case file sections"
            className="md:hidden flex items-center gap-2 overflow-x-auto pb-4 mb-8 whitespace-nowrap"
          >
            {sections.map((section) => (
              <a
                key={section.id}
                href={`#${section.id}`}
                className="px-3.5 py-1.5 rounded-full bg-manila text-xs font-medium text-ink"
              >
                {section.label}
              </a>
            ))}
          </nav>
        )}

        <div className="grid md:grid-cols-[200px_1fr] gap-10 md:gap-12">
          <nav aria-label="Case file sections" className="sticky top-24 self-start hidden md:block">
            <p className="text-xs font-medium text-muted mb-3">Contents</p>
            <ul className="space-y-2 text-sm">
              {sections.map((section) => (
                <li key={section.id}>
                  <a
                    href={`#${section.id}`}
                    className="block px-3 py-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila transition-colors"
                  >
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <main className="space-y-16">
            {caseFile.overview_html && (
              <section id="overview">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  Overview
                </h2>
                <div
                  className="editorial-prose"
                  dangerouslySetInnerHTML={{ __html: caseFile.overview_html }}
                />
              </section>
            )}

            {caseFile.parts.length > 0 && (
              <section id="series">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  The series
                </h2>
                <div className="space-y-4">
                  {caseFile.parts.map((part, index) => (
                    <div key={part.id} className="editorial-card p-6">
                      <div className="flex items-baseline gap-3 mb-2">
                        <span className="text-xs font-medium text-accent">
                          Part {index + 1}
                        </span>
                        {part.article ? (
                          <Link
                            href={`/archive/${part.article.slug}`}
                            className="font-serif font-medium text-xl text-ink hover:text-accent transition-colors"
                          >
                            {part.article.title}
                          </Link>
                        ) : (
                          <span className="font-serif font-medium text-xl">Part {index + 1}</span>
                        )}
                      </div>
                      {(part.note || part.article?.summary) && (
                        <p className="text-muted text-sm leading-relaxed">{part.note || part.article?.summary}</p>
                      )}
                      {part.article && (part.article.original_url || part.article.archived_url) && (
                        <div className="flex flex-wrap gap-4 mt-4 pt-3 border-t border-hairline text-xs font-medium">
                          {part.article.original_url && (
                            <a
                              href={part.article.original_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-accent hover:opacity-80"
                            >
                              <span>Original publication</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>
                          )}
                          {part.article.archived_url && (
                            <a
                              href={part.article.archived_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-muted hover:text-ink"
                            >
                              <span>Archived copy</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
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
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  Timeline
                </h2>
                <div className="space-y-4">
                  {caseFile.timeline.map((event) => (
                    <div
                      key={event.id}
                      className="rounded-xl bg-manila/70 p-4 flex flex-col sm:flex-row gap-2 sm:gap-6"
                    >
                      <div className="text-xs font-medium text-accent w-32 flex-shrink-0 pt-0.5">
                        {formatDate(event.date)}
                      </div>
                      <p className="text-sm text-ink leading-relaxed">{event.text}</p>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasDocuments && (
              <section id="documents">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  Documents &amp; sources
                </h2>
                <ul className="divide-y divide-hairline rounded-2xl border border-hairline bg-white px-5">
                  {caseFile.documents.map((document) => {
                    const url = document.url || document.media?.url;
                    return (
                      <li
                        key={document.id}
                        className="flex justify-between items-center gap-4 py-4"
                      >
                        <span className="font-medium text-sm text-ink">{document.title}</span>
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent hover:opacity-80 flex-shrink-0"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted flex-shrink-0">Unavailable</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {caseFile.methods_html && (
              <section id="methods">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  Methods note
                </h2>
                <div
                  className="editorial-prose text-muted"
                  dangerouslySetInnerHTML={{ __html: caseFile.methods_html }}
                />
              </section>
            )}

            {caseFile.impact_html && (
              <section id="impact">
                <h2 className="font-serif text-2xl font-medium text-ink mb-5 pb-3 border-b border-hairline">
                  Impact
                </h2>
                <div
                  className="editorial-prose"
                  dangerouslySetInnerHTML={{ __html: caseFile.impact_html }}
                />
              </section>
            )}
          </main>
        </div>
      </div>

      <SiteFooter
        journalistName={journalistName}
        footerText={footerText}
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />
    </div>
  );
}
