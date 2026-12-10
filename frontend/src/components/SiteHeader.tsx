import Link from 'next/link';

interface SiteHeaderProps {
  journalistName?: string;
  positioningLine?: string;
  headerTagline?: string;
  activeNav?: 'home' | 'archive' | 'case-files' | 'contact';
  compact?: boolean;
}

export default function SiteHeader({
  journalistName = 'ProDo Reporter',
  positioningLine,
  headerTagline = 'Independent Archive & Dispatches',
  activeNav = 'home',
  compact = false,
}: SiteHeaderProps) {
  return (
    <header className="border-b-2 border-ink bg-paper">
      <div className="border-b border-hairline">
        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/"
            className="font-mono text-xs uppercase tracking-[0.16em] text-muted hover:text-ink no-underline"
          >
            {compact ? journalistName : headerTagline}
          </Link>
          <nav aria-label="Primary" className="flex items-center gap-6 font-sans text-sm font-medium">
            <Link
              href="/archive"
              className={`min-h-[44px] inline-flex items-center ${
                activeNav === 'archive' ? 'text-accent underline underline-offset-4' : 'text-ink hover:text-accent'
              }`}
            >
              Archive
            </Link>
            <Link
              href="/#case-files"
              className={`min-h-[44px] inline-flex items-center ${
                activeNav === 'case-files' ? 'text-accent underline underline-offset-4' : 'text-ink hover:text-accent'
              }`}
            >
              Case Files
            </Link>
            <Link
              href="/contact"
              className={`min-h-[44px] inline-flex items-center ${
                activeNav === 'contact' ? 'text-accent underline underline-offset-4' : 'text-ink hover:text-accent'
              }`}
            >
              Contact
            </Link>
          </nav>
        </div>
      </div>

      {!compact && (
        <div className="max-w-6xl mx-auto px-4 py-8 md:py-10 text-center">
          <h1 className="font-serif text-4xl md:text-6xl font-bold tracking-tight text-ink">
            {journalistName}
          </h1>
          {positioningLine && (
            <p className="mt-3 font-sans text-base md:text-lg text-muted max-w-2xl mx-auto">
              {positioningLine}
            </p>
          )}
        </div>
      )}
    </header>
  );
}
