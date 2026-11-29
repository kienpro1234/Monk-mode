/**
 * VIP Scientific, Symbolic-Fraction, Equation & Statistics Math Engine
 * - 100% pure TypeScript recursive-descent AST parser (ZERO eval()!)
 * - Supports Casio-style implicit multiplication: 2(3+4), 2π, 3sin(30), (1+2)(3+4), 2√9
 * - Smart percentage handling: 200+10% = 220, 200-15% = 170, 50% = 0.5
 * - Right-associative exponentiation: 2^3^2 = 512
 * - DEG / RAD / GRAD trig modes with exact zero/half snapping
 * - S<->D exact rational fraction approximation via continued fractions
 * - Quadratic, Cubic, 2x2 & 3x3 Linear System solvers
 * - Descriptive statistics engine
 */

export type CalcAngleMode = 'DEG' | 'RAD' | 'GRAD';

export interface CalcEvalContext {
  angleMode: CalcAngleMode;
  ans: number;
  memory: number;
  x?: number; // For function graphing f(x)
}

export interface CalcEvalResult {
  ok: boolean;
  value: number;
  error?: string;
}

type TokenType = 'NUM' | 'IDENT' | 'OP' | 'LPAREN' | 'RPAREN' | 'COMMA' | 'BANG' | 'PERCENT';

interface Token {
  type: TokenType;
  val: string;
}

const CONSTANTS: Record<string, (ctx: CalcEvalContext) => number> = {
  pi: () => Math.PI,
  'π': () => Math.PI,
  e: () => Math.E,
  phi: () => (1 + Math.sqrt(5)) / 2,
  'φ': () => (1 + Math.sqrt(5)) / 2,
  ans: (ctx) => ctx.ans,
  m: (ctx) => ctx.memory,
  x: (ctx) => (typeof ctx.x === 'number' ? ctx.x : 0),
};

const FUNCTIONS = new Set([
  'sin',
  'cos',
  'tan',
  'asin',
  'acos',
  'atan',
  'sinh',
  'cosh',
  'tanh',
  'sqrt',
  'cbrt',
  'log',
  'ln',
  'log2',
  'abs',
  'floor',
  'ceil',
  'round',
  'exp',
  'npr',
  'ncr',
  'gcd',
  'lcm',
  'mod',
  'root',
  'pow',
  'max',
  'min',
]);

function toRadians(val: number, mode: CalcAngleMode): number {
  if (mode === 'DEG') return (val * Math.PI) / 180;
  if (mode === 'GRAD') return (val * Math.PI) / 200;
  return val;
}

function fromRadians(rad: number, mode: CalcAngleMode): number {
  if (mode === 'DEG') return (rad * 180) / Math.PI;
  if (mode === 'GRAD') return (rad * 200) / Math.PI;
  return rad;
}

/** Snap tiny floating-point noise like 0.30000000000000004 or 1.2246e-16 -> clean exact value */
export function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return n;
  if (Math.abs(n) < 1e-13) return 0;
  const roundedInt = Math.round(n);
  if (Math.abs(n - roundedInt) < 1e-12 && Math.abs(n) < 1e13) return roundedInt;
  return Number(n.toPrecision(13));
}

