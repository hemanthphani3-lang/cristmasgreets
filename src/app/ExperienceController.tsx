import React, { useEffect, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import * as THREE from 'three';
import gsap from 'gsap';
import {
  createEmptyFrame,
  HERO_ROOM_CAM_POS,
  HERO_ROOM_CAM_TARGET,
  sampleCinematicFrame,
  type SantaPoseMode,
} from '../animations/cinematicTimeline';
import { INTERIOR_OFFSET, type QualityTier } from '../types/experience';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import { WinterScene } from '../scenes/WinterScene';
import { ChimneyFlueScene } from '../scenes/ChimneyFlueScene';
import { ChristmasLivingRoom } from '../scenes/ChristmasLivingRoom';
import { SleighRig } from '../characters/Sleigh';
import { Santa } from '../characters/Santa';
import { disposeAllProceduralTextures } from '../utils/textures';
import { CanvasErrorBoundary } from '../components/CanvasErrorBoundary';

export type CameraFocusTarget = 'room' | 'tree' | 'letter' | 'fireplace';

interface InnerControllerProps {
  veilRef: React.RefObject<HTMLDivElement | null>;
  qualityTier: QualityTier;
  focusRequest: { target: CameraFocusTarget; seq: number } | null;
}

const CAMERA_PRESETS: Record<
  CameraFocusTarget,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  room: {
    pos: [HERO_ROOM_CAM_POS.x, HERO_ROOM_CAM_POS.y, HERO_ROOM_CAM_POS.z],
    target: [HERO_ROOM_CAM_TARGET.x, HERO_ROOM_CAM_TARGET.y, HERO_ROOM_CAM_TARGET.z],
  },
  tree: {
    pos: [-0.25, 2.55, 3.65],
    target: [-3.15, 2.3, -1.6],
  },
  letter: {
    pos: [0.05, 1.35, 2.75],
    target: [-1.4, 0.42, 0.45],
  },
  fireplace: {
    pos: [2.25, 2.15, 0.9],
    target: [3.65, 1.7, -4.65],
  },
};

