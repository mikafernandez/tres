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
  useEffect(() => {
    const tick = (time: number) => advance(time);
    gsap.ticker.add(tick);
    return () => gsap.ticker.remove(tick);
  }, [advance]);
  return null;
}

export default function Canvas3D() {
  const { quality, setQuality } = useRuntime();
  return (
    <Canvas
      className="canvas3d"
      style={{ position: "fixed", inset: 0, pointerEvents: "none", zIndex: 20 }}
      frameloop="never"
      dpr={quality === "high" ? [1, 1.75] : [1, 1.5]}
      gl={{ alpha: true, antialias: true, localClippingEnabled: true }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      aria-hidden
    >
      <TickerDriver />
      <PerformanceMonitor onDecline={() => setQuality("low")} />
      <View.Port />
    </Canvas>
  );
}
