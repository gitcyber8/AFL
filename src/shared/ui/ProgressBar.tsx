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
      className="h-1.5 w-full overflow-hidden rounded-full bg-ink-700"
    >
      <div className="h-full rounded-full bg-gradient-to-r from-volt-500 to-iris-500" style={{ width: `${pct}%` }} />
    </div>
  );
}
