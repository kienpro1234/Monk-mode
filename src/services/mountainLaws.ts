import type {
  MonkDatabaseSchema,
  MountainLawConfig,
  PomoIdleReminderConfig,
  ViolationRecord,
  ViolationRootCause,
  ViolationSubLogItem,
  DailyStrikeTodoEntity,
  DailyMountainBudgetAllocation,
  DailyMountainBudgetPlan,
  RitualCheckItem,
  RitualGroupEntity,
  WorkShiftMode,
  OfflineGapReport,
  TodoActivityType,
} from '../types/models';

const LAW_SIDE_QUEST_GOAL_ID = '__SIDE_QUESTS__';

/** Ngưỡng phút tối thiểu để vượt mốc ≥50% của một nhiệm vụ (VD: 120p -> 60p, 60p -> 30p, 45p -> 23p) */
export function getMinPass50Mins(targetMins: number): number {
  const safe = Math.max(1, Math.round(targetMins || 0));
  return Math.max(1, Math.ceil(safe / 2));
}

export function getTodayDateStr(nowMs: number = Date.now()): string {
  const d = new Date(nowMs);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/* =============================================================================
   BỘ LUẬT NÚI — HỆ THỐNG TỰ ĐỘNG XÉT DUYỆT VI PHẠM
   - Mỗi khi qua ngày mới (hoặc kết thúc ca làm việc) hoặc khi mở app lần đầu,
     hệ thống sẽ xét duyệt TẤT CẢ các ngày chưa được xét kể từ lần trước.
   - Hỗ trợ Chế độ Ca Ngày (07:00 - 24:00) & Ca Đêm (19:00 - 19:00 hôm sau)
     giúp người đi làm ca đêm không bị tính vi phạm nhầm lúc nửa đêm.
   - Luật chỉ có hiệu lực sau khi người dùng đã đọc & ký cam kết (lawsAcceptedAt).
   ============================================================================= */

export type MountainLawId =
  | 'LAW_STRIKE'
  | 'LAW_RITUAL'
  | 'LAW_RITUAL_NEGLECT'
  | 'LAW_EMPTY_DAY'
  | 'LAW_JOURNAL';

export const DEFAULT_LAW_CONFIG: MountainLawConfig = {
  strikeLawEnabled: true,
  ritualLawEnabled: true,
  emptyDayLawEnabled: true,
  journalLawEnabled: true, // Chế độ nhắc nhở Tự Vấn mỗi ngày (KHÔNG tính vi phạm)
  ritualPassThresholdPct: 70,
  ritualNeglectLawEnabled: true,
  ritualMaxConsecutiveMisses: 3,
  workShiftMode: 'DAY',
  dayShiftStartTime: '08:00',
  nightShiftStartTime: '19:00',
  nightShiftStartHour: 19,
  maxDailyTaskModifications: 3,
  maxMonthlyRestDays: 2,
  maxMonthlySurvivalDays: 4,
};

export interface MountainLawDefinition {
  id: MountainLawId;
  number: number;
  configKey: keyof MountainLawConfig;
  isCore: boolean;
  title: string;
  shortTitle: string;
  rule: string;
  penalty: string;
  notes: string[];
}

export const MOUNTAIN_LAWS: MountainLawDefinition[] = [
  {
    id: 'LAW_STRIKE',
    number: 1,
    configKey: 'strikeLawEnabled',
    isCore: true,
    title: 'Luật Hoàn Thành Quỹ & Công Phá — Mỗi nhiệm vụ phải đạt ≥ 50% thời lượng',
    shortTitle: 'Nhiệm vụ ≥50%',
    rule:
      'MỌI nhiệm vụ đã đặt ra trong ngày (toàn bộ mục trong Quỹ Thời Gian Leo Núi & Todo Công Phá) đều phải hoàn thành tối thiểu 50% thời lượng (VD: đặt 2 giờ phải làm đủ ≥ 1 giờ).',
    penalty:
      'Chỉ cần BẤT KỲ 1 nhiệm vụ nào dưới 50% (kể cả đã xong 3/5 mục mà mục 4 hoặc 5 chưa đạt 50%) đều tính gộp thành 1 lần vi phạm vào cuối ngày.',
    notes: [
      'Áp dụng công bằng cho tất cả các nhiệm vụ đặt ra trong ngày (kể cả các Ngọn Núi, hoạt động tự chọn và Việc vặt).',
      'Mục tiêu tối thiểu là vượt ngưỡng 50% để giữ kỷ luật, nhưng hệ thống vẫn ghi lại chính xác từng phút bỏ dở / lãng phí vào báo cáo lịch sử để nhắc nhở bạn tiến tới 100%.',
      'Không được đặt tổng thời gian nhiệm vụ vượt quá quỹ thời gian thực còn lại trước giờ đi ngủ.',
    ],
  },
  {
    id: 'LAW_RITUAL',
    number: 2,
    configKey: 'ritualLawEnabled',
    isCore: true,
    title: 'Luật Nghi Thức — Duy trì tối thiểu 70% thói quen cốt lõi (Quy tắc Khoa Học >69%)',
    shortTitle: 'Nghi Thức (≥70%)',
    rule: 'Hoàn thành tối thiểu ngưỡng chuẩn (mặc định ≥ 70%, tức trên 69%) tổng số bước Nghi Thức được lên lịch trong ngày.',
    penalty: 'Tỷ lệ hoàn thành Nghi Thức cuối ngày dưới ngưỡng tối thiểu = 1 lần vi phạm.',
    notes: [
      'Cơ sở khoa học (UCL Habit Study & Quy tắc 70%): Duy trì ≥70% mỗi ngày giúp hình thành thói quen bền vững dài hạn và loại bỏ tâm lý "sai 1 bước là bỏ cả ngày".',
      'Luật 2B (Chống né tránh từng checkbox): Mỗi khi chốt ngày, hệ thống ghi nhớ từng checkbox chưa làm. Nếu bỏ sót lặp lại 1 bước quá mốc (mặc định 3 lần liên tiếp), sẽ tính vi phạm dù tổng % vẫn ≥70% — và trước khi chạm mốc sẽ cảnh báo đỏ "1 lần nữa không làm, thì sẽ tính là vi phạm!".',
      'Thói quen mới thêm chỉ bị xét kể từ ngày nó được tạo ra; bạn có thể tùy chỉnh ngưỡng % tổng (70%–100%) và mốc vi phạm từng bước.',
    ],
  },
  {
    id: 'LAW_EMPTY_DAY',
    number: 3,
    configKey: 'emptyDayLawEnabled',
    isCore: true,
    title: 'Luật Không Ngày Trống — Không để một ngày trôi qua vô ích',
    shortTitle: 'Không ngày trống',
    rule:
      'Khi đang có ít nhất 1 ngọn núi chưa chinh phục, mỗi ngày phải có ít nhất 1 Todo Công Phá (ở bất kỳ ngọn núi nào).',
    penalty: 'Một ngày không có bất kỳ Todo Công Phá nào = 1 lần vi phạm.',
    notes: [
      'Luật này chặn kẽ hở "không tạo Todo thì không bao giờ bị phạt".',
      'Kết hợp với Luật 1: mỗi ngày ít nhất phải có 1 việc được hoàn thành cho mục tiêu của bạn.',
    ],
  },
  {
    id: 'LAW_JOURNAL',
    number: 4,
    configKey: 'journalLawEnabled',
    isCore: false,
    title: 'Nhắc Nhở Tự Vấn — Soi chiếu cuối ngày (Không tính vi phạm)',
    shortTitle: 'Nhắc Tự Vấn',
    rule: 'Khuyến khích viết 1 bài Tự Vấn mỗi ngày để tổng kết kỷ luật, bài học và trạng thái tâm trí cuối ngày.',
    penalty: 'KHÔNG tính vi phạm & KHÔNG trừ chuỗi Streak — chỉ hiển thị nhắc nhở thân thiện và lưu dấu Đã / Chưa viết Tự Vấn vào lịch sử.',
    notes: [
      'Không viết Tự Vấn sẽ KHÔNG còn bị phạt vi phạm hay mất Streak.',
      'Hệ thống sẽ hiển thị lời nhắc "Hôm nay bạn chưa viết Tự Vấn" và đánh dấu trực quan từng ngày Đã/Chưa viết Tự Vấn trên Bản Đồ Nhiệt & Lịch Sử Quỹ Thời Gian.',
    ],
  },
];

export const VIOLATION_TYPE_LABELS: Record<ViolationRecord['type'], string> = {
  DAILY_COMBINED: 'Vi phạm trong ngày (Nhiều lỗi gộp)',
  UNFINISHED_STRIKE: 'Luật 1 — Nhiệm vụ Công Phá dưới 50%',
  UNFINISHED_BUDGET: 'Luật 1 — Nhiệm vụ Quỹ Thời Gian dưới 50%',
  MISSED_RITUAL: 'Luật 2 — Bỏ sót Nghi Thức',
  REPEATED_RITUAL_SKIP: 'Luật 2B — Bỏ sót lặp lại 1 Nghi Thức',
  EMPTY_DAY: 'Luật 3 — Ngày trống',
  MISSED_JOURNAL: 'Nhắc nhở Tự Vấn (Lịch sử cũ)',
  POW_POMODORO_ABANDONED: 'Bỏ dở Pomodoro',
  MANUAL_SIMULATION: 'Tự khai báo',
};

export const VIOLATION_TYPE_SHORT_LABELS: Record<ViolationRecord['type'], string> = {
  DAILY_COMBINED: 'Nhiều lỗi gộp',
  UNFINISHED_STRIKE: 'Công Phá <50%',
  UNFINISHED_BUDGET: 'Quỹ ngày <50%',
  MISSED_RITUAL: 'Nghi Thức',
  REPEATED_RITUAL_SKIP: 'Bỏ sót Nghi Thức lặp lại',
  EMPTY_DAY: 'Ngày trống',
  MISSED_JOURNAL: 'Tự Vấn',
  POW_POMODORO_ABANDONED: 'Pomodoro',
  MANUAL_SIMULATION: 'Tự khai báo',
};

function inferLawIdFromViolationType(
  type: ViolationRecord['type']
): ViolationSubLogItem['lawId'] {
  switch (type) {
    case 'UNFINISHED_STRIKE':
    case 'UNFINISHED_BUDGET':
      return 'LAW_STRIKE';
    case 'MISSED_RITUAL':
      return 'LAW_RITUAL';
    case 'REPEATED_RITUAL_SKIP':
      return 'LAW_RITUAL_NEGLECT';
    case 'EMPTY_DAY':
      return 'LAW_EMPTY_DAY';
    case 'MISSED_JOURNAL':
      return 'LAW_JOURNAL';
    default:
      return 'OTHER';
  }
}

export function getViolationSubLogs(v: ViolationRecord): ViolationSubLogItem[] {
  if (Array.isArray(v.subLogs) && v.subLogs.length > 0) {
    return v.subLogs;
  }
  return [
    {
      id: `sub-${v.id}`,
      lawId: inferLawIdFromViolationType(v.type),
      type: v.type,
      goalId: v.goalId,
      goalTitle: v.goalTitle,
      reason: v.reason,
      details: Array.isArray(v.details) ? v.details : [],
      timestamp: v.timestamp,
    },
  ];
}

function summarizeSubLogsReason(dateStr: string, subLogs: ViolationSubLogItem[]): string {
  if (subLogs.length === 1) {
    return subLogs[0].reason;
  }
  const uniqueShortNames: string[] = [];
  for (const s of subLogs) {
    const label = VIOLATION_TYPE_SHORT_LABELS[s.type] || 'Luật Núi';
    if (!uniqueShortNames.includes(label)) {
      uniqueShortNames.push(label);
    }
  }
  return `Ngày ${dateStr} mắc ${subLogs.length} lỗi (${uniqueShortNames.join(', ')}) — Gộp tính 1 lần vi phạm.`;
}

/**
 * Gộp toàn bộ các lỗi (findings) phát hiện trong cùng 1 ngày thành ĐÚNG 1 bản ghi ViolationRecord duy nhất,
 * kèm danh sách subLogs chi tiết để người dùng bấm xem đầy đủ mọi lỗi đã mắc trong lần vi phạm đó.
 */
export function buildConsolidatedDayViolation(params: {
  sessionId: string;
  dateStr: string;
  timestamp: number;
  findings: LawFinding[];
  previousStreak: number;
  newTargetEndTime: number;
  wasOfflineBeforeCutoff?: boolean;
  lastActiveAt?: number;
  dayEnd?: number;
  effectiveNow?: number;
}): ViolationRecord {
  const {
    sessionId,
    dateStr,
    timestamp,
    findings,
    previousStreak,
    newTargetEndTime,
    wasOfflineBeforeCutoff = false,
    lastActiveAt = 0,
    dayEnd = timestamp,
    effectiveNow = timestamp,
  } = params;

  const offlineLine =
    wasOfflineBeforeCutoff && lastActiveAt > 0
      ? `🔌 Máy/app ngừng hoạt động lúc ${formatViDateTime(lastActiveAt)} (trước giờ chốt ${formatViDateTime(dayEnd)}), hệ thống tự chốt bù lúc ${formatViDateTime(effectiveNow)}.`
      : null;

  const subLogs: ViolationSubLogItem[] = findings.map((f, idx) => ({
    id: `sub-${dateStr}-${f.lawId}-${f.goalId || idx}`,
    lawId: f.lawId,
    type: f.type,
    goalId: f.goalId,
    goalTitle: f.goalTitle,
    reason: f.reason,
    details: Array.isArray(f.details) ? [...f.details] : [],
    timestamp,
  }));

  const affectedGoalIds: string[] = [];
  const affectedGoalTitles: string[] = [];
  const mergedDetails: string[] = [];
  const seenDetails = new Set<string>();

  for (const sub of subLogs) {
    if (sub.goalId && !affectedGoalIds.includes(sub.goalId)) {
      affectedGoalIds.push(sub.goalId);
    }
    if (sub.goalTitle && !affectedGoalTitles.includes(sub.goalTitle)) {
      affectedGoalTitles.push(sub.goalTitle);
    }
    for (const det of sub.details || []) {
      if (!seenDetails.has(det)) {
        seenDetails.add(det);
        mergedDetails.push(det);
      }
    }
  }
  if (offlineLine && !seenDetails.has(offlineLine)) {
    mergedDetails.push(offlineLine);
  }

  const single = subLogs.length === 1;
  return {
    id: `vio-day-${dateStr}`,
    sessionId,
    goalId: single
      ? subLogs[0].goalId
      : affectedGoalIds.length === 1
      ? affectedGoalIds[0]
      : undefined,
    goalTitle: single
      ? subLogs[0].goalTitle
      : affectedGoalTitles.length > 0
      ? affectedGoalTitles.join(', ')
      : undefined,
    affectedGoalIds: affectedGoalIds.length > 0 ? affectedGoalIds : undefined,
    timestamp,
    date: dateStr,
    type: single ? subLogs[0].type : 'DAILY_COMBINED',
    reason: summarizeSubLogsReason(dateStr, subLogs),
    previousStreak,
    newTargetEndTime,
    autoDetected: true,
    details: mergedDetails,
    subLogs,
    errorCount: subLogs.length,
  };
}

/**
 * Chuẩn hóa & gộp lịch sử vi phạm theo đúng nguyên tắc 1 ngày vi phạm = 1 lần vi phạm duy nhất.
 * - Tự động gom nhiều bản ghi cũ cùng 1 ngày thành 1 bản ghi tổng hợp với đầy đủ subLogs.
 * - Bảo toàn nguyên vẹn previousStreak lớn nhất, nhãn rootCause / postMortemNote, và toàn bộ chi tiết lỗi.
 */
export function consolidateViolationsByDate(violations: ViolationRecord[]): ViolationRecord[] {
  if (!Array.isArray(violations) || violations.length === 0) return [];

  const buckets = new Map<string, ViolationRecord[]>();
  for (const v of violations) {
    if (!v || !v.date) continue;
    const list = buckets.get(v.date) || [];
    list.push(v);
    buckets.set(v.date, list);
  }

  const result: ViolationRecord[] = [];
  for (const [dateStr, group] of buckets) {
    const mergedSubLogs: ViolationSubLogItem[] = [];
    const seenSubKeys = new Set<string>();
    const affectedGoalIds: string[] = [];
    const affectedGoalTitles: string[] = [];
    const mergedDetails: string[] = [];
    const seenDetails = new Set<string>();

    let maxPrevStreak = 0;
    let latestTs = 0;
    let pickedRootCause: ViolationRootCause | undefined;
    let pickedPostMortem: string | undefined;
    let sessionId = group[0].sessionId;
    let newTargetEndTime = group[0].newTargetEndTime;
    let autoDetected = false;

    for (const rec of group) {
      if ((rec.previousStreak || 0) > maxPrevStreak) {
        maxPrevStreak = rec.previousStreak || 0;
      }
      if ((rec.timestamp || 0) > latestTs) {
        latestTs = rec.timestamp || 0;
        sessionId = rec.sessionId || sessionId;
        newTargetEndTime = rec.newTargetEndTime || newTargetEndTime;
      }
      if (rec.autoDetected) autoDetected = true;
      if (!pickedRootCause && rec.rootCause) pickedRootCause = rec.rootCause;
      if (!pickedPostMortem && rec.postMortemNote) pickedPostMortem = rec.postMortemNote;

      const subs = getViolationSubLogs(rec);
      for (const s of subs) {
        const key = `${s.type}|${s.goalId || ''}|${s.reason}`;
        if (!seenSubKeys.has(key)) {
          seenSubKeys.add(key);
          mergedSubLogs.push({
            id: s.id || `sub-${dateStr}-${mergedSubLogs.length + 1}`,
            lawId: s.lawId || inferLawIdFromViolationType(s.type),
            type: s.type,
            goalId: s.goalId,
            goalTitle: s.goalTitle,
            reason: s.reason,
            details: Array.isArray(s.details) ? [...s.details] : [],
            timestamp: s.timestamp || rec.timestamp,
          });
        }
      }

      for (const gid of rec.affectedGoalIds || []) {
        if (gid && !affectedGoalIds.includes(gid)) affectedGoalIds.push(gid);
      }
      if (rec.goalId && !affectedGoalIds.includes(rec.goalId)) {
        affectedGoalIds.push(rec.goalId);
      }
      for (const d of rec.details || []) {
        if (!seenDetails.has(d)) {
          seenDetails.add(d);
          mergedDetails.push(d);
        }
      }
    }

    for (const s of mergedSubLogs) {
      if (s.goalId && !affectedGoalIds.includes(s.goalId)) {
        affectedGoalIds.push(s.goalId);
      }
      if (s.goalTitle && !affectedGoalTitles.includes(s.goalTitle)) {
        affectedGoalTitles.push(s.goalTitle);
      }
      for (const d of s.details || []) {
        if (!seenDetails.has(d)) {
          seenDetails.add(d);
          mergedDetails.push(d);
        }
      }
    }

    const single = mergedSubLogs.length === 1;
    result.push({
      id: `vio-day-${dateStr}`,
      sessionId,
      goalId: single
        ? mergedSubLogs[0].goalId
        : affectedGoalIds.length === 1
        ? affectedGoalIds[0]
        : undefined,
      goalTitle: single
        ? mergedSubLogs[0].goalTitle
        : affectedGoalTitles.length > 0
        ? affectedGoalTitles.join(', ')
        : undefined,
      affectedGoalIds: affectedGoalIds.length > 0 ? affectedGoalIds : undefined,
      timestamp: latestTs || Date.now(),
      date: dateStr,
      type: single ? mergedSubLogs[0].type : 'DAILY_COMBINED',
      reason: summarizeSubLogsReason(dateStr, mergedSubLogs),
      previousStreak: maxPrevStreak,
      newTargetEndTime,
      autoDetected,
      details: mergedDetails,
      subLogs: mergedSubLogs,
      errorCount: mergedSubLogs.length,
      rootCause: pickedRootCause,
      postMortemNote: pickedPostMortem,
    });
  }

  return result.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return (b.timestamp || 0) - (a.timestamp || 0);
  });
}

