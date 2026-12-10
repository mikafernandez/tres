"use client";
 

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { brand, hero } from "@/content/product";
import { gsap, prefersReducedMotion, resortTriggers } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";
import WordmarkLetters from "@/components/three/WordmarkLetters";
import BottleStage from "@/components/BottleStage";
import { useAgeConfirmed } from "@/components/AgeGate";

/** Values the DOM side animates and the 3D side reads every frame. */
type Stage = {
  light: number; // 0 dark … 1 lit (drives the light sweep)
  rise: number; // 0 … 1 bottle rises into place
  letters: number[]; // 0 … 1 per letter
  p: number; // scroll progress opener → hero, 0 … 1
};

const ease = (t: number) => t * t * (3 - 2 * t);

function HeroScene({
  pose,
  stage,
  quality,
  live,
}: {
  pose: React.RefObject<BottlePose>;
  stage: React.RefObject<Stage>;
  quality: "high" | "low";
  live: boolean;
}) {
  const rig = useRef<THREE.Group>(null);
  const word = useRef<THREE.Group>(null);
  const letters = useRef<THREE.Mesh[]>([]);
  const light = useRef(0);
  const p = useRef(0);
  const size = useThree((s) => s.size);
  const wide = size.width / size.height > 1.05;
  const onReady = useCallback((m: THREE.Mesh[]) => {
    letters.current = m;
  }, []);

  useFrame((_, dt) => {
    const s = stage.current;
    if (!s) return;
    light.current = s.light;
    p.current = THREE.MathUtils.damp(p.current, s.p, 8, Math.min(dt, 1 / 20));
    // the morph finishes at 55 % of the section; the rest is a calm hold before the film
    const t = ease(Math.min(1, p.current / 0.55));
    // visible width at the bottle's depth (camera z 21, fov 30)
    const viewW = 2 * 21 * Math.tan(THREE.MathUtils.degToRad(15)) * (size.width / size.height);
    const tx = wide ? viewW * 0.22 : 0;
    const ty = wide ? 0 : 2.7;

    if (rig.current) {
      // phones: the word stands above the bottle in the opener, so the bottle never hides it
      rig.current.position.set(tx * t, THREE.MathUtils.lerp(-0.9, 0, s.rise) + (wide ? 0.45 : -1.05) * (1 - t) + ty * t, 0);
      rig.current.scale.setScalar(THREE.MathUtils.lerp(wide ? 0.94 : 0.66, wide ? 0.92 : 0.5, t));
    }
    if (word.current) {
      word.current.position.set(tx * t, wide ? 0.9 + ty * t : THREE.MathUtils.lerp(3.05, 3.4, t), -5);
      word.current.scale.setScalar(THREE.MathUtils.lerp(1, wide ? 0.62 : 0.8, t));
    }
    // opener: the word bends around the bottle like the inside of a drum; it flattens on scroll
    const bend = 1 - t;
    const R = wide ? 9 : 4.6;
    letters.current.forEach((m, i) => {
      const v = s.letters[i] ?? 1;
      const bx = (m.userData.baseX as number | undefined) ?? m.position.x;
      const a = (bx / R) * bend;
      m.position.x = THREE.MathUtils.lerp(bx, R * Math.sin(a), bend);
      m.position.z = R * (1 - Math.cos(a));
      m.rotation.y = -a;
      m.position.y = THREE.MathUtils.lerp(-1.4, 0, v);
      m.rotation.x = THREE.MathUtils.lerp(0.9, 0, v);
      (m.material as THREE.MeshBasicMaterial).opacity = v * THREE.MathUtils.lerp(0.95, wide ? 0.85 : 0.3, t);
    });
  });

  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.2, 21]} />
      <Studio tint="#ffcf8a" dimmer={light} live={live} shadow={false} />
      <Backdrop color="#e0a43c" strength={0.42} z={-6} />
      <group ref={word}>
        <WordmarkLetters text={brand.wordmark} width={wide ? 19 : 8.4} onReady={onReady} />
      </group>
      <group ref={rig}>
        <group rotation={[0.08, 0, 0]}>
          <Bottle pose={pose} quality={quality} />
        </group>
      </group>
    </>
  );
}

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const drag = useRef<HTMLDivElement>(null);
  const pose = useRef<BottlePose>({ ...defaultPose(), idle: 0.28, spin: -2.6 });
  const stage = useRef<Stage>({ light: 0, rise: 0, letters: [0, 0, 0, 0], p: 0 });
  const near = useNearViewport(section, "20% 0px");
  const { webgl, quality, ready } = useRuntime();
  const [touched, setTouched] = useState(false);
  const [live, setLive] = useState(true);
  const [reduced, setReduced] = useState(false);
  const animated = webgl === true && !reduced;
  // the intro waits behind the age gate, so the light comes on when the visitor arrives
  const ageOk = useAgeConfirmed();

  // intro: the light comes on with a sweep, the bottle rises and turns, the letters stand up
  useEffect(() => {
    const st = stage.current;
    if (prefersReducedMotion()) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setReduced(true);
      Object.assign(st, { light: 1, rise: 1, letters: [1, 1, 1, 1], p: 1 });
      pose.current.spin = 0;
      pose.current.idle = 0; // no motion the visitor did not start
      setLive(false);
    }
  }, []);

  useEffect(() => {
    if (!animated || !ageOk) return;
    const st = stage.current;
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ delay: 0.25, onComplete: () => setLive(false) });
      tl.fromTo(st, { light: 0 }, { light: 1, duration: 2.2, ease: "power2.inOut" }, 0)
        .fromTo(st, { rise: 0 }, { rise: 1, duration: 2.0, ease: "expo.out" }, 0.25)
        .fromTo(pose.current, { spin: -2.6 }, { spin: 0, duration: 2.6, ease: "expo.out" }, 0.25);
      st.letters.forEach((_, i) => {
        tl.fromTo(st.letters, { [i]: 0 }, { [i]: 1, duration: 1.3, ease: "expo.out" }, 0.75 + i * 0.11);
      });
      tl.fromTo("[data-opener]", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out", stagger: 0.1 }, 1.6);

      // scroll: opener → hero
      gsap
        .timeline({
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
            onUpdate: (self) => {
              st.p = self.progress;
            },
          },
        })
        // opacity only: the headline stays in the accessibility tree the whole time
        .fromTo("[data-copy] > *", { opacity: 0, y: 36 }, { opacity: 1, y: 0, duration: 0.35, stagger: 0.07, ease: "power2.out" }, 0.35)
        .fromTo("[data-copy-actions]", { pointerEvents: "none" }, { pointerEvents: "auto", duration: 0.01 }, 0.6)
        .to("[data-opener-wrap]", { autoAlpha: 0, y: -16, duration: 0.2 }, 0)
        .to({}, { duration: 0.95 });
    }, section);
    resortTriggers();
    document.fonts?.ready.then(resortTriggers);
    return () => {
      ctx.revert();
      resortTriggers();
    };
  }, [animated, ageOk]);

  // drag to rotate, with inertia; arrows rotate in 15° steps
  useEffect(() => {
    const el = drag.current;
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
      const d = ((e.clientX - lastX) / Math.max(260, el.clientWidth * 0.6)) * Math.PI * 2;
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
    <section id="top" ref={section} aria-label={brand.name} className={`relative bg-night ${animated ? "h-[280svh]" : ""}`}>
      <div className="sticky top-0 z-30 flex h-svh min-h-[600px] flex-col justify-end overflow-hidden">
        {/* 2D bottle until the 3D one has drawn its first frame, then a crossfade */}
        <div
          aria-hidden={webgl === true}
          className={`absolute inset-0 transition-opacity duration-500 ${webgl === true && ready ? "pointer-events-none opacity-0" : "opacity-100"} ${
            webgl === false ? "md:left-auto md:w-[56%]" : ""
          }`}
        >
          <BottleStage theme="night" className="h-full w-full" fill={webgl === false ? 0.72 : 0.6} label="TRES-Flasche drehen" />
        </div>
        {webgl === true && (
          <>
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <HeroScene pose={pose} stage={stage} quality={quality} live={live && quality === "high"} />
            </SceneView>
            <div
              ref={drag}
              role="img"
              aria-label="TRES-Flasche in 3D. Ziehen oder Pfeiltasten zum Drehen."
              tabIndex={0}
              className="absolute inset-0 z-10 cursor-grab touch-pan-y active:cursor-grabbing"
            />
          </>
        )}

        {/* opener: brand and product only */}
        {animated && (
          <div
            data-opener-wrap
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-4 pb-10 text-center md:pb-12"
          >
            <p data-opener className="t-head invisible text-[clamp(1.05rem,1.6vw,1.4rem)] text-salt-2">
              {brand.claim}
            </p>
            <p data-opener className="t-meta invisible flex flex-col items-center gap-2 text-[0.9rem] text-salt-3">
              {touched ? "Weiter nach unten" : hero.dragHint}
              <span aria-hidden className="block h-8 w-px bg-gradient-to-b from-salt-3 to-transparent" />
            </p>
          </div>
        )}

        {/* hero copy, arrives while scrolling */}
        <div className="relative z-30 mx-auto w-full max-w-[1440px] px-5 pb-12 md:px-10 md:pb-20">
          <div data-copy className="max-w-[46rem]">
            <h1 className="t-display text-[clamp(2.5rem,4.7vw,4.9rem)]">
              <span className="block">{hero.lines[0]}</span>
              <span className="block text-tequila">{hero.lines[1]}</span>
            </h1>
            <p className="t-text mt-6 max-w-[34rem] text-salt-2">{hero.lede}</p>
            <div data-copy-actions className="mt-8 flex flex-wrap gap-3">
              <a href="#liste" className="btn">
                {hero.cta}
              </a>
              <a href="#business" className="btn btn-ghost">
                {hero.ctaSecondary}
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
