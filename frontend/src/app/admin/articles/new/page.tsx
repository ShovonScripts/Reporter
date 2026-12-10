'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import Link from 'next/link';
import { ArrowLeft, Save } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import RichTextEditor from '@/components/admin/RichTextEditor';
import MediaPickerField, { PickerMediaItem } from '@/components/admin/MediaPickerField';

const optionalId = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().int().positive().nullable()
);

const optionalPositiveInt = z.preprocess(
  (v) => (v === '' || v === null || v === undefined ? null : Number(v)),
  z.number().int().min(0).nullable()
);

const idList = z.preprocess(
  (v) => {
    if (v === '' || v === null || v === undefined) return [];
    const values = Array.isArray(v) ? v : [v];
    return values
      .map((item) => Number(item))
      .filter((n) => Number.isInteger(n) && n > 0);
  },
  z.array(z.number().int().positive())
);

const articleSchema = z
  .object({
    type: z.enum(['external', 'internal']).default('external'),
    title: z.string().min(1, 'Title is required').max(255),
    slug: z.string().max(255).optional(),
    summary: z.string().optional(),
    body_json: z.string().optional(),
    body_html: z.string().optional(),
    status: z.enum(['draft', 'scheduled', 'published', 'archived']).default('draft'),
    published_at: z.string().optional(),
    scheduled_for: z.string().optional(),
    publication_id: optionalId,
    original_url: z.string().url('Enter a valid URL').optional().or(z.literal('')),
    archived_url: z.string().url('Enter a valid URL').optional().or(z.literal('')),
    featured_media_id: optionalId,
    show_image: z.boolean().default(true),
    is_featured: z.boolean().default(false),
    featured_order: optionalPositiveInt,
    reading_minutes: optionalPositiveInt,
    seo_title: z.string().max(255).optional(),
    seo_description: z.string().max(500).optional(),
    og_media_id: optionalId,
    canonical_url: z.string().url('Enter a valid URL').optional().or(z.literal('')),
    category_ids: idList.default([]),
    tag_ids: idList.default([]),
    primary_category_id: optionalId,
  })
  .superRefine((data, ctx) => {
    if (data.type === 'external') {
      if (!data.publication_id) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Publication is required for external articles',
          path: ['publication_id'],
        });
      }
      if (!data.original_url) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Original URL is required for external articles',
          path: ['original_url'],
        });
      }
    }
  });

type ArticleForm = z.infer<typeof articleSchema>;

interface NamedOption {
  id: number;
  name: string;
}

