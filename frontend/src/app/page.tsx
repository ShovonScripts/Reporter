import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Clock } from 'lucide-react';
import NewsletterForm from '@/components/NewsletterForm';
import Reveal from '@/components/Reveal';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import {
  ArticleSummary,
  CaseFileSummary,
  formatDate,
  formatPeriod,
  getArticles,
  getCaseFiles,
  getProfile,
} from '@/lib/server-api';

export const dynamic = 'force-dynamic';

interface ProfileEntryItem {
  id: number;
  title: string;
  organisation?: string | null;
  logo_url?: string | null;
}

export default async function HomePage() {
  const [articlesResponse, caseFiles, profile] = await Promise.all([
    getArticles({ per_page: 10 }),
    getCaseFiles(),
    getProfile(),
  ]);

  const articles = articlesResponse.data;
  const leadArticle = articles[0] ?? null;
  const selectedArticles = articles.slice(1, 4);
  const feedArticles = articles.slice(0, 8);
  const featuredCaseFiles = caseFiles.slice(0, 4);

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const positioningLine =
    profile?.positioning_line || 'Independent investigations, long-form reporting, and public-interest dispatches.';
  const headerTagline = profile?.header_tagline || 'Independent Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const caseFilesIntro =
    profile?.case_files_intro || 'Curated dossiers for sustained investigations and multi-part reporting.';
  const newsletterHeading = profile?.newsletter_heading || 'Dispatches newsletter';
  const bio = profile?.bio;
  const newsletterCopy =
    profile?.newsletter_copy || 'Get new investigations and original writing delivered to your inbox.';
  const careerEntries = (profile?.career || []) as ProfileEntryItem[];
  const recognitionEntries = (profile?.recognition || []) as ProfileEntryItem[];
  const portraitUrl = profile?.portrait_url || null;

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        positioningLine={positioningLine}
        headerTagline={headerTagline}
        activeNav="home"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      <main className="flex-1">
        {/* Editorial Hero */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-14 pb-12 md:pt-20 md:pb-16">
          <div className={portraitUrl ? 'grid gap-10 lg:grid-cols-12 lg:items-center' : 'max-w-3xl'}>
            <div className={`${portraitUrl ? 'lg:col-span-7 ' : ''}animate-editorial-enter`}>
              <p className="text-sm font-medium text-accent mb-4">{headerTagline}</p>
              <h1 className="font-serif text-4xl sm:text-5xl md:text-6xl font-medium tracking-tight text-ink leading-[1.08]">
                {journalistName}
              </h1>
              <p className="mt-5 text-lg sm:text-xl text-muted leading-relaxed max-w-2xl">
                {positioningLine}
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/archive"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors press-feedback"
                >
                  <span>Explore archive</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-manila text-ink text-sm font-medium hover:bg-hairline transition-colors press-feedback"
                >
                  Get in touch
                </Link>
              </div>
            </div>

            {portraitUrl && (
              <div className="lg:col-span-5 animate-editorial-enter animate-stagger-1">
                <figure className="max-w-[360px] mx-auto lg:ml-auto">
                  <div className="aspect-square rounded-2xl overflow-hidden border border-hairline bg-manila shadow-lg">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={portraitUrl}
                      alt={journalistName}
                      className="w-full h-full object-cover object-top transition-transform duration-500 hover:scale-[1.02]"
                    />
                  </div>
                </figure>
              </div>
            )}
          </div>
        </section>

        {/* Featured Spotlight + Selected Column */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-16 md:pb-20">
          <div className="flex items-baseline justify-between mb-6">
            <h2 className="font-serif text-2xl font-medium text-ink">Selected work</h2>
            <Link
              href="/archive"
              className="text-sm font-medium text-accent hover:opacity-80 inline-flex items-center gap-1"
            >
              <span>All dispatches</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!leadArticle ? (
            <div className="rounded-2xl bg-manila p-10 text-muted text-sm">
              No published work yet. Publish your first article from the admin dashboard.
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-12">
              {/* Lead Story Card */}
              <article className="lg:col-span-7 rounded-2xl bg-manila p-8 md:p-10 flex flex-col justify-between transition-transform duration-300 hover:-translate-y-0.5">
                <div>
                  {leadArticle.show_image && leadArticle.featured_image && (
                    <Link
                      href={`/archive/${leadArticle.slug}`}
                      className="block mb-6 overflow-hidden rounded-xl border border-hairline aspect-[16/9] bg-paper"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={leadArticle.featured_image.url}
                        alt={leadArticle.featured_image.alt_text || leadArticle.title}
                        className="w-full h-full object-cover transition-transform duration-500 hover:scale-[1.02]"
                      />
                    </Link>
                  )}
                  <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium text-muted mb-5">
                    <span className="px-3 py-1 rounded-full bg-white text-ink border border-hairline">
                      {leadArticle.type === 'external' ? 'External dispatch' : 'Original long read'}
                    </span>
                    {leadArticle.publication && <span>{leadArticle.publication.name}</span>}
                    {leadArticle.published_at && (
                      <time dateTime={leadArticle.published_at}>{formatDate(leadArticle.published_at)}</time>
                    )}
                    {leadArticle.reading_minutes && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {leadArticle.reading_minutes} min
                      </span>
                    )}
                  </div>

                  <h3 className="font-serif text-3xl md:text-4xl font-medium leading-[1.15] text-ink mb-4">
                    <Link href={`/archive/${leadArticle.slug}`} className="hover:text-accent transition-colors">
                      {leadArticle.title}
                    </Link>
                  </h3>

                  {leadArticle.summary && (
                    <p className="text-muted text-base md:text-lg leading-relaxed mb-8 max-w-xl">
                      {leadArticle.summary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-5 pt-5 border-t border-hairline text-sm font-medium">
                  <Link
                    href={`/archive/${leadArticle.slug}`}
                    className="inline-flex items-center gap-1.5 text-accent hover:opacity-80"
                  >
                    <span>Read story</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                  {leadArticle.type === 'external' && leadArticle.original_url && (
                    <a
                      href={leadArticle.original_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted hover:text-ink"
                    >
                      <span>Original</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {leadArticle.archived_url && (
                    <a
                      href={leadArticle.archived_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted hover:text-ink"
                    >
                      <span>Archived copy</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </article>

              {/* Secondary Selected Cards */}
              <div className="lg:col-span-5 flex flex-col gap-4">
                {selectedArticles.length === 0 ? (
                  <div className="rounded-2xl border border-hairline bg-white p-6 text-sm text-muted flex-1 flex items-center">
                    Additional selected dispatches will appear here as more stories are published.
                  </div>
                ) : (
                  selectedArticles.map((article) => (
                    <article key={article.id} className="editorial-card p-5 flex items-start justify-between gap-4 flex-1">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted mb-2">
                          <span className="font-medium text-accent">
                            {article.type === 'external' ? 'External' : 'Original'}
                          </span>
                          {article.publication && <span>· {article.publication.name}</span>}
                          {article.published_at && (
                            <time dateTime={article.published_at}>· {formatDate(article.published_at)}</time>
                          )}
                        </div>
                        <h4 className="font-serif text-xl font-medium leading-snug text-ink mb-2">
                          <Link href={`/archive/${article.slug}`} className="hover:text-accent transition-colors">
                            {article.title}
                          </Link>
                        </h4>
                        {article.summary && (
                          <p className="text-sm text-muted line-clamp-3">{article.summary}</p>
                        )}
                      </div>
                      {article.show_image && article.featured_image && (
                        <Link
                          href={`/archive/${article.slug}`}
                          className="w-24 h-24 rounded-xl overflow-hidden border border-hairline flex-shrink-0 bg-manila"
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
                    </article>
                  ))
                )}
              </div>
            </div>
          )}
        </section>

        {/* Dark Obsidian Case Files Band */}
        <section id="case-files" className="bg-obsidian text-obsidian-ink py-16 md:py-20">
          <Reveal className="max-w-6xl mx-auto px-4 sm:px-6">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
              <div>
                <h2 className="font-serif text-3xl md:text-4xl font-medium text-obsidian-ink">
                  Case files
                </h2>
                <p className="text-obsidian-ink/70 text-base mt-2 max-w-xl">
                  {caseFilesIntro}
                </p>
              </div>
              <Link
                href="/archive?type=case-files"
                className="text-sm font-medium text-obsidian-ink/90 hover:text-obsidian-ink inline-flex items-center gap-1"
              >
                <span>View all dossiers</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {featuredCaseFiles.length === 0 ? (
              <p className="text-obsidian-ink/60 text-sm">No published case files yet.</p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {featuredCaseFiles.map((caseFile) => (
                  <CaseFileCard key={caseFile.id} caseFile={caseFile} />
                ))}
              </div>
            )}
          </Reveal>
        </section>

        {/* Latest Index */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 md:py-20">
          <Reveal>
          <div className="flex items-baseline justify-between mb-6 pb-3 border-b border-hairline">
            <h2 className="font-serif text-2xl font-medium text-ink">Latest index</h2>
            <Link
              href="/archive"
              className="text-sm font-medium text-accent hover:opacity-80 inline-flex items-center gap-1"
            >
              <span>Browse archive</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {feedArticles.length === 0 ? (
            <p className="text-muted text-sm py-6">No published articles yet.</p>
          ) : (
            <div className="divide-y divide-hairline">
              {feedArticles.map((article) => (
                <LatestRow key={article.id} article={article} />
              ))}
            </div>
          )}
          </Reveal>
        </section>

        {/* About & Newsletter */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-20">
          <Reveal>
          <div className="grid gap-8 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 rounded-2xl border border-hairline bg-white p-8 md:p-10 flex flex-col justify-between">
              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  {portraitUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={portraitUrl}
                      alt={journalistName}
                      className="w-14 h-14 rounded-full object-cover object-top border border-hairline flex-shrink-0"
                    />
                  )}
                  <h2 className="font-serif text-2xl font-medium text-ink">
                    About
                  </h2>
                </div>
                <p className="text-muted leading-relaxed max-w-xl">
                  {bio ||
                    'Independent archive and portfolio of published investigations, features, and public-interest reporting.'}
                </p>

                {(careerEntries.length > 0 || recognitionEntries.length > 0) && (
                  <div className="grid gap-6 sm:grid-cols-2 pt-6 border-t border-hairline text-sm">
                    {careerEntries.length > 0 && (
                      <div>
                        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                          Experience
                        </h3>
                        <ul className="space-y-2 text-ink">
                          {careerEntries.slice(0, 3).map((entry) => (
                            <li key={entry.id} className="flex items-center gap-2.5">
                              {entry.logo_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={entry.logo_url}
                                  alt={entry.organisation || entry.title}
                                  className="w-7 h-7 rounded-md object-contain bg-paper border border-hairline p-0.5 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <span className="font-medium block">{entry.title}</span>
                                {entry.organisation && (
                                  <span className="text-muted block text-xs">{entry.organisation}</span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                    {recognitionEntries.length > 0 && (
                      <div>
                        <h3 className="font-sans text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                          Recognition
                        </h3>
                        <ul className="space-y-2 text-ink">
                          {recognitionEntries.slice(0, 3).map((entry) => (
                            <li key={entry.id} className="flex items-center gap-2.5">
                              {entry.logo_url && (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={entry.logo_url}
                                  alt={entry.organisation || entry.title}
                                  className="w-7 h-7 rounded-md object-contain bg-paper border border-hairline p-0.5 shrink-0"
                                />
                              )}
                              <div className="min-w-0">
                                <span className="font-medium block">{entry.title}</span>
                                {entry.organisation && (
                                  <span className="text-muted block text-xs">{entry.organisation}</span>
                                )}
                              </div>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="pt-6 mt-6 border-t border-hairline text-sm">
                <Link
                  href="/contact"
                  className="font-medium text-accent hover:opacity-80 inline-flex items-center gap-1"
                >
                  <span>Tips, corrections, or inquiries</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl bg-manila p-8 md:p-10 flex flex-col justify-between">
              <div>
                <h2 className="font-serif text-2xl font-medium text-ink mb-2">
                  {newsletterHeading}
                </h2>
                <p className="text-sm text-muted mb-6 leading-relaxed">
                  {newsletterCopy}
                </p>
              </div>
              <NewsletterForm />
            </div>
          </div>
          </Reveal>
        </section>
      </main>

      <SiteFooter
        journalistName={journalistName}
        footerText={footerText}
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />
    </div>
  );
}

function LatestRow({ article }: { article: ArticleSummary }) {
  return (
    <article className="py-5 px-4 -mx-4 rounded-xl hover:bg-manila/60 transition-colors grid gap-3 md:grid-cols-12 md:items-baseline">
      <div className="md:col-span-3 text-xs text-muted flex flex-wrap items-center gap-2">
        {article.published_at ? (
          <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
        ) : (
          <span>Undated</span>
        )}
        <span>·</span>
        <span>{article.type === 'external' ? 'External' : 'Original'}</span>
      </div>

      <div className="md:col-span-7 flex items-start gap-4">
        {article.show_image && article.featured_image && (
          <Link
            href={`/archive/${article.slug}`}
            className="hidden sm:block w-24 h-16 rounded-lg overflow-hidden border border-hairline flex-shrink-0 bg-manila mt-1"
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
        <div className="min-w-0 flex-1">
          <h3 className="font-serif text-xl font-medium leading-snug text-ink mb-1">
            <Link href={`/archive/${article.slug}`} className="hover:text-accent transition-colors">
              {article.title}
            </Link>
          </h3>
          {article.summary && <p className="text-sm text-muted line-clamp-3">{article.summary}</p>}
        </div>
      </div>

      <div className="md:col-span-2 md:text-right text-sm flex md:flex-col items-start md:items-end gap-3 md:gap-1">
        <Link
          href={`/archive/${article.slug}`}
          className="font-medium text-accent hover:opacity-80 inline-flex items-center gap-1"
        >
          <span>Read</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
        {article.archived_url && (
          <a
            href={article.archived_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted hover:text-ink inline-flex items-center gap-1"
          >
            <span>Archived</span>
            <ArrowUpRight className="w-3 h-3" />
          </a>
        )}
      </div>
    </article>
  );
}

function CaseFileCard({ caseFile }: { caseFile: CaseFileSummary }) {
  const period = formatPeriod(caseFile.period_start, caseFile.period_end);
  const status = caseFile.case_status || 'ongoing';

  return (
    <article className="rounded-2xl border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] p-7 transition-all duration-300 hover:-translate-y-0.5 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3 mb-4 text-xs">
          <span
            className={`px-3 py-1 rounded-full font-medium ${
              status === 'complete'
                ? 'bg-white/10 text-obsidian-ink/80'
                : 'bg-accent text-white'
            }`}
          >
            {status === 'complete' ? 'Complete' : 'Ongoing'}
          </span>
          {period && <time className="text-obsidian-ink/60">{period}</time>}
        </div>
        <h3 className="font-serif text-2xl font-medium leading-snug mb-2 text-obsidian-ink">
          <Link href={`/case-files/${caseFile.slug}`} className="hover:opacity-85 transition-opacity">
            {caseFile.title}
          </Link>
        </h3>
        {caseFile.deck && <p className="text-obsidian-ink/70 text-sm leading-relaxed mb-6">{caseFile.deck}</p>}
      </div>

      <div className="pt-4 border-t border-white/10 text-sm font-medium">
        <Link
          href={`/case-files/${caseFile.slug}`}
          className="text-obsidian-ink hover:opacity-80 inline-flex items-center gap-1.5"
        >
          <span>Open dossier</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </div>
    </article>
  );
}
