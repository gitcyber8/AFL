import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { formatRule, PDA_PRESETS, runPda, type PdaMachine } from './engine';

export function PdaSimulator() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [machine, setMachine] = useState<PdaMachine>(PDA_PRESETS[0].machine);
  const [input, setInput] = useState(PDA_PRESETS[0].sample);

  const run = useMemo(() => runPda(machine, input), [machine, input]);
  const player = useStepPlayer(run.steps.length);
  const activeStep = run.steps[player.step];

  const nodes = machine.states.map((s) => ({
    id: s,
    label: s,
    initial: s === machine.initial,
    accepting: machine.acceptanceMode === 'final-z0' && machine.accepting.includes(s),
    active: activeStep?.state === s,
  }));

  const edges = machine.transitions.map((t) => ({
    from: t.from,
    to: t.to,
    label: `${t.input},${t.pop}/${t.push.length ? t.push.join('') : 'λ'}`,
    active: Boolean(
      activeStep?.activeEdge &&
        activeStep.activeEdge.from === t.from &&
        activeStep.activeEdge.to === t.to,
    ),
  }));

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          {machine.note && <Notice tone="warn" title="Note on this PDA">{machine.note}</Notice>}

          <div className="grid gap-4 md:grid-cols-[1fr_7.5rem]">
            <StateGraph nodes={nodes} edges={edges} />

            <div className="flex flex-col rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-center text-xs text-mist-400">Stack (top ↑)</p>
              <div className="flex flex-1 flex-col justify-end gap-1">
                {(!activeStep || activeStep.stack.length === 0) ? (
                  <div className="rounded border border-dashed border-ink-500 py-2 text-center text-xs text-mist-400">
                    λ (empty)
                  </div>
                ) : (
                  activeStep.stack.map((sym, idx) => (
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
              {run.steps.slice(0, player.step + 1).map((s) => s.idString).join('  ⊢  ')}
            </p>
          </div>
        </div>
      }
      config={
        <div className="space-y-4">
          <div>
            <label htmlFor="pda-preset" className="mb-1 block text-xs text-mist-400">Preset PDA</label>
            <select
              id="pda-preset"
              value={presetIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setPresetIdx(idx);
                setMachine(PDA_PRESETS[idx].machine);
                setInput(PDA_PRESETS[idx].sample);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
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
              onChange={(e) => {
                setInput(e.target.value);
                player.reset();
              }}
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
              {machine.transitions.map((t, i) => (
                <div key={i} className="py-0.5">{formatRule(t)}</div>
              ))}
            </div>
          </div>
        </div>
      }
      controls={
        <StepControls
          step={player.step}
          totalSteps={run.steps.length}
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
          <div className="space-y-1 text-sm">
            <p className="text-mist-100">{activeStep.explanation}</p>
            <p className="font-mono text-xs text-mist-400">
              Remaining input: {activeStep.remainingInput || 'λ'}
            </p>
          </div>
        ) : null
      }
      result={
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
      }
    />
  );
}