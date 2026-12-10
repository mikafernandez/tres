import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { U, limeGeometry, glassGeometry, innerGeometry } from "./geometry.ts";

/** Volume of a closed triangle mesh in mm³ (signed tetrahedra). */
function volumeMM3(g: THREE.BufferGeometry) {
  const geo = g.index ? g.toNonIndexed() : g;
  const p = geo.attributes.position;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i).divideScalar(U);
    b.fromBufferAttribute(p, i + 1).divideScalar(U);
    c.fromBufferAttribute(p, i + 2).divideScalar(U);
    v += a.dot(b.clone().cross(c)) / 6;
  }
  return Math.abs(v);
}

test("lime chamber holds about 5 ml", () => {
  const v = volumeMM3(limeGeometry(96));
  assert.ok(Math.abs(v - 5000) / 5000 < 0.15, `got ${v.toFixed(0)} mm³`);
});

test("inner volume up to the mouth holds about 26 ml", () => {
  const v = volumeMM3(innerGeometry(96));
  assert.ok(Math.abs(v - 26000) / 26000 < 0.2, `got ${v.toFixed(0)} mm³`);
});

test("glass profile has no NaN vertices", () => {
  const p = glassGeometry().attributes.position.array as Float32Array;
  assert.ok(p.every((x) => Number.isFinite(x)));
});
