"use client";
 

import { useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { Environment, Lightformer, ContactShadows } from "@react-three/drei";

type Former = { color: string; intensity: number };
const FORMERS: (Former & { position: [number, number, number]; rotationY?: number; rotationX?: number; scale: [number, number, number] | number; form: "rect" | "circle" })[] = [
  // long vertical softboxes left and right: the classic glass streaks
  { form: "rect", color: "#ffffff", intensity: 4, position: [-4, 0, 2], rotationY: Math.PI / 2.4, scale: [1.2, 12, 1] },
  { form: "rect", color: "#ffffff", intensity: 3, position: [4, 0, 1.5], rotationY: -Math.PI / 2.4, scale: [0.8, 12, 1] },
  // top light
  { form: "circle", color: "#ffffff", intensity: 2, position: [0, 7, 0], rotationX: Math.PI / 2, scale: 4 },
];

/** Studio light built from light strips only, so no HDR file is fetched.
 *  `tint` colours the rim strip. With `dimmer` (0…1) the light comes on and a
 *  bright strip sweeps across the glass; `live` keeps the environment
 *  re-rendering while that happens. */
export default function Studio({
  tint = "#ffd9a0",
  shadow = true,
  floor = -3.6,
  dimmer,
  live = false,
}: {
  tint?: string;
  shadow?: boolean;
  floor?: number;
  dimmer?: React.RefObject<number>;
  live?: boolean;
}) {
  const formers = useRef<(THREE.Mesh | null)[]>([]);
  const rim = useRef<THREE.Mesh>(null);
  const sweep = useRef<THREE.Mesh>(null);
  const amb = useRef<THREE.AmbientLight>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const back = useRef<THREE.DirectionalLight>(null);

  useFrame(() => {
    if (!dimmer) return;
    const v = THREE.MathUtils.clamp(dimmer.current ?? 1, 0, 1);
    // the environment is only re-captured while `live`; otherwise keep it fully lit
    const envV = live ? v : 1;
    FORMERS.forEach((f, i) => {
      const m = formers.current[i]?.material as THREE.MeshBasicMaterial | undefined;
      m?.color.set(f.color).multiplyScalar(f.intensity * envV);
    });
    (rim.current?.material as THREE.MeshBasicMaterial | undefined)?.color.set(tint).multiplyScalar(2.5 * envV);
    if (sweep.current) {
      sweep.current.position.x = THREE.MathUtils.lerp(-9, 9, v);
      // brightest mid-sweep, gone when the light is fully on
      (sweep.current.material as THREE.MeshBasicMaterial).color.setScalar(8 * Math.sin(Math.PI * v));
    }
    if (amb.current) amb.current.intensity = 0.25 * v;
    if (key.current) key.current.intensity = 1.6 * v;
    if (back.current) back.current.intensity = 0.8 * v;
  });

  return (
    <>
      <ambientLight ref={amb} intensity={0.25} />
      <directionalLight ref={key} position={[3, 6, 4]} intensity={1.6} />
      <directionalLight ref={back} position={[-4, 2, -3]} intensity={0.8} color={tint} />
      <Environment resolution={256} frames={live ? Infinity : 1}>
        <color attach="background" args={["#050806"]} />
        {FORMERS.map((f, i) => (
          <Lightformer
            key={i}
            ref={(m: THREE.Mesh | null) => {
              formers.current[i] = m;
            }}
            form={f.form}
            color={f.color}
            intensity={f.intensity}
            position={f.position}
            rotation-y={f.rotationY ?? 0}
            rotation-x={f.rotationX ?? 0}
            scale={f.scale}
          />
        ))}
        {/* coloured rim from behind */}
        <Lightformer ref={rim} form="rect" intensity={2.5} color={tint} position={[0, 1, -6]} scale={[10, 3, 1]} />
        {dimmer && <Lightformer ref={sweep} form="rect" intensity={0} position={[-9, 0, 3]} scale={[1.4, 14, 1]} />}
      </Environment>
      {shadow && (
        // rendered once: the bottle only turns on its axis, so its shadow does not change
        <ContactShadows frames={1} position={[0, floor, 0]} opacity={0.55} scale={8} blur={2.6} far={4} resolution={512} color="#000000" />
      )}
    </>
  );
}
