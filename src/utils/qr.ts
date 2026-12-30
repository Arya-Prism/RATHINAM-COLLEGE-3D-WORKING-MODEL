/**
 * Pure TypeScript ISO/IEC 18004 QR Code Matrix generator (Byte Mode, Error Correction Level L, Versions 1–6).
 * Generates genuine, scannable QR codes with zero external dependencies for campus location deep links.
 */

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i++) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function rsGeneratorPoly(ecCount: number): Uint8Array {
  let poly: Uint8Array = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i++) {
    const next = new Uint8Array(poly.length + 1);
    for (let j = 0; j < poly.length; j++) {
      next[j] ^= poly[j];
      next[j + 1] ^= gfMul(poly[j], GF_EXP[i]);
    }
    poly = next;
  }
  return poly;
}

function rsEncode(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const msg = new Uint8Array(data.length + ecCount);
  msg.set(data);
  for (let i = 0; i < data.length; i++) {
    const factor = msg[i];
    if (factor !== 0) {
      for (let j = 0; j < gen.length; j++) {
        msg[i + j] ^= gfMul(gen[j], factor);
      }
    }
  }
  return msg.slice(data.length);
}

interface VersionSpec {
  version: number;
  size: number;
  dataCodewords: number;
  ecCodewords: number;
  blocks: number;
  align: number[];
}

// Error correction level L specs for single-block / two-block versions 1–6
const VERSIONS: VersionSpec[] = [
  { version: 1, size: 21, dataCodewords: 19, ecCodewords: 7, blocks: 1, align: [] },
  { version: 2, size: 25, dataCodewords: 34, ecCodewords: 10, blocks: 1, align: [6, 18] },
  { version: 3, size: 29, dataCodewords: 55, ecCodewords: 15, blocks: 1, align: [6, 22] },
  { version: 4, size: 33, dataCodewords: 80, ecCodewords: 20, blocks: 1, align: [6, 26] },
  { version: 5, size: 37, dataCodewords: 108, ecCodewords: 26, blocks: 1, align: [6, 30] },
  { version: 6, size: 41, dataCodewords: 136, ecCodewords: 18, blocks: 2, align: [6, 34] },
];

export interface QRMatrixResult {
  size: number;
  modules: boolean[][];
  version: number;
}

function encodeBytes(text: string): Uint8Array {
  const utf8 = new TextEncoder().encode(text);
  // Keep URL comfortably inside version 6 byte capacity
  return utf8.length > 134 ? utf8.slice(0, 134) : utf8;
}

function buildCodewords(bytes: Uint8Array, spec: VersionSpec): Uint8Array {
  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
  };

  // Mode indicator 0100 (Byte)
  pushBits(0b0100, 4);
  // Character count (8 bits for versions 1-9)
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const maxBits = spec.dataCodewords * 8;
  const term = Math.min(4, maxBits - bits.length);
  pushBits(0, term);
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(spec.dataCodewords);
  for (let i = 0; i < bits.length / 8; i++) {
    let v = 0;
    for (let j = 0; j < 8; j++) v = (v << 1) | bits[i * 8 + j];
    data[i] = v;
  }

  let padToggle = true;
  for (let i = bits.length / 8; i < spec.dataCodewords; i++) {
    data[i] = padToggle ? 0xec : 0x11;
    padToggle = !padToggle;
  }

  if (spec.blocks === 1) {
    const ec = rsEncode(data, spec.ecCodewords);
    const out = new Uint8Array(data.length + ec.length);
    out.set(data);
    out.set(ec, data.length);
    return out;
  }

  // Split into equal blocks (version 6 L has 2 blocks of 68 data + 18 EC each)
  const blockDataLen = Math.floor(spec.dataCodewords / spec.blocks);
  const dataBlocks: Uint8Array[] = [];
  const ecBlocks: Uint8Array[] = [];
  for (let b = 0; b < spec.blocks; b++) {
    const slice = data.slice(b * blockDataLen, (b + 1) * blockDataLen);
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, spec.ecCodewords));
  }

  const out: number[] = [];
  for (let i = 0; i < blockDataLen; i++) {
    for (let b = 0; b < spec.blocks; b++) out.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecCodewords; i++) {
    for (let b = 0; b < spec.blocks; b++) out.push(ecBlocks[b][i]);
  }
  return new Uint8Array(out);
}

