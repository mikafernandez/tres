"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { film } from "@/content/product";
import { gsap, ScrollTrigger, prefersReducedMotion } from "@/lib/gsap";
import { sceneAt, sceneLocal, SCENE_STEP, FILM_TOTAL } from "./film-timing";

/* Line icons for the finale: shaker, shot glass, lime wedge, and the bottle they become. */
function Shaker() {
  return (
    <svg viewBox="0 0 64 96" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
      <path d="M20 30h24l4 58H16z" />
      <path d="M22 30c0-10 4-18 10-18s10 8 10 18" />
      <circle cx="28" cy="20" r="1.6" fill="currentColor" />
      <circle cx="36" cy="20" r="1.6" fill="currentColor" />
      <circle cx="32" cy="15" r="1.6" fill="currentColor" />
    </svg>
  );
}
function ShotGlass() {
  return (
    <svg viewBox="0 0 64 96" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
      <path d="M14 26h36l-6 62H20z" />
      <path d="M17 48h30" />
    </svg>
  );
}
function Lime() {
  return (
    // the wedge reaches y 100: the box is taller than 96 so its rind isn't clipped
    <svg viewBox="0 0 96 104" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
      <path d="M10 62a38 38 0 0 0 76 0z" />
      <path d="M18 62a30 30 0 0 0 60 0" />
      <path d="M48 62v28M48 62 27 83M48 62l21 21" />
    </svg>
  );
}
function BottleIcon() {
  // the miniature: small knurled cap, long neck, round shoulder, label, pushed-in base
  return (
    <svg viewBox="0 0 64 140" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" aria-hidden>
      <rect x="22" y="4" width="20" height="18" rx="2" />
      <path d="M26 22v18c0 6-16 10-16 22v72h44V62c0-12-16-16-16-22V22" />
      <path d="M10 82h44M10 110h44" />
      <path d="M22 134c0-8 4-12 10-12s10 4 10 12" />
    </svg>
  );
}

