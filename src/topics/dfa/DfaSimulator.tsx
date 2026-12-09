import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Tex } from '../../shared/ui/Tex';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  DFA_EXAMPLE_QUESTIONS,
  generateRandomDfaQuestion,
  makeReducibleDfa,
  parseDfaQuestion,
} from '../../shared/workspace/dfaLearnEngine';
import { DFA_PRESETS, minimizeDfa, runDfa, type DfaMachine } from './engine';

type Mode = 'trace' | 'minimize' | 'learn';

export function DfaSimulator() {
  const [machine, setMachine] = useState<DfaMachine>(DFA_PRESETS[0]);
  const [input, setInput] = useState('01010');
  const [mode, setMode] = useState<Mode>('trace');
  const [newStateName, setNewStateName] = useState('');
  const [learnQuestion, setLearnQuestion] = useState(DFA_EXAMPLE_QUESTIONS[0]);
  const [quickQuestion, setQuickQuestion] = useState('');
  const [questionNotice, setQuestionNotice] = useState<string | null>(null);

  const run = useMemo(() => runDfa(machine, input), [machine, input]);
  const minRes = useMemo(() => minimizeDfa(machine), [machine]);
  const learnPlan = useMemo(
    () => parseDfaQuestion(learnQuestion, DFA_PRESETS[0]),
    [learnQuestion],
  );

  const totalSteps =
    mode === 'trace'
      ? run.steps.length
      : mode === 'minimize'
        ? minRes.steps.length
        : learnPlan.steps.length;

  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1100 : 750);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));

  const applyQuestionToSimulator = (qText: string, withRedundantStates = false) => {
    const plan = parseDfaQuestion(qText, DFA_PRESETS[0]);
    const built = withRedundantStates ? makeReducibleDfa(plan.machine) : plan.machine;
    setMachine(structuredClone(built));
    const sample = plan.acceptedSamples[0];
    setInput(!sample || sample === 'λ' ? '' : sample);
    setQuestionNotice(plan.recognized ? null : plan.note ?? null);
    player.reset();
  };

  const handleRandomInSim = (withRedundantStates = false) => {
    const q = generateRandomDfaQuestion(quickQuestion);
    setQuickQuestion(q);
    applyQuestionToSimulator(q, withRedundantStates);
  };

  const selectPreset = (id: string) => {
    const found = DFA_PRESETS.find((p) => p.id === id);
    if (found) {
      setMachine(structuredClone(found));
      setInput(found.alphabet.includes('0') ? '01010' : 'aabb');
      setQuestionNotice(null);
      player.reset();
    }
  };

  const updateTransition = (from: string, sym: string, to: string) => {
    setMachine((m) => ({
      ...m,
      transitions: {
        ...m.transitions,
        [from]: { ...m.transitions[from], [sym]: to },
      },
    }));
    player.reset();
  };

  const toggleAccepting = (s: string) => {
    setMachine((m) => {
      const exists = m.accepting.includes(s);
      return {
        ...m,
        accepting: exists ? m.accepting.filter((x: string) => x !== s) : [...m.accepting, s],
      };
    });
    player.reset();
  };

  const addState = () => {
    const name = newStateName.trim();
    if (!name || machine.states.includes(name)) return;
    const row: Record<string, string> = {};
    for (const sym of machine.alphabet) row[sym] = name;
    setMachine((m) => ({
      ...m,
      states: [...m.states, name],
      transitions: { ...m.transitions, [name]: row },
    }));
    setNewStateName('');
    player.reset();
  };

  const activeTrace = mode === 'trace' ? run.steps[safeStep] : undefined;
  const activeMin = mode === 'minimize' ? minRes.steps[safeStep] : undefined;
  const activeLearn = mode === 'learn' ? learnPlan.steps[safeStep] : undefined;

  const displayMachine =
    mode === 'minimize' && safeStep === minRes.steps.length - 1 ? minRes.minimized : machine;

  const graphNodes =
    mode === 'learn' && activeLearn
      ? learnPlan.machine.states.map((s: string) => ({
          id: s,
          label: s,
          initial: s === learnPlan.machine.initial,
          accepting: activeLearn.showAccepting && learnPlan.machine.accepting.includes(s),
          active: activeLearn.activeState === s || activeLearn.activeEdge?.to === s,
        }))
      : displayMachine.states.map((s: string) => ({
          id: s,
          label: s,
          initial: s === displayMachine.initial,
          accepting: displayMachine.accepting.includes(s),
          active: mode === 'trace' ? activeTrace?.state === s : false,
        }));

  const graphEdges =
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
      : displayMachine.states.flatMap((from: string) =>
          displayMachine.alphabet.map((sym: string) => {
            const to = displayMachine.transitions[from]?.[sym] ?? from;
            const isEdgeActive =
              mode === 'trace' &&
              activeTrace &&
              activeTrace.prevState === from &&
              activeTrace.symbol === sym &&
              activeTrace.state === to;
            return { from, to, label: sym, active: Boolean(isEdgeActive) };
          }),
        );

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'trace' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('trace'); player.reset(); }}
            >
              Trace δ*
            </button>
            <button
              type="button"
              className={mode === 'minimize' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('minimize'); player.reset(); }}
            >
              Minimize (k-equivalence)
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('learn'); player.reset(); }}
            >
              Learn: Crack &amp; Build (Animated)
            </button>
          </div>

          {mode === 'learn' && !learnPlan.recognized && learnPlan.note && (
            <Notice tone="warn" title="Tip on question phrasing">{learnPlan.note}</Notice>
          )}

          {mode !== 'learn' && questionNotice && (
            <Notice tone="warn" title="Tip on question phrasing">{questionNotice}</Notice>
          )}

          {mode === 'learn' && activeLearn && (
            <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs text-mist-100">
              <span className="font-semibold text-iris-400">{activeLearn.title}</span>
              <span className="mx-2 text-ink-500">|</span>
              <span className="font-mono text-volt-400">{activeLearn.decisionSummary}</span>
            </div>
          )}

          <StateGraph nodes={graphNodes} edges={graphEdges} />

          {mode === 'learn' && (
            <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-xs text-mist-400">What each state remembers</p>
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
                    {learnPlan.stateMeanings[s]}
                  </div>
                ))}
              </div>
            </div>
          )}

          {mode === 'trace' && run.valid && (
            <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-xs text-mist-400">Input tape (λ = empty string)</p>
              <div className="flex flex-wrap gap-1 font-mono text-sm">
                {run.input.length === 0 ? (
                  <span className="rounded border border-volt-400 bg-volt-500/20 px-2.5 py-1 text-white">λ</span>
                ) : (
                  run.input.split('').map((ch: string, idx: number) => {
                    const isRead = idx < (activeTrace?.index ?? 0);
                    const isNext = idx === (activeTrace?.index ?? 0);
                    return (
                      <span
                        key={`${idx}-${ch}`}
                        className={`rounded border px-2.5 py-1 ${
                          isNext
                            ? 'border-iris-400 bg-iris-500/30 font-semibold text-white'
                            : isRead
                              ? 'border-ink-600 bg-ink-800 text-mist-400'
                              : 'border-ink-500 bg-ink-900 text-mist-100'
                        }`}
                      >
                        {ch}
                      </span>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {mode === 'minimize' && activeMin && (
            <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-xs text-mist-400">{activeMin.title}</p>
              <div className="flex flex-wrap gap-2">
                {activeMin.partitions.map((block: string[], idx: number) => (
                  <span key={idx} className="chip !border-iris-400/60 !bg-iris-500/10 !px-3 !py-1 text-sm">
                    {`{ ${block.join(', ')} }`}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      }
      config={
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. Strings over {a,b} ending with aba, binary divisible by 3, even a and odd b..."
            examples={DFA_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((p) => generateRandomDfaQuestion(p)); player.reset(); }}
            onLoadToSimulator={() => {
              setMachine(structuredClone(learnPlan.machine));
              const sample = learnPlan.acceptedSamples[0];
              setInput(!sample || sample === 'λ' ? '' : sample);
              setQuickQuestion(learnQuestion);
              setQuestionNotice(null);
              setMode('trace');
              player.reset();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-iris-400/40 bg-iris-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="dfa-quick-q" className="text-xs font-medium text-mist-200">
                  {mode === 'minimize' ? 'Minimize any question / random DFA' : 'Build DFA from any question'}
                </label>
                <button
                  type="button"
                  onClick={() => handleRandomInSim(mode === 'minimize')}
                  className="chip !border-iris-400/70 !bg-iris-500/20 !text-mist-100 hover:!border-iris-400"
                >
                  🎲 Random {mode === 'minimize' ? 'Reducible DFA' : 'Question'}
                </button>
              </div>
              <input
                id="dfa-quick-q"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g. ends with ab, contains 101, divisible by 3..."
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1.5 text-xs text-mist-100"
              />
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  disabled={!quickQuestion.trim()}
                  onClick={() => applyQuestionToSimulator(quickQuestion, false)}
                  className="btn-primary !px-2.5 !py-1 !text-xs disabled:opacity-40"
                >
                  Build DFA
                </button>
                {mode === 'minimize' && (
                  <button
                    type="button"
                    onClick={() => {
                      const q = quickQuestion.trim() || machine.name;
                      if (quickQuestion.trim()) {
                        applyQuestionToSimulator(q, true);
                      } else {
                        setMachine((m) => makeReducibleDfa(m));
                        player.reset();
                      }
                    }}
                    className="btn-ghost !px-2.5 !py-1 !text-xs"
                  >
                    + Add Redundant States to Minimize
                  </button>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="dfa-preset" className="mb-1 block text-xs text-mist-400">Preset DFA</label>
              <select
                id="dfa-preset"
                value={DFA_PRESETS.some((p) => p.id === machine.id) ? machine.id : ''}
                onChange={(e) => selectPreset(e.target.value)}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                {!DFA_PRESETS.some((p) => p.id === machine.id) && (
                  <option value="">Built: {machine.name}</option>
                )}
                {DFA_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {mode === 'trace' && (
              <div>
                <label htmlFor="dfa-input" className="mb-1 block text-xs text-mist-400">
                  Input string w (Σ = {`{${machine.alphabet.join(', ')}}`}, empty = λ)
                </label>
                <input
                  id="dfa-input"
                  type="text"
                  value={input}
                  onChange={(e) => { setInput(e.target.value); player.reset(); }}
                  placeholder="e.g. 010 or λ"
                  className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
                />
              </div>
            )}

            <div>
              <p className="mb-1.5 text-xs text-mist-400">Transition table δ (editable)</p>
              <div className="overflow-x-auto rounded-lg border border-ink-600/70">
                <table className="w-full text-left text-xs">
                  <thead className="bg-ink-900 text-mist-300">
                    <tr>
                      <th className="px-2 py-1.5">State</th>
                      {machine.alphabet.map((sym: string) => <th key={sym} className="px-2 py-1.5">{sym}</th>)}
                      <th className="px-2 py-1.5">F</th>
                    </tr>
                  </thead>
                  <tbody>
                    {machine.states.map((s: string) => (
                      <tr key={s} className="border-t border-ink-700/70">
                        <td className="px-2 py-1.5 font-medium text-mist-100">
                          {s === machine.initial ? '→ ' : ''}{s}
                        </td>
                        {machine.alphabet.map((sym: string) => (
                          <td key={sym} className="px-1.5 py-1">
                            <select
                              aria-label={`δ(${s}, ${sym})`}
                              value={machine.transitions[s]?.[sym] ?? s}
                              onChange={(e) => updateTransition(s, sym, e.target.value)}
                              className="rounded border border-ink-600 bg-ink-900 px-1.5 py-0.5 text-xs text-mist-100"
                            >
                              {machine.states.map((t: string) => <option key={t} value={t}>{t}</option>)}
                            </select>
                          </td>
                        ))}
                        <td className="px-2 py-1">
                          <input
                            type="checkbox"
                            aria-label={`Accepting state ${s}`}
                            checked={machine.accepting.includes(s)}
                            onChange={() => toggleAccepting(s)}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-2 flex gap-2">
                <input
                  type="text"
                  value={newStateName}
                  onChange={(e) => setNewStateName(e.target.value)}
                  placeholder="New state (e.g. q4)"
                  className="min-w-0 flex-1 rounded-lg border border-ink-600 bg-ink-900 px-2.5 py-1 text-xs text-mist-100"
                />
                <button type="button" className="btn-ghost !px-2.5 !py-1 !text-xs" onClick={addState}>
                  Add state
                </button>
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
        ) : mode === 'trace' ? (
          !run.valid ? (
            <Notice tone="warn" title="Invalid input">{run.error}</Notice>
          ) : activeTrace ? (
            <div className="space-y-2 text-sm">
              <p className="text-mist-100">{activeTrace.explanation}</p>
              <p className="text-xs text-mist-400">
                Consumed: <span className="font-mono text-mist-200">{activeTrace.consumed || 'λ'}</span> | Remaining:{' '}
                <span className="font-mono text-mist-200">{activeTrace.remaining || 'λ'}</span>
              </p>
            </div>
          ) : null
        ) : activeMin ? (
          <div className="space-y-1 text-sm">
            <p className="font-medium text-mist-100">{activeMin.title}</p>
            <p className="text-mist-300">{activeMin.explanation}</p>
          </div>
        ) : null
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs">
            <p className="text-mist-400">Transitions built so far ({activeLearn?.visibleEdges.length ?? 0}/{learnPlan.machine.states.length * learnPlan.machine.alphabet.length})</p>
            <div className="max-h-28 overflow-y-auto rounded bg-ink-900/70 p-2 font-mono text-mist-200">
              {(activeLearn?.visibleEdges ?? []).map((e, i) => (
                <div key={i}>δ({e.from}, {e.label}) = {e.to}</div>
              ))}
            </div>
            <p className="text-volt-400">Accepts: {learnPlan.acceptedSamples.join(', ')}</p>
            <p className="text-amber-200">Rejects: {learnPlan.rejectedSamples.join(', ')}</p>
          </div>
        ) : mode === 'trace' ? (
          !run.valid ? (
            <p className="text-sm text-amber-200">Fix the input string to run δ*.</p>
          ) : (
            <div className="space-y-3">
              <div
                className={`rounded-lg border px-3 py-2 text-sm font-semibold ${
                  run.accepted
                    ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                    : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                }`}
              >
                {run.accepted ? 'ACCEPTED' : 'REJECTED'}
              </div>
              <div className="rounded-lg bg-ink-900/70 px-3 py-2 text-sm">
                <Tex tex={run.latexTrace} />
              </div>
              <p className="text-xs text-mist-400">
                5-tuple: M = ({`{${machine.states.join(',')}}`}, {`{${machine.alphabet.join(',')}}`}, δ, {machine.initial},{' '}
                {`{${machine.accepting.join(',')}}`})
              </p>
            </div>
          )
        ) : (
          <div className="space-y-2 text-sm">
            <p className="text-mist-200">
              Reduced from <strong>{machine.states.length}</strong> states to{' '}
              <strong className="text-volt-400">{minRes.minimized.states.length}</strong> states.
            </p>
            {minRes.unreachable.length > 0 && (
              <p className="text-xs text-mist-400">Unreachable removed: {minRes.unreachable.join(', ')}</p>
            )}
            <p className="text-xs text-mist-300">Minimized states: {minRes.minimized.states.join(', ')}</p>
          </div>
        )
      }
    />
  );
}