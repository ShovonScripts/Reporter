'use client';

import { useCallback, useEffect, useState } from 'react';
import { Download, Search, Trash2, Users } from 'lucide-react';
import { api, getApiErrorMessage, PaginationMeta } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';

interface Subscriber {
  id: number;
  email: string;
  status: 'pending' | 'confirmed' | 'unsubscribed' | 'bounced';
  source: string | null;
  confirmed_at: string | null;
  consent_text_version: string | null;
  created_at: string;
}

const statusColors: Record<string, string> = {
  confirmed: 'status-success',
  pending: 'status-warning',
  unsubscribed: 'status-neutral',
  bounced: 'status-danger',
};

export default function AdminSubscribersPage() {
  const { notify, confirmAction } = useAdminFeedback();
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({ status: '', q: '', page: 1 });

  const loadSubscribers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: filters.page,
        per_page: 50,
      };
      if (filters.status) params.status = filters.status;
      if (filters.q.trim()) params.q = filters.q.trim();

      const response = await api.adminGetSubscribers(params);
      setSubscribers(response.data?.data || []);
      setPagination({
        current_page: response.data.current_page,
        last_page: response.data.last_page,
        total: response.data.total,
      });
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load subscribers.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, notify]);

  useEffect(() => {
    void loadSubscribers();
  }, [loadSubscribers]);

  const handleExport = async () => {
    setExporting(true);
    try {
      const response = await api.adminExportSubscribers(filters.status || undefined);
      const data = response.data as Subscriber[];
      if (!data.length) {
        notify('No subscribers match the current filter to export.', 'info');
        return;
      }

      const headers = ['email', 'status', 'confirmed_at', 'source', 'consent_text_version'];
      const rows = data.map((s) => [
        s.email,
        s.status || '',
        s.confirmed_at || '',
        s.source || '',
        s.consent_text_version || '',
      ]);
      const csv = [
        headers.join(','),
        ...rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `subscribers-${filters.status || 'all'}-${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      URL.revokeObjectURL(link.href);
      notify(`Exported ${data.length} subscriber(s).`, 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Export failed.'), 'error');
    } finally {
      setExporting(false);
    }
  };

  const handleDelete = async (sub: Subscriber) => {
    const ok = await confirmAction({
      title: 'Remove subscriber',
      message: `Remove ${sub.email} from your subscriber list?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;

    try {
      await api.adminDeleteSubscriber(sub.id);
      setSubscribers((prev) => prev.filter((item) => item.id !== sub.id));
      notify('Subscriber removed.', 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to remove subscriber.'), 'error');
    }
  };

  const formatDate = (date: string | null) => {
    if (!date) return '—';
    return new Date(date).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ink">Subscribers</h1>
          <p className="text-sm text-muted mt-1">
            Manage newsletter subscribers and export CSV lists.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void handleExport()}
          disabled={exporting}
          className="btn btn-secondary rounded-full"
        >
          <Download className="w-4 h-4" />
          <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
        </button>
      </div>

      {/* Filters */}
      <div className="card flex flex-wrap gap-3 p-4">
        <select
          value={filters.status}
          onChange={(e) => setFilters({ ...filters, status: e.target.value, page: 1 })}
          className="input w-auto"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending">Pending</option>
          <option value="unsubscribed">Unsubscribed</option>
          <option value="bounced">Bounced</option>
        </select>

        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder="Search email..."
            value={filters.q}
            onChange={(e) => setFilters({ ...filters, q: e.target.value, page: 1 })}
            className="input pl-10 w-full"
          />
        </div>
      </div>

      {/* Table */}
      <div className="card p-0 overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-sm text-muted">Loading subscribers...</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-hairline bg-manila">
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Email</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Status</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Source</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Confirmed</th>
                    <th className="px-4 py-3 text-left text-xs font-medium text-muted">Joined</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-muted">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-hairline">
                  {subscribers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center text-sm text-muted">
                        <Users className="w-6 h-6 mx-auto mb-2 opacity-50" />
                        No subscribers found.
                      </td>
                    </tr>
                  ) : (
                    subscribers.map((sub) => (
                      <tr key={sub.id} className="hover:bg-manila/60 transition-colors">
                        <td className="px-4 py-3.5 text-sm font-medium text-ink">{sub.email}</td>
                        <td className="px-4 py-3.5">
                          <span className={`status-pill ${statusColors[sub.status] || 'status-neutral'}`}>
                            {sub.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-muted">{sub.source || '—'}</td>
                        <td className="px-4 py-3.5 text-sm text-muted">{formatDate(sub.confirmed_at)}</td>
                        <td className="px-4 py-3.5 text-sm text-muted">{formatDate(sub.created_at)}</td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => void handleDelete(sub)}
                            className="btn btn-secondary text-xs py-1.5 px-3 text-red-600 dark:text-red-400 hover:bg-red-500/10"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {pagination && pagination.last_page > 1 && (
              <div className="px-4 py-4 border-t border-hairline flex items-center justify-between">
                <p className="text-xs text-muted">
                  Showing {(pagination.current_page - 1) * 50 + 1} to{' '}
                  {Math.min(pagination.current_page * 50, pagination.total)} of{' '}
                  {pagination.total} subscribers
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setFilters({ ...filters, page: pagination.current_page - 1 })}
                    disabled={pagination.current_page === 1}
                    className="btn btn-secondary text-xs py-1.5 px-3 rounded-full disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() => setFilters({ ...filters, page: pagination.current_page + 1 })}
                    disabled={pagination.current_page === pagination.last_page}
                    className="btn btn-secondary text-xs py-1.5 px-3 rounded-full disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
