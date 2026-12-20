import React, { useCallback, useEffect, useState } from 'react';
import { ExperienceController, type CameraFocusTarget } from './ExperienceController';
import { WelcomeScreen } from '../components/WelcomeScreen';
import { LoadingScreen } from '../components/LoadingScreen';
import { CinematicControls } from '../components/CinematicControls';
import { ChristmasLetter } from '../components/ChristmasLetter';
import { GiftInteraction } from '../components/GiftInteraction';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';

export const App: React.FC = () => {
  const state = useExperienceStore((s) => s.state);
  const [focusRequest, setFocusRequest] = useState<{
    target: CameraFocusTarget;
    seq: number;
  } | null>(null);

  const handleFocusCamera = useCallback((target: CameraFocusTarget) => {
    setFocusRequest((prev) => ({ target, seq: (prev?.seq ?? 0) + 1 }));
  }, []);

  // Global keyboard shortcuts (Space to pause/play cinematic, M to mute/unmute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable);
      if (isTyping) return;

      const store = useExperienceStore.getState();
      if (e.code === 'Space' && store.state !== 'WELCOME' && store.state !== 'LOADING' && store.state !== 'INTERACTIVE_MODE') {
        e.preventDefault();
        audioManager.unlock();
        store.togglePlayPause();
      } else if (e.key.toLowerCase() === 'm') {
        audioManager.unlock();
        store.toggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <main className="app-shell">
      <ExperienceController focusRequest={focusRequest} />

      {state === 'WELCOME' && <WelcomeScreen />}
      {state === 'LOADING' && <LoadingScreen />}

      <CinematicControls onFocusCamera={handleFocusCamera} />
      <ChristmasLetter />
      <GiftInteraction />
    </main>
  );
};
