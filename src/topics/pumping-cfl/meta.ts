import type { TopicMeta } from '../types';

export const pumpingCfl: TopicMeta = {
  id: 'pumping-cfl',
  name: 'Pumping Lemma for CFL',
  short: 'Prove a language is not context-free by pumping v and y in a five-part split of a long string.',
  difficulty: 'Advanced',
  phase: 3,
  inNotes: true,
  sources: ['Endsem pp.57–61'],
  subtopics: [
    'Statement: w = uvxyz with |vxy| ≤ p, |vy| ≥ 1, uvⁱxyⁱz ∈ L for all i ≥ 0',
    'Five-step proof procedure',
    'Comparison with the three-part pumping lemma for regular languages',
  ],
  examples: ['aⁿbⁿcⁿ', 'aᵐbⁿbᵐcⁿ', 'ww', 'aⁿ with n a perfect square'],
  demos: ['Pumping game: you choose w, the app lists every decomposition, you choose i'],
  practiceTypes: ['Multiple choice', 'True/false', 'Complete the proof', 'Choose a good string w'],
  definitions: [
    { term: 'Pumping lemma (CFL)', latex: String.raw`w=uvxyz,\ |vxy|\le p,\ |vy|\ge 1,\ uv^ixy^iz\in L\ \ (i\ge 0)`, text: 'For an infinite context-free language, every string of length at least p can be split this way.' },
  ],
  flags: [
    'The notes\' CFL examples show one chosen decomposition, which is not a valid proof; the midsem steps say "for each case". TOC LAB will teach the all-decompositions version and mark it as a correction.',
    'The perfect-square example picks w = aᵖ without saying p is a perfect square; TOC LAB will tighten it.',
  ],
};
