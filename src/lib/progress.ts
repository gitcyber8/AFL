import { SECTIONS, type SectionId } from './sections';

export type Progress = Record<string, SectionId[]>;

export const STORAGE_KEY = 'toclab.progress.v1';

const VALID = new Set<string>(SECTIONS.map((s) => s.id));

/** Parse stored JSON defensively; anything malformed becomes empty progress. */
export function parseProgress(raw: string | null): Progress {
  if (!raw) return {};
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null || Array.isArray(data)) return {};
    const out: Progress = {};
    for (const [topic, list] of Object.entries(data as Record<string, unknown>)) {
      if (!Array.isArray(list)) continue;
      const ids = list.filter((x): x is SectionId => typeof x === 'string' && VALID.has(x));
      if (ids.length) out[topic] = Array.from(new Set(ids));
    }
    return out;
  } catch {
    return {};
  }
}

export function toggleSection(progress: Progress, topicId: string, section: SectionId): Progress {
  const current = progress[topicId] ?? [];
  const next = current.includes(section) ? current.filter((s) => s !== section) : [...current, section];
  const copy = { ...progress };
  if (next.length) copy[topicId] = next;
  else delete copy[topicId];
  return copy;
}

export const completedCount = (progress: Progress, topicId: string): number =>
  (progress[topicId] ?? []).length;

/** Percentage of all seven sections of a topic that the learner has completed. */
export function topicPercent(progress: Progress, topicId: string): number {
  return Math.round((completedCount(progress, topicId) / SECTIONS.length) * 100);
}

export function totalCompleted(progress: Progress, topicIds: string[]): number {
  return topicIds.reduce((sum, id) => sum + completedCount(progress, id), 0);
}
