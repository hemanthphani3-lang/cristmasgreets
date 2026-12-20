import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { FLUE_OFFSET } from '../animations/cinematicTimeline';
import { getBrickTextures, getSparkleTexture } from '../utils/textures';

interface ChimneyFlueSceneProps {
  visibleRef: React.MutableRefObject<boolean>;
  children?: React.ReactNode;
}

/**
 * Illuminated curved brick chimney interior shaft for the seamless rooftop-to-fireplace descent.
 * Top glows cool winter starry blue; bottom radiates warm crackling hearth orange.
 */
export const ChimneyFlueScene: React.FC<ChimneyFlueSceneProps> = ({
  visibleRef,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const sparksRef = useRef<THREE.Points>(null);
  const ringsRef = useRef<THREE.Group>(null);

  const brick = useMemo(() => getBrickTextures(4, 12, true), []);
  const sparkleTex = useMemo(() => getSparkleTexture(), []);

  const sparkCount = 140;
  const sparkData = useMemo(() => {
    const pos = new Float32Array(sparkCount * 3);
    const seed = new Float32Array(sparkCount * 3);
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.65 + Math.random() * 1.45;
      pos[i * 3] = Math.cos(a) * r;
      pos[i * 3 + 1] = Math.random() * 26;
      pos[i * 3 + 2] = Math.sin(a) * r;
      seed[i * 3] = a;
      seed[i * 3 + 1] = r;
      seed[i * 3 + 2] = 0.4 + Math.random() * 1.2;
    }
    return { pos, seed };
  }, []);

  useFrame(({ clock }) => {
    if (!groupRef.current) return;
    groupRef.current.visible = visibleRef.current;
    if (!visibleRef.current) return;

    const t = clock.elapsedTime;
    if (sparksRef.current) {
      const attr = sparksRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < sparkCount; i++) {
        const a = sparkData.seed[i * 3] + t * sparkData.seed[i * 3 + 2];
        const r = sparkData.seed[i * 3 + 1];
        const y = ((t * 9.0 * sparkData.seed[i * 3 + 2] + i * 0.6) % 26);
        attr.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
      }
      attr.needsUpdate = true;
    }
    if (ringsRef.current) {
      ringsRef.current.rotation.y = t * 1.1;
    }
  });

  return (
    <group ref={groupRef} name="chimney-flue-scene">
      {/* Brick Flue Interior Cylinder */}
      <mesh position={[FLUE_OFFSET[0], FLUE_OFFSET[1] + 13, FLUE_OFFSET[2]]}>
        <cylinderGeometry args={[2.35, 2.35, 28, 20, 1, true]} />
        <meshStandardMaterial
          map={brick.map}
          bumpMap={brick.bumpMap}
          bumpScale={0.08}
          roughness={0.94}
          side={THREE.BackSide}
        />
      </mesh>

      {/* Cool winter moonlit sky glow at top opening */}
      <mesh position={[FLUE_OFFSET[0], FLUE_OFFSET[1] + 26.8, FLUE_OFFSET[2]]} rotation={[Math.PI * 0.5, 0, 0]}>
        <circleGeometry args={[2.35, 20]} />
        <meshBasicMaterial color="#6090cf" />
      </mesh>
      <pointLight
        position={[FLUE_OFFSET[0], FLUE_OFFSET[1] + 24.5, FLUE_OFFSET[2]]}
        color="#89b8f5"
        intensity={18}
        distance={22}
        decay={1.6}
      />

      {/* Roaring warm hearth light rushing up from the bottom */}
      <mesh position={[FLUE_OFFSET[0], FLUE_OFFSET[1] - 0.8, FLUE_OFFSET[2]]} rotation={[-Math.PI * 0.5, 0, 0]}>
        <circleGeometry args={[2.35, 20]} />
        <meshBasicMaterial color="#ff9d42" />
      </mesh>
      <pointLight
        position={[FLUE_OFFSET[0], FLUE_OFFSET[1] + 1.5, FLUE_OFFSET[2]]}
        color="#ff983b"
        intensity={36}
        distance={28}
        decay={1.5}
      />

      {/* Mid-shaft warm fairy stardust fill lights */}
      <pointLight
        position={[FLUE_OFFSET[0], FLUE_OFFSET[1] + 13, FLUE_OFFSET[2]]}
        color="#ffc978"
        intensity={10}
        distance={16}
        decay={2}
      />

      {/* Magical swirling golden rings marking Santa's enchanting descent */}
      <group ref={ringsRef} position={[FLUE_OFFSET[0], FLUE_OFFSET[1], FLUE_OFFSET[2]]}>
        {[5, 10, 15, 20].map((y, idx) => (
          <mesh key={idx} position={[0, y, 0]} rotation={[Math.PI * 0.5 + 0.12, 0, idx]}>
            <torusGeometry args={[1.65, 0.035, 8, 36]} />
            <meshBasicMaterial
              color="#ffd27d"
              transparent
              opacity={0.34}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </mesh>
        ))}
      </group>

      {/* Rising golden magic sparks & ember flecks */}
      <points ref={sparksRef} position={[FLUE_OFFSET[0], FLUE_OFFSET[1], FLUE_OFFSET[2]]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={sparkCount}
            array={sparkData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={sparkleTex}
          color="#ffd788"
          size={0.62}
          transparent
          opacity={0.9}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {children}
    </group>
  );
};