/**
 * Tính chuỗi ngày kỷ luật (Streak) dài nhất từng đạt trong lịch sử:
 * Kết hợp giá trị longestStreak đã lưu, chuỗi currentStreak hiện tại,
 * và toàn bộ mốc previousStreak từng ghi nhận trong lịch sử vi phạm.
 */
export function computeHistoricalLongestStreak(db: MonkDatabaseSchema): number {
  let best = Math.max(0, Math.floor(db?.session?.longestStreak || 0), Math.floor(db?.session?.currentStreak || 0));
  for (const v of db?.violations || []) {
    const prev = Math.floor(v?.previousStreak || 0);
    if (prev > best) best = prev;
  }
  return best;
}

export function normalizeDatabaseViolations(db: MonkDatabaseSchema): {
  db: MonkDatabaseSchema;
  changed: boolean;
} {
  const raw = Array.isArray(db.violations) ? db.violations : [];
  const consolidated = consolidateViolationsByDate(raw);
  const computedLongestStreak = Math.max(
    computeHistoricalLongestStreak(db),
    ...consolidated.map((v) => Math.floor(v.previousStreak || 0))
  );
  const needsStreakBackfill = (db.session?.longestStreak ?? -1) !== computedLongestStreak;
  const needsUpdate =
    needsStreakBackfill ||
    consolidated.length !== raw.length ||
    (db.session?.violationCount ?? 0) !== consolidated.length ||
    raw.some(
      (v, i) =>
        !Array.isArray(v.subLogs) ||
        v.subLogs.length === 0 ||
        v.errorCount !== consolidated[i]?.errorCount ||
        v.id !== consolidated[i]?.id
    );

  if (!needsUpdate) {
    return { db, changed: false };
  }

  return {
    db: {
      ...db,
      violations: consolidated,
      session: {
        ...db.session,
        violationCount: consolidated.length,
        longestStreak: computedLongestStreak,
      },
    },
    changed: true,
  };
}

export const VIOLATION_ROOT_CAUSE_META: Record<
  ViolationRootCause,
  { label: string; shortLabel: string; icon: string; advice: string }
> = {
  OVERTIME_EXHAUSTION: {
    label: 'Tăng ca / Công việc kiệt sức',
    shortLabel: 'Tăng ca kiệt sức',
    icon: '💼',
    advice: 'Lần tới gặp ngày tăng ca nặng, bật ngay "🛡️ Ngày Sinh Tồn (15p + 50% nghi thức)" trước giờ chốt để giữ chuỗi.',
  },
  SLEEP_DEPRIVATION: {
    label: 'Thiếu ngủ / Lệch nhịp sinh học ca',
    shortLabel: 'Thiếu ngủ',
    icon: '😴',
    advice: 'Kiểm tra tab Giờ Vàng Sinh Học: giữ tối thiểu ≥7h ngủ và giảm tải Todo vào ngày thiếu ngủ.',
  },
  PHONE_SOCIAL_SCROLL: {
    label: 'Sa đà điện thoại / MXH / YouTube',
    shortLabel: 'Sa đà điện thoại',
    icon: '📱',
    advice: 'Khi vào bàn học hãy bấm "▶ Chạy Chuỗi Nghi Thức" và mở ngay Todo đầu tiên với Pomodoro 15p để vượt qua ma sát.',
  },
  OVERAMBITIOUS_PLAN: {
    label: 'Đặt quá nhiều Todo / Quá tham trong ngày',
    shortLabel: 'Quá tham mục tiêu',
    icon: '🎯',
    advice: 'Giới hạn tối đa 1–2 Đỉnh Núi mỗi ngày và chọn đúng 1 MIT bắt buộc xong trước.',
  },
  UNEXPECTED_EMERGENCY: {
    label: 'Việc gia đình / Sự cố bất khả kháng',
    shortLabel: 'Sự cố đột xuất',
    icon: '⚡',
    advice: 'Ưu tiên dùng Thẻ Ngày Nghỉ Có Phép hoặc Thẻ Ngày Sinh Tồn sớm ngay khi sự cố phát sinh.',
  },
  OTHER: {
    label: 'Nguyên nhân khác / Chưa phân loại',
    shortLabel: 'Khác',
    icon: '📝',
    advice: 'Ghi thêm 1 dòng tự vấn ngắn để tháng sau dễ nhận diện quy luật lặp lại.',
  },
};

