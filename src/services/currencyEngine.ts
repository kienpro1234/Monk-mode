import {
  CurrencyChartRange,
  CurrencyNumberStyle,
  CurrencyToolState,
  ToolsHubData,
  UtilityToolId,
} from '../types/models';

export type CurrencyCategory =
  | 'POPULAR'
  | 'ASIA'
  | 'EUROPE'
  | 'AMERICAS'
  | 'MIDDLE_EAST_AFRICA'
  | 'CRYPTO_METAL';

export interface CurrencyMeta {
  code: string;
  name: string;
  viName: string;
  symbol: string;
  countryCode: string; // ISO-2 lowercase, or special 'eu' / 'btc' / 'eth' / 'usdt' / 'xau' / 'xag'
  category: CurrencyCategory;
}

export const CURRENCY_CATALOG: CurrencyMeta[] = [
  // Popular & Screenshot defaults
  { code: 'USD', name: 'United States Dollar', viName: 'Đô la Mỹ', symbol: 'US$', countryCode: 'us', category: 'POPULAR' },
  { code: 'VND', name: 'Vietnamese Dong', viName: 'Việt Nam Đồng', symbol: '₫', countryCode: 'vn', category: 'POPULAR' },
  { code: 'CNY', name: 'Chinese Yuan', viName: 'Nhân dân tệ', symbol: 'CN¥', countryCode: 'cn', category: 'POPULAR' },
  { code: 'EUR', name: 'Euro', viName: 'Đồng Euro', symbol: '€', countryCode: 'eu', category: 'POPULAR' },
  { code: 'GBP', name: 'British Pound', viName: 'Bảng Anh', symbol: '£', countryCode: 'gb', category: 'POPULAR' },
  { code: 'JPY', name: 'Japanese Yen', viName: 'Yên Nhật', symbol: '¥', countryCode: 'jp', category: 'POPULAR' },
  { code: 'KRW', name: 'South Korean Won', viName: 'Won Hàn Quốc', symbol: '₩', countryCode: 'kr', category: 'POPULAR' },
  { code: 'AUD', name: 'Australian Dollar', viName: 'Đô la Úc', symbol: 'AU$', countryCode: 'au', category: 'POPULAR' },
  { code: 'CAD', name: 'Canadian Dollar', viName: 'Đô la Canada', symbol: 'CA$', countryCode: 'ca', category: 'POPULAR' },
  { code: 'CHF', name: 'Swiss Franc', viName: 'Franc Thụy Sĩ', symbol: 'Fr ', countryCode: 'ch', category: 'POPULAR' },
  { code: 'INR', name: 'Indian Rupee', viName: 'Rupee Ấn Độ', symbol: '₹', countryCode: 'in', category: 'POPULAR' },
  { code: 'SGD', name: 'Singapore Dollar', viName: 'Đô la Singapore', symbol: 'S$', countryCode: 'sg', category: 'POPULAR' },
  { code: 'TWD', name: 'New Taiwan Dollar', viName: 'Đài tệ mới', symbol: 'NT$', countryCode: 'tw', category: 'ASIA' },
  { code: 'HKD', name: 'Hong Kong Dollar', viName: 'Đô la Hồng Kông', symbol: 'HK$', countryCode: 'hk', category: 'ASIA' },
  { code: 'THB', name: 'Thai Baht', viName: 'Baht Thái Lan', symbol: '฿', countryCode: 'th', category: 'ASIA' },
  { code: 'MYR', name: 'Malaysian Ringgit', viName: 'Ringgit Malaysia', symbol: 'RM', countryCode: 'my', category: 'ASIA' },
  { code: 'IDR', name: 'Indonesian Rupiah', viName: 'Rupiah Indonesia', symbol: 'Rp', countryCode: 'id', category: 'ASIA' },
  { code: 'PHP', name: 'Philippine Peso', viName: 'Peso Philippines', symbol: '₱', countryCode: 'ph', category: 'ASIA' },
  { code: 'NZD', name: 'New Zealand Dollar', viName: 'Đô la New Zealand', symbol: 'NZ$', countryCode: 'nz', category: 'ASIA' },
  { code: 'LAK', name: 'Lao Kip', viName: 'Kip Lào', symbol: '₭', countryCode: 'la', category: 'ASIA' },
  { code: 'KHR', name: 'Cambodian Riel', viName: 'Riel Campuchia', symbol: '៛', countryCode: 'kh', category: 'ASIA' },
  { code: 'MMK', name: 'Myanmar Kyat', viName: 'Kyat Myanmar', symbol: 'Ks', countryCode: 'mm', category: 'ASIA' },
  { code: 'BND', name: 'Brunei Dollar', viName: 'Đô la Brunei', symbol: 'B$', countryCode: 'bn', category: 'ASIA' },
  { code: 'MOP', name: 'Macanese Pataca', viName: 'Pataca Ma Cao', symbol: 'MOP$', countryCode: 'mo', category: 'ASIA' },
  { code: 'PKR', name: 'Pakistani Rupee', viName: 'Rupee Pakistan', symbol: '₨', countryCode: 'pk', category: 'ASIA' },
  { code: 'BDT', name: 'Bangladeshi Taka', viName: 'Taka Bangladesh', symbol: '৳', countryCode: 'bd', category: 'ASIA' },
  { code: 'LKR', name: 'Sri Lankan Rupee', viName: 'Rupee Sri Lanka', symbol: 'Rs', countryCode: 'lk', category: 'ASIA' },
  { code: 'NPR', name: 'Nepalese Rupee', viName: 'Rupee Nepal', symbol: 'रू', countryCode: 'np', category: 'ASIA' },
  { code: 'KZT', name: 'Kazakhstani Tenge', viName: 'Tenge Kazakhstan', symbol: '₸', countryCode: 'kz', category: 'ASIA' },
  { code: 'MNT', name: 'Mongolian Tugrik', viName: 'Tugrik Mông Cổ', symbol: '₮', countryCode: 'mn', category: 'ASIA' },

  // Europe
  { code: 'RUB', name: 'Russian Ruble', viName: 'Rúp Nga', symbol: '₽', countryCode: 'ru', category: 'EUROPE' },
  { code: 'SEK', name: 'Swedish Krona', viName: 'Krona Thụy Điển', symbol: 'kr', countryCode: 'se', category: 'EUROPE' },
  { code: 'NOK', name: 'Norwegian Krone', viName: 'Krone Na Uy', symbol: 'kr', countryCode: 'no', category: 'EUROPE' },
  { code: 'DKK', name: 'Danish Krone', viName: 'Krone Đan Mạch', symbol: 'kr', countryCode: 'dk', category: 'EUROPE' },
  { code: 'PLN', name: 'Polish Zloty', viName: 'Zloty Ba Lan', symbol: 'zł', countryCode: 'pl', category: 'EUROPE' },
  { code: 'CZK', name: 'Czech Koruna', viName: 'Koruna Séc', symbol: 'Kč', countryCode: 'cz', category: 'EUROPE' },
  { code: 'HUF', name: 'Hungarian Forint', viName: 'Forint Hungary', symbol: 'Ft', countryCode: 'hu', category: 'EUROPE' },
  { code: 'RON', name: 'Romanian Leu', viName: 'Leu Romania', symbol: 'lei', countryCode: 'ro', category: 'EUROPE' },
  { code: 'BGN', name: 'Bulgarian Lev', viName: 'Lev Bulgaria', symbol: 'лв', countryCode: 'bg', category: 'EUROPE' },
  { code: 'TRY', name: 'Turkish Lira', viName: 'Lira Thổ Nhĩ Kỳ', symbol: '₺', countryCode: 'tr', category: 'EUROPE' },
  { code: 'UAH', name: 'Ukrainian Hryvnia', viName: 'Hryvnia Ukraine', symbol: '₴', countryCode: 'ua', category: 'EUROPE' },
  { code: 'ISK', name: 'Icelandic Króna', viName: 'Króna Iceland', symbol: 'kr', countryCode: 'is', category: 'EUROPE' },
  { code: 'RSD', name: 'Serbian Dinar', viName: 'Dinar Serbia', symbol: 'din', countryCode: 'rs', category: 'EUROPE' },

  // Americas
  { code: 'BRL', name: 'Brazilian Real', viName: 'Real Brazil', symbol: 'R$', countryCode: 'br', category: 'AMERICAS' },
  { code: 'MXN', name: 'Mexican Peso', viName: 'Peso Mexico', symbol: 'MX$', countryCode: 'mx', category: 'AMERICAS' },
  { code: 'ARS', name: 'Argentine Peso', viName: 'Peso Argentina', symbol: 'AR$', countryCode: 'ar', category: 'AMERICAS' },
  { code: 'CLP', name: 'Chilean Peso', viName: 'Peso Chile', symbol: 'CL$', countryCode: 'cl', category: 'AMERICAS' },
  { code: 'COP', name: 'Colombian Peso', viName: 'Peso Colombia', symbol: 'CO$', countryCode: 'co', category: 'AMERICAS' },
  { code: 'PEN', name: 'Peruvian Sol', viName: 'Sol Peru', symbol: 'S/', countryCode: 'pe', category: 'AMERICAS' },

  // Middle East & Africa
  { code: 'AED', name: 'UAE Dirham', viName: 'Dirham UAE', symbol: 'د.إ', countryCode: 'ae', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'SAR', name: 'Saudi Riyal', viName: 'Riyal Ả Rập Xê Út', symbol: '﷼', countryCode: 'sa', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'QAR', name: 'Qatari Riyal', viName: 'Riyal Qatar', symbol: 'QR', countryCode: 'qa', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'KWD', name: 'Kuwaiti Dinar', viName: 'Dinar Kuwait', symbol: 'KD', countryCode: 'kw', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'ILS', name: 'Israeli New Shekel', viName: 'Shekel Israel', symbol: '₪', countryCode: 'il', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'ZAR', name: 'South African Rand', viName: 'Rand Nam Phi', symbol: 'R', countryCode: 'za', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'EGP', name: 'Egyptian Pound', viName: 'Bảng Ai Cập', symbol: 'E£', countryCode: 'eg', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'NGN', name: 'Nigerian Naira', viName: 'Naira Nigeria', symbol: '₦', countryCode: 'ng', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'KES', name: 'Kenyan Shilling', viName: 'Shilling Kenya', symbol: 'KSh', countryCode: 'ke', category: 'MIDDLE_EAST_AFRICA' },
  { code: 'MAD', name: 'Moroccan Dirham', viName: 'Dirham Maroc', symbol: 'MAD', countryCode: 'ma', category: 'MIDDLE_EAST_AFRICA' },

  // Crypto & Precious Metals (Bonus!)
  { code: 'BTC', name: 'Bitcoin', viName: 'Bitcoin (BTC)', symbol: '₿', countryCode: 'btc', category: 'CRYPTO_METAL' },
  { code: 'ETH', name: 'Ethereum', viName: 'Ethereum (ETH)', symbol: 'Ξ', countryCode: 'eth', category: 'CRYPTO_METAL' },
  { code: 'USDT', name: 'Tether USD', viName: 'Tether (USDT)', symbol: '₮', countryCode: 'usdt', category: 'CRYPTO_METAL' },
  { code: 'XAU', name: 'Gold (Troy Ounce)', viName: 'Vàng thế giới (oz)', symbol: 'Au ', countryCode: 'xau', category: 'CRYPTO_METAL' },
  { code: 'XAG', name: 'Silver (Troy Ounce)', viName: 'Bạc thế giới (oz)', symbol: 'Ag ', countryCode: 'xag', category: 'CRYPTO_METAL' },
];