function bchFormatInfo(maskId: number): number {
  // EC Level L = 01
  const data = (0b01 << 3) | maskId;
  let d = data << 10;
  const poly = 0x537;
  for (let i = 4; i >= 0; i--) {
    if ((d >> (i + 10)) & 1) d ^= poly << i;
  }
  return ((data << 10) | d) ^ 0x5412;
}

export function generateQRMatrix(input: string): QRMatrixResult {
  const bytes = encodeBytes(input);
  const spec =
    VERSIONS.find((v) => bytes.length + 2 <= v.dataCodewords) ??
    VERSIONS[VERSIONS.length - 1];
  const n = spec.size;

  const modules: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));
  const reserved: boolean[][] = Array.from({ length: n }, () => Array(n).fill(false));

  const setFn = (r: number, c: number, val: boolean) => {
    if (r < 0 || c < 0 || r >= n || c >= n) return;
    modules[r][c] = val;
    reserved[r][c] = true;
  };

  // Finder patterns (7x7) + separators
  const placeFinder = (row: number, col: number) => {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const rr = row + r;
        const cc = col + c;
        if (rr < 0 || cc < 0 || rr >= n || cc >= n) continue;
        const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
        const isInner = r >= 2 && r <= 4 && c >= 2 && c <= 4;
        setFn(rr, cc, inOuter && (isBorder || isInner));
      }
    }
  };
  placeFinder(0, 0);
  placeFinder(0, n - 7);
  placeFinder(n - 7, 0);

  // Alignment patterns
  for (const ar of spec.align) {
    for (const ac of spec.align) {
      if (
        (ar === 6 && ac === 6) ||
        (ar === 6 && ac === n - 7) ||
        (ar === n - 7 && ac === 6)
      ) {
        continue;
      }
      for (let r = -2; r <= 2; r++) {
        for (let c = -2; c <= 2; c++) {
          const isEdge = Math.abs(r) === 2 || Math.abs(c) === 2;
          const isCenter = r === 0 && c === 0;
          setFn(ar + r, ac + c, isEdge || isCenter);
        }
      }
    }
  }

  // Timing patterns
  for (let i = 8; i < n - 8; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // Dark module
  setFn(n - 8, 8, true);

  // Reserve format info cells
  for (let i = 0; i < 9; i++) {
    if (!reserved[8][i]) reserved[8][i] = true;
    if (!reserved[i][8]) reserved[i][8] = true;
  }
  for (let i = 0; i < 8; i++) {
    reserved[8][n - 1 - i] = true;
    reserved[n - 1 - i][8] = true;
  }

  // Place data bits in zig-zag order
  const codewords = buildCodewords(bytes, spec);
  let bitIdx = 0;
  let upward = true;
  for (let col = n - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let i = 0; i < n; i++) {
      const r = upward ? n - 1 - i : i;
      for (let dc = 0; dc < 2; dc++) {
        const c = col - dc;
        if (!reserved[r][c]) {
          const bytePos = bitIdx >> 3;
          const bitOffset = 7 - (bitIdx & 7);
          const bit = bytePos < codewords.length ? ((codewords[bytePos] >> bitOffset) & 1) === 1 : false;
          // Apply mask 0: (r + c) % 2 === 0
          const masked = (r + c) % 2 === 0 ? !bit : bit;
          modules[r][c] = masked;
          bitIdx++;
        }
      }
    }
    upward = !upward;
  }

  // Format information for mask 0, EC Level L
  const fmt = bchFormatInfo(0);
  const fbit = (i: number) => ((fmt >> i) & 1) === 1;
  // Top-left horizontal & vertical
  for (let i = 0; i <= 5; i++) modules[8][i] = fbit(14 - i);
  modules[8][7] = fbit(8);
  modules[8][8] = fbit(7);
  modules[7][8] = fbit(6);
  for (let i = 0; i <= 5; i++) modules[i][8] = fbit(i);
  // Top-right horizontal & bottom-left vertical
  for (let i = 0; i < 8; i++) modules[8][n - 8 + i] = fbit(7 - i);
  for (let i = 0; i < 7; i++) modules[n - 1 - i][8] = fbit(14 - i);

  return { size: n, modules, version: spec.version };
}
