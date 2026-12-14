import {
  DailyBudgetSubTask,
  DailyMountainBudgetAllocation,
  DailyMountainBudgetPlan,
  MonkDatabaseSchema,
  PeakGoalEntity,
  SIDE_QUEST_GOAL_ID,
  TodoActivityType,
  WorkShiftMode,
} from '../types/models';
import { getMinPass50Mins, shiftDateStr } from './mountainLaws';
import { ACTIVITY_TYPE_META, LiveActiveSessionInput, inferTodoActivityType } from './timeAuditEngine';

export type MountainStatsRange = 'TODAY' | '7D' | '30D' | 'ALL';

const MOUNTAIN_PALETTE = [
  '#4bf070',
  '#4dd0e1',
  '#f0c878',
  '#ce93d8',
  '#ff8a65',
  '#64b5f6',
  '#aed581',
  '#f48fb1',
];

export const CHORE_SUBTASK_PRESETS: Array<{ title: string; targetMins: number; icon: string }> = [
  { title: 'Tắm rửa & Vệ sinh cá nhân', targetMins: 15, icon: '🚿' },
  { title: 'Dọn dẹp phòng & Bàn học', targetMins: 20, icon: '🧹' },
  { title: 'Giặt & Phơi áo quần', targetMins: 15, icon: '👕' },
  { title: 'Nấu ăn / Rửa bát', targetMins: 20, icon: '🍽️' },
  { title: 'Đi chợ / Mua đồ thiết yếu', targetMins: 25, icon: '🛒' },
  { title: 'Sắp xếp đồ đạc & Việc nhà', targetMins: 15, icon: '📦' },
];

export function isChoreAllocation(
  alloc: Pick<DailyMountainBudgetAllocation, 'goalId' | 'activityType'>
): boolean {
  return alloc.goalId === SIDE_QUEST_GOAL_ID || alloc.activityType === 'CHORE';
}

function parseHHMMToMins(hhmm: string): number {
  const [h, m] = String(hhmm || '00:00')
    .split(':')
    .map((x) => parseInt(x, 10) || 0);
  return (((h % 24) + 24) % 24) * 60 + Math.max(0, Math.min(59, m));
}

