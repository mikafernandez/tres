"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { ageGate, brand } from "@/content/product";

const KEY = "tres-age";
const AgeCtx = createContext(false);

/** true once the visitor confirmed they are of age (now or on an earlier visit) */
export const useAgeConfirmed = () => useContext(AgeCtx);

/** Runs before the first paint (see layout.tsx), so returning visitors never see the gate flash. */
export const ageScript =
  // "js": the hero copy stays hidden from the first paint until the opener reveals it
  `document.documentElement.classList.add("js");` +
  `try{if(localStorage.getItem("${KEY}")==="18")document.documentElement.dataset.age="ok"}catch(e){}` +
  // a reload starts at the opener, not wherever the visitor had scrolled to
  `try{history.scrollRestoration="manual"}catch(e){}`;

export function AgeProvider({ children }: { children: React.ReactNode }) {
  const [ok, setOk] = useState(false);
  const [denied, setDenied] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);
  const yes = useRef<HTMLButtonElement>(null);
  const behind = useRef<Element[]>([]);

  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    if (document.documentElement.dataset.age === "ok") {
      setOk(true);
      setGone(true);
      return;
    }
    /* eslint-enable react-hooks/set-state-in-effect */
    // everything behind the dialog is out of reach for keyboard and screen readers
    const els = [...document.body.children].filter((el) => !el.hasAttribute("data-age-gate") && !el.hasAttribute("inert"));
    els.forEach((el) => el.setAttribute("inert", ""));
    behind.current = els;
    yes.current?.focus();
    return () => els.forEach((el) => el.removeAttribute("inert"));
  }, []);

  const confirm = () => {
    try {
      localStorage.setItem(KEY, "18");
    } catch {}
    behind.current.forEach((el) => el.removeAttribute("inert"));
    window.dispatchEvent(new Event("tres:age-ok"));
    setOk(true);
    setLeaving(true);
    document.getElementById("inhalt")?.focus({ preventScroll: true });
    // the CSS hides the gate on data-age="ok"; set it only once the fade is over
    window.setTimeout(() => {
      document.documentElement.dataset.age = "ok";
      setGone(true);
    }, 450);
  };

  return (
    <AgeCtx.Provider value={ok}>
      {children}
      {!gone && (
        <div
          data-age-gate
          role="dialog"
          aria-modal="true"
          aria-labelledby="age-title"
          aria-describedby="age-body"
          data-lenis-prevent
          className={`age-gate fixed inset-0 z-[100] flex overflow-y-auto bg-night px-6 py-10 transition-opacity duration-[450ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
            leaving ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <div className="relative m-auto flex max-w-[34rem] flex-col items-center text-center">
            <p aria-hidden className="t-display text-[clamp(4.5rem,18vw,10rem)] leading-none text-salt">
              {brand.wordmark}
            </p>
            <h2 id="age-title" className="t-head mt-8 text-[clamp(1.5rem,4vw,2.1rem)]">
              {ageGate.title}
            </h2>
            <p id="age-body" aria-live="polite" className="t-text mt-3 text-salt-2">
              {denied ? ageGate.denied : ageGate.body}
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <button ref={yes} type="button" onClick={confirm} className="btn">
                {ageGate.yes}
              </button>
              <button type="button" onClick={() => setDenied(true)} className="btn btn-ghost">
                {ageGate.no}
              </button>
            </div>
            <p className="mt-6 max-w-[26rem] text-[0.88rem] leading-relaxed text-salt-3">{ageGate.fine}</p>
            <noscript>
              <p className="mt-4 text-[0.95rem] text-tequila-lt">Bitte aktiviere JavaScript, um die Seite zu sehen.</p>
            </noscript>
          </div>
        </div>
      )}
    </AgeCtx.Provider>
  );
}
