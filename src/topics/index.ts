import type { TopicMeta } from './types';
import { dfa } from './dfa/meta';
import { regularExpressions } from './regular-expressions/meta';
import { regularLanguages } from './regular-languages/meta';
import { closureRegular } from './closure-regular/meta';
import { pda } from './pda/meta';
import { closureCfl } from './closure-cfl/meta';
import { pumpingCfl } from './pumping-cfl/meta';
import { cnf } from './cnf/meta';
import { gnf } from './gnf/meta';
import { turingMachine } from './turing-machine/meta';

/** Suggested learning order. */
export const topics: TopicMeta[] = [
  dfa, regularExpressions, regularLanguages, closureRegular,
  pda, gnf, cnf, closureCfl, pumpingCfl, turingMachine,
];

export const getTopic = (id: string | undefined): TopicMeta | undefined =>
  topics.find((t) => t.id === id);

export type { TopicMeta, Definition, Difficulty } from './types';
