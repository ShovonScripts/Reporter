import { cache } from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Calendar,
  Clock,
  FileText,
  FolderOpen,
  Layers,
  Microscope,
  Newspaper,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import ReadingProgressBar from '@/components/ReadingProgressBar';
import Reveal from '@/components/Reveal';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import {
  formatDate,
  formatPeriod,
  getCaseFile,
  getCaseFiles,
  getProfile,
} from '@/lib/server-api';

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

  const ogImage = caseFile.og_image || caseFile.featured_image;

  return {
    title: caseFile.seo_title || caseFile.title,
    description: caseFile.seo_description || caseFile.deck || undefined,
    openGraph: {
      title: caseFile.seo_title || caseFile.title,
      description: caseFile.seo_description || caseFile.deck || undefined,
      type: 'article',
      images: ogImage
        ? [{ url: ogImage.url, alt: ogImage.alt_text || caseFile.title }]
        : undefined,
    },
  };
}

export default async function CaseFilePage({ params }: CaseFilePageProps) {
  const { slug } = await params;
  const [caseFile, allCaseFiles, profile] = await Promise.all([
    getCachedCaseFile(slug),
    getCaseFiles(),
    getProfile(),
  ]);

  if (!caseFile) notFound();

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const period = formatPeriod(caseFile.period_start, caseFile.period_end);
  const isComplete = caseFile.case_status === 'complete';
  const hasTimeline = caseFile.timeline.length > 0;
  const hasDocuments = caseFile.documents.length > 0;
  const relatedCaseFiles = allCaseFiles.filter((cf) => cf.id !== caseFile.id).slice(0, 2);

  const sections = [
    caseFile.overview_html ? { id: 'overview', label: 'Overview', icon: FileText } : null,
    caseFile.parts.length > 0 ? { id: 'series', label: 'The series', icon: Layers } : null,
    hasTimeline ? { id: 'timeline', label: 'Timeline', icon: Clock } : null,
    hasDocuments ? { id: 'documents', label: 'Documents', icon: FolderOpen } : null,
    caseFile.methods_html ? { id: 'methods', label: 'Methods', icon: Microscope } : null,
    caseFile.impact_html ? { id: 'impact', label: 'Impact', icon: TrendingUp } : null,
  ].filter(
    (item): item is { id: string; label: string; icon: typeof FileText } => item !== null
  );

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <ReadingProgressBar />
      <SiteHeader
        journalistName={journalistName}
        activeNav="case-files"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      {/* Dark Obsidian Dossier Header */}
      <header className="bg-obsidian text-obsidian-ink py-14 md:py-20 border-b border-white/10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 animate-editorial-enter">
          <Link
            href="/archive?type=case-files"
            className="text-sm text-obsidian-ink/70 hover:text-obsidian-ink inline-flex items-center gap-1.5 mb-7 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>All case files</span>
          </Link>

          <div
            className={
              caseFile.featured_image
                ? 'grid gap-8 lg:grid-cols-12 lg:items-center'
                : 'max-w-4xl'
            }
          >
            <div className={caseFile.featured_image ? 'lg:col-span-7' : ''}>
              <div className="flex flex-wrap items-center gap-3 mb-5 text-xs">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 text-obsidian-ink/85 font-medium">
                  <ShieldAlert className="w-3.5 h-3.5 text-accent" />
                  <span>Investigative Dossier</span>
                </span>
                <span
                  className={`px-3 py-1 rounded-full font-medium ${
                    isComplete ? 'bg-white/10 text-obsidian-ink/85' : 'bg-accent text-white'
                  }`}
                >
                  {isComplete ? 'Case complete' : 'Ongoing investigation'}
                </span>
                {period && (
                  <span className="inline-flex items-center gap-1.5 text-obsidian-ink/70">
                    <Calendar className="w-3.5 h-3.5" />
                    <span>{period}</span>
                  </span>
                )}
              </div>

              <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-obsidian-ink mb-4 leading-[1.1]">
                {caseFile.title}
              </h1>
              {caseFile.deck && (
                <p className="text-base sm:text-lg md:text-xl text-obsidian-ink/75 leading-relaxed max-w-2xl">
                  {caseFile.deck}
                </p>
              )}

              {/* Dossier Quick Stats Strip */}
              <div className="mt-8 pt-6 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
                <div>
                  <span className="text-obsidian-ink/50 block mb-0.5">Lead Reporter</span>
                  <span className="font-medium text-obsidian-ink">{journalistName}</span>
                </div>
                <div>
                  <span className="text-obsidian-ink/50 block mb-0.5">Reports in Series</span>
                  <span className="font-medium text-obsidian-ink">
                    {caseFile.parts.length} {caseFile.parts.length === 1 ? 'report' : 'reports'}
                  </span>
                </div>
                <div>
                  <span className="text-obsidian-ink/50 block mb-0.5">Timeline Events</span>
                  <span className="font-medium text-obsidian-ink">
                    {caseFile.timeline.length}{' '}
                    {caseFile.timeline.length === 1 ? 'milestone' : 'milestones'}
                  </span>
                </div>
                <div>
                  <span className="text-obsidian-ink/50 block mb-0.5">Source Documents</span>
                  <span className="font-medium text-obsidian-ink">
                    {caseFile.documents.length}{' '}
                    {caseFile.documents.length === 1 ? 'file' : 'files'}
                  </span>
                </div>
              </div>
            </div>

            {caseFile.featured_image && (
              <div className="lg:col-span-5">
                <figure className="rounded-2xl overflow-hidden border border-white/15 bg-black/30 shadow-2xl">
                  <div className="aspect-[4/3] overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={caseFile.featured_image.url}
                      alt={caseFile.featured_image.alt_text || caseFile.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  {(caseFile.featured_image.caption || caseFile.featured_image.credit) && (
                    <figcaption className="px-4 py-2.5 text-[11px] text-obsidian-ink/65 bg-black/40 border-t border-white/10">
                      {caseFile.featured_image.caption}
                      {caseFile.featured_image.caption && caseFile.featured_image.credit
                        ? ' · '
                        : ''}
                      {caseFile.featured_image.credit && (
                        <span>Credit: {caseFile.featured_image.credit}</span>
                      )}
                    </figcaption>
                  )}
                </figure>
              </div>
            )}
          </div>
        </div>
      </header>

      <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16">
        {/* Mobile horizontally scrolling pill nav */}
        {sections.length > 0 && (
          <nav
            aria-label="Case file sections"
            className="md:hidden flex items-center gap-2 overflow-x-auto pb-4 mb-8 whitespace-nowrap"
          >
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <a
                  key={section.id}
                  href={`#${section.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-manila text-xs font-medium text-ink"
                >
                  <Icon className="w-3.5 h-3.5 text-accent" />
                  <span>{section.label}</span>
                </a>
              );
            })}
          </nav>
        )}

        <div className="grid md:grid-cols-[230px_1fr] gap-10 md:gap-12">
          {/* Sticky Sidebar Contents */}
          <aside className="sticky top-24 self-start hidden md:block space-y-6">
            <nav aria-label="Case file sections" className="rounded-2xl border border-hairline bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-3 px-2">
                Dossier Contents
              </p>
              <ul className="space-y-1 text-sm">
                {sections.map((section) => {
                  const Icon = section.icon;
                  return (
                    <li key={section.id}>
                      <a
                        href={`#${section.id}`}
                        className="flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-muted hover:text-ink hover:bg-manila/70 transition-colors"
                      >
                        <Icon className="w-4 h-4 text-accent shrink-0" />
                        <span>{section.label}</span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="rounded-2xl bg-manila p-4 text-xs space-y-2">
              <p className="font-semibold text-ink">Have tips or documents?</p>
              <p className="text-muted leading-relaxed">
                Confidential tips or corrections regarding this investigation can be shared securely.
              </p>
              <Link
                href="/contact"
                className="inline-flex items-center gap-1 font-medium text-accent hover:opacity-80 pt-1"
              >
                <span>Submit a tip</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>

          <main className="space-y-16 min-w-0">
            {caseFile.overview_html && (
              <section id="overview" className="scroll-mt-24">
                <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-hairline">
                  <FileText className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                    Overview
                  </h2>
                </div>
                <div className="rounded-2xl border border-hairline bg-white p-6 sm:p-8">
                  <div
                    className="editorial-prose"
                    dangerouslySetInnerHTML={{ __html: caseFile.overview_html }}
                  />
                </div>
              </section>
            )}

            {caseFile.parts.length > 0 && (
              <section id="series" className="scroll-mt-24">
                <div className="flex items-center justify-between gap-4 mb-5 pb-3 border-b border-hairline">
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-5 h-5 text-accent" />
                    <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                      The series
                    </h2>
                  </div>
                  <span className="text-xs font-medium text-muted">
                    {caseFile.parts.length} {caseFile.parts.length === 1 ? 'part' : 'parts'}
                  </span>
                </div>

                <div className="space-y-5">
                  {caseFile.parts.map((part, index) => {
                    const article = part.article;
                    return (
                      <article
                        key={part.id}
                        className="rounded-2xl border border-hairline bg-white p-6 sm:p-7 transition-colors hover:border-ink/25"
                      >
                        <div className="flex flex-col sm:flex-row gap-5">
                          <div className="flex-1 space-y-3">
                            <div className="flex flex-wrap items-center gap-2.5 text-xs">
                              <span className="px-2.5 py-0.5 rounded-full bg-manila text-accent font-semibold">
                                Part {index + 1}
                              </span>
                              {article?.publication?.name && (
                                <span className="inline-flex items-center gap-1 text-muted font-medium">
                                  <Newspaper className="w-3.5 h-3.5" />
                                  <span>{article.publication.name}</span>
                                </span>
                              )}
                              {article?.published_at && (
                                <span className="text-muted">
                                  {formatDate(article.published_at)}
                                </span>
                              )}
                            </div>

                            {article ? (
                              <h3 className="font-serif font-medium text-xl sm:text-2xl text-ink leading-snug">
                                <Link
                                  href={`/archive/${article.slug}`}
                                  className="hover:text-accent transition-colors"
                                >
                                  {article.title}
                                </Link>
                              </h3>
                            ) : (
                              <h3 className="font-serif font-medium text-xl text-ink">
                                Part {index + 1}
                              </h3>
                            )}

                            {(part.note || article?.summary) && (
                              <p className="text-muted text-sm sm:text-base leading-relaxed">
                                {part.note || article?.summary}
                              </p>
                            )}
                          </div>

                          {article?.show_image && article?.featured_image && (
                            <Link
                              href={`/archive/${article.slug}`}
                              className="sm:w-44 aspect-[16/10] sm:aspect-square rounded-xl overflow-hidden border border-hairline bg-manila shrink-0"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={article.featured_image.url}
                                alt={article.featured_image.alt_text || article.title}
                                className="w-full h-full object-cover"
                                loading="lazy"
                              />
                            </Link>
                          )}
                        </div>

                        {article && (
                          <div className="flex flex-wrap items-center gap-3 mt-5 pt-4 border-t border-hairline text-xs font-medium">
                            <Link
                              href={`/archive/${article.slug}`}
                              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-ink text-paper hover:bg-accent transition-colors"
                            >
                              <span>Read dossier entry</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>

                            {article.original_url && (
                              <a
                                href={article.original_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-red-600 text-white hover:bg-red-700 transition-colors"
                              >
                                <span>Read at original publication</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}

                            {article.archived_url && (
                              <a
                                href={article.archived_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-3 py-2 rounded-full bg-manila text-ink hover:bg-hairline transition-colors"
                              >
                                <span>Archived copy</span>
                                <ArrowUpRight className="w-3.5 h-3.5" />
                              </a>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            )}

            {hasTimeline && (
              <section id="timeline" className="scroll-mt-24">
                <div className="flex items-center gap-2.5 mb-6 pb-3 border-b border-hairline">
                  <Clock className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                    Timeline
                  </h2>
                </div>

                <div className="relative pl-6 sm:pl-8 space-y-5 before:content-[''] before:absolute before:left-[7px] sm:before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-hairline">
                  {caseFile.timeline.map((event) => (
                    <div key={event.id} className="relative">
                      <span
                        aria-hidden="true"
                        className="absolute -left-6 sm:-left-8 top-5 w-4 h-4 rounded-full border-2 border-accent bg-paper"
                      />
                      <div className="rounded-2xl border border-hairline bg-white p-5 flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6">
                        <time className="text-xs font-semibold uppercase tracking-wider text-accent w-36 shrink-0">
                          {formatDate(event.date)}
                        </time>
                        <p className="text-sm sm:text-base text-ink leading-relaxed">
                          {event.text}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {hasDocuments && (
              <section id="documents" className="scroll-mt-24">
                <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-hairline">
                  <FolderOpen className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                    Documents &amp; sources
                  </h2>
                </div>
                <ul className="divide-y divide-hairline rounded-2xl border border-hairline bg-white px-5">
                  {caseFile.documents.map((document) => {
                    const url = document.url || document.media?.url;
                    return (
                      <li
                        key={document.id}
                        className="flex justify-between items-center gap-4 py-4"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <FileText className="w-4 h-4 text-accent shrink-0" />
                          <span className="font-medium text-sm text-ink truncate">
                            {document.title}
                          </span>
                          {document.type && (
                            <span className="status-pill status-neutral shrink-0">
                              {document.type}
                            </span>
                          )}
                        </div>
                        {url ? (
                          <a
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-manila text-xs font-medium text-ink hover:bg-accent hover:text-white transition-colors shrink-0"
                          >
                            <span>Open</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        ) : (
                          <span className="text-xs text-muted shrink-0">Unavailable</span>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            {caseFile.methods_html && (
              <section id="methods" className="scroll-mt-24">
                <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-hairline">
                  <Microscope className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                    Methods note
                  </h2>
                </div>
                <div className="rounded-2xl border border-hairline bg-manila/50 p-6 sm:p-8">
                  <div
                    className="editorial-prose text-muted"
                    dangerouslySetInnerHTML={{ __html: caseFile.methods_html }}
                  />
                </div>
              </section>
            )}

            {caseFile.impact_html && (
              <section id="impact" className="scroll-mt-24">
                <div className="flex items-center gap-2.5 mb-5 pb-3 border-b border-hairline">
                  <TrendingUp className="w-5 h-5 text-accent" />
                  <h2 className="font-serif text-2xl sm:text-3xl font-medium text-ink">
                    Impact
                  </h2>
                </div>
                <div className="rounded-2xl border border-hairline bg-white p-6 sm:p-8">
                  <div
                    className="editorial-prose"
                    dangerouslySetInnerHTML={{ __html: caseFile.impact_html }}
                  />
                </div>
              </section>
            )}
          </main>
        </div>

        {/* Related Case Files */}
        {relatedCaseFiles.length > 0 && (
          <Reveal>
          <section className="mt-20 pt-12 border-t border-hairline">
            <div className="flex items-baseline justify-between mb-6">
              <h2 className="font-serif text-2xl font-medium text-ink">
                More investigative dossiers
              </h2>
              <Link
                href="/archive?type=case-files"
                className="text-sm font-medium text-accent hover:opacity-80 inline-flex items-center gap-1"
              >
                <span>View all</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="grid gap-6 md:grid-cols-2">
              {relatedCaseFiles.map((cf) => (
                <Link
                  key={cf.id}
                  href={`/case-files/${cf.slug}`}
                  className="group rounded-2xl border border-hairline bg-white p-6 hover:border-ink/30 transition-colors flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`status-pill ${
                          cf.case_status === 'complete' ? 'status-neutral' : 'status-warning'
                        }`}
                      >
                        {cf.case_status === 'complete' ? 'Case complete' : 'Ongoing'}
                      </span>
                    </div>
                    <h3 className="font-serif text-xl font-medium text-ink group-hover:text-accent transition-colors">
                      {cf.title}
                    </h3>
                    {cf.deck && (
                      <p className="text-sm text-muted line-clamp-2 leading-relaxed">{cf.deck}</p>
                    )}
                  </div>
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-accent">
                    <span>Open dossier</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </section>
          </Reveal>
        )}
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