export function getLawConfig(db: MonkDatabaseSchema): MountainLawConfig {
  return { ...DEFAULT_LAW_CONFIG, ...(db.session.lawConfig || {}) };
}

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function parseDateStr(dateStr: string): [number, number, number] {
  const [y, m, d] = dateStr.split('-').map(Number);
  return [y, m, d];
}

/** Dịch chuyển chuỗi ngày YYYY-MM-DD đi deltaDays ngày (theo giờ địa phương). */
export function shiftDateStr(dateStr: string, deltaDays: number): string {
  const [y, m, d] = parseDateStr(dateStr);
  return getTodayDateStr(new Date(y, m - 1, d + deltaDays, 12).getTime());
}

export function parseShiftStartHM(
  nightStart: string | number = 19,
  fallbackHour: number = 19
): { hour: number; minute: number; label: string } {
  if (typeof nightStart === 'number' && Number.isFinite(nightStart)) {
    const h = Math.max(0, Math.min(23, Math.floor(nightStart)));
    return { hour: h, minute: 0, label: `${String(h).padStart(2, '0')}:00` };
  }
  if (typeof nightStart === 'string' && /^\d{1,2}:\d{2}$/.test(nightStart.trim())) {
    const [hRaw, mRaw] = nightStart.trim().split(':').map(Number);
    if (Number.isFinite(hRaw) && Number.isFinite(mRaw)) {
      const h = Math.max(0, Math.min(23, hRaw));
      const m = Math.max(0, Math.min(59, mRaw));
      return {
        hour: h,
        minute: m,
        label: `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`,
      };
    }
  }
  const h = Math.max(0, Math.min(23, Math.floor(fallbackHour)));
  return { hour: h, minute: 0, label: `${String(h).padStart(2, '0')}:00` };
}

export function getEffectiveNightStartTime(config: MountainLawConfig): string {
  if (config.nightShiftStartTime && /^\d{1,2}:\d{2}$/.test(config.nightShiftStartTime.trim())) {
    return parseShiftStartHM(config.nightShiftStartTime, config.nightShiftStartHour ?? 19).label;
  }
  return parseShiftStartHM(config.nightShiftStartHour ?? 19).label;
}

export function getEffectiveDayStartTime(config: MountainLawConfig): string {
  if (config.dayShiftStartTime && /^\d{1,2}:\d{2}$/.test(config.dayShiftStartTime.trim())) {
    return parseShiftStartHM(config.dayShiftStartTime, 8).label;
  }
  return '08:00';
}

/**
 * Lấy chuỗi ngày YYYY-MM-DD theo ca làm việc hiện tại:
 * - Ca Ngày ('DAY'): Ngày theo lịch bình thường (hết ngày lúc 23:59:59).
 * - Ca Đêm ('NIGHT'): Ca bắt đầu từ giờ vào làm Ca Đêm (linh hoạt 19:00, 20:00...) hôm nay
 *   đến trước giờ vào làm hôm sau.
 */
export function getShiftDateStr(
  timestampMs: number = Date.now(),
  shiftMode: WorkShiftMode = 'DAY',
  nightStart: string | number = 19
): string {
  if (shiftMode !== 'NIGHT') {
    return getTodayDateStr(timestampMs);
  }
  const { hour, minute } = parseShiftStartHM(nightStart, 19);
  const offsetMs = (hour * 60 + minute) * 60 * 1000;
  return getTodayDateStr(timestampMs - offsetMs);
}

/**
 * Mốc thời gian kết thúc ca làm việc của ngày dateStr (ms epoch):
 * - Ca Ngày: 23:59:59.999 của ngày dateStr.
 * - Ca Đêm: ngay trước giờ vào ca hôm sau (kéo dài tròn 24 tiếng kể từ giờ vào ca dateStr).
 */
export function getShiftEndOfDayMs(
  dateStr: string,
  shiftMode: WorkShiftMode = 'DAY',
  nightStart: string | number = 19
): number {
  const [y, m, d] = parseDateStr(dateStr);
  if (shiftMode !== 'NIGHT') {
    return new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
  }
  const { hour, minute } = parseShiftStartHM(nightStart, 19);
  return new Date(y, m - 1, d + 1, hour, minute, 0, 0).getTime() - 1;
}

export function endOfDayMs(
  dateStr: string,
  shiftMode: WorkShiftMode = 'DAY',
  nightStart: string | number = 19
): number {
  return getShiftEndOfDayMs(dateStr, shiftMode, nightStart);
}

export function getDayOfWeek(dateStr: string): number {
  const [y, m, d] = parseDateStr(dateStr);
  return new Date(y, m - 1, d, 12).getDay();
}

export function isRitualScheduledForDate(
  item: Pick<RitualCheckItem, 'daysOfWeek'>,
  dateStr: string
): boolean {
  if (!item.daysOfWeek || item.daysOfWeek.length === 0) return true;
  return item.daysOfWeek.includes(getDayOfWeek(dateStr));
}

export function isRitualSkippedForDate(
  item: Pick<RitualCheckItem, 'skippedDates'>,
  dateStr: string
): boolean {
  return Boolean(item.skippedDates?.[dateStr]);
}

/**
 * Xác định một bước Nghi Thức có NẰM TRONG DANH SÁCH CẦN CHECK CỦA NGÀY dateStr hay không:
 * 1. Nếu không nằm trong lịch lặp theo Thứ (daysOfWeek) -> false.
 * 2. Nếu người dùng đã đánh dấu "Không phát sinh hôm nay (N/A)" (skippedDates[dateStr]) -> false.
 * 3. Nếu là Nghi Thức Theo Tình Huống (isConditional = true, VD: "Rửa bát sau khi ăn") ->
 *    chỉ tính vào danh sách cần check khi hôm đó có phát sinh (đã kích hoạt activatedDates[dateStr]
 *    hoặc đã tích hoàn thành completedDates[dateStr]).
 */
export function isRitualApplicableForDate(
  item: Pick<
    RitualCheckItem,
    'daysOfWeek' | 'skippedDates' | 'isConditional' | 'activatedDates' | 'completedDates'
  >,
  dateStr: string
): boolean {
  if (!isRitualScheduledForDate(item, dateStr)) return false;
  if (isRitualSkippedForDate(item, dateStr)) return false;
  if (item.isConditional) {
    return Boolean(item.activatedDates?.[dateStr] || item.completedDates?.[dateStr]);
  }
  return true;
}

export function isRestDay(
  db: MonkDatabaseSchema,
  dateStr: string,
  config: MountainLawConfig = getLawConfig(db)
): boolean {
  const restDays = db.session?.restDays || [];
  const rec = restDays.find((r) => r.date === dateStr);
  if (!rec) return false;
  const dayEnd = getShiftEndOfDayMs(
    dateStr,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );
  return !rec.registeredAt || rec.registeredAt <= dayEnd;
}

export function isSurvivalDay(
  db: MonkDatabaseSchema,
  dateStr: string,
  config: MountainLawConfig = getLawConfig(db)
): boolean {
  if (isRestDay(db, dateStr, config)) return false;
  const survivalDays = db.session?.survivalDays || [];
  const rec = survivalDays.find((r) => r.date === dateStr);
  if (!rec) return false;
  const nightStart = getEffectiveNightStartTime(config);
  const monthPrefix = dateStr.slice(0, 7);
  const maxCap = Math.max(0, config.maxMonthlySurvivalDays ?? 4);
  if (maxCap === 0) return false;

  const validInMonth = survivalDays
    .filter((r) => {
      if (!r.date.startsWith(monthPrefix)) return false;
      const dEnd = getShiftEndOfDayMs(r.date, config.workShiftMode, nightStart);
      return !r.activatedAt || r.activatedAt <= dEnd;
    })
    .sort((a, b) => a.date.localeCompare(b.date) || (a.activatedAt || 0) - (b.activatedAt || 0))
    .slice(0, maxCap);

  return validInMonth.some((r) => r.date === dateStr);
}

export interface LawFindingRitualGroupMissing {
  groupId: string;
  groupTitle: string;
  totalInGroup: number;
  completedInGroup: number;
  missingItems: Array<{ itemId: string; title: string }>;
}

export interface LawFindingRitualProgress {
  completedCount: number;
  totalCount: number;
  requiredCount: number;
  needMoreCount: number;
  completedPct: number;
  thresholdPct: number;
  groupedMissing: LawFindingRitualGroupMissing[];
}

export interface LawFindingNeglectItem {
  itemId: string;
  groupId: string;
  groupTitle: string;
  title: string;
  missedInCurrentCycle: number;
  consecutiveMissedDays: number;
  violationThreshold: number;
  missesIfSkippedToday: number;
}

export type RitualNeglectLevel =
  | 'WILL_VIOLATE_TODAY'
  | 'RESCUED_TODAY'
  | 'WARNING'
  | 'CHRONIC_WEAK'
  | 'HEALTHY'
  | 'NONE';

export interface RitualItemNeglectStatus {
  itemId: string;
  groupId: string;
  groupTitle: string;
  title: string;
  violationThreshold: number;
  missedInCurrentCycle: number;
  consecutiveMissedDays: number;
  missedInLast14d: number;
  completedInLast14d: number;
  scheduledInLast14d: number;
  completionRate14d: number | null;
  currentDoneStreak: number;
  scheduledToday: boolean;
  applicableToday: boolean;
  isConditional: boolean;
  activatedToday: boolean;
  skippedToday: boolean;
  skippedInLast14d: number;
  completedToday: boolean;
  level: RitualNeglectLevel;
  remainingBeforeViolation: number | null;
  warningBannerText: string | null;
  recent7Days: Array<{
    date: string;
    state: 'DONE' | 'MISSED' | 'NA' | 'REST_OR_OFF' | 'PENDING_TODAY';
  }>;
  coachingHint: string | null;
  pastNeglectViolations: number;
}

export interface RitualNeglectSummary {
  enabled: boolean;
  defaultThreshold: number;
  byItemId: Record<string, RitualItemNeglectStatus>;
  willViolateTodayItems: RitualItemNeglectStatus[];
  warningItems: RitualItemNeglectStatus[];
  chronicWeakItems: RitualItemNeglectStatus[];
  rescuedTodayItems: RitualItemNeglectStatus[];
}

export interface LawFindingBudgetItem {
  allocationId: string;
  goalId: string;
  title: string;
  icon: string;
  targetMins: number;
  doneMins: number;
  minPassMins: number;
  deficitTo50Mins: number;
  missedMins: number;
  pct: number;
}

export interface LawFinding {
  lawId: MountainLawId;
  type: ViolationRecord['type'];
  goalId?: string;
  goalTitle?: string;
  reason: string;
  details: string[];
  strikeIdsToMark: string[];
  ritualProgress?: LawFindingRitualProgress;
  neglectAtRiskItems?: LawFindingNeglectItem[];
  emptyDayGoals?: Array<{ id: string; title: string; category?: string; progressPct: number }>;
  budgetViolations?: LawFindingBudgetItem[];
  unfinishedStrikes?: Array<{
    id: string;
    title: string;
    goalId: string;
    goalTitle: string;
    completedPomo: number;
    requiredPomo: number;
  }>;
}

