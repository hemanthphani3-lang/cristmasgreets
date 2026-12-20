import * as THREE from 'three';
import { CHIMNEY_POS, INTERIOR_OFFSET } from '../types/experience';

export const FLUE_OFFSET: [number, number, number] = [60, 0, 0];

export function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

export function easeOutBack(t: number): number {
  const x = clamp01(t);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export type SantaPoseMode =
  | 'hidden'
  | 'seated'
  | 'climbOut'
  | 'adjustCoat'
  | 'walkRoof'
  | 'peekChimney'
  | 'jumpChimney'
  | 'fallFlue'
  | 'landFireplace'
  | 'walkRoom'
  | 'placeGifts'
  | 'admireAndWave'
  | 'exitRoom';

export interface CinematicFrame {
  camPos: THREE.Vector3;
  camTarget: THREE.Vector3;
  camFov: number;

  showExterior: boolean;
  showFlue: boolean;
  showInterior: boolean;

  /** Transition veil opacity & tint (soft warm soot/ember/magic blend, never abrupt jump cut) */
  veilOpacity: number;
  veilTint: 'dark' | 'gold' | 'snow';

  /** Blizzard & outdoor atmosphere */
  blizzardIntensity: number;
  fogNear: number;
  fogFar: number;

  /** Sleigh & reindeer */
  sleighPos: THREE.Vector3;
  sleighRot: THREE.Euler;
  sleighVisible: boolean;
  reindeerGallopSpeed: number;
  reindeerFlightAmount: number; // 1 = flying, 0 = landed
  sleighTrailIntensity: number;

  /** Santa */
  santaMode: SantaPoseMode;
  santaPos: THREE.Vector3;
  santaRotY: number;
  santaPhase: number;
  santaCarriesSack: boolean;
  sackInSleigh: boolean;
  santaZone: 'exterior' | 'flue' | 'interior';
  santaOpacity: number;
  chimneyDustBurst: number; // 0..1 puff intensity at rooftop jump / fireplace landing

  /** How many gifts (0..6, 6th = Special Letter Box) have been placed under the tree */
  giftRevealProgress: number;
  /** Ambient warmth multiplier for interior reveal */
  interiorRevealGlow: number;
}

// Pre-allocated vectors for smooth zero-GC per-frame sampling
const _p = new THREE.Vector3();
const _q = new THREE.Vector3();

// Flight path spline curving heroically across the starry valley right onto the snowy house roof
const flightCurve = new THREE.CatmullRomCurve3(
  [
    new THREE.Vector3(-48, 22, -46),
    new THREE.Vector3(-28, 20, -24),
    new THREE.Vector3(-16, 15.8, -10),
    new THREE.Vector3(-11.5, 14.2, 2.2),
    new THREE.Vector3(-8.2, 12.6, 0.9),
    new THREE.Vector3(-5.5, 11.4, -0.7),
    new THREE.Vector3(-3.35, 10.65, -1.65),
  ],
  false,
  'catmullrom',
  0.5
);

/**
 * Reusable frame container allocated once inside controller — mutate in place per frame!
 */
export function createEmptyFrame(): CinematicFrame {
  return {
    camPos: new THREE.Vector3(),
    camTarget: new THREE.Vector3(),
    camFov: 46,
    showExterior: true,
    showFlue: false,
    showInterior: false,
    veilOpacity: 0,
    veilTint: 'dark',
    blizzardIntensity: 0.25,
    fogNear: 24,
    fogFar: 130,
    sleighPos: new THREE.Vector3(-3.35, 10.65, -1.65),
    sleighRot: new THREE.Euler(0, 0, 0),
    sleighVisible: false,
    reindeerGallopSpeed: 8,
    reindeerFlightAmount: 0,
    sleighTrailIntensity: 0,
    santaMode: 'hidden',
    santaPos: new THREE.Vector3(),
    santaRotY: 0,
    santaPhase: 0,
    santaCarriesSack: false,
    sackInSleigh: true,
    santaZone: 'exterior',
    santaOpacity: 1,
    chimneyDustBurst: 0,
    giftRevealProgress: 1,
    interiorRevealGlow: 1,
  };
}

/** Hero resting camera composition in Interactive Mode (relative to INTERIOR_OFFSET) */
export const HERO_ROOM_CAM_POS = new THREE.Vector3(0.45, 3.05, 8.65);
export const HERO_ROOM_CAM_TARGET = new THREE.Vector3(-0.15, 2.22, -2.2);

export function sampleCinematicFrame(
  t: number,
  isWelcome: boolean,
  elapsed: number,
  out: CinematicFrame
): CinematicFrame {
  // Default reset
  out.veilOpacity = 0;
  out.veilTint = 'dark';
  out.chimneyDustBurst = 0;
  out.santaOpacity = 1;
  out.interiorRevealGlow = 1;

  // === WELCOME SCREEN ===
  if (isWelcome) {
    out.showExterior = true;
    out.showFlue = false;
    out.showInterior = false;
    out.blizzardIntensity = 0.22;
    out.fogNear = 28;
    out.fogFar = 135;
    out.sleighVisible = false;
    out.santaMode = 'hidden';
    out.camFov = 45;
    out.camPos.set(
      Math.sin(elapsed * 0.14) * 3.8 + 1.5,
      6.4 + Math.sin(elapsed * 0.2) * 0.45,
      23.5 + Math.cos(elapsed * 0.12) * 1.4
    );
    out.camTarget.set(0, 4.8, -2);
    out.giftRevealProgress = 1;
    return out;
  }

  // === SCENE 1: BLIZZARD (0s – 11s) ===
  if (t < 11) {
    const p = t / 11;
    const ep = easeInOutCubic(p);

    out.showExterior = true;
    out.showFlue = false;
    out.showInterior = false;

    // Snow gradually swells into a swirling blizzard, then softens slightly near village reveal
    const swell = smoothstep(0.0, 0.45, p) * (1 - 0.35 * smoothstep(0.7, 1.0, p));
    out.blizzardIntensity = lerp(0.24, 1.0, swell);
    out.fogNear = lerp(24, 11, swell);
    out.fogFar = lerp(125, 58, swell);

    out.sleighVisible = false;
    out.santaMode = 'hidden';

    // Camera glides smoothly forward through snowy pine forest toward the distant glowing village & hero house
    out.camPos.set(
      lerp(-2.5, 4.2, ep) + Math.sin(t * 0.55) * 0.35 * swell,
      lerp(5.8, 7.6, ep) + Math.cos(t * 0.45) * 0.22 * swell,
      lerp(42.0, 19.5, ep)
    );
    out.camTarget.set(
      lerp(0.0, 0.0, ep),
      lerp(3.2, 6.4, ep),
      lerp(-6.0, -2.0, ep)
    );
    out.camFov = lerp(52, 46, ep);
    out.giftRevealProgress = 0;
    return out;
  }

  // === SCENE 2: SANTA'S ARRIVAL (11s – 24s) ===
  if (t < 24) {
    const p = (t - 11) / 13;
    const fp = clamp01(p * 0.86); // arrives near roof flare-up at end of scene 2
    const ef = easeInOutCubic(fp);

    out.showExterior = true;
    out.showFlue = false;
    out.showInterior = false;
    out.blizzardIntensity = lerp(0.65, 0.34, smoothstep(0, 1, p));
    out.fogNear = lerp(16, 26, p);
    out.fogFar = lerp(78, 128, p);

    flightCurve.getPoint(ef, out.sleighPos);
    flightCurve.getTangent(Math.min(0.99, ef + 0.02), _q);

    const yaw = Math.atan2(-_q.z, _q.x); // sleigh forward = +X
    const pitch = Math.asin(Math.max(-0.5, Math.min(0.5, _q.y))) * 0.55;
    const bank = Math.sin(p * Math.PI * 2) * 0.14 * (1 - smoothstep(0.7, 1, p));

    out.sleighRot.set(bank, yaw, pitch);
    out.sleighVisible = true;
    out.reindeerGallopSpeed = lerp(10.5, 6.5, p);
    out.reindeerFlightAmount = 1.0;
    out.sleighTrailIntensity = smoothstep(0.0, 0.15, p) * lerp(1.0, 0.7, p);

    // Santa seated riding sleigh
    out.santaMode = 'seated';
    out.santaZone = 'exterior';
    out.santaCarriesSack = false;
    out.sackInSleigh = true;
    out.santaPhase = t;
    out.santaPos.copy(out.sleighPos);
    out.santaRotY = yaw;

    // Sweeping tracking camera staying heroically beside & slightly ahead-below the sleigh
    _p.set(
      lerp(4.2, -2.5, easeInOutCubic(p)),
      lerp(7.6, 13.8, easeInOutCubic(p)),
      lerp(19.5, 13.0, easeInOutCubic(p))
    );
    // Blend from wide establishing gaze into tight sleigh tracking shot
    const trackBlend = smoothstep(0.08, 0.35, p);
    const sideOffsetX = lerp(6.0, 5.5, p);
    const sideOffsetY = lerp(2.2, 2.8, p);
    const sideOffsetZ = lerp(13.5, 11.2, p);
    _q.set(
      out.sleighPos.x + sideOffsetX,
      out.sleighPos.y + sideOffsetY,
      out.sleighPos.z + sideOffsetZ
    );
    out.camPos.lerpVectors(_p, _q, trackBlend);
    out.camTarget.lerpVectors(
      new THREE.Vector3(0, 8.5, -4),
      out.sleighPos.clone().add(new THREE.Vector3(1.8, 0.8, 0)),
      smoothstep(0.05, 0.3, p)
    );
    out.camFov = lerp(46, 44, p);
    out.giftRevealProgress = 0;
    return out;
  }

  // === SCENE 3A: ROOFTOP LANDING (24s – 32s) ===
  if (t < 32) {
    const p = (t - 24) / 8;
    const landT = clamp01(p / 0.52); // 0..0.52 descend & glide to rest; 0.52..1 settle & Santa climbs out
    const flightProgress = lerp(0.86, 1.0, easeInOutCubic(landT));

    out.showExterior = true;
    out.showFlue = false;
    out.showInterior = false;
    out.blizzardIntensity = lerp(0.34, 0.22, p);
    out.fogNear = 26;
    out.fogFar = 132;

    flightCurve.getPoint(flightProgress, out.sleighPos);
    flightCurve.getTangent(Math.min(0.99, flightProgress), _q);
    // Gentle suspension bounce right at touchdown (t ≈ 28s)
    const bounce =
      landT >= 0.85 && p < 0.72
        ? Math.sin((p - 0.44) * Math.PI * 5) * 0.14 * Math.exp(-(p - 0.44) * 6)
        : 0;
    out.sleighPos.y += bounce;

    const yaw = lerp(Math.atan2(-_q.z, _q.x), 0.0, smoothstep(0.3, 0.85, landT));
    const flarePitch = Math.sin(landT * Math.PI) * 0.12;
    out.sleighRot.set(0, yaw, flarePitch);
    out.sleighVisible = true;
    out.reindeerGallopSpeed = lerp(6.5, 1.4, smoothstep(0.1, 0.85, landT));
    out.reindeerFlightAmount = 1 - smoothstep(0.25, 0.9, landT);
    out.sleighTrailIntensity = lerp(0.7, 0.0, smoothstep(0.1, 0.8, landT));

    // Santa sits until p=0.58, then climbs out onto snowy rooftop & adjusts coat
    out.santaZone = 'exterior';
    if (p < 0.58) {
      out.santaMode = 'seated';
      out.santaPos.copy(out.sleighPos);
      out.santaRotY = yaw;
      out.santaCarriesSack = false;
      out.sackInSleigh = true;
    } else if (p < 0.78) {
      const cp = (p - 0.58) / 0.2;
      out.santaMode = 'climbOut';
      out.santaPos.set(
        lerp(out.sleighPos.x - 0.2, -2.05, easeInOutCubic(cp)),
        lerp(out.sleighPos.y + 0.55, 10.65, easeInOutCubic(cp)) + Math.sin(cp * Math.PI) * 0.42,
        lerp(out.sleighPos.z, -0.35, easeInOutCubic(cp))
      );
      out.santaRotY = lerp(0.0, 0.45, cp);
      out.santaCarriesSack = false;
      out.sackInSleigh = true;
    } else {
      const ap = (p - 0.78) / 0.22;
      out.santaMode = 'adjustCoat';
      out.santaPos.set(-2.05, 10.65, -0.35);
      out.santaRotY = lerp(0.45, 1.35, ap);
      out.santaCarriesSack = false;
      out.sackInSleigh = true;
    }
    out.santaPhase = t;
    if (landT > 0.7 && landT < 1) {
      out.chimneyDustBurst = Math.sin((landT - 0.7) / 0.3 * Math.PI) * 0.45;
    }

    // Wide cinematic hero framing showing sleigh, all reindeer & chimney cleanly separated
    out.camPos.set(
      lerp(1.5, 2.2, easeInOutCubic(p)),
      lerp(14.8, 14.3, easeInOutCubic(p)),
      lerp(13.2, 11.4, easeInOutCubic(p))
    );
    out.camTarget.set(
      lerp(0.1, 0.55, easeInOutCubic(p)),
      lerp(11.1, 11.35, easeInOutCubic(p)),
      -1.6
    );
    out.camFov = lerp(45, 44, p);
    out.giftRevealProgress = 0;
    return out;
  }

  // === SCENE 3B: CHIMNEY ENTRY & FLUE DESCENT (32s – 41s) ===
  if (t < 41) {
    const p = (t - 32) / 9;
    out.giftRevealProgress = 0;

    // 32.0 – 36.2s: Rooftop walk, peek, and leap into chimney mouth
    if (t < 36.4) {
      const rp = (t - 32) / 4.4;
      out.showExterior = true;
      out.showFlue = false;
      out.showInterior = false;
      out.blizzardIntensity = 0.2;
      out.fogNear = 28;
      out.fogFar = 135;

      out.sleighVisible = true;
      out.sleighPos.set(-3.35, 10.65, -1.65);
      out.sleighRot.set(0, 0, 0);
      out.reindeerGallopSpeed = 1.0;
      out.reindeerFlightAmount = 0.0;
      out.sleighTrailIntensity = 0;

      out.santaZone = 'exterior';
      out.santaPhase = t;

      if (rp < 0.48) {
        // Walk briskly across snow crest past reindeer toward chimney with sack over shoulder
        const wp = rp / 0.48;
        out.santaMode = 'walkRoof';
        out.santaCarriesSack = true;
        out.sackInSleigh = false;
        out.santaPos.set(
          lerp(-2.05, 3.25, easeInOutCubic(wp)),
          lerp(10.65, 10.75, easeInOutCubic(wp)),
          lerp(-0.35, -0.75, Math.sin(wp * Math.PI))
        );
        out.santaRotY = 1.72;
      } else if (rp < 0.68) {
        // Pause & peek down into brick flue
        out.santaMode = 'peekChimney';
        out.santaCarriesSack = true;
        out.sackInSleigh = false;
        out.santaPos.set(3.25, 10.75, -1.65);
        out.santaRotY = 1.6;
      } else {
        // Joyful leap into chimney top opening (CHIMNEY_POS = [4.65, 11.9, -1.8])
        const jp = (rp - 0.68) / 0.32;
        out.santaMode = 'jumpChimney';
        out.santaCarriesSack = true;
        out.sackInSleigh = false;
        const arc = Math.sin(jp * Math.PI) * 1.4;
        out.santaPos.set(
          lerp(3.25, CHIMNEY_POS[0], easeInOutCubic(jp)),
          lerp(10.75, CHIMNEY_POS[1] - 1.1, jp) + arc,
          lerp(-1.65, CHIMNEY_POS[2], jp)
        );
        out.santaRotY = 1.6;
        out.chimneyDustBurst = smoothstep(0.45, 0.95, jp);
      }

      // Camera tracks Santa cleanly with headroom for the leap, then dives over the brick crown
      const dive = smoothstep(0.78, 1.0, rp);
      out.camPos.set(
        lerp(2.2, CHIMNEY_POS[0] + 0.4, easeInOutCubic(rp)),
        lerp(14.3, CHIMNEY_POS[1] + 3.2, easeInOutCubic(rp)),
        lerp(11.4, CHIMNEY_POS[2] + 7.2, easeInOutCubic(rp))
      );
      out.camPos.y = lerp(out.camPos.y, CHIMNEY_POS[1] + 2.2, dive);
      out.camPos.z = lerp(out.camPos.z, CHIMNEY_POS[2] + 0.35, dive);

      out.camTarget.set(
        lerp(0.55, CHIMNEY_POS[0] - 0.15, easeInOutCubic(rp)),
        lerp(11.35, CHIMNEY_POS[1] - 0.4, easeInOutCubic(rp)),
        lerp(-1.6, CHIMNEY_POS[2], easeInOutCubic(rp))
      );
      out.camFov = lerp(42, 64, dive);

      // Soft dark-brick veil over final 0.35s as we enter the chimney mouth
      if (t > 35.95) {
        out.veilOpacity = smoothstep(35.95, 36.4, t) * 0.92;
        out.veilTint = 'dark';
      }
      return out;
    }

    // 36.4 – 41.0s: Magical Chimney Flue Interior Descent!
    const fp = (t - 36.4) / 4.6;
    out.showExterior = false;
    out.showFlue = true;
    out.showInterior = false;
    out.sleighVisible = false;

    const flueY = lerp(21.0, 2.2, easeInOutCubic(fp));
    out.santaZone = 'flue';
    out.santaMode = 'fallFlue';
    out.santaCarriesSack = true;
    out.sackInSleigh = false;
    out.santaPos.set(
      FLUE_OFFSET[0] + Math.sin(fp * Math.PI * 3) * 0.14,
      FLUE_OFFSET[1] + flueY,
      FLUE_OFFSET[2] + Math.cos(fp * Math.PI * 2.5) * 0.14
    );
    out.santaRotY = fp * Math.PI * 1.4;
    out.santaPhase = t;
    out.chimneyDustBurst = 0.8;

    // Camera rides slightly above Santa peering down toward the warm orange hearth glow
    out.camPos.set(
      FLUE_OFFSET[0] + Math.sin(fp * Math.PI * 2) * 0.25,
      FLUE_OFFSET[1] + flueY + 3.8,
      FLUE_OFFSET[2] + 0.55
    );
    out.camTarget.set(
      FLUE_OFFSET[0],
      FLUE_OFFSET[1] + flueY - 1.6,
      FLUE_OFFSET[2]
    );
    out.camFov = 68;

    // Soft crossfade in from top of flue & warm golden-ember glow out into the fireplace
    if (t < 36.9) {
      out.veilOpacity = (1 - smoothstep(36.4, 36.9, t)) * 0.92;
      out.veilTint = 'dark';
    } else if (t > 40.4) {
      out.veilOpacity = smoothstep(40.4, 41.0, t) * 0.92;
      out.veilTint = 'gold';
    }
    return out;
  }

  // === SCENE 4A: FIREPLACE LANDING (41s – 47s) ===
  if (t < 47) {
    const p = (t - 41) / 6;
    out.showExterior = false;
    out.showFlue = false;
    out.showInterior = true;
    out.sleighVisible = false;
    out.blizzardIntensity = 0.25; // visible outside frosted windows!
    out.giftRevealProgress = 0;

    const ix = INTERIOR_OFFSET[0];
    const iy = INTERIOR_OFFSET[1];
    const iz = INTERIOR_OFFSET[2];

    out.santaZone = 'interior';
    out.santaPhase = t;
    out.santaMode = 'landFireplace';
    out.santaCarriesSack = true;
    out.sackInSleigh = false;

    const drop = smoothstep(0, 0.26, p);
    const stepForward = smoothstep(0.45, 0.95, p);

    out.santaPos.set(
      ix + lerp(3.65, 3.15, stepForward),
      iy + lerp(1.55, 0.04, easeInOutCubic(drop)),
      iz + lerp(-4.55, -2.95, stepForward)
    );
    // Face outward toward room, then turn gently left toward Christmas tree
    out.santaRotY = lerp(Math.PI * 0.05, -0.75, smoothstep(0.55, 1.0, p));

    out.chimneyDustBurst = p < 0.55 ? (1 - p / 0.55) : 0;

    // Warm golden fade-out of chimney ember transition
    if (t < 41.7) {
      out.veilOpacity = (1 - smoothstep(41.0, 41.7, t)) * 0.92;
      out.veilTint = 'gold';
    }

    // Cozy low-angle camera framed on the hearth as Santa pops out and brushes off soot
    out.camPos.set(
      ix + lerp(1.15, 0.6, easeInOutCubic(p)),
      iy + lerp(1.55, 2.05, easeInOutCubic(p)),
      iz + lerp(0.8, 2.2, easeInOutCubic(p))
    );
    out.camTarget.set(
      ix + lerp(3.65, 2.5, easeInOutCubic(p)),
      iy + lerp(1.35, 1.35, easeInOutCubic(p)),
      iz + lerp(-4.4, -2.8, easeInOutCubic(p))
    );
    out.camFov = lerp(48, 46, p);
    return out;
  }

  // === SCENE 4B: WALKING TO THE TREE & PLACING GIFTS (47s – 60s) ===
  if (t < 60) {
    const p = (t - 47) / 13;
    out.showExterior = false;
    out.showFlue = false;
    out.showInterior = true;
    out.sleighVisible = false;
    out.blizzardIntensity = 0.22;

    const ix = INTERIOR_OFFSET[0];
    const iy = INTERIOR_OFFSET[1];
    const iz = INTERIOR_OFFSET[2];

    out.santaZone = 'interior';
    out.santaPhase = t;

    if (p < 0.34) {
      // Walk warmly across Nordic rug from fireplace to tree
      const wp = easeInOutCubic(p / 0.34);
      out.santaMode = 'walkRoom';
      out.santaCarriesSack = true;
      out.santaPos.set(
        ix + lerp(3.15, -0.78, wp),
        iy + 0.02,
        iz + lerp(-2.95, -0.58, wp)
      );
      out.santaRotY = lerp(-0.95, -1.78, wp);
      out.giftRevealProgress = 0;
    } else if (p < 0.72) {
      // Kneel beside tree, remove gifts from sack, place & adjust presents + Special Letter Box!
      const gp = (p - 0.34) / 0.38;
      out.santaMode = 'placeGifts';
      out.santaCarriesSack = false;
      out.santaPos.set(ix - 0.78, iy + 0.02, iz - 0.58);
      out.santaRotY = -1.78 + Math.sin(gp * Math.PI * 2) * 0.24;
      out.giftRevealProgress = gp;
    } else if (p < 0.9) {
      // Stand tall, look up warmly at the tree, smile and wave
      out.santaMode = 'admireAndWave';
      out.santaCarriesSack = false;
      out.santaPos.set(ix - 0.65, iy + 0.02, iz - 0.55);
      out.santaRotY = lerp(-1.55, -0.25, smoothstep(0.72, 0.84, p));
      out.giftRevealProgress = 1;
    } else {
      // Begin strolling happily away toward right side
      const ep = (p - 0.9) / 0.1;
      out.santaMode = 'exitRoom';
      out.santaCarriesSack = false;
      out.santaPos.set(
        ix + lerp(-0.65, 1.4, ep),
        iy + 0.02,
        iz + lerp(-0.55, -1.2, ep)
      );
      out.santaRotY = 1.2;
      out.giftRevealProgress = 1;
    }

    // Smooth dolly tracking Santa across the living room toward the grand tree
    out.camPos.set(
      ix + lerp(0.6, 2.35, easeInOutCubic(Math.min(1, p * 1.15))),
      iy + lerp(2.05, 1.95, easeInOutCubic(p)),
      iz + lerp(2.2, 4.1, easeInOutCubic(p))
    );
    out.camTarget.set(
      ix + lerp(2.5, -2.55, easeInOutCubic(Math.min(1, p * 1.25))),
      iy + lerp(1.35, 1.55, easeInOutCubic(p)),
      iz + lerp(-2.8, -1.25, easeInOutCubic(p))
    );
    out.camFov = lerp(46, 48, p);
    return out;
  }

  // === SCENE 5: GRAND CHRISTMAS REVEAL (60s – 69s) ===
  if (t < 69) {
    const p = (t - 60) / 9;
    const ep = easeInOutCubic(p);

    out.showExterior = false;
    out.showFlue = false;
    out.showInterior = true;
    out.sleighVisible = false;
    out.blizzardIntensity = 0.2;
    out.giftRevealProgress = 1;
    out.interiorRevealGlow = lerp(1.0, 1.22, smoothstep(0.0, 0.7, p));

    const ix = INTERIOR_OFFSET[0];
    const iy = INTERIOR_OFFSET[1];
    const iz = INTERIOR_OFFSET[2];

    // Santa strolls joyfully off-stage & fades out softly in golden sparkles
    if (p < 0.65) {
      const sp = p / 0.65;
      out.santaZone = 'interior';
      out.santaMode = 'exitRoom';
      out.santaPhase = t;
      out.santaCarriesSack = false;
      out.santaPos.set(
        ix + lerp(1.4, 5.2, easeInOutCubic(sp)),
        iy + 0.02,
        iz + lerp(-1.2, -3.4, easeInOutCubic(sp))
      );
      out.santaRotY = 1.15;
      out.santaOpacity = 1 - smoothstep(0.65, 1.0, sp);
    } else {
      out.santaMode = 'hidden';
      out.santaOpacity = 0;
    }

    // Sweeping pullback & gentle rise revealing the complete living room movie set!
    out.camPos.set(
      ix + lerp(2.35, HERO_ROOM_CAM_POS.x, ep),
      iy + lerp(1.95, HERO_ROOM_CAM_POS.y, ep),
      iz + lerp(4.1, HERO_ROOM_CAM_POS.z, ep)
    );
    out.camTarget.set(
      ix + lerp(-2.55, HERO_ROOM_CAM_TARGET.x, ep),
      iy + lerp(1.55, HERO_ROOM_CAM_TARGET.y, ep),
      iz + lerp(-1.25, HERO_ROOM_CAM_TARGET.z, ep)
    );
    out.camFov = lerp(48, 45, ep);
    return out;
  }

  // === INTERACTIVE MODE (69s+) ===
  out.showExterior = false;
  out.showFlue = false;
  out.showInterior = true;
  out.sleighVisible = false;
  out.santaMode = 'hidden';
  out.blizzardIntensity = 0.2;
  out.giftRevealProgress = 1;
  out.interiorRevealGlow = 1.2;
  out.camPos.set(
    INTERIOR_OFFSET[0] + HERO_ROOM_CAM_POS.x,
    INTERIOR_OFFSET[1] + HERO_ROOM_CAM_POS.y,
    INTERIOR_OFFSET[2] + HERO_ROOM_CAM_POS.z
  );
  out.camTarget.set(
    INTERIOR_OFFSET[0] + HERO_ROOM_CAM_TARGET.x,
    INTERIOR_OFFSET[1] + HERO_ROOM_CAM_TARGET.y,
    INTERIOR_OFFSET[2] + HERO_ROOM_CAM_TARGET.z
  );
  out.camFov = 45;
  return out;
}
