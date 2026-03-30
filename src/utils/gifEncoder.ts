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

  while (boxes.length < maxColors) {
    // Find largest box by volume
    let bestIdx = 0, bestVol = -1;
    for (let i = 0; i < boxes.length; i++) {
      const b = boxes[i];
      if (b.colors.length < 2) continue;
      const vol = (b.rMax - b.rMin + 1) * (b.gMax - b.gMin + 1) * (b.bMax - b.bMin + 1);
      if (vol > bestVol) { bestVol = vol; bestIdx = i; }
    }
    if (bestVol <= 0) break;

    const box = boxes[bestIdx];
    const rRange = box.rMax - box.rMin;
    const gRange = box.gMax - box.gMin;
    const bRange = box.bMax - box.bMin;

    // Sort along widest channel
    const ch = rRange >= gRange && rRange >= bRange ? 0 : gRange >= bRange ? 1 : 2;
    box.colors.sort((a, b) => a[ch] - b[ch]);

    const mid = Math.floor(box.colors.length / 2);
    boxes.splice(bestIdx, 1, buildBox(box.colors.slice(0, mid)), buildBox(box.colors.slice(mid)));
  }

  return boxes.map(b => {
    let rSum = 0, gSum = 0, bSum = 0;
    for (const c of b.colors) { rSum += c[0]; gSum += c[1]; bSum += c[2]; }
    const n = b.colors.length || 1;
    return [Math.round(rSum / n), Math.round(gSum / n), Math.round(bSum / n)];
  });
}

function nearestColor(palette: number[][], r: number, g: number, b: number): number {
  let best = 0, bestDist = Infinity;
  for (let i = 0; i < palette.length; i++) {
    const dr = r - palette[i][0], dg = g - palette[i][1], db = b - palette[i][2];
    const d = dr * dr + dg * dg + db * db;
    if (d < bestDist) { bestDist = d; best = i; }
  }
  return best;
}

/* ────── LZW Encoder ────── */
function lzwEncode(indexStream: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  const maxTableSize = 4096;

  const output: number[] = [];
  let curBits = 0;
  let curByte = 0;

  function writeBits(code: number, size: number) {
    curByte |= code << curBits;
    curBits += size;
    while (curBits >= 8) {
      output.push(curByte & 0xff);
      curByte >>= 8;
      curBits -= 8;
    }
  }

  // Use a string-based dictionary for speed
  const table = new Map<string, number>();
  function resetTable() {
    table.clear();
    for (let i = 0; i < clearCode; i++) table.set(String(i), i);
    nextCode = eoiCode + 1;
    codeSize = minCodeSize + 1;
  }

  resetTable();
  writeBits(clearCode, codeSize);

  let w = String(indexStream[0]);
  for (let i = 1; i < indexStream.length; i++) {
    const k = String(indexStream[i]);
    const wk = w + ',' + k;
    if (table.has(wk)) {
      w = wk;
    } else {
      writeBits(table.get(w)!, codeSize);
      if (nextCode < maxTableSize) {
        table.set(wk, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        writeBits(clearCode, codeSize);
        resetTable();
      }
      w = k;
    }
  }
  writeBits(table.get(w)!, codeSize);
  writeBits(eoiCode, codeSize);
  if (curBits > 0) output.push(curByte & 0xff);

  return new Uint8Array(output);
}

/* ────── GIF Builder ────── */
function writeU16LE(arr: number[], val: number) {
  arr.push(val & 0xff, (val >> 8) & 0xff);
}

export interface GifFrame {
  imageData: ImageData;
  delay: number; // in centiseconds (1/100 s)
}

export function encodeGif(frames: GifFrame[], width: number, height: number): Blob {
  if (frames.length === 0) throw new Error('No frames');

  const bytes: number[] = [];

  // — Header
  bytes.push(0x47, 0x49, 0x46, 0x38, 0x39, 0x61); // "GIF89a"

  // — Logical Screen Descriptor (no global color table — each frame has local)
  writeU16LE(bytes, width);
  writeU16LE(bytes, height);
  bytes.push(0x70); // packed: no GCT, color res = 8 bits
  bytes.push(0x00); // bg color index
  bytes.push(0x00); // pixel aspect ratio

  // — Application Extension for looping
  bytes.push(0x21, 0xff, 0x0b);
  // "NETSCAPE2.0"
  bytes.push(0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30);
  bytes.push(0x03, 0x01);
  writeU16LE(bytes, 0); // loop count = 0 (infinite)
  bytes.push(0x00); // block terminator

  for (const frame of frames) {
    // Quantise this frame
    const palette = medianCut(frame.imageData.data, 256);
    // Pad palette to power of 2
    const paletteSize = Math.max(4, palette.length); // min 4 for minCodeSize=2
    const paletteBits = Math.ceil(Math.log2(paletteSize));
    const colorTableSize = 1 << paletteBits;
    while (palette.length < colorTableSize) palette.push([0, 0, 0]);

    // Map pixels to indices
    const pixels = frame.imageData.data;
    const indexStream = new Uint8Array(width * height);
    for (let i = 0; i < width * height; i++) {
      const off = i * 4;
      indexStream[i] = nearestColor(palette, pixels[off], pixels[off + 1], pixels[off + 2]);
    }

    // — Graphic Control Extension
    bytes.push(0x21, 0xf9, 0x04);
    bytes.push(0x00); // packed: disposal=none, no transparency
    writeU16LE(bytes, frame.delay);
    bytes.push(0x00); // transparent color index
    bytes.push(0x00); // block terminator

    // — Image Descriptor
    bytes.push(0x2c);
    writeU16LE(bytes, 0); // left
    writeU16LE(bytes, 0); // top
    writeU16LE(bytes, width);
    writeU16LE(bytes, height);
    bytes.push(0x80 | (paletteBits - 1)); // packed: has local color table

    // — Local Color Table
    for (let i = 0; i < colorTableSize; i++) {
      bytes.push(palette[i][0], palette[i][1], palette[i][2]);
    }

    // — Image Data
    const minCodeSize = Math.max(2, paletteBits);
    bytes.push(minCodeSize);
    const lzwData = lzwEncode(indexStream, minCodeSize);

    // Write in sub-blocks of max 255
    let pos = 0;
    while (pos < lzwData.length) {
      const chunk = Math.min(255, lzwData.length - pos);
      bytes.push(chunk);
      for (let j = 0; j < chunk; j++) bytes.push(lzwData[pos + j]);
      pos += chunk;
    }
    bytes.push(0x00); // block terminator
  }

  // — Trailer
  bytes.push(0x3b);

  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}