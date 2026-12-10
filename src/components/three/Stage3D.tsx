"use client";

import dynamic from "next/dynamic";
import { useRuntime } from "./runtime";

// three.js stays out of the server render and the first client bundle
const Canvas3D = dynamic(() => import("./Canvas3D"), { ssr: false });

export default function Stage3D() {
  const { webgl } = useRuntime();
  return webgl ? <Canvas3D /> : null;
}
