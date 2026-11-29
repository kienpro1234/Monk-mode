import { MonkDatabaseSchema, PeakGoalEntity, WorkShiftMode } from '../types/models';
import { getLawConfig, shiftDateStr } from './mountainLaws';

export type MountainCognitiveLoad = 'HEAVY_COGNITIVE' | 'ACTIVE_PHYSICAL_SKILL';

export interface HourlyChronotypeBin {
  hour: number;
  label: string;
  totalMins: number;
  avgMinsPerActiveDay: number;
  isPeakHour: boolean;
}

export interface SleepPerformanceBucket {
  daysCount: number;
  avgSleepMins: number;
  avgProductiveMins: number;
  avgUtilizationPct: number;
}

export interface ShiftChronotypeProfile {
  shiftMode: WorkShiftMode;
  sampleDaysCount: number;
  totalProductiveMins: number;
  isEstimatedBaseline: boolean;
  peakWindowStartHour: number;
  peakWindowEndHour: number;
  peakWindowLabel: string;
  lowEnergyHour: number;
  lowEnergyWindowLabel: string;
  hourlyBins: HourlyChronotypeBin[];
  sleepComparison: {
    goodSleep: SleepPerformanceBucket; // >= 7h (420p)
    mediumSleep: SleepPerformanceBucket; // 6h..7h
    shortSleep: SleepPerformanceBucket; // < 6h (360p)
    summarySentence: string;
  };
  insights: string[];
}

export interface MountainCognitiveClassification {
  goalId: string;
  title: string;
  load: MountainCognitiveLoad;
  loadLabel: string;
  recommendedSlotAdvice: string;
}

export interface ChronotypeAnalysisResult {
  lookbackDays: number;
  activeShiftMode: WorkShiftMode;
  day: ShiftChronotypeProfile;
  night: ShiftChronotypeProfile;
  mountainClassifications: MountainCognitiveClassification[];
}

const PRODUCTIVE_TYPES = new Set(['STUDY', 'DEEP_WORK', 'HEALTH_REST']);

function formatHMShort(mins: number): string {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m}p`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h${String(r).padStart(2, '0')}p`;
}

function parseHHMMToMinsLocal(timeStr: string): number {
  const parts = String(timeStr || '').trim().split(':');
  if (parts.length !== 2) return -1;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return -1;
  return h * 60 + m;
}

function getPlanSleepMinsForDow(db: MonkDatabaseSchema, dow: number, fallbackMins: number): number {
  const day = db.climbingSchedulePlan?.days?.find((d) => d.dayOfWeek === dow);
  if (!day || !Array.isArray(day.slots)) return fallbackMins;
  const sleepSlots = day.slots.filter(
    (s) => s.kind === 'SLEEP' || (s.kind === 'REST_ROUTINE' && /ngủ|sleep/i.test(s.title || ''))
  );
  if (sleepSlots.length === 0) return fallbackMins;
  let total = 0;
  for (const sl of sleepSlots) {
    const s = parseHHMMToMinsLocal(sl.startTime);
    const e = parseHHMMToMinsLocal(sl.endTime);
    if (s < 0 || e < 0) continue;
    let dur = e - s;
    if (dur <= 0) dur += 1440;
    total += dur;
  }
  return total > 0 ? total : fallbackMins;
}

export function classifyMountainCognitiveLoad(
  goal: Pick<PeakGoalEntity, 'title' | 'category' | 'description'>
): MountainCognitiveLoad {
  const text = `${goal.title || ''} ${goal.category || ''} ${goal.description || ''}`.toLowerCase();
  if (
    /(gym|6 múi|body|cơ bắp|planche|calisthenics|thể chất|thể dục|chạy bộ|workout|sức khỏe|yoga|guitar|piano|nhạc|đàn|hát|vẽ|trải nghiệm)/i.test(
      text
    )
  ) {
    return 'ACTIVE_PHYSICAL_SKILL';
  }
  return 'HEAVY_COGNITIVE';
}

