export default function ProfileLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <div className="h-16 border-b border-hairline bg-paper/85">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-full flex items-center justify-between">
          <div className="h-6 w-40 rounded-lg skeleton-shimmer" />
          <div className="hidden md:flex items-center gap-3">
            <div className="h-8 w-20 rounded-full skeleton-shimmer" />
            <div className="h-8 w-20 rounded-full skeleton-shimmer" />
            <div className="h-8 w-20 rounded-full skeleton-shimmer" />
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-12">
        <div className="h-64 rounded-3xl skeleton-shimmer" />
        <div className="space-y-4">
          <div className="h-7 w-44 rounded-lg skeleton-shimmer" />
          <div className="grid gap-4 md:grid-cols-2">
            <div className="h-32 rounded-2xl skeleton-shimmer" />
            <div className="h-32 rounded-2xl skeleton-shimmer" />
          </div>
        </div>
      </main>
    </div>
  );
}
