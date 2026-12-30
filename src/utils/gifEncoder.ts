/**
 * Pure TypeScript GIF89a animated encoder with LZW compression & 256-color quantization.
 * Zero external dependencies — works 100% offline in browser for real animated GIF exports.
 */

function writeString(out: number[], str: string) {
  for (let i = 0; i < str.length; i++) {
    out.push(str.charCodeAt(i) & 0xff);
  }
}

function writeU16LE(out: number[], val: number) {
  out.push(val & 0xff, (val >> 8) & 0xff);
}

/**
 * Builds a uniform 6×6×6 RGB web-safe palette (216 colors) padded to 256 entries
 * with 40 extra grayscale levels for clean skin tones & shadows.
 */
function buildPalette(): { palette: Uint8Array; mapColor: (r: number, g: number, b: number) => number } {
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx * 3] = Math.round((r * 255) / 5);
        palette[idx * 3 + 1] = Math.round((g * 255) / 5);
        palette[idx * 3 + 2] = Math.round((b * 255) / 5);
        idx++;
      }
    }
  }
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i * 255) / 39);
    palette[idx * 3] = v;
    palette[idx * 3 + 1] = v;
    palette[idx * 3 + 2] = v;
    idx++;
  }

  const mapColor = (r: number, g: number, b: number): number => {
    // Fast path for near-neutral pixels to preserve smooth grayscale gradients
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    if (max - min <= 10) {
      const grayIdx = Math.min(39, Math.max(0, Math.round((((r + g + b) / 3) * 39) / 255)));
      return 216 + grayIdx;
    }
    const ri = Math.min(5, Math.max(0, Math.round((r * 5) / 255)));
    const gi = Math.min(5, Math.max(0, Math.round((g * 5) / 255)));
    const bi = Math.min(5, Math.max(0, Math.round((b * 5) / 255)));
    return ri * 36 + gi * 6 + bi;
  };

  return { palette, mapColor };
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): Uint8Array {
  const clearCode = 1 << minCodeSize;
  const eofCode = clearCode + 1;
  let codeSize = minCodeSize + 1;
  let nextCode = eofCode + 1;
  const maxCode = 4096;

  // Dictionary: key = (prefix << 8) | suffix -> code
  const dict = new Int32Array(maxCode * 2);
  dict.fill(-1);
  // Use simple Map for clean collision-free reset
  let table = new Map<number, number>();

  const output: number[] = [];
  let bitBuffer = 0;
  let bitCount = 0;

  const emit = (code: number) => {
    bitBuffer |= code << bitCount;
    bitCount += codeSize;
    while (bitCount >= 8) {
      output.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitCount -= 8;
    }
  };

  emit(clearCode);

  if (indices.length === 0) {
    emit(eofCode);
  } else {
    let prefix = indices[0];
    for (let i = 1; i < indices.length; i++) {
      const k = indices[i];
      const key = (prefix << 8) | k;
      const existing = table.get(key);
      if (existing !== undefined) {
        prefix = existing;
      } else {
        emit(prefix);
        if (nextCode < maxCode) {
          table.set(key, nextCode++);
          if (nextCode > 1 << codeSize && codeSize < 12) {
            codeSize++;
          }
        } else {
          emit(clearCode);
          table = new Map<number, number>();
          nextCode = eofCode + 1;
          codeSize = minCodeSize + 1;
        }
        prefix = k;
      }
    }
    emit(prefix);
    emit(eofCode);
  }

  if (bitCount > 0) {
    output.push(bitBuffer & 0xff);
  }

  return new Uint8Array(output);
}

export interface GifFrameInput {
  rgba: Uint8ClampedArray;
  delayMs: number;
}

export function encodeAnimatedGif(
  width: number,
  height: number,
  frames: GifFrameInput[],
  loopCount = 0
): Uint8Array {
  const safeW = Math.max(1, Math.round(width));
  const safeH = Math.max(1, Math.round(height));
  const { palette, mapColor } = buildPalette();

  const out: number[] = [];

  // Header
  writeString(out, "GIF89a");

  // Logical Screen Descriptor
  writeU16LE(out, safeW);
  writeU16LE(out, safeH);
  // Global Color Table Flag (1) | Color Res (7) | Sort (0) | GCT Size (7 -> 256 colors)
  out.push(0xf7);
  out.push(0x00); // background color index
  out.push(0x00); // pixel aspect ratio

  // Global Color Table (256 * 3 bytes)
  for (let i = 0; i < palette.length; i++) out.push(palette[i]);

  // NETSCAPE 2.0 Application Extension for looping
  out.push(0x21, 0xff, 0x0b);
  writeString(out, "NETSCAPE2.0");
  out.push(0x03, 0x01);
  writeU16LE(out, loopCount);
  out.push(0x00);

  const pixelCount = safeW * safeH;
  const indices = new Uint8Array(pixelCount);

  for (const frame of frames) {
    const delayCs = Math.max(2, Math.round(frame.delayMs / 10));

    // Graphic Control Extension
    out.push(0x21, 0xf9, 0x04);
    out.push(0x04); // disposal method: do not dispose
    writeU16LE(out, delayCs);
    out.push(0x00); // transparent color index
    out.push(0x00);

    // Image Descriptor
    out.push(0x2c);
    writeU16LE(out, 0);
    writeU16LE(out, 0);
    writeU16LE(out, safeW);
    writeU16LE(out, safeH);
    out.push(0x00); // no local color table

    // Quantize RGBA -> 8-bit palette indices
    const rgba = frame.rgba;
    for (let i = 0; i < pixelCount; i++) {
      const o = i * 4;
      indices[i] = mapColor(rgba[o], rgba[o + 1], rgba[o + 2]);
    }

    const minCodeSize = 8;
    const compressed = lzwEncode(indices, minCodeSize);
    out.push(minCodeSize);

    // Sub-blocks (max 255 bytes each)
    let pos = 0;
    while (pos < compressed.length) {
      const chunkLen = Math.min(255, compressed.length - pos);
      out.push(chunkLen);
      for (let j = 0; j < chunkLen; j++) {
        out.push(compressed[pos + j]);
      }
      pos += chunkLen;
    }
    out.push(0x00); // Block terminator
  }

  // GIF Trailer
  out.push(0x3b);
  return new Uint8Array(out);
}
