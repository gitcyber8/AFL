import type { TopicMeta } from '../types';

export const closureRegular: TopicMeta = {
  id: 'closure-regular',
  name: 'Closure Properties of Regular Languages',
  short: 'Which operations keep a language regular, with constructive and non-constructive proofs.',
  difficulty: 'Intermediate',
  phase: 2,
  inNotes: true,
  sources: ['Midsem L2.9–2.10 (≈pp.95–102)'],
  subtopics: [
    'Union: product construction, RE proof, De Morgan proof',
    'Concatenation and star closure (RE proofs)',
    'Complement: swap final and non-final states of a complete DFA',
    'Intersection: product construction with F̂ = F1 × F2',
    'Difference: L1 − L2 = L1 ∩ complement of L2',
    'Reversal: reverse transitions, swap initial and final, add a new final state if needed',
  ],
  examples: [
    'L1 = starts with 0, L2 = ends with 0: union and intersection',
    'L = ab(a+b)*, Lᴿ = (a+b)*ba',
    'If L1 and L1L2 are regular, must L2 be regular? Disproved with L1 = φ',
    'Homework: L1 ∪ L2 regular and L1 ∩ L2 regular',
  ],
  demos: ['Product-construction visualizer (union/intersection)', 'One-click complement and reversal on a user DFA'],
  practiceTypes: ['Multiple choice', 'True/false', 'Closed or not, with justification', 'Build the product, complement or reverse automaton'],
  definitions: [
    { term: 'Complement', latex: String.raw`\hat M=(Q,\Sigma,\delta,q_0,Q-F)`, text: 'Valid only on a complete DFA; do not reverse the transitions.' },
    { term: 'Intersection', latex: String.raw`\hat F=\{(q_i,r_j):q_i\in F_1\text{ and }r_j\in F_2\}`, text: 'Run both DFAs in parallel on pairs of states.' },
    { term: 'Difference', latex: String.raw`L_1-L_2=L_1\cap\overline{L_2}`, text: 'Closed because intersection and complement are closed.' },
    { term: 'Reversal', latex: String.raw`L^R=L(\hat M)`, text: 'Initial and final states swap roles and every transition is reversed.' },
  ],
  flags: [],
};
