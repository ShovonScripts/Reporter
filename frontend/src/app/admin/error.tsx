'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin studio error:', error);
  }, [error]);

  return (
    <div className="max-w-lg mx-auto my-12 rounded-2xl border border-hairline bg-white p-8 text-center">
      <div className="mx-auto w-11 h-11 rounded-full bg-red-500/10 text-red-700 dark:text-red-300 flex items-center justify-center mb-4">
        <AlertTriangle className="w-5 h-5" />
      </div>
      <h1 className="font-serif text-2xl font-semibold text-ink mb-2">
        Unable to load admin view
      </h1>
      <p className="text-sm text-muted mb-6">
        Check your connection to the API server and try again.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="btn btn-primary rounded-full"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Retry</span>
        </button>
        <Link href="/admin" className="btn btn-secondary rounded-full">
          Dashboard
        </Link>
      </div>
    </div>
  );
}
