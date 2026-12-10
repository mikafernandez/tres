# TRES Cinematic Landing – Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the technical patent page with a cinematic startup landing page around a real-time 3D bottle.

**Architecture:** One fixed, transparent, pointer-less R3F canvas on top of the page renders four drei `View`s (Hero, Anatomy, Ritual, Editions), each mounted only near the viewport. GSAP ScrollTrigger tweens a mutable `BottlePose` per section; R3F is advanced from `gsap.ticker` so Lenis and the view scissor stay in sync. Everything else is plain DOM with Tailwind v4.

**Tech Stack:** Next.js 16.3 (App Router), React 19.2, Tailwind v4, GSAP 3.15 (ScrollTrigger, SplitText), Lenis, three 0.187, @react-three/fiber 9.8, @react-three/drei 10.7. Tests: `node --test` (Node 26 strips TS types natively), Playwright MCP for browser checks.

**Spec:** `docs/superpowers/specs/2026-12-10-cinematic-landing-design.md`

## Global Constraints

- Read `node_modules/next/dist/docs/` before using a Next API; `ssr: false` only inside a Client Component.
- All copy lives in `src/content/product.ts`; numbers only from the patent application.
- Colours as tokens in `globals.css` (`night #0c110e`, `night-2 #151d18`, `salt #f3f0e7`, `salt-2 #b9bdb3`, `tequila #e0a43c`, `lime #c8dd4c`, `limestone #e8e4d8`, `ink #141a16`).
- One font: Archivo variable (`wdth` axis). Newsreader is removed.
- Easing `--ease-out: cubic-bezier(0.23,1,0.32,1)`, `--ease-in-out: cubic-bezier(0.77,0,0.175,1)`; never `ease-in`; UI transitions ≤ 300 ms.
- `prefers-reduced-motion`: no Lenis, no pin, no scrub; final states visible.
- Content readable without JS (initial hidden states only set from JS).
- Never push to `origin/main` (Vercel deploys production on push).

## Review Focus

1. **No WebGL / context lost** → hero shows the 2D canvas bottle, anatomy and ritual show their text in final state; no blank holes. (Task 2 test: `detectWebGL()` false path renders fallback.)
2. **Reduced motion** → film shows three stills stacked, no pin spacers, every caption visible. (Task 12 Playwright run with emulated reduced motion.)
3. **Fast scroll / anchor jump past pinned sections** → no stuck pins, bottles unmount, views don't render in wrong place. (Task 12: jump `#liste` then `#top`, screenshot.)
4. **Narrow phone (375 px)** → no horizontal scroll, film captions inside safe area, 3D at low quality. (Task 12 at 375 px: `document.documentElement.scrollWidth === 375`.)
5. **Waitlist with invalid/empty email or offline API** → inline error, button re-enabled. (Task 10 keeps existing route + error branch; Task 12 submits `foo`.)

---

### Task 1: Liquid level math + geometry sanity tests

**Files:**
- Create: `src/components/three/liquid.ts`
- Create: `src/components/three/liquid.test.ts`, `src/components/three/geometry.test.ts`
- Modify: `package.json` (script `"test": "node --test src/**/*.test.ts"`)

**Interfaces:**
- Produces: `fillHeight(axisUpY: number): number` (mm of liquid above the lowest inner point for an axis whose world-up component is `axisUpY ∈ [-1,1]`); `lowestInnerY(bottom: Vec3, top: Vec3, radius: number): number`.

- [ ] Step 1: tests — `fillHeight(1)` ≈ 22.8 (40 − 17.2) ±0.1; `fillHeight(-1)` > `fillHeight(1)` (neck is narrower); `fillHeight(0)` between 18 and 24; `lowestInnerY({y:0},{y:10},1.4)` = 0 for an upright axis and = −1.4 for a horizontal one at y 0. Geometry: lathe volume of `limeGeometry()` ≈ 5 ml (5000 mm³ ±15 %, compute in mm by dividing positions by `U`), `glassGeometry()` has no NaN positions.
- [ ] Step 2: `npm test` → FAIL (module missing).
- [ ] Step 3: implement; `fillHeight` interpolates 22.8 (upright), 20.5 (horizontal), 26 (inverted) with `|axisUpY|`.
- [ ] Step 4: `npm test` → PASS.
- [ ] Step 5: commit `feat(3d): liquid level math with tests`.

### Task 2: 3D runtime (canvas, ticker, quality, mounting)

**Files:**
- Create: `src/components/three/Stage3D.tsx` (client; `dynamic(() => import("./Canvas3D"), { ssr: false })`)
- Create: `src/components/three/Canvas3D.tsx`, `src/components/three/runtime.ts`
- Modify: `src/app/layout.tsx` (mount `<Stage3D />` once, after `<SmoothScroll />`)

