import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface ReindeerUnitProps {
  position: [number, number, number];
  phaseOffset: number;
  isRudolph?: boolean;
  gallopSpeedRef: React.MutableRefObject<number>;
  flightAmountRef: React.MutableRefObject<number>;
  sharedGeos: {
    body: THREE.BufferGeometry;
    chest: THREE.BufferGeometry;
    neck: THREE.BufferGeometry;
    head: THREE.BufferGeometry;
    muzzle: THREE.BufferGeometry;
    antlerLeft: THREE.BufferGeometry;
    antlerRight: THREE.BufferGeometry;
    upperLeg: THREE.BufferGeometry;
    lowerLeg: THREE.BufferGeometry;
    hoof: THREE.BufferGeometry;
  };
  sharedMats: {
    coat: THREE.MeshStandardMaterial;
    snout: THREE.MeshStandardMaterial;
    cream: THREE.MeshStandardMaterial;
    antler: THREE.MeshStandardMaterial;
    hoof: THREE.MeshStandardMaterial;
    harness: THREE.MeshStandardMaterial;
    brass: THREE.MeshStandardMaterial;
    noseDark: THREE.MeshStandardMaterial;
    noseRed: THREE.MeshStandardMaterial;
    eye: THREE.MeshStandardMaterial;
  };
}

