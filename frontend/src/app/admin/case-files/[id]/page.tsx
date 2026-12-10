'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Plus, Trash2 } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import RichTextEditor from '@/components/admin/RichTextEditor';

interface PartItem {
  id: number;
  position: number;
  note: string | null;
  article?: { id: number; title: string; slug: string } | null;
}

interface TimelineItem {
  id: number;
  date: string;
  text: string;
  position: number;
}

interface DocumentItem {
  id: number;
  title: string;
  type: string | null;
  url: string | null;
  is_public: boolean;
}

interface CaseFileRecord {
  id: number;
  title: string;
  slug: string;
  deck: string | null;
  status: 'draft' | 'published';
  case_status: string | null;
  period_start: string | null;
  period_end: string | null;
  overview_html: string | null;
  methods_html: string | null;
  impact_html: string | null;
  parts: PartItem[];
  timeline: TimelineItem[];
  all_documents?: DocumentItem[];
}

interface ArticleOption {
  id: number;
  title: string;
}

export default function EditCaseFilePage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { notify, confirmAction } = useAdminFeedback();
  const id = Number(params.id);

  const [caseFile, setCaseFile] = useState<CaseFileRecord | null>(null);
  const [articles, setArticles] = useState<ArticleOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Sub-resource inputs
  const [newPartArticleId, setNewPartArticleId] = useState('');
  const [newPartNote, setNewPartNote] = useState('');
  const [newTimelineDate, setNewTimelineDate] = useState('');
  const [newTimelineText, setNewTimelineText] = useState('');
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocUrl, setNewDocUrl] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [cfRes, articlesRes] = await Promise.all([
        api.adminGetCaseFile(id),
        api.adminGetArticles({ per_page: 100 }),
      ]);
      const data = cfRes.data as CaseFileRecord;
      setCaseFile({
        ...data,
        period_start: data.period_start ? data.period_start.slice(0, 10) : '',
        period_end: data.period_end ? data.period_end.slice(0, 10) : '',
      });
      setArticles(articlesRes.data?.data || []);
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load case file.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [id, notify]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!caseFile) return;

    setSaving(true);
    try {
      await api.adminUpdateCaseFile(id, {
        title: caseFile.title,
        slug: caseFile.slug,
        deck: caseFile.deck || null,
        status: caseFile.status,
        case_status: caseFile.case_status || 'ongoing',
        period_start: caseFile.period_start || null,
        period_end: caseFile.period_end || null,
        overview_html: caseFile.overview_html || null,
        methods_html: caseFile.methods_html || null,
        impact_html: caseFile.impact_html || null,
      });
      notify('Case file saved.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to save case file.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    const ok = await confirmAction({
      title: 'Delete case file',
      message: 'Delete this case file and all its parts, timeline events, and documents?',
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;

    try {
      await api.adminDeleteCaseFile(id);
      notify('Case file deleted.', 'success');
      router.push('/admin/case-files');
      router.refresh();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to delete case file.'), 'error');
    }
  };

  const handleAddPart = async () => {
    if (!newPartArticleId) {
      notify('Select an article to add.', 'error');
      return;
    }
    try {
      await api.adminAddCaseFilePart(id, {
        article_id: Number(newPartArticleId),
        note: newPartNote.trim() || null,
      });
      setNewPartArticleId('');
      setNewPartNote('');
      await loadData();
      notify('Part added.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to add part.'), 'error');
    }
  };

  const handleRemovePart = async (partId: number) => {
    try {
      await api.adminRemoveCaseFilePart(id, partId);
      await loadData();
      notify('Part removed.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to remove part.'), 'error');
    }
  };

  const handleAddTimeline = async () => {
    if (!newTimelineDate || !newTimelineText.trim()) {
      notify('Date and event text are required.', 'error');
      return;
    }
    try {
      await api.adminAddCaseFileTimeline(id, {
        date: newTimelineDate,
        text: newTimelineText.trim(),
      });
      setNewTimelineDate('');
      setNewTimelineText('');
      await loadData();
      notify('Timeline event added.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to add timeline event.'), 'error');
    }
  };

  const handleRemoveTimeline = async (eventId: number) => {
    try {
      await api.adminRemoveCaseFileTimeline(id, eventId);
      await loadData();
      notify('Timeline event removed.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to remove timeline event.'), 'error');
    }
  };

  const handleAddDocument = async () => {
    if (!newDocTitle.trim() || !newDocUrl.trim()) {
      notify('Document title and URL are required.', 'error');
      return;
    }
    try {
      await api.adminAddCaseFileDocument(id, {
        title: newDocTitle.trim(),
        url: newDocUrl.trim(),
        is_public: true,
      });
      setNewDocTitle('');
      setNewDocUrl('');
      await loadData();
      notify('Document added.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to add document.'), 'error');
    }
  };

  const handleRemoveDocument = async (docId: number) => {
    try {
      await api.adminRemoveCaseFileDocument(id, docId);
      await loadData();
      notify('Document removed.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to remove document.'), 'error');
    }
  };

  if (loading || !caseFile) {
    return <div className="p-8 text-center text-sm text-muted">Loading case file...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/case-files"
            className="text-sm text-muted hover:text-ink inline-flex items-center gap-1.5 mb-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Case Files</span>
          </Link>
          <h1 className="font-serif text-3xl font-semibold text-ink">{caseFile.title}</h1>
        </div>
        <div className="flex items-center gap-2">
          {caseFile.status === 'published' && (
            <a
              href={`/case-files/${caseFile.slug}`}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary"
            >
              View live ↗
            </a>
          )}
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="btn btn-secondary text-red-600 dark:text-red-400 hover:bg-red-500/10"
          >
            Delete
          </button>
        </div>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="card space-y-4">
          <div>
            <label htmlFor="edit-cf-title" className="label">Title</label>
            <input
              id="edit-cf-title"
              type="text"
              required
              value={caseFile.title}
              onChange={(e) => setCaseFile({ ...caseFile, title: e.target.value })}
              className="input"
            />
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="edit-cf-slug" className="label">Slug</label>
              <input
                id="edit-cf-slug"
                type="text"
                required
                value={caseFile.slug}
                onChange={(e) => setCaseFile({ ...caseFile, slug: e.target.value })}
                className="input font-mono text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-cf-status" className="label">Visibility</label>
              <select
                id="edit-cf-status"
                value={caseFile.status}
                onChange={(e) => setCaseFile({ ...caseFile, status: e.target.value as 'draft' | 'published' })}
                className="input"
              >
                <option value="draft">Draft</option>
                <option value="published">Published</option>
              </select>
            </div>
            <div>
              <label htmlFor="edit-cf-case-status" className="label">Investigation status</label>
              <select
                id="edit-cf-case-status"
                value={caseFile.case_status || 'ongoing'}
                onChange={(e) => setCaseFile({ ...caseFile, case_status: e.target.value })}
                className="input"
              >
                <option value="ongoing">Ongoing</option>
                <option value="complete">Complete</option>
              </select>
            </div>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="edit-cf-start" className="label">Period start</label>
              <input
                id="edit-cf-start"
                type="date"
                value={caseFile.period_start || ''}
                onChange={(e) => setCaseFile({ ...caseFile, period_start: e.target.value })}
                className="input"
              />
            </div>
            <div>
              <label htmlFor="edit-cf-end" className="label">Period end</label>
              <input
                id="edit-cf-end"
                type="date"
                value={caseFile.period_end || ''}
                onChange={(e) => setCaseFile({ ...caseFile, period_end: e.target.value })}
                className="input"
              />
            </div>
          </div>

          <div>
            <label htmlFor="edit-cf-deck" className="label">Deck / summary</label>
            <textarea
              id="edit-cf-deck"
              value={caseFile.deck || ''}
              onChange={(e) => setCaseFile({ ...caseFile, deck: e.target.value })}
              className="input min-h-[80px]"
            />
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Overview</h2>
          <RichTextEditor
            value={caseFile.overview_html || ''}
            onChange={(html) => setCaseFile({ ...caseFile, overview_html: html })}
          />
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Methods note</h2>
          <RichTextEditor
            value={caseFile.methods_html || ''}
            onChange={(html) => setCaseFile({ ...caseFile, methods_html: html })}
          />
        </section>

        <section className="card space-y-4">
          <h2 className="font-serif text-xl font-medium text-ink">Impact</h2>
          <RichTextEditor
            value={caseFile.impact_html || ''}
            onChange={(html) => setCaseFile({ ...caseFile, impact_html: html })}
          />
        </section>

        <div className="flex justify-end">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving ? 'Saving...' : 'Save case file'}
          </button>
        </div>
      </form>

      {/* Series Parts */}
      <section className="card space-y-4">
        <h2 className="font-serif text-xl font-medium text-ink">Series parts</h2>
        {caseFile.parts.length > 0 && (
          <ul className="divide-y divide-hairline">
            {caseFile.parts.map((part, idx) => (
              <li key={part.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">
                    {idx + 1}. {part.article?.title || 'Untitled article'}
                  </p>
                  {part.note && <p className="text-xs text-muted mt-0.5">{part.note}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemovePart(part.id)}
                  className="p-1.5 rounded-lg text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  aria-label="Remove part"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] pt-2">
          <select
            value={newPartArticleId}
            onChange={(e) => setNewPartArticleId(e.target.value)}
            className="input"
          >
            <option value="">Select article...</option>
            {articles.map((a) => (
              <option key={a.id} value={a.id}>{a.title}</option>
            ))}
          </select>
          <input
            type="text"
            value={newPartNote}
            onChange={(e) => setNewPartNote(e.target.value)}
            placeholder="Part note (optional)"
            className="input"
          />
          <button type="button" onClick={() => void handleAddPart()} className="btn btn-secondary">
            <Plus className="w-4 h-4" />
            <span>Add part</span>
          </button>
        </div>
      </section>

      {/* Timeline */}
      <section className="card space-y-4">
        <h2 className="font-serif text-xl font-medium text-ink">Timeline</h2>
        {caseFile.timeline.length > 0 && (
          <ul className="divide-y divide-hairline">
            {caseFile.timeline.map((ev) => (
              <li key={ev.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <span className="font-mono text-xs text-accent">{ev.date.slice(0, 10)}</span>
                  <p className="text-sm text-ink mt-0.5">{ev.text}</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveTimeline(ev.id)}
                  className="p-1.5 rounded-lg text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  aria-label="Remove timeline event"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 sm:grid-cols-[160px_1fr_auto] pt-2">
          <input
            type="date"
            value={newTimelineDate}
            onChange={(e) => setNewTimelineDate(e.target.value)}
            className="input"
          />
          <input
            type="text"
            value={newTimelineText}
            onChange={(e) => setNewTimelineText(e.target.value)}
            placeholder="Event description..."
            className="input"
          />
          <button type="button" onClick={() => void handleAddTimeline()} className="btn btn-secondary">
            <Plus className="w-4 h-4" />
            <span>Add event</span>
          </button>
        </div>
      </section>

      {/* Documents */}
      <section className="card space-y-4">
        <h2 className="font-serif text-xl font-medium text-ink">Documents &amp; sources</h2>
        {(caseFile.all_documents || []).length > 0 && (
          <ul className="divide-y divide-hairline">
            {(caseFile.all_documents || []).map((doc) => (
              <li key={doc.id} className="py-3 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">{doc.title}</p>
                  {doc.url && <p className="text-xs text-muted truncate max-w-md">{doc.url}</p>}
                </div>
                <button
                  type="button"
                  onClick={() => void handleRemoveDocument(doc.id)}
                  className="p-1.5 rounded-lg text-muted hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 cursor-pointer"
                  aria-label="Remove document"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] pt-2">
          <input
            type="text"
            value={newDocTitle}
            onChange={(e) => setNewDocTitle(e.target.value)}
            placeholder="Document title"
            className="input"
          />
          <input
            type="url"
            value={newDocUrl}
            onChange={(e) => setNewDocUrl(e.target.value)}
            placeholder="https://..."
            className="input"
          />
          <button type="button" onClick={() => void handleAddDocument()} className="btn btn-secondary">
            <Plus className="w-4 h-4" />
            <span>Add doc</span>
          </button>
        </div>
      </section>
    </div>
  );
}
