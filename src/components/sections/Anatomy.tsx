"use client";

import { useEffect, useRef, useState } from "react";
import { PerspectiveCamera } from "@react-three/drei";
import { anatomy } from "@/content/product";
import { gsap, prefersReducedMotion, resortTriggers } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";

function AnatomyScene({ pose, quality }: { pose: React.RefObject<BottlePose>; quality: "high" | "low" }) {
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.6, 34]} />
      <Studio tint="#c8dd4c" shadow={false} />
      <Backdrop color="#c8dd4c" strength={0.28} />
      {/* tipped towards the viewer so the holes and the salt read from above */}
      <group rotation={[0.22, 0, 0]} position={[0, -0.5, 0]}>
        <Bottle pose={pose} quality={quality} />
      </group>
    </>
  );
}

export default function Anatomy() {
  const root = useRef<HTMLElement>(null);
  const pose = useRef<BottlePose>({ ...defaultPose(), spin: -0.4 });
  const near = useNearViewport(root);
  const { webgl, quality } = useRuntime();
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  // without WebGL there is nothing to pin next to the text: show the list in full
  const still = reduced || webgl === false;

  useEffect(() => {
    if (prefersReducedMotion()) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setReduced(true);
      Object.assign(pose.current, { explode: 1, topFoil: 0.5, spin: 0.5 });
    }
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el || webgl !== true || prefersReducedMotion()) return;
    const n = anatomy.parts.length;
    const p = pose.current;
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: {
            trigger: el,
            start: "top top",
            end: "+=320%",
            pin: "[data-stage]",
            scrub: 1,
            onUpdate: (self) => {
              const i = Math.min(n - 1, Math.floor(self.progress * n * 0.999 + 0.0001));
              setActive(i);
              // the first part is the top foil: show it peeling
              p.topFoil = i === 0 ? 0.85 : 0.3;
            },
          },
        })
        .to(p, { explode: 1, duration: 3, ease: "power2.inOut" }, 0)
        .to(p, { spin: 1.4, duration: 10 }, 0);
    }, el);
    resortTriggers();
    return () => {
      ctx.revert();
      resortTriggers();
    };
  }, [webgl]);

  return (
    <section ref={root} id="aufbau" aria-labelledby="aufbau-title" className="relative bg-night">
      <div
        data-stage
        className={`relative mx-auto grid max-w-[1440px] content-start gap-4 px-5 pt-20 pb-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:content-center md:items-center md:gap-10 md:px-10 ${
          // pinned: the stage is one screen tall and starts below the fixed navigation
          still ? "py-24 md:py-32" : "min-h-svh md:h-svh md:pt-20 md:pb-6"
        }`}
      >
        <div className="relative z-30 order-2 md:order-1">
          <h2 id="aufbau-title" className="t-display text-[clamp(2.2rem,min(4.4vw,7.2svh),4.4rem)]">
            {anatomy.title}
          </h2>
          <p className={`t-text mt-5 max-w-[32rem] text-salt-2 ${still ? "" : "max-md:hidden [@media(max-height:900px)]:md:mt-3"}`}>{anatomy.intro}</p>

          <ol className={`mt-4 grid md:mt-10 md:gap-1 ${still ? "" : "[@media(max-height:900px)]:md:mt-5"}`}>
            {anatomy.parts.map((part, i) => {
              const on = still || i === active;
              // stacked in one cell on phones while pinned; inactive parts stay readable for screen readers
              // short screens: tighter rows, so the pinned list fits under the navigation
              const cell = still ? "" : "max-md:col-start-1 max-md:row-start-1 max-md:border-t-0 [@media(max-height:900px)]:md:py-2.5";
              return (
                <li
                  key={part.id}
                  aria-current={!still && on ? "step" : undefined}
                  className={`border-t border-night-3 py-4 transition-opacity duration-300 ${cell} ${
                    on ? "opacity-100" : "opacity-30 max-md:pointer-events-none max-md:opacity-0"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-6">
                    <h3 className="t-head text-[1.35rem] md:text-[1.5rem]">{part.name}</h3>
                    <span className="t-meta shrink-0 text-[0.95rem] text-tequila">{part.fact}</span>
                  </div>
                  <p className={`t-text mt-2 max-w-[34rem] text-[1rem] text-salt-2 ${on ? "" : "md:sr-only"}`}>{part.body}</p>
                </li>
              );
            })}
          </ol>
        </div>

        <div className={`relative order-1 h-[44svh] min-h-[300px] md:order-2 ${
            // pinned: the screen minus the stage padding (pt-20 + pb-6), so the parts never reach under the navigation
            still ? "md:h-svh" : "md:h-[calc(100svh-6.5rem)]"
          } ${webgl === false ? "hidden" : ""}`}>
          {webgl && (
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <AnatomyScene pose={pose} quality={quality} />
            </SceneView>
          )}
        </div>
      </div>
    </section>
  );
}
