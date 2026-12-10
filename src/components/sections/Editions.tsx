"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { PerspectiveCamera } from "@react-three/drei";
import { editions } from "@/content/product";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import { prefersReducedMotion } from "@/lib/gsap";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import type { EditionId } from "@/components/three/textures";
import { HEIGHT } from "@/components/three/geometry";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";

const SALT: Record<string, string> = { chili: "#e0703a" };

function EditionScene({
  pose,
  quality,
  glass,
  glow,
  edition,
}: {
  pose: React.RefObject<BottlePose>;
  quality: "high" | "low";
  glass: "pet" | "crystal";
  glow: string;
  edition: EditionId;
}) {
  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.3, 22]} />
      {/* the shadow sits just under the standing ring */}
      <Studio tint={glow} floor={-HEIGHT / 2 - 0.1} />
      <Backdrop color={glow} strength={0.45} />
      <group rotation={[0.12, 0, 0]}>
        <Bottle pose={pose} quality={quality} glass={glass} edition={edition} withHat />
      </group>
    </>
  );
}

export default function Editions() {
  const root = useRef<HTMLElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const pill = useRef<HTMLSpanElement>(null);
  const near = useNearViewport(root);
  const { webgl, quality } = useRuntime();
  const [index, setIndex] = useState(0);
  const item = editions.items[index];
  const pose = useRef<BottlePose>({
    ...defaultPose(),
    idle: 0.3,
    liquid: editions.items[0].liquid,
    lime: editions.items[0].lime,
    hat: editions.items[0].id === "blanco" ? 1 : 0,
  });

  const select = (i: number, focus = false) => {
    const next = editions.items[i];
    const p = pose.current;
    if (i !== index) p.spin += Math.PI;
    p.liquid = next.liquid;
    p.lime = next.lime;
    p.salt = SALT[next.id] ?? "#fbfaf5";
    // the Mexican Original wears the straw hat; the bottle eases it on and off
    p.hat = next.id === "blanco" ? 1 : 0;
    setIndex(i);
    if (focus) tabs.current[i]?.focus();
  };

  useEffect(() => {
    if (prefersReducedMotion()) pose.current.idle = 0;
  }, []);

  // slide the pill under the active tab; re-measure when fonts or the layout change
  useLayoutEffect(() => {
    const place = () => {
      const t = tabs.current[index];
      const el = pill.current;
      if (!t || !el) return;
      el.style.width = `${t.offsetWidth}px`;
      el.style.transform = `translate(${t.offsetLeft}px, ${t.offsetTop - 4}px)`;
    };
    place();
    const list = pill.current?.parentElement;
    const ro = list ? new ResizeObserver(place) : null;
    if (list) ro?.observe(list);
    document.fonts?.ready.then(place);
    return () => ro?.disconnect();
  }, [index]);

  const onKey = (e: React.KeyboardEvent) => {
    const n = editions.items.length;
    if (e.key === "ArrowRight") select((index + 1) % n, true);
    else if (e.key === "ArrowLeft") select((index - 1 + n) % n, true);
    else if (e.key === "Home") select(0, true);
    else if (e.key === "End") select(n - 1, true);
    else return;
    e.preventDefault();
  };

  return (
    <section
      ref={root}
      id="sorten"
      aria-labelledby="sorten-title"
      className="relative overflow-hidden transition-[background-color] duration-500"
      style={{ backgroundColor: item.bg }}
    >
      <div className="mx-auto grid max-w-[1440px] items-center gap-6 px-5 py-20 md:min-h-svh md:grid-cols-2 md:gap-10 md:px-10 md:py-0">
        <div className="relative z-30">
          <h2 id="sorten-title" className="t-display text-[clamp(2.2rem,4.4vw,4.4rem)]">
            {editions.title}
          </h2>
          <p className="t-text mt-5 max-w-[30rem] text-salt-2">{editions.body}</p>

          <div
            role="tablist"
            aria-label="Sorten"
            onKeyDown={onKey}
            className="relative mt-10 inline-flex max-w-full flex-nowrap overflow-x-auto rounded-full bg-black/25 p-1 [scrollbar-width:none]"
          >
            <span
              ref={pill}
              aria-hidden
              className="absolute top-1 bottom-1 left-0 rounded-full bg-salt transition-[transform,width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
            />
            {editions.items.map((e, i) => (
              <button
                key={e.id}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                role="tab"
                id={`tab-${e.id}`}
                aria-selected={i === index}
                aria-controls="sorten-panel"
                tabIndex={i === index ? 0 : -1}
                onClick={() => select(i)}
                className={`relative z-10 min-h-11 shrink-0 rounded-full px-3.5 text-[0.95rem] font-semibold transition-colors duration-300 sm:px-4 md:px-5 md:text-[0.98rem] ${
                  i === index ? "text-ink" : "text-salt-2 hover:text-salt"
                }`}
              >
                {e.name}
              </button>
            ))}
          </div>

          <div id="sorten-panel" role="tabpanel" aria-labelledby={`tab-${item.id}`} className="mt-10 max-w-[32rem]" aria-live="polite">
            <p className="t-display text-[clamp(2.6rem,5.6vw,5rem)]" style={{ color: item.glow }}>
              {"title" in item ? String(item.title) : item.name}
            </p>
            <dl className="mt-6 grid grid-cols-2 gap-x-6 border-t border-white/15 pt-5">
              <div>
                <dt className="t-meta text-[0.9rem] text-salt-3">Im Deckel</dt>
                <dd className="t-head mt-1 text-[1.15rem]">{item.top}</dd>
              </div>
              <div>
                <dt className="t-meta text-[0.9rem] text-salt-3">Im Boden</dt>
                <dd className="t-head mt-1 text-[1.15rem]">{item.bottom}</dd>
              </div>
            </dl>
            <p className="t-text mt-5 text-salt-2">{item.note}</p>
          </div>
        </div>

        <div className={`relative h-[56svh] min-h-[380px] md:h-[86svh] ${webgl === false ? "hidden" : ""}`}>
          {webgl && (
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <EditionScene pose={pose} quality={quality} glass={item.id === "cristal" ? "crystal" : "pet"} glow={item.glow} edition={item.id as EditionId} />
            </SceneView>
          )}
        </div>
      </div>
    </section>
  );
}
