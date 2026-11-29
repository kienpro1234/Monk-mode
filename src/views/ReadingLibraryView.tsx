import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookMarked,
  BookOpen,
  Camera,
  Check,
  Edit3,
  ExternalLink,
  FileText,
  Flame,
  Globe,
  Link2,
  Play,
  Plus,
  Quote,
  Search,
  Settings2,
  Sparkles,
  Star,
  Swords,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BookEntity,
  BookStatus,
  MonkDatabaseSchema,
  ZoomedPhotoItem,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  BOOK_COVER_PALETTES,
  BOOK_STATUS_META,
  computeBookProgressPct,
  computeReadingLibraryStats,
  detectBookFileKind,
  filterAndSortBooks,
  findMatchingReadingRituals,
  formatBookFileSize,
  getBookCoverPalette,
  normalizeExternalWebUrl,
} from '../services/readingLibraryEngine';
import {
  desktopBridge,
  resolveBookAssetUrl,
  resolveProofImageUrl,
} from '../services/desktopBridge';
import { compressImagePreservingAspect } from '../utils/proofOfWork';
import { AutoGrowTextarea } from '../components/AutoGrowTextarea';
import { MultiImageAttachBar } from '../components/MultiImageAttachBar';
import { SafeNumberInput } from '../components/SafeNumberInput';
import { TabPurposeBanner } from '../components/TabPurposeBanner';
import { BookReaderModal } from '../components/BookReaderModal';

interface ReadingLibraryViewProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  focusedBookId?: string | null;
  onSaveBook: (book: Omit<BookEntity, 'highlights' | 'createdAt' | 'updatedAt'> & { id?: string }) => void;
  onDeleteBook: (bookId: string) => void;
  onChangeBookStatus: (bookId: string, status: BookStatus) => void;
  onRateBook: (bookId: string, rating: 1 | 2 | 3 | 4 | 5) => void;
  onLogReadingSession: (params: {
    bookId: string;
    newCurrentPage?: number;
    pagesDelta?: number;
    durationMins: number;
    note?: string;
    syncToTimeAudit: boolean;
  }) => void;
  onAddBookHighlight: (
    bookId: string,
    content: string,
    page?: number,
    imageUris?: string[]
  ) => void;
  onDeleteBookHighlight: (bookId: string, highlightId: string) => void;
  onUpdateReadingGoals: (dailyPages: number, dailyMins: number) => void;
  onStartReadingPomodoro: (
    book: BookEntity,
    mins?: number,
    opts?: { minimizeToCorner?: boolean }
  ) => void;
  onQuickCreateReadingRitual: () => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

const BOOK_CATEGORIES = [
  'Phát Triển Bản Thân & Kỷ Luật',
  'Tâm Lý Học & Tư Duy',
  'Ngoại Ngữ & Chuyên Môn',
  'Kinh Doanh & Tài Chính',
  'Lịch Sử & Triết Học',
  'Khoa Học & Công Nghệ',
  'Văn Học & Tiểu Thuyết',
  'Sức Khỏe & Lối Sống',
];

async function compressCoverImageBlob(file: Blob): Promise<string> {
  const { dataUrl } = await compressImagePreservingAspect(file, {
    maxLongEdge: 1000,
    quality: 0.88,
  });
  return dataUrl;
}

