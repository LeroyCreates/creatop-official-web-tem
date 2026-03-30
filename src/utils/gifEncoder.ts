/**
 * Minimal GIF89a encoder — pure TypeScript, zero dependencies.
 * Produces looping animated GIFs from an array of ImageData frames.
 *
 * Limitations (by design, to keep bundle tiny):
 *   - Max 256 colors per frame (median-cut quantisation)
 *   - No cross-frame optimisation (each frame is full image)
 */

/* ────── Colour Quantisation (median-cut) ────── */
interface ColorBox {
  colors: Uint8Array[]; // each item is [r, g, b]
  rMin: number; rMax: number;
  gMin: number; gMax: number;
  bMin: number; bMax: number;
}

function buildBox(colors: Uint8Array[]): ColorBox {
  let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0;
  for (const c of colors) {
    if (c[0] < rMin) rMin = c[0]; if (c[0] > rMax) rMax = c[0];
    if (c[1] < gMin) gMin = c[1]; if (c[1] > gMax) gMax = c[1];
    if (c[2] < bMin) bMin = c[2]; if (c[2] > bMax) bMax = c[2];
  }
  return { colors, rMin, rMax, gMin, gMax, bMin, bMax };
}

function medianCut(pixels: Uint8ClampedArray, maxColors: number): number[][] {
  // Sample pixels (skip every Nth for speed on large images)
  const step = Math.max(1, Math.floor(pixels.length / 4 / 10000));
  const samples: Uint8Array[] = [];
  for (let i = 0; i < pixels.length; i += 4 * step) {
    samples.push(new Uint8Array([pixels[i], pixels[i + 1], pixels[i + 2]]));
  }

  let boxes: ColorBox[] = [buildBox(samples)];