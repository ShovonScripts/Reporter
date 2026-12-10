'use client';

import { FormEvent, useCallback, useEffect, useState } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Camera,
  Eye,
  EyeOff,
  MapPin,
  Pencil,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';
import MediaPickerField from '@/components/admin/MediaPickerField';

interface PhotographMedia {
  id: number;
  path: string;
  mime: string;
  width: number | null;
  height: number | null;
  alt_text: string | null;
  credit: string | null;
  rights_confirmed: boolean;
  url: string;
}

interface AdminPhotograph {
  id: number;
  media_id: number;
  title: string | null;
  caption: string | null;
  location: string | null;
  taken_at: string | null;
  is_published: boolean;
  position: number;
  media?: PhotographMedia;
}

interface PhotoFormState {
  media_id: number | null;
  title: string;
  caption: string;
  location: string;
  taken_at: string;
  is_published: boolean;
}

const emptyForm: PhotoFormState = {
  media_id: null,
  title: '',
  caption: '',
  location: '',
  taken_at: '',
  is_published: true,
};

export default function AdminPhotographyPage() {
  const { notify, confirmAction } = useAdminFeedback();
  const [photographs, setPhotographs] = useState<AdminPhotograph[]>([]);
  const [showPhotography, setShowPhotography] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [togglingVisibility, setTogglingVisibility] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingPhoto, setEditingPhoto] = useState<AdminPhotograph | null>(null);
  const [form, setForm] = useState<PhotoFormState>(emptyForm);
  const [saving, setSaving] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [photosRes, settingsRes] = await Promise.all([
        api.adminGetPhotographs(),
        api.adminGetSettings(),
      ]);
      const items = (photosRes.data?.data || []) as AdminPhotograph[];
      setPhotographs(items);
      const settingVal = settingsRes.data?.show_photography;
      setShowPhotography(settingVal === undefined ? true : Boolean(settingVal));
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load photography data.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [notify]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleToggleVisibility = async () => {
    const nextValue = !showPhotography;
    setTogglingVisibility(true);
    try {
      await api.adminUpdateSettings({ show_photography: nextValue });
      setShowPhotography(nextValue);
      notify(
        nextValue
          ? 'Photography page is now visible on the website.'
          : 'Photography page is now hidden from the website.',
        'success'
      );
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to update photography visibility.'), 'error');
    } finally {
      setTogglingVisibility(false);
    }
  };

  const openCreateModal = () => {
    setEditingPhoto(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (photo: AdminPhotograph) => {
    setEditingPhoto(photo);
    setForm({
      media_id: photo.media_id,
      title: photo.title || '',
      caption: photo.caption || '',
      location: photo.location || '',
      taken_at: photo.taken_at ? photo.taken_at.slice(0, 10) : '',
      is_published: photo.is_published,
    });
    setModalOpen(true);
  };

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    if (!form.media_id) {
      notify('Please select an image from the media library.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        media_id: form.media_id,
        title: form.title.trim() || null,
        caption: form.caption.trim() || null,
        location: form.location.trim() || null,
        taken_at: form.taken_at || null,
        is_published: form.is_published,
      };

      if (editingPhoto) {
        await api.adminUpdatePhotograph(editingPhoto.id, payload);
        notify('Photograph updated.', 'success');
      } else {
        await api.adminCreatePhotograph(payload);
        notify('Photograph added.', 'success');
      }
      setModalOpen(false);
      await loadData();
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to save photograph.'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (photo: AdminPhotograph) => {
    try {
      await api.adminUpdatePhotograph(photo.id, {
        is_published: !photo.is_published,
      });
      setPhotographs((prev) =>
        prev.map((item) =>
          item.id === photo.id ? { ...item, is_published: !item.is_published } : item
        )
      );
      notify(
        !photo.is_published ? 'Photograph published.' : 'Photograph hidden from gallery.',
        'success'
      );
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to update photograph status.'), 'error');
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= photographs.length) return;

    const reordered = [...photographs];
    const [moved] = reordered.splice(index, 1);
    reordered.splice(targetIndex, 0, moved);
    setPhotographs(reordered);

    try {
      await api.adminReorderPhotographs(reordered.map((item) => item.id));
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to reorder photographs.'), 'error');
      await loadData();
    }
  };

  const handleDelete = async (photo: AdminPhotograph) => {
    const confirmed = await confirmAction({
      title: 'Delete photograph?',
      message: `Remove "${photo.title || 'this photograph'}" from the Photography gallery? The underlying media file will remain in Media.`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!confirmed) return;

    try {
      await api.adminDeletePhotograph(photo.id);
      setPhotographs((prev) => prev.filter((item) => item.id !== photo.id));
      notify('Photograph removed.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to delete photograph.'), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-medium text-ink">Photography</h1>
          <p className="text-sm text-muted mt-1">
            Curate field photography and control whether the public Photography gallery is visible.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Photograph</span>
        </button>
      </div>

      {/* Visibility Toggle Card */}
      <div className="rounded-2xl border border-hairline bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <h2 className="font-medium text-ink text-sm">Show Photography on Website</h2>
            <span
              className={`status-pill ${
                showPhotography ? 'status-success' : 'status-neutral'
              }`}
            >
              {showPhotography ? 'On' : 'Off'}
            </span>
          </div>
          <p className="text-xs text-muted">
            When turned off, the Photography link is hidden from navigation and /photography returns 404.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={showPhotography}
          disabled={togglingVisibility || loading}
          onClick={handleToggleVisibility}
          className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-accent disabled:opacity-50 ${
            showPhotography ? 'bg-accent' : 'bg-hairline'
          }`}
        >
          <span
            className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
              showPhotography ? 'translate-x-5' : 'translate-x-0'
            }`}
          />
        </button>
      </div>

      {/* Photographs List / Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div key={idx} className="h-72 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      ) : photographs.length === 0 ? (
        <div className="rounded-2xl border border-hairline bg-white p-12 text-center space-y-3">
          <Camera className="w-8 h-8 text-muted mx-auto" />
          <h2 className="font-serif text-xl font-medium text-ink">No photographs yet</h2>
          <p className="text-sm text-muted max-w-md mx-auto">
            Add your first field photograph from the Media library to showcase visual reporting.
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Photograph</span>
          </button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {photographs.map((photo, index) => (
            <article
              key={photo.id}
              className="rounded-2xl border border-hairline bg-white overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-manila relative overflow-hidden">
                {photo.media?.url ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo.media.url}
                    alt={photo.media.alt_text || photo.title || 'Photograph'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted">
                    <Camera className="w-8 h-8" />
                  </div>
                )}
                <div className="absolute top-3 left-3">
                  <span
                    className={`status-pill ${
                      photo.is_published ? 'status-success' : 'status-neutral'
                    }`}
                  >
                    {photo.is_published ? 'Published' : 'Hidden'}
                  </span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <h3 className="font-serif text-base font-medium text-ink line-clamp-1">
                    {photo.title || 'Untitled photograph'}
                  </h3>
                  {photo.caption && (
                    <p className="text-xs text-muted line-clamp-2 leading-relaxed">
                      {photo.caption}
                    </p>
                  )}
                  {(photo.location || photo.taken_at) && (
                    <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
                      {photo.location && (
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-accent" />
                          <span>{photo.location}</span>
                        </span>
                      )}
                      {photo.taken_at && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          <span>{photo.taken_at.slice(0, 10)}</span>
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-hairline flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleMove(index, -1)}
                      disabled={index === 0}
                      title="Move up"
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila/60 disabled:opacity-30 transition-colors"
                    >
                      <ArrowUp className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMove(index, 1)}
                      disabled={index === photographs.length - 1}
                      title="Move down"
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila/60 disabled:opacity-30 transition-colors"
                    >
                      <ArrowDown className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => handleTogglePublish(photo)}
                      title={photo.is_published ? 'Hide from gallery' : 'Publish to gallery'}
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila/60 transition-colors"
                    >
                      {photo.is_published ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditModal(photo)}
                      title="Edit photograph"
                      className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila/60 transition-colors"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(photo)}
                      title="Delete photograph"
                      className="p-1.5 rounded-lg text-muted hover:text-red-600 hover:bg-manila/60 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} className="relative z-50">
        <DialogBackdrop className="fixed inset-0 bg-obsidian/70 backdrop-blur-sm" />
        <div className="fixed inset-0 flex items-center justify-center p-4 overflow-y-auto">
          <DialogPanel className="w-full max-w-xl rounded-2xl border border-hairline bg-paper text-ink shadow-2xl overflow-hidden my-8">
            <div className="flex items-center justify-between px-6 py-4 border-b border-hairline">
              <DialogTitle className="font-serif text-xl font-medium text-ink">
                {editingPhoto ? 'Edit Photograph' : 'Add Photograph'}
              </DialogTitle>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-full text-muted hover:text-ink hover:bg-manila/60 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <MediaPickerField
                label="Photograph Image *"
                value={form.media_id}
                onChange={(id) => setForm((prev) => ({ ...prev, media_id: id }))}
                initialItems={
                  editingPhoto?.media
                    ? [{ ...editingPhoto.media, rights_confirmed: Boolean(editingPhoto.media.rights_confirmed) }]
                    : []
                }
              />

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                  placeholder="e.g., High Court Corridor, Dhaka"
                  className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted mb-1">
                  Caption
                </label>
                <textarea
                  rows={3}
                  value={form.caption}
                  onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                  placeholder="Context or story behind this photograph..."
                  className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    Location
                  </label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))}
                    placeholder="Dhaka, Bangladesh"
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">
                    Date Taken
                  </label>
                  <input
                    type="date"
                    value={form.taken_at}
                    onChange={(e) => setForm((prev) => ({ ...prev, taken_at: e.target.value }))}
                    className="w-full rounded-xl border border-hairline bg-white px-3.5 py-2 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-sm text-ink pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_published}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, is_published: e.target.checked }))
                  }
                  className="rounded border-hairline text-accent focus:ring-accent"
                />
                <span>Published (visible in the public Photography gallery)</span>
              </label>

              <div className="pt-4 border-t border-hairline flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-hairline text-sm font-medium text-ink hover:bg-manila/60 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingPhoto ? 'Save Changes' : 'Add Photograph'}
                </button>
              </div>
            </form>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
