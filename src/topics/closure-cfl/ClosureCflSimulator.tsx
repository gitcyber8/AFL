import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import {
  CFL_DEFAULT_G1,
  CFL_DEFAULT_G2,
  checkIntersectionCounterexample,
  combineCfls,
  type CflOp,
} from './engine';

type Tab = 'combinator' | 'counterexample';

export function ClosureCflSimulator() {
  const [tab, setTab] = useState<Tab>('combinator');
  const [g1, setG1] = useState(CFL_DEFAULT_G1);
  const [g2, setG2] = useState(CFL_DEFAULT_G2);
  const [op, setOp] = useState<CflOp>('union');
  const [ceInput, setCeInput] = useState('aabbcc');

  const combined = useMemo(() => combineCfls(g1, g2, op), [g1, g2, op]);
  const ce = useMemo(() => checkIntersectionCounterexample(ceInput), [ceInput]);

  const player = useStepPlayer(tab === 'combinator' ? Math.max(1, combined.samples.length) : 1);

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={tab === 'combinator' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => {
                setTab('combinator');
                player.reset();
              }}
            >
              Grammar combinator (closed)
            </button>
            <button
              type="button"
              className={tab === 'counterexample' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => {
                setTab('counterexample');
                player.reset();
              }}
            >
              Intersection counterexample (not closed)
            </button>
          </div>

          {tab === 'combinator' ? (
            !combined.valid ? (
              <Notice tone="warn" title="Grammar error">{combined.error}</Notice>
            ) : (
              <div className="space-y-3">
                <Notice title="Correction note on wwᴿ">
                  The default G₂ uses S → aSa | bSb | λ (even palindromes), correcting the PDF rule that also produced odd palindromes.
                </Notice>
                <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-4 font-mono text-sm leading-relaxed text-mist-100">
                  {combined.formatted.map((line) => (
                    <div key={line}>{line}</div>
                  ))}
                </div>
              </div>
            )
          ) : (
            <div className="space-y-3 text-sm">
              <div className="grid gap-3 sm:grid-cols-3">
                <div className={`rounded-lg border p-3 ${ce.inL1 ? 'border-volt-400/60 bg-volt-500/10' : 'border-ink-600 bg-ink-900/70'}`}>
                  <p className="text-xs text-mist-400">L₁ = {'{'}aⁿbⁿcᵐ{'}'} (CFL)</p>
                  <p className="mt-1 font-semibold">{ce.inL1 ? 'IN L₁' : 'NOT IN L₁'}</p>
                </div>
                <div className={`rounded-lg border p-3 ${ce.inL2 ? 'border-volt-400/60 bg-volt-500/10' : 'border-ink-600 bg-ink-900/70'}`}>
                  <p className="text-xs text-mist-400">L₂ = {'{'}aⁿbᵐcᵐ{'}'} (CFL)</p>
                  <p className="mt-1 font-semibold">{ce.inL2 ? 'IN L₂' : 'NOT IN L₂'}</p>
                </div>
                <div className={`rounded-lg border p-3 ${ce.inIntersection ? 'border-iris-400 bg-iris-500/15' : 'border-ink-600 bg-ink-900/70'}`}>
                  <p className="text-xs text-mist-400">L₁ ∩ L₂ = {'{'}aⁿbⁿcⁿ{'}'} (Not CFL)</p>
                  <p className="mt-1 font-semibold">{ce.inIntersection ? 'IN L₁ ∩ L₂' : 'NOT IN L₁ ∩ L₂'}</p>
                </div>
              </div>
              <p className="text-xs text-mist-300">
                Both L₁ and L₂ are context-free, yet their intersection L₁ ∩ L₂ = {'{'}aⁿbⁿcⁿ{'}'} fails the CFL pumping lemma. Hence CFLs are not closed under intersection (or complement).
              </p>
            </div>
          )}
        </div>
      }
      config={
        tab === 'combinator' ? (
          <div className="space-y-3">
            <div>
              <p className="mb-1 text-xs text-mist-400">Operation</p>
              <div className="grid grid-cols-2 gap-1.5">
                {(['union', 'concat', 'star', 'reversal'] as CflOp[]).map((o) => (
                  <button
                    key={o}
                    type="button"
                    onClick={() => {
                      setOp(o);
                      player.reset();
                    }}
                    className={`rounded-lg border px-2.5 py-1.5 text-xs capitalize ${
                      op === o ? 'border-volt-400 bg-volt-500/20 text-white' : 'border-ink-600 bg-ink-900 text-mist-300'
                    }`}
                  >
                    {o}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="cfl-g1" className="mb-1 block text-xs text-mist-400">G₁</label>
              <textarea
                id="cfl-g1"
                rows={3}
                value={g1}
                onChange={(e) => {
                  setG1(e.target.value);
                  player.reset();
                }}
                className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-1.5 font-mono text-xs text-mist-100"
              />
            </div>
            {(op === 'union' || op === 'concat') && (
              <div>
                <label htmlFor="cfl-g2" className="mb-1 block text-xs text-mist-400">G₂</label>
                <textarea
                  id="cfl-g2"
                  rows={3}
                  value={g2}
                  onChange={(e) => {
                    setG2(e.target.value);
                    player.reset();
                  }}
                  className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-1.5 font-mono text-xs text-mist-100"
                />
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            <label htmlFor="ce-str" className="mb-1 block text-xs text-mist-400">Test string w</label>
            <input
              id="ce-str"
              type="text"
              value={ceInput}
              onChange={(e) => setCeInput(e.target.value)}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
            <div className="flex flex-wrap gap-1.5">
              {['aabbcc', 'aabbc', 'abbcc', 'abc'].map((s) => (
                <button key={s} type="button" onClick={() => setCeInput(s)} className="chip font-mono hover:border-volt-400">
                  {s}
                </button>
              ))}
            </div>
          </div>
        )
      }
      controls={
        <StepControls
          step={player.step}
          totalSteps={tab === 'combinator' ? combined.samples.length : 1}
          playing={player.playing}
          onStepChange={player.setStep}
          onTogglePlay={player.togglePlay}
          onReset={player.reset}
        />
      }
      explanation={
        tab === 'combinator' ? (
          <p className="text-sm text-mist-200">{combined.explanation || 'Fix grammar syntax to combine.'}</p>
        ) : (
          <p className="text-sm text-mist-200">
            Try strings like <span className="font-mono">aabbcc</span> (in both), <span className="font-mono">aabbc</span> (only in L₁), and <span className="font-mono">abbcc</span> (only in L₂).
          </p>
        )
      }
      result={
        tab === 'combinator' ? (
          <div className="space-y-2">
            <p className="text-xs text-mist-400">Generated sample strings from {combined.startSymbol}</p>
            <div className="flex flex-wrap gap-1.5">
              {combined.samples.map((s, idx) => (
                <span
                  key={s}
                  className={`chip font-mono ${idx === player.step ? '!border-iris-400 !bg-iris-500/20 !text-white' : ''}`}
                >
                  {s}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-mist-300">
            CFLs are closed under union, concatenation, star, reversal, and intersection with a regular language — NOT under intersection or complement.
          </p>
        )
      }
    />
  );
}