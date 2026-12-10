export default function PhotographyLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <div className="h-16 border-b border-hairline bg-paper/85">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="h-6 w-40 rounded-lg skeleton-shimmer" />
          <div className="hidden md:flex items-center gap-3">
            <div className="h-8 w-20 rounded-full skeleton-shimmer" />
            <div className="h-8 w-24 rounded-full skeleton-shimmer" />
            <div className="h-8 w-20 rounded-full skeleton-shimmer" />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-10">
        <div className="space-y-3 max-w-xl">
          <div className="h-4 w-28 rounded-full skeleton-shimmer" />
          <div className="h-12 w-64 rounded-xl skeleton-shimmer" />
          <div className="h-5 w-full rounded-lg skeleton-shimmer" />
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-72 rounded-2xl skeleton-shimmer" />
          ))}
        </div>
      </main>
    </div>
  );
}
