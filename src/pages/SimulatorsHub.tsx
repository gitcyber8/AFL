import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { Notice } from '../shared/ui/Notice';

export function SimulatorsHub() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Simulators</h1>
      <p className="mt-2 max-w-2xl text-mist-300">Each topic gets its own simulator workspace with the same five panels.</p>
      <div className="mt-5 max-w-2xl">
        <Notice title="No simulator engines are built yet">
          The workspace layout is ready. Engines ship by phase: regular-language topics in phase 2, grammar and PDA topics in phase 3, Turing machines in phase 4.
        </Notice>
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {topics.map((t) => (
          <li key={t.id} className="panel p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold leading-snug">{t.name}</h2>
              <span className="chip shrink-0">Phase {t.phase}</span>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300 marker:text-iris-400">
              {t.demos.map((d) => <li key={d}>{d}</li>)}
            </ul>
            <Link to={`/simulator/${t.id}`} className="btn-ghost mt-4">Open workspace</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
