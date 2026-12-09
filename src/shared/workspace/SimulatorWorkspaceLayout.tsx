import type { ReactNode } from 'react';

interface Props {
  visualization: ReactNode;
  config: ReactNode;
  controls: ReactNode;
  explanation: ReactNode;
  result: ReactNode;
}

function Panel({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  return (
    <section className={`panel flex flex-col ${className}`} aria-label={title}>
      <h2 className="border-b border-ink-600/70 px-4 py-2.5 text-sm font-semibold text-mist-200">{title}</h2>
      <div className="flex-1 p-4">{children}</div>
    </section>
  );
}

/**
 * Reusable simulator layout: main visualisation, configuration, step controls,
 * explanation of the current step, and result. Each simulator supplies the five slots.
 */
export function SimulatorWorkspaceLayout({ visualization, config, controls, explanation, result }: Props) {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Visualisation" className="min-h-[18rem]">{visualization}</Panel>
        <Panel title="Step controls">{controls}</Panel>
        <Panel title="Current step">{explanation}</Panel>
      </div>
      <div className="flex min-w-0 flex-col gap-4">
        <Panel title="Input and configuration">{config}</Panel>
        <Panel title="Result">{result}</Panel>
      </div>
    </div>
  );
}
