import {
  BookEntity,
  BookStatus,
  DailyStrikeTodoEntity,
  MonkDatabaseSchema,
  RitualGroupEntity,
} from '../types/models';
import { shiftDateStr } from './mountainLaws';

export interface BookCoverPalette {
  id: string;
  label: string;
  bg: string;
  accent: string;
}

export const BOOK_COVER_PALETTES: BookCoverPalette[] = [
  { id: 'jade', label: 'Ngọc Bích', bg: 'linear-gradient(160deg, #1b4d3e, #0e2821)', accent: '#7dbfa8' },
  { id: 'crimson', label: 'Chu Sa', bg: 'linear-gradient(160deg, #6e1f1c, #2f0d0c)', accent: '#ff8a80' },
  { id: 'gold', label: 'Hoàng Kim', bg: 'linear-gradient(160deg, #614815, #291e09)', accent: '#f0c878' },
  { id: 'indigo', label: 'Chàm Cổ', bg: 'linear-gradient(160deg, #1b365d, #0d1a2e)', accent: '#80deea' },
  { id: 'plum', label: 'Tử Đằng', bg: 'linear-gradient(160deg, #4a235a, #21102a)', accent: '#ce93d8' },
  { id: 'ink', label: 'Mặc Thủy', bg: 'linear-gradient(160deg, #2c3539, #14181a)', accent: '#cfd8dc' },
];

export const BOOK_STATUS_META: Record<
  BookStatus,
  { label: string; shortLabel: string; icon: string; color: string }
> = {
  READING: {
    label: '📖 Đang Đọc',
    shortLabel: 'Đang đọc',
    icon: '📖',
    color: '#7dbfa8',
  },
  WANT_TO_READ: {
    label: '🔖 Lưu Đọc Sau',
    shortLabel: 'Đọc sau',
    icon: '🔖',
    color: '#f0c878',
  },
  COMPLETED: {
    label: '🏆 Đã Đọc Xong',
    shortLabel: 'Đã xong',
    icon: '🏆',
    color: '#81c784',
  },
  PAUSED: {
    label: '⏸ Tạm Dừng',
    shortLabel: 'Tạm dừng',
    icon: '⏸',
    color: '#b0bec5',
  },
};

export interface ReadingDayHistoryPoint {
  date: string;
  pages: number;
  mins: number;
  hitGoal: boolean;
}

export interface ReadingLibraryStats {
  totalBooks: number;
  readingCount: number;
  wantToReadCount: number;
  completedCount: number;
  pausedCount: number;
  todayPages: number;
  todayMins: number;
  dailyGoalPages: number;
  dailyGoalMins: number;
  todayPagesPct: number;
  todayMinsPct: number;
  todayGoalReached: boolean;
  readingStreakDays: number;
  totalPagesReadAllTime: number;
  totalHighlightsCount: number;
  last14Days: ReadingDayHistoryPoint[];
}

export function getBookCoverPalette(coverColor?: string): BookCoverPalette {
  return BOOK_COVER_PALETTES.find((p) => p.id === coverColor) || BOOK_COVER_PALETTES[0];
}

export function computeBookProgressPct(
  book: Pick<BookEntity, 'currentPage' | 'totalPages'>
): number {
  const total = Math.max(0, Math.round(book.totalPages || 0));
  if (total <= 0) return 0;
  const current = Math.max(0, Math.min(total, Math.round(book.currentPage || 0)));
  return Math.round((current / total) * 100);
}

