import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { sourceFlags } from '../data/flags';

export function Sources() {
  return (
    <div className="space-y-10">
      <header>
        <h1 className="text-3xl font-bold">Sources and coverage</h1>
        <p className="mt-2 max-w-2xl text-mist-300">
          Your midsem and endsem PDFs are the primary source. M means midsem, E means endsem. Midsem pages are approximate because that scan was read at low resolution.
        </p>
      </header>

      <section aria-labelledby="cov-h">
        <h2 id="cov-h" className="mb-4 text-xl font-semibold">Coverage by topic</h2>
        <ul className="grid gap-4 md:grid-cols-2">
          {topics.map((t) => (
            <li key={t.id} className="panel p-5">
              <h3 className="font-semibold"><Link to={`/learn/${t.id}`} className="hover:underline">{t.name}</Link></h3>
              <ul className="mt-2 space-y-1 text-sm text-mist-300">
                {t.sources.map((s) => <li key={s}>{s}</li>)}
              </ul>
              <p className="mt-3 text-sm text-mist-400">
                {t.inNotes ? `${t.subtopics.length} subtopics and ${t.examples.length} example groups taken from the notes.` : 'No source in the notes.'}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="flag-h">
        <h2 id="flag-h" className="mb-4 text-xl font-semibold">Differences and corrections</h2>
        <ul className="space-y-3">
          {sourceFlags.map((f) => (
            <li key={f.title} className="panel p-4">
              <h3 className="font-medium">{f.title}</h3>
              <p className="mt-1 text-sm text-mist-300">{f.detail}</p>
              <p className="mt-1 text-sm text-volt-400">How TOC LAB handles it: {f.handling}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="scope-h" className="panel p-5">
        <h2 id="scope-h" className="text-xl font-semibold">Scope decisions</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-mist-200 marker:text-iris-400">
          <li>NFA and λ-NFA appear only as a supporting step for RE to DFA.</li>
          <li>Context-free grammar basics appear as a short recap inside GNF, CNF and CFL closure. Ambiguity and precedence are excluded.</li>
          <li>The pumping lemma for regular languages is included under Regular Languages.</li>
          <li>Chomsky Normal Form is not in the notes and is labelled as added by TOC LAB.</li>
          <li>Recursively enumerable and recursive languages are included under Turing Machine. The Chomsky hierarchy is a revision card only.</li>
        </ul>
      </section>
    </div>
  );
}
