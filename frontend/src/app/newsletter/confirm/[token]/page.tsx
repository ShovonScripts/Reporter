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
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <SiteHeader journalistName={journalistName} compact />

      <main className="flex-1 flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full border border-hairline bg-white p-8 md:p-10 text-center">
          <span
            className={`font-mono text-xs uppercase tracking-[0.16em] ${
              result.ok ? 'text-accent' : 'text-red-700'
            }`}
          >
            {result.ok ? 'Confirmed' : 'Confirmation Failed'}
          </span>
          <h1 className="font-serif text-2xl md:text-3xl font-bold text-ink mt-2 mb-3">
            {result.ok ? 'Subscription Confirmed' : 'Unable to Confirm'}
          </h1>
          <p
            className={`font-sans text-sm leading-relaxed ${
              result.ok ? 'text-muted' : 'text-red-700'
            }`}
            role="status"
          >
            {result.message}
          </p>
          <Link
            href="/"
            className="inline-flex items-center min-h-[44px] mt-6 px-5 py-2.5 bg-ink text-paper font-sans text-sm hover:bg-accent transition-colors no-underline"
          >
            Go to Front Page →
          </Link>
        </div>
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
