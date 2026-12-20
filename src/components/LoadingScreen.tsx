import React, { useEffect } from 'react';
import { Sparkles } from 'lucide-react';
import { useExperienceStore, getDisplayName } from '../state/experienceStore';

const STEPS = [
  { p: 18, label: 'Gathering winter stardust...' },
  { p: 44, label: 'Harnessing the reindeer...' },
  { p: 72, label: 'Warming the fireplace hearth...' },
  { p: 92, label: 'Wrapping gifts under the tree...' },
  { p: 100, label: 'Opening the snowy sky...' },
];

export const LoadingScreen: React.FC = () => {
  const visitorName = useExperienceStore((s) => s.visitorName);
  const loadingProgress = useExperienceStore((s) => s.loadingProgress);
  const loadingLabel = useExperienceStore((s) => s.loadingLabel);
  const setLoadingProgress = useExperienceStore((s) => s.setLoadingProgress);
  const finishLoading = useExperienceStore((s) => s.finishLoading);

  useEffect(() => {
    const timers: number[] = [];
    STEPS.forEach((step, idx) => {
      timers.push(
        window.setTimeout(() => {
          setLoadingProgress(step.p, step.label);
        }, (idx + 1) * 320)
      );
    });
    timers.push(
      window.setTimeout(() => {
        finishLoading();
      }, 1950)
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [setLoadingProgress, finishLoading]);

  const name = getDisplayName(visitorName);

  return (
    <div className="loading-overlay" role="status" aria-live="polite">
      <div className="loading-card">
        <Sparkles className="loading-icon" size={26} />
        <p className="loading-greeting">Preparing Christmas Eve for {name}</p>
        <div className="loading-track" aria-hidden="true">
          <div
            className="loading-fill"
            style={{ width: `${loadingProgress}%` }}
          />
        </div>
        <p className="loading-label">{loadingLabel}</p>
      </div>
    </div>
  );
};
