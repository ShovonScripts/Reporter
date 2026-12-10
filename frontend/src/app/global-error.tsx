'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error:', error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-[#FAF9F6] text-[#0E0E0E] font-sans flex items-center justify-center px-4">
        <div className="max-w-md w-full rounded-2xl border border-[#E5E2DC] bg-white p-8 text-center">
          <h1 className="text-2xl font-semibold mb-2">Application error</h1>
          <p className="text-sm text-[#62605C] mb-6">
            An unexpected error occurred while rendering this page.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-[#0E0E0E] text-white text-sm font-medium cursor-pointer"
          >
            Reload page
          </button>
        </div>
      </body>
    </html>
  );
}
