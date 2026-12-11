import { useState, type ReactNode } from 'react';

interface Props {
  visualization: ReactNode;
  config: ReactNode;
  controls: ReactNode;
  explanation: ReactNode;
  result: ReactNode;
}

function Panel({
  badge,
  title,
  accent = 'default',
  children,
  className = '',
}: {
  badge: string;
  title: string;
  accent?: 'default' | 'iris' | 'volt';
  children: ReactNode;
  className?: string;
}) {
  const borderAccent =
    accent === 'iris'
      ? 'border-iris-400/40'
      : accent === 'volt'
        ? 'border-volt-400/40'
        : 'border-ink-600/75';
  const badgeColor =
    accent === 'iris'
      ? 'bg-iris-500/20 text-iris-400'
      : accent === 'volt'
        ? 'bg-volt-500/20 text-volt-400'
        : 'bg-ink-700 text-mist-200';

  return (
    <section className={`panel flex flex-col ${borderAccent} ${className}`} aria-label={title}>
      <div className="flex items-center justify-between border-b border-ink-600/70 px-4 py-2.5">
        <div className="flex items-center gap-2">
          <span className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${badgeColor}`}>
            {badge}
          </span>
          <h2 className="text-xs font-semibold uppercase tracking-wider text-mist-200">{title}</h2>
        </div>
      </div>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

export function SimulatorWorkspaceLayout({
  visualization,
  config,
  controls,
  explanation,
  result,
}: Props) {
  const [projector, setProjector] = useState(false);

  return (
    <div className="space-y-4">
      <div className="panel flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-2.5 text-xs">
          <span className="h-2.5 w-2.5 rounded-full bg-volt-400 shadow-[0_0_10px_rgba(77,141,255,0.8)]" />
          <span className="font-semibold text-mist-100">Live Simulation Workspace</span>
          <span className="hidden text-mist-400 sm:inline">· Drag states in 3D canvas · Arrow keys step</span>
        </div>
        <button
          type="button"
          onClick={() => setProjector((p) => !p)}
          className={`chip cursor-pointer transition-all ${
            projector ? '!border-iris-400 !bg-iris-500/25 !text-white' : 'hover:border-iris-400'
          }`}
        >
          {projector ? '⤢ Exit Projector View' : '⛶ Projector / Classroom View'}
        </button>
      </div>

      <div className={`grid gap-4 ${projector ? 'grid-cols-1' : 'lg:grid-cols-[minmax(0,1fr)_22.5rem]'}`}>
        <div className="flex min-w-0 flex-col gap-4">
          <Panel badge="01" title="Visual Automaton & Tape Canvas" accent="iris" className="min-h-[18rem]">
            {visualization}
          </Panel>
          <Panel badge="03" title="Playback Controls">
            {controls}
          </Panel>
          <Panel badge="04" title="Why? · Step-by-Step Intuition" accent="iris">
            {explanation}
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Panel badge="02" title="Question & Machine Studio" accent="volt">
            {config}
          </Panel>
          <Panel badge="05" title="Outcome & Formal Trace" accent="volt">
            {result}
          </Panel>
        </div>
      </div>
    </div>
  );
}