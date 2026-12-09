import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { CNF_RANDOM_CFGS, cnfExamTip } from '../../shared/workspace/otherLearnEngine';
import { CNF_PRESETS, convertToCnf, formatCfgRules, testCykMembership } from './engine';

export function CnfSimulator() {
  const [mode, setMode] = useState<'convert' | 'learn'>('convert');
  const [text, setText] = useState(CNF_PRESETS[0].text);
  const [testStr, setTestStr] = useState('aabb');

  const res = useMemo(() => convertToCnf(text), [text]);
  const player = useStepPlayer(res.steps.length, 900);
  const safeStep = Math.min(player.step, Math.max(0, res.steps.length - 1));
  const activeStep = res.steps[safeStep];
  const accepted = useMemo(
    () => (res.valid ? testCykMembership(res.finalRules, res.startSymbol, testStr) : null),
    [res, testStr],
  );

  const loadRandomCfg = () => {
    const pool = CNF_RANDOM_CFGS.filter((c: string) => c !== text);
    const next = pool[Math.floor(Math.random() * pool.length)] ?? CNF_RANDOM_CFGS[0];
    setText(next);
    player.reset();
  };

  return (
    <SimulatorWorkspaceLayout
      visualization={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={mode === 'convert' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => setMode('convert')}
            >
              Convert &amp; CYK Check
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => setMode('learn')}
            >
              Learn: Why Each Step (Animated)
            </button>
          </div>

          <Notice tone="warn" title="Not in your notes — added by TOC LAB">
            Chomsky Normal Form is standard textbook material added here to complement GNF.
          </Notice>

          {!res.valid ? (
            <Notice tone="warn" title="Invalid grammar">{res.error}</Notice>
          ) : activeStep ? (
            <>
              <div className="flex flex-wrap gap-2">
                {res.steps.map((s, idx: number) => (
                  <button
                    key={s.title}
                    type="button"
                    onClick={() => player.setStep(idx)}
                    className={`chip ${idx === safeStep ? '!border-volt-400 !bg-volt-500/20 !text-white' : ''}`}
                  >
                    {idx + 1}. {s.title.replace(/^Step \d+:\s*/, '')}
                  </button>
                ))}
              </div>
              <div className="rounded-lg border border-ink-600/70 bg-ink-900/70 p-4 font-mono text-sm leading-relaxed text-mist-100">
                {formatCfgRules(activeStep.rules).map((line: string) => (
                  <div key={line}>{line}</div>
                ))}
              </div>
            </>
          ) : null}
        </div>
      }
      config={
        <div className="space-y-4">
          <button
            type="button"
            onClick={loadRandomCfg}
            className="chip w-full justify-center !border-iris-400/70 !bg-iris-500/15 !py-1.5 !text-mist-100 hover:!border-iris-400"
          >
            🎲 Random CFG Question
          </button>
          <div>
            <label htmlFor="cnf-preset" className="mb-1 block text-xs text-mist-400">Presets</label>
            <select
              id="cnf-preset"
              value={CNF_PRESETS.find((p) => p.text === text)?.id ?? ''}
              onChange={(e) => {
                const found = CNF_PRESETS.find((p) => p.id === e.target.value);
                if (found) { setText(found.text); player.reset(); }
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              <option value="" disabled>Custom CFG</option>
              {CNF_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="cnf-cfg" className="mb-1 block text-xs text-mist-400">CFG productions (paste any exam CFG)</label>
            <textarea
              id="cnf-cfg"
              rows={5}
              value={text}
              onChange={(e) => { setText(e.target.value); player.reset(); }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>
          <div>
            <label htmlFor="cnf-test" className="mb-1 block text-xs text-mist-400">CYK membership test</label>
            <input
              id="cnf-test"
              type="text"
              value={testStr}
              onChange={(e) => setTestStr(e.target.value)}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 font-mono text-sm text-mist-100"
            />
          </div>
        </div>
      }
      controls={
        <StepControls
          step={safeStep}
          totalSteps={res.steps.length}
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
          <div className="space-y-1.5 text-sm">
            <p className="font-medium text-mist-100">{activeStep.title}</p>
            <p className="text-mist-300">{activeStep.description}</p>
            {mode === 'learn' && <p className="text-xs text-volt-400">{cnfExamTip(activeStep.title)}</p>}
          </div>
        ) : null
      }
      result={
        accepted !== null ? (
          <div className="space-y-2 text-sm">
            <div className={`rounded-lg border px-3 py-2 font-semibold ${accepted ? 'border-volt-400/60 bg-volt-500/15 text-volt-400' : 'border-amber-400/60 bg-amber-400/10 text-amber-200'}`}>
              CYK on "{testStr || 'λ'}": {accepted ? 'IN L(G)' : 'NOT IN L(G)'}
            </div>
            <p className="text-xs text-mist-400">Verified using the CYK parser directly on the generated CNF productions.</p>
          </div>
        ) : <p className="text-sm text-mist-400">Waiting for valid CFG.</p>
      }
    />
  );
}