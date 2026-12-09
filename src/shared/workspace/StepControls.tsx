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
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"
          disabled={step <= 0}
          onClick={onReset}
        >
          Reset
        </button>
        <button
          type="button"
          className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"
          disabled={step <= 0}
          onClick={() => onStepChange(step - 1)}
        >
          Prev
        </button>
        <button
          type="button"
          className="btn-primary !px-4 !py-1.5 disabled:opacity-40"
          disabled={totalSteps <= 1}
          onClick={onTogglePlay}
        >
          {playing ? 'Pause' : step >= max && totalSteps > 1 ? 'Replay' : 'Play'}
        </button>
        <button
          type="button"
          className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"
          disabled={step >= max}
          onClick={() => onStepChange(step + 1)}
        >
          Next
        </button>
        <button
          type="button"
          className="btn-ghost !px-3 !py-1.5 disabled:opacity-40"
          disabled={step >= max}
          onClick={() => onStepChange(max)}
        >
          End
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-3 text-sm text-mist-300">
        {onSpeedChange && (
          <label className="flex items-center gap-2">
            <span className="text-xs text-mist-400">Speed</span>
            <select
              aria-label="Playback speed"
              value={speedMs}
              onChange={(e) => onSpeedChange(Number(e.target.value))}
              className="rounded-md border border-ink-500 bg-ink-900 px-2 py-1 text-xs text-mist-100"
            >
              <option value={1100}>Slow</option>
              <option value={650}>Normal</option>
              <option value={300}>Fast</option>
            </select>
          </label>
        )}
        <span className="chip">
          Step {totalSteps === 0 ? 0 : step + 1} / {totalSteps}
        </span>
      </div>
    </div>
  );
}