const ReindeerUnit: React.FC<ReindeerUnitProps> = ({
  position,
  phaseOffset,
  isRudolph = false,
  gallopSpeedRef,
  flightAmountRef,
  sharedGeos,
  sharedMats,
}) => {
  const unitRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const neckRef = useRef<THREE.Group>(null);
  const flLeg = useRef<THREE.Group>(null);
  const frLeg = useRef<THREE.Group>(null);
  const blLeg = useRef<THREE.Group>(null);
  const brLeg = useRef<THREE.Group>(null);
  const flShin = useRef<THREE.Group>(null);
  const frShin = useRef<THREE.Group>(null);
  const blShin = useRef<THREE.Group>(null);
  const brShin = useRef<THREE.Group>(null);
  const tailRef = useRef<THREE.Mesh>(null);
  const clockRef = useRef(phaseOffset);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    clockRef.current += dt * gallopSpeedRef.current;
    const w = clockRef.current;
    const fly = flightAmountRef.current;

    if (unitRef.current && bodyRef.current) {
      // Natural gallop bob during flight, serene subtle breathing when landed
      unitRef.current.position.y =
        position[1] + Math.sin(w) * (0.19 * fly + 0.015 * (1 - fly));
      bodyRef.current.rotation.z =
        Math.cos(w) * 0.14 * fly + 0.03 * (1 - fly);
    }

    if (neckRef.current) {
      neckRef.current.rotation.z =
        -0.55 + Math.sin(w - 0.5) * 0.12 * fly + Math.sin(w * 0.7) * 0.04;
    }

    // 4-leg articulated gallop vs standing pose
    const swingFront = Math.sin(w) * 0.92 * fly;
    const swingBack = Math.sin(w + Math.PI * 0.92) * 0.88 * fly;

    if (flLeg.current && flShin.current) {
      flLeg.current.rotation.z = swingFront + 0.05;
      flShin.current.rotation.z = -Math.max(0, Math.cos(w) * 1.15) * fly;
    }
    if (frLeg.current && frShin.current) {
      const s = Math.sin(w + 0.25) * 0.92 * fly;
      frLeg.current.rotation.z = s - 0.05;
      frShin.current.rotation.z = -Math.max(0, Math.cos(w + 0.25) * 1.15) * fly;
    }
    if (blLeg.current && blShin.current) {
      blLeg.current.rotation.z = swingBack;
      blShin.current.rotation.z = Math.max(0, Math.cos(w + Math.PI * 0.92) * 0.95) * fly;
    }
    if (brLeg.current && brShin.current) {
      const s = Math.sin(w + Math.PI * 0.92 + 0.25) * 0.88 * fly;
      brLeg.current.rotation.z = s;
      brShin.current.rotation.z = Math.max(0, Math.cos(w + Math.PI * 0.92 + 0.25) * 0.95) * fly;
    }
    if (tailRef.current) {
      tailRef.current.rotation.z = 0.5 + Math.sin(w * 2) * 0.22;
    }
  });

  // Forward direction is +X
  return (
    <group ref={unitRef} position={position}>
      <group ref={bodyRef}>
        {/* Torso */}
        <mesh
          geometry={sharedGeos.body}
          material={sharedMats.coat}
          rotation={[0, 0, Math.PI * 0.5]}
          castShadow
        />
        {/* Fluffy cream underbelly/chest */}
        <mesh
          geometry={sharedGeos.chest}
          material={sharedMats.cream}
          position={[0.45, 0.06, 0]}
          scale={[0.8, 0.95, 0.82]}
        />
        {/* Red leather harness strap & brass sleigh bells */}
        <mesh
          position={[0.38, 0.04, 0]}
          rotation={[0, Math.PI * 0.5, 0]}
          material={sharedMats.harness}
        >
          <torusGeometry args={[0.255, 0.032, 8, 18]} />
        </mesh>
        <mesh
          position={[-0.08, 0.02, 0]}
          rotation={[0, Math.PI * 0.5, 0]}
          material={sharedMats.harness}
        >
          <torusGeometry args={[0.25, 0.026, 8, 18]} />
        </mesh>
        {/* Gleaming brass bells along chest collar */}
        <mesh position={[0.48, -0.18, 0]} material={sharedMats.brass}>
          <sphereGeometry args={[0.042, 10, 10]} />
        </mesh>
        <mesh position={[0.42, 0.02, 0.26]} material={sharedMats.brass}>
          <sphereGeometry args={[0.032, 8, 8]} />
        </mesh>
        <mesh position={[0.42, 0.02, -0.26]} material={sharedMats.brass}>
          <sphereGeometry args={[0.032, 8, 8]} />
        </mesh>

        {/* Short cream tail */}
        <mesh
          ref={tailRef}
          position={[-0.56, 0.14, 0]}
          rotation={[0, 0, 0.5]}
          material={sharedMats.cream}
        >
          <coneGeometry args={[0.07, 0.22, 8]} />
        </mesh>

        {/* Neck & Sculpted Head */}
        <group ref={neckRef} position={[0.48, 0.16, 0]} rotation={[0, 0, -0.55]}>
          <mesh
            geometry={sharedGeos.neck}
            material={sharedMats.coat}
            position={[0, 0.24, 0]}
            castShadow
          />
          <group position={[0.04, 0.52, 0]} rotation={[0, 0, 0.52]}>
            <mesh geometry={sharedGeos.head} material={sharedMats.coat} castShadow />
            <mesh
              geometry={sharedGeos.muzzle}
              material={sharedMats.snout}
              position={[0.18, -0.035, 0]}
              rotation={[0, 0, Math.PI * 0.5]}
            />
            {/* Nose — glowing ruby beacon on Rudolph! */}
            <mesh
              position={[0.29, -0.02, 0]}
              material={isRudolph ? sharedMats.noseRed : sharedMats.noseDark}
            >
              <sphereGeometry args={[isRudolph ? 0.06 : 0.044, 12, 12]} />
            </mesh>
            {isRudolph && (
              <>
                <mesh position={[0.3, -0.02, 0]}>
                  <sphereGeometry args={[0.16, 12, 12]} />
                  <meshBasicMaterial
                    color="#ff4830"
                    transparent
                    opacity={0.28}
                    blending={THREE.AdditiveBlending}
                    depthWrite={false}
                  />
                </mesh>
                <pointLight
                  position={[0.45, -0.02, 0]}
                  color="#ff4838"
                  intensity={2.6}
                  distance={5.5}
                  decay={2}
                />
              </>
            )}
            {/* Eyes */}
            <mesh position={[0.1, 0.07, 0.12]} material={sharedMats.eye}>
              <sphereGeometry args={[0.024, 8, 8]} />
            </mesh>
            <mesh position={[0.1, 0.07, -0.12]} material={sharedMats.eye}>
              <sphereGeometry args={[0.024, 8, 8]} />
            </mesh>
            {/* Alert Ears */}
            <mesh position={[-0.08, 0.14, 0.13]} rotation={[0.45, 0, 0.4]} material={sharedMats.coat}>
              <coneGeometry args={[0.048, 0.18, 8]} />
            </mesh>
            <mesh position={[-0.08, 0.14, -0.13]} rotation={[-0.45, 0, 0.4]} material={sharedMats.coat}>
              <coneGeometry args={[0.048, 0.18, 8]} />
            </mesh>
            {/* Branching Sculpted Antlers */}
            <mesh geometry={sharedGeos.antlerLeft} material={sharedMats.antler} position={[-0.02, 0.13, 0.08]} />
            <mesh geometry={sharedGeos.antlerRight} material={sharedMats.antler} position={[-0.02, 0.13, -0.08]} />
          </group>
        </group>

        {/* Front Left Leg */}
        <group ref={flLeg} position={[0.32, -0.14, 0.16]}>
          <mesh geometry={sharedGeos.upperLeg} material={sharedMats.coat} position={[0, -0.16, 0]} />
          <group ref={flShin} position={[0, -0.32, 0]}>
            <mesh geometry={sharedGeos.lowerLeg} material={sharedMats.coat} position={[0, -0.14, 0]} />
            <mesh geometry={sharedGeos.hoof} material={sharedMats.hoof} position={[0.02, -0.3, 0]} />
          </group>
        </group>

        {/* Front Right Leg */}
        <group ref={frLeg} position={[0.32, -0.14, -0.16]}>
          <mesh geometry={sharedGeos.upperLeg} material={sharedMats.coat} position={[0, -0.16, 0]} />
          <group ref={frShin} position={[0, -0.32, 0]}>
            <mesh geometry={sharedGeos.lowerLeg} material={sharedMats.coat} position={[0, -0.14, 0]} />
            <mesh geometry={sharedGeos.hoof} material={sharedMats.hoof} position={[0.02, -0.3, 0]} />
          </group>
        </group>

        {/* Back Left Leg */}
        <group ref={blLeg} position={[-0.36, -0.14, 0.16]}>
          <mesh geometry={sharedGeos.upperLeg} material={sharedMats.coat} position={[0, -0.16, 0]} />
          <group ref={blShin} position={[0, -0.32, 0]}>
            <mesh geometry={sharedGeos.lowerLeg} material={sharedMats.coat} position={[0, -0.14, 0]} />
            <mesh geometry={sharedGeos.hoof} material={sharedMats.hoof} position={[0.02, -0.3, 0]} />
          </group>
        </group>

        {/* Back Right Leg */}
        <group ref={brLeg} position={[-0.36, -0.14, -0.16]}>
          <mesh geometry={sharedGeos.upperLeg} material={sharedMats.coat} position={[0, -0.16, 0]} />
          <group ref={brShin} position={[0, -0.32, 0]}>
            <mesh geometry={sharedGeos.lowerLeg} material={sharedMats.coat} position={[0, -0.14, 0]} />
            <mesh geometry={sharedGeos.hoof} material={sharedMats.hoof} position={[0.02, -0.3, 0]} />
          </group>
        </group>
      </group>
    </group>
  );
};

