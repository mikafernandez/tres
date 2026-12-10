"use client";

import { useEffect, useRef } from "react";
import { brand, nav } from "@/content/product";
import { ScrollTrigger } from "@/lib/gsap";

export default function Nav() {
  const bar = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLElement>(null);

  useEffect(() => {
    const st = ScrollTrigger.create({
      start: 0,
      end: "max",
      onUpdate: (self) => {
        if (bar.current) bar.current.style.transform = `scaleX(${self.progress})`;
        shell.current?.toggleAttribute("data-scrolled", self.scroll() > 40);
      },
    });
    return () => st.kill();
  }, []);

  return (
    <header
      ref={shell}
      className="group fixed inset-x-0 top-0 z-50 transition-[background-color,backdrop-filter] duration-300 data-scrolled:bg-night/70 data-scrolled:backdrop-blur-md"
    >
      <div
        ref={bar}
        aria-hidden
        className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-tequila"
      />
      <nav
        aria-label="Hauptnavigation"
        className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-5 md:px-10"
      >
        <a href="#top" className="t-display text-[1.35rem] tracking-[-0.02em] text-salt" aria-label={`${brand.name}, zum Anfang`}>
          {brand.wordmark}
        </a>
        <div className="flex items-center gap-2 md:gap-5">
          <a
            href={nav.partner.href}
            className="hidden px-2 py-2 text-[0.95rem] text-salt-2 transition-colors hover:text-salt sm:inline"
          >
            {nav.partner.label}
          </a>
          <a href={nav.cta.href} className="btn min-h-10 px-4 text-[0.92rem]">
            {nav.cta.label}
          </a>
        </div>
      </nav>
    </header>
  );
}
