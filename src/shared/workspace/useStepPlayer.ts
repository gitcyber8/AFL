import { useCallback, useEffect, useState } from 'react';

export function useStepPlayer(totalSteps: number, initialSpeed = 650) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speedMs, setSpeedMs] = useState(initialSpeed);

  const maxIndex = Math.max(0, totalSteps - 1);
  const clampedStep = Math.min(step, maxIndex);

  useEffect(() => {
    if (!playing || totalSteps <= 1) return;
    if (clampedStep >= maxIndex) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => {
      setStep((s) => Math.min(s + 1, maxIndex));
    }, speedMs);
    return () => window.clearTimeout(timer);
  }, [playing, clampedStep, maxIndex, totalSteps, speedMs]);

  const reset = useCallback(() => {
    setPlaying(false);
    setStep(0);
  }, []);

  const goTo = useCallback(
    (next: number) => {
      setPlaying(false);
      setStep(Math.max(0, Math.min(next, maxIndex)));
    },
    [maxIndex],
  );

  const togglePlay = useCallback(() => {
    if (totalSteps <= 1) return;
    setPlaying((p) => {
      if (!p && clampedStep >= maxIndex) setStep(0);
      return !p;
    });
  }, [totalSteps, clampedStep, maxIndex]);

  return {
    step: clampedStep,
    setStep: goTo,
    playing,
    togglePlay,
    reset,
    speedMs,
    setSpeedMs,
  };
}