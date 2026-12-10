# New Bottle, Straw Hat and Label Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the squat ampoule-like 3D bottle with a classic 20 ml miniature (slim body, long neck, small cap with a top seal foil), add an optional straw hat and a new edition-aware label, and carry the change through every section and the copy.

**Architecture:** Everything stays procedural. `geometry.ts` holds the new dimensions and lathe profiles, plus a volume helper the tests and `liquid.ts` use. A new `textures.ts` draws the label and the straw weave on canvases. `Bottle.tsx` swaps the hinged lid for a top foil and gains a hat part. Two new pose fields drive them: `topFoil` and `hat`. The sections and `product.ts` follow.

**Tech Stack:** three 0.187, @react-three/fiber 9, drei 10, GSAP, Next 16, node:test.

**Spec:** `docs/superpowers/specs/2026-12-10-new-bottle-design.md`

## Global Constraints

- 1 scene unit = 10 mm (`U = 0.1`), origin at the centre of the standing surface, as today.
- Body Ø 27 mm (`bodyR 13.5`), long neck, cap Ø ≈ 19 mm. Total height with cap ≈ 96 mm. *(Ruling: the spec's ≈ 92 mm can't hold 20 ml plus a 5 ml punt at Ø 26, so the body grows to Ø 27 × 62 mm.)*
- Tequila 20 ml ± 1, lime chamber 5 ml ± 0.5, salt chamber 1.9 ml ± 0.3, all checked by tests.
- The hat is not red and doesn't resemble a red plastic sombrero: natural straw, a lime band (#c8dd4c).
- The label is cream paper (#f3f0e7), "TRES" in Archivo expanded 900 in night (#0c110e), and three bands at the bottom edge: salt white, tequila gold (#e0a43c), and a third band per edition (Blanco lime #c8dd4c, Chili #ff5a2a, Sangrita #b8321f, Cristal #9fd8ff).
- Label small type uses only facts already on the site: edition name, "Tequila · 20 ml · 38 % vol".
- No new dependencies. The hat texture is ≤ 1024 px. Triangle counts stay in today's range, and the quality tiers stay.
- Reduced motion: the hat is simply on or off, with no movement.
- Copy is German and gets a humanizer-de pass. Code and commits are in English.

## Review Focus

- Liquid level when tilted (Ritual tips the bottle to 0.9 π): the surface must stay inside the glass and must not show above the neck. `liquid.ts` constants are derived from the new profile (Task 1 test).
- Explode view in Anatomy: the parts must stay inside the frame on 1280×720 and must not reach under the nav (the camera is re-framed in Task 4, checked visually).
- Phones (low quality): the hat and label textures must not stall the first frame. They are created once per mount and disposed on unmount (Task 3).
- Editions switching quickly between Blanco and others: the hat must not get stuck half on. It eases towards `pose.hat`, as the other pose fields do.
- Hero drop on wide and narrow screens: the bottle is taller now, so landing height, shockwave and the gap between R and E must still clear (Hero uses `HEIGHT` from geometry, not a hard-coded 3.575).

---

### Task 1: New dimensions, profiles and volumes

**Files:**
- Modify: `src/components/three/geometry.ts`
- Modify: `src/components/three/liquid.ts`
- Test: `src/components/three/geometry.test.ts`, `src/components/three/liquid.test.ts`

**Interfaces:**
- Produces: `MM` with the new values below. `HEIGHT` (scene units, cap top). `outerR(yMM)` and `innerR(yMM)` exported. `innerVolumeBetween(y0MM, y1MM): number` in mm³. `glassGeometry`, `innerGeometry`, `limeGeometry`, `capShellGeometry(ribs)` (knurled, new radius). `saltChamberVolume(): number` (mm³). `hatGeometry(): { crown: LatheGeometry; brim: LatheGeometry; band: LatheGeometry }`. `HOLES` on a smaller pitch circle (r 4.2 mm, Ø 1.8 holes). `saltGrains(count)` fits the new chamber.
- `liquid.ts` keeps its API (`fillHeight`, `lowestInnerY`, `levelY`). Its constants UPRIGHT, LYING and INVERTED are recomputed for the new profile.

New `MM` (design values, mm): `bodyR 13.5, wall 0.8, shoulderStart 62, neckStart 72, neckR 7.6, mouth 84, finishR 8.4 (thread bead 81–84), capR 9.6, capBottom 80, capTop 96, saltBottom 85, saltTop 94.5, innerFloor 23, chamberR 10, chamberDepth 21, chamberTilt 7, sealRecess 1, sealInner 10, sealOuter 11.8, labelBottom 30, labelTop 52, fillTop = innerFloor + UPRIGHT`. Shoulder: a smooth quarter-round from bodyR at 62 to neckR at 72.

- [ ] **Step 1: Write the failing tests** in `geometry.test.ts` (keep `volumeMM3`)

```ts
test("lime chamber holds 5 ml", () => {
  const v = volumeMM3(limeGeometry(128));
  assert.ok(Math.abs(v - 5000) < 500, `got ${v.toFixed(0)} mm³`);
});
test("tequila up to the upright fill height is 20 ml", () => {
  const v = innerVolumeBetween(MM.innerFloor, MM.innerFloor + fillHeight(1));
  assert.ok(Math.abs(v - 20000) < 1000, `got ${v.toFixed(0)} mm³`);
});
test("salt chamber holds about 1.9 ml", () => {
  assert.ok(Math.abs(saltChamberVolume() - 1900) < 300);
});
test("classic miniature proportions", () => {
  assert.equal(MM.bodyR * 2, 27);
  assert.ok(MM.capR * 2 < 20 && MM.capR * 2 > 17);          // small cap
  assert.ok(MM.mouth - MM.neckStart >= 10);                  // long neck
  assert.ok(Math.abs(HEIGHT / U - 96) < 2);
});
test("hat brim is wider than the bottle, crown fits the cap", () => {
  const { brim, crown } = hatGeometry();
  brim.computeBoundingBox(); crown.computeBoundingBox();
  assert.ok(brim.boundingBox!.max.x / U > MM.bodyR * 1.5);
  assert.ok(crown.boundingBox!.max.x / U > MM.capR);
});
```
In `liquid.test.ts`: replace the old upright and inverted numbers with `innerVolumeBetween`-based checks. Inverted: the volume from the mouth down over `fillHeight(-1)` is 20 ml ± 1.5.

- [ ] **Step 2: Run them, expect failures:** `npm test` → FAIL (`innerVolumeBetween` not exported, old dimensions).
- [ ] **Step 3: Implement** the new `MM`, profiles and helpers. `innerVolumeBetween` integrates π·innerR(y)² in 0.25 mm steps. Tune `chamberDepth` and `chamberR` until the lime test passes, then set UPRIGHT and INVERTED in `liquid.ts` from `innerVolumeBetween` (bisection run once, values hard-coded with a comment). LYING ≈ 0.5 + the area fraction of the body cylinder; an approximation with a comment is fine. The hat is three lathe profiles: crown (rounded dome Ø 22, 12 high), brim (Ø 46, flat with a 2 mm rolled edge, slight down-curve) and band (a ring 3 mm high at the crown base).
- [ ] **Step 4: Run** `npm test` → all pass.
- [ ] **Step 5: Commit** `feat(bottle): classic 20 ml miniature profile, volumes and hat geometry`.

### Task 2: Label and straw textures

**Files:**
- Create: `src/components/three/textures.ts`
- Test: `src/components/three/textures.test.ts`

**Interfaces:**
- Produces: `labelSpec(edition: EditionId): { name: string; sub: string; bands: [string, string, string] }`, where `EditionId = "blanco" | "chili" | "sangrita" | "cristal"`. `drawLabel(ctx, w, h, spec, family)`, `drawStraw(ctx, size)`. `makeLabelTexture(edition): THREE.CanvasTexture` and `makeStrawTextures(): { map, bump }` (browser only, redrawn after `document.fonts.ready`).

- [ ] **Step 1: Failing test**

```ts
test("third band follows the edition", () => {
  assert.deepEqual(labelSpec("chili").bands, ["#f3f0e7", "#e0a43c", "#ff5a2a"]);
  assert.equal(labelSpec("blanco").bands[2], "#c8dd4c");
});
test("blanco reads Mexican Original", () => {
  assert.equal(labelSpec("blanco").name, "Blanco · Mexican Original");
  assert.equal(labelSpec("cristal").sub, "Tequila · 20 ml · 38 % vol");
});
```
- [ ] **Step 2:** `npm test` → FAIL.
- [ ] **Step 3: Implement.**
  - Label canvas: 2048 × 512, wrapping the body once. "TRES" appears twice, front and back, with the edition name and the sub line on the sides. Faint paper grain from seeded noise.
  - Straw: 1024², a spiral plait for the brim (concentric braided rows) and a matching bump map. Warm pale gold (#d9b878 to #b8924f). The lathe UVs run radially, so the rows render as rings.
- [ ] **Step 4:** `npm test` → pass.
- [ ] **Step 5: Commit** `feat(bottle): edition labels and straw weave textures`.

### Task 3: Bottle component, top foil and hat

**Files:**
- Modify: `src/components/three/Bottle.tsx`

**Interfaces:**
- Consumes: Task 1 and 2 exports.
- Produces: `BottlePose` without `lidOpen`, with `topFoil: number` (0 sealed … 1 peeled) and `hat: number` (0 off … 1 on), both 0 in `defaultPose()`. Props: `edition?: EditionId` (default "blanco"; it picks the label). `HALF` derives from `HEIGHT`.

- [ ] **Step 1:** Remove the lid group and the `lidOpen` damping. Add:
  - A top foil disc with a pull tab on the cap top. It peels by hinging the disc on its tab edge (rotation.x = topFoil · 2.6) and fades past 0.8.
  - The hat group on the cap, with the crown seated on the cap top. Its damped value `c.hat` sets `position.y = (1 − c.hat) · 1.2` and `visible = c.hat > 0.01`. Under reduced motion the section sets it without tweening.
  - A knurled cap shell, a thread-bead collar, a label cylinder at `labelBottom…labelTop` (r = bodyR + 0.06) with `makeLabelTexture(edition)`, and the explode offsets rescaled to the new heights (hat +3.6, foil top +2.4, shell +1.6, salt +1.0, base foil −2.0, lime −1.1).
  - Hat material: `meshStandardMaterial` with straw `map` + `bumpMap`, roughness 0.85; the band in lime, roughness 0.6.
- [ ] **Step 2:** Dispose the new geometries and textures in the existing cleanup effects.
- [ ] **Step 3: Verify:** `npx tsc --noEmit` is clean (it fails until the sections stop using `lidOpen`, which is Task 4, so run it at the end of Task 4) and `npm test` passes.
- [ ] **Step 4: Commit** together with Task 4 (one buildable change).

### Task 4: Sections follow the new bottle

**Files:**
- Modify: `src/components/sections/Hero.tsx`, `Anatomy.tsx`, `Ritual.tsx`, `Editions.tsx`, `Film.tsx` (BottleIcon svg only)

**Interfaces:**
- Consumes: `topFoil`, `hat`, `edition`, `HEIGHT`.

- [ ] **Step 1: Hero.** `HALF = HEIGHT / 2` imported, and the pose starts with `hat: 1`. On impact, add a hat hop to the drop timeline at `hit`: `pose.hat` 1 → 0.82 → 1 over 0.5 s (power2.out back). Re-check the landing Y and scale so the bottle plus hat fits between the nav and the claim on 1512×780, 1280×720 and 390×844.
- [ ] **Step 2: Anatomy.** `lidOpen` → `topFoil` (step 0 shows the foil peeled: 1, others 0.35). The hat stays 0. Re-frame the camera so the exploded parts fit the pinned 3D cell on 1280×720.
- [ ] **Step 3: Ritual.** The poses become: salt `{ topFoil: 1, tilt: 0.9π, saltFlow: 1, capOff: 0, … }`, drink `{ topFoil: 1, capOff: 1, … }`, lime unchanged except `topFoil: 1`. The hat is 0 throughout. Re-frame the camera for the taller bottle.
- [ ] **Step 4: Editions.** Pass `edition={item.id}`. `pose.hat` is 1 for Blanco and 0 otherwise (tween 0.4 s ease-out, set directly under reduced motion). The switcher shows `item.title ?? item.name` (Task 5 adds `title: "Mexican Original"` to Blanco). Re-frame the camera.
- [ ] **Step 5: Film.** Redraw the `BottleIcon` svg path as the new silhouette (long neck, small cap).
- [ ] **Step 6: Verify:** `npx tsc --noEmit && npm run lint && npm test` all clean. Then Playwright screenshots of hero, anatomy (step 3), ritual (salt, drink, lime), editions (Blanco, Chili) at 1512×780 and 390×844. Each one shows the whole bottle, nothing under the nav, and the liquid inside the glass.
- [ ] **Step 7: Commit** `feat(bottle): classic miniature with top foil, straw hat and new label across all sections`.

### Task 5: Copy follows the product

**Files:**
- Modify: `src/content/product.ts`

- [ ] **Step 1:** Update the copy (German) to the new design. Numbers come from Task 1:
  - anatomy `lid` part → "Deckelfolie": a peel-off foil with a tab over the four salt holes. Pulling it is a pull along the axis, so it puts 0 Nm on the thread. Fact "0 Nm".
  - tequila part: "in einer klassischen 27-mm-Miniatur".
  - ritual step texts: foil off and salt / cap off and drink / base foil off and lime.
  - business "30 mm" → "27 mm"; the specs table (outer Ø 27 mm, height 96 mm "84 plus 12 mm", inner volume from `innerVolumeBetween(innerFloor, mouth)` rounded, base chamber from the lime test); the "Losbrechmoment" sub line refers to the foil; `how` mentions sealing the top foil; the FAQ answers about the lid are rewritten around the top foil.
  - Blanco gets `title: "Mexican Original"`, and its note mentions the hat. Don't invent material claims: write "Strohhut", not "nachhaltig".
- [ ] **Step 2:** Run a humanizer-de pass over the changed strings only.
- [ ] **Step 3:** `npm test && npx tsc --noEmit`, then commit `content: copy follows the miniature bottle and the top foil`.

### Task 6: Review, deploy, product stills

- [ ] **Step 1:** A fresh Opus review of the whole diff against the spec and the Review Focus. Fix Critical and Important findings with a test where testable.
- [ ] **Step 2:** `npm run build`, push to main, wait for the Vercel deployment and check it live (gate, hero drop, editions with hat).
- [ ] **Step 3: Product stills.** Add `src/app/render/page.tsx` (`robots: noindex`, not linked). It shows one transparent canvas with studio light and a contact shadow, taking the query `?edition=&hat=&view=front|three-quarter`. Capture PNGs with Playwright into `public/renders/` (4 editions × hat on/off for Blanco × 2 views). Commit and push.
