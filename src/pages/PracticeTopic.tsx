import { Link, useParams } from 'react-router-dom';
import { getTopic } from '../topics';
import { Notice } from '../shared/ui/Notice';
import { NotFound } from './NotFound';

export function PracticeTopic() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  if (!topic) return <NotFound />;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{topic.name}: practice</h1>
        <Link to={`/learn/${topic.id}`} className="btn-ghost">Back to topic</Link>
      </div>
      <Notice title="No questions yet">Questions for this topic are scheduled for build phase {topic.phase}.</Notice>
      <section className="panel p-5">
        <h2 className="text-lg font-semibold">Planned question types</h2>
        <ul className="mt-3 list-disc space-y-1.5 pl-5 text-mist-200 marker:text-iris-400">
          {topic.practiceTypes.map((p) => <li key={p}>{p}</li>)}
        </ul>
        <p className="mt-4 text-sm text-mist-300">Every question will be tagged as taken from your notes (with page) or added by TOC LAB.</p>
      </section>
    </div>
  );
}
