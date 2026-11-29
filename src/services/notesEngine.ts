import {
  BookEntity,
  DiaryMood,
  DiaryNoteEntity,
  MindsetDomain,
  MindsetMasteryStage,
  MindsetNoteEntity,
  MindsetSourceType,
  MonkDatabaseSchema,
  NotesHubData,
  OptimizationCategory,
  OptimizationNoteEntity,
  OptimizationStatus,
  SIDE_QUEST_GOAL_ID,
} from '../types/models';

/* =============================================================================
   METADATA CATALOGS — DIARY, MINDSET, HACKS & TEMPLATES
   ============================================================================= */

export const DIARY_MOOD_META: Record<
  DiaryMood,
  { emoji: string; label: string; shortLabel: string; color: string; bg: string }
> = {
  RADIANT: {
    emoji: '🌟',
    label: 'Rực rỡ & Biết ơn',
    shortLabel: 'Rực rỡ',
    color: '#f0c878',
    bg: 'rgba(240, 200, 120, 0.16)',
  },
  CALM: {
    emoji: '😌',
    label: 'Bình an & Vững tâm',
    shortLabel: 'Bình an',
    color: '#7DBFA8',
    bg: 'rgba(91, 174, 147, 0.16)',
  },
  NEUTRAL: {
    emoji: '😐',
    label: 'Bình thường',
    shortLabel: 'Ổn định',
    color: '#90a4ae',
    bg: 'rgba(144, 164, 174, 0.16)',
  },
  TIRED: {
    emoji: '😔',
    label: 'Mệt mỏi / Trầm lắng',
    shortLabel: 'Trầm lắng',
    color: '#9fa8da',
    bg: 'rgba(159, 168, 218, 0.16)',
  },
  STRESSED: {
    emoji: '🔥',
    label: 'Căng thẳng / Bức bối',
    shortLabel: 'Căng thẳng',
    color: '#ff8a80',
    bg: 'rgba(255, 138, 128, 0.16)',
  },
};

export interface DiaryTemplatePreset {
  id: string;
  icon: string;
  label: string;
  desc: string;
  defaultTitle: string;
  body: string;
}

export const DIARY_TEMPLATES: DiaryTemplatePreset[] = [
  {
    id: 'FREE',
    icon: '📝',
    label: 'Trang trắng tự do',
    desc: 'Viết thoải mái theo dòng cảm xúc không khuôn mẫu.',
    defaultTitle: '',
    body: '',
  },
  {
    id: 'EVENING_REVIEW',
    icon: '🌙',
    label: 'Tổng kết cuối ngày',
    desc: 'Chuyện đáng nhớ • Điều làm tốt • Điều cải thiện ngày mai.',
    defaultTitle: 'Tổng kết ngày hôm nay',
    body: [
      '## ✨ Điểm sáng hôm nay',
      '- ',
      '',
      '## 🧩 Chuyện chưa ổn / Bài học rút ra',
      '- ',
      '',
      '## 🎯 Ngày mai mình sẽ làm khác đi điều gì?',
      '- [ ] ',
    ].join('\n'),
  },
  {
    id: 'GRATITUDE',
    icon: '🙏',
    label: '3 Điều Biết Ơn',
    desc: 'Nuôi dưỡng sự đủ đầy và góc nhìn tích cực.',
    defaultTitle: 'Những điều khiến mình biết ơn hôm nay',
    body: [
      '## 🙏 3 điều nhỏ bé mình biết ơn hôm nay',
      '1. ',
      '2. ',
      '3. ',
      '',
      '## 💛 Khoảnh khắc khiến mình mỉm cười',
      '> ',
    ].join('\n'),
  },
  {
    id: 'BRAIN_DUMP',
    icon: '🌊',
    label: 'Xả não & Gỡ rối',
    desc: 'Viết hết mọi áp lực, lo âu ra giấy để đầu óc nhẹ bẫng.',
    defaultTitle: 'Gỡ rối suy nghĩ & Xả áp lực',
    body: [
      '## 🌪️ Điều gì đang đè nặng trong đầu mình lúc này?',
      '',
      '',
      '## 🔍 Thứ nào mình kiểm soát được, thứ nào không?',
      '- **Kiểm soát được:** ',
      '- **Cần buông bỏ:** ',
      '',
      '## ⚡ 1 bước nhỏ nhất mình có thể làm ngay',
      '- [ ] ',
    ].join('\n'),
  },
];

