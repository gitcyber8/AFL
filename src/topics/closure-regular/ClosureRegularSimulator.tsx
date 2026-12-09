import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  buildClosureFromQuestion,
  buildClosureRegularLearnPlan,
  CLOSURE_REG_EXAMPLES,
  generateRandomClosureRegQuestion,
} from '../../shared/workspace/otherLearnEngine';
import { CLOSURE_PAIR_PRESETS, runClosureOperation, type ClosureOp } from './engine';

const OPS: { id: ClosureOp; label: string }[] = [
  { id: 'union', label: 'Union (L₁ ∪ L₂)' },
  { id: 'intersection', label: 'Intersection (L₁ ∩ L₂)' },
  { id: 'difference', label: 'Difference (L₁ − L₂)' },
  { id: 'complement', label: 'Complement (L̄₁)' },
  { id: 'reversal', label: 'Reversal (L₁ᴿ)' },
];

export function ClosureRegularSimulator() {
  const [mode, setMode] = useState<'simulate' | 'learn'>('simulate');
  const [presetId, setPresetId] = useState(CLOSURE_PAIR_PRESETS[0].id);
  const [op, setOp] = useState<ClosureOp>('intersection');
  const preset = CLOSURE_PAIR_PRESETS.find((p) => p.id === presetId) ?? CLOSURE_PAIR_PRESETS[0];
  const [input, setInput] = useState(preset.sample);
  const [learnQuestion, setLearnQuestion] = useState('');

  const computed = useMemo(() => runClosureOperation(preset, op, input), [preset, op, input]);

  const activeMachines = useMemo(() => {
    if (mode === 'learn' && learnQuestion.trim()) {
      return buildClosureFromQuestion(learnQuestion, preset.m1);
    }
    return { op, m1: preset.m1, m2: preset.m2 };
  }, [mode, learnQuestion, op, preset]);

  const learnPlan = useMemo(
    () => buildClosureRegularLearnPlan(activeMachines.m1, activeMachines.m2, activeMachines.op),
    [activeMachines],
  );

  const totalSteps = mode === 'simulate' ? computed.run.steps.length : learnPlan.steps.length;
  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1050 : 750);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));
  const activeLearn = learnPlan.steps[safeStep];

  const nodes =
    mode === 'learn' && activeLearn
      ? activeLearn.nodes
      : computed.kind === 'dfa'
        ? computed.dfa.states.map((s: string) => ({
            id: s,
            label: s,
            initial: s === computed.dfa.initial,
            accepting: computed.dfa.accepting.includes(s),
            active: computed.run.steps[safeStep]?.state === s,
          }))
        : computed.nfa.states.map((s: string) => ({
            id: s,
            label: s,
            initial: s === computed.nfa.initial,
            accepting: computed.nfa.accepting.includes(s),
            active: computed.run.steps[safeStep]?.activeStates.includes(s) ?? false,
          }));

  const edges =
    mode === 'learn' && activeLearn
      ? activeLearn.edges
      : computed.kind === 'dfa'
        ? computed.dfa.states.flatMap((from: string) =>
            computed.dfa.alphabet.map((sym: string) => {
              const to = computed.dfa.transitions[from][sym];
              const st = computed.run.steps[safeStep];
              return {
                from,
                to,
                label: sym,
                active: Boolean(st && st.prevState === from && st.symbol === sym && st.state === to),
              };
            }),
          )
        : computed.nfa.transitions.map((t) => ({ from: t.from, to: t.to, label: t.symbol }));

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'simulate' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('simulate'); player.reset(); }}
            >
              Simulate Combined Machine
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
            <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs font-semibold text-iris-400">
              {activeLearn.title}
            </div>
          ) : (
            <p className="text-xs text-mist-400">
              {computed.kind === 'dfa'
                ? `${computed.dfa.name}: ${computed.dfa.states.length} states`
                : `Reversed NFA for ${preset.m1.name}: initial & final swapped, arrows flipped`}
            </p>
          )}
          <StateGraph nodes={nodes} edges={edges} />
        </div>
      }
      config={
        <div className="space-y-4">
          {mode === 'learn' && (
            <GuidedLearnBar
              key={learnQuestion || 'preset-sync'}
              placeholder="e.g. Intersection of ends with a and even b, Complement of contains 101..."
              examples={CLOSURE_REG_EXAMPLES}
              currentQuestion={learnQuestion}
              onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
              onRandomQuestion={() => {
                setLearnQuestion((prev) => generateRandomClosureRegQuestion(prev));
                player.reset();
              }}
            />
          )}

          <div>
            <label htmlFor="cr-preset" className="mb-1 block text-xs text-mist-400">Automata pair (preset)</label>
            <select
              id="cr-preset"
              value={preset.id}
              onChange={(e) => {
                const next = CLOSURE_PAIR_PRESETS.find((x) => x.id === e.target.value)!;
                setPresetId(next.id);
                setInput(next.sample);
                setLearnQuestion('');
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              {CLOSURE_PAIR_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.label}</option>
              ))}
            </select>
          </div>

          <div>
            <p className="mb-1.5 text-xs text-mist-400">Closure operation</p>
            <div className="flex flex-col gap-1.5">
              {OPS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => { setOp(o.id); setLearnQuestion(''); player.reset(); }}
                  className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                    activeMachines.op === o.id
                      ? 'border-volt-400 bg-volt-500/20 text-white'
                      : 'border-ink-600 bg-ink-900/70 text-mist-300 hover:bg-ink-700'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          {mode === 'simulate' && (
            <div>
              <label htmlFor="cr-input" className="mb-1 block text-xs text-mist-400">Test string w</label>
              <input
                id="cr-input"
                type="text"
                value={input}
                onChange={(e) => { setInput(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
            </div>
          )}
        </div>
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
        ) : (
          <p className="text-sm text-mist-200">
            {computed.run.steps[safeStep]?.explanation ?? 'Invalid symbol for this alphabet.'}
          </p>
        )
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs text-mist-300">
            <p className="font-semibold text-mist-100">
              {learnQuestion.trim() ? learnQuestion : `${preset.label} (${op})`}
            </p>
            <p>M₁ states: {activeMachines.m1.states.join(', ')}</p>
            {activeMachines.op !== 'complement' && activeMachines.op !== 'reversal' && (
              <p>M₂ states: {activeMachines.m2.states.join(', ')}</p>
            )}
            {!learnQuestion.trim() && (
              <button
                type="button"
                onClick={() => { setMode('simulate'); player.reset(); }}
                className="btn-ghost !px-3 !py-1.5 !text-xs"
              >
                Test strings on this machine →
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3 text-sm">
            <div className={`rounded-lg border px-3 py-2 font-semibold ${computed.run.accepted ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
              {computed.run.accepted ? 'ACCEPTED' : 'REJECTED'} ({input || 'λ'})
            </div>
            <p className="text-xs text-mist-300">
              {op === 'complement' && 'Complement keeps transitions identical and flips accepting states: F̂ = Q − F.'}
              {op === 'reversal' && 'Reversal flips every transition and swaps initial and final states.'}
              {op === 'union' && 'Product construction accepts (q, r) when q ∈ F₁ or r ∈ F₂.'}
              {op === 'intersection' && 'Product construction accepts (q, r) when q ∈ F₁ and r ∈ F₂.'}
              {op === 'difference' && 'L₁ − L₂ = L₁ ∩ L̄₂ accepts (q, r) when q ∈ F₁ and r ∉ F₂.'}
            </p>
          </div>
        )
      }
    />
  );
}