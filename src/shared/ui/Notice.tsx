import type { ReactNode } from 'react';

type Tone = 'info' | 'warn' | 'success';

export function Notice({
  tone = 'info',
  title,
  children,
}: {
  tone?: Tone;
  title: string;
  children?: ReactNode;
}) {
  const styles =
    tone === 'warn'
      ? 'border-amber-400/45 bg-amber-400/10'
      : tone === 'success'
        ? 'border-volt-400/45 bg-volt-500/10'
        : 'border-iris-400/45 bg-iris-500/10';

  const icon = tone === 'warn' ? '⚠' : tone === 'success' ? '✓' : '💡';
  const titleColor =
    tone === 'warn' ? 'text-amber-200' : tone === 'success' ? 'text-volt-400' : 'text-iris-400';

  return (
    <div
      className={`rounded-xl border ${styles} px-4 py-3 text-sm shadow-inner backdrop-blur-sm`}
      role="note"
    >
      <p className={`flex items-center gap-2 font-semibold ${titleColor}`}>
        <span aria-hidden="true">{icon}</span>
        <span>{title}</span>
      </p>
      {children && <div className="mt-1 text-mist-200">{children}</div>}
    </div>
  );
}