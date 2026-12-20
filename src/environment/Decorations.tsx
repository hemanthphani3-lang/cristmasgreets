import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore, getDisplayName } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import { getKnitTexture, getSoftGlowTexture } from '../utils/textures';

/** Hanging brass Christmas bells that sway and chime when clicked */
const InteractiveBells: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const state = useExperienceStore((s) => s.state);
  const bellRingCount = useExperienceStore((s) => s.bellRingCount);
  const ringBells = useExperienceStore((s) => s.ringBells);
  const showToast = useExperienceStore((s) => s.showToast);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const groupRef = useRef<THREE.Group>(null);
  const swingRef = useRef(0);

  useEffect(() => {
    if (bellRingCount > 0) swingRef.current = 1.0;
  }, [bellRingCount]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!groupRef.current) return;
    if (swingRef.current > 0.005) {
      swingRef.current = Math.max(0, swingRef.current - dt * 0.55);
      groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 14) * 0.34 * swingRef.current;
    } else {
      groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.9) * 0.02;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    ringBells();
    audioManager.unlock();
    audioManager.playSleighBellJingle(0.32);
    showToast('Sleigh Bells Ring', 'Hear the echo of Santa’s sleigh across the snowy sky.');
  };

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* Red ribbon bow */}
      <mesh position={[0, 0.05, 0]}>
        <boxGeometry args={[0.32, 0.14, 0.08]} />
        <meshStandardMaterial color="#9e1b28" roughness={0.42} />
      </mesh>
      {[-0.14, 0.14].map((bx, i) => (
        <group key={i} position={[bx, -0.22, 0]} rotation={[0, 0, i === 0 ? 0.18 : -0.18]}>
          <mesh>
            <coneGeometry args={[0.14, 0.28, 16]} />
            <meshStandardMaterial color="#e5be64" roughness={0.22} metalness={0.92} />
          </mesh>
          <mesh position={[0, -0.14, 0]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshStandardMaterial color="#c09234" roughness={0.3} metalness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Interactive Snow Globe perched on side console */
const InteractiveSnowGlobe: React.FC<{ position: [number, number, number] }> = ({ position }) => {
  const state = useExperienceStore((s) => s.state);
  const shakeSnowGlobe = useExperienceStore((s) => s.shakeSnowGlobe);
  const snowGlobeShakeCount = useExperienceStore((s) => s.snowGlobeShakeCount);
  const showToast = useExperienceStore((s) => s.showToast);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const groupRef = useRef<THREE.Group>(null);
  const flakesRef = useRef<THREE.Points>(null);
  const shakeEnergy = useRef(0);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);

  useEffect(() => {
    if (snowGlobeShakeCount > 0) shakeEnergy.current = 1.0;
  }, [snowGlobeShakeCount]);

  const count = 40;
  const { arr, seed } = useMemo(() => {
    const pos = new Float32Array(count * 3);
    const s = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      s[i * 3] = Math.random() * Math.PI * 2;
      s[i * 3 + 1] = Math.random() * 0.22;
      s[i * 3 + 2] = 0.04 + Math.random() * 0.16;
    }
    return { arr: pos, seed: s };
  }, []);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    shakeEnergy.current = Math.max(0, shakeEnergy.current - dt * 0.28);

    if (groupRef.current) {
      groupRef.current.rotation.z =
        shakeEnergy.current > 0.5
          ? Math.sin(t * 28) * 0.18 * (shakeEnergy.current - 0.5)
          : 0;
    }
    if (flakesRef.current) {
      const attr = flakesRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const spd = 0.35 + shakeEnergy.current * 4.5;
      for (let i = 0; i < count; i++) {
        const a = seed[i * 3] + t * spd;
        const r = seed[i * 3 + 2];
        const y = 0.25 + ((seed[i * 3 + 1] + t * (0.04 + shakeEnergy.current * 0.32)) % 0.28) - 0.1;
        attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      attr.needsUpdate = true;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    shakeSnowGlobe();
    audioManager.unlock();
    audioManager.playSparkleChime(0.5);
    showToast('Snow Globe Swirl', 'Tiny snowflakes dance over the miniature village.');
  };

  return (
    <group
      ref={groupRef}
      position={position}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        document.body.style.cursor = '';
      }}
    >
      {/* Walnut base */}
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.18, 0.22, 0.12, 16]} />
        <meshStandardMaterial color="#3c2214" roughness={0.45} />
      </mesh>
      {/* Tiny evergreen inside */}
      <mesh position={[0, 0.22, 0]}>
        <coneGeometry args={[0.08, 0.2, 8]} />
        <meshStandardMaterial color="#1f5c3d" roughness={0.85} />
      </mesh>
      {/* Glass sphere */}
      <mesh position={[0, 0.29, 0]}>
        <sphereGeometry args={[0.22, 18, 18]} />
        <meshStandardMaterial
          color="#d8ecff"
          transparent
          opacity={0.34}
          roughness={0.08}
          metalness={0.15}
        />
      </mesh>
      {/* Swirling snow inside */}
      <points ref={flakesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={count} array={arr} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          color="#ffffff"
          size={0.04}
          transparent
          opacity={0.95}
          depthWrite={false}
        />
      </points>
    </group>
  );
};

