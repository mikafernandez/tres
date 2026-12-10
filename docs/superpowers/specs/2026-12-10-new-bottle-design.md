# TRES: new bottle, straw hat, new label

Status: draft for approval, 2026-12-10. Calls marked **(my call)** are defaults the owner can still overturn.

## Why

The procedural bottle on the site (`src/components/three/geometry.ts`, `Bottle.tsx`) is squat, 30 × 72 mm with a cap almost as wide as the body. It reads as a pharmacy ampoule. The owner wants it to read as a classic 20 ml shot bottle (the "Kleiner Klopfer / Feigling" type of miniature): slimmer, longer neck, small screw cap. It should get more flair from a small straw hat and a better label. The site's 3D bottle is then replaced everywhere.

## Goals

- A new bottle silhouette: slim round body, round shoulder, long neck, small screw cap.
- Both chambers stay, each closed by a seal foil:
  - lime juice in the pushed-in base, under a seal foil with a pull tab (as today)
  - salt in the cap, also under a seal foil (new; see the open question below)
- A small **straw hat** as an optional part of the bottle. It is TRES's own design, not a copy of Sierra's red plastic sombrero. Sierra (Borco) holds a German 3D mark (DPMA 302211144), so the hat must not resemble a red plastic sombrero. Straw also fits the "more natural" idea. The site makes no eco claim unless the owner confirms the material.
- A new wraparound label.
- The new bottle replaces the old one in every 3D section: Hero, Anatomy, Ritual, Editions.

## Non-goals

- No new photos or film clips. The generated scene images and clips show generic bottles and stay as they are.
- The 2D fallback for browsers without WebGL (`BottleStage`, `src/lib/bottle.ts`, sprite frames) is not redrawn in this round. It keeps the old drawing (follow-up).
- No downloadable 3D model and no external model files.

## Anti-goals

- It must not look like Sierra: no red plastic sombrero, no red/black Sierra palette.
- It must not look like medicine: no tall cylindrical vial with a wide flat cap, and no white pharma label.
- No heavier page. Phones must stay smooth, so triangle counts stay in the same range as today and the hat's weave is a texture, not geometry.

## Approaches (decided)

- **A: rebuild procedurally in code. Chosen.** New lathe profiles, cap, hat and label canvas in the existing system. Every pose the sections animate keeps working: explode, lid, cap off, foil peel, salt flow, fill level, tilt, idle spin. The hat is one more part.
- B: a modelled GLB (Blender or AI-generated). Rejected: it would mean rebuilding all the part animations and the liquid clipping, and the page would get heavier.
- C: procedural bottle plus a GLB hat. Rejected: there is no reliable tool here to produce a good hat model, so quality would be a gamble.

## The bottle

Proportions modelled on the common round 20 ml miniature. No official dimensions are published, so the numbers are design values, kept in `MM` as today:

| Part | Today | New |
|---|---|---|
| Body diameter | 30 mm | **26 mm** |
| Overall height with cap | 71.5 mm | **≈ 92 mm** |
| Body (straight wall) | to 45 mm | to **≈ 54 mm** |
| Shoulder | short taper | **round shoulder, ≈ 10 mm** |
| Neck | ≈ 10 mm, Ø 25 mm | **≈ 16 mm long, Ø ≈ 15 mm** |
| Cap | Ø 29 mm, 14 mm high | **Ø ≈ 19 mm (PP18-like), ≈ 14 mm high, fine knurl** |
| Lime chamber (base punt) | Ø 23 mm, 15.5 mm deep, 7° | **5 ml wins: about Ø 20 mm, ≈ 21 mm deep, 7° (the builder tunes the depth until the test reads 5 ml)** |
| Tequila | 20 ml | 20 ml (fill line set so the volume around the punt is 20 ml) |

- Material: the default stays the clear "pet" look, and the Cristal edition keeps the "crystal" glass. Both are reworked for the slimmer shape.
- Base seal foil: the same idea as today (aluminium composite, pull tab), scaled to the new standing ring.
- Volume check: a test computes the lathe volumes. Tequila is 20 ml ± 1, the lime chamber 5 ml ± 0.5, and the salt chamber holds 1.9 ml as the copy says.

## The product change (my call)

This is a real change to the product, not only a new look: TRES moves to a standard 20 ml miniature, as the owner said ("the base dome is already in standard bottles; we only need to develop the foil and a new cap"). All copy that states sizes follows the model. Affected: `anatomy.parts` (the "30-mm-Shotflasche" line and the facts), the specs table ("30 mm, Standring wie Serie", "Innenraum 26 ml", "5,4 ml Bodenkammer"), "30 mm Außendurchmesser wie jede Shotflasche", and the FAQ. New numbers come from the volume test on the model, rounded sensibly. Facts the model doesn't determine (foil peel force, hole size, Sangrita's 12°) stay as they are.

