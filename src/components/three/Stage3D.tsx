"use client";

import { Component } from "react";
import dynamic from "next/dynamic";
import { useRuntime } from "./runtime";

// the canvas itself loads after hydration and never server-renders
const Canvas3D = dynamic(() => import("./Canvas3D"), { ssr: false });

/** A renderer or shader error must not take the page down: fall back to the 2D page. */
class WebGLBoundary extends Component<{ onError: () => void; children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: unknown) {
    console.warn("[3d] falling back to 2D:", error);
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export default function Stage3D() {
  const { webgl, setWebgl } = useRuntime();
  if (!webgl) return null;
  return (
    <WebGLBoundary
      onError={() => {
        document.documentElement.classList.add("no-3d");
        setWebgl(false);
      }}
    >
      <Canvas3D />
    </WebGLBoundary>
  );
}