export function getEffectiveRitualMissLimit(
  item: Pick<RitualCheckItem, 'maxConsecutiveMissesOverride' | 'isCritical'>,
  config: MountainLawConfig
): number {
  if (typeof item.maxConsecutiveMissesOverride === 'number' && Number.isFinite(item.maxConsecutiveMissesOverride)) {
    const ov = Math.round(item.maxConsecutiveMissesOverride);
    if (ov <= 0) return 0; // Miễn phạt riêng cho checkbox này
    return Math.max(2, Math.min(14, ov));
  }
  if (item.isCritical) return 2;
  const globalLimit = Math.round(config.ritualMaxConsecutiveMisses ?? 3);
  return Math.max(2, Math.min(14, globalLimit));
}

export function countRitualMissesBeforeDate(
  item: Pick<
    RitualCheckItem,
    'completedDates' | 'missedDates' | 'skippedDates' | 'lastNeglectViolationDate'
  >,
  dateStr: string
): { consecutiveMissedDays: number; missedInCurrentCycle: number } {
  const completed = item.completedDates || {};
  const missed = item.missedDates || {};
  const skipped = item.skippedDates || {};
  const allDatesSet = new Set<string>();
  for (const d of Object.keys(completed)) {
    if (d < dateStr) allDatesSet.add(d);
  }
  for (const d of Object.keys(missed)) {
    if (d < dateStr && !skipped[d]) allDatesSet.add(d);
  }
  if (allDatesSet.size === 0) {
    return { consecutiveMissedDays: 0, missedInCurrentCycle: 0 };
  }

  const sortedDesc = Array.from(allDatesSet).sort((a, b) => b.localeCompare(a));
  let consecutiveMissedDays = 0;
  let missedInCurrentCycle = 0;
  const lastVio = item.lastNeglectViolationDate || '';

  for (const d of sortedDesc) {
    // Nếu ngày d có completedDates -> hoàn thành sẽ cắt đứt chuỗi bỏ sót ngay lập tức
    if (completed[d]) break;
    if (skipped[d]) continue;
    if (missed[d]) {
      consecutiveMissedDays += 1;
      if (!lastVio || d > lastVio) {
        missedInCurrentCycle += 1;
      }
    }
  }

  return { consecutiveMissedDays, missedInCurrentCycle };
}

export function computeRitualItemNeglectStatus(
  db: MonkDatabaseSchema,
  group: Pick<RitualGroupEntity, 'id' | 'title'>,
  item: RitualCheckItem,
  todayStr: string,
  config: MountainLawConfig = getLawConfig(db)
): RitualItemNeglectStatus {
  const neglectEnabled =
    Boolean(config.ritualLawEnabled) && config.ritualNeglectLawEnabled !== false;
  const violationThreshold = getEffectiveRitualMissLimit(item, config);
  const scheduledToday = isRitualScheduledForDate(item, todayStr);
  const isConditional = Boolean(item.isConditional);
  const skippedToday = isRitualSkippedForDate(item, todayStr);
  const activatedToday = Boolean(item.activatedDates?.[todayStr]);
  const completedToday = Boolean(item.completedDates?.[todayStr]);
  const applicableToday = isRitualApplicableForDate(item, todayStr);
  const { consecutiveMissedDays: priorConsecutiveMissed, missedInCurrentCycle: priorCycleMisses } =
    countRitualMissesBeforeDate(item, todayStr);
  const todayClosedAsMissed =
    applicableToday && !completedToday && Boolean(item.missedDates?.[todayStr]);
  const violatedToday =
    applicableToday && !completedToday && item.lastNeglectViolationDate === todayStr;
  const consecutiveMissedDays = priorConsecutiveMissed + (todayClosedAsMissed ? 1 : 0);
  const missedInCurrentCycle = violatedToday
    ? 0
    : priorCycleMisses +
      (todayClosedAsMissed && (!item.lastNeglectViolationDate || todayStr > item.lastNeglectViolationDate)
        ? 1
        : 0);

  const nightStart = getEffectiveNightStartTime(config);
  const sessionStartStr = db.session?.startTime
    ? getShiftDateStr(db.session.startTime, config.workShiftMode, nightStart)
    : shiftDateStr(todayStr, -14);
  const itemCreatedStr = item.createdAt
    ? getShiftDateStr(item.createdAt, config.workShiftMode, nightStart)
    : sessionStartStr;
  const lastEvalStr = db.session?.lastEvaluatedDate || '';

  // Phân tích 14 ngày gần nhất (từ today - 13 đến today) + 7 ngày gần nhất cho mini dot strip
  let missedInLast14d = 0;
  let completedInLast14d = 0;
  let scheduledInLast14d = 0;
  let skippedInLast14d = 0;
  let weekdayMisses = 0;
  let weekendMisses = 0;
  const recent7Days: RitualItemNeglectStatus['recent7Days'] = [];

  for (let offset = 13; offset >= 0; offset--) {
    const d = shiftDateStr(todayStr, -offset);
    const inRecent7 = offset <= 6;
    const isToday = d === todayStr;
    const isDone = Boolean(item.completedDates?.[d]);
    const isSkippedNA = !isDone && isRitualSkippedForDate(item, d);
    const isApplicable = isRitualApplicableForDate(item, d);
    const isExplicitMissed = !isDone && isApplicable && Boolean(item.missedDates?.[d]);
    const isRest = isRestDay(db, d, config);
    const existed = d >= itemCreatedStr && d >= sessionStartStr;
    const isPastEvaluated =
      !isToday && existed && isApplicable && !isRest && Boolean(lastEvalStr && d <= lastEvalStr);

    if (isDone) {
      completedInLast14d += 1;
      scheduledInLast14d += 1;
      if (inRecent7) recent7Days.push({ date: d, state: 'DONE' });
    } else if (isSkippedNA) {
      skippedInLast14d += 1;
      if (inRecent7) recent7Days.push({ date: d, state: 'NA' });
    } else if (isExplicitMissed || isPastEvaluated) {
      missedInLast14d += 1;
      scheduledInLast14d += 1;
      const dow = getDayOfWeek(d);
      if (dow === 0 || dow === 6) weekendMisses += 1;
      else weekdayMisses += 1;
      if (inRecent7) recent7Days.push({ date: d, state: 'MISSED' });
    } else if (isToday && isApplicable && !isRest) {
      if (inRecent7) recent7Days.push({ date: d, state: 'PENDING_TODAY' });
    } else {
      if (inRecent7) recent7Days.push({ date: d, state: 'REST_OR_OFF' });
    }
  }

  // Tính chuỗi ngày làm liên tiếp hiện tại (giữ nguyên chuỗi qua ngày nghỉ / N/A / không phát sinh)
  let currentDoneStreak = 0;
  for (let offset = completedToday ? 0 : 1; offset <= 30; offset++) {
    const d = shiftDateStr(todayStr, -offset);
    if (!isRitualApplicableForDate(item, d) || isRestDay(db, d, config)) continue;
    if (item.completedDates?.[d]) {
      currentDoneStreak += 1;
    } else {
      break;
    }
  }

  const completionRate14d =
    scheduledInLast14d > 0 ? Math.round((completedInLast14d / scheduledInLast14d) * 100) : null;

  const isChronicWeak =
    (scheduledInLast14d >= 4 && completionRate14d !== null && completionRate14d < 55) ||
    missedInLast14d >= 4;

  let level: RitualNeglectLevel = 'NONE';
  let remainingBeforeViolation: number | null =
    neglectEnabled && violationThreshold > 0
      ? Math.max(1, violationThreshold - missedInCurrentCycle)
      : null;
  let warningBannerText: string | null = null;

  if (violatedToday) {
    level = 'WILL_VIOLATE_TODAY';
    remainingBeforeViolation = violationThreshold > 0 ? violationThreshold : null;
    warningBannerText = `❌ Vừa bị tính vi phạm hôm nay do bỏ sót liên tiếp ${consecutiveMissedDays}/${violationThreshold} lần! Hãy làm lại để cắt chuỗi bỏ sót.`;
  } else if (
    neglectEnabled &&
    violationThreshold > 0 &&
    applicableToday &&
    !completedToday &&
    !todayClosedAsMissed &&
    missedInCurrentCycle + 1 >= violationThreshold
  ) {
    level = 'WILL_VIOLATE_TODAY';
    remainingBeforeViolation = 1;
    warningBannerText = `🚨 1 lần nữa không làm, thì sẽ tính là vi phạm! (Đã bỏ ${missedInCurrentCycle}/${violationThreshold} lần liên tiếp)`;
  } else if (
    neglectEnabled &&
    violationThreshold > 0 &&
    applicableToday &&
    !completedToday &&
    todayClosedAsMissed &&
    missedInCurrentCycle + 1 >= violationThreshold
  ) {
    level = 'WILL_VIOLATE_TODAY';
    remainingBeforeViolation = 1;
    warningBannerText = `🚨 1 lần nữa không làm, thì sẽ tính là vi phạm! (Đã bỏ ${missedInCurrentCycle}/${violationThreshold} lần sau khi chốt sổ)`;
  } else if (
    neglectEnabled &&
    violationThreshold > 0 &&
    completedToday &&
    priorCycleMisses + 1 >= violationThreshold
  ) {
    level = 'RESCUED_TODAY';
    remainingBeforeViolation = violationThreshold;
    warningBannerText = `🛡️ Đã giải cứu chuỗi hôm nay! (Xóa cảnh báo bỏ ${priorCycleMisses}/${violationThreshold} lần)`;
  } else if (
    applicableToday &&
    !completedToday &&
    (missedInCurrentCycle >= 1 || consecutiveMissedDays >= 2)
  ) {
    level = 'WARNING';
    if (neglectEnabled && violationThreshold > 0 && remainingBeforeViolation !== null) {
      if (remainingBeforeViolation === 1) {
        warningBannerText = `🚨 1 lần nữa không làm, thì sẽ tính là vi phạm! (Đã bỏ ${missedInCurrentCycle}/${violationThreshold} lần liên tiếp)`;
      } else if (consecutiveMissedDays > missedInCurrentCycle) {
        warningBannerText = `⚠️ Thường xuyên bỏ sót (${consecutiveMissedDays} lần liên tiếp • chu kỳ mới ${missedInCurrentCycle}/${violationThreshold}, còn ${remainingBeforeViolation} lần)`;
      } else {
        warningBannerText = `⚠️ Thường xuyên không được thực hiện (${missedInCurrentCycle}/${violationThreshold} lần liên tiếp — còn ${remainingBeforeViolation} lần trước khi tính vi phạm)`;
      }
    } else {
      warningBannerText = `⚠️ Bước này vừa bị bỏ sót ${consecutiveMissedDays} lần chốt ngày gần nhất`;
    }
  } else if (applicableToday && isChronicWeak && !completedToday) {
    level = 'CHRONIC_WEAK';
    warningBannerText = `📉 Thường xuyên không được thực hiện — Chỉ đạt ${completedInLast14d}/${scheduledInLast14d} ngày gần đây (${completionRate14d ?? 0}%)`;
  } else if (currentDoneStreak >= 3) {
    level = 'HEALTHY';
  }

  let coachingHint: string | null = null;
  if (
    level === 'WILL_VIOLATE_TODAY' ||
    level === 'CHRONIC_WEAK' ||
    (item.neglectViolationCount || 0) >= 1
  ) {
    if (
      (!item.daysOfWeek || item.daysOfWeek.length === 0) &&
      weekendMisses >= 2 &&
      weekdayMisses <= 1
    ) {
      coachingHint =
        'Hay bị bỏ vào cuối tuần — thử chuyển bước này sang lịch T2–T6 để phù hợp nhịp sống.';
    } else if (
      (!item.daysOfWeek || item.daysOfWeek.length === 0) &&
      weekdayMisses >= 3 &&
      weekendMisses === 0
    ) {
      coachingHint =
        'Hay bị bỏ vào ngày đi làm — cân nhắc thu nhỏ bước này còn 2–5 phút hoặc chuyển lịch T7–CN.';
    } else if (completionRate14d !== null && completionRate14d < 45) {
      coachingHint =
        'Tỉ lệ thực hiện thấp (<45%) — nếu bước này chỉ phát sinh tùy ngày (VD: rửa bát sau khi ăn), hãy bật chế độ "⚡ Chỉ tính khi phát sinh" hoặc thu nhỏ mục tiêu!';
    } else {
      coachingHint =
        'Hãy ưu tiên làm ngay đầu buổi hoặc bấm "Chạy Chuỗi Cứu Nguy" để dứt điểm trước khi hết ngày.';
    }
  }

  return {
    itemId: item.id,
    groupId: group.id,
    groupTitle: group.title,
    title: item.title,
    violationThreshold,
    missedInCurrentCycle,
    consecutiveMissedDays,
    missedInLast14d,
    completedInLast14d,
    scheduledInLast14d,
    completionRate14d,
    currentDoneStreak,
    scheduledToday,
    applicableToday,
    isConditional,
    activatedToday,
    skippedToday,
    skippedInLast14d,
    completedToday,
    level,
    remainingBeforeViolation,
    warningBannerText,
    recent7Days,
    coachingHint,
    pastNeglectViolations: item.neglectViolationCount || 0,
  };
}

