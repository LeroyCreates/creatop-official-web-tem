import { Link, useLocation } from 'react-router-dom';
import { Navbar } from '@/components/Navbar';
import { BookOpen, Compass, LayoutTemplate, Search, FileText } from 'lucide-react';
import type { ReactNode } from 'react';

const resourceLinks = [
  { label: 'Blog',      icon: BookOpen,       to: '/resources/blog' },
  { label: 'Guides',    icon: Compass,        to: '/resources/guides' },
  { label: 'Templates', icon: LayoutTemplate, to: '/resources/templates' },
  { label: 'Compare',   icon: Search,         to: '/resources/compare' },
  { label: 'Examples',  icon: FileText,       to: '/resources/examples' },
];

export const ResourcesLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();

  return (
    <>
      <Navbar />
      <div className="flex min-h-screen pt-20">

        {/* Left Sidebar */}
        <aside className="hidden lg:flex flex-col fixed left-0 top-20 bottom-0 w-52 border-r border-border bg-background z-30 overflow-y-auto">
          <div className="flex flex-col gap-1 px-3 py-5">
            <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/60">
              Resources
            </p>
            {resourceLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`flex items-center gap-2.5 w-full rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  location.pathname.startsWith(item.to)
                    ? 'bg-primary/10 text-primary'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            ))}
          </div>
        </aside>

        {/* Main content */}
        <main className="flex-1 min-w-0 lg:ml-52">
          {children}
        </main>
      </div>
    </>
  );
};
