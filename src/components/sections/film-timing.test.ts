import { test } from "node:test";
import assert from "node:assert/strict";
import { sceneAt, sceneLocal, SCENE_STEP } from "./film-timing.ts";

test("the first scene is active at the start of the film", () => {
  assert.equal(sceneAt(0), 0);
});

test("re-entering from below lands on the scene under the playhead, not a fixed one", () => {
  assert.equal(sceneAt(0.07), 0);
  assert.equal(sceneAt(0.5), 1);
});

test("the last scene stays active through the finale", () => {
  assert.equal(sceneAt(1), 2);
});

test("a scene's clip runs 0 → 1 across its own stretch of the timeline", () => {
  assert.equal(sceneLocal(0, 0), 0);
  assert.equal(sceneLocal(1, SCENE_STEP - 0.6), 0);
  assert.equal(sceneLocal(1, SCENE_STEP + 3.4), 1);
  const mid = sceneLocal(1, SCENE_STEP + 1.4);
  assert.ok(mid > 0.45 && mid < 0.55, `got ${mid}`);
});
