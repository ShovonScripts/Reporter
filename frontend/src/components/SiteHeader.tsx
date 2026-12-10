'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Menu, Search, X } from 'lucide-react';
import SearchCommandModal from '@/components/SearchCommandModal';
import ThemeToggle from '@/components/ThemeToggle';

interface SiteHeaderProps {
  journalistName?: string;
  positioningLine?: string;
  headerTagline?: string;
  activeNav?: 'home' | 'archive' | 'case-files' | 'photography' | 'profile' | 'contact';
  showPhotography?: boolean;
  showProfile?: boolean;
  compact?: boolean;
}

export default function SiteHeader({
  journalistName = 'Editorial Archive',
  activeNav = 'home',
  showPhotography = true,
  showProfile = true,
}: SiteHeaderProps) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const navLinkClass = (active: boolean) =>
    `px-3.5 py-2 rounded-full text-sm font-medium transition-colors min-h-[40px] inline-flex items-center ${
      active
        ? 'bg-ink text-paper'
        : 'text-muted hover:text-ink hover:bg-manila'
    }`;

  return (
    <>
      <header className="sticky top-0 z-40 backdrop-blur-md bg-paper/85 border-b border-hairline/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="font-serif text-xl sm:text-2xl font-semibold tracking-tight text-ink hover:opacity-80 transition-opacity"
          >
            {journalistName}
          </Link>

          {/* Desktop Navigation */}
          <nav aria-label="Primary" className="hidden md:flex items-center gap-1.5 font-sans">
            <Link href="/archive" className={navLinkClass(activeNav === 'archive')}>
              Archive
            </Link>
            <Link href="/#case-files" className={navLinkClass(activeNav === 'case-files')}>
              Case files
            </Link>
            {showPhotography && (
              <Link href="/photography" className={navLinkClass(activeNav === 'photography')}>
                Photography
              </Link>
            )}
            {showProfile && (
              <Link href="/profile" className={navLinkClass(activeNav === 'profile')}>
                Profile
              </Link>
            )}
            <Link href="/contact" className={navLinkClass(activeNav === 'contact')}>
              Contact
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="ml-2 inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-manila hover:bg-hairline/80 text-sm text-muted hover:text-ink transition-colors cursor-pointer min-h-[40px]"
              aria-label="Search archive"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Search</span>
              <kbd className="hidden lg:inline-block text-[11px] px-1.5 py-0.5 rounded bg-white/80 text-muted border border-hairline">
                ⌘K
              </kbd>
            </button>
            <ThemeToggle className="ml-1 min-h-[40px] min-w-[40px]" />
          </nav>

          {/* Mobile Controls */}
          <div className="flex md:hidden items-center gap-2">
            <ThemeToggle className="p-2.5" />
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2.5 rounded-full bg-manila text-ink cursor-pointer"
              aria-label="Search archive"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="p-2.5 rounded-full bg-manila text-ink cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="md:hidden border-t border-hairline bg-paper px-4 py-3 space-y-1 font-sans"
          >
            <Link
              href="/archive"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-manila"
            >
              Archive
            </Link>
            <Link
              href="/#case-files"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-manila"
            >
              Case files
            </Link>
            {showPhotography && (
              <Link
                href="/photography"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-manila"
              >
                Photography
              </Link>
            )}
            {showProfile && (
              <Link
                href="/profile"
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-manila"
              >
                Profile
              </Link>
            )}
            <Link
              href="/contact"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2.5 rounded-xl text-sm font-medium text-ink hover:bg-manila"
            >
              Contact
            </Link>
          </nav>
        )}
      </header>

      <SearchCommandModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
