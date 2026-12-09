import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  generateRandomRegexQuestion,
  parseRegexQuestion,
  REGEX_EXAMPLE_QUESTIONS,
} from '../../shared/workspace/otherLearnEngine';
import { compileRegexToNfa, parseRegex, REGEX_PRESETS, sampleLanguage, traceNfa } from './engine';

type Mode = 'simulate' | 'learn';

export function RegexSimulator() {
  const [mode, setMode] = useState<Mode>('simulate');
  const [expr, setExpr] = useState(REGEX_PRESETS[0].expr);
  const [input, setInput] = useState(REGEX_PRESETS[0].sample);
  const [learnQuestion, setLearnQuestion] = useState(REGEX_EXAMPLE_QUESTIONS[0]);
  const [quickQuestion, setQuickQuestion] = useState('');

  const parsed = useMemo(() => parseRegex(expr), [expr]);
  const nfa = useMemo(() => (parsed.ok ? compileRegexToNfa(parsed.ast) : null), [parsed]);
  const trace = useMemo(() => (nfa ? traceNfa(nfa, input) : null), [nfa, input]);
  const samples = useMemo(() => (nfa ? sampleLanguage(nfa) : null), [nfa]);
  const learnPlan = useMemo(() => parseRegexQuestion(learnQuestion), [learnQuestion]);

  const totalSteps = mode === 'simulate' ? (trace ? trace.steps.length : 0) : learnPlan.steps.length;
  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1100 : 750);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));

  const activeStep = trace ? trace.steps[safeStep] : undefined;
  const activeLearn = learnPlan.steps[safeStep];

  const nodes =
    mode === 'learn' && activeLearn
      ? activeLearn.nodes
      : (nfa?.states ?? []).map((s: string) => ({
          id: s,
          label: s,
          initial: s === nfa?.initial,
          accepting: nfa?.accepting.includes(s),
          active: activeStep?.activeStates.includes(s) ?? false,
        }));

  const edges =
    mode === 'learn' && activeLearn
      ? activeLearn.edges
      : (nfa?.transitions ?? []).map((t) => ({
          from: t.from,
          to: t.to,
          label: t.symbol,
          active: activeStep?.activeEdges.some((e) => e.from === t.from && e.to === t.to && e.symbol === t.symbol) ?? false,
        }));

  const applyQuickQuestion = (qText: string) => {
    const built = parseRegexQuestion(qText);
    setExpr(built.finalExpr);
    setInput(built.sampleInput);
    player.reset();
  };

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'simulate' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('simulate'); player.reset(); }}
            >
              Trace λ-NFA
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('learn'); player.reset(); }}
            >
              Learn: Crack &amp; Build (Animated)
            </button>
          </div>

          {mode === 'learn' && activeLearn ? (
            <>
              <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs">
                <span className="font-semibold text-iris-400">{activeLearn.title}</span>
                <span className="mx-2 text-ink-500">|</span>
                <span className="font-mono text-volt-400">{activeLearn.formulaSoFar || 'Start'}</span>
              </div>
              <StateGraph nodes={nodes} edges={edges} />
            </>
          ) : !parsed.ok ? (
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
                      trace.input.split('').map((ch: string, idx: number) => (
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
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. ending with ab, contains 101, even number of a's, no consecutive 00..."
            examples={REGEX_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((p) => generateRandomRegexQuestion(p)); player.reset(); }}
            onLoadToSimulator={() => {
              setExpr(learnPlan.finalExpr);
              setInput(learnPlan.sampleInput);
              setQuickQuestion(learnQuestion);
              setMode('simulate');
              player.reset();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-iris-400/40 bg-iris-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="re-quick-q" className="text-xs font-medium text-mist-200">
                  Build Regex from question
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const q = generateRandomRegexQuestion(quickQuestion);
                    setQuickQuestion(q);
                    applyQuickQuestion(q);
                  }}
                  className="chip !border-iris-400/70 !bg-iris-500/20 !text-mist-100 hover:!border-iris-400"
                >
                  🎲 Random Question
                </button>
              </div>
              <input
                id="re-quick-q"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g. ends with ab, even a, no consecutive 00..."
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1.5 text-xs text-mist-100"
              />
              <button
                type="button"
                disabled={!quickQuestion.trim()}
                onClick={() => applyQuickQuestion(quickQuestion)}
                className="btn-primary !px-2.5 !py-1 !text-xs disabled:opacity-40"
              >
                Build Regex
              </button>
            </div>

            <div>
              <label htmlFor="re-preset" className="mb-1 block text-xs text-mist-400">Presets from notes</label>
              <select
                id="re-preset"
                value={REGEX_PRESETS.find((p) => p.expr === expr)?.id ?? ''}
                onChange={(e) => {
                  const p = REGEX_PRESETS.find((x) => x.id === e.target.value);
                  if (p) { setExpr(p.expr); setInput(p.sample); player.reset(); }
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                <option value="" disabled>Custom / Built expression</option>
                {REGEX_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label htmlFor="re-expr" className="text-xs text-mist-400">Regular expression (+, ·, *, λ, φ)</label>
                <div className="flex gap-1">
                  <button type="button" className="chip hover:border-volt-400" onClick={() => { setExpr((e) => `${e}λ`); player.reset(); }}>+λ</button>
                  <button type="button" className="chip hover:border-volt-400" onClick={() => { setExpr((e) => `${e}φ`); player.reset(); }}>+φ</button>
                </div>
              </div>
              <input
                id="re-expr"
                type="text"
                value={expr}
                onChange={(e) => { setExpr(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
            </div>

            <div>
              <label htmlFor="re-input" className="mb-1 block text-xs text-mist-400">String to test (empty = λ)</label>
              <input
                id="re-input"
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
            </div>
          </div>
        )
      }
      controls={
        <StepControls
          step={safeStep}
          totalSteps={totalSteps}
          playing={player.playing}
          onStepChange={player.setStep}
          onTogglePlay={player.togglePlay}
          onReset={player.reset}
          speedMs={player.speedMs}
          onSpeedChange={player.setSpeedMs}
        />
      }
      explanation={
        mode === 'learn' ? (
          <div className="space-y-2 text-sm">
            <p className="text-xs text-volt-400">How to crack: {learnPlan.strategy}</p>
            {activeLearn && <p className="text-mist-100">{activeLearn.why}</p>}
          </div>
        ) : activeStep ? (
          <p className="text-sm text-mist-200">{activeStep.explanation}</p>
        ) : (
          <p className="text-sm text-mist-400">Fix the regular expression to trace its λ-NFA.</p>
        )
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs">
            <p className="text-mist-400">Final Regex</p>
            <div className="rounded bg-ink-900/70 px-3 py-2 font-mono text-sm text-volt-400">{learnPlan.finalExpr}</div>
            <p className="text-volt-400">Accepts: {learnPlan.acceptedSamples.join(', ')}</p>
            <p className="text-amber-200">Rejects: {learnPlan.rejectedSamples.join(', ')}</p>
          </div>
        ) : trace && samples ? (
          <div className="space-y-4">
            <div className={`rounded-lg border px-3 py-2 text-sm font-semibold ${trace.accepted ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
              {trace.accepted ? 'ACCEPTED' : 'REJECTED'} ({trace.input === '' ? 'λ' : trace.input})
            </div>
            <div>
              <p className="mb-1 text-xs text-mist-400">Sample accepted strings</p>
              <div className="flex flex-wrap gap-1.5">
                {samples.accepted.length > 0 ? samples.accepted.map((w: string) => (
                  <button key={w} type="button" onClick={() => { setInput(w === 'λ' ? '' : w); player.reset(); }} className="chip font-mono hover:border-volt-400">{w}</button>
                )) : <span className="text-xs text-mist-400">None up to length 4</span>}
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs text-mist-400">Sample rejected strings</p>
              <div className="flex flex-wrap gap-1.5">
                {samples.rejected.length > 0 ? samples.rejected.map((w: string) => (
                  <button key={w} type="button" onClick={() => { setInput(w === 'λ' ? '' : w); player.reset(); }} className="chip font-mono hover:border-amber-400">{w}</button>
                )) : <span className="text-xs text-mist-400">None up to length 4</span>}
              </div>
            </div>
          </div>
        ) : <p className="text-sm text-mist-400">Waiting for a valid regular expression.</p>
      }
    />
  );
}