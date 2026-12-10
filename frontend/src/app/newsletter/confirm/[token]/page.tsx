import Link from 'next/link';
import { Metadata } from 'next';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { confirmNewsletter, getProfile } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'Confirm Subscription',
  robots: { index: false, follow: false },
};

export const dynamic = 'force-dynamic';

export default async function NewsletterConfirmPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const [result, profile] = await Promise.all([confirmNewsletter(token), getProfile()]);
  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader journalistName={journalistName} />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full rounded-2xl border border-hairline bg-white p-8 md:p-10 text-center">
          <span
            className={`inline-block px-3 py-1 rounded-full text-xs font-medium ${
              result.ok ? 'bg-manila text-accent' : 'bg-red-50 text-red-700'
            }`}
          >
            {result.ok ? 'Confirmed' : 'Unable to confirm'}
          </span>
          <h1 className="font-serif text-2xl md:text-3xl font-medium text-ink mt-4 mb-3">
            {result.ok ? 'Subscription confirmed' : 'Confirmation failed'}
          </h1>
          <p className={`text-sm leading-relaxed ${result.ok ? 'text-muted' : 'text-red-700'}`} role="status">
            {result.message}
          </p>
          <Link
            href="/"
            className="inline-flex items-center mt-6 px-5 py-2.5 rounded-full bg-ink text-paper text-sm font-medium hover:bg-accent transition-colors"
          >
            Go to front page
          </Link>
        </div>
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
