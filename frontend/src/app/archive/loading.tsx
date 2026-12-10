export default function ArchiveLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <div className="h-16 border-b border-hairline" />
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-8">
        <div className="space-y-3">
          <div className="h-12 w-48 rounded-xl skeleton-shimmer" />
          <div className="h-5 w-96 max-w-full rounded-lg skeleton-shimmer" />
        </div>

        <div className="h-20 rounded-2xl skeleton-shimmer" />

        <div className="divide-y divide-hairline">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="py-6 grid gap-3 md:grid-cols-12">
              <div className="md:col-span-3 h-4 w-28 rounded skeleton-shimmer" />
              <div className="md:col-span-7 space-y-2.5">
                <div className="h-3 w-24 rounded skeleton-shimmer" />
                <div className="h-7 w-3/4 rounded-lg skeleton-shimmer" />
                <div className="h-4 w-full rounded skeleton-shimmer" />
              </div>
              <div className="md:col-span-2 h-4 w-16 md:ml-auto rounded skeleton-shimmer" />
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