**Interfaces:**
- Produces: `useRuntime(): { webgl: boolean | null; quality: "high" | "low" }` (React context, `null` until detected); `detectWebGL(): boolean`; `useNearViewport(ref, margin = "50%"): boolean`; `<SceneView className active>` wrapper = drei `View` that renders children only when `active`.
- Canvas: `position fixed; inset 0; pointer-events none; z-index 20`, `frameloop="never"`, `dpr` `[1, 1.75]` high / `[1, 1.5]` low, `gl={{ alpha: true, antialias: true, localClippingEnabled: true }}`, `eventSource={document.body}`, `eventPrefix="client"`, `<View.Port />`, `<PerformanceMonitor onDecline>` → quality low.
- Ticker: inside Canvas, `gsap.ticker.add(t => advance(t * 1000))` with R3F's `advance` (check signature via context7 before use).
- Quality low when `matchMedia("(pointer: coarse)")` or `PerformanceMonitor` declines.

- [ ] Step 1: implement runtime + Stage3D + Canvas3D.
- [ ] Step 2: `npm run build` passes; dev page loads with no console errors (Playwright MCP `browser_console_messages`).
- [ ] Step 3: commit `feat(3d): shared canvas driven by gsap ticker`.

### Task 3: Bottle completion

**Files:** Modify `src/components/three/Bottle.tsx`, `geometry.ts`; Create `src/components/three/SaltStream.tsx`, `Wordmark3D.tsx`.

**Interfaces:**
- `BottlePose` gains `salt: string`, `glass: "pet" | "crystal"`.
- `<Bottle pose quality wordmark />` unchanged otherwise.
- Liquid = full inner volume (`innerGeometry()`), `clippingPlanes=[plane]`, `side: DoubleSide`; plane constant each frame from Task 1 functions.
- PET: IOR 1.57, thickness 0.3; crystal: IOR 1.52, thickness 0.6, chromaticAberration 0.08.
- `<SaltStream pose />`: ~60 instanced grains falling in world space from the cap top while `saltFlow > 0`.
- `<Wordmark3D text />`: plane with CanvasTexture in the page's Archivo, `wdth 125`, weight 900, placed at z −3 behind the bottle.

- [ ] Step 1: implement; `npm test` still passes.
- [ ] Step 2: Visual check in Hero (Task 5) screenshot: liquid level horizontal at tilt π/2.
- [ ] Step 3: commit.

### Task 4: Tokens, fonts, nav, shell

**Files:** Rewrite `src/app/globals.css`; modify `src/app/layout.tsx` (drop Newsreader, `colorScheme: "dark"`, body `bg-night text-salt`); Create `src/components/Nav.tsx`; keep `SmoothScroll.tsx`.

- Type utilities: `.t-display` (wdth 125, wght 850, tracking −0.03em, lh 0.9), `.t-text` (wdth 100, 17–19 px, lh 1.55), `.t-cap` (wdth 70, wght 600, uppercase, tracking 0.08em, tabular-nums).
- Buttons: `.btn` primary (tequila on night), `.btn-ghost`; `:active scale(.97)` 160 ms; hover behind `(hover:hover) and (pointer:fine)`.
- Grain overlay utility `.grain` (CSS SVG noise, static).
- Nav: wordmark left, `nav.partner` link + `nav.cta` button right, top progress bar scaled by ScrollTrigger.

- [ ] Step 1: implement; `npm run lint` clean. Step 2: commit.

### Task 5: Hero

**Files:** Create `src/components/sections/Hero.tsx`.

- Layout: full viewport; headline lines from `hero.lines` (SplitText line reveal once, 900 ms), lede, two CTAs (`#liste`, `#business`), drag hint.
- 3D: `SceneView` covering the right ~55 % (full width on mobile, headline below); content `<Studio tint="#ffd9a0" />`, `<Wordmark3D text="TRES" />`, `<Bottle />`; idle 0.25 rad/s; pointer drag on the View element with pointer capture, velocity → spin with inertia; ArrowLeft/Right rotate 15° (tabindex 0, aria-label).
- Placeholder: existing `BottleStage` (2D) until `webgl === true`, then fade out 400 ms.

- [ ] Step 1: implement. Step 2: screenshot 1440/375. Step 3: commit.

### Task 6: Film (three situations)

**Files:** Create `src/components/sections/Film.tsx`.