function buildAntlerGeometry(side: 1 | -1): THREE.BufferGeometry {
  const stem = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(-0.08, 0.22, side * 0.12),
    new THREE.Vector3(-0.04, 0.44, side * 0.25),
    new THREE.Vector3(0.08, 0.58, side * 0.3),
  ]);
  const branch = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0.28, side * 0.16),
    new THREE.Vector3(0.14, 0.42, side * 0.18),
  ]);
  const g1 = new THREE.TubeGeometry(stem, 10, 0.02, 6, false);
  const g2 = new THREE.TubeGeometry(branch, 6, 0.015, 6, false);

  // Merge positions/normals manually so each antler is a single draw call
  const p1 = g1.attributes.position.array as Float32Array;
  const p2 = g2.attributes.position.array as Float32Array;
  const n1 = g1.attributes.normal.array as Float32Array;
  const n2 = g2.attributes.normal.array as Float32Array;
  const idx1 = Array.from(g1.index!.array);
  const idx2 = Array.from(g2.index!.array).map((i) => i + g1.attributes.position.count);

  const merged = new THREE.BufferGeometry();
  const pos = new Float32Array(p1.length + p2.length);
  pos.set(p1, 0);
  pos.set(p2, p1.length);
  const norm = new Float32Array(n1.length + n2.length);
  norm.set(n1, 0);
  norm.set(n2, n1.length);

  merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  merged.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  merged.setIndex([...idx1, ...idx2]);

  g1.dispose();
  g2.dispose();
  return merged;
}

export interface ReindeerTeamProps {
  gallopSpeedRef: React.MutableRefObject<number>;
  flightAmountRef: React.MutableRefObject<number>;
}

