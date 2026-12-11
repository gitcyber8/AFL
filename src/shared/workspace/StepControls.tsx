import { useEffect } from 'react';

interface Props {
  step: number;
  totalSteps: number;
  playing: boolean;
  onStepChange: (next: number) => void;
  onTogglePlay: () => void;
  onReset: () => void;
  speedMs?: number;
  onSpeedChange?: (ms: number) => void;
}

export function StepControls({
  step,
  totalSteps,
  playing,
  onStepChange,
  onTogglePlay,
  onReset,
  speedMs = 650,
  onSpeedChange,
}: Props) {
  const max = Math.max(0, totalSteps - 1);
  const clamped = Math.min(Math.max(0, step), max);
  const pct = max === 0 ? 100 : Math.round((clamped / max) * 100);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'ArrowRight' && clamped < max) {
        e.preventDefault();
        onStepChange(clamped + 1);
      } else if (e.key === 'ArrowLeft' && clamped > 0) {
        e.preventDefault();
        onStepChange(clamped - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [clamped, max, onStepChange]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-ink-900/90 p-0.5 border border-ink-600/60">
          <div
            className="h-full rounded-full bg-gradient-to-r from-volt-500 to-iris-500 transition-all duration-300"
            style={{ width: `${pct}%` }}
          />
        </div>
        <span className="chip font-mono">
          Step {totalSteps === 0 ? 0 : clamped + 1} / {totalSteps}
        </span>
      </div>

      <input
        type="range"
        aria-label="Step scrubber"
        min={0}
        max={max}
        value={clamped}
        onChange={(e) => onStepChange(Number(e.target.value))}
        className="w-full accent-iris-400 cursor-pointer"
      />

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button type="button" className="btn-ghost !px-3 !py-1.5 disabled:opacity-40" disabled={clamped <= 0} onClick={onReset}>
            ⏮ Reset
          </button>
          <button type="button" className="btn-ghost !px-3 !py-1.5 disabled:opacity-40" disabled={clamped <= 0} onClick={() => onStepChange(clamped - 1)}>
            ◀ Prev
          </button>
          <button type="button" className="btn-primary !px-4 !py-1.5 disabled:opacity-40" disabled={totalSteps <= 1} onClick={onTogglePlay}>
            {playing ? '⏸ Pause' : clamped >= max && totalSteps > 1 ? '↻ Replay' : '▶ Play'}
          </button>
          <button type="button" className="btn-ghost !px-3 !py-1.5 disabled:opacity-40" disabled={clamped >= max} onClick={() => onStepChange(clamped + 1)}>
            Next ▶
          </button>
          <button type="button" className="btn-ghost !px-3 !py-1.5 disabled:opacity-40" disabled={clamped >= max} onClick={() => onStepChange(max)}>
            End ⏭
          </button>
        </div>

        {onSpeedChange && (
          <label className="flex items-center gap-2 text-xs text-mist-300">
            <span className="text-mist-400">Speed</span>
            <select
              aria-label="Playback speed"
              value={speedMs}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1 text-xs text-mist-100"
            >
              <option value={1100}>Slow</option>
              <option value={650}>Normal</option>
              <option value={300}>Fast</option>
            </select>
          </label>
        )}
      </div>
    </div>
  );
}