

import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { Notice } from '../shared/ui/Notice';

export function SimulatorsHub() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Simulators</h1>
      <p className="mt-2 max-w-2xl text-mist-300">
        Interactive step-by-step workspaces for all ten syllabus topics, using the notation of your course notes.
      </p>
      <div className="mt-5 max-w-2xl">
        <Notice title="All ten simulator engines are live">
          Choose any topic below to trace automata, convert grammars, run PDAs and Turing machines, or test pumping decompositions step by step.
        </Notice>
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {topics.map((t) => (
          <li key={t.id} className="panel p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-semibold leading-snug">{t.name}</h2>
              <span className="chip shrink-0 border-volt-400/50 text-volt-400">Live</span>
            </div>
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-mist-300 marker:text-iris-400">
              {t.demos.map((d) => <li key={d}>{d}</li>)}
            </ul>
            <Link to={`/simulator/${t.id}`} className="btn-primary mt-4">Open simulator</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}