/** Team of 5 hero reindeer (2 pairs + Rudolph leading) with shared geometries and continuous harness reins */
export const ReindeerTeam: React.FC<ReindeerTeamProps> = ({
  gallopSpeedRef,
  flightAmountRef,
}) => {
  const sharedGeos = useMemo(
    () => ({
      body: new THREE.CapsuleGeometry(0.24, 0.62, 6, 12),
      chest: new THREE.SphereGeometry(0.24, 12, 10),
      neck: new THREE.CapsuleGeometry(0.11, 0.34, 6, 10),
      head: new THREE.SphereGeometry(0.16, 12, 10),
      muzzle: new THREE.CapsuleGeometry(0.072, 0.09, 6, 10),
      antlerLeft: buildAntlerGeometry(1),
      antlerRight: buildAntlerGeometry(-1),
      upperLeg: new THREE.CapsuleGeometry(0.058, 0.24, 4, 8),
      lowerLeg: new THREE.CapsuleGeometry(0.04, 0.22, 4, 8),
      hoof: new THREE.CylinderGeometry(0.042, 0.055, 0.06, 8),
    }),
    []
  );

  const sharedMats = useMemo(
    () => ({
      coat: new THREE.MeshStandardMaterial({ color: '#7a5034', roughness: 0.85, metalness: 0.02 }),
      snout: new THREE.MeshStandardMaterial({ color: '#9c7150', roughness: 0.82, metalness: 0.0 }),
      cream: new THREE.MeshStandardMaterial({ color: '#e8d7be', roughness: 0.9, metalness: 0 }),
      antler: new THREE.MeshStandardMaterial({ color: '#c4ad8d', roughness: 0.78, metalness: 0.05 }),
      hoof: new THREE.MeshStandardMaterial({ color: '#1b1614', roughness: 0.45, metalness: 0.1 }),
      harness: new THREE.MeshStandardMaterial({ color: '#8f1924', roughness: 0.55, metalness: 0.1 }),
      brass: new THREE.MeshStandardMaterial({ color: '#ebca73', roughness: 0.22, metalness: 0.9 }),
      noseDark: new THREE.MeshStandardMaterial({ color: '#241816', roughness: 0.35, metalness: 0.08 }),
      noseRed: new THREE.MeshStandardMaterial({
        color: '#ff3428',
        emissive: '#ff2b1c',
        emissiveIntensity: 3.4,
        roughness: 0.2,
      }),
      eye: new THREE.MeshStandardMaterial({ color: '#110d0c', roughness: 0.15 }),
    }),
    []
  );

  // Team coordinates relative to sleigh origin (sleigh nose around x = +1.35)
  const units = useMemo(
    () => [
      { pos: [2.35, 0.76, -0.58] as [number, number, number], phase: 0.0 },
      { pos: [2.35, 0.76, 0.58] as [number, number, number], phase: 0.8 },
      { pos: [3.95, 0.84, -0.58] as [number, number, number], phase: 1.7 },
      { pos: [3.95, 0.84, 0.58] as [number, number, number], phase: 2.5 },
      { pos: [5.45, 0.92, 0.0] as [number, number, number], phase: 3.3, isRudolph: true },
    ],
    []
  );

  // Curved leather reins connecting sleigh front dash to each reindeer harness
  const reinGeos = useMemo(() => {
    const left = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.1, 1.05, 0.48),
      new THREE.Vector3(1.9, 0.76, 0.58),
      new THREE.Vector3(3.2, 0.82, 0.58),
      new THREE.Vector3(4.75, 0.9, 0.34),
      new THREE.Vector3(5.65, 1.0, 0.06),
    ]);
    const right = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.1, 1.05, -0.48),
      new THREE.Vector3(1.9, 0.76, -0.58),
      new THREE.Vector3(3.2, 0.82, -0.58),
      new THREE.Vector3(4.75, 0.9, -0.34),
      new THREE.Vector3(5.65, 1.0, -0.06),
    ]);
    return {
      left: new THREE.TubeGeometry(left, 24, 0.02, 6, false),
      right: new THREE.TubeGeometry(right, 24, 0.02, 6, false),
    };
  }, []);

  return (
    <group name="reindeer-team">
      {units.map((u, idx) => (
        <ReindeerUnit
          key={idx}
          position={u.pos}
          phaseOffset={u.phase}
          isRudolph={u.isRudolph}
          gallopSpeedRef={gallopSpeedRef}
          flightAmountRef={flightAmountRef}
          sharedGeos={sharedGeos}
          sharedMats={sharedMats}
        />
      ))}
      <mesh geometry={reinGeos.left} material={sharedMats.brass} />
      <mesh geometry={reinGeos.right} material={sharedMats.brass} />
    </group>
  );
};
