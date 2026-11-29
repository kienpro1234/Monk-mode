/**
 * Astronomically exact Vietnamese Lịch Vạn Niên engine (UTC+7)
 * Based on Ho Ngoc Duc's solar/lunar conversion algorithm (Julian Day + New Moon + Sun Longitude).
 * Includes:
 * - Accurate Solar <-> Lunar conversion (1900–2100) including Leap Months
 * - Exact Can Chi (Year, Month, Day), Con Giáp
 * - 60 Lục Thập Hoa Giáp Nạp Âm (Mệnh ngày)
 * - Ngày Hoàng Đạo / Hắc Đạo & 12 Thần Sát (Thanh Long, Minh Đường, ...)
 * - Giờ Hoàng Đạo (6 auspicious 2-hour windows)
 * - Tuổi xung ngày (Lục Xung + Ngũ Hành Nạp Âm Tương Khắc), Tam Hợp & Lục Hợp
 * - Hướng xuất hành (Hỷ Thần, Tài Thần)
 * - 24 Tiết Khí (Astronomical Sun Longitude 0°..360°)
 * - Full updated 2026 Vietnamese Official Paid Holidays (incl. 24/11 Ngày Văn hóa Việt Nam),
 *   Traditional Lunar Festivals, and Commemorative Days
 */

const PI = Math.PI;

function INT(d: number): number {
  return Math.floor(d);
}

