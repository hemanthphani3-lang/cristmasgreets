import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import type { QualityTier } from '../types/experience';

interface SnowSystemProps {
  intensityRef: React.MutableRefObject<number>;
  qualityTier: QualityTier;
  /** Optional bounding volume for window/exterior local snow */
  bounds?: [number, number, number];
  center?: [number, number, number];
  baseCount?: number;
}

const snowVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform vec3 uBounds;
  uniform float uPixelRatio;

  attribute float aScale;
  attribute float aSpeed;
  attribute float aDrift;

  varying float vAlpha;

  void main() {
    vec3 pos = position;
    float fallSpeed = (1.1 + aSpeed * 1.6) * (0.65 + uIntensity * 2.1);
    float windX = (0.35 + uIntensity * 8.4) * (0.75 + aDrift * 0.5);
    float windZ = (0.15 + uIntensity * 2.6) * sin(aDrift * 6.2831);

    pos.y = mod(pos.y - uTime * fallSpeed, uBounds.y) - uBounds.y * 0.5;
    pos.x = mod(pos.x + uTime * windX + sin(uTime * 0.8 + aDrift * 12.0) * (0.6 + uIntensity * 1.2), uBounds.x) - uBounds.x * 0.5;
    pos.z = mod(pos.z + uTime * windZ + cos(uTime * 0.7 + aDrift * 9.0) * 0.5, uBounds.z) - uBounds.z * 0.5;

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = clamp((aScale * (145.0 + uIntensity * 45.0) * uPixelRatio) / dist, 1.2, 26.0);

    // Smooth edge fade near camera & far bounds
    float nearFade = smoothstep(1.2, 5.0, dist);
    float farFade = 1.0 - smoothstep(uBounds.z * 0.35, uBounds.z * 0.65, dist);
    vAlpha = clamp((0.35 + aScale * 0.55) * nearFade * farFade * (0.65 + uIntensity * 0.35), 0.0, 0.92);
  }
`;

const snowFragmentShader = /* glsl */ `
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - vec2(0.5));
    if (d > 0.5) discard;
    float soft = smoothstep(0.5, 0.05, d);
    gl_FragColor = vec4(0.94, 0.97, 1.0, soft * vAlpha);
  }
`;

/**
 * GPU-driven multi-layer falling snow & wind-blizzard particle system.
 * Single draw call per volume with smooth vertex-shader wraparound.
 */
export const SnowSystem: React.FC<SnowSystemProps> = ({
  intensityRef,
  qualityTier,
  bounds = [90, 42, 90],
  center = [0, 14, 0],
  baseCount = 2600,
}) => {
  const matRef = useRef<THREE.ShaderMaterial>(null);

  const count = useMemo(() => {
    if (qualityTier === 'mobile') return Math.floor(baseCount * 0.38);
    if (qualityTier === 'balanced') return Math.floor(baseCount * 0.68);
    return baseCount;
  }, [baseCount, qualityTier]);

  const { geometry, uniforms } = useMemo(() => {
    const positions = new Float32Array(count * 3);
    const scales = new Float32Array(count);
    const speeds = new Float32Array(count);
    const drifts = new Float32Array(count);

    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * bounds[0];
      positions[i * 3 + 1] = (Math.random() - 0.5) * bounds[1];
      positions[i * 3 + 2] = (Math.random() - 0.5) * bounds[2];

      // Mix distant fine mist flakes with larger foreground bokeh flakes
      const tier = Math.random();
      scales[i] = tier > 0.9 ? 1.55 + Math.random() * 1.1 : tier > 0.45 ? 0.8 + Math.random() * 0.55 : 0.35 + Math.random() * 0.35;
      speeds[i] = 0.4 + Math.random() * 1.1;
      drifts[i] = Math.random();
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aSpeed', new THREE.BufferAttribute(speeds, 1));
    geo.setAttribute('aDrift', new THREE.BufferAttribute(drifts, 1));

    const uniforms = {
      uTime: { value: 0 },
      uIntensity: { value: 0.25 },
      uBounds: { value: new THREE.Vector3(bounds[0], bounds[1], bounds[2]) },
      uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 2) },
    };

    return { geometry: geo, uniforms };
  }, [count, bounds[0], bounds[1], bounds[2]]);

  const timeAccum = useRef(0);

  useFrame((_, delta) => {
    const mat = matRef.current;
    if (!mat) return;
    timeAccum.current += Math.min(delta, 0.05);
    mat.uniforms.uTime.value = timeAccum.current;
    mat.uniforms.uIntensity.value = THREE.MathUtils.lerp(
      mat.uniforms.uIntensity.value,
      intensityRef.current,
      0.08
    );
  });

  return (
    <points position={center} geometry={geometry} frustumCulled={false}>
      <shaderMaterial
        ref={matRef}
        vertexShader={snowVertexShader}
        fragmentShader={snowFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.NormalBlending}
      />
    </points>
  );
};
