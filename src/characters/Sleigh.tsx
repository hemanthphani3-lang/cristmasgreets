import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { ReindeerTeam } from './Reindeer';
import { Santa } from './Santa';
import type { SantaPoseMode } from '../animations/cinematicTimeline';
import { getSparkleTexture } from '../utils/textures';

export interface SleighRigProps {
  visibleRef: React.MutableRefObject<boolean>;
  sleighPosRef: React.MutableRefObject<THREE.Vector3>;
  sleighRotRef: React.MutableRefObject<THREE.Euler>;
  gallopSpeedRef: React.MutableRefObject<number>;
  flightAmountRef: React.MutableRefObject<number>;
  trailIntensityRef: React.MutableRefObject<number>;
  sackInSleighRef: React.MutableRefObject<boolean>;
  santaPhaseRef: React.MutableRefObject<number>;
  santaCarriesSackRef: React.MutableRefObject<boolean>;
  santaOpacityRef: React.MutableRefObject<number>;
  santaModeRef: React.MutableRefObject<SantaPoseMode>;
  santaPosRef: React.MutableRefObject<THREE.Vector3>;
  santaRotYRef: React.MutableRefObject<number>;
  activeZoneRef: React.MutableRefObject<'exterior' | 'flue' | 'interior'>;
}

/**
 * Ornate sculpted flying sleigh with curved brass runners, tufted velvet seat,
 * glowing carriage lanterns, cargo gifts, stardust trail, reindeer team, and seated Santa.
 */
