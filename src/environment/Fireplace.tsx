import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import {
  getBrickTextures,
  getKnitTexture,
  getSparkleTexture,
  getStoneTextures,
  getWinterPaintingTexture,
} from '../utils/textures';

const flameVertex = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 p = position;
    float sway = sin(uTime * 5.2 + p.y * 4.5 + p.x * 3.0) * 0.1 * p.y;
    float flicker = cos(uTime * 8.4 + p.x * 6.0) * 0.04 * p.y;
    p.x += sway + flicker;
    p.y *= 1.0 + uBoost * 0.45 + sin(uTime * 9.0 + p.x * 5.0) * 0.08;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;

const flameFragment = /* glsl */ `
  uniform float uTime;
  uniform float uBoost;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    float xDist = abs(uv.x - 0.5) * 2.0;
    float shape = 1.0 - smoothstep(0.0, 1.0 - uv.y * 0.85, xDist);
    float wave = sin(uv.y * 12.0 - uTime * 9.0 + uv.x * 4.0) * 0.12;
    float core = smoothstep(0.18, 0.85, shape + wave);
    float vFade = smoothstep(0.0, 0.15, uv.y) * (1.0 - smoothstep(0.55, 1.0, uv.y));
    vec3 inner = vec3(1.0, 0.94, 0.62);
    vec3 mid = vec3(1.0, 0.52, 0.12);
    vec3 outer = vec3(0.85, 0.18, 0.04);
    vec3 col = mix(outer, mid, smoothstep(0.1, 0.65, core * (1.0 - uv.y * 0.4)));
    col = mix(col, inner, smoothstep(0.55, 0.95, core * (1.0 - uv.y * 0.65)));
    float alpha = clamp(core * vFade * (1.2 + uBoost * 0.3), 0.0, 1.0);
    if (alpha < 0.04) discard;
    gl_FragColor = vec4(col, alpha);
  }
`;

interface StockingData {
  id: string;
  x: number;
  colorA: string;
  colorB: string;
}

const STOCKINGS: StockingData[] = [
  { id: 'st-1', x: -1.15, colorA: '#941b28', colorB: '#f2e8d4' },
  { id: 'st-2', x: -0.58, colorA: '#1d4d37', colorB: '#e5be6d' },
  { id: 'st-3', x: 0.0, colorA: '#b52432', colorB: '#f6f0e4' },
  { id: 'st-4', x: 0.58, colorA: '#243c61', colorB: '#e8eff7' },
  { id: 'st-5', x: 1.15, colorA: '#7a2030', colorB: '#e9c472' },
];

/**
 * Cozy Alpine stone & brick fireplace with animated GLSL roaring flames, glowing coals,
 * rising embers & smoke, carved mantle, framed winter painting, festive wreath,
 * flickering candles, and 5 interactive knitted wool stockings.
 */
