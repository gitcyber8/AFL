import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { compileRegexToNfa, parseRegex, REGEX_PRESETS, sampleLanguage, traceNfa } from './engine';

export function RegexSimulator() {
  const [expr, setExpr] = useState(REGEX_PRESETS[0].expr);
  const [input, setInput] = useState(REGEX_PRESETS[0].sample);

  const parsed = useMemo(() => parseRegex(expr), [expr]);
  const nfa = useMemo(() => (parsed.ok ? compileRegexToNfa(parsed.ast) : null), [parsed]);
  const trace = useMemo(() => (nfa ? traceNfa(nfa, input) : null), [nfa, input]);
  const samples = useMemo(() => (nfa ? sampleLanguage(nfa) : null), [nfa]);

  const player = useStepPlayer(trace ? trace.steps.length : 0);
  const activeStep = trace ? trace.steps[player.step] : undefined;

  const nodes = (nfa?.states ?? []).map((s) => ({
    id: s,
    label: s,
    initial: s === nfa?.initial,
    accepting: nfa?.accepting.includes(s),
    active: activeStep?.activeStates.includes(s) ?? false,
  }));

  const edges = (nfa?.transitions ?? []).map((t) => ({
    from: t.from,
    to: t.to,
    label: t.symbol,
    active: activeStep?.activeEdges.some((e) => e.from === t.from && e.to === t.to && e.symbol === t.symbol) ?? false,
  }));

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          {!parsed.ok ? (
            <Notice tone="warn" title="Parse error">{parsed.error}</Notice>
          ) : (
            <>
              <p className="text-xs text-mist-400">
                Compiled Thompson λ-NFA ({nfa?.states.length} states). Highlighted states show the active λ-closure.
              </p>
              <StateGraph nodes={nodes} edges={edges} />
              {trace && (
                <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                  <p className="mb-1.5 text-xs text-mist-400">Test string</p>
                  <div className="flex flex-wrap gap-1 font-mono text-sm">
                    {trace.input.length === 0 ? (
                      <span className="rounded border border-volt-400 bg-volt-500/20 px-2.5 py-1 text-white">λ</span>
                    ) : (
                      trace.input.split('').map((ch, idx) => (
                        <span
                          key={`${idx}-${ch}`}
                          className={`rounded border px-2.5 py-1 ${
                            idx === (activeStep?.index ?? 0)
                              ? 'border-iris-400 bg-iris-500/30 text-white'
                              : idx < (activeStep?.index ?? 0)
                                ? 'border-ink-600 bg-ink-800 text-mist-400'
                                : 'border-ink-500 bg-ink-900 text-mist-100'
                          }`}
                        >
                          {ch}
                        </span>
                      ))
                    )}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      }
      config={
        <div className="space-y-4">
          <div>
            <label htmlFor="re-preset" className="mb-1 block text-xs text-mist-400">Presets from notes</label>
            <select
              id="re-preset"
              value={REGEX_PRESETS.find((p) => p.expr === expr)?.id ?? ''}
              onChange={(e) => {
                const p = REGEX_PRESETS.find((x) => x.id === e.target.value);
                if (p) {
                  setExpr(p.expr);
                  setInput(p.sample);
                  player.reset();
                }
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              <option value="" disabled>Custom expression</option>
              {REGEX_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="re-expr" className="text-xs text-mist-400">Regular expression (+, ·, *, λ, φ)</label>
              <div className="flex gap-1">
                <button
                  type="button"
                  className="chip hover:border-volt-400"
                  onClick={() => {
                    setExpr((e) => `${e}λ`);
                    player.reset();
                  }}
                >
                  +λ
                </button>
                <button
                  type="button"
                  className="chip hover:border-volt-400"
                  onClick={() => {
                    setExpr((e) => `${e}φ`);
                    player.reset();
                  }}
                >
                  +φ
                </button>
              </div>
            </div>
            <input
              id="re-expr"
              type="text"
              value={expr}
              onChange={(e) => {
                setExpr(e.target.value);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>

          <div>
            <label htmlFor="re-input" className="mb-1 block text-xs text-mist-400">String to test (empty = λ)</label>
            <input
              id="re-input"
              type="text"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>
        </div>
      }
      controls={
        <StepControls
          step={player.step}
          totalSteps={trace ? trace.steps.length : 0}
          playing={player.playing}
          onStepChange={player.setStep}
          onTogglePlay={player.togglePlay}
          onReset={player.reset}
          speedMs={player.speedMs}
          onSpeedChange={player.setSpeedMs}
        />
      }
      explanation={
        activeStep ? (
          <p className="text-sm text-mist-200">{activeStep.explanation}</p>
        ) : (
          <p className="text-sm text-mist-400">Fix the regular expression to trace its λ-NFA.</p>
        )
      }
      result={
        trace && samples ? (
          <div className="space-y-4">
            <div
              className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                trace.accepted
                  ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                  : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
              }`}
            >
              {trace.accepted ? 'ACCEPTED' : 'REJECTED'} ({trace.input === '' ? 'λ' : trace.input})
            </div>

            <div>
              <p className="mb-1 text-xs text-mist-400">Sample accepted strings</p>
              <div className="flex flex-wrap gap-1.5">
                {samples.accepted.length > 0 ? (
                  samples.accepted.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setInput(w === 'λ' ? '' : w);
                        player.reset();
                      }}
                      className="chip font-mono hover:border-volt-400"
                    >
                      {w}
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-mist-400">None up to length 4</span>
                )}
              </div>
            </div>

            <div>
              <p className="mb-1 text-xs text-mist-400">Sample rejected strings</p>
              <div className="flex flex-wrap gap-1.5">
                {samples.rejected.length > 0 ? (
                  samples.rejected.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setInput(w === 'λ' ? '' : w);
                        player.reset();
                      }}
                      className="chip font-mono hover:border-amber-400"
                    >
                      {w}
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-mist-400">None up to length 4</span>
                )}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm text-mist-400">Waiting for a valid regular expression.</p>
        )
      }
    />
  );
}