function inferGoalProductiveTypeLocal(goal?: Pick<PeakGoalEntity, 'title' | 'category'>): 'STUDY' | 'DEEP_WORK' | 'HEALTH_REST' {
  const text = `${goal?.title || ''} ${goal?.category || ''}`.toLowerCase();
  if (/(gym|6 múi|body|cơ bắp|planche|thể chất|thể dục|workout|sức khỏe)/i.test(text)) {
    return 'HEALTH_REST';
  }
  if (/(hsk|ielts|toeic|tiếng trung|tiếng anh|ngoại ngữ|chứng chỉ|đọc sách|học)/i.test(text)) {
    return 'STUDY';
  }
  return 'DEEP_WORK';
}

function summarizeBucket(rows: Array<{ sleepMins: number; prodMins: number; utilPct: number }>): SleepPerformanceBucket {
  if (rows.length === 0) {
    return { daysCount: 0, avgSleepMins: 0, avgProductiveMins: 0, avgUtilizationPct: 0 };
  }
  const n = rows.length;
  return {
    daysCount: n,
    avgSleepMins: Math.round(rows.reduce((s, r) => s + r.sleepMins, 0) / n),
    avgProductiveMins: Math.round(rows.reduce((s, r) => s + r.prodMins, 0) / n),
    avgUtilizationPct: Math.round(rows.reduce((s, r) => s + r.utilPct, 0) / n),
  };
}

