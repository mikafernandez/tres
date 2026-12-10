"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { View } from "@react-three/drei";

type Quality = "high" | "low";
type Runtime = {
  /** null until detected on the client; false after a lost context or a renderer error */
  webgl: boolean | null;
  setWebgl: (v: boolean) => void;
  quality: Quality;
  setQuality: (q: Quality) => void;
  /** true once the canvas has drawn its first frame (shaders compiled) */
  ready: boolean;
  setReady: (v: boolean) => void;
};

const Ctx = createContext<Runtime>({
  webgl: null,
  setWebgl: () => {},
  quality: "high",
  setQuality: () => {},
  ready: false,
  setReady: () => {},
});

export function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!c.getContext("webgl2"); // three r187 is WebGL2-only
  } catch {
    return false;
  }
}

export function RuntimeProvider({ children }: { children: React.ReactNode }) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [quality, setQuality] = useState<Quality>("high");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // detection only runs in the browser, after hydration
    /* eslint-disable react-hooks/set-state-in-effect */
    const ok = detectWebGL();
    setWebgl(ok);
    if (!ok) document.documentElement.classList.add("no-3d");
    if (window.matchMedia("(pointer: coarse)").matches) setQuality("low");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const value = useMemo(
    () => ({ webgl, setWebgl, quality, setQuality, ready, setReady }),
    [webgl, quality, ready],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useRuntime = () => useContext(Ctx);

/** true while the element is inside the viewport or within `margin` of it */
export function useNearViewport(ref: React.RefObject<Element | null>, margin = "50% 0px"): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver((entries) => setNear(entries[entries.length - 1].isIntersecting), {
      rootMargin: margin,
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/** drei View for one section. On desktop (high quality) the scene only mounts
 *  near the viewport, because the transmission material renders its buffer
 *  every frame. On phones (low quality) it stays mounted and is just hidden:
 *  remounting would leave a transmission render target behind for every new
 *  camera. Without WebGL it is a plain box. */
export function SceneView({
  className,
  active,
  children,
  ...rest
}: {
  className?: string;
  active: boolean;
  children: React.ReactNode;
} & Omit<React.HTMLAttributes<HTMLDivElement>, "children">) {
  const { webgl, quality } = useRuntime();
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    if (active) setSeen(true);
  }, [active]);
  if (!webgl) return <div className={className} {...rest} />;
  const mounted = quality === "low" ? seen : active;
  return (
    <View className={className} visible={active} {...rest}>
      {mounted ? children : null}
    </View>
  );
}
