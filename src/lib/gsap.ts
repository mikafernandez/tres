"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Draggable } from "gsap/Draggable";
import { SplitText } from "gsap/SplitText";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, Draggable, SplitText);
  // the iOS address bar resizes the viewport while scrolling; re-measuring every pin then makes the page jump
  ScrollTrigger.config({ ignoreMobileResize: true });
}

/** true, wenn der Nutzer reduzierte Bewegung eingestellt hat */
export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Pins created late (after WebGL detection) shift everything below them:
 *  put all triggers back into page order and measure again. */
export function resortTriggers() {
  ScrollTrigger.sort();
  ScrollTrigger.refresh();
}

export { gsap, ScrollTrigger, Draggable, SplitText };