export function computeAllRitualNeglectStats(
  db: MonkDatabaseSchema,
  todayStr: string,
  config: MountainLawConfig = getLawConfig(db)
): RitualNeglectSummary {
  const enabled = Boolean(config.ritualLawEnabled) && config.ritualNeglectLawEnabled !== false;
  const defaultThreshold = Math.max(2, Math.min(14, Math.round(config.ritualMaxConsecutiveMisses ?? 3)));
  const byItemId: Record<string, RitualItemNeglectStatus> = {};
  const willViolateTodayItems: RitualItemNeglectStatus[] = [];
  const warningItems: RitualItemNeglectStatus[] = [];
  const chronicWeakItems: RitualItemNeglectStatus[] = [];
  const rescuedTodayItems: RitualItemNeglectStatus[] = [];

  for (const group of db.ritualGroups || []) {
    for (const item of group.items || []) {
      const st = computeRitualItemNeglectStatus(db, group, item, todayStr, config);
      byItemId[item.id] = st;
      if (st.level === 'WILL_VIOLATE_TODAY') willViolateTodayItems.push(st);
      else if (st.level === 'WARNING') warningItems.push(st);
      else if (st.level === 'CHRONIC_WEAK') chronicWeakItems.push(st);
      else if (st.level === 'RESCUED_TODAY') rescuedTodayItems.push(st);
    }
  }

  willViolateTodayItems.sort(
    (a, b) => b.consecutiveMissedDays - a.consecutiveMissedDays || b.missedInLast14d - a.missedInLast14d
  );
  warningItems.sort(
    (a, b) =>
      (a.remainingBeforeViolation ?? 99) - (b.remainingBeforeViolation ?? 99) ||
      b.consecutiveMissedDays - a.consecutiveMissedDays
  );
  chronicWeakItems.sort(
    (a, b) => (a.completionRate14d ?? 100) - (b.completionRate14d ?? 100) || b.missedInLast14d - a.missedInLast14d
  );

  return {
    enabled,
    defaultThreshold,
    byItemId,
    willViolateTodayItems,
    warningItems,
    chronicWeakItems,
    rescuedTodayItems,
  };
}

/**
 * Khi chốt sổ một ngày (tự động qua ngày hoặc bấm Chốt Sổ Ngay):
 * Lưu lại toàn bộ các checkbox Nghi Thức được lên lịch trong ngày nhưng CHƯA hoàn thành vào item.missedDates[dateStr],
 * đồng bộ consecutiveMisses và cập nhật bộ đếm vi phạm riêng nếu bước đó vừa chạm mốc vi phạm Luật 2B.
 */
export function recordRitualDayCloseOutcomes(
  db: MonkDatabaseSchema,
  dateStr: string,
  config: MountainLawConfig,
  evalTs: number,
  violatedNeglectItemIds: Set<string> = new Set()
): MonkDatabaseSchema {
  if (isRestDay(db, dateStr, config) || isSurvivalDay(db, dateStr, config)) {
    return db;
  }
  const dayEnd = getShiftEndOfDayMs(
    dateStr,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );
  let anyChanged = false;

  const nextGroups = (db.ritualGroups || []).map((group) => {
    let groupChanged = false;
    const nextItems = (group.items || []).map((item) => {
      if (item.createdAt && item.createdAt > dayEnd) return item;
      if (!isRitualApplicableForDate(item, dateStr)) return item;

      const wasCompleted = Boolean(item.completedDates?.[dateStr]);
      const prevMissed = item.missedDates || {};

      if (wasCompleted) {
        const hadMissedForDate = Boolean(prevMissed[dateStr]);
        if (hadMissedForDate || (item.consecutiveMisses || 0) !== 0) {
          groupChanged = true;
          const cleanedMissed = { ...prevMissed };
          delete cleanedMissed[dateStr];
          return {
            ...item,
            missedDates: cleanedMissed,
            consecutiveMisses: 0,
          };
        }
        return item;
      }

      // Checkbox được lên lịch hôm đó nhưng KHÔNG hoàn thành -> ghi vào missedDates
      const { consecutiveMissedDays: priorConsecutive } = countRitualMissesBeforeDate(
        item,
        dateStr
      );
      const nextConsecutive = priorConsecutive + 1;
      const isNewNeglectViolation =
        violatedNeglectItemIds.has(item.id) && item.lastNeglectViolationDate !== dateStr;

      if (
        !prevMissed[dateStr] ||
        item.consecutiveMisses !== nextConsecutive ||
        isNewNeglectViolation
      ) {
        groupChanged = true;
        return {
          ...item,
          missedDates: { ...prevMissed, [dateStr]: prevMissed[dateStr] || evalTs },
          consecutiveMisses: nextConsecutive,
          neglectViolationCount: isNewNeglectViolation
            ? (item.neglectViolationCount || 0) + 1
            : item.neglectViolationCount,
          lastNeglectViolationDate: isNewNeglectViolation
            ? dateStr
            : item.lastNeglectViolationDate,
        };
      }

      return item;
    });

    if (!groupChanged) return group;
    anyChanged = true;
    return { ...group, items: nextItems };
  });

  if (!anyChanged) return db;
  return { ...db, ritualGroups: nextGroups };
}

export function getRitualDayEvaluation(
  db: MonkDatabaseSchema,
  dateStr: string,
  config: MountainLawConfig = getLawConfig(db)
): LawFindingRitualProgress {
  const dayEnd = getShiftEndOfDayMs(
    dateStr,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );
  const rawThreshold = Math.max(50, Math.min(100, config.ritualPassThresholdPct ?? 70));
  const survivalActive = isSurvivalDay(db, dateStr, config);
  const thresholdPct = survivalActive ? Math.min(rawThreshold, 50) : rawThreshold;

  let totalCount = 0;
  let completedCount = 0;
  const groupedMissing: LawFindingRitualGroupMissing[] = [];

  for (const group of db.ritualGroups || []) {
    let totalInGroup = 0;
    let completedInGroup = 0;
    const missingItems: Array<{ itemId: string; title: string }> = [];

    for (const item of group.items) {
      if (item.createdAt && item.createdAt > dayEnd) continue;
      if (!isRitualApplicableForDate(item, dateStr)) continue;
      totalCount++;
      totalInGroup++;
      if (item.completedDates?.[dateStr]) {
        completedCount++;
        completedInGroup++;
      } else {
        missingItems.push({ itemId: item.id, title: item.title });
      }
    }

    if (missingItems.length > 0) {
      groupedMissing.push({
        groupId: group.id,
        groupTitle: group.title,
        totalInGroup,
        completedInGroup,
        missingItems,
      });
    }
  }

  const requiredCount =
    totalCount > 0 ? Math.max(1, Math.ceil((totalCount * thresholdPct) / 100)) : 0;
  const needMoreCount = Math.max(0, requiredCount - completedCount);
  const completedPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 100;

  return {
    completedCount,
    totalCount,
    requiredCount,
    needMoreCount,
    completedPct,
    thresholdPct,
    groupedMissing,
  };
}

function doesLawLogMatchAllocation(
  log: { goalId?: string; title: string; activityType?: TodoActivityType; budgetSubTaskId?: string },
  alloc: DailyMountainBudgetAllocation,
  customTitleMatchers: string[]
): boolean {
  if (
    log.budgetSubTaskId &&
    Array.isArray(alloc.subTasks) &&
    alloc.subTasks.some((st) => st.id === log.budgetSubTaskId)
  ) {
    return true;
  }

  if (alloc.goalId === LAW_SIDE_QUEST_GOAL_ID) {
    const isSq = log.goalId === LAW_SIDE_QUEST_GOAL_ID || !log.goalId;
    if (!isSq) return false;
    const tLow = (log.title || '').toLowerCase();
    if (customTitleMatchers.some((ct) => ct && tLow.includes(ct))) return false;
    return true;
  }

  if (alloc.goalId.startsWith('CUSTOM::')) {
    if (log.goalId === alloc.goalId) return true;
    const key = alloc.title.trim().toLowerCase();
    return Boolean(key && (log.title || '').toLowerCase().includes(key));
  }

  return log.goalId === alloc.goalId;
}

function evaluateBudgetAllocationsForLaw(
  db: MonkDatabaseSchema,
  dateStr: string,
  plan: DailyMountainBudgetPlan
): LawFindingBudgetItem[] {
  const dayLogs = (db.focusSessionLogs || []).filter(
    (l) => l.date === dateStr && l.activityType !== 'WORK_SHIFT'
  );
  const loggedByStrikeId = new Map<string, number>();
  for (const log of dayLogs) {
    if (log.strikeId) {
      loggedByStrikeId.set(
        log.strikeId,
        (loggedByStrikeId.get(log.strikeId) || 0) + Math.max(0, log.durationMins || 0)
      );
    }
  }

  const extraStrikeEntries: Array<{
    goalId: string;
    title: string;
    durationMins: number;
    activityType?: TodoActivityType;
    budgetSubTaskId?: string;
  }> = [];
  for (const st of db.dailyStrikes || []) {
    if (st.date !== dateStr) continue;
    const logged = loggedByStrikeId.get(st.id) || 0;
    const extra = Math.max(0, (st.completedPomodoroMins || 0) - logged);
    if (extra > 0) {
      extraStrikeEntries.push({
        goalId: st.goalId,
        title: st.title,
        durationMins: extra,
        activityType: st.activityType,
        budgetSubTaskId: st.budgetSubTaskId,
      });
    }
  }

  const customTitleMatchers = (plan.allocations || [])
    .filter((a) => a.goalId.startsWith('CUSTOM::'))
    .map((a) => a.title.trim().toLowerCase());

  const bonusGoalIds = new Set(
    (plan.allocations || []).filter((a) => Boolean(a.isBonusOffWindow)).map((a) => a.goalId)
  );

  const failed: LawFindingBudgetItem[] = [];
  for (const alloc of plan.allocations || []) {
    // Mục tranh thủ ngoài quỹ chính thức (Bonus) mang tính khuyến khích — không tính vi phạm Luật 1
    if (alloc.isBonusOffWindow) continue;
    const targetMins = Math.max(0, Math.round(alloc.targetMins || 0));
    if (targetMins <= 0) continue;

    const hasSiblingBonus = bonusGoalIds.has(alloc.goalId);
    let doneMins = 0;
    for (const log of dayLogs) {
      if (hasSiblingBonus && /^\s*⚡\s*Ngoài quỹ:/i.test(log.title || '')) continue;
      if (doesLawLogMatchAllocation(log, alloc, customTitleMatchers)) {
        doneMins += Math.max(0, log.durationMins || 0);
      }
    }
    for (const ex of extraStrikeEntries) {
      if (hasSiblingBonus && /^\s*⚡\s*Ngoài quỹ:/i.test(ex.title || '')) continue;
      if (doesLawLogMatchAllocation(ex, alloc, customTitleMatchers)) {
        doneMins += ex.durationMins;
      }
    }

    const minPassMins = getMinPass50Mins(targetMins);
    if (doneMins < minPassMins) {
      const pct = Math.min(100, Math.round((doneMins / targetMins) * 100));
      failed.push({
        allocationId: alloc.id,
        goalId: alloc.goalId,
        title: alloc.title,
        icon: alloc.icon || '⛰️',
        targetMins,
        doneMins,
        minPassMins,
        deficitTo50Mins: Math.max(1, minPassMins - doneMins),
        missedMins: Math.max(0, targetMins - doneMins),
        pct,
      });
    }
  }

  return failed;
}