export const CURRENCY_MAP: Record<string, CurrencyMeta> = Object.fromEntries(
  CURRENCY_CATALOG.map((c) => [c.code, c])
);

export const CURRENCY_CATEGORY_LABELS: Record<CurrencyCategory, string> = {
  POPULAR: '⭐ Phổ biến nhất',
  ASIA: '🌏 Châu Á — Thái Bình Dương',
  EUROPE: '🌍 Châu Âu',
  AMERICAS: '🌎 Châu Mỹ',
  MIDDLE_EAST_AFRICA: '🏜️ Trung Đông & Châu Phi',
  CRYPTO_METAL: '🪙 Crypto & Vàng/Bạc',
};

export const DEFAULT_WATCHLIST: string[] = [
  'USD',
  'VND',
  'CNY',
  'EUR',
  'GBP',
  'JPY',
  'KRW',
  'AUD',
  'CAD',
  'CHF',
  'INR',
];

// Offline baseline real rates (USD base, synced 29/11/2026) so offline startup works instantaneously
export const FALLBACK_USD_RATES: Record<string, number> = {
  USD: 1,
  VND: 25836.28,
  CNY: 6.6645,
  EUR: 0.91402,
  GBP: 0.7642,
  JPY: 159.56,
  KRW: 1392,
  AUD: 1.503,
  CAD: 1.427,
  CHF: 0.837,
  INR: 93.0,
  SGD: 1.32,
  TWD: 32.1,
  HKD: 7.78,
  THB: 34.4,
  MYR: 4.41,
  IDR: 15850,
  PHP: 58.2,
  NZD: 1.67,
  LAK: 21950,
  KHR: 4065,
  MMK: 2100,
  BND: 1.32,
  MOP: 8.01,
  PKR: 278.5,
  BDT: 119.5,
  LKR: 295,
  NPR: 135,
  KZT: 495,
  MNT: 3410,
  RUB: 98.5,
  SEK: 10.65,
  NOK: 10.95,
  DKK: 6.82,
  PLN: 3.98,
  CZK: 23.1,
  HUF: 378,
  RON: 4.55,
  BGN: 1.79,
  TRY: 34.6,
  UAH: 41.3,
  ISK: 137.5,
  RSD: 107.1,
  BRL: 5.82,
  MXN: 20.15,
  ARS: 1005,
  CLP: 965,
  COP: 4380,
  PEN: 3.76,
  AED: 3.6725,
  SAR: 3.75,
  QAR: 3.64,
  KWD: 0.307,
  ILS: 3.72,
  ZAR: 18.1,
  EGP: 49.5,
  NGN: 1660,
  KES: 129,
  MAD: 9.85,
  BTC: 0.0000168,
  ETH: 0.00033,
  USDT: 1.0,
  XAU: 0.000375,
  XAG: 0.032,
};

