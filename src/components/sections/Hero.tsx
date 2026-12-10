"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { PerspectiveCamera } from "@react-three/drei";
import { hero } from "@/content/product";
import { gsap, SplitText, prefersReducedMotion } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import Wordmark3D from "@/components/three/Wordmark3D";
import Backdrop from "@/components/three/Backdrop";
import BottleStage from "@/components/BottleStage";

function HeroScene({ pose, quality }: { pose: React.RefObject<BottlePose>; quality: "high" | "low" }) {
  const group = useRef<THREE.Group>(null);
  useEffect(() => {
    if (!group.current || prefersReducedMotion()) return;
    // the one staged entrance of the page: the bottle rises into the light
    const t = gsap.fromTo(group.current.position, { y: -2.2 }, { y: 0, duration: 1.4, ease: "expo.out", delay: 0.15 });
    return () => {
      t.kill();
    };
  }, []);
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.2, 21]} />
      <Studio tint="#ffcf8a" floor={-3.75} />
      <Backdrop color="#e0a43c" strength={0.42} z={-6} />
      <Wordmark3D text="TRES" width={15} z={-5} y={0.9} opacity={0.9} />
      <group ref={group} rotation={[0.08, 0, 0]}>
        <Bottle pose={pose} quality={quality} />
      </group>
    </>
  );
}

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const pose = useRef<BottlePose>({ ...defaultPose(), idle: 0.28, spin: -2.2 });
  const near = useNearViewport(section, "20% 0px");
  const { webgl, quality } = useRuntime();
  const [touched, setTouched] = useState(false);

  // headline: lines rise from behind a mask, once
  useEffect(() => {
    const el = title.current;
    if (!el || prefersReducedMotion()) {
      pose.current.spin = 0;
      return;
    }
    // context.revert() restores inline styles, so StrictMode's double run starts clean
    const ctx = gsap.context(() => {
      const split = SplitText.create(el, { type: "lines", mask: "lines" });
      gsap
        .timeline({ delay: 0.2 })
        .from(split.lines, { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.09 })
        .from("[data-hero-fade]", { opacity: 0, y: 12, duration: 0.6, ease: "power3.out", stagger: 0.06 }, "-=0.5");
    }, section);
    pose.current.spin = 0;
    return () => ctx.revert();
  }, []);

  // drag to rotate, with inertia; arrows rotate in 15° steps
  useEffect(() => {
    const el = stage.current;
    if (!el || !webgl) return;
    const p = pose.current;
    let dragging = false;
    let lastX = 0;
    let vel = 0;
    let lastT = 0;
    let pointer: number | null = null;
    let tween: gsap.core.Tween | null = null;

    const first = () => {
      p.idle = 0;
      setTouched(true);
    };
    const down = (e: PointerEvent) => {
      if (pointer !== null) return; // first finger only
      pointer = e.pointerId;
      dragging = true;
      lastX = e.clientX;
      lastT = performance.now();
      vel = 0;
      tween?.kill();
      first();
      el.setPointerCapture(e.pointerId);
    };
    const move = (e: PointerEvent) => {
      if (!dragging || e.pointerId !== pointer) return;
      const now = performance.now();
      const d = ((e.clientX - lastX) / Math.max(260, el.clientWidth)) * Math.PI * 2;
      p.spin += d;
      vel = d / Math.max(1, now - lastT);
      lastX = e.clientX;
      lastT = now;
    };
    const up = (e: PointerEvent) => {
      if (e.pointerId !== pointer) return;
      dragging = false;
      pointer = null;
      tween = gsap.to(p, { spin: p.spin + vel * 380, duration: 1.4, ease: "power3.out" });
    };
    const key = (e: KeyboardEvent) => {
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      e.preventDefault();
      first();
      p.spin += ((e.key === "ArrowRight" ? 1 : -1) * Math.PI) / 12;
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("keydown", key);
    return () => {
      tween?.kill();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("keydown", key);
    };
  }, [webgl]);

  return (
    <section
      id="top"
      ref={section}
      className="relative isolate flex min-h-[640px] flex-col overflow-hidden bg-night md:h-svh md:min-h-[720px] md:justify-end"
    >
      {/* warm pool of light behind the bottle */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[radial-gradient(60%_55%_at_70%_45%,rgba(224,164,60,0.20),transparent_70%)] max-md:bg-[radial-gradient(80%_45%_at_50%_30%,rgba(224,164,60,0.22),transparent_70%)]"
      />

      {/* 3D stage: right half on desktop, top on phones */}
      <div className="relative h-[62svh] min-h-[400px] w-full md:absolute md:inset-y-0 md:right-0 md:h-auto md:w-[56%]">
        {webgl !== true && (
          <div className="absolute inset-0">
            <BottleStage theme="night" className="h-full w-full" fill={0.72} label="TRES-Flasche drehen" />
          </div>
        )}
        {webgl && (
          <>
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <HeroScene pose={pose} quality={quality} />
            </SceneView>
            <div
              ref={stage}
              role="img"
              aria-label="TRES-Flasche in 3D. Ziehen oder Pfeiltasten zum Drehen."
              tabIndex={0}
              className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
            />
          </>
        )}
        <p
          data-hero-fade
          aria-hidden
          className={`t-meta pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 text-[0.9rem] text-salt-3 transition-opacity duration-300 md:bottom-10 ${touched ? "opacity-0" : "opacity-100"}`}
        >
          ← {hero.dragHint} →
        </p>
      </div>

      {/* copy */}
      <div className="relative z-30 mx-auto w-full max-w-[1440px] px-5 pb-14 md:px-10 md:pb-20">
        <div className="max-w-[46rem]">
          <h1 ref={title} className="t-display text-[clamp(2.6rem,4.7vw,4.9rem)]">
            <span className="block">{hero.lines[0]}</span>
            <span className="block text-tequila">{hero.lines[1]}</span>
          </h1>
          <p data-hero-fade className="t-text mt-6 max-w-[34rem] text-salt-2">
            {hero.lede}
          </p>
          <div data-hero-fade className="mt-8 flex flex-wrap gap-3">
            <a href="#liste" className="btn">
              {hero.cta}
            </a>
            <a href="#business" className="btn btn-ghost">
              {hero.ctaSecondary}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
