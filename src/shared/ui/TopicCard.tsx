import { Link } from 'react-router-dom';
import type { TopicMeta } from '../../topics';
import { SECTIONS } from '../../lib/sections';
import { completedCount, topicPercent } from '../../lib/progress';
import { useProgress } from '../../lib/ProgressContext';
import { ProgressBar } from './ProgressBar';

export function TopicCard({ topic }: { topic: TopicMeta }) {
  const { progress } = useProgress();
  const done = completedCount(progress, topic.id);
  return (
    <Link
      to={`/learn/${topic.id}`}
      className="panel group flex h-full flex-col p-5 transition-colors hover:border-volt-500/70 hover:bg-ink-700/70"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="chip">{topic.difficulty}</span>
        {!topic.inNotes && <span className="chip border-amber-400/50 text-amber-200">Not in your notes</span>}
      </div>
      <h3 className="mt-3 text-lg font-semibold leading-snug">{topic.name}</h3>
      <p className="mt-2 flex-1 text-sm leading-relaxed text-mist-300">{topic.short}</p>
      <div className="mt-4">
        <ProgressBar value={topicPercent(progress, topic.id)} label={`${topic.name} progress`} />
        <p className="mt-2 text-xs text-mist-400">
          {done} of {SECTIONS.length} sections completed
        </p>
      </div>
    </Link>
  );
}
