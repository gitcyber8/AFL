export type Difficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface Definition {
  term: string;
  /** KaTeX source, using the notation of the course notes. */
  latex?: string;
  text: string;
}

export interface TopicMeta {
  id: string;
  name: string;
  short: string;
  difficulty: Difficulty;
  /** Implementation phase in which the simulator ships. */
  phase: 2 | 3 | 4;
  /** False when the topic has no source in the course PDFs. */
  inNotes: boolean;
  /** Where the topic lives in the PDFs (M = midsem, E = endsem). */
  sources: string[];
  subtopics: string[];
  examples: string[];
  demos: string[];
  practiceTypes: string[];
  definitions: Definition[];
  flags: string[];
}
