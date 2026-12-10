"use client";
 

import { useEffect, useState } from "react";
import * as THREE from "three";

type Glyph = { ch: string; tex: THREE.CanvasTexture; w: number; x: number };

const PX = 600; // font size in canvas pixels
const CH = 640; // canvas height

/** The wordmark as one plane per letter, so each letter can be animated.
 *  Sized so the whole word is `width` units wide, centred on x = 0. */
export default function WordmarkLetters({
  text = "TRES",
  width = 15,
  color = "#f3f0e7",
  onReady,
}: {
  text?: string;
  width?: number;
  color?: string;
  onReady?: (meshes: THREE.Mesh[]) => void;
}) {
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [meshes] = useState<THREE.Mesh[]>([]);

  useEffect(() => {
    let alive = true;
    const build = () => {
      const family = getComputedStyle(document.body).fontFamily;
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      const setFont = (ctx: CanvasRenderingContext2D) => {
        (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "expanded";
        ctx.font = `900 ${PX}px ${family}`;
      };
      setFont(probe);
      const adv = [...text].map((ch) => probe.measureText(ch).width);
      const total = adv.reduce((a, b) => a + b, 0);
      let cursor = -total / 2;
      const out = [...text].map((ch, i) => {
        const c = document.createElement("canvas");
        c.width = Math.ceil(adv[i]) + 8;
        c.height = CH;
        const ctx = c.getContext("2d")!;
        setFont(ctx);
        ctx.fillStyle = color;
        ctx.textBaseline = "alphabetic";
        ctx.fillText(ch, 4, CH * 0.86);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = 8;
        const g = { ch, tex, w: c.width, x: cursor + adv[i] / 2 };
        cursor += adv[i];
        return g;
      });
      if (!alive) return;
      const scale = width / total;
      setGlyphs(out.map((g) => ({ ...g, w: g.w * scale, x: g.x * scale })));
    };
    build();
    document.fonts?.ready.then(build);
    return () => {
      alive = false;
    };
  }, [text, width, color]);

  // free the previous set of letter textures whenever they are rebuilt or unmounted
  useEffect(() => () => glyphs.forEach((g) => g.tex.dispose()), [glyphs]);

  useEffect(() => {
    if (glyphs.length && meshes.length >= glyphs.length) onReady?.(meshes.slice(0, glyphs.length));
  }, [glyphs, meshes, onReady]);

  return (
    <group>
      {glyphs.map((g, i) => {
        const h = (g.w / (g.tex.image as HTMLCanvasElement).width) * CH;
        return (
          <mesh
            key={`${g.ch}-${i}`}
            ref={(m) => {
              if (!m) return;
              meshes[i] = m;
              m.userData.baseX = g.x; // flat position; callers may bend the word around it
            }}
            position={[g.x, 0, 0]}
          >
            <planeGeometry args={[g.w, h]} />
            <meshBasicMaterial map={g.tex} transparent depthWrite={false} toneMapped={false} opacity={0} />
          </mesh>
        );
      })}
    </group>
  );
}
