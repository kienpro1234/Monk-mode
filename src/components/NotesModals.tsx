import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronLeft,
  ChevronRight,
  Columns,
  Dice5,
  Eye,
  Heart,
  Link2,
  Pin,
  RotateCw,
  Shuffle,
  Sparkles,
  Star,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  BookEntity,
  DiaryMood,
  DiaryNoteEntity,
  MindsetDomain,
  MindsetMasteryStage,
  MindsetNoteEntity,
  MindsetSourceType,
  OptimizationCategory,
  OptimizationNoteEntity,
  OptimizationStatus,
  PeakGoalEntity,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  DAILY_WRITING_PROMPTS,
  DIARY_MOOD_META,
  DIARY_TEMPLATES,
  HACK_CATEGORY_META,
  HACK_STATUS_META,
  MINDSET_DOMAIN_META,
  MINDSET_MASTERY_META,
  MINDSET_SOURCE_META,
  UnimportedBookHighlight,
  parseTagsInput,
} from '../services/notesEngine';
import { MarkdownRenderer } from './MarkdownRenderer';
import { MultiImageAttachBar } from './MultiImageAttachBar';

/* =============================================================================
   SHARED MARKDOWN FORMATTING TOOLBAR + SPLIT PREVIEW EDITOR
   ============================================================================= */

interface RichMarkdownBoxProps {
  value: string;
  onChange: (next: string) => void;
  placeholder: string;
  minRows?: number;
  label?: string;
}

