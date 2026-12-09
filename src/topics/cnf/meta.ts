import type { TopicMeta } from '../types';

export const cnf: TopicMeta = {
  id: 'cnf',
  name: 'Chomsky Normal Form',
  short: 'Rewrite any context-free grammar so every production is A → BC or A → a.',
  difficulty: 'Intermediate',
  phase: 3,
  inNotes: false,
  sources: ['Not found in either PDF'],
  subtopics: [],
  examples: [],
  demos: ['Step-by-step CNF converter (planned)'],
  practiceTypes: ['Convert a grammar', 'Multiple choice', 'True/false'],
  definitions: [],
  flags: [
    'CNF is not covered in the midsem or endsem notes. Per your approval it will be built as a clearly labelled "not in your notes" module with standard textbook content, reusing the λ- and unit-production removal shown in the GNF pages.',
  ],
};
