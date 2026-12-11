import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { topics } from '../topics';
import { BUILT_SECTIONS, SECTIONS } from '../lib/sections';
import { totalCompleted } from '../lib/progress';
import { useProgress } from '../lib/ProgressContext';
import { Tex } from '../shared/ui/Tex';
import { ProgressBar } from '../shared/ui/ProgressBar';
import { TopicCard } from '../shared/ui/TopicCard';
import { Tilt3D } from '../shared/ui/Tilt3D';

const tokenStyle = { offsetPath: 'path("M92 120 L168 120 L232 120 L308 120")' } as CSSProperties;

function HeroAutomaton() {
  return (
    <Tilt3D intensity={8} className="stage-3d">
      <figure className="panel float-3d relative overflow-hidden border-iris-400/40 bg-gradient-to-br from-ink-800/90 via-ink-900/90 to-iris-500/10 p-5 shadow-[0_24px_60px_-15px_rgba(77,141,255,0.3)]">
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="inline-flex items-center gap-1.5 font-mono text-volt-400">
            <span className="h-2 w-2 rounded-full bg-volt-400 animate-pulse" />
            3D State Transition Preview
          </span>
          <span className="chip border-iris-400/50 text-iris-400">Live Engine</span>
        </div>

        <svg
          viewBox="0 0 400 220"
          role="img"
          aria-label="Illustration of a three-state automaton with a token moving along its transitions"
          className="h-auto w-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
        >
          <defs>
            <marker id="arr" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" fill="#97a3c7" />
            </marker>
            <radialGradient id="hero-orb-blue" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#2b4587" />
              <stop offset="100%" stopColor="#0d152a" />
            </radialGradient>
            <radialGradient id="hero-orb-iris" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#5b3fd6" />
              <stop offset="100%" stopColor="#141132" />
            </radialGradient>
          </defs>

          <line x1="20" y1="120" x2="62" y2="120" stroke="#4d8dff" strokeWidth="2.2" markerEnd="url(#arr)" />
          <line x1="92" y1="120" x2="168" y2="120" stroke="#97a3c7" strokeWidth="2" markerEnd="url(#arr)" />
          <line x1="232" y1="120" x2="308" y2="120" stroke="#97a3c7" strokeWidth="2" markerEnd="url(#arr)" />
          <path d="M188 92 C175 40 225 40 212 92" fill="none" stroke="#97a3c7" strokeWidth="2" markerEnd="url(#arr)" />
          <text x="130" y="108" fill="#c7cfe6" fontSize="15" textAnchor="middle">a</text>
          <text x="270" y="108" fill="#c7cfe6" fontSize="15" textAnchor="middle">b</text>
          <text x="200" y="52" fill="#c7cfe6" fontSize="15" textAnchor="middle">a</text>

          <circle cx="62" cy="120" r="28" fill="url(#hero-orb-blue)" stroke="#4d8dff" strokeWidth="2.2" />
          <circle cx="200" cy="120" r="28" fill="url(#hero-orb-iris)" stroke="#8b6cff" strokeWidth="2.4" />
          <circle cx="338" cy="120" r="28" fill="url(#hero-orb-blue)" stroke="#4d8dff" strokeWidth="2.2" />
          <circle cx="338" cy="120" r="22" fill="none" stroke="#4d8dff" strokeWidth="1.8" />

          <g fill="#f1f5ff" fontSize="16" fontWeight="600" textAnchor="middle">
            <text x="62" y="126">q₀</text>
            <text x="200" y="126">q₁</text>
            <text x="338" y="126">q₂</text>
          </g>
          <circle className="token" r="7.5" fill="#a58bff" style={tokenStyle} />
        </svg>

        <figcaption className="mt-3 flex items-center justify-between gap-3 border-t border-ink-600/60 pt-3 text-sm text-mist-300">
          <span>Step-by-step live state transitions</span>
          <Tex tex={String.raw`\delta(q_0,a)=q_1`} />
        </figcaption>
      </figure>
    </Tilt3D>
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
      <section className="grid items-center gap-10 pt-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <span className="chip mb-4 border-iris-400/50 bg-iris-500/15 text-iris-400">
            ✨ University Interactive TOC &amp; AFL Classroom
          </span>
          <h1 className="font-display text-4xl font-bold leading-[1.05] sm:text-6xl">
            <span className="bg-gradient-to-r from-white via-mist-100 to-iris-400 bg-clip-text text-transparent">
              Regex-Explore the infinite
            </span>
            <span className="mt-2 block text-2xl font-medium text-mist-200 sm:text-3xl">
              The 3D Theory of Computation Playground
            </span>
          </h1>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-mist-300">
            Crack DFA, PDA, Grammars, and Turing Machines step-by-step from your course notes — with live state animations, tape/stack previews, and custom question solving.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/simulators" className="btn-primary">🚀 Launch Simulators</Link>
            <Link to="/learn" className="btn-violet">📘 Open Syllabus Topics</Link>
            <Link to="/simulator/turing-machine" className="btn-ghost">⚙ Try Turing Machine</Link>
          </div>
        </div>
        <HeroAutomaton />
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <Tilt3D intensity={5}>
          <div className="panel h-full p-5">
            <p className="font-mono text-xs font-semibold text-volt-400">01 · LEARN BY SEEING</p>
            <h2 className="mt-1.5 text-lg font-semibold">State-by-State Building</h2>
            <p className="mt-1.5 text-sm text-mist-300">
              Watch how q₀ handles each symbol and why every arrow is drawn — just like a professor on the whiteboard.
            </p>
          </div>
        </Tilt3D>
        <Tilt3D intensity={5}>
          <div className="panel h-full p-5">
            <p className="font-mono text-xs font-semibold text-iris-400">02 · ASK ANY QUESTION</p>
            <h2 className="mt-1.5 text-lg font-semibold">Instant Exam Solver</h2>
            <p className="mt-1.5 text-sm text-mist-300">
              Type or randomize any DFA, PDA, TM, Regex, or Grammar question and see it built and tested live.
            </p>
          </div>
        </Tilt3D>
        <Tilt3D intensity={5}>
          <div className="panel h-full p-5">
            <p className="font-mono text-xs font-semibold text-amber-200">03 · CLASSROOM READY</p>
            <h2 className="mt-1.5 text-lg font-semibold">Projector &amp; Scratch Lab</h2>
            <p className="mt-1.5 text-sm text-mist-300">
              Drag 3D state orbs, build machines from scratch, and switch to Projector View during lectures.
            </p>
          </div>
        </Tilt3D>
      </section>

      <section aria-labelledby="topics-h">
        <div className="mb-5 flex items-end justify-between gap-4">
          <h2 id="topics-h" className="text-2xl font-semibold">Ten topics from your syllabus</h2>
          <Link to="/learn" className="text-sm text-volt-400 hover:underline">Open the dashboard →</Link>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topics.map((t) => <TopicCard key={t.id} topic={t} />)}
        </div>
      </section>

      <section aria-labelledby="progress-h" className="panel p-6">
        <h2 id="progress-h" className="text-xl font-semibold">Your progress</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-mist-300">
          Progress counts only sections you mark as reviewed ({builtPerTopic} of {SECTIONS.length} concept/definition sections built, plus all 10 live simulators).
        </p>
        <div className="mt-4 max-w-xl">
          <ProgressBar value={total === 0 ? 0 : Math.round((done / total) * 100)} label="Overall progress" />
          <p className="mt-2 text-sm text-mist-300">{done} of {total} sections completed across all topics</p>
        </div>
      </section>
    </div>
  );
}