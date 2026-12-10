"use client";
/* three.js objects (textures, planes, scratch vectors) are mutated per frame by design */
/* eslint-disable react-hooks/immutability */

import { useEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { MeshTransmissionMaterial } from "@react-three/drei";
import {
  MM,
  U,
  HOLES,
  INNER_R,
  glassGeometry,
  innerGeometry,
  limeGeometry,
  capShellGeometry,
  saltGrains,
} from "./geometry";
import { levelY } from "./liquid";

/** Mutable pose of the bottle. Sections tween these values with GSAP;
 *  the bottle eases towards them every frame, so nothing re-renders React. */
export type BottlePose = {
  explode: number; // 0 assembled … 1 fully exploded along the axis
  lidOpen: number; // 0 closed … 1 = 135°
  capOff: number; // 0 screwed on … 1 lifted off and set aside
  foilPeel: number; // 0 sealed … 1 peeled away
  spin: number; // extra rotation around the axis (rad)
  tilt: number; // rotation around z (rad), π = upside down
  saltFlow: number; // 0 … 1 salt falling from the holes
  fill: number; // 1 = 20 ml, 0 = drunk
  idle: number; // idle spin speed (rad/s)
  liquid: string;
  lime: string;
  salt: string;
};

export const defaultPose = (): BottlePose => ({
  explode: 0,
  lidOpen: 0,
  capOff: 0,
  foilPeel: 0,
  spin: 0,
  tilt: 0,
  saltFlow: 0,
  fill: 1,
  idle: 0,
  liquid: "#d1902a",
  lime: "#b9c95c",
  salt: "#fbfaf5",
});

type Props = {
  pose: React.RefObject<BottlePose>;
  quality?: "high" | "low";
  glass?: "pet" | "crystal";
  wordmark?: string;
};

const damp = THREE.MathUtils.damp;
const HALF = (MM.capTop * U) / 2;
const STREAM = 70;

function useLabelTexture(wordmark: string) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  useEffect(() => {
    const draw = () => {
      const c = tex.image as HTMLCanvasElement;
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const family = getComputedStyle(document.body).fontFamily;
      ctx.fillStyle = "#121813";
      ctx.fillRect(0, 0, c.width, c.height);
      ctx.fillStyle = "#e0a43c";
      ctx.fillRect(0, 18, c.width, 3);
      ctx.fillRect(0, c.height - 21, c.width, 3);
      ctx.textBaseline = "middle";
      // the band wraps around the bottle; the mark appears twice
      ctx.textAlign = "center";
      ctx.fillStyle = "#f3f0e7";
      (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "expanded";
      ctx.font = `900 150px ${family}`;
      for (const x of [c.width * 0.25, c.width * 0.75]) ctx.fillText(wordmark, x, c.height / 2 + 6);
      (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "condensed";
      ctx.font = `600 34px ${family}`;
      ctx.fillStyle = "rgba(243,240,231,0.62)";
      for (const x of [c.width * 0.5, c.width]) {
        ctx.textAlign = "right";
        ctx.fillText("20 ML · 38 % VOL", x - 40, c.height / 2 + 2);
      }
      for (const x of [0, c.width * 0.5]) {
        ctx.textAlign = "left";
        ctx.fillText("TEQUILA BLANCO", x + 40, c.height / 2 + 2);
      }
      tex.needsUpdate = true;
    };
    draw();
    document.fonts?.ready.then(draw);
  }, [tex, wordmark]);

  return tex;
}

export default function Bottle({ pose, quality = "high", glass = "pet", wordmark = "TRES" }: Props) {
  const geo = useMemo(
    () => ({
      glass: glassGeometry(quality === "high" ? 128 : 72),
      inner: innerGeometry(quality === "high" ? 72 : 48),
      lime: limeGeometry(),
      shell: capShellGeometry(),
      grains: saltGrains(quality === "high" ? 260 : 140),
    }),
    [quality],
  );
  const label = useLabelTexture(wordmark);
  // objects passed as props are not disposed by R3F; free them when the view unmounts
  useEffect(
    () => () => {
      geo.glass.dispose();
      geo.inner.dispose();
      geo.lime.dispose();
      geo.shell.dispose();
    },
    [geo],
  );
  useEffect(() => () => label.dispose(), [label]);
  const level = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), []);

  const root = useRef<THREE.Group>(null);
  const spinner = useRef<THREE.Group>(null);
  const cap = useRef<THREE.Group>(null);
  const shell = useRef<THREE.Group>(null);
  const lid = useRef<THREE.Group>(null);
  const salt = useRef<THREE.Group>(null);
  const divider = useRef<THREE.Mesh>(null);
  const limeRef = useRef<THREE.Mesh>(null);
  const foil = useRef<THREE.Group>(null);
  const foilFlap = useRef<THREE.Group>(null);
  const grainsRef = useRef<THREE.InstancedMesh>(null);
  const stream = useRef<THREE.InstancedMesh>(null);
  const liquidMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const limeMat = useRef<THREE.MeshPhysicalMaterial>(null);
  const saltMat = useRef<THREE.MeshStandardMaterial>(null);
  const streamMat = useRef<THREE.MeshStandardMaterial>(null);

  const cur = useRef(defaultPose());
  const idleAngle = useRef(0);
  const tmp = useMemo(
    () => ({
      col: new THREE.Color(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      top: new THREE.Vector3(),
      scale: new THREE.Vector3(),
      o: new THREE.Object3D(),
      t: 0,
    }),
    [],
  );

  useEffect(() => {
    const m = grainsRef.current;
    if (!m) return;
    const o = new THREE.Object3D();
    geo.grains.forEach((g, i) => {
      o.position.copy(g.p);
      o.rotation.copy(g.r);
      o.scale.setScalar(g.s);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [geo.grains]);

  useFrame((_, dtRaw) => {
    const dt = Math.min(dtRaw, 1 / 20);
    const p = pose.current;
    const c = cur.current;
    if (!p) return;
    const k = 6;
    c.explode = damp(c.explode, p.explode, k, dt);
    c.lidOpen = damp(c.lidOpen, p.lidOpen, k, dt);
    c.capOff = damp(c.capOff, p.capOff, k, dt);
    c.foilPeel = damp(c.foilPeel, p.foilPeel, k, dt);
    c.spin = damp(c.spin, p.spin, 5, dt);
    c.tilt = damp(c.tilt, p.tilt, 4, dt);
    c.saltFlow = damp(c.saltFlow, p.saltFlow, 3, dt);
    c.fill = damp(c.fill, p.fill, 2.5, dt);
    idleAngle.current += p.idle * dt;

    if (spinner.current) spinner.current.rotation.y = c.spin + idleAngle.current;
    if (root.current) root.current.rotation.z = c.tilt;

    const e = c.explode;
    if (cap.current) {
      cap.current.position.set(c.capOff * 1.6, e * 0.15 + c.capOff * 0.8, 0);
      cap.current.rotation.z = -c.capOff * 0.5;
    }
    if (shell.current) shell.current.position.y = e * 2.0;
    if (salt.current) salt.current.position.y = (MM.collarTop + 0.4) * U + e * 1.15;
    if (divider.current) divider.current.position.y = MM.mouth * U + 0.05 + e * 0.55;
    if (lid.current) {
      // the group origin is the hinge at the back edge of the cap
      lid.current.position.set(0, (MM.capTop - MM.lidH) * U + e * 3.0, -MM.capR * U);
      lid.current.rotation.x = -c.lidOpen * THREE.MathUtils.degToRad(135);
    }
    if (limeRef.current) limeRef.current.position.y = -e * 1.1;
    if (foil.current) foil.current.position.y = -e * 2.0;
    if (foilFlap.current) foilFlap.current.rotation.x = c.foilPeel * 2.6;

    // level liquid surface: lowest inner point + fill height for this tilt
    const sp = spinner.current;
    if (sp) {
      sp.updateWorldMatrix(true, false);
      const bottom = sp.localToWorld(tmp.a.set(0, MM.innerFloor * U, 0));
      const top = sp.localToWorld(tmp.b.set(0, MM.mouth * U, 0));
      const scale = sp.getWorldScale(tmp.scale).y;
      level.constant = levelY(bottom, top, INNER_R * U, scale, c.fill);
    }

    const blend = 1 - Math.exp(-4 * dt);
    liquidMat.current?.color.lerp(tmp.col.set(p.liquid), blend);
    limeMat.current?.color.lerp(tmp.col.set(p.lime), blend);
    saltMat.current?.color.lerp(tmp.col.set(p.salt), blend);
    streamMat.current?.color.lerp(tmp.col.set(p.salt), blend);

    // salt stream: grains fall from the cap top in the parent's space
    const s = stream.current;
    if (s && sp && s.parent) {
      tmp.t += dt;
      const topLocal = s.parent.worldToLocal(sp.localToWorld(tmp.top.set(0, MM.capTop * U, 0)));
      const o = tmp.o;
      for (let i = 0; i < STREAM; i++) {
        const life = (tmp.t * 0.9 + i / STREAM) % 1;
        const h = HOLES[i % 4];
        const fall = life * life * 3.2;
        o.position.set(topLocal.x + h[0] * 0.8 + Math.sin(i * 12.9) * 0.05, topLocal.y - fall, topLocal.z + h[1] * 0.8 + Math.cos(i * 7.3) * 0.05);
        o.rotation.set(i, life * 6, i * 0.5);
        o.scale.setScalar(c.saltFlow > 0.02 ? 0.035 * c.saltFlow * (1 - life * 0.3) : 0);
        o.updateMatrix();
        s.setMatrixAt(i, o.matrix);
      }
      s.instanceMatrix.needsUpdate = true;
    }
  });

  const capR = MM.capR * U;
  const lidH = MM.lidH * U;
  const crystal = glass === "crystal";

  return (
    <>
      <group ref={root}>
        <group position={[0, -HALF, 0]}>
          <group ref={spinner}>
            {/* container */}
            <mesh geometry={geo.glass} renderOrder={2}>
              {quality === "high" ? (
                <MeshTransmissionMaterial
                  transmission={1}
                  thickness={crystal ? 0.6 : 0.3}
                  roughness={crystal ? 0.0 : 0.04}
                  ior={crystal ? 1.52 : 1.57}
                  chromaticAberration={crystal ? 0.08 : 0.04}
                  anisotropicBlur={0.1}
                  distortion={0.04}
                  distortionScale={0.4}
                  samples={6}
                  resolution={1024}
                  backside
                  backsideThickness={crystal ? 0.4 : 0.2}
                  color="#ffffff"
                />
              ) : (
                // phones: no transmission pass (a full extra render per frame); a clear coat
                // with environment reflections reads as glass at a fraction of the cost
                <meshPhysicalMaterial
                  color="#ffffff"
                  transparent
                  opacity={crystal ? 0.14 : 0.09}
                  roughness={0.04}
                  metalness={0}
                  clearcoat={1}
                  clearcoatRoughness={0.03}
                  envMapIntensity={1.4}
                  depthWrite={false}
                />
              )}
            </mesh>

            {/* tequila: inner volume cut by the level plane */}
            <mesh geometry={geo.inner} renderOrder={1}>
              <meshPhysicalMaterial
                ref={liquidMat}
                color="#d1902a"
                roughness={0.12}
                clearcoat={1}
                clearcoatRoughness={0.08}
                emissive="#5b3406"
                emissiveIntensity={0.35}
                side={THREE.DoubleSide}
                clippingPlanes={[level]}
              />
            </mesh>

            {/* label band */}
            <mesh position={[0, ((MM.labelTop + MM.labelBottom) / 2) * U, 0]}>
              <cylinderGeometry
                args={[(MM.bodyR + 0.06) * U, (MM.bodyR + 0.06) * U, (MM.labelTop - MM.labelBottom) * U, 96, 1, true]}
              />
              <meshStandardMaterial map={label} roughness={0.55} metalness={0.05} />
            </mesh>

            {/* lime juice in the bottom chamber */}
            <mesh ref={limeRef} geometry={geo.lime} renderOrder={1}>
              <meshPhysicalMaterial
                ref={limeMat}
                color="#b9c95c"
                roughness={0.25}
                clearcoat={1}
                emissive="#2c3608"
                emissiveIntensity={0.15}
              />
            </mesh>

            {/* sealing foil with pull tab */}
            <group ref={foil}>
              <mesh position={[0, MM.sealRecess * U - 0.004, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[MM.sealOuter * U, 64]} />
                <meshStandardMaterial color="#c9cdd0" metalness={1} roughness={0.32} side={THREE.DoubleSide} />
              </mesh>
              {/* pull tab, 20 x 12 mm, folded inwards under the foil; hinge on its back edge */}
              <group ref={foilFlap} position={[0, MM.sealRecess * U - 0.008, -0.55]}>
                <mesh position={[0, 0, 0.6]} rotation={[Math.PI / 2, 0, 0]}>
                  <planeGeometry args={[20 * U * 0.8, 12 * U]} />
                  <meshStandardMaterial color="#d9a441" metalness={0.8} roughness={0.35} side={THREE.DoubleSide} />
                </mesh>
              </group>
            </group>

            {/* everything on the cap moves together when it comes off */}
            <group ref={cap}>
              <mesh ref={divider}>
                <cylinderGeometry args={[(MM.neckR - 0.6) * U, (MM.neckR - 1.2) * U, 0.12, 64]} />
                <meshStandardMaterial color="#ebe7dc" roughness={0.55} />
              </mesh>

              <group ref={salt}>
                <instancedMesh ref={grainsRef} args={[undefined, undefined, geo.grains.length]}>
                  <boxGeometry args={[1, 1, 1]} />
                  <meshStandardMaterial ref={saltMat} color="#fbfaf5" roughness={0.75} />
                </instancedMesh>
              </group>

              <group ref={shell}>
                <mesh position={[0, ((MM.mouth + MM.collarTop) / 2) * U, 0]}>
                  <cylinderGeometry args={[MM.collarR * U, MM.collarR * U, (MM.collarTop - MM.mouth) * U, 96]} />
                  <meshPhysicalMaterial color="#18201b" roughness={0.42} clearcoat={0.4} clearcoatRoughness={0.3} />
                </mesh>
                <mesh geometry={geo.shell}>
                  <meshPhysicalMaterial color="#1b241f" roughness={0.5} clearcoat={0.25} />
                </mesh>
                <mesh position={[0, (MM.capTop - MM.lidH) * U - 0.02, 0]}>
                  <cylinderGeometry args={[capR - 0.02, capR - 0.02, 0.04, 64]} />
                  <meshPhysicalMaterial color="#222c26" roughness={0.55} />
                </mesh>
                {HOLES.map(([x, z], i) => (
                  <mesh key={i} position={[x, (MM.capTop - MM.lidH) * U + 0.002, z]}>
                    <cylinderGeometry args={[0.09, 0.09, 0.01, 20]} />
                    <meshBasicMaterial color="#050706" />
                  </mesh>
                ))}
              </group>

              {/* hinged lid: hinge at the back edge, swings across the axis */}
              <group ref={lid} position={[0, (MM.capTop - MM.lidH) * U, -capR]}>
                <mesh position={[0, lidH / 2, capR]}>
                  <cylinderGeometry args={[capR, capR, lidH, 64]} />
                  <meshPhysicalMaterial color="#1d2721" roughness={0.38} clearcoat={0.5} clearcoatRoughness={0.25} />
                </mesh>
                <mesh position={[0, lidH + 0.001, capR]} rotation={[-Math.PI / 2, 0, 0]}>
                  <ringGeometry args={[capR * 0.55, capR * 0.58, 64]} />
                  <meshBasicMaterial color="#e0a43c" />
                </mesh>
                {HOLES.map(([x, z], i) => (
                  <mesh key={i} position={[x, -0.03, capR + z]}>
                    <cylinderGeometry args={[0.08, 0.08, 0.06, 16]} />
                    <meshStandardMaterial color="#1d2721" />
                  </mesh>
                ))}
              </group>
            </group>
          </group>
        </group>
      </group>

      <instancedMesh ref={stream} args={[undefined, undefined, STREAM]} frustumCulled={false}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial ref={streamMat} color="#fbfaf5" roughness={0.7} />
      </instancedMesh>
    </>
  );
}