const VALID_TOOL_IDS = new Set([
  'CURRENCY',
  'PRO_CALC',
  'UNIT_CLOCK',
  'LUNAR_DATE',
  'SALARY_CALC',
  'AMBIENT',
  'WELLNESS',
  'SCRATCHPAD',
  'QR_IMAGE',
  'CHINESE_TOOLS',
  'WHEEL',
  'TAROT',
]);

export function getLocalIsoDateStr(ms: number = Date.now()): string {
  const d = new Date(ms);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function createDefaultToolsHubData(): ToolsHubData {
  const now = Date.now();
  return {
    activeToolId: 'CURRENCY',
    currency: {
      watchlist: [...DEFAULT_WATCHLIST],
      activeCurrency: 'USD',
      baseAmountInput: '1',
      chartBase: 'USD',
      chartQuote: 'VND',
      chartRange: '3M',
      numberStyle: 'EU_VN',
      splitDesktopMode: false,
      cachedRatesUsd: { ...FALLBACK_USD_RATES },
      cachedRatesDate: getLocalIsoDateStr(now),
      cachedRatesUpdatedAt: 0,
      cachedRatesSource: 'Offline mặc định',
    },
    countdowns: [],
    scratchpads: [
      {
        id: 'pad-1',
        title: 'Nháp nhanh 1',
        content: '',
        updatedAt: now,
      },
    ],
    activeScratchpadId: 'pad-1',
    chineseVocabNotes: [],
    wheelOptions: ['Cơm tấm', 'Phở bò', 'Bún chả', 'Bánh mì', 'Cơm gà', 'Lẩu / Nướng'],
    wheelPresets: [],
    tarotReadings: [],
  };
}

export function normalizeToolsHubData(raw?: ToolsHubData | null): ToolsHubData {
  const def = createDefaultToolsHubData();
  if (!raw || typeof raw !== 'object') return def;
  const cur = raw.currency || ({} as Partial<CurrencyToolState>);
  const watchlist =
    Array.isArray(cur.watchlist) && cur.watchlist.length > 0
      ? Array.from(new Set(cur.watchlist.map((c) => String(c).toUpperCase()).filter((c) => Boolean(CURRENCY_MAP[c]))))
      : def.currency.watchlist;
  const activeCurrency =
    cur.activeCurrency && watchlist.includes(cur.activeCurrency.toUpperCase())
      ? cur.activeCurrency.toUpperCase()
      : watchlist[0] || 'USD';
  const validRanges: CurrencyChartRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '2Y'];
  const chartRange = validRanges.includes(cur.chartRange as CurrencyChartRange)
    ? (cur.chartRange as CurrencyChartRange)
    : '3M';
  const normalizedActiveRaw = raw.activeToolId === 'SMART_CALC' ? 'SALARY_CALC' : raw.activeToolId;
  const activeToolId: UtilityToolId =
    typeof normalizedActiveRaw === 'string' && VALID_TOOL_IDS.has(normalizedActiveRaw)
      ? (normalizedActiveRaw as UtilityToolId)
      : 'CURRENCY';

  return {
    activeToolId,
    currency: {
      watchlist,
      activeCurrency,
      baseAmountInput:
        typeof cur.baseAmountInput === 'string' && cur.baseAmountInput.trim() !== ''
          ? cur.baseAmountInput
          : '1',
      chartBase:
        cur.chartBase && CURRENCY_MAP[cur.chartBase.toUpperCase()]
          ? cur.chartBase.toUpperCase()
          : 'USD',
      chartQuote:
        cur.chartQuote && CURRENCY_MAP[cur.chartQuote.toUpperCase()]
          ? cur.chartQuote.toUpperCase()
          : 'VND',
      chartRange,
      numberStyle: cur.numberStyle === 'US' ? 'US' : 'EU_VN',
      splitDesktopMode: Boolean(cur.splitDesktopMode),
      cachedRatesUsd:
        cur.cachedRatesUsd && typeof cur.cachedRatesUsd === 'object' && Object.keys(cur.cachedRatesUsd).length > 5
          ? { ...FALLBACK_USD_RATES, ...cur.cachedRatesUsd }
          : { ...FALLBACK_USD_RATES },
      cachedRatesDate: cur.cachedRatesDate || def.currency.cachedRatesDate,
      cachedRatesUpdatedAt: Number(cur.cachedRatesUpdatedAt) || 0,
      cachedRatesSource: cur.cachedRatesSource || def.currency.cachedRatesSource,
    },
    calcHistory: Array.isArray(raw.calcHistory) ? raw.calcHistory : [],
    countdowns: Array.isArray(raw.countdowns) ? raw.countdowns : def.countdowns,
    scratchpads:
      Array.isArray(raw.scratchpads) && raw.scratchpads.length > 0
        ? raw.scratchpads
        : def.scratchpads,
    activeScratchpadId: raw.activeScratchpadId || def.activeScratchpadId,
    chineseVocabNotes: Array.isArray(raw.chineseVocabNotes) ? raw.chineseVocabNotes : [],
    wheelOptions:
      Array.isArray(raw.wheelOptions) && raw.wheelOptions.length >= 2
        ? raw.wheelOptions
        : def.wheelOptions,
    wheelPresets: Array.isArray(raw.wheelPresets) ? raw.wheelPresets : [],
    tarotReadings: Array.isArray(raw.tarotReadings) ? raw.tarotReadings : [],
    salaryConfig: raw.salaryConfig,
    salaryRecords: Array.isArray(raw.salaryRecords) ? raw.salaryRecords : [],
  };
}

