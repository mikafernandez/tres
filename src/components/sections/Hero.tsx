"use client";
 

import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera, Preload } from "@react-three/drei";
import { brand, hero } from "@/content/product";
import { gsap, prefersReducedMotion, resortTriggers } from "@/lib/gsap";
import { SceneView, useNearViewport, useRuntime } from "@/components/three/runtime";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import { HEIGHT } from "@/components/three/geometry";
import Studio from "@/components/three/Studio";
import Backdrop from "@/components/three/Backdrop";
import WordmarkLetters, { type Letter } from "@/components/three/WordmarkLetters";
import BottleStage from "@/components/BottleStage";
import { useAgeConfirmed } from "@/components/AgeGate";

/** Values the DOM side animates and the 3D side reads every frame. */
type Stage = {
  light: number; // 0 dark … 1 lit (drives the light sweep)
  drop: number; // 0 above the frame … 1 landed
  wave: number; // shockwave on the floor, 0 … 1
  tiles: number[]; // 0 … 1 per photo facet
  split: number; // 0 letters side by side … 1 pushed apart by the bottle
  mask: number; // 0 facets … 1 photo-filled letters
  p: number; // scroll progress opener → hero, 0 … 1
};

/** Where the DOM puts things, in pixels from the top of the hero frame. */
type Layout = { copyTop: number; navH: number };

const ease = (t: number) => t * t * (3 - 2 * t);
const HALF = HEIGHT / 2; // half the bottle height in scene units
const PHOTOS = ["/scenes/club.webp", "/scenes/spaeti.webp", "/scenes/festival.webp", "/scenes/party.webp"];
// the same scenes as small looping clips; they fill the letters once they play
const CLIPS = ["/scenes/club-letter.mp4", "/scenes/spaeti-letter.mp4", "/scenes/festival-letter.mp4", "/scenes/party-letter.mp4"];

