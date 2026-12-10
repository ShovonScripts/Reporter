import Link from 'next/link';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getProfile } from '@/lib/server-api';

export default async function CaseFileNotFound() {
  const profile = await getProfile();
  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader journalistName={journalistName} activeNav="case-files" />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full rounded-2xl border border-hairline bg-white p-8 md:p-10 text-center">
          <span className="inline-block px-3 py-1 rounded-full bg-manila text-xs font-medium text-accent">
            404 · Case file
          </span>
          <h1 className="font-serif text-3xl font-medium text-ink mt-4 mb-3">
            Case file not found
          </h1>
          <p className="text-sm text-muted leading-relaxed mb-8">
            This investigative dossier could not be found or has not been published yet.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm font-medium">
            <Link
              href="/archive?type=case-files"
              className="px-5 py-2.5 rounded-full bg-ink text-paper hover:bg-accent transition-colors"
            >
              All case files
            </Link>
            <Link
              href="/"
              className="px-5 py-2.5 rounded-full bg-manila text-ink hover:bg-hairline transition-colors"
            >
              Front page
            </Link>
          </div>
        </div>
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