/**
 * Safe mathematical expression parser (+, -, *, /, parentheses) without eval().
 * Accepts both comma (1,5) and dot (1.5) decimals depending on context.
 */
export function evaluateAmountExpression(rawInput: string, numberStyle: CurrencyNumberStyle = 'EU_VN'): number {
  let s = String(rawInput || '').trim();
  if (!s) return 0;

  // Normalize display symbols & spaces
  s = s.replace(/[×xX]/g, '*').replace(/[÷]/g, '/').replace(/\s+/g, '');

  // If no operators, handle thousands/decimal separator cleanly
  const hasOperators = /[+\-*/()]/.test(s.replace(/^-/, ''));
  const normalizeNumToken = (token: string): string => {
    const hasComma = token.includes(',');
    const hasDot = token.includes('.');
    if (hasComma && hasDot) {
      // Whichever appears last is the decimal separator
      if (token.lastIndexOf(',') > token.lastIndexOf('.')) {
        return token.replace(/\./g, '').replace(',', '.');
      }
      return token.replace(/,/g, '');
    }
    if (hasComma) {
      const parts = token.split(',');
      if (parts.length > 2) return token.replace(/,/g, '');
      // In EU_VN style comma is decimal; in US style 3 digits after comma is thousands
      if (numberStyle === 'US' && parts[1].length === 3 && parts[0].length <= 3) {
        return token.replace(/,/g, '');
      }
      return token.replace(',', '.');
    }
    if (hasDot) {
      const parts = token.split('.');
      if (parts.length > 2) return token.replace(/\./g, '');
      if (numberStyle === 'EU_VN' && parts[1].length === 3 && parts[0].length >= 1 && parts[0] !== '0') {
        return token.replace(/\./g, '');
      }
      return token;
    }
    return token;
  };

  if (!hasOperators) {
    const parsed = Number(normalizeNumToken(s));
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0;
  }

  // Tokenize numbers & operators safely
  const tokens: string[] = [];
  let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if ('+-*/()'.includes(ch)) {
      tokens.push(ch);
      i++;
    } else if (/[0-9.,]/.test(ch)) {
      let numStr = '';
      while (i < s.length && /[0-9.,]/.test(s[i])) {
        numStr += s[i++];
      }
      tokens.push(normalizeNumToken(numStr));
    } else {
      i++;
    }
  }

  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];

  const parseExpr = (): number => {
    let val = parseTerm();
    while (peek() === '+' || peek() === '-') {
      const op = consume();
      const rhs = parseTerm();
      val = op === '+' ? val + rhs : val - rhs;
    }
    return val;
  };

  const parseTerm = (): number => {
    let val = parseFactor();
    while (peek() === '*' || peek() === '/') {
      const op = consume();
      const rhs = parseFactor();
      if (op === '*') val *= rhs;
      else val = rhs !== 0 ? val / rhs : 0;
    }
    return val;
  };

  const parseFactor = (): number => {
    if (peek() === '+') {
      consume();
      return parseFactor();
    }
    if (peek() === '-') {
      consume();
      return -parseFactor();
    }
    if (peek() === '(') {
      consume();
      const val = parseExpr();
      if (peek() === ')') consume();
      return val;
    }
    const tok = consume();
    const n = Number(tok);
    return Number.isFinite(n) ? n : 0;
  };

  try {
    const result = parseExpr();
    if (!Number.isFinite(result)) return 0;
    return Math.max(0, result);
  } catch {
    return 0;
  }
}

