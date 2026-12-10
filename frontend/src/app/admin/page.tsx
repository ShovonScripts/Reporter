'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '@/lib/api';

interface DashboardStats {
  views: number;
  uniqueVisitors: number;
  articles: number;
  caseFiles: number;
  subscribers: number;
  newsletterIssues: number;
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.adminGetAnalyticsSummary(30).catch(() => null),
      api.adminGetArticles({ per_page: 1 }).catch(() => null),
      api.adminGetCaseFiles({ per_page: 1 }).catch(() => null),
      api.adminGetSubscribers({ per_page: 1 }).catch(() => null),
      api.adminGetNewsletterIssues({ per_page: 1 }).catch(() => null),
    ])
      .then(([analyticsRes, articlesRes, caseFilesRes, subscribersRes, issuesRes]) => {
        setStats({
          views: analyticsRes?.data?.totals?.views ?? 0,
          uniqueVisitors: analyticsRes?.data?.totals?.unique_visitors ?? 0,
          articles: articlesRes?.data?.total ?? 0,
          caseFiles: caseFilesRes?.data?.total ?? 0,
          subscribers: subscribersRes?.data?.total ?? 0,
          newsletterIssues: issuesRes?.data?.total ?? 0,
        });
      })
      .finally(() => setLoading(false));
  }, []);

  const statCards = [
    { label: 'Total Views (30d)', value: stats ? stats.views.toLocaleString() : '—', href: '/admin/analytics' },
    { label: 'Unique Visitors (30d)', value: stats ? stats.uniqueVisitors.toLocaleString() : '—', href: '/admin/analytics' },
    { label: 'Articles', value: stats ? stats.articles.toLocaleString() : '—', href: '/admin/articles' },
    { label: 'Case Files', value: stats ? stats.caseFiles.toLocaleString() : '—', href: '/admin/case-files' },
    { label: 'Subscribers', value: stats ? stats.subscribers.toLocaleString() : '—', href: '/admin/subscribers' },
    { label: 'Newsletter Issues', value: stats ? stats.newsletterIssues.toLocaleString() : '—', href: '/admin/newsletter' },
  ];

  if (loading) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((_, i) => (
          <div key={i} className="card p-6 animate-pulse">
            <div className="h-4 bg-hairline w-1/2 mb-3"></div>
            <div className="h-8 bg-hairline w-1/3"></div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="border-b border-hairline pb-4">
        <span className="font-mono text-xs uppercase tracking-[0.14em] text-muted">
          Overview
        </span>
        <h1 className="font-serif text-3xl font-bold mt-1">Dashboard</h1>
        <p className="text-muted text-sm mt-1">Manage your publication, dossiers, and site identity.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className="card p-6 hover:border-ink transition-colors block no-underline"
          >
            <div className="font-mono text-xs uppercase tracking-wider text-muted">{stat.label}</div>
            <div className="font-serif text-3xl font-bold mt-2 text-ink">{stat.value}</div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="card p-6 bg-manila/40">
        <h2 className="font-mono text-xs uppercase tracking-[0.14em] text-muted mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link href="/admin/articles/new" className="btn btn-primary no-underline">
            + New Article
          </Link>
          <Link href="/admin/case-files" className="btn btn-secondary bg-white no-underline">
            Manage Case Files
          </Link>
          <Link href="/admin/media" className="btn btn-secondary bg-white no-underline">
            Media Library
          </Link>
          <Link href="/admin/settings" className="btn btn-secondary bg-white no-underline">
            Site &amp; Theme Settings
          </Link>
        </div>
      </div>
    </div>
  );
}
