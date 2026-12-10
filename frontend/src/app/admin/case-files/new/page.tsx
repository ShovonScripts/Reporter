'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import RichTextEditor from '@/components/admin/RichTextEditor';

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
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      notify('Title is required.', 'error');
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
      };

      const res = await api.adminCreateCaseFile(payload);
      notify('Case file created.', 'success');
      router.push(`/admin/case-files/${res.data.id}`);
      router.refresh();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to create case file.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/case-files"
            className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Case Files</span>
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-ink">New case file</h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className="card space-y-4">
          <div>
            <label htmlFor="cf-title" className="label">Title *</label>
            <input
              id="cf-title"
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              className="input"
              placeholder="e.g., Municipal Infrastructure Contracts"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="cf-slug" className="label">Slug (optional)</label>
              <input
                id="cf-slug"
                type="text"
                value={form.slug}
                onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                className="input font-mono text-sm"
                placeholder="auto-generated"
              />
            </div>
            <div>
              <label htmlFor="cf-status" className="label">Visibility</label>
              <select
                id="cf-status"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as 'draft' | 'published' }))}
                className="input"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label htmlFor="cf-case-status" className="label">Investigation status</label>
              <select
                id="cf-case-status"
                value={form.case_status}
                onChange={(e) => setForm((p) => ({ ...p, case_status: e.target.value as 'ongoing' | 'complete' }))}
                className="input"
              >
                <option value="ongoing">Ongoing</option>
                <option value="complete">Complete</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="cf-start" className="label">Period start</label>
              <input
                id="cf-start"
                type="date"
                value={form.period_start}
                onChange={(e) => setForm((p) => ({ ...p, period_start: e.target.value }))}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="cf-end" className="label">Period end</label>
              <input
                id="cf-end"
                type="date"
                value={form.period_end}
                onChange={(e) => setForm((p) => ({ ...p, period_end: e.target.value }))}
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="cf-deck" className="label">Deck / summary</label>
            <textarea
              id="cf-deck"
              value={form.deck}
              onChange={(e) => setForm((p) => ({ ...p, deck: e.target.value }))}
              className="input min-h-[80px]"
              placeholder="Concise standfirst explaining the investigation..."
            />
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Overview</h2>
          <RichTextEditor
            value={form.overview_html}
            onChange={(html) => setForm((p) => ({ ...p, overview_html: html }))}
            placeholder="Write the dossier overview..."
          />
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Methods note</h2>
          <RichTextEditor
            value={form.methods_html}
            onChange={(html) => setForm((p) => ({ ...p, methods_html: html }))}
            placeholder="Document sources and methodology..."
          />
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Impact</h2>
          <RichTextEditor
            value={form.impact_html}
            onChange={(html) => setForm((p) => ({ ...p, impact_html: html }))}
            placeholder="Document outcomes and impact..."
          />
        </section>

        <div className="flex justify-end gap-3">
          <Link href="/admin/case-files" className="btn btn-secondary">
            Cancel
          </Link>
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Creating...' : 'Create case file'}
          </button>
        </div>
      </form>
    </div>
  );
}
