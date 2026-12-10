'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BarChart3,
  Camera,
  ExternalLink,
  FileText,
  FolderOpen,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Mail,
  Newspaper,
  SearchCheck,
  Settings,
  Tag,
  Tags,
  User,
  Users,
} from 'lucide-react';
import { api } from '@/lib/api';
import { AdminFeedbackProvider } from '@/components/admin/AdminFeedbackProvider';
import ThemeToggle from '@/components/ThemeToggle';

const navigation = [
  { name: 'Dashboard', href: '/admin', icon: LayoutDashboard },
  { name: 'Articles', href: '/admin/articles', icon: FileText },
  { name: 'Case Files', href: '/admin/case-files', icon: FolderOpen },
  { name: 'Profile', href: '/admin/profile', icon: User },
  { name: 'Photography', href: '/admin/photography', icon: Camera },
  { name: 'Media', href: '/admin/media', icon: ImageIcon },
  { name: 'Categories', href: '/admin/categories', icon: Tag },
  { name: 'Tags', href: '/admin/tags', icon: Tags },
  { name: 'Publications', href: '/admin/publications', icon: Newspaper },
  { name: 'Subscribers', href: '/admin/subscribers', icon: Users },
  { name: 'Newsletter', href: '/admin/newsletter', icon: Mail },
  { name: 'Settings', href: '/admin/settings', icon: Settings },
  { name: 'SEO Manager', href: '/admin/seo', icon: SearchCheck },
  { name: 'Analytics', href: '/admin/analytics', icon: BarChart3 },
];

interface AdminUser {
  id: number;
  name: string;
  email: string;
  two_factor_enabled: boolean;
}

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const isLoginPage = pathname === '/admin/login';
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (isLoginPage) {
      setLoading(false);
      return;
    }

    setLoading(true);
    api.getUser()
      .then((response) => setUser(response.data))
      .catch(() => {
        setUser(null);
        router.push('/admin/login');
      })
      .finally(() => setLoading(false));
  }, [isLoginPage, router]);

  if (isLoginPage) {
    return <>{children}</>;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-paper flex items-center justify-center">
        <div className="text-sm text-muted">Loading studio...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const handleLogout = async () => {
    try {
      await api.logout();
      router.push('/admin/login');
      router.refresh();
    } catch {
      router.push('/admin/login');
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen bg-paper font-sans text-ink">
      <header className="border-b border-hairline bg-paper/85 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center justify-between h-16 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Link href="/admin" className="font-serif text-xl font-semibold text-ink">
              Editorial Studio
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-secondary text-xs py-2 px-3 rounded-full"
            >
              <span>View site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <span className="text-sm text-muted hidden md:block px-2">
              {user.name}
            </span>
            <button
              onClick={handleLogout}
              className="btn btn-secondary text-xs py-2 px-3 rounded-full"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>

        {/* Mobile nav tabs */}
        <nav className="md:hidden border-t border-hairline overflow-x-auto">
          <ul className="flex gap-1.5 px-4 py-2" role="tablist">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href);
              return (
                <li key={item.name} role="presentation">
                  <Link
                    href={item.href}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium whitespace-nowrap rounded-full transition-colors ${
                      isActive
                        ? 'bg-ink text-paper'
                        : 'text-muted hover:bg-manila hover:text-ink'
                    }`}
                    role="tab"
                    aria-selected={isActive}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden md:block w-60 border-r border-hairline bg-white/70 min-h-[calc(100vh-4rem)] sticky top-16">
          <nav className="p-3 space-y-1" aria-label="Admin navigation">
            {navigation.map((item) => {
              const Icon = item.icon;
              const isActive =
                item.href === '/admin'
                  ? pathname === '/admin'
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`flex items-center gap-3 px-3.5 py-2.5 text-sm rounded-xl transition-colors ${
                    isActive
                      ? 'bg-manila text-ink font-semibold'
                      : 'text-muted hover:bg-manila/60 hover:text-ink font-medium'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${isActive ? 'text-accent' : 'text-muted'}`} />
                  <span>{item.name}</span>
                </Link>
              );
            })}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 md:p-8 overflow-x-hidden">
          <AdminFeedbackProvider>{children}</AdminFeedbackProvider>
        </main>
      </div>
    </div>
  );
}
