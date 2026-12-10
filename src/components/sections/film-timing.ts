/* Timeline layout of the film section, in timeline seconds.
   Scene i starts at i * SCENE_STEP; its clip zooms from 0.6 s before that
   for CLIP_SPAN seconds; the wipe to the next scene is centred 0.15 s before it. */

export const SCENE_STEP = 3.4;
export const CLIP_SPAN = 4;
export const FILM_TOTAL = 14.3;
const SCENES = 3;

/** Scene under the playhead for a scroll progress 0…1. */
export function sceneAt(progress: number, total = FILM_TOTAL): number {
  const t = Math.max(0, Math.min(1, progress)) * total;
  let i = 0;
  while (i < SCENES - 1 && t >= (i + 1) * SCENE_STEP - 0.15) i++;
  return i;
}

/** How far scene i's clip has run (0…1) at timeline time t. */
export function sceneLocal(i: number, t: number): number {
  const start = Math.max(0, i * SCENE_STEP - 0.6);
  return Math.max(0, Math.min(1, (t - start) / CLIP_SPAN));
}
