import Link from 'next/link';

interface SiteFooterProps {
  journalistName?: string;
  footerText?: string;
  showPhotography?: boolean;
  showProfile?: boolean;
}

export default function SiteFooter({
  journalistName = 'Editorial Archive',
  footerText = 'Published independently.',
  showPhotography = true,
  showProfile = true,
}: SiteFooterProps) {
  return (
    <footer className="border-t border-hairline bg-paper mt-auto">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 font-sans text-sm text-muted">
        <div>
          <p className="font-serif text-lg font-medium text-ink">{journalistName}</p>
          <p className="mt-1">
            © {new Date().getFullYear()} · {footerText}
          </p>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-6">
          <Link href="/" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
            Home
          </Link>
          <Link href="/archive" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
            Archive
          </Link>
          <Link href="/#case-files" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
            Case files
          </Link>
          {showPhotography && (
            <Link href="/photography" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
              Photography
            </Link>
          )}
          {showProfile && (
            <Link href="/profile" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
              Profile
            </Link>
          )}
          <Link href="/contact" className="hover:text-ink transition-colors min-h-[40px] inline-flex items-center">
            Contact
          </Link>
        </nav>
      </div>

      <div className="border-t border-hairline/70">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 text-xs text-muted flex flex-wrap items-center justify-between gap-2">
          <p>
            Crafted by{' '}
            <a
              href="https://prodo.top"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink hover:text-accent transition-colors"
            >
              Prodo
            </a>{' '}
            with{' '}
            <a
              href="https://www.facebook.com/shovon.5271"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink hover:text-accent transition-colors"
            >
              Shovon
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
