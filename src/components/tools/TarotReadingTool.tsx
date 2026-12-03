import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  BookmarkCheck,
  BookmarkPlus,
  Check,
  Copy,
  Eye,
  History,
  RotateCcw,
  Search,
  Shuffle,
  Sparkles,
  Trash2,
  Volume2,
  VolumeX,
  Wand2,
  Zap,
} from 'lucide-react';
import {
  TarotSpreadId,
  TarotTopicFocus,
  UtilityTarotDrawnCard,
  UtilityTarotReading,
} from '../../types/models';
import {
  ELEMENT_META,
  SUIT_META,
  TAROT_CARD_MAP,
  TAROT_DECK_78,
  TAROT_SPREADS,
  TOPIC_META,
  TarotCardData,
  TarotSuit,
  formatReadingForClipboard,
  getSpreadById,
  shuffleTarotDeck,
  synthesizeTarotReading,
} from '../../services/tarotEngine';
import { TarotCardBackArt, TarotCardFrontArt } from './TarotCardArt';
import { soundEngine } from '../../utils/soundEngine';

interface TarotReadingToolProps {
  readings: UtilityTarotReading[];
  onChangeReadings: (next: UtilityTarotReading[]) => void;
  onShowMessage?: (title: string, desc: string, tone?: 'info' | 'seal' | 'danger') => void;
}

type TarotSubTab = 'READING' | 'HISTORY' | 'LIBRARY';
type ReadingStage = 'SETUP' | 'SHUFFLING' | 'PICKING' | 'REVEAL';

interface DeckCandidate {
  slotKey: string;
  card: TarotCardData;
  reversed: boolean;
}

function formatDateTimeVi(ts: number): string {
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yy = d.getFullYear();
  return `${hh}:${mm} • ${dd}/${mo}/${yy}`;
}

