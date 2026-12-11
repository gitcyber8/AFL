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
  `rounded-lg px-3.5 py-1.5 text-sm font-medium transition-all ${
    isActive
      ? 'bg-gradient-to-r from-volt-500/25 to-iris-500/25 text-white border border-iris-400/40 shadow-[0_0_12px_rgba(139,108,255,0.25)]'
      : 'text-mist-300 hover:bg-ink-800/80 hover:text-white'
  }`;

function sidebarBase(pathname: string): 'learn' | 'simulator' | 'practice' | null {
  const area = pathname.split('/')[1];
  if (area === 'learn' || area === 'practice') return area;
  if (area === 'simulator' || area === 'simulators') return 'simulator';
  return null;
}

export function AppShell() {
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  const base = sidebarBase(pathname);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname]);

  const sidebar = base && (
    <nav aria-label="Topics" className="panel flex flex-col gap-1 p-2.5">
      <p className="px-2.5 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-mist-400">
        Syllabus Topics
      </p>
      {topics.map((t, idx) => (
        <NavLink
          key={t.id}
          to={`/${base}/${t.id}`}
          className={({ isActive }) =>
            `flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-medium leading-snug transition-all ${
              isActive
                ? 'border border-iris-400/50 bg-gradient-to-r from-iris-500/25 to-volt-500/15 text-white shadow-sm'
                : 'text-mist-300 hover:bg-ink-800/80 hover:text-white'
            }`
          }
        >
          <span className="font-mono text-[10px] text-mist-400">
            {String(idx + 1).padStart(2, '0')}
          </span>
          <span className="truncate">{t.name}</span>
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

      <header className="sticky top-0 z-30 border-b border-ink-600/60 bg-ink-950/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4">
          <Link
            to="/"
            className="group flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-white"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-xl border border-iris-400/50 bg-gradient-to-br from-volt-500/30 to-iris-500/30 shadow-[0_0_16px_rgba(139,108,255,0.35)] transition-transform group-hover:scale-105">
              <svg width="18" height="18" viewBox="0 0 32 32" aria-hidden="true">
                <circle cx="16" cy="16" r="12" fill="none" stroke="#4d8dff" strokeWidth="2.8" />
                <circle cx="16" cy="16" r="6" fill="none" stroke="#a58bff" strokeWidth="2.8" />
              </svg>
            </span>
            <span>Regex-Explore the infinite</span>
            <span className="hidden rounded-md border border-volt-400/40 bg-volt-500/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-volt-400 sm:inline">
              3D LAB
            </span>
          </Link>

          <nav aria-label="Primary" className="ml-4 hidden items-center gap-1.5 md:flex">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} className={linkClass}>
                {n.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <Link
              to="/simulator/dfa"
              className="hidden rounded-lg border border-iris-400/40 bg-iris-500/15 px-3 py-1.5 text-xs font-medium text-mist-100 transition-all hover:border-iris-400 hover:bg-iris-500/25 sm:inline-flex"
            >
              ⚡ Quick Launch Simulator
            </Link>
            <button
              type="button"
              className="btn-ghost !px-3 !py-1.5 md:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              onClick={() => setOpen((o) => !o)}
            >
              {open ? 'Close' : 'Menu'}
            </button>
          </div>
        </div>

        {open && (
          <div
            id="mobile-menu"
            className="max-h-[75vh] overflow-y-auto border-t border-ink-600/60 px-4 py-3 md:hidden"
          >
            <nav aria-label="Primary mobile" className="mb-3 flex flex-wrap gap-1.5">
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

      <div className="mx-auto flex max-w-7xl gap-7 px-4 py-6">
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