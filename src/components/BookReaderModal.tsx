import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ExternalLink,
  FileText,
  Globe,
  Minus,
  Plus,
  Quote,
  Sun,
  Moon,
  Swords,
  X,
} from 'lucide-react';
import { BookEntity } from '../types/models';
import {
  detectBookFileKind,
  formatBookFileSize,
  normalizeExternalWebUrl,
} from '../services/readingLibraryEngine';
import { desktopBridge, resolveBookAssetUrl } from '../services/desktopBridge';
import { AutoGrowTextarea } from './AutoGrowTextarea';

interface BookReaderModalProps {
  book: BookEntity | null;
  initialMode?: 'FILE' | 'WEB';
  isReadingPomoActiveForBook: boolean;
  onClose: () => void;
  onUpdatePage: (bookId: string, newCurrentPage: number) => void;
  onAddHighlight: (bookId: string, content: string, page?: number) => void;
  onStartCornerPomodoro: (book: BookEntity) => void;
}

export const BookReaderModal: React.FC<BookReaderModalProps> = ({
  book,
  initialMode,
  isReadingPomoActiveForBook,
  onClose,
  onUpdatePage,
  onAddHighlight,
  onStartCornerPomodoro,
}) => {
  const hasFile = Boolean(book?.bookFileUri);
  const safeWebUrl = normalizeExternalWebUrl(book?.readUrl);
  const hasWeb = Boolean(safeWebUrl);

  const [sourceMode, setSourceMode] = useState<'FILE' | 'WEB'>(() => {
    if (initialMode === 'WEB' && hasWeb) return 'WEB';
    if (initialMode === 'FILE' && hasFile) return 'FILE';
    return hasFile ? 'FILE' : 'WEB';
  });

  const [pageDraft, setPageDraft] = useState<string>('');
  const [quoteDrawerOpen, setQuoteDrawerOpen] = useState(false);
  const [quoteDraft, setQuoteDraft] = useState('');
  const [quoteSavedFlash, setQuoteSavedFlash] = useState(false);
  const [pageSavedFlash, setPageSavedFlash] = useState(false);

  // Text / Markdown reader state
  const [textContent, setTextContent] = useState<string | null>(null);
  const [textLoading, setTextLoading] = useState(false);
  const [textError, setTextError] = useState<string | null>(null);
  const [fontSizePx, setFontSizePx] = useState<number>(17);
  const [paperTheme, setPaperTheme] = useState<'DARK' | 'SEPIA'>('DARK');

  useEffect(() => {
    if (!book) return;
    setPageDraft(String(book.currentPage || 0));
    setQuoteDrawerOpen(false);
    setQuoteDraft('');
    if (initialMode === 'WEB' && hasWeb) setSourceMode('WEB');
    else if (initialMode === 'FILE' && hasFile) setSourceMode('FILE');
    else setSourceMode(hasFile ? 'FILE' : 'WEB');
  }, [book?.id, initialMode, hasFile, hasWeb]);

  const fileKind = useMemo(
    () => detectBookFileKind(book?.bookFileName || book?.bookFileUri, book?.bookFileMime),
    [book?.bookFileName, book?.bookFileUri, book?.bookFileMime]
  );

  const resolvedFileUrl = useMemo(
    () => resolveBookAssetUrl(book?.bookFileUri),
    [book?.bookFileUri]
  );

  // Load text content for TXT / MD files
  useEffect(() => {
    if (!book || sourceMode !== 'FILE' || !book.bookFileUri || fileKind !== 'TEXT') {
      setTextContent(null);
      setTextError(null);
      return;
    }
    let cancelled = false;
    setTextLoading(true);
    setTextError(null);
    desktopBridge
      .fetchBookTextContent(book.bookFileUri)
      .then((txt) => {
        if (cancelled) return;
        if (txt === null) {
          setTextError('Không thể đọc nội dung tệp văn bản này từ máy chủ cục bộ.');
        } else {
          setTextContent(txt);
        }
      })
      .finally(() => {
        if (!cancelled) setTextLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [book?.id, book?.bookFileUri, sourceMode, fileKind]);

  // ESC to close reader (when not focused in an input)
  useEffect(() => {
    if (!book) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        const tag = (document.activeElement?.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea') return;
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [book, onClose]);

  if (!book) return null;

  const pdfViewerUrl =
    resolvedFileUrl && fileKind === 'PDF'
      ? `${resolvedFileUrl}#page=${Math.max(1, book.currentPage || 1)}&view=FitH`
      : resolvedFileUrl;

  const handleSaveCurrentPage = () => {
    const num = Math.max(0, Math.min(book.totalPages, Math.round(Number(pageDraft) || 0)));
    setPageDraft(String(num));
    onUpdatePage(book.id, num);
    setPageSavedFlash(true);
    window.setTimeout(() => setPageSavedFlash(false), 1800);
  };

  const handleSaveQuote = () => {
    if (!quoteDraft.trim()) return;
    const pg = Math.max(0, Math.round(Number(pageDraft) || book.currentPage || 0));
    onAddHighlight(book.id, quoteDraft.trim(), pg > 0 ? pg : undefined);
    setQuoteDraft('');
    setQuoteSavedFlash(true);
    window.setTimeout(() => setQuoteSavedFlash(false), 1800);
  };

  return (
    <div className="book-reader-overlay">
      {/* Slim Top Toolbar */}
      <div className="book-reader-topbar">
        <div className="book-reader-title-group">
          <BookOpen size={17} color="#7DBFA8" style={{ flexShrink: 0 }} />
          <div style={{ minWidth: 0 }}>
            <div className="book-reader-title">{book.title.split('\n')[0]}</div>
            <div className="book-reader-sub">
              {book.author ? `${book.author} • ` : ''}
              {sourceMode === 'FILE' && book.bookFileName
                ? `${book.bookFileName}${
                    book.bookFileSizeBytes ? ` (${formatBookFileSize(book.bookFileSizeBytes)})` : ''
                  }`
                : safeWebUrl || 'Trình đọc sách tích hợp'}
            </div>
          </div>
        </div>

        {/* Source Switcher when book has both File & Web Link */}
        {hasFile && hasWeb && (
          <div className="book-reader-source-tabs">
            <button
              type="button"
              className={`zen-btn ${sourceMode === 'FILE' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => setSourceMode('FILE')}
            >
              <FileText size={13} /> Tệp Sách
            </button>
            <button
              type="button"
              className={`zen-btn ${sourceMode === 'WEB' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => setSourceMode('WEB')}
            >
              <Globe size={13} /> Link Web
            </button>
          </div>
        )}

        {/* Quick Page Sync + Highlight + Corner Pomo */}
        <div className="book-reader-controls">
          <div className="book-reader-page-box">
            <span style={{ fontSize: 12, color: '#a8d8c6' }}>Trang:</span>
            <input
              type="number"
              className="zen-input"
              style={{ width: 66, padding: '4px 6px', fontSize: 12.5, textAlign: 'center' }}
              min={0}
              max={book.totalPages}
              value={pageDraft}
              onChange={(e) => setPageDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveCurrentPage();
                }
              }}
            />
            <span style={{ fontSize: 11.5, color: '#9e9a8e' }}>/ {book.totalPages}</span>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              style={{ padding: '4px 9px', fontSize: 12 }}
              onClick={handleSaveCurrentPage}
              title="Lưu trang đang đọc hiện tại"
            >
              <Check size={13} />
              <span>{pageSavedFlash ? 'Đã lưu!' : 'Lưu'}</span>
            </button>
          </div>

          <button
            type="button"
            className={`zen-btn ${quoteDrawerOpen ? 'zen-btn-seal' : 'zen-btn-outline'}`}
            style={{ padding: '5px 10px', fontSize: 12 }}
            onClick={() => setQuoteDrawerOpen((v) => !v)}
            title="Ghi nhanh trích dẫn tâm đắc mà không rời trang sách"
          >
            <Quote size={13} />
            <span>Trích dẫn ({(book.highlights || []).length})</span>
          </button>

          {!isReadingPomoActiveForBook ? (
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '5px 10px', fontSize: 12, borderColor: '#f0c878', color: '#f0c878' }}
              onClick={() => onStartCornerPomodoro(book)}
              title="Bật đồng hồ Pomodoro đọc sách chạy nổi ngay góc màn hình"
            >
              <Swords size={13} />
              <span>🍅 Bật Pomo Góc</span>
            </button>
          ) : (
            <span className="time-window-pill" style={{ borderColor: '#f0c878', color: '#f0c878' }}>
              🍅 Pomo đang chạy ở góc
            </span>
          )}

          {sourceMode === 'WEB' && safeWebUrl && (
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() => void desktopBridge.openExternalLinkOrBookFile({ url: safeWebUrl })}
              title="Mở trang web đọc sách trên trình duyệt mặc định"
            >
              <ExternalLink size={13} />
              <span>Trình duyệt ngoài</span>
            </button>
          )}

          {sourceMode === 'FILE' && book.bookFileUri && (
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '5px 10px', fontSize: 12 }}
              onClick={() =>
                void desktopBridge.openExternalLinkOrBookFile({ bookFileUri: book.bookFileUri })
              }
              title="Mở tệp sách bằng ứng dụng mặc định của Windows"
            >
              <ExternalLink size={13} />
              <span>Mở ngoài</span>
            </button>
          )}

          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: '5px 9px', color: '#ff8a80' }}
            onClick={onClose}
            title="Đóng trình đọc sách (ESC)"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Quick Highlight Capture Strip */}
      {quoteDrawerOpen && (
        <div className="book-reader-quote-bar">
          <AutoGrowTextarea
            minRows={1}
            maxRows={4}
            style={{ flex: 1, fontSize: 13 }}
            placeholder="Dán hoặc gõ câu trích dẫn tâm đắc vừa đọc (Enter xuống dòng • Ctrl+Enter lưu nhanh)..."
            value={quoteDraft}
            onChange={(e) => setQuoteDraft(e.target.value)}
            onCtrlEnter={handleSaveQuote}
            autoFocus
          />
          <button
            type="button"
            className="zen-btn zen-btn-seal"
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={handleSaveQuote}
          >
            <Check size={14} />
            <span>{quoteSavedFlash ? 'Đã lưu trích dẫn!' : `Lưu (Tr.${pageDraft || book.currentPage})`}</span>
          </button>
        </div>
      )}

      {/* Main Reader Viewport */}
      <div className="book-reader-body">
        {sourceMode === 'FILE' && book.bookFileUri ? (
          fileKind === 'PDF' ? (
            <iframe
              key={`${book.id}-pdf`}
              src={pdfViewerUrl}
              title={book.title}
              className="book-reader-iframe"
            />
          ) : fileKind === 'HTML' ? (
            <iframe
              key={`${book.id}-html`}
              src={resolvedFileUrl}
              title={book.title}
              sandbox="allow-same-origin"
              className="book-reader-iframe"
              style={{ background: '#ffffff' }}
            />
          ) : fileKind === 'TEXT' ? (
            <div className={`book-text-reader-wrap ${paperTheme === 'SEPIA' ? 'theme-sepia' : ''}`}>
              <div className="book-text-reader-controls">
                <span style={{ fontSize: 12, opacity: 0.75 }}>Cỡ chữ:</span>
                <button
                  type="button"
                  className="pinned-mini-btn"
                  onClick={() => setFontSizePx((s) => Math.max(13, s - 1))}
                >
                  <Minus size={12} />
                </button>
                <span style={{ fontSize: 12, fontFamily: 'var(--font-mono)' }}>{fontSizePx}px</span>
                <button
                  type="button"
                  className="pinned-mini-btn"
                  onClick={() => setFontSizePx((s) => Math.min(28, s + 1))}
                >
                  <Plus size={12} />
                </button>
                <button
                  type="button"
                  className="pinned-mini-btn"
                  style={{ marginLeft: 8 }}
                  onClick={() => setPaperTheme((t) => (t === 'DARK' ? 'SEPIA' : 'DARK'))}
                >
                  {paperTheme === 'DARK' ? <Sun size={12} /> : <Moon size={12} />}
                  <span>{paperTheme === 'DARK' ? 'Nền giấy vàng' : 'Nền tối'}</span>
                </button>
              </div>
              {textLoading ? (
                <div style={{ textAlign: 'center', padding: 48, opacity: 0.7 }}>
                  📖 Đang mở trang sách...
                </div>
              ) : textError ? (
                <div style={{ textAlign: 'center', padding: 48, color: '#ff8a80' }}>
                  {textError}
                </div>
              ) : (
                <article
                  className="book-text-reader-content"
                  style={{ fontSize: `${fontSizePx}px` }}
                >
                  {textContent || ''}
                </article>
              )}
            </div>
          ) : (
            <div className="book-reader-fallback-card">
              <FileText size={48} color="#7DBFA8" />
              <h3>Tệp sách: {book.bookFileName || book.bookFileUri}</h3>
              <p className="zen-muted-text" style={{ maxWidth: 480 }}>
                Định dạng tệp này không hiển thị trực tiếp trong khung trình duyệt nhúng. Bạn có thể
                mở trực tiếp bằng ứng dụng đọc sách mặc định trên Windows (EPUB/Word/Kindle) chỉ với 1 chạm!
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() =>
                    void desktopBridge.openExternalLinkOrBookFile({ bookFileUri: book.bookFileUri })
                  }
                >
                  <ExternalLink size={15} /> Mở Bằng Ứng Dụng Windows
                </button>
                <a
                  href={resolvedFileUrl}
                  download={book.bookFileName || 'book'}
                  className="zen-btn zen-btn-outline"
                  style={{ textDecoration: 'none' }}
                >
                  Tải tệp xuống
                </a>
              </div>
            </div>
          )
        ) : safeWebUrl ? (
          <div className="book-web-reader-wrap">
            <div className="book-web-reader-notice">
              <span>
                🌐 Đang mở liên kết: <strong>{safeWebUrl}</strong> — Nếu trang web chặn khung nhúng
                (màn hình trống/từ chối kết nối), hãy bấm nút bên phải để mở ngay trên trình duyệt.
              </span>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                style={{ padding: '4px 11px', fontSize: 12, flexShrink: 0 }}
                onClick={() => void desktopBridge.openExternalLinkOrBookFile({ url: safeWebUrl })}
              >
                <ExternalLink size={13} /> Mở Trình Duyệt Ngoài
              </button>
            </div>
            <iframe
              key={`${book.id}-web`}
              src={safeWebUrl}
              title={book.title}
              className="book-reader-iframe"
              style={{ background: '#ffffff' }}
              referrerPolicy="no-referrer"
            />
          </div>
        ) : (
          <div className="book-reader-fallback-card">
            <BookOpen size={44} color="#7DBFA8" />
            <h3>Quyển sách này chưa gắn tệp PDF hoặc Link web</h3>
            <p className="zen-muted-text">
              Hãy mở Chỉnh sửa sách để tải tệp PDF/TXT/MD/EPUB lên hoặc dán đường dẫn trang web đọc sách.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
