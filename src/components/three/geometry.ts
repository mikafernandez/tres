import * as THREE from "three";

/* A classic round 20 ml miniature (the "Klopfer/Feigling" type) with the two TRES chambers:
   salt in the small screw cap under a peel-off top foil, lime juice in the pushed-in base
   under a seal foil. Design values in mm; scene units: 1 unit = 10 mm, origin at the centre
   of the standing surface. Volumes are checked in geometry.test.ts. */
export const MM = {
  bodyR: 13.5,
  wall: 0.8, // visually thickened so the plastic reads on screen
  shoulderStart: 62,
  neckStart: 72,
  neckR: 7.6,
  finishBottom: 79, // thread bead under the cap
  finishR: 8.4,
  mouth: 84,
  capR: 9.6,
  capBottom: 78,
  capTop: 96,
  capPlate: 1.0, // end wall of the cap, the holes go through it
  saltR: 8,
  saltBottom: 85, // welded wall between salt and tequila
  saltTop: 94.5,
  innerFloor: 23.5,
  labelBottom: 28,
  labelTop: 52,
  chamberDepth: 22,
  chamberR: 10.6,
  chamberTilt: 7,
  sealInner: 10.6,
  sealOuter: 12.2,
  sealRecess: 1,
  hatSeat: 78.6, // the straw hat's brim sits at the cap's lower edge, its crown covers the cap
} as const;

export const U = 0.1; // mm -> scene units
export const HEIGHT = MM.capTop * U;

const v = (r: number, y: number) => new THREE.Vector2(r * U, y * U);
const tan7 = Math.tan((MM.chamberTilt * Math.PI) / 180);

export function chamberR(y: number) {
  return MM.chamberR - Math.min(MM.chamberDepth, Math.max(0, y)) * tan7;
}

/** Outer radius of the container at height y (mm): straight body, round S-shoulder, long neck, thread bead. */
export function outerR(y: number) {
  if (y <= MM.shoulderStart) return MM.bodyR;
  if (y < MM.neckStart) {
    const t = (y - MM.shoulderStart) / (MM.neckStart - MM.shoulderStart);
    return MM.neckR + ((MM.bodyR - MM.neckR) * (1 + Math.cos(Math.PI * t))) / 2;
  }
  if (y < MM.finishBottom) return MM.neckR;
  // the thread bead the cap screws onto
  const b = Math.min(1, (y - MM.finishBottom) / 0.8);
  return MM.neckR + (MM.finishR - MM.neckR) * b;
}

/** Inner radius at height y (mm), between the inner floor and the mouth. */
export function innerR(y: number) {
  return Math.max(0, (y < MM.neckStart ? outerR(y) : MM.neckR) - MM.wall);
}

/** Volume of the inner space between two heights, in mm³ (numerical, 0.05 mm steps). */
export function innerVolumeBetween(y0: number, y1: number) {
  const a = Math.max(MM.innerFloor, Math.min(y0, y1));
  const b = Math.min(MM.mouth, Math.max(y0, y1));
  let vol = 0;
  const step = 0.05;
  for (let y = a; y < b; y += step) {
    const r = innerR(Math.min(b, y + step / 2));
    vol += Math.PI * r * r * Math.min(step, b - y);
  }
  return vol;
}

/** The salt chamber in the cap, in mm³. */
export function saltChamberVolume() {
  return Math.PI * MM.saltR * MM.saltR * (MM.saltTop - MM.saltBottom);
}

/** Closed profile of the container (solid shell) for LatheGeometry. */
export function glassGeometry(segments = 96) {
  const pts: THREE.Vector2[] = [];
  // underside of the recess roof, from the axis outwards and down the recess wall
  pts.push(v(0, MM.chamberDepth));
  for (let y = MM.chamberDepth; y >= MM.sealRecess; y -= 1.5) pts.push(v(chamberR(y), y));
  pts.push(v(MM.sealInner, MM.sealRecess));
  // sealing ring (1 mm behind the standing ring), then the standing ring and its chamfer
  pts.push(v(MM.sealOuter, MM.sealRecess));
  pts.push(v(MM.sealOuter + 0.4, 0));
  pts.push(v(MM.bodyR - 0.8, 0));
  pts.push(v(MM.bodyR, 1.4));
  // outer wall, shoulder, neck, thread bead
  for (let y = 3; y <= MM.mouth; y += 0.5) pts.push(v(outerR(y), y));
  // lip
  pts.push(v(MM.finishR - 0.3, MM.mouth));
  pts.push(v(MM.neckR - MM.wall, MM.mouth));
  // inner wall back down
  for (let y = MM.mouth - 0.5; y >= MM.innerFloor + 1.5; y -= 0.5) pts.push(v(innerR(y), y));
  pts.push(v(MM.bodyR - MM.wall - 0.6, MM.innerFloor));
  pts.push(v(0, MM.innerFloor));
  return new THREE.LatheGeometry(pts, segments);
}

