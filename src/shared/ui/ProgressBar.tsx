interface Props {
  value: number;
  label: string;
}

export function ProgressBar({ value, label }: Props) {
  const pct = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      className="h-2 w-full overflow-hidden rounded-full border border-ink-600/60 bg-ink-900/80 p-0.5"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-volt-500 via-iris-400 to-iris-500 shadow-[0_0_10px_rgba(139,108,255,0.6)] transition-all duration-500"
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}