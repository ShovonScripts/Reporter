'use client';

import { useEffect, useState } from 'react';
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { Calendar, Camera, ChevronLeft, ChevronRight, MapPin, X } from 'lucide-react';
import type { PhotographItem } from '@/lib/server-api';

function formatPhotoDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date);
}

export default function PhotographyGallery({
  photographs,
}: {
  photographs: PhotographItem[];
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const selected = selectedIndex !== null ? photographs[selectedIndex] ?? null : null;

  useEffect(() => {
    if (selectedIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev + 1) % photographs.length
        );
      } else if (event.key === 'ArrowLeft') {
        setSelectedIndex((prev) =>
          prev === null ? null : (prev - 1 + photographs.length) % photographs.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedIndex, photographs.length]);

  if (photographs.length === 0) {
    return (
      <div className="rounded-3xl border border-hairline bg-white p-12 text-center space-y-3">
        <Camera className="w-8 h-8 text-muted mx-auto" />
        <h2 className="font-serif text-xl font-medium text-ink">No photographs published yet</h2>
        <p className="text-sm text-muted max-w-md mx-auto">
          Field photographs and visual dispatches will appear here once published from the studio.
        </p>
      </div>
    );
  }

  return (
    <>
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {photographs.map((photo, index) => {
          const imageUrl = photo.image?.url;
          const dateLabel = formatPhotoDate(photo.taken_at);
          return (
            <button
              key={photo.id}
              type="button"
              onClick={() => setSelectedIndex(index)}
              className="group text-left rounded-2xl border border-hairline bg-white overflow-hidden transition-all hover:border-ink/30 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-accent"
            >
              <div className="aspect-[4/3] bg-manila overflow-hidden relative">
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={imageUrl}
                    alt={photo.image?.alt_text || photo.title || 'Field photograph'}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-muted">
                    <Camera className="w-8 h-8" />
                  </div>
                )}
              </div>

              <div className="p-4 sm:p-5 space-y-2">
                {photo.title && (
                  <h2 className="font-serif text-lg font-medium text-ink group-hover:text-accent transition-colors line-clamp-1">
                    {photo.title}
                  </h2>
                )}
                {photo.caption && (
                  <p className="text-sm text-muted line-clamp-2 leading-relaxed">
                    {photo.caption}
                  </p>
                )}
                {(photo.location || dateLabel) && (
                  <div className="pt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                    {photo.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-accent" />
                        <span>{photo.location}</span>
                      </span>
                    )}
                    {dateLabel && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{dateLabel}</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <Dialog
        open={selected !== null}
        onClose={() => setSelectedIndex(null)}
        className="relative z-50"
      >
        <DialogBackdrop className="fixed inset-0 bg-obsidian/85 backdrop-blur-sm transition-opacity" />

        <div className="fixed inset-0 flex items-center justify-center p-4 sm:p-6">
          <DialogPanel className="relative w-full max-w-4xl rounded-2xl border border-hairline bg-paper text-ink shadow-2xl overflow-hidden max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-hairline">
              <DialogTitle className="font-serif text-lg font-medium text-ink truncate pr-4">
                {selected?.title || 'Field Photograph'}
              </DialogTitle>
              <div className="flex items-center gap-2 shrink-0">
                {photographs.length > 1 && selectedIndex !== null && (
                  <span className="text-xs text-muted mr-1">
                    {selectedIndex + 1} / {photographs.length}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedIndex(null)}
                  className="p-1.5 rounded-full text-muted hover:text-ink hover:bg-manila transition-colors"
                  aria-label="Close lightbox"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {selected && (
              <div className="overflow-y-auto flex-1">
                <div className="relative bg-obsidian flex items-center justify-center min-h-[280px] max-h-[65vh]">
                  {selected.image?.url ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={selected.image.url}
                      alt={selected.image.alt_text || selected.title || 'Field photograph'}
                      className="max-h-[65vh] w-auto object-contain"
                    />
                  ) : (
                    <Camera className="w-12 h-12 text-obsidian-ink/50" />
                  )}

                  {photographs.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex((prev) =>
                            prev === null
                              ? null
                              : (prev - 1 + photographs.length) % photographs.length
                          )
                        }
                        className="absolute left-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-paper/90 text-ink hover:bg-paper shadow transition-colors"
                        aria-label="Previous photograph"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedIndex((prev) =>
                            prev === null ? null : (prev + 1) % photographs.length
                          )
                        }
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-full bg-paper/90 text-ink hover:bg-paper shadow transition-colors"
                        aria-label="Next photograph"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                <div className="p-5 sm:p-6 space-y-2">
                  {selected.caption && (
                    <p className="text-sm sm:text-base text-ink leading-relaxed">
                      {selected.caption}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted pt-1">
                    {selected.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-accent" />
                        <span>{selected.location}</span>
                      </span>
                    )}
                    {formatPhotoDate(selected.taken_at) && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formatPhotoDate(selected.taken_at)}</span>
                      </span>
                    )}
                    {selected.image?.credit && (
                      <span>Credit: {selected.image.credit}</span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </DialogPanel>
        </div>
      </Dialog>
    </>
  );
}
