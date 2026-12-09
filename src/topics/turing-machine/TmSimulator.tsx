import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  generateRandomTmQuestion,
  parseTmQuestion,
  TM_EXAMPLE_QUESTIONS,
} from '../../shared/workspace/pdaTmLearnEngine';
import { formatTmRule, runTm, TM_PRESETS, type TmMachine } from './engine';

type Mode = 'simulate' | 'scratch' | 'learn';

function TapeRow({
  label,
  tape,
  head,
  stateLabel,
  blank,
  highlightColor,
}: {
  label: string;
  tape: string[];
  head: number;
  stateLabel: string;
  blank: string;
  highlightColor: 'iris' | 'volt';
}) {
  return (
    <div className="space-y-1">
      <p className="text-[11px] font-medium text-mist-400">{label}</p>
      <div className="flex flex-wrap gap-1 font-mono text-sm">
        {tape.map((cell: string, idx: number) => {
          const isHead = idx === head;
          return (
            <div key={idx} className="flex flex-col items-center">
              <div
                className={`min-w-[2.1rem] rounded border px-2 py-1 text-center transition-all duration-300 ${
                  isHead
                    ? highlightColor === 'iris'
                      ? 'scale-105 border-iris-400 bg-iris-500/35 font-bold text-white shadow'
                      : 'scale-105 border-volt-400 bg-volt-500/25 font-bold text-white shadow'
                    : cell === blank
                      ? 'border-ink-700 bg-ink-950 text-mist-400'
                      : 'border-ink-500 bg-ink-800 text-mist-100'
                }`}
              >
                {cell}
              </div>
              <span
                className={`mt-0.5 text-[10px] font-mono ${
                  isHead
                    ? highlightColor === 'iris'
                      ? 'text-iris-400 font-semibold'
                      : 'text-volt-400 font-semibold'
                    : 'text-transparent'
                }`}
              >
                {isHead ? `↑${stateLabel}` : '.'}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function TmSimulator() {
  const [mode, setMode] = useState<Mode>('learn');
  const [presetIdx, setPresetIdx] = useState(0);
  const [machine, setMachine] = useState<TmMachine>(TM_PRESETS[0].machine);
  const [input, setInput] = useState(TM_PRESETS[0].sample);
  const [maxSteps, setMaxSteps] = useState(200);
  const [learnQuestion, setLearnQuestion] = useState(TM_EXAMPLE_QUESTIONS[0]);
  const [quickQuestion, setQuickQuestion] = useState('');
  const [quickSamples, setQuickSamples] = useState<{ accepted: string[]; rejected: string[] } | null>(null);

  const [newStateName, setNewStateName] = useState('');
  const [ruleState, setRuleState] = useState(TM_PRESETS[0].machine.initial);
  const [ruleRead, setRuleRead] = useState('a');
  const [ruleWrite, setRuleWrite] = useState('X');
  const [ruleMove, setRuleMove] = useState<'L' | 'R'>('R');
  const [ruleNext, setRuleNext] = useState(TM_PRESETS[0].machine.states[0]);

  const run = useMemo(() => runTm(machine, input, maxSteps), [machine, input, maxSteps]);
  const learnPlan = useMemo(
    () => parseTmQuestion(learnQuestion, TM_PRESETS[0].machine),
    [learnQuestion],
  );

  const totalSteps = mode === 'learn' ? learnPlan.steps.length : run.steps.length;
  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1100 : 500);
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
          accepting: machine.accepting.includes(s),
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
          from: t.state,
          to: t.nextState,
          label: `${t.read}/${t.write},${t.move}`,
          active: Boolean(
            activeStep?.activeEdge &&
              activeStep.activeEdge.from === t.state &&
              activeStep.activeEdge.to === t.nextState &&
              activeStep.ruleApplied === formatTmRule(t),
          ),
        }));

  const applyQuickQuestion = (qText: string) => {
    const built = parseTmQuestion(qText, TM_PRESETS[0].machine);
    setMachine(structuredClone(built.machine));
    setInput(built.sampleInput);
    setQuickSamples({ accepted: built.acceptedSamples, rejected: built.rejectedSamples });
    setPresetIdx(-1);
    player.reset();
  };

  const resetToBlankTm = () => {
    const template = TM_PRESETS[0].machine;
    const blankTm: TmMachine = {
      ...template,
      id: 'tm-custom-scratch',
      name: 'My Custom TM (From Scratch)',
      states: ['q0', 'qf'],
      inputAlphabet: ['a', 'b'],
      initial: 'q0',
      accepting: ['qf'],
      note: 'Custom TM created from scratch. Add states & transitions below, then test strings!',
      transitions: [
        { state: 'q0', read: 'a', write: 'a', move: 'R', nextState: 'q0' },
        { state: 'q0', read: template.blank, write: template.blank, move: 'R', nextState: 'qf' },
      ],
      ...('tapeAlphabet' in template ? { tapeAlphabet: ['a', 'b', template.blank] } : {}),
    };
    setMachine(blankTm);
    setRuleState('q0');
    setRuleNext('q0');
    setInput('aa');
    setPresetIdx(-1);
    setQuickSamples(null);
    player.reset();
  };

  const addStateToMachine = () => {
    const name = newStateName.trim();
    if (!name || machine.states.includes(name)) return;
    setMachine((m) => ({ ...m, states: [...m.states, name] }));
    setNewStateName('');
  };

  const toggleAcceptingState = (st: string) => {
    setMachine((m) => ({
      ...m,
      accepting: m.accepting.includes(st)
        ? m.accepting.filter((x: string) => x !== st)
        : [...m.accepting, st],
    }));
    player.reset();
  };

  const addTransitionRule = () => {
    const r = (ruleRead.trim() || machine.blank).slice(0, 1);
    const w = (ruleWrite.trim() || machine.blank).slice(0, 1);
    setMachine((m) => {
      const filtered = m.transitions.filter((t) => !(t.state === ruleState && t.read === r));
      return {
        ...m,
        transitions: [...filtered, { state: ruleState, read: r, write: w, move: ruleMove, nextState: ruleNext }],
        ...('tapeAlphabet' in m ? { tapeAlphabet: Array.from(new Set([...(m.tapeAlphabet ?? []), r, w, m.blank])) } : {}),
      };
    });
    player.reset();
  };

  const deleteTransitionRule = (index: number) => {
    setMachine((m) => ({
      ...m,
      transitions: m.transitions.filter((_, i: number) => i !== index),
    }));
    player.reset();
  };

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('learn'); player.reset(); }}
            >
              Learn: Crack &amp; Build (PDF Time t → t+1)
            </button>
            <button
              type="button"
              className={mode === 'simulate' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('simulate'); player.reset(); }}
            >
              Simulate &amp; Animate Tape
            </button>
            <button
              type="button"
              className={mode === 'scratch' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('scratch'); player.reset(); }}
            >
              Create TM From Scratch
            </button>
          </div>

          {mode === 'learn' ? (
            <>
              {!learnPlan.recognized && learnPlan.note && (
                <Notice tone="warn" title="Tip on question phrasing">{learnPlan.note}</Notice>
              )}
              {activeLearn && (
                <div className="flex flex-wrap items-center gap-2 rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs text-mist-100">
                  <span className="chip !border-iris-400 !bg-iris-500/25 !text-white font-semibold">
                    {activeLearn.stepTag}
                  </span>
                  <span className="font-medium">{activeLearn.title}</span>
                  <span className="ml-auto font-mono text-volt-400">{activeLearn.ruleSummary}</span>
                </div>
              )}

              {activeLearn && (
                <div className="space-y-3 rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                  <TapeRow
                    label={`Time ${safeStep} (Before — reading at ${activeLearn.beforeState})`}
                    tape={activeLearn.beforeTape}
                    head={activeLearn.beforeHead}
                    stateLabel={activeLearn.beforeState}
                    blank={learnPlan.machine.blank}
                    highlightColor="iris"
                  />
                  <TapeRow
                    label={`Time ${safeStep + 1} (After — ${activeLearn.tapeAction})`}
                    tape={activeLearn.afterTape}
                    head={activeLearn.afterHead}
                    stateLabel={activeLearn.afterState}
                    blank={learnPlan.machine.blank}
                    highlightColor="volt"
                  />
                </div>
              )}

              <StateGraph nodes={nodes} edges={edges} />

              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                <p className="mb-2 text-xs text-mist-400">State Roles (Control Unit)</p>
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
              {machine.note && <Notice tone="warn" title="Note on this machine">{machine.note}</Notice>}
              {activeStep?.ruleApplied && (
                <div className="rounded-lg border border-volt-400/50 bg-volt-500/10 px-3 py-2 text-xs font-mono text-volt-400">
                  Fired rule: {activeStep.ruleApplied}
                </div>
              )}
              <StateGraph nodes={nodes} edges={edges} />
              {activeStep && (
                <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                  <TapeRow
                    label={`Input Tape (blank: ${machine.blank}) — Step ${safeStep}/${Math.max(0, totalSteps - 1)}`}
                    tape={activeStep.tape}
                    head={activeStep.head}
                    stateLabel={activeStep.state}
                    blank={machine.blank}
                    highlightColor="iris"
                  />
                </div>
              )}
              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                <p className="mb-1 text-xs text-mist-400">Instantaneous Description (ID: x₁ q x₂)</p>
                <div className="max-h-28 overflow-y-auto font-mono text-xs leading-relaxed text-mist-200">
                  {run.steps.slice(0, safeStep + 1).map((s) => (
                    <div key={s.stepNumber}>
                      <span className="text-mist-400">{s.stepNumber}: </span>{s.idString}
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      }
      config={
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. a^n b^n, a^n b^n c^m, a^n b^n c^n, w w^R, w c w, palindrome, a^m b^n | m < n, a^n b a^n..."
            examples={TM_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((p) => generateRandomTmQuestion(p)); player.reset(); }}
            onLoadToSimulator={() => {
              setMachine(structuredClone(learnPlan.machine));
              setInput(learnPlan.sampleInput);
              setQuickSamples({ accepted: learnPlan.acceptedSamples, rejected: learnPlan.rejectedSamples });
              setPresetIdx(-1);
              setMode('simulate');
              player.reset();
            }}
          />
        ) : mode === 'scratch' ? (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={resetToBlankTm} className="btn-primary !px-3 !py-1.5 !text-xs">
                New Blank TM (q0 → qf)
              </button>
              <button
                type="button"
                onClick={() => { setMode('simulate'); player.reset(); }}
                className="btn-ghost !px-3 !py-1.5 !text-xs"
              >
                Test &amp; Animate →
              </button>
            </div>
            <div>
              <label htmlFor="tm-scratch-input" className="mb-1 block text-xs text-mist-400">Test string (empty = λ)</label>
              <input
                id="tm-scratch-input"
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-1.5 font-mono text-sm text-mist-100"
              />
            </div>
            <div className="space-y-2 rounded-lg border border-ink-600/70 bg-ink-900/70 p-2.5">
              <p className="text-xs text-mist-400">1. States (check F for final states — no outgoing edges)</p>
              <div className="flex flex-wrap gap-2">
                {machine.states.map((s: string) => (
                  <label key={s} className="chip gap-1.5 text-xs">
                    <span className="font-mono">{s === machine.initial ? `→${s}` : s}</span>
                    <input type="checkbox" checked={machine.accepting.includes(s)} onChange={() => toggleAcceptingState(s)} />
                    <span className="text-[10px] text-mist-400">F</span>
                  </label>
                ))}
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={newStateName}
                  onChange={(e) => setNewStateName(e.target.value)}
                  placeholder="New state (e.g. q1)"
                  className="min-w-0 flex-1 rounded border border-ink-600 bg-ink-950 px-2 py-1 text-xs text-mist-100"
                />
                <button type="button" onClick={addStateToMachine} className="btn-ghost !px-2.5 !py-1 !text-xs">+ State</button>
              </div>
            </div>
            <div className="space-y-2 rounded-lg border border-ink-600/70 bg-ink-900/70 p-2.5">
              <p className="text-xs text-mist-400">2. Add transition δ(state, read) = (next, write, L/R)</p>
              <div className="grid grid-cols-5 gap-1 text-xs">
                <select aria-label="Current state" value={ruleState} onChange={(e) => setRuleState(e.target.value)} className="rounded border border-ink-600 bg-ink-950 px-1 py-1 text-mist-100">
                  {machine.states.map((s: string) => <option key={s} value={s}>{s}</option>)}
                </select>
                <input aria-label="Read" value={ruleRead} onChange={(e) => setRuleRead(e.target.value)} placeholder="read" className="rounded border border-ink-600 bg-ink-950 px-1.5 py-1 text-center font-mono text-mist-100" />
                <input aria-label="Write" value={ruleWrite} onChange={(e) => setRuleWrite(e.target.value)} placeholder="write" className="rounded border border-ink-600 bg-ink-950 px-1.5 py-1 text-center font-mono text-mist-100" />
                <select aria-label="Move" value={ruleMove} onChange={(e) => setRuleMove(e.target.value as 'L' | 'R')} className="rounded border border-ink-600 bg-ink-950 px-1 py-1 text-mist-100">
                  <option value="R">R</option>
                  <option value="L">L</option>
                </select>
                <select aria-label="Next state" value={ruleNext} onChange={(e) => setRuleNext(e.target.value)} className="rounded border border-ink-600 bg-ink-950 px-1 py-1 text-mist-100">
                  {machine.states.map((s: string) => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>
              <button type="button" onClick={addTransitionRule} className="btn-primary w-full !py-1 !text-xs">
                + Add / Replace Rule (blank = {machine.blank})
              </button>
            </div>
            <div className="max-h-36 overflow-y-auto rounded-lg border border-ink-600/70 bg-ink-900/70 p-2 font-mono text-xs text-mist-200 space-y-1">
              {machine.transitions.map((t, i: number) => (
                <div key={i} className="flex items-center justify-between gap-2">
                  <span>{formatTmRule(t)}</span>
                  <button type="button" onClick={() => deleteTransitionRule(i)} className="text-amber-300" aria-label="Delete rule">×</button>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-iris-400/40 bg-iris-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="tm-quick-q" className="text-xs font-medium text-mist-200">Build TM from any question</label>
                <button
                  type="button"
                  onClick={() => {
                    const q = generateRandomTmQuestion(quickQuestion);
                    setQuickQuestion(q);
                    applyQuickQuestion(q);
                  }}
                  className="chip !border-iris-400/70 !bg-iris-500/20 !text-mist-100 hover:!border-iris-400"
                >
                  🎲 Random Question
                </button>
              </div>
              <input
                id="tm-quick-q"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g. a^n b^n, w w^R, w c w, a^m b^n | m < n..."
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1.5 text-xs text-mist-100"
              />
              <button
                type="button"
                disabled={!quickQuestion.trim()}
                onClick={() => applyQuickQuestion(quickQuestion)}
                className="btn-primary !px-2.5 !py-1 !text-xs disabled:opacity-40"
              >
                Build TM
              </button>
            </div>
            <div>
              <label htmlFor="tm-preset" className="mb-1 block text-xs text-mist-400">Preset Turing Machine</label>
              <select
                id="tm-preset"
                value={presetIdx}
                onChange={(e) => {
                  const idx = Number(e.target.value);
                  if (idx < 0) return;
                  setPresetIdx(idx);
                  setMachine(TM_PRESETS[idx].machine);
                  setInput(TM_PRESETS[idx].sample);
                  setQuickSamples(null);
                  player.reset();
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                {presetIdx === -1 && <option value={-1}>Built: {machine.name}</option>}
                {TM_PRESETS.map((p, idx: number) => <option key={p.machine.id} value={idx}>{p.machine.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="tm-input" className="mb-1 block text-xs text-mist-400">
                Tape input w (Σ = {`{${machine.inputAlphabet.join(', ')}}`}, empty = λ)
              </label>
              <input
                id="tm-input"
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
              {quickSamples && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {quickSamples.accepted.map((s: string) => (
                    <button key={`acc-${s}`} type="button" onClick={() => { setInput(s === 'λ' ? '' : s); player.reset(); }} className="chip font-mono !border-volt-400/50">✓ {s}</button>
                  ))}
                  {quickSamples.rejected.map((s: string) => (
                    <button key={`rej-${s}`} type="button" onClick={() => { setInput(s === 'λ' ? '' : s); player.reset(); }} className="chip font-mono !border-amber-400/50">✗ {s}</button>
                  ))}
                </div>
              )}
            </div>
            <div>
              <label htmlFor="tm-cap" className="mb-1 block text-xs text-mist-400">Step cap</label>
              <select
                id="tm-cap"
                value={maxSteps}
                onChange={(e) => { setMaxSteps(Number(e.target.value)); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                <option value={100}>100 steps</option>
                <option value={200}>200 steps</option>
                <option value={500}>500 steps</option>
              </select>
            </div>
            <div>
              <p className="mb-1 text-xs text-mist-400">Transition function δ</p>
              <div className="max-h-44 overflow-y-auto rounded-lg border border-ink-600/70 bg-ink-900/70 p-2 font-mono text-xs text-mist-200">
                {machine.transitions.map((t, i: number) => <div key={i} className="py-0.5">{formatTmRule(t)}</div>)}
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
            <p className="text-xs text-volt-400">Approach: {learnPlan.strategy}</p>
            {activeLearn && <p className="text-mist-100">{activeLearn.why}</p>}
          </div>
        ) : activeStep ? (
          <div className="space-y-1 text-sm">
            <p className="text-mist-100">{activeStep.explanation}</p>
            <p className="font-mono text-xs text-mist-400">ID: {activeStep.idString}</p>
          </div>
        ) : null
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs">
            <p className="text-mist-400">
              Discovered transitions ({activeLearn?.visibleEdges.length ?? 0}/{learnPlan.machine.transitions.length})
            </p>
            <div className="max-h-28 overflow-y-auto rounded bg-ink-900/70 p-2 font-mono text-mist-200">
              {(activeLearn?.visibleEdges ?? []).map((e, i: number) => (
                <div key={i}>δ({e.from}, {e.label.split(',')[0]}) → {e.to} ({e.label})</div>
              ))}
            </div>
            <p className="text-volt-400">Accepts: {learnPlan.acceptedSamples.join(', ')}</p>
            <p className="text-amber-200">Rejects: {learnPlan.rejectedSamples.join(', ')}</p>
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className={`rounded-lg border px-3 py-2 font-semibold ${run.status === 'accepted' ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
              {run.status === 'accepted' && `ACCEPTED in ${run.steps.length - 1} steps (halted in final state)`}
              {run.status === 'rejected' && `HALTED & REJECTED at step ${run.steps.length - 1}`}
              {run.status === 'step-limit' && `STEP LIMIT (${maxSteps}) REACHED — possible infinite loop`}
            </div>
            <p className="text-xs text-mist-300">
              7-tuple: ({`{${machine.states.join(',')}}`}, {`{${machine.inputAlphabet.join(',')}}`}, Γ, δ, {machine.initial}, {machine.blank}, {`{${machine.accepting.join(',')}}`})
            </p>
          </div>
        )
      }
    />
  );
}