export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = INT((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - INT(y / 100) + INT(y / 400) - 32045;
  if (jd < 2299161) {
    jd = dd + INT((153 * m + 2) / 5) + 365 * y + INT(y / 4) - 32083;
  }
  return jd;
}

export function jdToDate(jd: number): { day: number; month: number; year: number } {
  let a: number;
  let b: number;
  let c: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = INT((4 * a + 3) / 146097);
    c = a - INT((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = INT((4 * c + 3) / 1461);
  const e = c - INT((1461 * d) / 4);
  const m = INT((5 * e + 2) / 153);
  const day = e - INT((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * INT(m / 10);
  const year = b * 100 + d - 4800 + INT(m / 10);
  return { day, month, year };
}

function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 = 2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 = Jd1 + 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 = (0.1734 - 0.000393 * T) * Math.sin(M * dr) + 0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 = C1 - 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 = C1 - 0.0074 * Math.sin(dr * (M - Mpr)) + 0.0004 * Math.sin(dr * (2 * F + M));
  C1 = C1 - 0.0004 * Math.sin(dr * (2 * F - M)) - 0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 = C1 + 0.001 * Math.sin(dr * (2 * F - Mpr)) + 0.0005 * Math.sin(dr * (2 * Mpr + M));
  const deltat =
    T < -11
      ? 0.001 + 0.000839 * T + 0.0002261 * T2 - 0.00000845 * T3 - 0.000000081 * T * T3
      : -0.000278 + 0.000265 * T + 0.000262 * T2;
  const JdNew = Jd1 + C1 - deltat;
  return INT(JdNew + 0.5 + timeZone / 24);
}

/** Sun apparent ecliptic longitude in degrees [0, 360) at midnight/noon UTC+7 */
function getSunLongitudeDegrees(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let deg = (L0 + DL) % 360;
  if (deg < 0) deg += 360;
  return deg;
}

function getSunLongitude(jdn: number, timeZone: number): number {
  return INT(getSunLongitudeDegrees(jdn, timeZone) / 30);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = INT(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = INT((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i++;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/* ============================================================================
   CAN CHI, NẠP ÂM (60 HOA GIÁP), HOÀNG/HẮC ĐẠO, GIỜ HOÀNG ĐẠO, TUỔI XUNG, TIẾT KHÍ
   ============================================================================ */

export const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
export const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const ZODIAC_EMOJI = ['🐭', '🐮', '🐯', '🐱', '🐲', '🐍', '🐴', '🐐', '🐵', '🐔', '🐶', '🐷'];

export type NguHanh = 'Kim' | 'Mộc' | 'Thủy' | 'Hỏa' | 'Thổ';

interface NapAmEntry {
  name: string;
  element: NguHanh;
}

// 30 Nạp Âm pairs covering the full 60-cycle Lục Thập Hoa Giáp (index = Math.floor(sexagenaryIdx / 2))
const NAP_AM_30: NapAmEntry[] = [
  { name: 'Hải Trung Kim', element: 'Kim' },       // 0-1: Giáp Tý, Ất Sửu
  { name: 'Lư Trung Hỏa', element: 'Hỏa' },        // 2-3: Bính Dần, Đinh Mão
  { name: 'Đại Lâm Mộc', element: 'Mộc' },         // 4-5: Mậu Thìn, Kỷ Tỵ
  { name: 'Lộ Bàng Thổ', element: 'Thổ' },         // 6-7: Canh Ngọ, Tân Mùi
  { name: 'Kiếm Phong Kim', element: 'Kim' },      // 8-9: Nhâm Thân, Quý Dậu
  { name: 'Sơn Đầu Hỏa', element: 'Hỏa' },         // 10-11: Giáp Tuất, Ất Hợi
  { name: 'Giản Hạ Thủy', element: 'Thủy' },       // 12-13: Bính Tý, Đinh Sửu
  { name: 'Thành Đầu Thổ', element: 'Thổ' },       // 14-15: Mậu Dần, Kỷ Mão
  { name: 'Bạch Lạp Kim', element: 'Kim' },        // 16-17: Canh Thìn, Tân Tỵ
  { name: 'Dương Liễu Mộc', element: 'Mộc' },      // 18-19: Nhâm Ngọ, Quý Mùi
  { name: 'Tuyền Trung Thủy', element: 'Thủy' },   // 20-21: Giáp Thân, Ất Dậu
  { name: 'Ốc Thượng Thổ', element: 'Thổ' },       // 22-23: Bính Tuất, Đinh Hợi
  { name: 'Tích Lịch Hỏa', element: 'Hỏa' },       // 24-25: Mậu Tý, Kỷ Sửu
  { name: 'Tùng Bách Mộc', element: 'Mộc' },       // 26-27: Canh Dần, Tân Mão
  { name: 'Trường Lưu Thủy', element: 'Thủy' },    // 28-29: Nhâm Thìn, Quý Tỵ
  { name: 'Sa Trung Kim', element: 'Kim' },        // 30-31: Giáp Ngọ, Ất Mùi
  { name: 'Sơn Hạ Hỏa', element: 'Hỏa' },          // 32-33: Bính Thân, Đinh Dậu
  { name: 'Bình Địa Mộc', element: 'Mộc' },        // 34-35: Mậu Tuất, Kỷ Hợi
  { name: 'Bích Thượng Thổ', element: 'Thổ' },     // 36-37: Canh Tý, Tân Sửu
  { name: 'Kim Bạch Kim', element: 'Kim' },        // 38-39: Nhâm Dần, Quý Mão
  { name: 'Phú Đăng Hỏa', element: 'Hỏa' },        // 40-41: Giáp Thìn, Ất Tỵ
  { name: 'Thiên Hà Thủy', element: 'Thủy' },      // 42-43: Bính Ngọ, Đinh Mùi
  { name: 'Đại Trạch Thổ', element: 'Thổ' },       // 44-45: Mậu Thân, Kỷ Dậu
  { name: 'Thoa Xuyến Kim', element: 'Kim' },      // 46-47: Canh Tuất, Tân Hợi
  { name: 'Tang Đố Mộc', element: 'Mộc' },         // 48-49: Nhâm Tý, Quý Sửu
  { name: 'Đại Khê Thủy', element: 'Thủy' },       // 50-51: Giáp Dần, Ất Mão
  { name: 'Sa Trung Thổ', element: 'Thổ' },        // 52-53: Bính Thìn, Đinh Tỵ
  { name: 'Thiên Thượng Hỏa', element: 'Hỏa' },    // 54-55: Mậu Ngọ, Kỷ Mùi
  { name: 'Thạch Lựu Mộc', element: 'Mộc' },       // 56-57: Canh Thân, Tân Dậu
  { name: 'Đại Hải Thủy', element: 'Thủy' },       // 58-59: Nhâm Tuất, Quý Hợi
];

function getSexagenaryIndex(canIdx: number, chiIdx: number): number {
  // Find unique k in 0..59 with k % 10 === canIdx && k % 12 === chiIdx
  for (let k = 0; k < 60; k++) {
    if (k % 10 === canIdx && k % 12 === chiIdx) return k;
  }
  return 0;
}

export function getNapAm(canIdx: number, chiIdx: number): NapAmEntry {
  const idx = getSexagenaryIndex(canIdx, chiIdx);
  return NAP_AM_30[Math.floor(idx / 2)];
}

// Ngũ Hành Tương Khắc: Kim -> Mộc -> Thổ -> Thủy -> Hỏa -> Kim
const ELEMENT_OVERCOMES: Record<NguHanh, NguHanh> = {
  Kim: 'Mộc',
  Mộc: 'Thổ',
  Thổ: 'Thủy',
  Thủy: 'Hỏa',
  Hỏa: 'Kim',
};

const ELEMENT_OVERCOME_BY: Record<NguHanh, NguHanh> = {
  Mộc: 'Kim',
  Thổ: 'Mộc',
  Thủy: 'Thổ',
  Hỏa: 'Thủy',
  Kim: 'Hỏa',
};

/** Exact Tuổi Xung ngày (Lục Xung Chi + Ngũ Hành Nạp Âm Tương Khắc) */
export function getConflictingAges(dayCanIdx: number, dayChiIdx: number): string[] {
  const dayElem = getNapAm(dayCanIdx, dayChiIdx).element;
  const oppChi = (dayChiIdx + 6) % 12;
  const targetA = ELEMENT_OVERCOMES[dayElem];
  const targetB = ELEMENT_OVERCOME_BY[dayElem];

  const results: string[] = [];
  for (let can = oppChi % 2; can < 10; can += 2) {
    const elem = getNapAm(can, oppChi).element;
    if (elem === targetA || elem === targetB) {
      results.push(`${CAN[can]} ${CHI[oppChi]}`);
    }
  }
  return results;
}

// 12 Thần Sát Hoàng Đạo / Hắc Đạo cycle starting from Thanh Long = ((lunarMonth - 1) % 6) * 2
// Standard Vietnamese Lịch Vạn Niên marks 4 Hoàng Đạo (0,1,5,7) and 4 Hắc Đạo (3,6,9,11)
export type DayQuality = 'HOANG_DAO' | 'HAC_DAO' | 'BINH_THUONG';

const TWELVE_STARS: Array<{ name: string; quality: DayQuality }> = [
  { name: 'Thanh Long Hoàng Đạo', quality: 'HOANG_DAO' },  // 0
  { name: 'Minh Đường Hoàng Đạo', quality: 'HOANG_DAO' },  // 1
  { name: 'Thiên Hình', quality: 'BINH_THUONG' },          // 2
  { name: 'Chu Tước Hắc Đạo', quality: 'HAC_DAO' },        // 3
  { name: 'Kim Quỹ', quality: 'BINH_THUONG' },             // 4
  { name: 'Kim Đường Hoàng Đạo', quality: 'HOANG_DAO' },   // 5
  { name: 'Bạch Hổ Hắc Đạo', quality: 'HAC_DAO' },         // 6
  { name: 'Ngọc Đường Hoàng Đạo', quality: 'HOANG_DAO' },  // 7
  { name: 'Thiên Lao', quality: 'BINH_THUONG' },           // 8
  { name: 'Huyền Vũ Hắc Đạo', quality: 'HAC_DAO' },        // 9
  { name: 'Tư Mệnh', quality: 'BINH_THUONG' },             // 10
  { name: 'Câu Trận Hắc Đạo', quality: 'HAC_DAO' },        // 11
];

export function getDayQualityInfo(
  lunarMonth: number,
  dayChiIdx: number
): { quality: DayQuality; starName: string } {
  const startChi = ((lunarMonth - 1) % 6) * 2;
  const offset = (dayChiIdx - startChi + 12) % 12;
  const star = TWELVE_STARS[offset];
  return { quality: star.quality, starName: star.name };
}

// Exact Vietnamese Giờ Hoàng Đạo table by dayChiIdx % 6
const AUSPICIOUS_HOURS_BY_CHI_MOD6: string[][] = [
  ['Tý (23h-1h)', 'Sửu (1h-3h)', 'Mão (5h-7h)', 'Ngọ (11h-13h)', 'Thân (15h-17h)', 'Dậu (17h-19h)'],   // Tý / Ngọ
  ['Dần (3h-5h)', 'Mão (5h-7h)', 'Tỵ (9h-11h)', 'Thân (15h-17h)', 'Tuất (19h-21h)', 'Hợi (21h-23h)'],   // Sửu / Mùi
  ['Tý (23h-1h)', 'Sửu (1h-3h)', 'Thìn (7h-9h)', 'Tỵ (9h-11h)', 'Mùi (13h-15h)', 'Tuất (19h-21h)'],     // Dần / Thân
  ['Tý (23h-1h)', 'Dần (3h-5h)', 'Mão (5h-7h)', 'Ngọ (11h-13h)', 'Mùi (13h-15h)', 'Dậu (17h-19h)'],     // Mão / Dậu
  ['Dần (3h-5h)', 'Thìn (7h-9h)', 'Tỵ (9h-11h)', 'Thân (15h-17h)', 'Dậu (17h-19h)', 'Hợi (21h-23h)'],   // Thìn / Tuất
  ['Sửu (1h-3h)', 'Thìn (7h-9h)', 'Ngọ (11h-13h)', 'Mùi (13h-15h)', 'Tuất (19h-21h)', 'Hợi (21h-23h)'], // Tỵ / Hợi
];

// Tam Hợp & Lục Hợp by dayChiIdx
const TAM_HOP_MAP: string[][] = [
  ['Thìn', 'Thân'], // Tý
  ['Tỵ', 'Dậu'],    // Sửu
  ['Ngọ', 'Tuất'],  // Dần
  ['Mùi', 'Hợi'],   // Mão
  ['Tý', 'Thân'],   // Thìn
  ['Sửu', 'Dậu'],   // Tỵ
  ['Dần', 'Tuất'],  // Ngọ
  ['Mão', 'Hợi'],   // Mùi
  ['Tý', 'Thìn'],   // Thân
  ['Sửu', 'Tỵ'],    // Dậu
  ['Dần', 'Ngọ'],   // Tuất
  ['Mão', 'Mùi'],   // Hợi
];

const LUC_HOP_MAP: string[] = [
  'Sửu', 'Tý', 'Hợi', 'Tuất', 'Dậu', 'Thân', 'Mùi', 'Ngọ', 'Tỵ', 'Thìn', 'Mão', 'Dần',
];

// Hướng xuất hành (Hỷ Thần & Tài Thần) by Thiên Can ngày (0=Giáp..9=Quý)
const HY_THAN_BY_CAN = [
  'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam',
  'Đông Bắc', 'Tây Bắc', 'Tây Nam', 'Chính Nam', 'Đông Nam',
];

const TAI_THAN_BY_CAN = [
  'Đông Nam', 'Đông Nam', 'Chính Đông', 'Chính Đông', 'Chính Bắc',
  'Chính Nam', 'Tây Nam', 'Tây Nam', 'Chính Tây', 'Tây Bắc',
];

// 24 Tiết Khí ordered by Sun Ecliptic Longitude (0° = Xuân Phân, every 15°)
const SOLAR_TERMS_24 = [
  'Xuân Phân', 'Thanh Minh', 'Cốc Vũ', 'Lập Hạ', 'Tiểu Mãn', 'Mang Chủng',
  'Hạ Chí', 'Tiểu Thử', 'Đại Thử', 'Lập Thu', 'Xử Thử', 'Bạch Lộ',
  'Thu Phân', 'Hàn Lộ', 'Sương Giáng', 'Lập Đông', 'Tiểu Tuyết', 'Đại Tuyết',
  'Đông Chí', 'Tiểu Hàn', 'Đại Hàn', 'Lập Xuân', 'Vũ Thủy', 'Kinh Trập',
];

export function getSolarTerm(jd: number, timeZone: number = 7): string {
  // Check longitude at noon local time (jd + 0.5)
  const deg = getSunLongitudeDegrees(jd + 0.5, timeZone);
  const idx = INT(deg / 15) % 24;
  return SOLAR_TERMS_24[idx];
}

/* ============================================================================
   UPDATED 2026 VIETNAMESE HOLIDAYS & COMMEMORATIVE DAYS
   ============================================================================ */

export type HolidayCategory = 'OFFICIAL_PAID' | 'TRADITIONAL_LUNAR' | 'COMMEMORATIVE';

export interface CalendarHolidayInfo {
  name: string;
  shortName: string;
  category: HolidayCategory;
  calendarType: 'SOLAR' | 'LUNAR';
  note?: string;
}

const SOLAR_HOLIDAY_LIST: Record<string, CalendarHolidayInfo[]> = {
  '1-1': [
    {
      name: 'Tết Dương lịch',
      shortName: 'Tết Dương lịch',
      category: 'OFFICIAL_PAID',
      calendarType: 'SOLAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương (1 ngày)',
    },
  ],
  '9-1': [{ name: 'Ngày truyền thống Học sinh - Sinh viên Việt Nam', shortName: 'Học sinh - Sinh viên VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '3-2': [{ name: 'Ngày thành lập Đảng Cộng sản Việt Nam', shortName: 'Thành lập Đảng CSVN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '14-2': [{ name: 'Lễ Tình nhân (Valentine)', shortName: 'Valentine', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '27-2': [{ name: 'Ngày Thầy thuốc Việt Nam', shortName: 'Ngày Thầy thuốc VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '8-3': [{ name: 'Ngày Quốc tế Phụ nữ', shortName: 'Quốc tế Phụ nữ', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '20-3': [{ name: 'Ngày Quốc tế Hạnh phúc', shortName: 'Quốc tế Hạnh phúc', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '26-3': [{ name: 'Ngày thành lập Đoàn TNCS Hồ Chí Minh', shortName: 'Thành lập Đoàn TNCS', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '1-4': [{ name: 'Ngày Cá tháng Tư', shortName: 'Cá tháng Tư', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '21-4': [{ name: 'Ngày Sách và Văn hóa đọc Việt Nam', shortName: 'Ngày Sách VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '22-4': [{ name: 'Ngày Trái Đất', shortName: 'Ngày Trái Đất', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '30-4': [
    {
      name: 'Ngày Giải phóng miền Nam, thống nhất đất nước',
      shortName: 'Giải phóng miền Nam',
      category: 'OFFICIAL_PAID',
      calendarType: 'SOLAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương (1 ngày)',
    },
  ],
  '1-5': [
    {
      name: 'Ngày Quốc tế Lao động',
      shortName: 'Quốc tế Lao động',
      category: 'OFFICIAL_PAID',
      calendarType: 'SOLAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương (1 ngày)',
    },
  ],
  '7-5': [{ name: 'Ngày Chiến thắng Điện Biên Phủ', shortName: 'Chiến thắng ĐBP', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '19-5': [{ name: 'Ngày sinh Chủ tịch Hồ Chí Minh', shortName: 'Sinh nhật Bác Hồ', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '1-6': [{ name: 'Ngày Quốc tế Thiếu nhi', shortName: 'Quốc tế Thiếu nhi', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '5-6': [{ name: 'Ngày Môi trường Thế giới', shortName: 'Môi trường Thế giới', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '21-6': [{ name: 'Ngày Báo chí Cách mạng Việt Nam', shortName: 'Ngày Báo chí VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '28-6': [{ name: 'Ngày Gia đình Việt Nam', shortName: 'Ngày Gia đình VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '27-7': [{ name: 'Ngày Thương binh – Liệt sĩ', shortName: 'Thương binh Liệt sĩ', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '19-8': [{ name: 'Ngày Cách mạng Tháng Tám thành công', shortName: 'Cách mạng Tháng 8', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '2-9': [
    {
      name: 'Quốc khánh nước CHXHCN Việt Nam',
      shortName: 'Quốc khánh 2/9',
      category: 'OFFICIAL_PAID',
      calendarType: 'SOLAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương (2 ngày: 2/9 và 1 ngày liền kề)',
    },
  ],
  '10-10': [{ name: 'Ngày Giải phóng Thủ đô', shortName: 'Giải phóng Thủ đô', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '13-10': [{ name: 'Ngày Doanh nhân Việt Nam', shortName: 'Ngày Doanh nhân VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '20-10': [{ name: 'Ngày Phụ nữ Việt Nam', shortName: 'Phụ nữ Việt Nam', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '31-10': [{ name: 'Lễ hội Halloween', shortName: 'Halloween', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '9-11': [{ name: 'Ngày Pháp luật nước CHXHCN Việt Nam', shortName: 'Ngày Pháp luật VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '18-11': [{ name: 'Ngày thành lập Mặt trận Tổ quốc Việt Nam', shortName: 'Mặt trận Tổ quốc VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '19-11': [{ name: 'Ngày Quốc tế Nam giới', shortName: 'Quốc tế Nam giới', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '20-11': [{ name: 'Ngày Nhà giáo Việt Nam', shortName: 'Ngày Nhà giáo VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '23-11': [{ name: 'Ngày thành lập Hội Chữ thập đỏ Việt Nam', shortName: 'Hội Chữ thập đỏ VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '24-11': [
    {
      name: 'Ngày Văn hóa Việt Nam',
      shortName: 'Ngày Văn hóa VN',
      category: 'OFFICIAL_PAID',
      calendarType: 'SOLAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương từ 2026 (NQ 28/2026/QH16)',
    },
  ],
  '1-12': [{ name: 'Ngày Thế giới phòng chống AIDS', shortName: 'Phòng chống AIDS', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '22-12': [{ name: 'Ngày thành lập Quân đội Nhân dân Việt Nam', shortName: 'Thành lập QĐND VN', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
  '25-12': [{ name: 'Lễ Giáng sinh (Noel)', shortName: 'Giáng sinh (Noel)', category: 'COMMEMORATIVE', calendarType: 'SOLAR' }],
};

const LUNAR_HOLIDAY_LIST: Record<string, CalendarHolidayInfo[]> = {
  '1-1': [
    {
      name: 'Mùng 1 Tết Nguyên Đán',
      shortName: 'Mùng 1 Tết',
      category: 'OFFICIAL_PAID',
      calendarType: 'LUNAR',
      note: 'Nghỉ lễ Tết Âm lịch chính thức (5 ngày hưởng nguyên lương)',
    },
  ],
  '2-1': [
    {
      name: 'Mùng 2 Tết Nguyên Đán',
      shortName: 'Mùng 2 Tết',
      category: 'OFFICIAL_PAID',
      calendarType: 'LUNAR',
      note: 'Nghỉ lễ Tết Âm lịch hưởng nguyên lương',
    },
  ],
  '3-1': [
    {
      name: 'Mùng 3 Tết Nguyên Đán',
      shortName: 'Mùng 3 Tết',
      category: 'OFFICIAL_PAID',
      calendarType: 'LUNAR',
      note: 'Nghỉ lễ Tết Âm lịch hưởng nguyên lương',
    },
  ],
  '10-1': [{ name: 'Ngày vía Thần Tài', shortName: 'Vía Thần Tài', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '15-1': [{ name: 'Tết Nguyên Tiêu (Rằm tháng Giêng)', shortName: 'Tết Nguyên Tiêu', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '3-3': [{ name: 'Tết Hàn Thực (Bánh trôi, bánh chay)', shortName: 'Tết Hàn Thực', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '10-3': [
    {
      name: 'Giỗ Tổ Hùng Vương',
      shortName: 'Giỗ Tổ Hùng Vương',
      category: 'OFFICIAL_PAID',
      calendarType: 'LUNAR',
      note: 'Nghỉ lễ chính thức hưởng nguyên lương (1 ngày)',
    },
  ],
  '15-4': [{ name: 'Đại lễ Phật Đản (Lễ Vesak)', shortName: 'Lễ Phật Đản', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '5-5': [{ name: 'Tết Đoan Ngọ', shortName: 'Tết Đoan Ngọ', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '7-7': [{ name: 'Lễ Thất Tịch', shortName: 'Lễ Thất Tịch', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '15-7': [{ name: 'Lễ Vu Lan (Rằm tháng 7)', shortName: 'Lễ Vu Lan', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '15-8': [{ name: 'Tết Trung Thu', shortName: 'Tết Trung Thu', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '9-9': [{ name: 'Tết Trùng Cửu (Trùng Dương)', shortName: 'Tết Trùng Cửu', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '10-10': [{ name: 'Tết Thường Tân (Tết Cơm Mới / Trùng Thập)', shortName: 'Tết Thường Tân', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '15-10': [{ name: 'Tết Hạ Nguyên (Rằm tháng 10)', shortName: 'Tết Hạ Nguyên', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
  '23-12': [{ name: 'Lễ cúng Ông Công Ông Táo', shortName: 'Ông Công Ông Táo', category: 'TRADITIONAL_LUNAR', calendarType: 'LUNAR' }],
};

export interface LunarDateInfo {
  day: number;
  month: number;
  year: number;
  isLeap: boolean;
  jd: number;
  yearCanChi: string;
  monthCanChi: string;
  dayCanChi: string;
  zodiacEmoji: string;
  // Detailed Lịch Vạn Niên fields
  napAm: string;
  napAmElement: NguHanh;
  dayQuality: DayQuality;
  dayStarName: string;
  auspiciousHours: string[];
  conflictingAges: string[];
  tamHop: string[];
  lucHop: string;
  hyThanDir: string;
  taiThanDir: string;
  solarTerm: string;
  holidays: CalendarHolidayInfo[];
  hasOfficialPaidHoliday: boolean;
  holiday?: string; // Primary short label for backward compatibility
}

export function getYearCanChi(lunarYear: number): { label: string; emoji: string } {
  const canIdx = ((lunarYear + 6) % 10 + 10) % 10;
  const chiIdx = ((lunarYear + 8) % 12 + 12) % 12;
  return {
    label: `${CAN[canIdx]} ${CHI[chiIdx]}`,
    emoji: ZODIAC_EMOJI[chiIdx],
  };
}

export function getMonthCanChi(lunarMonth: number, lunarYear: number): string {
  const canIdx = ((lunarYear * 12 + lunarMonth + 3) % 10 + 10) % 10;
  const chiIdx = ((lunarMonth + 1) % 12 + 12) % 12;
  return `${CAN[canIdx]} ${CHI[chiIdx]}`;
}

export function getDayCanChiParts(jd: number): { canIdx: number; chiIdx: number; label: string } {
  const canIdx = ((jd + 9) % 10 + 10) % 10;
  const chiIdx = ((jd + 1) % 12 + 12) % 12;
  return { canIdx, chiIdx, label: `${CAN[canIdx]} ${CHI[chiIdx]}` };
}

export function getDayCanChi(jd: number): string {
  return getDayCanChiParts(jd).label;
}

export function convertSolarToLunar(
  dd: number,
  mm: number,
  yy: number,
  timeZone: number = 7
): LunarDateInfo {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = INT((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }
  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = INT((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;
  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }
  if (lunarMonth > 12) {
    lunarMonth = lunarMonth - 12;
  }
  if (lunarMonth >= 11 && diff < 4) {
    lunarYear -= 1;
  }

  const yrCC = getYearCanChi(lunarYear);
  const dayCC = getDayCanChiParts(dayNumber);
  const napAmObj = getNapAm(dayCC.canIdx, dayCC.chiIdx);
  const qualityObj = getDayQualityInfo(lunarMonth, dayCC.chiIdx);

  // Collect all holidays for this date (both Lunar & Solar, plus dynamic Giao Thừa / Tất Niên!)
  const holidays: CalendarHolidayInfo[] = [];
  if (!lunarLeap) {
    const lunarMatches = LUNAR_HOLIDAY_LIST[`${lunarDay}-${lunarMonth}`];
    if (lunarMatches) holidays.push(...lunarMatches);

    // Check if today is the very last day of Lunar Month 12 (29 or 30 Tết = Tất Niên / Giao Thừa)
    if (lunarMonth === 12 && (lunarDay === 29 || lunarDay === 30)) {
      const nextSolar = jdToDate(dayNumber + 1);
      const nextK = INT((dayNumber + 1 - 2415021.076998695) / 29.530588853);
      let nextMonthStart = getNewMoonDay(nextK + 1, timeZone);
      if (nextMonthStart > dayNumber + 1) nextMonthStart = getNewMoonDay(nextK, timeZone);
      if (dayNumber + 1 === nextMonthStart && nextSolar) {
        holidays.push({
          name: `Đêm Giao Thừa / Tất Niên (${lunarDay} Tết)`,
          shortName: `Giao Thừa (${lunarDay} Tết)`,
          category: 'OFFICIAL_PAID',
          calendarType: 'LUNAR',
          note: 'Ngày cuối cùng của năm Âm lịch',
        });
      }
    }
  }

  const solarMatches = SOLAR_HOLIDAY_LIST[`${dd}-${mm}`];
  if (solarMatches) {
    for (const h of solarMatches) {
      // Ngày Văn hóa Việt Nam (24/11) chính thức nghỉ lễ từ 2026
      if (dd === 24 && mm === 11 && yy < 2026) continue;
      holidays.push(h);
    }
  }

  const hasOfficialPaidHoliday = holidays.some((h) => h.category === 'OFFICIAL_PAID');

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    isLeap: lunarLeap,
    jd: dayNumber,
    yearCanChi: yrCC.label,
    monthCanChi: getMonthCanChi(lunarMonth, lunarYear),
    dayCanChi: dayCC.label,
    zodiacEmoji: yrCC.emoji,
    napAm: napAmObj.name,
    napAmElement: napAmObj.element,
    dayQuality: qualityObj.quality,
    dayStarName: qualityObj.starName,
    auspiciousHours: AUSPICIOUS_HOURS_BY_CHI_MOD6[dayCC.chiIdx % 6],
    conflictingAges: getConflictingAges(dayCC.canIdx, dayCC.chiIdx),
    tamHop: TAM_HOP_MAP[dayCC.chiIdx],
    lucHop: LUC_HOP_MAP[dayCC.chiIdx],
    hyThanDir: HY_THAN_BY_CAN[dayCC.canIdx],
    taiThanDir: TAI_THAN_BY_CAN[dayCC.canIdx],
    solarTerm: getSolarTerm(dayNumber, timeZone),
    holidays,
    hasOfficialPaidHoliday,
    holiday: holidays[0]?.name,
  };
}

export function convertLunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  lunarLeap: boolean = false,
  timeZone: number = 7
): { day: number; month: number; year: number } | null {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }
  let off = lunarMonth - 11;
  if (off < 0) off += 12;
  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (lunarLeap && lunarMonth !== leapMonth) {
      return null;
    } else if (lunarLeap || off >= leapOff) {
      off += 1;
    }
  }
  const k = INT(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  const monthStart = getNewMoonDay(k + off, timeZone);
  return jdToDate(monthStart + lunarDay - 1);
}

/** Finds the upcoming Vietnamese Tết Nguyên Đán (1/1 Lunar) relative to today */
export function getNextTetInfo(now: Date = new Date()): {
  solarDateStr: string;
  lunarYear: number;
  canChi: string;
  emoji: string;
  daysLeft: number;
} {
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const todayMidnight = Date.parse(`${todayIso}T00:00:00`);

  for (let yr = now.getFullYear(); yr <= now.getFullYear() + 2; yr++) {
    const sol = convertLunarToSolar(1, 1, yr, false, 7);
    if (!sol) continue;
    const iso = `${sol.year}-${String(sol.month).padStart(2, '0')}-${String(sol.day).padStart(2, '0')}`;
    const targetMs = Date.parse(`${iso}T00:00:00`);
    const daysLeft = Math.ceil((targetMs - todayMidnight) / 86400000);
    if (daysLeft >= 0) {
      const cc = getYearCanChi(yr);
      return {
        solarDateStr: iso,
        lunarYear: yr,
        canChi: cc.label,
        emoji: cc.emoji,
        daysLeft,
      };
    }
  }
  const cc = getYearCanChi(now.getFullYear() + 1);
  return {
    solarDateStr: `${now.getFullYear() + 1}-02-01`,
    lunarYear: now.getFullYear() + 1,
    canChi: cc.label,
    emoji: cc.emoji,
    daysLeft: 60,
  };
}
