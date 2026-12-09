import type { TopicMeta } from '../types';

export const pda: TopicMeta = {
  id: 'pda',
  name: 'Pushdown Automata',
  short: 'A finite automaton plus one stack: push, pop, skip, and accept context-free languages.',
  difficulty: 'Intermediate',
  phase: 3,
  inNotes: true,
  sources: ['Endsem pp.42–56 (PDA)', 'Endsem pp.68–71 (CFG to PDA)'],
  subtopics: [
    'PDA = FA + 1 stack; stack start symbol Z0; no overflow or underflow',
    'DPDA vs NPDA; 7-tuple; the two DPDA restrictions',
    'Push, pop and skip operations; transition notation',
    'Instantaneous description (q, w, u) and the move ⊢',
    'Acceptance by final state and by empty stack',
    'PDAs for regular languages and for context-free languages',
    'CFG to PDA with three states, using GNF',
  ],
  examples: [
    'ab*, na(w) even, ends with ab',
    'aⁿbⁿ (n ≥ 1 and n ≥ 0); aⁿb²ⁿ in two ways',
    'aⁿbⁿcᵐ; aⁿ⁺ᵐbⁿcᵐ; aⁿ⁺ᵐbᵐcⁿ',
    'na(w) = nb(w); wcwᴿ; wwᴿ',
    'ID traces for aabb (accepted) and aaabb (rejected)',
    'Three deliberately wrong state merges for aⁿbⁿ',
  ],
  demos: ['PDA simulator with tape, stack and ID trace', 'Why-merging-fails demo (abab wrongly accepted)', 'CFG to PDA generator'],
  practiceTypes: ['Trace IDs', 'Multiple choice', 'True/false', 'Build a PDA', 'Convert a CFG'],
  definitions: [
    { term: 'PDA', latex: String.raw`(Q,\Sigma,\Gamma,\delta,q_0,Z_0,F)`, text: 'Seven-tuple; stack alphabet Γ and stack start symbol Z0.' },
    { term: 'DPDA transition function', latex: String.raw`\delta:Q\times(\Sigma\cup\{\lambda\})\times\Gamma\to Q\times\Gamma^*`, text: 'At most one choice per configuration.' },
    { term: 'NPDA transition function', latex: String.raw`\delta:Q\times(\Sigma\cup\{\lambda\})\times\Gamma\to 2^{Q\times\Gamma^*}`, text: 'A set of possible moves. A PDA is non-deterministic by default.' },
    { term: 'Move', latex: String.raw`(q_1,aw,bx)\vdash(q_2,w,yx)\iff\delta(q_1,a,b)=(q_2,y)`, text: 'The stack is written with its top on the left.' },
    { term: 'Acceptance by final state', latex: String.raw`(q_0,w,Z_0)\vdash_M(q_f,\lambda,Z_0),\ q_f\in F`, text: 'In these notes the stack must be back to Z0 at acceptance.' },
    { term: 'Acceptance by empty stack', latex: String.raw`(q_0,w,Z_0)\vdash_M(q,\lambda,\lambda)`, text: 'The two acceptance styles are equivalent in power.' },
  ],
  flags: [
    'PDA to CFG is marked "not in syllabus" in the notes and is excluded.',
    'The practice page asks for PDAs for aⁿbⁿcⁿ and ww; the notes later prove both are not context-free, so the app treats this as a lesson.',
    'ε appears in the regular-language PDA examples; TOC LAB uses λ throughout.',
  ],
};
