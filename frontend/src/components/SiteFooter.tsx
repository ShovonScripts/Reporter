import Link from 'next/link';

interface SiteFooterProps {
  journalistName?: string;
  footerText?: string;
}

export default function SiteFooter({
  journalistName = 'ProDo Reporter',
  footerText = 'Published independently.',
}: SiteFooterProps) {
  return (
    <footer className="border-t-2 border-ink bg-paper">
      <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-sans text-sm text-muted">
        <p>
          © {new Date().getFullYear()} {journalistName}. {footerText}
        </p>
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
