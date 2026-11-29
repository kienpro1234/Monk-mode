import React, { useMemo, useState } from 'react';
import { Check, Columns, Copy, FileText, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { UtilityScratchpadTab } from '../../types/models';

interface ScratchpadTextToolProps {
  tabs: UtilityScratchpadTab[];
  activeTabId: string;
  onChangeTabs: (tabs: UtilityScratchpadTab[], activeId: string) => void;
}

interface DiffLine {
  type: 'SAME' | 'ADD' | 'DEL';
  text: string;
}

/** Standard LCS line-by-line diff */
function computeLineDiff(oldText: string, newText: string): DiffLine[] {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const m = a.length;
  const n = b.length;

  // Guard huge pastes (>600 lines) with simple prefix/suffix alignment fallback
  if (m * n > 360000) {
    const out: DiffLine[] = [];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      if (i < m && i < n && a[i] === b[i]) out.push({ type: 'SAME', text: a[i] });
      else {
        if (i < m) out.push({ type: 'DEL', text: a[i] });
        if (i < n) out.push({ type: 'ADD', text: b[i] });
      }
    }
    return out;
  }

  const dp: number[][] = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (a[i] === b[j]) dp[i][j] = dp[i + 1][j + 1] + 1;
      else dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }

  const res: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      res.push({ type: 'SAME', text: a[i] });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      res.push({ type: 'DEL', text: a[i] });
      i++;
    } else {
      res.push({ type: 'ADD', text: b[j] });
      j++;
    }
  }
  while (i < m) res.push({ type: 'DEL', text: a[i++] });
  while (j < n) res.push({ type: 'ADD', text: b[j++] });
  return res;
}