- Pinned container ~400 vh (desktop and mobile), stage 100 svh. Per scene: muted looping `<video>` (`/scenes/<id>.mp4`, `playsInline`, `preload="metadata"`, plays only while its scene is active, poster = `image`), `next/image` still as poster/fallback and for reduced motion, letterbox bars (8 svh top/bottom), caption block bottom-left: `.t-cap` time + place in `grade` colour, `line` + `punch` in display size.
- Timeline (scrub 1): scene image scale 1.12 → 1.0 and x drift; between scenes clip-path `inset(0 0 0 100%)` → `inset(0)` wipe with a 6 px edge in next scene's `grade`; caption lines in/out (y 20 px + opacity, out faster than in).
- Finale frame: three line icons (inline SVG: shaker, shot glass, lime wedge) move together and morph into a bottle silhouette; `film.finale.line`.
- Reduced motion: no pin; scenes stacked as 70 svh blocks, captions static.

- [ ] Step 1: implement. Step 2: screenshots at scene 1/2/3/finale via `window.scrollTo`. Step 3: commit.

### Task 7: Anatomy (exploded view)

**Files:** Create `src/components/sections/Anatomy.tsx`.

- Pinned ~300 vh. Left: `anatomy.title`, `intro`, then a list of `anatomy.parts` where the active one is highlighted (others 35 % opacity); right: `SceneView` with bottle, camera z tuned so explode = 1 fits (≈ 12 units tall).
- Timeline: `explode` 0 → 1 over first 35 %, `spin` +0.7 rad across; active part index = floor(progress × 6); camera orbit 40°.
- Reduced motion / no WebGL: list fully visible, bottle shown exploded statically (or no 3D).

- [ ] Step 1: implement. Step 2: screenshot at 50 %. Step 3: commit.

### Task 8: Ritual

**Files:** Create `src/components/sections/Ritual.tsx`.

- Sticky 3D on one side, three steps (`ritual.steps`, verb in display size) scrolling past on the other. Poses per step: 1 `tilt π, lidOpen 1, saltFlow 1`; 2 `tilt 0, lidOpen 0, capOff 1`; 3 `tilt π·0.85, capOff 1, foilPeel 1`. Pose switches when the step's text crosses viewport centre (ScrollTrigger `onToggle`), bottle eases (pose damping does the motion).

- [ ] Step 1: implement. Step 2: screenshots per step. Step 3: commit.

### Task 9: Editions

**Files:** Create `src/components/sections/Editions.tsx`.

- Tablist (`role="tablist"`, arrow keys, `aria-selected`), clip-path active indicator; panel with name, top/bottom fill, note. Section background transitions to `item.bg` with a radial glow of `item.glow` (450 ms ease). Bottle: pose `liquid`, `lime`, `salt`, `glass` from the item; half-turn spin on change.

- [ ] Step 1: implement. Step 2: Playwright click "Sangrita" → `aria-selected="true"`, screenshot. Step 3: commit.

### Task 10: Business, details, FAQ, closing, footer

**Files:** Create `src/components/sections/Business.tsx`, `Faq.tsx`, `Closing.tsx`, `Footer.tsx` (replace old).

- Business: `limestone` background, `ink` text, statements as big type rows (`big` in display, `rest` text), `how` paragraph, CTA `mailto:` from `contact`, `<details>` with specs table + patent rows + `patent.core`.
- FAQ: `<details name="faq">` accordion (exclusive), `interpolate-size: allow-keywords` + `::details-content` transition as enhancement.
- Closing: two columns: waitlist form (port logic from old `Preorder.tsx` incl. error branch and `role="status"`/`role="alert"`), partner card with `mailto:`.
- Footer: disclaimer, age line, links.

- [ ] Step 1: implement. Step 2: Playwright submit `foo` → alert text; submit valid → status text. Step 3: commit.

### Task 11: Page assembly and cleanup

**Files:** Rewrite `src/app/page.tsx` (Nav, Hero, Film, Anatomy, Ritual, Editions, Business, Faq, Closing, Footer); delete unused old components (`Spine`, `Reveal`, `Reduction`, `Sequence`, `CapSection`, `CapDrawing`, `BaseSection`, `BaseDrawing`, `Specs`, `Editions`, `PatentSection`, `Faq`, `Preorder`, `Footer`, `PartsList`, `Still`, `Ritual`, `Hero`, `Shell` if unused); keep `BottleStage`, `Assets`, `lib/bottle.ts`, `useSpinCanvas`, `frames`, `assets`; update `README.md` sections table + tech; metadata/OG copy in `layout.tsx`.

- [ ] Step 1: implement; `npm run lint && npm run build && npm test` all green. Step 2: commit.

### Task 12: Verification and polish

- [ ] Playwright at 1440, 768, 375: full-page scroll screenshots, console errors = 0, no horizontal overflow.
- [ ] Reduced-motion run (emulate media) and Review Focus items 1–5.
- [ ] Opus review agent: diff vs spec.
- [ ] `unslop` polish pass (direction stays), `humanizer-de` pass on `product.ts` copy.
- [ ] Final commit; do not push.