export function computeReadingLibraryStats(
  db: MonkDatabaseSchema,
  todayStr: string
): ReadingLibraryStats {
  const books = db.books || [];
  const logs = db.bookReadingLogs || [];
  const dailyGoalPages = Math.max(1, Math.round(db.readingDailyGoalPages || 15));
  const dailyGoalMins = Math.max(5, Math.round(db.readingDailyGoalMins || 20));

  let readingCount = 0;
  let wantToReadCount = 0;
  let completedCount = 0;
  let pausedCount = 0;
  let totalHighlightsCount = 0;

  for (const b of books) {
    if (b.status === 'READING') readingCount += 1;
    else if (b.status === 'WANT_TO_READ') wantToReadCount += 1;
    else if (b.status === 'COMPLETED') completedCount += 1;
    else if (b.status === 'PAUSED') pausedCount += 1;
    totalHighlightsCount += (b.highlights || []).length;
  }

  const byDate = new Map<string, { pages: number; mins: number }>();
  let totalPagesReadAllTime = 0;
  for (const log of logs) {
    const pages = Math.max(0, Math.round(log.pagesRead || 0));
    const mins = Math.max(0, Math.round(log.durationMins || 0));
    totalPagesReadAllTime += pages;
    const prev = byDate.get(log.date) || { pages: 0, mins: 0 };
    byDate.set(log.date, { pages: prev.pages + pages, mins: prev.mins + mins });
  }

  const todayEntry = byDate.get(todayStr) || { pages: 0, mins: 0 };
  const todayPages = todayEntry.pages;
  const todayMins = todayEntry.mins;
  const todayPagesPct = Math.min(100, Math.round((todayPages / dailyGoalPages) * 100));
  const todayMinsPct = Math.min(100, Math.round((todayMins / dailyGoalMins) * 100));
  const todayGoalReached = todayPages >= dailyGoalPages || todayMins >= dailyGoalMins;

  // Reading streak: consecutive days with >0 pages or >0 mins (if today has 0 yet, check from yesterday)
  let readingStreakDays = 0;
  const hasTodayActivity = todayPages > 0 || todayMins > 0;
  let cursor = hasTodayActivity ? todayStr : shiftDateStr(todayStr, -1);
  for (let i = 0; i < 365; i++) {
    const entry = byDate.get(cursor);
    if (entry && (entry.pages > 0 || entry.mins > 0)) {
      readingStreakDays += 1;
      cursor = shiftDateStr(cursor, -1);
    } else {
      break;
    }
  }

  const last14Days: ReadingDayHistoryPoint[] = [];
  for (let offset = -13; offset <= 0; offset++) {
    const d = shiftDateStr(todayStr, offset);
    const e = byDate.get(d) || { pages: 0, mins: 0 };
    last14Days.push({
      date: d,
      pages: e.pages,
      mins: e.mins,
      hitGoal: e.pages >= dailyGoalPages || e.mins >= dailyGoalMins,
    });
  }

  return {
    totalBooks: books.length,
    readingCount,
    wantToReadCount,
    completedCount,
    pausedCount,
    todayPages,
    todayMins,
    dailyGoalPages,
    dailyGoalMins,
    todayPagesPct,
    todayMinsPct,
    todayGoalReached,
    readingStreakDays,
    totalPagesReadAllTime,
    totalHighlightsCount,
    last14Days,
  };
}

const STATUS_SORT_WEIGHT: Record<BookStatus, number> = {
  READING: 0,
  WANT_TO_READ: 1,
  PAUSED: 2,
  COMPLETED: 3,
};

export function filterAndSortBooks(
  books: BookEntity[],
  opts: { statusFilter: 'ALL' | BookStatus; searchQuery: string }
): BookEntity[] {
  const q = (opts.searchQuery || '').trim().toLowerCase();
  return [...books]
    .filter((b) => {
      if (opts.statusFilter !== 'ALL' && b.status !== opts.statusFilter) return false;
      if (!q) return true;
      const highlightText = (b.highlights || []).map((h) => h.content).join(' ');
      const hay = `${b.title} ${b.author || ''} ${b.category || ''} ${b.whyRead || ''} ${highlightText}`.toLowerCase();
      return hay.includes(q);
    })
    .sort((a, b) => {
      const wDiff = STATUS_SORT_WEIGHT[a.status] - STATUS_SORT_WEIGHT[b.status];
      if (wDiff !== 0) return wDiff;
      return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
    });
}