const RichMarkdownBox: React.FC<RichMarkdownBoxProps> = ({
  value,
  onChange,
  placeholder,
  minRows = 8,
  label,
}) => {
  const [viewMode, setViewMode] = useState<'WRITE' | 'SPLIT' | 'PREVIEW'>('WRITE');
  const taRef = useRef<HTMLTextAreaElement | null>(null);

  const insertSnippet = (before: string, after: string = '', defaultText: string = '') => {
    const el = taRef.current;
    if (!el) {
      onChange(`${value}${before}${defaultText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || defaultText;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    window.setTimeout(() => {
      el.focus();
      const cursorPos = start + before.length + selected.length;
      el.setSelectionRange(cursorPos, cursorPos);
    }, 15);
  };

  return (
    <div className="nv-md-editor-box">
      <div className="nv-md-toolbar">
        <div className="nv-md-toolbar-left">
          {label && <span className="nv-md-toolbar-label">{label}</span>}
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('\n## ', '', 'Tiêu đề mục')}
            title="Tiêu đề H2"
          >
            H2
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('**', '**', 'chữ đậm')}
            title="In đậm"
          >
            <strong>B</strong>
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('*', '*', 'chữ nghiêng')}
            title="In nghiêng"
          >
            <em>I</em>
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('\n> ', '', 'Trích dẫn nổi bật...')}
            title="Trích dẫn / Callout"
          >
            “Trích dẫn”
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('\n- ', '', 'Ý chính')}
            title="Danh sách gạch đầu dòng"
          >
            • List
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('\n- [ ] ', '', 'Việc cần làm')}
            title="Checklist có thể tick trực tiếp"
          >
            ☑ Checklist
          </button>
          <button
            type="button"
            className="nv-md-tool-btn"
            onClick={() => insertSnippet('\n---\n')}
            title="Đường kẻ phân cách"
          >
            ―
          </button>
        </div>

        <div className="nv-md-mode-switch">
          <button
            type="button"
            className={viewMode === 'WRITE' ? 'active' : ''}
            onClick={() => setViewMode('WRITE')}
          >
            Viết
          </button>
          <button
            type="button"
            className={viewMode === 'SPLIT' ? 'active' : ''}
            onClick={() => setViewMode('SPLIT')}
            title="Vừa viết vừa xem trước"
          >
            <Columns size={12} /> Song song
          </button>
          <button
            type="button"
            className={viewMode === 'PREVIEW' ? 'active' : ''}
            onClick={() => setViewMode('PREVIEW')}
          >
            <Eye size={12} /> Xem
          </button>
        </div>
      </div>

      <div className="nv-md-editor-body-wrap">
        <div className={`nv-md-editor-body is-${viewMode.toLowerCase()}`}>
          {viewMode !== 'PREVIEW' && (
            <textarea
              ref={taRef}
              className="zen-input nv-md-textarea"
              rows={minRows}
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={placeholder}
            />
          )}
          {viewMode !== 'WRITE' && (
            <div className="nv-md-preview-pane">
              {value.trim() ? (
                <MarkdownRenderer content={value} />
              ) : (
                <p className="nv-md-preview-empty">Xem trước định dạng Markdown sẽ hiện tại đây...</p>
              )}
            </div>
          )}
        </div>
        <div className="nv-md-statusbar">
          <span>
            {value.trim() ? `${value.trim().split(/\s+/).length} từ` : '0 từ'} • {value.length} ký tự
          </span>
          <span>Hỗ trợ Markdown • Bấm Ctrl + Enter để lưu nhanh</span>
        </div>
      </div>
    </div>
  );
};

/* =============================================================================
   1. DIARY EDITOR MODAL (NHẬT KÝ ĐỜI SỐNG)
   ============================================================================= */

interface DiaryEditorModalProps {
  isOpen: boolean;
  editingEntry: DiaryNoteEntity | null;
  defaultDate: string;
  suggestedTags: string[];
  onSave: (
    payload: Omit<DiaryNoteEntity, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

export const DiaryEditorModal: React.FC<DiaryEditorModalProps> = ({
  isOpen,
  editingEntry,
  defaultDate,
  suggestedTags,
  onSave,
  onDelete,
  onClose,
  onZoomPhoto,
}) => {
  const [date, setDate] = useState(defaultDate);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [mood, setMood] = useState<DiaryMood>('CALM');
  const [energyLevel, setEnergyLevel] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [highlightOfDay, setHighlightOfDay] = useState('');
  const [gratitudeText, setGratitudeText] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [promptIdx, setPromptIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return;
    if (editingEntry) {
      setDate(editingEntry.date);
      setTitle(editingEntry.title);
      setContent(editingEntry.content);
      setMood(editingEntry.mood);
      setEnergyLevel(editingEntry.energyLevel || 4);
      setHighlightOfDay(editingEntry.highlightOfDay || '');
      setGratitudeText((editingEntry.gratitudeItems || []).join('\n'));
      setTagsText((editingEntry.tags || []).join(', '));
      setIsPinned(Boolean(editingEntry.isPinned));
      setIsFavorite(Boolean(editingEntry.isFavorite));
      setImageUris(editingEntry.imageUris ? [...editingEntry.imageUris] : []);
    } else {
      setDate(defaultDate);
      setTitle('');
      setContent('');
      setMood('CALM');
      setEnergyLevel(4);
      setHighlightOfDay('');
      setGratitudeText('');
      setTagsText('');
      setIsPinned(false);
      setIsFavorite(false);
      setImageUris([]);
      setPromptIdx(Math.floor(Math.random() * DAILY_WRITING_PROMPTS.length));
    }
  }, [isOpen, editingEntry, defaultDate]);

  if (!isOpen) return null;

  const applyTemplate = (tplId: string) => {
    const tpl = DIARY_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    if (!title.trim() && tpl.defaultTitle) setTitle(tpl.defaultTitle);
    if (tpl.body) {
      setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${tpl.body}` : tpl.body));
    }
  };

  const appendTagChip = (tag: string) => {
    const cur = parseTagsInput(tagsText);
    if (cur.includes(tag)) return;
    setTagsText([...cur, tag].join(', '));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !content.trim() && !highlightOfDay.trim()) return;
    const gratitudeItems = gratitudeText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    onSave(
      {
        date: date || defaultDate,
        title: title.trim() || `Nhật ký ngày ${date || defaultDate}`,
        content: content.trim(),
        mood,
        energyLevel,
        highlightOfDay: highlightOfDay.trim() || undefined,
        gratitudeItems: gratitudeItems.length > 0 ? gratitudeItems : undefined,
        tags: parseTagsInput(tagsText),
        isPinned,
        isFavorite,
        imageUris: imageUris.length > 0 ? imageUris : undefined,
      },
      editingEntry?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-card nv-editor-modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
            handleSubmit(e);
          }
        }}
      >
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">📖 NHẬT KÝ ĐỜI SỐNG — PERSONAL DIARY</span>
            <h3>{editingEntry ? 'Chỉnh sửa trang Nhật Ký' : 'Viết trang Nhật Ký mới'}</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="nv-modal-form" onSubmit={handleSubmit}>
          {/* Template Strip */}
          {!editingEntry && (
            <div className="nv-template-strip">
              <span className="nv-field-hint">Mẫu viết 1 chạm:</span>
              {DIARY_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  className="nv-template-chip"
                  onClick={() => applyTemplate(tpl.id)}
                  title={tpl.desc}
                >
                  <span>{tpl.icon}</span>
                  <span>{tpl.label}</span>
                </button>
              ))}
              <button
                type="button"
                className="nv-template-chip is-prompt"
                onClick={() => {
                  const nextIdx = (promptIdx + 1) % DAILY_WRITING_PROMPTS.length;
                  setPromptIdx(nextIdx);
                  const q = DAILY_WRITING_PROMPTS[nextIdx];
                  setContent((prev) =>
                    prev.trim() ? `${prev.trim()}\n\n> 💭 ${q}\n` : `> 💭 ${q}\n`
                  );
                }}
                title="Chèn ngẫu nhiên 1 câu hỏi gợi mở sâu sắc vào trang viết"
              >
                <Dice5 size={13} />
                <span>Chèn câu hỏi gợi mở</span>
              </button>
            </div>
          )}

          {/* Spacious 2-Column Landscape Writing Studio */}
          <div className="nv-editor-workspace">
            <div className="nv-editor-main-col">
              <div className="nv-field-block">
                <label className="zen-label">✍️ Tiêu đề trang nhật ký</label>
                <input
                  type="text"
                  className="zen-input nv-title-input"
                  placeholder="VD: Một buổi tối yên bình sau ca làm & cảm giác nhẹ lòng..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">✨ Điểm nhấn đáng nhớ nhất trong ngày (tùy chọn)</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="1 câu tóm tắt khoảnh khắc đáng nhớ nhất hôm nay..."
                  value={highlightOfDay}
                  onChange={(e) => setHighlightOfDay(e.target.value)}
                />
              </div>

              <RichMarkdownBox
                label="Nội dung Nhật Ký (Markdown):"
                value={content}
                onChange={setContent}
                minRows={13}
                placeholder="Viết tự do mọi suy nghĩ, cảm xúc, sự kiện trong ngày... (Bấm Ctrl+Enter để lưu nhanh)"
              />
            </div>

            <div className="nv-editor-side-col">
              <div className="nv-field-block">
                <label className="zen-label">📅 Ngày nhật ký</label>
                <input
                  type="date"
                  className="zen-input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">⚡ Mức năng lượng hôm nay ({energyLevel}/5)</label>
                <div className="nv-energy-row">
                  {([1, 2, 3, 4, 5] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      className={`nv-energy-btn ${energyLevel >= lvl ? 'is-lit' : ''}`}
                      onClick={() => setEnergyLevel(lvl)}
                    >
                      <Zap size={14} /> {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🎭 Tâm trạng hôm nay</label>
                <div className="nv-mood-picker">
                  {(Object.keys(DIARY_MOOD_META) as DiaryMood[]).map((mKey) => {
                    const meta = DIARY_MOOD_META[mKey];
                    const active = mood === mKey;
                    return (
                      <button
                        key={mKey}
                        type="button"
                        className={`nv-mood-pill ${active ? 'active' : ''}`}
                        style={
                          active
                            ? { borderColor: meta.color, background: meta.bg, color: meta.color }
                            : undefined
                        }
                        onClick={() => setMood(mKey)}
                      >
                        <span>{meta.emoji}</span>
                        <span>{meta.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🙏 Điều biết ơn hôm nay (mỗi dòng 1 ý)</label>
                <textarea
                  className="zen-input"
                  rows={3}
                  placeholder={'Sức khỏe ổn định\nBữa cơm ngon cùng gia đình\nHoàn thành xong mục tiêu khó'}
                  value={gratitudeText}
                  onChange={(e) => setGratitudeText(e.target.value)}
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🏷️ Thẻ phân loại (#tags, cách nhau dấu phẩy)</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="VD: gia-dinh, cam-xuc, su-nghiep"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
                {suggestedTags.length > 0 && (
                  <div className="nv-tag-suggestions">
                    {suggestedTags.slice(0, 8).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="nv-tag-sugg-btn"
                        onClick={() => appendTagChip(t)}
                      >
                        +#{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <MultiImageAttachBar
                imageUris={imageUris}
                onChange={setImageUris}
                uploadPrefix="diary"
                label="📷 Ảnh kỷ niệm (kéo thả / Ctrl+V)"
                onZoomPhoto={onZoomPhoto}
                zoomTitle={title || `Nhật ký ${date}`}
              />
            </div>
          </div>

          <div className="nv-modal-footer">
            <div className="nv-footer-left-toggles">
              <button
                type="button"
                className={`nv-toggle-pill ${isPinned ? 'active' : ''}`}
                onClick={() => setIsPinned((v) => !v)}
              >
                <Pin size={13} /> {isPinned ? 'Đang ghim' : 'Ghim lên đầu'}
              </button>
              <button
                type="button"
                className={`nv-toggle-pill ${isFavorite ? 'active-fav' : ''}`}
                onClick={() => setIsFavorite((v) => !v)}
              >
                <Heart size={13} /> {isFavorite ? 'Kỷ niệm đẹp ⭐' : 'Đánh dấu yêu thích'}
              </button>
              {editingEntry && onDelete && (
                <button
                  type="button"
                  className="zen-btn zen-btn-danger"
                  onClick={() => {
                    onDelete(editingEntry.id);
                    onClose();
                  }}
                >
                  <Trash2 size={14} /> Xóa
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="zen-btn zen-btn-seal">
                <Check size={15} /> {editingEntry ? 'Lưu thay đổi' : 'Lưu trang Nhật Ký'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   2. MINDSET / WISDOM EDITOR MODAL (KHO TƯ DUY & NGỘ RA)
   ============================================================================= */

interface MindsetEditorModalProps {
  isOpen: boolean;
  editingNote: MindsetNoteEntity | null;
  books: BookEntity[];
  suggestedTags: string[];
  onSave: (
    payload: Omit<MindsetNoteEntity, 'id' | 'createdAt' | 'updatedAt' | 'reviewCount'>,
    existingId?: string
  ) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

export const MindsetEditorModal: React.FC<MindsetEditorModalProps> = ({
  isOpen,
  editingNote,
  books,
  suggestedTags,
  onSave,
  onDelete,
  onClose,
  onZoomPhoto,
}) => {
  const [title, setTitle] = useState('');
  const [coreQuote, setCoreQuote] = useState('');
  const [elaboration, setElaboration] = useState('');
  const [actionableTakeaway, setActionableTakeaway] = useState('');
  const [sourceType, setSourceType] = useState<MindsetSourceType>('SELF_INSIGHT');
  const [sourceName, setSourceName] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [linkedBookId, setLinkedBookId] = useState('');
  const [domain, setDomain] = useState<MindsetDomain>('SELF_PSYCHOLOGY');
  const [masteryStage, setMasteryStage] = useState<MindsetMasteryStage>('NEW');
  const [tagsText, setTagsText] = useState('');
  const [isPinned, setIsPinned] = useState(false);
  const [isFavorite, setIsFavorite] = useState(false);
  const [imageUris, setImageUris] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingNote) {
      setTitle(editingNote.title);
      setCoreQuote(editingNote.coreQuote);
      setElaboration(editingNote.elaboration);
      setActionableTakeaway(editingNote.actionableTakeaway || '');
      setSourceType(editingNote.sourceType);
      setSourceName(editingNote.sourceName || '');
      setSourceUrl(editingNote.sourceUrl || '');
      setLinkedBookId(editingNote.linkedBookId || '');
      setDomain(editingNote.domain);
      setMasteryStage(editingNote.masteryStage);
      setTagsText((editingNote.tags || []).join(', '));
      setIsPinned(Boolean(editingNote.isPinned));
      setIsFavorite(Boolean(editingNote.isFavorite));
      setImageUris(editingNote.imageUris ? [...editingNote.imageUris] : []);
    } else {
      setTitle('');
      setCoreQuote('');
      setElaboration('');
      setActionableTakeaway('');
      setSourceType('SELF_INSIGHT');
      setSourceName('');
      setSourceUrl('');
      setLinkedBookId('');
      setDomain('SELF_PSYCHOLOGY');
      setMasteryStage('NEW');
      setTagsText('');
      setIsPinned(false);
      setIsFavorite(false);
      setImageUris([]);
    }
  }, [isOpen, editingNote]);

  if (!isOpen) return null;

  const appendTagChip = (tag: string) => {
    const cur = parseTagsInput(tagsText);
    if (cur.includes(tag)) return;
    setTagsText([...cur, tag].join(', '));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !coreQuote.trim()) return;
    onSave(
      {
        title: title.trim() || coreQuote.trim().slice(0, 68),
        coreQuote: coreQuote.trim() || title.trim(),
        elaboration: elaboration.trim(),
        actionableTakeaway: actionableTakeaway.trim() || undefined,
        sourceType,
        sourceName: sourceName.trim() || undefined,
        sourceUrl: sourceUrl.trim() || undefined,
        linkedBookId: linkedBookId || undefined,
        domain,
        masteryStage,
        tags: parseTagsInput(tagsText),
        isPinned,
        isFavorite,
        imageUris: imageUris.length > 0 ? imageUris : undefined,
      },
      editingNote?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-card nv-editor-modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSubmit(e);
        }}
      >
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">🧠 KHO TƯ DUY & NGỘ RA — MINDSET & WISDOM</span>
            <h3>{editingNote ? 'Chỉnh sửa Tư Duy' : 'Ghi nhận Tư Duy / Góc Nhìn Đắt Giá Mới'}</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="nv-modal-form" onSubmit={handleSubmit}>
          <div className="nv-editor-workspace">
            <div className="nv-editor-main-col">
              <div className="nv-field-block">
                <label className="zen-label">📌 Tiêu đề tư duy (ngắn gọn để quét nhanh)</label>
                <input
                  type="text"
                  className="zen-input nv-title-input"
                  placeholder="VD: Hệ thống quan trọng hơn mục tiêu • Đừng bao giờ tranh cãi với cái tôi"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">💎 Câu tư duy cốt lõi (Hiển thị trên Thẻ Ôn Tập Flashcard)</label>
                <textarea
                  className="zen-input nv-core-quote-input"
                  rows={3}
                  placeholder="Viết đọng lại thành 1-3 câu sắc bén nhất mà chỉ cần đọc lại là bừng tỉnh ngay..."
                  value={coreQuote}
                  onChange={(e) => setCoreQuote(e.target.value)}
                />
              </div>

              <RichMarkdownBox
                label="📖 Diễn giải sâu / Ví dụ / Bối cảnh (tùy chọn):"
                value={elaboration}
                onChange={setElaboration}
                minRows={9}
                placeholder="Vì sao tư duy này đúng? Câu chuyện hay dẫn chứng đi kèm là gì?..."
              />

              <div className="nv-field-block">
                <label className="zen-label">🎯 Hành động áp dụng thực tế cho bản thân (Biến biết thành làm)</label>
                <textarea
                  className="zen-input"
                  rows={3}
                  placeholder="VD: Mỗi lần chuẩn bị nổi nóng, đếm ngược 5 giây và hỏi: 'Mục tiêu thật sự của cuộc nói chuyện này là gì?'"
                  value={actionableTakeaway}
                  onChange={(e) => setActionableTakeaway(e.target.value)}
                />
              </div>
            </div>

            <div className="nv-editor-side-col">
              <div className="nv-field-block">
                <label className="zen-label">🧭 Nguồn gốc tư duy</label>
                <div className="nv-source-grid is-compact-2">
                  {(Object.keys(MINDSET_SOURCE_META) as MindsetSourceType[]).map((sKey) => {
                    const meta = MINDSET_SOURCE_META[sKey];
                    const active = sourceType === sKey;
                    return (
                      <button
                        key={sKey}
                        type="button"
                        className={`nv-source-card ${active ? 'active' : ''}`}
                        style={active ? { borderColor: meta.color } : undefined}
                        onClick={() => setSourceType(sKey)}
                      >
                        <span className="nv-source-icon">{meta.icon}</span>
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">
                  {sourceType === 'BOOK'
                    ? '📚 Tên sách / Tác giả'
                    : sourceType === 'PERSON'
                    ? '🗣️ Nghe từ ai? (Sếp, Mentor, Bạn...)'
                    : sourceType === 'MEDIA'
                    ? '🎧 Tên Podcast / Youtube / Bài viết'
                    : '⚡ Bối cảnh tự ngộ ra (tùy chọn)'}
                </label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder={
                    sourceType === 'BOOK'
                      ? 'VD: Atomic Habits — James Clear'
                      : sourceType === 'PERSON'
                      ? 'VD: Anh mentor nói trong buổi cà phê'
                      : sourceType === 'MEDIA'
                      ? 'VD: Podcast Naval Ravikant'
                      : 'VD: Lúc đi dạo tối sau khi gặp lỗi dự án'
                  }
                  value={sourceName}
                  onChange={(e) => setSourceName(e.target.value)}
                />
                {sourceType === 'BOOK' && books.length > 0 && (
                  <select
                    className="zen-input"
                    style={{ marginTop: 6, fontSize: 12.5 }}
                    value={linkedBookId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setLinkedBookId(id);
                      const bk = books.find((b) => b.id === id);
                      if (bk) setSourceName(`${bk.title}${bk.author ? ` — ${bk.author}` : ''}`);
                    }}
                  >
                    <option value="">-- Hoặc chọn nhanh sách từ Thư Phòng Sách Monk --</option>
                    {books.map((b) => (
                      <option key={b.id} value={b.id}>
                        📚 {b.title} {b.author ? `(${b.author})` : ''}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🔗 Link nguồn tham khảo (tùy chọn)</label>
                <input
                  type="url"
                  className="zen-input"
                  placeholder="https://..."
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🏷️ Lĩnh vực tư duy</label>
                <div className="nv-domain-grid">
                  {(Object.keys(MINDSET_DOMAIN_META) as MindsetDomain[]).map((dKey) => {
                    const meta = MINDSET_DOMAIN_META[dKey];
                    const active = domain === dKey;
                    return (
                      <button
                        key={dKey}
                        type="button"
                        className={`nv-domain-pill ${active ? 'active' : ''}`}
                        style={active ? { borderColor: meta.color, color: meta.color } : undefined}
                        onClick={() => setDomain(dKey)}
                      >
                        <span>{meta.icon}</span>
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🌱 Mức độ thấm nhuần hiện tại</label>
                <div className="nv-mastery-row">
                  {(Object.keys(MINDSET_MASTERY_META) as MindsetMasteryStage[]).map((st) => {
                    const meta = MINDSET_MASTERY_META[st];
                    return (
                      <button
                        key={st}
                        type="button"
                        className={`nv-mastery-btn ${masteryStage === st ? 'active' : ''}`}
                        style={
                          masteryStage === st
                            ? { borderColor: meta.color, color: meta.color }
                            : undefined
                        }
                        onClick={() => setMasteryStage(st)}
                      >
                        {meta.icon} {meta.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🏷️ Thẻ #tags liên kết</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="VD: ky-luat, giao-tiep, sach-hay"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
                {suggestedTags.length > 0 && (
                  <div className="nv-tag-suggestions">
                    {suggestedTags.slice(0, 7).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="nv-tag-sugg-btn"
                        onClick={() => appendTagChip(t)}
                      >
                        +#{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <MultiImageAttachBar
                imageUris={imageUris}
                onChange={setImageUris}
                uploadPrefix="mindset"
                label="📸 Ảnh trang sách / Quote card (Ctrl+V)"
                onZoomPhoto={onZoomPhoto}
                zoomTitle={title || 'Tư duy cốt lõi'}
              />
            </div>
          </div>

          <div className="nv-modal-footer">
            <div className="nv-footer-left-toggles">
              <button
                type="button"
                className={`nv-toggle-pill ${isPinned ? 'active' : ''}`}
                onClick={() => setIsPinned((v) => !v)}
              >
                <Pin size={13} /> {isPinned ? 'Đang ghim' : 'Ghim lên đầu'}
              </button>
              <button
                type="button"
                className={`nv-toggle-pill ${isFavorite ? 'active-fav' : ''}`}
                onClick={() => setIsFavorite((v) => !v)}
              >
                <Star size={13} /> {isFavorite ? 'Tư duy kim cương ⭐' : 'Yêu thích'}
              </button>
              {editingNote && onDelete && (
                <button
                  type="button"
                  className="zen-btn zen-btn-danger"
                  onClick={() => {
                    onDelete(editingNote.id);
                    onClose();
                  }}
                >
                  <Trash2 size={14} /> Xóa
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="zen-btn zen-btn-seal">
                <Check size={15} /> {editingNote ? 'Lưu thay đổi' : 'Lưu vào Kho Tư Duy'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   3. HACK / TRICK / IDEA EDITOR MODAL (MẸO, BÍ KÍP & Ý TƯỞNG — TỪ MONK TAB 8)
   ============================================================================= */

interface HackEditorModalProps {
  isOpen: boolean;
  editingNote: OptimizationNoteEntity | null;
  peakGoals: PeakGoalEntity[];
  suggestedTags: string[];
  onSave: (
    payload: Omit<OptimizationNoteEntity, 'id' | 'createdAt' | 'updatedAt' | 'appliedCount' | 'lastAppliedDate'>,
    existingId?: string
  ) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

export const HackEditorModal: React.FC<HackEditorModalProps> = ({
  isOpen,
  editingNote,
  peakGoals,
  suggestedTags,
  onSave,
  onDelete,
  onClose,
  onZoomPhoto,
}) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<OptimizationCategory>('COMBO_TIME_SAVER');
  const [status, setStatus] = useState<OptimizationStatus>('PROVEN');
  const [impactRating, setImpactRating] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [timeSavedHint, setTimeSavedHint] = useState('');
  const [goalId, setGoalId] = useState('');
  const [content, setContent] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [isPinned, setIsPinned] = useState(true);
  const [imageUris, setImageUris] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingNote) {
      setTitle(editingNote.title);
      setCategory(editingNote.category);
      setStatus(editingNote.status || ((editingNote.appliedCount || 0) >= 3 ? 'PROVEN' : 'TESTING'));
      setImpactRating(editingNote.impactRating || 4);
      setTimeSavedHint(editingNote.timeSavedHint || '');
      setGoalId(editingNote.goalId || '');
      setContent(editingNote.content);
      setTagsText((editingNote.tags || []).join(', '));
      setIsPinned(Boolean(editingNote.isPinned));
      setImageUris(editingNote.imageUris ? [...editingNote.imageUris] : []);
    } else {
      setTitle('');
      setCategory('COMBO_TIME_SAVER');
      setStatus('NEW');
      setImpactRating(4);
      setTimeSavedHint('');
      setGoalId('');
      setContent('');
      setTagsText('');
      setIsPinned(true);
      setImageUris([]);
    }
  }, [isOpen, editingNote]);

  if (!isOpen) return null;

  const appendTagChip = (tag: string) => {
    const cur = parseTagsInput(tagsText);
    if (cur.includes(tag)) return;
    setTagsText([...cur, tag].join(', '));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    const cleanTags = parseTagsInput(tagsText);
    onSave(
      {
        title: title.trim(),
        category,
        status,
        impactRating,
        timeSavedHint: timeSavedHint.trim() || undefined,
        goalId: goalId || undefined,
        content: content.trim(),
        tags: cleanTags.length > 0 ? cleanTags : undefined,
        isPinned,
        imageUris: imageUris.length > 0 ? imageUris : undefined,
      },
      editingNote?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-card nv-editor-modal"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => {
          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') handleSubmit(e);
        }}
      >
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">💡 MẸO, BÍ KÍP & Ý TƯỞNG — HACKS & IDEAS VAULT</span>
            <h3>{editingNote ? 'Chỉnh sửa Bí Kíp / Ý Tưởng' : 'Lưu Bí Kíp / Hack / Ý Tưởng Mới'}</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="nv-modal-form" onSubmit={handleSubmit}>
          <div className="nv-editor-workspace">
            <div className="nv-editor-main-col">
              <div className="nv-field-block">
                <label className="zen-label">💡 Tên Mẹo / Bí Kíp / Ý Tưởng</label>
                <input
                  type="text"
                  className="zen-input nv-title-input"
                  placeholder="VD: Vừa chạy bộ vừa shadowing podcast tiếng Trung • Quy tắc 2 phút khởi động..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  autoFocus
                />
              </div>

              <RichMarkdownBox
                label="📋 Cách thực hiện chi tiết (Markdown + Checklist các bước):"
                value={content}
                onChange={setContent}
                minRows={12}
                placeholder="Mô tả rõ cách áp dụng mẹo/hack này sao cho lần sau mở ra là làm theo được ngay..."
              />

              <MultiImageAttachBar
                imageUris={imageUris}
                onChange={setImageUris}
                uploadPrefix="opt"
                label="🖼️ Ảnh minh họa / Sơ đồ quy trình (Ctrl+V để dán)"
                onZoomPhoto={onZoomPhoto}
                zoomTitle={title || 'Bí kíp tối ưu'}
              />
            </div>

            <div className="nv-editor-side-col">
              <div className="nv-field-block">
                <label className="zen-label">⚡ Nhóm Bí Kíp / Ý Tưởng</label>
                <div className="nv-source-grid is-compact-2">
                  {(Object.keys(HACK_CATEGORY_META) as OptimizationCategory[]).map((cKey) => {
                    const meta = HACK_CATEGORY_META[cKey];
                    const active = category === cKey;
                    return (
                      <button
                        key={cKey}
                        type="button"
                        className={`nv-source-card ${active ? 'active' : ''}`}
                        style={active ? { borderColor: meta.color } : undefined}
                        onClick={() => setCategory(cKey)}
                      >
                        <span className="nv-source-icon">{meta.icon}</span>
                        <span>{meta.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🧪 Trạng thái kiểm chứng</label>
                <select
                  className="zen-input"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OptimizationStatus)}
                >
                  {(Object.keys(HACK_STATUS_META) as OptimizationStatus[]).map((st) => (
                    <option key={st} value={st}>
                      {HACK_STATUS_META[st].icon} {HACK_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">⭐ Độ đỉnh / Tác động ({impactRating}/5)</label>
                <div className="nv-star-picker">
                  {([1, 2, 3, 4, 5] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      className={`nv-star-btn ${impactRating >= r ? 'is-lit' : ''}`}
                      onClick={() => setImpactRating(r)}
                    >
                      ★
                    </button>
                  ))}
                </div>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">⏱️ Lợi ích / Tiết kiệm được gì?</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="VD: Tiết kiệm 45p/ngày • Nhớ gấp 3x"
                  value={timeSavedHint}
                  onChange={(e) => setTimeSavedHint(e.target.value)}
                />
              </div>

              <div className="nv-field-block">
                <label className="zen-label">⛰️ Gắn với Đỉnh Núi Monk (tùy chọn)</label>
                <select
                  className="zen-input"
                  value={goalId}
                  onChange={(e) => setGoalId(e.target.value)}
                >
                  <option value="">🌐 Áp dụng chung cho mọi việc</option>
                  {peakGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      ⛰️ {g.title}
                    </option>
                  ))}
                </select>
              </div>

              <div className="nv-field-block">
                <label className="zen-label">🏷️ Thẻ #tags liên kết</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="VD: tieng-trung, hieu-suat, hack-nao"
                  value={tagsText}
                  onChange={(e) => setTagsText(e.target.value)}
                />
                {suggestedTags.length > 0 && (
                  <div className="nv-tag-suggestions">
                    {suggestedTags.slice(0, 7).map((t) => (
                      <button
                        key={t}
                        type="button"
                        className="nv-tag-sugg-btn"
                        onClick={() => appendTagChip(t)}
                      >
                        +#{t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="nv-modal-footer">
            <div className="nv-footer-left-toggles">
              <button
                type="button"
                className={`nv-toggle-pill ${isPinned ? 'active' : ''}`}
                onClick={() => setIsPinned((v) => !v)}
                title="Bí kíp được ghim sẽ hiện lên đầu kho VÀ hiển thị nhắc nhở ngay trong Phòng Pomodoro của Monk!"
              >
                <Pin size={13} />{' '}
                {isPinned ? 'Đang ghim (Hiện cả trong Pomodoro Monk)' : 'Ghim vào Pomodoro Monk'}
              </button>
              {editingNote && onDelete && (
                <button
                  type="button"
                  className="zen-btn zen-btn-danger"
                  onClick={() => {
                    onDelete(editingNote.id);
                    onClose();
                  }}
                >
                  <Trash2 size={14} /> Xóa
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="zen-btn zen-btn-seal">
                <Check size={15} /> {editingNote ? 'Lưu thay đổi' : 'Lưu Bí Kíp & Ý Tưởng'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   4. MINDSET FLASHCARD REVIEW DECK MODAL (ÔN TẬP TƯ DUY TOÀN MÀN HÌNH)
   ============================================================================= */

interface MindsetFlashcardModalProps {
  isOpen: boolean;
  notes: MindsetNoteEntity[];
  onReviewMark: (noteId: string, nextStage?: MindsetMasteryStage) => void;
  onClose: () => void;
}

export const MindsetFlashcardModal: React.FC<MindsetFlashcardModalProps> = ({
  isOpen,
  notes,
  onReviewMark,
  onClose,
}) => {
  const [deck, setDeck] = useState<MindsetNoteEntity[]>([]);
  const [idx, setIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    // Prioritize NEW & PRACTICING cards first so review is super impactful
    const weight = (s: MindsetMasteryStage) => (s === 'PRACTICING' ? 0 : s === 'NEW' ? 1 : 2);
    const ordered = [...notes].sort(
      (a, b) => weight(a.masteryStage) - weight(b.masteryStage) || a.reviewCount - b.reviewCount
    );
    setDeck(ordered);
    setIdx(0);
    setFlipped(false);
  }, [isOpen, notes.length]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === ' ') {
        e.preventDefault();
        setFlipped((v) => !v);
      } else if (e.key === 'ArrowRight') {
        setIdx((i) => (deck.length ? (i + 1) % deck.length : 0));
        setFlipped(false);
      } else if (e.key === 'ArrowLeft') {
        setIdx((i) => (deck.length ? (i - 1 + deck.length) % deck.length : 0));
        setFlipped(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, deck.length, onClose]);

  if (!isOpen) return null;

  const current = deck[idx] ? notes.find((n) => n.id === deck[idx].id) || deck[idx] : null;

  const shuffleDeck = () => {
    const copy = [...deck];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    setDeck(copy);
    setIdx(0);
    setFlipped(false);
  };

  const goNext = () => {
    if (deck.length <= 1) return;
    setIdx((i) => (i + 1) % deck.length);
    setFlipped(false);
  };

  const goPrev = () => {
    if (deck.length <= 1) return;
    setIdx((i) => (i - 1 + deck.length) % deck.length);
    setFlipped(false);
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card nv-flashcard-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">🎴 ÔN TẬP TƯ DUY — MINDSET FLASHCARD DECK</span>
            <h3>
              Thẻ {deck.length > 0 ? idx + 1 : 0} / {deck.length}
            </h3>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={shuffleDeck}>
              <Shuffle size={14} /> Trộn thẻ
            </button>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              <X size={16} />
            </button>
          </div>
        </div>

        {!current ? (
          <div className="nv-empty-state" style={{ padding: '48px 20px' }}>
            <span style={{ fontSize: 36 }}>🧠</span>
            <p>Chưa có thẻ Tư Duy nào để ôn tập. Hãy ghi lại tư duy đầu tiên bạn vừa ngộ ra!</p>
          </div>
        ) : (
          <>
            <div
              className={`nv-flashcard-stage ${flipped ? 'is-flipped' : ''}`}
              onClick={() => setFlipped((v) => !v)}
              role="button"
              tabIndex={0}
            >
              <div className="nv-flashcard-meta-top">
                <span
                  className="nv-chip"
                  style={{ color: MINDSET_DOMAIN_META[current.domain].color }}
                >
                  {MINDSET_DOMAIN_META[current.domain].icon}{' '}
                  {MINDSET_DOMAIN_META[current.domain].shortLabel}
                </span>
                <span className="nv-chip">
                  {MINDSET_SOURCE_META[current.sourceType].icon}{' '}
                  {current.sourceName || MINDSET_SOURCE_META[current.sourceType].shortLabel}
                </span>
                <span
                  className="nv-chip"
                  style={{ color: MINDSET_MASTERY_META[current.masteryStage].color }}
                >
                  {MINDSET_MASTERY_META[current.masteryStage].icon}{' '}
                  {MINDSET_MASTERY_META[current.masteryStage].label} • Đã ôn {current.reviewCount} lần
                </span>
              </div>

              {!flipped ? (
                <div className="nv-flashcard-front">
                  <div className="nv-flashcard-kicker">{current.title}</div>
                  <blockquote className="nv-flashcard-quote">“{current.coreQuote}”</blockquote>
                  <div className="nv-flashcard-flip-hint">
                    <RotateCw size={14} /> Bấm vào thẻ (hoặc phím Space) để xem diễn giải & hành động áp dụng
                  </div>
                </div>
              ) : (
                <div className="nv-flashcard-back">
                  <div className="nv-flashcard-back-quote">“{current.coreQuote}”</div>
                  {current.elaboration && (
                    <div className="nv-flashcard-section">
                      <strong>📖 Diễn giải & Bối cảnh</strong>
                      <MarkdownRenderer content={current.elaboration} />
                    </div>
                  )}
                  {current.actionableTakeaway && (
                    <div className="nv-flashcard-action-box">
                      <strong>🎯 Hành động áp dụng cho bản thân</strong>
                      <p>{current.actionableTakeaway}</p>
                    </div>
                  )}
                  {current.sourceUrl && (
                    <a
                      href={current.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="nv-md-link"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Link2 size={13} /> Mở nguồn tham khảo
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="nv-flashcard-controls">
              <button type="button" className="zen-btn zen-btn-outline" onClick={goPrev}>
                <ChevronLeft size={16} /> Thẻ trước
              </button>

              <div className="nv-flashcard-grade-btns">
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => {
                    onReviewMark(current.id);
                    goNext();
                  }}
                >
                  <Check size={14} /> Đã ôn lại (+1)
                </button>
                {current.masteryStage !== 'PRACTICING' && (
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    style={{ borderColor: '#f0c878', color: '#f0c878' }}
                    onClick={() => {
                      onReviewMark(current.id, 'PRACTICING');
                      goNext();
                    }}
                  >
                    🔥 Đang thực hành
                  </button>
                )}
                {current.masteryStage !== 'INTERNALIZED' && (
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => {
                      onReviewMark(current.id, 'INTERNALIZED');
                      goNext();
                    }}
                  >
                    💎 Đã thấm nhuần
                  </button>
                )}
              </div>

              <button type="button" className="zen-btn zen-btn-outline" onClick={goNext}>
                Thẻ sau <ChevronRight size={16} />
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

/* =============================================================================
   5. IMPORT BOOK HIGHLIGHTS FROM MONK LIBRARY MODAL
   ============================================================================= */

interface ImportBookHighlightsModalProps {
  isOpen: boolean;
  candidates: UnimportedBookHighlight[];
  onImportOne: (item: UnimportedBookHighlight) => void;
  onImportAll: (items: UnimportedBookHighlight[]) => void;
  onClose: () => void;
}

export const ImportBookHighlightsModal: React.FC<ImportBookHighlightsModalProps> = ({
  isOpen,
  candidates,
  onImportOne,
  onImportAll,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card nv-import-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">📚 CẦU NỐI THƯ PHÒNG SÁCH MONK → KHO TƯ DUY</span>
            <h3>Kéo trích dẫn hay từ sách sang Kho Tư Duy ({candidates.length})</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        {candidates.length === 0 ? (
          <div className="nv-empty-state" style={{ padding: '36px 20px' }}>
            <BookOpen size={34} color="#7DBFA8" />
            <p>
              Toàn bộ trích dẫn trong <strong>Thư Phòng Sách (Monk)</strong> đã được đồng bộ sang
              Kho Tư Duy — hoặc bạn chưa thêm trích dẫn sách nào!
            </p>
          </div>
        ) : (
          <>
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 12 }}>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => {
                  onImportAll(candidates);
                  onClose();
                }}
              >
                <Sparkles size={15} /> Nhập tất cả {candidates.length} trích dẫn vào Kho Tư Duy
              </button>
            </div>
            <div className="nv-import-list">
              {candidates.map((it) => (
                <div key={it.highlightId} className="nv-import-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="nv-import-book">
                      📚 <strong>{it.bookTitle}</strong>
                      {it.author ? ` — ${it.author}` : ''}
                      {it.pageNumber ? ` (Trang ${it.pageNumber})` : ''}
                    </div>
                    <p className="nv-import-quote">“{it.content}”</p>
                  </div>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => onImportOne(it)}
                  >
                    + Nhập Tư Duy
                  </button>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