export function convertCurrencyAmount(
  amount: number,
  fromCode: string,
  toCode: string,
  usdRates: Record<string, number>
): number {
  if (!Number.isFinite(amount) || amount === 0) return 0;
  const from = fromCode.toUpperCase();
  const to = toCode.toUpperCase();
  if (from === to) return amount;
  const rFrom = usdRates[from] ?? FALLBACK_USD_RATES[from];
  const rTo = usdRates[to] ?? FALLBACK_USD_RATES[to];
  if (!rFrom || !rTo) return 0;
  return (amount / rFrom) * rTo;
}

/**
 * Formats currency values with natural precision mirroring the iOS Currency app:
 * e.g. €1,00 | US$1,0946 | ₫28.281,51 | CN¥7,2952 | ¥174,65 | £0,83563 | Fr 0,91518
 */
export function formatCurrencyPillValue(
  amount: number,
  code: string,
  numberStyle: CurrencyNumberStyle = 'EU_VN',
  options?: { isBaseActive?: boolean; includeSymbol?: boolean }
): string {
  const meta = CURRENCY_MAP[code.toUpperCase()];
  const sym = options?.includeSymbol === false ? '' : meta?.symbol || `${code} `;
  const locale = numberStyle === 'US' ? 'en-US' : 'de-DE';

  if (!Number.isFinite(amount)) return `${sym}0`;
  const abs = Math.abs(amount);

  let minFrac = 2;
  let maxFrac = 2;

  if (options?.isBaseActive) {
    minFrac = abs >= 1000 && Number.isInteger(abs) ? 0 : 2;
    maxFrac = abs < 1 ? 6 : 4;
  } else if (abs === 0) {
    minFrac = 2;
    maxFrac = 2;
  } else if (abs >= 1_000_000) {
    minFrac = 0;
    maxFrac = 0;
  } else if (abs >= 1000) {
    minFrac = code === 'VND' || code === 'KRW' || code === 'JPY' || code === 'IDR' ? 2 : 2;
    maxFrac = 2;
  } else if (abs >= 100) {
    minFrac = 2;
    maxFrac = 2;
  } else if (abs >= 1) {
    minFrac = 2;
    maxFrac = 4;
  } else if (abs >= 0.01) {
    minFrac = 4;
    maxFrac = 5;
  } else if (abs >= 0.0001) {
    minFrac = 5;
    maxFrac = 6;
  } else {
    minFrac = 6;
    maxFrac = 8;
  }

  const formatted = new Intl.NumberFormat(locale, {
    minimumFractionDigits: minFrac,
    maximumFractionDigits: maxFrac,
  }).format(amount);

  return `${sym}${formatted}`;
}

