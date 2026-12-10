import Link from 'next/link';
import { Metadata } from 'next';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import {
  CaseFileSummary,
  formatDate,
  formatPeriod,
  getArticles,
  getCaseFiles,
  getCategories,
  getProfile,
  getPublications,
} from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'Archive',
  description: 'Browse published investigations, features, and external writing.',
};

export const dynamic = 'force-dynamic';

type SearchParams = Record<string, string | string[] | undefined>;

interface ArchivePageProps {
  searchParams: Promise<SearchParams>;
}

function single(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0] ?? '';
  return value ?? '';
}

function buildQuery(params: SearchParams, overrides: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();

  Object.entries(params).forEach(([key, value]) => {
    const normalized = single(value);
    if (normalized) search.set(key, normalized);
  });

  search.delete('page');

  Object.entries(overrides).forEach(([key, value]) => {
    if (value === undefined || value === '') {
      search.delete(key);
    } else {
      search.set(key, String(value));
    }
  });

  const query = search.toString();
  return query ? `/archive?${query}` : '/archive';
}

export default async function ArchivePage({ searchParams }: ArchivePageProps) {
  const params = await searchParams;
  const type = single(params.type);
  const category = single(params.category);
  const publication = single(params.publication);
  const year = single(params.year);
  const query = single(params.q);
  const page = Number(single(params.page)) || 1;

  const isCaseFilesOnly = type === 'case-files';

  const [articlesResponse, caseFiles, categories, publications, profile] = await Promise.all([
    isCaseFilesOnly
      ? Promise.resolve({ current_page: 1, data: [], last_page: 1, total: 0, per_page: 12 })
      : getArticles({
          type: type || undefined,
          category: category || undefined,
          publication: publication || undefined,
          year: year || undefined,
          q: query || undefined,
          page,
          per_page: 12,
        }),
    getCaseFiles(),
    getCategories(),
    getPublications(),
    getProfile(),
  ]);

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const articles = articlesResponse.data;
  const years = Array.from({ length: 6 }, (_, index) => new Date().getFullYear() - index);
  const hasFilters = Boolean(type || category || publication || year || query);

  const visibleCaseFiles =
    (type && type !== 'case-files') || category || publication || year
      ? []
      : caseFiles.filter((caseFile) => {
          if (!query) return true;
          const needle = query.toLowerCase();
          return (
            caseFile.title.toLowerCase().includes(needle) ||
            (caseFile.deck ?? '').toLowerCase().includes(needle)
          );
        });

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        activeNav="archive"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-10 animate-editorial-enter">
          <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight text-ink">
            Archive
          </h1>
          <p className="text-base md:text-lg text-muted mt-2 max-w-2xl">
            Every published investigation, long read, external dispatch, and case file.
          </p>
        </div>

        {/* Soft-stone Filter Bar */}
        <form
          method="get"
          className="rounded-2xl bg-manila p-4 mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] text-sm animate-editorial-enter animate-stagger-1"
        >
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search titles and summaries..."
            aria-label="Search archive"
            className="input bg-white"
          />
          <select name="type" defaultValue={type} aria-label="Filter by type" className="input bg-white">
            <option value="">All types</option>
            <option value="internal">On this site</option>
            <option value="external">External</option>
            <option value="case-files">Case files</option>
          </select>
          <select name="category" defaultValue={category} aria-label="Filter by category" className="input bg-white">
            <option value="">All topics</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select name="publication" defaultValue={publication} aria-label="Filter by publication" className="input bg-white">
            <option value="">All publications</option>
            {publications.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select name="year" defaultValue={year} aria-label="Filter by year" className="input bg-white">
            <option value="">All years</option>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="btn btn-primary rounded-xl px-6"
          >
            Filter
          </button>
        </form>

        {hasFilters && (
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8 text-sm">
            <div className="flex flex-wrap items-center gap-2 text-muted">
              <span>Active filters:</span>
              {query && <span className="px-3 py-1 rounded-full bg-manila text-ink">“{query}”</span>}
              {type && <span className="px-3 py-1 rounded-full bg-manila text-ink">{type}</span>}
              {category && <span className="px-3 py-1 rounded-full bg-manila text-ink">{category}</span>}
              {publication && <span className="px-3 py-1 rounded-full bg-manila text-ink">{publication}</span>}
              {year && <span className="px-3 py-1 rounded-full bg-manila text-ink">{year}</span>}
            </div>
            <Link href="/archive" className="text-accent font-medium hover:opacity-80">
              Clear all
            </Link>
          </div>
        )}

        {visibleCaseFiles.length > 0 && (
          <section className="mb-14">
            <h2 className="font-serif text-2xl font-medium text-ink mb-5">
              Case files <span className="text-base font-sans text-muted">({visibleCaseFiles.length})</span>
            </h2>
            <div className="grid gap-5 md:grid-cols-2">
              {visibleCaseFiles.map((caseFile) => (
                <CaseFileCard key={caseFile.id} caseFile={caseFile} />
              ))}
            </div>
          </section>
        )}

        {!isCaseFilesOnly && (
          <section>
            <h2 className="font-serif text-2xl font-medium text-ink mb-4 pb-3 border-b border-hairline">
              Articles <span className="text-base font-sans text-muted">({articlesResponse.total})</span>
            </h2>

            {articles.length === 0 ? (
              <div className="rounded-2xl bg-manila p-10 text-muted text-sm mt-4">
                No articles match these filters.
              </div>
            ) : (
              <div className="divide-y divide-hairline">
                {articles.map((article) => (
                  <article
                    key={article.id}
                    className="py-6 px-4 -mx-4 rounded-xl hover:bg-manila/60 transition-colors grid gap-3 md:grid-cols-12 md:items-baseline"
                  >
                    <div className="md:col-span-3 text-xs text-muted space-y-1">
                      <div>
                        {article.published_at ? (
                          <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
                        ) : (
                          <span>Undated</span>
                        )}
                      </div>
                      {article.publication && (
                        <div className="font-medium text-ink/80">{article.publication.name}</div>
                      )}
                    </div>

                    <div className="md:col-span-7 flex items-start gap-4">
                      {article.show_image && article.featured_image && (
                        <Link
                          href={`/archive/${article.slug}`}
                          className="hidden sm:block w-28 h-20 rounded-xl overflow-hidden border border-hairline flex-shrink-0 bg-manila mt-1"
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
                        <div className="flex flex-wrap items-center gap-2 mb-1.5 text-xs">
                          <span className={article.type === 'external' ? 'text-muted' : 'text-accent font-medium'}>
                            {article.type === 'external' ? 'External' : 'Original'}
                          </span>
                          {article.categories.slice(0, 2).map((cat) => (
                            <span key={cat.id} className="text-muted">
                              · {cat.name}
                            </span>
                          ))}
                        </div>
                        <h3 className="font-serif text-xl md:text-2xl font-medium text-ink">
                          <Link href={`/archive/${article.slug}`} className="hover:text-accent transition-colors">
                            {article.title}
                          </Link>
                        </h3>
                        {article.summary && (
                          <p className="text-muted text-sm mt-1.5 line-clamp-3">{article.summary}</p>
                        )}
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
                ))}
              </div>
            )}

            {articlesResponse.last_page > 1 && (
              <nav aria-label="Pagination" className="flex items-center justify-between mt-10 text-sm">
                {page > 1 ? (
                  <Link
                    href={buildQuery(params, { page: page - 1 })}
                    className="px-4 py-2 rounded-full bg-manila text-ink font-medium hover:bg-hairline transition-colors"
                  >
                    Newer
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-xs text-muted">
                  Page {articlesResponse.current_page} of {articlesResponse.last_page}
                </span>
                {page < articlesResponse.last_page ? (
                  <Link
                    href={buildQuery(params, { page: page + 1 })}
                    className="px-4 py-2 rounded-full bg-manila text-ink font-medium hover:bg-hairline transition-colors"
                  >
                    Older
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            )}
          </section>
        )}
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

function CaseFileCard({ caseFile }: { caseFile: CaseFileSummary }) {
  const period = formatPeriod(caseFile.period_start, caseFile.period_end);
  const status = caseFile.case_status || 'ongoing';

  return (
    <Link
      href={`/case-files/${caseFile.slug}`}
      className="editorial-card bg-manila/70 p-6 block"
    >
      <div className="flex items-center justify-between mb-3 text-xs">
        <span className={status === 'complete' ? 'text-muted' : 'text-accent font-medium'}>
          Case file · {status === 'complete' ? 'Complete' : 'Ongoing'}
        </span>
        {period && <span className="text-muted">{period}</span>}
      </div>
      <h3 className="font-serif text-xl font-medium text-ink mb-1.5">{caseFile.title}</h3>
      {caseFile.deck && <p className="text-muted text-sm">{caseFile.deck}</p>}
    </Link>
  );
}