export default function Film() {
  const root = useRef<HTMLElement>(null);
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    if (prefersReducedMotion()) return setReduced(true);
    const el = root.current;
    if (!el) return;

    const ctx = gsap.context(() => {
      const scenes = gsap.utils.toArray<HTMLElement>("[data-scene]");
      const media = gsap.utils.toArray<HTMLElement>("[data-media]");
      const caps = gsap.utils.toArray<HTMLElement>("[data-caption]");
      const edges = gsap.utils.toArray<HTMLElement>("[data-edge]");
      const videos = gsap.utils.toArray<HTMLVideoElement>("video");
      const icons = gsap.utils.toArray<HTMLElement>("[data-icon]");

      // one source per clip, picked here so nothing loads twice:
      // large screens get the 1080p upscales, phones the lighter 720p clips
      const hd = window.matchMedia("(min-width: 1024px)").matches;
      videos.forEach((v, i) => {
        const id = v.dataset.clip;
        if (!id) return;
        v.preload = i === 0 ? "auto" : "metadata";
        v.src = hd ? `/scenes/${id}-hd.mp4` : `/scenes/${id}.mp4`;
        v.load();
      });
      gsap.set(scenes.slice(1), { clipPath: "inset(0% 0% 0% 100%)" });
      gsap.set(caps.slice(1), { autoAlpha: 0, y: 24 });
      gsap.set("[data-bar]", { scaleY: 0 });
      gsap.set("[data-finale]", { autoAlpha: 0 });
      gsap.set("[data-finale-line]", { autoAlpha: 0, y: 20 });
      gsap.set("[data-bottle-icon]", { autoAlpha: 0, scale: 0.85 });
      const spread = Math.min(150, window.innerWidth * 0.26);
      gsap.set(icons, { xPercent: -50, yPercent: -50, x: (i: number) => (i - 1) * spread });

      /* Clips loop on their own where the browser lets them. Only an explicit refusal
         (NotAllowedError: iOS low-power mode, data saver) switches them to follow the
         scroll instead, since seeking is allowed where playback is not. An AbortError
         from a quick scroll or a buffering clip is not a refusal. */
      let mode: "play" | "scrub" = "play";
      let active = -1;
      let last = 0; // timeline progress, i.e. what is on screen
      const scrub = (progress: number) => {
        if (mode !== "scrub" || active < 0) return;
        const v = videos[active];
        if (!v || !v.duration || v.seeking) return;
        const target = sceneLocal(active, progress * FILM_TOTAL) * (v.duration - 0.05);
        if (Math.abs(v.currentTime - target) > 1 / 30) v.currentTime = target;
      };
      const toScrub = () => {
        if (mode === "scrub") return;
        mode = "scrub";
        el.dataset.videoMode = "scrub";
        videos.forEach((v) => {
          v.pause();
          if (!v.duration) v.load(); // low-power mode may not have fetched metadata yet
        });
        scrub(last);
      };
      // a seek that was skipped while another was running catches up here
      const catchUp = () => scrub(last);
      videos.forEach((v) => {
        v.addEventListener("seeked", catchUp);
        v.addEventListener("loadedmetadata", catchUp);
      });
      const play = (i: number) => {
        if (i === active) return;
        active = i;
        if (mode === "scrub") return;
        videos.forEach((v, j) => {
          if (j !== i) return v.pause();
          v.play().catch((e: DOMException) => {
            if (e?.name === "NotAllowedError" && active === j) toScrub();
          });
        });
      };
      const update = (progress: number) => {
        last = progress;
        play(sceneAt(progress, FILM_TOTAL));
        scrub(progress);
      };

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        // the timeline lags the scroll by `scrub: 1`; clips follow what is on screen
        onUpdate: () => update(tl.progress()),
        scrollTrigger: {
          trigger: el,
          start: "top top",
          end: "+=480%", // the finale got longer; the scenes keep their scroll speed
          pin: "[data-stage]",
          scrub: 1,
          onToggle: (self) => {
            if (self.isActive) update(tl.progress());
            else {
              active = -1;
              videos.forEach((v) => v.pause());
            }
          },
        },
      });

      tl.to("[data-bar]", { scaleY: 1, duration: 0.6, ease: "power2.out" }, 0);
      media.forEach((m, i) => {
        const at = i * SCENE_STEP;
        tl.fromTo(m, { scale: 1.16, xPercent: i % 2 ? 2 : -2 }, { scale: 1, xPercent: 0, duration: 4 }, Math.max(0, at - 0.6));
        if (i > 0) {
          tl.to(scenes[i], { clipPath: "inset(0% 0% 0% 0%)", duration: 0.9, ease: "power2.inOut" }, at - 0.6)
            .fromTo(edges[i], { left: "100%", autoAlpha: 1 }, { left: "0%", duration: 0.9, ease: "power2.inOut" }, at - 0.6)
            .to(edges[i], { autoAlpha: 0, duration: 0.2 }, at + 0.3)
            .to(caps[i - 1], { autoAlpha: 0, y: -16, duration: 0.35 }, at - 0.8)
            .to(caps[i], { autoAlpha: 1, y: 0, duration: 0.5, ease: "power2.out" }, at + 0.1);
        }
      });
      tl.to(caps[2], { autoAlpha: 0, y: -16, duration: 0.35 }, 9.4)
        .to("[data-finale]", { autoAlpha: 1, duration: 0.6 }, 9.6)
        // the three things hold a moment, then slowly come together into the bottle
        .to(icons, { x: 0, autoAlpha: 0, scale: 0.7, duration: 1.5, ease: "power2.inOut" }, 10.6)
        .to("[data-bottle-icon]", { autoAlpha: 1, scale: 1, duration: 0.8, ease: "power3.out" }, 11.9)
        .to("[data-finale-line]", { autoAlpha: 1, y: 0, duration: 0.8, ease: "power3.out" }, 12.3)
        .to({}, { duration: 1.2 });
      if (process.env.NODE_ENV !== "production" && Math.abs(tl.duration() - FILM_TOTAL) > 0.01)
        console.warn("[film] timeline length changed; update FILM_TOTAL", tl.duration());
      // gsap.context runs a returned function on revert
      return () =>
        videos.forEach((v) => {
          v.removeEventListener("seeked", catchUp);
          v.removeEventListener("loadedmetadata", catchUp);
        });
    }, el);

    // late-loading media must not shift the pin
    const refresh = () => ScrollTrigger.refresh();
    window.addEventListener("load", refresh);
    return () => {
      window.removeEventListener("load", refresh);
      ctx.revert();
    };
  }, []);

  if (reduced) {
    return (
      <section aria-label={film.label} className="bg-night">
        {film.scenes.map((s) => (
          <figure key={s.id} className="relative h-[70svh] min-h-[420px] overflow-hidden">
            <Image src={s.image} alt={s.alt} fill sizes="100vw" className="object-cover" />
            <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-night/90 to-transparent px-5 pt-24 pb-10 md:px-10">
              <p className="t-cap text-[0.8rem]" style={{ color: s.grade }}>
                {s.time} · {s.place}
              </p>
              <p className="t-head mt-3 max-w-[40rem] text-[clamp(1.6rem,3.4vw,2.8rem)]">
                {s.line} <span className="text-salt-2">{s.punch}</span>
              </p>
            </figcaption>
          </figure>
        ))}
        <p className="t-display px-5 py-24 text-center text-[clamp(2.2rem,5vw,4.5rem)] md:px-10">{film.finale.line}</p>
      </section>
    );
  }

  return (
    <section ref={root} aria-label={film.label} className="relative bg-black">
      <div data-stage className="grain relative h-svh w-full overflow-hidden">
        {film.scenes.map((s, i) => (
          <div key={s.id} data-scene className="absolute inset-0" style={{ zIndex: i + 1 }}>
            <div data-media className="absolute inset-0 will-change-transform">
              <video
                className="h-full w-full object-cover"
                muted
                loop
                playsInline
                preload="none"
                poster={s.image}
                data-clip={s.id}
                aria-hidden
              />
            </div>
            {/* readable caption zone */}
            <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(0,0,0,0.72)_0%,rgba(0,0,0,0.25)_45%,transparent_70%),linear-gradient(0deg,rgba(0,0,0,0.6),transparent_40%)]" />
            <div
              data-edge
              aria-hidden
              className="invisible absolute inset-y-0 w-[3px] -translate-x-1/2"
              style={{ background: s.grade }}
            />
          </div>
        ))}

        {/* the whole story in reading order for screen readers; the animated layers below are decoration */}
        <ol className="sr-only">
          {film.scenes.map((s) => (
            <li key={s.id}>
              {s.time}, {s.place}: {s.line} {s.punch}
            </li>
          ))}
          <li>{film.finale.line}</li>
        </ol>

        {/* captions above all scenes */}
        <div aria-hidden className="absolute inset-x-0 bottom-[12svh] z-10 mx-auto max-w-[1440px] px-5 md:bottom-[16svh] md:px-10">
          <div className="relative min-h-[11rem] md:min-h-[13rem]">
            {film.scenes.map((s) => (
              <div key={s.id} data-caption className="absolute inset-x-0 bottom-0 max-w-[44rem]">
                <p className="t-cap flex items-center gap-3 text-[0.78rem] md:text-[0.85rem]" style={{ color: s.grade }}>
                  <span className="inline-block size-2 rounded-full" style={{ background: s.grade }} aria-hidden />
                  {s.time}
                  <span className="text-salt-2">{s.place}</span>
                </p>
                <p className="t-display mt-4 text-[clamp(2rem,4.6vw,4.4rem)]">{s.line}</p>
                <p className="t-head mt-3 text-[clamp(1.2rem,2vw,1.8rem)]" style={{ color: s.grade }}>
                  {s.punch}
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* finale: three things become one */}
        <div data-finale aria-hidden className="absolute inset-0 z-20 grid place-items-center bg-night">
          <div className="flex flex-col items-center">
            <div className="relative grid h-40 w-64 place-items-center text-salt md:h-52">
              <span data-icon className="absolute top-1/2 left-1/2 block h-24 w-16 md:h-32 md:w-20"><Shaker /></span>
              <span data-icon className="absolute top-1/2 left-1/2 block h-24 w-16 md:h-32 md:w-20"><ShotGlass /></span>
              <span data-icon className="absolute top-1/2 left-1/2 block h-24 w-24 md:h-32 md:w-32"><Lime /></span>
              <span data-bottle-icon className="block h-36 w-20 text-tequila md:h-48 md:w-24"><BottleIcon /></span>
            </div>
            <p data-finale-line className="t-display mt-10 px-5 text-center text-[clamp(2.4rem,6vw,5.5rem)]">
              {film.finale.line}
            </p>
          </div>
        </div>

        {/* letterbox */}
        <div data-bar aria-hidden className="absolute inset-x-0 top-0 z-30 h-[9svh] origin-top bg-black" />
        <div data-bar aria-hidden className="absolute inset-x-0 bottom-0 z-30 h-[9svh] origin-bottom bg-black" />
      </div>
    </section>
  );
}
