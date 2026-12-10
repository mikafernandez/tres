"use client";

import { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { signedField } from "./sdf";

export type Letter = {
  /** positions the letter */
  group: THREE.Group;
  /** the letter in plain white (the only layer without photos) */
  white: THREE.Mesh;
  /** portrait facet showing the photo, later the clip; its mask closes onto the letter (uCut 0 → 1) */
  cut: THREE.Mesh | null;
  /** after the cut: the same footage on a letter-sized plane, masked exactly by the glyph */
  fill: THREE.Mesh | null;
  /** crisp white contour on the glyph's edge */
  outline: THREE.Mesh | null;
};

type Glyph = {
  ch: string;
  white: THREE.CanvasTexture;
  outline: THREE.CanvasTexture | null;
  field: THREE.DataTexture | null;
  photo: THREE.Texture | null;
  photoAspect: number;
  w: number; // plane width (scene units)
  h: number; // letter plane height
  th: number; // facet height
  x: number;
  /** where the letter sits inside its facet, in facet uv */
  u0: number;
  u1: number;
  v0: number;
  v1: number;
  fw: number; // facet width (scene units)
  /** the glyph's ink, in scene units relative to the letter's centre */
  ink: { l: number; r: number; t: number; b: number };
};

const PX = 600; // font size in canvas pixels
const CH = 640; // letter canvas height
const FIELD_MAX = 420; // distance field height in pixels (tall facets get a coarser field)

function loadImage(src: string) {
  return new Promise<HTMLImageElement | null>((resolve) => {
    const img = new Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function canvasTexture(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** uv transform so a source of `srcAspect` covers a plane of `planeAspect` */
function coverUv(srcAspect: number, planeAspect: number) {
  const repeat =
    srcAspect > planeAspect ? new THREE.Vector2(planeAspect / srcAspect, 1) : new THREE.Vector2(1, srcAspect / planeAspect);
  return { repeat, offset: new THREE.Vector2((1 - repeat.x) / 2, (1 - repeat.y) / 2) };
}

/** the facet's cover transform, narrowed to the letter's band inside the facet */
function letterUv(t: THREE.Texture, cover: { repeat: THREE.Vector2; offset: THREE.Vector2 }, g: Glyph) {
  t.repeat.set((g.u1 - g.u0) * cover.repeat.x, (g.v1 - g.v0) * cover.repeat.y);
  t.offset.set(g.u0 * cover.repeat.x + cover.offset.x, g.v0 * cover.repeat.y + cover.offset.y);
}

const cutVertex = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const cutFragment = /* glsl */ `
  uniform sampler2D uFill;
  uniform sampler2D uField;
  uniform vec2 uRepeat;
  uniform vec2 uOffset;
  uniform sampler2D uLetter;
  uniform vec2 uLetterU;
  uniform vec2 uLetterV;
  uniform float uCut;
  uniform float uOpacity;
  varying vec2 vUv;
  void main() {
    vec4 fill = texture2D(uFill, vUv * uRepeat + uOffset);
    float d = texture2D(uField, vUv).r;
    // the visible area shrinks from the whole facet (threshold 0) onto the letter (0.5)
    float t = mix(-0.02, 0.5, uCut);
    float w = max(fwidth(d) * 1.2, 0.0015);
    float a = smoothstep(t - w, t + w, d);
    // the coarse field moves the mask; the last stretch lands on the exact letter shape
    vec2 l = vec2((vUv.x - uLetterU.x) / (uLetterU.y - uLetterU.x), (vUv.y - uLetterV.x) / (uLetterV.y - uLetterV.x));
    float crisp = (l.x >= 0.0 && l.x <= 1.0 && l.y >= 0.0 && l.y <= 1.0) ? texture2D(uLetter, l).a : 0.0;
    a = mix(a, crisp, smoothstep(0.82, 1.0, uCut));
    // a darkened photo behind the white letter, a bright one once it is cut out
    vec3 col = fill.rgb * mix(0.62, 1.3, uCut);
    gl_FragColor = vec4(col, a * uOpacity);
    #include <colorspace_fragment>
  }
`;

/** The wordmark as one group per letter. With `images` every letter first stands
 *  in front of its own portrait photo; `uCut` then cuts the photo to the letter's
 *  shape without distorting it. With `videos`, a clip replaces the photo once it plays.
 *  Sized so the whole word is `width` units wide (plus `gap` in the middle), centred on x = 0. */
export default function WordmarkLetters({
  text = "TRES",
  width = 15,
  gap = 0,
  tracking = 0,
  facetHeight = 10,
  facetY = 0,
  color = "#f3f0e7",
  images,
  videos,
  playing = true,
  onReady,
}: {
  text?: string;
  width?: number;
  /** extra space between the two halves of the word */
  gap?: number;
  /** extra space between all letters (scene units); the facets widen to fill it */
  tracking?: number;
  /** height of the photo facets (scene units) and their centre relative to the letters */
  facetHeight?: number;
  facetY?: number;
  color?: string;
  images?: string[];
  /** optional looping clips that replace the photo fill once they play */
  videos?: string[];
  /** pause the clips while the word is off screen */
  playing?: boolean;
  onReady?: (letters: Letter[]) => void;
}) {
  const [glyphs, setGlyphs] = useState<Glyph[]>([]);
  const [clips, setClips] = useState<HTMLVideoElement[]>([]);
  const key = images?.join("|") ?? "";
  const vkey = videos?.join("|") ?? "";

  useEffect(() => {
    let alive = true;
    const list = key ? key.split("|") : [];
    const build = async () => {
      const pics = await Promise.all(list.map(loadImage));
      if (!alive) return;
      const family = getComputedStyle(document.body).fontFamily;
      const probe = document.createElement("canvas").getContext("2d");
      if (!probe) return;
      const setFont = (ctx: CanvasRenderingContext2D) => {
        (ctx as CanvasRenderingContext2D & { fontStretch?: string }).fontStretch = "expanded";
        ctx.font = `900 ${PX}px ${family}`;
      };
      setFont(probe);
      const chars = [...text];
      const adv = chars.map((ch) => probe.measureText(ch).width);
      const total = adv.reduce((a, b) => a + b, 0);
      const scale = width / total;
      const half = (chars.length - 1) / 2;
      let cursor = -total / 2;

      const out = chars.map((ch, i) => {
        const cw = Math.ceil(adv[i]) + 8;
        const pic = pics[i] ?? null;
        const x = (cursor + adv[i] / 2) * scale + (i - half) * tracking + (i < half ? -gap / 2 : gap / 2);
        const trackPx = Math.round(tracking / scale);
        const tileW = cw + trackPx; // the facet fills the letter cell plus its share of the tracking
        cursor += adv[i];

        // the plain white letter
        const wc = document.createElement("canvas");
        wc.width = cw;
        wc.height = CH;
        const wx = wc.getContext("2d")!;
        setFont(wx);
        wx.textBaseline = "alphabetic";
        wx.fillStyle = color;
        wx.fillText(ch, 4, CH * 0.86);

        // the contour: a solid stroke on the glyph's edge, half inside, half outside
        let outline: THREE.CanvasTexture | null = null;
        if (pic) {
          const oc = document.createElement("canvas");
          oc.width = cw;
          oc.height = CH;
          const ox = oc.getContext("2d")!;
          setFont(ox);
          ox.textBaseline = "alphabetic";
          ox.lineJoin = "miter";
          ox.lineWidth = 7;
          ox.strokeStyle = color;
          ox.strokeText(ch, 4, CH * 0.86);
          outline = canvasTexture(oc);
        }

        const tileH = Math.round(facetHeight / scale);
        // letter centre inside the facet canvas (canvas y runs down; the facet centre sits facetY below the letters)
        const letterMid = tileH / 2 + facetY / scale;
        let field: THREE.DataTexture | null = null;
        let photo: THREE.Texture | null = null;
        if (pic) {
          // distance field over the whole facet, the letter where the white letter stands
          const fs = Math.min(0.5, FIELD_MAX / tileH);
          const fw = Math.max(8, Math.round(tileW * fs));
          const fh = Math.max(8, Math.round(tileH * fs));
          const mc = document.createElement("canvas");
          mc.width = fw;
          mc.height = fh;
          const mx = mc.getContext("2d", { willReadFrequently: true })!;
          mx.scale(fs, fs);
          setFont(mx);
          mx.textBaseline = "alphabetic";
          mx.fillStyle = "#fff";
          mx.fillText(ch, 4 + trackPx / 2, letterMid - CH / 2 + CH * 0.86);
          const px = mx.getImageData(0, 0, fw, fh).data;
          const inside = new Uint8Array(fw * fh);
          for (let k = 0; k < fw * fh; k++) inside[k] = px[k * 4 + 3] > 127 ? 1 : 0;
          const sdf = signedField(inside, fw, fh);
          // canvas rows run top-down, texture rows bottom-up
          const data = new Uint8Array(fw * fh * 4);
          for (let y = 0; y < fh; y++)
            for (let xx = 0; xx < fw; xx++) {
              const v = Math.round(sdf[(fh - 1 - y) * fw + xx] * 255);
              const o = (y * fw + xx) * 4;
              data[o] = data[o + 1] = data[o + 2] = v;
              data[o + 3] = 255;
            }
          field = new THREE.DataTexture(data, fw, fh, THREE.RGBAFormat);
          field.magFilter = THREE.LinearFilter;
          field.minFilter = THREE.LinearFilter;
          field.needsUpdate = true;

          photo = new THREE.Texture(pic);
          photo.colorSpace = THREE.SRGBColorSpace;
          photo.anisotropy = 8;
          photo.needsUpdate = true;
        }

        return {
          ch,
          white: canvasTexture(wc),
          outline,
          field,
          photo,
          photoAspect: pic ? pic.naturalWidth / pic.naturalHeight : 1,
          w: cw * scale,
          h: CH * scale,
          th: tileH * scale,
          x,
          // facet uv runs bottom-up: the letter band, from the canvas rows it occupies
          v0: 1 - (letterMid + CH / 2) / tileH,
          v1: 1 - (letterMid - CH / 2) / tileH,
          u0: trackPx / 2 / tileW,
          u1: 1 - trackPx / 2 / tileW,
          fw: tileW * scale,
          ink: (() => {
            const m = probe.measureText(ch);
            const left = -cw / 2 + 4; // the pen position inside the canvas, from its centre
            return {
              l: (left - m.actualBoundingBoxLeft) * scale,
              r: (left + m.actualBoundingBoxRight) * scale,
              t: (CH / 2 - (CH * 0.86 - m.actualBoundingBoxAscent)) * scale,
              b: (CH / 2 - (CH * 0.86 + m.actualBoundingBoxDescent)) * scale,
            };
          })(),
        };
      });
      if (alive) setGlyphs(out);
    };
    // measure once, with the real font
    (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (alive) build();
    });
    return () => {
      alive = false;
    };
  }, [text, width, gap, tracking, facetHeight, facetY, color, key]);

  // free the previous set of textures whenever they are rebuilt or unmounted
  useEffect(
    () => () =>
      glyphs.forEach((g) => {
        g.white.dispose();
        g.outline?.dispose();
        g.field?.dispose();
        g.photo?.dispose();
      }),
    [glyphs],
  );

  // one material per facet, built once per glyph set
  const cutMats = useMemo(
    () =>
      glyphs.map((g) => {
        if (!g.photo || !g.field) return null;
        const { repeat, offset } = coverUv(g.photoAspect, g.fw / g.th);
        return new THREE.ShaderMaterial({
          vertexShader: cutVertex,
          fragmentShader: cutFragment,
          transparent: true,
          depthWrite: false,
          uniforms: {
            uFill: { value: g.photo },
            uField: { value: g.field },
            uRepeat: { value: repeat },
            uOffset: { value: offset },
            uLetter: { value: g.white },
            uLetterU: { value: new THREE.Vector2(g.u0, g.u1) },
            uLetterV: { value: new THREE.Vector2(g.v0, g.v1) },
            uCut: { value: 0 },
            uOpacity: { value: 0 },
          },
        });
      }),
    [glyphs],
  );
  useEffect(() => () => cutMats.forEach((m) => m?.dispose()), [cutMats]);

  // the settled letters: footage masked by the exact glyph, nothing around it
  const fillMats = useMemo(
    () =>
      glyphs.map((g) => {
        if (!g.photo) return null;
        letterUv(g.photo, coverUv(g.photoAspect, g.fw / g.th), g);
        // pure white, linear, premultiplied: alphaMap reads the green channel, so this keeps
        // the interior fully opaque and lets the anti-aliased edge fade instead of ending in a rim
        const mc = document.createElement("canvas");
        const src = g.white.image as HTMLCanvasElement;
        mc.width = src.width;
        mc.height = src.height;
        const mx = mc.getContext("2d")!;
        mx.drawImage(src, 0, 0);
        mx.globalCompositeOperation = "source-in";
        mx.fillStyle = "#ffffff";
        mx.fillRect(0, 0, mc.width, mc.height);
        const mask = new THREE.CanvasTexture(mc);
        mask.colorSpace = THREE.NoColorSpace;
        mask.premultiplyAlpha = true;
        const m = new THREE.MeshBasicMaterial({
          map: g.photo,
          alphaMap: mask,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
          opacity: 0,
        });
        m.color.setScalar(1.3); // same lift as the end of the cut
        return m;
      }),
    [glyphs],
  );
  useEffect(
    () => () =>
      fillMats.forEach((m) => {
        m?.alphaMap?.dispose();
        m?.dispose();
      }),
    [fillMats],
  );

  // one slot per letter, filled by the ref callbacks below
  const letters = useMemo<Letter[]>(
    () => glyphs.map(() => ({ group: null!, white: null!, cut: null, fill: null, outline: null })),
    [glyphs],
  );

  useEffect(() => {
    if (letters.length && letters.every((l) => l.group && l.white)) onReady?.(letters);
  }, [letters, onReady]);

  // clips as fill: muted inline loops, swapped in only once they actually play,
  // so a device that refuses autoplay keeps the photo
  useEffect(() => {
    const list = vkey ? vkey.split("|") : [];
    if (!list.length) return;
    const undo: (() => void)[] = [];
    const els: HTMLVideoElement[] = [];
    cutMats.forEach((mat, i) => {
      const g = glyphs[i];
      const src = list[i];
      if (!mat || !g || !src) return;
      const v = document.createElement("video");
      v.muted = true;
      v.defaultMuted = true;
      v.loop = true;
      v.playsInline = true;
      v.setAttribute("muted", "");
      v.setAttribute("playsinline", "");
      v.preload = "auto";
      v.src = src;
      const tex = new THREE.VideoTexture(v);
      tex.colorSpace = THREE.SRGBColorSpace;
      // a second texture on the same video: its own uv transform for the letter-sized plane
      const texLetter = new THREE.VideoTexture(v);
      texLetter.colorSpace = THREE.SRGBColorSpace;
      const fillMat = fillMats[i];
      const onPlaying = () => {
        const cover = coverUv(v.videoWidth / v.videoHeight || 16 / 9, g.fw / g.th);
        mat.uniforms.uFill.value = tex;
        mat.uniforms.uRepeat.value = cover.repeat;
        mat.uniforms.uOffset.value = cover.offset;
        if (fillMat) {
          letterUv(texLetter, cover, g);
          fillMat.map = texLetter;
          fillMat.needsUpdate = true;
        }
      };
      v.addEventListener("playing", onPlaying, { once: true });
      els.push(v);
      undo.push(() => {
        v.removeEventListener("playing", onPlaying);
        v.pause();
        v.removeAttribute("src");
        v.load();
        tex.dispose();
        texLetter.dispose();
      });
    });
    /* eslint-disable-next-line react-hooks/set-state-in-effect */
    setClips(els);
    return () => undo.forEach((f) => f());
  }, [cutMats, fillMats, glyphs, vkey]);

  useEffect(() => {
    clips.forEach((v) => (playing ? v.play().catch(() => {}) : v.pause()));
  }, [clips, playing]);

  return (
    <group>
      {glyphs.map((g, i) => {
        const slot = letters[i];
        const mat = cutMats[i];
        const fillMat = fillMats[i];
        return (
          <group
            key={`${g.ch}-${i}`}
            ref={(m) => {
              if (!m) return;
              slot.group = m;
              m.userData.baseX = g.x; // the hero pushes the halves apart from here
              m.userData.ink = g.ink; // and lines the word up on its real edges
            }}
            position={[g.x, 0, 0]}
          >
            {mat && (
              <mesh
                ref={(m) => {
                  slot.cut = m;
                }}
                material={mat}
                position={[0, facetY, -0.01]}
              >
                <planeGeometry args={[g.fw, g.th]} />
              </mesh>
            )}
            {fillMat && (
              <mesh
                ref={(m) => {
                  slot.fill = m;
                }}
                material={fillMat}
                visible={false}
              >
                <planeGeometry args={[g.w, g.h]} />
              </mesh>
            )}
            <mesh
              ref={(m) => {
                if (m) slot.white = m;
              }}
            >
              <planeGeometry args={[g.w, g.h]} />
              <meshBasicMaterial map={g.white} transparent depthWrite={false} toneMapped={false} opacity={0} />
            </mesh>
            {g.outline && (
              <mesh
                ref={(m) => {
                  slot.outline = m;
                }}
                position={[0, 0, 0.006]}
              >
                <planeGeometry args={[g.w, g.h]} />
                <meshBasicMaterial map={g.outline} transparent depthWrite={false} toneMapped={false} opacity={0} />
              </mesh>
            )}
          </group>
        );
      })}
    </group>
  );
}
