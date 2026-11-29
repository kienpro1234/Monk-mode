import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dice5,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileText,
  Flame,
  Heart,
  Layers,
  Lightbulb,
  Link2,
  Pin,
  PinOff,
  Plus,
  Search,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Upload,
  Zap,
} from 'lucide-react';
import {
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
  ZoomedPhotoItem,
  ZoomedPhotoPayload,
} from '../types/models';
import { resolveProofImageUrl } from '../services/desktopBridge';
import {
  DIARY_MOOD_META,
  HACK_CATEGORY_META,
  HACK_STATUS_META,
  MINDSET_DOMAIN_META,
  MINDSET_MASTERY_META,
  MINDSET_SOURCE_META,
  UnimportedBookHighlight,
  buildFullMindVaultMarkdown,
  buildMindVaultJsonBackup,
  buildSingleNoteMarkdown,
  computeAllTagsIndex,
  computeDailySerendipity,
  computeDiaryStreak,
  computeMonkDayContext,
  computeNotesActivityHeatmap,
  extractUnimportedBookHighlights,
  findOnThisDayDiaries,
  findRelatedNotes,
  formatViDateShort,
  formatViDateWithWeekday,
  normalizeNotesHubData,
  parseMindVaultJsonBackup,
  parseTagsInput,
  toggleMarkdownCheckboxAtIndex,
} from '../services/notesEngine';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import {
  DiaryEditorModal,
  HackEditorModal,
  ImportBookHighlightsModal,
  MindsetEditorModal,
  MindsetFlashcardModal,
} from '../components/NotesModals';

export type NotesSubTab = 'OVERVIEW' | 'DIARY' | 'MINDSET' | 'HACKS' | 'ARCHIVE';

interface NotesAppViewProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  initialSubTab?: NotesSubTab;
  onPersistDb: (updater: (prev: MonkDatabaseSchema) => MonkDatabaseSchema) => void;
  onPlayWoodenFish: (volume?: number) => void;
  onPlayWoodblockStamp: () => void;
  onShowMessage: (title: string, msg: string, type?: 'danger' | 'info' | 'seal') => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getMonthCalendarDays(monthStr: string): Array<{ dateStr: string; dayNum: number; inMonth: boolean }> {
  const [y, m] = monthStr.split('-').map(Number);
  const firstDt = new Date(y, (m || 1) - 1, 1);
  // Monday-first grid (0 = Mon ... 6 = Sun)
  const startOffset = (firstDt.getDay() + 6) % 7;
  const daysInMonth = new Date(y, m || 1, 0).getDate();
  const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];
  for (let i = 0; i < startOffset; i++) {
    cells.push({ dateStr: '', dayNum: 0, inMonth: false });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const ds = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    cells.push({ dateStr: ds, dayNum: d, inMonth: true });
  }
  return cells;
}

function shiftMonthYm(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1 + delta, 1);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
}