export const ScratchpadTextTool: React.FC<ScratchpadTextToolProps> = ({
  tabs,
  activeTabId,
  onChangeTabs,
}) => {
  const [subTab, setSubTab] = useState<'PAD' | 'DIFF'>('PAD');
  const [undoText, setUndoText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // Diff states
  const [leftText, setLeftText] = useState('Học 30 từ vựng HSK5 mỗi ngày\nĐọc sách 20 phút\nNgủ trước 23h00');
  const [rightText, setRightText] = useState(
    'Học 40 từ vựng HSK5 mỗi ngày\nĐọc sách 20 phút\nLuyện nghe 15 phút Podcast\nNgủ trước 23h00'
  );

  const safeTabs = tabs.length > 0 ? tabs : [{ id: 'pad-1', title: 'Nháp 1', content: '', updatedAt: Date.now() }];
  const activePad = safeTabs.find((t) => t.id === activeTabId) || safeTabs[0];

  const updateActiveContent = (nextContent: string, saveUndo: boolean = false) => {
    if (saveUndo) setUndoText(activePad.content);
    const nextTabs = safeTabs.map((t) =>
      t.id === activePad.id ? { ...t, content: nextContent, updatedAt: Date.now() } : t
    );
    onChangeTabs(nextTabs, activePad.id);
  };

  const handleAddTab = () => {
    const id = `pad-${Date.now()}`;
    const created: UtilityScratchpadTab = {
      id,
      title: `Nháp ${safeTabs.length + 1}`,
      content: '',
      updatedAt: Date.now(),
    };
    onChangeTabs([...safeTabs, created], id);
  };

  const handleDeleteTab = (id: string) => {
    if (safeTabs.length <= 1) {
      updateActiveContent('', true);
      return;
    }
    const next = safeTabs.filter((t) => t.id !== id);
    onChangeTabs(next, activePad.id === id ? next[0].id : activePad.id);
  };

  const stats = useMemo(() => {
    const txt = activePad.content;
    const hanziCount = (txt.match(/[\u4E00-\u9FFF\u3400-\u4DBF]/g) || []).length;
    const latinWords = (txt.replace(/[\u4E00-\u9FFF\u3400-\u4DBF]/g, ' ').trim().match(/\S+/g) || []).length;
    const charsWithSpaces = txt.length;
    const charsNoSpaces = txt.replace(/\s/g, '').length;
    const lines = txt ? txt.split('\n').length : 0;
    const readMins = Math.max(1, Math.ceil((latinWords + hanziCount * 0.7) / 220));
    return { hanziCount, latinWords, charsWithSpaces, charsNoSpaces, lines, readMins };
  }, [activePad.content]);

  const applyTransform = (fn: (s: string) => string) => {
    updateActiveContent(fn(activePad.content), true);
  };

  const diffLines = useMemo(() => computeLineDiff(leftText, rightText), [leftText, rightText]);
  const addedCount = diffLines.filter((l) => l.type === 'ADD').length;
  const removedCount = diffLines.filter((l) => l.type === 'DEL').length;

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'PAD' ? 'is-active' : ''}`}
          onClick={() => setSubTab('PAD')}
        >
          <FileText size={15} /> Sổ Nháp Tạm &amp; Dọn Văn Bản
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'DIFF' ? 'is-active' : ''}`}
          onClick={() => setSubTab('DIFF')}
        >
          <Columns size={15} /> So Sánh 2 Đoạn Văn Bản (Diff)
        </button>
      </div>

      {subTab === 'PAD' ? (
        <div className="ut-card">
          {/* Scratchpad Tabs */}
          <div className="ut-pad-tabs">
            {safeTabs.map((t) => (
              <div
                key={t.id}
                className={`ut-pad-tab ${t.id === activePad.id ? 'is-active' : ''}`}
                onClick={() => onChangeTabs(safeTabs, t.id)}
              >
                <span>{t.title}</span>
                {safeTabs.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteTab(t.id);
                    }}
                    title="Đóng tab nháp"
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            <button type="button" className="ut-pad-add-btn" onClick={handleAddTab} title="Thêm tab nháp mới">
              <Plus size={14} /> Thêm tab
            </button>
          </div>

          {/* 1-Click Text Clean & Transform Toolbar */}
          <div className="ut-text-tools-bar">
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() =>
                applyTransform((s) =>
                  s
                    .replace(/\r\n/g, '\n')
                    .replace(/[ \t]+/g, ' ')
                    .replace(/ *\n */g, '\n')
                    .replace(/\n{3,}/g, '\n\n')
                    .trim()
                )
              }
            >
              🧹 Dọn rác copy web
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() =>
                applyTransform((s) =>
                  s
                    .split('\n')
                    .map((l) => l.trim())
                    .filter(Boolean)
                    .join('\n')
                )
              }
            >
              ✂️ Xóa dòng trống
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() =>
                applyTransform((s) => Array.from(new Set(s.split('\n'))).join('\n'))
              }
            >
              🔁 Lọc dòng trùng
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() =>
                applyTransform((s) =>
                  s
                    .split('\n')
                    .sort((a, b) => a.localeCompare(b, 'vi'))
                    .join('\n')
                )
              }
            >
              🔤 A → Z
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => applyTransform((s) => s.toUpperCase())}
            >
              🔠 VIẾT HOA
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => applyTransform((s) => s.toLowerCase())}
            >
              🔡 viết thường
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() =>
                applyTransform((s) =>
                  s.replace(/(^\s*\p{L}|[.!?]\s+\p{L})/gu, (m) => m.toUpperCase())
                )
              }
            >
              Aa Đầu câu
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => applyTransform((s) => s.replace(/\s*\n+\s*/g, ' ').trim())}
            >
              🔗 Gộp 1 dòng
            </button>
            {undoText !== null && (
              <button
                type="button"
                className="ut-mini-chip is-active"
                onClick={() => {
                  updateActiveContent(undoText, false);
                  setUndoText(null);
                }}
              >
                <RotateCcw size={12} /> Hoàn tác
              </button>
            )}
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => {
                navigator.clipboard?.writeText(activePad.content).catch(() => {});
                setCopied(true);
                window.setTimeout(() => setCopied(false), 1400);
              }}
            >
              {copied ? <Check size={12} color="#4bf070" /> : <Copy size={12} />}{' '}
              {copied ? 'Đã copy' : 'Copy'}
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => updateActiveContent('', true)}
              title="Xóa sạch nội dung tab này"
            >
              <Trash2 size={12} /> Xóa trắng
            </button>
          </div>

          <textarea
            className="zen-input ut-scratch-textarea"
            rows={13}
            placeholder="Dán hoặc gõ nháp bất cứ thứ gì vào đây (tự động lưu bền vững, không sợ mất khi F5)..."
            value={activePad.content}
            onChange={(e) => updateActiveContent(e.target.value, false)}
          />

          <div className="ut-scratch-stats">
            <span>
              📝 <strong>{stats.latinWords}</strong> từ Việt/Anh
            </span>
            <span>
              🇨🇳 <strong>{stats.hanziCount}</strong> chữ Hán
            </span>
            <span>
              🔡 <strong>{stats.charsWithSpaces}</strong> ký tự ({stats.charsNoSpaces} không cách)
            </span>
            <span>
              📄 <strong>{stats.lines}</strong> dòng
            </span>
            <span>
              ⏱️ ~<strong>{stats.readMins}</strong> phút đọc
            </span>
          </div>
        </div>
      ) : (
        <div className="ut-card">
          <div className="ut-split-2">
            <div>
              <label className="zen-label">📄 Văn bản Gốc (Trước)</label>
              <textarea
                className="zen-input ut-diff-ta"
                rows={7}
                value={leftText}
                onChange={(e) => setLeftText(e.target.value)}
              />
            </div>
            <div>
              <label className="zen-label">✨ Văn bản Mới (Sau)</label>
              <textarea
                className="zen-input ut-diff-ta"
                rows={7}
                value={rightText}
                onChange={(e) => setRightText(e.target.value)}
              />
            </div>
          </div>

          <div className="ut-diff-summary">
            <strong>Kết quả so sánh từng dòng:</strong>
            <span className="is-add">+ {addedCount} dòng thêm mới</span>
            <span className="is-del">− {removedCount} dòng bị xóa / sửa</span>
          </div>

          <div className="ut-diff-output">
            {diffLines.map((line, idx) => (
              <div key={idx} className={`ut-diff-line is-${line.type.toLowerCase()}`}>
                <span className="ut-diff-gutter">
                  {line.type === 'ADD' ? '+' : line.type === 'DEL' ? '−' : ' '}
                </span>
                <span className="ut-diff-code">{line.text || ' '}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
