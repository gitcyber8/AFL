import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { StateGraph } from '../../shared/workspace/StateGraph';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  generateRandomRgQuestion,
  parseRgQuestion,
  RG_EXAMPLE_QUESTIONS,
} from '../../shared/workspace/otherLearnEngine';
import { analyzeGrammar, convertRegularGrammar, RG_PRESETS, testNfaAcceptance } from './engine';

type Mode = 'simulate' | 'learn';

export function RegularLanguagesSimulator() {
  const [mode, setMode] = useState<Mode>('simulate');
  const [grammarText, setGrammarText] = useState(RG_PRESETS[0].text);
  const [testString, setTestString] = useState(RG_PRESETS[0].sample);
  const [learnQuestion, setLearnQuestion] = useState(RG_EXAMPLE_QUESTIONS[0]);
  const [quickQuestion, setQuickQuestion] = useState('');

  const analysis = useMemo(() => analyzeGrammar(grammarText), [grammarText]);
  const converted = useMemo(() => convertRegularGrammar(analysis), [analysis]);
  const isAccepted = useMemo(
    () => (converted ? testNfaAcceptance(converted, testString) : null),
    [converted, testString],
  );
  const learnPlan = useMemo(() => parseRgQuestion(learnQuestion), [learnQuestion]);

  const totalSteps = mode === 'simulate' ? (converted ? 3 : 1) : learnPlan.steps.length;
  const player = useStepPlayer(totalSteps, 950);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));
  const activeLearn = learnPlan.steps[safeStep];

  const applyQuickQuestion = (qText: string) => {
    const built = parseRgQuestion(qText);
    setGrammarText(built.grammarText);
    setTestString(built.sampleInput);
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
              Classify &amp; Convert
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
              <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs font-semibold text-iris-400">
                {activeLearn.title}
              </div>
              <StateGraph nodes={activeLearn.nodes} edges={activeLearn.edges} />
              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3 font-mono text-xs text-mist-100">
                {activeLearn.grammarLines.map((l: string) => <div key={l}>{l}</div>)}
              </div>
            </>
          ) : !analysis.valid ? (
            <Notice tone="warn" title="Grammar syntax error">{analysis.error}</Notice>
          ) : (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip !border-volt-400/60 !text-volt-400">Classification: {analysis.kind}</span>
                <span className="chip">Start: {analysis.startSymbol}</span>
                <span className="chip">Variables: {analysis.variables.join(', ')}</span>
              </div>
              {converted ? (
                <div className="space-y-3">
                  <p className="text-xs text-mist-400">Equivalent Finite Automaton ({converted.conversionKind})</p>
                  <StateGraph
                    nodes={converted.states.map((s: string) => ({
                      id: s,
                      label: s,
                      initial: s === converted.initial,
                      accepting: converted.accepting.includes(s),
                    }))}
                    edges={converted.transitions.map((t) => ({ from: t.from, to: t.to, label: t.symbol }))}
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
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. RLG ending with ab, LLG ending with ab, even a's, contains aba..."
            examples={RG_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((p) => generateRandomRgQuestion(p)); player.reset(); }}
            onLoadToSimulator={() => {
              setGrammarText(learnPlan.grammarText);
              setTestString(learnPlan.sampleInput);
              setQuickQuestion(learnQuestion);
              setMode('simulate');
              player.reset();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div className="space-y-2 rounded-lg border border-iris-400/40 bg-iris-500/10 p-3">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="rg-quick-q" className="text-xs font-medium text-mist-200">
                  Build Grammar from question
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const q = generateRandomRgQuestion(quickQuestion);
                    setQuickQuestion(q);
                    applyQuickQuestion(q);
                  }}
                  className="chip !border-iris-400/70 !bg-iris-500/20 !text-mist-100 hover:!border-iris-400"
                >
                  🎲 Random Question
                </button>
              </div>
              <input
                id="rg-quick-q"
                type="text"
                value={quickQuestion}
                onChange={(e) => setQuickQuestion(e.target.value)}
                placeholder="e.g. RLG ending with ab, LLG ending with ab, even a..."
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-2.5 py-1.5 text-xs text-mist-100"
              />
              <button
                type="button"
                disabled={!quickQuestion.trim()}
                onClick={() => applyQuickQuestion(quickQuestion)}
                className="btn-primary !px-2.5 !py-1 !text-xs disabled:opacity-40"
              >
                Build Grammar
              </button>
            </div>

            <div>
              <label htmlFor="rg-preset" className="mb-1 block text-xs text-mist-400">Presets from notes</label>
              <select
                id="rg-preset"
                value={RG_PRESETS.find((p) => p.text === grammarText)?.id ?? ''}
                onChange={(e) => {
                  const p = RG_PRESETS.find((x) => x.id === e.target.value);
                  if (p) { setGrammarText(p.text); setTestString(p.sample); player.reset(); }
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                <option value="" disabled>Custom / Built grammar</option>
                {RG_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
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
                onChange={(e) => { setGrammarText(e.target.value); player.reset(); }}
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
        ) : converted ? (
          <div className="space-y-2 text-sm">
            <p className="font-medium text-mist-100">{converted.conversionNotes[safeStep]}</p>
            <ul className="space-y-1 text-xs text-mist-300">
              {analysis.ruleNotes.map((r, i: number) => (
                <li key={i}><span className="font-mono text-mist-100">{r.text}</span> — {r.kind}</li>
              ))}
            </ul>
          </div>
        ) : (
          <ul className="space-y-1 text-xs text-mist-300">
            {analysis.ruleNotes.map((r, i: number) => (
              <li key={i}><span className="font-mono text-mist-100">{r.text}</span> — {r.kind}</li>
            ))}
          </ul>
        )
      }
      result={
        mode === 'learn' ? (
          <div className="space-y-2 text-xs">
            <p className="text-mist-400">Complete Grammar</p>
            <div className="rounded bg-ink-900/70 p-2 font-mono text-volt-400 whitespace-pre-wrap">{learnPlan.grammarText}</div>
          </div>
        ) : analysis.valid ? (
          <div className="space-y-3 text-sm">
            {converted && isAccepted !== null && (
              <div className={`rounded-lg border px-3 py-2 font-semibold ${isAccepted ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
                String "{testString || 'λ'}": {isAccepted ? 'ACCEPTED' : 'REJECTED'}
              </div>
            )}
            {converted && (
              <div>
                <p className="mb-1.5 text-xs text-mist-400">
                  Converted {analysis.kind === 'RLG' ? 'Left Linear Grammar (LLG)' : 'Right Linear Grammar (RLG)'}
                </p>
                <div className="rounded-lg bg-ink-900/70 p-3 font-mono text-xs leading-relaxed text-mist-100">
                  {converted.convertedGrammar.map((line: string) => <div key={line}>{line}</div>)}
                </div>
              </div>
            )}
          </div>
        ) : <p className="text-sm text-mist-400">Enter a valid grammar to classify and convert.</p>
      }
    />
  );
}