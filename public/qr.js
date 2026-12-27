/* Pure JavaScript ISO/IEC 18004 QR Code SVG Generator (ECC Level M, Byte Mode, Versions 1-4) */
"use strict";

window.RenesansQR = (() => {
  // GF(256) exp/log tables with primitive polynomial 0x11d
  const EXP = new Uint8Array(512);
  const LOG = new Uint8Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    EXP[i] = x;
    LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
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

  function rsEncode(data, ecCount) {
    const gen = rsGenerator(ecCount);
    const res = new Uint8Array(ecCount);
    for (const byte of data) {
      const factor = byte ^ res[0];
      res.copyWithin(0, 1);
      res[ecCount - 1] = 0;
      for (let j = 0; j < ecCount; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  // Version specs for ECC Level M: [size, dataBytes, ecPerBlock, blocks, alignPositions]
  const VERSIONS = [
    null,
    { size: 21, data: 16, ec: 10, blocks: 1, align: [] },
    { size: 25, data: 28, ec: 16, blocks: 1, align: [6, 18] },
    { size: 29, data: 44, ec: 26, blocks: 1, align: [6, 22] },
    { size: 33, data: 64, ec: 18, blocks: 2, align: [6, 26] }
  ];

  function pickVersion(byteLen) {
    for (let v = 1; v < VERSIONS.length; v++) {
      // 4 bits mode + 8 bits len + 8*byteLen + 4 bits terminator <= data*8
      if (byteLen + 2 <= VERSIONS[v].data) return v;
    }
    return 4;
  }

  function buildCodewords(bytes, spec) {
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4); // Byte mode
    pushBits(bytes.length, 8);
    for (const b of bytes) pushBits(b, 8);
    const capBits = spec.data * 8;
    pushBits(0, Math.min(4, capBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const data = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      data.push(b);
    }
    const pads = [0xEC, 0x11];
    let p = 0;
    while (data.length < spec.data) {
      data.push(pads[p & 1]);
      p++;
    }
    const perBlock = spec.data / spec.blocks;
    const dataBlocks = [];
    const ecBlocks = [];
    for (let b = 0; b < spec.blocks; b++) {
      const slice = data.slice(b * perBlock, (b + 1) * perBlock);
      dataBlocks.push(slice);
      ecBlocks.push(rsEncode(slice, spec.ec));
    }
    const out = [];
    for (let i = 0; i < perBlock; i++) {
      for (let b = 0; b < spec.blocks; b++) out.push(dataBlocks[b][i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (let b = 0; b < spec.blocks; b++) out.push(ecBlocks[b][i]);
    }
    return out;
  }

  function createMatrix(size) {
    return {
      size,
      modules: Array.from({ length: size }, () => new Uint8Array(size)),
      isFunc: Array.from({ length: size }, () => new Uint8Array(size))
    };
  }

  function setFunc(m, r, c, val) {
    if (r >= 0 && r < m.size && c >= 0 && c < m.size) {
      m.modules[r][c] = val ? 1 : 0;
      m.isFunc[r][c] = 1;
    }
  }

  function drawFinder(m, row, col) {
    for (let r = -1; r <= 7; r++) {
      for (let c = -1; c <= 7; c++) {
        const inBox = r >= 0 && r <= 6 && c >= 0 && c <= 6;
        const dark = inBox && (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        setFunc(m, row + r, col + c, dark);
      }
    }
  }

  function drawAlign(m, row, col) {
    for (let r = -2; r <= 2; r++) {
      for (let c = -2; c <= 2; c++) {
        const dark = Math.max(Math.abs(r), Math.abs(c)) !== 1;
        setFunc(m, row + r, col + c, dark);
      }
    }
  }

  function formatBits(mask) {
    // ECC M = 00
    let data = (0b00 << 3) | mask;
    let rem = data << 10;
    for (let i = 14; i >= 10; i--) {
      if (rem & (1 << i)) rem ^= 0x537 << (i - 10);
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function placeFormat(m, mask) {
    const bits = formatBits(mask);
    const n = m.size;
    for (let i = 0; i <= 5; i++) setFunc(m, 8, i, (bits >>> i) & 1);
    setFunc(m, 8, 7, (bits >>> 6) & 1);
    setFunc(m, 8, 8, (bits >>> 7) & 1);
    setFunc(m, 7, 8, (bits >>> 8) & 1);
    for (let i = 9; i < 15; i++) setFunc(m, 14 - i, 8, (bits >>> i) & 1);

    for (let i = 0; i < 8; i++) setFunc(m, n - 1 - i, 8, (bits >>> i) & 1);
    for (let i = 8; i < 15; i++) setFunc(m, 8, n - 15 + i, (bits >>> i) & 1);
    setFunc(m, n - 8, 8, 1);
  }

  function maskFn(mask, r, c) {
    switch (mask) {
      case 0: return (r + c) % 2 === 0;
      case 1: return r % 2 === 0;
      case 2: return c % 3 === 0;
      case 3: return (r + c) % 3 === 0;
      case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
      case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
      case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
      default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
    }
  }

  function encodeMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text || ""))).slice(0, 60);
    const ver = pickVersion(bytes.length);
    const spec = VERSIONS[ver];
    const codewords = buildCodewords(bytes, spec);
    const m = createMatrix(spec.size);

    drawFinder(m, 0, 0);
    drawFinder(m, 0, spec.size - 7);
    drawFinder(m, spec.size - 7, 0);

    for (let i = 8; i < spec.size - 8; i++) {
      setFunc(m, 6, i, i % 2 === 0);
      setFunc(m, i, 6, i % 2 === 0);
    }

    for (const r of spec.align) {
      for (const c of spec.align) {
        if (m.isFunc[r][c]) continue;
        drawAlign(m, r, c);
      }
    }

    placeFormat(m, 0);

    // Place data bits in zigzag
    let bitIdx = 0;
    const totalBits = codewords.length * 8;
    for (let right = spec.size - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < spec.size; vert++) {
        for (let j = 0; j < 2; j++) {
          const c = right - j;
          const upward = ((right + 1) & 2) === 0;
          const r = upward ? spec.size - 1 - vert : vert;
          if (!m.isFunc[r][c] && bitIdx < totalBits) {
            const bit = (codewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1;
            m.modules[r][c] = bit;
            bitIdx++;
          }
        }
      }
    }

    // Apply mask 0 (clean & deterministic)
    const chosenMask = 0;
    for (let r = 0; r < spec.size; r++) {
      for (let c = 0; c < spec.size; c++) {
        if (!m.isFunc[r][c] && maskFn(chosenMask, r, c)) {
          m.modules[r][c] ^= 1;
        }
      }
    }
    placeFormat(m, chosenMask);
    return m;
  }

  function toSvg(text, label = "QR chipta kodi") {
    const m = encodeMatrix(text);
    const quiet = 3;
    const dim = m.size + quiet * 2;
    let d = "";
    for (let r = 0; r < m.size; r++) {
      for (let c = 0; c < m.size; c++) {
        if (m.modules[r][c]) {
          d += `M${c + quiet},${r + quiet}h1v1h-1z`;
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dim} ${dim}" shape-rendering="crispEdges" role="img" aria-label="${label.replace(/"/g, "&quot;")}">
      <rect width="${dim}" height="${dim}" fill="#ffffff"/>
      <path d="${d}" fill="#13203d"/>
    </svg>`;
  }

  return { toSvg };
})();