export function normalizeVietnameseForMatch(raw: string): string {
  return String(raw || '')
    .toLowerCase()
    .replace(/đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isReadingRitualTitle(title: string): boolean {
  const norm = normalizeVietnameseForMatch(title);
  if (!norm) return false;
  if (norm.includes('doc sach')) return true;
  if (/\bread(ing)?\s+book/.test(norm)) return true;
  if (/\bdaily\s+read(ing)?\b/.test(norm)) return true;
  return false;
}

export interface MatchedReadingRitualInfo {
  groupId: string;
  groupTitle: string;
  itemId: string;
  itemTitle: string;
  completedToday: boolean;
}

export function findMatchingReadingRituals(
  db: Pick<MonkDatabaseSchema, 'ritualGroups'>,
  todayStr: string
): MatchedReadingRitualInfo[] {
  const results: MatchedReadingRitualInfo[] = [];
  for (const grp of db.ritualGroups || []) {
    for (const item of grp.items || []) {
      if (isReadingRitualTitle(item.title)) {
        results.push({
          groupId: grp.id,
          groupTitle: grp.title,
          itemId: item.id,
          itemTitle: item.title,
          completedToday: Boolean(item.completedDates?.[todayStr]),
        });
      }
    }
  }
  return results;
}

export function autoTickReadingRitualsForDate(
  ritualGroups: RitualGroupEntity[] | undefined,
  dateStr: string,
  nowMs: number = Date.now()
): { nextRitualGroups: RitualGroupEntity[]; newlyTickedTitles: string[] } {
  const list = ritualGroups || [];
  const newlyTickedTitles: string[] = [];
  let anyChanged = false;

  const nextRitualGroups = list.map((grp) => {
    let grpChanged = false;
    const nextItems = (grp.items || []).map((item) => {
      if (!isReadingRitualTitle(item.title)) return item;
      if (item.completedDates?.[dateStr]) return item;
      grpChanged = true;
      anyChanged = true;
      newlyTickedTitles.push(item.title.split('\n')[0].trim());
      return {
        ...item,
        completedDates: {
          ...(item.completedDates || {}),
          [dateStr]: nowMs,
        },
      };
    });
    return grpChanged ? { ...grp, items: nextItems } : grp;
  });

  return {
    nextRitualGroups: anyChanged ? nextRitualGroups : list,
    newlyTickedTitles,
  };
}

export function findLinkedBookForStrike(
  strike: Pick<DailyStrikeTodoEntity, 'linkedBookId' | 'title'> | null | undefined,
  books: BookEntity[] | undefined
): BookEntity | null {
  if (!strike || !books || books.length === 0) return null;
  if (strike.linkedBookId) {
    const exact = books.find((b) => b.id === strike.linkedBookId);
    if (exact) return exact;
  }
  const cleanStrikeTitle = String(strike.title || '').trim();
  const matchPrefix = /^(?:📖\s*)?đọc\s+sách\s*:\s*(.+)$/i.exec(cleanStrikeTitle);
  if (matchPrefix && matchPrefix[1]) {
    const needle = normalizeVietnameseForMatch(matchPrefix[1]);
    if (needle) {
      const byTitle = books.find(
        (b) => normalizeVietnameseForMatch(b.title.split('\n')[0]) === needle
      );
      if (byTitle) return byTitle;
    }
  }
  return null;
}

export type BookFileKind = 'PDF' | 'TEXT' | 'HTML' | 'OTHER';

export function detectBookFileKind(fileName?: string, mime?: string): BookFileKind {
  const lowerName = String(fileName || '').toLowerCase();
  const lowerMime = String(mime || '').toLowerCase();
  if (lowerMime.includes('pdf') || lowerName.endsWith('.pdf')) return 'PDF';
  if (
    lowerMime.startsWith('text/plain') ||
    lowerMime.includes('markdown') ||
    lowerName.endsWith('.txt') ||
    lowerName.endsWith('.md') ||
    lowerName.endsWith('.markdown')
  ) {
    return 'TEXT';
  }
  if (
    lowerMime.includes('text/html') ||
    lowerName.endsWith('.html') ||
    lowerName.endsWith('.htm')
  ) {
    return 'HTML';
  }
  return 'OTHER';
}

export function formatBookFileSize(bytes?: number): string {
  const b = Number(bytes || 0);
  if (!Number.isFinite(b) || b <= 0) return '';
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${(b / (1024 * 1024)).toFixed(1)} MB`;
}

export function normalizeExternalWebUrl(raw?: string): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    // Disallow javascript:, data:, file:, vbscript:, etc.
    return '';
  }
  if (trimmed.includes('.') && !trimmed.includes(' ')) {
    return `https://${trimmed}`;
  }
  return '';
}
