import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowRight,
  Award,
  Briefcase,
  ExternalLink,
  GraduationCap,
  Mail,
  MapPin,
} from 'lucide-react';
import Reveal from '@/components/Reveal';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { formatPeriod, getProfile } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  if (profile?.show_profile_page === false) {
    return { title: 'Not Found' };
  }
  const name = profile?.journalist_name || profile?.site_name || 'Profile';
  return {
    title: 'Profile',
    description: profile?.positioning_line || `Biography, experience, and achievements of ${name}.`,
  };
}

interface ProfileEntryItem {
  id: number;
  title: string;
  organisation?: string | null;
  logo_url?: string | null;
  location?: string | null;
  period_start?: string | null;
  period_end?: string | null;
  description?: string | null;
}

interface SocialLinkItem {
  platform?: string;
  label?: string;
  url?: string;
}

export default async function ProfilePage() {
  const profile = await getProfile();

  if (profile?.show_profile_page === false) {
    notFound();
  }

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const positioningLine =
    profile?.positioning_line ||
    'Independent investigations, long-form reporting, and public-interest dispatches.';
  const headerTagline = profile?.header_tagline || 'Independent Archive';
  const footerText = profile?.footer_text || 'Published independently.';
  const bio =
    profile?.bio ||
    'Independent archive and portfolio of published investigations, features, and public-interest reporting.';
  const portraitUrl = profile?.portrait_url || null;

  const showPhotography = profile?.show_photography ?? true;
  const showProfile = profile?.show_profile_page ?? true;
  const showAchievements = profile?.show_achievements ?? true;

  const careerEntries = (profile?.career || []) as ProfileEntryItem[];
  const educationEntries = (profile?.education || []) as ProfileEntryItem[];
  const recognitionEntries = showAchievements
    ? ((profile?.recognition || []) as ProfileEntryItem[])
    : [];
  const socialLinks = ((profile?.social_links || []) as SocialLinkItem[]).filter(
    (item) => item && typeof item.url === 'string' && item.url.trim().length > 0
  );
  const contactDetails = profile?.contact_details ?? {};
  const email = typeof contactDetails.email === 'string' ? contactDetails.email : '';
  const location = typeof contactDetails.location === 'string' ? contactDetails.location : '';

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        positioningLine={positioningLine}
        headerTagline={headerTagline}
        activeNav="profile"
        showPhotography={showPhotography}
        showProfile={showProfile}
      />

      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16 space-y-14">
        {/* Hero / Biography */}
        <section className="rounded-3xl border border-hairline bg-white p-6 sm:p-10 animate-editorial-enter">
          <div className={portraitUrl ? 'grid gap-8 md:grid-cols-12 md:items-center' : ''}>
            {portraitUrl && (
              <div className="md:col-span-4">
                <div className="aspect-square max-w-[280px] mx-auto rounded-2xl overflow-hidden border border-hairline bg-manila shadow-sm">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={portraitUrl}
                    alt={journalistName}
                    className="w-full h-full object-cover object-top"
                  />
                </div>
              </div>
            )}

            <div className={portraitUrl ? 'md:col-span-8 space-y-4' : 'space-y-4'}>
              <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                {headerTagline}
              </p>
              <h1 className="font-serif text-3xl sm:text-4xl md:text-5xl font-medium tracking-tight text-ink">
                {journalistName}
              </h1>
              <p className="text-base sm:text-lg text-ink/85 font-medium leading-relaxed">
                {positioningLine}
              </p>
              <p className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-line">
                {bio}
              </p>

              <div className="pt-3 flex flex-wrap items-center gap-3 text-sm">
                <Link
                  href="/archive"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-paper font-medium hover:bg-accent transition-colors"
                >
                  <span>Read published work</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-manila text-ink font-medium hover:bg-hairline transition-colors"
                >
                  <Mail className="w-4 h-4" />
                  <span>Contact</span>
                </Link>
                {location && (
                  <span className="inline-flex items-center gap-1.5 text-xs text-muted px-2">
                    <MapPin className="w-3.5 h-3.5 text-accent" />
                    <span>{location}</span>
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Experience */}
        {careerEntries.length > 0 && (
          <Reveal>
          <section className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-hairline">
              <Briefcase className="w-5 h-5 text-accent" />
              <h2 className="font-serif text-2xl font-medium text-ink">Experience</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {careerEntries.map((entry) => {
                const period = formatPeriod(entry.period_start ?? null, entry.period_end ?? null);
                return (
                  <article
                    key={entry.id}
                    className="rounded-2xl border border-hairline bg-white p-6 flex items-start gap-4"
                  >
                    {entry.logo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.logo_url}
                        alt={entry.organisation || entry.title}
                        className="w-11 h-11 rounded-xl object-contain bg-paper border border-hairline p-1.5 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-lg font-medium text-ink">{entry.title}</h3>
                        {period && (
                          <span className="text-xs font-medium text-muted shrink-0">{period}</span>
                        )}
                      </div>
                      {(entry.organisation || entry.location) && (
                        <p className="text-sm text-accent font-medium">
                          {[entry.organisation, entry.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {entry.description && (
                        <p className="text-sm text-muted leading-relaxed pt-1">{entry.description}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* Achievements & Recognition */}
        {showAchievements && recognitionEntries.length > 0 && (
          <Reveal>
          <section className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-hairline">
              <Award className="w-5 h-5 text-accent" />
              <h2 className="font-serif text-2xl font-medium text-ink">
                Achievements & Recognition
              </h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {recognitionEntries.map((entry) => {
                const period = formatPeriod(entry.period_start ?? null, entry.period_end ?? null);
                return (
                  <article
                    key={entry.id}
                    className="rounded-2xl border border-hairline bg-manila/60 p-6 flex items-start gap-4"
                  >
                    {entry.logo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.logo_url}
                        alt={entry.organisation || entry.title}
                        className="w-11 h-11 rounded-xl object-contain bg-paper border border-hairline p-1.5 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-lg font-medium text-ink">{entry.title}</h3>
                        {period && (
                          <span className="text-xs font-medium text-muted shrink-0">{period}</span>
                        )}
                      </div>
                      {(entry.organisation || entry.location) && (
                        <p className="text-sm text-accent font-medium">
                          {[entry.organisation, entry.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {entry.description && (
                        <p className="text-sm text-muted leading-relaxed pt-1">{entry.description}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* Education */}
        {educationEntries.length > 0 && (
          <Reveal>
          <section className="space-y-5">
            <div className="flex items-center gap-2.5 pb-3 border-b border-hairline">
              <GraduationCap className="w-5 h-5 text-accent" />
              <h2 className="font-serif text-2xl font-medium text-ink">Education</h2>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              {educationEntries.map((entry) => {
                const period = formatPeriod(entry.period_start ?? null, entry.period_end ?? null);
                return (
                  <article
                    key={entry.id}
                    className="rounded-2xl border border-hairline bg-white p-6 flex items-start gap-4"
                  >
                    {entry.logo_url && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={entry.logo_url}
                        alt={entry.organisation || entry.title}
                        className="w-11 h-11 rounded-xl object-contain bg-paper border border-hairline p-1.5 shrink-0"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-lg font-medium text-ink">{entry.title}</h3>
                        {period && (
                          <span className="text-xs font-medium text-muted shrink-0">{period}</span>
                        )}
                      </div>
                      {(entry.organisation || entry.location) && (
                        <p className="text-sm text-accent font-medium">
                          {[entry.organisation, entry.location].filter(Boolean).join(' · ')}
                        </p>
                      )}
                      {entry.description && (
                        <p className="text-sm text-muted leading-relaxed pt-1">{entry.description}</p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
          </Reveal>
        )}

        {/* Connect / Social */}
        {(email || socialLinks.length > 0) && (
          <section className="rounded-2xl bg-manila p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-serif text-xl font-medium text-ink">Connect & Press Links</h2>
              {email && (
                <p className="text-sm text-muted mt-1">
                  Direct inquiries:{' '}
                  <a
                    href={`mailto:${email}`}
                    className="text-accent font-medium hover:underline"
                  >
                    {email}
                  </a>
                </p>
              )}
            </div>
            {socialLinks.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((item, idx) => (
                  <a
                    key={`${item.url}-${idx}`}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-hairline bg-paper text-xs font-medium text-ink hover:border-accent hover:text-accent transition-colors"
                  >
                    <span>{item.label || item.platform || 'Link'}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                ))}
              </div>
            )}
          </section>
        )}
      </main>

      <SiteFooter
        journalistName={journalistName}
        footerText={footerText}
        showPhotography={showPhotography}
        showProfile={showProfile}
      />
    </div>
  );
}
