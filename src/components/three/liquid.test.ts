import { test } from "node:test";
import assert from "node:assert/strict";
import { fillHeight, lowestInnerY, levelY } from "./liquid.ts";

test("inverted bottle needs a taller column because the neck is narrower", () => {
  assert.ok(fillHeight(-1) > fillHeight(1));
});

test("lying bottle sits below the body diameter", () => {
  const h = fillHeight(0);
  assert.ok(h > 12 && h < 25, `got ${h}`);
});

test("lowest inner point of an upright axis is its bottom centre", () => {
  assert.equal(lowestInnerY({ x: 0, y: 0, z: 0 }, { x: 0, y: 10, z: 0 }, 1.4), 0);
});

test("lowest inner point of a horizontal axis drops by the radius", () => {
  assert.ok(Math.abs(lowestInnerY({ x: 0, y: 0, z: 0 }, { x: 10, y: 0, z: 0 }, 1.4) + 1.4) < 1e-9);
});

test("a 45 degree axis drops by radius times sin 45", () => {
  const y = lowestInnerY({ x: 0, y: 0, z: 0 }, { x: 5, y: 5, z: 0 }, 1);
  assert.ok(Math.abs(y + Math.SQRT1_2) < 1e-9, `got ${y}`);
});

test("the level plane scales with the bottle", () => {
  // a bottle drawn at 66 % keeps its liquid at 66 % of the column height
  const full = levelY({ x: 0, y: 0, z: 0 }, { x: 0, y: 3.78, z: 0 }, 1.395, 1, 1);
  const small = levelY({ x: 0, y: 0, z: 0 }, { x: 0, y: 3.78 * 0.66, z: 0 }, 1.395, 0.66, 1);
  assert.ok(Math.abs(small - full * 0.66) < 1e-6, `got ${small} vs ${full * 0.66}`);
});

test("an empty bottle puts the level below the inner floor", () => {
  assert.ok(levelY({ x: 0, y: 0, z: 0 }, { x: 0, y: 3.78, z: 0 }, 1.395, 1, 0) < 0);
});