export function formatCountdownHMS(totalSecs: number): string {
  const safe = Math.max(0, Math.floor(totalSecs || 0));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** Computes free window minutes from return-home clock to bedtime clock (supports across midnight!) */
export function computeFreeWindowMins(returnHomeTime: string, bedTime: string): number {
  const start = parseHHMMToMins(returnHomeTime);
  const end = parseHHMMToMins(bedTime);
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  // Cap reasonable awake window at 18h
  return Math.max(15, Math.min(18 * 60, diff));
}

export interface RealTimeWindowState {
  status: 'BEFORE_START' | 'ACTIVE' | 'ENDED';
  windowStartMs: number;
  windowEndMs: number;
  totalWindowMins: number;
  elapsedMins: number;
  remainingSecs: number;
  remainingMinsFloor: number;
  /** Available real-time minutes cap (ceil of remaining seconds) for anti-overbooking checks */
  remainingMinsCap: number;
  startsInSecs: number;
  elapsedPct: number;
  formattedRemainingHMS: string;
  formattedStartsInHMS: string;
}

/**
 * Computes the exact wall-clock window state [windowStartMs, windowEndMs] for shift date `dateStr`.
 * Supports Day shift, Night shift (morning return-home on dateStr+1), and cross-midnight bedtimes (e.g. 20:00 -> 01:00).
 */
export function computeRealTimeWindowState(params: {
  dateStr: string;
  returnHomeTime: string;
  bedTime: string;
  nowMs?: number;
  shiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
}): RealTimeWindowState {
  const {
    dateStr,
    returnHomeTime,
    bedTime,
    nowMs = Date.now(),
    shiftMode = 'DAY',
    nightShiftStartTime = '19:00',
  } = params;

  const [y, m, d] = dateStr.split('-').map((x) => parseInt(x, 10) || 1);
  const startMins = parseHHMMToMins(returnHomeTime);
  const totalWindowMins = computeFreeWindowMins(returnHomeTime, bedTime);

  let dayOffset = 0;
  if (shiftMode === 'NIGHT') {
    const nightStartMins = parseHHMMToMins(nightShiftStartTime);
    if (startMins < nightStartMins) {
      dayOffset = 1;
    }
  }

  const startDate = new Date(
    y,
    m - 1,
    d + dayOffset,
    Math.floor(startMins / 60),
    startMins % 60,
    0,
    0
  );
  const windowStartMs = startDate.getTime();
  const windowEndMs = windowStartMs + totalWindowMins * 60_000;

  if (nowMs < windowStartMs) {
    const startsInSecs = Math.max(0, Math.ceil((windowStartMs - nowMs) / 1000));
    const remainingSecs = totalWindowMins * 60;
    return {
      status: 'BEFORE_START',
      windowStartMs,
      windowEndMs,
      totalWindowMins,
      elapsedMins: 0,
      remainingSecs,
      remainingMinsFloor: totalWindowMins,
      remainingMinsCap: totalWindowMins,
      startsInSecs,
      elapsedPct: 0,
      formattedRemainingHMS: formatCountdownHMS(remainingSecs),
      formattedStartsInHMS: formatCountdownHMS(startsInSecs),
    };
  }

  if (nowMs >= windowEndMs) {
    return {
      status: 'ENDED',
      windowStartMs,
      windowEndMs,
      totalWindowMins,
      elapsedMins: totalWindowMins,
      remainingSecs: 0,
      remainingMinsFloor: 0,
      remainingMinsCap: 0,
      startsInSecs: 0,
      elapsedPct: 100,
      formattedRemainingHMS: '00:00:00',
      formattedStartsInHMS: '00:00:00',
    };
  }

  const remainingMs = Math.max(0, windowEndMs - nowMs);
  const remainingSecs = Math.floor(remainingMs / 1000);
  const remainingMinsFloor = Math.floor(remainingSecs / 60);
  const remainingMinsCap = Math.min(totalWindowMins, Math.ceil(remainingSecs / 60));
  const elapsedMs = Math.max(0, nowMs - windowStartMs);
  const elapsedMins = Math.min(totalWindowMins, Math.floor(elapsedMs / 60_000));
  const elapsedPct = Math.min(100, Math.round((elapsedMs / (totalWindowMins * 60_000)) * 100));

  return {
    status: 'ACTIVE',
    windowStartMs,
    windowEndMs,
    totalWindowMins,
    elapsedMins,
    remainingSecs,
    remainingMinsFloor,
    remainingMinsCap,
    startsInSecs: 0,
    elapsedPct,
    formattedRemainingHMS: formatCountdownHMS(remainingSecs),
    formattedStartsInHMS: '00:00:00',
  };
}

export const BONUS_TITLE_PREFIX = '⚡ Ngoài quỹ:';

export function isBonusTaggedTitle(title?: string): boolean {
  return /^\s*⚡\s*Ngoài quỹ:/i.test(title || '');
}

/**
 * Splits a completed/live focus session's minutes into:
 * - `inWindowMins`: minutes falling inside the official daily window [windowStartMs, windowEndMs]
 * - `offWindowMins`: extra bonus minutes seized BEFORE window opens or AFTER window ends!
 */
export function computeLogOffWindowMins(
  log: { durationMins: number; startedAt?: number; endedAt?: number },
  windowStartMs: number,
  windowEndMs: number
): { inWindowMins: number; offWindowMins: number } {
  const mins = Math.max(0, Math.round(log.durationMins || 0));
  if (mins <= 0) return { inWindowMins: 0, offWindowMins: 0 };

  let s = typeof log.startedAt === 'number' && log.startedAt > 0 ? log.startedAt : 0;
  let e = typeof log.endedAt === 'number' && log.endedAt > 0 ? log.endedAt : 0;

  if (s > 0 && e > s) {
    // valid explicit span
  } else if (e > 0) {
    s = e - mins * 60_000;
  } else if (s > 0) {
    e = s + mins * 60_000;
  } else {
    // Legacy log without timestamps — conservatively treat as in-window
    return { inWindowMins: mins, offWindowMins: 0 };
  }

  const spanMs = Math.max(1, e - s);
  const overlapMs = Math.max(0, Math.min(e, windowEndMs) - Math.max(s, windowStartMs));
  const inWindowMins = Math.min(mins, Math.max(0, Math.round((overlapMs / spanMs) * mins)));
  const offWindowMins = Math.max(0, mins - inWindowMins);
  return { inWindowMins, offWindowMins };
}

export function formatHHMMFromMins(totalMins: number): string {
  const norm = ((Math.round(totalMins) % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function computeSleepDurationMins(startTime: string, endTime: string): number {
  const s = parseHHMMToMins(startTime);
  const e = parseHHMMToMins(endTime);
  let diff = e - s;
  if (diff <= 0) diff += 24 * 60;
  return Math.max(30, Math.min(16 * 60, diff));
}

export interface ResolvedSleepWindowInfo {
  sleepStart: string;
  sleepEnd: string;
  durationMins: number;
  source: 'TODAY_OVERRIDE' | 'AI_SCHEDULE' | 'DEFAULT';
}

/**
 * Resolves the active sleep window (bedtime -> wake-up time + duration) for `dateStr`
 * across today's sleep override, AI Climbing Schedule SLEEP slot, and TimeAudit defaults.
 */
export function resolveSleepWindowForDate(params: {
  db: MonkDatabaseSchema;
  dateStr: string;
  shiftMode?: WorkShiftMode;
}): ResolvedSleepWindowInfo {
  const { db, dateStr, shiftMode = 'DAY' } = params;
  const defaultSleepHours = db.session?.timeAuditConfig?.sleepHoursPerDay ?? 7.5;
  const defaultSleepMins = Math.max(60, Math.min(16 * 60, Math.round(defaultSleepHours * 60)));

  const rec = db.dailySleepLogs?.[dateStr];
  if (rec && Number.isFinite(rec.durationMins)) {
    const dur = Math.max(30, Math.min(16 * 60, Math.round(rec.durationMins)));
    if (rec.startTime && rec.endTime) {
      return {
        sleepStart: rec.startTime,
        sleepEnd: rec.endTime,
        durationMins: dur,
        source: 'TODAY_OVERRIDE',
      };
    }
    const fallbackEnd = shiftMode === 'NIGHT' ? '15:00' : '06:00';
    const computedStart =
      rec.startTime ||
      (shiftMode === 'NIGHT'
        ? '07:30'
        : formatHHMMFromMins(parseHHMMToMins(fallbackEnd) - dur));
    const computedEnd =
      rec.endTime || formatHHMMFromMins(parseHHMMToMins(computedStart) + dur);
    return {
      sleepStart: computedStart,
      sleepEnd: computedEnd,
      durationMins: dur,
      source: 'TODAY_OVERRIDE',
    };
  }

  // Check AI Schedule SLEEP slot for this day of week
  const [y, m, d] = dateStr.split('-').map((x) => parseInt(x, 10) || 1);
  const dow = new Date(y, m - 1, d).getDay();
  const dayPlan = db.climbingSchedulePlan?.days?.find((dp) => dp.dayOfWeek === dow);
  const sleepSlot = (dayPlan?.slots || []).find(
    (sl) => sl.kind === 'SLEEP' || (sl.kind === 'REST_ROUTINE' && /ngủ|sleep/i.test(sl.title || ''))
  );
  if (sleepSlot && sleepSlot.startTime && sleepSlot.endTime) {
    const s = sleepSlot.startTime === '24:00' ? '00:00' : sleepSlot.startTime;
    const e = sleepSlot.endTime === '24:00' ? '00:00' : sleepSlot.endTime;
    return {
      sleepStart: s,
      sleepEnd: e,
      durationMins: computeSleepDurationMins(s, e),
      source: 'AI_SCHEDULE',
    };
  }

  if (shiftMode === 'NIGHT') {
    const start = db.climbingSchedulePlan?.nightReturnHomeTime || '07:30';
    const end =
      db.climbingSchedulePlan?.nightWakeUpTime ||
      formatHHMMFromMins(parseHHMMToMins(start) + defaultSleepMins);
    return {
      sleepStart: start,
      sleepEnd: end,
      durationMins: computeSleepDurationMins(start, end),
      source: 'DEFAULT',
    };
  }

  const fallbackWake = '06:00';
  const fallbackStart = formatHHMMFromMins(parseHHMMToMins(fallbackWake) - defaultSleepMins);
  return {
    sleepStart: fallbackStart,
    sleepEnd: fallbackWake,
    durationMins: defaultSleepMins,
    source: 'DEFAULT',
  };
}

/**
 * Resolves the official daily budget window for any date `dateStr` (using that day's saved plan,
 * or falling back to shift log / sleep schedule / last template / standard shift default).
 */
export function resolveOfficialWindowForDate(params: {
  db: MonkDatabaseSchema;
  dateStr: string;
  nowMs?: number;
  shiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
}): {
  returnHomeTime: string;
  bedTime: string;
  windowState: RealTimeWindowState;
} {
  const {
    db,
    dateStr,
    nowMs = Date.now(),
    shiftMode = 'DAY',
    nightShiftStartTime = '19:00',
  } = params;

  const plan = db.dailyMountainBudgets?.[dateStr];
  const shiftLog = db.dailyWorkShiftLogs?.[dateStr];
  const tpl = db.lastMountainBudgetTemplate;
  const sleepInfo = resolveSleepWindowForDate({ db, dateStr, shiftMode });

  const returnHomeTime =
    plan?.returnHomeTime ||
    shiftLog?.workEndTime ||
    tpl?.returnHomeTime ||
    (shiftMode === 'NIGHT'
      ? db.climbingSchedulePlan?.nightReturnHomeTime || '07:30'
      : '19:00');
  const bedTime =
    plan?.bedTime ||
    (shiftMode === 'DAY' && sleepInfo.source !== 'DEFAULT' ? sleepInfo.sleepStart : undefined) ||
    tpl?.bedTime ||
    (shiftMode === 'NIGHT' ? '14:00' : '23:00');

  const windowState = computeRealTimeWindowState({
    dateStr,
    returnHomeTime,
    bedTime,
    nowMs,
    shiftMode,
    nightShiftStartTime,
  });

  return { returnHomeTime, bedTime, windowState };
}

export function inferIconForGoal(title: string, category?: string): string {
  const hay = `${title} ${category || ''}`.toLowerCase();
  if (/trung|hsk|hán|hoa ngữ|anh|ielts|ngoại ngữ|english|nhật/.test(hay)) return '🏮';
  if (/guitar|nhạc|piano|đàn|hát/.test(hay)) return '🎸';
  if (/gym|thể dục|chạy|planche|body|tập|sức khỏe|yoga|calisthenics/.test(hay)) return '💪';
  if (/sách|đọc|reading/.test(hay)) return '📚';
  if (/code|lập trình|dev|app|dự án|công việc|it/.test(hay)) return '💻';
  if (/tắm|rửa|vệ sinh/.test(hay)) return '🚿';
  if (/giặt|phơi|quần áo/.test(hay)) return '👕';
  if (/nấu|ăn|bát|chén/.test(hay)) return '🍽️';
  if (/chợ|siêu thị|mua đồ/.test(hay)) return '🛒';
  if (/việc vặt|sinh hoạt|dọn/.test(hay)) return '🧹';
  return '⛰️';
}

function roundTo15(mins: number): number {
  return Math.max(15, Math.round(mins / 15) * 15);
}

/**
 * Generates a scientific, balanced daily time allocation from available free minutes (respecting real-time cap!).
 * - Never exceeds `totalFreeMins`!
 * - Allocates ~75% to active Peak Goals and ~25% to Side Quests when enough time exists.
 */
export function buildSmartBudgetSuggestion(
  totalFreeMins: number,
  activeGoals: PeakGoalEntity[]
): DailyMountainBudgetAllocation[] {
  const rawSafe = Math.max(0, Math.floor(totalFreeMins || 0));
  if (rawSafe < 15) return [];

  // Keep total strictly <= rawSafe (rounded down to 5m step if tight, or 15m when plenty)
  const safeTotal =
    rawSafe < 45 ? Math.max(15, Math.floor(rawSafe / 5) * 5) : Math.max(15, Math.floor(rawSafe / 15) * 15);

  const goalsMap = new Map(activeGoals.map((g) => [g.id, g]));

  // Ultra-short remaining window (15-29m): pick only top 1 goal so user can actually finish it!
  if (safeTotal < 30) {
    const topGoal = activeGoals[0];
    if (topGoal) {
      return [
        {
          id: `alloc-${topGoal.id}`,
          goalId: topGoal.id,
          title: topGoal.title,
          icon: inferIconForGoal(topGoal.title, topGoal.category),
          activityType: inferTodoActivityType({ goalId: topGoal.id, title: topGoal.title }, goalsMap),
          targetMins: safeTotal,
        },
      ];
    }
    return [
      {
        id: 'alloc-custom-study',
        goalId: 'CUSTOM::hoc-ngoai-ngu',
        title: 'Học Ngoại Ngữ / Tiếng Trung',
        icon: '🏮',
        activityType: 'STUDY',
        targetMins: safeTotal,
      },
    ];
  }

  // Determine how many buckets can realistically fit (each bucket >= 15m)
  const maxBuckets = Math.max(2, Math.floor(safeTotal / 15));
  const includeChore = safeTotal >= 45;
  const choreMins = includeChore
    ? Math.min(90, Math.max(15, Math.floor((safeTotal * 0.25) / 15) * 15 || 15))
    : 0;
  const climbPool = Math.max(15, safeTotal - choreMins);
  const maxGoalsCount = Math.max(1, Math.min(4, maxBuckets - (includeChore ? 1 : 0), Math.floor(climbPool / 15)));

  const pickedGoals = activeGoals.slice(0, maxGoalsCount);
  const allocations: DailyMountainBudgetAllocation[] = [];

  if (pickedGoals.length === 0) {
    if (climbPool >= 30) {
      const studyMins = Math.min(climbPool - 15, roundTo15(climbPool * 0.65));
      const skillMins = Math.max(15, climbPool - studyMins);
      allocations.push(
        {
          id: 'alloc-custom-study',
          goalId: 'CUSTOM::hoc-ngoai-ngu',
          title: 'Học Ngoại Ngữ / Tiếng Trung',
          icon: '🏮',
          activityType: 'STUDY',
          targetMins: studyMins,
        },
        {
          id: 'alloc-custom-skill',
          goalId: 'CUSTOM::ren-ky-nang',
          title: 'Rèn Kỹ Năng / Tập Thể Dục',
          icon: '💪',
          activityType: 'DEEP_WORK',
          targetMins: skillMins,
        }
      );
    } else {
      allocations.push({
        id: 'alloc-custom-study',
        goalId: 'CUSTOM::hoc-ngoai-ngu',
        title: 'Học Ngoại Ngữ / Tiếng Trung',
        icon: '🏮',
        activityType: 'STUDY',
        targetMins: climbPool,
      });
    }
  } else {
    const weights = pickedGoals.map((_, i) => (i === 0 ? 2 : 1));
    const weightSum = weights.reduce((a, b) => a + b, 0);
    let assigned = 0;

    pickedGoals.forEach((g, idx) => {
      const remainingSlotsAfter = pickedGoals.length - 1 - idx;
      const isLast = idx === pickedGoals.length - 1;
      const maxForThis = Math.max(15, climbPool - assigned - remainingSlotsAfter * 15);
      const rawShare = isLast
        ? climbPool - assigned
        : roundTo15((climbPool * weights[idx]) / weightSum);
      const share = Math.max(15, Math.min(maxForThis, rawShare));
      assigned += share;
      allocations.push({
        id: `alloc-${g.id}`,
        goalId: g.id,
        title: g.title,
        icon: inferIconForGoal(g.title, g.category),
        activityType: inferTodoActivityType({ goalId: g.id, title: g.title }, goalsMap),
        targetMins: share,
      });
    });
  }

  if (includeChore) {
    const leftover = safeTotal - allocations.reduce((s, a) => s + a.targetMins, 0);
    if (leftover >= 15) {
      allocations.push({
        id: `alloc-${SIDE_QUEST_GOAL_ID}`,
        goalId: SIDE_QUEST_GOAL_ID,
        title: 'Việc vặt & Sinh hoạt',
        icon: '🧹',
        activityType: 'CHORE',
        targetMins: leftover,
        subTasks: [],
      });
    }
  }

  return allocations;
}

/**
 * 1-click auto-trimmer: trims draft OFFICIAL allocations so total remaining uncompleted work fits cleanly
 * inside `maxRemainingAllowedMins` AND total target fits inside `totalWindowMins`.
 * Bonus off-window allocations (`isBonusOffWindow === true`) are NEVER trimmed or dropped!
 */
export function trimAllocationsToFitBudget(
  allocations: DailyMountainBudgetAllocation[],
  doneMinsByAllocId: Record<string, number>,
  maxRemainingAllowedMins: number,
  totalWindowMins: number
): DailyMountainBudgetAllocation[] {
  if (allocations.length === 0) return [];
  const capRem = Math.max(0, Math.floor(maxRemainingAllowedMins));
  const capWin = Math.max(0, Math.floor(totalWindowMins));

  const bonusKept = allocations.filter((a) => Boolean(a.isBonusOffWindow)).map((a) => ({ ...a }));
  let working = allocations.filter((a) => !a.isBonusOffWindow).map((a) => ({ ...a }));

  const calcTotals = (list: DailyMountainBudgetAllocation[]) => {
    let totalTarget = 0;
    let totalRem = 0;
    for (const a of list) {
      const done = Math.max(0, doneMinsByAllocId[a.id] || 0);
      totalTarget += a.targetMins;
      totalRem += Math.max(0, a.targetMins - done);
    }
    return { totalTarget, totalRem };
  };

  let guard = 0;
  while (guard < 500 && working.length > 0) {
    guard++;
    const { totalTarget, totalRem } = calcTotals(working);
    const overRem = totalRem - capRem;
    const overWin = totalTarget - capWin;
    if (overRem <= 0 && overWin <= 0) break;

    let bestIdx = -1;
    let bestSlack = 0;
    for (let i = 0; i < working.length; i++) {
      const a = working[i];
      const done = Math.max(0, doneMinsByAllocId[a.id] || 0);
      const minKeep = Math.max(15, done);
      const slack = a.targetMins - minKeep;
      if (slack > bestSlack) {
        bestSlack = slack;
        bestIdx = i;
      }
    }

    if (bestIdx >= 0 && bestSlack > 0) {
      const cut = Math.min(bestSlack, Math.max(5, Math.min(15, Math.max(overRem, overWin))));
      working[bestIdx] = {
        ...working[bestIdx],
        targetMins: Math.max(15, working[bestIdx].targetMins - cut),
      };
    } else {
      const dropIdx = [...working]
        .map((a, idx) => ({ idx, done: doneMinsByAllocId[a.id] || 0 }))
        .sort((x, y) => x.done - y.done || y.idx - x.idx)[0]?.idx;
      if (dropIdx === undefined) break;
      if ((doneMinsByAllocId[working[dropIdx].id] || 0) > 0 && working.length === 1) break;
      working.splice(dropIdx, 1);
    }
  }

  return [...bonusKept, ...working];
}

export interface DailyBudgetSubTaskProgress {
  subTask: DailyBudgetSubTask;
  doneMins: number;
  remainingMins: number;
  pct: number;
  isCompleted: boolean;
  isRunningNow: boolean;
}

export interface DailyBudgetAllocationProgress {
  allocation: DailyMountainBudgetAllocation;
  doneMins: number;
  remainingMins: number;
  overtimeMins: number;
  pct: number;
  minPass50Mins: number;
  passed50Rule: boolean;
  minsNeededFor50: number;
  isCompleted: boolean;
  isRunningNow: boolean;
  isChoreBucket: boolean;
  /** True nếu mục được gắn cờ tường minh `isBonusOffWindow === true` */
  isBonusOffWindow: boolean;
  /** True nếu là mục tranh thủ ngoài quỹ (gắn cờ tường minh HOẶC mục cũ hoàn thành 100% ngoài giờ quỹ) */
  isEffectivelyBonus: boolean;
  /** Số phút của mục này đã làm ở ngoài khung quỹ chính thức */
  offWindowDoneMins: number;
  /** Số phút của mục này đã làm trong khung quỹ chính thức */
  inWindowDoneMins: number;
  sessionsCount: number;
  subTasksProgress: DailyBudgetSubTaskProgress[];
  subTasksPlannedMins: number;
}

export type BudgetFeasibilityStatus =
  | 'ALL_DONE'
  | 'ON_TRACK'
  | 'TIGHT_PACE'
  | 'DEFICIT_BEHIND'
  | 'WINDOW_ENDED';

export interface DailyBudgetProgressSummary {
  totalFreeMins: number;
  totalTargetMins: number;
  totalDoneMins: number;
  totalRemainingMins: number;
  overallPct: number;
  /** Thống kê riêng của các mục thuộc QUỸ CHÍNH THỨC (không tính mục tranh thủ ngoài quỹ) */
  officialCount: number;
  officialTargetMins: number;
  /** Dung lượng khung quỹ chính thực sự bị chiếm bởi các mục chính thức (trừ phần đã làm sớm ở ngoài khung!) */
  officialInWindowReservedMins: number;
  officialDoneMins: number;
  officialRemainingMins: number;
  officialOverallPct: number;
  /** Thống kê riêng thời gian TRANH THỦ NGOÀI QUỸ (trước giờ mở quỹ / sau giờ chốt quỹ) */
  bonusAllocationsCount: number;
  bonusPlannedTargetMins: number;
  bonusOffWindowDoneMins: number;
  inWindowDoneMins: number;
  completedCount: number;
  passed50Count: number;
  failed50Count: number;
  allPassed50: boolean;
  totalMinsNeededFor50: number;
  windowState: RealTimeWindowState | null;
  feasibilityStatus: BudgetFeasibilityStatus;
  deficitMins: number;
  bufferMins: number;
  wastedSoFarMins: number;
  items: DailyBudgetAllocationProgress[];
}

interface DayNormalizedTimeLog {
  goalId?: string;
  title: string;
  durationMins: number;
  activityType?: TodoActivityType;
  budgetSubTaskId?: string;
  startedAt?: number;
  endedAt?: number;
}

function collectDeduplicatedDayLogs(
  db: MonkDatabaseSchema,
  dateStr: string
): DayNormalizedTimeLog[] {
  const dayLogs = (db.focusSessionLogs || []).filter(
    (l) => l.date === dateStr && l.activityType !== 'WORK_SHIFT'
  );

  const loggedByStrikeId = new Map<string, number>();
  const result: DayNormalizedTimeLog[] = [];

  for (const log of dayLogs) {
    const mins = Math.max(0, log.durationMins || 0);
    if (log.strikeId) {
      loggedByStrikeId.set(log.strikeId, (loggedByStrikeId.get(log.strikeId) || 0) + mins);
    }
    if (mins > 0) {
      result.push({
        goalId: log.goalId,
        title: log.title || '',
        durationMins: mins,
        activityType: log.activityType,
        budgetSubTaskId: log.budgetSubTaskId,
        startedAt: log.startedAt,
        endedAt: log.endedAt,
      });
    }
  }

  for (const st of db.dailyStrikes || []) {
    if (st.date !== dateStr) continue;
    const logged = loggedByStrikeId.get(st.id) || 0;
    const extra = Math.max(0, (st.completedPomodoroMins || 0) - logged);
    if (extra > 0) {
      const endGuess =
        st.completedAt || (st.createdAt ? st.createdAt + extra * 60_000 : undefined);
      result.push({
        goalId: st.goalId,
        title: st.title,
        durationMins: extra,
        activityType: st.activityType,
        budgetSubTaskId: st.budgetSubTaskId,
        startedAt: st.createdAt,
        endedAt: endGuess,
      });
    }
  }

  return result;
}

function buildDualModeGoalSet(allocations: DailyMountainBudgetAllocation[]): Set<string> {
  const hasOfficial = new Set<string>();
  const hasBonus = new Set<string>();
  for (const a of allocations) {
    if (a.isBonusOffWindow) hasBonus.add(a.goalId);
    else hasOfficial.add(a.goalId);
  }
  const dual = new Set<string>();
  for (const g of hasOfficial) {
    if (hasBonus.has(g)) dual.add(g);
  }
  return dual;
}

function doesLogMatchAllocation(
  log: {
    goalId?: string;
    title: string;
    activityType?: TodoActivityType;
    budgetSubTaskId?: string;
    durationMins?: number;
    startedAt?: number;
    endedAt?: number;
  },
  alloc: DailyMountainBudgetAllocation,
  customTitleMatchers: string[],
  dualModeGoals?: Set<string>,
  windowState?: RealTimeWindowState | null
): boolean {
  if (
    log.budgetSubTaskId &&
    Array.isArray(alloc.subTasks) &&
    alloc.subTasks.some((st) => st.id === log.budgetSubTaskId)
  ) {
    return true;
  }

  let baseMatched = false;
  if (alloc.goalId === SIDE_QUEST_GOAL_ID) {
    const isSq = log.goalId === SIDE_QUEST_GOAL_ID || !log.goalId;
    if (isSq) {
      const tLow = (log.title || '').toLowerCase();
      baseMatched = !customTitleMatchers.some((ct) => ct && tLow.includes(ct));
    }
  } else if (alloc.goalId.startsWith('CUSTOM::')) {
    if (log.goalId === alloc.goalId) {
      baseMatched = true;
    } else {
      const key = alloc.title.trim().toLowerCase();
      baseMatched = Boolean(key && (log.title || '').toLowerCase().includes(key));
    }
  } else {
    baseMatched = log.goalId === alloc.goalId;
  }

  if (!baseMatched) return false;

  // When both a Bonus card and an Official card exist for the same goalId on the same day,
  // route off-window / ⚡-tagged logs exclusively to the Bonus card and in-window logs to the Official card!
  if (dualModeGoals && dualModeGoals.has(alloc.goalId)) {
    let logIsBonus = isBonusTaggedTitle(log.title);
    if (!logIsBonus && windowState) {
      const split = computeLogOffWindowMins(
        {
          durationMins: Math.max(1, log.durationMins || 1),
          startedAt: log.startedAt,
          endedAt: log.endedAt,
        },
        windowState.windowStartMs,
        windowState.windowEndMs
      );
      if (split.offWindowMins > 0 && split.inWindowMins === 0) {
        logIsBonus = true;
      }
    }
    return Boolean(alloc.isBonusOffWindow) === logIsBonus;
  }

  return true;
}

function doesLogMatchSubTask(
  log: { title: string; budgetSubTaskId?: string },
  subTask: DailyBudgetSubTask
): boolean {
  if (log.budgetSubTaskId && log.budgetSubTaskId === subTask.id) return true;
  const subKey = subTask.title.trim().toLowerCase();
  const logKey = (log.title || '').trim().toLowerCase();
  return Boolean(subKey && logKey === subKey);
}

/** Computes already-completed minutes per allocation ID (used by anti-overbooking validator when editing mid-day!) */
export function computeDoneMinsByDraftAllocation(
  db: MonkDatabaseSchema,
  dateStr: string,
  draftAllocations: DailyMountainBudgetAllocation[],
  liveActiveSession: LiveActiveSessionInput | null,
  windowState?: RealTimeWindowState | null,
  nowMs: number = Date.now()
): Record<string, number> {
  const logs = collectDeduplicatedDayLogs(db, dateStr);
  const customTitleMatchers = draftAllocations
    .filter((a) => a.goalId.startsWith('CUSTOM::'))
    .map((a) => a.title.trim().toLowerCase());
  const dualModeGoals = buildDualModeGoalSet(draftAllocations);

  const out: Record<string, number> = {};
  for (const alloc of draftAllocations) {
    let done = 0;
    for (const l of logs) {
      if (doesLogMatchAllocation(l, alloc, customTitleMatchers, dualModeGoals, windowState)) {
        done += l.durationMins;
      }
    }
    if (liveActiveSession && liveActiveSession.elapsedMins >= 0 && liveActiveSession.date === dateStr) {
      const liveElapsed = Math.floor(liveActiveSession.elapsedMins);
      if (
        doesLogMatchAllocation(
          {
            goalId: liveActiveSession.goalId,
            title: liveActiveSession.title,
            activityType: liveActiveSession.activityType,
            budgetSubTaskId: liveActiveSession.budgetSubTaskId,
            durationMins: Math.max(1, liveElapsed),
            startedAt: nowMs - liveActiveSession.elapsedMins * 60_000,
            endedAt: nowMs,
          },
          alloc,
          customTitleMatchers,
          dualModeGoals,
          windowState
        )
      ) {
        done += liveElapsed;
      }
    }
    out[alloc.id] = done;
  }
  return out;
}

export interface BudgetDraftValidationResult {
  canSave: boolean;
  totalWindowMins: number;
  totalTargetMins: number;
  alreadyDoneInDraftMins: number;
  totalRemainingNeededMins: number;
  realTimeRemainingCapMins: number;
  exceedsTotalWindowBy: number;
  exceedsRealTimeBy: number;
  windowState: RealTimeWindowState;
  blockingReason: string | null;
  warningText: string | null;
  doneMinsByAllocId: Record<string, number>;
}

/**
 * Strictly validates a daily budget draft against BOTH total free window AND real-time remaining clock until bedtime!
 * Bonus off-window allocations (`isBonusOffWindow === true`) are EXEMPT from official budget caps.
 */
export function validateDailyBudgetDraft(params: {
  db: MonkDatabaseSchema;
  dateStr: string;
  returnHomeTime: string;
  bedTime: string;
  draftAllocations: DailyMountainBudgetAllocation[];
  nowMs?: number;
  shiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
  liveActiveSession?: LiveActiveSessionInput | null;
}): BudgetDraftValidationResult {
  const {
    db,
    dateStr,
    returnHomeTime,
    bedTime,
    draftAllocations,
    nowMs = Date.now(),
    shiftMode = 'DAY',
    nightShiftStartTime = '19:00',
    liveActiveSession = null,
  } = params;

  const windowState = computeRealTimeWindowState({
    dateStr,
    returnHomeTime,
    bedTime,
    nowMs,
    shiftMode,
    nightShiftStartTime,
  });

  const doneMinsByAllocId = computeDoneMinsByDraftAllocation(
    db,
    dateStr,
    draftAllocations,
    liveActiveSession,
    windowState,
    nowMs
  );

  const logsForDraft = collectDeduplicatedDayLogs(db, dateStr);
  const draftCustomMatchers = draftAllocations
    .filter((a) => a.goalId.startsWith('CUSTOM::'))
    .map((a) => a.title.trim().toLowerCase());
  const draftDualGoals = buildDualModeGoalSet(draftAllocations);

  let totalTargetMins = 0;
  let totalInWindowReservedMins = 0;
  let alreadyDoneInDraftMins = 0;
  let totalRemainingNeededMins = 0;

  for (const alloc of draftAllocations) {
    // Mục tranh thủ ngoài quỹ không trừ vào dung lượng khung quỹ chính thức!
    if (alloc.isBonusOffWindow) continue;
    const target = Math.max(0, Math.round(alloc.targetMins || 0));
    const done = Math.max(0, doneMinsByAllocId[alloc.id] || 0);
    let offWindowDone = 0;
    for (const l of logsForDraft) {
      if (doesLogMatchAllocation(l, alloc, draftCustomMatchers, draftDualGoals, windowState)) {
        offWindowDone += computeLogOffWindowMins(
          l,
          windowState.windowStartMs,
          windowState.windowEndMs
        ).offWindowMins;
      }
    }
    totalTargetMins += target;
    totalInWindowReservedMins += Math.max(0, target - offWindowDone);
    alreadyDoneInDraftMins += Math.min(target, done);
    totalRemainingNeededMins += Math.max(0, target - done);
  }

  const exceedsTotalWindowBy = Math.max(0, totalInWindowReservedMins - windowState.totalWindowMins);
  const exceedsRealTimeBy = Math.max(0, totalRemainingNeededMins - windowState.remainingMinsCap);

  let blockingReason: string | null = null;
  let warningText: string | null = null;

  if (draftAllocations.length === 0) {
    blockingReason = 'Hãy chọn ít nhất 1 Ngọn Núi hoặc nhiệm vụ cho hôm nay.';
  } else if (windowState.status === 'ENDED' && totalRemainingNeededMins > 0) {
    blockingReason = `Khung quỹ ${returnHomeTime} → ${bedTime} đã kết thúc lúc ${bedTime} (quỹ thực tế còn 0p). Nếu hôm nay bạn còn thức tiếp, hãy đổi giờ đi ngủ muộn hơn để tạo nhiệm vụ hợp lý!`;
  } else if (exceedsRealTimeBy > 0) {
    blockingReason = `Không thể đặt nhiệm vụ vượt quá quỹ thời gian thực còn lại! Hiện chỉ còn ${Math.floor(
      windowState.remainingMinsCap / 60
    )}h${windowState.remainingMinsCap % 60 > 0 ? `${windowState.remainingMinsCap % 60}p` : ''} đến giờ đi ngủ (${bedTime}), nhưng tổng thời gian cần làm đang vượt quá ${Math.floor(
      exceedsRealTimeBy / 60
    )}h${exceedsRealTimeBy % 60 > 0 ? `${exceedsRealTimeBy % 60}p` : ''}. Hãy cắt giảm bớt hoặc bấm "Tự co gọn vừa quỹ".`;
  } else if (exceedsTotalWindowBy > 0) {
    blockingReason = `Tổng thời lượng đặt ra vượt quá tổng khung quỹ ${returnHomeTime} → ${bedTime} mất ${exceedsTotalWindowBy} phút. Hãy điều chỉnh lại cho hợp lý.`;
  } else if (
    windowState.status === 'ACTIVE' &&
    totalRemainingNeededMins > 0 &&
    windowState.remainingMinsCap - totalRemainingNeededMins <= 10
  ) {
    warningText = 'Kế hoạch đang sát khít quỹ thời gian thực còn lại — hãy bấm Pomodoro ngay để không bị trễ!';
  }

  return {
    canSave: blockingReason === null,
    totalWindowMins: windowState.totalWindowMins,
    totalTargetMins,
    alreadyDoneInDraftMins,
    totalRemainingNeededMins,
    realTimeRemainingCapMins: windowState.remainingMinsCap,
    exceedsTotalWindowBy,
    exceedsRealTimeBy,
    windowState,
    blockingReason,
    warningText,
    doneMinsByAllocId,
  };
}

/** Computes real-time countdown progress for every planned mountain/task, bonus off-window work & chore sub-task */
export function computeDailyBudgetProgress(
  db: MonkDatabaseSchema,
  dateStr: string,
  plan: DailyMountainBudgetPlan,
  liveActiveSession: LiveActiveSessionInput | null,
  windowState: RealTimeWindowState | null = null,
  nowMs: number = Date.now()
): DailyBudgetProgressSummary {
  const logs = collectDeduplicatedDayLogs(db, dateStr);
  const customTitleMatchers = plan.allocations
    .filter((a) => a.goalId.startsWith('CUSTOM::'))
    .map((a) => a.title.trim().toLowerCase());
  const dualModeGoals = buildDualModeGoalSet(plan.allocations);

  const effectiveWindowState =
    windowState ||
    computeRealTimeWindowState({
      dateStr,
      returnHomeTime: plan.returnHomeTime,
      bedTime: plan.bedTime,
      nowMs,
    });

  const explicitBonusAllocs = plan.allocations.filter((a) => Boolean(a.isBonusOffWindow));

  const items: DailyBudgetAllocationProgress[] = plan.allocations.map((allocation) => {
    const isExplicitBonus = Boolean(allocation.isBonusOffWindow);
    let doneMins = 0;
    let offWindowDoneMins = 0;
    let sessionsCount = 0;

    for (const log of logs) {
      if (doesLogMatchAllocation(log, allocation, customTitleMatchers, dualModeGoals, effectiveWindowState)) {
        doneMins += log.durationMins;
        sessionsCount++;
        if (isExplicitBonus) {
          offWindowDoneMins += log.durationMins;
        } else {
          const split = computeLogOffWindowMins(
            log,
            effectiveWindowState.windowStartMs,
            effectiveWindowState.windowEndMs
          );
          offWindowDoneMins += split.offWindowMins;
        }
      }
    }

    let isRunningNow = false;
    if (liveActiveSession && liveActiveSession.elapsedMins >= 0 && liveActiveSession.date === dateStr) {
      const liveElapsed = Math.floor(liveActiveSession.elapsedMins);
      const liveStart = nowMs - liveActiveSession.elapsedMins * 60_000;
      const matchesLive = doesLogMatchAllocation(
        {
          goalId: liveActiveSession.goalId,
          title: liveActiveSession.title,
          activityType: liveActiveSession.activityType,
          budgetSubTaskId: liveActiveSession.budgetSubTaskId,
          durationMins: Math.max(1, liveElapsed),
          startedAt: liveStart,
          endedAt: nowMs,
        },
        allocation,
        customTitleMatchers,
        dualModeGoals,
        effectiveWindowState
      );
      if (matchesLive) {
        isRunningNow = true;
        doneMins += liveElapsed;
        if (liveElapsed > 0) {
          if (isExplicitBonus) {
            offWindowDoneMins += liveElapsed;
          } else {
            const split = computeLogOffWindowMins(
              { durationMins: liveElapsed, startedAt: liveStart, endedAt: nowMs },
              effectiveWindowState.windowStartMs,
              effectiveWindowState.windowEndMs
            );
            offWindowDoneMins += split.offWindowMins;
          }
        }
      }
    }

    const subTasks = Array.isArray(allocation.subTasks) ? allocation.subTasks : [];
    const subTasksProgress: DailyBudgetSubTaskProgress[] = subTasks.map((subTask) => {
      let subDone = 0;
      for (const log of logs) {
        if (doesLogMatchSubTask(log, subTask)) {
          subDone += log.durationMins;
        }
      }
      let subRunning = false;
      if (
        liveActiveSession &&
        liveActiveSession.elapsedMins >= 0 &&
        liveActiveSession.date === dateStr &&
        doesLogMatchSubTask(
          { title: liveActiveSession.title, budgetSubTaskId: liveActiveSession.budgetSubTaskId },
          subTask
        )
      ) {
        subRunning = true;
        subDone += Math.floor(liveActiveSession.elapsedMins);
      }
      const subTarget = Math.max(1, subTask.targetMins);
      return {
        subTask,
        doneMins: subDone,
        remainingMins: Math.max(0, subTarget - subDone),
        pct: Math.min(100, Math.round((subDone / subTarget) * 100)),
        isCompleted: subDone >= subTarget,
        isRunningNow: subRunning,
      };
    });

    const target = Math.max(1, allocation.targetMins);
    const minPass50Mins = getMinPass50Mins(target);
    const remainingMins = Math.max(0, target - doneMins);
    const overtimeMins = Math.max(0, doneMins - target);
    const pct = Math.min(100, Math.round((doneMins / target) * 100));

    // Legacy pre-v2.15 unflagged task completed 100% outside official window -> treat automatically as bonus off-window!
    const isLegacyCompletedOffWindow =
      allocation.isBonusOffWindow === undefined &&
      doneMins > 0 &&
      doneMins >= target &&
      offWindowDoneMins >= doneMins;
    const isEffectivelyBonus = isExplicitBonus || isLegacyCompletedOffWindow;

    const passed50Rule = isEffectivelyBonus ? true : doneMins >= minPass50Mins;
    const minsNeededFor50 = isEffectivelyBonus ? 0 : Math.max(0, minPass50Mins - doneMins);
    const inWindowDoneMins = Math.max(0, doneMins - offWindowDoneMins);

    return {
      allocation,
      doneMins,
      remainingMins,
      overtimeMins,
      pct,
      minPass50Mins,
      passed50Rule,
      minsNeededFor50,
      isCompleted: doneMins >= target,
      isRunningNow,
      isChoreBucket: isChoreAllocation(allocation),
      isBonusOffWindow: isExplicitBonus,
      isEffectivelyBonus,
      offWindowDoneMins,
      inWindowDoneMins,
      sessionsCount,
      subTasksProgress,
      subTasksPlannedMins: subTasks.reduce((s, st) => s + Math.max(0, st.targetMins || 0), 0),
    };
  });

  // Deduplicated day-wide off-window vs in-window minutes across ALL focus logs + live session on dateStr
  let bonusOffWindowDoneMins = 0;
  let inWindowDoneMins = 0;
  for (const log of logs) {
    const matchedExplicitBonus =
      isBonusTaggedTitle(log.title) ||
      explicitBonusAllocs.some((ba) =>
        doesLogMatchAllocation(log, ba, customTitleMatchers, dualModeGoals, effectiveWindowState)
      );
    if (matchedExplicitBonus) {
      bonusOffWindowDoneMins += log.durationMins;
    } else {
      const split = computeLogOffWindowMins(
        log,
        effectiveWindowState.windowStartMs,
        effectiveWindowState.windowEndMs
      );
      bonusOffWindowDoneMins += split.offWindowMins;
      inWindowDoneMins += split.inWindowMins;
    }
  }
  if (
    liveActiveSession &&
    liveActiveSession.elapsedMins >= 1 &&
    liveActiveSession.date === dateStr &&
    liveActiveSession.activityType !== 'WORK_SHIFT'
  ) {
    const liveElapsed = Math.floor(liveActiveSession.elapsedMins);
    const liveStart = nowMs - liveActiveSession.elapsedMins * 60_000;
    const liveObj = {
      goalId: liveActiveSession.goalId,
      title: liveActiveSession.title,
      activityType: liveActiveSession.activityType,
      budgetSubTaskId: liveActiveSession.budgetSubTaskId,
      durationMins: liveElapsed,
      startedAt: liveStart,
      endedAt: nowMs,
    };
    const matchedExplicitBonus =
      isBonusTaggedTitle(liveObj.title) ||
      explicitBonusAllocs.some((ba) =>
        doesLogMatchAllocation(liveObj, ba, customTitleMatchers, dualModeGoals, effectiveWindowState)
      );
    if (matchedExplicitBonus) {
      bonusOffWindowDoneMins += liveElapsed;
    } else {
      const split = computeLogOffWindowMins(
        liveObj,
        effectiveWindowState.windowStartMs,
        effectiveWindowState.windowEndMs
      );
      bonusOffWindowDoneMins += split.offWindowMins;
      inWindowDoneMins += split.inWindowMins;
    }
  }

  const officialItems = items.filter((it) => !it.isEffectivelyBonus);
  const bonusItems = items.filter((it) => it.isEffectivelyBonus);

  const officialCount = officialItems.length;
  const officialTargetMins = officialItems.reduce((s, it) => s + it.allocation.targetMins, 0);
  const officialInWindowReservedMins = officialItems.reduce(
    (s, it) => s + Math.max(0, it.allocation.targetMins - it.offWindowDoneMins),
    0
  );
  const officialDoneMins = officialItems.reduce((s, it) => s + it.doneMins, 0);
  const officialRemainingMins = officialItems.reduce((s, it) => s + it.remainingMins, 0);
  const officialOverallPct =
    officialTargetMins > 0
      ? Math.min(100, Math.round((officialDoneMins / officialTargetMins) * 100))
      : 0;

  const bonusAllocationsCount = bonusItems.length;
  const bonusPlannedTargetMins = bonusItems.reduce((s, it) => s + it.allocation.targetMins, 0);

  const totalTargetMins = items.reduce((s, it) => s + it.allocation.targetMins, 0);
  const totalDoneMins = items.reduce((s, it) => s + it.doneMins, 0);
  const totalRemainingMins = items.reduce((s, it) => s + it.remainingMins, 0);
  const overallPct =
    totalTargetMins > 0 ? Math.min(100, Math.round((totalDoneMins / totalTargetMins) * 100)) : 0;
  const completedCount = items.filter((it) => it.isCompleted).length;

  // Luật ≥50% chỉ kiểm tra trên các mục QUỸ CHÍNH THỨC
  const passed50Count = officialItems.filter((it) => it.passed50Rule).length;
  const failed50Count = officialCount - passed50Count;
  const totalMinsNeededFor50 = officialItems.reduce((s, it) => s + it.minsNeededFor50, 0);

  let feasibilityStatus: BudgetFeasibilityStatus = 'ON_TRACK';
  let deficitMins = 0;
  let bufferMins = 0;
  let wastedSoFarMins = 0;

  if (officialCount === 0) {
    feasibilityStatus = 'ON_TRACK';
    if (windowState) {
      bufferMins = windowState.remainingMinsCap;
      wastedSoFarMins = Math.max(0, windowState.elapsedMins - inWindowDoneMins);
    }
  } else if (officialRemainingMins === 0) {
    feasibilityStatus = 'ALL_DONE';
    if (windowState) {
      bufferMins = windowState.remainingMinsCap;
      wastedSoFarMins = Math.max(0, windowState.elapsedMins - inWindowDoneMins);
    }
  } else if (windowState) {
    wastedSoFarMins = Math.max(0, windowState.elapsedMins - inWindowDoneMins);
    if (windowState.status === 'ENDED') {
      feasibilityStatus = 'WINDOW_ENDED';
      deficitMins = officialRemainingMins;
    } else if (officialRemainingMins > windowState.remainingMinsCap) {
      feasibilityStatus = 'DEFICIT_BEHIND';
      deficitMins = officialRemainingMins - windowState.remainingMinsCap;
    } else {
      bufferMins = windowState.remainingMinsCap - officialRemainingMins;
      feasibilityStatus =
        bufferMins <= 15 && windowState.status === 'ACTIVE' ? 'TIGHT_PACE' : 'ON_TRACK';
    }
  }

  return {
    totalFreeMins: plan.totalFreeMins,
    totalTargetMins,
    totalDoneMins,
    totalRemainingMins,
    overallPct,
    officialCount,
    officialTargetMins,
    officialInWindowReservedMins,
    officialDoneMins,
    officialRemainingMins,
    officialOverallPct,
    bonusAllocationsCount,
    bonusPlannedTargetMins,
    bonusOffWindowDoneMins,
    inWindowDoneMins,
    completedCount,
    passed50Count,
    failed50Count,
    allPassed50: failed50Count === 0,
    totalMinsNeededFor50,
    windowState,
    feasibilityStatus,
    deficitMins,
    bufferMins,
    wastedSoFarMins,
    items,
  };
}

export interface DailyBudgetAuditMissionItem {
  allocationId: string;
  goalId: string;
  title: string;
  icon: string;
  targetMins: number;
  doneMins: number;
  missedMins: number;
  minPass50Mins: number;
  passed50Rule: boolean;
  pct: number;
  isBonusOffWindow: boolean;
  offWindowDoneMins: number;
}

export interface DailyBudgetAuditRecord {
  date: string;
  shortLabel: string;
  isToday: boolean;
  hasPlan: boolean;
  hasOfficialMissions: boolean;
  returnHomeTime?: string;
  bedTime?: string;
  windowTotalMins: number;
  elapsedWindowMins: number;
  totalPlannedMins: number;
  unallocatedWindowMins: number;
  totalDoneMins: number;
  /** Tổng số phút đặt ra trong kế hoạch chính thức nhưng chưa làm xong */
  totalMissedMins: number;
  /** Tổng số phút trong khung quỹ chính đã trôi qua mà không làm nhiệm vụ nào */
  wastedInWindowMins: number;
  /** Tổng số phút tranh thủ làm thêm ĐƯỢC NGOÀI khung quỹ chính thức (trước giờ mở quỹ / sau giờ chốt quỹ) */
  bonusOffWindowMins: number;
  bonusSessionsCount: number;
  completionPct: number;
  utilizationPct: number;
  passedAll50Rule: boolean;
  failed50Count: number;
  isWindowClosed: boolean;
  hasReflection: boolean;
  reflectionCount: number;
  hasViolationInLedger: boolean;
  missions: DailyBudgetAuditMissionItem[];
}

export interface BudgetDisciplineCoachReport {
  rangeDays: number;
  days: DailyBudgetAuditRecord[]; // chronological oldest -> newest
  plannedDaysCount: number;
  pass50DaysCount: number;
  perfect100DaysCount: number;
  failed50DaysCount: number;
  totalPlannedMins: number;
  totalDoneMins: number;
  totalMissedMins: number;
  totalWastedInWindowMins: number;
  /** Tổng số phút tranh thủ làm thêm ngoài quỹ chính trong rangeDays ngày */
  totalBonusOffWindowMins: number;
  bonusDaysCount: number;
  bonusSessionsCount: number;
  avgBonusPerBonusDay: number;
  avgMissedPerPlannedDay: number;
  avgUtilizationPct: number;
  reflectionDaysCount: number;
  reflectionRatePct: number;
  mostMissedMissions: Array<{
    key: string;
    title: string;
    icon: string;
    totalMissedMins: number;
    missedDaysCount: number;
    failed50DaysCount: number;
  }>;
  coachInsights: Array<{
    level: 'good' | 'warn' | 'danger' | 'tip';
    title: string;
    body: string;
  }>;
  latestClosedAudit: DailyBudgetAuditRecord | null;
}

function countDayOffWindowBonusSessions(params: {
  db: MonkDatabaseSchema;
  dateStr: string;
  plan?: DailyMountainBudgetPlan | null;
  windowState: RealTimeWindowState;
  liveActiveSession: LiveActiveSessionInput | null;
  nowMs: number;
}): { bonusMins: number; bonusSessionsCount: number } {
  const { db, dateStr, plan, windowState, liveActiveSession, nowMs } = params;
  const logs = collectDeduplicatedDayLogs(db, dateStr);
  const allocs = plan?.allocations || [];
  const customTitleMatchers = allocs
    .filter((a) => a.goalId.startsWith('CUSTOM::'))
    .map((a) => a.title.trim().toLowerCase());
  const dualModeGoals = buildDualModeGoalSet(allocs);
  const explicitBonusAllocs = allocs.filter((a) => Boolean(a.isBonusOffWindow));

  let bonusMins = 0;
  let bonusSessionsCount = 0;

  for (const log of logs) {
    const matchedExplicitBonus =
      isBonusTaggedTitle(log.title) ||
      explicitBonusAllocs.some((ba) =>
        doesLogMatchAllocation(log, ba, customTitleMatchers, dualModeGoals, windowState)
      );
    const offMins = matchedExplicitBonus
      ? log.durationMins
      : computeLogOffWindowMins(log, windowState.windowStartMs, windowState.windowEndMs)
          .offWindowMins;
    if (offMins > 0) {
      bonusMins += offMins;
      bonusSessionsCount++;
    }
  }

  if (
    liveActiveSession &&
    liveActiveSession.elapsedMins >= 1 &&
    liveActiveSession.date === dateStr &&
    liveActiveSession.activityType !== 'WORK_SHIFT'
  ) {
    const liveElapsed = Math.floor(liveActiveSession.elapsedMins);
    const liveStart = nowMs - liveActiveSession.elapsedMins * 60_000;
    const liveObj = {
      goalId: liveActiveSession.goalId,
      title: liveActiveSession.title,
      activityType: liveActiveSession.activityType,
      budgetSubTaskId: liveActiveSession.budgetSubTaskId,
      durationMins: liveElapsed,
      startedAt: liveStart,
      endedAt: nowMs,
    };
    const matchedExplicitBonus =
      isBonusTaggedTitle(liveObj.title) ||
      explicitBonusAllocs.some((ba) =>
        doesLogMatchAllocation(liveObj, ba, customTitleMatchers, dualModeGoals, windowState)
      );
    const offMins = matchedExplicitBonus
      ? liveElapsed
      : computeLogOffWindowMins(liveObj, windowState.windowStartMs, windowState.windowEndMs)
          .offWindowMins;
    if (offMins > 0) {
      bonusMins += offMins;
      bonusSessionsCount++;
    }
  }

  return { bonusMins, bonusSessionsCount };
}

/**
 * Computes full accountability history (unfinished missions, wasted minutes, 50% rule status,
 * bonus off-window seized time & reflection status) across the past `rangeDays` days.
 */
export function computeDailyBudgetAccountabilityHistory(params: {
  db: MonkDatabaseSchema;
  todayStr: string;
  nowMs?: number;
  shiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
  liveActiveSession?: LiveActiveSessionInput | null;
  rangeDays?: number;
}): BudgetDisciplineCoachReport {
  const {
    db,
    todayStr,
    nowMs = Date.now(),
    shiftMode = 'DAY',
    nightShiftStartTime = '19:00',
    liveActiveSession = null,
    rangeDays = 14,
  } = params;

  const reflectionsByDate = new Map<string, number>();
  for (const j of db.reflectionJournals || []) {
    if (j?.date) {
      reflectionsByDate.set(j.date, (reflectionsByDate.get(j.date) || 0) + 1);
    }
  }

  const violatedDates = new Set((db.violations || []).map((v) => v.date));
  const days: DailyBudgetAuditRecord[] = [];
  const missedMissionAgg = new Map<
    string,
    {
      key: string;
      title: string;
      icon: string;
      totalMissedMins: number;
      missedDaysCount: number;
      failed50DaysCount: number;
    }
  >();

  for (let offset = -(rangeDays - 1); offset <= 0; offset++) {
    const date = shiftDateStr(todayStr, offset);
    const [, mo, da] = date.split('-');
    const isToday = date === todayStr;
    const shortLabel = isToday ? 'Hôm nay' : `${da}/${mo}`;
    const reflectionCount = reflectionsByDate.get(date) || 0;
    const hasReflection = reflectionCount > 0;
    const hasViolationInLedger = violatedDates.has(date);

    const plan = db.dailyMountainBudgets?.[date];
    if (!plan || !Array.isArray(plan.allocations) || plan.allocations.length === 0) {
      const resolved = resolveOfficialWindowForDate({
        db,
        dateStr: date,
        nowMs,
        shiftMode,
        nightShiftStartTime,
      });
      const offBonus = countDayOffWindowBonusSessions({
        db,
        dateStr: date,
        plan: null,
        windowState: resolved.windowState,
        liveActiveSession: isToday ? liveActiveSession : null,
        nowMs,
      });
      days.push({
        date,
        shortLabel,
        isToday,
        hasPlan: false,
        hasOfficialMissions: false,
        returnHomeTime: resolved.returnHomeTime,
        bedTime: resolved.bedTime,
        windowTotalMins: 0,
        elapsedWindowMins: 0,
        totalPlannedMins: 0,
        unallocatedWindowMins: 0,
        totalDoneMins: 0,
        totalMissedMins: 0,
        wastedInWindowMins: 0,
        bonusOffWindowMins: offBonus.bonusMins,
        bonusSessionsCount: offBonus.bonusSessionsCount,
        completionPct: 0,
        utilizationPct: 0,
        passedAll50Rule: true,
        failed50Count: 0,
        isWindowClosed: !isToday,
        hasReflection,
        reflectionCount,
        hasViolationInLedger,
        missions: [],
      });
      continue;
    }

    const windowState = computeRealTimeWindowState({
      dateStr: date,
      returnHomeTime: plan.returnHomeTime,
      bedTime: plan.bedTime,
      nowMs,
      shiftMode,
      nightShiftStartTime,
    });

    const prog = computeDailyBudgetProgress(
      db,
      date,
      plan,
      isToday ? liveActiveSession : null,
      windowState,
      nowMs
    );

    const offBonus = countDayOffWindowBonusSessions({
      db,
      dateStr: date,
      plan,
      windowState,
      liveActiveSession: isToday ? liveActiveSession : null,
      nowMs,
    });

    const hasOfficialMissions = prog.officialCount > 0;
    const windowTotalMins = Math.max(
      plan.totalFreeMins || windowState.totalWindowMins,
      prog.officialTargetMins
    );
    const elapsedWindowMins = isToday ? windowState.elapsedMins : windowTotalMins;
    const unallocatedWindowMins = Math.max(0, windowTotalMins - prog.officialTargetMins);
    const totalDoneCapped = prog.items
      .filter((it) => !it.isEffectivelyBonus)
      .reduce((s, it) => s + Math.min(it.allocation.targetMins, it.doneMins), 0);
    const totalMissedMins = prog.officialRemainingMins;
    const wastedInWindowMins = hasOfficialMissions
      ? Math.max(0, elapsedWindowMins - prog.inWindowDoneMins)
      : 0;
    const utilizationPct =
      windowTotalMins > 0 && hasOfficialMissions
        ? Math.min(100, Math.round((prog.officialDoneMins / windowTotalMins) * 100))
        : 0;
    const isWindowClosed = !isToday || windowState.status === 'ENDED';

    const missions: DailyBudgetAuditMissionItem[] = prog.items.map((it) => ({
      allocationId: it.allocation.id,
      goalId: it.allocation.goalId,
      title: it.allocation.title,
      icon: it.allocation.icon,
      targetMins: it.allocation.targetMins,
      doneMins: it.doneMins,
      missedMins: it.isEffectivelyBonus ? 0 : it.remainingMins,
      minPass50Mins: it.minPass50Mins,
      passed50Rule: it.passed50Rule,
      pct: it.pct,
      isBonusOffWindow: it.isEffectivelyBonus,
      offWindowDoneMins: it.offWindowDoneMins,
    }));

    // Track unfinished OFFICIAL missions on closed days (bonus missions never count as missed!)
    if (isWindowClosed) {
      for (const m of missions) {
        if (!m.isBonusOffWindow && m.missedMins > 0) {
          const key = m.goalId || m.title;
          const prev = missedMissionAgg.get(key);
          if (!prev) {
            missedMissionAgg.set(key, {
              key,
              title: m.title,
              icon: m.icon,
              totalMissedMins: m.missedMins,
              missedDaysCount: 1,
              failed50DaysCount: m.passed50Rule ? 0 : 1,
            });
          } else {
            prev.totalMissedMins += m.missedMins;
            prev.missedDaysCount += 1;
            if (!m.passed50Rule) prev.failed50DaysCount += 1;
          }
        }
      }
    }

    days.push({
      date,
      shortLabel,
      isToday,
      hasPlan: true,
      hasOfficialMissions,
      returnHomeTime: plan.returnHomeTime,
      bedTime: plan.bedTime,
      windowTotalMins,
      elapsedWindowMins,
      totalPlannedMins: prog.officialTargetMins,
      unallocatedWindowMins,
      totalDoneMins: totalDoneCapped,
      totalMissedMins,
      wastedInWindowMins,
      bonusOffWindowMins: prog.bonusOffWindowDoneMins,
      bonusSessionsCount: offBonus.bonusSessionsCount,
      completionPct: hasOfficialMissions ? prog.officialOverallPct : prog.overallPct,
      utilizationPct,
      passedAll50Rule: prog.allPassed50,
      failed50Count: prog.failed50Count,
      isWindowClosed,
      hasReflection,
      reflectionCount,
      hasViolationInLedger,
      missions,
    });
  }

  const plannedDays = days.filter((d) => d.hasOfficialMissions);
  const closedPlannedDays = plannedDays.filter((d) => d.isWindowClosed);
  const pass50DaysCount = closedPlannedDays.filter((d) => d.passedAll50Rule).length;
  const perfect100DaysCount = closedPlannedDays.filter((d) => d.totalMissedMins === 0).length;
  const failed50DaysCount = closedPlannedDays.filter((d) => !d.passedAll50Rule).length;

  const totalPlannedMins = plannedDays.reduce((s, d) => s + d.totalPlannedMins, 0);
  const totalDoneMins = plannedDays.reduce((s, d) => s + d.totalDoneMins, 0);
  const totalMissedMins = closedPlannedDays.reduce((s, d) => s + d.totalMissedMins, 0);
  const totalWastedInWindowMins = closedPlannedDays.reduce((s, d) => s + d.wastedInWindowMins, 0);
  const totalBonusOffWindowMins = days.reduce((s, d) => s + d.bonusOffWindowMins, 0);
  const bonusDaysCount = days.filter((d) => d.bonusOffWindowMins > 0).length;
  const bonusSessionsCount = days.reduce((s, d) => s + d.bonusSessionsCount, 0);
  const avgBonusPerBonusDay =
    bonusDaysCount > 0 ? Math.round(totalBonusOffWindowMins / bonusDaysCount) : 0;

  const avgMissedPerPlannedDay =
    closedPlannedDays.length > 0 ? Math.round(totalMissedMins / closedPlannedDays.length) : 0;
  const avgUtilizationPct =
    plannedDays.length > 0
      ? Math.round(plannedDays.reduce((s, d) => s + d.utilizationPct, 0) / plannedDays.length)
      : 0;

  const reflectionDaysCount = days.filter((d) => d.hasReflection).length;
  const reflectionRatePct = Math.round((reflectionDaysCount / Math.max(1, days.length)) * 100);

  const mostMissedMissions = Array.from(missedMissionAgg.values())
    .sort((a, b) => b.totalMissedMins - a.totalMissedMins || b.failed50DaysCount - a.failed50DaysCount)
    .slice(0, 4);

  // Build smart, scientific discipline coaching insights
  const coachInsights: BudgetDisciplineCoachReport['coachInsights'] = [];

  if (totalBonusOffWindowMins > 0) {
    const bh = Math.floor(totalBonusOffWindowMins / 60);
    const bm = totalBonusOffWindowMins % 60;
    const bonusStr = bh > 0 ? `${bh}h${bm > 0 ? `${bm}p` : ''}` : `${bm}p`;
    coachInsights.push({
      level: 'good',
      title: `⚡ Tranh thủ đỉnh cao: +${bonusStr} ngoài quỹ chính (${bonusDaysCount} ngày • ${bonusSessionsCount} phiên)!`,
      body: `Bạn đã chủ động tận dụng thêm trung bình ${avgBonusPerBonusDay}p/ngày ngoài khung quỹ chính thức (trước giờ đi làm / ngoài giờ rảnh). Toàn bộ số giờ này là điểm cộng thuần, không làm hụt quỹ chính!`,
    });
  }

  if (closedPlannedDays.length === 0) {
    coachInsights.push({
      level: 'tip',
      title: 'Bắt đầu ghi nhật ký kỷ luật quỹ thời gian',
      body: 'Khi bạn đặt nhiệm vụ vào Quỹ Thời Gian hằng ngày, hệ thống sẽ tự động lưu từng phút hoàn thành, từng phút bỏ dở và đối chiếu ngưỡng ≥50% để giúp bạn tối ưu hiệu suất mỗi tối.',
    });
  } else {
    if (totalMissedMins === 0 && failed50DaysCount === 0) {
      coachInsights.push({
        level: 'good',
        title: `🏆 Kỷ luật thép — 100% đạt trọn quỹ (${closedPlannedDays.length}/${closedPlannedDays.length} ngày)!`,
        body: 'Bạn không để bỏ dở phút nào trong các ngày đã chốt quỹ. Tiếp tục giữ vững nhịp độ này!',
      });
    } else if (failed50DaysCount > 0) {
      coachInsights.push({
        level: 'danger',
        title: `🚨 Có ${failed50DaysCount}/${closedPlannedDays.length} ngày rớt ngưỡng ≥50% — Tổng bỏ dở ${Math.floor(totalMissedMins / 60)}h${totalMissedMins % 60}p`,
        body: `Trung bình mỗi ngày chốt quỹ bạn còn để lỡ ${avgMissedPerPlannedDay}p chưa làm xong (tổng thời gian trôi lãng phí trong khung quỹ: ${Math.floor(totalWastedInWindowMins / 60)}h${totalWastedInWindowMins % 60}p). Hãy đặt ít mục tiêu hơn nhưng dứt điểm từng block một!`,
      });
    } else if (totalMissedMins > 0) {
      coachInsights.push({
        level: 'warn',
        title: `⚠️ Đã qua luật ≥50% nhưng vẫn còn bỏ dở ${Math.floor(totalMissedMins / 60)}h${totalMissedMins % 60}p`,
        body: `Dù giữ được chuỗi không vi phạm, trung bình mỗi ngày vẫn còn ${avgMissedPerPlannedDay}p đặt ra chưa chạm 100%. Hãy thử đẩy phiên Pomodoro đầu tiên sớm hơn 20 phút ngay khi đi làm về.`,
      });
    }

    if (mostMissedMissions.length > 0) {
      const top = mostMissedMissions[0];
      coachInsights.push({
        level: top.failed50DaysCount > 0 ? 'warn' : 'tip',
        title: `🎯 Điểm nghẽn lớn nhất: ${top.icon} ${top.title}`,
        body: `Mục này bị làm dang dở ${top.missedDaysCount} ngày (${top.failed50DaysCount} lần dưới 50%), tổng bỏ lỡ ${Math.floor(top.totalMissedMins / 60)}h${top.totalMissedMins % 60}p. Gợi ý: đưa "${top.title}" lên chạy Pomodoro ĐẦU TIÊN khi năng lượng còn cao nhất!`,
      });
    }
  }

  if (reflectionRatePct < 50) {
    coachInsights.push({
      level: 'tip',
      title: `📝 Thói quen Tự Vấn: mới viết ${reflectionDaysCount}/${days.length} ngày (${reflectionRatePct}%)`,
      body: 'Dù Tự Vấn không còn bị tính vi phạm, dành 2 phút viết lại nguyên nhân bỏ dở trước khi ngủ giúp tăng gấp đôi tỷ lệ hoàn thành quỹ ngày hôm sau.',
    });
  } else {
    coachInsights.push({
      level: 'good',
      title: `📝 Duy trì Tự Vấn tốt (${reflectionDaysCount}/${days.length} ngày — ${reflectionRatePct}%)`,
      body: 'Thói quen soi chiếu cuối ngày đều đặn giúp bạn phát hiện sớm điểm rơi năng lượng và giữ kỷ luật bền vững.',
    });
  }

  const latestClosedAudit =
    [...days].reverse().find((d) => !d.isToday && d.hasOfficialMissions) || null;

  return {
    rangeDays,
    days,
    plannedDaysCount: plannedDays.length,
    pass50DaysCount,
    perfect100DaysCount,
    failed50DaysCount,
    totalPlannedMins,
    totalDoneMins,
    totalMissedMins,
    totalWastedInWindowMins,
    totalBonusOffWindowMins,
    bonusDaysCount,
    bonusSessionsCount,
    avgBonusPerBonusDay,
    avgMissedPerPlannedDay,
    avgUtilizationPct,
    reflectionDaysCount,
    reflectionRatePct,
    mostMissedMissions,
    coachInsights,
    latestClosedAudit,
  };
}

export interface BonusOffWindowActivityItem {
  key: string;
  goalId: string;
  isPeakGoal: boolean;
  title: string;
  icon: string;
  totalBonusMins: number;
  sessionsCount: number;
  daysCount: number;
  sharePct: number;
}

export interface BonusOffWindowStatsReport {
  range: MountainStatsRange;
  totalBonusMins: number;
  sessionsCount: number;
  activeDaysCount: number;
  avgMinsPerBonusDay: number;
  bestDay: { date: string; shortLabel: string; bonusMins: number } | null;
  topActivities: BonusOffWindowActivityItem[];
}

/**
 * Computes complete Bonus Off-Window Time statistics ("⚡ Thời gian tận dụng ngoài quỹ chính thức")
 * across TODAY / 7D / 30D / ALL — automatically detecting BOTH explicit `isBonusOffWindow` sessions
 * AND wall-clock sessions performed outside each day's official window (e.g., 06:00–07:00 before 19:00–23:00)!
 */
export function computeBonusOffWindowStats(params: {
  db: MonkDatabaseSchema;
  range: MountainStatsRange;
  todayStr: string;
  nowMs?: number;
  shiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
  liveActiveSession?: LiveActiveSessionInput | null;
}): BonusOffWindowStatsReport {
  const {
    db,
    range,
    todayStr,
    nowMs = Date.now(),
    shiftMode = 'DAY',
    nightShiftStartTime = '19:00',
    liveActiveSession = null,
  } = params;

  const minDate =
    range === 'TODAY'
      ? todayStr
      : range === '7D'
      ? shiftDateStr(todayStr, -6)
      : range === '30D'
      ? shiftDateStr(todayStr, -29)
      : '1970-01-01';

  const goalsById = new Map((db.peakGoals || []).map((g) => [g.id, g]));

  // Collect all candidate dates with focus logs, daily strikes, or live session within [minDate, todayStr]
  const candidateDates = new Set<string>();
  for (const l of db.focusSessionLogs || []) {
    if (l.activityType === 'WORK_SHIFT') continue;
    if (l.date >= minDate && l.date <= todayStr && (l.durationMins || 0) > 0) {
      candidateDates.add(l.date);
    }
  }
  for (const st of db.dailyStrikes || []) {
    if (st.date >= minDate && st.date <= todayStr && (st.completedPomodoroMins || 0) > 0) {
      candidateDates.add(st.date);
    }
  }
  if (
    liveActiveSession &&
    liveActiveSession.elapsedMins >= 1 &&
    liveActiveSession.date >= minDate &&
    liveActiveSession.date <= todayStr &&
    liveActiveSession.activityType !== 'WORK_SHIFT'
  ) {
    candidateDates.add(liveActiveSession.date);
  }

  let totalBonusMins = 0;
  let sessionsCount = 0;
  const bonusByDate = new Map<string, number>();
  const activityAgg = new Map<
    string,
    {
      key: string;
      goalId: string;
      isPeakGoal: boolean;
      title: string;
      icon: string;
      totalBonusMins: number;
      sessionsCount: number;
      daysSet: Set<string>;
    }
  >();

  const recordBonusItem = (
    dateStr: string,
    goalIdRaw: string | undefined,
    titleRaw: string,
    activityType: TodoActivityType | undefined,
    offMins: number
  ) => {
    if (offMins <= 0) return;
    totalBonusMins += offMins;
    sessionsCount++;
    bonusByDate.set(dateStr, (bonusByDate.get(dateStr) || 0) + offMins);

    const gid = goalIdRaw || SIDE_QUEST_GOAL_ID;
    const realGoal = goalsById.get(gid);
    let key: string;
    let isPeakGoal = false;
    let title: string;
    let icon: string;

    if (realGoal) {
      key = `GOAL:${realGoal.id}`;
      isPeakGoal = true;
      title = realGoal.title;
      icon = inferIconForGoal(realGoal.title, realGoal.category);
    } else if (gid.startsWith('CUSTOM::')) {
      key = gid;
      title =
        titleRaw.replace(/^(?:🎯\s*Quỹ ngày:|⚡\s*Ngoài quỹ:)\s*/i, '').trim() ||
        'Mục tiêu cá nhân';
      icon = inferIconForGoal(title);
    } else {
      const cleaned = titleRaw.replace(/^(?:🎯\s*Quỹ ngày:|⚡\s*Ngoài quỹ:)\s*/i, '').trim();
      const act = activityType || 'DEEP_WORK';
      key = cleaned ? `TITLE:${cleaned.toLowerCase()}` : `SQ:${act}`;
      title = cleaned || ACTIVITY_TYPE_META[act]?.shortLabel || 'Tập trung ngoài quỹ';
      icon = cleaned ? inferIconForGoal(cleaned) : ACTIVITY_TYPE_META[act]?.icon || '⚡';
    }

    const prev = activityAgg.get(key);
    if (!prev) {
      activityAgg.set(key, {
        key,
        goalId: gid,
        isPeakGoal,
        title,
        icon,
        totalBonusMins: offMins,
        sessionsCount: 1,
        daysSet: new Set([dateStr]),
      });
    } else {
      prev.totalBonusMins += offMins;
      prev.sessionsCount++;
      prev.daysSet.add(dateStr);
    }
  };

  for (const dateStr of candidateDates) {
    const plan = db.dailyMountainBudgets?.[dateStr] || null;
    const { windowState } = resolveOfficialWindowForDate({
      db,
      dateStr,
      nowMs,
      shiftMode,
      nightShiftStartTime,
    });

    const logs = collectDeduplicatedDayLogs(db, dateStr);
    const allocs = plan?.allocations || [];
    const customTitleMatchers = allocs
      .filter((a) => a.goalId.startsWith('CUSTOM::'))
      .map((a) => a.title.trim().toLowerCase());
    const dualModeGoals = buildDualModeGoalSet(allocs);
    const explicitBonusAllocs = allocs.filter((a) => Boolean(a.isBonusOffWindow));

    for (const log of logs) {
      const matchedExplicitBonus =
        isBonusTaggedTitle(log.title) ||
        explicitBonusAllocs.some((ba) =>
          doesLogMatchAllocation(log, ba, customTitleMatchers, dualModeGoals, windowState)
        );
      const offMins = matchedExplicitBonus
        ? log.durationMins
        : computeLogOffWindowMins(log, windowState.windowStartMs, windowState.windowEndMs)
            .offWindowMins;
      if (offMins > 0) {
        recordBonusItem(dateStr, log.goalId, log.title, log.activityType, offMins);
      }
    }

    if (
      liveActiveSession &&
      liveActiveSession.date === dateStr &&
      liveActiveSession.elapsedMins >= 1 &&
      liveActiveSession.activityType !== 'WORK_SHIFT'
    ) {
      const liveElapsed = Math.floor(liveActiveSession.elapsedMins);
      const liveStart = nowMs - liveActiveSession.elapsedMins * 60_000;
      const liveObj = {
        goalId: liveActiveSession.goalId,
        title: liveActiveSession.title,
        activityType: liveActiveSession.activityType,
        budgetSubTaskId: liveActiveSession.budgetSubTaskId,
        durationMins: liveElapsed,
        startedAt: liveStart,
        endedAt: nowMs,
      };
      const matchedExplicitBonus =
        isBonusTaggedTitle(liveObj.title) ||
        explicitBonusAllocs.some((ba) =>
          doesLogMatchAllocation(liveObj, ba, customTitleMatchers, dualModeGoals, windowState)
        );
      const offMins = matchedExplicitBonus
        ? liveElapsed
        : computeLogOffWindowMins(liveObj, windowState.windowStartMs, windowState.windowEndMs)
            .offWindowMins;
      if (offMins > 0) {
        recordBonusItem(
          dateStr,
          liveActiveSession.goalId,
          liveActiveSession.title,
          liveActiveSession.activityType,
          offMins
        );
      }
    }
  }

  let bestDay: BonusOffWindowStatsReport['bestDay'] = null;
  for (const [dStr, mins] of bonusByDate.entries()) {
    if (!bestDay || mins > bestDay.bonusMins) {
      const [, mo, da] = dStr.split('-');
      bestDay = {
        date: dStr,
        shortLabel: dStr === todayStr ? 'Hôm nay' : `${da}/${mo}`,
        bonusMins: mins,
      };
    }
  }

  const activeDaysCount = bonusByDate.size;
  const avgMinsPerBonusDay =
    activeDaysCount > 0 ? Math.round(totalBonusMins / activeDaysCount) : 0;

  const topActivities: BonusOffWindowActivityItem[] = Array.from(activityAgg.values())
    .sort((a, b) => b.totalBonusMins - a.totalBonusMins)
    .slice(0, 6)
    .map((item) => ({
      key: item.key,
      goalId: item.goalId,
      isPeakGoal: item.isPeakGoal,
      title: item.title,
      icon: item.icon,
      totalBonusMins: item.totalBonusMins,
      sessionsCount: item.sessionsCount,
      daysCount: item.daysSet.size,
      sharePct: totalBonusMins > 0 ? Math.round((item.totalBonusMins / totalBonusMins) * 100) : 0,
    }));

  return {
    range,
    totalBonusMins,
    sessionsCount,
    activeDaysCount,
    avgMinsPerBonusDay,
    bestDay,
    topActivities,
  };
}

export interface MountainTimeRankItem {
  key: string;
  goalId: string;
  isPeakGoal: boolean;
  title: string;
  categoryLabel: string;
  icon: string;
  color: string;
  totalMins: number;
  sessionsCount: number;
  activeDaysCount: number;
  avgMinsPerActiveDay: number;
  sharePct: number;
  lastActiveDate: string;
}

export interface MountainTimeAnalyticsReport {
  range: MountainStatsRange;
  totalMins: number;
  totalSessions: number;
  totalActiveDays: number;
  mountainsCount: number;
  topMountain: MountainTimeRankItem | null;
  rankings: MountainTimeRankItem[];
  activityBreakdown: Array<{
    type: TodoActivityType;
    label: string;
    icon: string;
    color: string;
    totalMins: number;
    sharePct: number;
  }>;
  last7DaysTrend: Array<{
    date: string;
    label: string;
    totalMins: number;
    plannedTargetMins: number;
    hitTarget: boolean;
  }>;
  budgetDaysPlanned: number;
  budgetDaysHit: number;
}

/** Computes complete time statistics per Mountain / Goal / Activity across Today, 7D, 30D, or All-Time */
export function computeMountainTimeAnalytics(
  db: MonkDatabaseSchema,
  range: MountainStatsRange,
  todayStr: string,
  liveActiveSession: LiveActiveSessionInput | null
): MountainTimeAnalyticsReport {
  const minDate =
    range === 'TODAY'
      ? todayStr
      : range === '7D'
      ? shiftDateStr(todayStr, -6)
      : range === '30D'
      ? shiftDateStr(todayStr, -29)
      : '1970-01-01';

  const goalsById = new Map((db.peakGoals || []).map((g) => [g.id, g]));

  interface NormEntry {
    date: string;
    goalId: string;
    title: string;
    durationMins: number;
    activityType: TodoActivityType;
  }

  const entries: NormEntry[] = [];
  const loggedByStrikeId = new Map<string, number>();

  for (const log of db.focusSessionLogs || []) {
    if (log.activityType === 'WORK_SHIFT') continue;
    if (log.strikeId) {
      loggedByStrikeId.set(log.strikeId, (loggedByStrikeId.get(log.strikeId) || 0) + (log.durationMins || 0));
    }
    if (log.date < minDate || log.date > todayStr) continue;
    if ((log.durationMins || 0) <= 0) continue;
    entries.push({
      date: log.date,
      goalId: log.goalId || SIDE_QUEST_GOAL_ID,
      title: log.title || 'Tập trung',
      durationMins: log.durationMins,
      activityType: log.activityType || 'DEEP_WORK',
    });
  }

  for (const st of db.dailyStrikes || []) {
    if (st.date < minDate || st.date > todayStr) continue;
    const actType = inferTodoActivityType(st, goalsById);
    if (actType === 'WORK_SHIFT') continue;
    const logged = loggedByStrikeId.get(st.id) || 0;
    const extra = Math.max(0, (st.completedPomodoroMins || 0) - logged);
    if (extra > 0) {
      entries.push({
        date: st.date,
        goalId: st.goalId || SIDE_QUEST_GOAL_ID,
        title: st.title,
        durationMins: extra,
        activityType: actType,
      });
    }
  }

  if (liveActiveSession && liveActiveSession.elapsedMins >= 1 && liveActiveSession.activityType !== 'WORK_SHIFT') {
    entries.push({
      date: todayStr,
      goalId: liveActiveSession.goalId || SIDE_QUEST_GOAL_ID,
      title: liveActiveSession.title,
      durationMins: Math.floor(liveActiveSession.elapsedMins),
      activityType: liveActiveSession.activityType,
    });
  }

  const groupMap = new Map<
    string,
    {
      key: string;
      goalId: string;
      isPeakGoal: boolean;
      title: string;
      categoryLabel: string;
      icon: string;
      totalMins: number;
      sessionsCount: number;
      daysSet: Set<string>;
      lastActiveDate: string;
    }
  >();

  const actMap = new Map<TodoActivityType, number>();
  const allDaysSet = new Set<string>();

  for (const e of entries) {
    allDaysSet.add(e.date);
    actMap.set(e.activityType, (actMap.get(e.activityType) || 0) + e.durationMins);

    const realGoal = goalsById.get(e.goalId);
    let key: string;
    let isPeakGoal = false;
    let title: string;
    let categoryLabel: string;
    let icon: string;

    if (realGoal) {
      key = `GOAL:${realGoal.id}`;
      isPeakGoal = true;
      title = realGoal.title;
      categoryLabel = realGoal.category || 'Đỉnh Núi';
      icon = inferIconForGoal(realGoal.title, realGoal.category);
    } else if (e.goalId.startsWith('CUSTOM::')) {
      key = e.goalId;
      title =
        e.title.replace(/^(?:🎯\s*Quỹ ngày:|⚡\s*Ngoài quỹ:)\s*/i, '').trim() ||
        'Mục tiêu cá nhân';
      categoryLabel = ACTIVITY_TYPE_META[e.activityType]?.shortLabel || 'Mục tiêu';
      icon = inferIconForGoal(title);
    } else {
      key = `SQ:${e.activityType}`;
      title =
        e.activityType === 'CHORE'
          ? 'Việc Vặt & Sinh Hoạt'
          : e.activityType === 'HEALTH_REST'
          ? 'Thể Chất & Phục Hồi'
          : e.activityType === 'STUDY'
          ? 'Học Tập Tự Do'
          : e.activityType === 'LEISURE'
          ? 'Giải Trí Có Kiểm Soát'
          : 'Công Việc Tập Trung Khác';
      categoryLabel = ACTIVITY_TYPE_META[e.activityType]?.shortLabel || 'Sinh hoạt';
      icon = ACTIVITY_TYPE_META[e.activityType]?.icon || '🧹';
    }

    const existing = groupMap.get(key);
    if (!existing) {
      groupMap.set(key, {
        key,
        goalId: e.goalId,
        isPeakGoal,
        title,
        categoryLabel,
        icon,
        totalMins: e.durationMins,
        sessionsCount: 1,
        daysSet: new Set([e.date]),
        lastActiveDate: e.date,
      });
    } else {
      existing.totalMins += e.durationMins;
      existing.sessionsCount++;
      existing.daysSet.add(e.date);
      if (e.date > existing.lastActiveDate) existing.lastActiveDate = e.date;
    }
  }

  const totalMins = entries.reduce((s, e) => s + e.durationMins, 0);

  const rankings: MountainTimeRankItem[] = Array.from(groupMap.values())
    .sort((a, b) => b.totalMins - a.totalMins)
    .map((g, idx) => ({
      key: g.key,
      goalId: g.goalId,
      isPeakGoal: g.isPeakGoal,
      title: g.title,
      categoryLabel: g.categoryLabel,
      icon: g.icon,
      color: g.isPeakGoal ? MOUNTAIN_PALETTE[idx % MOUNTAIN_PALETTE.length] : '#f0c878',
      totalMins: g.totalMins,
      sessionsCount: g.sessionsCount,
      activeDaysCount: g.daysSet.size,
      avgMinsPerActiveDay: g.daysSet.size > 0 ? Math.round(g.totalMins / g.daysSet.size) : 0,
      sharePct: totalMins > 0 ? Math.round((g.totalMins / totalMins) * 100) : 0,
      lastActiveDate: g.lastActiveDate,
    }));

  const activityBreakdown = Array.from(actMap.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([type, mins]) => ({
      type,
      label: ACTIVITY_TYPE_META[type]?.label || type,
      icon: ACTIVITY_TYPE_META[type]?.icon || '⚡',
      color: ACTIVITY_TYPE_META[type]?.color || '#4bf070',
      totalMins: mins,
      sharePct: totalMins > 0 ? Math.round((mins / totalMins) * 100) : 0,
    }));

  const allLogsByDate = new Map<string, number>();
  for (const log of db.focusSessionLogs || []) {
    if (log.activityType === 'WORK_SHIFT') continue;
    allLogsByDate.set(log.date, (allLogsByDate.get(log.date) || 0) + (log.durationMins || 0));
  }
  if (liveActiveSession && liveActiveSession.elapsedMins >= 1 && liveActiveSession.activityType !== 'WORK_SHIFT') {
    allLogsByDate.set(
      todayStr,
      (allLogsByDate.get(todayStr) || 0) + Math.floor(liveActiveSession.elapsedMins)
    );
  }

  const last7DaysTrend: MountainTimeAnalyticsReport['last7DaysTrend'] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dStr = shiftDateStr(todayStr, offset);
    const [, mo, da] = dStr.split('-');
    const mins = allLogsByDate.get(dStr) || 0;
    const plan = db.dailyMountainBudgets?.[dStr];
    const target = plan
      ? plan.allocations
          .filter((a) => !a.isBonusOffWindow)
          .reduce((s, a) => s + a.targetMins, 0)
      : 0;
    last7DaysTrend.push({
      date: dStr,
      label: offset === 0 ? 'Hôm nay' : `${da}/${mo}`,
      totalMins: mins,
      plannedTargetMins: target,
      hitTarget: target > 0 && mins >= target,
    });
  }

  let budgetDaysPlanned = 0;
  let budgetDaysHit = 0;
  for (const [dStr, plan] of Object.entries(db.dailyMountainBudgets || {})) {
    if (dStr < minDate || dStr > todayStr) continue;
    const target = plan.allocations
      .filter((a) => !a.isBonusOffWindow)
      .reduce((s, a) => s + a.targetMins, 0);
    if (target <= 0) continue;
    budgetDaysPlanned++;
    const prog = computeDailyBudgetProgress(db, dStr, plan, dStr === todayStr ? liveActiveSession : null);
    if (prog.allPassed50) budgetDaysHit++;
  }

  return {
    range,
    totalMins,
    totalSessions: entries.length,
    totalActiveDays: allDaysSet.size,
    mountainsCount: rankings.filter((r) => r.isPeakGoal).length,
    topMountain: rankings[0] || null,
    rankings,
    activityBreakdown,
    last7DaysTrend,
    budgetDaysPlanned,
    budgetDaysHit,
  };
}