export const ReadingLibraryView: React.FC<ReadingLibraryViewProps> = React.memo(({
  db,
  todayStr,
  focusedBookId,
  onSaveBook,
  onDeleteBook,
  onChangeBookStatus,
  onRateBook,
  onLogReadingSession,
  onAddBookHighlight,
  onDeleteBookHighlight,
  onUpdateReadingGoals,
  onStartReadingPomodoro,
  onQuickCreateReadingRitual,
  onZoomPhoto,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | BookStatus>('READING');
  const [searchQuery, setSearchQuery] = useState('');
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);

  // Selected Book Detail Modal + Reader Modal
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [confirmDeleteBookId, setConfirmDeleteBookId] = useState<string | null>(null);
  const [readerState, setReaderState] = useState<{
    bookId: string;
    initialMode?: 'FILE' | 'WEB';
  } | null>(null);

  // Add / Edit Book Modal State
  const [formOpen, setFormOpen] = useState(false);
  const [editingBookId, setEditingBookId] = useState<string | null>(null);
  const [titleDraft, setTitleDraft] = useState('');
  const [authorDraft, setAuthorDraft] = useState('');
  const [categoryDraft, setCategoryDraft] = useState(BOOK_CATEGORIES[0]);
  const [statusDraft, setStatusDraft] = useState<BookStatus>('READING');
  const [totalPagesDraft, setTotalPagesDraft] = useState(250);
  const [currentPageDraft, setCurrentPageDraft] = useState(0);
  const [coverColorDraft, setCoverColorDraft] = useState('jade');
  const [coverImageUriDraft, setCoverImageUriDraft] = useState('');
  const [coverUrlInput, setCoverUrlInput] = useState('');
  const [coverUploading, setCoverUploading] = useState(false);

  // Attached Book File & Web Link
  const [bookFileUriDraft, setBookFileUriDraft] = useState('');
  const [bookFileNameDraft, setBookFileNameDraft] = useState('');
  const [bookFileMimeDraft, setBookFileMimeDraft] = useState('');
  const [bookFileSizeDraft, setBookFileSizeDraft] = useState<number | undefined>(undefined);
  const [bookFileUploading, setBookFileUploading] = useState(false);
  const [bookFileError, setBookFileError] = useState<string | null>(null);
  const [readUrlDraft, setReadUrlDraft] = useState('');

  const [linkedGoalIdDraft, setLinkedGoalIdDraft] = useState('');
  const [whyReadDraft, setWhyReadDraft] = useState('');

  // Quick Reading Log inside Detail Modal
  const [logPageInput, setLogPageInput] = useState<string>('');
  const [logMinsInput, setLogMinsInput] = useState<number>(20);
  const [logSyncTimeAudit, setLogSyncTimeAudit] = useState<boolean>(true);

  // Highlights input inside Detail Modal
  const [highlightTextDraft, setHighlightTextDraft] = useState('');
  const [highlightPageDraft, setHighlightPageDraft] = useState('');
  const [highlightImagesDraft, setHighlightImagesDraft] = useState<string[]>([]);

  const coverInputRef = useRef<HTMLInputElement | null>(null);
  const detailCoverInputRef = useRef<HTMLInputElement | null>(null);
  const bookFileInputRef = useRef<HTMLInputElement | null>(null);

  const stats = useMemo(() => computeReadingLibraryStats(db, todayStr), [db, todayStr]);
  const matchingRituals = useMemo(
    () => findMatchingReadingRituals(db, todayStr),
    [db, todayStr]
  );
  const [goalPagesDraft, setGoalPagesDraft] = useState(stats.dailyGoalPages);
  const [goalMinsDraft, setGoalMinsDraft] = useState(stats.dailyGoalMins);

  const books = db.books || [];
  const visibleBooks = useMemo(
    () => filterAndSortBooks(books, { statusFilter, searchQuery }),
    [books, statusFilter, searchQuery]
  );

  const selectedBook = useMemo(
    () => (selectedBookId ? books.find((b) => b.id === selectedBookId) || null : null),
    [books, selectedBookId]
  );

  const readerBook = useMemo(
    () => (readerState ? books.find((b) => b.id === readerState.bookId) || null : null),
    [books, readerState]
  );

  const goalsMap = useMemo(
    () => new Map((db.peakGoals || []).map((g) => [g.id, g.title])),
    [db.peakGoals]
  );

  const recentLogsForSelectedBook = useMemo(() => {
    if (!selectedBook) return [];
    return (db.bookReadingLogs || [])
      .filter((l) => l.bookId === selectedBook.id)
      .slice(0, 5);
  }, [db.bookReadingLogs, selectedBook]);

  // Sync quick-log page default whenever user opens a book detail modal
  useEffect(() => {
    if (!selectedBook) return;
    setLogPageInput(String(Math.min(selectedBook.totalPages, selectedBook.currentPage + 15)));
    setLogMinsInput(stats.dailyGoalMins || 20);
    setConfirmDeleteBookId(null);
    setHighlightTextDraft('');
    setHighlightImagesDraft([]);
    setHighlightPageDraft(selectedBook.currentPage > 0 ? String(selectedBook.currentPage) : '');
  }, [selectedBook?.id, selectedBook?.currentPage, selectedBook?.totalPages]);

  const resetForm = () => {
    setEditingBookId(null);
    setTitleDraft('');
    setAuthorDraft('');
    setCategoryDraft(BOOK_CATEGORIES[0]);
    setStatusDraft(statusFilter === 'WANT_TO_READ' ? 'WANT_TO_READ' : 'READING');
    setTotalPagesDraft(250);
    setCurrentPageDraft(0);
    setCoverColorDraft('jade');
    setCoverImageUriDraft('');
    setCoverUrlInput('');
    setBookFileUriDraft('');
    setBookFileNameDraft('');
    setBookFileMimeDraft('');
    setBookFileSizeDraft(undefined);
    setBookFileError(null);
    setReadUrlDraft('');
    setLinkedGoalIdDraft('');
    setWhyReadDraft('');
  };

  const openCreateForm = (presetStatus?: BookStatus) => {
    resetForm();
    if (presetStatus) setStatusDraft(presetStatus);
    setFormOpen(true);
  };

  const openEditForm = (book: BookEntity) => {
    setEditingBookId(book.id);
    setTitleDraft(book.title);
    setAuthorDraft(book.author || '');
    setCategoryDraft(book.category || BOOK_CATEGORIES[0]);
    setStatusDraft(book.status);
    setTotalPagesDraft(book.totalPages || 200);
    setCurrentPageDraft(book.currentPage || 0);
    setCoverColorDraft(book.coverColor || 'jade');
    setCoverImageUriDraft(book.coverImageUri || '');
    setCoverUrlInput(
      book.coverImageUri && /^https?:\/\//i.test(book.coverImageUri) ? book.coverImageUri : ''
    );
    setBookFileUriDraft(book.bookFileUri || '');
    setBookFileNameDraft(book.bookFileName || '');
    setBookFileMimeDraft(book.bookFileMime || '');
    setBookFileSizeDraft(book.bookFileSizeBytes);
    setBookFileError(null);
    setReadUrlDraft(book.readUrl || '');
    setLinkedGoalIdDraft(book.linkedGoalId || '');
    setWhyReadDraft(book.whyRead || '');
    setFormOpen(true);
  };

  const handleCoverFilePicked = async (file: File | Blob | null | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    try {
      const compressed = await compressCoverImageBlob(file);
      const uploadedUri = await desktopBridge.uploadBookCoverImage(compressed, 'bookcover');
      setCoverImageUriDraft(uploadedUri);
      setCoverUrlInput('');
    } finally {
      setCoverUploading(false);
    }
  };

  const handleQuickSwapCoverInDetail = async (book: BookEntity, file: File | null | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    try {
      const compressed = await compressCoverImageBlob(file);
      const uploadedUri = await desktopBridge.uploadBookCoverImage(compressed, 'bookcover');
      onSaveBook({
        id: book.id,
        title: book.title,
        author: book.author,
        category: book.category,
        coverColor: book.coverColor,
        coverImageUri: uploadedUri,
        bookFileUri: book.bookFileUri,
        bookFileName: book.bookFileName,
        bookFileMime: book.bookFileMime,
        bookFileSizeBytes: book.bookFileSizeBytes,
        readUrl: book.readUrl,
        status: book.status,
        totalPages: book.totalPages,
        currentPage: book.currentPage,
        linkedGoalId: book.linkedGoalId,
        whyRead: book.whyRead,
        rating: book.rating,
      });
    } finally {
      setCoverUploading(false);
    }
  };

  const handleBookFilePicked = async (file: File | null | undefined) => {
    if (!file) return;
    setBookFileError(null);
    setBookFileUploading(true);
    try {
      const res = await desktopBridge.uploadBookFile(file);
      if (res.ok && res.filename) {
        setBookFileUriDraft(res.filename);
        setBookFileNameDraft(res.originalName || file.name);
        setBookFileMimeDraft(res.mimeType || file.type || '');
        setBookFileSizeDraft(res.sizeBytes || file.size);
        // Auto-suggest book title from filename if still blank
        if (!titleDraft.trim()) {
          const cleanName = (file.name || '').replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
          if (cleanName) setTitleDraft(cleanName);
        }
      } else {
        setBookFileError(res.error || 'Không thể tải tệp sách lên.');
      }
    } finally {
      setBookFileUploading(false);
    }
  };

  const handleSubmitBookForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = titleDraft.trim();
    if (!cleanTitle) return;
    const total = Math.max(1, Math.round(totalPagesDraft || 200));
    const current = Math.max(0, Math.min(total, Math.round(currentPageDraft || 0)));
    const normalizedWebUrl = normalizeExternalWebUrl(readUrlDraft);
    const finalCoverUri =
      coverImageUriDraft.trim() || normalizeExternalWebUrl(coverUrlInput) || undefined;

    onSaveBook({
      id: editingBookId || undefined,
      title: cleanTitle,
      author: authorDraft.trim() || undefined,
      category: categoryDraft,
      coverColor: coverColorDraft,
      coverImageUri: finalCoverUri,
      bookFileUri: bookFileUriDraft || undefined,
      bookFileName: bookFileNameDraft || undefined,
      bookFileMime: bookFileMimeDraft || undefined,
      bookFileSizeBytes: bookFileSizeDraft,
      readUrl: normalizedWebUrl || undefined,
      status: current >= total ? 'COMPLETED' : statusDraft,
      totalPages: total,
      currentPage: statusDraft === 'COMPLETED' ? total : current,
      linkedGoalId: linkedGoalIdDraft || undefined,
      whyRead: whyReadDraft.trim() || undefined,
    });
    setFormOpen(false);
    resetForm();
  };

  const formPreviewCoverUrl = resolveBookAssetUrl(
    coverImageUriDraft || normalizeExternalWebUrl(coverUrlInput)
  );
  const formPalette = getBookCoverPalette(coverColorDraft);

  return (
    <section className="module-block">
      <div className="zen-card module-column-card">
        <div className="section-header-row" style={{ marginBottom: 10 }}>
          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
            <span className="zen-tag-red">THƯ PHÒNG TÍCH LŨY TRI THỨC (DAILY READING HABIT)</span>
            <h2 className="section-title" style={{ marginTop: 6 }}>
              📚 Thư Phòng Sách — Đang Đọc &amp; Kệ Lưu Đọc Sau
            </h2>
          </div>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => {
                setGoalPagesDraft(stats.dailyGoalPages);
                setGoalMinsDraft(stats.dailyGoalMins);
                setGoalEditorOpen((v) => !v);
              }}
            >
              <Settings2 size={15} />
              <span>
                Mục tiêu ngày ({stats.dailyGoalPages}tr / {stats.dailyGoalMins}p)
              </span>
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              onClick={() => openCreateForm('READING')}
            >
              <Plus size={16} />
              <span>+ Thêm Sách Mới</span>
            </button>
          </div>
        </div>

        <TabPurposeBanner
          purpose="Kệ sách tinh gọn: bên ngoài chỉ hiển thị ảnh bìa & tiến độ đọc cho thoáng mắt — bấm vào từng quyển sách để mở chi tiết, đọc trực tiếp tệp PDF/link web trong app, bật Pomodoro đọc sách (tự hỏi cập nhật trang sau mỗi hiệp) và tự động tick Nghi Thức đọc sách mỗi ngày."
          steps={[
            'Thêm sách kèm ảnh bìa, tệp PDF/TXT/MD hoặc link web đọc sách',
            'Bấm vào bìa sách để mở đọc ngay, chạy 🍅 Pomodoro hoặc ghi trích dẫn hay',
            'Đạt chỉ tiêu đọc hôm nay -> tự nối chuỗi & tự tick Nghi Thức "Đọc sách mỗi ngày"',
          ]}
        />

        {/* DAILY READING HABIT & STREAK DASHBOARD */}
        <div className="reading-habit-dashboard">
          <div className="reading-kpi-card is-primary">
            <div className="reading-kpi-label">📖 Mục tiêu đọc hôm nay ({todayStr})</div>
            <div className="reading-kpi-value">
              {stats.todayPages} / {stats.dailyGoalPages}{' '}
              <small style={{ fontSize: 13, color: '#A8D8C6' }}>trang</small>
              <span style={{ margin: '0 8px', opacity: 0.35 }}>|</span>
              {stats.todayMins} / {stats.dailyGoalMins}{' '}
              <small style={{ fontSize: 13, color: '#f0c878' }}>phút</small>
            </div>
            <div className="zen-progress-track" style={{ marginTop: 8, marginBottom: 6 }}>
              <div
                className="zen-progress-fill"
                style={{ width: `${Math.max(stats.todayPagesPct, stats.todayMinsPct)}%` }}
              />
            </div>
            <div className="reading-kpi-sub">
              {stats.todayGoalReached
                ? '✅ Đã hoàn thành chỉ tiêu đọc sách hôm nay!'
                : '⏳ Đọc thêm ít trang để nối dài chuỗi ngày đọc sách'}
            </div>

            {/* Ritual Auto-Sync Indicator */}
            <div className="reading-ritual-sync-row">
              {matchingRituals.length > 0 ? (
                matchingRituals.every((r) => r.completedToday) ? (
                  <span className="reading-sync-pill is-done">
                    <Sparkles size={12} /> Đã tự tick Nghi Thức: "{matchingRituals[0].itemTitle}"
                  </span>
                ) : (
                  <span className="reading-sync-pill">
                    <Link2 size={12} /> Tự tick Nghi Thức "{matchingRituals[0].itemTitle}" khi đạt chỉ tiêu
                  </span>
                )
              ) : (
                <button
                  type="button"
                  className="reading-sync-create-btn"
                  onClick={onQuickCreateReadingRitual}
                  title='Tự động thêm bước "Đọc sách mỗi ngày" vào Nghi Thức để liên kết đồng bộ'
                >
                  <Plus size={12} /> Tạo &amp; Liên kết Nghi Thức "Đọc sách mỗi ngày"
                </button>
              )}
            </div>
          </div>

          <div className="reading-kpi-card">
            <div className="reading-kpi-label">🔥 Chuỗi ngày đọc liên tiếp</div>
            <div className="reading-kpi-value" style={{ color: '#ffb74d' }}>
              {stats.readingStreakDays} <small style={{ fontSize: 13 }}>ngày</small>
            </div>
            <div className="reading-14d-strip" title="Lịch sử đọc 14 ngày gần nhất">
              {stats.last14Days.map((pt) => (
                <span
                  key={pt.date}
                  className={`reading-day-dot ${
                    pt.hitGoal ? 'is-hit' : pt.pages > 0 || pt.mins > 0 ? 'is-partial' : ''
                  } ${pt.date === todayStr ? 'is-today' : ''}`}
                  title={`${pt.date}: ${pt.pages} trang • ${pt.mins} phút`}
                />
              ))}
            </div>
            <div className="reading-kpi-sub">14 ngày gần nhất (Xanh: đạt mục tiêu)</div>
          </div>

          <div className="reading-kpi-card">
            <div className="reading-kpi-label">📚 Tủ sách cá nhân</div>
            <div className="reading-kpi-value">
              {stats.readingCount}{' '}
              <small style={{ fontSize: 12.5, color: '#7dbfa8' }}>đang đọc</small> &bull;{' '}
              {stats.wantToReadCount}{' '}
              <small style={{ fontSize: 12.5, color: '#f0c878' }}>đọc sau</small>
            </div>
            <div className="reading-kpi-sub">
              🏆 {stats.completedCount} đã xong &bull; ✍️ {stats.totalHighlightsCount} trích dẫn &bull; 📄{' '}
              {stats.totalPagesReadAllTime} trang tích lũy
            </div>
          </div>
        </div>

        {/* DAILY GOAL EDITOR */}
        {goalEditorOpen && (
          <div className="inline-add-box" style={{ marginBottom: 14, borderColor: '#f0c878' }}>
            <div className="inline-add-header">🎯 Chỉnh Chỉ Tiêu Đọc Sách Mỗi Ngày:</div>
            <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'center' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <span>Số trang / ngày:</span>
                <SafeNumberInput
                  className="zen-input"
                  style={{ width: 76, padding: '5px 8px', textAlign: 'center' }}
                  min={1}
                  max={300}
                  fallback={15}
                  value={goalPagesDraft}
                  onChange={setGoalPagesDraft}
                  ariaLabel="Số trang mỗi ngày"
                />
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13 }}>
                <span>Số phút / ngày:</span>
                <SafeNumberInput
                  className="zen-input"
                  style={{ width: 76, padding: '5px 8px', textAlign: 'center' }}
                  min={5}
                  max={240}
                  fallback={20}
                  value={goalMinsDraft}
                  onChange={setGoalMinsDraft}
                  ariaLabel="Số phút đọc mỗi ngày"
                />
              </label>
              <div style={{ display: 'flex', gap: 6 }}>
                {[
                  { p: 10, m: 15, label: 'Nhẹ (10tr/15p)' },
                  { p: 15, m: 20, label: 'Chuẩn (15tr/20p)' },
                  { p: 25, m: 30, label: 'Sâu (25tr/30p)' },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    className="pomo-preset-btn"
                    onClick={() => {
                      setGoalPagesDraft(preset.p);
                      setGoalMinsDraft(preset.m);
                    }}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                style={{ padding: '6px 14px', fontSize: 12.5 }}
                onClick={() => {
                  onUpdateReadingGoals(goalPagesDraft, goalMinsDraft);
                  setGoalEditorOpen(false);
                }}
              >
                <Check size={14} /> Lưu Mục Tiêu
              </button>
            </div>
          </div>
        )}

        {/* FILTER BAR */}
        <div className="unified-filter-bar">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {(
              [
                { id: 'READING', label: `📖 Đang đọc (${stats.readingCount})` },
                { id: 'WANT_TO_READ', label: `🔖 Lưu đọc sau (${stats.wantToReadCount})` },
                { id: 'COMPLETED', label: `🏆 Đã xong (${stats.completedCount})` },
                { id: 'PAUSED', label: `⏸ Tạm dừng (${stats.pausedCount})` },
                { id: 'ALL', label: `🌐 Tất cả (${stats.totalBooks})` },
              ] as Array<{ id: 'ALL' | BookStatus; label: string }>
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`zen-btn ${statusFilter === tab.id ? 'zen-btn-seal' : 'zen-btn-outline'}`}
                style={{ padding: '6px 11px', fontSize: 12.5 }}
                onClick={() => setStatusFilter(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="opt-search-wrap" style={{ flex: '1 1 220px', minWidth: 180 }}>
            <Search size={14} color="#9E9A8E" />
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: 12.5 }}
              placeholder="Tìm tên sách, tác giả, ghi chú tâm đắc..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* CLEAN BOOKSHELF AVATAR GRID (ONLY COVER + GENERAL PROGRESS OUTSIDE) */}
        {visibleBooks.length === 0 ? (
          <div className="empty-state-box" style={{ padding: '38px 22px', textAlign: 'center' }}>
            <BookOpen size={42} color="#7DBFA8" style={{ margin: '0 auto 10px' }} />
            <p className="zen-muted-text" style={{ fontSize: 14, marginBottom: 14 }}>
              {books.length === 0
                ? 'Thư Phòng chưa có quyển sách nào. Hãy thêm quyển sách đầu tiên bạn đang đọc hoặc muốn đọc sắp tới!'
                : 'Không có quyển sách nào trong mục này.'}
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => openCreateForm('READING')}
              >
                <BookOpen size={15} /> + Thêm Sách Đang Đọc
              </button>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => openCreateForm('WANT_TO_READ')}
              >
                <BookMarked size={15} /> + Lưu Sách Đọc Sau
              </button>
            </div>
          </div>
        ) : (
          <div className="reading-shelf-grid">
            {visibleBooks.map((book) => {
              const palette = getBookCoverPalette(book.coverColor);
              const pct = computeBookProgressPct(book);
              const meta = BOOK_STATUS_META[book.status];
              const coverUrl = resolveBookAssetUrl(book.coverImageUri);
              const hasFile = Boolean(book.bookFileUri);
              const hasWeb = Boolean(normalizeExternalWebUrl(book.readUrl));
              const fileKind = detectBookFileKind(book.bookFileName || book.bookFileUri, book.bookFileMime);
              const firstLineTitle = book.title.split('\n')[0];

              return (
                <button
                  key={book.id}
                  type="button"
                  className={`reading-shelf-tile status-${book.status.toLowerCase()}`}
                  onClick={() => setSelectedBookId(book.id)}
                  title={`${firstLineTitle} — Bấm để xem chi tiết, đọc sách hoặc cập nhật tiến độ`}
                >
                  {/* Book Cover Avatar (preserves 100% natural aspect ratio) */}
                  <div
                    className={`shelf-book-cover ${coverUrl ? 'has-image' : ''}`}
                    style={{
                      background: palette.bg,
                      borderColor: palette.accent,
                    }}
                  >
                    {coverUrl ? (
                      <img src={coverUrl} alt={firstLineTitle} className="book-cover-img" />
                    ) : (
                      <>
                        <div className="book-cover-spine-line" style={{ background: palette.accent }} />
                        <div className="shelf-cover-fallback-inner">
                          <div className="shelf-cover-fallback-title">{firstLineTitle}</div>
                          {book.author && (
                            <div className="shelf-cover-fallback-author">{book.author}</div>
                          )}
                        </div>
                      </>
                    )}

                    {/* Subtle Corner Indicators */}
                    <span
                      className="shelf-status-chip"
                      style={{ borderColor: meta.color, color: meta.color }}
                    >
                      {meta.icon}
                    </span>

                    {(hasFile || hasWeb) && (
                      <span className="shelf-source-chip">
                        {hasFile ? (fileKind === 'PDF' ? '📄 PDF' : '📄 Sách') : '🌐 Web'}
                      </span>
                    )}

                    <div className="shelf-cover-hover-cta">Mở sách &amp; Chi tiết</div>
                  </div>

                  {/* Minimalist General Info Below Cover */}
                  <div className="shelf-tile-footer">
                    <div className="shelf-tile-title">{firstLineTitle}</div>
                    {book.author && <div className="shelf-tile-author">{book.author}</div>}

                    <div className="shelf-tile-progress-wrap">
                      <div className="zen-progress-track" style={{ height: 5 }}>
                        <div
                          className="zen-progress-fill"
                          style={{ width: `${pct}%`, background: palette.accent }}
                        />
                      </div>
                      <div className="shelf-tile-progress-meta">
                        <span>
                          {book.status === 'WANT_TO_READ' && book.currentPage === 0
                            ? `${book.totalPages} trang`
                            : `${book.currentPage}/${book.totalPages} tr`}
                        </span>
                        <strong style={{ color: palette.accent }}>{pct}%</strong>
                      </div>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ============================================================
          BOOK DETAIL MODAL (OPENS WHEN CLICKING ANY BOOK COVER)
         ============================================================ */}
      {selectedBook && !formOpen && (
        <div
          className="zen-modal-backdrop"
          style={{ zIndex: 920 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedBookId(null);
          }}
        >
          <div className="zen-modal-panel book-detail-modal">
            {(() => {
              const palette = getBookCoverPalette(selectedBook.coverColor);
              const pct = computeBookProgressPct(selectedBook);
              const coverUrl = resolveBookAssetUrl(selectedBook.coverImageUri);
              const linkedGoalTitle = selectedBook.linkedGoalId
                ? goalsMap.get(selectedBook.linkedGoalId)
                : null;
              const safeWebUrl = normalizeExternalWebUrl(selectedBook.readUrl);
              const hasFile = Boolean(selectedBook.bookFileUri);
              const hasWeb = Boolean(safeWebUrl);

              return (
                <>
                  {/* Modal Header */}
                  <div className="book-detail-topbar">
                    <span className="zen-tag-jade">📚 CHI TIẾT QUYỂN SÁCH</span>
                    <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        style={{ padding: '5px 10px', fontSize: 12 }}
                        onClick={() => openEditForm(selectedBook)}
                      >
                        <Edit3 size={13} /> Chỉnh sửa
                      </button>

                      {confirmDeleteBookId === selectedBook.id ? (
                        <button
                          type="button"
                          className="zen-btn"
                          style={{
                            padding: '5px 10px',
                            fontSize: 12,
                            background: '#b71c1c',
                            color: '#fff',
                            borderColor: '#ff5252',
                          }}
                          onClick={() => {
                            const idToDel = selectedBook.id;
                            setSelectedBookId(null);
                            setConfirmDeleteBookId(null);
                            onDeleteBook(idToDel);
                          }}
                        >
                          <Trash2 size={13} /> Xác nhận xóa?
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="zen-btn zen-btn-ghost"
                          style={{ padding: '5px 8px', color: '#ff8a80' }}
                          onClick={() => setConfirmDeleteBookId(selectedBook.id)}
                          title="Xóa quyển sách khỏi thư phòng"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}

                      <button
                        type="button"
                        className="zen-btn zen-btn-ghost"
                        style={{ padding: '5px 8px' }}
                        onClick={() => setSelectedBookId(null)}
                        title="Đóng"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {/* Hero Section: Cover + Metadata + Primary Actions */}
                  <div className="book-detail-hero">
                    <div className="book-detail-cover-col">
                      <div
                        className={`book-detail-cover ${coverUrl ? 'has-image' : ''}`}
                        style={{
                          background: palette.bg,
                          borderColor: palette.accent,
                        }}
                      >
                        {coverUrl ? (
                          <img
                            src={coverUrl}
                            alt={selectedBook.title}
                            className="book-cover-img"
                            style={{ cursor: onZoomPhoto ? 'zoom-in' : 'default' }}
                            onClick={() =>
                              onZoomPhoto?.({
                                uri: coverUrl,
                                title: selectedBook.title,
                                caption: selectedBook.author
                                  ? `Bìa sách • Tác giả: ${selectedBook.author}`
                                  : 'Ảnh bìa sách',
                                dateStr: `${selectedBook.currentPage}/${selectedBook.totalPages} trang`,
                              })
                            }
                          />
                        ) : (
                          <>
                            <div
                              className="book-cover-spine-line"
                              style={{ background: palette.accent }}
                            />
                            <div className="shelf-cover-fallback-inner">
                              <div className="shelf-cover-fallback-title" style={{ fontSize: 14 }}>
                                {selectedBook.title.split('\n')[0]}
                              </div>
                              {selectedBook.author && (
                                <div className="shelf-cover-fallback-author">
                                  {selectedBook.author}
                                </div>
                              )}
                            </div>
                          </>
                        )}

                        <input
                          ref={detailCoverInputRef}
                          type="file"
                          accept="image/*"
                          style={{ display: 'none' }}
                          onChange={(e) => {
                            void handleQuickSwapCoverInDetail(selectedBook, e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                        <button
                          type="button"
                          className="book-cover-quick-upload-btn"
                          onClick={() => detailCoverInputRef.current?.click()}
                          disabled={coverUploading}
                          title="Tải ảnh bìa mới cho quyển sách này"
                        >
                          <Camera size={12} />
                          <span>{coverUploading ? 'Đang tải...' : 'Đổi ảnh bìa'}</span>
                        </button>
                      </div>
                    </div>

                    <div className="book-detail-info-col">
                      <div className="ritual-meta-tags">
                        {selectedBook.category && (
                          <span className="time-window-pill">{selectedBook.category}</span>
                        )}
                        {linkedGoalTitle && (
                          <span
                            className="time-window-pill"
                            style={{ borderColor: '#7dbfa8', color: '#a8d8c6' }}
                          >
                            ⛰️ {linkedGoalTitle}
                          </span>
                        )}
                      </div>

                      <h3 className="book-card-title" style={{ fontSize: 21, marginTop: 6 }}>
                        {selectedBook.title}
                      </h3>
                      {selectedBook.author && (
                        <div className="book-card-author">Tác giả: {selectedBook.author}</div>
                      )}
                      {selectedBook.whyRead && (
                        <div className="book-card-why" style={{ marginTop: 8 }}>
                          💡 {selectedBook.whyRead}
                        </div>
                      )}

                      {/* Status Switcher Pills */}
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 10 }}>
                        {(['READING', 'WANT_TO_READ', 'PAUSED', 'COMPLETED'] as BookStatus[]).map(
                          (st) => {
                            const m = BOOK_STATUS_META[st];
                            const active = selectedBook.status === st;
                            return (
                              <button
                                key={st}
                                type="button"
                                className="pomo-preset-btn"
                                style={{
                                  borderColor: active ? m.color : 'rgba(255,255,255,0.14)',
                                  background: active ? 'rgba(255,255,255,0.12)' : 'transparent',
                                  color: active ? m.color : '#b8b4a9',
                                  fontWeight: active ? 700 : 500,
                                }}
                                onClick={() => onChangeBookStatus(selectedBook.id, st)}
                              >
                                {m.icon} {m.shortLabel}
                              </button>
                            );
                          }
                        )}
                      </div>

                      {/* Star Rating */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginTop: 10 }}>
                        <span style={{ fontSize: 12, color: '#9E9A8E', marginRight: 4 }}>
                          Đánh giá:
                        </span>
                        {([1, 2, 3, 4, 5] as const).map((star) => (
                          <button
                            key={star}
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 2 }}
                            onClick={() => onRateBook(selectedBook.id, star)}
                            title={`Chấm ${star}/5 sao`}
                          >
                            <Star
                              size={15}
                              color={
                                selectedBook.rating && star <= selectedBook.rating
                                  ? '#ffd54f'
                                  : '#636058'
                              }
                              fill={
                                selectedBook.rating && star <= selectedBook.rating
                                  ? '#ffd54f'
                                  : 'none'
                              }
                            />
                          </button>
                        ))}
                      </div>

                      {/* Progress Bar */}
                      <div style={{ marginTop: 12 }}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            fontSize: 12.5,
                            color: '#cfc9bc',
                            marginBottom: 4,
                          }}
                        >
                          <span>
                            Tiến độ: <strong>{selectedBook.currentPage}</strong> /{' '}
                            {selectedBook.totalPages} trang
                          </span>
                          <strong style={{ color: palette.accent }}>{pct}%</strong>
                        </div>
                        <div className="zen-progress-track">
                          <div
                            className="zen-progress-fill"
                            style={{ width: `${pct}%`, background: palette.accent }}
                          />
                        </div>
                      </div>

                      {/* Primary Reading Actions */}
                      <div className="book-card-actions" style={{ marginTop: 14 }}>
                        {hasFile && (
                          <button
                            type="button"
                            className="zen-btn zen-btn-seal"
                            style={{ padding: '7px 13px', fontSize: 12.5 }}
                            onClick={() => {
                              setReaderState({ bookId: selectedBook.id, initialMode: 'FILE' });
                            }}
                          >
                            <FileText size={14} /> Đọc Sách Ngay (Trong App)
                          </button>
                        )}

                        {hasWeb && (
                          <>
                            <button
                              type="button"
                              className={`zen-btn ${hasFile ? 'zen-btn-outline' : 'zen-btn-seal'}`}
                              style={{ padding: '7px 12px', fontSize: 12.5 }}
                              onClick={() =>
                                void desktopBridge.openExternalLinkOrBookFile({ url: safeWebUrl })
                              }
                              title={`Mở ${safeWebUrl} trên trình duyệt`}
                            >
                              <ExternalLink size={14} /> Mở Link Đọc Sách
                            </button>
                            <button
                              type="button"
                              className="zen-btn zen-btn-outline"
                              style={{ padding: '7px 11px', fontSize: 12 }}
                              onClick={() =>
                                setReaderState({ bookId: selectedBook.id, initialMode: 'WEB' })
                              }
                              title="Thử mở trang web đọc sách trực tiếp trong khung đọc của app"
                            >
                              <Globe size={13} /> Đọc Web Trong App
                            </button>
                          </>
                        )}

                        {(hasFile || hasWeb) && (
                          <button
                            type="button"
                            className="zen-btn zen-btn-outline"
                            style={{
                              padding: '7px 12px',
                              fontSize: 12.5,
                              borderColor: '#f0c878',
                              color: '#f0c878',
                            }}
                            onClick={() => {
                              onStartReadingPomodoro(selectedBook, stats.dailyGoalMins, {
                                minimizeToCorner: true,
                              });
                              setReaderState({
                                bookId: selectedBook.id,
                                initialMode: hasFile ? 'FILE' : 'WEB',
                              });
                            }}
                            title="Bật đồng hồ Pomodoro ở góc màn hình + Mở ngay trình đọc sách"
                          >
                            <Swords size={13} /> 🍅 Pomo Góc + Mở Sách
                          </button>
                        )}

                        <button
                          type="button"
                          className="zen-btn zen-btn-outline"
                          style={{
                            padding: '7px 12px',
                            fontSize: 12.5,
                            borderColor: '#7dbfa8',
                            color: '#a8d8c6',
                          }}
                          onClick={() => {
                            setSelectedBookId(null);
                            onStartReadingPomodoro(selectedBook, stats.dailyGoalMins);
                          }}
                          title="Mở Phòng Tập Trung Pomodoro để đọc quyển sách này"
                        >
                          <Play size={13} /> 🍅 Phòng Tập Trung Pomodoro
                        </button>
                      </div>

                      {!hasFile && !hasWeb && (
                        <div
                          style={{
                            marginTop: 10,
                            fontSize: 12,
                            color: '#9e9a8e',
                            display: 'flex',
                            alignItems: 'center',
                            gap: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <span>Chưa gắn tệp PDF hoặc Link đọc web.</span>
                          <button
                            type="button"
                            className="pomo-preset-btn"
                            onClick={() => openEditForm(selectedBook)}
                          >
                            + Gắn tệp PDF / Link đọc ngay
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Log Progress Box */}
                  <div className="book-sub-drawer" style={{ marginTop: 16 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#a8d8c6',
                        marginBottom: 8,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Flame size={14} color="#ffb74d" />
                      <span>Cập Nhật Trang Đọc Hôm Nay</span>
                    </div>

                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                      <span style={{ fontSize: 12, color: '#9e9a8e', alignSelf: 'center' }}>
                        Ghi nhanh:
                      </span>
                      {[5, 10, 15, 20, 30].map((delta) => (
                        <button
                          key={delta}
                          type="button"
                          className="pomo-preset-btn"
                          onClick={() =>
                            setLogPageInput(
                              String(Math.min(selectedBook.totalPages, selectedBook.currentPage + delta))
                            )
                          }
                        >
                          +{delta} trang
                        </button>
                      ))}
                      {selectedBook.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          className="pomo-preset-btn"
                          style={{ borderColor: '#81c784', color: '#a5d6a7' }}
                          onClick={() => setLogPageInput(String(selectedBook.totalPages))}
                        >
                          <Award size={12} /> Xong sách
                        </button>
                      )}
                    </div>

                    <div
                      style={{
                        display: 'flex',
                        gap: 10,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                      }}
                    >
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                        <span>Đọc tới trang:</span>
                        <input
                          type="number"
                          className="zen-input"
                          style={{ width: 82, padding: '5px 8px' }}
                          min={0}
                          max={selectedBook.totalPages}
                          value={logPageInput}
                          onChange={(e) => setLogPageInput(e.target.value)}
                        />
                        <span style={{ color: '#9E9A8E' }}>/ {selectedBook.totalPages}</span>
                      </label>

                      <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                        <span>Thời gian (phút):</span>
                        <SafeNumberInput
                          className="zen-input"
                          style={{ width: 68, padding: '5px 8px', textAlign: 'center' }}
                          min={1}
                          max={360}
                          fallback={20}
                          value={logMinsInput}
                          onChange={setLogMinsInput}
                          ariaLabel="Thời gian đọc (phút)"
                        />
                      </label>

                      <label
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 6,
                          fontSize: 12,
                          color: '#d6e5df',
                          cursor: 'pointer',
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={logSyncTimeAudit}
                          onChange={(e) => setLogSyncTimeAudit(e.target.checked)}
                        />
                        <span>Cộng vào Quỹ Thời Gian</span>
                      </label>

                      <button
                        type="button"
                        className="zen-btn zen-btn-seal"
                        style={{ padding: '6px 14px', fontSize: 12.5 }}
                        onClick={() => {
                          const targetPage = Math.max(
                            0,
                            Math.min(
                              selectedBook.totalPages,
                              Number(logPageInput) || selectedBook.currentPage
                            )
                          );
                          onLogReadingSession({
                            bookId: selectedBook.id,
                            newCurrentPage: targetPage,
                            durationMins: Math.max(1, Math.round(logMinsInput || 15)),
                            syncToTimeAudit: logSyncTimeAudit,
                          });
                        }}
                      >
                        <Check size={14} /> Lưu Phiên Đọc
                      </button>
                    </div>

                    {recentLogsForSelectedBook.length > 0 && (
                      <div style={{ marginTop: 10, display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 11.5, color: '#9e9a8e' }}>Gần đây:</span>
                        {recentLogsForSelectedBook.map((lg) => (
                          <span key={lg.id} className="time-window-pill" style={{ fontSize: 11 }}>
                            {lg.date}: +{lg.pagesRead}tr ({lg.durationMins}p)
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Highlights & Key Takeaways */}
                  <div className="book-sub-drawer" style={{ marginTop: 12 }}>
                    <div
                      style={{
                        fontSize: 13,
                        fontWeight: 700,
                        color: '#f0c878',
                        marginBottom: 8,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Quote size={14} />
                      <span>
                        Trích dẫn hay &amp; Bài học tâm đắc ({(selectedBook.highlights || []).length})
                      </span>
                    </div>

                    <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', marginBottom: 8 }}>
                      <AutoGrowTextarea
                        minRows={2}
                        maxRows={6}
                        style={{ flex: 1, fontSize: 13 }}
                        placeholder="Ghi lại câu trích dẫn, ý tưởng đắt giá hoặc hành động sẽ áp dụng (Enter xuống dòng • Ctrl+Enter lưu nhanh)..."
                        value={highlightTextDraft}
                        onChange={(e) => setHighlightTextDraft(e.target.value)}
                        onCtrlEnter={() => {
                          if (!highlightTextDraft.trim() && highlightImagesDraft.length === 0) return;
                          onAddBookHighlight(
                            selectedBook.id,
                            highlightTextDraft.trim(),
                            highlightPageDraft ? Number(highlightPageDraft) : undefined,
                            highlightImagesDraft.length > 0 ? highlightImagesDraft : undefined
                          );
                          setHighlightTextDraft('');
                          setHighlightPageDraft('');
                          setHighlightImagesDraft([]);
                        }}
                      />
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                        <input
                          type="number"
                          className="zen-input"
                          style={{ width: 82, padding: '6px 8px', fontSize: 12 }}
                          placeholder="Trang..."
                          min={1}
                          max={selectedBook.totalPages}
                          value={highlightPageDraft}
                          onChange={(e) => setHighlightPageDraft(e.target.value)}
                        />
                        <button
                          type="button"
                          className="zen-btn zen-btn-seal"
                          style={{ padding: '6px 10px', fontSize: 12 }}
                          onClick={() => {
                            if (!highlightTextDraft.trim() && highlightImagesDraft.length === 0) return;
                            onAddBookHighlight(
                              selectedBook.id,
                              highlightTextDraft.trim(),
                              highlightPageDraft ? Number(highlightPageDraft) : undefined,
                              highlightImagesDraft.length > 0 ? highlightImagesDraft : undefined
                            );
                            setHighlightTextDraft('');
                            setHighlightPageDraft('');
                            setHighlightImagesDraft([]);
                          }}
                        >
                          <Plus size={13} /> Lưu
                        </button>
                      </div>
                    </div>

                    <div style={{ marginBottom: 10 }}>
                      <MultiImageAttachBar
                        compact
                        imageUris={highlightImagesDraft}
                        onChange={setHighlightImagesDraft}
                        uploadPrefix="bookhl"
                        label="Ảnh trang sách / Ghi chú"
                        onZoomPhoto={onZoomPhoto}
                        zoomTitle={`Trích dẫn: ${selectedBook.title}`}
                      />
                    </div>

                    {(selectedBook.highlights || []).length === 0 ? (
                      <div className="zen-muted-text" style={{ fontSize: 12.5 }}>
                        Chưa có trích dẫn nào. Đọc được câu nào đắt giá hoặc chụp ảnh trang sách hay hãy lưu lại ngay!
                      </div>
                    ) : (
                      <div className="book-highlights-list">
                        {(selectedBook.highlights || []).map((hl) => (
                          <div key={hl.id} className="book-highlight-item">
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div className="book-highlight-text">“{hl.content}”</div>
                              {hl.imageUris && hl.imageUris.length > 0 && (
                                <div className="saved-note-images-strip" style={{ marginTop: 6 }}>
                                  {hl.imageUris.map((rawUri, imgIdx) => {
                                    const resolved = resolveProofImageUrl(rawUri);
                                    const gallery: ZoomedPhotoItem[] = (hl.imageUris || []).map(
                                      (u, gi) => ({
                                        id: `${hl.id}-img-${gi}`,
                                        uri: resolveProofImageUrl(u),
                                        title: selectedBook.title,
                                        caption: hl.content || `Trang sách #${gi + 1}`,
                                        dateStr: `${hl.page ? `Trang ${hl.page} • ` : ''}${new Date(
                                          hl.createdAt
                                        ).toLocaleDateString('vi-VN')}`,
                                      })
                                    );
                                    return (
                                      <button
                                        key={`${hl.id}-img-${imgIdx}`}
                                        type="button"
                                        className="saved-note-img-tile"
                                        onClick={() =>
                                          onZoomPhoto?.({
                                            uri: resolved,
                                            title: selectedBook.title,
                                            caption: hl.content || `Trang sách #${imgIdx + 1}`,
                                            dateStr: `${hl.page ? `Trang ${hl.page} • ` : ''}${new Date(
                                              hl.createdAt
                                            ).toLocaleDateString('vi-VN')}`,
                                            items: gallery,
                                            activeIndex: imgIdx,
                                          })
                                        }
                                        title={`Xem ảnh ${imgIdx + 1}/${hl.imageUris!.length}`}
                                      >
                                        <img src={resolved} alt={`Ảnh trích dẫn ${imgIdx + 1}`} />
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                              <div className="book-highlight-meta">
                                {hl.page ? `Trang ${hl.page} • ` : ''}
                                {new Date(hl.createdAt).toLocaleDateString('vi-VN')}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="zen-btn zen-btn-ghost"
                              style={{ padding: '3px 6px', color: '#ff8a80' }}
                              onClick={() => onDeleteBookHighlight(selectedBook.id, hl.id)}
                              title="Xóa trích dẫn"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* ============================================================
          ADD / EDIT BOOK MODAL (WITH COVER IMAGE + PDF/FILE + WEB LINK)
         ============================================================ */}
      {formOpen && (
        <div
          className="zen-modal-backdrop"
          style={{ zIndex: 930 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setFormOpen(false);
              resetForm();
            }
          }}
        >
          <form
            className="zen-modal-panel book-form-modal"
            onSubmit={handleSubmitBookForm}
            onPaste={(e) => {
              const items = e.clipboardData?.items;
              if (!items) return;
              for (let i = 0; i < items.length; i++) {
                if (items[i].type.startsWith('image/')) {
                  const blob = items[i].getAsFile();
                  if (blob) {
                    e.preventDefault();
                    void handleCoverFilePicked(blob);
                    break;
                  }
                }
              }
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 14,
              }}
            >
              <div>
                <span className="zen-tag-jade">
                  {editingBookId ? 'CHỈNH SỬA SÁCH' : 'THÊM SÁCH MỚI'}
                </span>
                <h3 className="section-title" style={{ margin: '4px 0 0', fontSize: 19 }}>
                  {editingBookId ? '✏️ Chỉnh Sửa Quyển Sách' : '📚 Thêm Quyển Sách Vào Thư Phòng'}
                </h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                style={{ padding: '5px 9px' }}
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
              >
                <X size={16} />
              </button>
            </div>

            <div className="book-form-layout">
              {/* Left Column: Cover Image Upload & Preview */}
              <div className="book-form-cover-col">
                <div
                  className={`book-form-cover-preview ${formPreviewCoverUrl ? 'has-image' : ''}`}
                  style={{
                    background: formPalette.bg,
                    borderColor: formPalette.accent,
                  }}
                  onClick={() => coverInputRef.current?.click()}
                  title="Bấm để tải ảnh bìa từ máy (hoặc Ctrl+V để dán ảnh bìa)"
                >
                  {formPreviewCoverUrl ? (
                    <img
                      src={formPreviewCoverUrl}
                      alt="Xem trước ảnh bìa"
                      className="book-cover-img"
                    />
                  ) : (
                    <>
                      <div
                        className="book-cover-spine-line"
                        style={{ background: formPalette.accent }}
                      />
                      <div className="shelf-cover-fallback-inner">
                        <div className="shelf-cover-fallback-title">
                          {titleDraft.trim().split('\n')[0] || 'Tên quyển sách'}
                        </div>
                        {authorDraft.trim() && (
                          <div className="shelf-cover-fallback-author">{authorDraft.trim()}</div>
                        )}
                      </div>
                    </>
                  )}
                </div>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    void handleCoverFilePicked(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ width: '100%', justifyContent: 'center', fontSize: 12, padding: '6px 8px' }}
                  onClick={() => coverInputRef.current?.click()}
                  disabled={coverUploading}
                >
                  <Upload size={13} />
                  <span>{coverUploading ? 'Đang xử lý ảnh...' : 'Tải ảnh bìa (hoặc Ctrl+V)'}</span>
                </button>

                <input
                  type="text"
                  className="zen-input"
                  style={{ width: '100%', fontSize: 11.5, padding: '5px 8px' }}
                  placeholder="Hoặc dán link ảnh bìa https://..."
                  value={coverUrlInput}
                  onChange={(e) => {
                    setCoverUrlInput(e.target.value);
                    if (e.target.value.trim()) setCoverImageUriDraft('');
                  }}
                />

                {(coverImageUriDraft || coverUrlInput) && (
                  <button
                    type="button"
                    className="zen-btn zen-btn-ghost"
                    style={{ width: '100%', justifyContent: 'center', fontSize: 11.5, color: '#ff8a80' }}
                    onClick={() => {
                      setCoverImageUriDraft('');
                      setCoverUrlInput('');
                    }}
                  >
                    <X size={12} /> Gỡ ảnh (dùng bìa chữ mặc định)
                  </button>
                )}

                <div style={{ width: '100%' }}>
                  <div style={{ fontSize: 11.5, color: '#9e9a8e', marginBottom: 6 }}>
                    Màu bìa mặc định (khi không có ảnh):
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {BOOK_COVER_PALETTES.map((pal) => (
                      <button
                        key={pal.id}
                        type="button"
                        className={`book-color-swatch ${coverColorDraft === pal.id ? 'active' : ''}`}
                        style={{ background: pal.bg, borderColor: pal.accent }}
                        onClick={() => setCoverColorDraft(pal.id)}
                        title={pal.label}
                      >
                        {coverColorDraft === pal.id && <Check size={12} color="#fff" />}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Right Column: Book Fields + File Attachment + Web Link */}
              <div className="book-form-fields-col">
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(0, 1.4fr) minmax(0, 1fr)',
                    gap: 10,
                  }}
                >
                  <div>
                    <label className="zen-label">Tên sách *</label>
                    <AutoGrowTextarea
                      minRows={1}
                      maxRows={3}
                      style={{ width: '100%' }}
                      placeholder="VD: Atomic Habits — Thay Đổi Tí Hon Hiệu Quả Bất Ngờ"
                      value={titleDraft}
                      onChange={(e) => setTitleDraft(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>
                  <div>
                    <label className="zen-label">Tác giả</label>
                    <AutoGrowTextarea
                      minRows={1}
                      maxRows={2}
                      style={{ width: '100%' }}
                      placeholder="VD: James Clear"
                      value={authorDraft}
                      onChange={(e) => setAuthorDraft(e.target.value)}
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                    gap: 10,
                    marginTop: 10,
                  }}
                >
                  <div>
                    <label className="zen-label">Xếp vào kệ</label>
                    <select
                      className="zen-input"
                      style={{ width: '100%' }}
                      value={statusDraft}
                      onChange={(e) => setStatusDraft(e.target.value as BookStatus)}
                    >
                      <option value="READING">📖 Đang đọc ngay</option>
                      <option value="WANT_TO_READ">🔖 Lưu đọc sau</option>
                      <option value="PAUSED">⏸ Tạm dừng</option>
                      <option value="COMPLETED">🏆 Đã đọc xong</option>
                    </select>
                  </div>

                  <div>
                    <label className="zen-label">Tổng số trang</label>
                    <SafeNumberInput
                      className="zen-input"
                      style={{ width: '100%' }}
                      min={1}
                      max={5000}
                      fallback={250}
                      value={totalPagesDraft}
                      onChange={setTotalPagesDraft}
                      ariaLabel="Tổng số trang sách"
                    />
                  </div>

                  <div>
                    <label className="zen-label">Đang đọc tới trang</label>
                    <SafeNumberInput
                      className="zen-input"
                      style={{ width: '100%' }}
                      min={0}
                      max={Math.max(1, totalPagesDraft)}
                      fallback={0}
                      value={currentPageDraft}
                      onChange={setCurrentPageDraft}
                      ariaLabel="Trang đang đọc hiện tại"
                    />
                  </div>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
                    gap: 10,
                    marginTop: 10,
                  }}
                >
                  <div>
                    <label className="zen-label">Thể loại</label>
                    <select
                      className="zen-input"
                      style={{ width: '100%' }}
                      value={categoryDraft}
                      onChange={(e) => setCategoryDraft(e.target.value)}
                    >
                      {BOOK_CATEGORIES.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="zen-label">Gắn Đỉnh Núi (tùy chọn)</label>
                    <select
                      className="zen-input"
                      style={{ width: '100%' }}
                      value={linkedGoalIdDraft}
                      onChange={(e) => setLinkedGoalIdDraft(e.target.value)}
                    >
                      <option value="">🌐 Đọc mở rộng tư duy chung</option>
                      {(db.peakGoals || []).map((g, idx) => (
                        <option key={g.id} value={g.id}>
                          ⛰️ Núi #{idx + 1}: {g.title}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* REQUIREMENT #4: ATTACH PDF / BOOK FILE OR PASTE WEB READING LINK */}
                <div className="book-source-attach-box" style={{ marginTop: 12 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 700, color: '#a8d8c6', marginBottom: 8 }}>
                    📖 Nguồn đọc sách (Tệp PDF/Sách đọc ngay trong app &amp; Link Web)
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {/* File upload */}
                    <div>
                      <input
                        ref={bookFileInputRef}
                        type="file"
                        accept=".pdf,.txt,.md,.markdown,.html,.htm,.epub,.docx,.mobi,.azw3"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          void handleBookFilePicked(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />

                      {bookFileUriDraft ? (
                        <div className="book-attached-file-pill">
                          <FileText size={15} color="#7DBFA8" style={{ flexShrink: 0 }} />
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div
                              style={{
                                fontSize: 12.5,
                                fontWeight: 600,
                                color: '#f6f4ee',
                                whiteSpace: 'nowrap',
                                overflow: 'hidden',
                                textOverflow: 'ellipsis',
                              }}
                            >
                              {bookFileNameDraft || bookFileUriDraft}
                            </div>
                            <div style={{ fontSize: 11, color: '#9bbab0' }}>
                              Đã lưu trong kho sách cục bộ
                              {bookFileSizeDraft ? ` • ${formatBookFileSize(bookFileSizeDraft)}` : ''}
                            </div>
                          </div>
                          <button
                            type="button"
                            className="pomo-preset-btn"
                            onClick={() => bookFileInputRef.current?.click()}
                          >
                            Đổi tệp
                          </button>
                          <button
                            type="button"
                            className="zen-btn zen-btn-ghost"
                            style={{ padding: 4, color: '#ff8a80' }}
                            onClick={() => {
                              setBookFileUriDraft('');
                              setBookFileNameDraft('');
                              setBookFileMimeDraft('');
                              setBookFileSizeDraft(undefined);
                            }}
                            title="Gỡ tệp sách đính kèm"
                          >
                            <X size={13} />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="zen-btn zen-btn-outline"
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            borderStyle: 'dashed',
                            borderColor: 'rgba(125, 191, 168, 0.5)',
                            fontSize: 12.5,
                          }}
                          onClick={() => bookFileInputRef.current?.click()}
                          disabled={bookFileUploading}
                        >
                          <Upload size={14} />
                          <span>
                            {bookFileUploading
                              ? 'Đang tải tệp sách lên kho cục bộ...'
                              : '📄 Tải tệp sách lên (PDF, TXT, MD, HTML, EPUB — tối đa 200MB)'}
                          </span>
                        </button>
                      )}
                      {bookFileError && (
                        <div style={{ marginTop: 6, fontSize: 12, color: '#ff8a80' }}>
                          ⚠️ {bookFileError}
                        </div>
                      )}
                    </div>

                    {/* Web Link */}
                    <div>
                      <label className="zen-label" style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                        <Globe size={12} color="#f0c878" />
                        <span>Hoặc dán Link trang web đọc sách online:</span>
                      </label>
                      <input
                        type="text"
                        className="zen-input"
                        style={{ width: '100%', fontSize: 12.5 }}
                        placeholder="VD: https://nhasachmienphi.com/... hoặc link Google Drive / Notion"
                        value={readUrlDraft}
                        onChange={(e) => setReadUrlDraft(e.target.value)}
                      />
                    </div>
                  </div>
                </div>

                <div style={{ marginTop: 10 }}>
                  <label className="zen-label">Vì sao muốn đọc quyển này? / Kỳ vọng rút ra điều gì?</label>
                  <AutoGrowTextarea
                    minRows={1}
                    maxRows={3}
                    style={{ width: '100%' }}
                    placeholder="VD: Muốn xây hệ thống thói quen bền vững, cải thiện tư duy tập trung sâu..."
                    value={whyReadDraft}
                    onChange={(e) => setWhyReadDraft(e.target.value)}
                  />
                </div>
              </div>
            </div>

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 10,
                marginTop: 16,
                paddingTop: 12,
                borderTop: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => {
                  setFormOpen(false);
                  resetForm();
                }}
              >
                Hủy
              </button>
              <button
                type="submit"
                className="zen-btn zen-btn-seal"
                disabled={coverUploading || bookFileUploading}
              >
                <Check size={15} />
                <span>{editingBookId ? 'Lưu Thay Đổi' : 'Lưu Vào Thư Phòng'}</span>
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ============================================================
          BUILT-IN BOOK READER OVERLAY (PDF / TXT / MD / HTML / WEB)
         ============================================================ */}
      <BookReaderModal
        book={readerBook}
        initialMode={readerState?.initialMode}
        isReadingPomoActiveForBook={Boolean(readerBook && focusedBookId === readerBook.id)}
        onClose={() => setReaderState(null)}
        onUpdatePage={(bookId, newCurrentPage) =>
          onLogReadingSession({
            bookId,
            newCurrentPage,
            durationMins: 5,
            syncToTimeAudit: false,
          })
        }
        onAddHighlight={onAddBookHighlight}
        onStartCornerPomodoro={(bk) =>
          onStartReadingPomodoro(bk, stats.dailyGoalMins, { minimizeToCorner: true })
        }
      />
    </section>
  );
});
