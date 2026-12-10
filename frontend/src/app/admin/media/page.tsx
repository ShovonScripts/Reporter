'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import {
  CheckCircle2,
  Copy,
  FileText,
  Lock,
  Maximize2,
  Pencil,
  Search,
  ShieldAlert,
  Trash2,
  Unlock,
  Upload,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage, PaginationMeta } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';

interface MediaItem {
  id: number;
  path: string;
  mime: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  credit: string | null;
  caption: string | null;
  rights_confirmed: boolean;
  rights_note: string | null;
  created_at: string;
  url: string;
}

const RESIZE_PRESETS: { label: string; width: number; height?: number; mode: 'fit' | 'cover' }[] = [
  { label: 'Hero 16:9 (1600×900)', width: 1600, height: 900, mode: 'cover' },
  { label: 'Social OG (1200×630)', width: 1200, height: 630, mode: 'cover' },
  { label: 'Square (800×800)', width: 800, height: 800, mode: 'cover' },
  { label: 'Article Width (800w)', width: 800, mode: 'fit' },
  { label: 'Thumbnail (400w)', width: 400, mode: 'fit' },
];

export default function AdminMediaPage() {
  const { notify, confirmAction } = useAdminFeedback();
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [filters, setFilters] = useState({ q: '', page: 1 });
  const [showUpload, setShowUpload] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Resize modal state
  const [resizeTarget, setResizeTarget] = useState<MediaItem | null>(null);
  const [resizeWidth, setResizeWidth] = useState('');
  const [resizeHeight, setResizeHeight] = useState('');
  const [resizeMode, setResizeMode] = useState<'fit' | 'cover' | 'stretch'>('fit');
  const [lockAspect, setLockAspect] = useState(true);
  const [resizing, setResizing] = useState(false);

  // Edit metadata modal state
  const [editTarget, setEditTarget] = useState<MediaItem | null>(null);
  const [editForm, setEditForm] = useState({
    alt_text: '',
    credit: '',
    caption: '',
    rights_confirmed: false,
    rights_note: '',
  });
  const [savingMeta, setSavingMeta] = useState(false);

  const loadMedia = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, unknown> = {
        page: filters.page,
        per_page: 24,
      };
      if (filters.q.trim()) {
        params.q = filters.q.trim();
      }

      const response = await api.adminGetMedia(params);
      setMedia(response.data.data);
      setPagination({
        current_page: response.data.current_page,
        last_page: response.data.last_page,
        total: response.data.total,
      });
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load media library.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [filters, notify]);

  useEffect(() => {
    void loadMedia();
  }, [loadMedia]);

  const uploadFiles = async (files: File[]) => {
    if (files.length === 0) return;
    setUploading(true);
    let successCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        setUploadProgress(`Uploading ${i + 1} of ${files.length}...`);
        await api.adminUploadMedia(files[i], { rights_confirmed: true });
        successCount++;
      }
      await loadMedia();
      notify(
        successCount === 1 ? 'File uploaded.' : `${successCount} files uploaded.`,
        'success'
      );
    } catch (error) {
      notify(getApiErrorMessage(error, 'Upload failed. Check file type and size (max 10MB).'), 'error');
    } finally {
      setUploading(false);
      setUploadProgress('');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    void uploadFiles(Array.from(files));
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (uploading) return;

    const files = Array.from(e.dataTransfer.files);
    if (files.length > 0) {
      void uploadFiles(files);
    }
  };

  const handleRightsToggle = async (item: MediaItem) => {
    try {
      await api.adminConfirmMediaRights(item.id, !item.rights_confirmed);
      await loadMedia();
      notify(
        !item.rights_confirmed ? 'Rights confirmed.' : 'Rights marked unconfirmed.',
        'success'
      );
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to update rights.'), 'error');
    }
  };

  const handleDelete = async (item: MediaItem) => {
    const ok = await confirmAction({
      title: 'Delete media file',
      message: `Permanently delete "${item.path.split('/').pop()}" and all resized variants?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;

    try {
      await api.adminDeleteMedia(item.id);
      setMedia((prev) => prev.filter((m) => m.id !== item.id));
      notify('Media file deleted.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to delete media file.'), 'error');
    }
  };

  const openResizeModal = (item: MediaItem) => {
    setResizeTarget(item);
    setResizeWidth(item.width ? String(item.width) : '');
    setResizeHeight(item.height ? String(item.height) : '');
    setResizeMode('fit');
    setLockAspect(true);
  };

  const handleWidthChange = (val: string) => {
    setResizeWidth(val);
    if (lockAspect && resizeTarget?.width && resizeTarget?.height) {
      const w = Number(val);
      if (w > 0) {
        const ratio = resizeTarget.height / resizeTarget.width;
        setResizeHeight(String(Math.max(32, Math.round(w * ratio))));
      }
    }
  };

  const handleHeightChange = (val: string) => {
    setResizeHeight(val);
    if (lockAspect && resizeTarget?.width && resizeTarget?.height) {
      const h = Number(val);
      if (h > 0) {
        const ratio = resizeTarget.width / resizeTarget.height;
        setResizeWidth(String(Math.max(32, Math.round(h * ratio))));
      }
    }
  };

  const handleResizeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resizeTarget) return;

    const w = resizeWidth ? Number(resizeWidth) : undefined;
    const h = resizeHeight ? Number(resizeHeight) : undefined;
    if (!w && !h) {
      notify('Enter a width or height.', 'error');
      return;
    }

    setResizing(true);
    try {
      const res = await api.adminResizeMedia(resizeTarget.id, {
        width: w,
        height: h,
        mode: resizeMode,
      });
      const updated = res.data as MediaItem;
      setMedia((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setResizeTarget(null);
      notify(`Image resized to ${updated.width}×${updated.height}.`, 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to resize image.'), 'error');
    } finally {
      setResizing(false);
    }
  };

  const openEditModal = (item: MediaItem) => {
    setEditTarget(item);
    setEditForm({
      alt_text: item.alt_text || '',
      credit: item.credit || '',
      caption: item.caption || '',
      rights_confirmed: item.rights_confirmed,
      rights_note: item.rights_note || '',
    });
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setSavingMeta(true);
    try {
      const res = await api.adminUpdateMedia(editTarget.id, editForm);
      const updated = res.data as MediaItem;
      setMedia((prev) => prev.map((m) => (m.id === updated.id ? updated : m)));
      setEditTarget(null);
      notify('Media details saved.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to save media details.'), 'error');
    } finally {
      setSavingMeta(false);
    }
  };

  const copyUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      notify('Image URL copied to clipboard.', 'success');
    } catch {
      notify('Could not copy URL.', 'error');
    }
  };

  const isRasterImage = (item: MediaItem) =>
    item.mime.startsWith('image/') && !item.mime.includes('svg');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-ink">Media library</h1>
          <p className="text-sm text-muted mt-1">
            Upload, resize, edit credits, and manage rights in one place.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowUpload((prev) => !prev)}
          className="btn btn-primary rounded-full"
        >
          <Upload className="w-4 h-4" />
          <span>{showUpload ? 'Hide upload' : 'Upload files'}</span>
        </button>
      </div>

      {/* Drag & Drop Upload Zone */}
      {showUpload && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-2xl border-2 border-dashed p-8 text-center transition-all ${
            isDragging
              ? 'border-accent bg-manila scale-[1.005]'
              : 'border-hairline bg-white hover:border-muted'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          <div className="mx-auto w-11 h-11 rounded-full bg-manila flex items-center justify-center mb-3">
            <Upload className="w-5 h-5 text-accent" />
          </div>
          <p className="text-base font-medium text-ink mb-1">
            {isDragging ? 'Drop files to upload' : 'Drag & drop files here, or browse'}
          </p>
          <p className="text-xs text-muted mb-5">
            JPG, PNG, WebP, AVIF, SVG, and PDF up to 10MB each. Responsive WebP variants generated automatically.
          </p>
          <div className="flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="btn btn-secondary rounded-full"
            >
              {uploading ? uploadProgress || 'Uploading...' : 'Choose files'}
            </button>
          </div>
        </div>
      )}

      {/* Search Bar */}
      <div className="relative">
        <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          placeholder="Search by filename, alt text, or credit..."
          value={filters.q}
          onChange={(e) => setFilters({ q: e.target.value, page: 1 })}
          className="input pl-10 rounded-xl bg-white"
        />
      </div>

      {/* Media Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="rounded-2xl border border-hairline bg-white p-3 animate-pulse">
              <div className="aspect-square rounded-xl bg-manila mb-3" />
              <div className="h-3 bg-manila rounded w-2/3" />
            </div>
          ))}
        </div>
      ) : media.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-white p-12 text-center text-sm text-muted">
          No media files found. Drop an image above to get started.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {media.map((item) => (
            <div
              key={item.id}
              className="group rounded-2xl border border-hairline bg-white overflow-hidden transition-all hover:shadow-md hover:border-muted/60 flex flex-col"
            >
              <div className="aspect-square relative overflow-hidden bg-manila">
                {item.mime.startsWith('image/') ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.url}
                    alt={item.alt_text || ''}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted">
                    <FileText className="w-8 h-8" />
                    <span className="font-mono text-xs uppercase">PDF</span>
                  </div>
                )}

                {!item.rights_confirmed && (
                  <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-[11px] font-medium inline-flex items-center gap-1">
                    <ShieldAlert className="w-3 h-3" />
                    Unconfirmed
                  </span>
                )}
              </div>

              <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                <div>
                  <p className="text-xs font-medium text-ink truncate" title={item.path}>
                    {item.path.split('/').pop()}
                  </p>
                  <p className="text-[11px] text-muted mt-0.5">
                    {item.width && item.height ? `${item.width} × ${item.height} px` : item.mime}
                  </p>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-hairline">
                  <div className="flex items-center gap-1">
                    {isRasterImage(item) && (
                      <button
                        type="button"
                        onClick={() => openResizeModal(item)}
                        className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila transition-colors cursor-pointer"
                        title="Resize image"
                        aria-label="Resize image"
                      >
                        <Maximize2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila transition-colors cursor-pointer"
                      title="Edit details"
                      aria-label="Edit details"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyUrl(item.url)}
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila transition-colors cursor-pointer"
                      title="Copy URL"
                      aria-label="Copy URL"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleRightsToggle(item)}
                      className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                        item.rights_confirmed
                          ? 'text-emerald-700 hover:bg-emerald-50'
                          : 'text-amber-700 hover:bg-amber-50'
                      }`}
                      title={item.rights_confirmed ? 'Rights confirmed (click to unconfirm)' : 'Confirm rights'}
                      aria-label="Toggle rights confirmation"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(item)}
                      className="p-1.5 rounded-lg text-muted hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer"
                      title="Delete file"
                      aria-label="Delete file"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {pagination && pagination.last_page > 1 && (
        <div className="flex items-center justify-between pt-4">
          <p className="text-xs text-muted">
            Page {pagination.current_page} of {pagination.last_page} ({pagination.total} files)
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

      {/* Resize Image Modal */}
      <Dialog
        open={resizeTarget !== null}
        onClose={() => !resizing && setResizeTarget(null)}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-lg rounded-2xl bg-paper border border-hairline shadow-2xl p-6 font-sans">
            <div className="flex items-center justify-between mb-4">
              <DialogTitle className="font-serif text-xl font-semibold text-ink">
                Resize image
              </DialogTitle>
              <button
                type="button"
                onClick={() => setResizeTarget(null)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {resizeTarget && (
              <form onSubmit={handleResizeSubmit} className="space-y-5">
                <div className="flex items-center gap-4 p-3 rounded-xl bg-manila/70">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={resizeTarget.url}
                    alt={resizeTarget.alt_text || ''}
                    className="w-16 h-16 rounded-lg object-cover border border-hairline flex-shrink-0"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink truncate">
                      {resizeTarget.path.split('/').pop()}
                    </p>
                    <p className="text-xs text-muted mt-0.5">
                      Current size: {resizeTarget.width ?? '?'} × {resizeTarget.height ?? '?'} px
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-xs font-medium text-muted mb-2">Quick presets</p>
                  <div className="flex flex-wrap gap-1.5">
                    {RESIZE_PRESETS.map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => {
                          setResizeWidth(String(preset.width));
                          if (preset.height) {
                            setResizeHeight(String(preset.height));
                            setLockAspect(false);
                          } else if (resizeTarget.width && resizeTarget.height) {
                            const ratio = resizeTarget.height / resizeTarget.width;
                            setResizeHeight(String(Math.round(preset.width * ratio)));
                            setLockAspect(true);
                          }
                          setResizeMode(preset.mode);
                        }}
                        className="px-2.5 py-1 rounded-full bg-white border border-hairline text-xs text-ink hover:border-ink transition-colors cursor-pointer"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-3">
                  <div>
                    <label className="label" htmlFor="resize-width">Width (px)</label>
                    <input
                      id="resize-width"
                      type="number"
                      min={32}
                      max={4000}
                      value={resizeWidth}
                      onChange={(e) => handleWidthChange(e.target.value)}
                      className="input"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => setLockAspect((prev) => !prev)}
                    className={`mb-1 p-2.5 rounded-xl border transition-colors cursor-pointer ${
                      lockAspect
                        ? 'bg-ink text-paper border-ink'
                        : 'bg-white text-muted border-hairline hover:text-ink'
                    }`}
                    title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                    aria-label="Toggle aspect ratio lock"
                  >
                    {lockAspect ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
                  </button>
                  <div>
                    <label className="label" htmlFor="resize-height">Height (px)</label>
                    <input
                      id="resize-height"
                      type="number"
                      min={32}
                      max={4000}
                      value={resizeHeight}
                      onChange={(e) => handleHeightChange(e.target.value)}
                      className="input"
                    />
                  </div>
                </div>

                <div>
                  <label className="label" htmlFor="resize-mode">Resize mode</label>
                  <select
                    id="resize-mode"
                    value={resizeMode}
                    onChange={(e) => setResizeMode(e.target.value as 'fit' | 'cover' | 'stretch')}
                    className="input"
                  >
                    <option value="fit">Fit (preserve aspect ratio)</option>
                    <option value="cover">Cover (crop to exact dimensions)</option>
                    <option value="stretch">Stretch (exact dimensions)</option>
                  </select>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setResizeTarget(null)}
                    disabled={resizing}
                    className="btn btn-secondary"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={resizing}
                    className="btn btn-primary"
                  >
                    {resizing ? 'Resizing...' : 'Apply resize'}
                  </button>
                </div>
              </form>
            )}
          </DialogPanel>
        </div>
      </Dialog>

      {/* Edit Metadata Modal */}
      <Dialog
        open={editTarget !== null}
        onClose={() => !savingMeta && setEditTarget(null)}
        className="relative z-50"
      >
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-lg rounded-2xl bg-paper border border-hairline shadow-2xl p-6 font-sans">
            <div className="flex items-center justify-between mb-4">
              <DialogTitle className="font-serif text-xl font-semibold text-ink">
                Edit media details
              </DialogTitle>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label className="label" htmlFor="media-alt">Alt text</label>
                <input
                  id="media-alt"
                  type="text"
                  value={editForm.alt_text}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, alt_text: e.target.value }))}
                  className="input"
                  placeholder="Describe the image for accessibility"
                />
              </div>
              <div>
                <label className="label" htmlFor="media-credit">Photo credit</label>
                <input
                  id="media-credit"
                  type="text"
                  value={editForm.credit}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, credit: e.target.value }))}
                  className="input"
                  placeholder="e.g., Photo by..."
                />
              </div>
              <div>
                <label className="label" htmlFor="media-caption">Caption</label>
                <textarea
                  id="media-caption"
                  value={editForm.caption}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, caption: e.target.value }))}
                  className="input min-h-[80px]"
                />
              </div>
              <label className="flex items-center gap-2.5 text-sm text-ink cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.rights_confirmed}
                  onChange={(e) =>
                    setEditForm((prev) => ({ ...prev, rights_confirmed: e.target.checked }))
                  }
                />
                <span>Rights confirmed for public display</span>
              </label>
              <div>
                <label className="label" htmlFor="media-rights-note">Rights note</label>
                <input
                  id="media-rights-note"
                  type="text"
                  value={editForm.rights_note}
                  onChange={(e) => setEditForm((prev) => ({ ...prev, rights_note: e.target.value }))}
                  className="input"
                  placeholder="License or permission reference"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  disabled={savingMeta}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingMeta}
                  className="btn btn-primary"
                >
                  {savingMeta ? 'Saving...' : 'Save details'}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
