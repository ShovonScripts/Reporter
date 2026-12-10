export default function CaseFileLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <div className="h-16 border-b border-hairline" />
      <div className="bg-obsidian py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 space-y-4">
          <div className="h-4 w-28 rounded bg-white/10" />
          <div className="h-6 w-36 rounded-full bg-white/10" />
          <div className="h-12 w-3/4 rounded-xl bg-white/10" />
          <div className="h-6 w-1/2 rounded-lg bg-white/10" />
        </div>
      </div>
      <div className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 grid md:grid-cols-[200px_1fr] gap-12">
        <div className="hidden md:block space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 w-full rounded-lg skeleton-shimmer" />
          ))}
        </div>
        <div className="space-y-6">
          <div className="h-8 w-40 rounded-lg skeleton-shimmer" />
          <div className="h-40 rounded-2xl skeleton-shimmer" />
          <div className="h-40 rounded-2xl skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}
