import type { TopicMeta } from '../types';

export const gnf: TopicMeta = {
  id: 'gnf',
  name: 'Greibach Normal Form',
  short: 'Productions that start with one terminal followed by variables, used to build a PDA from a grammar.',
  difficulty: 'Intermediate',
  phase: 3,
  inNotes: true,
  sources: ['Endsem p.68 (definition)', 'Endsem pp.69–71 (examples inside CFG to PDA)'],
  subtopics: [
    'GNF: one variable produces one terminal followed by any number of variables',
    'Remove λ-productions (nullable variables)',
    'Remove unit productions',
    'Substitute leading variables',
    'Replace inner terminals by new variables (V1 → a, V2 → b)',
  ],
  examples: [
    'S → aSA | a, A → bB, B → b (already in GNF)',
    'S → abSb | λ  becomes  S → aV1SV1 | aV1V1 | λ, V1 → b',
    'S → ABa | aAA, A → aBb | b, B → bBa | A',
  ],
  demos: ['Step-by-step GNF converter showing each rewrite', 'Feeds the CFG to PDA generator'],
  practiceTypes: ['Convert to GNF', 'Which step comes next', 'True/false'],
  definitions: [
    { term: 'GNF', text: 'Each production has one variable on the left and, on the right, one terminal followed by any number of variables.' },
  ],
  flags: ['The notes show no left-recursion elimination or general conversion algorithm, only the three worked examples above.'],
};
