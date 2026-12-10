"use client";
/* eslint-disable react-hooks/immutability */

import { useEffect, useMemo } from "react";
import * as THREE from "three";

/** Soft glow behind the bottle inside the 3D scene. The DOM gradient behind
 *  the canvas is invisible to the glass; this one gets refracted. */
export default function Backdrop({ color = "#e0a43c", strength = 0.55, z = -7, size = 16 }: { color?: string; strength?: number; z?: number; size?: number }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  useEffect(() => {
    const c = tex.image as HTMLCanvasElement;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    const col = new THREE.Color(color);
    const rgb = `${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)}`;
    g.addColorStop(0, `rgba(${rgb},${strength})`);
    g.addColorStop(0.35, `rgba(${rgb},${strength * 0.35})`);
    // fully transparent well inside the plane, so the view rectangle never shows an edge
    g.addColorStop(0.7, `rgba(${rgb},0)`);
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    tex.needsUpdate = true;
  }, [tex, color, strength]);
  return (
    <mesh position={[0, 0, z]}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}
