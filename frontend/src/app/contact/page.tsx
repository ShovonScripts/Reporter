import { Metadata } from 'next';
import ContactForm from '@/components/ContactForm';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getProfile } from '@/lib/server-api';

export const metadata: Metadata = {
  title: 'Contact',
  description: 'Send a tip, correction, or collaboration inquiry.',
};

export const dynamic = 'force-dynamic';

function readDetail(details: Record<string, unknown>, key: string): string {
  const value = details[key];
  return typeof value === 'string' ? value : '';
}

export default async function ContactPage() {
  const profile = await getProfile();
  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const contactIntro =
    profile?.contact_intro ||
    'For tips, corrections, or collaboration inquiries. Confidential tips are welcome.';
  const details = profile?.contact_details ?? {};
  const email = readDetail(details, 'email');
  const phone = readDetail(details, 'phone');
  const location = readDetail(details, 'location');

  return (
    <div className="min-h-screen bg-paper text-ink font-serif flex flex-col">
      <SiteHeader journalistName={journalistName} activeNav="contact" compact />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-10 md:py-12">
        <div className="border-b-2 border-ink pb-6 mb-10">
          <span className="font-mono text-xs uppercase tracking-[0.16em] text-muted">
            Tips, Corrections &amp; Inquiries
          </span>
          <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-tight text-ink mt-2">
            Contact
          </h1>
          <p className="font-sans text-base text-muted mt-2 max-w-2xl">
            {contactIntro}
          </p>
        </div>

        <div className="grid gap-10 md:grid-cols-[1fr_300px]">
          <section className="border border-hairline bg-white p-6 md:p-8">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium mb-6 border-b border-hairline pb-2">
              Send a Message
            </h2>
            <ContactForm />
          </section>

          <aside className="bg-manila border border-hairline p-6 self-start font-sans text-sm space-y-5">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-ink font-medium border-b border-hairline pb-2">
              Direct Channels
            </h2>
            {email ? (
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted block mb-1">
                  Email
                </span>
                <a href={`mailto:${email}`} className="text-accent font-medium hover:underline break-all">
                  {email}
                </a>
              </div>
            ) : (
              <p className="text-muted">Use the form to get in touch.</p>
            )}
            {phone && (
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted block mb-1">
                  Phone / Signal
                </span>
                <span className="text-ink">{phone}</span>
              </div>
            )}
            {location && (
              <div>
                <span className="font-mono text-[11px] uppercase tracking-wider text-muted block mb-1">
                  Based In
                </span>
                <span className="text-ink">{location}</span>
              </div>
            )}
          </aside>
        </div>
      </main>

      <SiteFooter journalistName={journalistName} footerText={footerText} />
    </div>
  );
}