/** Whole inner volume from the floor to the mouth. The tequila is this volume
 *  cut by a horizontal clipping plane, so its surface stays level when tilted. */
export function innerGeometry(segments = 64) {
  const inset = 0.25;
  const pts = [v(0, MM.innerFloor + inset), v(MM.bodyR - MM.wall - inset - 0.6, MM.innerFloor + inset)];
  for (let y = MM.innerFloor + 1.2; y <= MM.mouth - 0.6; y += 0.5) pts.push(v(innerR(y) - inset, y));
  pts.push(v(0, MM.mouth - 0.6));
  return new THREE.LatheGeometry(pts, segments);
}

/** The straw hat: crown over the cap, wide brim with a rolled edge, band at the crown's foot.
 *  Local origin at the brim's seat on the axis (place it at MM.hatSeat). */
export function hatGeometry(segments = 72) {
  const crownR = 11.5;
  const crownH = 19.5; // tall enough to clear the cap's top edge (cap top at 17.4 above the seat)
  const crown: THREE.Vector2[] = [];
  // superellipse: steep sides, a gently rounded top that clears the cap's corners
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    crown.push(v(crownR * Math.pow(1 - Math.pow(t, 6), 1 / 6), crownH * t));
  }
  crown.reverse(); // the lathe wants the profile from the axis outwards for outward normals
  const brim: THREE.Vector2[] = [];
  const rIn = crownR - 0.4;
  const rOut = 23;
  for (let i = 0; i <= 20; i++) {
    const r = rIn + ((rOut - 1.5 - rIn) * i) / 20;
    const d = (r - rIn) / (rOut - rIn);
    brim.push(v(r, 0.6 - 1.4 * d * d)); // drooping a little towards the edge
  }
  // the rolled edge curls up and back
  for (let i = 1; i <= 8; i++) {
    const a = (i / 8) * Math.PI;
    brim.push(v(rOut - 1.5 + 1.5 * Math.sin(a), -0.8 + 1.5 * (1 - Math.cos(a))));
  }
  const band = [v(crownR + 0.15, 0.4), v(crownR + 0.12, 3.6)];
  return {
    crown: new THREE.LatheGeometry(crown, segments),
    brim: new THREE.LatheGeometry(brim, segments),
    band: new THREE.LatheGeometry(band, segments),
  };
}

/** Inner radius used for the liquid level (mm). */
export const INNER_R = MM.bodyR - MM.wall - 0.25;

/** Lime juice standing in the bottom chamber (5 ml), open side faces the foil. */
export function limeGeometry(segments = 48) {
  const inset = 0.3;
  const top = MM.chamberDepth - 1.4; // head space under the recess roof
  const pts = [v(0, MM.sealRecess + 0.15)];
  for (let y = MM.sealRecess + 0.15; y <= top; y += 0.5) pts.push(v(chamberR(y) - inset, y));
  pts.push(v(chamberR(top) - inset, top));
  pts.push(v(0, top));
  return new THREE.LatheGeometry(pts, segments);
}

/** Knurled skirt of the small screw cap, from its bottom edge to under the end wall. */
export function capShellGeometry(ribs = 60) {
  const h = (MM.capTop - MM.capPlate - MM.capBottom) * U;
  const g = new THREE.CylinderGeometry(MM.capR * U, MM.capR * U, h, ribs * 4, 1, false);
  const pos = g.attributes.position;
  const p = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    const r = Math.hypot(p.x, p.z);
    if (r < 1e-4) continue;
    const a = Math.atan2(p.z, p.x);
    const rib = Math.pow(Math.max(0, Math.cos(a * ribs)), 3); // fine raised knurl
    const nr = r + rib * 0.025;
    pos.setXYZ(i, (p.x / r) * nr, p.y, (p.z / r) * nr);
  }
  g.computeVertexNormals();
  g.translate(0, MM.capBottom * U + h / 2, 0);
  return g;
}

/** Positions of the four dispensing holes (Ø 1.8 mm on an 8.4 mm pitch circle). */
export const HOLES = [0, 1, 2, 3].map((i) => {
  const a = Math.PI / 4 + (i * Math.PI) / 2;
  return [Math.cos(a) * 4.2 * U, Math.sin(a) * 4.2 * U] as const;
});

/** Pseudo-random salt grains packed into the chamber volume (deterministic). */
export function saltGrains(count = 260) {
  const out: { p: THREE.Vector3; r: THREE.Euler; s: number }[] = [];
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const h = (MM.saltTop - MM.saltBottom) * U * 0.8;
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const rr = Math.sqrt(rnd()) * (MM.saltR - 1) * U;
    out.push({
      p: new THREE.Vector3(Math.cos(a) * rr, rnd() * h, Math.sin(a) * rr),
      r: new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3),
      s: 0.022 + rnd() * 0.014,
    });
  }
  return out;
}