export default function NewArticlePage() {
  const router = useRouter();
  const { notify } = useAdminFeedback();
  const [categories, setCategories] = useState<NamedOption[]>([]);
  const [tags, setTags] = useState<NamedOption[]>([]);
  const [publications, setPublications] = useState<NamedOption[]>([]);
  const [media, setMedia] = useState<PickerMediaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    control,
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<z.input<typeof articleSchema>, unknown, ArticleForm>({
    resolver: zodResolver(articleSchema),
    defaultValues: {
      type: 'external',
      status: 'draft',
      show_image: true,
      is_featured: false,
      category_ids: [],
      tag_ids: [],
    },
  });

  const type = watch('type');
  const status = watch('status');
  const selectedCategoryIds = (watch('category_ids') as number[] | undefined) ?? [];
  const selectedTagIds = (watch('tag_ids') as number[] | undefined) ?? [];
  const seoTitleLen = (watch('seo_title') || '').length;
  const seoDescLen = (watch('seo_description') || '').length;

  useEffect(() => {
    let active = true;
    Promise.all([
      api.adminGetCategories(),
      api.adminGetTags(),
      api.adminGetPublications(),
      api.adminGetMedia({ per_page: 40 }),
    ])
      .then(([catsRes, tagsRes, pubsRes, mediaRes]) => {
        if (!active) return;
        setCategories(catsRes.data.data || []);
        setTags(tagsRes.data.data || []);
        setPublications(pubsRes.data.data || []);
        setMedia((mediaRes.data.data || []) as PickerMediaItem[]);
      })
      .catch((error) => {
        if (active) notify(getApiErrorMessage(error, 'Failed to load reference data.'), 'error');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [notify]);

  const toggleId = (field: 'category_ids' | 'tag_ids', itemId: number, current: number[]) => {
    const next = current.includes(itemId)
      ? current.filter((v) => v !== itemId)
      : [...current, itemId];
    setValue(field, next, { shouldDirty: true });
  };

  const onSubmit = async (data: ArticleForm) => {
    setSaving(true);
    try {
      const payload = {
        ...data,
        publication_id: data.publication_id || null,
        featured_media_id: data.featured_media_id || null,
        og_media_id: data.og_media_id || null,
        original_url: data.original_url || null,
        archived_url: data.archived_url || null,
        canonical_url: data.canonical_url || null,
        category_ids: data.category_ids || [],
        tag_ids: data.tag_ids || [],
        primary_category_id: data.primary_category_id || null,
        scheduled_for: data.scheduled_for || null,
        published_at: data.published_at || null,
        featured_order: data.featured_order ?? null,
        reading_minutes: data.reading_minutes || null,
      };

      const response = await api.adminCreateArticle(payload);
      notify('Article created.', 'success');
      router.push(`/admin/articles/${response.data.id}`);
      router.refresh();
    } catch (error: unknown) {
      notify(getApiErrorMessage(error, 'Failed to create article'), 'error');
    } finally {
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

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">New Article</h1>
          <p className="text-sm text-muted mt-1">
            Create an external publication link or an original long-form dispatch.
          </p>
        </div>
        <Link href="/admin/articles" className="btn btn-secondary self-start sm:self-auto">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Articles</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Main Editorial Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="card p-6 space-y-4">
            <div>
              <label className="label">Title *</label>
              <input
                type="text"
                {...register('title')}
                className="input text-lg font-serif"
                placeholder="Enter article headline"
              />
              {errors.title && <p className="text-red-600 text-xs mt-1">{errors.title.message}</p>}
            </div>

            <div>
              <label className="label">Slug (auto-generated if empty)</label>
              <input
                type="text"
                {...register('slug')}
                className="input font-mono text-sm"
                placeholder="auto-generated-from-title"
              />
              {errors.slug && <p className="text-red-600 text-xs mt-1">{errors.slug.message}</p>}
            </div>

            <div>
              <label className="label">Summary / Standfirst</label>
              <textarea
                {...register('summary')}
                className="input min-h-[100px] font-serif"
                placeholder="A brief standfirst shown in archive cards and previews..."
              />
              {errors.summary && (
                <p className="text-red-600 text-xs mt-1">{errors.summary.message}</p>
              )}
            </div>
          </section>

          {type === 'external' && (
            <section className="card p-6 space-y-4 border-accent/40">
              <h2 className="font-serif text-xl font-medium text-ink">
                External Publication Details
              </h2>
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label className="label">
                    Publication <span className="text-red-500">*</span>
                  </label>
                  <select {...register('publication_id')} className="input">
                    <option value="">Select publication</option>
                    {publications.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  {errors.publication_id && (
                    <p className="text-red-600 text-xs mt-1">{errors.publication_id.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">
                    Original URL <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    {...register('original_url')}
                    className="input"
                    placeholder="https://www.thedailystar.net/..."
                  />
                  {errors.original_url && (
                    <p className="text-red-600 text-xs mt-1">{errors.original_url.message}</p>
                  )}
                </div>

                <div className="md:col-span-2">
                  <label className="label">Archived URL (optional)</label>
                  <input
                    type="url"
                    {...register('archived_url')}
                    className="input"
                    placeholder="https://web.archive.org/..."
                  />
                  {errors.archived_url && (
                    <p className="text-red-600 text-xs mt-1">{errors.archived_url.message}</p>
                  )}
                </div>
              </div>
            </section>
          )}

          {type === 'internal' && (
            <section className="card p-6 space-y-4">
              <h2 className="font-serif text-xl font-medium text-ink">Article Body</h2>
              <Controller
                name="body_html"
                control={control}
                render={({ field }) => (
                  <RichTextEditor
                    value={field.value ?? ''}
                    onChange={field.onChange}
                    placeholder="Write your article content..."
                  />
                )}
              />
              {errors.body_html && (
                <p className="text-red-600 text-xs">{errors.body_html.message}</p>
              )}
            </section>
          )}

          {/* Media */}
          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Media &amp; Imagery</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <Controller
                name="featured_media_id"
                control={control}
                render={({ field }) => (
                  <MediaPickerField
                    label="Featured Image"
                    value={typeof field.value === 'number' ? field.value : null}
                    onChange={field.onChange}
                    initialItems={media}
                  />
                )}
              />

              <Controller
                name="og_media_id"
                control={control}
                render={({ field }) => (
                  <MediaPickerField
                    label="Open Graph Image"
                    value={typeof field.value === 'number' ? field.value : null}
                    onChange={field.onChange}
                    initialItems={media}
                  />
                )}
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-ink pt-1 cursor-pointer">
              <input
                type="checkbox"
                {...register('show_image')}
                className="w-4 h-4 rounded border-hairline text-accent focus:ring-accent"
              />
              <span>Show featured image in listings and article header</span>
            </label>
          </section>

          {/* SEO */}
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
                  type="text"
                  {...register('seo_title')}
                  className="input"
                  placeholder="Override default title for search engines"
                  maxLength={255}
                />
              </div>

              <div>
                <label className="label">Canonical URL</label>
                <input
                  type="url"
                  {...register('canonical_url')}
                  className="input"
                  placeholder="https://..."
                />
                {errors.canonical_url && (
                  <p className="text-red-600 text-xs mt-1">{errors.canonical_url.message}</p>
                )}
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
                {...register('seo_description')}
                className="input min-h-[80px]"
                maxLength={500}
                placeholder="Meta description for search engines"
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
              <select {...register('type')} className="input">
                <option value="external">External Publication</option>
                <option value="internal">Original Article</option>
              </select>
            </div>

            <div>
              <label className="label">Status</label>
              <select {...register('status')} className="input">
                <option value="draft">Draft</option>
                <option value="scheduled">Scheduled</option>
                <option value="published">Published</option>
                <option value="archived">Archived</option>
              </select>
            </div>

            {status === 'scheduled' && (
              <div>
                <label className="label">Scheduled For</label>
                <input type="datetime-local" {...register('scheduled_for')} className="input" />
              </div>
            )}

            {status === 'published' && (
              <div>
                <label className="label">Published At</label>
                <input type="datetime-local" {...register('published_at')} className="input" />
              </div>
            )}

            <div>
              <label className="label">Reading Time (minutes)</label>
              <input
                type="number"
                {...register('reading_minutes')}
                className="input"
                min="1"
                placeholder="Auto-calculated if empty"
              />
            </div>

            <div className="pt-2 border-t border-hairline space-y-3">
              <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  {...register('is_featured')}
                  className="w-4 h-4 rounded border-hairline text-accent focus:ring-accent"
                />
                <span>Feature on homepage</span>
              </label>

              <div>
                <label className="label">Featured Order</label>
                <input
                  type="number"
                  {...register('featured_order')}
                  className="input"
                  min="0"
                  placeholder="0"
                />
              </div>
            </div>

            <div className="pt-3 border-t border-hairline flex flex-col gap-2">
              <button type="submit" disabled={saving} className="btn btn-primary w-full">
                <Save className="w-4 h-4" />
                <span>{saving ? 'Creating...' : 'Create Article'}</span>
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
                  const active = selectedCategoryIds.includes(c.id);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleId('category_ids', c.id, selectedCategoryIds)}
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

            {selectedCategoryIds.length > 0 && (
              <div>
                <label className="label">Primary Category</label>
                <select {...register('primary_category_id')} className="input">
                  <option value="">Auto (first selected)</option>
                  {categories
                    .filter((c) => selectedCategoryIds.includes(c.id))
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                </select>
              </div>
            )}

            <div>
              <label className="label">Tags</label>
              <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto pr-1">
                {tags.map((t) => {
                  const active = selectedTagIds.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleId('tag_ids', t.id, selectedTagIds)}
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
      </form>
    </div>
  );
}
