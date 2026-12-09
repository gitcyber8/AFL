import type { TopicMeta } from '../types';

export const regularLanguages: TopicMeta = {
  id: 'regular-languages',
  name: 'Regular Languages',
  short: 'One class, three descriptions: finite automata, regular expressions and regular grammars.',
  difficulty: 'Intermediate',
  phase: 2,
  inNotes: true,
  sources: ['Midsem L2.1 and L1.1–1.3 (strings, languages)', 'Midsem L2.8–2.9 (pumping lemma)', 'Endsem pp.1–15 (grammars)'],
  subtopics: [
    'Language regular iff a finite automaton accepts it',
    'Alphabets, strings and operations on languages',
    'Regular grammar = right linear or left linear grammar; linear grammar',
    'RL to RG; RG to FA; RG to RE',
    'RLG to LLG and LLG to RLG using the reversed automaton',
    'Pumping lemma for regular languages (w = xyz, |xy| ≤ p, |y| ≥ 1)',
  ],
  examples: [
    'Show {aw : w ∈ {a,b}*} is regular',
    'RG for a⁺, (a+b)*, na and nb both even, (na − nb) odd',
    'RLG to LLG: strings starting with a; the previous-year question',
    'Non-regular languages: aⁿbⁿ, aⁿbᵐ with n ≠ m, a^p with p prime, ww',
  ],
  demos: ['Grammar classifier (RLG / LLG / LG / not regular)', 'FA and RG converter', 'RLG and LLG converter'],
  practiceTypes: ['Classify a grammar', 'Convert between forms', 'True/false', 'Build a regular grammar'],
  definitions: [
    { term: 'Right linear grammar', latex: String.raw`V\to T^*V\mid T^*`, text: 'Every production has at most one variable, at the right end.' },
    { term: 'Left linear grammar', latex: String.raw`V\to VT^*\mid T^*`, text: 'Every production has at most one variable, at the left end.' },
    { term: 'Linear grammar', text: 'At most one variable on the right-hand side of any production, in any position.' },
    { term: 'Pumping lemma (RL)', latex: String.raw`w=xyz,\ |xy|\le p,\ |y|\ge 1,\ xy^iz\in L\ \ (i\ge 0)`, text: 'Used to prove that a language is not regular.' },
  ],
  flags: ['The pumping lemma for RL sits in the midsem notes under regular languages; you only listed the CFL version, so including it was your decision (approved).'],
};
