import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, BookMarked, Check, Copy, Plus, Trash2, Volume2 } from 'lucide-react';
import { UtilityChineseVocabItem } from '../../types/models';
import {
  analyzeChineseText,
  convertSimplifiedToTraditional,
  convertTraditionalToSimplified,
} from '../../services/chineseQuickEngine';

interface ChineseQuickToolProps {
  vocabNotes: UtilityChineseVocabItem[];
  onChangeVocab: (next: UtilityChineseVocabItem[]) => void;
}

const SAMPLE_CN =
  '千里之行，始于足下。每天坚持学习中文三十分钟，积累词汇和语法，进步一定会非常明显！不要害怕犯错，多听多说才能真正掌握一门语言。';

export const ChineseQuickTool: React.FC<ChineseQuickToolProps> = ({
  vocabNotes,
  onChangeVocab,
}) => {
  const [inputText, setInputText] = useState(SAMPLE_CN);
  const [convertedOutput, setConvertedOutput] = useState('');
  const [convertMeta, setConvertMeta] = useState('');
  const [speechRate, setSpeechRate] = useState(0.85);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Quick vocab add form
  const [newHanzi, setNewHanzi] = useState('');
  const [newPinyin, setNewPinyin] = useState('');
  const [newMeaning, setNewMeaning] = useState('');

  const analysis = useMemo(() => analyzeChineseText(inputText), [inputText]);

  const speakZh = (text: string) => {
    if (!('speechSynthesis' in window) || !text.trim()) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'zh-CN';
    utter.rate = speechRate;
    window.speechSynthesis.speak(utter);
  };

  const handleCopy = (key: string, val: string) => {
    navigator.clipboard?.writeText(val).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1300);
  };

  const handleToTrad = () => {
    const res = convertSimplifiedToTraditional(inputText);
    setConvertedOutput(res.result);
    setConvertMeta(`Giản thể → Phồn thể (đã đổi ${res.changedCount} chữ Hán)`);
  };

  const handleToSimp = () => {
    const res = convertTraditionalToSimplified(inputText);
    setConvertedOutput(res.result);
    setConvertMeta(`Phồn thể → Giản thể (đã đổi ${res.changedCount} chữ Hán)`);
  };

  const addVocabItem = (hanzi: string, pinyin = '', meaning = '') => {
    const clean = hanzi.trim();
    if (!clean) return;
    if (vocabNotes.some((v) => v.hanzi === clean)) return;
    const created: UtilityChineseVocabItem = {
      id: `cnv-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      hanzi: clean,
      pinyin: pinyin.trim() || undefined,
      meaning: meaning.trim() || undefined,
      createdAt: Date.now(),
    };
    onChangeVocab([created, ...vocabNotes]);
  };

  const handleAddVocabForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHanzi.trim()) return;
    addVocabItem(newHanzi, newPinyin, newMeaning);
    setNewHanzi('');
    setNewPinyin('');
    setNewMeaning('');
  };

  const copyAnkiTsv = () => {
    const tsv = vocabNotes
      .map((v) => `${v.hanzi}\t${v.pinyin || ''}\t${v.meaning || ''}`)
      .join('\n');
    handleCopy('anki', tsv);
  };

  return (
    <div className="ut-panel-root">
      <div className="ut-split-2">
        {/* Left: Input + Convert + Stats */}
        <div className="ut-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h4 className="ut-section-title" style={{ margin: 0 }}>
              🇨🇳 Dán Đoạn Văn Bản Tiếng Trung
            </h4>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <select
                className="zen-input"
                style={{ width: 'auto', padding: '4px 8px', fontSize: 12 }}
                value={speechRate}
                onChange={(e) => setSpeechRate(Number(e.target.value))}
                title="Tốc độ đọc phát âm tiếng Trung"
              >
                <option value={0.65}>🐢 0.65x</option>
                <option value={0.85}>🔊 0.85x</option>
                <option value={1}>⚡ 1.0x</option>
              </select>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => speakZh(inputText)}
                title="Đọc toàn bộ đoạn văn bằng giọng phổ thông zh-CN"
              >
                <Volume2 size={14} /> Đọc
              </button>
            </div>
          </div>

          <textarea
            className="zen-input ut-cn-textarea"
            rows={6}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Dán đoạn chữ Hán (Giản thể hoặc Phồn thể) vào đây..."
          />

          <div className="ut-cn-actions">
            <button type="button" className="zen-btn zen-btn-seal" onClick={handleToTrad}>
              <ArrowLeftRight size={14} /> Giản thể → Phồn thể
            </button>
            <button type="button" className="zen-btn zen-btn-outline" onClick={handleToSimp}>
              <ArrowLeftRight size={14} /> Phồn thể → Giản thể
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => {
                setInputText('');
                setConvertedOutput('');
              }}
            >
              Xóa trắng
            </button>
          </div>

          {/* Live Hanzi Metrics */}
          <div className="ut-kpi-grid" style={{ marginTop: 14 }}>
            <div className="ut-kpi-box is-green">
              <span>Tổng chữ Hán thực tế</span>
              <strong>{analysis.totalHanzi} chữ</strong>
            </div>
            <div className="ut-kpi-box is-highlight">
              <span>Chữ Hán không trùng</span>
              <strong>{analysis.uniqueHanzi} chữ</strong>
            </div>
            <div className="ut-kpi-box">
              <span>Số câu đã tách</span>
              <strong>{analysis.sentences.length} câu</strong>
            </div>
            <div className="ut-kpi-box">
              <span>Thời gian đọc</span>
              <strong>~{analysis.estimatedReadSecs} giây</strong>
            </div>
          </div>

          {convertedOutput && (
            <div className="ut-cn-converted-box" style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <span style={{ fontSize: 12, color: '#4bf070', fontWeight: 700 }}>✨ {convertMeta}</span>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="ut-mini-chip"
                    onClick={() => handleCopy('conv', convertedOutput)}
                  >
                    {copiedKey === 'conv' ? <Check size={12} color="#4bf070" /> : <Copy size={12} />} Copy
                  </button>
                  <button
                    type="button"
                    className="ut-mini-chip"
                    onClick={() => {
                      setInputText(convertedOutput);
                      setConvertedOutput('');
                    }}
                  >
                    Đưa lên ô nhập
                  </button>
                </div>
              </div>
              <div className="ut-cn-output-text">{convertedOutput}</div>
            </div>
          )}
        </div>

        {/* Right: Sentence Splitter + Hanzi Frequency Click-to-Save */}
        <div className="ut-col-stack">
          <div className="ut-card">
            <h4 className="ut-section-title">✂️ Tách Câu Luyện Nghe / Shadowing ({analysis.sentences.length})</h4>
            <div className="ut-cn-sentences">
              {analysis.sentences.length === 0 ? (
                <p className="ut-muted-hint">Chưa phát hiện câu chữ Hán nào.</p>
              ) : (
                analysis.sentences.map((s, idx) => (
                  <div key={idx} className="ut-cn-sentence-row">
                    <span className="ut-cn-s-num">{idx + 1}</span>
                    <span className="ut-cn-s-text">{s}</span>
                    <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                      <button
                        type="button"
                        className="ut-icon-tiny"
                        onClick={() => speakZh(s)}
                        title="Đọc câu này"
                      >
                        <Volume2 size={13} />
                      </button>
                      <button
                        type="button"
                        className="ut-icon-tiny"
                        onClick={() => handleCopy(`s-${idx}`, s)}
                        title="Copy câu này"
                      >
                        {copiedKey === `s-${idx}` ? <Check size={13} color="#4bf070" /> : <Copy size={13} />}
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">
              🔎 Tần Suất Chữ Hán (Bấm chữ chưa biết để lưu ngay vào Sổ Từ Vựng!)
            </h4>
            <div className="ut-hanzi-chips">
              {analysis.frequencies.slice(0, 60).map((f) => {
                const saved = vocabNotes.some((v) => v.hanzi === f.char);
                return (
                  <button
                    key={f.char}
                    type="button"
                    className={`ut-hanzi-chip ${saved ? 'is-saved' : ''}`}
                    onClick={() => {
                      if (!saved) addVocabItem(f.char);
                      else speakZh(f.char);
                    }}
                    title={saved ? 'Đã lưu — Bấm để nghe phát âm' : 'Bấm để lưu vào sổ từ chưa biết'}
                  >
                    <strong>{f.char}</strong>
                    <span>×{f.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Unknown Vocab Notebook (Persisted + Export TSV to Anki) */}
      <div className="ut-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h4 className="ut-section-title" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 7 }}>
            <BookMarked size={16} color="#f0c878" /> Sổ Ghi Nhanh Từ Vựng Chưa Biết ({vocabNotes.length})
          </h4>
          {vocabNotes.length > 0 && (
            <button type="button" className="zen-btn zen-btn-outline" onClick={copyAnkiTsv}>
              {copiedKey === 'anki' ? <Check size={14} color="#4bf070" /> : <Copy size={14} />}{' '}
              {copiedKey === 'anki' ? 'Đã copy TSV cho Anki/Quizlet!' : 'Copy bảng Anki / Excel (TSV)'}
            </button>
          )}
        </div>

        <form className="ut-grid-4" onSubmit={handleAddVocabForm} style={{ marginBottom: 12 }}>
          <input
            type="text"
            className="zen-input"
            placeholder="Từ mới (VD: 坚持)"
            value={newHanzi}
            onChange={(e) => setNewHanzi(e.target.value)}
          />
          <input
            type="text"
            className="zen-input"
            placeholder="Pinyin (VD: jiānchí)"
            value={newPinyin}
            onChange={(e) => setNewPinyin(e.target.value)}
          />
          <input
            type="text"
            className="zen-input"
            placeholder="Nghĩa tiếng Việt (VD: Kiên trì)"
            value={newMeaning}
            onChange={(e) => setNewMeaning(e.target.value)}
          />
          <button type="submit" className="zen-btn zen-btn-seal">
            <Plus size={15} /> Thêm từ mới
          </button>
        </form>

        {vocabNotes.length > 0 && (
          <div className="ut-vocab-grid">
            {vocabNotes.map((v) => (
              <div key={v.id} className="ut-vocab-card">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
                  <strong style={{ fontSize: 20, color: '#fff' }}>{v.hanzi}</strong>
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button type="button" className="ut-icon-tiny" onClick={() => speakZh(v.hanzi)}>
                      <Volume2 size={13} />
                    </button>
                    <button
                      type="button"
                      className="ut-icon-tiny"
                      onClick={() => onChangeVocab(vocabNotes.filter((x) => x.id !== v.id))}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  className="ut-vocab-inline-input"
                  placeholder="Ghi Pinyin..."
                  value={v.pinyin || ''}
                  onChange={(e) =>
                    onChangeVocab(
                      vocabNotes.map((x) => (x.id === v.id ? { ...x, pinyin: e.target.value } : x))
                    )
                  }
                />
                <input
                  type="text"
                  className="ut-vocab-inline-input"
                  placeholder="Ghi nghĩa tiếng Việt..."
                  value={v.meaning || ''}
                  onChange={(e) =>
                    onChangeVocab(
                      vocabNotes.map((x) => (x.id === v.id ? { ...x, meaning: e.target.value } : x))
                    )
                  }
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
