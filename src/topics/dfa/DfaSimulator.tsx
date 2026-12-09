import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Tex } from '../../shared/ui/Tex';
import { Notice } from '../../shared/ui/Notice';
import { DFA_PRESETS, minimizeDfa, runDfa, type DfaMachine } from './engine';

type Mode = 'trace' | 'minimize';

export function DfaSimulator() {
  const [machine, setMachine] = useState<DfaMachine>(DFA_PRESETS[0]);
  const [input, setInput] = useState('01010');
  const [mode, setMode] = useState<Mode>('trace');
  const [newStateName, setNewStateName] = useState('');

  const run = useMemo(() => runDfa(machine, input), [machine, input]);
  const minRes = useMemo(() => minimizeDfa(machine), [machine]);

  const totalSteps = mode === 'trace' ? run.steps.length : minRes.steps.length;
  const player = useStepPlayer(totalSteps);

  const selectPreset = (id: string) => {
    const found = DFA_PRESETS.find((p) => p.id === id);
    if (found) {
      setMachine(structuredClone(found));
      setInput(found.alphabet.includes('0') ? '01010' : 'aabb');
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
        accepting: exists ? m.accepting.filter((x) => x !== s) : [...m.accepting, s],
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

  const activeTrace = mode === 'trace' ? run.steps[player.step] : undefined;
  const activeMin = mode === 'minimize' ? minRes.steps[player.step] : undefined;

  const displayMachine = mode === 'minimize' && player.step === minRes.steps.length - 1 ? minRes.minimized : machine;

  const graphNodes = displayMachine.states.map((s) => ({
    id: s,
    label: s,
    initial: s === displayMachine.initial,
    accepting: displayMachine.accepting.includes(s),
    active: mode === 'trace' ? activeTrace?.state === s : false,
  }));

  const graphEdges = displayMachine.states.flatMap((from) =>
    displayMachine.alphabet.map((sym) => {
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
              onClick={() => {
                setMode('trace');
                player.reset();
              }}
            >
              Trace δ*
            </button>
            <button
              type="button"
              className={mode === 'minimize' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => {
                setMode('minimize');
                player.reset();
              }}
            >
              Minimize (k-equivalence)
            </button>
          </div>

          <StateGraph nodes={graphNodes} edges={graphEdges} />

          {mode === 'trace' && run.valid && (
            <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
              <p className="mb-2 text-xs text-mist-400">Input tape (λ = empty string)</p>
              <div className="flex flex-wrap gap-1 font-mono text-sm">
                {run.input.length === 0 ? (
                  <span className="rounded border border-volt-400 bg-volt-500/20 px-2.5 py-1 text-white">λ</span>
                ) : (
                  run.input.split('').map((ch, idx) => {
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
                {activeMin.partitions.map((block, idx) => (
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
        <div className="space-y-4">
          <div>
            <label htmlFor="dfa-preset" className="mb-1 block text-xs text-mist-400">
              Preset DFA
            </label>
            <select
              id="dfa-preset"
              value={DFA_PRESETS.some((p) => p.id === machine.id) ? machine.id : ''}
              onChange={(e) => selectPreset(e.target.value)}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              {DFA_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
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
                onChange={(e) => {
                  setInput(e.target.value);
                  player.reset();
                }}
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
                    {machine.alphabet.map((sym) => (
                      <th key={sym} className="px-2 py-1.5">
                        {sym}
                      </th>
                    ))}
                    <th className="px-2 py-1.5">F</th>
                  </tr>
                </thead>
                <tbody>
                  {machine.states.map((s) => (
                    <tr key={s} className="border-t border-ink-700/70">
                      <td className="px-2 py-1.5 font-medium text-mist-100">
                        {s === machine.initial ? '→ ' : ''}
                        {s}
                      </td>
                      {machine.alphabet.map((sym) => (
                        <td key={sym} className="px-1.5 py-1">
                          <select
                            aria-label={`δ(${s}, ${sym})`}
                            value={machine.transitions[s]?.[sym] ?? s}
                            onChange={(e) => updateTransition(s, sym, e.target.value)}
                            className="rounded border border-ink-600 bg-ink-900 px-1.5 py-0.5 text-xs text-mist-100"
                          >
                            {machine.states.map((t) => (
                              <option key={t} value={t}>
                                {t}
                              </option>
                            ))}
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
        mode === 'trace' ? (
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
        mode === 'trace' ? (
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
            <p className="text-xs text-mist-300">
              Minimized states: {minRes.minimized.states.join(', ')}
            </p>
          </div>
        )
      }
    />
  );
}