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
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        activeNav="contact"
        showPhotography={profile?.show_photography ?? true}
        showProfile={profile?.show_profile_page ?? true}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-10 animate-editorial-enter">
          <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight text-ink">
            Contact
          </h1>
          <p className="text-base md:text-lg text-muted mt-2 max-w-2xl">
            {contactIntro}
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-[1fr_300px]">
          <section className="rounded-2xl border border-hairline bg-white p-6 md:p-8 animate-editorial-enter animate-stagger-1">
            <h2 className="font-serif text-2xl font-medium text-ink mb-6">
              Send a message
            </h2>
            <ContactForm />
          </section>

          <aside className="rounded-2xl bg-manila p-6 md:p-7 self-start text-sm space-y-5 animate-editorial-enter animate-stagger-2">
            <h2 className="font-serif text-xl font-medium text-ink">
              Direct channels
            </h2>
            {email ? (
              <div>
                <span className="text-xs font-medium text-muted block mb-1">Email</span>
                <a href={`mailto:${email}`} className="text-accent font-medium hover:opacity-80 break-all">
                  {email}
                </a>
              </div>
            ) : (
              <p className="text-muted">Use the form to get in touch.</p>
            )}
            {phone && (
              <div>
                <span className="text-xs font-medium text-muted block mb-1">Phone / Signal</span>
                <span className="text-ink">{phone}</span>
              </div>
            )}
            {location && (
              <div>
                <span className="text-xs font-medium text-muted block mb-1">Based in</span>
                <span className="text-ink">{location}</span>
              </div>
            )}
          </aside>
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
