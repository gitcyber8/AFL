
import { useMemo, useState } from 'react';
import { SimulatorWorkspaceLayout } from '../../shared/workspace/SimulatorWorkspaceLayout';
import { StepControls } from '../../shared/workspace/StepControls';
import { useStepPlayer } from '../../shared/workspace/useStepPlayer';
import { Notice } from '../../shared/ui/Notice';
import { GNF_RANDOM_CFGS, gnfExamTip } from '../../shared/workspace/otherLearnEngine';
import { convertToGnf, formatCfgRules, GNF_PRESETS } from './engine';

export function GnfSimulator() {
  const [mode, setMode] = useState<'convert' | 'learn'>('convert');
  const [text, setText] = useState(GNF_PRESETS[2].text);
  const res = useMemo(() => convertToGnf(text), [text]);
  const player = useStepPlayer(res.steps.length, 900);
  const safeStep = Math.min(player.step, Math.max(0, res.steps.length - 1));
  const activeStep = res.steps[safeStep];

  const loadRandomCfg = () => {
    const pool = GNF_RANDOM_CFGS.filter((c: string) => c !== text);
    const next = pool[Math.floor(Math.random() * pool.length)] ?? GNF_RANDOM_CFGS[0];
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
              Convert to GNF
            </button>
            <button
              type="button"
              className={mode === 'learn' ? 'btn-primary !py-1.5' : 'btn-ghost !py-1.5'}
              onClick={() => setMode('learn')}
            >
              Learn: Why Each Step (Animated)
            </button>
          </div>

          {!res.valid ? (
            <Notice tone="warn" title="Cannot convert">{res.error}</Notice>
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
            <label htmlFor="gnf-preset" className="mb-1 block text-xs text-mist-400">Examples from Endsem notes</label>
            <select
              id="gnf-preset"
              value={GNF_PRESETS.find((p) => p.text === text)?.id ?? ''}
              onChange={(e) => {
                const found = GNF_PRESETS.find((p) => p.id === e.target.value);
                if (found) { setText(found.text); player.reset(); }
              }}
              className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-sm text-mist-100"
            >
              <option value="" disabled>Custom CFG</option>
              {GNF_PRESETS.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div>
            <label htmlFor="gnf-cfg" className="mb-1 block text-xs text-mist-400">CFG productions (paste any exam CFG)</label>
            <textarea
              id="gnf-cfg"
              rows={6}
              value={text}
              onChange={(e) => { setText(e.target.value); player.reset(); }}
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
            {mode === 'learn' && <p className="text-xs text-volt-400">{gnfExamTip(activeStep.title)}</p>}
          </div>
        ) : <p className="text-sm text-mist-400">Fix the grammar to run GNF conversion.</p>
      }
      result={
        res.valid ? (
          <div className="space-y-2">
            <p className="text-xs text-mist-400">Equivalent 3-state PDA transitions (from GNF)</p>
            <div className="max-h-56 overflow-y-auto rounded-lg bg-ink-900/70 p-3 font-mono text-xs leading-relaxed text-mist-200">
              {res.pdaTransitions.map((t: string) => <div key={t}>{t}</div>)}
            </div>
          </div>
        ) : <p className="text-sm text-mist-400">PDA transitions appear once GNF succeeds.</p>
      }
    />
  );
}