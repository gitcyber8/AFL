import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { parseProgress, STORAGE_KEY, toggleSection, type Progress } from './progress';
import type { SectionId } from './sections';

interface ProgressValue {
  progress: Progress;
  toggle: (topicId: string, section: SectionId) => void;
}

const Ctx = createContext<ProgressValue | null>(null);

function load(): Progress {
  try {
    return parseProgress(window.localStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

export function ProgressProvider({ children }: { children: ReactNode }) {
  const [progress, setProgress] = useState<Progress>(load);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch {
      /* storage unavailable: progress lasts for this session only */
    }
  }, [progress]);

  const toggle = useCallback(
    (topicId: string, section: SectionId) => setProgress((p) => toggleSection(p, topicId, section)),
    [],
  );
  const value = useMemo(() => ({ progress, toggle }), [progress, toggle]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress(): ProgressValue {
  const v = useContext(Ctx);
  if (!v) throw new Error('useProgress must be used inside ProgressProvider');
  return v;
}