/**
 * Xét một ngày cụ thể theo Bộ Luật Núi và trả về danh sách vi phạm (không làm thay đổi DB).
 * Dùng cho cả việc xét duyệt thật (ngày đã qua) lẫn "dự báo" trực tiếp cho hôm nay.
 */
export function findDayViolations(
  db: MonkDatabaseSchema,
  dateStr: string,
  config: MountainLawConfig = getLawConfig(db)
): LawFinding[] {
  if (isRestDay(db, dateStr, config)) {
    return [];
  }
  const findings: LawFinding[] = [];
  const dayEnd = getShiftEndOfDayMs(
    dateStr,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );
  const goalsById = new Map(db.peakGoals.map((g) => [g.id, g]));
  const survivalActive = isSurvivalDay(db, dateStr, config);
  const dayBudgetPlan = db.dailyMountainBudgets?.[dateStr] || null;
  const hasDayBudget = Boolean(dayBudgetPlan && dayBudgetPlan.allocations && dayBudgetPlan.allocations.length > 0);

  // Todo của ngày này thuộc những ngọn núi còn tồn tại
  const dayStrikes = db.dailyStrikes.filter(
    (s) => s.date === dateStr && goalsById.has(s.goalId)
  );

  // Gom phút focus thực tế theo strikeId để áp chuẩn ≥50% chính xác
  const focusMinsByStrikeId = new Map<string, number>();
  for (const l of db.focusSessionLogs || []) {
    if (l.date === dateStr && l.strikeId && l.activityType !== 'WORK_SHIFT') {
      focusMinsByStrikeId.set(
        l.strikeId,
        (focusMinsByStrikeId.get(l.strikeId) || 0) + Math.max(0, l.durationMins || 0)
      );
    }
  }

  if (survivalActive) {
    // Chế độ Ngày Sinh Tồn (MVD): chỉ cần >= 15p tập trung thực tế (hoặc 1 Todo xong bất kỳ) + >= 50% nghi thức
    if (config.strikeLawEnabled || config.emptyDayLawEnabled) {
      const activeGoals = db.peakGoals.filter(
        (g) => !g.isCompleted && (g.createdAt || 0) <= dayEnd
      );
      if (activeGoals.length > 0 || dayStrikes.length > 0 || hasDayBudget) {
        const focusLogMins = (db.focusSessionLogs || [])
          .filter(
            (l) =>
              l.date === dateStr &&
              l.activityType !== 'WORK_SHIFT' &&
              l.activityType !== 'LEISURE'
          )
          .reduce((s, l) => s + Math.max(0, l.durationMins || 0), 0);
        const strikePomoMins = dayStrikes.reduce(
          (s, x) => s + (x.completedPomodoroMins || 0),
          0
        );
        const totalSurvivalFocusMins = Math.max(focusLogMins, strikePomoMins);
        const hasCompletedStrike = dayStrikes.some((s) => s.status === 'COMPLETED');
        if (totalSurvivalFocusMins < 15 && !hasCompletedStrike) {
          findings.push({
            lawId: 'LAW_STRIKE',
            type: 'UNFINISHED_STRIKE',
            reason: `Ngày Sinh Tồn ${dateStr}: Cần tối thiểu 15 phút tập trung Pomodoro (hoặc hoàn thành 1 Todo) để bảo toàn chuỗi (hiện đạt ${totalSurvivalFocusMins}p).`,
            details: [
              `🛡️ Chế độ Sinh Tồn giảm tải: chỉ cần ≥ 15p tập trung & ≥ 50% Nghi Thức.`,
            ],
            strikeIdsToMark: [],
          });
        }
      }
    }

    if (config.ritualLawEnabled) {
      const ritualEval = getRitualDayEvaluation(db, dateStr, config);
      if (ritualEval.totalCount > 0 && ritualEval.completedCount < ritualEval.requiredCount) {
        const missingDetails: string[] = [];
        for (const grp of ritualEval.groupedMissing) {
          const cleanGroupName = grp.groupTitle.replace(/^[^\p{L}\p{N}]+/u, '').trim();
          for (const it of grp.missingItems) {
            missingDetails.push(`${cleanGroupName}: ${it.title}`);
          }
        }
        findings.push({
          lawId: 'LAW_RITUAL',
          type: 'MISSED_RITUAL',
          reason: `Ngày Sinh Tồn ${dateStr}: Mới đạt ${ritualEval.completedCount}/${ritualEval.totalCount} Nghi Thức (${ritualEval.completedPct}%) — Ngưỡng Sinh Tồn yêu cầu tối thiểu ${ritualEval.requiredCount}/${ritualEval.totalCount} bước (≥50%, cần thêm ${ritualEval.needMoreCount}).`,
          details: missingDetails,
          strikeIdsToMark: [],
          ritualProgress: ritualEval,
        });
      }
    }

    return findings;
  }

  // ---------- LUẬT 1: HOÀN THÀNH ≥ 50% MỌI NHIỆM VỤ ĐÃ ĐẶT TRONG NGÀY ----------
  if (config.strikeLawEnabled) {
    // 1A: Xét toàn bộ nhiệm vụ thuộc Quỹ Thời Gian chính thức của ngày (miễn phạt các mục tranh thủ ngoài quỹ isBonusOffWindow)
    if (hasDayBudget && dayBudgetPlan) {
      const failedBudgets = evaluateBudgetAllocationsForLaw(db, dateStr, dayBudgetPlan);
      if (failedBudgets.length > 0) {
        const totalPlannedCount = dayBudgetPlan.allocations.filter(
          (a) => !a.isBonusOffWindow && (a.targetMins || 0) > 0
        ).length;
        const passedCount = Math.max(0, totalPlannedCount - failedBudgets.length);
        findings.push({
          lawId: 'LAW_STRIKE',
          type: 'UNFINISHED_BUDGET',
          reason: `Chưa đạt ngưỡng ≥50% ở ${failedBudgets.length}/${totalPlannedCount} nhiệm vụ Quỹ thời gian ngày ${dateStr} (${passedCount}/${totalPlannedCount} nhiệm vụ đạt ≥50%).`,
          details: failedBudgets.map(
            (b) =>
              `${b.icon} ${b.title}: ${b.doneMins}p/${b.targetMins}p (${b.pct}% — cần tối thiểu ${b.minPassMins}p, thiếu ${b.deficitTo50Mins}p)`
          ),
          strikeIdsToMark: [],
          budgetViolations: failedBudgets,
        });
      }
    }

    // 1B: Xét các Todo Công Phá độc lập (không xét đè các strike budget-* đã được chấm ở mục 1A và miễn hoàn toàn Việc Vặt CHORE)
    const manualDayStrikes = (
      hasDayBudget ? dayStrikes.filter((s) => !s.id.startsWith('budget-')) : dayStrikes
    ).filter((s) => !s.budgetSubTaskId && s.activityType !== 'CHORE');

    const byGoal = new Map<string, DailyStrikeTodoEntity[]>();
    for (const s of manualDayStrikes) {
      const goal = goalsById.get(s.goalId);
      if (!goal || goal.isCompleted) continue;
      const list = byGoal.get(s.goalId) || [];
      list.push(s);
      byGoal.set(s.goalId, list);
    }
    for (const [goalId, list] of byGoal) {
      const unfinished = list.filter((s) => {
        if (s.status === 'COMPLETED') return false;
        const req = Math.max(1, s.requiredPomodoroMins || 25);
        const done = Math.max(s.completedPomodoroMins || 0, focusMinsByStrikeId.get(s.id) || 0);
        return done < getMinPass50Mins(req);
      });
      if (unfinished.length === 0) continue;
      const goal = goalsById.get(goalId)!;
      findings.push({
        lawId: 'LAW_STRIKE',
        type: 'UNFINISHED_STRIKE',
        goalId,
        goalTitle: goal.title,
        reason: `Chưa đạt ngưỡng ≥50% ở ${unfinished.length}/${list.length} Todo Công Phá của núi "${goal.title}" trong ngày ${dateStr}.`,
        details: unfinished.map((s) => {
          const req = Math.max(1, s.requiredPomodoroMins || 25);
          const done = Math.max(s.completedPomodoroMins || 0, focusMinsByStrikeId.get(s.id) || 0);
          return `⚔️ ${s.title} (${done}/${req}p — cần ≥${getMinPass50Mins(req)}p)`;
        }),
        strikeIdsToMark: unfinished.map((s) => s.id),
        unfinishedStrikes: unfinished.map((s) => ({
          id: s.id,
          title: s.title,
          goalId: goal.id,
          goalTitle: goal.title,
          completedPomo: Math.max(s.completedPomodoroMins || 0, focusMinsByStrikeId.get(s.id) || 0),
          requiredPomo: s.requiredPomodoroMins || 25,
        })),
      });
    }
  }

  // ---------- LUẬT 2: NGHI THỨC (NGƯỠNG KHOA HỌC ≥ 70% / TRÊN 69%) ----------
  if (config.ritualLawEnabled) {
    const ritualEval = getRitualDayEvaluation(db, dateStr, config);
    if (ritualEval.totalCount > 0 && ritualEval.completedCount < ritualEval.requiredCount) {
      const missingDetails: string[] = [];
      for (const grp of ritualEval.groupedMissing) {
        const cleanGroupName = grp.groupTitle.replace(/^[^\p{L}\p{N}]+/u, '').trim();
        for (const it of grp.missingItems) {
          missingDetails.push(`${cleanGroupName}: ${it.title}`);
        }
      }
      findings.push({
        lawId: 'LAW_RITUAL',
        type: 'MISSED_RITUAL',
        reason: `Mới hoàn thành ${ritualEval.completedCount}/${ritualEval.totalCount} bước Nghi Thức (${ritualEval.completedPct}%) trong ngày ${dateStr} — Cần đạt tối thiểu ${ritualEval.requiredCount}/${ritualEval.totalCount} bước (≥${ritualEval.thresholdPct}%, cần tích thêm ${ritualEval.needMoreCount} bước).`,
        details: missingDetails,
        strikeIdsToMark: [],
        ritualProgress: ritualEval,
      });
    }

    // ---------- LUẬT 2B: CHỐNG BỎ SÓT LẶP LẠI TỪNG CHECKBOX NGHI THỨC ----------
    if (config.ritualNeglectLawEnabled !== false) {
      const neglectViolators: LawFindingNeglectItem[] = [];
      for (const group of db.ritualGroups || []) {
        for (const item of group.items || []) {
          if (item.createdAt && item.createdAt > dayEnd) continue;
          if (!isRitualApplicableForDate(item, dateStr)) continue;
          if (item.completedDates?.[dateStr]) continue;
          if (item.lastNeglectViolationDate === dateStr) continue;

          const limit = getEffectiveRitualMissLimit(item, config);
          if (limit <= 0) continue;

          const { consecutiveMissedDays, missedInCurrentCycle } = countRitualMissesBeforeDate(
            item,
            dateStr
          );
          if (missedInCurrentCycle + 1 >= limit) {
            neglectViolators.push({
              itemId: item.id,
              groupId: group.id,
              groupTitle: group.title,
              title: item.title,
              missedInCurrentCycle,
              consecutiveMissedDays,
              violationThreshold: limit,
              missesIfSkippedToday: missedInCurrentCycle + 1,
            });
          }
        }
      }

      if (neglectViolators.length > 0) {
        const details = neglectViolators.map((n) => {
          const cleanGrp = n.groupTitle.replace(/^[^\p{L}\p{N}]+/u, '').trim();
          return `🔁 ${cleanGrp}: ${n.title} (bỏ liên tiếp ${n.missesIfSkippedToday}/${n.violationThreshold} lần)`;
        });
        const firstNames = neglectViolators
          .slice(0, 2)
          .map((n) => `"${n.title}"`)
          .join(', ');
        const extraSuffix =
          neglectViolators.length > 2 ? ` và ${neglectViolators.length - 2} bước khác` : '';
        findings.push({
          lawId: 'LAW_RITUAL_NEGLECT',
          type: 'REPEATED_RITUAL_SKIP',
          reason: `Bỏ sót lặp lại chạm mốc vi phạm ở ${neglectViolators.length} bước Nghi Thức trong ngày ${dateStr}: ${firstNames}${extraSuffix}.`,
          details,
          strikeIdsToMark: [],
          neglectAtRiskItems: neglectViolators,
        });
      }
    }
  }

  // ---------- LUẬT 3: KHÔNG NGÀY TRỐNG ----------
  if (config.emptyDayLawEnabled) {
    const activeGoals = db.peakGoals.filter(
      (g) => !g.isCompleted && (g.createdAt || 0) <= dayEnd
    );
    if (activeGoals.length > 0 && dayStrikes.length === 0 && !hasDayBudget) {
      findings.push({
        lawId: 'LAW_EMPTY_DAY',
        type: 'EMPTY_DAY',
        reason: `Ngày ${dateStr} chưa đặt Quỹ thời gian hay Todo Công Phá nào dù đang leo ${activeGoals.length} ngọn núi.`,
        details: activeGoals.map((g) => `⛰️ ${g.title}`),
        strikeIdsToMark: [],
        emptyDayGoals: activeGoals.map((g) => ({
          id: g.id,
          title: g.title,
          category: g.category,
          progressPct: g.progressPct,
        })),
      });
    }
  }

  // ---------- LUẬT 4 (ĐÃ CHUYỂN SANG NHẮC NHỞ): TỰ VẤN KHÔNG CÒN TÍNH VI PHẠM ----------
  // Không viết Tự Vấn không bị tính là vi phạm nữa — chỉ hiển thị nhắc nhở trực quan trên giao diện & lịch sử.

  return findings;
}