function factorial(n: number): number {
  if (!Number.isFinite(n) || n < 0) return NaN;
  if (n > 170) return Infinity;
  if (Math.abs(n - Math.round(n)) < 1e-12) {
    const k = Math.round(n);
    let r = 1;
    for (let i = 2; i <= k; i++) r *= i;
    return r;
  }
  // Lanczos approximation for Gamma(n + 1)
  const g = 7;
  const p = [
    0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
    -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
    1.5056327351493116e-7,
  ];
  const z = n;
  let x = p[0];
  for (let i = 1; i < g + 2; i++) x += p[i] / (z + i);
  const t = z + g + 0.5;
  return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

function gcdInt(a: number, b: number): number {
  let x = Math.abs(Math.round(a));
  let y = Math.abs(Math.round(b));
  while (y !== 0) {
    const t = y;
    y = x % y;
    x = t;
  }
  return x;
}

/**
 * Strips thousand-separator commas inside numbers (e.g. "12,000,000" -> "12000000" or mid-edit "12,000,00" -> "1200000")
 * while preserving function argument separators written with a space (", ") or inside multi-arg calls.
 */
export function stripThousandsCommas(raw: string): string {
  // Only strip commas tightly joining digits with no space when not inside 2-arg function like ncr(a,b)
  // For multi-arg functions, ", " (comma + space) is preserved; tight "12,000,000" becomes "12000000".
  let out = raw;
  let prev = '';
  while (out !== prev) {
    prev = out;
    out = out.replace(/(\d),(\d{3})(?!\d)/g, '$1$2');
  }
  return out;
}

/**
 * Formats integer portions of numbers inside a math expression with comma thousand separators
 * (e.g. "12000000 + 3500000" -> "12,000,000 + 3,500,000") and removes leading zeros ("07" -> "7")!
 */
export function formatExpressionWithCommas(raw: string): string {
  // Collapse tight digit,digit commas (including mid-backspace like 12,000,00) while preserving ", " for function args
  let normalized = raw;
  let prev = '';
  while (normalized !== prev) {
    prev = normalized;
    normalized = normalized.replace(/(\d),(\d)/g, '$1$2');
  }
  return normalized.replace(/(?<![a-zA-Z0-9_.])(\d+)(\.\d*)?/g, (_match, intPart: string, decPart: string | undefined) => {
    const cleanInt = intPart.length > 1 ? intPart.replace(/^0+/, '') || '0' : intPart;
    const withCommas = cleanInt.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return decPart !== undefined ? `${withCommas}${decPart}` : withCommas;
  });
}

function tokenize(rawInput: string): Token[] {
  // Normalize friendly math unicode symbols & thousand-separator commas into ASCII parser operators
  const s = stripThousandsCommas(rawInput)
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√/g, 'sqrt ')
    .replace(/∛/g, 'cbrt ')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/sin⁻¹/g, 'asin')
    .replace(/cos⁻¹/g, 'acos')
    .replace(/tan⁻¹/g, 'atan')
    .trim();

  const rawTokens: Token[] = [];
  let i = 0;

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Number literal (including scientific notation e.g. 1.5e-4, 2E6)
    if (/[0-9.]/.test(ch)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) num += s[i++];
      if (i < s.length && (s[i] === 'e' || s[i] === 'E')) {
        const next = s[i + 1];
        const next2 = s[i + 2];
        if (
          (next && /[0-9]/.test(next)) ||
          ((next === '+' || next === '-') && next2 && /[0-9]/.test(next2))
        ) {
          num += s[i++];
          if (s[i] === '+' || s[i] === '-') num += s[i++];
          while (i < s.length && /[0-9]/.test(s[i])) num += s[i++];
        }
      }
      rawTokens.push({ type: 'NUM', val: num });
      continue;
    }

    // Special single-char constants π, φ
    if (ch === 'π' || ch === 'φ') {
      rawTokens.push({ type: 'IDENT', val: ch });
      i++;
      continue;
    }

    // Identifier (function name or constant — letters only, preserving log2() so sin30 / sqrt9 work!)
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z_]/.test(s[i])) id += s[i++];
      if (id.toLowerCase() === 'log' && s[i] === '2' && (s[i + 1] === '(' || s[i + 1] === ' ')) {
        id += s[i++];
      }
      rawTokens.push({ type: 'IDENT', val: id.toLowerCase() });
      continue;
    }

    if ('+-*/^'.includes(ch)) {
      rawTokens.push({ type: 'OP', val: ch });
      i++;
      continue;
    }
    if (ch === '(') {
      rawTokens.push({ type: 'LPAREN', val: '(' });
      i++;
      continue;
    }
    if (ch === ')') {
      rawTokens.push({ type: 'RPAREN', val: ')' });
      i++;
      continue;
    }
    if (ch === ',') {
      rawTokens.push({ type: 'COMMA', val: ',' });
      i++;
      continue;
    }
    if (ch === '!') {
      rawTokens.push({ type: 'BANG', val: '!' });
      i++;
      continue;
    }
    if (ch === '%') {
      rawTokens.push({ type: 'PERCENT', val: '%' });
      i++;
      continue;
    }

    throw new Error(`Ký tự không hợp lệ: "${ch}"`);
  }

  // Insert Casio-style implicit multiplication tokens cleanly:
  // e.g. 2(3) -> 2*(3), 2pi -> 2*pi, 3sin(30) -> 3*sin(30), (1+2)(3+4) -> (1+2)*(3+4), 5!2 -> 5!*2
  const out: Token[] = [];
  for (let idx = 0; idx < rawTokens.length; idx++) {
    const cur = rawTokens[idx];
    if (idx > 0) {
      const prev = rawTokens[idx - 1];
      const prevEndsValue =
        prev.type === 'NUM' ||
        prev.type === 'RPAREN' ||
        prev.type === 'BANG' ||
        prev.type === 'PERCENT' ||
        (prev.type === 'IDENT' && !FUNCTIONS.has(prev.val));
      const curStartsValue = cur.type === 'NUM' || cur.type === 'LPAREN' || cur.type === 'IDENT';

      if (prevEndsValue && curStartsValue) {
        out.push({ type: 'OP', val: '*' });
      }
    }
    out.push(cur);
  }

  return out;
}

