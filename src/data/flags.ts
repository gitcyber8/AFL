/** Differences between or within the course PDFs, and how TOC LAB handles them. */
export interface SourceFlag {
  title: string;
  detail: string;
  handling: string;
}

export const sourceFlags: SourceFlag[] = [
  {
    title: 'Pumping lemma proof method',
    detail: 'Endsem CFL examples (pp.58–61) show one chosen decomposition. Midsem step 5 says to show a contradiction "for each case".',
    handling: 'Teach the all-decompositions version and label it as a correction.',
  },
  {
    title: 'Grammar for wwᴿ',
    detail: 'Endsem pp.62–63 give S2 → aS2a | bS2b | a | b | λ, which also produces odd palindromes.',
    handling: 'Use S → aSa | bSb | λ and label it as a correction.',
  },
  {
    title: 'λ versus ε',
    detail: 'The empty string is λ in nearly all pages but ε in the regular-language PDA examples (endsem p.47).',
    handling: 'Use λ everywhere.',
  },
  {
    title: 'Blank symbol',
    detail: 'The TM blank is written both B and □ (endsem p.74).',
    handling: 'Show B and note □.',
  },
  {
    title: 'PDA acceptance by final state',
    detail: 'The notes require the stack to equal Z0 at acceptance (endsem p.51), stricter than many textbooks.',
    handling: 'Follow the notes and label it as course convention.',
  },
  {
    title: 'Perfect-square pumping example',
    detail: 'Endsem p.60 picks w = aᵖ without stating that p must be a perfect square.',
    handling: 'Tighten the argument.',
  },
  {
    title: 'Syllabus markers',
    detail: 'CSG and unrestricted grammars are crossed out as out of syllabus, but endsem p.87 marks Type 1 with both an X and ticks.',
    handling: 'Chomsky hierarchy appears only as a revision card.',
  },
  {
    title: 'Practice page asks for non-CFL machines',
    detail: 'Endsem p.56 asks for PDAs for aⁿbⁿcⁿ and ww, which the notes later show are not context-free.',
    handling: 'Present as a lesson rather than an exercise.',
  },
];
