

import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { formatTmRule, runTm, TM_PRESETS, type TmMachine } from './engine';

export function TmSimulator() {
  const [presetIdx, setPresetIdx] = useState(0);
  const [machine, setMachine] = useState<TmMachine>(TM_PRESETS[0].machine);
  const [input, setInput] = useState(TM_PRESETS[0].sample);
  const [maxSteps, setMaxSteps] = useState(200);

  const run = useMemo(() => runTm(machine, input, maxSteps), [machine, input, maxSteps]);
  const player = useStepPlayer(run.steps.length, 450);
  const activeStep = run.steps[player.step];

  const nodes = machine.states.map((s) => ({
    id: s,
    label: s,
    initial: s === machine.initial,
    accepting: machine.accepting.includes(s),
    active: activeStep?.state === s,
  }));

  const edges = machine.transitions.map((t) => ({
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

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          {machine.note && <Notice tone="warn" title="Note on this machine">{machine.note}</Notice>}

          <StateGraph nodes={nodes} edges={edges} />

          {activeStep && (
            <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-xs text-mist-400">
                Tape (blank symbol: {machine.blank} / □) — head at cell {activeStep.head}
              </p>
              <div className="flex flex-wrap gap-1 font-mono text-sm">
                {activeStep.tape.map((cell, idx) => {
                  const isHead = idx === activeStep.head;
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      <div
                        className={`min-w-[2.1rem] rounded border px-2 py-1 text-center ${
                          isHead
                            ? 'border-iris-400 bg-iris-500/30 font-bold text-white'
                            : cell === machine.blank
                              ? 'border-ink-700 bg-ink-950 text-mist-400'
                              : 'border-ink-500 bg-ink-800 text-mist-100'
                        }`}
                      >
                        {cell}
                      </div>
                      <span className="mt-0.5 h-3 text-[10px] text-iris-400">{isHead ? '▲' : ''}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
            <p className="mb-1 text-xs text-mist-400">Instantaneous Description (ID) trace</p>
            <div className="max-h-28 overflow-y-auto font-mono text-xs leading-relaxed text-mist-200">
              {run.steps.slice(0, player.step + 1).map((s) => (
                <div key={s.stepNumber}>
                  <span className="text-mist-400">{s.stepNumber}: </span>
                  {s.idString}
                </div>
              ))}
            </div>
          </div>
        </div>
      }
      config={
        <div className="space-y-4">
          <div>
            <label htmlFor="tm-preset" className="mb-1 block text-xs text-mist-400">Preset Turing Machine</label>
            <select
              id="tm-preset"
              value={presetIdx}
              onChange={(e) => {
                const idx = Number(e.target.value);
                setPresetIdx(idx);
                setMachine(TM_PRESETS[idx].machine);
                setInput(TM_PRESETS[idx].sample);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              {TM_PRESETS.map((p, idx) => (
                <option key={p.machine.id} value={idx}>{p.machine.name}</option>
              ))}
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
              onChange={(e) => {
                setInput(e.target.value);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>

          <div>
            <label htmlFor="tm-cap" className="mb-1 block text-xs text-mist-400">Step cap (infinite-loop guard)</label>
            <select
              id="tm-cap"
              value={maxSteps}
              onChange={(e) => {
                setMaxSteps(Number(e.target.value));
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              <option value={100}>100 steps</option>
              <option value={200}>200 steps</option>
              <option value={500}>500 steps</option>
            </select>
          </div>

          <div>
            <p className="mb-1 text-xs text-mist-400">Transition function δ</p>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-ink-600/70 bg-ink-900/70 p-2 font-mono text-xs text-mist-200">
              {machine.transitions.map((t, i) => (
                <div key={i} className="py-0.5">{formatTmRule(t)}</div>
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
            <p className="font-mono text-xs text-mist-400">ID: {activeStep.idString}</p>
          </div>
        ) : null
      }
      result={
        <div className="space-y-3 text-sm">
          <div
            className={`rounded-lg border px-3 py-2 font-semibold ${
              run.status === 'accepted'
                ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
            }`}
          >
            {run.status === 'accepted' && `ACCEPTED in ${run.steps.length - 1} steps`}
            {run.status === 'rejected' && `HALTED & REJECTED at step ${run.steps.length - 1}`}
            {run.status === 'step-limit' && `STEP LIMIT (${maxSteps}) REACHED — possible infinite loop`}
          </div>
          <p className="text-xs text-mist-300">
            7-tuple: ({`{${machine.states.join(',')}}`}, {`{${machine.inputAlphabet.join(',')}}`}, Γ, δ, {machine.initial}, {machine.blank}, {`{${machine.accepting.join(',')}}`})
          </p>
        </div>
      }
    />
  );
}