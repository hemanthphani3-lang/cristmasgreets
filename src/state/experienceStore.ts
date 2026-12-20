import { create } from 'zustand';
import {
  CINEMATIC_CHAPTERS,
  CINEMATIC_DURATION,
  type ExperienceState,
  type QualityTier,
  type TreeLightMode,
} from '../types/experience';

export interface ActiveToast {
  id: number;
  title: string;
  body: string;
}

interface ExperienceStore {
  visitorName: string;
  state: ExperienceState;
  cinemaTime: number;
  isPlaying: boolean;
  hasCompletedIntro: boolean;
  loadingProgress: number;
  loadingLabel: string;
  webglError: string | null;

  // Audio
  isMuted: boolean;
  volume: number;
  audioUnlocked: boolean;

  // Accessibility & Quality
  reducedMotion: boolean;
  qualityTier: QualityTier;

  // Interactive Objects
  isLetterBoxOpening: boolean;
  isLetterOpen: boolean;
  hasReadLetter: boolean;
  openedGifts: string[];
  activeGiftId: string | null;
  treeLightMode: TreeLightMode;
  starBurstCount: number;
  fireplaceStoke: number;
  bellRingCount: number;
  stockingSwingId: string | null;
  stockingSwingCount: number;
  snowGlobeShakeCount: number;
  activeToast: ActiveToast | null;

  // Actions
  setVisitorName: (name: string) => void;
  startExperience: () => void;
  setLoadingProgress: (progress: number, label: string) => void;
  finishLoading: () => void;
  setWebglError: (err: string | null) => void;
  setCinemaTime: (time: number) => void;
  advanceCinema: (dt: number) => void;
  togglePlayPause: () => void;
  setPaused: (paused: boolean) => void;
  jumpToChapter: (chapter: ExperienceState) => void;
  skipIntro: () => void;
  replayCinematic: () => void;
  returnToWelcome: () => void;

  // Audio Actions
  toggleMute: () => void;
  setVolume: (vol: number) => void;
  unlockAudio: () => void;

  // Accessibility & Quality
  toggleReducedMotion: () => void;
  setQualityTier: (tier: QualityTier) => void;

  // Interactions
  triggerLetterBox: () => void;
  setLetterOpen: (open: boolean) => void;
  closeLetter: () => void;
  openGift: (giftId: string) => void;
  closeGiftModal: () => void;
  cycleTreeLights: () => void;
  triggerStarBurst: () => void;
  stokeFireplace: () => void;
  ringBells: () => void;
  swingStocking: (id: string) => void;
  shakeSnowGlobe: () => void;
  showToast: (title: string, body: string) => void;
  clearToast: () => void;
}

function getStateForTime(t: number): ExperienceState {
  if (t >= CINEMATIC_DURATION) return 'INTERACTIVE_MODE';
  for (let i = CINEMATIC_CHAPTERS.length - 1; i >= 0; i--) {
    if (t >= CINEMATIC_CHAPTERS[i].start) {
      return CINEMATIC_CHAPTERS[i].id;
    }
  }
  return 'BLIZZARD';
}

function detectInitialQuality(): QualityTier {
  if (typeof window === 'undefined') return 'high';
  const isMobile =
    window.innerWidth < 768 ||
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent);
  if (isMobile) return 'mobile';
  const cores = navigator.hardwareConcurrency ?? 4;
  if (cores <= 4) return 'balanced';
  return 'high';
}

