import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { GIFT_BOXES, type GiftMessageData } from '../types/experience';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import { getGiftWrapTexture, getSparkleTexture } from '../utils/textures';
import { easeOutBack } from '../animations/cinematicTimeline';

interface GiftBoxMeshProps {
  data: GiftMessageData;
  revealIndex: number;
  giftRevealProgressRef: React.MutableRefObject<number>;
}

const GiftBoxMesh: React.FC<GiftBoxMeshProps> = ({
  data,
  revealIndex,
  giftRevealProgressRef,
}) => {
  const state = useExperienceStore((s) => s.state);
  const openedGifts = useExperienceStore((s) => s.openedGifts);
  const activeGiftId = useExperienceStore((s) => s.activeGiftId);
  const openGift = useExperienceStore((s) => s.openGift);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const isOpened = openedGifts.includes(data.id) || activeGiftId === data.id;
  const [hovered, setHovered] = useState(false);

  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const burstRef = useRef<THREE.Points>(null);
  const openProgress = useRef(0);
  const sparkleTex = useMemo(() => getSparkleTexture(), []);
  const wrapTex = useMemo(
    () => getGiftWrapTexture(data.wrapColor, data.accentColor, data.pattern),
    [data.wrapColor, data.accentColor, data.pattern]
  );

  const [w, h, d] = data.size;
  const burstCount = 28;
  const burstPos = useMemo(() => new Float32Array(burstCount * 3), []);
  const burstSeed = useMemo(() => {
    const arr = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      arr[i * 3] = (Math.random() - 0.5) * 0.9;
      arr[i * 3 + 1] = 0.7 + Math.random() * 1.4;
      arr[i * 3 + 2] = (Math.random() - 0.5) * 0.9;
    }
    return arr;
  }, []);

  useEffect(() => {
    if (!isInteractive) return;
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, isInteractive]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    if (!rootRef.current) return;

    // Pop smoothly into view as Santa delivers gifts under the tree!
    const threshold = revealIndex / 6;
    const raw = (giftRevealProgressRef.current - threshold) / 0.16;
    const appear = giftRevealProgressRef.current >= 0.99 ? 1 : THREE.MathUtils.clamp(raw, 0, 1);
    const s = appear <= 0 ? 0.001 : easeOutBack(appear);
    rootRef.current.visible = appear > 0.01;

    const hoverScale = hovered && isInteractive ? 1.07 : 1.0;
    rootRef.current.scale.setScalar(s * hoverScale);

    // Smooth lid opening animation
    const targetOpen = isOpened ? 1 : 0;
    openProgress.current = THREE.MathUtils.lerp(openProgress.current, targetOpen, dt * 4.2);
    const op = openProgress.current;
    if (lidRef.current) {
      lidRef.current.position.y = h + op * 0.24;
      lidRef.current.rotation.x = -op * 1.42;
    }

    if (burstRef.current) {
      const show = op > 0.08 && op < 0.98;
      burstRef.current.visible = show;
      if (show) {
        const attr = burstRef.current.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < burstCount; i++) {
          attr.setXYZ(
            i,
            burstSeed[i * 3] * op,
            h + burstSeed[i * 3 + 1] * op,
            burstSeed[i * 3 + 2] * op
          );
        }
        attr.needsUpdate = true;
        (burstRef.current.material as THREE.PointsMaterial).opacity = (1 - op) * 1.1;
      }
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    audioManager.unlock();
    audioManager.playSparkleChime(0.8);
    openGift(data.id);
  };

  return (
    <group
      ref={rootRef}
      position={data.position}
      rotation={[0, data.rotationY, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      name={data.id}
    >
      {/* Box Base */}
      <mesh position={[0, h * 0.5, 0]} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
        <meshStandardMaterial
          map={wrapTex}
          roughness={data.pattern === 'velvet' ? 0.88 : 0.48}
          emissive={hovered && isInteractive ? data.accentColor : '#000000'}
          emissiveIntensity={hovered && isInteractive ? 0.25 : 0}
        />
      </mesh>
      {/* Warm golden inner glow when opened */}
      {isOpened && (
        <mesh position={[0, h * 0.96, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <planeGeometry args={[w * 0.82, d * 0.82]} />
          <meshBasicMaterial color="#ffe49d" />
        </mesh>
      )}
      {/* Crossed vertical satin ribbons */}
      <mesh position={[0, h * 0.5, 0]}>
        <boxGeometry args={[w + 0.025, h - 0.02, 0.09]} />
        <meshStandardMaterial color={data.ribbonColor} roughness={0.32} metalness={0.45} />
      </mesh>
      <mesh position={[0, h * 0.5, 0]}>
        <boxGeometry args={[0.09, h - 0.02, d + 0.025]} />
        <meshStandardMaterial color={data.ribbonColor} roughness={0.32} metalness={0.45} />
      </mesh>

      {/* Hinged Lid + Sculpted Bow */}
      <group ref={lidRef} position={[0, h, -d * 0.02]}>
        <mesh position={[0, 0.03, 0]} castShadow>
          <boxGeometry args={[w + 0.06, 0.12, d + 0.06]} />
          <meshStandardMaterial map={wrapTex} roughness={0.45} />
        </mesh>
        <mesh position={[0, 0.035, 0]}>
          <boxGeometry args={[w + 0.08, 0.125, 0.095]} />
          <meshStandardMaterial color={data.ribbonColor} roughness={0.32} metalness={0.48} />
        </mesh>
        <mesh position={[0, 0.035, 0]}>
          <boxGeometry args={[0.095, 0.125, d + 0.08]} />
          <meshStandardMaterial color={data.ribbonColor} roughness={0.32} metalness={0.48} />
        </mesh>
        {/* Ribbon bow loops */}
        {[-1, 1].map((side) => (
          <mesh
            key={side}
            position={[side * 0.11, 0.14, 0]}
            rotation={[0, 0, side * -0.55]}
          >
            <torusGeometry args={[0.09, 0.032, 8, 16]} />
            <meshStandardMaterial color={data.ribbonColor} roughness={0.3} metalness={0.5} />
          </mesh>
        ))}
        <mesh position={[0, 0.11, 0]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color={data.ribbonColor} roughness={0.28} metalness={0.55} />
        </mesh>
      </group>

      {/* Golden sparkle burst on opening */}
      <points ref={burstRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={burstCount} array={burstPos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={sparkleTex}
          color="#ffe394"
          size={0.24}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>
    </group>
  );
};

/**
 * Hero Special Christmas Letter Box positioned prominently beside the tree skirt.
 * Plays an animated ribbon-loosening, lid-opening, golden particle burst,
 * and rising folded parchment letter before opening the full letter view!
 */
const SpecialLetterBox: React.FC<{
  giftRevealProgressRef: React.MutableRefObject<number>;
}> = ({ giftRevealProgressRef }) => {
  const state = useExperienceStore((s) => s.state);
  const isLetterBoxOpening = useExperienceStore((s) => s.isLetterBoxOpening);
  const isLetterOpen = useExperienceStore((s) => s.isLetterOpen);
  const triggerLetterBox = useExperienceStore((s) => s.triggerLetterBox);
  const setLetterOpen = useExperienceStore((s) => s.setLetterOpen);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const [hovered, setHovered] = useState(false);

  const rootRef = useRef<THREE.Group>(null);
  const lidRef = useRef<THREE.Group>(null);
  const bowRef = useRef<THREE.Group>(null);
  const letterRef = useRef<THREE.Group>(null);
  const auraRef = useRef<THREE.Points>(null);

  const animTimer = useRef(0);
  const openedTriggered = useRef(false);

  const sparkleTex = useMemo(() => getSparkleTexture(), []);
  const auraCount = 38;
  const auraPos = useMemo(() => new Float32Array(auraCount * 3), []);
  const auraSeed = useMemo(() => {
    const arr = new Float32Array(auraCount * 3);
    for (let i = 0; i < auraCount; i++) {
      arr[i * 3] = Math.random() * Math.PI * 2;
      arr[i * 3 + 1] = Math.random();
      arr[i * 3 + 2] = 0.25 + Math.random() * 0.45;
    }
    return arr;
  }, []);

  const openStartRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isLetterBoxOpening && !isLetterOpen) {
      animTimer.current = 0;
      openStartRef.current = null;
      openedTriggered.current = false;
    } else if (isLetterBoxOpening && openStartRef.current === null) {
      openStartRef.current = performance.now();
    }
  }, [isLetterBoxOpening, isLetterOpen]);

  useEffect(() => {
    if (!isInteractive) return;
    document.body.style.cursor = hovered ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hovered, isInteractive]);

  useFrame(({ clock }, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = clock.elapsedTime;
    if (!rootRef.current) return;

    const appear = giftRevealProgressRef.current >= 0.99 ? 1 : THREE.MathUtils.clamp((giftRevealProgressRef.current - 0.72) / 0.22, 0, 1);
    rootRef.current.visible = appear > 0.01;
    const baseScale = appear <= 0 ? 0.001 : easeOutBack(appear);
    const pulse = isInteractive && !isLetterBoxOpening && !isLetterOpen
      ? 1 + Math.sin(t * 2.6) * 0.025 + (hovered ? 0.07 : 0)
      : 1;
    rootRef.current.scale.setScalar(baseScale * pulse);

    if (isLetterBoxOpening && openStartRef.current !== null) {
      animTimer.current = (performance.now() - openStartRef.current) / 1000;
      if (animTimer.current >= 1.42 && !openedTriggered.current) {
        openedTriggered.current = true;
        setLetterOpen(true);
      }
    }
    void dt;

    const p = isLetterOpen ? 1 : THREE.MathUtils.clamp(animTimer.current / 1.5, 0, 1);

    // 1. Ribbon loosens & floats softly aside
    if (bowRef.current) {
      const bowP = THREE.MathUtils.clamp(p / 0.35, 0, 1);
      bowRef.current.scale.setScalar(1 + bowP * 0.18);
      bowRef.current.position.y = 0.15 + bowP * 0.28;
      bowRef.current.rotation.y = bowP * 0.6;
      bowRef.current.visible = bowP < 0.95;
    }

    // 2. Hinged embossed lid opens gracefully
    if (lidRef.current) {
      const lidP = THREE.MathUtils.clamp((p - 0.18) / 0.42, 0, 1);
      const eased = 1 - Math.pow(1 - lidP, 3);
      lidRef.current.rotation.x = -eased * 1.95;
    }

    // 3. Folded wax-sealed parchment letter rises clear of the open box lid!
    if (letterRef.current) {
      const letP = THREE.MathUtils.clamp((p - 0.34) / 0.62, 0, 1);
      letterRef.current.visible = letP > 0.01;
      letterRef.current.position.y = 0.34 + letP * 0.96;
      letterRef.current.position.z = 0.08 + letP * 0.1;
      letterRef.current.rotation.x = -0.18 + letP * 0.18;
      letterRef.current.rotation.y = Math.sin(letP * Math.PI) * 0.25;
      const sc = 0.78 + letP * 0.52;
      letterRef.current.scale.setScalar(sc);
    }

    // Continuous subtle golden magic sparkles inviting user attention
    if (auraRef.current) {
      const attr = auraRef.current.geometry.attributes.position as THREE.BufferAttribute;
      const burstBoost = isLetterBoxOpening ? 1.8 : 1.0;
      for (let i = 0; i < auraCount; i++) {
        const life = (t * (0.28 + 0.35 * (burstBoost - 1)) + auraSeed[i * 3 + 1]) % 1;
        const a = auraSeed[i * 3] + t * 0.65;
        const r = auraSeed[i * 3 + 2] * (isLetterBoxOpening ? 1.45 : 1.0);
        attr.setXYZ(i, Math.cos(a) * r, 0.18 + life * 1.35 * burstBoost, Math.sin(a) * r);
      }
      attr.needsUpdate = true;
    }
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    audioManager.unlock();
    audioManager.playSparkleChime(1.0);
    triggerLetterBox();
  };

  return (
    <group
      ref={rootRef}
      position={[-1.35, 0, 0.65]}
      rotation={[0, 0.38, 0]}
      onClick={handleClick}
      onPointerOver={(e) => {
        if (!isInteractive) return;
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
      name="special-christmas-letter-box"
    >
      {/* Glowing champagne keepsake ring on rug */}
      <mesh position={[0, 0.015, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <ringGeometry args={[0.48, 0.64, 32]} />
        <meshBasicMaterial
          color="#ffd77a"
          transparent
          opacity={hovered ? 0.55 : 0.28}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Ivory & Gold embossed Letter Keepsake Box */}
      <mesh position={[0, 0.19, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.74, 0.38, 0.56]} />
        <meshStandardMaterial
          color="#f3e8d2"
          roughness={0.38}
          metalness={0.12}
          emissive="#ffcf75"
          emissiveIntensity={hovered ? 0.36 : 0.14}
        />
      </mesh>
      {/* Gold trim band */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[0.77, 0.05, 0.59]} />
        <meshStandardMaterial color="#e0bb63" roughness={0.26} metalness={0.85} />
      </mesh>
      {/* Crimson satin wrap straps */}
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[0.76, 0.36, 0.09]} />
        <meshStandardMaterial color="#9c1a27" roughness={0.32} metalness={0.2} />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <boxGeometry args={[0.09, 0.36, 0.58]} />
        <meshStandardMaterial color="#9c1a27" roughness={0.32} metalness={0.2} />
      </mesh>

      {/* Hinged lid pivoting from rear edge */}
      <group ref={lidRef} position={[0, 0.38, -0.28]}>
        <mesh position={[0, 0.04, 0.28]} castShadow>
          <boxGeometry args={[0.8, 0.09, 0.62]} />
          <meshStandardMaterial color="#f8efe0" roughness={0.36} metalness={0.12} />
        </mesh>
        <mesh position={[0, 0.04, 0.28]}>
          <boxGeometry args={[0.82, 0.095, 0.095]} />
          <meshStandardMaterial color="#a61c2a" roughness={0.3} metalness={0.2} />
        </mesh>
        <mesh position={[0, 0.04, 0.28]}>
          <boxGeometry args={[0.095, 0.095, 0.64]} />
          <meshStandardMaterial color="#a61c2a" roughness={0.3} metalness={0.2} />
        </mesh>

        {/* Bow & Crimson Wax Seal */}
        <group ref={bowRef} position={[0, 0.14, 0.28]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[side * 0.12, 0.02, 0]} rotation={[0, 0, side * -0.5]}>
              <torusGeometry args={[0.095, 0.032, 8, 16]} />
              <meshStandardMaterial color="#b2202e" roughness={0.3} metalness={0.22} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.08]}>
            <cylinderGeometry args={[0.072, 0.072, 0.03, 18]} />
            <meshStandardMaterial color="#87141f" roughness={0.38} />
          </mesh>
        </group>
      </group>

      {/* Rising Folded Parchment Envelope with Red Wax Seal */}
      <group ref={letterRef} position={[0, 0.24, 0]} visible={false}>
        <mesh castShadow>
          <boxGeometry args={[0.52, 0.34, 0.03]} />
          <meshStandardMaterial color="#f5e6c8" emissive="#ffd88b" emissiveIntensity={0.32} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.04, 0.022]} rotation={[Math.PI * 0.5, 0, 0]}>
          <cylinderGeometry args={[0.06, 0.06, 0.018, 16]} />
          <meshStandardMaterial color="#9e1b27" roughness={0.35} />
        </mesh>
      </group>

      {/* Soft floating golden stardust beacon */}
      <points ref={auraRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" count={auraCount} array={auraPos} itemSize={3} />
        </bufferGeometry>
        <pointsMaterial
          map={sparkleTex}
          color="#ffe28e"
          size={0.18}
          transparent
          opacity={0.85}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      <pointLight position={[0, 0.72, 0.25]} color="#ffd57a" intensity={hovered ? 4.8 : 2.6} distance={4.5} decay={2} />
    </group>
  );
};

interface GiftBoxesProps {
  giftRevealProgressRef: React.MutableRefObject<number>;
}

export const GiftBoxes: React.FC<GiftBoxesProps> = ({ giftRevealProgressRef }) => {
  return (
    <group name="gifts-collection">
      {GIFT_BOXES.map((box, idx) => (
        <GiftBoxMesh
          key={box.id}
          data={box}
          revealIndex={idx}
          giftRevealProgressRef={giftRevealProgressRef}
        />
      ))}
      <SpecialLetterBox giftRevealProgressRef={giftRevealProgressRef} />
    </group>
  );
};
