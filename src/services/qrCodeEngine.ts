/**
 * Pure TypeScript ISO/IEC 18004 QR Code Generator (Byte Mode UTF-8, Versions 1..20, EC L/M/Q/H)
 * + Official VietQR (EMVCo NAPAS 247 + CRC-16/CCITT-FALSE) Payload Builder.
 * 100% Offline, zero external dependencies.
 */

export type QrEccLevel = 'L' | 'M' | 'Q' | 'H';

export interface VietBankMeta {
  code: string;
  name: string;
  bin: string;
}

export const VIET_BANKS: VietBankMeta[] = [
  { code: 'VCB', name: 'Vietcombank', bin: '970436' },
  { code: 'TCB', name: 'Techcombank', bin: '970407' },
  { code: 'MB', name: 'MB Bank (Quân Đội)', bin: '970422' },
  { code: 'BIDV', name: 'BIDV', bin: '970418' },
  { code: 'ICB', name: 'VietinBank', bin: '970415' },
  { code: 'ACB', name: 'ACB (Á Châu)', bin: '970416' },
  { code: 'VPB', name: 'VPBank', bin: '970432' },
  { code: 'TPB', name: 'TPBank', bin: '970423' },
  { code: 'STB', name: 'Sacombank', bin: '970403' },
  { code: 'VBA', name: 'Agribank', bin: '970405' },
  { code: 'HDB', name: 'HDBank', bin: '970437' },
  { code: 'VIB', name: 'VIB', bin: '970441' },
  { code: 'SHB', name: 'SHB', bin: '970443' },
  { code: 'MSB', name: 'MSB (Hàng Hải)', bin: '970426' },
  { code: 'OCB', name: 'OCB (Phương Đông)', bin: '970448' },
  { code: 'LPB', name: 'LPBank', bin: '970449' },
  { code: 'EIB', name: 'Eximbank', bin: '970431' },
  { code: 'SEAB', name: 'SeABank', bin: '970440' },
  { code: 'CAKE', name: 'CAKE by VPBank', bin: '546034' },
  { code: 'TIMO', name: 'Timo by BVBank', bin: '963388' },
];