export function evaluateProExpression(raw: string, ctx: CalcEvalContext): CalcEvalResult {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: true, value: 0 };

  try {
    // Auto-close missing trailing ')' so live preview works seamlessly while typing "sin(30"
    const openCount = (trimmed.match(/\(/g) || []).length;
    const closeCount = (trimmed.match(/\)/g) || []).length;
    const balanced = openCount > closeCount ? trimmed + ')'.repeat(openCount - closeCount) : trimmed;

    const tokens = tokenize(balanced);
    if (tokens.length === 0) return { ok: true, value: 0 };

    let pos = 0;
    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === 'OP' && (peek()!.val === '+' || peek()!.val === '-')) {
        const op = consume().val;
        // Peek ahead for Casio/iOS smart percent: e.g. "200 + 10%" => 200 + (200 * 0.10)
        const startPos = pos;
        let right = parseMulDiv();
        const usedPercentDirectly =
          pos - startPos >= 2 && tokens[pos - 1]?.type === 'PERCENT' &&
          tokens.slice(startPos, pos - 1).every((t) => t.type === 'NUM');
        if (usedPercentDirectly) {
          right = left * right;
        }
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (peek()?.type === 'OP' && (peek()!.val === '*' || peek()!.val === '/')) {
        const op = consume().val;
        const right = parseUnary();
        if (op === '*') left *= right;
        else {
          if (right === 0) throw new Error('Không thể chia cho 0');
          left /= right;
        }
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'OP' && peek()!.val === '+') {
        consume();
        return parseUnary();
      }
      if (peek()?.type === 'OP' && peek()!.val === '-') {
        consume();
        return -parseUnary();
      }
      return parsePower();
    };

    // Right-associative power: 2^3^2 = 2^(3^2) = 512
    const parsePower = (): number => {
      const base = parsePostfix();
      if (peek()?.type === 'OP' && peek()!.val === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.type === 'BANG' || peek()?.type === 'PERCENT') {
        const tok = consume();
        if (tok.type === 'BANG') val = factorial(val);
        else if (tok.type === 'PERCENT') val = val / 100;
      }
      return val;
    };

    const callFunction = (name: string, args: number[]): number => {
      const a0 = args[0] ?? 0;
      const a1 = args[1] ?? 0;
      switch (name) {
        case 'sin': return cleanFloat(Math.sin(toRadians(a0, ctx.angleMode)));
        case 'cos': return cleanFloat(Math.cos(toRadians(a0, ctx.angleMode)));
        case 'tan': {
          const c = Math.cos(toRadians(a0, ctx.angleMode));
          if (Math.abs(c) < 1e-13) throw new Error('tan không xác định tại góc này');
          return cleanFloat(Math.sin(toRadians(a0, ctx.angleMode)) / c);
        }
        case 'asin': return cleanFloat(fromRadians(Math.asin(a0), ctx.angleMode));
        case 'acos': return cleanFloat(fromRadians(Math.acos(a0), ctx.angleMode));
        case 'atan': return cleanFloat(fromRadians(Math.atan(a0), ctx.angleMode));
        case 'sinh': return Math.sinh(a0);
        case 'cosh': return Math.cosh(a0);
        case 'tanh': return Math.tanh(a0);
        case 'sqrt':
          if (a0 < 0) throw new Error('Căn bậc 2 của số âm');
          return Math.sqrt(a0);
        case 'cbrt': return Math.cbrt(a0);
        case 'log':
          if (args.length === 2) {
            if (a0 <= 0 || a0 === 1 || a1 <= 0) throw new Error('Tham số log không hợp lệ');
            return Math.log(a1) / Math.log(a0);
          }
          if (a0 <= 0) throw new Error('log của số ≤ 0');
          return Math.log10(a0);
        case 'ln':
          if (a0 <= 0) throw new Error('ln của số ≤ 0');
          return Math.log(a0);
        case 'log2':
          if (a0 <= 0) throw new Error('log2 của số ≤ 0');
          return Math.log2(a0);
        case 'exp': return Math.exp(a0);
        case 'abs': return Math.abs(a0);
        case 'floor': return Math.floor(a0);
        case 'ceil': return Math.ceil(a0);
        case 'round': return Math.round(a0);
        case 'mod':
          if (a1 === 0) throw new Error('Chia lấy dư cho 0');
          return ((a0 % a1) + a1) % a1;
        case 'root':
          if (a0 === 0) throw new Error('Bậc căn không thể bằng 0');
          return a1 < 0 && a0 % 2 === 1 ? -Math.pow(-a1, 1 / a0) : Math.pow(a1, 1 / a0);
        case 'pow': return Math.pow(a0, a1);
        case 'npr': {
          const n = Math.round(a0);
          const r = Math.round(a1);
          if (n < 0 || r < 0 || r > n) throw new Error('nPr yêu cầu 0 ≤ r ≤ n');
          return factorial(n) / factorial(n - r);
        }
        case 'ncr': {
          const n = Math.round(a0);
          const r = Math.round(a1);
          if (n < 0 || r < 0 || r > n) throw new Error('nCr yêu cầu 0 ≤ r ≤ n');
          return factorial(n) / (factorial(r) * factorial(n - r));
        }
        case 'gcd': return gcdInt(a0, a1);
        case 'lcm': {
          const g = gcdInt(a0, a1);
          return g === 0 ? 0 : Math.abs(Math.round(a0) * Math.round(a1)) / g;
        }
        case 'max': return Math.max(...args);
        case 'min': return Math.min(...args);
        default:
          throw new Error(`Hàm không hỗ trợ: ${name}`);
      }
    };

    const parsePrimary = (): number => {
      const tok = peek();
      if (!tok) throw new Error('Biểu thức chưa hoàn chỉnh');

      if (tok.type === 'NUM') {
        consume();
        const n = Number(tok.val);
        if (!Number.isFinite(n)) throw new Error('Số không hợp lệ');
        return n;
      }

      if (tok.type === 'LPAREN') {
        consume();
        const val = parseAddSub();
        if (peek()?.type === 'RPAREN') consume();
        return val;
      }

      if (tok.type === 'IDENT') {
        consume();
        const id = tok.val;
        if (FUNCTIONS.has(id)) {
          const args: number[] = [];
          if (peek()?.type === 'LPAREN') {
            consume();
            if (peek()?.type !== 'RPAREN') {
              args.push(parseAddSub());
              while (peek()?.type === 'COMMA') {
                consume();
                args.push(parseAddSub());
              }
            }
            if (peek()?.type === 'RPAREN') consume();
          } else {
            // Allow Casio-style sin 30 or √9 without parentheses!
            args.push(parseUnary());
          }
          return callFunction(id, args);
        }
        if (CONSTANTS[id]) return CONSTANTS[id](ctx);
        throw new Error(`Biến không xác định: "${id}"`);
      }

      throw new Error(`Lỗi cú pháp tại "${tok.val}"`);
    };

    const rawResult = parseAddSub();
    if (pos < tokens.length) {
      throw new Error(`Dư toán hạng tại "${tokens[pos].val}"`);
    }
    const cleaned = cleanFloat(rawResult);
    if (!Number.isFinite(cleaned)) {
      return { ok: false, value: NaN, error: 'Kết quả vô cực hoặc không xác định (Math Error)' };
    }
    return { ok: true, value: cleaned };
  } catch (err) {
    return {
      ok: false,
      value: NaN,
      error: err instanceof Error ? err.message : 'Lỗi biểu thức',
    };
  }
}

