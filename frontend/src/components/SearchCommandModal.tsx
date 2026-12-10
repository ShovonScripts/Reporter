'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Dialog, DialogPanel } from '@headlessui/react';
import { ArrowUpRight, FileText, FolderOpen, Search, X } from 'lucide-react';
import { api } from '@/lib/api';

interface SearchArticle {
  id: number;
  title: string;
  slug: string;
  summary: string | null;
  type: 'external' | 'internal';
  publication: { name: string } | null;
}

interface SearchCaseFile {
  id: number;
  title: string;
  slug: string;
  deck: string | null;
}

interface SearchCommandModalProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchCommandModal({ open, onClose }: SearchCommandModalProps) {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [articles, setArticles] = useState<SearchArticle[]>([]);
  const [caseFiles, setCaseFiles] = useState<SearchCaseFile[]>([]);

  useEffect(() => {
    const trimmed = query.trim();
    if (!open || !trimmed) {
      return;
    }

    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await api.search(trimmed);
        setArticles(res.data?.articles || []);
        setCaseFiles(res.data?.case_files || []);
      } catch {
        setArticles([]);
        setCaseFiles([]);
      } finally {
        setLoading(false);
      }
    }, 220);

    return () => clearTimeout(timer);
  }, [open, query]);

  const handleClose = () => {
    setQuery('');
    setArticles([]);
    setCaseFiles([]);
    onClose();
  };

  const hasQuery = query.trim().length > 0;
  const hasResults = articles.length > 0 || caseFiles.length > 0;

  return (
    <Dialog open={open} onClose={handleClose} className="relative z-50">
      <div className="fixed inset-0 bg-ink/35 backdrop-blur-xs transition-opacity" aria-hidden="true" />
      <div className="fixed inset-0 flex items-start justify-center p-4 pt-16 sm:pt-24">
        <DialogPanel className="w-full max-w-2xl rounded-2xl bg-white border border-hairline shadow-2xl overflow-hidden font-sans">
          <div className="flex items-center gap-3 px-4 py-3.5 border-b border-hairline">
            <Search className="w-4 h-4 text-muted flex-shrink-0" />
            <input
              type="search"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search dispatches, investigations, and case files..."
              className="w-full text-sm text-ink bg-transparent focus:outline-none placeholder:text-muted"
              aria-label="Search archive"
            />
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-manila transition-colors cursor-pointer"
              aria-label="Close search"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-[60vh] overflow-y-auto p-3">
            {!hasQuery ? (
              <div className="py-10 text-center text-sm text-muted">
                Type to search published stories and investigative dossiers.
              </div>
            ) : loading ? (
              <div className="py-10 text-center text-sm text-muted">Searching...</div>
            ) : !hasResults ? (
              <div className="py-10 text-center text-sm text-muted">
                No matching dispatches or case files found for “{query}”.
              </div>
            ) : (
              <div className="space-y-4">
                {caseFiles.length > 0 && (
                  <div>
                    <p className="px-3 py-1.5 text-xs font-medium text-muted">Case files</p>
                    <div className="space-y-1">
                      {caseFiles.map((cf) => (
                        <Link
                          key={cf.id}
                          href={`/case-files/${cf.slug}`}
                          onClick={handleClose}
                          className="flex items-start justify-between gap-3 p-3 rounded-xl hover:bg-manila transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <FolderOpen className="w-4 h-4 text-accent mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-serif text-base font-medium text-ink">{cf.title}</p>
                              {cf.deck && <p className="text-xs text-muted line-clamp-1 mt-0.5">{cf.deck}</p>}
                            </div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {articles.length > 0 && (
                  <div>
                    <p className="px-3 py-1.5 text-xs font-medium text-muted">Articles</p>
                    <div className="space-y-1">
                      {articles.map((article) => (
                        <Link
                          key={article.id}
                          href={`/archive/${article.slug}`}
                          onClick={handleClose}
                          className="flex items-start justify-between gap-3 p-3 rounded-xl hover:bg-manila transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <FileText className="w-4 h-4 text-muted mt-0.5 flex-shrink-0" />
                            <div>
                              <p className="font-serif text-base font-medium text-ink">{article.title}</p>
                              {article.summary && (
                                <p className="text-xs text-muted line-clamp-1 mt-0.5">{article.summary}</p>
                              )}
                            </div>
                          </div>
                          <ArrowUpRight className="w-4 h-4 text-muted flex-shrink-0 mt-0.5" />
                        </Link>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