/** CRC-16/CCITT-FALSE (poly 0x1021, init 0xFFFF) — required by EMVCo / VietQR */
export function crc16CcittFalse(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let crc = 0xffff;
  for (let i = 0; i < bytes.length; i++) {
    crc ^= bytes[i] << 8;
    for (let b = 0; b < 8; b++) {
      if ((crc & 0x8000) !== 0) crc = ((crc << 1) ^ 0x1021) & 0xffff;
      else crc = (crc << 1) & 0xffff;
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

function emvTlv(id: string, value: string): string {
  const len = new TextEncoder().encode(value).length;
  return `${id}${String(len).padStart(2, '0')}${value}`;
}

function stripVietnameseDiacritics(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-zA-Z0-9 .,_-]/g, '')
    .trim();
}

/** Builds a 100% standard NAPAS 247 VietQR string scannable by all Vietnamese banking apps */
export function buildVietQrPayload(params: {
  bankBin: string;
  accountNo: string;
  amountVnd?: number;
  description?: string;
}): string {
  const bin = params.bankBin.replace(/\D/g, '');
  const acc = params.accountNo.replace(/\s+/g, '');
  const amount = params.amountVnd && params.amountVnd > 0 ? Math.round(params.amountVnd) : 0;
  const desc = params.description ? stripVietnameseDiacritics(params.description).slice(0, 60) : '';

  const beneficiary = emvTlv('00', bin) + emvTlv('01', acc);
  const merchantAccountInfo =
    emvTlv('00', 'A000000727') + emvTlv('01', beneficiary) + emvTlv('02', 'QRIBFTTA');

  let payload = '';
  payload += emvTlv('00', '01'); // Payload Format Indicator
  payload += emvTlv('01', amount > 0 ? '12' : '11'); // 12 = dynamic amount, 11 = static
  payload += emvTlv('38', merchantAccountInfo); // VietQR NAPAS 247
  payload += emvTlv('53', '704'); // Currency: VND (704)
  if (amount > 0) {
    payload += emvTlv('54', String(amount));
  }
  payload += emvTlv('58', 'VN'); // Country Code
  if (desc) {
    payload += emvTlv('62', emvTlv('08', desc));
  }
  payload += '6304'; // CRC tag + length 04
  payload += crc16CcittFalse(payload);
  return payload;
}

/* ============================================================================
   ISO/IEC 18004 QR CODE MATRIX ENCODER (VERSIONS 1–20, BYTE MODE, L/M/Q/H)
   ============================================================================ */

const ECC_FORMAT_BITS: Record<QrEccLevel, number> = { L: 1, M: 0, Q: 3, H: 2 };

// Tables indexed by [eccIdx (0=L,1=M,2=Q,3=H)][version (1..20)]
const ECC_CODEWORDS_PER_BLOCK: number[][] = [
  [-1, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28],
  [-1, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26],
  [-1, 13, 22, 18, 26, 18, 24, 18, 22, 20, 24, 28, 26, 24, 20, 30, 24, 28, 28, 26, 30],
  [-1, 17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28],
];

const NUM_ERROR_CORRECTION_BLOCKS: number[][] = [
  [-1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8],
  [-1, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16],
  [-1, 1, 1, 2, 2, 4, 4, 6, 6, 8, 8, 8, 10, 12, 16, 12, 17, 16, 18, 21, 20],
  [-1, 1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25],
];

const ECC_INDEX: Record<QrEccLevel, number> = { L: 0, M: 1, Q: 2, H: 3 };

function getNumRawDataModules(ver: number): number {
  let result = (16 * ver + 128) * ver + 64;
  if (ver >= 2) {
    const numAlign = Math.floor(ver / 7) + 2;
    result -= (25 * numAlign - 10) * numAlign - 55;
    if (ver >= 7) result -= 36;
  }
  return result;
}

function getNumDataCodewords(ver: number, ecc: QrEccLevel): number {
  const ei = ECC_INDEX[ecc];
  return (
    Math.floor(getNumRawDataModules(ver) / 8) -
    ECC_CODEWORDS_PER_BLOCK[ei][ver] * NUM_ERROR_CORRECTION_BLOCKS[ei][ver]
  );
}

function rsMultiply(x: number, y: number): number {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function rsComputeDivisor(degree: number): Uint8Array {
  const result = new Uint8Array(degree);
  result[degree - 1] = 1;
  let root = 1;
  for (let i = 0; i < degree; i++) {
    for (let j = 0; j < result.length; j++) {
      result[j] = rsMultiply(result[j], root);
      if (j + 1 < result.length) result[j] ^= result[j + 1];
    }
    root = rsMultiply(root, 0x02);
  }
  return result;
}

function rsComputeRemainder(data: Uint8Array, divisor: Uint8Array): Uint8Array {
  const result = new Uint8Array(divisor.length);
  for (let i = 0; i < data.length; i++) {
    const factor = data[i] ^ result[0];
    result.copyWithin(0, 1);
    result[result.length - 1] = 0;
    for (let j = 0; j < divisor.length; j++) {
      result[j] ^= rsMultiply(divisor[j], factor);
    }
  }
  return result;
}

function getAlignmentPatternPositions(ver: number): number[] {
  if (ver === 1) return [];
  const numAlign = Math.floor(ver / 7) + 2;
  const step = ver === 32 ? 26 : Math.ceil((ver * 4 + 4) / (numAlign * 2 - 2)) * 2;
  const result: number[] = [6];
  for (let pos = ver * 4 + 10; result.length < numAlign; pos -= step) {
    result.splice(1, 0, pos);
  }
  return result;
}

export interface QrMatrixResult {
  size: number;
  version: number;
  modules: boolean[][];
}

export function encodeQrMatrix(text: string, ecc: QrEccLevel = 'M'): QrMatrixResult {
  const dataBytes = new TextEncoder().encode(text || ' ');

  // Pick smallest version 1..20 that fits Byte Mode UTF-8 payload
  let version = -1;
  for (let v = 1; v <= 20; v++) {
    const ccBits = v <= 9 ? 8 : 16;
    const neededBits = 4 + ccBits + dataBytes.length * 8;
    const capBits = getNumDataCodewords(v, ecc) * 8;
    if (neededBits <= capBits) {
      version = v;
      break;
    }
  }
  if (version === -1) {
    throw new Error('Nội dung quá dài cho mã QR (tối đa ~650 ký tự).');
  }

  const dataCapCodewords = getNumDataCodewords(version, ecc);
  const bitBuf: number[] = [];
  const appendBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i--) bitBuf.push((val >>> i) & 1);
  };

  // Mode indicator 0100 (Byte mode) + char count + bytes
  appendBits(0b0100, 4);
  appendBits(dataBytes.length, version <= 9 ? 8 : 16);
  for (let i = 0; i < dataBytes.length; i++) appendBits(dataBytes[i], 8);

  // Terminator + byte alignment + pad codewords 0xEC / 0x11
  const capBits = dataCapCodewords * 8;
  appendBits(0, Math.min(4, capBits - bitBuf.length));
  appendBits(0, (8 - (bitBuf.length % 8)) % 8);
  for (let padByte = 0xec; bitBuf.length < capBits; padByte ^= 0xec ^ 0x11) {
    appendBits(padByte, 8);
  }

  const dataCodewords = new Uint8Array(dataCapCodewords);
  for (let i = 0; i < bitBuf.length; i++) {
    dataCodewords[i >>> 3] |= bitBuf[i] << (7 - (i & 7));
  }

  // Add Reed-Solomon ECC & interleave blocks
  const ei = ECC_INDEX[ecc];
  const numBlocks = NUM_ERROR_CORRECTION_BLOCKS[ei][version];
  const blockEccLen = ECC_CODEWORDS_PER_BLOCK[ei][version];
  const rawCodewords = Math.floor(getNumRawDataModules(version) / 8);
  const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
  const shortBlockLen = Math.floor(rawCodewords / numBlocks);

  const blocks: Uint8Array[] = [];
  const rsDiv = rsComputeDivisor(blockEccLen);
  let k = 0;
  for (let i = 0; i < numBlocks; i++) {
    const datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
    const dat = dataCodewords.slice(k, k + datLen);
    k += datLen;
    const rem = rsComputeRemainder(dat, rsDiv);
    const blk = new Uint8Array(shortBlockLen + 1);
    blk.set(dat, 0);
    if (i < numShortBlocks) {
      blk[datLen] = 0; // placeholder skipped during interleave
      blk.set(rem, shortBlockLen + 1 - blockEccLen);
    } else {
      blk.set(rem, datLen);
    }
    blocks.push(blk);
  }

  const allCodewords: number[] = [];
  const shortDataLen = shortBlockLen - blockEccLen;
  for (let i = 0; i <= shortDataLen; i++) {
    for (let j = 0; j < numBlocks; j++) {
      if (i === shortDataLen && j < numShortBlocks) continue;
      allCodewords.push(blocks[j][i]);
    }
  }
  for (let i = 0; i < blockEccLen; i++) {
    for (let j = 0; j < numBlocks; j++) {
      allCodewords.push(blocks[j][shortDataLen + 1 + i]);
    }
  }

  // Initialize module & function grids
  const size = version * 4 + 17;
  const modules: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));
  const isFunction: boolean[][] = Array.from({ length: size }, () => new Array(size).fill(false));

  const setFn = (x: number, y: number, isDark: boolean) => {
    modules[y][x] = isDark;
    isFunction[y][x] = true;
  };

  // Timing patterns
  for (let i = 0; i < size; i++) {
    setFn(6, i, i % 2 === 0);
    setFn(i, 6, i % 2 === 0);
  }

  // 3 Finder patterns + separators
  const drawFinder = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++) {
      for (let dx = -4; dx <= 4; dx++) {
        const xx = cx + dx;
        const yy = cy + dy;
        if (xx >= 0 && xx < size && yy >= 0 && yy < size) {
          const dist = Math.max(Math.abs(dx), Math.abs(dy));
          setFn(xx, yy, dist !== 2 && dist !== 4);
        }
      }
    }
  };
  drawFinder(3, 3);
  drawFinder(size - 4, 3);
  drawFinder(3, size - 4);

  // Alignment patterns
  const alignPos = getAlignmentPatternPositions(version);
  for (let i = 0; i < alignPos.length; i++) {
    for (let j = 0; j < alignPos.length; j++) {
      if (
        (i === 0 && j === 0) ||
        (i === 0 && j === alignPos.length - 1) ||
        (i === alignPos.length - 1 && j === 0)
      ) {
        continue;
      }
      const cx = alignPos[i];
      const cy = alignPos[j];
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
          setFn(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
        }
      }
    }
  }

  // Reserve Format bits & draw Version bits (v >= 7)
  const drawFormatBits = (mask: number) => {
    const data = (ECC_FORMAT_BITS[ecc] << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) setFn(8, i, ((bits >>> i) & 1) !== 0);
    setFn(8, 7, ((bits >>> 6) & 1) !== 0);
    setFn(8, 8, ((bits >>> 7) & 1) !== 0);
    setFn(7, 8, ((bits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFn(14 - i, 8, ((bits >>> i) & 1) !== 0);

    for (let i = 0; i < 8; i++) setFn(size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFn(8, size - 15 + i, ((bits >>> i) & 1) !== 0);
    setFn(8, size - 8, true); // Dark module
  };
  drawFormatBits(0);

  if (version >= 7) {
    let rem = version;
    for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
    const bits = (version << 12) | rem;
    for (let i = 0; i < 18; i++) {
      const bit = ((bits >>> i) & 1) !== 0;
      const a = size - 11 + (i % 3);
      const b = Math.floor(i / 3);
      setFn(a, b, bit);
      setFn(b, a, bit);
    }
  }

  // Place data bits in zig-zag right-to-left columns
  let bitIdx = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let vert = 0; vert < size; vert++) {
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const upward = ((right + 1) & 2) === 0;
        const y = upward ? size - 1 - vert : vert;
        if (!isFunction[y][x] && bitIdx < allCodewords.length * 8) {
          modules[y][x] = ((allCodewords[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1) !== 0;
          bitIdx++;
        }
      }
    }
  }

  // Evaluate all 8 masks & pick lowest penalty score
  const applyMask = (mask: number) => {
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (isFunction[y][x]) continue;
        let invert = false;
        switch (mask) {
          case 0: invert = (x + y) % 2 === 0; break;
          case 1: invert = y % 2 === 0; break;
          case 2: invert = x % 3 === 0; break;
          case 3: invert = (x + y) % 3 === 0; break;
          case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
          case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
          case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
          case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
        }
        if (invert) modules[y][x] = !modules[y][x];
      }
    }
  };

  const penaltyScore = (): number => {
    let score = 0;
    // Rule 1: runs of 5+ same color
    for (let y = 0; y < size; y++) {
      let runLen = 1;
      for (let x = 1; x < size; x++) {
        if (modules[y][x] === modules[y][x - 1]) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    for (let x = 0; x < size; x++) {
      let runLen = 1;
      for (let y = 1; y < size; y++) {
        if (modules[y][x] === modules[y - 1][x]) runLen++;
        else {
          if (runLen >= 5) score += 3 + (runLen - 5);
          runLen = 1;
        }
      }
      if (runLen >= 5) score += 3 + (runLen - 5);
    }
    // Rule 2: 2x2 blocks
    for (let y = 0; y < size - 1; y++) {
      for (let x = 0; x < size - 1; x++) {
        const c = modules[y][x];
        if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
          score += 3;
        }
      }
    }
    // Rule 4: balance dark vs light
    let dark = 0;
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) if (modules[y][x]) dark++;
    const total = size * size;
    const kBal = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    score += Math.max(0, kBal) * 10;
    return score;
  };

  let bestMask = 0;
  let minPenalty = Infinity;
  for (let m = 0; m < 8; m++) {
    applyMask(m);
    drawFormatBits(m);
    const p = penaltyScore();
    if (p < minPenalty) {
      minPenalty = p;
      bestMask = m;
    }
    applyMask(m); // revert
  }
  applyMask(bestMask);
  drawFormatBits(bestMask);

  return { size, version, modules };
}
