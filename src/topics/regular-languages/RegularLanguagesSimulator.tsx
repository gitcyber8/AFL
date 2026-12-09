import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { analyzeGrammar, convertRegularGrammar, RG_PRESETS, testNfaAcceptance } from './engine';

export function RegularLanguagesSimulator() {
  const [grammarText, setGrammarText] = useState(RG_PRESETS[0].text);
  const [testString, setTestString] = useState(RG_PRESETS[0].sample);

  const analysis = useMemo(() => analyzeGrammar(grammarText), [grammarText]);
  const converted = useMemo(() => convertRegularGrammar(analysis), [analysis]);
  const isAccepted = useMemo(
    () => (converted ? testNfaAcceptance(converted, testString) : null),
    [converted, testString],
  );

  const totalSteps = converted ? 3 : 1;
  const player = useStepPlayer(totalSteps, 900);

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          {!analysis.valid ? (
            <Notice tone="warn" title="Grammar syntax error">{analysis.error}</Notice>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip !border-volt-400/60 !text-volt-400">
                  Classification: {analysis.kind}
                </span>
                <span className="chip">Start: {analysis.startSymbol}</span>
                <span className="chip">Variables: {analysis.variables.join(', ')}</span>
              </div>

              {converted ? (
                <div className="space-y-3">
                  <p className="text-xs text-mist-400">
                    Equivalent Finite Automaton ({converted.conversionKind})
                  </p>
                  <StateGraph
                    nodes={converted.states.map((s) => ({
                      id: s,
                      label: s,
                      initial: s === converted.initial,
                      accepting: converted.accepting.includes(s),
                    }))}
                    edges={converted.transitions.map((t) => ({
                      from: t.from,
                      to: t.to,
                      label: t.symbol,
                    }))}
                  />
                </div>
              ) : (
                <Notice tone="warn" title="Not RLG or LLG">
                  {analysis.kind === 'LG'
                    ? 'This grammar is linear (variables appear in the middle or mixed positions), so it is not directly an RLG or LLG.'
                    : 'This grammar has productions with more than one variable, so it is a general CFG rather than a regular grammar.'}
                </Notice>
              )}
            </>
          )}
        </div>
      }
      config={
        <div className="space-y-4">
          <div>
            <label htmlFor="rg-preset" className="mb-1 block text-xs text-mist-400">Presets from notes</label>
            <select
              id="rg-preset"
              value={RG_PRESETS.find((p) => p.text === grammarText)?.id ?? ''}
              onChange={(e) => {
                const p = RG_PRESETS.find((x) => x.id === e.target.value);
                if (p) {
                  setGrammarText(p.text);
                  setTestString(p.sample);
                  player.reset();
                }
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              <option value="" disabled>Custom grammar</option>
              {RG_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rg-text" className="mb-1 block text-xs text-mist-400">
              Productions (one per line, use λ for empty string)
            </label>
            <textarea
              id="rg-text"
              rows={5}
              value={grammarText}
              onChange={(e) => {
                setGrammarText(e.target.value);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>

          <div>
            <label htmlFor="rg-test" className="mb-1 block text-xs text-mist-400">Test string on equivalent FA</label>
            <input
              id="rg-test"
              type="text"
              value={testString}
              onChange={(e) => setTestString(e.target.value)}
              placeholder="e.g. abba or λ"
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
        converted ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium text-mist-100">{converted.conversionNotes[player.step]}</p>
            <ul className="space-y-1 text-xs text-mist-300">
              {analysis.ruleNotes.map((r, i) => (
                <li key={i}>
                  <span className="font-mono text-mist-100">{r.text}</span> — {r.kind}
                </li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="space-y-1 text-xs text-mist-300">
            {analysis.ruleNotes.map((r, i) => (
              <li key={i}>
                <span className="font-mono text-mist-100">{r.text}</span> — {r.kind}
              </li>
            ))}
          </ul>
        )
      }
      result={
        analysis.valid ? (
          <div className="space-y-3 text-sm">
            {converted && isAccepted !== null && (
              <div
                className={`rounded-lg border px-3 py-2 font-semibold ${
                  isAccepted
                    ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                    : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
                }`}
              >
                String "{testString || 'λ'}": {isAccepted ? 'ACCEPTED' : 'REJECTED'}
              </div>
            )}

            {converted && (
              <div>
                <p className="mb-1.5 text-xs text-mist-400">
                  Converted {analysis.kind === 'RLG' ? 'Left Linear Grammar (LLG)' : 'Right Linear Grammar (RLG)'}
                </p>
                <div className="rounded-lg bg-ink-900/70 p-3 font-mono text-xs leading-relaxed text-mist-100">
                  {converted.convertedGrammar.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-mist-400">Enter a valid grammar to classify and convert.</p>
        )
      }
    />
  );
}