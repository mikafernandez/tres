import { test } from "node:test";
import assert from "node:assert/strict";
import { signedField } from "./sdf.ts";

// 9 × 9 grid with a 3 × 3 "letter" in the middle
const W = 9, H = 9;
const inside = new Uint8Array(W * H);
for (let y = 3; y <= 5; y++) for (let x = 3; x <= 5; x++) inside[y * W + x] = 1;
const f = signedField(inside, W, H);
const at = (x: number, y: number) => f[y * W + x];

test("the letter's middle is above the 0.5 edge level", () => {
  assert.ok(at(4, 4) > 0.5, `got ${at(4, 4)}`);
});

test("pixels outside the letter are below 0.5", () => {
  assert.ok(at(1, 4) < 0.5, `got ${at(1, 4)}`);
});

test("the farthest corner is the lowest value and never negative", () => {
  const min = Math.min(...f);
  assert.equal(at(0, 0), min);
  assert.ok(min >= 0);
});

test("values fall monotonically with distance outside the letter", () => {
  assert.ok(at(2, 4) > at(1, 4) && at(1, 4) > at(0, 4));
});
