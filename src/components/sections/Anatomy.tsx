"use client";

import { useEffect, useRef, useState } from "react";
import { PerspectiveCamera } from "@react-three/drei";
import { anatomy } from "@/content/product";
import { gsap, prefersReducedMotion } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";

function AnatomyScene({ pose, quality }: { pose: React.RefObject<BottlePose>; quality: "high" | "low" }) {
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.6, 31]} />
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

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setReduced(true);
      Object.assign(pose.current, { explode: 1, lidOpen: 0.6, spin: 0.5 });
      return;
    }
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
              p.lidOpen = i === 0 ? 1 : 0.35;
            },
          },
        })
        .to(p, { explode: 1, duration: 3, ease: "power2.inOut" }, 0)
        .to(p, { spin: 1.4, duration: 10 }, 0);
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} id="aufbau" aria-labelledby="aufbau-title" className="relative bg-night">
      <div data-stage className="relative mx-auto grid min-h-svh max-w-[1440px] content-start gap-4 px-5 pt-20 pb-8 md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:content-center md:items-center md:gap-10 md:px-10 md:py-0">
        <div className="relative z-30 order-2 md:order-1">
          <h2 id="aufbau-title" className="t-display text-[clamp(2.2rem,4.4vw,4.4rem)]">
            {anatomy.title}
          </h2>
          <p className="t-text mt-5 max-w-[32rem] text-salt-2 max-md:hidden">{anatomy.intro}</p>

          <ol className="mt-4 grid md:mt-10 md:gap-1">
            {anatomy.parts.map((part, i) => {
              const on = reduced || i === active;
              return (
                <li
                  key={part.id}
                  aria-current={!reduced && on ? "step" : undefined}
                  className={`border-t border-night-3 py-4 transition-opacity duration-300 max-md:col-start-1 max-md:row-start-1 max-md:border-t-0 ${
                    on ? "opacity-100" : "opacity-30 max-md:invisible max-md:opacity-0"
                  } ${reduced ? "max-md:visible max-md:row-auto max-md:opacity-100" : ""}`}
                >
                  <div className="flex items-baseline justify-between gap-6">
                    <h3 className="t-head text-[1.35rem] md:text-[1.5rem]">{part.name}</h3>
                    <span className="t-meta shrink-0 text-[0.95rem] text-tequila">{part.fact}</span>
                  </div>
                  <p
                    className={`t-text mt-2 max-w-[34rem] text-[1rem] text-salt-2 md:grid md:transition-[grid-template-rows,opacity] md:duration-300 ${
                      on ? "" : "md:hidden"
                    }`}
                  >
                    {part.body}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>

        <div className="relative order-1 h-[44svh] min-h-[300px] md:order-2 md:h-svh">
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
