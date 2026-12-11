import { Link } from 'react-router-dom';
import type { TopicMeta } from '../../topics';
import { SECTIONS } from '../../lib/sections';
import { completedCount, topicPercent } from '../../lib/progress';
import { useProgress } from '../../lib/ProgressContext';
import { ProgressBar } from './ProgressBar';
import { Tilt3D } from './Tilt3D';

export function TopicCard({ topic }: { topic: TopicMeta }) {
  const { progress } = useProgress();
  const done = completedCount(progress, topic.id);

  return (
    <Tilt3D intensity={5} className="h-full">
      <Link
        to={`/learn/${topic.id}`}
        className="panel group flex h-full flex-col p-5 transition-all duration-200 hover:border-volt-400/75 hover:bg-ink-700/75"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip border-volt-400/40 text-volt-400">{topic.difficulty}</span>
            {!topic.inNotes && (
              <span className="chip border-amber-400/50 text-amber-200">Not in notes</span>
            )}
          </div>
          <span className="text-xs font-mono text-mist-400 transition-transform group-hover:translate-x-0.5 group-hover:text-volt-400">
            Explore →
          </span>
        </div>

        <h3 className="mt-3 text-lg font-semibold leading-snug text-white group-hover:text-volt-400 transition-colors">
          {topic.name}
        </h3>
        <p className="mt-2 flex-1 text-sm leading-relaxed text-mist-300">{topic.short}</p>

        <div className="mt-4">
          <ProgressBar value={topicPercent(progress, topic.id)} label={`${topic.name} progress`} />
          <p className="mt-2 text-xs text-mist-400">
            {done} of {SECTIONS.length} sections completed
          </p>
        </div>
      </Link>
    </Tilt3D>
  );
}