/** Exact Fraction Approximation (Casio S<->D) via Continued Fractions */
export function decimalToFraction(value: number, maxDenom: number = 10000): { num: number; den: number } | null {
  if (!Number.isFinite(value) || Math.abs(value) > 1e9) return null;
  if (Math.abs(value - Math.round(value)) < 1e-11) return null; // already integer

  const sign = value < 0 ? -1 : 1;
  const x = Math.abs(value);

  let h1 = 1, h2 = 0;
  let k1 = 0, k2 = 1;
  let b = x;

  for (let iter = 0; iter < 32; iter++) {
    const a = Math.floor(b);
    const h = a * h1 + h2;
    const k = a * k1 + k2;
    if (k > maxDenom) break;
    h2 = h1;
    h1 = h;
    k2 = k1;
    k1 = k;
    const approx = h1 / k1;
    if (Math.abs(x - approx) < 1e-10) {
      return k1 > 1 ? { num: sign * h1, den: k1 } : null;
    }
    const rem = b - a;
    if (rem < 1e-12) break;
    b = 1 / rem;
  }

  return k1 > 1 && Math.abs(x - h1 / k1) < 1e-7 ? { num: sign * h1, den: k1 } : null;
}

export function formatCalcNumber(n: number): string {
  if (!Number.isFinite(n)) return 'Math Error';
  const abs = Math.abs(n);
  if (abs === 0) return '0';
  if (abs >= 1e12 || (abs > 0 && abs < 1e-7)) {
    return n.toExponential(8).replace(/\.?0+e/, 'e');
  }
  return new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 10,
  }).format(cleanFloat(n));
}

