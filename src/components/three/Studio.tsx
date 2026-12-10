"use client";

import { Environment, Lightformer, ContactShadows } from "@react-three/drei";

/** Studio light built from light strips only, so no HDR file is fetched.
 *  `tint` colours the rim strip for the scene the bottle sits in. */
export default function Studio({
  tint = "#ffd9a0",
  shadow = true,
  floor = -3.6,
}: {
  tint?: string;
  shadow?: boolean;
  floor?: number;
}) {
  return (
    <>
      <ambientLight intensity={0.25} />
      <directionalLight position={[3, 6, 4]} intensity={1.6} />
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color={tint} />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={["#050806"]} />
        {/* long vertical softboxes left and right: the classic glass streaks */}
        <Lightformer form="rect" intensity={4} position={[-4, 0, 2]} rotation-y={Math.PI / 2.4} scale={[1.2, 12, 1]} />
        <Lightformer form="rect" intensity={3} position={[4, 0, 1.5]} rotation-y={-Math.PI / 2.4} scale={[0.8, 12, 1]} />
        {/* coloured rim from behind */}
        <Lightformer form="rect" intensity={2.5} color={tint} position={[0, 1, -6]} scale={[10, 3, 1]} />
        {/* top light */}
        <Lightformer form="circle" intensity={2} position={[0, 7, 0]} rotation-x={Math.PI / 2} scale={4} />
      </Environment>
      {shadow && (
        <ContactShadows position={[0, floor, 0]} opacity={0.55} scale={8} blur={2.6} far={4} resolution={512} color="#000000" />
      )}
    </>
  );
}
