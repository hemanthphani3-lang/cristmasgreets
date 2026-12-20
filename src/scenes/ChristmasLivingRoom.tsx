import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { INTERIOR_OFFSET, type QualityTier } from '../types/experience';
import {
  getOakFloorTextures,
  getRugTexture,
  getWallPlasterTexture,
} from '../utils/textures';
import { ChristmasTree } from '../environment/ChristmasTree';
import { Fireplace } from '../environment/Fireplace';
import { GiftBoxes } from '../environment/GiftBoxes';
import { Decorations } from '../environment/Decorations';
import { SnowSystem } from '../environment/SnowSystem';

interface ChristmasLivingRoomProps {
  visibleRef: React.MutableRefObject<boolean>;
  blizzardRef: React.MutableRefObject<number>;
  giftRevealProgressRef: React.MutableRefObject<number>;
  revealGlowRef: React.MutableRefObject<number>;
  qualityTier: QualityTier;
  children?: React.ReactNode;
}

/**
 * Enclosed Alpine storybook Christmas Living Room set at INTERIOR_OFFSET = [0, -60, 0].
 * Features real 3D snowy winter village diorama & falling snow outside tall frosted windows,
 * oak plank floors, woven heirloom rug, roaring fireplace, grand decorated tree, gifts & furniture.
 */
