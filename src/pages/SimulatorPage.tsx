import { Link, useParams } from 'react-router-dom';
import { getTopic } from '../topics';
import { Notice } from '../shared/ui/Notice';
import { SimulatorWorkspaceLayout } from '../shared/workspace/SimulatorWorkspaceLayout';
import { NotFound } from './NotFound';

export function SimulatorPage() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  if (!topic) return <NotFound />;

  const muted = 'text-sm leading-relaxed text-mist-300';
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold sm:text-3xl">{topic.name} simulator</h1>
        <Link to={`/learn/${topic.id}`} className="btn-ghost">Back to topic</Link>
      </div>
      <SimulatorWorkspaceLayout
        visualization={
          <div className="space-y-3">
            <Notice title="No simulator loaded">
              The {topic.name} simulator is scheduled for build phase {topic.phase}.
            </Notice>
            <p className={muted}>Planned for this panel:</p>
            <ul className="list-disc space-y-1 pl-5 text-sm text-mist-200 marker:text-iris-400">
              {topic.demos.map((d) => <li key={d}>{d}</li>)}
            </ul>
          </div>
        }
        config={<p className={muted}>Input strings and machine settings will appear here once the engine exists.</p>}
        controls={<p className={muted}>Step, run and reset controls will appear with the simulator.</p>}
        explanation={<p className={muted}>Each step will be explained in the notation of your notes.</p>}
        result={<p className={muted}>No run yet. Accepted or rejected results will be shown only after an actual computation.</p>}
      />
    </div>
  );
}