export const NotesAppView: React.FC<NotesAppViewProps> = React.memo(({
  db,
  todayStr,
  initialSubTab = 'OVERVIEW',
  onPersistDb,
  onPlayWoodenFish,
  onPlayWoodblockStamp,
  onShowMessage,
  onZoomPhoto,
}) => {
  const notesHub = useMemo(() => normalizeNotesHubData(db.notesHub), [db.notesHub]);
  const optNotes = db.optimizationNotes || [];
  const goalsById = useMemo(() => new Map((db.peakGoals || []).map((g) => [g.id, g])), [db.peakGoals]);

  const [subTab, setSubTab] = useState<NotesSubTab>(initialSubTab);
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  // Quick Capture Omni-Box state
  const [quickKind, setQuickKind] = useState<'DIARY' | 'MINDSET' | 'HACK'>('MINDSET');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickBody, setQuickBody] = useState('');
  const [quickSource, setQuickSource] = useState('');
  const [quickTags, setQuickTags] = useState('');
  const [quickMood, setQuickMood] = useState<DiaryMood>('CALM');
  const [quickHackCat, setQuickHackCat] = useState<OptimizationCategory>('LIFE_TRICK');

  // Search & filters
  const [globalSearch, setGlobalSearch] = useState('');
  const [selectedTagFilter, setSelectedTagFilter] = useState<string | null>(null);
  const [onlyFavoritesOverview, setOnlyFavoritesOverview] = useState(false);

  // Diary specific filters
  const [diaryMonth, setDiaryMonth] = useState(() => todayStr.slice(0, 7));
  const [diarySelectedDate, setDiarySelectedDate] = useState<string | null>(null);
  const [diaryMoodFilter, setDiaryMoodFilter] = useState<'ALL' | DiaryMood>('ALL');

  // Mindset specific filters
  const [mindsetSourceFilter, setMindsetSourceFilter] = useState<'ALL' | MindsetSourceType>('ALL');
  const [mindsetDomainFilter, setMindsetDomainFilter] = useState<'ALL' | MindsetDomain>('ALL');
  const [mindsetMasteryFilter, setMindsetMasteryFilter] = useState<'ALL' | MindsetMasteryStage>('ALL');

  // Hacks specific filters
  const [hackCatFilter, setHackCatFilter] = useState<'ALL' | 'PINNED' | OptimizationCategory>('ALL');
  const [hackStatusFilter, setHackStatusFilter] = useState<'ALL' | OptimizationStatus>('ALL');
  const [hackGoalFilter, setHackGoalFilter] = useState<string>('ALL');

  // Serendipity shuffle seed & Related Drawer toggle
  const [serendipitySeed, setSerendipitySeed] = useState(0);
  const [expandedRelatedId, setExpandedRelatedId] = useState<string | null>(null);

  // Modals
  const [diaryModalOpen, setDiaryModalOpen] = useState(false);
  const [editingDiary, setEditingDiary] = useState<DiaryNoteEntity | null>(null);
  const [diaryModalDate, setDiaryModalDate] = useState(todayStr);

  const [mindsetModalOpen, setMindsetModalOpen] = useState(false);
  const [editingMindset, setEditingMindset] = useState<MindsetNoteEntity | null>(null);

  const [hackModalOpen, setHackModalOpen] = useState(false);
  const [editingHack, setEditingHack] = useState<OptimizationNoteEntity | null>(null);

  const [flashcardOpen, setFlashcardOpen] = useState(false);
  const [importBooksOpen, setImportBooksOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const importJsonInputRef = useRef<HTMLInputElement | null>(null);

  // Press `/` outside inputs to jump straight to search
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      searchInputRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  /* =========================================================================
     COMPUTED ANALYTICS & INDEXES
     ========================================================================= */

  const diaryStreak = useMemo(
    () => computeDiaryStreak(notesHub.diaryEntries, todayStr),
    [notesHub.diaryEntries, todayStr]
  );

  const heatmapCells = useMemo(
    () => computeNotesActivityHeatmap(notesHub.diaryEntries, notesHub.mindsetNotes, optNotes, todayStr, 84),
    [notesHub.diaryEntries, notesHub.mindsetNotes, optNotes, todayStr]
  );

  const allTagsIndex = useMemo(
    () => computeAllTagsIndex(notesHub.diaryEntries, notesHub.mindsetNotes, optNotes),
    [notesHub.diaryEntries, notesHub.mindsetNotes, optNotes]
  );
  const topTagNames = useMemo(() => allTagsIndex.map((t) => t.tag), [allTagsIndex]);

  const onThisDayDiaries = useMemo(
    () => findOnThisDayDiaries(notesHub.diaryEntries, todayStr),
    [notesHub.diaryEntries, todayStr]
  );

  const serendipity = useMemo(
    () => computeDailySerendipity(notesHub.mindsetNotes, optNotes, todayStr, serendipitySeed),
    [notesHub.mindsetNotes, optNotes, todayStr, serendipitySeed]
  );

  const unimportedBookHighlights = useMemo(
    () => extractUnimportedBookHighlights(db.books, notesHub.mindsetNotes),
    [db.books, notesHub.mindsetNotes]
  );

  const totalNotesCount =
    notesHub.diaryEntries.length + notesHub.mindsetNotes.length + optNotes.length;
  const totalHackApplied = useMemo(
    () => optNotes.reduce((sum, n) => sum + (n.appliedCount || 0), 0),
    [optNotes]
  );
  const internalizedMindsetCount = useMemo(
    () => notesHub.mindsetNotes.filter((m) => m.masteryStage === 'INTERNALIZED').length,
    [notesHub.mindsetNotes]
  );

  /* =========================================================================
     MUTATORS (PERSISTING INTO db.notesHub & db.optimizationNotes)
     ========================================================================= */

  const updateNotesHub = useCallback(
    (updater: (prev: NotesHubData) => NotesHubData) => {
      onPersistDb((prev) => ({
        ...prev,
        notesHub: updater(normalizeNotesHubData(prev.notesHub)),
      }));
    },
    [onPersistDb]
  );

  const handleToggleDiaryPrivacy = useCallback(() => {
    onPlayWoodenFish(0.45);
    updateNotesHub((prev) => ({ ...prev, privacyDiaryBlur: !prev.privacyDiaryBlur }));
  }, [onPlayWoodenFish, updateNotesHub]);

  // --- DIARY CRUD ---
  const handleSaveDiary = useCallback(
    (
      payload: Omit<DiaryNoteEntity, 'id' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ) => {
      const now = Date.now();
      onPlayWoodblockStamp();
      if (existingId) {
        updateNotesHub((prev) => ({
          ...prev,
          diaryEntries: prev.diaryEntries.map((d) =>
            d.id === existingId ? { ...d, ...payload, updatedAt: now } : d
          ),
        }));
        onShowMessage('📖 ĐÃ CẬP NHẬT NHẬT KÝ', `Đã lưu thay đổi cho "${payload.title}".`, 'seal');
      } else {
        const created: DiaryNoteEntity = {
          ...payload,
          id: `diary-${now}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: now,
          updatedAt: now,
        };
        updateNotesHub((prev) => ({
          ...prev,
          diaryEntries: [created, ...prev.diaryEntries],
        }));
        onShowMessage('📖 ĐÃ LƯU TRANG NHẬT KÝ MỚI', `"${created.title}" đã được ghi vào Sổ Nhật Ký.`, 'seal');
      }
    },
    [onPlayWoodblockStamp, updateNotesHub, onShowMessage]
  );

  const handleDeleteDiary = useCallback(
    (id: string) => {
      onPlayWoodenFish(0.5);
      updateNotesHub((prev) => ({
        ...prev,
        diaryEntries: prev.diaryEntries.filter((d) => d.id !== id),
      }));
    },
    [onPlayWoodenFish, updateNotesHub]
  );

  const handleToggleDiaryCheckbox = useCallback(
    (entryId: string, cbIdx: number) => {
      onPlayWoodenFish(0.4);
      updateNotesHub((prev) => ({
        ...prev,
        diaryEntries: prev.diaryEntries.map((d) =>
          d.id === entryId
            ? {
                ...d,
                content: toggleMarkdownCheckboxAtIndex(d.content, cbIdx),
                updatedAt: Date.now(),
              }
            : d
        ),
      }));
    },
    [onPlayWoodenFish, updateNotesHub]
  );

  // --- MINDSET CRUD ---
  const handleSaveMindset = useCallback(
    (
      payload: Omit<MindsetNoteEntity, 'id' | 'createdAt' | 'updatedAt' | 'reviewCount'>,
      existingId?: string
    ) => {
      const now = Date.now();
      onPlayWoodblockStamp();
      if (existingId) {
        updateNotesHub((prev) => ({
          ...prev,
          mindsetNotes: prev.mindsetNotes.map((m) =>
            m.id === existingId ? { ...m, ...payload, updatedAt: now } : m
          ),
        }));
        onShowMessage('🧠 ĐÃ CẬP NHẬT TƯ DUY', `Đã lưu thay đổi cho "${payload.title}".`, 'seal');
      } else {
        const created: MindsetNoteEntity = {
          ...payload,
          id: `mind-${now}-${Math.random().toString(36).slice(2, 6)}`,
          reviewCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        updateNotesHub((prev) => ({
          ...prev,
          mindsetNotes: [created, ...prev.mindsetNotes],
        }));
        onShowMessage('🧠 ĐÃ LƯU TƯ DUY VÀO KHO', `"${created.title}" sẵn sàng cho bộ thẻ ôn tập!`, 'seal');
      }
    },
    [onPlayWoodblockStamp, updateNotesHub, onShowMessage]
  );

  const handleDeleteMindset = useCallback(
    (id: string) => {
      onPlayWoodenFish(0.5);
      updateNotesHub((prev) => ({
        ...prev,
        mindsetNotes: prev.mindsetNotes.filter((m) => m.id !== id),
      }));
    },
    [onPlayWoodenFish, updateNotesHub]
  );

  const handleReviewMindset = useCallback(
    (id: string, nextStage?: MindsetMasteryStage) => {
      onPlayWoodenFish(0.7);
      updateNotesHub((prev) => ({
        ...prev,
        mindsetNotes: prev.mindsetNotes.map((m) =>
          m.id === id
            ? {
                ...m,
                masteryStage: nextStage || m.masteryStage,
                reviewCount: (m.reviewCount || 0) + 1,
                lastReviewedDate: todayStr,
                updatedAt: Date.now(),
              }
            : m
        ),
      }));
    },
    [onPlayWoodenFish, updateNotesHub, todayStr]
  );

  const handleCycleMindsetMastery = useCallback(
    (note: MindsetNoteEntity) => {
      const next: MindsetMasteryStage =
        note.masteryStage === 'NEW'
          ? 'PRACTICING'
          : note.masteryStage === 'PRACTICING'
          ? 'INTERNALIZED'
          : 'INTERNALIZED';
      handleReviewMindset(note.id, next);
      onShowMessage(
        `${MINDSET_MASTERY_META[next].icon} ĐÃ ÔN & CẬP NHẬT ĐỘ THẤM`,
        `"${note.title}" → ${MINDSET_MASTERY_META[next].label} (Đã ôn ${(note.reviewCount || 0) + 1} lần).`,
        'seal'
      );
    },
    [handleReviewMindset, onShowMessage]
  );

  const handleImportBookHighlights = useCallback(
    (items: UnimportedBookHighlight[]) => {
      if (items.length === 0) return;
      const now = Date.now();
      onPlayWoodblockStamp();
      const createdList: MindsetNoteEntity[] = items.map((it, idx) => ({
        id: `mind-bk-${now}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        title: `Từ sách "${it.bookTitle}"${it.pageNumber ? ` (tr.${it.pageNumber})` : ''}`,
        coreQuote: it.content,
        elaboration: '',
        sourceType: 'BOOK',
        sourceName: `${it.bookTitle}${it.author ? ` — ${it.author}` : ''}`,
        linkedBookId: it.bookId,
        domain: 'SELF_PSYCHOLOGY',
        masteryStage: 'NEW',
        reviewCount: 0,
        tags: ['sach-hay'],
        createdAt: it.createdAt || now,
        updatedAt: now,
      }));
      updateNotesHub((prev) => ({
        ...prev,
        mindsetNotes: [...createdList, ...prev.mindsetNotes],
      }));
      onShowMessage(
        '📚 ĐÃ KÉO TRÍCH DẪN SÁCH VÀO KHO TƯ DUY',
        `Đã nhập ${createdList.length} tư duy từ Thư Phòng Sách Monk!`,
        'seal'
      );
    },
    [onPlayWoodblockStamp, updateNotesHub, onShowMessage]
  );

  // --- HACKS / IDEAS CRUD (SHARED DIRECTLY WITH db.optimizationNotes!) ---
  const handleSaveHack = useCallback(
    (
      payload: Omit<
        OptimizationNoteEntity,
        'id' | 'createdAt' | 'updatedAt' | 'appliedCount' | 'lastAppliedDate'
      >,
      existingId?: string
    ) => {
      const now = Date.now();
      onPlayWoodblockStamp();
      if (existingId) {
        onPersistDb((prev) => ({
          ...prev,
          optimizationNotes: (prev.optimizationNotes || []).map((n) =>
            n.id === existingId ? { ...n, ...payload, updatedAt: now } : n
          ),
        }));
        onShowMessage('💡 ĐÃ CẬP NHẬT BÍ KÍP', `Đã lưu thay đổi cho "${payload.title}".`, 'seal');
      } else {
        const created: OptimizationNoteEntity = {
          ...payload,
          id: `opt-${now}-${Math.random().toString(36).slice(2, 6)}`,
          appliedCount: 0,
          createdAt: now,
          updatedAt: now,
        };
        onPersistDb((prev) => ({
          ...prev,
          optimizationNotes: [created, ...(prev.optimizationNotes || [])],
        }));
        onShowMessage(
          '💡 ĐÃ LƯU BÍ KÍP & Ý TƯỞNG',
          `"${created.title}" đã lưu${created.isPinned ? ' & ghim vào Pomodoro Monk' : ''}!`,
          'seal'
        );
      }
    },
    [onPlayWoodblockStamp, onPersistDb, onShowMessage]
  );

  const handleApplyHack = useCallback(
    (note: OptimizationNoteEntity) => {
      onPlayWoodenFish(0.8);
      const nextCount = (note.appliedCount || 0) + 1;
      onPersistDb((prev) => ({
        ...prev,
        optimizationNotes: (prev.optimizationNotes || []).map((n) =>
          n.id === note.id
            ? {
                ...n,
                appliedCount: nextCount,
                lastAppliedDate: todayStr,
                status: nextCount >= 3 && n.status !== 'PROVEN' ? 'PROVEN' : n.status || 'TESTING',
                updatedAt: Date.now(),
              }
            : n
        ),
      }));
      onShowMessage(
        '⚡ ĐÃ ÁP DỤNG BÍ KÍP!',
        `Tuyệt vời! Bạn đã áp dụng "${note.title}" (${nextCount} lần).`,
        'seal'
      );
    },
    [onPlayWoodenFish, onPersistDb, todayStr, onShowMessage]
  );

  const handleToggleHackPin = useCallback(
    (noteId: string) => {
      onPlayWoodenFish(0.5);
      onPersistDb((prev) => ({
        ...prev,
        optimizationNotes: (prev.optimizationNotes || []).map((n) =>
          n.id === noteId ? { ...n, isPinned: !n.isPinned, updatedAt: Date.now() } : n
        ),
      }));
    },
    [onPlayWoodenFish, onPersistDb]
  );

  const handleDeleteHack = useCallback(
    (noteId: string) => {
      onPlayWoodenFish(0.5);
      onPersistDb((prev) => ({
        ...prev,
        optimizationNotes: (prev.optimizationNotes || []).filter((n) => n.id !== noteId),
      }));
    },
    [onPlayWoodenFish, onPersistDb]
  );

  const handleToggleHackCheckbox = useCallback(
    (noteId: string, cbIdx: number) => {
      onPlayWoodenFish(0.4);
      onPersistDb((prev) => ({
        ...prev,
        optimizationNotes: (prev.optimizationNotes || []).map((n) =>
          n.id === noteId
            ? {
                ...n,
                content: toggleMarkdownCheckboxAtIndex(n.content, cbIdx),
                updatedAt: Date.now(),
              }
            : n
        ),
      }));
    },
    [onPlayWoodenFish, onPersistDb]
  );

  // --- QUICK CAPTURE SUBMIT (3-SECOND INSTANT SAVE!) ---
  const handleQuickCaptureSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const t = quickTitle.trim();
    const b = quickBody.trim();
    if (!t && !b) return;
    const parsedTags = parseTagsInput(quickTags);

    if (quickKind === 'DIARY') {
      handleSaveDiary({
        date: todayStr,
        title: t || `Nhật ký ngày ${formatViDateShort(todayStr)}`,
        content: b || t,
        mood: quickMood,
        energyLevel: 4,
        tags: parsedTags,
      });
    } else if (quickKind === 'MINDSET') {
      handleSaveMindset({
        title: t || b.slice(0, 68),
        coreQuote: t || b,
        elaboration: t && b ? b : '',
        sourceType: quickSource.trim() ? 'PERSON' : 'SELF_INSIGHT',
        sourceName: quickSource.trim() || undefined,
        domain: 'SELF_PSYCHOLOGY',
        masteryStage: 'NEW',
        tags: parsedTags,
      });
    } else {
      handleSaveHack({
        title: t || b.slice(0, 68),
        content: b || t,
        category: quickHackCat,
        status: 'NEW',
        impactRating: 4,
        isPinned: false,
        tags: parsedTags.length > 0 ? parsedTags : undefined,
      });
    }

    setQuickTitle('');
    setQuickBody('');
    setQuickSource('');
    setQuickTags('');
  };

  // --- COPY & EXPORT / IMPORT ---
  const handleCopyMarkdown = useCallback(
    (kind: 'DIARY' | 'MINDSET' | 'HACK', item: DiaryNoteEntity | MindsetNoteEntity | OptimizationNoteEntity) => {
      const md = buildSingleNoteMarkdown(kind, item);
      navigator.clipboard?.writeText(md).catch(() => {});
      onPlayWoodenFish(0.45);
      onShowMessage('📋 ĐÃ SAO CHÉP MARKDOWN', 'Đã copy ghi chú chuẩn Markdown vào clipboard.', 'info');
    },
    [onPlayWoodenFish, onShowMessage]
  );

  const handleExportAllMarkdown = () => {
    const md = buildFullMindVaultMarkdown(notesHub, optNotes);
    downloadTextFile(`mindvault-notes-${todayStr}.md`, md, 'text/markdown;charset=utf-8');
    onShowMessage('📥 ĐÃ XUẤT FILE MARKDOWN (.MD)', 'Toàn bộ Nhật ký, Tư duy & Bí kíp đã xuất xong!', 'seal');
  };

  const handleExportJsonBackup = () => {
    const json = buildMindVaultJsonBackup(notesHub, optNotes);
    downloadTextFile(`mindvault-backup-${todayStr}.json`, json, 'application/json;charset=utf-8');
    onShowMessage('💾 ĐÃ SAO LƯU MINDVAULT JSON', 'File sao lưu đã được tải xuống máy.', 'seal');
  };

  const handleImportJsonFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseMindVaultJsonBackup(String(reader.result || ''));
      if (!parsed) {
        onShowMessage('⚠️ FILE KHÔNG HỢP LỆ', 'Không thể đọc cấu trúc sao lưu MindVault JSON.', 'danger');
        return;
      }
      onPersistDb((prev) => {
        const curHub = normalizeNotesHubData(prev.notesHub);
        const diaryMap = new Map(curHub.diaryEntries.map((d) => [d.id, d]));
        for (const d of parsed.notesHub.diaryEntries) diaryMap.set(d.id, d);

        const mindMap = new Map(curHub.mindsetNotes.map((m) => [m.id, m]));
        for (const m of parsed.notesHub.mindsetNotes) mindMap.set(m.id, m);

        const optMap = new Map((prev.optimizationNotes || []).map((o) => [o.id, o]));
        for (const o of parsed.optimizationNotes) optMap.set(o.id, o);

        return {
          ...prev,
          notesHub: {
            ...curHub,
            diaryEntries: Array.from(diaryMap.values()).sort((a, b) => b.createdAt - a.createdAt),
            mindsetNotes: Array.from(mindMap.values()).sort((a, b) => b.createdAt - a.createdAt),
          },
          optimizationNotes: Array.from(optMap.values()).sort((a, b) => b.createdAt - a.createdAt),
        };
      });
      onPlayWoodblockStamp();
      onShowMessage(
        '✅ ĐÃ NHẬP DỮ LIỆU MINDVAULT',
        `Đã gộp thành công ${parsed.notesHub.diaryEntries.length} nhật ký, ${parsed.notesHub.mindsetNotes.length} tư duy & ${parsed.optimizationNotes.length} bí kíp!`,
        'seal'
      );
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  /* =========================================================================
     FILTERED LISTS
     ========================================================================= */

  const qLower = globalSearch.trim().toLowerCase();

  const filteredDiaries = useMemo(() => {
    return [...notesHub.diaryEntries]
      .filter((d) => {
        if (diarySelectedDate && d.date !== diarySelectedDate) return false;
        if (diaryMoodFilter !== 'ALL' && d.mood !== diaryMoodFilter) return false;
        if (selectedTagFilter && !(d.tags || []).includes(selectedTagFilter)) return false;
        if (onlyFavoritesOverview && subTab === 'OVERVIEW' && !d.isFavorite && !d.isPinned)
          return false;
        if (qLower) {
          const hay = `${d.title} ${d.content} ${d.highlightOfDay || ''} ${(d.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      });
  }, [
    notesHub.diaryEntries,
    diarySelectedDate,
    diaryMoodFilter,
    selectedTagFilter,
    onlyFavoritesOverview,
    subTab,
    qLower,
  ]);

  const filteredMindsets = useMemo(() => {
    return [...notesHub.mindsetNotes]
      .filter((m) => {
        if (mindsetSourceFilter !== 'ALL' && m.sourceType !== mindsetSourceFilter) return false;
        if (mindsetDomainFilter !== 'ALL' && m.domain !== mindsetDomainFilter) return false;
        if (mindsetMasteryFilter !== 'ALL' && m.masteryStage !== mindsetMasteryFilter) return false;
        if (selectedTagFilter && !(m.tags || []).includes(selectedTagFilter)) return false;
        if (onlyFavoritesOverview && subTab === 'OVERVIEW' && !m.isFavorite && !m.isPinned)
          return false;
        if (qLower) {
          const hay = `${m.title} ${m.coreQuote} ${m.elaboration} ${m.actionableTakeaway || ''} ${
            m.sourceName || ''
          } ${(m.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
      });
  }, [
    notesHub.mindsetNotes,
    mindsetSourceFilter,
    mindsetDomainFilter,
    mindsetMasteryFilter,
    selectedTagFilter,
    onlyFavoritesOverview,
    subTab,
    qLower,
  ]);

  const filteredHacks = useMemo(() => {
    return [...optNotes]
      .filter((h) => {
        if (hackCatFilter === 'PINNED' && !h.isPinned) return false;
        if (hackCatFilter !== 'ALL' && hackCatFilter !== 'PINNED' && h.category !== hackCatFilter)
          return false;
        if (hackStatusFilter !== 'ALL' && (h.status || 'NEW') !== hackStatusFilter) return false;
        if (hackGoalFilter !== 'ALL') {
          if (hackGoalFilter === 'GENERAL' && h.goalId) return false;
          if (hackGoalFilter !== 'GENERAL' && h.goalId !== hackGoalFilter) return false;
        }
        if (selectedTagFilter && !(h.tags || []).includes(selectedTagFilter)) return false;
        if (onlyFavoritesOverview && subTab === 'OVERVIEW' && !h.isPinned) return false;
        if (qLower) {
          const hay = `${h.title} ${h.content} ${h.timeSavedHint || ''} ${(h.tags || []).join(' ')}`.toLowerCase();
          if (!hay.includes(qLower)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
        return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
      });
  }, [
    optNotes,
    hackCatFilter,
    hackStatusFilter,
    hackGoalFilter,
    selectedTagFilter,
    onlyFavoritesOverview,
    subTab,
    qLower,
  ]);

  // Calendar map for Diary month view
  const diaryMoodByDate = useMemo(() => {
    const map = new Map<string, { count: number; mood: DiaryMood }>();
    for (const d of notesHub.diaryEntries) {
      const cur = map.get(d.date);
      if (!cur) map.set(d.date, { count: 1, mood: d.mood });
      else map.set(d.date, { count: cur.count + 1, mood: cur.mood });
    }
    return map;
  }, [notesHub.diaryEntries]);

  const calendarCells = useMemo(() => getMonthCalendarDays(diaryMonth), [diaryMonth]);

  // Unified recent stream for OVERVIEW
  const unifiedFeed = useMemo(() => {
    type FeedItem =
      | { kind: 'DIARY'; sortTs: number; item: DiaryNoteEntity }
      | { kind: 'MINDSET'; sortTs: number; item: MindsetNoteEntity }
      | { kind: 'HACK'; sortTs: number; item: OptimizationNoteEntity };

    const all: FeedItem[] = [
      ...filteredDiaries.map((item) => ({
        kind: 'DIARY' as const,
        sortTs: item.updatedAt || item.createdAt,
        item,
      })),
      ...filteredMindsets.map((item) => ({
        kind: 'MINDSET' as const,
        sortTs: item.updatedAt || item.createdAt,
        item,
      })),
      ...filteredHacks.map((item) => ({
        kind: 'HACK' as const,
        sortTs: item.updatedAt || item.createdAt,
        item,
      })),
    ];
    return all.sort((a, b) => b.sortTs - a.sortTs);
  }, [filteredDiaries, filteredMindsets, filteredHacks]);

  /* =========================================================================
     SHARED CARD RENDERERS (DIARY, MINDSET, HACK)
     ========================================================================= */

  const renderPhotoStrip = (uris: string[] | undefined, title: string, dateStr: string) => {
    if (!uris || uris.length === 0) return null;
    const galleryItems: ZoomedPhotoItem[] = uris.map((u, idx) => ({
      id: `${title}-${idx}`,
      uri: resolveProofImageUrl(u),
      title,
      caption: `Ảnh #${idx + 1}/${uris.length}`,
      dateStr,
    }));
    return (
      <div className="nv-card-photo-strip">
        {uris.map((u, idx) => (
          <img
            key={`${u}-${idx}`}
            src={resolveProofImageUrl(u)}
            alt={`${title} #${idx + 1}`}
            className="nv-card-photo-thumb"
            loading="lazy"
            onClick={(e) => {
              e.stopPropagation();
              onZoomPhoto?.({
                uri: resolveProofImageUrl(u),
                title,
                caption: `Ảnh #${idx + 1}/${uris.length}`,
                dateStr,
                items: galleryItems,
                activeIndex: idx,
              });
            }}
          />
        ))}
      </div>
    );
  };

  const renderRelatedDrawer = (tags: string[] | undefined, id: string) => {
    const related = findRelatedNotes(
      tags,
      id,
      notesHub.diaryEntries,
      notesHub.mindsetNotes,
      optNotes,
      5
    );
    if (related.length === 0) return null;
    const isOpen = expandedRelatedId === id;
    return (
      <div className="nv-related-block">
        <button
          type="button"
          className="nv-related-toggle"
          onClick={() => setExpandedRelatedId(isOpen ? null : id)}
        >
          <Link2 size={12} />
          <span>Liên kết cùng chủ đề ({related.length})</span>
        </button>
        {isOpen && (
          <div className="nv-related-list">
            {related.map((r) => (
              <button
                key={`${r.kind}-${r.id}`}
                type="button"
                className="nv-related-item"
                onClick={() => {
                  setSelectedTagFilter(r.sharedTags[0]);
                  setSubTab(r.kind === 'DIARY' ? 'DIARY' : r.kind === 'MINDSET' ? 'MINDSET' : 'HACKS');
                }}
              >
                <strong>{r.title}</strong>
                <span>
                  {r.subtitle} • {r.sharedTags.map((t) => `#${t}`).join(' ')}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  };

  const renderDiaryCard = (entry: DiaryNoteEntity) => {
    const moodMeta = DIARY_MOOD_META[entry.mood] || DIARY_MOOD_META.CALM;
    const monkCtx = computeMonkDayContext(db, entry.date);
    const hasMonkCtx =
      monkCtx.completedStrikesCount > 0 ||
      monkCtx.completedSideQuestsCount > 0 ||
      monkCtx.totalPomoMins > 0;
    const blurred = notesHub.privacyDiaryBlur;

    return (
      <article
        key={entry.id}
        className={`nv-note-card nv-diary-card ${entry.isPinned ? 'is-pinned' : ''}`}
      >
        <div className="nv-card-top">
          <div className="nv-card-badges">
            <span className="nv-type-badge is-diary">📖 Nhật Ký</span>
            <span
              className="nv-mood-badge"
              style={{ color: moodMeta.color, background: moodMeta.bg, borderColor: `${moodMeta.color}44` }}
            >
              {moodMeta.emoji} {moodMeta.shortLabel}
            </span>
            <span className="nv-date-badge">📅 {formatViDateWithWeekday(entry.date)}</span>
            {entry.energyLevel && (
              <span className="nv-chip">⚡ {entry.energyLevel}/5</span>
            )}
            {entry.isPinned && <span className="nv-pin-badge">📌 Ghim</span>}
            {entry.isFavorite && <span className="nv-fav-badge">⭐ Kỷ niệm</span>}
          </div>

          <div className="nv-card-actions">
            <button
              type="button"
              className="nv-icon-btn"
              title="Sao chép chuẩn Markdown"
              onClick={() => handleCopyMarkdown('DIARY', entry)}
            >
              <Copy size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn"
              title="Chỉnh sửa"
              onClick={() => {
                setEditingDiary(entry);
                setDiaryModalDate(entry.date);
                setDiaryModalOpen(true);
              }}
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn is-danger"
              title="Xóa trang nhật ký"
              onClick={() => handleDeleteDiary(entry.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <h3 className={`nv-card-title ${blurred ? 'nv-privacy-blur' : ''}`}>{entry.title}</h3>

        {hasMonkCtx && (
          <div className="nv-monk-context-strip">
            <span>⛰️ Dấu ấn Lên Núi ngày {formatViDateShort(entry.date)}:</span>
            {monkCtx.completedStrikesCount > 0 && (
              <strong>⚔️ {monkCtx.completedStrikesCount} Công phá xong</strong>
            )}
            {monkCtx.totalPomoMins > 0 && <strong>⏱️ {monkCtx.totalPomoMins}p tập trung</strong>}
            {monkCtx.completedSideQuestsCount > 0 && (
              <span>🧹 {monkCtx.completedSideQuestsCount} việc vặt</span>
            )}
          </div>
        )}

        {entry.highlightOfDay && (
          <div className={`nv-highlight-callout ${blurred ? 'nv-privacy-blur' : ''}`}>
            <span>✨ Điểm nhấn:</span> {entry.highlightOfDay}
          </div>
        )}

        <div className={`nv-card-body ${blurred ? 'nv-privacy-blur' : ''}`}>
          <MarkdownRenderer
            content={entry.content}
            onToggleCheckbox={(cbIdx) => handleToggleDiaryCheckbox(entry.id, cbIdx)}
          />
        </div>

        {entry.gratitudeItems && entry.gratitudeItems.length > 0 && (
          <div className={`nv-gratitude-box ${blurred ? 'nv-privacy-blur' : ''}`}>
            <strong>🙏 Biết ơn hôm nay:</strong>
            <ul>
              {entry.gratitudeItems.map((g, i) => (
                <li key={i}>{g}</li>
              ))}
            </ul>
          </div>
        )}

        {!blurred && renderPhotoStrip(entry.imageUris, entry.title, entry.date)}

        <div className="nv-card-footer">
          <div className="nv-tag-row">
            {(entry.tags || []).map((t) => (
              <button
                key={t}
                type="button"
                className={`nv-tag-chip ${selectedTagFilter === t ? 'active' : ''}`}
                onClick={() => setSelectedTagFilter(selectedTagFilter === t ? null : t)}
              >
                #{t}
              </button>
            ))}
          </div>
          {renderRelatedDrawer(entry.tags, entry.id)}
        </div>
      </article>
    );
  };

  const renderMindsetCard = (note: MindsetNoteEntity) => {
    const srcMeta = MINDSET_SOURCE_META[note.sourceType] || MINDSET_SOURCE_META.SELF_INSIGHT;
    const domMeta = MINDSET_DOMAIN_META[note.domain] || MINDSET_DOMAIN_META.SELF_PSYCHOLOGY;
    const masMeta = MINDSET_MASTERY_META[note.masteryStage] || MINDSET_MASTERY_META.NEW;

    return (
      <article
        key={note.id}
        className={`nv-note-card nv-mindset-card ${note.isPinned ? 'is-pinned' : ''}`}
      >
        <div className="nv-card-top">
          <div className="nv-card-badges">
            <span className="nv-type-badge is-mindset">🧠 Tư Duy</span>
            <span className="nv-chip" style={{ color: domMeta.color, borderColor: `${domMeta.color}44` }}>
              {domMeta.icon} {domMeta.shortLabel}
            </span>
            <span className="nv-chip" style={{ color: srcMeta.color }}>
              {srcMeta.icon} {note.sourceName || srcMeta.shortLabel}
            </span>
            {note.isPinned && <span className="nv-pin-badge">📌 Ghim</span>}
            {note.isFavorite && <span className="nv-fav-badge">💎 Kim cương</span>}
          </div>

          <div className="nv-card-actions">
            <button
              type="button"
              className="nv-icon-btn"
              title="Copy trích dẫn Markdown"
              onClick={() => handleCopyMarkdown('MINDSET', note)}
            >
              <Copy size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn"
              title="Chỉnh sửa"
              onClick={() => {
                setEditingMindset(note);
                setMindsetModalOpen(true);
              }}
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn is-danger"
              title="Xóa tư duy"
              onClick={() => handleDeleteMindset(note.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <h3 className="nv-card-title">{note.title}</h3>

        <blockquote className="nv-mindset-quote-box">
          <span className="nv-quote-mark">“</span>
          {note.coreQuote}
          <span className="nv-quote-mark">”</span>
        </blockquote>

        {note.elaboration && (
          <div className="nv-card-body">
            <MarkdownRenderer content={note.elaboration} />
          </div>
        )}

        {note.actionableTakeaway && (
          <div className="nv-takeaway-box">
            <strong>🎯 Hành động áp dụng:</strong> {note.actionableTakeaway}
          </div>
        )}

        {note.sourceUrl && (
          <a
            href={note.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="nv-md-link"
            style={{ fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Link2 size={12} /> Mở nguồn gốc
          </a>
        )}

        {renderPhotoStrip(note.imageUris, note.title, todayStr)}

        <div className="nv-card-footer">
          <div className="nv-mindset-mastery-bar">
            <button
              type="button"
              className="nv-mastery-action-btn"
              style={{ borderColor: `${masMeta.color}66`, color: masMeta.color }}
              onClick={() => handleCycleMindsetMastery(note)}
              title={masMeta.nextLabel}
            >
              <span>
                {masMeta.icon} {masMeta.label}
              </span>
              <span className="nv-mastery-rev">• Đã ôn {note.reviewCount || 0} lần (+1)</span>
            </button>
          </div>

          <div className="nv-tag-row">
            {(note.tags || []).map((t) => (
              <button
                key={t}
                type="button"
                className={`nv-tag-chip ${selectedTagFilter === t ? 'active' : ''}`}
                onClick={() => setSelectedTagFilter(selectedTagFilter === t ? null : t)}
              >
                #{t}
              </button>
            ))}
          </div>
          {renderRelatedDrawer(note.tags, note.id)}
        </div>
      </article>
    );
  };

  const renderHackCard = (note: OptimizationNoteEntity) => {
    const catMeta = HACK_CATEGORY_META[note.category] || HACK_CATEGORY_META.LIFE_TRICK;
    const stKey: OptimizationStatus = note.status || ((note.appliedCount || 0) >= 3 ? 'PROVEN' : 'TESTING');
    const stMeta = HACK_STATUS_META[stKey];
    const linkedGoal = note.goalId ? goalsById.get(note.goalId) : null;
    const rating = note.impactRating || 4;

    return (
      <article
        key={note.id}
        className={`nv-note-card nv-hack-card ${note.isPinned ? 'is-pinned' : ''}`}
      >
        <div className="nv-card-top">
          <div className="nv-card-badges">
            <span className="nv-type-badge is-hack">💡 Bí Kíp & Hack</span>
            <span className="nv-chip" style={{ color: catMeta.color, borderColor: `${catMeta.color}44` }}>
              {catMeta.icon} {catMeta.shortLabel}
            </span>
            <span className="nv-chip" style={{ color: stMeta.color }}>
              {stMeta.icon} {stMeta.label}
            </span>
            <span className="nv-stars-inline" title={`Độ đỉnh ${rating}/5`}>
              {'★'.repeat(rating)}
              <span style={{ opacity: 0.25 }}>{'★'.repeat(5 - rating)}</span>
            </span>
            {note.isPinned && (
              <span
                className="nv-pin-badge"
                title="Đang ghim lên đầu & hiển thị nhắc nhở trong phòng Pomodoro của Lên Núi (Monk)"
              >
                📌 Ghim Pomodoro
              </span>
            )}
          </div>

          <div className="nv-card-actions">
            <button
              type="button"
              className="nv-icon-btn"
              title={note.isPinned ? 'Bỏ ghim Pomodoro' : 'Ghim vào Pomodoro Monk'}
              onClick={() => handleToggleHackPin(note.id)}
            >
              {note.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
            </button>
            <button
              type="button"
              className="nv-icon-btn"
              title="Sao chép Markdown"
              onClick={() => handleCopyMarkdown('HACK', note)}
            >
              <Copy size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn"
              title="Chỉnh sửa"
              onClick={() => {
                setEditingHack(note);
                setHackModalOpen(true);
              }}
            >
              <Edit3 size={14} />
            </button>
            <button
              type="button"
              className="nv-icon-btn is-danger"
              title="Xóa bí kíp"
              onClick={() => handleDeleteHack(note.id)}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        <h3 className="nv-card-title">{note.title}</h3>

        {(note.timeSavedHint || linkedGoal) && (
          <div className="nv-hack-meta-strip">
            {note.timeSavedHint && (
              <span className="nv-hack-benefit-pill">⏱️ {note.timeSavedHint}</span>
            )}
            {linkedGoal && <span className="nv-chip">⛰️ Núi: {linkedGoal.title}</span>}
          </div>
        )}

        <div className="nv-card-body">
          <MarkdownRenderer
            content={note.content}
            onToggleCheckbox={(cbIdx) => handleToggleHackCheckbox(note.id, cbIdx)}
          />
        </div>

        {renderPhotoStrip(note.imageUris, note.title, note.lastAppliedDate || todayStr)}

        <div className="nv-card-footer">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="nv-apply-hack-btn"
              onClick={() => handleApplyHack(note)}
            >
              <Zap size={13} />
              <span>Áp dụng hôm nay (+1)</span>
              <strong>{note.appliedCount || 0} lần</strong>
            </button>
            {note.lastAppliedDate && (
              <span className="nv-muted-tiny">
                Gần nhất: {formatViDateShort(note.lastAppliedDate)}
              </span>
            )}
          </div>

          <div className="nv-tag-row">
            {(note.tags || []).map((t) => (
              <button
                key={t}
                type="button"
                className={`nv-tag-chip ${selectedTagFilter === t ? 'active' : ''}`}
                onClick={() => setSelectedTagFilter(selectedTagFilter === t ? null : t)}
              >
                #{t}
              </button>
            ))}
          </div>
          {renderRelatedDrawer(note.tags, note.id)}
        </div>
      </article>
    );
  };

  /* =========================================================================
     MAIN RENDER
     ========================================================================= */

  const openNewForCurrentTab = () => {
    if (subTab === 'DIARY') {
      setEditingDiary(null);
      setDiaryModalDate(diarySelectedDate || todayStr);
      setDiaryModalOpen(true);
    } else if (subTab === 'HACKS') {
      setEditingHack(null);
      setHackModalOpen(true);
    } else {
      setEditingMindset(null);
      setMindsetModalOpen(true);
    }
  };

  return (
    <div className="nv-app-root">
      {/* HEADER */}
      <header className="nv-top-header">
        <div className="nv-brand-block">
          <div className="nv-brand-seal">悟</div>
          <div>
            <span className="zen-tag-red">MINDVAULT SECOND BRAIN — SỔ GHI CHÚ, NHẬT KÝ & TƯ DUY CÁ NHÂN</span>
            <h1 className="nv-brand-title">🧠 Kho Nhật Ký, Tư Duy & Bí Kíp Sống</h1>
          </div>
        </div>

        <div className="nv-header-controls">
          <button
            type="button"
            className={`zen-btn zen-btn-outline ${notesHub.privacyDiaryBlur ? 'nv-privacy-on' : ''}`}
            onClick={handleToggleDiaryPrivacy}
            title="Làm mờ nội dung Nhật Ký khi có người ngồi cạnh màn hình"
          >
            {notesHub.privacyDiaryBlur ? <EyeOff size={15} /> : <Eye size={15} />}
            <span>{notesHub.privacyDiaryBlur ? 'Đang ẩn Nhật Ký' : 'Ẩn Nhật Ký'}</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            style={{ borderColor: 'rgba(240, 200, 120, 0.45)', color: '#f0c878' }}
            onClick={() => {
              onPlayWoodenFish(0.6);
              setFlashcardOpen(true);
            }}
            title="Chế độ lật thẻ toàn màn hình để ôn lại các Tư Duy cốt lõi mỗi ngày"
          >
            <Sparkles size={15} />
            <span>Ôn Tư Duy ({notesHub.mindsetNotes.length})</span>
          </button>

          <button type="button" className="zen-btn zen-btn-seal" onClick={openNewForCurrentTab}>
            <Plus size={16} />
            <span>
              {subTab === 'DIARY'
                ? 'Viết Nhật Ký'
                : subTab === 'HACKS'
                ? 'Thêm Bí Kíp'
                : 'Ghi Tư Duy Mới'}
            </span>
          </button>
        </div>
      </header>

      {/* 3-SECOND QUICK CAPTURE OMNI-BOX */}
      <form
        className="nv-quick-capture-card"
        onSubmit={handleQuickCaptureSubmit}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleQuickCaptureSubmit(e);
        }}
      >
        <div className="nv-qc-top-row">
          <div className="nv-qc-mode-pills">
            <button
              type="button"
              className={`nv-qc-pill ${quickKind === 'DIARY' ? 'active is-diary' : ''}`}
              onClick={() => setQuickKind('DIARY')}
            >
              📖 Nhật Ký nhanh
            </button>
            <button
              type="button"
              className={`nv-qc-pill ${quickKind === 'MINDSET' ? 'active is-mindset' : ''}`}
              onClick={() => setQuickKind('MINDSET')}
            >
              🧠 Tư Duy vừa ngộ ra
            </button>
            <button
              type="button"
              className={`nv-qc-pill ${quickKind === 'HACK' ? 'active is-hack' : ''}`}
              onClick={() => setQuickKind('HACK')}
            >
              💡 Mẹo / Bí Kíp / Ý Tưởng
            </button>
          </div>

          <button
            type="button"
            className="nv-qc-expand-btn"
            onClick={() => {
              if (quickKind === 'DIARY') {
                setEditingDiary(null);
                setDiaryModalDate(todayStr);
                setDiaryModalOpen(true);
              } else if (quickKind === 'MINDSET') {
                setEditingMindset(null);
                setMindsetModalOpen(true);
              } else {
                setEditingHack(null);
                setHackModalOpen(true);
              }
            }}
          >
            Mở trình soạn thảo đầy đủ (Markdown + Ảnh) →
          </button>
        </div>

        <div className="nv-qc-inputs-row">
          <input
            type="text"
            className="zen-input nv-qc-title-input"
            placeholder={
              quickKind === 'DIARY'
                ? 'Hôm nay có chuyện gì đáng nhớ? (Gõ nhanh rồi bấm Ctrl+Enter để lưu ngay...)'
                : quickKind === 'MINDSET'
                ? 'Gõ câu tư duy cốt lõi bạn vừa ngộ ra / đọc được / nghe từ ai đó...'
                : 'Tên mẹo, hack hay ý tưởng chợt nảy ra...'
            }
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />

          {quickKind === 'DIARY' && (
            <select
              className="zen-input nv-qc-compact-select"
              value={quickMood}
              onChange={(e) => setQuickMood(e.target.value as DiaryMood)}
            >
              {(Object.keys(DIARY_MOOD_META) as DiaryMood[]).map((m) => (
                <option key={m} value={m}>
                  {DIARY_MOOD_META[m].emoji} {DIARY_MOOD_META[m].shortLabel}
                </option>
              ))}
            </select>
          )}

          {quickKind === 'MINDSET' && (
            <input
              type="text"
              className="zen-input nv-qc-compact-select"
              placeholder="Nguồn (Sách / Ai nói...)"
              value={quickSource}
              onChange={(e) => setQuickSource(e.target.value)}
            />
          )}

          {quickKind === 'HACK' && (
            <select
              className="zen-input nv-qc-compact-select"
              value={quickHackCat}
              onChange={(e) => setQuickHackCat(e.target.value as OptimizationCategory)}
            >
              {(Object.keys(HACK_CATEGORY_META) as OptimizationCategory[]).map((c) => (
                <option key={c} value={c}>
                  {HACK_CATEGORY_META[c].icon} {HACK_CATEGORY_META[c].shortLabel}
                </option>
              ))}
            </select>
          )}

          <input
            type="text"
            className="zen-input nv-qc-tags-input"
            placeholder="#tags (VD: sach, ky-luat)"
            value={quickTags}
            onChange={(e) => setQuickTags(e.target.value)}
          />

          <button type="submit" className="zen-btn zen-btn-primary nv-qc-submit-btn">
            <Zap size={14} /> Lưu ngay
          </button>
        </div>

        {(quickTitle.trim().length > 0 || quickBody.trim().length > 0) && (
          <textarea
            className="zen-input nv-qc-extra-body"
            rows={2}
            placeholder="Diễn giải thêm, ví dụ hoặc các bước áp dụng (tùy chọn • Ctrl+Enter để lưu)..."
            value={quickBody}
            onChange={(e) => setQuickBody(e.target.value)}
          />
        )}
      </form>

      {/* 5 SUB-TABS NAVIGATION */}
      <nav className="nv-subtabs-nav" role="tablist">
        {(
          [
            {
              id: 'OVERVIEW',
              label: '1. Tổng Quan & Ôn Lại',
              icon: <Layers size={15} />,
              badge: `${totalNotesCount} note`,
            },
            {
              id: 'DIARY',
              label: '2. 📖 Nhật Ký',
              icon: <BookOpen size={15} />,
              badge:
                diaryStreak.currentStreak > 0
                  ? `🔥 ${diaryStreak.currentStreak}d`
                  : `${notesHub.diaryEntries.length}`,
            },
            {
              id: 'MINDSET',
              label: '3. 🧠 Kho Tư Duy',
              icon: <Sparkles size={15} />,
              badge: `${notesHub.mindsetNotes.length}`,
            },
            {
              id: 'HACKS',
              label: '4. 💡 Mẹo, Bí Kíp & Ý Tưởng',
              icon: <Lightbulb size={15} />,
              badge: `${optNotes.length}`,
            },
            {
              id: 'ARCHIVE',
              label: '5. 🏷️ Thẻ, Liên Kết & Sao Lưu',
              icon: <Tag size={15} />,
              badge: `${allTagsIndex.length} #tag`,
            },
          ] as Array<{ id: NotesSubTab; label: string; icon: React.ReactNode; badge: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            className={`nv-subtab-btn ${subTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              onPlayWoodenFish(0.4);
              setSubTab(tab.id);
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span className="nv-subtab-badge">{tab.badge}</span>
          </button>
        ))}
      </nav>

      {/* SHARED SEARCH & ACTIVE TAG BAR */}
      {subTab !== 'ARCHIVE' && (
        <div className="nv-search-strip">
          <div className="nv-search-box">
            <Search size={15} />
            <input
              ref={searchInputRef}
              type="text"
              className="nv-search-input"
              placeholder="Tìm xuyên suốt Nhật Ký, Tư Duy, Bí Kíp, #tag... (Phím tắt: /)"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
            />
            {globalSearch && (
              <button
                type="button"
                className="nv-clear-btn"
                onClick={() => setGlobalSearch('')}
              >
                ✕
              </button>
            )}
          </div>

          {selectedTagFilter && (
            <button
              type="button"
              className="nv-active-tag-filter"
              onClick={() => setSelectedTagFilter(null)}
            >
              Đang lọc: <strong>#{selectedTagFilter}</strong> ✕
            </button>
          )}

          {subTab === 'OVERVIEW' && (
            <button
              type="button"
              className={`nv-filter-pill ${onlyFavoritesOverview ? 'active' : ''}`}
              onClick={() => setOnlyFavoritesOverview((v) => !v)}
            >
              <Star size={13} /> Chỉ xem Ghim & Yêu thích
            </button>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 1: OVERVIEW — BRAIN STATS, SERENDIPITY SPOTLIGHT & HEATMAP
         =================================================================== */}
      {subTab === 'OVERVIEW' && (
        <div className="nv-tab-content page-fade-in">
          {/* KPI Strip */}
          <div className="nv-kpi-grid">
            <div className="nv-kpi-card" onClick={() => setSubTab('DIARY')}>
              <span className="nv-kpi-label">📖 Chuỗi Viết Nhật Ký</span>
              <strong className="nv-kpi-val" style={{ color: '#f0c878' }}>
                🔥 {diaryStreak.currentStreak} ngày
              </strong>
              <span className="nv-kpi-sub">
                {notesHub.diaryEntries.length} trang • Kỷ lục {diaryStreak.longestStreak} ngày
              </span>
            </div>

            <div className="nv-kpi-card" onClick={() => setSubTab('MINDSET')}>
              <span className="nv-kpi-label">🧠 Kho Tư Duy & Ngộ Ra</span>
              <strong className="nv-kpi-val" style={{ color: '#ce93d8' }}>
                {notesHub.mindsetNotes.length} tư duy
              </strong>
              <span className="nv-kpi-sub">
                💎 {internalizedMindsetCount} đã thấm nhuần
              </span>
            </div>

            <div className="nv-kpi-card" onClick={() => setSubTab('HACKS')}>
              <span className="nv-kpi-label">💡 Mẹo, Bí Kíp & Ý Tưởng</span>
              <strong className="nv-kpi-val" style={{ color: '#7DBFA8' }}>
                {optNotes.length} bí kíp
              </strong>
              <span className="nv-kpi-sub">
                ⚡ Đã áp dụng {totalHackApplied} lần
              </span>
            </div>

            <div className="nv-kpi-card" onClick={() => setSubTab('ARCHIVE')}>
              <span className="nv-kpi-label">🏷️ Mạng Lưới Chủ Đề</span>
              <strong className="nv-kpi-val" style={{ color: '#64b5f6' }}>
                {allTagsIndex.length} #tags
              </strong>
              <span className="nv-kpi-sub">Liên kết thông minh giữa 3 kho note</span>
            </div>
          </div>

          {/* DAILY SERENDIPITY + WRITING HEATMAP */}
          <div className="nv-overview-top-grid">
            {/* Serendipity Spotlight */}
            <div className="zen-card nv-serendipity-card">
              <div className="nv-panel-head">
                <div>
                  <span className="zen-tag-red">✨ ÔN LẠI NGẪU NHIÊN (SERENDIPITY)</span>
                  <h3>Đọc lại để không quên những điều đắt giá bạn từng ghi</h3>
                </div>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => {
                    onPlayWoodenFish(0.5);
                    setSerendipitySeed((s) => s + 1);
                  }}
                >
                  <Dice5 size={14} /> Đổi thẻ khác
                </button>
              </div>

              <div className="nv-serendipity-grid">
                <div className="nv-serendipity-box is-mindset">
                  <div className="nv-serendipity-kicker">🧠 Tư duy nhắc lại hôm nay</div>
                  {serendipity.mindset ? (
                    <>
                      <blockquote className="nv-serendipity-quote">
                        “{serendipity.mindset.coreQuote}”
                      </blockquote>
                      <div className="nv-serendipity-meta">
                        <span>
                          {MINDSET_SOURCE_META[serendipity.mindset.sourceType].icon}{' '}
                          {serendipity.mindset.sourceName ||
                            MINDSET_SOURCE_META[serendipity.mindset.sourceType].shortLabel}
                        </span>
                        <button
                          type="button"
                          className="nv-mini-action"
                          onClick={() => handleCycleMindsetMastery(serendipity.mindset!)}
                        >
                          ✓ Đã thấm (+1)
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="nv-muted-empty">
                      Chưa có Tư Duy nào. Hãy ghi lại 1 tư duy hay bạn vừa ngộ ra ở khung trên!
                    </p>
                  )}
                </div>

                <div className="nv-serendipity-box is-hack">
                  <div className="nv-serendipity-kicker">💡 Bí kíp áp dụng hôm nay</div>
                  {serendipity.hack ? (
                    <>
                      <strong className="nv-serendipity-hack-title">
                        {HACK_CATEGORY_META[serendipity.hack.category].icon}{' '}
                        {serendipity.hack.title}
                      </strong>
                      <p className="nv-serendipity-hack-desc">
                        {serendipity.hack.content.slice(0, 160)}
                        {serendipity.hack.content.length > 160 ? '...' : ''}
                      </p>
                      <div className="nv-serendipity-meta">
                        <span>{serendipity.hack.timeSavedHint || 'Mẹo tối ưu hóa'}</span>
                        <button
                          type="button"
                          className="nv-mini-action"
                          onClick={() => handleApplyHack(serendipity.hack!)}
                        >
                          ⚡ Áp dụng (+1)
                        </button>
                      </div>
                    </>
                  ) : (
                    <p className="nv-muted-empty">Chưa có Bí Kíp nào được lưu.</p>
                  )}
                </div>
              </div>

              <div className="nv-daily-prompt-strip">
                <span>💭 Gợi ý viết Nhật Ký hôm nay:</span>
                <em>“{serendipity.prompt}”</em>
                <button
                  type="button"
                  className="nv-mini-action"
                  onClick={() => {
                    setEditingDiary(null);
                    setDiaryModalDate(todayStr);
                    setDiaryModalOpen(true);
                  }}
                >
                  Viết ngay →
                </button>
              </div>
            </div>

            {/* 12-Week Brain Writing Heatmap */}
            <div className="zen-card nv-heatmap-card">
              <div className="nv-panel-head">
                <div>
                  <span className="zen-tag-red">🔥 NHỊP ĐỘ GHI CHÉP 12 TUẦN</span>
                  <h3>Bản Đồ Tích Lũy Não Bộ</h3>
                </div>
              </div>
              <div className="nv-heatmap-grid">
                {heatmapCells.map((cell) => (
                  <div
                    key={cell.date}
                    className={`nv-heatmap-cell lvl-${cell.level}`}
                    title={`${formatViDateShort(cell.date)}: ${cell.total} ghi chú (📖 ${cell.diaryCount} Nhật ký • 🧠 ${cell.mindsetCount} Tư duy • 💡 ${cell.hackCount} Bí kíp)`}
                    onClick={() => {
                      if (cell.diaryCount > 0) {
                        setDiarySelectedDate(cell.date);
                        setDiaryMonth(cell.date.slice(0, 7));
                        setSubTab('DIARY');
                      }
                    }}
                  />
                ))}
              </div>
              <div className="nv-heatmap-legend">
                <span>Ít</span>
                <span className="nv-heatmap-cell lvl-0" />
                <span className="nv-heatmap-cell lvl-1" />
                <span className="nv-heatmap-cell lvl-2" />
                <span className="nv-heatmap-cell lvl-3" />
                <span className="nv-heatmap-cell lvl-4" />
                <span>Nhiều</span>
              </div>

              {allTagsIndex.length > 0 && (
                <div className="nv-popular-tags-block">
                  <span className="nv-field-hint">🏷️ Chủ đề ghi nhiều nhất:</span>
                  <div className="nv-tag-row">
                    {allTagsIndex.slice(0, 10).map((t) => (
                      <button
                        key={t.tag}
                        type="button"
                        className={`nv-tag-chip ${selectedTagFilter === t.tag ? 'active' : ''}`}
                        onClick={() =>
                          setSelectedTagFilter(selectedTagFilter === t.tag ? null : t.tag)
                        }
                      >
                        #{t.tag} <small>({t.total})</small>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Unified Stream */}
          <div className="nv-stream-header">
            <h3>
              📚 Dòng chảy ghi chú gần nhất ({unifiedFeed.length})
              {selectedTagFilter ? ` • #${selectedTagFilter}` : ''}
            </h3>
          </div>
          {unifiedFeed.length === 0 ? (
            <div className="zen-card nv-empty-state">
              <span style={{ fontSize: 36 }}>✨</span>
              <h4>Không gian ghi chú riêng của bạn đã sẵn sàng!</h4>
              <p>
                Dùng ô <strong>Ghi nhanh 3 giây</strong> ở trên cùng để lưu trang Nhật Ký đầu
                tiên, một Tư Duy bạn vừa ngộ ra, hoặc một Mẹo/Ý Tưởng cực hay.
              </p>
            </div>
          ) : (
            <div className="nv-cards-stack">
              {unifiedFeed.slice(0, 24).map((entry) =>
                entry.kind === 'DIARY'
                  ? renderDiaryCard(entry.item)
                  : entry.kind === 'MINDSET'
                  ? renderMindsetCard(entry.item)
                  : renderHackCard(entry.item)
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 2: DIARY — CALENDAR, MOOD TRACKER, ON THIS DAY & TIMELINE
         =================================================================== */}
      {subTab === 'DIARY' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-diary-layout">
            {/* Left Sidebar: Mood Calendar + Filters */}
            <aside className="nv-diary-sidebar">
              <div className="zen-card nv-calendar-card">
                <div className="nv-cal-head">
                  <button
                    type="button"
                    className="nv-icon-btn"
                    onClick={() => setDiaryMonth((m) => shiftMonthYm(m, -1))}
                  >
                    <ChevronLeft size={16} />
                  </button>
                  <strong>
                    Tháng {Number(diaryMonth.slice(5, 7))}/{diaryMonth.slice(0, 4)}
                  </strong>
                  <button
                    type="button"
                    className="nv-icon-btn"
                    onClick={() => setDiaryMonth((m) => shiftMonthYm(m, 1))}
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>

                <div className="nv-cal-weekdays">
                  {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((w) => (
                    <span key={w}>{w}</span>
                  ))}
                </div>

                <div className="nv-cal-grid">
                  {calendarCells.map((cell, idx) => {
                    if (!cell.inMonth) return <span key={`empty-${idx}`} className="nv-cal-empty" />;
                    const info = diaryMoodByDate.get(cell.dateStr);
                    const isToday = cell.dateStr === todayStr;
                    const isSelected = diarySelectedDate === cell.dateStr;
                    const moodColor = info ? DIARY_MOOD_META[info.mood].color : undefined;
                    return (
                      <button
                        key={cell.dateStr}
                        type="button"
                        className={`nv-cal-day ${isToday ? 'is-today' : ''} ${
                          isSelected ? 'is-selected' : ''
                        } ${info ? 'has-entry' : ''}`}
                        onClick={() =>
                          setDiarySelectedDate(isSelected ? null : cell.dateStr)
                        }
                        title={
                          info
                            ? `${formatViDateShort(cell.dateStr)}: ${info.count} trang nhật ký (${
                                DIARY_MOOD_META[info.mood].label
                              })`
                            : `${formatViDateShort(cell.dateStr)} — bấm để lọc hoặc viết cho ngày này`
                        }
                      >
                        <span>{cell.dayNum}</span>
                        {info && (
                          <span
                            className="nv-cal-mood-dot"
                            style={{ background: moodColor }}
                          />
                        )}
                      </button>
                    );
                  })}
                </div>

                <div className="nv-cal-footer">
                  {diarySelectedDate ? (
                    <>
                      <button
                        type="button"
                        className="zen-btn zen-btn-seal"
                        style={{ width: '100%', fontSize: 12.5, padding: '7px 10px' }}
                        onClick={() => {
                          setEditingDiary(null);
                          setDiaryModalDate(diarySelectedDate);
                          setDiaryModalOpen(true);
                        }}
                      >
                        <Plus size={14} /> Viết cho ngày {formatViDateShort(diarySelectedDate)}
                      </button>
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        style={{ width: '100%', fontSize: 12, padding: '6px 10px', marginTop: 6 }}
                        onClick={() => setDiarySelectedDate(null)}
                      >
                        Xem tất cả các ngày
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      className="zen-btn zen-btn-seal"
                      style={{ width: '100%', fontSize: 12.5, padding: '8px 10px' }}
                      onClick={() => {
                        setEditingDiary(null);
                        setDiaryModalDate(todayStr);
                        setDiaryModalOpen(true);
                      }}
                    >
                      <Plus size={14} /> Viết Nhật Ký Hôm Nay
                    </button>
                  )}
                </div>
              </div>

              {/* Mood Filter */}
              <div className="zen-card nv-mood-filter-card">
                <strong style={{ fontSize: 13, marginBottom: 8, display: 'block' }}>
                  🎭 Lọc theo Tâm Trạng
                </strong>
                <div className="nv-mood-filter-list">
                  <button
                    type="button"
                    className={`nv-filter-pill ${diaryMoodFilter === 'ALL' ? 'active' : ''}`}
                    onClick={() => setDiaryMoodFilter('ALL')}
                  >
                    Tất cả ({notesHub.diaryEntries.length})
                  </button>
                  {(Object.keys(DIARY_MOOD_META) as DiaryMood[]).map((mKey) => {
                    const cnt = notesHub.diaryEntries.filter((d) => d.mood === mKey).length;
                    return (
                      <button
                        key={mKey}
                        type="button"
                        className={`nv-filter-pill ${diaryMoodFilter === mKey ? 'active' : ''}`}
                        onClick={() => setDiaryMoodFilter(mKey)}
                      >
                        {DIARY_MOOD_META[mKey].emoji} {DIARY_MOOD_META[mKey].shortLabel} ({cnt})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* On This Day Flashback */}
              {onThisDayDiaries.length > 0 && (
                <div className="zen-card nv-on-this-day-card">
                  <span className="zen-tag-red">🕰️ NGÀY NÀY TRƯỚC ĐÂY</span>
                  {onThisDayDiaries.map((d) => (
                    <div
                      key={d.id}
                      className="nv-otd-item"
                      onClick={() => {
                        setDiarySelectedDate(d.date);
                        setDiaryMonth(d.date.slice(0, 7));
                      }}
                    >
                      <strong>
                        {DIARY_MOOD_META[d.mood].emoji} {formatViDateShort(d.date)}
                      </strong>
                      <p>{d.title}</p>
                    </div>
                  ))}
                </div>
              )}
            </aside>

            {/* Right Main Timeline */}
            <div className="nv-diary-main">
              {filteredDiaries.length === 0 ? (
                <div className="zen-card nv-empty-state">
                  <Calendar size={34} color="#f0c878" />
                  <h4>
                    {diarySelectedDate
                      ? `Chưa có trang Nhật Ký nào cho ngày ${formatViDateShort(diarySelectedDate)}`
                      : 'Trang Nhật Ký Đời Sống đang chờ những dòng đầu tiên'}
                  </h4>
                  <p>
                    Viết nhật ký mỗi tối chỉ 5 phút giúp giải tỏa đầu óc, nhìn rõ cảm xúc và lưu
                    lại hành trình trưởng thành của chính bạn.
                  </p>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => {
                      setEditingDiary(null);
                      setDiaryModalDate(diarySelectedDate || todayStr);
                      setDiaryModalOpen(true);
                    }}
                  >
                    <Plus size={15} /> Viết trang Nhật Ký ngay
                  </button>
                </div>
              ) : (
                <div className="nv-cards-stack">{filteredDiaries.map(renderDiaryCard)}</div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 3: MINDSET & WISDOM VAULT
         =================================================================== */}
      {subTab === 'MINDSET' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-toolbar-row">
            <div className="nv-filter-group">
              <button
                type="button"
                className={`nv-filter-pill ${mindsetSourceFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setMindsetSourceFilter('ALL')}
              >
                Tất cả nguồn ({notesHub.mindsetNotes.length})
              </button>
              {(Object.keys(MINDSET_SOURCE_META) as MindsetSourceType[]).map((sKey) => (
                <button
                  key={sKey}
                  type="button"
                  className={`nv-filter-pill ${mindsetSourceFilter === sKey ? 'active' : ''}`}
                  onClick={() => setMindsetSourceFilter(sKey)}
                >
                  {MINDSET_SOURCE_META[sKey].icon} {MINDSET_SOURCE_META[sKey].shortLabel}
                </button>
              ))}
            </div>

            <div className="nv-filter-group">
              <select
                className="zen-input nv-compact-select"
                value={mindsetDomainFilter}
                onChange={(e) => setMindsetDomainFilter(e.target.value as 'ALL' | MindsetDomain)}
              >
                <option value="ALL">🌐 Mọi lĩnh vực tư duy</option>
                {(Object.keys(MINDSET_DOMAIN_META) as MindsetDomain[]).map((d) => (
                  <option key={d} value={d}>
                    {MINDSET_DOMAIN_META[d].icon} {MINDSET_DOMAIN_META[d].label}
                  </option>
                ))}
              </select>

              <select
                className="zen-input nv-compact-select"
                value={mindsetMasteryFilter}
                onChange={(e) =>
                  setMindsetMasteryFilter(e.target.value as 'ALL' | MindsetMasteryStage)
                }
              >
                <option value="ALL">📊 Mọi mức độ thấm</option>
                {(Object.keys(MINDSET_MASTERY_META) as MindsetMasteryStage[]).map((st) => (
                  <option key={st} value={st}>
                    {MINDSET_MASTERY_META[st].icon} {MINDSET_MASTERY_META[st].label}
                  </option>
                ))}
              </select>

              {unimportedBookHighlights.length > 0 && (
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ borderColor: '#5BAE93', color: '#a8d8c6', padding: '7px 12px', fontSize: 12.5 }}
                  onClick={() => setImportBooksOpen(true)}
                >
                  <BookOpen size={14} /> Kéo {unimportedBookHighlights.length} trích dẫn từ Sách Monk
                </button>
              )}

              <button
                type="button"
                className="zen-btn zen-btn-seal"
                style={{ padding: '7px 13px', fontSize: 12.5 }}
                onClick={() => setFlashcardOpen(true)}
              >
                🎴 Chế độ Lật Thẻ Ôn Tập
              </button>
            </div>
          </div>

          {filteredMindsets.length === 0 ? (
            <div className="zen-card nv-empty-state">
              <span style={{ fontSize: 38 }}>🧠</span>
              <h4>Kho Tư Duy & Ngộ Ra chưa có thẻ nào khớp bộ lọc</h4>
              <p>
                Mỗi khi bạn chợt ngộ ra một chân lý, nghe được câu nói sâu sắc từ ai đó, hay đọc
                thấy một đoạn cực thấm trong sách — hãy đóng khung nó thành Thẻ Tư Duy tại đây để
                ôn lại trọn đời!
              </p>
              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setEditingMindset(null);
                    setMindsetModalOpen(true);
                  }}
                >
                  <Plus size={15} /> Ghi Tư Duy Đầu Tiên
                </button>
                {unimportedBookHighlights.length > 0 && (
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => setImportBooksOpen(true)}
                  >
                    📚 Kéo {unimportedBookHighlights.length} trích dẫn từ Thư Phòng Sách
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="nv-mindset-masonry">{filteredMindsets.map(renderMindsetCard)}</div>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 4: HACKS, TRICKS & IDEAS (UPGRADED MONK TAB 8 — LIVE SYNC!)
         =================================================================== */}
      {subTab === 'HACKS' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-hacks-sync-banner">
            <Lightbulb size={16} color="#f0c878" />
            <span>
              <strong>Tích hợp liền mạch với Lên Núi (Monk):</strong> Toàn bộ Bí Kíp & Ý Tưởng cũ
              của bạn đều nằm tại đây. Những bí kíp được bấm <strong>📌 Ghim Pomodoro</strong> sẽ
              tự động xuất hiện nhắc nhở ngay trong Phòng Tập Trung Pomodoro & được AI tham khảo xếp
              lịch!
            </span>
          </div>

          <div className="nv-toolbar-row">
            <div className="nv-filter-group">
              <button
                type="button"
                className={`nv-filter-pill ${hackCatFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setHackCatFilter('ALL')}
              >
                Tất cả ({optNotes.length})
              </button>
              <button
                type="button"
                className={`nv-filter-pill ${hackCatFilter === 'PINNED' ? 'active' : ''}`}
                onClick={() => setHackCatFilter('PINNED')}
              >
                📌 Ghim Pomodoro ({optNotes.filter((n) => n.isPinned).length})
              </button>
              {(Object.keys(HACK_CATEGORY_META) as OptimizationCategory[]).map((cKey) => (
                <button
                  key={cKey}
                  type="button"
                  className={`nv-filter-pill ${hackCatFilter === cKey ? 'active' : ''}`}
                  onClick={() => setHackCatFilter(cKey)}
                >
                  {HACK_CATEGORY_META[cKey].icon} {HACK_CATEGORY_META[cKey].shortLabel}
                </button>
              ))}
            </div>

            <div className="nv-filter-group">
              <select
                className="zen-input nv-compact-select"
                value={hackStatusFilter}
                onChange={(e) => setHackStatusFilter(e.target.value as 'ALL' | OptimizationStatus)}
              >
                <option value="ALL">🧪 Mọi trạng thái</option>
                {(Object.keys(HACK_STATUS_META) as OptimizationStatus[]).map((st) => (
                  <option key={st} value={st}>
                    {HACK_STATUS_META[st].icon} {HACK_STATUS_META[st].label}
                  </option>
                ))}
              </select>

              {db.peakGoals.length > 0 && (
                <select
                  className="zen-input nv-compact-select"
                  value={hackGoalFilter}
                  onChange={(e) => setHackGoalFilter(e.target.value)}
                >
                  <option value="ALL">⛰️ Mọi Đỉnh Núi</option>
                  <option value="GENERAL">🌐 Mẹo chung</option>
                  {db.peakGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      ⛰️ {g.title}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {filteredHacks.length === 0 ? (
            <div className="zen-card nv-empty-state">
              <span style={{ fontSize: 36 }}>💡</span>
              <h4>Chưa có Bí Kíp / Mẹo / Ý Tưởng nào khớp bộ lọc</h4>
              <p>Ghi ngay các trick hay, mẹo học nhanh, combo 1 công đôi việc để áp dụng lặp lại!</p>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => {
                  setEditingHack(null);
                  setHackModalOpen(true);
                }}
              >
                <Plus size={15} /> Thêm Bí Kíp / Ý Tưởng Mới
              </button>
            </div>
          ) : (
            <div className="nv-mindset-masonry">{filteredHacks.map(renderHackCard)}</div>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 5: TAGS EXPLORER, BACKLINKS & PORTABLE MARKDOWN / JSON BACKUP
         =================================================================== */}
      {subTab === 'ARCHIVE' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-archive-grid">
            {/* Tag Cloud Explorer */}
            <div className="zen-card">
              <span className="zen-tag-red">🏷️ MẠNG LƯỚI #TAGS XUYÊN SUỐT 3 KHO NOTE</span>
              <h3 style={{ marginTop: 6, marginBottom: 12 }}>
                Chọn 1 chủ đề để xem tất cả Nhật Ký + Tư Duy + Bí Kíp liên quan
              </h3>

              {allTagsIndex.length === 0 ? (
                <p className="nv-muted-empty">
                  Chưa có thẻ #tag nào. Khi viết Nhật Ký, Tư Duy hay Bí Kíp, hãy thêm vài #tag (VD:
                  `ky-luat`, `tieng-trung`, `tai-chinh`) để hệ thống tự nối mạng lưới kiến thức!
                </p>
              ) : (
                <div className="nv-tag-cloud-grid">
                  {allTagsIndex.map((item) => (
                    <button
                      key={item.tag}
                      type="button"
                      className={`nv-tag-cloud-card ${selectedTagFilter === item.tag ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedTagFilter(item.tag);
                        setSubTab('OVERVIEW');
                      }}
                    >
                      <div className="nv-tag-cloud-name">#{item.tag}</div>
                      <div className="nv-tag-cloud-counts">
                        <strong>{item.total} ghi chú</strong>
                        <span>
                          {item.diaryCount > 0 ? `📖${item.diaryCount} ` : ''}
                          {item.mindsetCount > 0 ? `🧠${item.mindsetCount} ` : ''}
                          {item.hackCount > 0 ? `💡${item.hackCount}` : ''}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Export / Import Ownership Box */}
            <div className="zen-card">
              <span className="zen-tag-red">📦 SỞ HỮU DỮ LIỆU 100% — XUẤT MARKDOWN & SAO LƯU</span>
              <h3 style={{ marginTop: 6, marginBottom: 10 }}>
                Xuất file chuẩn Markdown (.md) & Backup JSON
              </h3>
              <p style={{ fontSize: 13.5, color: '#b5beb9', lineHeight: 1.6, marginBottom: 16 }}>
                Toàn bộ ghi chú của bạn luôn lưu offline an toàn trong máy (cùng DB Super App). Bạn
                cũng có thể xuất toàn bộ Nhật Ký + Tư Duy + Bí Kíp thành file <code>.md</code> chuẩn
                mở được trên Obsidian / Notion bất cứ lúc nào.
              </p>

              <div className="nv-export-actions">
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={handleExportAllMarkdown}
                >
                  <FileText size={15} /> Xuất toàn bộ ra file Markdown (.md)
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={handleExportJsonBackup}
                >
                  <Download size={15} /> Sao lưu riêng MindVault (.json)
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => importJsonInputRef.current?.click()}
                >
                  <Upload size={15} /> Nhập / Gộp file Backup (.json)
                </button>
                <input
                  ref={importJsonInputRef}
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={handleImportJsonFile}
                />
              </div>

              {unimportedBookHighlights.length > 0 && (
                <div className="nv-book-bridge-box">
                  <div>
                    <strong>📚 Phát hiện {unimportedBookHighlights.length} trích dẫn trong Thư Phòng Sách Monk</strong>
                    <p>Bạn có thể kéo toàn bộ sang Kho Tư Duy để ôn tập bằng Flashcard mỗi ngày!</p>
                  </div>
                  <button
                    type="button"
                    className="zen-btn zen-btn-primary"
                    onClick={() => setImportBooksOpen(true)}
                  >
                    Xem & Nhập ngay
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <DiaryEditorModal
        isOpen={diaryModalOpen}
        editingEntry={editingDiary}
        defaultDate={diaryModalDate}
        suggestedTags={topTagNames}
        onSave={handleSaveDiary}
        onDelete={handleDeleteDiary}
        onClose={() => setDiaryModalOpen(false)}
        onZoomPhoto={onZoomPhoto}
      />

      <MindsetEditorModal
        isOpen={mindsetModalOpen}
        editingNote={editingMindset}
        books={db.books || []}
        suggestedTags={topTagNames}
        onSave={handleSaveMindset}
        onDelete={handleDeleteMindset}
        onClose={() => setMindsetModalOpen(false)}
        onZoomPhoto={onZoomPhoto}
      />

      <HackEditorModal
        isOpen={hackModalOpen}
        editingNote={editingHack}
        peakGoals={db.peakGoals || []}
        suggestedTags={topTagNames}
        onSave={handleSaveHack}
        onDelete={handleDeleteHack}
        onClose={() => setHackModalOpen(false)}
        onZoomPhoto={onZoomPhoto}
      />

      <MindsetFlashcardModal
        isOpen={flashcardOpen}
        notes={notesHub.mindsetNotes}
        onReviewMark={handleReviewMindset}
        onClose={() => setFlashcardOpen(false)}
      />

      <ImportBookHighlightsModal
        isOpen={importBooksOpen}
        candidates={unimportedBookHighlights}
        onImportOne={(it) => handleImportBookHighlights([it])}
        onImportAll={handleImportBookHighlights}
        onClose={() => setImportBooksOpen(false)}
      />
    </div>
  );
});
