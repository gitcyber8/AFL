import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { Notice } from '../shared/ui/Notice';
import { Tilt3D } from '../shared/ui/Tilt3D';

export function SimulatorsHub() {
  return (
    <div>
      <h1 className="text-3xl font-bold sm:text-4xl">Interactive 3D Simulators</h1>
      <p className="mt-2 max-w-2xl text-mist-300">
        Step-by-step animated workspaces for all ten syllabus topics — trace strings, ask random exam questions, or build machines from scratch.
      </p>
      <div className="mt-5 max-w-2xl">
        <Notice title="All ten simulator engines are live">
          Choose any topic below to watch animated state transitions, PDA stacks, Turing machine tapes, and grammar conversions.
        </Notice>
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {topics.map((t, idx) => (
          <li key={t.id}>
            <Tilt3D intensity={5} className="h-full">
              <div className="panel flex h-full flex-col p-5 transition-colors hover:border-iris-400/70">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-lg bg-iris-500/20 px-2 py-1 font-mono text-xs font-semibold text-iris-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <h2 className="text-lg font-semibold leading-snug">{t.name}</h2>
                  </div>
                  <span className="chip shrink-0 border-volt-400/50 text-volt-400">Live</span>
                </div>
                <ul className="mt-3 flex-1 list-disc space-y-1 pl-5 text-sm text-mist-300 marker:text-iris-400">
                  {t.demos.map((d) => <li key={d}>{d}</li>)}
                </ul>
                <Link to={`/simulator/${t.id}`} className="btn-primary mt-4 w-fit">
                  Open Simulator →
                </Link>
              </div>
            </Tilt3D>
          </li>
        ))}
      </ul>
    </div>
  );
}