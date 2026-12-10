"use client";
/* three.js objects (textures, planes, scratch vectors) are mutated per frame by design */
/* eslint-disable react-hooks/immutability */

import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Giant wordmark as a textured plane inside the 3D scene, so the bottle's
 *  glass refracts it (DOM text behind the canvas would not be refracted). */
export default function Wordmark3D({
  text = "TRES",
  width = 16,
  z = -4,
  y = 0.4,
  color = "#f3f0e7",
  opacity = 0.95,
}: {
  text?: string;
  width?: number;
  z?: number;
  y?: number;
  color?: string;
  opacity?: number;
}) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 2048;
    c.height = 640;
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
      ctx.clearRect(0, 0, c.width, c.height);
      (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "expanded";
      ctx.font = `900 600px ${family}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "alphabetic";
      // fit to the canvas width
      const w = ctx.measureText(text).width;
      const s = Math.min(1, (c.width * 0.98) / w);
      ctx.save();
      ctx.translate(c.width / 2, c.height * 0.86);
      ctx.scale(s, s);
      ctx.fillStyle = color;
      ctx.fillText(text, 0, 0);
      ctx.restore();
      tex.needsUpdate = true;
    };
    draw();
    document.fonts?.ready.then(draw);
  }, [tex, text, color]);

  return (
    <mesh position={[0, y, z]}>
      <planeGeometry args={[width, (width * 640) / 2048]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
