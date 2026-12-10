/* Where the tequila surface sits when the bottle is tilted.
   Heights in mm above the lowest point of the inner volume, for 20 ml in the
   27 mm miniature (24.4 ml inner space): 39.5 mm upright (solved from
   innerVolumeBetween, see geometry.test.ts), 51.9 mm upside down because the
   shoulder and neck are narrower than the body, about 19.3 mm lying on its
   side (82 % of a Ø 25.4 mm tube). */

const UPRIGHT = 39.5;
const LYING = 19.3;
const INVERTED = 51.9;

/** Liquid column height for an axis whose world-up component is `axisUpY` (-1…1). */
export function fillHeight(axisUpY: number): number {
  const a = Math.max(-1, Math.min(1, axisUpY));
  const end = a >= 0 ? UPRIGHT : INVERTED;
  return LYING + (end - LYING) * Math.abs(a);
}

type P = { x: number; y: number; z: number };

/** Lowest world-y of a cylinder between two axis end points with the given radius. */
export function lowestInnerY(bottom: P, top: P, radius: number): number {
  const length = Math.hypot(top.x - bottom.x, top.y - bottom.y, top.z - bottom.z) || 1;
  const axisUp = Math.min(1, Math.abs(top.y - bottom.y) / length);
  const side = radius * Math.sqrt(Math.max(0, 1 - axisUp * axisUp));
  return Math.min(bottom.y, top.y) - side;
}

const MM_TO_UNITS = 0.1; // same scale as geometry.ts

/** World-y of the liquid surface. `radiusUnits` is the inner radius of the
 *  unscaled model; `scale` the bottle's world scale; `fill` 1 = full, 0 = drunk. */
export function levelY(bottom: P, top: P, radiusUnits: number, scale: number, fill: number): number {
  const length = Math.hypot(top.x - bottom.x, top.y - bottom.y, top.z - bottom.z) || 1;
  const axisUp = (top.y - bottom.y) / length;
  const empty = fill < 0.02 ? scale : 0; // push the plane clear of the volume
  return lowestInnerY(bottom, top, radiusUnits * scale) + fillHeight(axisUp) * MM_TO_UNITS * scale * fill - empty;
}