/* ============================================================================
   EQUATION SOLVERS (QUADRATIC, CUBIC, 2x2 & 3x3 LINEAR SYSTEMS)
   ============================================================================ */

export interface QuadraticSolution {
  kind: 'TWO_REAL' | 'DOUBLE_REAL' | 'COMPLEX' | 'LINEAR' | 'NONE' | 'INFINITE';
  delta?: number;
  roots: string[];
  vertex?: { x: number; y: number };
  summary: string;
}

export function solveQuadratic(a: number, b: number, c: number): QuadraticSolution {
  const fmtRoot = (v: number) => {
    const f = decimalToFraction(v, 500);
    const dec = formatCalcNumber(v);
    return f ? `${dec}  (= ${f.num}/${f.den})` : dec;
  };

  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      return Math.abs(c) < 1e-12
        ? { kind: 'INFINITE', roots: [], summary: 'Phương trình có vô số nghiệm (0 = 0).' }
        : { kind: 'NONE', roots: [], summary: 'Phương trình vô nghiệm.' };
    }
    const x = cleanFloat(-c / b);
    return {
      kind: 'LINEAR',
      roots: [`x = ${fmtRoot(x)}`],
      summary: 'Phương trình bậc nhất (a = 0) có 1 nghiệm duy nhất.',
    };
  }

  const delta = cleanFloat(b * b - 4 * a * c);
  const vx = cleanFloat(-b / (2 * a));
  const vy = cleanFloat(a * vx * vx + b * vx + c);

  if (delta > 1e-12) {
    const sq = Math.sqrt(delta);
    const x1 = cleanFloat((-b + sq) / (2 * a));
    const x2 = cleanFloat((-b - sq) / (2 * a));
    return {
      kind: 'TWO_REAL',
      delta,
      roots: [`x₁ = ${fmtRoot(x1)}`, `x₂ = ${fmtRoot(x2)}`],
      vertex: { x: vx, y: vy },
      summary: `Δ = ${formatCalcNumber(delta)} > 0 → Có 2 nghiệm thực phân biệt.`,
    };
  }
  if (Math.abs(delta) <= 1e-12) {
    return {
      kind: 'DOUBLE_REAL',
      delta: 0,
      roots: [`x₁ = x₂ = ${fmtRoot(vx)}`],
      vertex: { x: vx, y: vy },
      summary: 'Δ = 0 → Phương trình có nghiệm kép.',
    };
  }
  const real = cleanFloat(-b / (2 * a));
  const imag = cleanFloat(Math.sqrt(-delta) / (2 * Math.abs(a)));
  return {
    kind: 'COMPLEX',
    delta,
    roots: [
      `x₁ = ${formatCalcNumber(real)} + ${formatCalcNumber(imag)}i`,
      `x₂ = ${formatCalcNumber(real)} − ${formatCalcNumber(imag)}i`,
    ],
    vertex: { x: vx, y: vy },
    summary: `Δ = ${formatCalcNumber(delta)} < 0 → Vô nghiệm thực (có 2 nghiệm phức liên hợp).`,
  };
}

