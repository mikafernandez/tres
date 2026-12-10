/* Where the tequila surface sits when the bottle is tilted.
   Heights in mm above the lowest point of the inner volume; values follow
   the inner contour: 22.8 mm upright (17.2 → 40), about 20.5 mm lying on
   its side (20 of 26 ml in a Ø 28 mm tube), about 26 mm upside down
   because the shoulder and neck are narrower than the body. */

const UPRIGHT = 22.8;
const LYING = 20.5;
const INVERTED = 26;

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
