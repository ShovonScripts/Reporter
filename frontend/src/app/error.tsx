'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCcw } from 'lucide-react';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Unhandled page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex items-center justify-center px-4 py-16">
      <div className="max-w-lg w-full rounded-2xl border border-hairline bg-white p-8 md:p-10 text-center">
        <div className="mx-auto w-12 h-12 rounded-full bg-red-500/10 text-red-700 dark:text-red-300 flex items-center justify-center mb-4">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <h1 className="font-serif text-3xl font-medium text-ink mb-3">
          Something went wrong
        </h1>
        <p className="text-sm text-muted leading-relaxed mb-8">
          We couldn&apos;t load this page right now. Please try again or return to the front page.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
          <button
            type="button"
            onClick={() => reset()}
            className="btn btn-primary rounded-full px-5"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Try again</span>
          </button>
          <Link
            href="/"
            className="btn btn-secondary rounded-full px-5"
          >
            Front page
          </Link>
        </div>
      </div>
    </div>
  );
}
