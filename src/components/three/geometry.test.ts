import { test } from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { U, MM, HEIGHT, limeGeometry, glassGeometry, innerVolumeBetween, saltChamberVolume, hatGeometry } from "./geometry.ts";
import { fillHeight } from "./liquid.ts";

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

test("lime chamber holds 5 ml", () => {
  const v = volumeMM3(limeGeometry(128));
  assert.ok(Math.abs(v - 5000) < 500, `got ${v.toFixed(0)} mm³`);
});

test("tequila up to the upright fill height is 20 ml", () => {
  const v = innerVolumeBetween(MM.innerFloor, MM.innerFloor + fillHeight(1));
  assert.ok(Math.abs(v - 20000) < 1000, `got ${v.toFixed(0)} mm³`);
});

test("upside down, 20 ml fill the neck and shoulder down to fillHeight(-1)", () => {
  const v = innerVolumeBetween(MM.mouth - fillHeight(-1), MM.mouth);
  assert.ok(Math.abs(v - 20000) < 1500, `got ${v.toFixed(0)} mm³`);
});

test("salt chamber holds about 1.9 ml", () => {
  const v = saltChamberVolume();
  assert.ok(Math.abs(v - 1900) < 300, `got ${v.toFixed(0)} mm³`);
});

test("classic miniature proportions", () => {
  assert.equal(MM.bodyR * 2, 27);
  assert.ok(MM.capR * 2 < 20 && MM.capR * 2 > 17, "small cap");
  assert.ok(MM.mouth - MM.neckStart >= 10, "long neck");
  assert.ok(Math.abs(HEIGHT / U - 96) < 2, `height ${HEIGHT / U}`);
});

test("hat brim is wider than the bottle, crown fits over the cap", () => {
  const { brim, crown } = hatGeometry();
  brim.computeBoundingBox();
  crown.computeBoundingBox();
  assert.ok(brim.boundingBox!.max.x / U > MM.bodyR * 1.5);
  assert.ok(crown.boundingBox!.max.x / U > MM.capR);
});

test("glass profile has no NaN vertices", () => {
  const p = glassGeometry().attributes.position.array as Float32Array;
  assert.ok(p.every((x) => Number.isFinite(x)));
});
