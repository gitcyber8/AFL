import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { CLOSURE_PAIR_PRESETS, runClosureOperation, type ClosureOp } from './engine';

const OPS: { id: ClosureOp; label: string }[] = [
  { id: 'union', label: 'Union (L₁ ∪ L₂)' },
  { id: 'intersection', label: 'Intersection (L₁ ∩ L₂)' },
  { id: 'difference', label: 'Difference (L₁ − L₂)' },
  { id: 'complement', label: 'Complement (L̄₁)' },
  { id: 'reversal', label: 'Reversal (L₁ᴿ)' },
];

export function ClosureRegularSimulator() {
  const [presetId, setPresetId] = useState(CLOSURE_PAIR_PRESETS[0].id);
  const [op, setOp] = useState<ClosureOp>('intersection');
  const preset = CLOSURE_PAIR_PRESETS.find((p) => p.id === presetId) ?? CLOSURE_PAIR_PRESETS[0];
  const [input, setInput] = useState(preset.sample);

  const computed = useMemo(() => runClosureOperation(preset, op, input), [preset, op, input]);
  const totalSteps = computed.run.steps.length;
  const player = useStepPlayer(totalSteps);

  const nodes =
    computed.kind === 'dfa'
      ? computed.dfa.states.map((s) => ({
          id: s,
          label: s,
          initial: s === computed.dfa.initial,
          accepting: computed.dfa.accepting.includes(s),
          active: computed.run.steps[player.step]?.state === s,
        }))
      : computed.nfa.states.map((s) => ({
          id: s,
          label: s,
          initial: s === computed.nfa.initial,
          accepting: computed.nfa.accepting.includes(s),
          active: computed.run.steps[player.step]?.activeStates.includes(s) ?? false,
        }));

  const edges =
    computed.kind === 'dfa'
      ? computed.dfa.states.flatMap((from) =>
          computed.dfa.alphabet.map((sym) => {
            const to = computed.dfa.transitions[from][sym];
            const st = computed.run.steps[player.step];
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
          <p className="text-xs text-mist-400">
            {computed.kind === 'dfa'
              ? `${computed.dfa.name}: ${computed.dfa.states.length} states`
              : `Reversed NFA for ${preset.m1.name}: initial & final swapped, arrows flipped`}
          </p>
          <StateGraph nodes={nodes} edges={edges} />
        </div>
      }
      config={
        <div className="space-y-4">
          <div>
            <label htmlFor="cr-preset" className="mb-1 block text-xs text-mist-400">Automata pair</label>
            <select
              id="cr-preset"
              value={preset.id}
              onChange={(e) => {
                const next = CLOSURE_PAIR_PRESETS.find((x) => x.id === e.target.value)!;
                setPresetId(next.id);
                setInput(next.sample);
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
                  onClick={() => {
                    setOp(o.id);
                    player.reset();
                  }}
                  className={`rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                    op === o.id
                      ? 'border-volt-400 bg-volt-500/20 text-white'
                      : 'border-ink-600 bg-ink-900/70 text-mist-300 hover:bg-ink-700'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="cr-input" className="mb-1 block text-xs text-mist-400">Test string w</label>
            <input
              id="cr-input"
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
        <p className="text-sm text-mist-200">
          {computed.run.steps[player.step]?.explanation ?? 'Invalid symbol for this alphabet.'}
        </p>
      }
      result={
        <div className="space-y-3 text-sm">
          <div
            className={`rounded-lg border px-3 py-2 font-semibold ${
              computed.run.accepted
                ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
            }`}
          >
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
      }
    />
  );
}