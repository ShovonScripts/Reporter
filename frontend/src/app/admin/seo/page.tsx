'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Globe,
  Pencil,
  Search,
  SearchCheck,
  Share2,
  Sparkles,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage, PaginationMeta } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import MediaPickerField, { PickerMediaItem } from '@/components/admin/MediaPickerField';

type SeoTab = 'global' | 'social' | 'audit';

interface GlobalSeoState {
  seo_site_title: string;
  seo_title_template: string;
  seo_default_description: string;
  seo_keywords: string;
  seo_og_image_id: number | null;
  seo_twitter_handle: string;
  seo_canonical_url: string;
  seo_robots_index: boolean;
  seo_robots_follow: boolean;
  seo_google_verification: string;
  seo_bing_verification: string;
  seo_schema_type: 'Person' | 'NewsMediaOrganization';
  seo_robots_txt_extra: string;
}

interface AuditSummary {
  total_items: number;
  average_score: number;
  optimized_count: number;
  missing_title_count: number;
  missing_description_count: number;
  missing_image_count: number;
}

interface AuditItem {
  id: number;
  type: 'article' | 'case_file';
  title: string;
  slug: string;
  status: string;
  fallback_description: string | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  og_media_id: number | null;
  og_image: PickerMediaItem | null;
  preview_image_url: string | null;
  has_image: boolean;
  score: number;
  issues: string[];
  public_path: string;
}

const defaultGlobalSeo: GlobalSeoState = {
  seo_site_title: '',
  seo_title_template: '%s | Emrul Hasan Bappi',
  seo_default_description: '',
  seo_keywords: '',
  seo_og_image_id: null,
  seo_twitter_handle: '',
  seo_canonical_url: '',
  seo_robots_index: true,
  seo_robots_follow: true,
  seo_google_verification: '',
  seo_bing_verification: '',
  seo_schema_type: 'Person',
  seo_robots_txt_extra: '',
};

