import type { TopicMeta } from '../types';

export const turingMachine: TopicMeta = {
  id: 'turing-machine',
  name: 'Turing Machine',
  short: 'A tape, a read-write head and a finite control: design machines and trace their configurations.',
  difficulty: 'Advanced',
  phase: 4,
  inNotes: true,
  sources: ['Endsem pp.73–89 (L5.1–5.4 and practice page)'],
  subtopics: [
    '7-tuple; δ : Q × Γ → Q × Γ × {L, R}; blank symbol B (also written □)',
    'Deterministic (standard) vs non-deterministic TM',
    'Transition-diagram notation a, X, R',
    'Instantaneous description x1 q x2 and the move ⊢',
    'TM compared with PDA',
    'Recursively enumerable (recognizable) vs recursive (decidable) languages; infinite-loop scenario',
  ],
  examples: [
    'bⁿgⁿ (n ≥ 1 and n ≥ 0); aⁿbⁿ; aⁿbⁿcᵐ; aⁿbⁿcⁿ; wcw; wwᴿ',
    'ID sequence for aabb',
    '2019 End: transition for the move a1a2a3 p a4 a5 ⊢ a1a2 q a3 X a5',
    'Practice: starts with 00 and ends with 1; aⁿ⁺²bⁿ',
  ],
  demos: ['Tape-and-head simulator with ID trace', 'Preset machines and an editable transition table', 'Step cap to detect infinite loops'],
  practiceTypes: ['Trace IDs', 'True/false (REL vs REC)', 'Multiple choice', 'Build a TM'],
  definitions: [
    { term: 'Turing machine', latex: String.raw`(Q,\Sigma,\Gamma,\delta,q_0,B,F)`, text: 'Seven-tuple with tape alphabet Γ and blank symbol B.' },
    { term: 'Transition function', latex: String.raw`\delta:Q\times\Gamma\to Q\times\Gamma\times\{L,R\}`, text: 'Read a symbol, write a symbol, move left or right.' },
    { term: 'Instantaneous description', latex: String.raw`ab\,q_1\,cd\ \vdash\ abe\,q_2\,d\iff\delta(q_1,c)=(q_2,e,R)`, text: 'The state is written just before the symbol under the head.' },
    { term: 'Recursively enumerable', text: 'Some TM accepts every string in L; on strings outside L it may halt in a non-final state or loop forever.' },
    { term: 'Recursive', text: 'Some halting TM accepts every string in L and rejects every other string.' },
  ],
  flags: ['Multi-tape and other TM variants are marked "not in syllabus" and are excluded. The Chomsky-hierarchy table (pp.86–87) is adjacent and will appear only as a revision card.'],
};
