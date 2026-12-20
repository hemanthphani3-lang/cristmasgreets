import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { CHIMNEY_POS, type QualityTier } from '../types/experience';
import {
  getBrickTextures,
  getSnowBumpTexture,
  getSoftGlowTexture,
} from '../utils/textures';
import { SnowSystem } from '../environment/SnowSystem';

interface WinterSceneProps {
  visibleRef: React.MutableRefObject<boolean>;
  blizzardRef: React.MutableRefObject<number>;
  dustBurstRef: React.MutableRefObject<number>;
  qualityTier: QualityTier;
  children?: React.ReactNode;
}

const auroraVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const auroraFragment = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  void main() {
    float wave1 = sin(vUv.x * 7.0 + uTime * 0.25) * 0.5 + 0.5;
    float wave2 = sin(vUv.x * 13.0 - uTime * 0.18 + 2.1) * 0.5 + 0.5;
    float curtain = smoothstep(0.0, 0.35, vUv.y) * (1.0 - smoothstep(0.45, 0.98, vUv.y));
    float streaks = smoothstep(0.25, 0.95, wave1 * 0.65 + wave2 * 0.35);
    vec3 colA = vec3(0.24, 0.68, 0.62);
    vec3 colB = vec3(0.25, 0.42, 0.78);
    vec3 col = mix(colA, colB, vUv.y);
    float edgeX = smoothstep(0.0, 0.18, vUv.x) * (1.0 - smoothstep(0.82, 1.0, vUv.x));
    gl_FragColor = vec4(col, curtain * streaks * edgeX * 0.22);
  }
