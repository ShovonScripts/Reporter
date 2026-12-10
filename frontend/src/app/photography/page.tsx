import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import PhotographyGallery from '@/components/PhotographyGallery';
import SiteFooter from '@/components/SiteFooter';
import SiteHeader from '@/components/SiteHeader';
import { getPhotographs, getProfile } from '@/lib/server-api';

export const dynamic = 'force-dynamic';

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  if (profile?.show_photography === false) {
    return { title: 'Not Found' };
  }
  return {
    title: 'Photography',
    description: 'Field photography, documentary frames, and visual dispatches.',
  };
}

export default async function PhotographyPage() {
  const [profile, photographsRes] = await Promise.all([
    getProfile(),
    getPhotographs(),
  ]);

  if (profile?.show_photography === false || !photographsRes.enabled) {
    notFound();
  }

  const journalistName = profile?.journalist_name || profile?.site_name || 'Editorial Archive';
  const positioningLine =
    profile?.positioning_line ||
    'Independent investigations, long-form reporting, and public-interest dispatches.';
  const headerTagline = profile?.header_tagline || 'Independent Archive';
  const footerText = profile?.footer_text || 'Published independently.';

  const showPhotography = profile?.show_photography ?? true;
  const showProfile = profile?.show_profile_page ?? true;

  return (
    <div className="min-h-screen bg-paper text-ink font-sans flex flex-col">
      <SiteHeader
        journalistName={journalistName}
        positioningLine={positioningLine}
        headerTagline={headerTagline}
        activeNav="photography"
        showPhotography={showPhotography}
        showProfile={showProfile}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-12 md:py-16">
        <div className="mb-10 animate-editorial-enter">
          <p className="text-xs font-semibold uppercase tracking-wider text-accent mb-2">
            Visual Dispatches
          </p>
          <h1 className="font-serif text-4xl md:text-5xl font-medium tracking-tight text-ink">
            Photography
          </h1>
          <p className="text-base md:text-lg text-muted mt-2 max-w-2xl">
            Documentary frames, field reporting moments, and visual evidence from ongoing and published work.
          </p>
        </div>

        <PhotographyGallery photographs={photographsRes.data} />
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