export function formatCompactUsdVndPill(usdRates?: Record<string, number>): string {
  const vnd = usdRates?.VND || FALLBACK_USD_RATES.VND;
  const k = vnd / 1000;
  return `1$ ≈ ${k.toFixed(1).replace('.', ',')}k₫`;
}

/* ============================================================================
   LIVE EXCHANGE RATES + HISTORICAL TIME-SERIES ENGINE (CORS-FREE, CACHED)
   ============================================================================ */

export interface LiveRatesFetchResult {
  rates: Record<string, number>;
  date: string;
  source: string;
  updatedAt: number;
}

const KNOWN_CODES_LOWER = new Set(CURRENCY_CATALOG.map((c) => c.code.toLowerCase()));

function mergeRatesIntoMap(
  target: Record<string, number>,
  sourceObj: Record<string, unknown>
): void {
  for (const [k, v] of Object.entries(sourceObj)) {
    const upper = k.toUpperCase();
    if (!KNOWN_CODES_LOWER.has(k.toLowerCase())) continue;
    const num = typeof v === 'number' ? v : typeof v === 'string' ? Number(v) : NaN;
    if (Number.isFinite(num) && num > 0) {
      target[upper] = num;
    }
  }
}

/**
 * Fetches REAL-TIME accurate spot exchange rates by combining:
 * 1) Coinbase Live Spot Exchange Rates (updates minute-by-minute, fiat + crypto, CORS *)
 * 2) Open ExchangeRate-API (official daily fiat spot for all 166 currencies, CORS *)
 * 3) Optional jsDelivr Metals supplement (XAU/XAG gold & silver)
 * Always stamps exact local wall-clock date/time so currency timestamps are never stale by a day!
 */
