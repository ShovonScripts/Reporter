import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getProfile } from '@/lib/server-api';

export default async function NotFound() {
  const profile = await getProfile();
  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full rounded-2xl border border-hairline bg-white p-8 md:p-10 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-manila text-xs font-medium text-accent">
            404
          </span>
          <h1 className="font-serif text-3xl md:text-4xl font-medium text-ink mt-4 mb-3">
            Page not found
          </h1>
          <p className="text-sm text-muted leading-relaxed mb-8">
            The dispatch, case file, or page you requested could not be located in the archive.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full bg-ink text-paper hover:bg-accent transition-colors"
            >
              Front page
            </Link>
            <Link
              href="/archive"
              className="px-5 py-2.5 rounded-full bg-manila text-ink hover:bg-hairline transition-colors"
            >
              Browse archive
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter
        journalistName={journalistName}
        footerText={footerText}
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />
    </div>
  );
}
