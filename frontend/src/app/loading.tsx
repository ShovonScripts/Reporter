export default function HomeLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      {/* Header skeleton */}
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 pt-14 pb-16 space-y-14">
        {/* Hero skeleton */}
        <div className="max-w-3xl space-y-4">
          <div className="h-4 w-32 rounded-full skeleton-shimmer" />
          <div className="h-14 w-3/4 rounded-xl skeleton-shimmer" />
          <div className="h-6 w-full rounded-lg skeleton-shimmer" />
          <div className="h-6 w-2/3 rounded-lg skeleton-shimmer" />
          <div className="flex gap-3 pt-4">
            <div className="h-10 w-36 rounded-full skeleton-shimmer" />
            <div className="h-10 w-28 rounded-full skeleton-shimmer" />
          </div>
        </div>

        {/* Spotlight grid skeleton */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 h-80 rounded-2xl skeleton-shimmer" />
          <div className="lg:col-span-5 flex flex-col gap-4">
            <div className="h-36 rounded-2xl skeleton-shimmer" />
            <div className="h-36 rounded-2xl skeleton-shimmer" />
          </div>
        </div>
      </main>
    </div>
  );
}
