import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getProfile } from '@/lib/server-api';

export default async function NotFound() {
  const profile = await getProfile();
  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';

  return (
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <SiteHeader journalistName={journalistName} compact />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full border border-hairline bg-white p-8 md:p-10 text-center">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-accent">
            Error 404
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-bold text-ink mt-3 mb-3">
            Page Not Found
          </h1>
          <p className="font-sans text-sm text-muted leading-relaxed mb-8">
            The dispatch, case file, or page you requested could not be located in the archive.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-4 font-sans text-sm">
            <Link
              href="/"
              className="min-h-[44px] px-5 py-2.5 bg-ink text-paper hover:bg-accent transition-colors inline-flex items-center no-underline"
            >
              Return to Front Page
            </Link>
            <Link
              href="/archive"
              className="min-h-[44px] px-5 py-2.5 border border-hairline bg-manila/60 text-ink hover:border-ink transition-colors inline-flex items-center no-underline"
            >
              Browse Archive
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