const SceneOrchestrator: React.FC<InnerControllerProps> = ({
  veilRef,
  qualityTier,
  focusRequest,
}) => {
  const { camera, scene, gl } = useThree();
  const controlsRef = useRef<OrbitControlsImpl>(null);
  const frameRef = useRef(createEmptyFrame());

  // Shared mutable animation refs (zero React re-renders inside useFrame!)
  const showExteriorRef = useRef(true);
  const showFlueRef = useRef(false);
  const showInteriorRef = useRef(false);
  const blizzardRef = useRef(0.24);
  const dustBurstRef = useRef(0);
  const giftRevealProgressRef = useRef(1);
  const revealGlowRef = useRef(1);

  const sleighVisibleRef = useRef(false);
  const sleighPosRef = useRef(new THREE.Vector3(-0.35, 10.65, -1.65));
  const sleighRotRef = useRef(new THREE.Euler(0, 0, 0));
  const gallopSpeedRef = useRef(8);
  const flightAmountRef = useRef(0);
  const trailIntensityRef = useRef(0);
  const sackInSleighRef = useRef(true);

  const santaModeRef = useRef<SantaPoseMode>('hidden');
  const santaPosRef = useRef(new THREE.Vector3());
  const santaRotYRef = useRef(0);
  const santaPhaseRef = useRef(0);
  const santaCarriesSackRef = useRef(false);
  const santaOpacityRef = useRef(1);
  const activeZoneRef = useRef<'exterior' | 'flue' | 'interior'>('exterior');

  const fogRef = useRef<THREE.Fog | null>(null);
  const bgColorRef = useRef(new THREE.Color('#091325'));
  const prevStateRef = useRef(useExperienceStore.getState().state);
  const tweenRef = useRef<gsap.core.Timeline | null>(null);

  // Set up scene background color & fog once
  useEffect(() => {
    scene.background = bgColorRef.current;
    const fog = new THREE.Fog('#0d1c34', 28, 130);
    scene.fog = fog;
    fogRef.current = fog;
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  // WebGL context loss handler
  useEffect(() => {
    const dom = gl.domElement;
    const onLost = (e: Event) => {
      e.preventDefault();
      useExperienceStore
        .getState()
        .setWebglError('Graphics context was lost. Please tap Try Again to restore the scene.');
    };
    dom.addEventListener('webglcontextlost', onLost, false);
    return () => dom.removeEventListener('webglcontextlost', onLost, false);
  }, [gl]);

  // Handle smooth camera preset focus requests inside Interactive Mode
  useEffect(() => {
    if (!focusRequest) return;
    const st = useExperienceStore.getState().state;
    if (st !== 'INTERACTIVE_MODE') return;
    const preset = CAMERA_PRESETS[focusRequest.target];
    const controls = controlsRef.current;
    if (!preset || !controls) return;

    tweenRef.current?.kill();
    const tx = INTERIOR_OFFSET[0];
    const ty = INTERIOR_OFFSET[1];
    const tz = INTERIOR_OFFSET[2];

    const tl = gsap.timeline();
    tl.to(
      camera.position,
      {
        x: tx + preset.pos[0],
        y: ty + preset.pos[1],
        z: tz + preset.pos[2],
        duration: 1.35,
        ease: 'power3.inOut',
      },
      0
    );
    tl.to(
      controls.target,
      {
        x: tx + preset.target[0],
        y: ty + preset.target[1],
        z: tz + preset.target[2],
        duration: 1.35,
        ease: 'power3.inOut',
        onUpdate: () => controls.update(),
      },
      0
    );
    tweenRef.current = tl;
  }, [focusRequest, camera]);

  // Cancel camera preset tween if user manually drags OrbitControls
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const stopTween = () => {
      tweenRef.current?.kill();
    };
    controls.addEventListener('start', stopTween);
    return () => controls.removeEventListener('start', stopTween);
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const store = useExperienceStore.getState();
    store.advanceCinema(dt);

    const curState = store.state;
    const isWelcome = curState === 'WELCOME' || curState === 'LOADING';
    const isInteractive = curState === 'INTERACTIVE_MODE';

    // Sample deterministic cinematic state
    const f = sampleCinematicFrame(
      store.cinemaTime,
      isWelcome,
      clock.elapsedTime,
      frameRef.current
    );

    // Sync scene visibility & props refs
    showExteriorRef.current = f.showExterior;
    showFlueRef.current = f.showFlue;
    showInteriorRef.current = f.showInterior;
    blizzardRef.current = f.blizzardIntensity;
    dustBurstRef.current = f.chimneyDustBurst;
    giftRevealProgressRef.current = f.giftRevealProgress;
    revealGlowRef.current = f.interiorRevealGlow;

    sleighVisibleRef.current = f.sleighVisible;
    sleighPosRef.current.copy(f.sleighPos);
    sleighRotRef.current.copy(f.sleighRot);
    gallopSpeedRef.current = f.reindeerGallopSpeed;
    flightAmountRef.current = f.reindeerFlightAmount;
    trailIntensityRef.current = f.sleighTrailIntensity;
    sackInSleighRef.current = f.sackInSleigh;

    santaModeRef.current = f.santaMode;
    santaPosRef.current.copy(f.santaPos);
    santaRotYRef.current = f.santaRotY;
    santaPhaseRef.current = f.santaPhase;
    santaCarriesSackRef.current = f.santaCarriesSack;
    santaOpacityRef.current = f.santaOpacity;
    activeZoneRef.current = f.santaZone;

    // Background & fog per zone (warm dark amber indoors, deep winter navy outdoors!)
    if (f.showInterior) {
      bgColorRef.current.set('#14100d');
      if (fogRef.current) {
        fogRef.current.near = 26;
        fogRef.current.far = 85;
        fogRef.current.color.set('#181310');
      }
    } else if (f.showFlue) {
      bgColorRef.current.set('#160d0a');
      if (fogRef.current) {
        fogRef.current.near = 18;
        fogRef.current.far = 42;
        fogRef.current.color.set('#22110b');
      }
    } else {
      bgColorRef.current.set('#091325');
      if (fogRef.current) {
        fogRef.current.near = f.fogNear;
        fogRef.current.far = f.fogFar;
        fogRef.current.color.set('#10203a');
      }
    }

    // Update CSS chimney / magic transition veil directly without re-rendering React
    if (veilRef.current) {
      const op = f.veilOpacity;
      veilRef.current.style.opacity = String(op.toFixed(3));
      if (f.veilTint === 'gold') {
        veilRef.current.style.background =
          'radial-gradient(circle at 50% 50%, rgba(255,198,108,0.95) 0%, rgba(168,78,24,0.95) 55%, rgba(26,12,6,1) 100%)';
      } else {
        veilRef.current.style.background =
          'radial-gradient(circle at 50% 50%, rgba(34,20,16,0.96) 0%, rgba(14,8,6,1) 100%)';
      }
    }

    // Camera management:
    const controls = controlsRef.current;
    if (isInteractive) {
      // One-time seamless snap/anchor when entering INTERACTIVE_MODE from Grand Reveal or Skip
      if (prevStateRef.current !== 'INTERACTIVE_MODE' && controls) {
        tweenRef.current?.kill();
        camera.position.set(
          INTERIOR_OFFSET[0] + HERO_ROOM_CAM_POS.x,
          INTERIOR_OFFSET[1] + HERO_ROOM_CAM_POS.y,
          INTERIOR_OFFSET[2] + HERO_ROOM_CAM_POS.z
        );
        controls.target.set(
          INTERIOR_OFFSET[0] + HERO_ROOM_CAM_TARGET.x,
          INTERIOR_OFFSET[1] + HERO_ROOM_CAM_TARGET.y,
          INTERIOR_OFFSET[2] + HERO_ROOM_CAM_TARGET.z
        );
        if (camera instanceof THREE.PerspectiveCamera) {
          const portraitBoost = camera.aspect < 0.85 ? 64 : camera.aspect < 1.1 ? 54 : 45;
          camera.fov = portraitBoost;
          camera.updateProjectionMatrix();
        }
        controls.update();
      }
      if (controls) {
        controls.enabled = true;
        if (camera instanceof THREE.PerspectiveCamera) {
          const targetFov = camera.aspect < 0.85 ? 64 : camera.aspect < 1.1 ? 54 : 45;
          if (Math.abs(camera.fov - targetFov) > 0.2) {
            camera.fov = targetFov;
            camera.updateProjectionMatrix();
          }
        }
        // Clamp camera safely inside living room box
        camera.position.x = THREE.MathUtils.clamp(
          camera.position.x,
          INTERIOR_OFFSET[0] - 6.8,
          INTERIOR_OFFSET[0] + 6.8
        );
        camera.position.y = THREE.MathUtils.clamp(
          camera.position.y,
          INTERIOR_OFFSET[1] + 0.75,
          INTERIOR_OFFSET[1] + 6.2
        );
        camera.position.z = THREE.MathUtils.clamp(
          camera.position.z,
          INTERIOR_OFFSET[2] - 3.6,
          INTERIOR_OFFSET[2] + 9.2
        );
        controls.update();
      }
    } else {
      if (controls) controls.enabled = false;
      camera.position.copy(f.camPos);
      camera.lookAt(f.camTarget);
      if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - f.camFov) > 0.05) {
        camera.fov = f.camFov;
        camera.updateProjectionMatrix();
      }
    }

    prevStateRef.current = curState;
  });

  return (
    <>
      {/* Exterior Winter World + Sleigh/Reindeer */}
      <WinterScene
        visibleRef={showExteriorRef}
        blizzardRef={blizzardRef}
        dustBurstRef={dustBurstRef}
        qualityTier={qualityTier}
      >
        <SleighRig
          visibleRef={sleighVisibleRef}
          sleighPosRef={sleighPosRef}
          sleighRotRef={sleighRotRef}
          gallopSpeedRef={gallopSpeedRef}
          flightAmountRef={flightAmountRef}
          trailIntensityRef={trailIntensityRef}
          sackInSleighRef={sackInSleighRef}
          santaPhaseRef={santaPhaseRef}
          santaCarriesSackRef={santaCarriesSackRef}
          santaOpacityRef={santaOpacityRef}
          santaModeRef={santaModeRef}
          santaPosRef={santaPosRef}
          santaRotYRef={santaRotYRef}
          activeZoneRef={activeZoneRef}
        />
      </WinterScene>

      {/* Seamless Illuminated Chimney Flue Descent Shaft */}
      <ChimneyFlueScene visibleRef={showFlueRef} />

      {/* Warm Cozy Christmas Living Room Set */}
      <ChristmasLivingRoom
        visibleRef={showInteriorRef}
        blizzardRef={blizzardRef}
        giftRevealProgressRef={giftRevealProgressRef}
        revealGlowRef={revealGlowRef}
        qualityTier={qualityTier}
      />

      {/* World-space Articulated Santa actors per zone (zero offset mismatch!) */}
      <Santa
        mode="hidden"
        zone="exterior"
        activeZoneRef={activeZoneRef}
        modeRef={santaModeRef}
        posRef={santaPosRef}
        rotYRef={santaRotYRef}
        phaseRef={santaPhaseRef}
        carriesSackRef={santaCarriesSackRef}
        opacityRef={santaOpacityRef}
      />
      <Santa
        mode="hidden"
        zone="flue"
        activeZoneRef={activeZoneRef}
        modeRef={santaModeRef}
        posRef={santaPosRef}
        rotYRef={santaRotYRef}
        phaseRef={santaPhaseRef}
        carriesSackRef={santaCarriesSackRef}
        opacityRef={santaOpacityRef}
      />
      <Santa
        mode="hidden"
        zone="interior"
        activeZoneRef={activeZoneRef}
        modeRef={santaModeRef}
        posRef={santaPosRef}
        rotYRef={santaRotYRef}
        phaseRef={santaPhaseRef}
        carriesSackRef={santaCarriesSackRef}
        opacityRef={santaOpacityRef}
      />

      {/* Damped Interactive Room Exploration Controls */}
      <OrbitControls
        ref={controlsRef}
        makeDefault
        enabled={false}
        enablePan={false}
        enableDamping
        dampingFactor={0.055}
        minDistance={2.2}
        maxDistance={12.0}
        minPolarAngle={0.55}
        maxPolarAngle={Math.PI * 0.51}
      />
    </>
  );
};

