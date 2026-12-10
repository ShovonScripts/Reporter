import Link from 'next/link';
import { Metadata } from 'next';
import NewsletterForm from '@/components/NewsletterForm';
import {
  ArticleSummary,
  CaseFileSummary,
  formatDate,
  formatPeriod,
  getArticles,
  getCaseFiles,
  getProfile,
} from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'ProDo Reporter',
  description: 'Professional journalist portfolio and publishing platform',
};

export const dynamic = 'force-dynamic';

interface ProfileEntryItem {
  id: number;
  title: string;
  organisation?: string | null;
}

export default async function HomePage() {
  const [articlesResponse, caseFiles, profile] = await Promise.all([
    getArticles({ per_page: 10 }),
    getCaseFiles(),
    getProfile(),
  ]);

  const articles = articlesResponse.data;
  const leadArticle = articles[0] ?? null;
  const selectedArticles = articles.slice(1, 5);
  const feedArticles = articles.slice(0, 8);
  const featuredCaseFiles = caseFiles.slice(0, 4);

  const journalistName = profile?.journalist_name || 'ProDo Reporter';
  const positioningLine = profile?.positioning_line || "The byline's permanent home";
  const bio = profile?.bio;
  const newsletterCopy =
    profile?.newsletter_copy || 'Get new investigations and original writing delivered to your inbox.';
  const careerEntries = (profile?.career || []) as ProfileEntryItem[];
  const recognitionEntries = (profile?.recognition || []) as ProfileEntryItem[];

  return (
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      {/* Double-rule Broadsheet Masthead */}
      <header className="border-b-2 border-ink bg-paper">
        <div className="border-b border-hairline">
          <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
              Independent Archive &amp; Dispatches
            </span>
            <nav aria-label="Primary" className="flex items-center gap-6 font-sans text-sm font-medium">
              <Link href="/archive" className="min-h-[44px] inline-flex items-center text-ink hover:text-accent">
                Archive
              </Link>
              <a href="#case-files" className="min-h-[44px] inline-flex items-center text-ink hover:text-accent">
                Case Files
              </a>
              <Link href="/contact" className="min-h-[44px] inline-flex items-center text-ink hover:text-accent">
                Contact
              </Link>
            </nav>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-8 md:py-10 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-bold tracking-tight text-ink">
            {journalistName}
          </h1>
          <p className="mt-3 font-sans text-base md:text-lg text-muted max-w-2xl mx-auto">
            {positioningLine}
          </p>
        </div>
      </header>

      <main className="flex-1">
        {/* Selected Work: Lead Story + Selected Column */}
        <section className="max-w-6xl mx-auto px-4 py-10 md:py-12">
          <div className="flex items-baseline justify-between border-b border-ink pb-2 mb-8">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium">
              Selected Work
            </h2>
            <Link href="/archive" className="font-sans text-sm font-medium text-accent hover:underline">
              Full archive →
            </Link>
          </div>

          {!leadArticle ? (
            <p className="text-muted py-6">No published work yet.</p>
          ) : (
            <div className="grid gap-8 lg:grid-cols-12">
              {/* Lead Selected Story */}
              <article className="lg:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs uppercase tracking-wider text-muted mb-3">
                    <span className="text-accent font-medium">
                      {leadArticle.type === 'external' ? 'External Dispatch' : 'Original Long Read'}
                    </span>
                    {leadArticle.publication && <span>· {leadArticle.publication.name}</span>}
                    {leadArticle.published_at && (
                      <time dateTime={leadArticle.published_at}>
                        · {formatDate(leadArticle.published_at)}
                      </time>
                    )}
                    {leadArticle.reading_minutes && <span>· {leadArticle.reading_minutes} min read</span>}
                  </div>

                  <h3 className="font-serif text-3xl md:text-4xl font-bold leading-tight text-ink mb-4">
                    <Link href={`/archive/${leadArticle.slug}`} className="text-ink hover:text-accent no-underline hover:underline">
                      {leadArticle.title}
                    </Link>
                  </h3>

                  {leadArticle.summary && (
                    <p className="text-muted text-lg leading-relaxed mb-6 measure-65">
                      {leadArticle.summary}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-hairline font-sans text-sm">
                  <Link href={`/archive/${leadArticle.slug}`} className="font-medium text-accent hover:underline">
                    Read story →
                  </Link>
                  {leadArticle.type === 'external' && leadArticle.original_url && (
                    <a
                      href={leadArticle.original_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-ink"
                    >
                      Original publication ↗
                    </a>
                  )}
                  {leadArticle.archived_url && (
                    <a
                      href={leadArticle.archived_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-muted hover:text-ink"
                    >
                      Archived copy ↗
                    </a>
                  )}
                </div>
              </article>

              {/* Secondary Selected Column */}
              <div className="lg:col-span-5 lg:border-l lg:border-hairline lg:pl-8">
                <h3 className="font-mono text-xs uppercase tracking-[0.14em] text-muted mb-4">
                  Also Selected
                </h3>
                {selectedArticles.length === 0 ? (
                  <p className="text-sm text-muted py-4 border-t border-hairline">
                    Additional dispatches will appear here as they are published.
                  </p>
                ) : (
                  <div className="divide-y divide-hairline border-t border-b border-hairline">
                    {selectedArticles.map((article) => (
                      <article key={article.id} className="py-4 first:pt-3 last:pb-3">
                        <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-muted mb-1.5">
                          <span className="text-accent">
                            {article.type === 'external' ? 'External' : 'Original'}
                          </span>
                          {article.publication && <span>· {article.publication.name}</span>}
                          {article.published_at && (
                            <time dateTime={article.published_at}>· {formatDate(article.published_at)}</time>
                          )}
                        </div>
                        <h4 className="font-serif text-xl font-bold leading-snug mb-1.5">
                          <Link href={`/archive/${article.slug}`} className="text-ink hover:text-accent no-underline hover:underline">
                            {article.title}
                          </Link>
                        </h4>
                        {article.summary && (
                          <p className="text-sm text-muted line-clamp-2">{article.summary}</p>
                        )}
                      </article>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>

        {/* Manila Case Files Band */}
        <section id="case-files" className="bg-manila border-y border-hairline py-12 md:py-14">
          <div className="max-w-6xl mx-auto px-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-ink pb-2 mb-8">
              <div>
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium">
                  Case Files
                </h2>
                <p className="font-sans text-sm text-muted mt-1">
                  Curated dossiers for sustained investigations and multi-part reporting.
                </p>
              </div>
            </div>

            {featuredCaseFiles.length === 0 ? (
              <p className="text-muted">No published case files yet.</p>
            ) : (
              <div className="grid gap-6 md:grid-cols-2">
                {featuredCaseFiles.map((caseFile) => (
                  <CaseFileCard key={caseFile.id} caseFile={caseFile} />
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Unified Latest Feed */}
        <section className="max-w-6xl mx-auto px-4 py-12">
          <div className="flex items-baseline justify-between border-b border-ink pb-2 mb-6">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium">
              Latest Index
            </h2>
            <Link href="/archive" className="font-sans text-sm font-medium text-accent hover:underline">
              Browse all →
            </Link>
          </div>

          {feedArticles.length === 0 ? (
            <p className="text-muted">No published articles yet.</p>
          ) : (
            <div className="divide-y divide-hairline border-b border-hairline">
              {feedArticles.map((article) => (
                <LatestRow key={article.id} article={article} />
              ))}
            </div>
          )}
        </section>

        {/* About & Credentials + Newsletter Band */}
        <section className="max-w-6xl mx-auto px-4 pb-16">
          <div className="grid gap-8 lg:grid-cols-12 border-t-2 border-ink pt-10">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted mb-3">
                  About &amp; Credentials
                </h2>
                <p className="text-ink leading-relaxed measure-65">
                  {bio ||
                    'Independent archive and portfolio of published investigations, features, and public-interest reporting.'}
                </p>
              </div>

              {(careerEntries.length > 0 || recognitionEntries.length > 0) && (
                <div className="grid gap-6 sm:grid-cols-2 pt-4 border-t border-hairline font-sans text-sm">
                  {careerEntries.length > 0 && (
                    <div>
                      <h3 className="font-mono text-xs uppercase tracking-wider text-muted mb-2">
                        Experience
                      </h3>
                      <ul className="space-y-1.5 text-ink">
                        {careerEntries.slice(0, 3).map((entry) => (
                          <li key={entry.id}>
                            <span className="font-medium">{entry.title}</span>
                            {entry.organisation && <span className="text-muted"> — {entry.organisation}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {recognitionEntries.length > 0 && (
                    <div>
                      <h3 className="font-mono text-xs uppercase tracking-wider text-muted mb-2">
                        Recognition
                      </h3>
                      <ul className="space-y-1.5 text-ink">
                        {recognitionEntries.slice(0, 3).map((entry) => (
                          <li key={entry.id}>
                            <span className="font-medium">{entry.title}</span>
                            {entry.organisation && <span className="text-muted"> — {entry.organisation}</span>}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 font-sans text-sm">
                <Link href="/contact" className="font-medium text-accent hover:underline">
                  Tips, corrections, or inquiries →
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 bg-manila border border-hairline p-6 md:p-8 flex flex-col justify-between">
              <div>
                <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-accent mb-2">
                  Dispatches Newsletter
                </h2>
                <p className="font-sans text-sm text-ink mb-5 leading-relaxed">
                  {newsletterCopy}
                </p>
              </div>
              <NewsletterForm />
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t-2 border-ink bg-paper">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-sm text-muted">
          <p>© {new Date().getFullYear()} {journalistName}. Published independently.</p>
          <div className="flex items-center gap-6">
            <Link href="/archive" className="text-muted hover:text-ink">
              Archive
            </Link>
            <Link href="/contact" className="text-muted hover:text-ink">
              Contact
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

function LatestRow({ article }: { article: ArticleSummary }) {
  return (
    <article className="py-5 grid gap-3 md:grid-cols-12 md:items-baseline">
      <div className="md:col-span-3 font-mono text-xs text-muted flex flex-wrap items-center gap-2">
        {article.published_at ? (
          <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
        ) : (
          <span>Undated</span>
        )}
        <span>·</span>
        <span className="uppercase">{article.type === 'external' ? 'External' : 'Original'}</span>
      </div>

      <div className="md:col-span-7">
        <h3 className="font-serif text-xl font-bold leading-snug mb-1">
          <Link href={`/archive/${article.slug}`} className="text-ink hover:text-accent no-underline hover:underline">
            {article.title}
          </Link>
        </h3>
        {article.summary && <p className="text-sm text-muted line-clamp-2">{article.summary}</p>}
      </div>

      <div className="md:col-span-2 md:text-right font-sans text-sm flex md:flex-col items-start md:items-end gap-3 md:gap-1">
        <Link href={`/archive/${article.slug}`} className="font-medium text-accent hover:underline">
          Read →
        </Link>
        {article.archived_url && (
          <a
            href={article.archived_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs text-muted hover:text-ink"
          >
            Archived copy ↗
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
    <article className="border border-hairline bg-paper p-6 hover:border-ink transition-colors flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-3 mb-3 font-mono text-xs uppercase tracking-wider">
          <span className={status === 'complete' ? 'text-muted' : 'text-accent font-medium'}>
            {status === 'complete' ? 'Complete' : 'Ongoing'}
          </span>
          {period && <time className="text-muted">{period}</time>}
        </div>
        <h3 className="font-serif text-2xl font-bold leading-snug mb-2 text-ink">
          <Link href={`/case-files/${caseFile.slug}`} className="text-ink hover:text-accent no-underline hover:underline">
            {caseFile.title}
          </Link>
        </h3>
        {caseFile.deck && <p className="text-muted text-base mb-5">{caseFile.deck}</p>}
      </div>

      <div className="pt-3 border-t border-hairline font-sans text-sm">
        <Link href={`/case-files/${caseFile.slug}`} className="font-medium text-accent hover:underline">
          Open dossier →
        </Link>
      </div>
    </article>
  );
}