/**
 * Cozy storybook living room furniture, garlands, wall sconces,
 * Santa's cookies & cocoa side table, armchair, loveseat, console & interactive accents.
 */
export const Decorations: React.FC = () => {
  const state = useExperienceStore((s) => s.state);
  const visitorName = useExperienceStore((s) => s.visitorName);
  const showToast = useExperienceStore((s) => s.showToast);
  const isInteractive = state === 'INTERACTIVE_MODE';

  const knitBlanket = useMemo(() => getKnitTexture('#8e1b29', '#e5be6f'), []);
  const steamRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (!steamRef.current) return;
    const t = clock.elapsedTime;
    steamRef.current.children.forEach((child, idx) => {
      const life = (t * 0.45 + idx / 3) % 1;
      child.position.set(
        Math.sin(t * 2 + idx) * 0.03,
        0.16 + life * 0.34,
        Math.cos(t * 1.8 + idx) * 0.02
      );
      const s = 0.035 + life * 0.055;
      child.scale.setScalar(s * 12);
      ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
        (1 - life) * 0.25;
    });
  });

  const handleCookiesClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    audioManager.unlock();
    audioManager.playOrnamentPing(4);
    const name = getDisplayName(visitorName);
    showToast(
      'Cookies & Cocoa',
      `"Delicious as always, ${name}! I left an extra twinkle beneath the tree." — Santa`
    );
  };

  return (
    <group name="room-decorations">
      {/* === Overhead Dark Walnut Ceiling Beams + Draped Garlands === */}
      {[-3.4, 0, 3.4].map((bz, i) => (
        <group key={i} position={[0, 7.05, bz]}>
          <mesh castShadow>
            <boxGeometry args={[16.2, 0.36, 0.42]} />
            <meshStandardMaterial color="#382115" roughness={0.78} />
          </mesh>
          {/* Draped evergreen garland */}
          <mesh position={[0, -0.22, 0.22]} rotation={[0, 0, Math.PI * 0.5]}>
            <cylinderGeometry args={[0.11, 0.11, 13.5, 8]} />
            <meshStandardMaterial color="#184732" roughness={0.9} />
          </mesh>
          {[-5, -2.5, 0, 2.5, 5].map((lx, li) => (
            <mesh key={li} position={[lx, -0.28, 0.31]}>
              <sphereGeometry args={[0.048, 8, 8]} />
              <meshBasicMaterial color="#ffe49d" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}

      {/* === Warm Velvet Wingback Armchair (right side) === */}
      <group position={[5.25, 0, -1.45]} rotation={[0, -2.05, 0]}>
        {/* Legs */}
        {[
          [-0.45, -0.4],
          [0.45, -0.4],
          [-0.45, 0.4],
          [0.45, 0.4],
        ].map(([lx, lz], i) => (
          <mesh key={i} position={[lx, 0.22, lz]} castShadow>
            <cylinderGeometry args={[0.045, 0.032, 0.44, 8]} />
            <meshStandardMaterial color="#2f1c11" roughness={0.6} />
          </mesh>
        ))}
        {/* Seat & arms */}
        <mesh position={[0, 0.5, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.32, 1.0]} />
          <meshStandardMaterial color="#1f4938" roughness={0.86} />
        </mesh>
        <mesh position={[-0.5, 0.78, 0.02]} castShadow>
          <boxGeometry args={[0.2, 0.48, 0.94]} />
          <meshStandardMaterial color="#1d4434" roughness={0.86} />
        </mesh>
        <mesh position={[0.5, 0.78, 0.02]} castShadow>
          <boxGeometry args={[0.2, 0.48, 0.94]} />
          <meshStandardMaterial color="#1d4434" roughness={0.86} />
        </mesh>
        {/* High wingback */}
        <mesh position={[0, 1.15, -0.42]} rotation={[-0.1, 0, 0]} castShadow>
          <boxGeometry args={[1.1, 1.18, 0.24]} />
          <meshStandardMaterial color="#1f4938" roughness={0.86} />
        </mesh>
        {/* Crimson knit throw blanket & gold accent pillow */}
        <mesh position={[0.24, 0.85, 0.14]} rotation={[0.2, -0.15, 0.12]}>
          <boxGeometry args={[0.55, 0.12, 0.7]} />
          <meshStandardMaterial map={knitBlanket} roughness={0.92} />
        </mesh>
        <mesh position={[-0.12, 0.82, -0.18]} rotation={[0.28, 0.2, 0]}>
          <boxGeometry args={[0.42, 0.38, 0.14]} />
          <meshStandardMaterial color="#d4ae5e" roughness={0.78} />
        </mesh>
      </group>

      {/* === Round Carved Side Table with Santa's Cookies, Milk & Hot Cocoa === */}
      <group
        position={[3.85, 0, -0.65]}
        onClick={handleCookiesClick}
        onPointerOver={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          document.body.style.cursor = 'pointer';
        }}
        onPointerOut={() => {
          document.body.style.cursor = '';
        }}
        name="cookies-and-milk-table"
      >
        <mesh position={[0, 0.05, 0]} receiveShadow>
          <cylinderGeometry args={[0.34, 0.4, 0.1, 16]} />
          <meshStandardMaterial color="#3d2315" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.44, 0]} castShadow>
          <cylinderGeometry args={[0.08, 0.11, 0.78, 12]} />
          <meshStandardMaterial color="#3d2315" roughness={0.58} />
        </mesh>
        <mesh position={[0, 0.84, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.54, 0.52, 0.07, 24]} />
          <meshStandardMaterial color="#4e2e1c" roughness={0.52} />
        </mesh>
        {/* Porcelain Plate & Cookies */}
        <mesh position={[-0.14, 0.895, 0.06]}>
          <cylinderGeometry args={[0.2, 0.16, 0.035, 20]} />
          <meshStandardMaterial color="#f5efe2" roughness={0.28} />
        </mesh>
        {[
          [-0.18, 0.925, 0.04],
          [-0.08, 0.925, 0.09],
          [-0.13, 0.945, 0.06],
        ].map(([cx, cy, cz], i) => (
          <mesh key={i} position={[cx, cy, cz]}>
            <cylinderGeometry args={[0.058, 0.062, 0.028, 12]} />
            <meshStandardMaterial color="#a86d3b" roughness={0.86} />
          </mesh>
        ))}
        {/* Glass of Milk */}
        <mesh position={[0.18, 0.975, -0.05]}>
          <cylinderGeometry args={[0.065, 0.055, 0.18, 14]} />
          <meshStandardMaterial color="#eef2f6" transparent opacity={0.82} roughness={0.18} />
        </mesh>
        {/* Steaming Hot Cocoa Mug */}
        <group position={[0.06, 0.95, 0.22]}>
          <mesh>
            <cylinderGeometry args={[0.072, 0.068, 0.15, 14]} />
            <meshStandardMaterial color="#9e1c28" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.065, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
            <circleGeometry args={[0.064, 14]} />
            <meshStandardMaterial color="#4a2815" roughness={0.3} />
          </mesh>
          <group ref={steamRef}>
            {[0, 1, 2].map((i) => (
              <mesh key={i}>
                <sphereGeometry args={[0.05, 8, 8]} />
                <meshBasicMaterial color="#fff7eb" transparent opacity={0.2} depthWrite={false} />
              </mesh>
            ))}
          </group>
        </group>
      </group>

      {/* === Cozy Velvet Settee / Loveseat (left foreground flank) === */}
      <group position={[-6.0, 0, 1.9]} rotation={[0, 1.25, 0]}>
        <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.34, 0.96]} />
          <meshStandardMaterial color="#6d1c27" roughness={0.86} />
        </mesh>
        <mesh position={[0, 0.92, -0.38]} castShadow>
          <boxGeometry args={[2.2, 0.85, 0.24]} />
          <meshStandardMaterial color="#6d1c27" roughness={0.86} />
        </mesh>
        <mesh position={[-1.02, 0.72, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.94]} />
          <meshStandardMaterial color="#611822" roughness={0.86} />
        </mesh>
        <mesh position={[1.02, 0.72, 0]} castShadow>
          <boxGeometry args={[0.2, 0.52, 0.94]} />
          <meshStandardMaterial color="#611822" roughness={0.86} />
        </mesh>
        {/* Cream accent cushion */}
        <mesh position={[-0.65, 0.76, -0.15]} rotation={[0.25, 0.2, 0.1]}>
          <boxGeometry args={[0.45, 0.42, 0.16]} />
          <meshStandardMaterial color="#efe3ca" roughness={0.85} />
        </mesh>
      </group>

      {/* === Side Console Table with Interactive Snow Globe & Vintage Books === */}
      <group position={[-6.95, 0, -1.6]} rotation={[0, Math.PI * 0.5, 0]}>
        <mesh position={[0, 0.48, 0]} castShadow>
          <boxGeometry args={[1.95, 0.92, 0.62]} />
          <meshStandardMaterial color="#3c2214" roughness={0.62} />
        </mesh>
        <InteractiveSnowGlobe position={[-0.38, 0.94, 0.02]} />
        {/* Stacked festive books */}
        <mesh position={[0.42, 0.99, 0]}>
          <boxGeometry args={[0.46, 0.1, 0.34]} />
          <meshStandardMaterial color="#7d1c27" roughness={0.7} />
        </mesh>
        <mesh position={[0.4, 1.08, 0]} rotation={[0, 0.2, 0]}>
          <boxGeometry args={[0.4, 0.09, 0.3]} />
          <meshStandardMaterial color="#1d4a34" roughness={0.7} />
        </mesh>
        {/* Small glowing table lantern */}
        <mesh position={[0.04, 1.12, -0.05]}>
          <cylinderGeometry args={[0.08, 0.09, 0.26, 8]} />
          <meshStandardMaterial color="#ffdf94" emissive="#ffb94d" emissiveIntensity={2.0} />
        </mesh>
      </group>

      {/* === Interactive Hanging Brass Bells flanking Arched Window === */}
      <InteractiveBells position={[-0.35, 4.15, -5.35]} />
      <InteractiveBells position={[-4.05, 4.15, -5.35]} />

      {/* === Warm Wall Sconces === */}
      {[1.15, 6.2].map((sx, i) => (
        <group key={i} position={[sx, 3.65, -5.58]}>
          <mesh>
            <cylinderGeometry args={[0.06, 0.09, 0.24, 10]} />
            <meshStandardMaterial color="#d8b25d" roughness={0.28} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.22, 0.08]}>
            <sphereGeometry args={[0.1, 10, 10]} />
            <meshBasicMaterial color="#ffe5a3" toneMapped={false} />
          </mesh>
          <pointLight position={[0, 0.22, 0.35]} color="#ffc166" intensity={4.0} distance={7.5} decay={2} />
        </group>
      ))}
    </group>
  );
};