export interface LawEvaluationResult {
  db: MonkDatabaseSchema;
  changed: boolean;
  newViolations: ViolationRecord[];
  evaluatedDays: string[];
  cleanDays: string[];
  offlineReport?: OfflineGapReport | null;
}

function formatViDateTime(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  return `${hh}:${min} ${dd}/${mm}/${d.getFullYear()}`;
}

/** Số ngày tối đa được xét bù khi lâu ngày không mở app */
const MAX_CATCH_UP_DAYS = 60;

/**
 * Xét duyệt tất cả các ngày đã qua nhưng chưa được xét (từ lastEvaluatedDate + 1 tới hôm qua).
 * Kết hợp kiểm tra lastActiveAt & maxObservedAt để chống tắt máy trước giờ chốt ngày hoặc tua lùi đồng hồ.
 * Hàm thuần (pure) — trả về DB mới, không có side effect.
 */
export function evaluatePendingDays(
  rawSource: MonkDatabaseSchema,
  todayStr: string,
  nowMs: number = Date.now()
): LawEvaluationResult {
  const norm = normalizeDatabaseViolations(rawSource);
  const source = norm.db;
  const config = getLawConfig(source);
  const nightStartTime = getEffectiveNightStartTime(config);
  const lastActiveAt = source.session.lastActiveAt || source.session.startTime || 0;
  const maxObservedAt = source.session.maxObservedAt || 0;
  const clockRollbackDetected = maxObservedAt > 0 && nowMs < maxObservedAt - 60000;
  const effectiveNow = Math.max(nowMs, maxObservedAt, lastActiveAt);
  const effectiveTodayFromClock = getShiftDateStr(
    effectiveNow,
    config.workShiftMode,
    nightStartTime
  );
  const effectiveTodayStr =
    todayStr >= effectiveTodayFromClock ? todayStr : effectiveTodayFromClock;

  const unchanged: LawEvaluationResult = {
    db: source,
    changed: norm.changed,
    newViolations: [],
    evaluatedDays: [],
    cleanDays: [],
    offlineReport: null,
  };

  const yesterday = shiftDateStr(effectiveTodayStr, -1);
  let last = source.session.lastEvaluatedDate;

  if (!last || !DATE_RE.test(last)) {
    return {
      ...unchanged,
      changed: true,
      db: {
        ...source,
        session: {
          ...source.session,
          lastEvaluatedDate: yesterday,
          maxObservedAt: effectiveNow,
        },
      },
    };
  }
  if (last >= yesterday) return unchanged;

  const earliest = shiftDateStr(effectiveTodayStr, -MAX_CATCH_UP_DAYS);
  if (last < earliest) last = earliest;

  const sessionStartDateStr = source.session.startTime
    ? getShiftDateStr(source.session.startTime, config.workShiftMode, nightStartTime)
    : earliest;

  let working: MonkDatabaseSchema = source;
  let streak = source.session.currentStreak;
  let bestStreak = Math.max(computeHistoricalLongestStreak(source), streak);
  const newViolations: ViolationRecord[] = [];
  const evaluatedDays: string[] = [];
  const cleanDays: string[] = [];
  const offlineMissedDates: string[] = [];

  for (let d = shiftDateStr(last, 1); d <= yesterday; d = shiftDateStr(d, 1)) {
    if (d < sessionStartDateStr) continue;

    const dayEnd = getShiftEndOfDayMs(d, config.workShiftMode, nightStartTime);
    // Nếu ca làm việc của ngày d vẫn chưa hết giờ (ví dụ đang làm ca đêm kéo dài sang ngày hôm sau) -> chưa xét duyệt
    if (effectiveNow < dayEnd) {
      break;
    }

    evaluatedDays.push(d);
    const wasOfflineBeforeCutoff = lastActiveAt > 0 && lastActiveAt < dayEnd;

    const findings = findDayViolations(working, d, config);
    const violatedNeglectItemIds = new Set(
      findings.flatMap((f) => (f.neglectAtRiskItems || []).map((x) => x.itemId))
    );

    // Luôn ghi nhận lịch sử checkbox Nghi Thức chưa hoàn thành khi chốt ngày d
    // (kể cả khi tổng % nghi thức hôm đó đạt ≥70%, để cảnh báo các bước hay bị né tránh!)
    working = recordRitualDayCloseOutcomes(working, d, config, dayEnd, violatedNeglectItemIds);

    if (findings.length > 0) {
      if (wasOfflineBeforeCutoff) {
        offlineMissedDates.push(d);
      }

      const markIds = new Set(findings.flatMap((f) => f.strikeIdsToMark));
      if (markIds.size > 0) {
        working = {
          ...working,
          dailyStrikes: working.dailyStrikes.map((s) =>
            markIds.has(s.id) && s.status !== 'COMPLETED' ? { ...s, status: 'VIOLATED' } : s
          ),
        };
      }

      // Quy tắc 1 ngày vi phạm = 1 lần vi phạm duy nhất (gộp mọi lỗi trong ngày vào subLogs chi tiết)
      const consolidatedDayVio = buildConsolidatedDayViolation({
        sessionId: source.session.id,
        dateStr: d,
        timestamp: dayEnd,
        findings,
        previousStreak: streak,
        newTargetEndTime: source.session.currentTargetEndTime,
        wasOfflineBeforeCutoff,
        lastActiveAt,
        dayEnd,
        effectiveNow,
      });
      newViolations.push(consolidatedDayVio);
      if (streak > bestStreak) bestStreak = streak;
      streak = 0;
    } else if (!isRestDay(working, d, config)) {
      // Ngày sạch: chỉ cộng Streak nếu ngày đó thực sự có nghĩa vụ phải làm
      // (Ngày Nghỉ Có Phép giữ nguyên Streak nhưng không cộng thêm ngày)
      const hadStrikes = working.dailyStrikes.some((s) => s.date === d);
      const hadBudget = Boolean(working.dailyMountainBudgets?.[d]?.allocations?.length);
      const hadRituals = (working.ritualGroups || []).some((g) =>
        g.items.some(
          (it) => (!it.createdAt || it.createdAt <= dayEnd) && isRitualApplicableForDate(it, d)
        )
      );
      const hadSurvivalFocus =
        isSurvivalDay(working, d, config) &&
        (working.focusSessionLogs || []).some((l) => l.date === d && (l.durationMins || 0) >= 15);
      if (hadStrikes || hadBudget || hadRituals || hadSurvivalFocus) {
        streak += 1;
        if (streak > bestStreak) bestStreak = streak;
        cleanDays.push(d);
      }
    }
  }

  // Nếu không có ngày nào cần hoặc đủ điều kiện xét duyệt
  if (evaluatedDays.length === 0) {
    return unchanged;
  }

  // Vi phạm mới nhất đứng đầu danh sách & gộp sạch theo ngày (tối đa 1 bản ghi/ngày)
  const sortedNew = [...newViolations].sort((a, b) => b.timestamp - a.timestamp);
  const mergedViolations = consolidateViolationsByDate([...sortedNew, ...working.violations]);
  const lastEvaluated = evaluatedDays[evaluatedDays.length - 1];
  const missedDeadlineWhileOffline = offlineMissedDates.length > 0;

  let offlineReport: OfflineGapReport | null = source.session.pendingOfflineReport || null;
  if (missedDeadlineWhileOffline || clockRollbackDetected || sortedNew.length > 0) {
    const summaryParts: string[] = [];
    if (lastActiveAt > 0) {
      summaryParts.push(
        `App ghi nhận hoạt động lần cuối lúc ${formatViDateTime(lastActiveAt)} và mở lại lúc ${formatViDateTime(effectiveNow)}.`
      );
    }
    if (missedDeadlineWhileOffline) {
      summaryParts.push(
        `Bạn đã tắt máy/đóng ứng dụng trước giờ chốt sổ của ${offlineMissedDates.length} ngày (${offlineMissedDates.join(', ')}) khi vẫn còn việc chưa xong.`
      );
    }
    if (sortedNew.length > 0) {
      summaryParts.push(
        `Hệ thống đã tự động truy thu ${sortedNew.length} ngày vi phạm và xử lý Streak.`
      );
    }
    if (clockRollbackDetected) {
      summaryParts.push('Phát hiện đồng hồ hệ thống bị chỉnh lùi so với mốc thời gian từng ghi nhận.');
    }

    offlineReport = {
      detectedAt: effectiveNow,
      lastActiveAt,
      evaluatedDates: evaluatedDays,
      missedDates: offlineMissedDates,
      cleanDates: cleanDays,
      missedDeadlineWhileOffline,
      clockRollbackDetected,
      summary: summaryParts.join(' '),
    };
  }

  return {
    db: {
      ...working,
      session: {
        ...working.session,
        currentStreak: streak,
        longestStreak: Math.max(bestStreak, streak),
        violationCount: mergedViolations.length,
        lastEvaluatedDate: lastEvaluated,
        maxObservedAt: effectiveNow,
        pendingOfflineReport: offlineReport,
      },
      violations: mergedViolations,
    },
    changed: true,
    newViolations: sortedNew,
    evaluatedDays,
    cleanDays,
    offlineReport,
  };
}

/**
 * Chốt sổ & Xét duyệt ngay lập tức cho ngày hiện tại (theo yêu cầu người dùng hoặc khi muốn kiểm tra kết quả cuối ngày ngay).
 */