function HeroScene({
  pose,
  stage,
  quality,
  live,
  clips,
  active,
  layout,
}: {
  pose: React.RefObject<BottlePose>;
  stage: React.RefObject<Stage>;
  layout: React.RefObject<Layout>;
  quality: "high" | "low";
  live: boolean;
  /** play the letter clips at all (off for reduced motion and data saver) */
  clips: boolean;
  /** the hero is on screen */
  active: boolean;
}) {
  const root = useRef<THREE.Group>(null);
  const rig = useRef<THREE.Group>(null);
  const word = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Mesh>(null);
  const letters = useRef<Letter[]>([]);
  const light = useRef(0);
  const p = useRef(0);
  const size = useThree((s) => s.size);
  const wide = size.width / size.height > 1.05;
  // the clip columns must run the full frame height at the opener scale. Estimated from the
  // viewport (closed word ≈ width + 3 × tracking) and stepped, so small resizes don't rebuild them.
  const facets = (() => {
    const viewW5 = 2 * 26 * Math.tan(THREE.MathUtils.degToRad(15)) * (size.width / size.height);
    const viewH5 = 2 * 26 * Math.tan(THREE.MathUtils.degToRad(15));
    const edge = size.width >= 768 ? Math.max(0, (size.width - 1440) / 2) + 40 : 20;
    const span = viewW5 * (1 - (2 * edge) / size.width);
    const closed = wide ? 15.5 + 3 * 1.1 : 8.4 + 3 * 0.25;
    const roomForBottle = wide ? 4 : 0;
    const s0 = Math.max(0.2, Math.floor((span / (closed + roomForBottle)) * 20) / 20);
    const y0 = wide ? 0.9 : 3.05; // the word's height in the opener
    return { h: Math.ceil(((viewH5 + 1) / s0) / 2) * 2, y: (0.2 - y0) / s0 };
  })();
  const onReady = useCallback((l: Letter[]) => {
    letters.current = l;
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
    // squarer screens: the bottle moves further right so the headline keeps clear of it
    const aspect = size.width / size.height;
    const tx = wide ? viewW * THREE.MathUtils.lerp(0.3, 0.22, THREE.MathUtils.clamp((aspect - 1.05) / 0.5, 0, 1)) : 0;
    // phones, hero frame: the bottle fits the measured band between the nav and the headline,
    // so short screens get a smaller bottle instead of one behind the copy
    const k0 = (2 * 21 * Math.tan(THREE.MathUtils.degToRad(15))) / size.height; // units per px at z = 0
    const bandTop = layout.current.navH + 12;
    const bandBottom = layout.current.copyTop - 16;
    const figure = HEIGHT + 0.35; // glass plus the hat's crown above the cap
    const scPhone = THREE.MathUtils.clamp(((bandBottom - bandTop) * k0) / figure, 0.2, 0.4);
    const yPhone = 0.2 + (size.height / 2 - (bandTop + bandBottom) / 2) * k0 - 0.17 * scPhone;
    const ty = wide ? -0.35 : yPhone; // the hat adds height on top: centre the whole figure, not the glass

    // phones: the word stands above the bottle in the opener, so the bottle never hides it
    const landY = (wide ? 0.55 : -0.75) * (1 - t) + ty * t;
    // the miniature with its hat is taller than it is wide: sized so hat and base clear the nav and the claim
    const sc = THREE.MathUtils.lerp(wide ? 0.72 : 0.44, wide ? 0.66 : scPhone, t);
    if (rig.current) {
      rig.current.position.set(tx * t, THREE.MathUtils.lerp(11, landY, s.drop), 0);
      rig.current.scale.setScalar(sc);
    }
    if (ring.current) {
      const m = ring.current.material as THREE.MeshBasicMaterial;
      ring.current.visible = s.wave > 0.001 && s.wave < 0.999;
      ring.current.position.set(tx * t, landY - HALF * sc, 0);
      ring.current.scale.setScalar(0.6 + s.wave * 8);
      m.opacity = Math.pow(1 - s.wave, 1.6) * 0.85;
    }
    // room between R and E for the falling bottle (letter units); set from the bottle's width below
    let G = 3.0;
    const ls = letters.current;
    const first = ls[0]?.group;
    const last = ls[ls.length - 1]?.group;
    type Ink = { l: number; r: number; t: number; b: number };
    const inkF = first?.userData.ink as Ink | undefined;
    const inkL = last?.userData.ink as Ink | undefined;
    if (word.current && wide && first && last && inkF && inkL) {
      const viewW5 = viewW * (26 / 21); // the word sits at z = -5, 26 units from the camera
      const viewH5 = 2 * 26 * Math.tan(THREE.MathUtils.degToRad(15));
      const k = viewH5 / size.height; // scene units per pixel at the word's depth
      // the word's real edges with the letters closed up
      const closedL = (first.userData.baseX as number) + inkF.l;
      const closedR = (last.userData.baseX as number) + inkL.r;
      const inkW = closedR - closedL;
      const inkT = Math.max(...ls.map((L) => (L.group?.userData.ink as Ink | undefined)?.t ?? inkF.t));
      const inkB = Math.min(...ls.map((L) => (L.group?.userData.ink as Ink | undefined)?.b ?? inkF.b));
      // the page's left edge: max-w 1440 px container, 40 px padding (where the nav logo starts)
      const edgePx = size.width >= 768 ? Math.max(0, (size.width - 1440) / 2) + 40 : 20; // md:px-10 / px-5
      const XL = (edgePx / size.width - 0.5) * viewW5;
      // the gap must clear the bottle (2.7 units wide at scale 1, at z = 0) with a margin
      const c = 1.12 * 4.6 * 0.72 * (viewW5 / viewW); // the Ø 46 mm hat brim at the bottle's opener scale
      G = Math.max(3.0, (c * inkW) / Math.max(0.5, -2 * XL - c));
      // opener: centred, sized so the split word runs exactly from the left edge to the right one
      const s0 = (-2 * XL) / (inkW + G);
      const x0 = (-s0 * (closedL + closedR)) / 2;
      // hero frame: top left, standing on the headline, never under the navigation
      const lay = layout.current;
      const bottomPx = lay.copyTop - 28;
      const roomPx = bottomPx - (lay.navH + 20);
      const ws = Math.max(0.05, Math.min((Math.min(size.width, 1440) / size.width) * viewW5 * 0.42 / inkW, (roomPx * k) / (inkT - inkB)));
      const yHero = 0.2 + (size.height / 2 - bottomPx) * k - ws * inkB;
      const wsc = THREE.MathUtils.lerp(s0, ws, t);
      const g = G * s.split * (1 - t);
      // once the word has split, the T stays on the left edge all the way into the hero frame
      const x = s.split >= 1 ? XL - wsc * (closedL - g / 2) : x0;
      word.current.position.set(x, THREE.MathUtils.lerp(0.9, yHero, t), -5);
      word.current.scale.setScalar(wsc);
    } else if (word.current && !wide && first && last && inkF && inkL) {
      // phones and portrait tablets: the word runs exactly from the left content edge to the right one, above the bottle
      const viewW5 = viewW * (26 / 21);
      const edgePx = size.width >= 768 ? 40 : 20; // px-5 / md:px-10
      const closedL = (first.userData.baseX as number) + inkF.l;
      const closedR = (last.userData.baseX as number) + inkL.r;
      const XL = (edgePx / size.width - 0.5) * viewW5;
      const s0 = (-2 * XL) / (closedR - closedL);
      word.current.position.set((-s0 * (closedL + closedR)) / 2, THREE.MathUtils.lerp(3.05, 3.4, t), -5);
      word.current.scale.setScalar(s0);
    }

    const settled = THREE.MathUtils.lerp(0.95, wide ? 0.85 : 0.3, t);
    // the falling bottle pushes "TR" and "ES" apart and lands in the gap (desktop; on phones the word sits above it)
    const gap = wide ? G * s.split * (1 - t) : 0;
    const half = (letters.current.length - 1) / 2;
    letters.current.forEach((L, i) => {
      if (!L.group || !L.white) return;
      const bx = (L.group.userData.baseX as number | undefined) ?? L.group.position.x;
      L.group.position.x = bx + (i < half ? -gap / 2 : gap / 2);
      const facet = s.tiles[i] ?? 1;
      const whiteMat = L.white.material as THREE.MeshBasicMaterial;
      if (L.cut) {
        const u = (L.cut.material as THREE.ShaderMaterial).uniforms;
        u.uCut.value = s.mask;
        u.uOpacity.value = facet * settled;
        // once cut, the letter-sized plane takes over: no facet edges left to show
        const done = s.mask >= 0.999;
        L.cut.visible = !done;
        if (L.fill) {
          L.fill.visible = done;
          (L.fill.material as THREE.MeshBasicMaterial).opacity = settled;
        }
        // the white contour draws in with the cut
        if (L.outline) (L.outline.material as THREE.MeshBasicMaterial).opacity = THREE.MathUtils.smoothstep(s.mask, 0.6, 1) * settled;
        whiteMat.opacity = facet * (1 - s.mask) * settled;
      } else {
        // without photos the plain letter is all there is
        whiteMat.opacity = Math.max(s.mask, facet) * settled;
      }
    });
  });

  return (
    <>
      <PerspectiveCamera makeDefault fov={30} position={[0, 0.2, 21]} />
      {/* compile every material now, not in the first frame the falling bottle is seen */}
      <Preload all />
      <Studio tint="#ffcf8a" dimmer={light} live={live} shadow={false} />
      <Backdrop color="#e0a43c" strength={0.42} z={-6} />
      <group ref={root}>
        <group ref={word}>
          <WordmarkLetters
            text={brand.wordmark}
            width={wide ? 15.5 : 8.4}
            // facets run the full height of the frame, behind the letters
            tracking={wide ? 1.1 : 0.25}
            facetHeight={facets.h}
            facetY={facets.y}
            images={PHOTOS}
            videos={clips ? CLIPS : undefined}
            playing={active}
            onReady={onReady}
          />
        </group>
        <group ref={rig}>
          <group rotation={[0.08, 0, 0]}>
            <Bottle pose={pose} quality={quality} withHat />
          </group>
        </group>
        {/* shockwave where the bottle lands */}
        <mesh ref={ring} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.92, 1, 96]} />
          <meshBasicMaterial color="#f2c46e" transparent opacity={0} depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
        </mesh>
      </group>
    </>
  );
}

