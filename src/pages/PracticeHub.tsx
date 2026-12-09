import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { Notice } from '../shared/ui/Notice';

export function PracticeHub() {
  return (
    <div>
      <h1 className="text-3xl font-bold">Practice</h1>
      <p className="mt-2 max-w-2xl text-mist-300">Topic-wise questions: multiple choice, true/false, trace-the-computation, and build-or-convert.</p>
      <div className="mt-5 max-w-2xl">
        <Notice title="No questions yet">
          Question banks arrive together with each topic's engine so that answers can be checked by running real computations. No scores are shown until you answer something.
        </Notice>
      </div>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {topics.map((t) => (
          <li key={t.id} className="panel p-5">
            <h2 className="text-lg font-semibold leading-snug">{t.name}</h2>
            <p className="mt-2 text-sm text-mist-300">{t.practiceTypes.join(', ')}</p>
            <Link to={`/practice/${t.id}`} className="btn-ghost mt-4">Open practice page</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