export const DAILY_WRITING_PROMPTS: string[] = [
  'Hôm nay có khoảnh khắc nào nhỏ bé nhưng khiến bạn thấy cuộc sống đáng giá không?',
  'Nếu gặp lại chính mình của 1 năm trước, hôm nay bạn sẽ kể cho họ điều gì?',
  'Điều gì hôm nay đã hút năng lượng của bạn nhiều nhất — và điều gì nạp năng lượng cho bạn?',
  'Hôm nay bạn đã né tránh việc gì? Vì sao?',
  'Có một cuộc trò chuyện hay một câu nói nào hôm nay khiến bạn phải suy nghĩ lại không?',
  'Nếu chỉ được giữ lại 1 ký ức duy nhất của ngày hôm nay, đó sẽ là gì?',
  'Điều gì bạn đang làm theo thói quen cũ dù biết nó không còn phù hợp nữa?',
  'Hôm nay bạn đã tự hào về bản thân ở điểm nhỏ nào — dù không ai nhìn thấy?',
  'Nỗi lo lớn nhất trong đầu bạn tuần này liệu 6 tháng nữa còn quan trọng không?',
  'Bạn học được điều gì mới về chính con người mình trong tuần này?',
];

export const MINDSET_SOURCE_META: Record<
  MindsetSourceType,
  { icon: string; label: string; shortLabel: string; color: string }
> = {
  SELF_INSIGHT: {
    icon: '⚡',
    label: 'Tự Ngộ Ra (Trải nghiệm thực tế)',
    shortLabel: 'Tự ngộ ra',
    color: '#f0c878',
  },
  BOOK: {
    icon: '📚',
    label: 'Đọc Sách (Trích dẫn & Đúc kết)',
    shortLabel: 'Từ sách',
    color: '#7DBFA8',
  },
  PERSON: {
    icon: '🗣️',
    label: 'Nghe Từ Người Khác (Mentor / Bạn bè / Cao nhân)',
    shortLabel: 'Từ người khác',
    color: '#64b5f6',
  },
  MEDIA: {
    icon: '🎧',
    label: 'Podcast / Video / Bài Viết',
    shortLabel: 'Podcast & Video',
    color: '#ce93d8',
  },
};

export const MINDSET_DOMAIN_META: Record<
  MindsetDomain,
  { icon: string; label: string; shortLabel: string; color: string }
> = {
  SELF_PSYCHOLOGY: {
    icon: '🧠',
    label: 'Tâm Lý & Làm Chủ Bản Thân',
    shortLabel: 'Tâm lý',
    color: '#ce93d8',
  },
  CAREER_DISCIPLINE: {
    icon: '🚀',
    label: 'Công Việc, Học Tập & Kỷ Luật',
    shortLabel: 'Công việc & Kỷ luật',
    color: '#7DBFA8',
  },
  MONEY_WEALTH: {
    icon: '💰',
    label: 'Tài Chính, Kinh Doanh & Đầu Tư',
    shortLabel: 'Tài chính',
    color: '#f0c878',
  },
  RELATIONSHIPS: {
    icon: '🤝',
    label: 'Giao Tiếp, Ứng Xử & Quan Hệ',
    shortLabel: 'Quan hệ',
    color: '#64b5f6',
  },
  HEALTH_LIFESTYLE: {
    icon: '❤️',
    label: 'Sức Khỏe, Năng Lượng & Lối Sống',
    shortLabel: 'Sức khỏe',
    color: '#ff8a80',
  },
  PHILOSOPHY: {
    icon: '🧭',
    label: 'Triết Lý Sống & Góc Nhìn Đời',
    shortLabel: 'Triết lý sống',
    color: '#ffb74d',
  },
};

export const MINDSET_MASTERY_META: Record<
  MindsetMasteryStage,
  { icon: string; label: string; nextLabel: string; color: string }
> = {
  NEW: {
    icon: '🌱',
    label: 'Mới ghi nhận',
    nextLabel: 'Chuyển sang Đang thực hành',
    color: '#90a4ae',
  },
  PRACTICING: {
    icon: '🔥',
    label: 'Đang thực hành',
    nextLabel: 'Nâng lên Đã thấm nhuần',
    color: '#f0c878',
  },
  INTERNALIZED: {
    icon: '💎',
    label: 'Đã thấm nhuần',
    nextLabel: 'Giữ vững (Ôn lại)',
    color: '#7DBFA8',
  },
};

