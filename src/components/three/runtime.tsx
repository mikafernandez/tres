"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { View } from "@react-three/drei";

type Quality = "high" | "low";
type Runtime = {
  /** null until detected on the client */
  webgl: boolean | null;
  quality: Quality;
  setQuality: (q: Quality) => void;
};

const Ctx = createContext<Runtime>({ webgl: null, quality: "high", setQuality: () => {} });

export function detectWebGL(): boolean {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function RuntimeProvider({ children }: { children: React.ReactNode }) {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const [quality, setQuality] = useState<Quality>("high");

  useEffect(() => {
    // detection only runs in the browser, after hydration
    /* eslint-disable react-hooks/set-state-in-effect */
    setWebgl(detectWebGL());
    if (window.matchMedia("(pointer: coarse)").matches) setQuality("low");
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  const value = useMemo(() => ({ webgl, quality, setQuality }), [webgl, quality]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useRuntime = () => useContext(Ctx);

/** true while the element is inside the viewport or within `margin` of it */
export function useNearViewport(ref: React.RefObject<Element | null>, margin = "50% 0px"): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setNear(e.isIntersecting), { rootMargin: margin });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return near;
}

/** drei View that only mounts its scene while `active`; plain box without WebGL. */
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
  const { webgl } = useRuntime();
  if (!webgl) return <div className={className} {...rest} />;
  return (
    <View className={className} visible={active} {...rest}>
      {active ? children : null}
    </View>
  );
}
