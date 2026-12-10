import * as THREE from "three";

/* Dimensions from the patent application (mm), same source as lib/bottle.ts.
   Scene units: 1 unit = 10 mm, origin at the centre of the standing surface. */
export const MM = {
  bodyR: 15,
  neckR: 12.5,
  capR: 14.5,
  collarR: 15.1,
  shoulderStart: 45,
  mouth: 55,
  collarTop: 57.4,
  capTop: 71.5,
  lidH: 1.6,
  fillTop: 40,
  innerFloor: 17.2,
  labelBottom: 21.5,
  labelTop: 33,
  chamberDepth: 15.5,
  chamberR: 11.5,
  chamberTilt: 7,
  sealInner: 11.5,
  sealOuter: 13.5,
  sealRecess: 1,
  wall: 0.8, // visually thickened from 0.4 mm so the glass reads on screen
} as const;

export const U = 0.1; // mm -> scene units
export const HEIGHT = MM.capTop * U;

const v = (r: number, y: number) => new THREE.Vector2(r * U, y * U);
const smooth = (t: number) => t * t * (3 - 2 * t);
const tan7 = Math.tan((MM.chamberTilt * Math.PI) / 180);

export function chamberR(y: number) {
  return MM.chamberR - Math.min(MM.chamberDepth, Math.max(0, y)) * tan7;
}

function outerR(y: number) {
  if (y <= MM.shoulderStart) return MM.bodyR;
  const t = Math.min(1, (y - MM.shoulderStart) / (MM.mouth - 2 - MM.shoulderStart));
  return MM.bodyR + (MM.neckR - MM.bodyR) * smooth(t);
}

/** Closed profile of the glass container (solid shell) for LatheGeometry. */
export function glassGeometry(segments = 96) {
  const pts: THREE.Vector2[] = [];
  // underside of the recess roof, from the axis outwards and down the recess wall
  pts.push(v(0, MM.chamberDepth));
  for (let y = MM.chamberDepth; y >= MM.sealRecess; y -= 1.5) pts.push(v(chamberR(y), y));
  pts.push(v(MM.sealInner, MM.sealRecess));
  // sealing ring (1 mm behind the standing ring), then the standing ring and its chamfer
  pts.push(v(MM.sealOuter, MM.sealRecess));
  pts.push(v(MM.sealOuter + 0.4, 0));
  pts.push(v(MM.bodyR - 0.7, 0));
  pts.push(v(MM.bodyR, 1.2));
  // outer wall, shoulder, neck
  for (let y = 4; y <= MM.mouth; y += 1) pts.push(v(outerR(y), y));
  // lip
  pts.push(v(MM.neckR, MM.mouth));
  pts.push(v(MM.neckR - MM.wall * 1.4, MM.mouth));
  // inner wall back down
  for (let y = MM.mouth - 0.5; y >= MM.innerFloor + 1.5; y -= 1)
    pts.push(v(outerR(y) - MM.wall, y));
  pts.push(v(MM.bodyR - MM.wall - 0.6, MM.innerFloor));
  pts.push(v(0, MM.innerFloor));
  return new THREE.LatheGeometry(pts, segments);
}

/** Whole inner volume from the floor to the mouth. The tequila is this volume
 *  cut by a horizontal clipping plane, so its surface stays level when tilted. */
export function innerGeometry(segments = 64) {
  const inset = 0.25;
  const pts = [v(0, MM.innerFloor + inset), v(MM.bodyR - MM.wall - inset - 0.6, MM.innerFloor + inset)];
  for (let y = MM.innerFloor + 1.2; y <= MM.mouth - 0.6; y += 1) pts.push(v(outerR(y) - MM.wall - inset, y));
  pts.push(v(MM.neckR - MM.wall * 1.4 - inset, MM.mouth - 0.6));
  pts.push(v(0, MM.mouth - 0.6));
  return new THREE.LatheGeometry(pts, segments);
}

/** Inner radius used for the liquid level (mm). */
export const INNER_R = MM.bodyR - MM.wall - 0.25;

/** Lime juice standing in the bottom chamber: 5 ml of 5.4 ml, open side faces the foil. */
export function limeGeometry(segments = 48) {
  const inset = 0.3;
  const top = MM.chamberDepth - 1.4; // head space under the recess roof
  const pts = [v(0, MM.sealRecess + 0.15)];
  for (let y = MM.sealRecess + 0.15; y <= top; y += 1.5) pts.push(v(chamberR(y) - inset, y));
  pts.push(v(chamberR(top) - inset, top));
  pts.push(v(0, top));
  return new THREE.LatheGeometry(pts, segments);
}

/** Ribbed cap shell between the collar and the end wall. */
export function capShellGeometry(ribs = 48) {
  const h = (MM.capTop - MM.lidH - MM.collarTop) * U;
  const g = new THREE.CylinderGeometry(MM.capR * U, MM.capR * U, h, ribs * 4, 1, false);
  const pos = g.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const r = Math.hypot(p.x, p.z);
    if (r < 1e-4) continue;
    const a = Math.atan2(p.z, p.x);
    const rib = Math.pow(Math.max(0, Math.cos(a * ribs)), 3); // narrow raised ribs
    const nr = r + rib * 0.035;
    pos.setXYZ(i, (p.x / r) * nr, p.y, (p.z / r) * nr);
  }
  g.computeVertexNormals();
  g.translate(0, (MM.collarTop * U) + h / 2, 0);
  return g;
}

/** Positions of the four dispensing holes (Ø 1.8 mm on a 14 mm pitch circle). */
export const HOLES = [0, 1, 2, 3].map((i) => {
  const a = Math.PI / 4 + (i * Math.PI) / 2;
  return [Math.cos(a) * 7 * U, Math.sin(a) * 7 * U] as const;
});

/** Pseudo-random salt grains packed into the chamber volume (deterministic). */
export function saltGrains(count = 260) {
  const out: { p: THREE.Vector3; r: THREE.Euler; s: number }[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * (MM.capR - 1.6) * U;
    out.push({
      p: new THREE.Vector3(Math.cos(a) * rr, rnd() * 0.65, Math.sin(a) * rr),
      r: new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3),
      s: 0.028 + rnd() * 0.018,
    });
  }
  return out;
}
