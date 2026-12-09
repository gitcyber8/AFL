import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { BUILT_SECTIONS, SECTIONS } from '../lib/sections';
import { totalCompleted } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { Tex } from '../shared/ui/Tex';
import { ProgressBar } from '../shared/ui/ProgressBar';
import { TopicCard } from '../shared/ui/TopicCard';

const tokenStyle = { offsetPath: 'path("M92 120 L168 120 L232 120 L308 120")' } as CSSProperties;

function HeroAutomaton() {
  return (
    <figure className="panel p-5">
      <svg viewBox="0 0 400 220" role="img" aria-label="Illustration of a three-state automaton with a token moving along its transitions" className="h-auto w-full">
        <defs>
          <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0 L10 5 L0 10 z" fill="#97a3c7" />
          </marker>
        </defs>
        <line x1="20" y1="120" x2="62" y2="120" stroke="#97a3c7" strokeWidth="1.8" markerEnd="url(#arr)" />
        <line x1="92" y1="120" x2="168" y2="120" stroke="#97a3c7" strokeWidth="1.8" markerEnd="url(#arr)" />
        <line x1="232" y1="120" x2="308" y2="120" stroke="#97a3c7" strokeWidth="1.8" markerEnd="url(#arr)" />
        <path d="M188 92 C175 40 225 40 212 92" fill="none" stroke="#97a3c7" strokeWidth="1.8" markerEnd="url(#arr)" />
        <text x="130" y="108" fill="#c7cfe6" fontSize="15" textAnchor="middle">a</text>
        <text x="270" y="108" fill="#c7cfe6" fontSize="15" textAnchor="middle">b</text>
        <text x="200" y="52" fill="#c7cfe6" fontSize="15" textAnchor="middle">a</text>
        <circle cx="62" cy="120" r="28" fill="#111a33" stroke="#4d8dff" strokeWidth="2" />
        <circle cx="200" cy="120" r="28" fill="#111a33" stroke="#8b6cff" strokeWidth="2" />
        <circle cx="338" cy="120" r="28" fill="#111a33" stroke="#4d8dff" strokeWidth="2" />
        <circle cx="338" cy="120" r="22" fill="none" stroke="#4d8dff" strokeWidth="2" />
        <g fill="#e8ecf8" fontSize="16" textAnchor="middle">
          <text x="62" y="126">q₀</text>
          <text x="200" y="126">q₁</text>
          <text x="338" y="126">q₂</text>
        </g>
        <circle className="token" r="7" fill="#a58bff" style={tokenStyle} />
      </svg>
      <figcaption className="mt-2 flex items-center justify-between gap-3 text-sm text-mist-300">
        <span>Illustration of a transition</span>
        <Tex tex={String.raw`\delta(q_0,a)=q_1`} />
      </figcaption>
    </figure>
  );
}

export function Home() {
  const { progress } = useProgress();
  const ids = topics.map((t) => t.id);
  const done = totalCompleted(progress, ids);
  const total = ids.length * SECTIONS.length;
  const builtPerTopic = BUILT_SECTIONS.length;

  return (
    <div className="space-y-14">
      <section className="grid items-center gap-8 pt-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <h1 className="font-display text-4xl font-bold leading-[1.05] sm:text-6xl">
            TOC LAB
            <span className="mt-2 block text-2xl font-medium text-mist-200 sm:text-3xl">The Theory of Computation Playground</span>
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-mist-300">
            Learn automata, grammars and Turing machines from your own course notes, with the same notation, definitions and worked examples.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/learn" className="btn-primary">Start learning</Link>
            <Link to="/simulators" className="btn-ghost">Explore simulators</Link>
          </div>
        </div>
        <HeroAutomaton />
      </section>

      <section aria-labelledby="topics-h">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="topics-h" className="text-2xl font-semibold">Ten topics from your syllabus</h2>
          <Link to="/learn" className="text-sm text-volt-400 hover:underline">Open the dashboard</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((t) => <TopicCard key={t.id} topic={t} />)}
        </div>
      </section>

      <section aria-labelledby="progress-h" className="panel p-6">
        <h2 id="progress-h" className="text-xl font-semibold">Your progress</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-300">
          Progress counts only sections you mark as reviewed. Right now each topic has {builtPerTopic} of {SECTIONS.length} sections built:
          concept and scope, and definitions. Visual explanations, simulators, worked examples, practice and revision arrive in later phases.
        </p>
        <div className="mt-4 max-w-xl">
          <ProgressBar value={total === 0 ? 0 : Math.round((done / total) * 100)} label="Overall progress" />
          <p className="mt-2 text-sm text-mist-300">{done} of {total} sections completed across all topics</p>
        </div>
      </section>
    </div>
  );
}
