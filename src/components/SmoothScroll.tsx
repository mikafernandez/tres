"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger } from "@/lib/gsap";

/**
 * Lenis übernimmt das Scrollen, ScrollTrigger liest die Position daraus.
 * Bei `prefers-reduced-motion` bleibt das native Scrollen aktiv.
 */
export default function SmoothScroll() {
  useEffect(() => {
    // reloads start at the top; only an explicit #anchor may land further down
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    if (!location.hash) window.scrollTo(0, 0);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const refresh = () => ScrollTrigger.refresh();
      refresh();
      document.fonts?.ready.then(refresh);
      return;
    }

    // On touch screens Lenis drives the scroll too, so the fixed 3D canvas and the
    // page move in the same frame instead of the canvas trailing the native scroll.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    const lenis = new Lenis({
      duration: 1.05,
      lerp: 0.11,
      wheelMultiplier: 1,
      touchMultiplier: touch ? 1 : 1.6,
      syncTouch: touch,
      syncTouchLerp: 0.085,
      touchInertiaExponent: 1.7,
    });

    lenis.on("scroll", ScrollTrigger.update);

    // the age gate holds the page still until it is answered
    const onAge = () => {
      lenis.start();
      // the scrollbar comes back with the page: pins need the new width
      requestAnimationFrame(() => ScrollTrigger.refresh());
    };
    if (document.documentElement.dataset.age !== "ok") lenis.stop();
    window.addEventListener("tres:age-ok", onAge);
    // the opener holds the page still while the bottle drops in
    const onLock = () => lenis.stop();
    const onUnlock = () => lenis.start();
    window.addEventListener("tres:scroll-lock", onLock);
    window.addEventListener("tres:scroll-unlock", onUnlock);

    const raf = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);

    /* Anker-Links über Lenis laufen lassen */
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement | null)?.closest?.('a[href^="#"]');
      if (!a) return;
      const id = a.getAttribute("href");
      if (!id || id === "#") return;
      const el = document.querySelector(id);
      if (!el) return;
      e.preventDefault();
      const target = el as HTMLElement;
      lenis.scrollTo(target, { offset: -8, duration: 1.1 });
      // keyboard and screen-reader users land where the link points, and the URL says so
      if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
      target.focus({ preventScroll: true });
      history.pushState(null, "", id);
    };
    document.addEventListener("click", onClick);

    /* Erst wenn Schriften und Bilder stehen, stimmen die Höhen -
       sonst rechnet ScrollTrigger mit veralteten Maßen. */
    const refresh = () => ScrollTrigger.refresh();
    refresh();
    document.fonts?.ready.then(refresh);
    window.addEventListener("load", refresh);
    const late = window.setTimeout(refresh, 600);

    return () => {
      window.clearTimeout(late);
      window.removeEventListener("load", refresh);
      document.removeEventListener("click", onClick);
      window.removeEventListener("tres:age-ok", onAge);
      window.removeEventListener("tres:scroll-lock", onLock);
      window.removeEventListener("tres:scroll-unlock", onUnlock);
      gsap.ticker.remove(raf);
      lenis.destroy();
    };
  }, []);

  return null;
}