function detectReducedMotion(): boolean {
  if (typeof window === 'undefined') return false;
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

let toastCounter = 0;
let letterTimerId: number | null = null;

export const useExperienceStore = create<ExperienceStore>((set, get) => ({
  visitorName: '',
  state: 'WELCOME',
  cinemaTime: 0,
  isPlaying: false,
  hasCompletedIntro: false,
  loadingProgress: 0,
  loadingLabel: 'Gathering winter stardust...',
  webglError: null,

  isMuted: false,
  volume: 0.65,
  audioUnlocked: false,

  reducedMotion: detectReducedMotion(),
  qualityTier: detectInitialQuality(),

  isLetterBoxOpening: false,
  isLetterOpen: false,
  hasReadLetter: false,
  openedGifts: [],
  activeGiftId: null,
  treeLightMode: 'classic',
  starBurstCount: 0,
  fireplaceStoke: 0,
  bellRingCount: 0,
  stockingSwingId: null,
  stockingSwingCount: 0,
  snowGlobeShakeCount: 0,
  activeToast: null,

  setVisitorName: (name) => set({ visitorName: name }),

  startExperience: () => {
    const clean = get().visitorName.trim();
    if (!clean) return;
    set({
      visitorName: clean,
      state: 'LOADING',
      loadingProgress: 0,
      loadingLabel: 'Lighting the village lanterns...',
      cinemaTime: 0,
      isPlaying: false,
      isLetterOpen: false,
      isLetterBoxOpening: false,
      activeGiftId: null,
      activeToast: null,
      audioUnlocked: true,
    });
  },

  setLoadingProgress: (progress, label) =>
    set({ loadingProgress: Math.min(100, Math.max(0, progress)), loadingLabel: label }),

  finishLoading: () => {
    const reduced = get().reducedMotion;
    if (reduced) {
      // Offer a calm immediate reveal with option to replay chapters if user prefers reduced motion
      set({
        loadingProgress: 100,
        state: 'INTERACTIVE_MODE',
        cinemaTime: CINEMATIC_DURATION,
        isPlaying: false,
        hasCompletedIntro: true,
      });
    } else {
      set({
        loadingProgress: 100,
        state: 'BLIZZARD',
        cinemaTime: 0,
        isPlaying: true,
      });
    }
  },

  setWebglError: (err) => set({ webglError: err }),

  setCinemaTime: (time) => {
    const clamped = Math.max(0, Math.min(CINEMATIC_DURATION, time));
    const nextState = getStateForTime(clamped);
    set({
      cinemaTime: clamped,
      state: nextState,
      ...(nextState === 'INTERACTIVE_MODE'
        ? { isPlaying: false, hasCompletedIntro: true }
        : {}),
    });
  },

  advanceCinema: (dt) => {
    const { isPlaying, state, cinemaTime } = get();
    if (
      !isPlaying ||
      state === 'WELCOME' ||
      state === 'LOADING' ||
      state === 'INTERACTIVE_MODE'
    ) {
      return;
    }
    const next = cinemaTime + Math.min(dt, 0.1);
    if (next >= CINEMATIC_DURATION) {
      set({
        cinemaTime: CINEMATIC_DURATION,
        state: 'INTERACTIVE_MODE',
        isPlaying: false,
        hasCompletedIntro: true,
      });
      return;
    }
    const nextState = getStateForTime(next);
    if (nextState !== state) {
      set({ cinemaTime: next, state: nextState });
    } else {
      set({ cinemaTime: next });
    }
  },

  togglePlayPause: () => {
    const { state, isPlaying } = get();
    if (state === 'WELCOME' || state === 'LOADING') return;
    if (state === 'INTERACTIVE_MODE') {
      get().replayCinematic();
      return;
    }
    set({ isPlaying: !isPlaying });
  },

  setPaused: (paused) => set({ isPlaying: !paused }),

  jumpToChapter: (chapterId) => {
    if (letterTimerId !== null) {
      window.clearTimeout(letterTimerId);
      letterTimerId = null;
    }
    if (chapterId === 'INTERACTIVE_MODE') {
      get().skipIntro();
      return;
    }
    const chapter = CINEMATIC_CHAPTERS.find((c) => c.id === chapterId);
    if (!chapter) return;
    set({
      cinemaTime: chapter.start + 0.01,
      state: chapter.id,
      isPlaying: true,
      isLetterOpen: false,
      isLetterBoxOpening: false,
      activeGiftId: null,
      activeToast: null,
    });
  },

  skipIntro: () => {
    if (letterTimerId !== null) {
      window.clearTimeout(letterTimerId);
      letterTimerId = null;
    }
    set({
      cinemaTime: CINEMATIC_DURATION,
      state: 'INTERACTIVE_MODE',
      isPlaying: false,
      hasCompletedIntro: true,
      isLetterOpen: false,
      isLetterBoxOpening: false,
      activeGiftId: null,
    });
  },

  replayCinematic: () => {
    if (letterTimerId !== null) {
      window.clearTimeout(letterTimerId);
      letterTimerId = null;
    }
    set({
      cinemaTime: 0,
      state: 'BLIZZARD',
      isPlaying: true,
      isLetterOpen: false,
      isLetterBoxOpening: false,
      activeGiftId: null,
      activeToast: null,
    });
  },

  returnToWelcome: () => {
    if (letterTimerId !== null) {
      window.clearTimeout(letterTimerId);
      letterTimerId = null;
    }
    set({
      state: 'WELCOME',
      cinemaTime: 0,
      isPlaying: false,
      isLetterOpen: false,
      isLetterBoxOpening: false,
      activeGiftId: null,
      activeToast: null,
    });
  },

  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  setVolume: (vol) => set({ volume: Math.max(0, Math.min(1, vol)) }),
  unlockAudio: () => set({ audioUnlocked: true }),

  toggleReducedMotion: () => set((s) => ({ reducedMotion: !s.reducedMotion })),
  setQualityTier: (tier) => set({ qualityTier: tier }),

  triggerLetterBox: () => {
    const { isLetterOpen, isLetterBoxOpening } = get();
    if (isLetterOpen || isLetterBoxOpening) return;
    if (letterTimerId !== null) window.clearTimeout(letterTimerId);
    set({
      isLetterBoxOpening: true,
      activeGiftId: null,
      activeToast: null,
    });
    letterTimerId = window.setTimeout(() => {
      letterTimerId = null;
      const cur = get();
      if (cur.isLetterBoxOpening && !cur.isLetterOpen) {
        cur.setLetterOpen(true);
      }
    }, 1450);
  },

  setLetterOpen: (open) =>
    set({
      isLetterOpen: open,
      hasReadLetter: open ? true : get().hasReadLetter,
    }),

  closeLetter: () => {
    if (letterTimerId !== null) {
      window.clearTimeout(letterTimerId);
      letterTimerId = null;
    }
    set({
      isLetterOpen: false,
      isLetterBoxOpening: false,
    });
  },

  openGift: (giftId) =>
    set((s) => ({
      activeGiftId: giftId,
      isLetterOpen: false,
      openedGifts: s.openedGifts.includes(giftId)
        ? s.openedGifts
        : [...s.openedGifts, giftId],
      activeToast: null,
    })),

  closeGiftModal: () => set({ activeGiftId: null }),

  cycleTreeLights: () =>
    set((s) => {
      const order: TreeLightMode[] = ['classic', 'starlight', 'golden'];
      const next = order[(order.indexOf(s.treeLightMode) + 1) % order.length];
      return { treeLightMode: next };
    }),

  triggerStarBurst: () =>
    set((s) => ({ starBurstCount: s.starBurstCount + 1 })),

  stokeFireplace: () =>
    set((s) => ({ fireplaceStoke: s.fireplaceStoke + 1 })),

  ringBells: () =>
    set((s) => ({ bellRingCount: s.bellRingCount + 1 })),

  swingStocking: (id) =>
    set((s) => ({
      stockingSwingId: id,
      stockingSwingCount: s.stockingSwingCount + 1,
    })),

  shakeSnowGlobe: () =>
    set((s) => ({ snowGlobeShakeCount: s.snowGlobeShakeCount + 1 })),

  showToast: (title, body) => {
    toastCounter += 1;
    set({ activeToast: { id: toastCounter, title, body } });
  },

  clearToast: () => set({ activeToast: null }),
}));

export function getDisplayName(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : 'Friend';
}
