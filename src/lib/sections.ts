

export type SectionId = 'concept' | 'definitions' | 'visual' | 'simulator' | 'examples' | 'practice' | 'revision';

export interface SectionInfo {
  id: SectionId;
  title: string;
  /** True when the section has real content in the current build. */
  built: boolean;
}

export const SECTIONS: SectionInfo[] = [
  { id: 'concept', title: 'Concept and scope', built: true },
  { id: 'definitions', title: 'Important definitions', built: true },
  { id: 'visual', title: 'Visual explanation', built: false },
  { id: 'simulator', title: 'Interactive simulator', built: true },
  { id: 'examples', title: 'Worked examples', built: false },
  { id: 'practice', title: 'Practice questions', built: false },
  { id: 'revision', title: 'Quick revision', built: false },
];

export const BUILT_SECTIONS = SECTIONS.filter((s) => s.built);