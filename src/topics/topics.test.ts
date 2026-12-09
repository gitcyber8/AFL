import { describe, expect, it } from 'vitest';
import katex from 'katex';
import { getTopic, topics } from './index';
import { buildCrumbs } from '../shared/ui/Breadcrumbs';

const REQUIRED = [
  'dfa', 'turing-machine', 'pda', 'regular-expressions', 'closure-regular',
  'closure-cfl', 'pumping-cfl', 'cnf', 'gnf', 'regular-languages',
];

describe('topic registry', () => {
  it('contains every required topic exactly once', () => {
    expect(topics.map((t) => t.id).sort()).toEqual([...REQUIRED].sort());
  });

  it('flags topics with no source in the notes', () => {
    expect(topics.filter((t) => !t.inNotes).map((t) => t.id)).toEqual(['cnf']);
    for (const t of topics.filter((x) => x.inNotes)) expect(t.sources.length).toBeGreaterThan(0);
  });

  it('has KaTeX-valid definitions', () => {
    for (const t of topics) for (const d of t.definitions) {
      if (d.latex) expect(() => katex.renderToString(d.latex!, { throwOnError: true })).not.toThrow();
    }
  });

  it('looks topics up by id', () => {
    expect(getTopic('dfa')?.name).toMatch(/Finite/);
    expect(getTopic('nope')).toBeUndefined();
  });
});

describe('breadcrumbs', () => {
  it('builds trail for a simulator page', () => {
    expect(buildCrumbs('/simulator/pda').map((c) => c.label)).toEqual(['Home', 'Simulators', 'Pushdown Automata']);
  });
  it('is just Home on the home page', () => {
    expect(buildCrumbs('/')).toHaveLength(1);
  });
});
