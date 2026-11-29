import React, { useEffect, useState } from 'react';
import { BookOpen, Check, Flame, Quote, Sparkles, X } from 'lucide-react';
import { BookEntity } from '../types/models';
import {
  computeBookProgressPct,
  getBookCoverPalette,
} from '../services/readingLibraryEngine';
import { resolveBookAssetUrl } from '../services/desktopBridge';
import { AutoGrowTextarea } from './AutoGrowTextarea';

export interface PostPomoReadingPromptState {
  bookId: string;
  earnedMins: number;
  alreadyLoggedToTimeAudit: boolean;
}

interface PostPomoReadingPromptModalProps {
  prompt: PostPomoReadingPromptState | null;
  book: BookEntity | null;
  dailyGoalPages: number;
  dailyGoalMins: number;
  todayPagesBefore: number;
  todayMinsBefore: number;
  matchingRitualTitle?: string | null;
  onConfirm: (params: {
    bookId: string;
    newCurrentPage: number;
    durationMins: number;
    syncToTimeAudit: boolean;
    highlightNote?: string;
  }) => void;
  onClose: () => void;
}

export const PostPomoReadingPromptModal: React.FC<PostPomoReadingPromptModalProps> = ({
  prompt,
  book,
  dailyGoalPages,
  dailyGoalMins,
  todayPagesBefore,
  todayMinsBefore,
  matchingRitualTitle,
  onConfirm,
  onClose,
}) => {
  const [pageInput, setPageInput] = useState<string>('');
  const [highlightDraft, setHighlightDraft] = useState<string>('');
  const [syncToTimeAudit, setSyncToTimeAudit] = useState<boolean>(false);

  useEffect(() => {
    if (!prompt || !book) return;
    const estDelta = Math.max(5, Math.round(prompt.earnedMins * 0.6));
    const suggested = Math.min(book.totalPages, book.currentPage + estDelta);
    setPageInput(String(suggested));
    setHighlightDraft('');
    setSyncToTimeAudit(!prompt.alreadyLoggedToTimeAudit);
  }, [prompt, book?.id]);

  if (!prompt || !book) return null;

  const palette = getBookCoverPalette(book.coverColor);
  const coverUrl = resolveBookAssetUrl(book.coverImageUri);
  const parsedTarget = Math.max(
    0,
    Math.min(book.totalPages, Math.round(Number(pageInput) || book.currentPage))
  );
  const deltaPages = Math.max(0, parsedTarget - book.currentPage);
  const nextPct = computeBookProgressPct({
    currentPage: parsedTarget,
    totalPages: book.totalPages,
  });
  const willHitDailyGoal =
    todayPagesBefore + deltaPages >= dailyGoalPages ||
    todayMinsBefore + prompt.earnedMins >= dailyGoalMins;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      bookId: book.id,
      newCurrentPage: parsedTarget,
      durationMins: Math.max(1, Math.round(prompt.earnedMins)),
      syncToTimeAudit,
      highlightNote: highlightDraft.trim() || undefined,
    });
  };

  return (
    <div
      className="zen-modal-backdrop"
      style={{ zIndex: 1050 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        className="zen-modal-panel post-pomo-book-modal"
        onSubmit={handleSubmit}
        style={{ maxWidth: 520, width: '94%' }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <span className="zen-tag-jade">🍅 CHỐT HIỆP ĐỌC SÁCH • +{prompt.earnedMins} PHÚT</span>
            <h3 className="section-title" style={{ margin: '6px 0 2px', fontSize: 19 }}>
              📖 Bạn vừa đọc tới trang nào?
            </h3>
          </div>
          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: 6 }}
            onClick={onClose}
            title="Đóng (Bỏ qua)"
          >
            <X size={16} />
          </button>
        </div>

        <div className="post-pomo-book-summary">
          <div
            className="post-pomo-book-thumb"
            style={{
              background: palette.bg,
              borderColor: palette.accent,
            }}
          >
            {coverUrl ? (
              <img src={coverUrl} alt={book.title} className="book-cover-img" />
            ) : (
              <div className="book-cover-mini-title" style={{ fontSize: 9.5, padding: 6 }}>
                {book.title.split('\n')[0]}
              </div>
            )}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 15, color: '#f6f4ee' }}>
              {book.title.split('\n')[0]}
            </div>
            <div style={{ fontSize: 12.5, color: '#a8d8c6', marginTop: 3 }}>
              Trước hiệp này: <strong>Trang {book.currentPage}</strong> / {book.totalPages} • Sau cập
              nhật: <strong style={{ color: '#f0c878' }}>Trang {parsedTarget}</strong> ({nextPct}%,
              +{deltaPages} trang)
            </div>
            <div className="zen-progress-track" style={{ marginTop: 7 }}>
              <div
                className="zen-progress-fill"
                style={{ width: `${nextPct}%`, background: palette.accent }}
              />
            </div>
          </div>
        </div>

        {/* Quick page deltas */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
          <span style={{ fontSize: 12, color: '#b8b4a9', alignSelf: 'center' }}>Cộng nhanh:</span>
          {[5, 10, 15, 20, 30].map((d) => (
            <button
              key={d}
              type="button"
              className="pomo-preset-btn"
              onClick={() =>
                setPageInput(String(Math.min(book.totalPages, book.currentPage + d)))
              }
            >
              +{d} tr
            </button>
          ))}
          <button
            type="button"
            className="pomo-preset-btn"
            style={{ borderColor: '#81c784', color: '#a5d6a7' }}
            onClick={() => setPageInput(String(book.totalPages))}
          >
            🏆 Xong sách ({book.totalPages})
          </button>
        </div>

        {/* Target page input */}
        <div style={{ marginTop: 12, display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13.5, fontWeight: 600 }}>
            <BookOpen size={15} color="#7DBFA8" />
            <span>Đọc tới trang:</span>
            <input
              type="number"
              className="zen-input"
              style={{ width: 96, fontSize: 16, fontWeight: 700, textAlign: 'center' }}
              min={0}
              max={book.totalPages}
              value={pageInput}
              onChange={(e) => setPageInput(e.target.value)}
              autoFocus
            />
            <span style={{ color: '#9e9a8e', fontWeight: 400 }}>/ {book.totalPages}</span>
          </label>
        </div>

        {/* Optional quick quote / takeaway */}
        <div style={{ marginTop: 12 }}>
          <label className="zen-label" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Quote size={13} color="#f0c878" />
            <span>Ghi nhanh 1 ý đắt giá vừa đọc (tùy chọn — tự lưu vào Trích dẫn sách)</span>
          </label>
          <AutoGrowTextarea
            minRows={1}
            maxRows={4}
            style={{ width: '100%', fontSize: 13 }}
            placeholder="Có câu nói hay hoặc ý tưởng nào muốn giữ lại không? (Bỏ trống nếu không cần)"
            value={highlightDraft}
            onChange={(e) => setHighlightDraft(e.target.value)}
          />
        </div>

        {/* Smart sync status notices */}
        <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {prompt.alreadyLoggedToTimeAudit ? (
            <div style={{ fontSize: 12, color: '#9bbab0' }}>
              ✓ <strong>{prompt.earnedMins} phút</strong> Pomodoro đã được ghi vào Sổ Quỹ Thời Gian (không bị tính trùng).
            </div>
          ) : (
            <label
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: 12.5,
                color: '#d6e5df',
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={syncToTimeAudit}
                onChange={(e) => setSyncToTimeAudit(e.target.checked)}
              />
              <span>Cộng {prompt.earnedMins}p vào Quỹ Thời Gian (📚 Học tập)</span>
            </label>
          )}

          {willHitDailyGoal && (
            <div className="post-pomo-ritual-banner">
              <Sparkles size={14} color="#f0c878" />
              <span>
                Đạt chỉ tiêu đọc hôm nay!
                {matchingRitualTitle
                  ? ` Sẽ tự động tick hoàn thành Nghi Thức "${matchingRitualTitle}"!`
                  : ' Chuỗi ngày đọc sách sẽ được nối dài.'}
              </span>
            </div>
          )}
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
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            Bỏ qua
          </button>
          <button type="submit" className="zen-btn zen-btn-seal">
            <Flame size={15} />
            <Check size={15} />
            <span>Cập Nhật Trang {parsedTarget}</span>
          </button>
        </div>
      </form>
    </div>
  );
};
