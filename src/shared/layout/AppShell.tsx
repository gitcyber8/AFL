import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { topics } from '../../topics';
import { Breadcrumbs } from '../ui/Breadcrumbs';

const NAV = [
  { to: '/learn', label: 'Learn' },
  { to: '/simulators', label: 'Simulators' },
  { to: '/practice', label: 'Practice' },
  { to: '/sources', label: 'Sources' },
];

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-md px-3 py-1.5 text-sm transition-colors ${
    isActive
      ? 'bg-ink-700 text-white'
      : 'text-mist-300 hover:text-white'
  }`;

function sidebarBase(
  pathname: string
): 'learn' | 'simulator' | 'practice' | null {
  const area = pathname.split('/')[1];

  if (area === 'learn' || area === 'practice') return area;
  if (area === 'simulator' || area === 'simulators') return 'simulator';

  return null;
}

export function AppShell() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const base = sidebarBase(pathname);

  // Close mobile menu when route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Scroll to top when route changes
  useEffect(() => {
    window.scrollTo({
      top: 0,
      left: 0,
      behavior: 'instant',
    });
  }, [pathname]);

  const sidebar = base && (
    <nav aria-label="Topics" className="flex flex-col gap-0.5">
      <p className="px-3 pb-2 text-xs text-mist-400">
        Topics
      </p>

      {topics.map((t) => (
        <NavLink
          key={t.id}
          to={`/${base}/${t.id}`}
          className={({ isActive }) =>
            `rounded-md px-3 py-2 text-sm leading-snug transition-colors ${
              isActive
                ? 'bg-iris-500/20 text-white'
                : 'text-mist-300 hover:bg-ink-800 hover:text-white'
            }`
          }
        >
          {t.name}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-volt-500 focus:px-3 focus:py-2"
      >
        Skip to content
      </a>

      <header className="sticky top-0 z-30 border-b border-ink-600/60 bg-ink-950/85 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-4 px-4">
          <Link
            to="/"
            className="flex items-center gap-2 font-display text-lg font-bold tracking-tight"
          >
            <svg width="22" height="22" viewBox="0 0 32 32" aria-hidden="true">
              <circle cx="16" cy="16" r="12" fill="none" stroke="#4d8dff" strokeWidth="2.5" />
              <circle cx="16" cy="16" r="6.5" fill="none" stroke="#8b6cff" strokeWidth="2.5" />
            </svg>
            TOC LAB
          </Link>

          <nav aria-label="Primary" className="ml-2 hidden items-center gap-1 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>

          <button
            type="button"
            className="btn-ghost ml-auto !px-3 !py-1.5 md:hidden"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? 'Close menu' : 'Menu'}
          </button>
        </div>

        {open && (
          <div
            id="mobile-menu"
            className="max-h-[75vh] overflow-y-auto border-t border-ink-600/60 px-4 py-3 md:hidden"
          >
            <nav aria-label="Primary mobile" className="mb-3 flex flex-wrap gap-1">
              {NAV.map((n) => (
                <NavLink key={n.to} to={n.to} className={linkClass}>
                  {n.label}
                </NavLink>
              ))}
            </nav>
            {sidebar}
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-7xl gap-8 px-4 py-6">
        {sidebar && (
          <aside className="sticky top-20 hidden h-[calc(100vh-6rem)] w-60 shrink-0 overflow-y-auto lg:block">
            {sidebar}
          </aside>
        )}

        <main id="main" className="min-w-0 flex-1">
          <Breadcrumbs />
          <Outlet />
        </main>
      </div>
    </div>
  );
}