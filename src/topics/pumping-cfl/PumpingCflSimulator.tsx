import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { analyzeCflPumping, PUMPING_LANGUAGES } from './engine';

export function PumpingCflSimulator() {
  const [langId, setLangId] = useState(PUMPING_LANGUAGES[0].id);
  const lang = PUMPING_LANGUAGES.find((l) => l.id === langId) ?? PUMPING_LANGUAGES[0];
  const [p, setP] = useState(3);
  const [w, setW] = useState(lang.suggestValidW(3));
  const [chosenI, setChosenI] = useState(2);

  const analysis = useMemo(() => analyzeCflPumping(lang, p, w, chosenI), [lang, p, w, chosenI]);
  const player = useStepPlayer(analysis.decompositions.length, 450);
  const active = analysis.decompositions[player.step];

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <Notice title="Why all decompositions matter">
            A valid proof must show a contradiction for <strong>every</strong> split w = uvxyz satisfying |vxy| ≤ p and |vy| ≥ 1 — not just one chosen split.
          </Notice>

          {!analysis.validW ? (
            <Notice tone="warn" title="Invalid candidate string w">{analysis.reason}</Notice>
          ) : active ? (
            <div className="space-y-3">
              <p className="text-xs text-mist-400">
                Inspecting decomposition {player.step + 1} of {analysis.decompositions.length}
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
        </div>
      }
      config={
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
              {PUMPING_LANGUAGES.map((l) => (
                <option key={l.id} value={l.id}>{l.name}</option>
              ))}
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
              onChange={(e) => {
                setW(e.target.value);
                player.reset();
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
            <div className="mt-2 flex flex-wrap gap-1.5">
              <button
                type="button"
                className="chip hover:border-volt-400"
                onClick={() => {
                  setW(lang.suggestValidW(p));
                  player.reset();
                }}
              >
                Strong w
              </button>
              <button
                type="button"
                className="chip hover:border-amber-400"
                onClick={() => {
                  setW(lang.suggestWeakW(p));
                  player.reset();
                }}
              >
                Try weak w
              </button>
            </div>
          </div>

          <div>
            <p className="mb-1 text-xs text-mist-400">Pump exponent i</p>
            <div className="flex gap-1.5">
              {[0, 1, 2, 3].map((iVal) => (
                <button
                  key={iVal}
                  type="button"
                  onClick={() => setChosenI(iVal)}
                  className={`flex-1 rounded-lg border py-1.5 text-xs ${
                    chosenI === iVal ? 'border-volt-400 bg-volt-500/20 text-white' : 'border-ink-600 bg-ink-900 text-mist-300'
                  }`}
                >
                  i = {iVal}
                </button>
              ))}
            </div>
          </div>
        </div>
      }
      controls={
        <StepControls
          step={player.step}
          totalSteps={analysis.decompositions.length}
          playing={player.playing}
          onStepChange={player.setStep}
          onTogglePlay={player.togglePlay}
          onReset={player.reset}
          speedMs={player.speedMs}
          onSpeedChange={player.setSpeedMs}
        />
      }
      explanation={
        active ? (
          <p className="text-sm text-mist-200">
            Split satisfies |vxy| = {active.v.length + active.x.length + active.y.length} ≤ {p} and |vy| ={' '}
            {active.v.length + active.y.length} ≥ 1.
          </p>
        ) : (
          <p className="text-sm text-mist-400">Choose a valid w ∈ L with |w| ≥ p to inspect all splits.</p>
        )
      }
      result={
        analysis.validW ? (
          <div className="space-y-3 text-sm">
            <div
              className={`rounded-lg border px-3 py-2 font-semibold ${
                analysis.allBrokenByChosenI
                  ? 'border-volt-400/60 bg-volt-500/15 text-volt-400'
                  : analysis.allBrokenBySomeI
                    ? 'border-iris-400 bg-iris-500/15 text-mist-100'
                    : 'border-amber-400/60 bg-amber-400/10 text-amber-200'
              }`}
            >
              {analysis.allBrokenByChosenI
                ? `Valid proof! All ${analysis.decompositions.length} splits fail for i = ${chosenI}.`
                : analysis.allBrokenBySomeI
                  ? `Valid w (all splits break for some i ∈ {0,2,3}), though i = ${chosenI} leaves some in L.`
                  : 'Weak choice of w: at least one split stays in L for all tested i.'}
            </div>
            <p className="text-xs text-mist-400">
              Total valid decompositions checked: {analysis.decompositions.length}
            </p>
          </div>
        ) : (
          <p className="text-sm text-amber-200">Pick a valid w first.</p>
        )
      }
    />
  );
}