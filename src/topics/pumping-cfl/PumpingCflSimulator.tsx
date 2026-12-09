import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GuidedLearnBar } from '../../shared/workspace/GuidedLearnBar';
import {
  generateRandomPumpingQuestion,
  parsePumpingQuestion,
  PUMPING_EXAMPLE_QUESTIONS,
} from '../../shared/workspace/otherLearnEngine';
import { analyzeCflPumping, PUMPING_LANGUAGES } from './engine';

export function PumpingCflSimulator() {
  const [mode, setMode] = useState<'checker' | 'learn'>('checker');
  const [langId, setLangId] = useState(PUMPING_LANGUAGES[0].id);
  const lang = PUMPING_LANGUAGES.find((l) => l.id === langId) ?? PUMPING_LANGUAGES[0];
  const [p, setP] = useState(3);
  const [w, setW] = useState(lang.suggestValidW(3));
  const [chosenI, setChosenI] = useState(2);
  const [learnQuestion, setLearnQuestion] = useState(PUMPING_EXAMPLE_QUESTIONS[0]);

  const analysis = useMemo(() => analyzeCflPumping(lang, p, w, chosenI), [lang, p, w, chosenI]);
  const learnPlan = useMemo(() => parsePumpingQuestion(learnQuestion), [learnQuestion]);

  const totalSteps = mode === 'checker' ? analysis.decompositions.length : learnPlan.steps.length;
  const player = useStepPlayer(totalSteps, mode === 'learn' ? 1100 : 450);
  const safeStep = Math.min(player.step, Math.max(0, totalSteps - 1));
  const active = analysis.decompositions[safeStep];
  const activeLearn = learnPlan.steps[safeStep];

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'checker' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('checker'); player.reset(); }}
            >
              All uvxyz Splits Checker
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => { setMode('learn'); player.reset(); }}
            >
              Learn: How to Crack Proof (Animated)
            </button>
          </div>

          {mode === 'learn' && activeLearn ? (
            <div className="space-y-3">
              <div className="rounded-lg border border-iris-400/50 bg-iris-500/10 px-3 py-2 text-xs font-semibold text-iris-400">
                {activeLearn.title}
              </div>
              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-4 font-mono text-sm text-volt-400">
                {activeLearn.math}
              </div>
            </div>
          ) : (
            <>
              <Notice title="Why all decompositions matter">
                A valid proof must show a contradiction for <strong>every</strong> split w = uvxyz satisfying |vxy| ≤ p and |vy| ≥ 1 — not just one chosen split.
              </Notice>
              {!analysis.validW ? (
                <Notice tone="warn" title="Invalid candidate string w">{analysis.reason}</Notice>
              ) : active ? (
                <div className="space-y-3">
                  <p className="text-xs text-mist-400">
                    Inspecting decomposition {safeStep + 1} of {analysis.decompositions.length}
                  </p>
                  <div className="flex flex-wrap gap-2 font-mono text-sm">
                    <span className="chip">u = "{active.u || 'λ'}"</span>
                    <span className="chip !border-iris-400 !bg-iris-500/20 !text-white">v = "{active.v || 'λ'}"</span>
                    <span className="chip">x = "{active.x || 'λ'}"</span>
                    <span className="chip !border-iris-400 !bg-iris-500/20 !text-white">y = "{active.y || 'λ'}"</span>
                    <span className="chip">z = "{active.z || 'λ'}"</span>
                  </div>
                  <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-3">
                    <p className="text-xs text-mist-400">Pumped string uvⁱxyⁱz for i = {chosenI}</p>
                    <p className="mt-1 break-all font-mono text-sm text-mist-100">{active.pumped || 'λ'}</p>
                    <p className={`mt-2 text-xs font-semibold ${active.stillInL ? 'text-amber-200' : 'text-volt-400'}`}>
                      {active.stillInL
                        ? 'Still in L (no contradiction for this case and i)'
                        : 'Not in L → Contradiction for this decomposition!'}
                    </p>
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      }
      config={
        mode === 'learn' ? (
          <GuidedLearnBar
            key={learnQuestion}
            placeholder="e.g. Prove a^n b^n c^n is not CFL, prove ww is not CFL, prove a^(n^2) is not CFL..."
            examples={PUMPING_EXAMPLE_QUESTIONS}
            currentQuestion={learnQuestion}
            onSolveQuestion={(q) => { setLearnQuestion(q); player.reset(); }}
            onRandomQuestion={() => { setLearnQuestion((prev) => generateRandomPumpingQuestion(prev)); player.reset(); }}
            onLoadToSimulator={() => {
              const matched = PUMPING_LANGUAGES.find((l) => l.id === learnPlan.langIdHint) ?? PUMPING_LANGUAGES[0];
              setLangId(matched.id);
              setW(matched.suggestValidW(p));
              setMode('checker');
              player.reset();
            }}
          />
        ) : (
          <div className="space-y-4">
            <div>
              <label htmlFor="pl-lang" className="mb-1 block text-xs text-mist-400">Non-CFL language L</label>
              <select
                id="pl-lang"
                value={lang.id}
                onChange={(e) => {
                  const next = PUMPING_LANGUAGES.find((l) => l.id === e.target.value)!;
                  setLangId(next.id);
                  setW(next.suggestValidW(p));
                  player.reset();
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
              >
                {PUMPING_LANGUAGES.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="pl-p" className="mb-1 block text-xs text-mist-400">Pumping length p ({p})</label>
              <input
                id="pl-p"
                type="range"
                min={2}
                max={5}
                value={p}
                onChange={(e) => {
                  const nextP = Number(e.target.value);
                  setP(nextP);
                  setW(lang.suggestValidW(nextP));
                  player.reset();
                }}
                className="w-full"
              />
            </div>
            <div>
              <label htmlFor="pl-w" className="mb-1 block text-xs text-mist-400">Your string w (|w| ≥ p, w ∈ L)</label>
              <input
                id="pl-w"
                type="text"
                value={w}
                onChange={(e) => { setW(e.target.value); player.reset(); }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
              />
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button type="button" className="chip hover:border-volt-400" onClick={() => { setW(lang.suggestValidW(p)); player.reset(); }}>Strong w</button>
                <button type="button" className="chip hover:border-amber-400" onClick={() => { setW(lang.suggestWeakW(p)); player.reset(); }}>Try weak w</button>
              </div>
            </div>
            <div>
              <p className="mb-1 text-xs text-mist-400">Pump exponent i</p>
              <div className="flex gap-1.5">
                {[0, 1, 2, 3].map((iVal: number) => (
                  <button
                    key={iVal}
                    type="button"
                    onClick={() => setChosenI(iVal)}
                    className={`flex-1 rounded-lg border py-1.5 text-xs ${chosenI === iVal ? 'border-volt-400 bg-volt-500/20 text-white' : 'border-ink-600 bg-ink-900 text-mist-300'}`}
                  >
                    i = {iVal}
                  </button>
                ))}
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
        ) : active ? (
          <p className="text-sm text-mist-200">
            Split satisfies |vxy| = {active.v.length + active.x.length + active.y.length} ≤ {p} and |vy| = {active.v.length + active.y.length} ≥ 1.
          </p>
        ) : <p className="text-sm text-mist-400">Choose a valid w ∈ L with |w| ≥ p to inspect all splits.</p>
      }
      result={
        mode === 'learn' ? (
          <p className="text-xs text-mist-300">
            Click "Load into Simulator →" to test EVERY possible split uvxyz on an adversarial string w!
          </p>
        ) : analysis.validW ? (
          <div className="space-y-3 text-sm">
            <div className={`rounded-lg border px-3 py-2 font-semibold ${analysis.allBrokenByChosenI ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : analysis.allBrokenBySomeI ? 'border-iris-400 bg-iris-500/15 text-mist-100' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
              {analysis.allBrokenByChosenI
                ? `Valid proof! All ${analysis.decompositions.length} splits fail for i = ${chosenI}.`
                : analysis.allBrokenBySomeI
                  ? `Valid w (all splits break for some i ∈ {0,2,3}), though i = ${chosenI} leaves some in L.`
                  : 'Weak choice of w: at least one split stays in L for all tested i.'}
            </div>
            <p className="text-xs text-mist-400">Total valid decompositions checked: {analysis.decompositions.length}</p>
          </div>
        ) : <p className="text-sm text-amber-200">Pick a valid w first.</p>
      }
    />
  );
}