interface ExperienceControllerProps {
  focusRequest: { target: CameraFocusTarget; seq: number } | null;
}

export const ExperienceController: React.FC<ExperienceControllerProps> = ({ focusRequest }) => {
  const qualityTier = useExperienceStore((s) => s.qualityTier);
  const state = useExperienceStore((s) => s.state);
  const isPlaying = useExperienceStore((s) => s.isPlaying);
  const isMuted = useExperienceStore((s) => s.isMuted);
  const volume = useExperienceStore((s) => s.volume);
  const webglError = useExperienceStore((s) => s.webglError);
  const setWebglError = useExperienceStore((s) => s.setWebglError);

  const veilRef = useRef<HTMLDivElement>(null);

  // Sync audio synthesizer with centralized state machine
  useEffect(() => {
    audioManager.updateSceneMix(state, isPlaying);
  }, [state, isPlaying]);

  useEffect(() => {
    audioManager.setMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    audioManager.setVolume(volume);
  }, [volume]);

  useEffect(() => {
    return () => {
      disposeAllProceduralTextures();
      audioManager.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="webgl-fallback" role="alert">
        <div className="webgl-fallback-card">
          <p className="fallback-eyebrow">A Quiet Winter Pause</p>
          <h2>Graphics Interrupted</h2>
          <p>{webglError}</p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => setWebglError(null)}
          >
            Restore Scene
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="canvas-stage">
      <CanvasErrorBoundary onReset={() => setWebglError(null)}>
        <Canvas
          shadows={qualityTier !== 'mobile'}
          dpr={qualityTier === 'mobile' ? [1, 1.35] : [1, 2]}
          camera={{ position: [1.5, 6.4, 23.5], fov: 45, near: 0.15, far: 220 }}
          gl={{
            antialias: qualityTier !== 'mobile',
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
        >
          <SceneOrchestrator
            veilRef={veilRef}
            qualityTier={qualityTier}
            focusRequest={focusRequest}
          />
        </Canvas>
      </CanvasErrorBoundary>

      {/* Seamless cinematic transition veil (chimney mouth / golden hearth burst) */}
      <div ref={veilRef} className="cinema-veil" aria-hidden="true" />
      {/* Subtle film vignette & warm grading */}
      <div className="cinema-vignette" aria-hidden="true" />
    </div>
  );
};