export default function Hero() {
  const section = useRef<HTMLElement>(null);
  const drag = useRef<HTMLDivElement>(null);
  // the title bottle wears the straw hat
  const pose = useRef<BottlePose>({ ...defaultPose(), idle: 0.28, spin: -2.6, hat: 1 });
  const stage = useRef<Stage>({ light: 0, drop: 0, wave: 0, tiles: [0, 0, 0, 0], split: 0, mask: 0, p: 0 });
  const flash = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const layout = useRef<Layout>({ copyTop: 400, navH: 64 });
  const near = useNearViewport(section, "20% 0px");
  const { webgl, quality } = useRuntime();
  const [live, setLive] = useState(false);
  const finishDrop = useRef<(() => void) | null>(null);
  const [reduced, setReduced] = useState(false);
  const animated = webgl === true && !reduced;
  // phones on data saver get the photos, not four looping clips
  const [saveData] = useState(
    () => typeof navigator !== "undefined" && !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData,
  );
  // the intro waits behind the age gate, so the light comes on when the visitor arrives
  const ageOk = useAgeConfirmed();

  // intro: the light comes on with a sweep, the bottle rises and turns, the letters stand up
  useEffect(() => {
    const st = stage.current;
    if (prefersReducedMotion()) {
      /* eslint-disable-next-line react-hooks/set-state-in-effect */
      setReduced(true);
      Object.assign(st, { light: 1, drop: 1, tiles: [1, 1, 1, 1], split: 1, mask: 1, p: 1 });
      pose.current.spin = 0;
      pose.current.idle = 0; // no motion the visitor did not start
      setLive(false);
    }
  }, []);

  // scroll: opener → hero. Independent of the photos and clips, so the copy always arrives.
  useEffect(() => {
    if (!animated || !ageOk) return;
    const st = stage.current;
    const ctx = gsap.context(() => {
      gsap
        .timeline({
          scrollTrigger: {
            trigger: section.current,
            start: "top top",
            end: "bottom bottom",
            scrub: 0.8,
            onUpdate: (self) => {
              st.p = self.progress;
              // the page moved some other way (anchor, scrollbar, find): skip the show
              if (self.progress > 0.02) finishDrop.current?.();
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

  // the opener: clip columns hold until the first scroll gesture, then the bottle drops
  useEffect(() => {
    if (!animated || !ageOk) return;
    const st = stage.current;
    const ctx = gsap.context(() => {
      // 1) the four clip columns with TRES in front fade in and hold
      // 2) the first attempt to scroll freezes the page; the bottle drops in and hits:
      //    it pushes R and E apart, shockwave, flash, light on
      // 3) the footage flies into the letters (the mask closes onto them); then scrolling is free
      const intro = gsap.timeline({ delay: 0.45 }); // starts once the age gate has faded
      st.tiles.forEach((_, i) => {
        intro.fromTo(st.tiles, { [i]: 0 }, { [i]: 1, duration: 0.6, ease: "power2.out" }, 0.1 + i * 0.08);
      });
      intro.fromTo("[data-opener-hint]", { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.7, ease: "power3.out" }, 0.8);

      const hit = 0.85;
      const drop = gsap.timeline({ paused: true, onComplete: () => unlock() });
      // a slower, heavier fall
      drop
        .fromTo(st, { drop: 0 }, { drop: 1, duration: 0.85, ease: "power2.in" }, 0)
        // the bottle forces the word apart just before it lands
        .fromTo(st, { split: 0 }, { split: 1, duration: 0.5, ease: "power3.out" }, hit - 0.32)
        .fromTo(pose.current, { spin: -1.4 }, { spin: 0, duration: 1.8, ease: "expo.out" }, 0)
        .fromTo(st, { wave: 0 }, { wave: 1, duration: 0.95, ease: "power2.out" }, hit)
        // the hat hops on impact and settles back onto the cap
        .to(pose.current, { hat: 0.8, duration: 0.12, ease: "power2.out" }, hit)
        .to(pose.current, { hat: 1, duration: 0.45, ease: "power2.inOut" }, hit + 0.12)
        .fromTo(st, { light: 0 }, { light: 1, duration: 0.6, ease: "expo.out" }, hit)
        // the cut: the mask closes from the clip edges onto the letters in one decisive move
        .fromTo(st, { mask: 0 }, { mask: 1, duration: 0.7, ease: "expo.out" }, hit + 0.04)
        .fromTo(flash.current, { opacity: 0 }, { opacity: 0.6, duration: 0.05, ease: "none" }, hit)
        .to(flash.current, { opacity: 0, duration: 0.6, ease: "power2.out" }, hit + 0.05)
        .to("[data-opener-hint]", { autoAlpha: 0, duration: 0.2 }, 0)
        .fromTo("[data-opener]", { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, hit + 0.4);

      // the first scroll gesture starts the drop; the page holds still until it has landed
      const SCROLL_KEYS = new Set(["ArrowDown", "PageDown", "End", " ", "Spacebar"]);
      const TYPING = "input, textarea, select, button, summary, a, [contenteditable]";
      const opts = { passive: false, capture: true } as const;
      let state: "waiting" | "dropping" | "done" = "waiting";
      const detach = () => {
        window.removeEventListener("wheel", start, opts);
        window.removeEventListener("touchmove", start, opts);
        window.removeEventListener("keydown", start, opts);
      };
      const unlock = () => {
        const wasLocked = state === "dropping";
        state = "done";
        setLive(false);
        detach();
        if (wasLocked) {
          document.documentElement.classList.remove("scroll-locked");
          window.dispatchEvent(new Event("tres:scroll-unlock"));
        }
      };
      // used when the page moves without a gesture we caught: land at once, no lock
      finishDrop.current = () => {
        if (state === "waiting") drop.progress(1);
      };
      function start(e: Event) {
        if (state !== "waiting" && state !== "dropping") return;
        if (window.scrollY > 10) return finishDrop.current?.();
        if (e.type === "wheel") {
          const w = e as WheelEvent;
          if (w.deltaY <= 0 || w.ctrlKey) return; // up, or a trackpad pinch-zoom
        }
        if (e.type === "touchmove" && (e as TouchEvent).touches.length > 1) return;
        if (e.type === "keydown") {
          const k = e as KeyboardEvent;
          if (!SCROLL_KEYS.has(k.key) || k.metaKey || k.ctrlKey || k.altKey) return;
          if ((k.target as Element | null)?.closest?.(TYPING)) return;
        }
        if (e.cancelable) e.preventDefault();
        if (state === "dropping") return;
        state = "dropping";
        setLive(true);
        document.documentElement.classList.add("scroll-locked");
        window.dispatchEvent(new Event("tres:scroll-lock"));
        drop.play(0);
      }
      window.addEventListener("wheel", start, opts);
      window.addEventListener("touchmove", start, opts);
      window.addEventListener("keydown", start, opts);
      // someone who lands further down (an #anchor) skips the show
      if (window.scrollY > 10) drop.progress(1);
      // gsap.context runs a returned function on revert
      return () => {
        finishDrop.current = null;
        detach();
        if (state === "dropping") unlock();
      };
    }, section);
    return () => ctx.revert();
  }, [animated, ageOk]);

  // the word in the hero frame stands on the headline: measure where it starts
  useEffect(() => {
    const box = frame.current;
    const h = title.current;
    if (!box || !h) return;
    const measure = () => {
      // offsets ignore the transforms the copy reveal animates
      let top = 0;
      let el: HTMLElement | null = h;
      while (el && el !== box) {
        top += el.offsetTop;
        el = el.offsetParent as HTMLElement | null;
      }
      layout.current.copyTop = top;
      layout.current.navH = document.querySelector("header")?.getBoundingClientRect().height ?? 64;
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    ro.observe(h);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
  }, []);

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
      <div ref={frame} className="sticky top-0 z-30 flex h-svh min-h-[600px] flex-col justify-end overflow-hidden">
        {/* without WebGL: the 2D bottle */}
        {webgl === false && (
          <div className="absolute inset-0 md:left-auto md:w-[56%]">
            <BottleStage theme="night" className="h-full w-full" fill={0.72} label="TRES-Flasche drehen" />
          </div>
        )}
        {webgl === true && (
          <>
            <SceneView active={near} className="pointer-events-none absolute inset-0">
              <HeroScene pose={pose} stage={stage} layout={layout} quality={quality} live={live && quality === "high"}
                clips={!reduced && !saveData}
                active={near}
              />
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

        {/* impact flash when the bottle lands */}
        <div
          ref={flash}
          aria-hidden
          className="pointer-events-none absolute inset-0 z-20 bg-[radial-gradient(60%_55%_at_50%_55%,rgba(255,236,200,0.9),rgba(224,164,60,0.25)_55%,transparent_80%)] opacity-0 mix-blend-screen"
        />

        {/* opener: brand and product only */}
        {animated && (
          <div
            data-opener-wrap
            className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-4 pb-10 text-center md:pb-12"
          >
            <p data-opener className="t-head invisible text-[clamp(1.05rem,1.6vw,1.4rem)] text-salt-2">
              {brand.claim}
            </p>
            <p data-opener-hint className="t-meta invisible flex flex-col items-center gap-2 text-[0.9rem] text-salt-3">
              Scrollen
              <span aria-hidden className="block h-8 w-px bg-gradient-to-b from-salt-3 to-transparent" />
            </p>
          </div>
        )}

        {/* hero copy, arrives while scrolling */}
        <div className="relative z-30 mx-auto w-full max-w-[1440px] px-5 pb-12 md:px-10 md:pb-20">
          <div data-copy className="max-w-[46rem] md:max-w-[min(46rem,56vw)]">
            <h1 ref={title} className="t-display text-[clamp(2.5rem,min(4.7vw,8.2svh),4.9rem)]">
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
