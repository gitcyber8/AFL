import type { TopicMeta } from '../types';

export const dfa: TopicMeta = {
  id: 'dfa',
  name: 'Deterministic Finite Automata',
  short: 'Machines with exactly one move per state and symbol: design, trace and minimize them.',
  difficulty: 'Beginner',
  phase: 2,
  inNotes: true,
  sources: ['Midsem L1.4–1.9, 1.12, 1.15–1.16 (≈pp.9–32, 39–56)', 'Endsem p.11, p.47'],
  subtopics: [
    'Transition diagram, transition table, 5-tuple notation',
    'Initial, final and dead states; completeness',
    'Four-step DFA design method',
    'δ and the extended function δ*; language accepted by a DFA',
    'Product DFA for combined conditions',
    'Unreachable and dead states',
    'Distinguishable vs indistinguishable states',
    'Minimization by k-equivalence (partition method)',
  ],
  examples: [
    'Starts with 1; starts with 010; ends with 010; contains babba',
    '|w| = 2, |w| ≥ 2, |w| ≤ 2; |w| mod 2 = 0; |w| mod 3 ≠ 1',
    'na(w) mod 3 = 0; (na(w) − nb(w)) mod 3 = 0',
    'Binary strings divisible by 3; decimal strings divisible by 4',
    'Even number of a\'s and even number of b\'s; na mod 3 = 0 and nb mod 3 < 2',
    'Two worked minimization examples',
  ],
  demos: ['Step-through δ* simulator', 'Editable DFA builder', 'Product-DFA builder', 'Minimization partition stepper'],
  practiceTypes: ['Multiple choice', 'True/false', 'Trace δ*', 'Build a DFA (checked against test strings)', 'Minimize a DFA'],
  definitions: [
    { term: 'DFA', latex: String.raw`M=(Q,\Sigma,\delta,q_0,F),\quad \delta:Q\times\Sigma\to Q`, text: 'Exactly one transition from each state for every input symbol.' },
    { term: 'Language accepted', latex: String.raw`L(M)=\{w\in\Sigma^*:\delta^*(q_0,w)\in F\}`, text: 'The set of all strings that drive the machine from q0 into a final state.' },
    { term: 'Indistinguishable states', text: 'States p and q are indistinguishable when, for every string w, δ*(p,w) ∈ F implies δ*(q,w) ∈ F, and δ*(p,w) ∉ F implies δ*(q,w) ∉ F.' },
  ],
  flags: ['NFA and λ-NFA appear heavily in midsem but are outside your topic list; they are included only as a supporting step for the RE to DFA route.'],
};
