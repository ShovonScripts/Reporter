'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ExternalLink, Save, Send, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import RichTextEditor from '@/components/admin/RichTextEditor';
import MediaPickerField, { PickerMediaItem } from '@/components/admin/MediaPickerField';

interface ArticleRecord {
  id: number;
  type: 'external' | 'internal';
  title: string;
  slug: string;
  summary: string | null;
  body_html: string | null;
  status: 'draft' | 'scheduled' | 'published' | 'archived';
  published_at: string | null;
  scheduled_for: string | null;
  publication_id: number | null;
  original_url: string | null;
  archived_url: string | null;
  featured_media_id: number | null;
  og_media_id: number | null;
  featured_media?: PickerMediaItem | null;
  og_media?: PickerMediaItem | null;
  show_image: boolean;
  is_featured: boolean;
  featured_order: number | null;
  reading_minutes: number | null;
  seo_title: string | null;
  seo_description: string | null;
  canonical_url: string | null;
  categories: { id: number }[];
  tags: { id: number }[];
}

type EditableField = Exclude<
  keyof ArticleRecord,
  'id' | 'categories' | 'tags' | 'featured_media' | 'og_media'
>;

function toDatetimeLocal(value: string | null): string {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

const statusPillClass: Record<ArticleRecord['status'], string> = {
  published: 'status-success',
  scheduled: 'status-info',
  draft: 'status-warning',
  archived: 'status-neutral',
};

export default function EditArticlePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { notify, confirmAction } = useAdminFeedback();
  const id = Number(params.id);

  const [article, setArticle] = useState<ArticleRecord | null>(null);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [tags, setTags] = useState<{ id: number; name: string }[]>([]);
  const [publications, setPublications] = useState<{ id: number; name: string }[]>([]);
  const [categoryIds, setCategoryIds] = useState<number[]>([]);
  const [tagIds, setTagIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!Number.isInteger(id) || id <= 0) {
      router.push('/admin/articles');
      return;
    }

    let active = true;
    Promise.all([
      api.adminGetArticle(id),
      api.adminGetCategories(),
      api.adminGetTags(),
      api.adminGetPublications(),
    ])
      .then(([articleRes, catsRes, tagsRes, pubsRes]) => {
        if (!active) return;
        const data: ArticleRecord = articleRes.data;
        setArticle(data);
        setCategoryIds(data.categories?.map((c) => c.id) ?? []);
        setTagIds(data.tags?.map((t) => t.id) ?? []);
        setCategories(catsRes.data.data || []);
        setTags(tagsRes.data.data || []);
        setPublications(pubsRes.data.data || []);
      })
      .catch((error) => {
        if (active) notify(getApiErrorMessage(error, 'Failed to load article.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, router, notify]);

  const setField = <K extends EditableField>(key: K, value: ArticleRecord[K]) => {
    setArticle((prev) => (prev ? { ...prev, [key]: value } : prev));
  };

  const toggleTaxonomy = (
    setter: React.Dispatch<React.SetStateAction<number[]>>,
    itemId: number
  ) => {
    setter((prev) =>
      prev.includes(itemId) ? prev.filter((v) => v !== itemId) : [...prev, itemId]
    );
  };

  const handleSave = async () => {
    if (!article) return;
    if (!article.title.trim()) {
      notify('Title is required.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        type: article.type,
        title: article.title,
        slug: article.slug,
        summary: article.summary || null,
        body_html: article.body_html || null,
        status: article.status,
        published_at: article.published_at || null,
        scheduled_for: article.scheduled_for || null,
        publication_id: article.publication_id || null,
        original_url: article.original_url || null,
        archived_url: article.archived_url || null,
        featured_media_id: article.featured_media_id || null,
        og_media_id: article.og_media_id || null,
        show_image: article.show_image,
        is_featured: article.is_featured,
        featured_order: article.featured_order ?? null,
        reading_minutes: article.reading_minutes || null,
        seo_title: article.seo_title || null,
        seo_description: article.seo_description || null,
        canonical_url: article.canonical_url || null,
        category_ids: categoryIds,
        tag_ids: tagIds,
      };

      const response = await api.adminUpdateArticle(id, payload);
      setArticle(response.data);
      notify('Article saved.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to save article. Please check the form.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setSaving(true);
    try {
      const response = await api.adminPublishArticle(id);
      setArticle(response.data);
      notify('Article published.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to publish article.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const ok = await confirmAction({
      title: 'Delete article',
      message: 'Delete this article? This cannot be undone.',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    setSaving(true);
    try {
      await api.adminDeleteArticle(id);
      notify('Article deleted.', 'success');
      router.push('/admin/articles');
      router.refresh();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to delete article.'), 'error');
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="h-12 w-64 rounded-xl skeleton-shimmer" />
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 h-96 rounded-2xl skeleton-shimmer" />
          <div className="lg:col-span-4 h-96 rounded-2xl skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="max-w-xl mx-auto card p-10 text-center space-y-4">
        <h1 className="font-serif text-2xl font-medium text-ink">Article not found</h1>
        <p className="text-sm text-muted">
          The requested article could not be loaded or may have been deleted.
        </p>
        <Link href="/admin/articles" className="btn btn-secondary inline-flex">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Articles</span>
        </Link>
      </div>
    );
  }

  const seoTitleLen = (article.seo_title || '').length;
  const seoDescLen = (article.seo_description || '').length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-3xl font-medium text-ink">Edit Article</h1>
            <span className={`status-pill ${statusPillClass[article.status]}`}>
              {article.status}
            </span>
          </div>
          <p className="text-sm text-muted mt-1">
            Update content, metadata, taxonomy, and publishing state.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/admin/articles" className="btn btn-secondary">
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </Link>
          {article.status === 'published' && (
            <Link
              href={`/archive/${article.slug}`}
              target="_blank"
              className="btn btn-secondary"
            >
              <span>View live</span>
              <ExternalLink className="w-4 h-4" />
            </Link>
          )}
          {article.status !== 'published' && (
            <button onClick={handlePublish} disabled={saving} className="btn btn-accent">
              <Send className="w-4 h-4" />
              <span>Publish</span>
            </button>
          )}
          <button
            onClick={handleDelete}
            disabled={saving}
            className="btn btn-secondary text-red-600 dark:text-red-400 hover:bg-red-500/10"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Main Content Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="card p-6 space-y-4">
            <div>
              <label className="label">Title *</label>
              <input
                className="input text-lg font-serif"
                value={article.title}
                onChange={(e) => setField('title', e.target.value)}
              />
            </div>

            <div>
              <label className="label">Slug</label>
              <input
                className="input font-mono text-sm"
                value={article.slug}
                onChange={(e) => setField('slug', e.target.value)}
              />
            </div>

            <div>
              <label className="label">Summary / Standfirst</label>
              <textarea
                className="input min-h-[110px] font-serif"
                value={article.summary ?? ''}
                onChange={(e) => setField('summary', e.target.value)}
              />
            </div>
          </section>

          {article.type === 'external' && (
            <section className="card p-6 space-y-4 border-accent/40">
              <h2 className="font-serif text-xl font-medium text-ink">
                External Publication Details
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="label">Publication</label>
                  <select
                    className="input"
                    value={article.publication_id ?? ''}
                    onChange={(e) =>
                      setField('publication_id', e.target.value ? Number(e.target.value) : null)
                    }
                  >
                    <option value="">Select publication</option>
                    {publications.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Original URL</label>
                  <input
                    className="input"
                    type="url"
                    value={article.original_url ?? ''}
                    onChange={(e) => setField('original_url', e.target.value)}
                  />
                </div>
                <div className="md:col-span-2">
                  <label className="label">Archived URL</label>
                  <input
                    className="input"
                    type="url"
                    value={article.archived_url ?? ''}
                    onChange={(e) => setField('archived_url', e.target.value)}
                  />
                </div>
              </div>
            </section>
          )}

          {article.type === 'internal' && (
            <section className="card p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium text-ink">Article Body</h2>
              <RichTextEditor
                value={article.body_html ?? ''}
                onChange={(html) => setField('body_html', html)}
              />
            </section>
          )}

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Media &amp; Imagery</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <MediaPickerField
                label="Featured Image"
                value={article.featured_media_id}
                onChange={(mediaId) => setField('featured_media_id', mediaId)}
                initialItems={article.featured_media ? [article.featured_media] : []}
              />
              <MediaPickerField
                label="Open Graph Image"
                value={article.og_media_id}
                onChange={(mediaId) => setField('og_media_id', mediaId)}
                initialItems={article.og_media ? [article.og_media] : []}
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={article.show_image}
                onChange={(e) => setField('show_image', e.target.checked)}
                className="w-4 h-4 rounded border-hairline text-accent focus:ring-accent"
              />
              <span>Show featured image in listings and article header</span>
            </label>
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Search &amp; SEO</h2>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="label mb-0">SEO Title</label>
                  <span
                    className={`text-[11px] ${
                      seoTitleLen > 60 ? 'text-red-600' : 'text-muted'
                    }`}
                  >
                    {seoTitleLen} / 60
                  </span>
                </div>
                <input
                  className="input"
                  maxLength={255}
                  value={article.seo_title ?? ''}
                  onChange={(e) => setField('seo_title', e.target.value)}
                />
              </div>
              <div>
                <label className="label">Canonical URL</label>
                <input
                  className="input"
                  type="url"
                  value={article.canonical_url ?? ''}
                  onChange={(e) => setField('canonical_url', e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="label mb-0">SEO Description</label>
                <span
                  className={`text-[11px] ${
                    seoDescLen > 160 ? 'text-red-600' : 'text-muted'
                  }`}
                >
                  {seoDescLen} / 160
                </span>
              </div>
              <textarea
                className="input min-h-[80px]"
                maxLength={500}
                value={article.seo_description ?? ''}
                onChange={(e) => setField('seo_description', e.target.value)}
              />
            </div>
          </section>
        </div>

        {/* Sidebar Controls */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-lg font-medium text-ink">Publishing</h2>

            <div>
              <label className="label">Article Type</label>
              <select
                className="input"
                value={article.type}
                onChange={(e) => setField('type', e.target.value as ArticleRecord['type'])}
              >
                <option value="external">External Publication</option>
                <option value="internal">Original Article</option>
              </select>
            </div>

            <div>
              <label className="label">Status</label>
              <select
                className="input"
                value={article.status}
                onChange={(e) => setField('status', e.target.value as ArticleRecord['status'])}
              >
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            <div>
              <label className="label">Published At</label>
              <input
                type="datetime-local"
                className="input"
                value={toDatetimeLocal(article.published_at)}
                onChange={(e) =>
                  setField(
                    'published_at',
                    e.target.value ? new Date(e.target.value).toISOString() : null
                  )
                }
              />
            </div>

            {article.status === 'scheduled' && (
              <div>
                <label className="label">Scheduled For</label>
                <input
                  type="datetime-local"
                  className="input"
                  value={toDatetimeLocal(article.scheduled_for)}
                  onChange={(e) =>
                    setField(
                      'scheduled_for',
                      e.target.value ? new Date(e.target.value).toISOString() : null
                    )
                  }
                />
              </div>
            )}

            <div>
              <label className="label">Reading Time (minutes)</label>
              <input
                type="number"
                min="1"
                className="input"
                value={article.reading_minutes ?? ''}
                onChange={(e) =>
                  setField('reading_minutes', e.target.value ? Number(e.target.value) : null)
                }
              />
            </div>

            <div className="pt-2 border-t border-hairline space-y-3">
              <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={article.is_featured}
                  onChange={(e) => setField('is_featured', e.target.checked)}
                  className="w-4 h-4 rounded border-hairline text-accent focus:ring-accent"
                />
                <span>Feature on homepage</span>
              </label>

              <div>
                <label className="label">Featured Order</label>
                <input
                  type="number"
                  min="0"
                  className="input"
                  value={article.featured_order ?? ''}
                  onChange={(e) =>
                    setField('featured_order', e.target.value ? Number(e.target.value) : null)
                  }
                />
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex flex-col gap-2">
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="btn btn-primary w-full"
              >
                <Save className="w-4 h-4" />
                <span>{saving ? 'Saving...' : 'Save Changes'}</span>
              </button>
              <Link href="/admin/articles" className="btn btn-secondary w-full text-center">
                Cancel
              </Link>
            </div>
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-lg font-medium text-ink">Taxonomy</h2>

            <div>
              <label className="label">Categories</label>
              <div className="flex flex-wrap gap-2">
                {categories.map((c) => {
                  const active = categoryIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleTaxonomy(setCategoryIds, c.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-ink text-paper border-ink'
                          : 'bg-paper text-ink border-hairline hover:bg-manila'
                      }`}
                    >
                      {c.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="label">Tags</label>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                {tags.map((t) => {
                  const active = tagIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTaxonomy(setTagIds, t.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-accent text-white border-accent'
                          : 'bg-paper text-muted border-hairline hover:text-ink hover:bg-manila'
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
