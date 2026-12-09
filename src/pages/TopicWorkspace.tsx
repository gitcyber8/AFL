

import type { ReactNode } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getTopic, type TopicMeta } from '../topics';
import { SECTIONS, type SectionId } from '../lib/sections';
import { topicPercent } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { Notice } from '../shared/ui/Notice';
import { ProgressBar } from '../shared/ui/ProgressBar';
import { Tex } from '../shared/ui/Tex';
import { NotFound } from './NotFound';

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="list-disc space-y-1.5 pl-5 text-mist-200 marker:text-iris-400">
      {items.map((x) => <li key={x} className="leading-relaxed">{x}</li>)}
    </ul>
  );
}

function Pending({ topic, what }: { topic: TopicMeta; what: string }) {
  return (
    <Notice title="Not built yet">
      {what} for this topic is scheduled for build phase {topic.phase}. Nothing here is simulated in the meantime.
    </Notice>
  );
}

function SectionCard({ topic, id, children }: { topic: TopicMeta; id: SectionId; children: ReactNode }) {
  const { progress, toggle } = useProgress();
  const info = SECTIONS.find((s) => s.id === id)!;
  const reviewed = (progress[topic.id] ?? []).includes(id);
  return (
    <section id={id} className="panel p-5 sm:p-6" aria-labelledby={`${id}-h`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id={`${id}-h`} className="text-xl font-semibold">{info.title}</h2>
        {info.built ? (
          <button type="button" className={reviewed ? 'btn-violet' : 'btn-ghost'} aria-pressed={reviewed} onClick={() => toggle(topic.id, id)}>
            {reviewed ? 'Reviewed' : 'Mark as reviewed'}
          </button>
        ) : (
          <span className="chip">Build phase {topic.phase}</span>
        )}
      </div>
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

export function TopicWorkspace() {
  const { topicId } = useParams();
  const topic = getTopic(topicId);
  const { progress } = useProgress();
  if (!topic) return <NotFound />;

  return (
    <div className="space-y-6">
      <header>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip">{topic.difficulty}</span>
          {!topic.inNotes && <span className="chip border-amber-400/50 text-amber-200">Not in your notes</span>}
        </div>
        <h1 className="mt-3 text-3xl font-bold sm:text-4xl">{topic.name}</h1>
        <p className="mt-2 max-w-2xl text-mist-300">{topic.short}</p>
        <div className="mt-4 max-w-sm">
          <ProgressBar value={topicPercent(progress, topic.id)} label={`${topic.name} progress`} />
        </div>
        <nav aria-label="Topic sections" className="mt-5 flex flex-wrap gap-2">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={`chip hover:border-volt-400 ${s.built ? '' : 'opacity-60'}`}>{s.title}</a>
          ))}
        </nav>
      </header>

      <SectionCard topic={topic} id="concept">
        {!topic.inNotes && (
          <Notice tone="warn" title="This topic is not covered in your PDFs">
            Everything shown for it will be labelled as added by TOC LAB.
          </Notice>
        )}
        {topic.subtopics.length > 0 && (
          <div>
            <h3 className="mb-2 font-medium">Subtopics in your notes</h3>
            <Bullets items={topic.subtopics} />
          </div>
        )}
        <div>
          <h3 className="mb-2 font-medium">Where it appears</h3>
          <div className="flex flex-wrap gap-2">
            {topic.sources.map((s) => <span key={s} className="chip">{s}</span>)}
          </div>
        </div>
        {topic.flags.map((f) => <Notice key={f} tone="warn" title="Note on the source material">{f}</Notice>)}
      </SectionCard>

      <SectionCard topic={topic} id="definitions">
        {topic.definitions.length === 0 ? (
          <Notice title="No definitions from your notes">This topic has no source pages, so there are no definitions to quote yet.</Notice>
        ) : (
          <dl className="space-y-5">
            {topic.definitions.map((d) => (
              <div key={d.term}>
                <dt className="font-medium text-white">{d.term}</dt>
                <dd className="mt-1 text-mist-300">
                  {d.latex && <div className="my-2 rounded-lg bg-ink-900/70 px-4 py-2 text-mist-100"><Tex tex={d.latex} block /></div>}
                  <p className="leading-relaxed">{d.text}</p>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </SectionCard>

      <SectionCard topic={topic} id="visual">
        <Pending topic={topic} what="The visual explanation" />
      </SectionCard>

      <SectionCard topic={topic} id="simulator">
        <Notice title="Interactive simulator ready">
          Run inputs step by step, inspect configurations, and explore the interactive workspace for {topic.name}.
        </Notice>
        <div>
          <h3 className="mb-2 font-medium">Included tools</h3>
          <Bullets items={topic.demos} />
        </div>
        <Link to={`/simulator/${topic.id}`} className="btn-primary">Launch interactive simulator</Link>
      </SectionCard>

      <SectionCard topic={topic} id="examples">
        <Pending topic={topic} what="Step-by-step worked examples" />
        {topic.examples.length > 0 && (
          <div>
            <h3 className="mb-2 font-medium">Examples in your notes</h3>
            <Bullets items={topic.examples} />
          </div>
        )}
      </SectionCard>

      <SectionCard topic={topic} id="practice">
        <Pending topic={topic} what="Practice questions" />
        <div>
          <h3 className="mb-2 font-medium">Planned question types</h3>
          <Bullets items={topic.practiceTypes} />
        </div>
        <Link to={`/practice/${topic.id}`} className="btn-ghost">Open the practice page</Link>
      </SectionCard>

      <SectionCard topic={topic} id="revision">
        <Pending topic={topic} what="The quick revision sheet" />
      </SectionCard>
    </div>
  );
}