export async function fetchLatestUsdRates(): Promise<LiveRatesFetchResult> {
  const now = Date.now();
  const localToday = getLocalIsoDateStr(now);

  const fetchCoinbase = async (): Promise<Record<string, unknown> | null> => {
    try {
      const res = await fetch('https://api.coinbase.com/v2/exchange-rates?currency=USD', {
        cache: 'no-store',
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json?.data?.rates && typeof json.data.rates === 'object' ? json.data.rates : null;
    } catch {
      return null;
    }
  };

  const fetchOpenEr = async (): Promise<{ rates: Record<string, unknown>; unixMs: number } | null> => {
    try {
      const res = await fetch('https://open.er-api.com/v6/latest/USD', { cache: 'no-store' });
      if (!res.ok) return null;
      const json = await res.json();
      if (json?.result !== 'success' || !json?.rates) return null;
      const unixMs = Number(json.time_last_update_unix) ? Number(json.time_last_update_unix) * 1000 : now;
      return { rates: json.rates, unixMs };
    } catch {
      return null;
    }
  };

  const fetchMetalsFallback = async (): Promise<Record<string, unknown> | null> => {
    try {
      const res = await fetch(
        'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.min.json',
        { cache: 'no-store' }
      );
      if (!res.ok) return null;
      const json = await res.json();
      return json?.usd && typeof json.usd === 'object' ? json.usd : null;
    } catch {
      return null;
    }
  };

  const [cbRates, erRes, metalsRates] = await Promise.all([
    fetchCoinbase(),
    fetchOpenEr(),
    fetchMetalsFallback(),
  ]);

  if (!cbRates && !erRes && !metalsRates) {
    throw new Error('Không thể kết nối máy chủ tỷ giá trực tuyến (đang dùng tỷ giá đã lưu gần nhất).');
  }

  // Merge in reverse priority order so real-time Coinbase Spot wins for every supported currency,
  // Open ER-API covers all official fiat, and jsDelivr fills XAU/XAG metals!
  const merged: Record<string, number> = { ...FALLBACK_USD_RATES, USD: 1 };
  if (metalsRates) mergeRatesIntoMap(merged, metalsRates);
  if (erRes?.rates) mergeRatesIntoMap(merged, erRes.rates);
  if (cbRates) mergeRatesIntoMap(merged, cbRates);
  merged.USD = 1;

  const sources: string[] = [];
  if (cbRates) sources.push('Coinbase Spot');
  if (erRes) sources.push('Open FX');
  if (sources.length === 0 && metalsRates) sources.push('Currency FX');

  return {
    rates: merged,
    date: localToday,
    source: sources.join(' + '),
    updatedAt: now,
  };
}

/* ============================================================================
   HISTORICAL CHART SERIES (1D / 1W / 1M / 3M / 6M / 1Y / 2Y)
   ============================================================================ */

export interface CurrencyHistoryPoint {
  date: string; // YYYY-MM-DD
  rate: number;
}

export interface CurrencyHistorySeries {
  base: string;
  quote: string;
  range: CurrencyChartRange;
  points: CurrencyHistoryPoint[];
  startRate: number;
  endRate: number;
  changeAbs: number;
  changePct: number;
  high: number;
  low: number;
  avg: number;
}

const SNAPSHOT_CACHE_KEY = 'LEN_NUI_FX_DAILY_SNAPSHOTS_V1';
const memorySnapshotCache: Map<string, Record<string, number>> = new Map();
let snapshotCacheHydrated = false;

function hydrateSnapshotCache(): void {
  if (snapshotCacheHydrated) return;
  snapshotCacheHydrated = true;
  try {
    const raw = localStorage.getItem(SNAPSHOT_CACHE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      for (const [dt, rates] of Object.entries(parsed)) {
        if (rates && typeof rates === 'object') {
          memorySnapshotCache.set(dt, rates as Record<string, number>);
        }
      }
    }
  } catch {
    // ignore storage errors
  }
}

function flushSnapshotCache(): void {
  try {
    // Keep at most 260 recent cached dates (~200KB total) to stay super light in localStorage
    const entries = Array.from(memorySnapshotCache.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-260);
    const obj: Record<string, Record<string, number>> = {};
    for (const [k, v] of entries) obj[k] = v;
    localStorage.setItem(SNAPSHOT_CACHE_KEY, JSON.stringify(obj));
  } catch {
    // ignore quota errors
  }
}

function formatUtcDateDaysAgo(daysAgo: number, anchorMs: number = Date.now()): string {
  const d = new Date(anchorMs - daysAgo * 86400000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function buildSampleDatesForRange(range: CurrencyChartRange, anchorMs: number): string[] {
  const totalDaysMap: Record<CurrencyChartRange, { totalDays: number; points: number }> = {
    '1D': { totalDays: 3, points: 4 },
    '1W': { totalDays: 7, points: 8 },
    '1M': { totalDays: 30, points: 28 },
    '3M': { totalDays: 90, points: 40 },
    '6M': { totalDays: 180, points: 42 },
    '1Y': { totalDays: 365, points: 46 },
    '2Y': { totalDays: 730, points: 48 },
  };
  const cfg = totalDaysMap[range];
  const dateSet = new Set<string>();
  for (let i = 0; i < cfg.points; i++) {
    const ratio = cfg.points <= 1 ? 0 : i / (cfg.points - 1);
    const daysAgo = Math.round((1 - ratio) * cfg.totalDays);
    dateSet.add(formatUtcDateDaysAgo(daysAgo, anchorMs));
  }
  return Array.from(dateSet).sort();
}

async function fetchSnapshotForDate(dateStr: string): Promise<{ date: string; rates: Record<string, number> } | null> {
  hydrateSnapshotCache();
  const cached = memorySnapshotCache.get(dateStr);
  if (cached) return { date: dateStr, rates: cached };

  const urls = [
    `https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@${dateStr}/v1/currencies/usd.min.json`,
    `https://${dateStr}.currency-api.pages.dev/v1/currencies/usd.min.json`,
  ];

  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (!res.ok) continue;
      const json = await res.json();
      if (!json?.usd || typeof json.usd !== 'object') continue;
      const compact: Record<string, number> = { USD: 1 };
      for (const [k, v] of Object.entries(json.usd)) {
        if (KNOWN_CODES_LOWER.has(k.toLowerCase()) && typeof v === 'number' && Number.isFinite(v) && v > 0) {
          compact[k.toUpperCase()] = v;
        }
      }
      const actualDate = String(json.date || dateStr);
      memorySnapshotCache.set(dateStr, compact);
      if (actualDate !== dateStr) {
        memorySnapshotCache.set(actualDate, compact);
      }
      return { date: actualDate, rates: compact };
    } catch {
      // try fallback mirror
    }
  }
  return null;
}

export async function fetchPairHistorySeries(
  baseCode: string,
  quoteCode: string,
  range: CurrencyChartRange,
  latestUsdRates: Record<string, number>,
  latestDateStr?: string
): Promise<CurrencyHistorySeries> {
  hydrateSnapshotCache();
  const base = baseCode.toUpperCase();
  const quote = quoteCode.toUpperCase();

  // Anchor to latest known FX snapshot date (or yesterday UTC if today not published yet)
  const parsedAnchor =
    latestDateStr && /^\d{4}-\d{2}-\d{2}$/.test(latestDateStr)
      ? Date.parse(`${latestDateStr}T12:00:00Z`)
      : Date.now() - 86400000;
  const anchorMs = Number.isFinite(parsedAnchor) ? parsedAnchor : Date.now() - 86400000;
  const targetDates = buildSampleDatesForRange(range, anchorMs);

  // Batch fetch missing historical snapshots (concurrency = 10 over HTTP/2)
  const snapshots: Array<{ date: string; rates: Record<string, number> }> = [];
  const batchSize = 10;
  let fetchedNewAny = false;

  for (let i = 0; i < targetDates.length; i += batchSize) {
    const slice = targetDates.slice(i, i + batchSize);
    const results = await Promise.all(
      slice.map(async (dt) => {
        const had = memorySnapshotCache.has(dt);
        const snap = await fetchSnapshotForDate(dt);
        if (!had && snap) fetchedNewAny = true;
        return snap;
      })
    );
    for (const r of results) {
      if (r) snapshots.push(r);
    }
  }

  if (fetchedNewAny) {
    flushSnapshotCache();
  }

  // Always include today's local live spot rate as the exact final point
  const liveDate = getLocalIsoDateStr(Date.now());

  const byDate = new Map<string, number>();
  for (const snap of snapshots) {
    const rate = convertCurrencyAmount(1, base, quote, snap.rates);
    if (rate > 0 && Number.isFinite(rate)) {
      byDate.set(snap.date, rate);
    }
  }

  const latestRate = convertCurrencyAmount(1, base, quote, latestUsdRates);
  if (latestRate > 0 && Number.isFinite(latestRate)) {
    byDate.set(liveDate, latestRate);
  }

  const points: CurrencyHistoryPoint[] = Array.from(byDate.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, rate]) => ({ date, rate }));

  // If offline and we only got 0-1 points, still return a graceful flat baseline
  if (points.length === 0) {
    const r = latestRate || 1;
    points.push({ date: liveDate, rate: r });
  }

  const startRate = points[0].rate;
  const endRate = points[points.length - 1].rate;
  const changeAbs = endRate - startRate;
  const changePct = startRate > 0 ? (changeAbs / startRate) * 100 : 0;

  let high = points[0].rate;
  let low = points[0].rate;
  let sum = 0;
  for (const p of points) {
    if (p.rate > high) high = p.rate;
    if (p.rate < low) low = p.rate;
    sum += p.rate;
  }

  return {
    base,
    quote,
    range,
    points,
    startRate,
    endRate,
    changeAbs,
    changePct,
    high,
    low,
    avg: sum / points.length,
  };
}
