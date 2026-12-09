import type { ReactNode } from 'react';

type Tone = 'info' | 'warn';

export function Notice({ tone = 'info', title, children }: { tone?: Tone; title: string; children?: ReactNode }) {
  const color = tone === 'warn' ? 'border-amber-400/40 bg-amber-400/5' : 'border-volt-500/40 bg-volt-500/5';
  return (
    <div className={`rounded-lg border ${color} px-4 py-3 text-sm`} role="note">
      <p className="font-medium text-mist-100">{title}</p>
      {children && <div className="mt-1 text-mist-300">{children}</div>}
    </div>
  );
}