## The cap (my call: foil instead of the hinged lid)

- A small knurled screw cap (≈ 19 mm) holding the salt chamber (≈ 1.9 ml), with four salt holes on top.
- The salt holes are sealed by a **peel-off foil with a pull tab on top of the cap**, mirroring the lime foil on the base. The film-hinge lid goes. The salt and tequila stay separated by the welded wall inside the cap, as today.
- Ritual: peel the top foil → salt (bottle over the back of the hand) → twist the cap off and drink → peel the base foil → lime. The "Klappe" copy in Ritual, Anatomy and FAQ is rewritten to match. Cristal keeps "Siegellack statt Folie" on the base and gets the top foil like the others.
- The pose `lidOpen` is replaced by `topFoil` (0 sealed … 1 peeled). Sections that animate `lidOpen` move to it.

## The straw hat

- A small sombrero-like straw hat: rounded crown, wide flat brim with a slightly rolled edge. Brim Ø ≈ 44 mm, wider than the bottle, which gives it the flair.
- Colours: natural straw (warm pale gold), a hat band in TRES lime (#c8dd4c), optionally a thin tequila-gold stitch. Not red.
- Weave: a procedural canvas texture (spiral/plait pattern on the brim, rings on the crown) plus a slight roughness variation. The geometry is two lathe profiles.
- It sits on the cap and can be lifted off (`pose.hat`: 1 on … 0 off), so the Ritual can take it off before salting.
- **Where it appears (my call):**
  - Hero / title frame: on.
  - Editions: the Blanco edition is presented as "Mexican Original" (display name in the switcher and heading; the label reads "Blanco · Mexican Original") and wears the hat. The other editions have no hat. **(my call)**
  - Anatomy, Ritual, Film finale: no hat. The hat would hide the cap mechanics.

## The label

A paper label wrapped around the body, about 22 mm high, sitting in the lower half of the straight wall:

- Uncoated cream paper (TRES "salt" #f3f0e7) with a faint paper grain, so it doesn't look like a pharma label.
- "TRES" in Archivo, expanded, heavy, in night black, large enough to read on a phone.
- The signature: **three thin horizontal bands** at the label's bottom edge in salt white, tequila gold and lime green ("tres" = three: salt, tequila, lime). The edition varies the colour of the third band (Chili red-orange, Sangrita tomato, Cristal ice blue).
- Small type on the back: the edition name, "Tequila · 20 ml · 38 % vol". Only facts already on the site, nothing new.
- The edition name is drawn into the label, so each edition has its own label texture.

## Motion (my call, as proposed to the owner)

- Hero drop: on impact the hat lifts a few millimetres and settles back with a slight tilt that damps out (about 0.5 s). It shouldn't fly off.
- Ritual: before "Salzen" the hat lifts off and fades. The cap is open after that.
- Editions: switching to Mexican Original, the hat drops onto the cap (≈ 0.4 s, ease-out). Switching away, it lifts off.
- Reduced motion: the hat is simply on or off, with no movement.

## Constraints

- Everything stays in `src/components/three/` (geometry.ts, Bottle.tsx) plus the sections that pose the bottle.
- Hard-coded sizes in sections must follow the new height: `HALF` in Hero.tsx, camera distances and framing in Anatomy, Ritual and Editions, the hero landing and shockwave position.
- The existing tests (`geometry.test.ts`, `liquid.test.ts`) are updated. New tests cover the volumes.
- Phones: same quality tiers as today (`quality: "high" | "low"`). The hat texture is ≤ 1024 px.

## Left to the builder

The exact profile curves, segment counts, the knurl pattern, the weave texture details, the label layout details within the rules above, and the camera framing per section.

## After the bottle: product images (optional second step)

- Stills from the site's own 3D model: a small render page with a studio light setup and soft contact shadow, exporting transparent PNGs (all four editions, with and without the hat, front and three-quarter view). These images match the site exactly and cost no credits.
- Optional: photo-like product shots generated from those renders as references (Seedream via ElevenLabs, ≈ 300 credits each), for decks and social. These shots stay outside the 3D site.

## Tools considered

- drei already ships everything the bottle needs (MeshTransmissionMaterial, Decal, RenderTexture, ContactShadows). No new dependency.
- Straw weave: drawn procedurally on a canvas. tsl-textures needs WebGPU, which the site doesn't use.
- Image-to-3D (TRELLIS.2, Hunyuan3D) could produce a photoreal hat, but it needs an NVIDIA GPU and gives an unrigged mesh. Not used.
