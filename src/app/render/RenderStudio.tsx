"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import Bottle, { defaultPose, type BottlePose } from "@/components/three/Bottle";
import Studio from "@/components/three/Studio";
import { HEIGHT } from "@/components/three/geometry";
import type { EditionId } from "@/components/three/textures";
import { editions } from "@/content/product";

type Shot = { edition: EditionId; hat: boolean; view: "front" | "three-quarter" };

function readShot(): Shot {
  const q = new URLSearchParams(window.location.search);
  const edition = (["blanco", "chili", "sangrita", "cristal"].includes(q.get("edition") ?? "") ? q.get("edition") : "blanco") as EditionId;
  return { edition, hat: q.get("hat") === "1", view: q.get("view") === "three-quarter" ? "three-quarter" : "front" };
}

/** One bottle on a transparent canvas in the studio light; capture it with an element screenshot. */
export default function RenderStudio() {
  const [shot, setShot] = useState<Shot | null>(null);
  const pose = useRef<BottlePose>(defaultPose());

  useEffect(() => {
    const s = readShot();
    const item = editions.items.find((e) => e.id === s.edition) ?? editions.items[0];
    Object.assign(pose.current, {
      hat: s.hat ? 1 : 0,
      liquid: item.liquid,
      lime: item.lime,
      spin: s.view === "three-quarter" ? 0.7 : 0,
    });
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setShot(s);
  }, []);

  if (!shot) return null;
  return (
    <main className="grid min-h-svh place-items-center bg-night pt-16">
      <div data-render className="aspect-[3/4] h-[min(88svh,1200px)]">
        <Canvas gl={{ alpha: true, antialias: true, preserveDrawingBuffer: true }} dpr={2}>
          <PerspectiveCamera makeDefault fov={30} position={[0, 0.4, 23]} />
          <Studio tint="#ffd9a0" floor={-HEIGHT / 2 - 0.05} />
          <group rotation={[shot.view === "three-quarter" ? 0.14 : 0, 0, 0]}>
            <Bottle pose={pose} quality="high" edition={shot.edition} glass={shot.edition === "cristal" ? "crystal" : "pet"} withHat={shot.hat} />
          </group>
        </Canvas>
      </div>
    </main>
  );
}