function buildShiftProfile(
  db: MonkDatabaseSchema,
  shiftMode: WorkShiftMode,
  todayStr: string,
  lookbackDays: number
): ShiftChronotypeProfile {
  const lawCfg = getLawConfig(db);
  const goalsById = new Map((db.peakGoals || []).map((g) => [g.id, g]));
  const fallbackSleepMins = Math.round((db.session.timeAuditConfig?.sleepHoursPerDay ?? 7.5) * 60);
  const fallbackWorkMins = Math.round((db.session.timeAuditConfig?.workShiftHoursPerDay ?? 8) * 60);

  const hourlyTotals = new Array<number>(24).fill(0);
  let sampleDaysCount = 0;
  let totalProductiveMins = 0;
  const dayPerfRows: Array<{ date: string; sleepMins: number; prodMins: number; utilPct: number }> = [];

  for (let offset = 0; offset < lookbackDays; offset++) {
    const dateStr = shiftDateStr(todayStr, -offset);
    const workRec = db.dailyWorkShiftLogs?.[dateStr];
    const effectiveShift: WorkShiftMode = workRec?.shiftMode || lawCfg.workShiftMode || 'DAY';
    if (effectiveShift !== shiftMode) continue;

    let dayProdMins = 0;
    const dayHourly = new Array<number>(24).fill(0);
    const loggedByStrike = new Map<string, number>();

    for (const log of db.focusSessionLogs || []) {
      if (!log || log.date !== dateStr) continue;
      const mins = Math.max(0, Math.round(log.durationMins || 0));
      if (mins <= 0 || !PRODUCTIVE_TYPES.has(log.activityType)) continue;
      dayProdMins += mins;
      loggedByStrike.set(log.strikeId || '', (loggedByStrike.get(log.strikeId || '') || 0) + mins);

      let rem = mins;
      let cursorEnd = log.endedAt || Date.now();
      while (rem > 0) {
        const slice = Math.min(rem, 60);
        const mid = cursorEnd - Math.round((slice * 60000) / 2);
        const hr = new Date(mid).getHours();
        dayHourly[hr] += slice;
        cursorEnd -= slice * 60000;
        rem -= slice;
      }
    }

    // Legacy strike fallback without double counting
    for (const strike of db.dailyStrikes || []) {
      if (strike.date !== dateStr) continue;
      if (!goalsById.has(strike.goalId)) continue;
      const gType = strike.activityType || inferGoalProductiveTypeLocal(goalsById.get(strike.goalId));
      if (!PRODUCTIVE_TYPES.has(gType)) continue;
      const totalM = Math.max(0, Math.round(strike.completedPomodoroMins || 0));
      const delta = totalM - (loggedByStrike.get(strike.id) || 0);
      if (delta > 0) {
        dayProdMins += delta;
        const fallbackHour = shiftMode === 'NIGHT' ? 15 : 20;
        dayHourly[fallbackHour] += delta;
      }
    }

    if (dayProdMins > 0 || workRec) {
      if (dayProdMins > 0) {
        sampleDaysCount++;
        totalProductiveMins += dayProdMins;
        for (let h = 0; h < 24; h++) {
          hourlyTotals[h] += dayHourly[h];
        }
      }

      const [y, m, d] = dateStr.split('-').map(Number);
      const dow = new Date(y, (m || 1) - 1, d || 1, 12).getDay();
      const sleepMins =
        workRec?.sleepOverrideMins !== undefined
          ? workRec.sleepOverrideMins
          : getPlanSleepMinsForDow(db, dow, fallbackSleepMins);
      const workMins = workRec
        ? workRec.isDayOffNoWork
          ? 0
          : workRec.workDurationMins
        : fallbackWorkMins;
      const prepMins = workRec ? (workRec.isDayOffNoWork ? 0 : workRec.prepLockMins ?? 60) : 60;
      const freeMins = Math.max(60, 1440 - sleepMins - workMins - prepMins);
      const utilPct = Math.min(100, Math.round((dayProdMins / freeMins) * 100));
      dayPerfRows.push({ date: dateStr, sleepMins, prodMins: dayProdMins, utilPct });
    }
  }

  const isNight = shiftMode === 'NIGHT';
  const isEstimatedBaseline = sampleDaysCount < 2 || totalProductiveMins <= 0;

  let peakStart = isNight ? 15 : 20;
  let peakEnd = isNight ? 17 : 22;
  let lowHour = isNight ? 18 : 23;

  if (!isEstimatedBaseline) {
    const startCandidate = isNight ? 11 : 6;
    const endCandidate = 22;
    let best2hSum = -1;
    for (let h = startCandidate; h <= endCandidate; h++) {
      const sum2h = hourlyTotals[h] + hourlyTotals[(h + 1) % 24];
      if (sum2h > best2hSum) {
        best2hSum = sum2h;
        peakStart = h;
        peakEnd = (h + 2) % 24;
      }
    }

    // Weakest awake climb hour inside shift free window (nonzero or end of evening)
    const lowStart = isNight ? 14 : 18;
    const lowEnd = isNight ? 19 : 23;
    let minVal = Infinity;
    for (let h = lowStart; h <= lowEnd; h++) {
      if (h === peakStart || h === (peakStart + 1) % 24) continue;
      if (hourlyTotals[h] < minVal) {
        minVal = hourlyTotals[h];
        lowHour = h;
      }
    }
  }

  const padH = (h: number) => `${String(h).padStart(2, '0')}:00`;
  const peakWindowLabel = isEstimatedBaseline
    ? isNight
      ? '15:00–17:30 (Mức chuẩn Ca Đêm)'
      : '20:00–22:00 (Mức chuẩn Ca Ngày)'
    : `${padH(peakStart)}–${padH(peakEnd)}`;
  const lowEnergyWindowLabel = `${padH(lowHour)}–${padH((lowHour + 1) % 24)}`;

  const hourlyBins: HourlyChronotypeBin[] = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    label: `${String(hour).padStart(2, '0')}h`,
    totalMins: hourlyTotals[hour],
    avgMinsPerActiveDay:
      sampleDaysCount > 0 ? Math.round((hourlyTotals[hour] / sampleDaysCount) * 10) / 10 : 0,
    isPeakHour: hour === peakStart || hour === (peakStart + 1) % 24,
  }));

  const goodSleep = summarizeBucket(dayPerfRows.filter((r) => r.sleepMins >= 420));
  const mediumSleep = summarizeBucket(
    dayPerfRows.filter((r) => r.sleepMins >= 360 && r.sleepMins < 420)
  );
  const shortSleep = summarizeBucket(dayPerfRows.filter((r) => r.sleepMins < 360));

  const shiftVi = isNight ? 'Ca Đêm' : 'Ca Ngày';
  let summarySentence = '';
  if (goodSleep.daysCount > 0 && shortSleep.daysCount > 0) {
    summarySentence = `Khi đi ${shiftVi} và ngủ ≥ 7h (TB ${formatHMShort(
      goodSleep.avgSleepMins
    )}), hiệu suất tận dụng quỹ rảnh đạt ${goodSleep.avgUtilizationPct}% (TB ${formatHMShort(
      goodSleep.avgProductiveMins
    )}/ngày). Ngược lại, những ngày ngủ < 6h hiệu suất tụt xuống ${
      shortSleep.avgUtilizationPct
    }% (${formatHMShort(shortSleep.avgProductiveMins)}/ngày).`;
  } else if (goodSleep.daysCount > 0) {
    summarySentence = `Trong ${goodSleep.daysCount} ngày ${shiftVi} ngủ ≥ 7h gần đây, khung ${peakWindowLabel} là Giờ Vàng với hiệu suất tận dụng quỹ rảnh đạt ${goodSleep.avgUtilizationPct}%.`;
  } else if (shortSleep.daysCount > 0) {
    summarySentence = `Gần đây bạn có ${shortSleep.daysCount} ngày ${shiftVi} ngủ < 6h (hiệu suất ${shortSleep.avgUtilizationPct}%). Hãy thử tăng giấc ngủ lên ≥ 7h để mở khóa Giờ Vàng ${peakWindowLabel}!`;
  } else {
    summarySentence = `Chưa đủ dữ liệu ${shiftVi} (cần ít nhất 2 ngày có Pomodoro/chấm công). Hệ thống tạm dùng mốc khoa học ${peakWindowLabel}.`;
  }

  const insights: string[] = [];
  if (!isEstimatedBaseline) {
    const peakMinsTotal = hourlyTotals[peakStart] + hourlyTotals[(peakStart + 1) % 24];
    const peakSharePct =
      totalProductiveMins > 0 ? Math.round((peakMinsTotal / totalProductiveMins) * 100) : 0;
    insights.push(
      `🏆 Giờ Vàng thực đo của bạn ở ${shiftVi} là ${peakWindowLabel}, đóng góp ${peakSharePct}% tổng sản lượng tập trung sâu (${formatHMShort(
        peakMinsTotal
      )}/${formatHMShort(totalProductiveMins)}).`
    );
    insights.push(
      `🔋 Khung ${lowEnergyWindowLabel} thường có năng lượng thấp nhất — nên xếp việc vận động nhẹ, Guitar hoặc Việc Vặt thay vì nhồi kiến thức mới.`
    );
  } else {
    insights.push(
      `🧭 Đang dùng bản đồ sinh học chuẩn cho ${shiftVi} (${peakWindowLabel}). Cứ chạy Pomodoro & chốt giờ làm vài ngày, bản đồ sẽ tự tinh chỉnh theo đúng cơ thể bạn.`
    );
  }
  insights.push(`🛏️ ${summarySentence}`);

  return {
    shiftMode,
    sampleDaysCount,
    totalProductiveMins,
    isEstimatedBaseline,
    peakWindowStartHour: peakStart,
    peakWindowEndHour: peakEnd,
    peakWindowLabel,
    lowEnergyHour: lowHour,
    lowEnergyWindowLabel,
    hourlyBins,
    sleepComparison: {
      goodSleep,
      mediumSleep,
      shortSleep,
      summarySentence,
    },
    insights,
  };
}