export default function AdminSeoPage() {
  const { notify, confirmAction } = useAdminFeedback();
  const [activeTab, setActiveTab] = useState<SeoTab>('global');
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);

  const [seo, setSeo] = useState<GlobalSeoState>(defaultGlobalSeo);
  const [fallbackSiteName, setFallbackSiteName] = useState('Editorial Archive');
  const [fallbackDescription, setFallbackDescription] = useState(
    'Independent journalism archive and publishing platform.'
  );
  const [initialOgMedia, setInitialOgMedia] = useState<PickerMediaItem[]>([]);

  // Audit state
  const [auditLoading, setAuditLoading] = useState(false);
  const [summary, setSummary] = useState<AuditSummary | null>(null);
  const [auditItems, setAuditItems] = useState<AuditItem[]>([]);
  const [auditMeta, setAuditMeta] = useState<PaginationMeta | null>(null);
  const [auditType, setAuditType] = useState('all');
  const [auditFilter, setAuditFilter] = useState('all');
  const [auditSearch, setAuditSearch] = useState('');
  const [auditPage, setAuditPage] = useState(1);
  const [autoFilling, setAutoFilling] = useState(false);

  // Quick-edit modal state
  const [editingItem, setEditingItem] = useState<AuditItem | null>(null);
  const [itemForm, setItemForm] = useState({
    seo_title: '',
    seo_description: '',
    canonical_url: '',
    og_media_id: null as number | null,
  });
  const [savingItem, setSavingItem] = useState(false);

  useEffect(() => {
    let active = true;
    setLoadingSettings(true);
    api
      .adminGetSettings()
      .then((res) => {
        if (!active) return;
        const d = res.data || {};
        setFallbackSiteName(d.site_name || d.journalist_name || 'Editorial Archive');
        setFallbackDescription(
          d.site_description ||
            d.positioning_line ||
            'Independent journalism archive and publishing platform.'
        );
        const ogId = d.seo_og_image_id ? Number(d.seo_og_image_id) : null;
        setSeo({
          seo_site_title: d.seo_site_title || '',
          seo_title_template: d.seo_title_template || `%s | ${d.site_name || d.journalist_name || 'Archive'}`,
          seo_default_description: d.seo_default_description || '',
          seo_keywords: d.seo_keywords || '',
          seo_og_image_id: ogId,
          seo_twitter_handle: d.seo_twitter_handle || '',
          seo_canonical_url: d.seo_canonical_url || '',
          seo_robots_index: d.seo_robots_index === undefined ? true : Boolean(d.seo_robots_index),
          seo_robots_follow: d.seo_robots_follow === undefined ? true : Boolean(d.seo_robots_follow),
          seo_google_verification: d.seo_google_verification || '',
          seo_bing_verification: d.seo_bing_verification || '',
          seo_schema_type:
            d.seo_schema_type === 'NewsMediaOrganization' ? 'NewsMediaOrganization' : 'Person',
          seo_robots_txt_extra: d.seo_robots_txt_extra || '',
        });
        if (ogId) {
          api
            .adminGetMediaItem(ogId)
            .then((mediaRes) => {
              if (active && mediaRes.data) {
                setInitialOgMedia([mediaRes.data as PickerMediaItem]);
              }
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) notify(getApiErrorMessage(err, 'Failed to load SEO settings.'), 'error');
      })
      .finally(() => {
        if (active) setLoadingSettings(false);
      });

    return () => {
      active = false;
    };
  }, [notify]);

  const loadAudit = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await api.adminGetSeoAudit({
        type: auditType,
        filter: auditFilter,
        q: auditSearch || undefined,
        page: auditPage,
        per_page: 20,
      });
      setSummary(res.data.summary);
      setAuditItems(res.data.data || []);
      setAuditMeta(res.data.meta || null);
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to load SEO audit.'), 'error');
    } finally {
      setAuditLoading(false);
    }
  }, [auditType, auditFilter, auditSearch, auditPage, notify]);

  useEffect(() => {
    if (activeTab === 'audit') {
      void loadAudit();
    }
  }, [activeTab, loadAudit]);

  const handleSaveGlobal = async (event: FormEvent) => {
    event.preventDefault();
    setSavingSettings(true);
    try {
      await api.adminUpdateSettings({
        seo_site_title: seo.seo_site_title.trim() || null,
        seo_title_template: seo.seo_title_template.trim() || null,
        seo_default_description: seo.seo_default_description.trim() || null,
        seo_keywords: seo.seo_keywords.trim() || null,
        seo_og_image_id: seo.seo_og_image_id,
        seo_twitter_handle: seo.seo_twitter_handle.trim() || null,
        seo_canonical_url: seo.seo_canonical_url.trim() || null,
        seo_robots_index: seo.seo_robots_index,
        seo_robots_follow: seo.seo_robots_follow,
        seo_google_verification: seo.seo_google_verification.trim() || null,
        seo_bing_verification: seo.seo_bing_verification.trim() || null,
        seo_schema_type: seo.seo_schema_type,
        seo_robots_txt_extra: seo.seo_robots_txt_extra.trim() || null,
      });
      notify('SEO settings saved.', 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to save SEO settings.'), 'error');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleAutoFill = async () => {
    const confirmed = await confirmAction({
      title: 'Auto-fill missing SEO metadata?',
      message:
        'This will populate empty SEO titles and meta descriptions on articles and case files using their existing headlines and summaries. Existing custom SEO fields will not be overwritten.',
      confirmLabel: 'Auto-fill now',
    });
    if (!confirmed) return;

    setAutoFilling(true);
    try {
      const res = await api.adminAutoFillSeo();
      notify(res.data?.message || 'SEO metadata auto-filled.', 'success');
      await loadAudit();
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to auto-fill SEO metadata.'), 'error');
    } finally {
      setAutoFilling(false);
    }
  };

  const openQuickEdit = (item: AuditItem) => {
    setEditingItem(item);
    setItemForm({
      seo_title: item.seo_title || '',
      seo_description: item.seo_description || '',
      canonical_url: item.canonical_url || '',
      og_media_id: item.og_media_id,
    });
  };

  const handleSaveItem = async (event: FormEvent) => {
    event.preventDefault();
    if (!editingItem) return;
    setSavingItem(true);
    try {
      const res = await api.adminUpdateSeoItem(editingItem.type, editingItem.id, {
        seo_title: itemForm.seo_title.trim() || null,
        seo_description: itemForm.seo_description.trim() || null,
        canonical_url:
          editingItem.type === 'article' ? itemForm.canonical_url.trim() || null : undefined,
        og_media_id: itemForm.og_media_id,
      });
      const updated = res.data as AuditItem;
      setAuditItems((prev) =>
        prev.map((row) =>
          row.id === updated.id && row.type === updated.type ? updated : row
        )
      );
      setEditingItem(null);
      notify('Item SEO updated.', 'success');
    } catch (err) {
      notify(getApiErrorMessage(err, 'Failed to update item SEO.'), 'error');
    } finally {
      setSavingItem(false);
    }
  };

  const previewTitle = seo.seo_site_title.trim() || fallbackSiteName;
  const previewDescription = seo.seo_default_description.trim() || fallbackDescription;
  const previewDomain = (seo.seo_canonical_url.trim() || 'https://yourdomain.com').replace(
    /\/+$/,
    ''
  );
  const descLen = seo.seo_default_description.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">SEO Manager</h1>
          <p className="text-sm text-muted mt-1">
            Control search engine indexing, OpenGraph previews, structured data, and content SEO health.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <a
            href="/sitemap.xml"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-hairline bg-white text-ink hover:border-accent hover:text-accent transition-colors"
          >
            <span>sitemap.xml</span>
            <ExternalLink className="w-3 h-3" />
          </a>
          <a
            href="/robots.txt"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-hairline bg-white text-ink hover:border-accent hover:text-accent transition-colors"
          >
            <span>robots.txt</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* Tabs */}
      <div className="card p-2">
        <div className="flex flex-wrap gap-2" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'global'}
            onClick={() => setActiveTab('global')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-colors ${
              activeTab === 'global'
                ? 'bg-ink text-paper'
                : 'text-muted hover:bg-manila hover:text-ink'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Global SEO &amp; Indexing</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'social'}
            onClick={() => setActiveTab('social')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-colors ${
              activeTab === 'social'
                ? 'bg-ink text-paper'
                : 'text-muted hover:bg-manila hover:text-ink'
            }`}
          >
            <Share2 className="w-4 h-4" />
            <span>Social &amp; Schema</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'audit'}
            onClick={() => setActiveTab('audit')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-full transition-colors ${
              activeTab === 'audit'
                ? 'bg-ink text-paper'
                : 'text-muted hover:bg-manila hover:text-ink'
            }`}
          >
            <SearchCheck className="w-4 h-4" />
            <span>Content Audit &amp; Quick Edit</span>
          </button>
        </div>
      </div>

      {loadingSettings && activeTab !== 'audit' ? (
        <div className="h-80 rounded-2xl skeleton-shimmer" />
      ) : activeTab === 'global' ? (
        <form onSubmit={handleSaveGlobal} className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5 rounded-2xl border border-hairline bg-white p-6">
            <h2 className="font-serif text-xl font-medium text-ink">Search Metadata</h2>

            <div>
              <label className="block text-xs font-medium text-muted mb-1">
                Default Site Title
              </label>
              <input
                type="text"
                value={seo.seo_site_title}
                onChange={(e) => setSeo((p) => ({ ...p, seo_site_title: e.target.value }))}
                placeholder={fallbackSiteName}
                className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1">
                Title Template (use %s for page title)
              </label>
              <input
                type="text"
                value={seo.seo_title_template}
                onChange={(e) => setSeo((p) => ({ ...p, seo_title_template: e.target.value }))}
                placeholder="%s | Emrul Hasan Bappi"
                className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-medium text-muted">
                  Default Meta Description
                </label>
                <span
                  className={`text-[11px] font-medium ${
                    descLen > 160 ? 'text-red-600' : descLen >= 70 ? 'text-emerald-600' : 'text-muted'
                  }`}
                >
                  {descLen} / 160 chars
                </span>
              </div>
              <textarea
                rows={3}
                value={seo.seo_default_description}
                onChange={(e) =>
                  setSeo((p) => ({ ...p, seo_default_description: e.target.value }))
                }
                placeholder={fallbackDescription}
                className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1">
                Keywords (comma-separated)
              </label>
              <input
                type="text"
                value={seo.seo_keywords}
                onChange={(e) => setSeo((p) => ({ ...p, seo_keywords: e.target.value }))}
                placeholder="investigative journalism, human rights, crime, justice, Bangladesh"
                className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-muted mb-1">
                Canonical Base URL (production domain)
              </label>
              <input
                type="url"
                value={seo.seo_canonical_url}
                onChange={(e) => setSeo((p) => ({ ...p, seo_canonical_url: e.target.value }))}
                placeholder="https://emrulbappi.com"
                className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              />
            </div>

            <div className="pt-2 border-t border-hairline space-y-4">
              <h3 className="font-serif text-lg font-medium text-ink">Crawling &amp; Robots</h3>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">Allow Search Engine Indexing</p>
                  <p className="text-xs text-muted">
                    Outputs index/noindex meta tag and updates robots.txt.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={seo.seo_robots_index}
                  onClick={() =>
                    setSeo((p) => ({ ...p, seo_robots_index: !p.seo_robots_index }))
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    seo.seo_robots_index ? 'bg-accent' : 'bg-hairline'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                      seo.seo_robots_index ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">Allow Link Following</p>
                  <p className="text-xs text-muted">
                    Controls follow/nofollow directive for search crawlers.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={seo.seo_robots_follow}
                  onClick={() =>
                    setSeo((p) => ({ ...p, seo_robots_follow: !p.seo_robots_follow }))
                  }
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors ${
                    seo.seo_robots_follow ? 'bg-accent' : 'bg-hairline'
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition ${
                      seo.seo_robots_follow ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Extra robots.txt Disallow Rules (one per line, e.g. Disallow: /private/)
                </label>
                <textarea
                  rows={3}
                  value={seo.seo_robots_txt_extra}
                  onChange={(e) =>
                    setSeo((p) => ({ ...p, seo_robots_txt_extra: e.target.value }))
                  }
                  placeholder="Disallow: /drafts/"
                  className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-xs font-mono text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
              >
                {savingSettings ? 'Saving...' : 'Save SEO Settings'}
              </button>
            </div>
          </div>

          {/* Live Google SERP Preview */}
          <div className="lg:col-span-5 space-y-5">
            <div className="rounded-2xl border border-hairline bg-white p-6 space-y-4 sticky top-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-medium text-ink">
                  Live Google Search Preview
                </h2>
                <span
                  className={`status-pill ${
                    seo.seo_robots_index ? 'status-success' : 'status-neutral'
                  }`}
                >
                  {seo.seo_robots_index ? 'Indexable' : 'Noindex'}
                </span>
              </div>

              <div className="rounded-xl border border-hairline bg-paper p-4 space-y-1.5">
                <p className="text-xs text-muted truncate">{previewDomain}</p>
                <p className="text-lg font-medium text-blue-700 dark:text-blue-400 leading-snug line-clamp-1">
                  {previewTitle}
                </p>
                <p className="text-xs text-muted leading-relaxed line-clamp-3">
                  {previewDescription}
                </p>
              </div>

              <p className="text-xs text-muted leading-relaxed">
                Search engines dynamically discover all published articles, case files, and enabled
                pages via <code className="text-ink">/sitemap.xml</code>.
              </p>
            </div>
          </div>
        </form>
      ) : activeTab === 'social' ? (
        <form onSubmit={handleSaveGlobal} className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-5 rounded-2xl border border-hairline bg-white p-6">
            <h2 className="font-serif text-xl font-medium text-ink">
              OpenGraph, Schema &amp; Webmaster Verification
            </h2>

            <MediaPickerField
              label="Default Social Share Image (OG / Twitter 1200x630)"
              value={seo.seo_og_image_id}
              onChange={(id) => setSeo((p) => ({ ...p, seo_og_image_id: id }))}
              initialItems={initialOgMedia}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Twitter / X Handle
                </label>
                <input
                  type="text"
                  value={seo.seo_twitter_handle}
                  onChange={(e) => setSeo((p) => ({ ...p, seo_twitter_handle: e.target.value }))}
                  placeholder="@emrulbappi"
                  className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Schema.org JSON-LD Type
                </label>
                <select
                  value={seo.seo_schema_type}
                  onChange={(e) =>
                    setSeo((p) => ({
                      ...p,
                      seo_schema_type:
                        e.target.value === 'NewsMediaOrganization'
                          ? 'NewsMediaOrganization'
                          : 'Person',
                    }))
                  }
                  className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                >
                  <option value="Person">Person (Journalist Portfolio)</option>
                  <option value="NewsMediaOrganization">NewsMediaOrganization (Publication)</option>
                </select>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 pt-2 border-t border-hairline">
              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Google Search Console Verification Code
                </label>
                <input
                  type="text"
                  value={seo.seo_google_verification}
                  onChange={(e) =>
                    setSeo((p) => ({ ...p, seo_google_verification: e.target.value }))
                  }
                  placeholder="google-site-verification token"
                  className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Bing Webmaster Verification Code
                </label>
                <input
                  type="text"
                  value={seo.seo_bing_verification}
                  onChange={(e) =>
                    setSeo((p) => ({ ...p, seo_bing_verification: e.target.value }))
                  }
                  placeholder="msvalidate.01 token"
                  className="w-full rounded-xl border border-hairline bg-paper px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={savingSettings}
                className="px-6 py-2.5 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
              >
                {savingSettings ? 'Saving...' : 'Save Social & Schema'}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-hairline bg-white p-6 space-y-4">
              <h2 className="font-serif text-lg font-medium text-ink">Social Card Preview</h2>
              <div className="rounded-xl border border-hairline overflow-hidden bg-paper">
                <div className="aspect-[1200/630] bg-manila flex items-center justify-center overflow-hidden">
                  {initialOgMedia[0]?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={initialOgMedia[0].url}
                      alt="Social share preview"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-xs text-muted">No default OG image selected</span>
                  )}
                </div>
                <div className="p-4 space-y-1">
                  <p className="text-[11px] uppercase tracking-wider text-muted">
                    {previewDomain.replace(/^https?:\/\//, '')}
                  </p>
                  <p className="font-medium text-sm text-ink line-clamp-1">{previewTitle}</p>
                  <p className="text-xs text-muted line-clamp-2">{previewDescription}</p>
                </div>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="space-y-6">
          {/* Audit Summary Cards */}
          {summary && (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-hairline bg-white p-5">
                <p className="text-xs font-medium text-muted">Overall SEO Score</p>
                <p className="font-serif text-3xl font-medium text-ink mt-1">
                  {summary.average_score}%
                </p>
                <p className="text-xs text-muted mt-1">
                  {summary.optimized_count} of {summary.total_items} items fully optimized
                </p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5">
                <p className="text-xs font-medium text-muted">Missing SEO Title</p>
                <p className="font-serif text-3xl font-medium text-ink mt-1">
                  {summary.missing_title_count}
                </p>
                <p className="text-xs text-muted mt-1">Items without custom title</p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5">
                <p className="text-xs font-medium text-muted">Missing Meta Description</p>
                <p className="font-serif text-3xl font-medium text-ink mt-1">
                  {summary.missing_description_count}
                </p>
                <p className="text-xs text-muted mt-1">Items without meta description</p>
              </div>
              <div className="rounded-2xl border border-hairline bg-white p-5">
                <p className="text-xs font-medium text-muted">Missing Social Image</p>
                <p className="font-serif text-3xl font-medium text-ink mt-1">
                  {summary.missing_image_count}
                </p>
                <p className="text-xs text-muted mt-1">No OG or featured image</p>
              </div>
            </div>
          )}

          {/* Toolbar */}
          <div className="rounded-2xl border border-hairline bg-white p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={auditSearch}
                  onChange={(e) => {
                    setAuditSearch(e.target.value);
                    setAuditPage(1);
                  }}
                  placeholder="Search headline or slug..."
                  className="pl-9 pr-3 py-1.5 rounded-full border border-hairline bg-paper text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <select
                value={auditType}
                onChange={(e) => {
                  setAuditType(e.target.value);
                  setAuditPage(1);
                }}
                className="px-3 py-1.5 rounded-full border border-hairline bg-paper text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="all">All Types</option>
                <option value="article">Articles</option>
                <option value="case_file">Case Files</option>
              </select>

              <select
                value={auditFilter}
                onChange={(e) => {
                  setAuditFilter(e.target.value);
                  setAuditPage(1);
                }}
                className="px-3 py-1.5 rounded-full border border-hairline bg-paper text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
              >
                <option value="all">All Statuses</option>
                <option value="needs_attention">Needs Attention</option>
                <option value="optimized">Fully Optimized</option>
              </select>
            </div>

            <button
              type="button"
              onClick={handleAutoFill}
              disabled={autoFilling}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50 self-start lg:self-auto"
            >
              <Sparkles className="w-4 h-4" />
              <span>{autoFilling ? 'Auto-filling...' : 'Auto-Fill Missing SEO'}</span>
            </button>
          </div>

          {/* Audit List */}
          {auditLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 5 }).map((_, idx) => (
                <div key={idx} className="h-20 rounded-2xl skeleton-shimmer" />
              ))}
            </div>
          ) : auditItems.length === 0 ? (
            <div className="rounded-2xl border border-hairline bg-white p-12 text-center space-y-2">
              <FileText className="w-8 h-8 text-muted mx-auto" />
              <p className="font-serif text-lg font-medium text-ink">No matching items</p>
              <p className="text-sm text-muted">Try adjusting your search or audit filters.</p>
            </div>
          ) : (
            <div className="rounded-2xl border border-hairline bg-white divide-y divide-hairline overflow-hidden">
              {auditItems.map((item) => (
                <div
                  key={`${item.type}-${item.id}`}
                  className="p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-manila/40 transition-colors"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="status-pill status-neutral">
                        {item.type === 'article' ? 'Article' : 'Case File'}
                      </span>
                      <span
                        className={`status-pill ${
                          item.score >= 90
                            ? 'status-success'
                            : item.score >= 60
                            ? 'status-warning'
                            : 'status-danger'
                        }`}
                      >
                        {item.score}%
                      </span>
                      <h3 className="font-medium text-sm text-ink truncate">{item.title}</h3>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
                      <span className="font-mono">{item.public_path}</span>
                      {item.issues.length === 0 ? (
                        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>All checks passed</span>
                        </span>
                      ) : (
                        item.issues.map((issue) => (
                          <span
                            key={issue}
                            className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400"
                          >
                            <AlertTriangle className="w-3 h-3" />
                            <span>{issue}</span>
                          </span>
                        ))
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openQuickEdit(item)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-hairline bg-paper text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors shrink-0 self-start md:self-auto"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    <span>Quick Edit SEO</span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Pagination */}
          {auditMeta && auditMeta.last_page > 1 && (
            <div className="flex items-center justify-between text-xs text-muted">
              <span>
                Page {auditMeta.current_page} of {auditMeta.last_page} ({auditMeta.total} items)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={auditMeta.current_page <= 1}
                  onClick={() => setAuditPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 rounded-full border border-hairline bg-white text-ink disabled:opacity-40 hover:bg-manila/60"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={auditMeta.current_page >= auditMeta.last_page}
                  onClick={() => setAuditPage((p) => p + 1)}
                  className="px-3 py-1.5 rounded-full border border-hairline bg-white text-ink disabled:opacity-40 hover:bg-manila/60"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Edit Item SEO Modal */}
      <Dialog
        open={editingItem !== null}
        onClose={() => setEditingItem(null)}
        className="relative z-50"
      >
        <DialogBackdrop className="fixed inset-0 bg-obsidian/70 backdrop-blur-sm" />
        <div className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto">
          <DialogPanel className="w-full max-w-2xl rounded-2xl border border-hairline bg-paper text-ink shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
              <DialogTitle className="font-serif text-xl font-medium text-ink truncate pr-4">
                Quick Edit SEO
              </DialogTitle>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1.5 rounded-full text-muted hover:text-ink hover:bg-manila/60 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {editingItem && (
              <form onSubmit={handleSaveItem} className="p-6 space-y-4">
                <div className="rounded-xl border border-hairline bg-white p-4 space-y-1">
                  <p className="text-[11px] text-muted truncate">
                    {previewDomain}
                    {editingItem.public_path}
                  </p>
                  <p className="text-base font-medium text-blue-700 dark:text-blue-400 line-clamp-1">
                    {itemForm.seo_title.trim() || editingItem.title}
                  </p>
                  <p className="text-xs text-muted line-clamp-2">
                    {itemForm.seo_description.trim() ||
                      editingItem.fallback_description ||
                      previewDescription}
                  </p>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-muted">SEO Title</label>
                    <span
                      className={`text-[11px] ${
                        itemForm.seo_title.length > 60 ? 'text-red-600' : 'text-muted'
                      }`}
                    >
                      {itemForm.seo_title.length} / 60
                    </span>
                  </div>
                  <input
                    type="text"
                    value={itemForm.seo_title}
                    onChange={(e) =>
                      setItemForm((p) => ({ ...p, seo_title: e.target.value }))
                    }
                    placeholder={editingItem.title}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-medium text-muted">
                      Meta Description
                    </label>
                    <span
                      className={`text-[11px] ${
                        itemForm.seo_description.length > 160 ? 'text-red-600' : 'text-muted'
                      }`}
                    >
                      {itemForm.seo_description.length} / 160
                    </span>
                  </div>
                  <textarea
                    rows={3}
                    value={itemForm.seo_description}
                    onChange={(e) =>
                      setItemForm((p) => ({ ...p, seo_description: e.target.value }))
                    }
                    placeholder={editingItem.fallback_description || 'Meta description...'}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                {editingItem.type === 'article' && (
                  <div>
                    <label className="block text-xs font-medium text-muted mb-1">
                      Canonical URL (optional)
                    </label>
                    <input
                      type="url"
                      value={itemForm.canonical_url}
                      onChange={(e) =>
                        setItemForm((p) => ({ ...p, canonical_url: e.target.value }))
                      }
                      placeholder="https://www.thedailystar.net/..."
                      className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                    />
                  </div>
                )}

                <MediaPickerField
                  label="Custom Social Share Image (OG Image)"
                  value={itemForm.og_media_id}
                  onChange={(id) => setItemForm((p) => ({ ...p, og_media_id: id }))}
                  initialItems={editingItem.og_image ? [editingItem.og_image] : []}
                />

                <div className="pt-4 border-t border-hairline flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingItem(null)}
                    className="px-4 py-2 rounded-full border border-hairline text-sm font-medium text-ink hover:bg-manila/60 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingItem}
                    className="px-5 py-2 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    {savingItem ? 'Saving...' : 'Save Item SEO'}
                  </button>
                </div>
              </form>
            )}
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
