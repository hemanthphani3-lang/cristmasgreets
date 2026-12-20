import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Volume2, VolumeX } from 'lucide-react';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';

export const WelcomeScreen: React.FC = () => {
  const visitorName = useExperienceStore((s) => s.visitorName);
  const setVisitorName = useExperienceStore((s) => s.setVisitorName);
  const startExperience = useExperienceStore((s) => s.startExperience);
  const isMuted = useExperienceStore((s) => s.isMuted);
  const toggleMute = useExperienceStore((s) => s.toggleMute);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const toggleReducedMotion = useExperienceStore((s) => s.toggleReducedMotion);

  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const id = window.setTimeout(() => inputRef.current?.focus(), 250);
    return () => window.clearTimeout(id);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = visitorName.trim();
    if (!cleaned) {
      setError('Please tell Santa your name so he can personalize your letter.');
      inputRef.current?.focus();
      return;
    }
    if (cleaned.length > 40) {
      setError('Please use a name of 40 characters or fewer.');
      return;
    }
    setError(null);
    audioManager.unlock();
    audioManager.playSparkleChime(0.65);
    startExperience();
  };

  return (
    <div className="welcome-overlay" role="dialog" aria-labelledby="welcome-heading">
      <div className="welcome-top-actions">
        <button
          type="button"
          className="icon-ghost-btn"
          onClick={() => {
            audioManager.unlock();
            toggleMute();
          }}
          aria-label={isMuted ? 'Unmute audio' : 'Mute audio'}
          title={isMuted ? 'Unmute audio' : 'Mute audio'}
        >
          {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
        </button>
      </div>

      <div className="welcome-card">
        <div className="welcome-ornament" aria-hidden="true">
          <span className="ornament-line" />
          <Sparkles size={15} />
          <span className="ornament-line" />
        </div>

        <h1 id="welcome-heading" className="welcome-heading">
          A Little Christmas Magic Awaits...
        </h1>
        <p className="welcome-subcopy">
          But first, Santa needs to know who he&apos;s visiting.
        </p>

        <form onSubmit={handleSubmit} className="welcome-form" noValidate>
          <label htmlFor="visitor-name-input" className="sr-only">
            What should Santa call you?
          </label>
          <input
            ref={inputRef}
            id="visitor-name-input"
            type="text"
            autoComplete="given-name"
            maxLength={40}
            value={visitorName}
            onChange={(e) => {
              setVisitorName(e.target.value);
              if (error) setError(null);
            }}
            placeholder="What should Santa call you?"
            className={`welcome-input ${error ? 'has-error' : ''}`}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'name-error' : undefined}
          />

          {error && (
            <p id="name-error" className="welcome-error" role="alert">
              {error}
            </p>
          )}

          <button type="submit" className="welcome-cta">
            ENTER THE CHRISTMAS WORLD
          </button>
        </form>

        <label className="welcome-motion-toggle">
          <input
            type="checkbox"
            checked={reducedMotion}
            onChange={toggleReducedMotion}
          />
          <span>Reduced motion (jump directly to interactive room)</span>
        </label>
      </div>
    </div>
  );
};
