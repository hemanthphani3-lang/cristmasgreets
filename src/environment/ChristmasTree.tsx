import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { useExperienceStore } from '../state/experienceStore';
import { audioManager } from '../audio/AudioManager';
import { getSparkleTexture } from '../utils/textures';

const ORNAMENT_COLORS = ['#b51f2d', '#e5be68', '#1f6448', '#294c82', '#efe7d6'];

/**
 * Grand 5.4m decorated Christmas tree with lush drooping bough tiers, spiraling
 * golden garland, twinkling fairy lights, interactive glass ornaments, candy canes,
 * and a sparkling 3D star topper.
 */
export const ChristmasTree: React.FC = () => {
  const state = useExperienceStore((s) => s.state);
  const treeLightMode = useExperienceStore((s) => s.treeLightMode);
  const starBurstCount = useExperienceStore((s) => s.starBurstCount);
  const cycleTreeLights = useExperienceStore((s) => s.cycleTreeLights);
  const triggerStarBurst = useExperienceStore((s) => s.triggerStarBurst);
  const showToast = useExperienceStore((s) => s.showToast);

  const isInteractive = state === 'INTERACTIVE_MODE';
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [starHover, setStarHover] = useState(false);

  const activeOrnamentRef = useRef<{ idx: number; pulse: number }>({ idx: -1, pulse: 0 });
  const ornamentRefs = useRef<Array<THREE.Mesh | null>>([]);
  const bulbMeshRef = useRef<THREE.InstancedMesh>(null);
  const boughInstRef = useRef<THREE.InstancedMesh>(null);
  const starGroupRef = useRef<THREE.Group>(null);
  const starBurstRef = useRef<THREE.Points>(null);
  const burstLifeRef = useRef(0);

  const sparkleTex = useMemo(() => getSparkleTexture(), []);

  useEffect(() => {
    if (starBurstCount > 0) burstLifeRef.current = 1.0;
  }, [starBurstCount]);

  // Organic layered drooping evergreen bough clusters via InstancedMesh
  const boughTransforms = useMemo(() => {
    const arr: Array<{ pos: THREE.Vector3; rot: THREE.Euler; scale: THREE.Vector3 }> = [];
    const tiers = 11;
    for (let t = 0; t < tiers; t++) {
      const f = t / (tiers - 1); // 0 bottom -> 1 top
      const y = 0.85 + f * 4.05;
      const radius = THREE.MathUtils.lerp(1.52, 0.22, Math.pow(f, 0.88));
      const count = Math.max(5, Math.round(THREE.MathUtils.lerp(16, 5, f)));
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2 + t * 0.55;
        const r = radius * (0.78 + ((i * 37) % 10) * 0.025);
        arr.push({
          pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
          rot: new THREE.Euler(0.35 + (1 - f) * 0.28, -a + Math.PI * 0.5, 0),
          scale: new THREE.Vector3(
            THREE.MathUtils.lerp(0.62, 0.24, f),
            THREE.MathUtils.lerp(0.95, 0.42, f),
            THREE.MathUtils.lerp(0.55, 0.22, f)
          ),
        });
      }
    }
    return arr;
  }, []);

  useEffect(() => {
    if (!boughInstRef.current) return;
    const dummy = new THREE.Object3D();
    boughTransforms.forEach((b, i) => {
      dummy.position.copy(b.pos);
      dummy.rotation.copy(b.rot);
      dummy.scale.copy(b.scale);
      dummy.updateMatrix();
      boughInstRef.current!.setMatrixAt(i, dummy.matrix);
    });
    boughInstRef.current.instanceMatrix.needsUpdate = true;
  }, [boughTransforms]);

  // Helical golden tinsel garland
  const garlandGeo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const turns = 6.2;
    const steps = 110;
    for (let i = 0; i <= steps; i++) {
      const f = i / steps;
      const angle = f * Math.PI * 2 * turns;
      const r = THREE.MathUtils.lerp(1.88, 0.26, Math.pow(f, 0.92)) + Math.sin(f * Math.PI * 22) * 0.04;
      const y = THREE.MathUtils.lerp(0.82, 4.82, f) - Math.abs(Math.sin(angle * 3)) * 0.09;
      pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, 140, 0.036, 7, false);
  }, []);

  // Fairy light bulb coordinates (InstancedMesh)
  const bulbData = useMemo(() => {
    const arr: Array<{ pos: THREE.Vector3; phase: number; color: THREE.Color }> = [];
    const count = 82;
    for (let i = 0; i < count; i++) {
      const f = i / count;
      const a = f * Math.PI * 2 * 8.4 + 0.5;
      const r = THREE.MathUtils.lerp(1.94, 0.28, Math.pow(f, 0.92)) + 0.02;
      const y = THREE.MathUtils.lerp(0.86, 4.86, f);
      arr.push({
        pos: new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
        phase: i * 0.73,
        color: new THREE.Color(i % 4 === 0 ? '#fff5cf' : i % 4 === 1 ? '#ffc966' : i % 4 === 2 ? '#ffe099' : '#ffad4d'),
      });
    }
    return arr;
  }, []);

  useEffect(() => {
    if (!bulbMeshRef.current) return;
    const dummy = new THREE.Object3D();
    bulbData.forEach((b, i) => {
      dummy.position.copy(b.pos);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      bulbMeshRef.current!.setMatrixAt(i, dummy.matrix);
      bulbMeshRef.current!.setColorAt(i, b.color);
    });
    bulbMeshRef.current.instanceMatrix.needsUpdate = true;
    if (bulbMeshRef.current.instanceColor) bulbMeshRef.current.instanceColor.needsUpdate = true;
  }, [bulbData]);

  // Interactive ornamental baubles
  const ornaments = useMemo(() => {
    const arr: Array<{ pos: [number, number, number]; color: string; r: number }> = [];
    const total = 44;
    for (let i = 0; i < total; i++) {
      const f = (i + 0.5) / total;
      const a = i * 2.399963; // golden angle spiral for lush even distribution
      const rad = THREE.MathUtils.lerp(1.88, 0.34, Math.pow(f, 0.88)) * 0.96;
      const y = THREE.MathUtils.lerp(0.95, 4.6, f);
      arr.push({
        pos: [Math.cos(a) * rad, y, Math.sin(a) * rad],
        color: ORNAMENT_COLORS[i % ORNAMENT_COLORS.length],
        r: THREE.MathUtils.lerp(0.115, 0.072, f),
      });
    }
    return arr;
  }, []);

  // Star burst particle cloud
  const burstCount = 72;
  const burstData = useMemo(() => {
    const pos = new Float32Array(burstCount * 3);
    const vel = new Float32Array(burstCount * 3);
    for (let i = 0; i < burstCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI;
      const spd = 1.4 + Math.random() * 2.4;
      vel[i * 3] = Math.sin(phi) * Math.cos(theta) * spd;
      vel[i * 3 + 1] = Math.cos(phi) * spd * 0.9 + 0.6;
      vel[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * spd;
    }
    return { pos, vel };
  }, []);

  // Sculpted 3D Bethlehem Star geometry
  const starGeo = useMemo(() => {
    const shape = new THREE.Shape();
    const spikes = 5;
    const outer = 0.42;
    const inner = 0.17;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI * 0.5;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();
    return new THREE.ExtrudeGeometry(shape, {
      depth: 0.1,
      bevelEnabled: true,
      bevelSize: 0.04,
      bevelThickness: 0.05,
      bevelSegments: 2,
    });
  }, []);

  // Update cursor when hovering interactive tree parts
  useEffect(() => {
    if (!isInteractive) return;
    document.body.style.cursor = hoveredIdx !== null || starHover ? 'pointer' : '';
    return () => {
      document.body.style.cursor = '';
    };
  }, [hoveredIdx, starHover, isInteractive]);

  const tempDummy = useMemo(() => new THREE.Object3D(), []);
  const tempColor = useMemo(() => new THREE.Color(), []);

  useFrame(({ clock }, delta) => {
    const t = clock.elapsedTime;
    const dt = Math.min(delta, 0.05);

    // Animate fairy bulbs cleanly via InstancedMesh
    if (bulbMeshRef.current) {
      for (let i = 0; i < bulbData.length; i++) {
        const b = bulbData[i];
        let pulse = 1.0;
        if (treeLightMode === 'classic') {
          pulse = 0.78 + Math.sin(t * 2.2 + b.phase) * 0.25;
        } else if (treeLightMode === 'starlight') {
          pulse = 0.45 + Math.pow(Math.sin(t * 3.8 + b.phase * 1.4) * 0.5 + 0.5, 2.0) * 1.2;
        } else {
          pulse = 1.15 + Math.sin(t * 1.4 + b.pos.y * 1.8) * 0.22;
        }
        tempDummy.position.copy(b.pos);
        tempDummy.scale.setScalar(0.85 + pulse * 0.35);
        tempDummy.updateMatrix();
        bulbMeshRef.current.setMatrixAt(i, tempDummy.matrix);

        if (treeLightMode === 'starlight') {
          tempColor.setHSL(0.11 + Math.sin(t + b.phase) * 0.05, 0.8, 0.65 + pulse * 0.18);
        } else if (treeLightMode === 'golden') {
          tempColor.set('#ffe29c').multiplyScalar(0.85 + pulse * 0.3);
        } else {
          tempColor.copy(b.color).multiplyScalar(0.7 + pulse * 0.45);
        }
        bulbMeshRef.current.setColorAt(i, tempColor);
      }
      bulbMeshRef.current.instanceMatrix.needsUpdate = true;
      if (bulbMeshRef.current.instanceColor) bulbMeshRef.current.instanceColor.needsUpdate = true;
    }

    // Active ornament glow bounce
    if (activeOrnamentRef.current.pulse > 0) {
      activeOrnamentRef.current.pulse = Math.max(0, activeOrnamentRef.current.pulse - dt * 1.3);
      const mesh = ornamentRefs.current[activeOrnamentRef.current.idx];
      if (mesh) {
        const p = activeOrnamentRef.current.pulse;
        mesh.scale.setScalar(1 + Math.sin(p * Math.PI * 3) * 0.28 * p);
        (mesh.material as THREE.MeshStandardMaterial).emissiveIntensity = p * 2.2;
      }
    }

    // Gently rotate & shimmer star topper
    if (starGroupRef.current) {
      starGroupRef.current.rotation.y = Math.sin(t * 0.7) * 0.25;
      const s = 1 + Math.sin(t * 2.8) * 0.04 + burstLifeRef.current * 0.3;
      starGroupRef.current.scale.setScalar(s);
    }

    // Animate golden burst fountain when Star is clicked
    if (starBurstRef.current) {
      if (burstLifeRef.current > 0.01) {
        burstLifeRef.current = Math.max(0, burstLifeRef.current - dt * 0.58);
        starBurstRef.current.visible = true;
        const progress = 1 - burstLifeRef.current;
        const attr = starBurstRef.current.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < burstCount; i++) {
          attr.setXYZ(
            i,
            burstData.vel[i * 3] * progress * 1.4,
            5.32 + burstData.vel[i * 3 + 1] * progress - progress * progress * 1.8,
            burstData.vel[i * 3 + 2] * progress * 1.4
          );
        }
        attr.needsUpdate = true;
        (starBurstRef.current.material as THREE.PointsMaterial).opacity = burstLifeRef.current;
      } else {
        starBurstRef.current.visible = false;
      }
    }
  });

  const handleOrnamentClick = (e: ThreeEvent<MouseEvent>, idx: number) => {
    if (!isInteractive) return;
    e.stopPropagation();
    activeOrnamentRef.current = { idx, pulse: 1.0 };
    audioManager.unlock();
    audioManager.playOrnamentPing((idx % 7) * 2 - 4);
  };

  const handleStarClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isInteractive) return;
    e.stopPropagation();
    triggerStarBurst();
    cycleTreeLights();
    audioManager.unlock();
    audioManager.playSparkleChime(0.95);
    const modeLabel =
      treeLightMode === 'classic'
        ? 'Starlight Shimmer'
        : treeLightMode === 'starlight'
          ? 'Golden Glow'
          : 'Warm Classic';
    showToast('Christmas Starlight', `The tree now glows in ${modeLabel} mode.`);
  };

  return (
    <group position={[-3.2, 0, -1.6]} name="hero-christmas-tree">
      {/* Quilted crimson-and-gold tree skirt */}
      <mesh position={[0, 0.02, 0]} receiveShadow>
        <cylinderGeometry args={[1.65, 1.92, 0.06, 36]} />
        <meshStandardMaterial color="#7b1924" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.055, 0]} rotation={[Math.PI * 0.5, 0, 0]}>
        <torusGeometry args={[1.76, 0.04, 8, 42]} />
        <meshStandardMaterial color="#e0be6f" roughness={0.42} metalness={0.55} />
      </mesh>

      {/* Solid tree trunk */}
      <mesh position={[0, 0.55, 0]} castShadow>
        <cylinderGeometry args={[0.24, 0.34, 1.15, 12]} />
        <meshStandardMaterial color="#452b1a" roughness={0.95} />
      </mesh>

      {/* Dense Evergreen Inner Cone Silhouette */}
      <mesh position={[0, 1.75, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.82, 2.2, 16]} />
        <meshStandardMaterial color="#123828" roughness={0.9} />
      </mesh>
      <mesh position={[0, 2.85, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.45, 2.1, 16]} />
        <meshStandardMaterial color="#164230" roughness={0.88} />
      </mesh>
      <mesh position={[0, 3.85, 0]} castShadow receiveShadow>
        <coneGeometry args={[1.05, 1.9, 14]} />
        <meshStandardMaterial color="#1b4d38" roughness={0.86} />
      </mesh>
      <mesh position={[0, 4.65, 0]} castShadow>
        <coneGeometry args={[0.62, 1.4, 12]} />
        <meshStandardMaterial color="#20573f" roughness={0.85} />
      </mesh>

      {/* Lush Drooping Pine Branch Clusters (InstancedMesh) */}
      <instancedMesh
        ref={boughInstRef}
        args={[undefined, undefined, boughTransforms.length]}
        castShadow
        receiveShadow
      >
        <coneGeometry args={[0.45, 1.1, 6]} />
        <meshStandardMaterial color="#1d5139" roughness={0.86} />
      </instancedMesh>

      {/* Golden Beaded Tinsel Garland */}
      <mesh geometry={garlandGeo}>
        <meshStandardMaterial
          color="#e7c36a"
          roughness={0.28}
          metalness={0.88}
          emissive="#8a5d14"
          emissiveIntensity={0.28}
        />
      </mesh>

      {/* Twinkling Fairy Light Bulbs (InstancedMesh) */}
      <instancedMesh ref={bulbMeshRef} args={[undefined, undefined, bulbData.length]}>
        <sphereGeometry args={[0.044, 8, 8]} />
        <meshBasicMaterial color="#ffffff" toneMapped={false} />
      </instancedMesh>

      {/* Interactive Glass & Velvet Ornaments */}
      {ornaments.map((o, idx) => (
        <mesh
          key={idx}
          ref={(el) => {
            ornamentRefs.current[idx] = el;
          }}
          position={o.pos}
          onClick={(e) => handleOrnamentClick(e, idx)}
          onPointerOver={(e) => {
            if (!isInteractive) return;
            e.stopPropagation();
            setHoveredIdx(idx);
          }}
          onPointerOut={() => setHoveredIdx((prev) => (prev === idx ? null : prev))}
        >
          <sphereGeometry args={[o.r, 14, 14]} />
          <meshStandardMaterial
            color={o.color}
            roughness={0.18}
            metalness={0.78}
            emissive={o.color}
            emissiveIntensity={hoveredIdx === idx && isInteractive ? 1.1 : 0.14}
          />
        </mesh>
      ))}

      {/* Sculpted Golden Bethlehem Star Topper */}
      <group
        ref={starGroupRef}
        position={[0, 5.26, 0]}
        onClick={handleStarClick}
        onPointerOver={(e) => {
          if (!isInteractive) return;
          e.stopPropagation();
          setStarHover(true);
        }}
        onPointerOut={() => setStarHover(false)}
      >
        <mesh geometry={starGeo} position={[0, 0, -0.05]}>
          <meshStandardMaterial
            color="#ffe599"
            emissive="#ffc442"
            emissiveIntensity={starHover ? 3.2 : 2.2}
            roughness={0.2}
            metalness={0.85}
          />
        </mesh>
        {/* Seamless radial soft glow sprite */}
        <sprite scale={starHover ? [2.1, 2.1, 1] : [1.55, 1.55, 1]}>
          <spriteMaterial
            map={sparkleTex}
            color="#ffd87a"
            transparent
            opacity={starHover ? 0.8 : 0.52}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </sprite>
        <pointLight color="#ffd675" intensity={7.5} distance={9} decay={2} />
      </group>

      {/* Star Click Golden Sparkle Fountain */}
      <points ref={starBurstRef} visible={false}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={burstCount}
            array={burstData.pos}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          map={sparkleTex}
          color="#ffe492"
          size={0.34}
          transparent
          opacity={1}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
        />
      </points>

      {/* Warm internal tree bounce light */}
      <pointLight position={[0.4, 2.5, 1.4]} color="#ffcb78" intensity={8} distance={9} decay={2} />
    </group>
  );
};
