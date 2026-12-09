import { Link, useLocation } from 'react-router-dom';
import { getTopic } from '../../topics';

interface Crumb {
  label: string;
  to?: string;
}

const AREA: Record<string, { label: string; to: string }> = {
  learn: { label: 'Learn', to: '/learn' },
  simulator: { label: 'Simulators', to: '/simulators' },
  simulators: { label: 'Simulators', to: '/simulators' },
  practice: { label: 'Practice', to: '/practice' },
  sources: { label: 'Sources and coverage', to: '/sources' },
};

export function buildCrumbs(pathname: string): Crumb[] {
  const [area, topicId] = pathname.split('/').filter(Boolean);
  const crumbs: Crumb[] = [{ label: 'Home', to: '/' }];
  const info = area ? AREA[area] : undefined;
  if (!info) return crumbs;
  const topic = getTopic(topicId);
  crumbs.push({ label: info.label, to: topic ? info.to : undefined });
  if (topic) crumbs.push({ label: topic.name });
  return crumbs;
}

export function Breadcrumbs() {
  const { pathname } = useLocation();
  const crumbs = buildCrumbs(pathname);
  if (crumbs.length < 2) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-5 text-sm text-mist-400">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {crumbs.map((c, i) => (
          <li key={`${c.label}-${i}`} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden="true">/</span>}
            {c.to ? (
              <Link to={c.to} className="hover:text-mist-100 hover:underline">{c.label}</Link>
            ) : (
              <span aria-current="page" className="text-mist-200">{c.label}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