export function evaluateDayImmediately(
  rawSource: MonkDatabaseSchema,
  dateStr: string
): LawEvaluationResult {
  const source = normalizeDatabaseViolations(rawSource).db;
  const config = getLawConfig(source);
  const findings = findDayViolations(source, dateStr, config);
  const violatedNeglectItemIds = new Set(
    findings.flatMap((f) => (f.neglectAtRiskItems || []).map((x) => x.itemId))
  );
  const now = Date.now();
  const dayEnd = getShiftEndOfDayMs(
    dateStr,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );

  let working: MonkDatabaseSchema = recordRitualDayCloseOutcomes(
    source,
    dateStr,
    config,
    now,
    violatedNeglectItemIds
  );
  let streak = source.session.currentStreak;
  let bestStreak = Math.max(computeHistoricalLongestStreak(source), streak);
  const newViolations: ViolationRecord[] = [];
  const cleanDays: string[] = [];

  if (findings.length > 0) {
    const markIds = new Set(findings.flatMap((f) => f.strikeIdsToMark));
    if (markIds.size > 0) {
      working = {
        ...working,
        dailyStrikes: working.dailyStrikes.map((s) =>
          markIds.has(s.id) && s.status !== 'COMPLETED' ? { ...s, status: 'VIOLATED' } : s
        ),
      };
    }

    const consolidatedDayVio = buildConsolidatedDayViolation({
      sessionId: source.session.id,
      dateStr,
      timestamp: now,
      findings,
      previousStreak: streak,
      newTargetEndTime: source.session.currentTargetEndTime,
    });
    newViolations.push(consolidatedDayVio);
    if (streak > bestStreak) bestStreak = streak;
    streak = 0;
  } else if (!isRestDay(working, dateStr, config)) {
    const hadStrikes = working.dailyStrikes.some((s) => s.date === dateStr);
    const hadBudget = Boolean(working.dailyMountainBudgets?.[dateStr]?.allocations?.length);
    const hadRituals = (working.ritualGroups || []).some((g) =>
      g.items.some(
        (it) => (!it.createdAt || it.createdAt <= dayEnd) && isRitualApplicableForDate(it, dateStr)
      )
    );
    const hadSurvivalFocus =
      isSurvivalDay(working, dateStr, config) &&
      (working.focusSessionLogs || []).some(
        (l) => l.date === dateStr && (l.durationMins || 0) >= 15
      );
    if (hadStrikes || hadBudget || hadRituals || hadSurvivalFocus) {
      streak += 1;
      if (streak > bestStreak) bestStreak = streak;
      cleanDays.push(dateStr);
    }
  }

  const mergedViolations = consolidateViolationsByDate([...newViolations, ...working.violations]);

  return {
    db: {
      ...working,
      session: {
        ...working.session,
        currentStreak: streak,
        longestStreak: Math.max(bestStreak, streak),
        violationCount: mergedViolations.length,
        lastEvaluatedDate: dateStr,
      },
      violations: mergedViolations,
    },
    changed: true,
    newViolations,
    evaluatedDays: [dateStr],
    cleanDays,
  };
}

export function getCurrentPendingObligations(
  db: MonkDatabaseSchema,
  nowMs: number = Date.now()
): {
  shiftDateStr: string;
  cutoffMs: number;
  minutesLeft: number;
  findings: LawFinding[];
} {
  if (!db || !db.session) {
    return { shiftDateStr: getTodayDateStr(nowMs), cutoffMs: nowMs, minutesLeft: 0, findings: [] };
  }
  const config = getLawConfig(db);
  const nightStartTime = getEffectiveNightStartTime(config);
  const shiftDateStr = getShiftDateStr(nowMs, config.workShiftMode, nightStartTime);
  const cutoffMs = getShiftEndOfDayMs(shiftDateStr, config.workShiftMode, nightStartTime);
  const minutesLeft = Math.max(0, Math.floor((cutoffMs - nowMs) / 60000));
  const findings = findDayViolations(db, shiftDateStr, config);
  return {
    shiftDateStr,
    cutoffMs,
    minutesLeft,
    findings,
  };
}

/* =============================================================================
   HỆ THỐNG NHẮC NHỞ POMODORO CHỦ ĐỘNG SAU KHI ĐI LÀM VỀ (ANTI-IDLE GUARD)
   - Dùng chung giữa Giao diện React (App.tsx) và Daemon chạy nền (scripts/lawEngine.mjs)
   - Tự động phát hiện khi người dùng đã đánh dấu tan ca / đi làm về nhưng quá
     intervalMins phút chưa vào Pomodoro (khiến Quỹ Thời Gian tính là lãng phí).
   - Tự động im lặng khi đang chạy Pomodoro/Flowtime, đang nghỉ ngắn, đang chạy
     Routine Runner, trong giờ Ngủ / Khóa cứng chuẩn bị đi làm, Ngày Nghỉ Có Phép
     hoặc đang trong thời gian Tạm Hoãn (Snooze).
   ============================================================================= */

export const DEFAULT_POMO_IDLE_REMINDER_CONFIG: PomoIdleReminderConfig = {
  enabled: true,
  intervalMins: 20,
  onlyAfterWorkReturn: true,
  showDesktopFloatingPopup: true,
  playSoundAlert: true,
};

export function getPomoIdleReminderConfig(db: MonkDatabaseSchema): PomoIdleReminderConfig {
  const raw = db?.session?.pomoIdleReminderConfig;
  const merged = { ...DEFAULT_POMO_IDLE_REMINDER_CONFIG, ...(raw || {}) };
  merged.intervalMins = Math.max(5, Math.min(120, Math.round(merged.intervalMins || 20)));
  return merged;
}

function parseClockToMinsLocal(hhmm?: string): number | null {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm.trim())) return null;
  const [h, m] = hhmm.trim().split(':').map(Number);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function isNowInSleepOrPrepSlot(
  db: MonkDatabaseSchema,
  shiftDateStr: string,
  nowMs: number
): boolean {
  const days = db?.climbingSchedulePlan?.days;
  if (!Array.isArray(days) || days.length === 0) return false;
  const dow = getDayOfWeek(shiftDateStr);
  const dayPlan = days.find((d) => d.dayOfWeek === dow);
  if (!dayPlan || !Array.isArray(dayPlan.slots)) return false;

  const dNow = new Date(nowMs);
  const nowMins = dNow.getHours() * 60 + dNow.getMinutes();

  for (const slot of dayPlan.slots) {
    if (!slot || (slot.kind !== 'SLEEP' && slot.kind !== 'PREP_WORK')) continue;
    const sM = parseClockToMinsLocal(slot.startTime);
    const eM = parseClockToMinsLocal(slot.endTime);
    if (sM === null || eM === null) continue;
    if (sM === eM) continue;
    if (sM < eM) {
      if (nowMins >= sM && nowMins < eM) return true;
    } else {
      // Khung giờ qua nửa đêm (VD: 22:30 -> 06:00)
      if (nowMins >= sM || nowMins < eM) return true;
    }
  }
  return false;
}

export type PomoIdleSuppressReason =
  | 'DISABLED'
  | 'POMO_RUNNING'
  | 'ON_BREAK'
  | 'ROUTINE_RUNNING'
  | 'REST_DAY'
  | 'BEFORE_WORK_RETURN'
  | 'SLEEP_OR_PREP'
  | 'SNOOZED';

export interface PomoIdleReminderStatus {
  activeMonitoring: boolean;
  suppressReason: PomoIdleSuppressReason | null;
  shiftDateStr: string;
  intervalMins: number;
  idleMins: number;
  minsUntilNextReminder: number;
  shouldTriggerNow: boolean;
  snoozedUntilMs: number | null;
  untrackedAnchorMs: number | null;
  workConfirmedAtMs: number | null;
}

export function evaluatePomoIdleReminderStatus(params: {
  db: MonkDatabaseSchema;
  nowMs?: number;
  isPomoRunning?: boolean;
  isOnBreak?: boolean;
  isRoutineRunning?: boolean;
  lastActivityOverrideMs?: number;
  lastRemindedAtMs?: number;
  fallbackStartMs?: number;
}): PomoIdleReminderStatus {
  const {
    db,
    nowMs = Date.now(),
    isPomoRunning = false,
    isOnBreak = false,
    isRoutineRunning = false,
    lastActivityOverrideMs = 0,
    lastRemindedAtMs = 0,
    fallbackStartMs = 0,
  } = params;

  const lawCfg = getLawConfig(db);
  const nightStart = getEffectiveNightStartTime(lawCfg);
  const shiftDateStr = getShiftDateStr(nowMs, lawCfg.workShiftMode, nightStart);
  const cfg = getPomoIdleReminderConfig(db);
  const intervalMins = cfg.intervalMins;
  const intervalMs = intervalMins * 60000;
  const todayWorkRec = db?.dailyWorkShiftLogs?.[shiftDateStr];
  const workConfirmedAtMs = todayWorkRec?.confirmedAt || null;
  const snoozedUntilMs = cfg.snoozedUntilMs && cfg.snoozedUntilMs > 0 ? cfg.snoozedUntilMs : null;

  const makeSuppressed = (
    reason: PomoIdleSuppressReason,
    minsUntil: number = intervalMins
  ): PomoIdleReminderStatus => ({
    activeMonitoring: false,
    suppressReason: reason,
    shiftDateStr,
    intervalMins,
    idleMins: 0,
    minsUntilNextReminder: minsUntil,
    shouldTriggerNow: false,
    snoozedUntilMs,
    untrackedAnchorMs: null,
    workConfirmedAtMs,
  });

  if (!cfg.enabled) return makeSuppressed('DISABLED');
  if (isPomoRunning) return makeSuppressed('POMO_RUNNING');
  if (isOnBreak) return makeSuppressed('ON_BREAK');
  if (isRoutineRunning) return makeSuppressed('ROUTINE_RUNNING');
  if (isRestDay(db, shiftDateStr, lawCfg)) return makeSuppressed('REST_DAY');
  if (cfg.onlyAfterWorkReturn && !todayWorkRec) return makeSuppressed('BEFORE_WORK_RETURN');
  if (snoozedUntilMs && snoozedUntilMs > nowMs) {
    const minsLeft = Math.max(1, Math.ceil((snoozedUntilMs - nowMs) / 60000));
    return makeSuppressed('SNOOZED', minsLeft);
  }
  if (isNowInSleepOrPrepSlot(db, shiftDateStr, nowMs)) {
    return makeSuppressed('SLEEP_OR_PREP');
  }

  let latestFocusLogEnd = 0;
  for (const log of db?.focusSessionLogs || []) {
    if (!log || log.date !== shiftDateStr) continue;
    if (log.activityType === 'WORK_SHIFT') continue;
    const endTs = log.endedAt || 0;
    if (endTs > latestFocusLogEnd && endTs <= nowMs) {
      latestFocusLogEnd = endTs;
    }
  }

  const anchorCandidates = [workConfirmedAtMs || 0, latestFocusLogEnd, lastActivityOverrideMs || 0];
  let lastActivityMs = Math.max(...anchorCandidates);
  if (lastActivityMs <= 0) {
    lastActivityMs = fallbackStartMs > 0 && fallbackStartMs <= nowMs ? fallbackStartMs : nowMs;
  }

  const idleMs = Math.max(0, nowMs - lastActivityMs);
  const idleMins = Math.floor(idleMs / 60000);

  // Nếu vừa hết thời gian Snooze (VD: Hoãn 30p đã hết lúc 19:57) và chưa nhắc kể từ lúc hết snooze -> nhắc ngay!
  const snoozeJustExpired = Boolean(
    snoozedUntilMs &&
      snoozedUntilMs <= nowMs &&
      snoozedUntilMs > lastActivityMs &&
      lastRemindedAtMs < snoozedUntilMs
  );

  const sinceLastRemindMs =
    lastRemindedAtMs > lastActivityMs ? Math.max(0, nowMs - lastRemindedAtMs) : idleMs;

  const shouldTriggerNow =
    idleMs >= intervalMs && (snoozeJustExpired || sinceLastRemindMs >= intervalMs);

  const effectiveElapsedForCountdown = snoozeJustExpired
    ? intervalMs
    : Math.min(idleMs, sinceLastRemindMs);
  const minsUntilNextReminder = shouldTriggerNow
    ? 0
    : Math.max(1, Math.ceil((intervalMs - effectiveElapsedForCountdown) / 60000));

  return {
    activeMonitoring: true,
    suppressReason: null,
    shiftDateStr,
    intervalMins,
    idleMins,
    minsUntilNextReminder,
    shouldTriggerNow,
    snoozedUntilMs,
    untrackedAnchorMs: lastActivityMs,
    workConfirmedAtMs,
  };
}