export const SleighRig: React.FC<SleighRigProps> = ({
  visibleRef,
  sleighPosRef,
  sleighRotRef,
  gallopSpeedRef,
  flightAmountRef,
  trailIntensityRef,
  sackInSleighRef,
  santaPhaseRef,
  santaCarriesSackRef,
  santaOpacityRef,
  santaModeRef,
  santaPosRef,
  santaRotYRef,
  activeZoneRef,
}) => {
  const rigRef = useRef<THREE.Group>(null);
  const cargoSackRef = useRef<THREE.Group>(null);
  const trailRef = useRef<THREE.Points>(null);

  const sparkleTex = useMemo(() => getSparkleTexture(), []);

  const { sideGeo, runnerGeo, sideMat, brassMat, velvetMat, woodMat, lanternGlowMat, sackMat } =
    useMemo(() => {
      // Sculpted S-curve Victorian sleigh side wall
      const shape = new THREE.Shape();
      shape.moveTo(-1.35, 0.36);
      shape.bezierCurveTo(-1.62, 0.95, -1.52, 1.52, -1.05, 1.48);
      shape.bezierCurveTo(-0.78, 1.42, -0.58, 0.95, -0.25, 0.92);
      shape.lineTo(0.45, 0.92);
      shape.bezierCurveTo(0.88, 0.95, 1.06, 1.38, 1.32, 1.24);
      shape.bezierCurveTo(1.52, 1.08, 1.34, 0.56, 1.0, 0.34);
      shape.closePath();

      const sideGeo = new THREE.ExtrudeGeometry(shape, {
        depth: 0.1,
        bevelEnabled: true,
        bevelThickness: 0.03,
        bevelSize: 0.03,
        bevelSegments: 3,
      });

      const runnerCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.55, 0.08, 0),
        new THREE.Vector3(-0.75, 0.04, 0),
        new THREE.Vector3(0.45, 0.04, 0),
        new THREE.Vector3(1.25, 0.1, 0),
        new THREE.Vector3(1.62, 0.44, 0),
        new THREE.Vector3(1.48, 0.72, 0),
        new THREE.Vector3(1.26, 0.64, 0),
      ]);
      const runnerGeo = new THREE.TubeGeometry(runnerCurve, 30, 0.048, 8, false);

      return {
        sideGeo,
        runnerGeo,
        sideMat: new THREE.MeshStandardMaterial({
          color: '#7c1420',
          roughness: 0.32,
          metalness: 0.18,
        }),
        brassMat: new THREE.MeshStandardMaterial({
          color: '#e5c166',
          roughness: 0.22,
          metalness: 0.9,
        }),
        velvetMat: new THREE.MeshStandardMaterial({
          color: '#e5d4b7',
          roughness: 0.85,
          metalness: 0.0,
        }),
        woodMat: new THREE.MeshStandardMaterial({
          color: '#3f2214',
          roughness: 0.6,
          metalness: 0.05,
        }),
        lanternGlowMat: new THREE.MeshStandardMaterial({
          color: '#ffe5a3',
          emissive: '#ffbc54',
          emissiveIntensity: 3.0,
          roughness: 0.15,
        }),
        sackMat: new THREE.MeshStandardMaterial({
          color: '#8f6942',
          roughness: 0.92,
          metalness: 0.0,
        }),
      };
    }, []);

  // Magical trailing golden stardust particles behind runners
  const trailCount = 96;
  const trailData = useMemo(() => {
    const pos = new Float32Array(trailCount * 3);
    const seed = new Float32Array(trailCount * 3);
    for (let i = 0; i < trailCount; i++) {
      pos[i * 3] = -1.5 - Math.random() * 6;
      pos[i * 3 + 1] = Math.random() * 1.2;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 1.4;
      seed[i * 3] = Math.random();
      seed[i * 3 + 1] = Math.random() * Math.PI * 2;
      seed[i * 3 + 2] = 0.6 + Math.random() * 1.4;
    }
    return { pos, seed };
  }, []);

  useFrame(({ clock }) => {
    const rig = rigRef.current;
    if (!rig) return;
    rig.visible = visibleRef.current;
    if (!visibleRef.current) return;

    rig.position.copy(sleighPosRef.current);
    rig.rotation.copy(sleighRotRef.current);

    if (cargoSackRef.current) {
      cargoSackRef.current.visible = sackInSleighRef.current;
    }

    const trail = trailRef.current;
    if (trail) {
      const intensity = trailIntensityRef.current;
      trail.visible = intensity > 0.02;
      if (trail.visible) {
        const attr = trail.geometry.attributes.position as THREE.BufferAttribute;
        const t = clock.elapsedTime;
        for (let i = 0; i < trailCount; i++) {
          const life = (t * 0.9 + trailData.seed[i * 3]) % 1;
          const phase = trailData.seed[i * 3 + 1];
          const side = i % 2 === 0 ? 0.62 : -0.62;
          attr.setXYZ(
            i,
            -1.4 - life * 7.8,
            0.12 + Math.sin(life * 6 + phase) * 0.45 + life * 0.6,
            side + Math.cos(life * 5 + phase) * 0.45
          );
        }
        attr.needsUpdate = true;
        (trail.material as THREE.PointsMaterial).opacity = intensity * 0.85;
      }
    }
  });

  return (
    <group ref={rigRef} name="santa-sleigh-rig">
      {/* Ornate Sleigh Body */}
      <group>
        {/* Left & Right Sculpted Side Walls */}
        <mesh geometry={sideGeo} material={sideMat} position={[0, 0, 0.56]} castShadow />
        <mesh geometry={sideGeo} material={sideMat} position={[0, 0, -0.66]} castShadow />
        {/* Brass trim rail caps */}
        <mesh position={[-0.08, 0.94, 0.61]} material={brassMat}>
          <boxGeometry args={[1.45, 0.055, 0.14]} />
        </mesh>
        <mesh position={[-0.08, 0.94, -0.61]} material={brassMat}>
          <boxGeometry args={[1.45, 0.055, 0.14]} />
        </mesh>

        {/* Wooden floor & curved front dashboard */}
        <mesh position={[0.02, 0.36, 0]} material={woodMat} castShadow>
          <boxGeometry args={[2.35, 0.12, 1.24]} />
        </mesh>
        <mesh position={[1.15, 0.84, 0]} rotation={[0, 0, -0.25]} material={sideMat} castShadow>
          <boxGeometry args={[0.12, 0.82, 1.24]} />
        </mesh>
        <mesh position={[-1.24, 0.96, 0]} rotation={[0, 0, 0.3]} material={sideMat} castShadow>
          <boxGeometry args={[0.12, 0.95, 1.22]} />
        </mesh>

        {/* Plush Velvet Bench Seat */}
        <mesh position={[-0.38, 0.56, 0]} material={velvetMat}>
          <boxGeometry args={[0.62, 0.22, 1.12]} />
        </mesh>
        <mesh position={[-0.72, 0.86, 0]} rotation={[0, 0, 0.22]} material={velvetMat}>
          <boxGeometry args={[0.18, 0.56, 1.1]} />
        </mesh>

        {/* Brass Runners & Support Struts */}
        <mesh geometry={runnerGeo} material={brassMat} position={[0, 0, 0.62]} castShadow />
        <mesh geometry={runnerGeo} material={brassMat} position={[0, 0, -0.62]} castShadow />
        {[-0.85, 0.0, 0.78].map((x, idx) => (
          <React.Fragment key={idx}>
            <mesh position={[x, 0.22, 0.62]} material={brassMat}>
              <cylinderGeometry args={[0.032, 0.032, 0.34, 8]} />
            </mesh>
            <mesh position={[x, 0.22, -0.62]} material={brassMat}>
              <cylinderGeometry args={[0.032, 0.032, 0.34, 8]} />
            </mesh>
          </React.Fragment>
        ))}

        {/* Twin Glowing Carriage Lanterns */}
        {[0.52, -0.52].map((z, idx) => (
          <group key={idx} position={[1.18, 1.32, z]}>
            <mesh material={brassMat} position={[0, -0.1, 0]}>
              <cylinderGeometry args={[0.025, 0.045, 0.16, 8]} />
            </mesh>
            <mesh material={lanternGlowMat}>
              <sphereGeometry args={[0.095, 12, 12]} />
            </mesh>
            <mesh material={brassMat} position={[0, 0.11, 0]}>
              <coneGeometry args={[0.1, 0.08, 8]} />
            </mesh>
          </group>
        ))}
        {/* Soft golden lantern light illuminating reindeer ahead */}
        <pointLight
          position={[1.55, 1.4, 0]}
          color="#ffca6d"
          intensity={5.5}
          distance={12}
          decay={2}
        />

        {/* Overflowing Rear Cargo Bay Gifts */}
        <mesh position={[-0.95, 0.85, 0.24]} rotation={[0.1, 0.4, 0.1]}>
          <boxGeometry args={[0.38, 0.38, 0.38]} />
          <meshStandardMaterial color="#1f533c" roughness={0.55} />
        </mesh>
        <mesh position={[-0.96, 0.88, -0.26]} rotation={[0.15, -0.25, 0.08]}>
          <boxGeometry args={[0.42, 0.34, 0.36]} />
          <meshStandardMaterial color="#e0be6f" roughness={0.45} metalness={0.25} />
        </mesh>

        {/* Bulging Gift Sack resting in sleigh until Santa grabs it on the rooftop */}
        <group ref={cargoSackRef} position={[-0.86, 1.15, 0]} rotation={[0, 0, 0.2]}>
          <mesh castShadow material={sackMat} scale={[1.05, 1.15, 1.1]}>
            <sphereGeometry args={[0.44, 16, 14]} />
          </mesh>
          <mesh position={[0, 0.48, 0]} material={brassMat}>
            <torusGeometry args={[0.14, 0.032, 8, 16]} />
          </mesh>
          <mesh position={[0, 0.6, 0]} material={sackMat}>
            <coneGeometry args={[0.22, 0.28, 12]} />
          </mesh>
        </group>

        {/* Magical Stardust Runner Trail */}
        <points ref={trailRef}>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={trailCount}
              array={trailData.pos}
              itemSize={3}
            />
          </bufferGeometry>
          <pointsMaterial
            map={sparkleTex}
            color="#ffe18d"
            size={0.55}
            transparent
            opacity={0.85}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
          />
        </points>
      </group>

      {/* Seated Santa riding inside the sleigh */}
      <Santa
        mode="seated"
        phaseRef={santaPhaseRef}
        carriesSackRef={santaCarriesSackRef}
        opacityRef={santaOpacityRef}
        modeRef={santaModeRef}
        posRef={santaPosRef}
        rotYRef={santaRotYRef}
        zone="exterior"
        activeZoneRef={activeZoneRef}
        seatedInSleigh
      />

      {/* Articulated Flying Reindeer Team */}
      <ReindeerTeam
        gallopSpeedRef={gallopSpeedRef}
        flightAmountRef={flightAmountRef}
      />
    </group>
  );
};
