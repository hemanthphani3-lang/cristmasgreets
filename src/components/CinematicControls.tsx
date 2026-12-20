import React, { useMemo, useState } from 'react';
import {
  Flame,
  Gift,
  Home,
  MailOpen,
  Pause,
  Play,
  RotateCcw,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CINEMATIC_CHAPTERS,
  CINEMATIC_DURATION,
  GIFT_BOXES,
  type ExperienceState,
} from '../types/experience';
import { useExperienceStore, getDisplayName } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import type { CameraFocusTarget } from '../app/ExperienceController';

interface CinematicControlsProps {
  onFocusCamera: (target: CameraFocusTarget) => void;
}

function getStoryCaption(state: ExperienceState, name: string): { title: string; subtitle: string } | null {
  switch (state) {
    case 'BLIZZARD':
      return {
        title: 'Winter Eve',
        subtitle: `Through the swirling snow, a warm village waits for ${name}...`,
      };
    case 'SANTA_ARRIVAL':
      return {
        title: "Santa's Arrival",
        subtitle: 'Listen closely — sleigh bells echo across the moonlit valley.',
      };
    case 'ROOFTOP_LANDING':
      return {
        title: 'Rooftop Landing',
        subtitle: 'Right on time, Santa glides onto the snowy gable roof.',
      };
    case 'CHIMNEY_ENTRY':
      return {
        title: 'Down the Chimney',
        subtitle: 'With a chuckle and a sack of wishes, down he goes!',
      };
    case 'FIREPLACE_LANDING':
      return {
        title: 'By the Hearth',
        subtitle: 'A puff of warm embers and golden stardust fills the room.',
      };
    case 'TREE_DELIVERY':
      return {
        title: 'Under the Tree',
        subtitle: `Carefully placing special Christmas wishes for ${name}.`,
      };
    case 'GRAND_REVEAL':
      return {
        title: 'Merry Christmas',
        subtitle: `Welcome home, ${name}. Everything here is waiting to be explored.`,
      };
    default:
      return null;
  }
}