`;

/** Instanced forest of snow-dusted pine trees for low draw calls */
const PineForest: React.FC<{ qualityTier: QualityTier }> = ({ qualityTier }) => {
  const trunkRef = useRef<THREE.InstancedMesh>(null);
  const foliage1Ref = useRef<THREE.InstancedMesh>(null);
  const foliage2Ref = useRef<THREE.InstancedMesh>(null);
  const foliage3Ref = useRef<THREE.InstancedMesh>(null);
  const snowCapRef = useRef<THREE.InstancedMesh>(null);

  const count = qualityTier === 'mobile' ? 75 : qualityTier === 'balanced' ? 115 : 155;

  const placements = useMemo(() => {
    const arr: Array<{ x: number; z: number; s: number; rot: number; y: number }> = [];
    let seed = 42;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    while (arr.length < count) {
      const x = (rand() - 0.5) * 140;
      const z = -95 + rand() * 145;
      // Keep hero house courtyard, road lane, and camera approach clear
      if (Math.abs(x) < 11 && z > -14 && z < 48) continue;
      if (Math.abs(x - Math.sin(z * 0.06) * 4) < 5.5 && z > -10 && z < 45) continue;
      if (Math.hypot(x - 0, z + 2) < 13) continue;
      const s = 0.72 + rand() * 1.15;
      arr.push({ x, z, s, rot: rand() * Math.PI * 2, y: Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.1 - 0.25 });
    }
    return arr;
  }, [count]);

  useEffect(() => {
    const dummy = new THREE.Object3D();
    placements.forEach((p, i) => {
      dummy.position.set(p.x, p.y + 1.0 * p.s, p.z);
      dummy.rotation.set(0, p.rot, 0);
      dummy.scale.set(p.s, p.s, p.s);
      dummy.updateMatrix();
      trunkRef.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 2.8 * p.s, p.z);
      dummy.updateMatrix();
      foliage1Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 4.4 * p.s, p.z);
      dummy.scale.set(p.s * 0.78, p.s * 0.85, p.s * 0.78);
      dummy.updateMatrix();
      foliage2Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 5.7 * p.s, p.z);
      dummy.scale.set(p.s * 0.56, p.s * 0.72, p.s * 0.56);
      dummy.updateMatrix();
      foliage3Ref.current?.setMatrixAt(i, dummy.matrix);

      dummy.position.set(p.x, p.y + 6.15 * p.s, p.z);
      dummy.scale.set(p.s * 0.48, p.s * 0.42, p.s * 0.48);
      dummy.updateMatrix();
      snowCapRef.current?.setMatrixAt(i, dummy.matrix);
    });
    if (trunkRef.current) trunkRef.current.instanceMatrix.needsUpdate = true;
    if (foliage1Ref.current) foliage1Ref.current.instanceMatrix.needsUpdate = true;
    if (foliage2Ref.current) foliage2Ref.current.instanceMatrix.needsUpdate = true;
    if (foliage3Ref.current) foliage3Ref.current.instanceMatrix.needsUpdate = true;
    if (snowCapRef.current) snowCapRef.current.instanceMatrix.needsUpdate = true;
  }, [placements]);

  return (
    <group>
      <instancedMesh ref={trunkRef} args={[undefined, undefined, count]}>
        <cylinderGeometry args={[0.22, 0.34, 2.2, 6]} />
        <meshStandardMaterial color="#3b2618" roughness={0.95} />
      </instancedMesh>
      <instancedMesh ref={foliage1Ref} args={[undefined, undefined, count]}>
        <coneGeometry args={[2.0, 3.0, 7]} />
        <meshStandardMaterial color="#16352d" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={foliage2Ref} args={[undefined, undefined, count]}>
        <coneGeometry args={[1.9, 2.8, 7]} />
        <meshStandardMaterial color="#1a3e34" roughness={0.88} />
      </instancedMesh>
      <instancedMesh ref={foliage3Ref} args={[undefined, undefined, count]}>
        <coneGeometry args={[1.7, 2.6, 7]} />
        <meshStandardMaterial color="#1f493d" roughness={0.86} />
      </instancedMesh>
      <instancedMesh ref={snowCapRef} args={[undefined, undefined, count]}>
        <coneGeometry args={[1.55, 1.5, 7]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.82} />
      </instancedMesh>
    </group>
  );
};

/** Distant cozy village cottages flanking the hero house */
const DistantVillage: React.FC = () => {
  const cottages = useMemo(
    () => [
      { x: -18, z: -12, ry: 0.45, s: 0.9, wColor: '#4c382c' },
      { x: -24, z: -26, ry: 0.25, s: 1.05, wColor: '#563c2c' },
      { x: -14, z: -34, ry: -0.2, s: 0.85, wColor: '#3f3530' },
      { x: 18, z: -11, ry: -0.5, s: 0.95, wColor: '#523a2d' },
      { x: 25, z: -24, ry: -0.35, s: 1.1, wColor: '#47362a' },
      { x: 15, z: -36, ry: 0.3, s: 0.82, wColor: '#4f3a31' },
      { x: -28, z: 6, ry: 0.95, s: 0.8, wColor: '#473429' },
      { x: 26, z: 4, ry: -0.85, s: 0.86, wColor: '#513c2e' },
    ],
    []
  );

  const lamps = useMemo(
    () => [
      [-5.5, 10],
      [5.5, 9],
      [-7.2, 20],
      [6.8, 19],
      [-6.0, 31],
      [6.0, 30],
    ],
    []
  );

  return (
    <group>
      {cottages.map((c, idx) => (
        <group key={idx} position={[c.x, 0, c.z]} rotation={[0, c.ry, 0]} scale={c.s}>
          <mesh position={[0, 2.1, 0]}>
            <boxGeometry args={[5.2, 4.2, 4.4]} />
            <meshStandardMaterial color={c.wColor} roughness={0.9} />
          </mesh>
          {/* Snow-covered pitched roof */}
          <mesh position={[0, 5.1, 0]} rotation={[0, Math.PI * 0.25, 0]}>
            <coneGeometry args={[4.4, 3.0, 4]} />
            <meshStandardMaterial color="#d8e6f4" roughness={0.85} />
          </mesh>
          {/* Chimney */}
          <mesh position={[1.4, 5.8, -0.4]}>
            <boxGeometry args={[0.7, 2.2, 0.7]} />
            <meshStandardMaterial color="#6e3e33" roughness={0.9} />
          </mesh>
          {/* Warm glowing windows */}
          {[-1.3, 1.3].map((wx, wi) => (
            <mesh key={wi} position={[wx, 2.2, 2.22]}>
              <planeGeometry args={[1.05, 1.25]} />
              <meshStandardMaterial
                color="#ffdfa0"
                emissive="#ffaf47"
                emissiveIntensity={2.1}
                roughness={0.2}
              />
            </mesh>
          ))}
        </group>
      ))}

      {/* Winding warm glowing streetlamps guiding eye to hero house */}
      {lamps.map(([x, z], idx) => (
        <group key={idx} position={[x, 0, z]}>
          <mesh position={[0, 1.9, 0]}>
            <cylinderGeometry args={[0.08, 0.14, 3.8, 8]} />
            <meshStandardMaterial color="#1f252b" roughness={0.5} metalness={0.6} />
          </mesh>
          <mesh position={[0, 3.9, 0]}>
            <sphereGeometry args={[0.24, 10, 10]} />
            <meshStandardMaterial
              color="#fff0c4"
              emissive="#ffc25c"
              emissiveIntensity={2.6}
            />
          </mesh>
          <pointLight
            position={[0, 3.8, 0]}
            color="#ffc366"
            intensity={3.5}
            distance={14}
            decay={2}
          />
        </group>
      ))}
    </group>
  );
};

/** Hero Two-Story Storybook Alpine House & Rooftop Chimney */
const HeroHouse: React.FC<{ dustBurstRef: React.MutableRefObject<number> }> = ({
  dustBurstRef,
}) => {
  const brick = useMemo(() => getBrickTextures(1.2, 2.2, false), []);
  const glowTex = useMemo(() => getSoftGlowTexture(), []);
  const snowPuffRef = useRef<THREE.Points>(null);

  const puffCount = 48;
  const puffData = useMemo(() => {
    const arr = new Float32Array(puffCount * 3);
    const seed = new Float32Array(puffCount * 3);
    for (let i = 0; i < puffCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.2 + Math.random() * 0.7;
      seed[i * 3] = Math.cos(a) * r;
      seed[i * 3 + 1] = Math.random() * 1.4;
      seed[i * 3 + 2] = Math.sin(a) * r;
    }
    return { arr, seed };
  }, []);

  useFrame(({ clock }) => {
    const pts = snowPuffRef.current;
    if (!pts) return;
    const amt = dustBurstRef.current;
    pts.visible = amt > 0.02;
    if (!pts.visible) return;
    const attr = pts.geometry.attributes.position as THREE.BufferAttribute;
    const t = clock.elapsedTime;
    for (let i = 0; i < puffCount; i++) {
      const spread = 0.6 + amt * 1.8;
      attr.setXYZ(
        i,
        CHIMNEY_POS[0] + puffData.seed[i * 3] * spread,
        CHIMNEY_POS[1] + 0.1 + ((t * 1.5 + puffData.seed[i * 3 + 1]) % 2.1),
        CHIMNEY_POS[2] + puffData.seed[i * 3 + 2] * spread
      );
    }
    attr.needsUpdate = true;
    (pts.material as THREE.PointsMaterial).opacity = amt * 0.85;
  });

  // Roofline fairy bulbs
  const roofBulbs = useMemo(() => {
    const pts: Array<[number, number, number]> = [];
    for (let x = -6.2; x <= 6.2; x += 0.9) {
      pts.push([x, 6.25, 3.65]);
    }
    return pts;
  }, []);

  // Gentle chimney smoke puffs
  const smokeRef = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    if (!smokeRef.current) return;
    const t = clock.elapsedTime;
    smokeRef.current.children.forEach((child, idx) => {
      const life = (t * 0.25 + idx / 5) % 1;
      child.position.set(
        CHIMNEY_POS[0] + life * 1.6 + Math.sin(t + idx) * 0.25,
        CHIMNEY_POS[1] + 0.8 + life * 4.2,
        CHIMNEY_POS[2] - life * 0.5
      );
      const sc = 0.35 + life * 0.95;
      child.scale.set(sc, sc, sc);
      ((child as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity =
        (1 - life) * 0.18;
    });
  });

  return (
    <group name="hero-christmas-house">
      {/* Stone base plinth */}
      <mesh position={[0, 0.7, -2]} receiveShadow castShadow>
        <boxGeometry args={[12.4, 1.4, 10.6]} />
        <meshStandardMaterial color="#4e4b48" roughness={0.92} />
      </mesh>
      {/* Main warm timber-plaster body */}
      <mesh position={[0, 3.85, -2]} receiveShadow castShadow>
        <boxGeometry args={[11.8, 5.1, 10.0]} />
        <meshStandardMaterial color="#704832" roughness={0.85} />
      </mesh>
      {/* Cream plaster upper accent panels */}
      {[-4.2, -1.6, 1.6, 4.2].map((px, i) => (
        <mesh key={i} position={[px, 4.95, 3.05]}>
          <boxGeometry args={[2.0, 2.2, 0.12]} />
          <meshStandardMaterial color="#9c8974" roughness={0.9} />
        </mesh>
      ))}
      {/* Timber framing beams */}
      {[-5.8, -2.9, 0, 2.9, 5.8].map((bx, i) => (
        <mesh key={i} position={[bx, 3.85, 3.08]}>
          <boxGeometry args={[0.26, 5.1, 0.2]} />
          <meshStandardMaterial color="#362014" roughness={0.85} />
        </mesh>
      ))}

      {/* Steep Snow-Blanketed Gable Roof (left & right slopes meeting at crest y=10.6) */}
      <mesh position={[0, 8.35, 0.75]} rotation={[0.72, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[13.6, 0.55, 7.8]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.82} />
      </mesh>
      <mesh position={[0, 8.35, -4.75]} rotation={[-0.72, 0, 0]} receiveShadow castShadow>
        <boxGeometry args={[13.6, 0.55, 7.8]} />
        <meshStandardMaterial color="#dce8f4" roughness={0.82} />
      </mesh>
      {/* Seamless rounded snow ridge crest where sleigh & reindeer stand cleanly */}
      <mesh position={[0, 10.45, -1.8]} receiveShadow>
        <boxGeometry args={[13.5, 0.36, 2.8]} />
        <meshStandardMaterial color="#e4eef8" roughness={0.84} />
      </mesh>
      {/* Crisp Alpine side gable walls tucked flush underneath the roof slopes */}
      <mesh position={[0, 7.45, -2]} castShadow receiveShadow>
        <boxGeometry args={[11.4, 2.4, 3.8]} />
        <meshStandardMaterial color="#583724" roughness={0.88} />
      </mesh>
      <mesh position={[0, 9.0, -2]} castShadow receiveShadow>
        <boxGeometry args={[11.4, 1.2, 1.6]} />
        <meshStandardMaterial color="#583724" roughness={0.88} />
      </mesh>

      {/* Prominent Brick Chimney at CHIMNEY_POS = [3.65, 11.9, -1.8] */}
      <group position={[CHIMNEY_POS[0], 0, CHIMNEY_POS[2]]}>
        <mesh position={[0, 9.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.95, 4.4, 1.95]} />
          <meshStandardMaterial
            map={brick.map}
            bumpMap={brick.bumpMap}
            bumpScale={0.04}
            roughness={0.88}
          />
        </mesh>
        {/* Stone crown rim */}
        <mesh position={[0, 11.88, 0]} castShadow>
          <boxGeometry args={[2.22, 0.28, 2.22]} />
          <meshStandardMaterial color="#b4aea4" roughness={0.82} />
        </mesh>
        {/* Open dark glowing flue interior */}
        <mesh position={[0, 12.02, 0]} rotation={[-Math.PI * 0.5, 0, 0]}>
          <planeGeometry args={[1.45, 1.45]} />
          <meshBasicMaterial color="#120906" />
        </mesh>
        {/* Warm magic glow peeking faintly out of flue */}
        <pointLight
          position={[0, 12.3, 0]}
          color="#ffaa55"
          intensity={1.8}
          distance={5}
          decay={2}
        />
        {/* Snow rim around brick crown */}
        <mesh position={[-0.95, 12.04, 0]}>
          <boxGeometry args={[0.35, 0.14, 2.1]} />
          <meshStandardMaterial color="#eaf1f8" roughness={0.82} />
        </mesh>
        <mesh position={[0.95, 12.04, 0]}>
          <boxGeometry args={[0.35, 0.14, 2.1]} />
          <meshStandardMaterial color="#eaf1f8" roughness={0.82} />
        </mesh>
      </group>

      {/* Chimney Puff & Magic Sparkle Burst on Landing / Jump */}
      <points ref={snowPuffRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={puffCount}
            array={puffData.arr}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={glowTex}
          color="#ffe3a8"
          size={1.05}
          transparent
          opacity={0.75}
          depthWrite={false}
        />
      </points>

      {/* Ambient curling chimney smoke */}
      <group ref={smokeRef}>
        {[0, 1, 2, 3, 4].map((i) => (
          <mesh key={i}>
            <sphereGeometry args={[0.62, 10, 10]} />
            <meshBasicMaterial color="#dce4ee" transparent opacity={0.14} depthWrite={false} />
          </mesh>
        ))}
      </group>

      {/* Glowing Ground-Floor Windows */}
      {[-3.9, 3.9].map((wx, i) => (
        <group key={i} position={[wx, 2.7, 3.06]}>
          <mesh>
            <boxGeometry args={[2.1, 2.15, 0.14]} />
            <meshStandardMaterial color="#2f1e13" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <planeGeometry args={[1.76, 1.82]} />
            <meshStandardMaterial
              color="#ffe4a3"
              emissive="#ffac42"
              emissiveIntensity={2.1}
              roughness={0.18}
            />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[0.08, 1.82, 0.05]} />
            <meshStandardMaterial color="#3b2316" />
          </mesh>
          <mesh position={[0, 0, 0.1]}>
            <boxGeometry args={[1.76, 0.08, 0.05]} />
            <meshStandardMaterial color="#3b2316" />
          </mesh>
          {/* Snowy window sill */}
          <mesh position={[0, -1.12, 0.16]}>
            <boxGeometry args={[2.25, 0.18, 0.34]} />
            <meshStandardMaterial color="#e6eff8" roughness={0.82} />
          </mesh>
        </group>
      ))}

      {/* Upstairs Glowing Windows */}
      {[-3.5, 0, 3.5].map((wx, i) => (
        <group key={i} position={[wx, 5.2, 3.1]}>
          <mesh position={[0, 0, 0.02]}>
            <planeGeometry args={[1.25, 1.35]} />
            <meshStandardMaterial
              color="#ffe6ad"
              emissive="#ffb44f"
              emissiveIntensity={1.9}
            />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[0.06, 1.35, 0.04]} />
            <meshStandardMaterial color="#3b2316" />
          </mesh>
          <mesh position={[0, 0, 0.04]}>
            <boxGeometry args={[1.25, 0.06, 0.04]} />
            <meshStandardMaterial color="#3b2316" />
          </mesh>
        </group>
      ))}

      {/* Front Arched Door, Wreath & Cozy Porch */}
      <group position={[0, 0, 3.35]}>
        <mesh position={[0, 1.85, -0.26]}>
          <boxGeometry args={[1.75, 2.75, 0.2]} />
          <meshStandardMaterial color="#58231d" roughness={0.65} />
        </mesh>
        {/* Festive wreath on door */}
        <mesh position={[0, 2.25, -0.1]}>
          <torusGeometry args={[0.42, 0.12, 8, 18]} />
          <meshStandardMaterial color="#1d5636" roughness={0.85} />
        </mesh>
        <mesh position={[0, 1.85, -0.02]}>
          <sphereGeometry args={[0.1, 8, 8]} />
          <meshStandardMaterial color="#b9212f" roughness={0.5} />
        </mesh>
        {/* Porch canopy */}
        <mesh position={[0, 3.6, 0.6]} rotation={[0.25, 0, 0]}>
          <boxGeometry args={[3.4, 0.24, 2.0]} />
          <meshStandardMaterial color="#e6eff8" roughness={0.82} />
        </mesh>
        {/* Porch lantern light */}
        <mesh position={[1.1, 2.85, 0.25]}>
          <sphereGeometry args={[0.14, 10, 10]} />
          <meshStandardMaterial color="#fff0c8" emissive="#ffb955" emissiveIntensity={2.8} />
        </mesh>
        <pointLight position={[0, 2.8, 1.2]} color="#ffb958" intensity={5.2} distance={10} decay={2} />
      </group>

      {/* Golden roofline fairy lights */}
      {roofBulbs.map((p, i) => (
        <mesh key={i} position={p}>
          <sphereGeometry args={[0.105, 8, 8]} />
          <meshBasicMaterial color="#ffe5a0" toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
};

export const WinterScene: React.FC<WinterSceneProps> = ({
  visibleRef,
  blizzardRef,
  dustBurstRef,
  qualityTier,
  children,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const auroraRef = useRef<THREE.ShaderMaterial>(null);

  const snowBump = useMemo(() => getSnowBumpTexture(), []);

  // Undulating snowy ground terrain
  const groundGeo = useMemo(() => {
    const geo = new THREE.PlaneGeometry(180, 180, 64, 64);
    geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z + 2);
      const flat = THREE.MathUtils.smoothstep(dist, 9, 26);
      const h =
        (Math.sin(x * 0.08) * Math.cos(z * 0.08) * 1.35 +
          Math.sin(x * 0.03 + z * 0.04) * 2.1) *
        flat;
      pos.setY(i, h);
    }
    geo.computeVertexNormals();
    return geo;
  }, []);

  // Starfield points
  const starGeo = useMemo(() => {
    const count = 420;
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.42;
      const r = 110;
      arr[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
      arr[i * 3 + 1] = Math.cos(phi) * r + 10;
      arr[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
    return geo;
  }, []);

  const auroraUniforms = useMemo(() => ({ uTime: { value: 0 } }), []);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.visible = visibleRef.current;
    }
    if (auroraRef.current && visibleRef.current) {
      auroraRef.current.uniforms.uTime.value = clock.elapsedTime;
    }
  });

  return (
    <group ref={groupRef} name="winter-exterior-scene">
      {/* Crisp Winter Moonlight + Soft Sky Bounce */}
      <hemisphereLight args={['#5e86be', '#1c2b3d', 0.85]} />
      <directionalLight
        position={[-22, 34, 24]}
        intensity={1.6}
        color="#c6dcff"
        castShadow={qualityTier !== 'mobile'}
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-10}
      />
      {/* Warm rim bounce near the house */}
      <directionalLight position={[18, 12, -16]} intensity={0.45} color="#7ea8dc" />

      {/* Full glowing winter moon */}
      <group position={[-38, 42, -78]}>
        <mesh>
          <sphereGeometry args={[5.5, 24, 24]} />
          <meshBasicMaterial color="#fff8e3" />
        </mesh>
        <mesh scale={1.55}>
          <sphereGeometry args={[5.5, 20, 20]} />
          <meshBasicMaterial color="#9ec1f5" transparent opacity={0.14} depthWrite={false} />
        </mesh>
      </group>

      {/* Subtle northern lights curtain */}
      <mesh position={[0, 34, -84]} rotation={[0.12, 0, 0]}>
        <planeGeometry args={[140, 28, 16, 1]} />
        <shaderMaterial
          ref={auroraRef}
          vertexShader={auroraVertex}
          fragmentShader={auroraFragment}
          uniforms={auroraUniforms}
          transparent
          depthWrite={false}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
        />
      </mesh>

      {/* Crisp winter night stars */}
      <points geometry={starGeo}>
        <pointsMaterial color="#e8f1ff" size={0.95} transparent opacity={0.85} depthWrite={false} />
      </points>

      {/* Snowy rolling terrain */}
      <mesh geometry={groundGeo} receiveShadow>
        <meshStandardMaterial
          color="#d6e4f2"
          bumpMap={snowBump}
          bumpScale={0.08}
          roughness={0.86}
          metalness={0.03}
        />
      </mesh>

      {/* Pine forest, distant glowing village & hero house */}
      <PineForest qualityTier={qualityTier} />
      <DistantVillage />
      <HeroHouse dustBurstRef={dustBurstRef} />

      {/* GPU multi-layer swirling snow / blizzard */}
      <SnowSystem
        intensityRef={blizzardRef}
        qualityTier={qualityTier}
        bounds={[92, 42, 92]}
        center={[0, 15, 6]}
        baseCount={2800}
      />

      {/* Sleigh & Santa attached inside exterior world */}
      {children}
    </group>
  );
};
