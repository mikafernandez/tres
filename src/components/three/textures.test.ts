import { test } from "node:test";
import assert from "node:assert/strict";
import { labelSpec } from "./textures.ts";

test("third band follows the edition", () => {
  assert.deepEqual(labelSpec("chili").bands, ["#f3f0e7", "#e0a43c", "#ff5a2a"]);
  assert.equal(labelSpec("blanco").bands[2], "#c8dd4c");
  assert.equal(labelSpec("sangrita").bands[2], "#b8321f");
  assert.equal(labelSpec("cristal").bands[2], "#9fd8ff");
});

test("blanco reads Mexican Original, every label carries only site facts", () => {
  assert.equal(labelSpec("blanco").name, "Blanco · Mexican Original");
  assert.equal(labelSpec("chili").name, "Chili");
  assert.equal(labelSpec("cristal").sub, "Tequila · 20 ml · 38 % vol");
});

test("phones get a smaller label canvas", async () => {
  const { labelSize } = await import("./textures.ts");
  assert.deepEqual(labelSize("high"), { w: 2048, h: 576 });
  assert.deepEqual(labelSize("low"), { w: 1024, h: 288 });
});
