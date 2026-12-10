import Link from 'next/link';

export default function SiteFooter({ journalistName = 'ProDo Reporter' }: { journalistName?: string }) {
  return (
    <footer className="border-t-2 border-ink bg-paper">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-sm text-muted">
        <p>© {new Date().getFullYear()} {journalistName}. Published independently.</p>
        <div className="flex items-center gap-6">
          <Link href="/" className="text-muted hover:text-ink min-h-[44px] inline-flex items-center">
            Home
          </Link>
          <Link href="/archive" className="text-muted hover:text-ink min-h-[44px] inline-flex items-center">
            Archive
          </Link>
          <Link href="/contact" className="text-muted hover:text-ink min-h-[44px] inline-flex items-center">
            Contact
          </Link>
        </div>
      </div>
    </footer>
  );
}
