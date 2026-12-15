// Compact Zero-Dependency QR Code Canvas Renderer (Byte Mode, ECC-L, Versions 1-6)
window.WizBat = window.WizBat || {};

(function () {
  // GF(256) tables for Reed-Solomon (primitive poly 0x11d)
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let v = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = v;
    LOG[v] = i;
    v = (v << 1) ^ (v & 0x80 ? 0x11d : 0);
  }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : EXP[LOG[a] + LOG[b]];
  }

  function rsGenerator(ecCount) {
    let poly = [1];
    for (let i = 0; i < ecCount; i++) {
      const next = new Array(poly.length + 1).fill(0);
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], EXP[i]);
      }
      poly = next;
    }
    return poly;
  }

  function rsRemainder(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  // Version specs for ECC-L (1 block for V1..V5, 2 blocks for V6): [version, size, totalDataBytes, ecPerBlock, blocks, alignPos]
  const VERSIONS = [
    [1, 21, 19, 7, 1, []],
    [2, 25, 34, 10, 1, [6, 18]],
    [3, 29, 55, 15, 1, [6, 22]],
    [4, 33, 80, 20, 1, [6, 26]],
    [5, 37, 108, 26, 1, [6, 30]],
    [6, 41, 136, 18, 2, [6, 34]]
  ];

  function encodeQR(text) {
    const bytes = new TextEncoder ? new TextEncoder().encode(text) : Array.from(text).map((c) => c.charCodeAt(0) & 0xff);
    let spec = null;
    for (const s of VERSIONS) {
      if (bytes.length + 2 <= s[2]) { spec = s; break; }
    }
    if (!spec) spec = VERSIONS[VERSIONS.length - 1];
    const [, size, totalData, ecPerBlock, blocks, align] = spec;

    // Bit stream: 0100 (Byte mode), 8-bit length, payload bytes, terminator, pad bytes
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(Math.min(bytes.length, totalData - 2), 8);
    for (let i = 0; i < Math.min(bytes.length, totalData - 2); i++) pushBits(bytes[i], 8);
    pushBits(0, Math.min(4, totalData * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const padBytes = [0xec, 0x11];
    let pi = 0;
    while (bits.length < totalData * 8) {
      pushBits(padBytes[pi & 1], 8);
      pi++;
    }

    const dataBytes = new Uint8Array(totalData);
    for (let i = 0; i < totalData; i++) {
      let b = 0;
      for (let k = 0; k < 8; k++) b = (b << 1) | bits[i * 8 + k];
      dataBytes[i] = b;
    }

    // Split into blocks & interleave data + EC
    const blockLen = totalData / blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < blocks; b++) {
      const slice = dataBytes.subarray(b * blockLen, (b + 1) * blockLen);
      dataBlocks.push(slice);
      ecBlocks.push(rsRemainder(slice, ecPerBlock));
    }
    const finalBytes = [];
    for (let i = 0; i < blockLen; i++) {
      for (let b = 0; b < blocks; b++) finalBytes.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < ecPerBlock; i++) {
      for (let b = 0; b < blocks; b++) finalBytes.push(ecBlocks[b][i]);
    }

    // Build matrix (-1 = empty, 0 = light, 1 = dark) & reserved mask
    const mod = Array.from({ length: size }, () => new Int8Array(size).fill(-1));
    const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
    const setFunc = (r, c, val) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mod[r][c] = val ? 1 : 0;
        isFunc[r][c] = 1;
      }
    };

    // Finder patterns + separators
    const drawFinder = (r0, c0) => {
      for (let dr = -1; dr <= 7; dr++) {
        for (let dc = -1; dc <= 7; dc++) {
          const inOuter = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
          const border = dr === 0 || dr === 6 || dc === 0 || dc === 6;
          const center = dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4;
          setFunc(r0 + dr, c0 + dc, inOuter && (border || center));
        }
      }
    };
    drawFinder(0, 0);
    drawFinder(0, size - 7);
    drawFinder(size - 7, 0);

    // Alignment pattern
    if (align.length >= 2) {
      const r0 = align[align.length - 1];
      const c0 = align[align.length - 1];
      for (let dr = -2; dr <= 2; dr++) {
        for (let dc = -2; dc <= 2; dc++) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFunc(r0 + dr, c0 + dc, dark);
        }
      }
    }

    // Timing patterns
    for (let i = 8; i < size - 8; i++) {
      if (!isFunc[6][i]) setFunc(6, i, i % 2 === 0);
      if (!isFunc[i][6]) setFunc(i, 6, i % 2 === 0);
    }

    // Reserve format info + dark module
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = size - 8; i < size; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    setFunc(size - 8, 8, 1);

    // Place data bits (zigzag) with Mask 0 ((r + c) % 2 === 0)
    let bitIdx = 0;
    const totalBits = finalBytes.length * 8;
    let up = true;
    for (let col = size - 1; col >= 1; col -= 2) {
      if (col === 6) col--;
      for (let k = 0; k < size; k++) {
        const r = up ? size - 1 - k : k;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (!isFunc[r][c]) {
            const bit = bitIdx < totalBits ? (finalBytes[bitIdx >> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
            bitIdx++;
            const masked = ((r + c) & 1) === 0 ? bit ^ 1 : bit;
            mod[r][c] = masked;
          }
        }
      }
      up = !up;
    }

    // Format info for ECC-L (01) + Mask 0 (000) -> 15-bit BCH + XOR 0x5412 = 0x77c4
    // Copy 1 (top-left): bits 14..0 clockwise from (8,0) to (0,8)
    // Copy 2 (bottom-left & top-right): bits 14..8 bottom-up at col 8, bits 7..0 left-to-right at row 8
    const fmt = 0x77c4;
    for (let i = 0; i < 6; i++) setFunc(8, i, (fmt >>> (14 - i)) & 1);
    setFunc(8, 7, (fmt >>> 8) & 1);
    setFunc(8, 8, (fmt >>> 7) & 1);
    setFunc(7, 8, (fmt >>> 6) & 1);
    for (let i = 0; i < 6; i++) setFunc(5 - i, 8, (fmt >>> (5 - i)) & 1);
    for (let i = 0; i < 7; i++) setFunc(size - 1 - i, 8, (fmt >>> (14 - i)) & 1);
    for (let i = 0; i < 8; i++) setFunc(8, size - 8 + i, (fmt >>> (7 - i)) & 1);

    return { size, mod };
  }

  function renderQRToCanvas(canvas, text, pxSize = 200) {
    if (!canvas || !text) return;
    const { size, mod } = encodeQR(text);
    const quiet = 3;
    const total = size + quiet * 2;
    // Exact integer pixels per module so phone cameras scan instantly with zero sub-pixel blur!
    const cell = Math.max(2, Math.floor(pxSize / total));
    const drawSize = cell * total;
    const pad = Math.floor((pxSize - drawSize) / 2);
    canvas.width = pxSize;
    canvas.height = pxSize;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, pxSize, pxSize);
    ctx.fillStyle = '#000000';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (mod[r][c] === 1) {
          ctx.fillRect(pad + (c + quiet) * cell, pad + (r + quiet) * cell, cell, cell);
        }
      }
    }
  }

  window.WizBat.renderQRToCanvas = renderQRToCanvas;
})();