export function solveCubic(a: number, b: number, c: number, d: number): {
  roots: string[];
  summary: string;
} {
  if (Math.abs(a) < 1e-12) {
    const q = solveQuadratic(b, c, d);
    return { roots: q.roots, summary: q.summary };
  }
  // Depressed cubic t^3 + pt + q = 0 where x = t - b/(3a)
  const B = b / a;
  const C = c / a;
  const D = d / a;
  const p = C - (B * B) / 3;
  const q = (2 * B * B * B) / 27 - (B * C) / 3 + D;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  const shift = -B / 3;

  const fmt = (v: number) => {
    const f = decimalToFraction(v, 500);
    return f ? `${formatCalcNumber(v)}  (= ${f.num}/${f.den})` : formatCalcNumber(v);
  };

  if (disc > 1e-12) {
    const sqrtD = Math.sqrt(disc);
    const u = Math.cbrt(-q / 2 + sqrtD);
    const v = Math.cbrt(-q / 2 - sqrtD);
    const x1 = cleanFloat(u + v + shift);
    const re = cleanFloat(-(u + v) / 2 + shift);
    const im = cleanFloat(((u - v) * Math.sqrt(3)) / 2);
    return {
      roots: [
        `x₁ = ${fmt(x1)}`,
        `x₂ = ${formatCalcNumber(re)} + ${formatCalcNumber(Math.abs(im))}i`,
        `x₃ = ${formatCalcNumber(re)} − ${formatCalcNumber(Math.abs(im))}i`,
      ],
      summary: 'Phương trình bậc 3 có 1 nghiệm thực & 2 nghiệm phức liên hợp.',
    };
  }
  if (Math.abs(disc) <= 1e-12) {
    if (Math.abs(p) < 1e-12) {
      const x = cleanFloat(shift);
      return { roots: [`x₁ = x₂ = x₃ = ${fmt(x)}`], summary: 'Phương trình có nghiệm bội ba.' };
    }
    const u = Math.cbrt(-q / 2);
    const x1 = cleanFloat(2 * u + shift);
    const x2 = cleanFloat(-u + shift);
    return {
      roots: [`x₁ = ${fmt(x1)}`, `x₂ = x₃ = ${fmt(x2)}`],
      summary: 'Phương trình có nghiệm thực & nghiệm kép.',
    };
  }
  // 3 distinct real roots (trigonometric form)
  const r = Math.sqrt((-p * p * p) / 27);
  const phi = Math.acos(Math.max(-1, Math.min(1, -q / (2 * r))));
  const m = 2 * Math.sqrt(-p / 3);
  const x1 = cleanFloat(m * Math.cos(phi / 3) + shift);
  const x2 = cleanFloat(m * Math.cos((phi + 2 * Math.PI) / 3) + shift);
  const x3 = cleanFloat(m * Math.cos((phi + 4 * Math.PI) / 3) + shift);
  return {
    roots: [`x₁ = ${fmt(x1)}`, `x₂ = ${fmt(x2)}`, `x₃ = ${fmt(x3)}`],
    summary: 'Phương trình bậc 3 có 3 nghiệm thực phân biệt.',
  };
}

