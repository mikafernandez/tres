import * as THREE from "three";

/* Canvas textures for the bottle: the wraparound paper label and the straw hat's weave. */

export type EditionId = "blanco" | "chili" | "sangrita" | "cristal";

const SALT = "#f3f0e7";
const TEQUILA = "#e0a43c";
const NIGHT = "#0c110e";
// "tres" = three: salt, tequila and the edition's third ingredient
const THIRD: Record<EditionId, string> = {
  blanco: "#c8dd4c",
  chili: "#ff5a2a",
  sangrita: "#b8321f",
  cristal: "#9fd8ff",
};
const NAMES: Record<EditionId, string> = {
  blanco: "Blanco · Mexican Original",
  chili: "Chili",
  sangrita: "Sangrita",
  cristal: "Cristal",
};

/** What a label shows: only facts the site already states. */
export function labelSpec(edition: EditionId) {
  return {
    name: NAMES[edition],
    sub: "Tequila · 20 ml · 38 % vol",
    bands: [SALT, TEQUILA, THIRD[edition]] as [string, string, string],
  };
}

type Ctx = CanvasRenderingContext2D & { fontStretch?: string };

/** Seeded noise, so every render of a label looks the same. */
function grain(ctx: CanvasRenderingContext2D, w: number, h: number, amount: number, seed = 11) {
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * amount;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** The label wraps the body once: TRES front and back, the edition below it, small print on the sides,
 *  and the three bands on a night strip along the bottom edge. */
export function drawLabel(ctx: Ctx, w: number, h: number, edition: EditionId, family: string) {
  const spec = labelSpec(edition);
  ctx.fillStyle = SALT;
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 10);

  const strip = h * 0.2;
  ctx.fillStyle = NIGHT;
  ctx.fillRect(0, h - strip, w, strip);
  const bandH = strip * 0.14;
  spec.bands.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(0, h - strip + strip * 0.2 + i * bandH * 1.9, w, bandH);
  });

  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  for (const x of [w * 0.25, w * 0.75]) {
    ctx.fillStyle = NIGHT;
    ctx.fontStretch = "expanded";
    ctx.font = `900 ${Math.round(h * 0.32)}px ${family}`;
    ctx.fillText("TRES", x, h * 0.48);
    ctx.fontStretch = "normal";
    ctx.font = `600 ${Math.round(h * 0.075)}px ${family}`;
    ctx.fillStyle = "rgba(12,17,14,0.72)";
    ctx.fillText(spec.name, x, h * 0.64);
  }
  // small print on the sides, between the two marks
  ctx.font = `500 ${Math.round(h * 0.06)}px ${family}`;
  ctx.fillStyle = "rgba(12,17,14,0.6)";
  for (const x of [0, w * 0.5, w]) ctx.fillText(spec.sub, x, h * 0.45);
}

/** Plaited straw: rows of short diagonal strands, alternating direction row by row (herringbone).
 *  The lathe UVs run around the hat (u) and along its profile (v), so the rows become rings. */
export function drawStraw(color: CanvasRenderingContext2D, bump: CanvasRenderingContext2D, size: number) {
  let s = 5;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  color.fillStyle = "#c9a564";
  color.fillRect(0, 0, size, size);
  bump.fillStyle = "#404040";
  bump.fillRect(0, 0, size, size);
  const rows = 32;
  const rowH = size / rows;
  const strands = 96;
  const sw = size / strands;
  for (let r = 0; r < rows; r++) {
    const dir = r % 2 === 0 ? 1 : -1;
    for (let k = 0; k < strands + 1; k++) {
      const x = k * sw;
      const y = r * rowH;
      const light = 0.85 + rnd() * 0.3;
      const base = [217, 184, 120].map((c) => Math.min(255, Math.round(c * light)));
      color.fillStyle = `rgb(${base[0]},${base[1]},${base[2]})`;
      const g = Math.round(150 + rnd() * 60);
      bump.fillStyle = `rgb(${g},${g},${g})`;
      for (const ctx of [color, bump]) {
        ctx.beginPath();
        ctx.moveTo(x, y + rowH * 0.1);
        ctx.lineTo(x + sw * 0.9, y + rowH * 0.1);
        ctx.lineTo(x + sw * 0.9 + dir * sw * 0.6, y + rowH * 0.88);
        ctx.lineTo(x + dir * sw * 0.6, y + rowH * 0.88);
        ctx.closePath();
        ctx.fill();
      }
    }
    // the dark seam between two rows
    color.fillStyle = "rgba(90,62,24,0.55)";
    color.fillRect(0, (r + 1) * rowH - rowH * 0.1, size, rowH * 0.12);
    bump.fillStyle = "#101010";
    bump.fillRect(0, (r + 1) * rowH - rowH * 0.1, size, rowH * 0.12);
  }
  grain(color, size, size, 14, 3);
}

/** Label canvas size per quality tier: phones get a quarter of the pixels. */
export function labelSize(quality: "high" | "low") {
  return quality === "high" ? { w: 2048, h: 576 } : { w: 1024, h: 288 };
}

// Built once per edition and tier and shared by every view: switching editions or scrolling a
// scene back into view never redraws a canvas. Four editions × two tiers is the whole set.
const labels = new Map<string, THREE.CanvasTexture>();
let strawSet: { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } | null = null;

/** The edition's label as a shared texture; redrawn once if the real font arrives later. */
export function labelTexture(edition: EditionId, quality: "high" | "low") {
  const key = `${edition}-${quality}`;
  const hit = labels.get(key);
  if (hit) return hit;
  const { w, h } = labelSize(quality);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  const draw = () => {
    const ctx = c.getContext("2d") as Ctx | null;
    if (!ctx) return;
    drawLabel(ctx, w, h, edition, getComputedStyle(document.body).fontFamily);
    tex.needsUpdate = true;
  };
  draw();
  if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(draw);
  labels.set(key, tex);
  return tex;
}

/** Straw colour and bump maps for the hat, shared (512 px: the hat is small on screen). */
export function strawTextures() {
  if (strawSet) return strawSet;
  const size = 512;
  const make = () => {
    const c = document.createElement("canvas");
    c.width = c.height = size;
    return c;
  };
  const cc = make();
  const bc = make();
  const color = cc.getContext("2d");
  const bump = bc.getContext("2d");
  if (color && bump) drawStraw(color, bump, size);
  const map = new THREE.CanvasTexture(cc);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  const bumpMap = new THREE.CanvasTexture(bc);
  bumpMap.wrapS = bumpMap.wrapT = THREE.RepeatWrapping;
  strawSet = { map, bump: bumpMap };
  return strawSet;
}
