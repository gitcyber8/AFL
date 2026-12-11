import { useState } from 'react';

interface GuidedLearnBarProps {
  placeholder: string;
  examples: string[];
  currentQuestion: string;
  onSolveQuestion: (question: string) => void;
  onRandomQuestion: () => void;
  onLoadToSimulator?: () => void;
  loadLabel?: string;
}

export function GuidedLearnBar({
  placeholder,
  examples,
  currentQuestion,
  onSolveQuestion,
  onRandomQuestion,
  onLoadToSimulator,
  loadLabel = 'Load into Simulator →',
}: GuidedLearnBarProps) {
  const [draft, setDraft] = useState(currentQuestion);

  const submit = (q: string) => {
    if (!q.trim()) return;
    setDraft(q);
    onSolveQuestion(q);
  };

  return (
    <div className="space-y-3.5">
      <div className="rounded-xl border border-iris-400/40 bg-gradient-to-br from-iris-500/15 via-ink-900/90 to-volt-500/10 p-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="learn-question-input" className="text-xs font-semibold text-mist-100">
            Ask / paste any exam question
          </label>
          <button
            type="button"
            onClick={onRandomQuestion}
            className="chip cursor-pointer !border-iris-400/75 !bg-iris-500/20 !text-white hover:!bg-iris-500/35"
          >
            🎲 Random Question
          </button>
        </div>

        <textarea
          id="learn-question-input"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              submit(draft);
            }
          }}
          placeholder={placeholder}
          className="w-full rounded-lg border border-ink-500 bg-ink-950/90 px-3 py-2 text-xs text-mist-100 placeholder:text-mist-400"
        />

        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => submit(draft)} className="btn-primary flex-1 !px-3 !py-1.5 !text-xs">
            ✨ Crack &amp; Solve Step-by-Step
          </button>
          {onLoadToSimulator && (
            <button type="button" onClick={onLoadToSimulator} className="btn-ghost !px-3 !py-1.5 !text-xs">
              {loadLabel}
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wider text-mist-400">
          Quick questions to try
        </p>
        <div className="flex flex-wrap gap-1.5">
          {examples.map((ex: string) => (
            <button
              key={ex}
              type="button"
              onClick={() => submit(ex)}
              className={`chip text-left hover:border-volt-400 ${
                currentQuestion.toLowerCase() === ex.toLowerCase()
                  ? '!border-volt-400 !bg-volt-500/20 !text-white'
                  : ''
              }`}
            >
              {ex}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}