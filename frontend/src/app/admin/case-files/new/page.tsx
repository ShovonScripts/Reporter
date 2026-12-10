'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, FolderOpen, Save } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import RichTextEditor from '@/components/admin/RichTextEditor';
import MediaPickerField from '@/components/admin/MediaPickerField';

export default function NewCaseFilePage() {
  const router = useRouter();
  const { notify } = useAdminFeedback();
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    title: '',
    slug: '',
    deck: '',
    status: 'draft' as 'draft' | 'published',
    case_status: 'ongoing' as 'ongoing' | 'complete',
    period_start: '',
    period_end: '',
    overview_html: '',
    methods_html: '',
    impact_html: '',
    featured_media_id: null as number | null,
    og_media_id: null as number | null,
    seo_title: '',
    seo_description: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('Title is required.', 'error');
      return;
    }
    if (form.period_start && form.period_end && form.period_end < form.period_start) {
      notify('Period end date must be on or after the start date.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        ...form,
        slug: form.slug.trim() || null,
        deck: form.deck.trim() || null,
        period_start: form.period_start || null,
        period_end: form.period_end || null,
        overview_html: form.overview_html || null,
        methods_html: form.methods_html || null,
        impact_html: form.impact_html || null,
        featured_media_id: form.featured_media_id,
        og_media_id: form.og_media_id,
        seo_title: form.seo_title.trim() || null,
        seo_description: form.seo_description.trim() || null,
      };

      const res = await api.adminCreateCaseFile(payload);
      notify('Case file created. You can now attach parts, timeline events, and documents.', 'success');
      router.push(`/admin/case-files/${res.data.id}`);
      router.refresh();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to create case file.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const seoTitleLen = form.seo_title.length;
  const seoDescLen = form.seo_description.length;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">New Case File</h1>
          <p className="text-sm text-muted mt-1">
            Create an investigative dossier to organize multi-part reporting, timelines, and source documents.
          </p>
        </div>
        <Link href="/admin/case-files" className="btn btn-secondary self-start sm:self-auto">
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Case Files</span>
        </Link>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Main Dossier Column */}
        <div className="lg:col-span-8 space-y-6">
          <section className="card p-6 space-y-4">
            <div>
              <label htmlFor="cf-title" className="label">
                Dossier Title *
              </label>
              <input
                id="cf-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="input text-lg font-serif"
                placeholder="e.g., Tonu Murder Investigation"
              />
            </div>

            <div>
              <label htmlFor="cf-slug" className="label">
                Slug (auto-generated if empty)
              </label>
              <input
                id="cf-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="input font-mono text-sm"
                placeholder="auto-generated-from-title"
              />
            </div>

            <div>
              <label htmlFor="cf-deck" className="label">
                Deck / Standfirst
              </label>
              <textarea
                id="cf-deck"
                value={form.deck}
                onChange={(e) => setForm((p) => ({ ...p, deck: e.target.value }))}
                className="input min-h-[100px] font-serif"
                placeholder="Concise standfirst explaining the scope of the investigation..."
              />
            </div>
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Overview</h2>
            <RichTextEditor
              value={form.overview_html}
              onChange={(html) => setForm((p) => ({ ...p, overview_html: html }))}
              placeholder="Write the dossier overview and key findings..."
            />
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Methods Note</h2>
            <RichTextEditor
              value={form.methods_html}
              onChange={(html) => setForm((p) => ({ ...p, methods_html: html }))}
              placeholder="Document sources, verification steps, and reporting methodology..."
            />
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Impact</h2>
            <RichTextEditor
              value={form.impact_html}
              onChange={(html) => setForm((p) => ({ ...p, impact_html: html }))}
              placeholder="Document public-interest outcomes, legal actions, or policy impact..."
            />
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Media &amp; Imagery</h2>
            <div className="grid gap-5 md:grid-cols-2">
              <MediaPickerField
                label="Featured Dossier Image"
                value={form.featured_media_id}
                onChange={(id) => setForm((p) => ({ ...p, featured_media_id: id }))}
              />
              <MediaPickerField
                label="Open Graph Image"
                value={form.og_media_id}
                onChange={(id) => setForm((p) => ({ ...p, og_media_id: id }))}
              />
            </div>
          </section>

          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-xl font-medium text-ink">Search &amp; SEO</h2>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cf-seo-title" className="label mb-0">
                  SEO Title
                </label>
                <span
                  className={`text-[11px] ${
                    seoTitleLen > 60 ? 'text-red-600' : 'text-muted'
                  }`}
                >
                  {seoTitleLen} / 60
                </span>
              </div>
              <input
                id="cf-seo-title"
                type="text"
                maxLength={255}
                value={form.seo_title}
                onChange={(e) => setForm((p) => ({ ...p, seo_title: e.target.value }))}
                className="input"
                placeholder="Override default title for search engines"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label htmlFor="cf-seo-desc" className="label mb-0">
                  SEO Description
                </label>
                <span
                  className={`text-[11px] ${
                    seoDescLen > 160 ? 'text-red-600' : 'text-muted'
                  }`}
                >
                  {seoDescLen} / 160
                </span>
              </div>
              <textarea
                id="cf-seo-desc"
                maxLength={500}
                value={form.seo_description}
                onChange={(e) => setForm((p) => ({ ...p, seo_description: e.target.value }))}
                className="input min-h-[80px]"
                placeholder="Meta description for search engines"
              />
            </div>
          </section>
        </div>

        {/* Sidebar Controls */}
        <aside className="lg:col-span-4 space-y-6 lg:sticky lg:top-24">
          <section className="card p-6 space-y-4">
            <h2 className="font-serif text-lg font-medium text-ink">Dossier Status</h2>

            <div>
              <label htmlFor="cf-status" className="label">
                Visibility
              </label>
              <select
                id="cf-status"
                value={form.status}
                onChange={(e) =>
                  setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))
                }
                className="input"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>

            <div>
              <label htmlFor="cf-case-status" className="label">
                Investigation Status
              </label>
              <select
                id="cf-case-status"
                value={form.case_status}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    case_status: e.target.value as 'ongoing' | 'complete',
                  }))
                }
                className="input"
              >
                <option value="ongoing">Ongoing Investigation</option>
                <option value="complete">Case Complete</option>
              </select>
            </div>

            <div>
              <label htmlFor="cf-start" className="label">
                Period Start
              </label>
              <input
                id="cf-start"
                type="date"
                value={form.period_start}
                onChange={(e) => setForm((p) => ({ ...p, period_start: e.target.value }))}
                className="input"
              />
            </div>

            <div>
              <label htmlFor="cf-end" className="label">
                Period End
              </label>
              <input
                id="cf-end"
                type="date"
                value={form.period_end}
                onChange={(e) => setForm((p) => ({ ...p, period_end: e.target.value }))}
                className="input"
              />
            </div>

            <div className="pt-3 border-t border-hairline flex flex-col gap-2">
              <button type="submit" disabled={saving} className="btn btn-primary w-full">
                <Save className="w-4 h-4" />
                <span>{saving ? 'Creating...' : 'Create Case File'}</span>
              </button>
              <Link href="/admin/case-files" className="btn btn-secondary w-full text-center">
                Cancel
              </Link>
            </div>
          </section>

          <section className="rounded-2xl bg-manila p-5 space-y-2 text-xs text-muted">
            <div className="flex items-center gap-2 font-medium text-ink">
              <FolderOpen className="w-4 h-4 text-accent" />
              <span>Next after creation</span>
            </div>
            <p className="leading-relaxed">
              Once created, you&apos;ll be taken to the dossier studio where you can link series
              articles, add timeline milestones, and attach source documents.
            </p>
          </section>
        </aside>
      </form>
    </div>
  );
}
