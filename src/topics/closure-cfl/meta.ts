import type { TopicMeta } from '../types';

export const closureCfl: TopicMeta = {
  id: 'closure-cfl',
  name: 'Closure Properties of CFL',
  short: 'Union, concatenation, star and reversal keep a language context-free; intersection and complement do not.',
  difficulty: 'Intermediate',
  phase: 3,
  inNotes: true,
  sources: ['Endsem pp.62–67'],
  subtopics: [
    'Union, concatenation and Kleene star by grammar construction',
    'Reversal by reversing each production',
    'Intersection is not closed (counterexample via the pumping lemma)',
    'Complement is not closed (proof by contradiction using union and De Morgan)',
    'Difference is not closed',
    'Closed under intersection with a regular language',
  ],
  examples: [
    'L1 = aⁿbⁿ with L2 = wwᴿ: union and concatenation grammars',
    'aⁿbⁿcᵐ ∩ aⁿbᵐcᵐ = aⁿbⁿcⁿ',
    'aⁿbⁿ ∩ ((a+b)* − {a¹⁰b¹⁰}) = {aⁿbⁿ : n ≠ 10}',
  ],
  demos: ['Grammar combinator (union, concatenation, star, reverse) with sample strings', 'Intersection counterexample explorer'],
  practiceTypes: ['Multiple choice', 'True/false: closed or not', 'Construct the combined grammar'],
  definitions: [
    { term: 'Union', latex: String.raw`P_3=P_1\cup P_2\cup\{S_3\to S_1\mid S_2\}`, text: 'Assume V1 and V2 are disjoint; S3 is a fresh start variable.' },
    { term: 'Concatenation', latex: String.raw`P_3=P_1\cup P_2\cup\{S_3\to S_1S_2\}`, text: 'Same set-up as union.' },
    { term: 'Star closure', latex: String.raw`P_2=P_1\cup\{S_2\to S_1S_2\mid\lambda\}`, text: 'L(G2) = L(G1)*.' },
    { term: 'Reversal', latex: String.raw`S\to\alpha\ \text{replaced by}\ S\to\alpha^R`, text: 'Then L(G)ᴿ is also context-free.' },
  ],
  flags: ['The notes\' grammar for wwᴿ (S2 → aS2a | bS2b | a | b | λ) also generates odd palindromes. TOC LAB will use S → aSa | bSb | λ and mark it as a correction.'],
};
