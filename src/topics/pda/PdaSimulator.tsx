import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  generateRandomPdaQuestion,
  parsePdaQuestion,
  PDA_EXAMPLE_QUESTIONS,
} from '../../shared/workspace/pdaTmLearnEngine';
import { formatRule, PDA_PRESETS, runPda, type PdaMachine } from './engine';

type Mode = 'simulate' | 'learn';

export function PdaSimulator() {
  const [mode, setMode] = useState<Mode>('simulate');
  const [presetIdx, setPresetIdx] = useState(0);
  const [machine, setMachine] = useState<PdaMachine>(PDA_PRESETS[0].machine);
  const [input, setInput] = useState(PDA_PRESETS[0].sample);
  const [learnQuestion, setLearnQuestion] = useState(PDA_EXAMPLE_QUESTIONS[0]);
  const [quickQuestion, setQuickQuestion] = useState('');

  const run = useMemo(() => runPda(machine, input), [machine, input]);
  const learnPlan = useMemo(
    () => parsePdaQuestion(learnQuestion, PDA_PRESETS[0].machine),
    [learnQuestion],
  );

  const totalSteps = mode === 'simulate' ? run.steps.length : learnPlan.steps.length;
  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1150 : 750);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));

  const activeStep = run.steps[safeStep];
  const activeLearn = learnPlan.steps[safeStep];

  const nodes =
    mode === 'learn' && activeLearn
      ? learnPlan.machine.states.map((s: string) => ({
          id: s,
          label: s,
          initial: s === learnPlan.machine.initial,
          accepting: activeLearn.showAccepting && learnPlan.machine.accepting.includes(s),
          active: activeLearn.activeState === s || activeLearn.activeEdge?.to === s,
        }))
      : machine.states.map((s: string) => ({
          id: s,
          label: s,
          initial: s === machine.initial,
          accepting: machine.acceptanceMode === 'final-z0' && machine.accepting.includes(s),
          active: activeStep?.state === s,
        }));

  const edges =
    mode === 'learn' && activeLearn
      ? activeLearn.visibleEdges.map((e) => ({
          from: e.from,
          to: e.to,
          label: e.label,
          active: Boolean(
            activeLearn.activeEdge &&
              activeLearn.activeEdge.from === e.from &&
              activeLearn.activeEdge.to === e.to &&
              activeLearn.activeEdge.label === e.label,
          ),
        }))
      : machine.transitions.map((t) => ({
          from: t.from,
          to: t.to,
          label: `${t.input},${t.pop}/${t.push.length ? t.push.join('') : 'λ'}`,
          active: Boolean(
            activeStep?.activeEdge &&
              activeStep.activeEdge.from === t.from &&
              activeStep.activeEdge.to === t.to,
          ),
        }));

  const applyQuickQuestion = (qText: string) => {
    const built = parsePdaQuestion(qText, PDA_PRESETS[0].machine);
    setMachine(structuredClone(built.machine));
    setInput(built.sampleInput);
    setPresetIdx(-1);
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
              Simulate &amp; Trace Stack
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('learn'); player.reset(); }}
            >
              Learn: Crack &amp; Build (Animated)
            </button>
          </div>

          {mode === 'learn' ? (
            <>
              {!learnPlan.recognized && learnPlan.note && (
                <Notice tone="warn" title="Tip on question phrasing">{learnPlan.note}</Notice>
              )}
              {activeLearn && (
                <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs text-mist-100">
                  <span className="font-semibold text-iris-400">{activeLearn.title}</span>
                  <span className="mx-2 text-ink-500">|</span>
                  <span className="font-mono text-volt-400">{activeLearn.ruleSummary}</span>
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-[1fr_8rem]">
                <StateGraph nodes={nodes} edges={edges} />
                <div className="flex flex-col rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                  <p className="mb-1 text-center text-xs text-mist-400">Stack preview</p>
                  <p className="mb-2 text-center font-mono text-[10px] text-volt-400">
                    {activeLearn?.stackPreview}
                  </p>
                  <div className="flex flex-1 flex-col justify-end gap-1">
                    {(activeLearn?.stackVisual ?? ['Z0']).map((sym: string, idx: number) => (
                      <div
                        key={`${idx}-${sym}`}
                        className={`rounded border px-2 py-1 text-center font-mono text-xs ${
                          idx === 0
                            ? 'border-iris-400 bg-iris-500/25 font-semibold text-white'
                            : 'border-ink-600 bg-ink-800 text-mist-200'
                        }`}
                      >
                        {sym}
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                <p className="mb-2 text-xs text-mist-400">What each PDA state / phase means</p>
                <div className="grid gap-1.5 sm:grid-cols-2">
                  {learnPlan.machine.states.map((s: string) => (
                    <div
                      key={s}
                      className={`rounded border px-2.5 py-1.5 text-xs ${
                        activeLearn?.activeState === s
                          ? 'border-iris-400 bg-iris-500/20 text-white'
                          : 'border-ink-700 bg-ink-950/70 text-mist-300'
                      }`}
                    >
                      <span className="font-mono font-semibold text-volt-400">{s}</span>:{' '}
                      {learnPlan.stateMeanings[s] ?? s}
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              {machine.note && <Notice tone="warn" title="Note on this PDA">{machine.note}</Notice>}
              <div className="grid gap-4 md:grid-cols-[1fr_7.5rem]">
                <StateGraph nodes={nodes} edges={edges} />
                <div className="flex flex-col rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                  <p className="mb-2 text-center text-xs text-mist-400">Stack (top ↑)</p>
                  <div className="flex flex-1 flex-col justify-end gap-1">
                    {!activeStep || activeStep.stack.length === 0 ? (
                      <div className="rounded border border-dashed border-ink-500 py-2 text-center text-xs text-mist-400">
                        λ (empty)
                      </div>
                    ) : (
                      activeStep.stack.map((sym: string, idx: number) => (
                        <div
                          key={`${idx}-${sym}`}
                          className={`rounded border px-2 py-1 text-center font-mono text-sm ${
                            idx === 0
                              ? 'border-iris-400 bg-iris-500/25 font-semibold text-white'
                              : 'border-ink-600 bg-ink-800 text-mist-200'
                          }`}
                        >
                          {sym}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                <p className="mb-1 text-xs text-mist-400">Instantaneous Description (ID) chain</p>
                <p className="overflow-x-auto whitespace-nowrap font-mono text-xs text-mist-200">
                  {run.steps.slice(0, safeStep + 1).map((s) => s.idString).join('  ⊢  ')}
                </p>
              </div>
            </>
          )}
        </div>
      }
      config={
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. a^n b^n, 0^n 1^n, a^n b^(2n), w c w^R, palindrome, equal a and b, balanced ()..."
            examples={PDA_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((p) => generateRandomPdaQuestion(p)); player.reset(); }}
            onLoadToSimulator={() => {
              setMachine(structuredClone(learnPlan.machine));
              setInput(learnPlan.sampleInput);
              setPresetIdx(-1);
              setMode('simulate');
              player.reset();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-iris-400/40 bg-iris-500/10 p-3 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="pda-quick-q" className="text-xs font-medium text-mist-200">
                  Build PDA from any question
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const q = generateRandomPdaQuestion(quickQuestion);
                    setQuickQuestion(q);
                    applyQuickQuestion(q);
                  }}
                  className="chip !border-iris-400/70 !bg-iris-500/20 !text-mist-100 hover:!border-iris-400"
                >
                  🎲 Random Question
                </button>
              </div>
              <input
                id="pda-quick-q"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g. a^n b^(2n), equal a and b, palindrome..."
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1.5 text-xs text-mist-100"
              />
              <button
                type="button"
                disabled={!quickQuestion.trim()}
                onClick={() => applyQuickQuestion(quickQuestion)}
                className="btn-primary !px-2.5 !py-1 !text-xs disabled:opacity-40"
              >
                Build PDA
              </button>
            </div>

            <div>
              <label htmlFor="pda-preset" className="mb-1 block text-xs text-mist-400">Preset PDA</label>
              <select
                id="pda-preset"
                value={presetIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  if (idx < 0) return;
                  setPresetIdx(idx);
                  setMachine(PDA_PRESETS[idx].machine);
                  setInput(PDA_PRESETS[idx].sample);
                  player.reset();
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                {presetIdx === -1 && <option value={-1}>Built: {machine.name}</option>}
                {PDA_PRESETS.map((p, idx) => (
                  <option key={p.machine.id} value={idx}>{p.machine.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="pda-input" className="mb-1 block text-xs text-mist-400">
                Input string w (Σ = {`{${machine.inputAlphabet.join(', ')}}`}, empty = λ)
              </label>
              <input
                id="pda-input"
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
            </div>

            <div>
              <label htmlFor="pda-mode" className="mb-1 block text-xs text-mist-400">Acceptance style</label>
              <select
                id="pda-mode"
                value={machine.acceptanceMode}
                onChange={(e) => {
                  setMachine((m) => ({
                    ...m,
                    acceptanceMode: e.target.value as PdaMachine['acceptanceMode'],
                  }));
                  player.reset();
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                <option value="final-z0">Final state with stack = Z0 (notes)</option>
                <option value="empty-stack">Empty stack (λ)</option>
              </select>
            </div>

            <div>
              <p className="mb-1 text-xs text-mist-400">Transitions δ</p>
              <div className="max-h-48 overflow-y-auto rounded-lg border border-ink-600/70 bg-ink-900/70 p-2 font-mono text-xs text-mist-200">
                {machine.transitions.map((t, i) => <div key={i} className="py-0.5">{formatRule(t)}</div>)}
              </div>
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
          <div className="space-y-1 text-sm">
            <p className="text-mist-100">{activeStep.explanation}</p>
            <p className="font-mono text-xs text-mist-400">
              Remaining input: {activeStep.remainingInput || 'λ'}
            </p>
          </div>
        ) : null
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs">
            <p className="text-mist-400">Built transitions ({activeLearn?.visibleEdges.length ?? 0}/{learnPlan.machine.transitions.length})</p>
            <div className="max-h-28 overflow-y-auto rounded bg-ink-900/70 p-2 font-mono text-mist-200">
              {(activeLearn?.visibleEdges ?? []).map((e, i) => (
                <div key={i}>{e.from} --({e.label})→ {e.to}</div>
              ))}
            </div>
            <p className="text-volt-400">Accepts: {learnPlan.acceptedSamples.join(', ')}</p>
            <p className="text-amber-200">Rejects: {learnPlan.rejectedSamples.join(', ')}</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div
              className={`rounded-lg border px-3 py-2 font-semibold ${
                run.accepted
                  ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                  : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
              }`}
            >
              {run.accepted ? 'ACCEPTED' : 'REJECTED'} ({run.input || 'λ'})
            </div>
            <p className="text-xs text-mist-300">
              {machine.acceptanceMode === 'final-z0'
                ? 'Course convention: accepts when input is consumed, state ∈ F, and stack returns to Z0.'
                : 'Empty-stack mode: accepts when input is consumed and stack is λ.'}
            </p>
          </div>
        )
      }
    />
  );
}