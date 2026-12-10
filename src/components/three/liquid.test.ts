import { test } from "node:test";
import assert from "node:assert/strict";
import { fillHeight, lowestInnerY } from "./liquid.ts";

test("upright bottle keeps the patent fill height of 22.8 mm", () => {
  assert.ok(Math.abs(fillHeight(1) - 22.8) < 0.1);
});

test("inverted bottle needs a taller column because the neck is narrower", () => {
  assert.ok(fillHeight(-1) > fillHeight(1));
});

test("lying bottle sits between 18 and 24 mm", () => {
  const h = fillHeight(0);
  assert.ok(h > 18 && h < 24, `got ${h}`);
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
