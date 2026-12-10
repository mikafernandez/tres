"use client";

import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor, View } from "@react-three/drei";
import { gsap } from "@/lib/gsap";
import { useRuntime } from "./runtime";

/** Renders in the same gsap tick as Lenis and ScrollTrigger, after them,
 *  so the view scissor always matches the DOM position of this frame. */
function TickerDriver() {
  const advance = useThree((s) => s.advance);
  const { setReady } = useRuntime();
  useEffect(() => {
    let first = true;
    const tick = (time: number) => {
      advance(time);
      if (first) {
        first = false;
        // shaders are compiled after the first drawn frame; placeholders may go now
        requestAnimationFrame(() => setReady(true));
      }
    };
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance, setReady]);
  return null;
}

export default function Canvas3D() {
  const { quality, setQuality, setWebgl, setReady } = useRuntime();
  return (
    <Canvas
      className="canvas3d"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 20 }}
      frameloop="never"
      dpr={quality === "high" ? [1, 1.75] : [1, 1.25]}
      // MSAA is a big fill cost on phone GPUs; phones start without it (fixed at context creation)
      gl={{ alpha: true, antialias: quality === "high", localClippingEnabled: true, powerPreference: "high-performance" }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      aria-hidden
      onCreated={({ gl }) => {
        // a lost context (GPU reset, memory pressure on phones) drops the page to its 2D fallback
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          setReady(false);
          document.documentElement.classList.add("no-3d");
          setWebgl(false);
        });
      }}
    >
      <TickerDriver />
      <PerformanceMonitor onDecline={() => setQuality("low")} />
      <View.Port />
    </Canvas>
  );
}