export const CinematicControls: React.FC<CinematicControlsProps> = ({
  onFocusCamera,
}) => {
  const state = useExperienceStore((s) => s.state);
  const visitorName = useExperienceStore((s) => s.visitorName);
  const cinemaTime = useExperienceStore((s) => s.cinemaTime);
  const isPlaying = useExperienceStore((s) => s.isPlaying);
  const isMuted = useExperienceStore((s) => s.isMuted);
  const volume = useExperienceStore((s) => s.volume);
  const reducedMotion = useExperienceStore((s) => s.reducedMotion);
  const openedGifts = useExperienceStore((s) => s.openedGifts);
  const hasReadLetter = useExperienceStore((s) => s.hasReadLetter);

  const togglePlayPause = useExperienceStore((s) => s.togglePlayPause);
  const skipIntro = useExperienceStore((s) => s.skipIntro);
  const replayCinematic = useExperienceStore((s) => s.replayCinematic);
  const setCinemaTime = useExperienceStore((s) => s.setCinemaTime);
  const toggleMute = useExperienceStore((s) => s.toggleMute);
  const setVolume = useExperienceStore((s) => s.setVolume);
  const toggleReducedMotion = useExperienceStore((s) => s.toggleReducedMotion);
  const triggerLetterBox = useExperienceStore((s) => s.triggerLetterBox);
  const openGift = useExperienceStore((s) => s.openGift);
  const stokeFireplace = useExperienceStore((s) => s.stokeFireplace);
  const cycleTreeLights = useExperienceStore((s) => s.cycleTreeLights);
  const triggerStarBurst = useExperienceStore((s) => s.triggerStarBurst);
  const showToast = useExperienceStore((s) => s.showToast);

  const [showVolume, setShowVolume] = useState(false);

  const name = getDisplayName(visitorName);
  const caption = useMemo(() => getStoryCaption(state, name), [state, name]);
  const isInteractive = state === 'INTERACTIVE_MODE';
  const progressPct = Math.min(100, (cinemaTime / CINEMATIC_DURATION) * 100);

  if (state === 'WELCOME' || state === 'LOADING') return null;

  const handleOpenNextGift = () => {
    audioManager.unlock();
    onFocusCamera('tree');
    const unopened = GIFT_BOXES.find((g) => !openedGifts.includes(g.id));
    const target = unopened ?? GIFT_BOXES[0];
    audioManager.playSparkleChime(0.75);
    openGift(target.id);
  };

  return (
    <>
      {/* Subtle Poetic Scene Caption during cinematic */}
      {caption && (
        <div className="scene-caption" key={state} aria-live="polite">
          <span className="scene-caption-eyebrow">{caption.title}</span>
          <p className="scene-caption-text">{caption.subtitle}</p>
        </div>
      )}

      {/* Subtle Interactive Guidance Whisper */}
      {isInteractive && (
        <div className="interactive-header">
          <span className="interactive-eyebrow">Merry Christmas, {name}</span>
          <p className="interactive-hint">
            Drag to look around · Click the glowing letter box, gifts, tree star, fireplace &amp; bells
          </p>
        </div>
      )}

      {/* Bottom Minimal Control Bar */}
      <div className="control-dock-wrap">
        {!isInteractive ? (
          <div className="cinema-bar" role="region" aria-label="Cinematic playback controls">
            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => {
                audioManager.unlock();
                togglePlayPause();
              }}
              aria-label={isPlaying ? 'Pause cinematic' : 'Resume cinematic'}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? <Pause size={16} /> : <Play size={16} />}
            </button>

            <div className="timeline-track-wrap">
              <div
                className="timeline-track"
                role="slider"
                tabIndex={0}
                aria-label="Cinematic progress"
                aria-valuemin={0}
                aria-valuemax={CINEMATIC_DURATION}
                aria-valuenow={Math.round(cinemaTime)}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const ratio = (e.clientX - rect.left) / rect.width;
                  setCinemaTime(ratio * CINEMATIC_DURATION);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight') setCinemaTime(cinemaTime + 4);
                  if (e.key === 'ArrowLeft') setCinemaTime(cinemaTime - 4);
                }}
              >
                <div className="timeline-fill" style={{ width: `${progressPct}%` }} />
                {CINEMATIC_CHAPTERS.map((ch) => (
                  <span
                    key={ch.id}
                    className="timeline-tick"
                    style={{ left: `${(ch.start / CINEMATIC_DURATION) * 100}%` }}
                    title={ch.label}
                  />
                ))}
              </div>
              <div className="timeline-meta">
                <span>{CINEMATIC_CHAPTERS.find((c) => c.id === state)?.label ?? 'Christmas Story'}</span>
                <span>
                  {Math.floor(cinemaTime)}s / {CINEMATIC_DURATION}s
                </span>
              </div>
            </div>

            <button
              type="button"
              className="dock-text-btn"
              onClick={() => {
                audioManager.unlock();
                skipIntro();
              }}
              aria-label="Skip intro to interactive Christmas room"
            >
              <SkipForward size={15} />
              <span>Skip</span>
            </button>

            <div className="volume-wrap">
              <button
                type="button"
                className="dock-icon-btn"
                onClick={() => {
                  audioManager.unlock();
                  if (showVolume) toggleMute();
                  else setShowVolume(true);
                }}
                onDoubleClick={toggleMute}
                aria-label={isMuted ? 'Unmute sound' : 'Audio controls'}
                title={isMuted ? 'Unmute' : 'Sound'}
              >
                {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </button>
              {showVolume && (
                <div
                  className="volume-popover"
                  onMouseLeave={() => setShowVolume(false)}
                >
                  <button
                    type="button"
                    className="volume-mute-row"
                    onClick={toggleMute}
                  >
                    {isMuted ? 'Unmute Audio' : 'Mute Audio'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      audioManager.unlock();
                      const val = parseFloat(e.target.value);
                      setVolume(val);
                      if (val > 0 && isMuted) toggleMute();
                    }}
                    aria-label="Sound volume"
                    className="volume-slider"
                  />
                  <button
                    type="button"
                    className="volume-mute-row"
                    onClick={toggleReducedMotion}
                  >
                    {reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}
                  </button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <nav className="explore-dock" aria-label="Interactive Christmas room shortcuts">
            <button
              type="button"
              className="dock-chip dock-chip-gold"
              onClick={() => {
                audioManager.unlock();
                onFocusCamera('letter');
                audioManager.playSparkleChime(1.0);
                triggerLetterBox();
              }}
            >
              <MailOpen size={15} />
              <span>{hasReadLetter ? 'Reopen Letter' : 'Open Letter'}</span>
            </button>

            <button type="button" className="dock-chip" onClick={handleOpenNextGift}>
              <Gift size={15} />
              <span>
                Gifts ({openedGifts.length}/{GIFT_BOXES.length})
              </span>
            </button>

            <button
              type="button"
              className="dock-chip"
              onClick={() => {
                audioManager.unlock();
                onFocusCamera('tree');
                triggerStarBurst();
                cycleTreeLights();
                audioManager.playSparkleChime(0.8);
                showToast('Tree Lights Shimmer', 'A golden sparkle cascades down the branches.');
              }}
            >
              <Sparkles size={15} />
              <span>Tree</span>
            </button>

            <button
              type="button"
              className="dock-chip"
              onClick={() => {
                audioManager.unlock();
                onFocusCamera('fireplace');
                stokeFireplace();
                audioManager.playFireplaceStoke();
              }}
            >
              <Flame size={15} />
              <span>Hearth</span>
            </button>

            <button
              type="button"
              className="dock-chip"
              onClick={() => onFocusCamera('room')}
              aria-label="Reset camera to full room view"
            >
              <Home size={15} />
              <span>Room</span>
            </button>

            <span className="dock-divider" aria-hidden="true" />

            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => {
                audioManager.unlock();
                replayCinematic();
              }}
              aria-label="Replay cinematic story"
              title="Replay story"
            >
              <RotateCcw size={15} />
            </button>

            <div className="volume-wrap">
              <button
                type="button"
                className="dock-icon-btn"
                onClick={() => {
                  audioManager.unlock();
                  setShowVolume((v) => !v);
                }}
                aria-label="Audio & motion settings"
                title="Sound settings"
              >
                {isMuted ? <VolumeX size={15} /> : <Volume2 size={15} />}
              </button>
              {showVolume && (
                <div
                  className="volume-popover"
                  onMouseLeave={() => setShowVolume(false)}
                >
                  <button type="button" className="volume-mute-row" onClick={toggleMute}>
                    {isMuted ? 'Unmute Audio' : 'Mute Audio'}
                  </button>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={isMuted ? 0 : volume}
                    onChange={(e) => {
                      audioManager.unlock();
                      const val = parseFloat(e.target.value);
                      setVolume(val);
                      if (val > 0 && isMuted) toggleMute();
                    }}
                    aria-label="Sound volume"
                    className="volume-slider"
                  />
                  <button
                    type="button"
                    className="volume-mute-row"
                    onClick={toggleReducedMotion}
                  >
                    {reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}
                  </button>
                </div>
              )}
            </div>
          </nav>
        )}
      </div>
    </>
  );
};
