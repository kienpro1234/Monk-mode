/**
 * Astronomically exact Vietnamese Lunar Calendar engine (UTC+7)
 * Based on Ho Ngoc Duc's solar/lunar conversion algorithm (Julian Day + New Moon + Sun Longitude).
 * Accurate across 1900–2100 including Vietnamese leap months, Can Chi, Con Giáp, and major holidays.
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

function getSunLongitude(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL = DL + (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) + 0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * INT(L / (PI * 2));
  return INT((L / PI) * 6);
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
  holiday?: string;
}

const CAN = ['Giáp', 'Ất', 'Bính', 'Đinh', 'Mậu', 'Kỷ', 'Canh', 'Tân', 'Nhâm', 'Quý'];
const CHI = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
const ZODIAC_EMOJI = ['🐭', '🐮', '🐯', '🐱', '🐲', '🐍', '🐴', '🐐', '🐵', '🐔', '🐶', '🐷'];

export function getYearCanChi(lunarYear: number): { label: string; emoji: string } {
  const canIdx = (lunarYear + 6) % 10;
  const chiIdx = (lunarYear + 8) % 12;
  return {
    label: `${CAN[(canIdx + 10) % 10]} ${CHI[(chiIdx + 12) % 12]}`,
    emoji: ZODIAC_EMOJI[(chiIdx + 12) % 12],
  };
}

export function getMonthCanChi(lunarMonth: number, lunarYear: number): string {
  const canIdx = (lunarYear * 12 + lunarMonth + 3) % 10;
  const chiIdx = (lunarMonth + 1) % 12;
  return `${CAN[(canIdx + 10) % 10]} ${CHI[(chiIdx + 12) % 12]}`;
}

export function getDayCanChi(jd: number): string {
  const canIdx = (jd + 9) % 10;
  const chiIdx = (jd + 1) % 12;
  return `${CAN[(canIdx + 10) % 10]} ${CHI[(chiIdx + 12) % 12]}`;
}

const SOLAR_HOLIDAYS: Record<string, string> = {
  '1-1': '🎉 Tết Dương Lịch',
  '14-2': '💝 Valentine',
  '8-3': '💐 Quốc Tế Phụ Nữ',
  '30-4': '🇻🇳 Giải Phóng Miền Nam',
  '1-5': '🛠️ Quốc Tế Lao Động',
  '1-6': '🎈 Quốc Tế Thiếu Nhi',
  '2-9': '🇻🇳 Quốc Khánh Việt Nam',
  '20-10': '🌸 Phụ Nữ Việt Nam',
  '20-11': '📚 Nhà Giáo Việt Nam',
  '25-12': '🎄 Lễ Giáng Sinh',
};

const LUNAR_HOLIDAYS: Record<string, string> = {
  '1-1': '🧧 Mùng 1 Tết Nguyên Đán',
  '2-1': '🧧 Mùng 2 Tết Nguyên Đán',
  '3-1': '🧧 Mùng 3 Tết Nguyên Đán',
  '15-1': '🏮 Rằm Tháng Giêng (Tết Nguyên Tiêu)',
  '10-3': '🏛️ Giỗ Tổ Hùng Vương',
  '15-4': '🪷 Lễ Phật Đản',
  '5-5': '🌿 Tết Đoan Ngọ',
  '15-7': '🙏 Lễ Vu Lan (Rằm Tháng 7)',
  '15-8': '🥮 Tết Trung Thu',
  '23-12': '🐟 Ông Công Ông Táo',
};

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
  const holiday =
    (!lunarLeap ? LUNAR_HOLIDAYS[`${lunarDay}-${lunarMonth}`] : undefined) ||
    SOLAR_HOLIDAYS[`${dd}-${mm}`];

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    isLeap: lunarLeap,
    jd: dayNumber,
    yearCanChi: yrCC.label,
    monthCanChi: getMonthCanChi(lunarMonth, lunarYear),
    dayCanChi: getDayCanChi(dayNumber),
    zodiacEmoji: yrCC.emoji,
    holiday,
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