export const HACK_CATEGORY_META: Record<
  OptimizationCategory,
  { icon: string; label: string; shortLabel: string; color: string; desc: string }
> = {
  COMBO_TIME_SAVER: {
    icon: '⚡',
    label: '1 Công Đôi Việc / Tiết Kiệm Thời Gian',
    shortLabel: '1 Công Đôi Việc',
    color: '#f0c878',
    desc: 'Gộp 2 việc song song không xung đột (VD: vừa tập thể dục vừa nghe tiếng Trung).',
  },
  LEARNING_HACK: {
    icon: '🧠',
    label: 'Cách Học Nhanh & Hack Trí Nhớ',
    shortLabel: 'Học Nhanh',
    color: '#7DBFA8',
    desc: 'Mẹo nhớ từ vựng lâu, đọc hiểu nhanh, hệ thống hóa kiến thức siêu tốc.',
  },
  LIFE_TRICK: {
    icon: '🛠️',
    label: 'Trick Cuộc Sống & Tự Động Hóa',
    shortLabel: 'Life Hack',
    color: '#64b5f6',
    desc: 'Mẹo nhỏ cắt bỏ ma sát sinh hoạt hằng ngày, giữ năng lượng cao.',
  },
  IDEA_INSIGHT: {
    icon: '💡',
    label: 'Ý Tưởng & Sáng Kiến Chợt Nảy Ra',
    shortLabel: 'Ý Tưởng',
    color: '#ce93d8',
    desc: 'Bắt ngay ý tưởng dự án, sáng kiến công việc trước khi trôi mất.',
  },
};

export const HACK_STATUS_META: Record<
  OptimizationStatus,
  { icon: string; label: string; color: string }
> = {
  NEW: { icon: '💡', label: 'Mới nảy ra', color: '#90a4ae' },
  TESTING: { icon: '🧪', label: 'Đang thử nghiệm', color: '#f0c878' },
  PROVEN: { icon: '🏆', label: 'Đã kiểm chứng đỉnh', color: '#7DBFA8' },
};

/* =============================================================================
   INITIALIZATION & NORMALIZATION
   ============================================================================= */

export function createDefaultNotesHubData(): NotesHubData {
  return {
    diaryEntries: [],
    mindsetNotes: [],
    privacyDiaryBlur: false,
    customPrompts: [],
  };
}

export function normalizeNotesHubData(raw?: Partial<NotesHubData> | null): NotesHubData {
  const defaults = createDefaultNotesHubData();
  if (!raw || typeof raw !== 'object') return defaults;
  return {
    diaryEntries: Array.isArray(raw.diaryEntries) ? raw.diaryEntries : [],
    mindsetNotes: Array.isArray(raw.mindsetNotes) ? raw.mindsetNotes : [],
    privacyDiaryBlur: Boolean(raw.privacyDiaryBlur),
    customPrompts: Array.isArray(raw.customPrompts) ? raw.customPrompts : [],
  };
}

/* =============================================================================
   TAGS, DATES & MARKDOWN CHECKBOX HELPERS
   ============================================================================= */

