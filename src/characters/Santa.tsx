import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { SantaPoseMode } from '../animations/cinematicTimeline';

export interface SantaProps {
  mode: SantaPoseMode;
  phaseRef: React.MutableRefObject<number>;
  carriesSackRef: React.MutableRefObject<boolean>;
  opacityRef: React.MutableRefObject<number>;
  modeRef: React.MutableRefObject<SantaPoseMode>;
  posRef: React.MutableRefObject<THREE.Vector3>;
  rotYRef: React.MutableRefObject<number>;
  zone: 'exterior' | 'flue' | 'interior';
  activeZoneRef: React.MutableRefObject<'exterior' | 'flue' | 'interior'>;
  /** When true, Santa rides inside sleigh local transform */
  seatedInSleigh?: boolean;
}

/**
 * Shared articulated Santa Claus character rig (storybook stylized proportions).
 * Animates directly via refs inside useFrame for zero React re-renders during playback.
 */
export const Santa: React.FC<SantaProps> = ({
  phaseRef,
  carriesSackRef,
  opacityRef,
  modeRef,
  posRef,
  rotYRef,
  zone,
  activeZoneRef,
  seatedInSleigh = false,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const headRef = useRef<THREE.Group>(null);
  const pomRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Group>(null);
  const rightArmRef = useRef<THREE.Group>(null);
  const leftForearmRef = useRef<THREE.Group>(null);
  const rightForearmRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Group>(null);
  const rightLegRef = useRef<THREE.Group>(null);
  const leftShinRef = useRef<THREE.Group>(null);
  const rightShinRef = useRef<THREE.Group>(null);
  const sackRef = useRef<THREE.Group>(null);
  const groundSackRef = useRef<THREE.Group>(null);

  const materials = useMemo(() => {
    const suit = new THREE.MeshStandardMaterial({
      color: '#9e1925',
      roughness: 0.72,
      metalness: 0.04,
      transparent: true,
      opacity: 1,
    });
    const fur = new THREE.MeshStandardMaterial({
      color: '#f5efe3',
      roughness: 0.92,
      metalness: 0.0,
      transparent: true,
      opacity: 1,
    });
    const skin = new THREE.MeshStandardMaterial({
      color: '#f2c1a0',
      roughness: 0.62,
      metalness: 0.0,
      transparent: true,
      opacity: 1,
    });
    const cheek = new THREE.MeshStandardMaterial({
      color: '#e58a7c',
      roughness: 0.7,
      transparent: true,
      opacity: 1,
    });
    const leather = new THREE.MeshStandardMaterial({
      color: '#1e1918',
      roughness: 0.42,
      metalness: 0.12,
      transparent: true,
      opacity: 1,
    });
    const brass = new THREE.MeshStandardMaterial({
      color: '#e2bd64',
      roughness: 0.25,
      metalness: 0.88,
      transparent: true,
      opacity: 1,
    });
    const sack = new THREE.MeshStandardMaterial({
      color: '#8f6942',
      roughness: 0.9,
      metalness: 0.02,
      transparent: true,
      opacity: 1,
    });
    const eye = new THREE.MeshStandardMaterial({
      color: '#1a1514',
      roughness: 0.18,
      metalness: 0.2,
    });
    return { suit, fur, skin, cheek, leather, brass, sack, eye };
  }, []);

  useFrame((_, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const mode = modeRef.current;
    const isMyZone = seatedInSleigh
      ? mode === 'seated'
      : activeZoneRef.current === zone && mode !== 'hidden' && mode !== 'seated';

    root.visible = isMyZone;
    if (!isMyZone) return;

    const t = phaseRef.current || 0;
    const op = seatedInSleigh ? 1 : opacityRef.current;

    // Update opacity cleanly only when fading
    if (materials.suit.opacity !== op) {
      materials.suit.opacity = op;
      materials.fur.opacity = op;
      materials.skin.opacity = op;
      materials.cheek.opacity = op;
      materials.leather.opacity = op;
      materials.brass.opacity = op;
      materials.sack.opacity = op;
    }

    if (!seatedInSleigh) {
      root.position.copy(posRef.current);
      root.rotation.y = rotYRef.current;
    } else {
      root.position.set(-0.35, 0.72, 0);
      root.rotation.y = Math.PI * 0.5;
    }

    const body = bodyRef.current!;
    const head = headRef.current!;
    const pom = pomRef.current!;
    const lArm = leftArmRef.current!;
    const rArm = rightArmRef.current!;
    const lFore = leftForearmRef.current!;
    const rFore = rightForearmRef.current!;
    const lLeg = leftLegRef.current!;
    const rLeg = rightLegRef.current!;
    const lShin = leftShinRef.current!;
    const rShin = rightShinRef.current!;
    const sack = sackRef.current!;
    const gSack = groundSackRef.current!;

    // Baseline neutral pose
    body.position.set(0, 0.78, 0);
    body.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    lArm.rotation.set(0, 0, 0.16);
    rArm.rotation.set(0, 0, -0.16);
    lFore.rotation.set(-0.25, 0, 0);
    rFore.rotation.set(-0.25, 0, 0);
    lLeg.rotation.set(0, 0, 0);
    rLeg.rotation.set(0, 0, 0);
    lShin.rotation.set(0, 0, 0);
    rShin.rotation.set(0, 0, 0);

    const hasSack = carriesSackRef.current && !seatedInSleigh;
    sack.visible = hasSack;
    gSack.visible = mode === 'placeGifts';

    // Secondary motion: hat pom-pom bobs cheerfully
    pom.rotation.x = 0.25 + Math.sin(t * 7.2) * 0.12;
    pom.rotation.z = Math.cos(t * 5.1) * 0.16;

    switch (mode) {
      case 'seated': {
        body.position.y = 0.52 + Math.sin(t * 4.5) * 0.03;
        body.rotation.x = 0.08 + Math.sin(t * 2.2) * 0.05;
        lLeg.rotation.x = -1.25;
        rLeg.rotation.x = -1.25;
        lShin.rotation.x = 1.0;
        rShin.rotation.x = 1.0;
        lArm.rotation.set(-0.85, 0.1, 0.14);
        rArm.rotation.set(-0.85, -0.1, -0.14);
        lFore.rotation.x = -0.5;
        rFore.rotation.x = -0.5;
        head.rotation.x = -0.05 + Math.sin(t * 1.6) * 0.06;
        pom.rotation.x = -0.65 + Math.sin(t * 14) * 0.25;
        break;
      }
      case 'climbOut': {
        const s = Math.sin(t * 6);
        body.rotation.x = 0.22;
        lLeg.rotation.x = s * 0.55;
        rLeg.rotation.x = -s * 0.55;
        lShin.rotation.x = Math.max(0, -s * 0.6);
        rShin.rotation.x = Math.max(0, s * 0.6);
        lArm.rotation.x = -0.45;
        rArm.rotation.x = 0.35;
        break;
      }
      case 'adjustCoat': {
        body.position.y = 0.78 + Math.sin(t * 5) * 0.025;
        rArm.rotation.set(-0.7 + Math.sin(t * 12) * 0.2, 0.35, -0.25);
        rFore.rotation.x = -1.0;
        lArm.rotation.set(-0.55, -0.25, 0.35);
        lFore.rotation.x = -0.8;
        head.rotation.y = Math.sin(t * 3) * 0.22;
        break;
      }
      case 'walkRoof':
      case 'walkRoom':
      case 'exitRoom': {
        const w = t * (mode === 'walkRoof' ? 5.6 : 5.2);
        const stride = Math.sin(w);
        body.position.y = 0.78 + Math.abs(Math.cos(w)) * 0.055;
        body.rotation.z = Math.sin(w) * 0.045;
        body.rotation.x = mode === 'walkRoof' ? 0.09 : 0.04;
        lLeg.rotation.x = stride * 0.48;
        rLeg.rotation.x = -stride * 0.48;
        lShin.rotation.x = Math.max(0, -Math.cos(w) * 0.45);
        rShin.rotation.x = Math.max(0, Math.cos(w) * 0.45);
        if (hasSack) {
          rArm.rotation.set(-1.35, -0.15, -0.22);
          rFore.rotation.x = -1.05;
          lArm.rotation.set(-stride * 0.42, 0, 0.18);
          lFore.rotation.x = -0.35;
        } else {
          lArm.rotation.set(-stride * 0.42, 0, 0.18);
          rArm.rotation.set(stride * 0.42, 0, -0.18);
        }
        head.rotation.y = Math.sin(t * 2.1) * 0.12;
        break;
      }
      case 'peekChimney': {
        body.position.y = 0.72;
        body.rotation.x = 0.48;
        head.rotation.x = 0.32;
        head.rotation.y = Math.sin(t * 3.5) * 0.24;
        rArm.rotation.set(-1.25, -0.15, -0.2);
        rFore.rotation.x = -1.0;
        lArm.rotation.set(-0.6, 0.2, 0.35);
        lLeg.rotation.x = -0.15;
        rLeg.rotation.x = -0.25;
        break;
      }
      case 'jumpChimney': {
        body.position.y = 0.85;
        body.rotation.x = 0.2;
        lLeg.rotation.x = -0.85;
        rLeg.rotation.x = -0.6;
        lShin.rotation.x = 1.1;
        rShin.rotation.x = 0.9;
        rArm.rotation.set(-1.45, 0, -0.25);
        rFore.rotation.x = -0.85;
        lArm.rotation.set(-1.1, 0, 0.65);
        head.rotation.x = 0.25;
        break;
      }
      case 'fallFlue': {
        body.position.y = 0.82;
        body.rotation.x = -0.18 + Math.sin(t * 6) * 0.1;
        body.rotation.z = Math.cos(t * 5) * 0.12;
        lLeg.rotation.x = Math.sin(t * 14) * 0.35 - 0.15;
        rLeg.rotation.x = -Math.sin(t * 14) * 0.35 - 0.15;
        lShin.rotation.x = 0.3 + Math.max(0, Math.sin(t * 14) * 0.3);
        rShin.rotation.x = 0.3 + Math.max(0, -Math.sin(t * 14) * 0.3);
        // Holding hat down with left hand, sack strapped with right
        lArm.rotation.set(-2.35, 0.2, 0.35);
        lFore.rotation.x = -0.9;
        rArm.rotation.set(-1.3, 0, -0.35);
        rFore.rotation.x = -0.95;
        pom.rotation.x = 1.1 + Math.sin(t * 18) * 0.28;
        break;
      }
      case 'landFireplace': {
        const bounce = Math.abs(Math.sin(t * 3.8)) * 0.08;
        body.position.y = 0.68 + bounce;
        body.rotation.x = 0.14;
        lLeg.rotation.x = -0.42;
        rLeg.rotation.x = -0.36;
        lShin.rotation.x = 0.52;
        rShin.rotation.x = 0.45;
        lArm.rotation.set(-0.65 + Math.sin(t * 11) * 0.22, -0.25, 0.25);
        lFore.rotation.x = -0.75;
        rArm.rotation.set(-1.25, -0.15, -0.22);
        rFore.rotation.x = -0.95;
        head.rotation.y = Math.sin(t * 2.4) * 0.28;
        break;
      }
      case 'placeGifts': {
        const reach = Math.sin(t * 3.1) * 0.5 + 0.5;
        body.position.y = 0.5;
        body.rotation.x = 0.35 + reach * 0.18;
        lLeg.rotation.x = -1.05;
        rLeg.rotation.x = -0.9;
        lShin.rotation.x = 1.45;
        rShin.rotation.x = 1.25;
        lArm.rotation.set(-0.95 - reach * 0.25, 0.2, 0.18);
        rArm.rotation.set(-0.85 - reach * 0.32, -0.22, -0.18);
        lFore.rotation.x = -0.4;
        rFore.rotation.x = -0.4;
        head.rotation.x = 0.22;
        head.rotation.y = Math.sin(t * 2.2) * 0.2;
        break;
      }
      case 'admireAndWave': {
        body.position.y = 0.78 + Math.sin(t * 2.8) * 0.02;
        lArm.rotation.set(-0.12, 0, 0.42);
        lFore.rotation.x = -0.85;
        // Cheerful warm wave!
        rArm.rotation.set(-0.55, 0, -2.25);
        rFore.rotation.set(0, 0, Math.sin(t * 7.5) * 0.32);
        head.rotation.x = -0.12 + Math.sin(t * 2) * 0.06;
        head.rotation.y = Math.sin(t * 1.4) * 0.12;
        break;
      }
    }
    void delta;
  });

  return (
    <group ref={rootRef} name="santa-claus">
      {/* Ground sack resting next to Santa during gift placement */}
      <group ref={groundSackRef} position={[0.45, 0.34, 0.32]} visible={false}>
        <mesh castShadow material={materials.sack} scale={[1.05, 0.9, 1.0]}>
          <sphereGeometry args={[0.38, 16, 14]} />
        </mesh>
        <mesh position={[0, 0.34, 0]} material={materials.brass}>
          <torusGeometry args={[0.13, 0.028, 8, 18]} />
        </mesh>
        <mesh position={[0, 0.44, 0]} rotation={[0.1, 0, 0.15]} material={materials.sack}>
          <coneGeometry args={[0.19, 0.26, 12]} />
        </mesh>
      </group>

      {/* Main Articulated Torso / Pelvis Root */}
      <group ref={bodyRef} position={[0, 0.78, 0]}>
        {/* Lower fur-trimmed coat skirt */}
        <mesh position={[0, 0.02, 0]} castShadow material={materials.suit}>
          <cylinderGeometry args={[0.38, 0.48, 0.46, 20]} />
        </mesh>
        <mesh position={[0, -0.2, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
          <torusGeometry args={[0.465, 0.075, 10, 24]} />
        </mesh>

        {/* Jolly round belly & upper chest */}
        <mesh position={[0, 0.32, 0.05]} scale={[1.05, 0.96, 1.08]} castShadow material={materials.suit}>
          <sphereGeometry args={[0.42, 22, 18]} />
        </mesh>
        {/* Center fur coat placket */}
        <mesh position={[0, 0.28, 0.44]} material={materials.fur}>
          <capsuleGeometry args={[0.055, 0.56, 6, 12]} />
        </mesh>
        {/* Fur shoulder collar */}
        <mesh position={[0, 0.66, 0.02]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
          <torusGeometry args={[0.26, 0.085, 10, 22]} />
        </mesh>

        {/* Broad leather belt & brass buckle */}
        <mesh position={[0, 0.18, 0.04]} rotation={[0.04, 0, 0]} material={materials.leather}>
          <cylinderGeometry args={[0.435, 0.445, 0.12, 24]} />
        </mesh>
        <mesh position={[0, 0.18, 0.475]} material={materials.brass}>
          <boxGeometry args={[0.18, 0.15, 0.045]} />
        </mesh>
        <mesh position={[0, 0.18, 0.49]} material={materials.leather}>
          <boxGeometry args={[0.1, 0.08, 0.035]} />
        </mesh>

        {/* Over-the-shoulder Gift Sack */}
        <group ref={sackRef} position={[0.28, 0.58, -0.34]} rotation={[-0.35, 0.2, -0.25]}>
          <mesh castShadow material={materials.sack} scale={[1.0, 1.25, 0.92]}>
            <sphereGeometry args={[0.38, 16, 14]} />
          </mesh>
          <mesh position={[-0.08, 0.42, 0.1]} material={materials.brass}>
            <torusGeometry args={[0.11, 0.026, 8, 16]} />
          </mesh>
          <mesh position={[-0.1, 0.52, 0.13]} rotation={[0.3, 0, 0.25]} material={materials.sack}>
            <coneGeometry args={[0.17, 0.24, 10]} />
          </mesh>
        </group>

        {/* Head, Beard, Spectacles & Hat */}
        <group ref={headRef} position={[0, 0.84, 0.04]}>
          <mesh castShadow material={materials.skin}>
            <sphereGeometry args={[0.23, 20, 18]} />
          </mesh>
          {/* Rosy cheeks */}
          <mesh position={[-0.115, -0.025, 0.185]} material={materials.cheek} scale={[1.1, 0.75, 0.6]}>
            <sphereGeometry args={[0.052, 10, 10]} />
          </mesh>
          <mesh position={[0.115, -0.025, 0.185]} material={materials.cheek} scale={[1.1, 0.75, 0.6]}>
            <sphereGeometry args={[0.052, 10, 10]} />
          </mesh>
          {/* Friendly button nose */}
          <mesh position={[0, -0.01, 0.235]} material={materials.cheek}>
            <sphereGeometry args={[0.046, 12, 12]} />
          </mesh>
          {/* Twinkling eyes */}
          <mesh position={[-0.075, 0.05, 0.2]} material={materials.eye}>
            <sphereGeometry args={[0.026, 10, 10]} />
          </mesh>
          <mesh position={[0.075, 0.05, 0.2]} material={materials.eye}>
            <sphereGeometry args={[0.026, 10, 10]} />
          </mesh>
          {/* Gold wire spectacles */}
          <mesh position={[-0.075, 0.05, 0.222]} material={materials.brass}>
            <torusGeometry args={[0.044, 0.008, 8, 18]} />
          </mesh>
          <mesh position={[0.075, 0.05, 0.222]} material={materials.brass}>
            <torusGeometry args={[0.044, 0.008, 8, 18]} />
          </mesh>
          <mesh position={[0, 0.05, 0.225]} rotation={[0, 0, Math.PI * 0.5]} material={materials.brass}>
            <cylinderGeometry args={[0.006, 0.006, 0.06, 6]} />
          </mesh>
          {/* Fluffy white eyebrows */}
          <mesh position={[-0.08, 0.11, 0.195]} rotation={[0, 0, 0.16]} material={materials.fur}>
            <capsuleGeometry args={[0.024, 0.065, 4, 8]} />
          </mesh>
          <mesh position={[0.08, 0.11, 0.195]} rotation={[0, 0, -0.16]} material={materials.fur}>
            <capsuleGeometry args={[0.024, 0.065, 4, 8]} />
          </mesh>
          {/* Sculpted mustache */}
          <mesh position={[-0.068, -0.065, 0.205]} rotation={[0, 0, 1.28]} material={materials.fur}>
            <capsuleGeometry args={[0.036, 0.085, 6, 10]} />
          </mesh>
          <mesh position={[0.068, -0.065, 0.205]} rotation={[0, 0, -1.28]} material={materials.fur}>
            <capsuleGeometry args={[0.036, 0.085, 6, 10]} />
          </mesh>
          {/* Layered plush beard */}
          <mesh position={[0, -0.17, 0.12]} scale={[1.18, 1.05, 0.85]} castShadow material={materials.fur}>
            <sphereGeometry args={[0.185, 16, 14]} />
          </mesh>
          <mesh position={[0, -0.32, 0.14]} rotation={[Math.PI, 0, 0]} material={materials.fur}>
            <coneGeometry args={[0.16, 0.22, 14]} />
          </mesh>
          {/* Classic Santa Hat */}
          <group position={[0, 0.15, -0.02]}>
            <mesh rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
              <torusGeometry args={[0.215, 0.058, 10, 22]} />
            </mesh>
            <mesh position={[0, 0.18, -0.04]} rotation={[-0.32, 0, 0]} castShadow material={materials.suit}>
              <coneGeometry args={[0.215, 0.42, 18]} />
            </mesh>
            <group ref={pomRef} position={[0, 0.34, -0.18]}>
              <mesh position={[0, -0.08, -0.09]} rotation={[-1.05, 0, 0]} material={materials.suit}>
                <coneGeometry args={[0.085, 0.22, 10]} />
              </mesh>
              <mesh position={[0, -0.14, -0.18]} material={materials.fur}>
                <sphereGeometry args={[0.072, 12, 12]} />
              </mesh>
            </group>
          </group>
        </group>

        {/* Left Arm */}
        <group ref={leftArmRef} position={[-0.41, 0.56, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[0.11, 0.22, 6, 12]} />
          </mesh>
          <group ref={leftForearmRef} position={[0, -0.32, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow material={materials.suit}>
              <capsuleGeometry args={[0.095, 0.18, 6, 12]} />
            </mesh>
            <mesh position={[0, -0.23, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
              <torusGeometry args={[0.095, 0.042, 8, 14]} />
            </mesh>
            <mesh position={[0, -0.31, 0.02]} material={materials.leather}>
              <sphereGeometry args={[0.088, 12, 10]} />
            </mesh>
          </group>
        </group>

        {/* Right Arm */}
        <group ref={rightArmRef} position={[0.41, 0.56, 0]}>
          <mesh position={[0, -0.15, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[0.11, 0.22, 6, 12]} />
          </mesh>
          <group ref={rightForearmRef} position={[0, -0.32, 0]}>
            <mesh position={[0, -0.12, 0]} castShadow material={materials.suit}>
              <capsuleGeometry args={[0.095, 0.18, 6, 12]} />
            </mesh>
            <mesh position={[0, -0.23, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
              <torusGeometry args={[0.095, 0.042, 8, 14]} />
            </mesh>
            <mesh position={[0, -0.31, 0.02]} material={materials.leather}>
              <sphereGeometry args={[0.088, 12, 10]} />
            </mesh>
          </group>
        </group>

        {/* Left Leg */}
        <group ref={leftLegRef} position={[-0.19, -0.06, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[0.135, 0.22, 6, 12]} />
          </mesh>
          <group ref={leftShinRef} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow material={materials.leather}>
              <cylinderGeometry args={[0.12, 0.105, 0.34, 14]} />
            </mesh>
            <mesh position={[0, -0.02, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
              <torusGeometry args={[0.125, 0.04, 8, 14]} />
            </mesh>
            {/* Boot toe */}
            <mesh position={[0, -0.3, 0.09]} scale={[1.0, 0.65, 1.45]} castShadow material={materials.leather}>
              <sphereGeometry args={[0.11, 12, 10]} />
            </mesh>
          </group>
        </group>

        {/* Right Leg */}
        <group ref={rightLegRef} position={[0.19, -0.06, 0]}>
          <mesh position={[0, -0.2, 0]} castShadow material={materials.suit}>
            <capsuleGeometry args={[0.135, 0.22, 6, 12]} />
          </mesh>
          <group ref={rightShinRef} position={[0, -0.38, 0]}>
            <mesh position={[0, -0.16, 0]} castShadow material={materials.leather}>
              <cylinderGeometry args={[0.12, 0.105, 0.34, 14]} />
            </mesh>
            <mesh position={[0, -0.02, 0]} rotation={[Math.PI * 0.5, 0, 0]} material={materials.fur}>
              <torusGeometry args={[0.125, 0.04, 8, 14]} />
            </mesh>
            <mesh position={[0, -0.3, 0.09]} scale={[1.0, 0.65, 1.45]} castShadow material={materials.leather}>
              <sphereGeometry args={[0.11, 12, 10]} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};
