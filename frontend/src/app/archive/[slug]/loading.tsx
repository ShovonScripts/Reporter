export default function ArticleLoading() {
  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <div className="h-16 border-b border-hairline" />
      <div className="border-b border-hairline">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-10 pb-12 space-y-5">
          <div className="h-4 w-28 rounded skeleton-shimmer" />
          <div className="h-6 w-48 rounded-full skeleton-shimmer" />
          <div className="h-12 w-full rounded-xl skeleton-shimmer" />
          <div className="h-12 w-3/4 rounded-xl skeleton-shimmer" />
          <div className="h-6 w-5/6 rounded-lg skeleton-shimmer" />
        </div>
      </div>
      <main className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-12 space-y-4">
        <div className="h-5 w-full rounded skeleton-shimmer" />
        <div className="h-5 w-11/12 rounded skeleton-shimmer" />
        <div className="h-5 w-full rounded skeleton-shimmer" />
        <div className="h-5 w-4/5 rounded skeleton-shimmer" />
      </main>
    </div>
  );
}
