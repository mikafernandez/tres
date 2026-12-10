"use client";

import { useEffect, useRef, useState } from "react";
import { PerspectiveCamera } from "@react-three/drei";
import { ritual } from "@/content/product";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";

/* One pose per step: salt over the back of the hand, drink, lime. */
const POSES: Partial<BottlePose>[] = [
  { tilt: Math.PI * 0.9, topFoil: 1, saltFlow: 1, capOff: 0, foilPeel: 0, fill: 1, spin: 0.3, hat: 0 },
  { tilt: 0, topFoil: 1, saltFlow: 0, capOff: 1, foilPeel: 0, fill: 0, spin: -0.4, hat: 0 },
  { tilt: Math.PI * 0.78, topFoil: 1, saltFlow: 0, capOff: 1, foilPeel: 1, fill: 0, spin: 0.9, hat: 0 },
];

function RitualScene({ pose, quality }: { pose: React.RefObject<BottlePose>; quality: "high" | "low" }) {
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.2, 28]} />
      <Studio tint="#ff9a3c" shadow={false} />
      <Backdrop color="#ff9a3c" strength={0.5} />
      <Bottle pose={pose} quality={quality} />
    </>
  );
}

export default function Ritual() {
  const root = useRef<HTMLElement>(null);
  const pose = useRef<BottlePose>({ ...defaultPose(), ...POSES[0] });
  const near = useNearViewport(root);
  const { webgl, quality } = useRuntime();
  const [step, setStep] = useState(0);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const reduced = prefersReducedMotion();
    const triggers = gsap.utils.toArray<HTMLElement>("[data-step]", el).map((s, i) =>
      ScrollTrigger.create({
        trigger: s,
        start: "top 55%",
        end: "bottom 55%",
        onToggle: (self) => {
          if (!self.isActive) return;
          setStep(i);
          Object.assign(pose.current, POSES[i]);
          if (reduced) pose.current.saltFlow = 0;
        },
      }),
    );
    return () => triggers.forEach((t) => t.kill());
  }, []);

  return (
    <section ref={root} id="ablauf" aria-labelledby="ablauf-title" className="relative bg-night">
      {/* block on phones so the sticky stage sticks for the whole section, not just its grid row */}
      <div className="mx-auto max-w-[1440px] px-5 md:grid md:grid-cols-2 md:gap-10 md:px-10">
        {/* sticky stage */}
        <div
          className={`sticky top-16 z-[15] h-[42svh] bg-night md:top-0 md:z-0 md:order-2 md:h-svh md:bg-transparent ${webgl === false ? "hidden" : ""}`}
        >
          {webgl && (
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <RitualScene pose={pose} quality={quality} />
            </SceneView>
          )}
          <ol aria-hidden className="absolute bottom-10 left-1/2 hidden -translate-x-1/2 gap-2 md:flex">
            {ritual.steps.map((s, i) => (
              <li
                key={s.verb}
                className={`h-1 rounded-full transition-[width,background-color] duration-300 ${i === step ? "w-8 bg-tequila" : "w-3 bg-night-3"}`}
              />
            ))}
          </ol>
        </div>

        <div className="relative z-10 md:z-30 md:order-1">
          <h2 id="ablauf-title" className="t-display pt-10 text-[clamp(2.2rem,4.4vw,4.4rem)] md:pt-[22svh]">
            {ritual.title}
          </h2>
          {ritual.steps.map((s, i) => (
            <article
              key={s.verb}
              data-step
              className={`flex min-h-[62svh] flex-col justify-center py-10 transition-opacity duration-300 md:min-h-[80svh] ${
                webgl === false || i === step ? "opacity-100" : "opacity-35"
              }`}
            >
              <h3 className="t-display text-[clamp(3rem,8vw,7rem)] text-tequila">{s.verb}</h3>
              <p className="t-text mt-5 max-w-[30rem] text-salt-2">{s.body}</p>
            </article>
          ))}
          <div className="h-[20svh]" />
        </div>
      </div>
    </section>
  );
}