export const TarotReadingTool: React.FC<TarotReadingToolProps> = ({
  readings,
  onChangeReadings,
  onShowMessage,
}) => {
  const [subTab, setSubTab] = useState<TarotSubTab>('READING');

  // Setup configuration
  const [spreadId, setSpreadId] = useState<TarotSpreadId>('THREE_TIME');
  const [topic, setTopic] = useState<TarotTopicFocus>('GENERAL');
  const [question, setQuestion] = useState('');
  const [allowReversed, setAllowReversed] = useState(true);
  const [majorOnly, setMajorOnly] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Active Reading Session State
  const [stage, setStage] = useState<ReadingStage>('SETUP');
  const [fanDeck, setFanDeck] = useState<DeckCandidate[]>([]);
  const [pickedSlots, setPickedSlots] = useState<string[]>([]);
  const [drawnCards, setDrawnCards] = useState<UtilityTarotDrawnCard[]>([]);
  const [revealedFlags, setRevealedFlags] = useState<boolean[]>([]);
  const [focusedIdx, setFocusedIdx] = useState<number>(0);
  const [savedCurrentId, setSavedCurrentId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // History State
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(null);

  // Library State
  const [libSuit, setLibSuit] = useState<TarotSuit | 'ALL'>('ALL');
  const [libQuery, setLibQuery] = useState('');
  const [libSelectedCard, setLibSelectedCard] = useState<TarotCardData>(TAROT_DECK_78[0]);
  const [libPreviewRev, setLibPreviewRev] = useState(false);

  const shuffleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    };
  }, []);

  const spread = useMemo(() => getSpreadById(spreadId), [spreadId]);

  const allRevealed = useMemo(
    () => drawnCards.length > 0 && revealedFlags.length === drawnCards.length && revealedFlags.every(Boolean),
    [drawnCards.length, revealedFlags]
  );

  const synthesis = useMemo(
    () => synthesizeTarotReading(drawnCards, spreadId, topic),
    [drawnCards, spreadId, topic]
  );

  const playTap = () => {
    if (soundEnabled) soundEngine.playWoodenFish(0.32);
  };

  const playChime = () => {
    if (soundEnabled) soundEngine.playTempleBell(0.32);
  };

  const prepareShuffledFan = (): DeckCandidate[] => {
    const shuffled = shuffleTarotDeck({
      majorOnly,
      allowReversed,
      reversedProbability: 0.28,
    });
    // Present 22 accessible fan cards sliced from the freshly shuffled 78-card (or 22-card) deck
    const fanSize = Math.min(22, shuffled.length);
    return shuffled.slice(0, fanSize).map((item, idx) => ({
      slotKey: `fan-${idx}-${item.card.id}`,
      card: item.card,
      reversed: item.reversed,
    }));
  };

  const handleStartShuffle = () => {
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    playTap();
    const nextFan = prepareShuffledFan();
    setFanDeck(nextFan);
    setPickedSlots([]);
    setDrawnCards([]);
    setRevealedFlags([]);
    setFocusedIdx(0);
    setSavedCurrentId(null);
    setStage('SHUFFLING');

    shuffleTimerRef.current = window.setTimeout(() => {
      setStage('PICKING');
      playTap();
    }, 760);
  };

  const handleQuickAutoDraw = () => {
    if (shuffleTimerRef.current) window.clearTimeout(shuffleTimerRef.current);
    const shuffled = shuffleTarotDeck({
      majorOnly,
      allowReversed,
      reversedProbability: 0.28,
    });
    const picked = shuffled.slice(0, spread.cardCount).map((entry, idx) => ({
      cardId: entry.card.id,
      positionLabel: spread.positions[idx]?.label || `Lá ${idx + 1}`,
      reversed: entry.reversed,
    }));
    setDrawnCards(picked);
    setRevealedFlags(picked.map(() => false));
    setFocusedIdx(0);
    setSavedCurrentId(null);
    setStage('REVEAL');
    playChime();
  };

  const handlePickFanCard = (candidate: DeckCandidate) => {
    if (stage !== 'PICKING') return;
    if (pickedSlots.includes(candidate.slotKey)) return;
    if (drawnCards.length >= spread.cardCount) return;

    playTap();
    const nextPosIdx = drawnCards.length;
    const nextDrawn: UtilityTarotDrawnCard[] = [
      ...drawnCards,
      {
        cardId: candidate.card.id,
        positionLabel: spread.positions[nextPosIdx]?.label || `Lá ${nextPosIdx + 1}`,
        reversed: candidate.reversed,
      },
    ];
    const nextSlots = [...pickedSlots, candidate.slotKey];
    setPickedSlots(nextSlots);
    setDrawnCards(nextDrawn);

    if (nextDrawn.length >= spread.cardCount) {
      setRevealedFlags(nextDrawn.map(() => false));
      setFocusedIdx(0);
      window.setTimeout(() => {
        setStage('REVEAL');
        playChime();
      }, 280);
    }
  };

  const handleAutoPickRemaining = () => {
    if (stage !== 'PICKING') return;
    const remaining = fanDeck.filter((c) => !pickedSlots.includes(c.slotKey));
    const needed = spread.cardCount - drawnCards.length;
    const pickedExtra = remaining.slice(0, needed);
    const nextDrawn: UtilityTarotDrawnCard[] = [...drawnCards];
    pickedExtra.forEach((cand) => {
      const idx = nextDrawn.length;
      nextDrawn.push({
        cardId: cand.card.id,
        positionLabel: spread.positions[idx]?.label || `Lá ${idx + 1}`,
        reversed: cand.reversed,
      });
    });
    setDrawnCards(nextDrawn);
    setPickedSlots([...pickedSlots, ...pickedExtra.map((c) => c.slotKey)]);
    setRevealedFlags(nextDrawn.map(() => false));
    setFocusedIdx(0);
    setStage('REVEAL');
    playChime();
  };

  const handleFlipCard = (idx: number) => {
    if (!revealedFlags[idx]) {
      const next = revealedFlags.slice();
      next[idx] = true;
      setRevealedFlags(next);
      setFocusedIdx(idx);
      if (next.every(Boolean)) {
        playChime();
      } else {
        playTap();
      }
    } else {
      setFocusedIdx(idx);
    }
  };

  const handleRevealAll = () => {
    if (allRevealed) return;
    setRevealedFlags(drawnCards.map(() => true));
    playChime();
  };

  const handleSaveReading = () => {
    if (drawnCards.length === 0 || savedCurrentId) return;
    const id = `tarot-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const record: UtilityTarotReading = {
      id,
      timestamp: Date.now(),
      spreadId,
      spreadTitle: spread.title,
      topic,
      question: question.trim() || `${spread.title} (${TOPIC_META[topic].label})`,
      cards: drawnCards,
      summary: `${synthesis.headline} — ${synthesis.narrative}`,
      personalNote: '',
    };
    onChangeReadings([record, ...readings].slice(0, 120));
    setSavedCurrentId(id);
    onShowMessage?.(
      '🔮 ĐÃ LƯU NHẬT KÝ TRẢI BÀI!',
      `Đã lưu trải bài "${spread.title}" vào bộ nhớ bền vững để bạn chiêm nghiệm & đối chiếu sau này.`,
      'seal'
    );
  };

  const handleCopyCurrent = () => {
    const text = formatReadingForClipboard(spread.title, question, drawnCards, synthesis);
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId('CURRENT');
    window.setTimeout(() => setCopiedId(null), 1600);
  };

  const handleResetReading = () => {
    setStage('SETUP');
    setDrawnCards([]);
    setRevealedFlags([]);
    setPickedSlots([]);
    setSavedCurrentId(null);
  };

  const handleSelectSpread = (nextId: TarotSpreadId) => {
    setSpreadId(nextId);
    const meta = getSpreadById(nextId);
    if (meta.defaultTopic) {
      setTopic(meta.defaultTopic);
    }
  };

  const handleUpdateHistoryNote = (id: string, personalNote: string) => {
    onChangeReadings(readings.map((r) => (r.id === id ? { ...r, personalNote } : r)));
  };

  const handleDeleteHistory = (id: string) => {
    onChangeReadings(readings.filter((r) => r.id !== id));
    if (expandedHistoryId === id) setExpandedHistoryId(null);
  };

  const filteredLibrary = useMemo(() => {
    const q = libQuery.trim().toLowerCase();
    return TAROT_DECK_78.filter((c) => {
      if (libSuit !== 'ALL' && c.suit !== libSuit) return false;
      if (!q) return true;
      return (
        c.nameEn.toLowerCase().includes(q) ||
        c.nameVi.toLowerCase().includes(q) ||
        c.keywordsUp.some((k) => k.toLowerCase().includes(q)) ||
        c.keywordsRev.some((k) => k.toLowerCase().includes(q)) ||
        c.astrology.toLowerCase().includes(q)
      );
    });
  }, [libSuit, libQuery]);

  const focusedDrawn = drawnCards[focusedIdx];
  const focusedCard = focusedDrawn ? TAROT_CARD_MAP[focusedDrawn.cardId] : null;
  const focusedIsRevealed = Boolean(revealedFlags[focusedIdx]);

  const elementDistribution = useMemo(() => {
    const counts = { FIRE: 0, WATER: 0, AIR: 0, EARTH: 0 };
    drawnCards.forEach((d) => {
      const c = TAROT_CARD_MAP[d.cardId];
      if (c) counts[c.element]++;
    });
    return counts;
  }, [drawnCards]);

  return (
    <div className="ut-panel-root tarot-root">
      {/* Sub-navigation bar */}
      <div className="tarot-top-bar">
        <div className="ut-subtabs">
          <button
            type="button"
            className={`ut-subtab-btn ${subTab === 'READING' ? 'is-active' : ''}`}
            onClick={() => setSubTab('READING')}
          >
            <Sparkles size={15} /> Trải Bài &amp; Bốc Bài
          </button>
          <button
            type="button"
            className={`ut-subtab-btn ${subTab === 'HISTORY' ? 'is-active' : ''}`}
            onClick={() => setSubTab('HISTORY')}
          >
            <History size={15} /> Nhật Ký Trải Bài ({readings.length})
          </button>
          <button
            type="button"
            className={`ut-subtab-btn ${subTab === 'LIBRARY' ? 'is-active' : ''}`}
            onClick={() => setSubTab('LIBRARY')}
          >
            <BookOpen size={15} /> Thư Viện 78 Lá Bài
          </button>
        </div>

        <button
          type="button"
          className={`ut-mini-chip ${soundEnabled ? 'is-active' : ''}`}
          onClick={() => setSoundEnabled((v) => !v)}
          title="Bật / Tắt âm thanh xào và lật bài"
        >
          {soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
          <span>{soundEnabled ? 'Âm thanh: Bật' : 'Âm thanh: Tắt'}</span>
        </button>
      </div>

      {/* =====================================================================
          TAB 1: INTERACTIVE TAROT READING ALTAR
          ===================================================================== */}
      {subTab === 'READING' && (
        <div className="ut-col-stack">
          {/* STAGE 1: SETUP */}
          {stage === 'SETUP' && (
            <>
              <div className="ut-card tarot-altar-hero">
                <div className="tarot-hero-head">
                  <div>
                    <span className="tarot-hero-kicker">
                      ✦ RIDER-WAITE 78 LÁ ĐẦY ĐỦ • 100% OFFLINE • TRỰC GIÁC &amp; CHIÊM NGHIỆM
                    </span>
                    <h3 className="tarot-hero-title">🔮 Bàn Trải Bài Tarot Huyền Học</h3>
                    <p className="ut-muted-hint" style={{ margin: '4px 0 0' }}>
                      Hít thở chậm, tập trung vào điều bạn đang băn khoăn rồi chọn kiểu trải bài phù hợp.
                    </p>
                  </div>
                </div>

                {/* 6 Spread Cards */}
                <div className="tarot-spread-grid">
                  {TAROT_SPREADS.map((sp) => {
                    const active = sp.id === spreadId;
                    return (
                      <button
                        key={sp.id}
                        type="button"
                        className={`tarot-spread-card ${active ? 'is-active' : ''}`}
                        onClick={() => handleSelectSpread(sp.id)}
                      >
                        <div className="tarot-spread-top">
                          <span className="tarot-spread-icon">{sp.icon}</span>
                          <span className="tarot-spread-count">{sp.cardCount} lá</span>
                        </div>
                        <strong>{sp.title}</strong>
                        <span>{sp.subtitle}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="ut-split-2">
                {/* Left: Question & Topic */}
                <div className="ut-card">
                  <h4 className="ut-section-title">1. Đặt Câu Hỏi &amp; Chủ Đề Trọng Tâm</h4>

                  <div className="ut-chip-bar" style={{ marginBottom: 12 }}>
                    {(Object.keys(TOPIC_META) as TarotTopicFocus[]).map((tKey) => {
                      const tm = TOPIC_META[tKey];
                      return (
                        <button
                          key={tKey}
                          type="button"
                          className={`ut-cat-chip ${topic === tKey ? 'is-active' : ''}`}
                          onClick={() => setTopic(tKey)}
                        >
                          {tm.icon} {tm.label}
                        </button>
                      );
                    })}
                  </div>

                  <label className="zen-label">
                    Câu hỏi hoặc ý niệm bạn muốn gửi vào trải bài (tùy chọn):
                  </label>
                  <textarea
                    className="zen-input"
                    rows={3}
                    placeholder="VD: Năng lượng nổi bật trong tuần này của tôi là gì? Tôi nên tập trung vào đâu để tạo bước ngoặt?"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                  />

                  <div style={{ marginTop: 10 }}>
                    <span className="ut-field-label" style={{ display: 'block', marginBottom: 6 }}>
                      ✨ Gợi ý câu hỏi 1 chạm:
                    </span>
                    <div className="tarot-sample-qs">
                      {TOPIC_META[topic].sampleQuestions.map((sq, i) => (
                        <button
                          key={i}
                          type="button"
                          className="tarot-sample-q-btn"
                          onClick={() => setQuestion(sq)}
                        >
                          “{sq}”
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right: Spread Preview & Deck Options */}
                <div className="ut-card tarot-setup-right">
                  <h4 className="ut-section-title">
                    2. Cấu Trúc Trải Bài: {spread.icon} {spread.title}
                  </h4>

                  <div className="tarot-pos-preview-list">
                    {spread.positions.map((pos) => (
                      <div key={pos.index} className="tarot-pos-preview-row">
                        <span className="tarot-pos-num">{pos.index + 1}</span>
                        <div>
                          <strong>{pos.label}</strong>
                          <span>{pos.hint}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="tarot-options-box">
                    <label className="ut-check-row">
                      <input
                        type="checkbox"
                        checked={allowReversed}
                        onChange={(e) => setAllowReversed(e.target.checked)}
                      />
                      <span>
                        Cho phép <strong>Lá Ngược (Reversed ↻)</strong> — luận giải sâu hơn về nút thắt nội tâm
                      </span>
                    </label>

                    <label className="ut-check-row">
                      <input
                        type="checkbox"
                        checked={majorOnly}
                        onChange={(e) => setMajorOnly(e.target.checked)}
                      />
                      <span>
                        Chỉ rút trong <strong>22 Lá Ẩn Chính</strong> (tắt = đủ cả bộ <strong>78 lá</strong> chuẩn)
                      </span>
                    </label>
                  </div>

                  <div className="tarot-start-actions">
                    <button
                      type="button"
                      className="tarot-primary-btn"
                      onClick={handleStartShuffle}
                    >
                      <Shuffle size={17} />
                      <span>Tĩnh Tâm, Xào Bài &amp; Tự Tay Rút ({majorOnly ? '22' : '78'} lá)</span>
                    </button>

                    <button
                      type="button"
                      className="zen-btn"
                      onClick={handleQuickAutoDraw}
                      title="Xào ngẫu nhiên và đặt ngay lá bài lên bàn"
                    >
                      <Zap size={15} /> Rút nhanh ngay
                    </button>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* STAGE 2A: SHUFFLING ANIMATION */}
          {stage === 'SHUFFLING' && (
            <div className="ut-card tarot-shuffle-stage">
              <div className="tarot-shuffle-deck">
                {[0, 1, 2, 3, 4].map((i) => (
                  <div key={i} className={`tarot-shuffle-card is-idx-${i}`}>
                    <TarotCardBackArt />
                  </div>
                ))}
              </div>
              <h3 className="tarot-shuffle-title">
                ✨ Đang xào bộ bài {majorOnly ? '22 lá Ẩn Chính' : '78 lá Rider-Waite'}...
              </h3>
              <p className="ut-muted-hint">
                Hãy hít một hơi thật sâu và nghĩ rõ về câu hỏi trong tâm trí bạn.
              </p>
            </div>
          )}

          {/* STAGE 2B: INTERACTIVE FAN DECK PICKER */}
          {stage === 'PICKING' && (
            <div className="ut-card tarot-picking-stage">
              <div className="tarot-picking-header">
                <div>
                  <span className="tarot-hero-kicker">
                    {spread.icon} {spread.title.toUpperCase()}
                  </span>
                  <h3 className="tarot-hero-title" style={{ marginTop: 4 }}>
                    Chạm chọn lá {Math.min(drawnCards.length + 1, spread.cardCount)} / {spread.cardCount}:{' '}
                    <span style={{ color: '#f3cf7a' }}>
                      {spread.positions[drawnCards.length]?.label || ''}
                    </span>
                  </h3>
                  {question.trim() && (
                    <p className="tarot-q-echo">❓ “{question.trim()}”</p>
                  )}
                </div>

                <div className="tarot-picking-controls">
                  <button type="button" className="ut-mini-chip" onClick={handleStartShuffle}>
                    <Shuffle size={13} /> Xào lại
                  </button>
                  <button
                    type="button"
                    className="ut-mini-chip is-active"
                    onClick={handleAutoPickRemaining}
                  >
                    <Wand2 size={13} /> Rút tự động phần còn lại
                  </button>
                  <button type="button" className="ut-mini-chip" onClick={handleResetReading}>
                    <RotateCcw size={13} /> Đổi trải bài
                  </button>
                </div>
              </div>

              {/* Curved Interactive Fan of Face-Down Tarot Cards */}
              <div className="tarot-fan-wrap" role="group" aria-label="Quạt bài Tarot úp">
                {fanDeck.map((cand, idx) => {
                  const isPicked = pickedSlots.includes(cand.slotKey);
                  const mid = (fanDeck.length - 1) / 2;
                  const offset = idx - mid;
                  const angle = offset * 2.5;
                  const liftY = Math.abs(offset) * Math.abs(offset) * 0.42;

                  return (
                    <button
                      key={cand.slotKey}
                      type="button"
                      disabled={isPicked}
                      className={`tarot-fan-card ${isPicked ? 'is-picked' : ''}`}
                      style={
                        {
                          '--fan-rot': `${angle}deg`,
                          '--fan-y': `${liftY}px`,
                          zIndex: idx + 1,
                        } as React.CSSProperties
                      }
                      onClick={() => handlePickFanCard(cand)}
                      title={`Chọn lá bài #${idx + 1} theo trực giác của bạn`}
                    >
                      <TarotCardBackArt />
                    </button>
                  );
                })}
              </div>

              {/* Slot Progress Bar */}
              <div className="tarot-pick-slots">
                {spread.positions.map((pos, idx) => {
                  const filled = idx < drawnCards.length;
                  const isCurrent = idx === drawnCards.length;
                  return (
                    <div
                      key={pos.index}
                      className={`tarot-pick-slot ${filled ? 'is-filled' : ''} ${
                        isCurrent ? 'is-current' : ''
                      }`}
                    >
                      <span className="tarot-pick-slot-idx">
                        {filled ? '✦ Đã rút' : `Vị trí ${idx + 1}`}
                      </span>
                      <strong>{pos.label}</strong>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAGE 3: 3D CARD SPREAD TABLE & FULL INTERPRETATION */}
          {stage === 'REVEAL' && (
            <>
              <div className="ut-card tarot-table-card">
                <div className="tarot-table-head">
                  <div>
                    <span className="tarot-hero-kicker">
                      {spread.icon} {spread.title.toUpperCase()} • {TOPIC_META[topic].icon}{' '}
                      {TOPIC_META[topic].label}
                    </span>
                    {question.trim() && (
                      <h3 className="tarot-q-banner">“{question.trim()}”</h3>
                    )}
                    {!allRevealed && (
                      <p className="ut-muted-hint" style={{ margin: '4px 0 0' }}>
                        👇 Bấm vào từng lá bài bên dưới để lật 3D và đọc thông điệp của bạn.
                      </p>
                    )}
                  </div>

                  <div className="tarot-table-actions">
                    {!allRevealed && (
                      <button
                        type="button"
                        className="tarot-primary-btn is-sm"
                        onClick={handleRevealAll}
                      >
                        <Eye size={14} /> Lật tất cả
                      </button>
                    )}
                    {allRevealed && (
                      <>
                        <button
                          type="button"
                          className={`zen-btn ${savedCurrentId ? '' : 'zen-btn-seal'}`}
                          onClick={handleSaveReading}
                          disabled={Boolean(savedCurrentId)}
                        >
                          {savedCurrentId ? (
                            <>
                              <BookmarkCheck size={14} /> Đã lưu Nhật ký
                            </>
                          ) : (
                            <>
                              <BookmarkPlus size={14} /> Lưu vào Nhật ký
                            </>
                          )}
                        </button>
                        <button type="button" className="zen-btn" onClick={handleCopyCurrent}>
                          {copiedId === 'CURRENT' ? <Check size={14} /> : <Copy size={14} />}
                          {copiedId === 'CURRENT' ? 'Đã copy' : 'Copy luận giải'}
                        </button>
                      </>
                    )}
                    <button type="button" className="zen-btn" onClick={handleResetReading}>
                      <RotateCcw size={14} /> Trải bài mới
                    </button>
                  </div>
                </div>

                {/* Spread Cards Layout (1, 3, or 5-Card Cross) */}
                <div
                  className={`tarot-spread-stage is-count-${drawnCards.length} ${
                    spreadId === 'CROSS_FIVE' ? 'is-cross' : ''
                  }`}
                >
                  {drawnCards.map((item, idx) => {
                    const card = TAROT_CARD_MAP[item.cardId];
                    if (!card) return null;
                    const isFlipped = Boolean(revealedFlags[idx]);
                    const isSelected = isFlipped && focusedIdx === idx;
                    return (
                      <div
                        key={`${item.cardId}-${idx}`}
                        className={`tarot-slot-wrap is-pos-${idx + 1} ${
                          isSelected ? 'is-focused' : ''
                        }`}
                      >
                        <div className="tarot-slot-label">
                          <span>{item.positionLabel}</span>
                        </div>

                        <button
                          type="button"
                          className={`tarot-flip-card ${isFlipped ? 'is-flipped' : ''} ${
                            isSelected ? 'is-selected' : ''
                          }`}
                          onClick={() => handleFlipCard(idx)}
                          aria-label={
                            isFlipped
                              ? `${item.positionLabel}: ${card.nameEn} (${item.reversed ? 'Ngược' : 'Xuôi'})`
                              : `Lật lá ${item.positionLabel}`
                          }
                        >
                          <div className="tarot-flip-inner">
                            <div className="tarot-flip-face is-back">
                              <TarotCardBackArt />
                              <span className="tarot-tap-hint">Chạm để lật</span>
                            </div>
                            <div className="tarot-flip-face is-front">
                              <TarotCardFrontArt card={card} reversed={item.reversed} />
                            </div>
                          </div>
                        </button>

                        {isFlipped && (
                          <div className="tarot-slot-caption">
                            <strong>{card.nameEn}</strong>
                            <span className={item.reversed ? 'is-rev' : 'is-up'}>
                              {item.reversed ? '↻ Lá Ngược' : '✦ Lá Xuôi'}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* YES / NO ORACLE VERDICT BANNER */}
              {allRevealed && synthesis.yesNoSummary && (
                <div
                  className="ut-card tarot-yesno-banner"
                  style={{ borderColor: `${synthesis.yesNoSummary.color}66` }}
                >
                  <div className="tarot-yesno-left">
                    <span className="tarot-hero-kicker">⚖️ PHÁN QUYẾT YES / NO ORACLE</span>
                    <h3 style={{ color: synthesis.yesNoSummary.color, margin: '4px 0 6px', fontSize: 22 }}>
                      {synthesis.yesNoSummary.label}
                    </h3>
                    <p style={{ margin: 0, color: '#dce6e1', fontSize: 14, lineHeight: 1.6 }}>
                      {synthesis.yesNoSummary.explanation}
                    </p>
                  </div>
                  <div className="tarot-yesno-meter">
                    <strong style={{ color: synthesis.yesNoSummary.color }}>
                      {synthesis.yesNoSummary.confidencePct}%
                    </strong>
                    <span>Độ rõ năng lượng</span>
                  </div>
                </div>
              )}

              {/* DETAILED READING FOR FOCUSED CARD */}
              {focusedCard && focusedDrawn && focusedIsRevealed && (
                <div className="ut-card tarot-detail-card">
                  {drawnCards.length > 1 && (
                    <div className="tarot-detail-tabs">
                      {drawnCards.map((d, idx) => {
                        const c = TAROT_CARD_MAP[d.cardId];
                        const revd = revealedFlags[idx];
                        return (
                          <button
                            key={idx}
                            type="button"
                            className={`ut-mini-chip ${focusedIdx === idx ? 'is-active' : ''}`}
                            onClick={() => handleFlipCard(idx)}
                          >
                            {idx + 1}. {d.positionLabel}
                            {revd && c ? ` — ${c.nameEn}` : ' (Chưa lật)'}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="tarot-detail-layout">
                    <div className="tarot-detail-art-col">
                      <div className="tarot-detail-art-frame">
                        <TarotCardFrontArt card={focusedCard} reversed={focusedDrawn.reversed} />
                      </div>
                      <div className="tarot-detail-meta-pills">
                        <span className="tarot-meta-pill">
                          {SUIT_META[focusedCard.suit].icon} {SUIT_META[focusedCard.suit].shortLabel}
                        </span>
                        <span
                          className="tarot-meta-pill"
                          style={{ color: ELEMENT_META[focusedCard.element].color }}
                        >
                          {ELEMENT_META[focusedCard.element].icon} Nguyên tố{' '}
                          {ELEMENT_META[focusedCard.element].label}
                        </span>
                        <span className="tarot-meta-pill">🪐 {focusedCard.astrology}</span>
                      </div>
                    </div>

                    <div className="tarot-detail-text-col">
                      <div className="tarot-detail-title-row">
                        <div>
                          <span className="tarot-pos-badge">
                            Vị trí: {focusedDrawn.positionLabel}
                          </span>
                          <h3 className="tarot-card-heading">
                            {focusedCard.roman}. {focusedCard.nameEn}
                          </h3>
                          <div className="tarot-card-vi-sub">{focusedCard.nameVi}</div>
                        </div>
                        <span
                          className={`tarot-orient-badge ${
                            focusedDrawn.reversed ? 'is-rev' : 'is-up'
                          }`}
                        >
                          {focusedDrawn.reversed ? '↻ Lá Ngược (Reversed)' : '✦ Lá Xuôi (Upright)'}
                        </span>
                      </div>

                      <div className="tarot-keyword-row">
                        {(focusedDrawn.reversed
                          ? focusedCard.keywordsRev
                          : focusedCard.keywordsUp
                        ).map((kw) => (
                          <span key={kw} className="tarot-kw-chip">
                            {kw}
                          </span>
                        ))}
                      </div>

                      <div className="tarot-meaning-main">
                        <strong>
                          ✨ Thông điệp tại vị trí “{focusedDrawn.positionLabel}”
                        </strong>
                        <p>
                          {focusedDrawn.reversed ? focusedCard.reversed : focusedCard.upright}
                        </p>
                      </div>

                      <div className="tarot-aspects-grid">
                        <div className={`tarot-aspect-box ${topic === 'LOVE' ? 'is-highlight' : ''}`}>
                          <strong>❤️ Tình cảm &amp; Kết nối</strong>
                          <p>{focusedCard.love}</p>
                        </div>
                        <div className={`tarot-aspect-box ${topic === 'CAREER' ? 'is-highlight' : ''}`}>
                          <strong>💼 Công việc &amp; Học tập</strong>
                          <p>{focusedCard.career}</p>
                        </div>
                        <div className={`tarot-aspect-box ${topic === 'FINANCE' ? 'is-highlight' : ''}`}>
                          <strong>💰 Tài chính &amp; Thực tế</strong>
                          <p>{focusedCard.finance}</p>
                        </div>
                      </div>

                      <div className="tarot-advice-box">
                        <div>
                          <strong>🧭 Lời khuyên hành động ngay:</strong>
                          <p>{focusedCard.advice}</p>
                        </div>
                        <div className="tarot-affirmation-line">
                          🕊️ <em>“{focusedCard.affirmation}”</em>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* HOLISTIC SYNTHESIS PANEL (When all cards are revealed) */}
              {allRevealed && (
                <div className="ut-card tarot-synthesis-card">
                  <div className="tarot-synthesis-head">
                    <div>
                      <span className="tarot-hero-kicker">🌌 TỔNG HỢP LUẬN GIẢI TOÀN TRẢI BÀI</span>
                      <h4 className="ut-section-title" style={{ margin: '4px 0 0', color: '#f3cf7a' }}>
                        {synthesis.headline}
                      </h4>
                    </div>
                    <div className="tarot-elem-badges">
                      {(['FIRE', 'WATER', 'AIR', 'EARTH'] as const).map((el) => (
                        <span
                          key={el}
                          className={`tarot-elem-chip ${
                            elementDistribution[el] > 0 ? 'is-present' : ''
                          }`}
                          style={
                            elementDistribution[el] > 0
                              ? { borderColor: `${ELEMENT_META[el].color}66`, color: ELEMENT_META[el].color }
                              : undefined
                          }
                        >
                          {ELEMENT_META[el].icon} {ELEMENT_META[el].label}: {elementDistribution[el]}
                        </span>
                      ))}
                    </div>
                  </div>

                  <p className="tarot-synthesis-body">{synthesis.narrative}</p>

                  <div className="tarot-synthesis-footer">
                    <strong>🎯 Chìa khóa chốt lại:</strong> {synthesis.keyAdvice}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* =====================================================================
          TAB 2: PERSISTENT READING JOURNAL / HISTORY
          ===================================================================== */}
      {subTab === 'HISTORY' && (
        <div className="ut-col-stack">
          <div className="ut-card">
            <h4 className="ut-section-title">
              📖 Nhật Ký Trải Bài Tarot Của Bạn ({readings.length})
            </h4>
            <p className="ut-muted-hint" style={{ margin: '0 0 14px' }}>
              Mỗi trải bài bạn lưu được giữ bền vững trong dữ liệu Super App. Bạn có thể quay lại ghi chú thêm kết quả thực tế sau vài ngày để rèn trực giác cực nhanh!
            </p>

            {readings.length === 0 ? (
              <div className="tarot-empty-box">
                <span style={{ fontSize: 36 }}>🔮</span>
                <strong>Chưa có trải bài nào được lưu</strong>
                <span>Hãy rút một trải bài ở tab “Trải Bài &amp; Bốc Bài” rồi bấm “Lưu vào Nhật ký”.</span>
              </div>
            ) : (
              <div className="tarot-history-list">
                {readings.map((rec) => {
                  const isOpen = expandedHistoryId === rec.id;
                  return (
                    <div key={rec.id} className="tarot-history-card">
                      <div className="tarot-history-top">
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div className="tarot-history-meta">
                            <span className="tarot-pos-badge">{rec.spreadTitle}</span>
                            <span className="ut-muted-hint">{formatDateTimeVi(rec.timestamp)}</span>
                            <span className="ut-muted-hint">
                              {TOPIC_META[rec.topic]?.icon} {TOPIC_META[rec.topic]?.label}
                            </span>
                          </div>
                          <h4 className="tarot-history-q">“{rec.question}”</h4>
                        </div>

                        <div className="tarot-history-btns">
                          <button
                            type="button"
                            className="ut-mini-chip"
                            onClick={() => setExpandedHistoryId(isOpen ? null : rec.id)}
                          >
                            {isOpen ? 'Thu gọn' : 'Xem chi tiết'}
                          </button>
                          <button
                            type="button"
                            className="ut-icon-tiny"
                            title="Copy bản ghi"
                            onClick={() => {
                              const synth = synthesizeTarotReading(rec.cards, rec.spreadId, rec.topic);
                              const txt = formatReadingForClipboard(
                                rec.spreadTitle,
                                rec.question,
                                rec.cards,
                                synth
                              );
                              navigator.clipboard?.writeText(txt).catch(() => {});
                              setCopiedId(rec.id);
                              window.setTimeout(() => setCopiedId(null), 1500);
                            }}
                          >
                            {copiedId === rec.id ? <Check size={13} color="#4bf070" /> : <Copy size={13} />}
                          </button>
                          <button
                            type="button"
                            className="ut-icon-tiny"
                            title="Xóa bản ghi"
                            onClick={() => handleDeleteHistory(rec.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      <div className="tarot-history-chips">
                        {rec.cards.map((d, idx) => {
                          const c = TAROT_CARD_MAP[d.cardId];
                          if (!c) return null;
                          return (
                            <span
                              key={idx}
                              className={`tarot-hist-card-pill ${d.reversed ? 'is-rev' : ''}`}
                            >
                              <strong>{d.positionLabel}:</strong> {c.nameEn}
                              {d.reversed ? ' ↻' : ''}
                            </span>
                          );
                        })}
                      </div>

                      {isOpen && (
                        <div className="tarot-history-expanded">
                          <div className="tarot-history-mini-cards">
                            {rec.cards.map((d, idx) => {
                              const c = TAROT_CARD_MAP[d.cardId];
                              if (!c) return null;
                              return (
                                <div key={idx} className="tarot-history-mini-item">
                                  <div className="tarot-mini-svg-box">
                                    <TarotCardFrontArt card={c} reversed={d.reversed} compact />
                                  </div>
                                  <div className="tarot-mini-item-text">
                                    <span className="tarot-pos-badge">{d.positionLabel}</span>
                                    <strong>
                                      {c.nameEn} ({d.reversed ? 'Ngược ↻' : 'Xuôi'})
                                    </strong>
                                    <p>{d.reversed ? c.reversed : c.upright}</p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <p className="tarot-synthesis-body" style={{ marginTop: 10 }}>
                            {rec.summary}
                          </p>

                          <div style={{ marginTop: 10 }}>
                            <label className="zen-label">
                              ✍️ Ghi chú chiêm nghiệm cá nhân (đối chiếu thực tế sau khi bốc):
                            </label>
                            <textarea
                              className="zen-input"
                              rows={2}
                              placeholder="Ghi lại cảm nhận của bạn hoặc điều đã xảy ra đúng với lá bài..."
                              value={rec.personalNote || ''}
                              onChange={(e) => handleUpdateHistoryNote(rec.id, e.target.value)}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 3: 78-CARD RIDER-WAITE ENCYCLOPEDIA LIBRARY
          ===================================================================== */}
      {subTab === 'LIBRARY' && (
        <div className="ut-col-stack">
          {/* Selected Card Inspector */}
          <div className="ut-card tarot-detail-card">
            <div className="tarot-detail-layout">
              <div className="tarot-detail-art-col">
                <div className="tarot-detail-art-frame">
                  <TarotCardFrontArt card={libSelectedCard} reversed={libPreviewRev} />
                </div>
                <button
                  type="button"
                  className={`ut-mini-chip ${libPreviewRev ? 'is-active' : ''}`}
                  style={{ width: '100%', justifyContent: 'center' }}
                  onClick={() => setLibPreviewRev((v) => !v)}
                >
                  <RotateCcw size={13} />
                  {libPreviewRev ? 'Đang xem: Lá Ngược ↻ (Bấm xoay Xuôi)' : 'Đang xem: Lá Xuôi (Bấm thử Lá Ngược ↻)'}
                </button>
              </div>

              <div className="tarot-detail-text-col">
                <div className="tarot-detail-title-row">
                  <div>
                    <span className="tarot-pos-badge">
                      {SUIT_META[libSelectedCard.suit].icon} {SUIT_META[libSelectedCard.suit].label}
                    </span>
                    <h3 className="tarot-card-heading">
                      {libSelectedCard.roman}. {libSelectedCard.nameEn}
                    </h3>
                    <div className="tarot-card-vi-sub">{libSelectedCard.nameVi}</div>
                  </div>
                  <div className="tarot-detail-meta-pills" style={{ justifyContent: 'flex-end' }}>
                    <span
                      className="tarot-meta-pill"
                      style={{ color: ELEMENT_META[libSelectedCard.element].color }}
                    >
                      {ELEMENT_META[libSelectedCard.element].icon}{' '}
                      {ELEMENT_META[libSelectedCard.element].label}
                    </span>
                    <span className="tarot-meta-pill">🪐 {libSelectedCard.astrology}</span>
                  </div>
                </div>

                <div className="tarot-lib-dual">
                  <div className={`tarot-meaning-main ${!libPreviewRev ? 'is-active-box' : ''}`}>
                    <strong>✦ Ý nghĩa Lá Xuôi (Upright)</strong>
                    <div className="tarot-keyword-row" style={{ margin: '6px 0' }}>
                      {libSelectedCard.keywordsUp.map((k) => (
                        <span key={k} className="tarot-kw-chip">
                          {k}
                        </span>
                      ))}
                    </div>
                    <p>{libSelectedCard.upright}</p>
                  </div>

                  <div className={`tarot-meaning-main is-rev-box ${libPreviewRev ? 'is-active-box' : ''}`}>
                    <strong>↻ Ý nghĩa Lá Ngược (Reversed)</strong>
                    <div className="tarot-keyword-row" style={{ margin: '6px 0' }}>
                      {libSelectedCard.keywordsRev.map((k) => (
                        <span key={k} className="tarot-kw-chip is-rev">
                          {k}
                        </span>
                      ))}
                    </div>
                    <p>{libSelectedCard.reversed}</p>
                  </div>
                </div>

                <div className="tarot-aspects-grid">
                  <div className="tarot-aspect-box">
                    <strong>❤️ Tình cảm</strong>
                    <p>{libSelectedCard.love}</p>
                  </div>
                  <div className="tarot-aspect-box">
                    <strong>💼 Công việc &amp; Học tập</strong>
                    <p>{libSelectedCard.career}</p>
                  </div>
                  <div className="tarot-aspect-box">
                    <strong>💰 Tài chính</strong>
                    <p>{libSelectedCard.finance}</p>
                  </div>
                </div>

                <div className="tarot-advice-box">
                  <div>
                    <strong>🧭 Lời khuyên:</strong> <p style={{ display: 'inline' }}>{libSelectedCard.advice}</p>
                  </div>
                  <div className="tarot-affirmation-line">
                    🕊️ <em>“{libSelectedCard.affirmation}”</em>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Filter & Full 78-Card Grid */}
          <div className="ut-card">
            <div className="tarot-lib-controls">
              <div className="ut-chip-bar">
                <button
                  type="button"
                  className={`ut-cat-chip ${libSuit === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setLibSuit('ALL')}
                >
                  ✨ Tất cả (78)
                </button>
                {(['MAJOR', 'WANDS', 'CUPS', 'SWORDS', 'PENTACLES'] as TarotSuit[]).map((s) => (
                  <button
                    key={s}
                    type="button"
                    className={`ut-cat-chip ${libSuit === s ? 'is-active' : ''}`}
                    onClick={() => setLibSuit(s)}
                  >
                    {SUIT_META[s].icon} {SUIT_META[s].shortLabel} ({s === 'MAJOR' ? 22 : 14})
                  </button>
                ))}
              </div>

              <div className="tarot-lib-search">
                <Search size={14} />
                <input
                  type="text"
                  className="zen-input"
                  placeholder="Tìm tên lá, từ khóa, cung hoàng đạo..."
                  value={libQuery}
                  onChange={(e) => setLibQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="tarot-lib-grid">
              {filteredLibrary.map((c) => {
                const active = c.id === libSelectedCard.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    className={`tarot-lib-tile ${active ? 'is-active' : ''}`}
                    onClick={() => {
                      setLibSelectedCard(c);
                      setLibPreviewRev(false);
                    }}
                  >
                    <TarotCardFrontArt card={c} compact />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
