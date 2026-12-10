'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { Dialog, DialogPanel, DialogTitle } from '@headlessui/react';
import { Check, Image as ImageIcon, Search, Upload, X } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';
import { useAdminFeedback } from '@/components/admin/AdminFeedbackProvider';

export interface PickerMediaItem {
  id: number;
  path: string;
  mime: string;
  width?: number | null;
  height?: number | null;
  alt_text: string | null;
  rights_confirmed: boolean;
  url?: string;
}

interface MediaPickerFieldProps {
  label: string;
  value: number | null | undefined;
  onChange: (id: number | null) => void;
  initialItems?: PickerMediaItem[];
}

export default function MediaPickerField({
  label,
  value,
  onChange,
  initialItems = [],
}: MediaPickerFieldProps) {
  const { notify } = useAdminFeedback();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<PickerMediaItem[]>(initialItems);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialItems.length > 0) {
      setItems((prev) => (prev.length === 0 ? initialItems : prev));
    }
  }, [initialItems]);

  const loadImages = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.adminGetMedia({
        q: query.trim() || undefined,
        per_page: 48,
      });
      setItems(res.data?.data || []);
    } catch (error) {
      notify(getApiErrorMessage(error, 'Failed to load media library.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [query, notify]);

  useEffect(() => {
    if (open) {
      void loadImages();
    }
  }, [open, loadImages]);

  const handleQuickUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setUploading(true);
    try {
      const res = await api.adminUploadMedia(file, { rights_confirmed: true });
      const created = res.data as PickerMediaItem;
      setItems((prev) => [created, ...prev]);
      onChange(created.id);
      setOpen(false);
      notify('Image uploaded and selected.', 'success');
    } catch (error) {
      notify(getApiErrorMessage(error, 'Upload failed.'), 'error');
    } finally {
      setUploading(false);
    }
  };

  const selected = items.find((m) => m.id === value) ?? initialItems.find((m) => m.id === value);
  const eligible = items.filter((m) => m.mime.startsWith('image/') && m.rights_confirmed);

  return (
    <div>
      <span className="label">{label}</span>

      <div className="border border-hairline rounded-xl bg-white p-3 flex items-center gap-3">
        {selected?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={selected.url}
            alt={selected.alt_text || ''}
            className="w-14 h-14 rounded-lg object-cover border border-hairline flex-shrink-0"
          />
        ) : (
          <div className="w-14 h-14 rounded-lg bg-manila flex items-center justify-center text-muted flex-shrink-0">
            <ImageIcon className="w-5 h-5" />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <p className="text-xs font-medium text-ink truncate">
            {selected ? selected.alt_text || selected.path.split('/').pop() : value ? `Media #${value}` : 'No image selected'}
          </p>
          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="text-xs font-medium text-accent hover:underline cursor-pointer"
            >
              {value ? 'Change' : 'Choose image'}
            </button>
            {value && (
              <button
                type="button"
                onClick={() => onChange(null)}
                className="text-xs text-muted hover:text-red-700 cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} className="relative z-50">
        <div className="fixed inset-0 bg-ink/40 backdrop-blur-xs" aria-hidden="true" />
        <div className="fixed inset-0 flex items-center justify-center p-4">
          <DialogPanel className="w-full max-w-3xl rounded-2xl bg-paper border border-hairline shadow-2xl overflow-hidden font-sans flex flex-col max-h-[85vh]">
            <div className="flex items-center justify-between px-6 py-4 border-b border-hairline bg-white">
              <DialogTitle className="font-serif text-xl font-semibold text-ink">
                Select {label}
              </DialogTitle>
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleQuickUpload}
                  className="hidden"
                  disabled={uploading}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="btn btn-primary text-xs py-1.5 px-3 rounded-full"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploading ? 'Uploading...' : 'Upload new'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 border-b border-hairline bg-manila/40">
              <div className="relative">
                <Search className="w-4 h-4 text-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search confirmed images..."
                  className="input pl-10 bg-white"
                />
              </div>
            </div>

            <div className="p-4 overflow-y-auto flex-1">
              {loading ? (
                <div className="py-12 text-center text-sm text-muted">Loading images...</div>
              ) : eligible.length === 0 ? (
                <div className="py-12 text-center text-sm text-muted">
                  No rights-confirmed images found. Use “Upload new” above to add one.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {eligible.map((item) => {
                    const isSelected = item.id === value;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onChange(item.id);
                          setOpen(false);
                        }}
                        className={`group text-left rounded-xl border overflow-hidden bg-white transition-all cursor-pointer ${
                          isSelected
                            ? 'border-accent ring-2 ring-accent/30'
                            : 'border-hairline hover:border-ink'
                        }`}
                      >
                        <div className="aspect-square relative bg-manila overflow-hidden">
                          {item.url ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={item.url}
                              alt={item.alt_text || ''}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                            />
                          ) : null}
                          {isSelected && (
                            <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-accent text-white flex items-center justify-center">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </div>
                        <div className="p-2">
                          <p className="text-xs font-medium text-ink truncate">
                            {item.alt_text || item.path.split('/').pop()}
                          </p>
                          {item.width && item.height && (
                            <p className="text-[11px] text-muted">{item.width}×{item.height}</p>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </DialogPanel>
        </div>
      </Dialog>
    </div>
  );
}
