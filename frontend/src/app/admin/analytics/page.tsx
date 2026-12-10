'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BarChart3,
  Calendar,
  ExternalLink,
  Eye,
  FileText,
  Globe,
  RefreshCw,
  TrendingUp,
  Users,
} from 'lucide-react';
import { api, getApiErrorMessage, PaginationMeta } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';

interface AnalyticsSummary {
  period: { days: number; start_date: string; end_date: string };
  totals: { views: number; unique_visitors: number };
  views_by_day: { date: string; views: number; unique_visitors: number }[];
  top_articles: {
    article_id: number;
    views: number;
    article: {
      id: number;
      title: string;
      slug: string;
      type: string;
      published_at: string | null;
    } | null;
  }[];
  top_referrers: { source: string; views: number }[];
  top_pages: { path: string; views: number }[];
}

interface AnalyticsArticle {
  article_id: number;
  views: number;
  unique_visitors: number;
  article: {
    id: number;
    title: string;
    slug: string;
    type: string;
    published_at: string | null;
  } | null;
}

const PERIOD_OPTIONS = [
  { label: '7D', value: 7 },
  { label: '30D', value: 30 },
  { label: '90D', value: 90 },
  { label: '1Y', value: 365 },
];

export default function AdminAnalyticsPage() {
  const { notify } = useAdminFeedback();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [articles, setArticles] = useState<AnalyticsArticle[]>([]);
  const [articleMeta, setArticleMeta] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [days, setDays] = useState(30);
  const [articlePage, setArticlePage] = useState(1);
  const [chartMode, setChartMode] = useState<'chart' | 'table'>('chart');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [summaryRes, articlesRes] = await Promise.all([
        api.adminGetAnalyticsSummary(days),
        api.adminGetAnalyticsArticles({ days, page: articlePage, per_page: 15 }),
      ]);
      setSummary(summaryRes.data);
      setArticles(articlesRes.data.data || []);
      setArticleMeta({
        current_page: articlesRes.data.current_page,
        last_page: articlesRes.data.last_page,
        per_page: articlesRes.data.per_page,
        total: articlesRes.data.total,
      });
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load analytics data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [days, articlePage, notify]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadData();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadData]);

  const formatNumber = (n: number) => Number(n || 0).toLocaleString();

  const maxDayViews = summary
    ? Math.max(1, ...summary.views_by_day.map((d) => Number(d.views) || 0))
    : 1;
  const avgDailyViews =
    summary && summary.views_by_day.length > 0
      ? Math.round(Number(summary.totals.views) / summary.views_by_day.length)
      : 0;
  const maxReferrerViews = summary
    ? Math.max(1, ...summary.top_referrers.map((r) => Number(r.views) || 0))
    : 1;
  const maxPageViews = summary
    ? Math.max(1, ...summary.top_pages.map((p) => Number(p.views) || 0))
    : 1;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Analytics</h1>
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted mt-1">
            <span>Site traffic, readership, and referral breakdown.</span>
            {summary?.period && (
              <span className="inline-flex items-center gap-1 text-xs px-2.5 py-0.5 rounded-full bg-manila text-ink">
                <Calendar className="w-3 h-3 text-accent" />
                <span>
                  {summary.period.start_date} – {summary.period.end_date}
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-full border border-hairline bg-white p-1">
            {PERIOD_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  setDays(opt.value);
                  setArticlePage(1);
                }}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                  days === opt.value
                    ? 'bg-ink text-paper'
                    : 'text-muted hover:text-ink'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="p-2 rounded-full border border-hairline bg-white text-muted hover:text-ink hover:bg-manila/60 transition-colors disabled:opacity-50"
            title="Refresh analytics"
            aria-label="Refresh analytics"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && !summary ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl skeleton-shimmer" />
            ))}
          </div>
          <div className="h-72 rounded-2xl skeleton-shimmer" />
        </div>
      ) : summary ? (
        <>
          {/* KPI Summary Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-2xl border border-hairline bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Total Page Views</span>
                <Eye className="w-4 h-4 text-accent" />
              </div>
              <p className="font-serif text-3xl font-medium text-ink">
                {formatNumber(summary.totals.views)}
              </p>
              <p className="text-xs text-muted">Last {days} days</p>
            </div>

            <div className="rounded-2xl border border-hairline bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Unique Visitors</span>
                <Users className="w-4 h-4 text-accent" />
              </div>
              <p className="font-serif text-3xl font-medium text-ink">
                {formatNumber(summary.totals.unique_visitors)}
              </p>
              <p className="text-xs text-muted">Distinct reader sessions</p>
            </div>

            <div className="rounded-2xl border border-hairline bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Avg. Daily Views</span>
                <TrendingUp className="w-4 h-4 text-accent" />
              </div>
              <p className="font-serif text-3xl font-medium text-ink">
                {formatNumber(avgDailyViews)}
              </p>
              <p className="text-xs text-muted">
                Across {summary.views_by_day.length} active day(s)
              </p>
            </div>

            <div className="rounded-2xl border border-hairline bg-white p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-medium text-muted">
                <span>Active Referrers</span>
                <Globe className="w-4 h-4 text-accent" />
              </div>
              <p className="font-serif text-3xl font-medium text-ink">
                {summary.top_referrers.length}
              </p>
              <p className="text-xs text-muted">Traffic sources tracked</p>
            </div>
          </div>

          {/* Traffic Over Time (Chart + Table Toggle) */}
          <div className="rounded-2xl border border-hairline bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-accent" />
                <h2 className="font-serif text-lg font-medium text-ink">Traffic Over Time</h2>
              </div>

              <div className="inline-flex rounded-full border border-hairline bg-paper p-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => setChartMode('chart')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    chartMode === 'chart' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                  }`}
                >
                  Chart
                </button>
                <button
                  type="button"
                  onClick={() => setChartMode('table')}
                  className={`px-3 py-1 rounded-full font-medium transition-colors ${
                    chartMode === 'table' ? 'bg-ink text-paper' : 'text-muted hover:text-ink'
                  }`}
                >
                  Table
                </button>
              </div>
            </div>

            {summary.views_by_day.length === 0 ? (
              <div className="p-12 text-center text-sm text-muted">
                No traffic recorded for this period yet.
              </div>
            ) : chartMode === 'chart' ? (
              <div className="p-6">
                <div className="h-56 flex items-end gap-1.5 sm:gap-2 overflow-x-auto pb-2">
                  {summary.views_by_day.map((day) => {
                    const heightPct = Math.max(
                      6,
                      Math.round((Number(day.views) / maxDayViews) * 100)
                    );
                    return (
                      <div
                        key={day.date}
                        className="group flex-1 min-w-[14px] h-full flex flex-col justify-end items-center relative"
                      >
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none absolute -top-1 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap rounded-lg bg-obsidian text-obsidian-ink px-2.5 py-1 text-[11px] shadow-lg">
                          <span className="font-mono">{day.date}</span>: {formatNumber(day.views)}{' '}
                          views
                        </div>
                        <div
                          style={{ height: `${heightPct}%` }}
                          className="w-full max-w-[32px] rounded-t-md bg-accent/80 group-hover:bg-accent transition-all duration-200"
                        />
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 pt-3 border-t border-hairline flex items-center justify-between text-[11px] font-mono text-muted">
                  <span>{summary.views_by_day[0]?.date}</span>
                  <span>{summary.views_by_day[summary.views_by_day.length - 1]?.date}</span>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto max-h-80">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-hairline bg-manila">
                      <th className="px-4 py-3 text-left text-xs font-medium text-muted">Date</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted">Views</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-muted">
                        Unique Visitors
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-hairline">
                    {summary.views_by_day
                      .slice()
                      .reverse()
                      .map((day) => (
                        <tr key={day.date} className="hover:bg-manila/60 transition-colors">
                          <td className="px-4 py-2.5 text-sm font-mono">{day.date}</td>
                          <td className="px-4 py-2.5 text-right text-sm font-medium">
                            {formatNumber(day.views)}
                          </td>
                          <td className="px-4 py-2.5 text-right text-sm text-muted">
                            {formatNumber(day.unique_visitors)}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Referrers & Top Pages (2-Column) */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Top Referrers */}
            <div className="rounded-2xl border border-hairline bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center gap-2">
                <Globe className="w-4 h-4 text-accent" />
                <h2 className="font-serif text-lg font-medium text-ink">Top Referrers</h2>
              </div>
              <div className="p-5 space-y-3.5">
                {summary.top_referrers.length === 0 ? (
                  <p className="text-sm text-muted text-center py-6">No referrer data.</p>
                ) : (
                  summary.top_referrers.map((ref, idx) => {
                    const pct = Math.max(
                      4,
                      Math.round((Number(ref.views) / maxReferrerViews) * 100)
                    );
                    return (
                      <div key={`${ref.source}-${idx}`} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-medium text-ink">{ref.source || 'Direct'}</span>
                          <span className="text-xs font-mono text-muted">
                            {formatNumber(ref.views)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-manila overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-accent transition-all duration-300"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Top Pages */}
            <div className="rounded-2xl border border-hairline bg-white overflow-hidden">
              <div className="px-5 py-4 border-b border-hairline flex items-center gap-2">
                <FileText className="w-4 h-4 text-accent" />
                <h2 className="font-serif text-lg font-medium text-ink">Top Pages</h2>
              </div>
              <div className="p-5 space-y-3.5 max-h-96 overflow-y-auto">
                {summary.top_pages.length === 0 ? (
                  <p className="text-sm text-muted text-center py-6">No page view data.</p>
                ) : (
                  summary.top_pages.slice(0, 10).map((page, idx) => {
                    const pct = Math.max(
                      4,
                      Math.round((Number(page.views) / maxPageViews) * 100)
                    );
                    return (
                      <div key={`${page.path}-${idx}`} className="space-y-1">
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <Link
                            href={page.path}
                            target="_blank"
                            className="font-mono text-xs text-ink hover:text-accent truncate"
                          >
                            {page.path}
                          </Link>
                          <span className="text-xs font-mono text-muted shrink-0">
                            {formatNumber(page.views)}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-manila overflow-hidden">
                          <div
                            style={{ width: `${pct}%` }}
                            className="h-full rounded-full bg-ink/70 transition-all duration-300"
                          />
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* All Article Views */}
          <div className="rounded-2xl border border-hairline bg-white overflow-hidden">
            <div className="px-5 py-4 border-b border-hairline flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-accent" />
                <h2 className="font-serif text-lg font-medium text-ink">Article Performance</h2>
              </div>
              {articleMeta && (
                <span className="text-xs text-muted">{articleMeta.total} tracked articles</span>
              )}
            </div>

            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-hairline bg-manila">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Article</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Type</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted">Views</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted">Unique</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {articles.map((item) => (
                    <tr key={item.article_id} className="hover:bg-manila/60 transition-colors">
                      <td className="px-4 py-3.5">
                        {item.article ? (
                          <Link
                            href={`/archive/${item.article.slug}`}
                            target="_blank"
                            className="font-medium text-sm text-ink hover:text-accent inline-flex items-center gap-1.5"
                          >
                            <span>{item.article.title}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-muted shrink-0" />
                          </Link>
                        ) : (
                          <span className="text-sm text-muted">(deleted article)</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`status-pill ${
                            item.article?.type === 'external' ? 'status-info' : 'status-neutral'
                          }`}
                        >
                          {item.article?.type === 'external' ? 'External' : 'Original'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm font-medium">
                        {formatNumber(item.views)}
                      </td>
                      <td className="px-4 py-3.5 text-right text-sm text-muted">
                        {formatNumber(item.unique_visitors)}
                      </td>
                    </tr>
                  ))}
                  {articles.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-sm text-muted">
                        No article views recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {articleMeta && articleMeta.last_page > 1 && (
              <div className="px-4 py-3.5 border-t border-hairline flex items-center justify-between text-xs text-muted">
                <span>
                  Page {articleMeta.current_page} of {articleMeta.last_page}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setArticlePage((p) => Math.max(1, p - 1))}
                    disabled={articleMeta.current_page <= 1}
                    className="btn btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setArticlePage((p) => Math.min(articleMeta.last_page, p + 1))
                    }
                    disabled={articleMeta.current_page >= articleMeta.last_page}
                    className="btn btn-secondary text-xs py-1.5 px-3 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