export const Fireplace: React.FC = () => {
  const state = useExperienceStore((s) => s.state);
  const fireplaceStoke = useExperienceStore((s) => s.fireplaceStoke);
  const stokeFireplace = useExperienceStore((s) => s.stokeFireplace);
  const swingStocking = useExperienceStore((s) => s.swingStocking);
  const stockingSwingId = useExperienceStore((s) => s.stockingSwingId);
  const stockingSwingCount = useExperienceStore((s) => s.stockingSwingCount);
  const showToast = useExperienceStore((s) => s.showToast);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const [fireHover, setFireHover] = useState(false);

  const stone = useMemo(() => getStoneTextures(2.2, 2.2), []);
  const brick = useMemo(() => getBrickTextures(1.8, 1.8, true), []);
  const painting = useMemo(() => getWinterPaintingTexture(), []);
  const sparkleTex = useMemo(() => getSparkleTexture(), []);
  const knitMaps = useMemo(
    () => STOCKINGS.map((s) => getKnitTexture(s.colorA, s.colorB)),
    []
  );

  const flameMat1 = useRef<THREE.ShaderMaterial>(null);
  const flameMat2 = useRef<THREE.ShaderMaterial>(null);
  const fireLightRef = useRef<THREE.PointLight>(null);
  const emberRef = useRef<THREE.Points>(null);
  const stockingRefs = useRef<Record<string, THREE.Group | null>>({});
  const swingEnergy = useRef<Record<string, number>>({});
  const boostRef = useRef(0);

  useEffect(() => {
    if (fireplaceStoke > 0) boostRef.current = 1.0;
  }, [fireplaceStoke]);

  useEffect(() => {
    if (stockingSwingId) {
      swingEnergy.current[stockingSwingId] = 1.0;
    }
  }, [stockingSwingId, stockingSwingCount]);

  useEffect(() => {
    if (!isInteractive) return;
    document.body.style.cursor = fireHover ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [fireHover, isInteractive]);

  const flameUniforms1 = useMemo(() => ({ uTime: { value: 0 }, uBoost: { value: 0 } }), []);
  const flameUniforms2 = useMemo(() => ({ uTime: { value: 1.7 }, uBoost: { value: 0 } }), []);

  // Floating embers inside hearth
  const emberCount = 34;
  const emberData = useMemo(() => {
    const pos = new Float32Array(emberCount * 3);
    const seed = new Float32Array(emberCount * 2);
    for (let i = 0; i < emberCount; i++) {
      seed[i * 2] = (Math.random() - 0.5) * 1.3;
      seed[i * 2 + 1] = Math.random();
    }
    return { pos, seed };
  }, []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);
    boostRef.current = Math.max(0, boostRef.current - dt * 0.42);
    const boost = boostRef.current;

    if (flameMat1.current) {
      flameMat1.current.uniforms.uTime.value = t;
      flameMat1.current.uniforms.uBoost.value = boost;
    }
    if (flameMat2.current) {
      flameMat2.current.uniforms.uTime.value = t * 1.15 + 1.7;
      flameMat2.current.uniforms.uBoost.value = boost;
    }

    if (fireLightRef.current) {
      const flicker =
        Math.sin(t * 7.2) * 2.2 + Math.sin(t * 13.7) * 1.4 + Math.cos(t * 3.1) * 1.2;
      fireLightRef.current.intensity = 22 + flicker + boost * 16;
    }

    if (emberRef.current) {
      const attr = emberRef.current.geometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < emberCount; i++) {
        const life = (t * (0.38 + boost * 0.45) + emberData.seed[i * 2 + 1]) % 1;
        attr.setXYZ(
          i,
          emberData.seed[i * 2] + Math.sin(t * 3 + i) * 0.14,
          0.35 + life * (1.25 + boost * 0.55),
          0.18 + Math.cos(t * 2.4 + i) * 0.12
        );
      }
      attr.needsUpdate = true;
    }

    // Swing clicked stockings naturally like damped pendulums
    STOCKINGS.forEach((s) => {
      const g = stockingRefs.current[s.id];
      if (!g) return;
      const e = swingEnergy.current[s.id] ?? 0;
      if (e > 0.005) {
        g.rotation.z = Math.sin(t * 9.5) * 0.36 * e;
        swingEnergy.current[s.id] = Math.max(0, e - dt * 0.55);
      } else {
        g.rotation.z = Math.sin(t * 1.1 + s.x * 2) * 0.025;
      }
    });
  });

  const handleStoke = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    stokeFireplace();
    audioManager.unlock();
    audioManager.playFireplaceStoke();
    showToast('Warm Hearth', 'Fresh sparks dance up the chimney flue.');
  };

  const handleStockingClick = (e: ThreeEvent<MouseEvent>, id: string, idx: number) => {
    if (!isInteractive) return;
    e.stopPropagation();
    swingStocking(id);
    audioManager.unlock();
    audioManager.playOrnamentPing(idx - 2);
  };

  return (
    <group position={[3.65, 0, -5.0]} name="hero-fireplace">
      {/* Stone Hearth Floor Apron */}
      <mesh position={[0, 0.08, 0.95]} receiveShadow castShadow>
        <boxGeometry args={[3.9, 0.16, 1.55]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.04} roughness={0.85} />
      </mesh>

      {/* Main Chimney Breast Stone Columns & Upper Flue */}
      <mesh position={[-1.45, 1.32, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 2.64, 1.18]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.05} roughness={0.88} />
      </mesh>
      <mesh position={[1.45, 1.32, 0.18]} castShadow receiveShadow>
        <boxGeometry args={[1.0, 2.64, 1.18]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.05} roughness={0.88} />
      </mesh>
      {/* Upper Chimney Breast going to ceiling */}
      <mesh position={[0, 4.95, 0.02]} castShadow receiveShadow>
        <boxGeometry args={[3.25, 4.75, 1.0]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.05} roughness={0.88} />
      </mesh>
      {/* Lintel over firebox */}
      <mesh position={[0, 2.28, 0.18]} castShadow>
        <boxGeometry args={[2.0, 0.72, 1.18]} />
        <meshStandardMaterial map={stone.map} bumpMap={stone.bumpMap} bumpScale={0.04} roughness={0.88} />
      </mesh>

      {/* Dark Brick Firebox Back Wall */}
      <mesh position={[0, 1.05, -0.25]}>
        <boxGeometry args={[2.1, 1.95, 0.25]} />
        <meshStandardMaterial map={brick.map} roughness={0.96} />
      </mesh>

      {/* Carved Dark Walnut Oak Mantle Shelf */}
      <mesh position={[0, 2.68, 0.34]} castShadow receiveShadow>
        <boxGeometry args={[4.25, 0.22, 1.48]} />
        <meshStandardMaterial color="#3c2114" roughness={0.62} />
      </mesh>
      <mesh position={[0, 2.52, 0.88]}>
        <boxGeometry args={[3.95, 0.14, 0.18]} />
        <meshStandardMaterial color="#2e180e" roughness={0.68} />
      </mesh>

      {/* Interactive Firebox: Logs, Glowing Embers & Animated Flames */}
      <group
        position={[0, 0.16, 0.12]}
        onClick={handleStoke}
        onPointerOver={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          setFireHover(true);
        }}
        onPointerOut={() => setFireHover(false)}
      >
        {/* Glowing coal bed */}
        <mesh position={[0, 0.08, 0]}>
          <boxGeometry args={[1.38, 0.12, 0.62]} />
          <meshStandardMaterial
            color="#4a1808"
            emissive="#ff5214"
            emissiveIntensity={2.0}
            roughness={0.9}
          />
        </mesh>
        {/* Iron grate bars */}
        {[-0.5, -0.2, 0.1, 0.4].map((bx, i) => (
          <mesh key={i} position={[bx, 0.22, 0.3]} rotation={[0.2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.32, 6]} />
            <meshStandardMaterial color="#18181a" roughness={0.5} metalness={0.8} />
          </mesh>
        ))}
        {/* Stacked firewood logs */}
        <mesh position={[-0.08, 0.26, 0.0]} rotation={[0, 0.22, Math.PI * 0.5]}>
          <cylinderGeometry args={[0.11, 0.12, 1.15, 10]} />
          <meshStandardMaterial color="#2b1b12" roughness={0.95} />
        </mesh>
        <mesh position={[0.12, 0.36, -0.06]} rotation={[0.1, -0.35, Math.PI * 0.5]}>
          <cylinderGeometry args={[0.095, 0.11, 1.0, 10]} />
          <meshStandardMaterial color="#23160f" roughness={0.95} />
        </mesh>

        {/* Animated GLSL Flames (layered translucent planes) */}
        <mesh position={[0, 0.88, 0.08]}>
          <planeGeometry args={[1.25, 1.35, 6, 8]} />
          <shaderMaterial
            ref={flameMat1}
            vertexShader={flameVertex}
            fragmentShader={flameFragment}
            uniforms={flameUniforms1}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>
        <mesh position={[0.08, 0.82, -0.02]} rotation={[0, 0.45, 0]}>
          <planeGeometry args={[1.05, 1.25, 6, 8]} />
          <shaderMaterial
            ref={flameMat2}
            vertexShader={flameVertex}
            fragmentShader={flameFragment}
            uniforms={flameUniforms2}
            transparent
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
          />
        </mesh>

        {/* Rising glowing embers */}
        <points ref={emberRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={emberCount}
              array={emberData.pos}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            map={sparkleTex}
            color="#ffba52"
            size={0.14}
            transparent
            opacity={0.9}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>

        {/* Dynamic flickering warm fireplace light */}
        <pointLight
          ref={fireLightRef}
          position={[0, 0.9, 1.1]}
          color="#ff9944"
          intensity={24}
          distance={16}
          decay={2}
        />
      </group>

      {/* Evergreen Garland draped across Mantle */}
      <mesh position={[0, 2.86, 0.84]} rotation={[0, 0, Math.PI * 0.5]}>
        <cylinderGeometry args={[0.14, 0.14, 3.85, 10]} />
        <meshStandardMaterial color="#194a33" roughness={0.88} />
      </mesh>
      {[-1.5, -0.75, 0, 0.75, 1.5].map((gx, i) => (
        <mesh key={i} position={[gx, 2.88, 0.99]}>
          <sphereGeometry args={[0.045, 8, 8]} />
          <meshBasicMaterial color="#ffe29a" toneMapped={false} />
        </mesh>
      ))}

      {/* Brass Candlesticks with flickering pillar candles */}
      {[-1.55, 1.55].map((cx, i) => (
        <group key={i} position={[cx, 2.79, 0.45]}>
          <mesh position={[0, 0.1, 0]}>
            <cylinderGeometry args={[0.05, 0.11, 0.2, 12]} />
            <meshStandardMaterial color="#dfb862" roughness={0.25} metalness={0.88} />
          </mesh>
          <mesh position={[0, 0.34, 0]}>
            <cylinderGeometry args={[0.055, 0.055, 0.32, 12]} />
            <meshStandardMaterial color="#f5ebd6" roughness={0.78} />
          </mesh>
          <mesh position={[0, 0.55, 0]}>
            <sphereGeometry args={[0.045, 8, 8]} />
            <meshBasicMaterial color="#ffd578" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Framed Winter Painting above Mantle */}
      <group position={[0, 4.18, 0.54]}>
        <mesh>
          <boxGeometry args={[2.12, 1.44, 0.08]} />
          <meshStandardMaterial color="#b68e46" roughness={0.34} metalness={0.72} />
        </mesh>
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[1.88, 1.2]} />
          <meshStandardMaterial map={painting} roughness={0.55} />
        </mesh>
      </group>

      {/* Festive Pine Wreath above the Painting */}
      <group position={[0, 5.65, 0.56]}>
        <mesh>
          <torusGeometry args={[0.52, 0.13, 10, 24]} />
          <meshStandardMaterial color="#1b5137" roughness={0.86} />
        </mesh>
        <mesh position={[0, -0.42, 0.1]}>
          <boxGeometry args={[0.26, 0.16, 0.08]} />
          <meshStandardMaterial color="#a61e2b" roughness={0.5} />
        </mesh>
        {[0, 1.2, 2.4, 3.6, 4.8].map((a, i) => (
          <mesh key={i} position={[Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.12]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color={i % 2 === 0 ? '#e5be69' : '#c02835'} roughness={0.3} metalness={0.55} />
          </mesh>
        ))}
      </group>

      {/* 5 Interactive Knitted Wool Christmas Stockings */}
      {STOCKINGS.map((st, idx) => (
        <group
          key={st.id}
          position={[st.x, 2.58, 0.96]}
          ref={(el) => {
            stockingRefs.current[st.id] = el;
          }}
          onClick={(e) => handleStockingClick(e, st.id, idx)}
          onPointerOver={(e) => {
            if (!isInteractive) return;
            e.stopPropagation();
            document.body.style.cursor = 'pointer';
          }}
          onPointerOut={() => {
            document.body.style.cursor = '';
          }}
        >
          {/* Fluffy white cuff */}
          <mesh position={[0, -0.06, 0]}>
            <boxGeometry args={[0.28, 0.14, 0.14]} />
            <meshStandardMaterial color="#f2eadc" roughness={0.94} />
          </mesh>
          {/* Knitted stocking leg */}
          <mesh position={[0, -0.34, 0]} castShadow>
            <boxGeometry args={[0.24, 0.46, 0.11]} />
            <meshStandardMaterial map={knitMaps[idx]} roughness={0.9} />
          </mesh>
          {/* Boot toe */}
          <mesh position={[0.1, -0.56, 0]} castShadow>
            <boxGeometry args={[0.38, 0.18, 0.11]} />
            <meshStandardMaterial map={knitMaps[idx]} roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
};
