import Link from 'next/link';
import { Metadata } from 'next';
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
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <SiteHeader journalistName={journalistName} activeNav="archive" compact />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-10">
        <div className="border-b-2 border-ink pb-6 mb-8">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
            Complete Index
          </span>
          <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-tight text-ink mt-2">
            Archive
          </h1>
          <p className="font-sans text-base text-muted mt-2">
            Every published investigation, long read, external dispatch, and case file.
          </p>
        </div>

        {/* Filter Bar */}
        <form
          method="get"
          className="bg-manila border border-hairline p-4 mb-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_1fr_auto] font-sans text-sm"
        >
          <input
            type="search"
            name="q"
            defaultValue={query}
            placeholder="Search titles and summaries..."
            aria-label="Search archive"
            className="min-h-[44px] px-3 py-2 border border-hairline bg-white text-ink focus:outline-none focus:border-ink"
          />
          <select
            name="type"
            defaultValue={type}
            aria-label="Filter by type"
            className="min-h-[44px] px-3 py-2 border border-hairline bg-white text-ink focus:outline-none focus:border-ink"
          >
            <option value="">All types</option>
            <option value="internal">On this site</option>
            <option value="external">External</option>
            <option value="case-files">Case files</option>
          </select>
          <select
            name="category"
            defaultValue={category}
            aria-label="Filter by category"
            className="min-h-[44px] px-3 py-2 border border-hairline bg-white text-ink focus:outline-none focus:border-ink"
          >
            <option value="">All topics</option>
            {categories.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            name="publication"
            defaultValue={publication}
            aria-label="Filter by publication"
            className="min-h-[44px] px-3 py-2 border border-hairline bg-white text-ink focus:outline-none focus:border-ink"
          >
            <option value="">All publications</option>
            {publications.map((item) => (
              <option key={item.id} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            name="year"
            defaultValue={year}
            aria-label="Filter by year"
            className="min-h-[44px] px-3 py-2 border border-hairline bg-white text-ink focus:outline-none focus:border-ink"
          >
            <option value="">All years</option>
            {years.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="min-h-[44px] px-5 py-2 bg-ink text-paper font-medium hover:bg-accent transition-colors cursor-pointer"
          >
            Filter
          </button>
        </form>

        {hasFilters && (
          <div className="flex flex-wrap items-center justify-between gap-3 mb-8 pb-4 border-b border-hairline font-sans text-sm">
            <div className="flex flex-wrap items-center gap-2 text-muted">
              <span className="font-mono text-xs uppercase tracking-wider">Active:</span>
              {query && <span className="px-2 py-0.5 bg-manila border border-hairline text-ink">“{query}”</span>}
              {type && <span className="px-2 py-0.5 bg-manila border border-hairline text-ink">{type}</span>}
              {category && <span className="px-2 py-0.5 bg-manila border border-hairline text-ink">{category}</span>}
              {publication && <span className="px-2 py-0.5 bg-manila border border-hairline text-ink">{publication}</span>}
              {year && <span className="px-2 py-0.5 bg-manila border border-hairline text-ink">{year}</span>}
            </div>
            <Link href="/archive" className="text-accent font-medium hover:underline">
              Clear all filters
            </Link>
          </div>
        )}

        {visibleCaseFiles.length > 0 && (
          <section className="mb-12">
            <div className="flex items-baseline justify-between border-b border-ink pb-2 mb-5">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium">
                Case Files ({visibleCaseFiles.length})
              </h2>
            </div>
            <div className="grid gap-5 md:grid-cols-2">
              {visibleCaseFiles.map((caseFile) => (
                <CaseFileCard key={caseFile.id} caseFile={caseFile} />
              ))}
            </div>
          </section>
        )}

        {!isCaseFilesOnly && (
          <section>
            <div className="flex items-baseline justify-between border-b border-ink pb-2 mb-2">
              <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium">
                Articles ({articlesResponse.total})
              </h2>
            </div>

            {articles.length === 0 ? (
              <p className="text-muted py-10">No articles match these filters.</p>
            ) : (
              <div className="divide-y divide-hairline border-b border-hairline">
                {articles.map((article) => (
                  <article key={article.id} className="py-6 grid gap-3 md:grid-cols-12 md:items-baseline">
                    <div className="md:col-span-3 font-mono text-xs text-muted space-y-1">
                      <div>
                        {article.published_at ? (
                          <time dateTime={article.published_at}>{formatDate(article.published_at)}</time>
                        ) : (
                          <span>Undated</span>
                        )}
                      </div>
                      {article.publication && (
                        <div className="uppercase tracking-wider text-ink/80">
                          {article.publication.name}
                        </div>
                      )}
                    </div>

                    <div className="md:col-span-7">
                      <div className="flex flex-wrap items-center gap-2 mb-1.5 font-mono text-[11px] uppercase tracking-wider">
                        <span className={article.type === 'external' ? 'text-muted' : 'text-accent font-medium'}>
                          {article.type === 'external' ? 'External' : 'Original'}
                        </span>
                        {article.categories.slice(0, 2).map((cat) => (
                          <span key={cat.id} className="text-muted">
                            · {cat.name}
                          </span>
                        ))}
                      </div>
                      <h3 className="font-serif text-xl md:text-2xl font-bold leading-snug">
                        <Link href={`/archive/${article.slug}`} className="text-ink hover:text-accent no-underline hover:underline">
                          {article.title}
                        </Link>
                      </h3>
                      {article.summary && (
                        <p className="text-muted text-base mt-1.5 line-clamp-2">{article.summary}</p>
                      )}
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
                ))}
              </div>
            )}

            {articlesResponse.last_page > 1 && (
              <nav aria-label="Pagination" className="flex items-center justify-between mt-8 font-sans text-sm">
                {page > 1 ? (
                  <Link
                    href={buildQuery(params, { page: page - 1 })}
                    className="min-h-[44px] inline-flex items-center text-accent font-medium hover:underline"
                  >
                    ← Newer
                  </Link>
                ) : (
                  <span />
                )}
                <span className="font-mono text-xs text-muted">
                  Page {articlesResponse.current_page} of {articlesResponse.last_page}
                </span>
                {page < articlesResponse.last_page ? (
                  <Link
                    href={buildQuery(params, { page: page + 1 })}
                    className="min-h-[44px] inline-flex items-center text-accent font-medium hover:underline"
                  >
                    Older →
                  </Link>
                ) : (
                  <span />
                )}
              </nav>
            )}
          </section>
        )}
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}

function CaseFileCard({ caseFile }: { caseFile: CaseFileSummary }) {
  const period = formatPeriod(caseFile.period_start, caseFile.period_end);
  const status = caseFile.case_status || 'ongoing';

  return (
    <Link
      href={`/case-files/${caseFile.slug}`}
      className="block border border-hairline bg-manila p-5 hover:border-ink transition-colors no-underline"
    >
      <div className="flex items-center justify-between mb-2 font-mono text-xs uppercase tracking-wider">
        <span className={status === 'complete' ? 'text-muted' : 'text-accent font-medium'}>
          Case File · {status === 'complete' ? 'Complete' : 'Ongoing'}
        </span>
        {period && <span className="text-muted">{period}</span>}
      </div>
      <h3 className="font-serif text-xl font-bold text-ink mb-1.5">{caseFile.title}</h3>
      {caseFile.deck && <p className="text-muted text-sm">{caseFile.deck}</p>}
    </Link>
  );
}