export const ChristmasLivingRoom: React.FC<ChristmasLivingRoomProps> = ({
  visibleRef,
  blizzardRef,
  giftRevealProgressRef,
  revealGlowRef,
  qualityTier,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const ambientRef = useRef<THREE.HemisphereLight>(null);

  const oak = useMemo(() => getOakFloorTextures(5, 4), []);
  const rugTex = useMemo(() => getRugTexture(), []);
  const wallTex = useMemo(() => getWallPlasterTexture(), []);

  useFrame(() => {
    if (groupRef.current) {
      groupRef.current.visible = visibleRef.current;
    }
    if (ambientRef.current) {
      ambientRef.current.intensity = 0.72 * revealGlowRef.current;
    }
  });

  // Back wall features tall arched window cutout centered at x = -2.2, width = 3.2, y ∈ [1.1, 5.1]
  const backWallShape = useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(-8, 0);
    s.lineTo(8, 0);
    s.lineTo(8, 7.4);
    s.lineTo(-8, 7.4);
    s.closePath();

    // Window opening hole
    const hole = new THREE.Path();
    hole.moveTo(-3.8, 1.05);
    hole.lineTo(-0.6, 1.05);
    hole.lineTo(-0.6, 4.35);
    hole.absarc(-2.2, 4.35, 1.6, 0, Math.PI, false);
    hole.lineTo(-3.8, 1.05);
    s.holes.push(hole);

    return new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false });
  }, []);

  return (
    <group
      ref={groupRef}
      position={INTERIOR_OFFSET}
      name="christmas-living-room"
    >
      {/* Balanced Golden Interior + Cool Moonlit Window Fill */}
      <hemisphereLight ref={ambientRef} args={['#ffe4bd', '#4a3122', 1.05]} />
      {/* Soft warm overhead fill illuminating tree, furniture & gifts clearly */}
      <directionalLight
        position={[1.5, 6.2, 6.0]}
        intensity={0.95}
        color="#ffe6c4"
        castShadow={qualityTier !== 'mobile'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-9}
        shadow-camera-right={9}
        shadow-camera-top={8}
        shadow-camera-bottom={-3}
      />
      {/* Cool blue moonlight pouring gently through the arched frosted window */}
      <directionalLight
        position={[-3.2, 4.5, -9.5]}
        intensity={1.15}
        color="#7eaef2"
      />
      <pointLight
        position={[-2.2, 3.3, -4.6]}
        color="#8bb9f7"
        intensity={5.5}
        distance={9}
        decay={2}
      />

      {/* === Warm Oak Plank Floor === */}
      <mesh position={[0, 0, 0]} rotation={[-Math.PI * 0.5, 0, 0]} receiveShadow>
        <planeGeometry args={[16.4, 14.5]} />
        <meshStandardMaterial
          map={oak.map}
          bumpMap={oak.bumpMap}
          bumpScale={0.035}
          roughness={0.58}
          metalness={0.04}
        />
      </mesh>

      {/* === Heirloom Woven Crimson & Gold Area Rug === */}
      <mesh position={[0.25, 0.014, -0.35]} rotation={[-Math.PI * 0.5, 0, 0]} receiveShadow>
        <planeGeometry args={[7.4, 5.4]} />
        <meshStandardMaterial map={rugTex} roughness={0.94} />
      </mesh>

      {/* === Back Wall with Arched Frosted Window Opening === */}
      <mesh geometry={backWallShape} position={[0, 0, -5.95]} receiveShadow>
        <meshStandardMaterial map={wallTex} roughness={0.9} />
      </mesh>
      {/* Left, Right & Front Enclosing Walls (so orbiting never leaks into void!) */}
      <mesh position={[-8.0, 3.7, 0.8]} rotation={[0, Math.PI * 0.5, 0]} receiveShadow>
        <planeGeometry args={[14.5, 7.5]} />
        <meshStandardMaterial map={wallTex} roughness={0.9} />
      </mesh>
      <mesh position={[8.0, 3.7, 0.8]} rotation={[0, -Math.PI * 0.5, 0]} receiveShadow>
        <planeGeometry args={[14.5, 7.5]} />
        <meshStandardMaterial map={wallTex} roughness={0.9} />
      </mesh>
      {/* Rear enclosing wall behind camera (far back at z = +9.5) */}
      <mesh position={[0, 3.7, 9.8]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[16.5, 7.5]} />
        <meshStandardMaterial color="#1f2e30" roughness={0.94} />
      </mesh>

      {/* Ceiling */}
      <mesh position={[0, 7.35, 1.5]} rotation={[Math.PI * 0.5, 0, 0]}>
        <planeGeometry args={[16.5, 16.0]} />
        <meshStandardMaterial color="#2a1d17" roughness={0.9} />
      </mesh>

      {/* Cream Wainscoting Trim Band & Baseboards */}
      <mesh position={[0, 0.51, -5.58]}>
        <boxGeometry args={[16.0, 1.02, 0.08]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.82} />
      </mesh>
      {/* Crisp wood sill beneath window */}
      <mesh position={[-2.2, 1.05, -5.52]}>
        <boxGeometry args={[3.6, 0.16, 0.42]} />
        <meshStandardMaterial color="#e8dec9" roughness={0.78} />
      </mesh>
      {/* Left/Right wainscoting */}
      <mesh position={[-7.92, 0.65, 0.8]} rotation={[0, Math.PI * 0.5, 0]}>
        <boxGeometry args={[14.2, 1.3, 0.08]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.82} />
      </mesh>
      <mesh position={[7.92, 0.65, 0.8]} rotation={[0, -Math.PI * 0.5, 0]}>
        <boxGeometry args={[14.2, 1.3, 0.08]} />
        <meshStandardMaterial color="#d8cbb4" roughness={0.82} />
      </mesh>

      {/* === Tall Arched Window Mullions, Velvet Curtains & Frosted Edge === */}
      <group position={[-2.2, 0, -5.68]}>
        {/* Mullion crossbars */}
        <mesh position={[0, 3.0, 0.05]}>
          <boxGeometry args={[0.09, 3.9, 0.08]} />
          <meshStandardMaterial color="#e6dbc6" roughness={0.7} />
        </mesh>
        <mesh position={[0, 2.75, 0.05]}>
          <boxGeometry args={[3.2, 0.09, 0.08]} />
          <meshStandardMaterial color="#e6dbc6" roughness={0.7} />
        </mesh>
        <mesh position={[0, 4.1, 0.05]}>
          <boxGeometry args={[3.2, 0.09, 0.08]} />
          <meshStandardMaterial color="#e6dbc6" roughness={0.7} />
        </mesh>
        {/* Subtle snow drift resting on outer window sill */}
        <mesh position={[0, 1.15, -0.18]}>
          <boxGeometry args={[3.2, 0.16, 0.25]} />
          <meshStandardMaterial color="#dce8f4" roughness={0.84} />
        </mesh>
        {/* Crimson Velvet Curtains flanking window */}
        <mesh position={[-1.92, 3.3, 0.22]} castShadow>
          <cylinderGeometry args={[0.22, 0.34, 4.9, 12]} />
          <meshStandardMaterial color="#751722" roughness={0.86} />
        </mesh>
        <mesh position={[1.92, 3.3, 0.22]} castShadow>
          <cylinderGeometry args={[0.22, 0.34, 4.9, 12]} />
          <meshStandardMaterial color="#751722" roughness={0.86} />
        </mesh>
        {/* Brass curtain rod */}
        <mesh position={[0, 5.82, 0.24]} rotation={[0, 0, Math.PI * 0.5]}>
          <cylinderGeometry args={[0.045, 0.045, 4.5, 10]} />
          <meshStandardMaterial color="#dfb962" roughness={0.28} metalness={0.88} />
        </mesh>
        {/* Faint frosted glass shimmer */}
        <mesh position={[0, 3.05, -0.02]}>
          <planeGeometry args={[3.22, 4.1]} />
          <meshBasicMaterial color="#b9d8ff" transparent opacity={0.07} depthWrite={false} />
        </mesh>
      </group>

      {/* === REAL 3D WINTER VILLAGE DIORAMA OUTSIDE WINDOW === */}
      <group position={[-2.2, 0, -10.5]}>
        {/* Deep moonlit night sky backdrop */}
        <mesh position={[0, 4.5, -5.8]}>
          <planeGeometry args={[18, 12]} />
          <meshBasicMaterial color="#0f2140" />
        </mesh>
        {/* Glowing moon outside window */}
        <mesh position={[-2.4, 5.2, -5.4]}>
          <sphereGeometry args={[0.72, 16, 16]} />
          <meshBasicMaterial color="#fff8e3" />
        </mesh>
        {/* Snowy rolling hills */}
        <mesh position={[0, 0.8, -2.5]} rotation={[-Math.PI * 0.36, 0, 0]}>
          <planeGeometry args={[16, 7]} />
          <meshBasicMaterial color="#9bb8d9" />
        </mesh>
        {/* Silhouetted pine trees with snow caps */}
        {[-3.4, -1.6, 1.8, 3.2].map((tx, i) => (
          <group key={i} position={[tx, 1.0, -2.2 - (i % 2) * 1.1]} scale={0.62 + (i % 2) * 0.22}>
            <mesh position={[0, 1.4, 0]}>
              <coneGeometry args={[1.05, 2.8, 7]} />
              <meshBasicMaterial color="#12272f" />
            </mesh>
            <mesh position={[0, 2.15, 0]}>
              <coneGeometry args={[0.72, 1.4, 7]} />
              <meshBasicMaterial color="#bfd4eb" />
            </mesh>
          </group>
        ))}
        {/* Distant cozy village cottage with glowing amber window */}
        <group position={[0.4, 1.2, -3.5]}>
          <mesh position={[0, 0.55, 0]}>
            <boxGeometry args={[1.4, 1.1, 1.1]} />
            <meshBasicMaterial color="#2a2124" />
          </mesh>
          <mesh position={[0, 1.4, 0]} rotation={[0, Math.PI * 0.25, 0]}>
            <coneGeometry args={[1.2, 0.85, 4]} />
            <meshBasicMaterial color="#b9d0e8" />
          </mesh>
          <mesh position={[-0.25, 0.62, 0.57]}>
            <planeGeometry args={[0.28, 0.32]} />
            <meshBasicMaterial color="#ffca6b" />
          </mesh>
          <mesh position={[0.28, 0.62, 0.57]}>
            <planeGeometry args={[0.28, 0.32]} />
            <meshBasicMaterial color="#ffca6b" />
          </mesh>
        </group>
        {/* Live Falling Snow right outside the frosted window panes! */}
        <SnowSystem
          intensityRef={blizzardRef}
          qualityTier={qualityTier}
          bounds={[11, 8, 5]}
          center={[0, 3.6, 1.5]}
          baseCount={380}
        />
      </group>

      {/* === Hero Interior Elements === */}
      <ChristmasTree />
      <Fireplace />
      <GiftBoxes giftRevealProgressRef={giftRevealProgressRef} />
      <Decorations />

      {/* Santa actor attached inside living room space during delivery & reveal */}
      {children}
    </group>
  );
};