export function parseTagsInput(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of raw.split(/[,;\n]+/)) {
    const clean = part.trim().replace(/^#+/, '').replace(/\s+/g, '-').toLowerCase();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

export function formatViDateShort(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr || '';
  const [y, m, d] = dateStr.slice(0, 10).split('-');
  return `${d}/${m}/${y}`;
}

export function formatViDateWithWeekday(dateStr: string): string {
  if (!dateStr || dateStr.length < 10) return dateStr || '';
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1, 12);
  const weekdays = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return `${weekdays[dt.getDay()]}, ${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
}

export function timestampToDateStr(ms: number): string {
  const dt = new Date(ms || Date.now());
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function shiftDateDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, (d || 1) + deltaDays));
  const yy = dt.getUTCFullYear();
  const mm = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(dt.getUTCDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

/**
 * Toggles the N-th markdown task list checkbox (`- [ ]` <-> `- [x]`) directly in content string.
 */
export function toggleMarkdownCheckboxAtIndex(markdown: string, targetIndex: number): string {
  let idx = 0;
  return markdown.replace(/^(\s*[-*]\s+)\[([ xX])\]/gm, (match, prefix, state) => {
    if (idx++ !== targetIndex) return match;
    const nextMark = state.toLowerCase() === 'x' ? ' ' : 'x';
    return `${prefix}[${nextMark}]`;
  });
}

/* =============================================================================
   ANALYTICS: STREAK, HEATMAP, TAG INDEX, ON THIS DAY, SERENDIPITY, RELATED
   ============================================================================= */

export interface DiaryStreakStats {
  currentStreak: number;
  longestStreak: number;
  totalDaysWritten: number;
  wroteToday: boolean;
}

export function computeDiaryStreak(
  diaryEntries: DiaryNoteEntity[],
  todayStr: string
): DiaryStreakStats {
  const dateSet = new Set<string>();
  for (const e of diaryEntries || []) {
    if (e?.date && /^\d{4}-\d{2}-\d{2}/.test(e.date)) {
      dateSet.add(e.date.slice(0, 10));
    }
  }
  if (dateSet.size === 0) {
    return { currentStreak: 0, longestStreak: 0, totalDaysWritten: 0, wroteToday: false };
  }

  const wroteToday = dateSet.has(todayStr);
  let currentStreak = 0;
  let cursor = wroteToday ? todayStr : shiftDateDays(todayStr, -1);
  while (dateSet.has(cursor)) {
    currentStreak++;
    cursor = shiftDateDays(cursor, -1);
  }

  const sorted = Array.from(dateSet).sort();
  let longestStreak = 0;
  let run = 0;
  let prev: string | null = null;
  for (const ds of sorted) {
    if (prev && shiftDateDays(prev, 1) === ds) {
      run++;
    } else {
      run = 1;
    }
    if (run > longestStreak) longestStreak = run;
    prev = ds;
  }

  return {
    currentStreak,
    longestStreak,
    totalDaysWritten: dateSet.size,
    wroteToday,
  };
}

export interface NotesHeatmapCell {
  date: string;
  diaryCount: number;
  mindsetCount: number;
  hackCount: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export function computeNotesActivityHeatmap(
  diaryEntries: DiaryNoteEntity[],
  mindsetNotes: MindsetNoteEntity[],
  optNotes: OptimizationNoteEntity[],
  todayStr: string,
  daysCount: number = 84
): NotesHeatmapCell[] {
  const map = new Map<string, { d: number; m: number; h: number }>();
  const bump = (ds: string, key: 'd' | 'm' | 'h') => {
    if (!ds || ds.length < 10) return;
    const k = ds.slice(0, 10);
    const cur = map.get(k) || { d: 0, m: 0, h: 0 };
    cur[key] += 1;
    map.set(k, cur);
  };

  for (const d of diaryEntries || []) bump(d.date, 'd');
  for (const m of mindsetNotes || []) bump(timestampToDateStr(m.createdAt), 'm');
  for (const h of optNotes || []) bump(timestampToDateStr(h.createdAt), 'h');

  const cells: NotesHeatmapCell[] = [];
  for (let i = daysCount - 1; i >= 0; i--) {
    const ds = shiftDateDays(todayStr, -i);
    const info = map.get(ds) || { d: 0, m: 0, h: 0 };
    const total = info.d + info.m + info.h;
    const level: 0 | 1 | 2 | 3 | 4 =
      total === 0 ? 0 : total === 1 ? 1 : total === 2 ? 2 : total <= 4 ? 3 : 4;
    cells.push({
      date: ds,
      diaryCount: info.d,
      mindsetCount: info.m,
      hackCount: info.h,
      total,
      level,
    });
  }
  return cells;
}

export interface TagSummaryItem {
  tag: string;
  total: number;
  diaryCount: number;
  mindsetCount: number;
  hackCount: number;
}

export function computeAllTagsIndex(
  diaryEntries: DiaryNoteEntity[],
  mindsetNotes: MindsetNoteEntity[],
  optNotes: OptimizationNoteEntity[]
): TagSummaryItem[] {
  const map = new Map<string, TagSummaryItem>();
  const addTags = (tags: string[] | undefined, field: 'diaryCount' | 'mindsetCount' | 'hackCount') => {
    if (!Array.isArray(tags)) return;
    for (const raw of tags) {
      const tag = String(raw || '').trim().toLowerCase();
      if (!tag) continue;
      const item = map.get(tag) || {
        tag,
        total: 0,
        diaryCount: 0,
        mindsetCount: 0,
        hackCount: 0,
      };
      item[field] += 1;
      item.total += 1;
      map.set(tag, item);
    }
  };

  for (const d of diaryEntries || []) addTags(d.tags, 'diaryCount');
  for (const m of mindsetNotes || []) addTags(m.tags, 'mindsetCount');
  for (const h of optNotes || []) addTags(h.tags, 'hackCount');

  return Array.from(map.values()).sort((a, b) => b.total - a.total || a.tag.localeCompare(b.tag));
}

export function findOnThisDayDiaries(
  diaryEntries: DiaryNoteEntity[],
  todayStr: string
): DiaryNoteEntity[] {
  const todayMonthDay = todayStr.slice(5, 10); // MM-DD
  const todayDay = todayStr.slice(8, 10); // DD
  return (diaryEntries || [])
    .filter((e) => {
      if (!e?.date || e.date.slice(0, 10) >= todayStr) return false;
      const md = e.date.slice(5, 10);
      const dd = e.date.slice(8, 10);
      // Same calendar day of a previous year OR exact same day-of-month in an earlier month
      return md === todayMonthDay || dd === todayDay;
    })
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3);
}

export interface DailySerendipityResult {
  mindset: MindsetNoteEntity | null;
  hack: OptimizationNoteEntity | null;
  prompt: string;
}

export function computeDailySerendipity(
  mindsetNotes: MindsetNoteEntity[],
  optNotes: OptimizationNoteEntity[],
  todayStr: string,
  shuffleSeed: number = 0
): DailySerendipityResult {
  let dayHash = shuffleSeed * 31;
  for (let i = 0; i < todayStr.length; i++) {
    dayHash = (dayHash * 33 + todayStr.charCodeAt(i)) >>> 0;
  }

  const mindset =
    mindsetNotes && mindsetNotes.length > 0
      ? mindsetNotes[dayHash % mindsetNotes.length]
      : null;

  const hack =
    optNotes && optNotes.length > 0
      ? optNotes[(dayHash + 7) % optNotes.length]
      : null;

  const prompt = DAILY_WRITING_PROMPTS[(dayHash + 3) % DAILY_WRITING_PROMPTS.length];

  return { mindset, hack, prompt };
}

export interface RelatedNoteRef {
  kind: 'DIARY' | 'MINDSET' | 'HACK';
  id: string;
  title: string;
  sharedTags: string[];
  subtitle: string;
}

export function findRelatedNotes(
  targetTags: string[] | undefined,
  excludeId: string,
  diaryEntries: DiaryNoteEntity[],
  mindsetNotes: MindsetNoteEntity[],
  optNotes: OptimizationNoteEntity[],
  limit: number = 5
): RelatedNoteRef[] {
  const tagSet = new Set((targetTags || []).map((t) => t.toLowerCase()));
  if (tagSet.size === 0) return [];
  const results: RelatedNoteRef[] = [];

  for (const d of diaryEntries || []) {
    if (d.id === excludeId) continue;
    const shared = (d.tags || []).filter((t) => tagSet.has(t.toLowerCase()));
    if (shared.length > 0) {
      results.push({
        kind: 'DIARY',
        id: d.id,
        title: d.title || `Nhật ký ${formatViDateShort(d.date)}`,
        sharedTags: shared,
        subtitle: `📖 Nhật ký • ${formatViDateShort(d.date)}`,
      });
    }
  }
  for (const m of mindsetNotes || []) {
    if (m.id === excludeId) continue;
    const shared = (m.tags || []).filter((t) => tagSet.has(t.toLowerCase()));
    if (shared.length > 0) {
      results.push({
        kind: 'MINDSET',
        id: m.id,
        title: m.title,
        sharedTags: shared,
        subtitle: `🧠 Tư duy • ${MINDSET_DOMAIN_META[m.domain]?.shortLabel || 'Tư duy'}`,
      });
    }
  }
  for (const h of optNotes || []) {
    if (h.id === excludeId) continue;
    const shared = (h.tags || []).filter((t) => tagSet.has(t.toLowerCase()));
    if (shared.length > 0) {
      results.push({
        kind: 'HACK',
        id: h.id,
        title: h.title,
        sharedTags: shared,
        subtitle: `💡 Bí kíp • ${HACK_CATEGORY_META[h.category]?.shortLabel || 'Mẹo'}`,
      });
    }
  }

  return results
    .sort((a, b) => b.sharedTags.length - a.sharedTags.length)
    .slice(0, limit);
}

/* =============================================================================
   CROSS-APP BRIDGES WITH MONK (DAY CONTEXT & BOOK HIGHLIGHTS IMPORT)
   ============================================================================= */

export interface MonkDayContextSummary {
  completedStrikesCount: number;
  completedSideQuestsCount: number;
  totalPomoMins: number;
  topCompletedTitles: string[];
}

export function computeMonkDayContext(
  db: MonkDatabaseSchema,
  dateStr: string
): MonkDayContextSummary {
  let completedStrikesCount = 0;
  let completedSideQuestsCount = 0;
  const topCompletedTitles: string[] = [];

  for (const s of db.dailyStrikes || []) {
    if (s.date !== dateStr || s.status !== 'COMPLETED') continue;
    if (s.goalId === SIDE_QUEST_GOAL_ID) {
      completedSideQuestsCount++;
    } else {
      completedStrikesCount++;
      if (topCompletedTitles.length < 3) topCompletedTitles.push(s.title);
    }
  }

  let totalPomoMins = 0;
  for (const log of db.focusSessionLogs || []) {
    if (log.date === dateStr) {
      totalPomoMins += Math.max(0, Number(log.durationMins) || 0);
    }
  }

  return {
    completedStrikesCount,
    completedSideQuestsCount,
    totalPomoMins: Math.round(totalPomoMins),
    topCompletedTitles,
  };
}

export interface UnimportedBookHighlight {
  bookId: string;
  bookTitle: string;
  author: string;
  highlightId: string;
  content: string;
  pageNumber?: number;
  createdAt: number;
}

export function extractUnimportedBookHighlights(
  books: BookEntity[] | undefined,
  existingMindsets: MindsetNoteEntity[]
): UnimportedBookHighlight[] {
  const existingQuotes = new Set(
    (existingMindsets || []).map((m) => m.coreQuote.trim().toLowerCase())
  );
  const candidates: UnimportedBookHighlight[] = [];

  for (const bk of books || []) {
    for (const hl of bk.highlights || []) {
      const text = (hl.content || '').trim();
      if (!text) continue;
      if (existingQuotes.has(text.toLowerCase())) continue;
      candidates.push({
        bookId: bk.id,
        bookTitle: bk.title,
        author: bk.author || '',
        highlightId: hl.id,
        content: text,
        pageNumber: hl.page,
        createdAt: hl.createdAt || Date.now(),
      });
    }
  }
  return candidates.sort((a, b) => b.createdAt - a.createdAt);
}

/* =============================================================================
   MARKDOWN & JSON PORTABLE EXPORT / IMPORT
   ============================================================================= */

export function buildSingleNoteMarkdown(
  kind: 'DIARY' | 'MINDSET' | 'HACK',
  item: DiaryNoteEntity | MindsetNoteEntity | OptimizationNoteEntity
): string {
  if (kind === 'DIARY') {
    const d = item as DiaryNoteEntity;
    const mood = DIARY_MOOD_META[d.mood];
    const lines = [
      `# ${d.title || `Nhật ký ${d.date}`}`,
      `- **Ngày:** ${d.date}`,
      `- **Tâm trạng:** ${mood.emoji} ${mood.label}${d.energyLevel ? ` • Năng lượng: ${d.energyLevel}/5` : ''}`,
      ...(d.tags.length > 0 ? [`- **Tags:** ${d.tags.map((t) => `#${t}`).join(' ')}`] : []),
      '',
      ...(d.highlightOfDay ? [`> ✨ **Điểm nhấn trong ngày:** ${d.highlightOfDay}`, ''] : []),
      d.content || '',
    ];
    if (d.gratitudeItems && d.gratitudeItems.filter(Boolean).length > 0) {
      lines.push('', '## 🙏 Biết ơn hôm nay');
      d.gratitudeItems.filter(Boolean).forEach((g, idx) => lines.push(`${idx + 1}. ${g}`));
    }
    return lines.join('\n').trim() + '\n';
  }

  if (kind === 'MINDSET') {
    const m = item as MindsetNoteEntity;
    const src = MINDSET_SOURCE_META[m.sourceType];
    const dom = MINDSET_DOMAIN_META[m.domain];
    const lines = [
      `# ${m.title}`,
      `- **Nguồn:** ${src.icon} ${src.shortLabel}${m.sourceName ? ` — ${m.sourceName}` : ''}`,
      `- **Lĩnh vực:** ${dom.icon} ${dom.label}`,
      `- **Độ thấm:** ${MINDSET_MASTERY_META[m.masteryStage].icon} ${MINDSET_MASTERY_META[m.masteryStage].label}`,
      ...(m.tags.length > 0 ? [`- **Tags:** ${m.tags.map((t) => `#${t}`).join(' ')}`] : []),
      '',
      `> 💎 **Tư duy cốt lõi:** ${m.coreQuote}`,
      '',
      m.elaboration || '',
      ...(m.actionableTakeaway
        ? ['', '## 🎯 Áp dụng vào bản thân', m.actionableTakeaway]
        : []),
    ];
    return lines.join('\n').trim() + '\n';
  }

  const h = item as OptimizationNoteEntity;
  const cat = HACK_CATEGORY_META[h.category];
  const lines = [
    `# ${h.title}`,
    `- **Nhóm:** ${cat.icon} ${cat.label}`,
    ...(h.timeSavedHint ? [`- **Lợi ích / Tiết kiệm:** ${h.timeSavedHint}`] : []),
    `- **Đã áp dụng:** ${h.appliedCount || 0} lần`,
    ...(h.tags && h.tags.length > 0 ? [`- **Tags:** ${h.tags.map((t) => `#${t}`).join(' ')}`] : []),
    '',
    h.content || '',
  ];
  return lines.join('\n').trim() + '\n';
}

export function buildFullMindVaultMarkdown(
  notesHub: NotesHubData,
  optNotes: OptimizationNoteEntity[]
): string {
  const sections: string[] = [
    '# 🧠 MINDVAULT — KHO NHẬT KÝ, TƯ DUY & BÍ KÍP CÁ NHÂN',
    `_Xuất ngày ${timestampToDateStr(Date.now())}_`,
    '',
    '---',
    '',
    '## 📖 1. NHẬT KÝ ĐỜI SỐNG',
    '',
  ];

  const sortedDiaries = [...(notesHub.diaryEntries || [])].sort((a, b) =>
    b.date.localeCompare(a.date)
  );
  if (sortedDiaries.length === 0) sections.push('_Chưa có nhật ký nào._\n');
  for (const d of sortedDiaries) {
    sections.push(buildSingleNoteMarkdown('DIARY', d), '---\n');
  }

  sections.push('## 🧠 2. KHO TƯ DUY & NGỘ RA', '');
  if (!notesHub.mindsetNotes?.length) sections.push('_Chưa có tư duy nào._\n');
  for (const m of notesHub.mindsetNotes || []) {
    sections.push(buildSingleNoteMarkdown('MINDSET', m), '---\n');
  }

  sections.push('## 💡 3. MẸO, BÍ KÍP & Ý TƯỞNG', '');
  if (!optNotes?.length) sections.push('_Chưa có bí kíp nào._\n');
  for (const h of optNotes || []) {
    sections.push(buildSingleNoteMarkdown('HACK', h), '---\n');
  }

  return sections.join('\n');
}

export interface MindVaultBackupPayload {
  version: 1;
  exportedAt: string;
  notesHub: NotesHubData;
  optimizationNotes: OptimizationNoteEntity[];
}

export function buildMindVaultJsonBackup(
  notesHub: NotesHubData,
  optNotes: OptimizationNoteEntity[]
): string {
  const payload: MindVaultBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    notesHub,
    optimizationNotes: optNotes || [],
  };
  return JSON.stringify(payload, null, 2);
}

export function parseMindVaultJsonBackup(rawText: string): MindVaultBackupPayload | null {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return null;
    const notesHub = normalizeNotesHubData(parsed.notesHub);
    const optimizationNotes = Array.isArray(parsed.optimizationNotes)
      ? parsed.optimizationNotes
      : [];
    if (
      notesHub.diaryEntries.length === 0 &&
      notesHub.mindsetNotes.length === 0 &&
      optimizationNotes.length === 0 &&
      !parsed.notesHub
    ) {
      return null;
    }
    return {
      version: 1,
      exportedAt: typeof parsed.exportedAt === 'string' ? parsed.exportedAt : new Date().toISOString(),
      notesHub,
      optimizationNotes,
    };
  } catch {
    return null;
  }
}
