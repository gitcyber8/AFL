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
    setDraft(q);
    onSolveQuestion(q);
  };

  return (
    <div className="space-y-3">
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label htmlFor="learn-question-input" className="text-xs text-mist-400">
            Ask / paste any question
          </label>
          <button
            type="button"
            onClick={() => {
              onRandomQuestion();
            }}
            className="chip !border-iris-400/70 !bg-iris-500/15 !text-mist-100 hover:!border-iris-400"
          >
            🎲 Random Question
          </button>
        </div>
        <textarea
          id="learn-question-input"
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-lg border border-ink-500 bg-ink-900 px-3 py-2 text-xs text-mist-100"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => submit(draft)}
            className="btn-primary !px-3 !py-1.5 !text-xs"
          >
            Crack &amp; Solve Step-by-Step
          </button>
          {onLoadToSimulator && (
            <button
              type="button"
              onClick={onLoadToSimulator}
              className="btn-ghost !px-3 !py-1.5 !text-xs"
            >
              {loadLabel}
            </button>
          )}
        </div>
      </div>

      <div>
        <p className="mb-1.5 text-xs text-mist-400">Quick questions to try</p>
        <div className="flex flex-wrap gap-1.5">
          {examples.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => submit(ex)}
              className={`chip text-left hover:border-volt-400 ${
                currentQuestion.toLowerCase() === ex.toLowerCase()
                  ? '!border-volt-400 !bg-volt-500/15 !text-white'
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