export function analyzeShiftChronotype(
  db: MonkDatabaseSchema,
  todayStr: string,
  lookbackDays: number = 30
): ChronotypeAnalysisResult {
  const lawCfg = getLawConfig(db);
  const activeShiftMode: WorkShiftMode = lawCfg.workShiftMode || 'DAY';
  const day = buildShiftProfile(db, 'DAY', todayStr, lookbackDays);
  const night = buildShiftProfile(db, 'NIGHT', todayStr, lookbackDays);
  const activeProfile = activeShiftMode === 'NIGHT' ? night : day;

  const activeGoals = (db.peakGoals || []).filter((g) => !g.isCompleted);
  const mountainClassifications: MountainCognitiveClassification[] = activeGoals.map((goal) => {
    const load = classifyMountainCognitiveLoad(goal);
    return {
      goalId: goal.id,
      title: goal.title,
      load,
      loadLabel: load === 'HEAVY_COGNITIVE' ? '🧠 Nặng Não / Tư Duy Sâu' : '⚡ Vận Động / Kỹ Năng Thực Hành',
      recommendedSlotAdvice:
        load === 'HEAVY_COGNITIVE'
          ? `Đặt vào Giờ Vàng ${activeProfile.peakWindowLabel}`
          : `Phù hợp khung sau Giờ Vàng hoặc ${activeProfile.lowEnergyWindowLabel}`,
    };
  });

  return {
    lookbackDays,
    activeShiftMode,
    day,
    night,
    mountainClassifications,
  };
}