/** Gauss-Jordan solver for NxN linear systems (2x2 and 3x3) */
export function solveLinearSystem(matrix: number[][], rhs: number[]): {
  status: 'UNIQUE' | 'NO_SOLUTION' | 'INFINITE';
  solution?: number[];
  formatted?: string[];
  summary: string;
} {
  const n = matrix.length;
  const aug = matrix.map((row, i) => [...row, rhs[i]]);

  let rank = 0;
  for (let col = 0; col < n && rank < n; col++) {
    let pivotRow = rank;
    for (let r = rank + 1; r < n; r++) {
      if (Math.abs(aug[r][col]) > Math.abs(aug[pivotRow][col])) pivotRow = r;
    }
    if (Math.abs(aug[pivotRow][col]) < 1e-11) continue;
    [aug[rank], aug[pivotRow]] = [aug[pivotRow], aug[rank]];

    const piv = aug[rank][col];
    for (let c = col; c <= n; c++) aug[rank][c] /= piv;

    for (let r = 0; r < n; r++) {
      if (r === rank) continue;
      const factor = aug[r][col];
      if (Math.abs(factor) < 1e-12) continue;
      for (let c = col; c <= n; c++) aug[r][c] -= factor * aug[rank][c];
    }
    rank++;
  }

  for (let r = rank; r < n; r++) {
    if (Math.abs(aug[r][n]) > 1e-9) {
      return { status: 'NO_SOLUTION', summary: 'Hệ phương trình vô nghiệm.' };
    }
  }
  if (rank < n) {
    return { status: 'INFINITE', summary: 'Hệ phương trình có vô số nghiệm (phụ thuộc tuyến tính).' };
  }

  const vars = ['x', 'y', 'z'];
  const sol = aug.map((row) => cleanFloat(row[n]));
  const formatted = sol.map((v, idx) => {
    const f = decimalToFraction(v, 500);
    return `${vars[idx]} = ${formatCalcNumber(v)}${f ? `  (= ${f.num}/${f.den})` : ''}`;
  });
  return {
    status: 'UNIQUE',
    solution: sol,
    formatted,
    summary: `Hệ ${n}×${n} có nghiệm duy nhất.`,
  };
}

export interface StatsSummary {
  count: number;
  sum: number;
  mean: number;
  median: number;
  min: number;
  max: number;
  range: number;
  popStdDev: number;
  sampleStdDev: number;
  variance: number;
}

export function computeStatistics(rawList: string): StatsSummary | null {
  const nums = rawList
    .split(/[\s,;\n]+/)
    .map((s) => Number(s.trim()))
    .filter((n) => Number.isFinite(n));
  if (nums.length === 0) return null;

  const sorted = [...nums].sort((a, b) => a - b);
  const count = nums.length;
  const sum = nums.reduce((a, b) => a + b, 0);
  const mean = sum / count;
  const mid = Math.floor(count / 2);
  const median = count % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const min = sorted[0];
  const max = sorted[count - 1];
  const sqSum = nums.reduce((acc, v) => acc + (v - mean) ** 2, 0);
  const popVar = sqSum / count;
  const sampleVar = count > 1 ? sqSum / (count - 1) : 0;

  return {
    count,
    sum: cleanFloat(sum),
    mean: cleanFloat(mean),
    median: cleanFloat(median),
    min,
    max,
    range: cleanFloat(max - min),
    popStdDev: cleanFloat(Math.sqrt(popVar)),
    sampleStdDev: cleanFloat(Math.sqrt(sampleVar)),
    variance: cleanFloat(sampleVar),
  };
}
