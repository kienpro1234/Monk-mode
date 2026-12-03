import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  HelpCircle,
  Music,
  Palette,
  Play,
  PlusCircle,
  Repeat,
  RotateCcw,
  Square,
  Timer,
  Trash2,
  Volume2,
  X,
} from 'lucide-react';
import { HuayuLevel, HuayuResourceItem, HuayuSongItem, HuayuSongLine } from '../types/models';
import { HUAYU_CURATED_SONGS } from '../data/huayuBrainMethodsData';

interface HuayuSongStudioProps {
  customSongs: HuayuSongItem[];
  learnedSongIds: string[];
  onAddCustomSong: (song: HuayuSongItem) => void;
  onDeleteCustomSong: (songId: string) => void;
  onToggleLearnedSong: (songId: string) => void;
  onStartStudyPomodoro: (resource: HuayuResourceItem) => void;
  onShowMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
}

type LyricsStudyMode = 'FULL' | 'NO_PINYIN' | 'CLOZE';

const LEVEL_BADGE: Record<Exclude<HuayuLevel, 'all'>, string> = {
  beginner: 'HSK 1-2',
  intermediate: 'HSK 2-3',
  advanced: 'HSK 3-4+',
};

/** Detects Mandarin tone number (1-4, or 5 for neutral) from a Pinyin syllable */
export function detectPinyinTone(syllable: string): 1 | 2 | 3 | 4 | 5 {
  if (/[āēīōūǖĀĒĪŌŪǕ]/.test(syllable)) return 1;
  if (/[áéíóúǘÁÉÍÓÚǗ]/.test(syllable)) return 2;
  if (/[ǎěǐǒǔǚǍĚǏǑǓǙ]/.test(syllable)) return 3;
  if (/[àèìòùǜÀÈÌÒÙǛ]/.test(syllable)) return 4;
  return 5;
}

function renderColoredPinyin(pinyin: string, colorize: boolean): React.ReactNode {
  if (!colorize) return pinyin;
  // Split preserving whitespace and punctuation
  const parts = pinyin.split(/(\s+|[,.!?;:，。！？、()（）/]+)/);
  return parts.map((part, idx) => {
    if (!part || /^(\s+|[,.!?;:，。！？、()（）/]+)$/.test(part)) {
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    }
    const tone = detectPinyinTone(part);
    return (
      <span key={idx} className={`hy-tone-${tone}`}>
        {part}
      </span>
    );
  });
}

function getAutoClozeTarget(line: HuayuSongLine): string {
  if (line.clozeTarget && line.hanzi.includes(line.clozeTarget)) {
    return line.clozeTarget;
  }
  const hanziMatches = line.hanzi.match(/[\u4e00-\u9fff]{2,}/g);
  if (hanziMatches && hanziMatches.length > 0) {
    const longest = hanziMatches.reduce((a, b) => (b.length > a.length ? b : a), hanziMatches[0]);
    const start = Math.max(0, Math.floor((longest.length - 2) / 2));
    return longest.slice(start, start + 2);
  }
  return '';
}

export const HuayuSongStudio: React.FC<HuayuSongStudioProps> = ({
  customSongs,
  learnedSongIds,
  onAddCustomSong,
  onDeleteCustomSong,
  onToggleLearnedSong,
  onStartStudyPomodoro,
  onShowMessage,
}) => {
  const allSongs = useMemo<HuayuSongItem[]>(
    () => [...customSongs.map((s) => ({ ...s, isCustom: true })), ...HUAYU_CURATED_SONGS],
    [customSongs]
  );

  const learnedSet = useMemo(() => new Set(learnedSongIds), [learnedSongIds]);

  const [selectedSongId, setSelectedSongId] = useState<string>(allSongs[0]?.id || 'song-yueliang');
  const [studyMode, setStudyMode] = useState<LyricsStudyMode>('FULL');
  const [toneColors, setToneColors] = useState<boolean>(true);
  const [speechRate, setSpeechRate] = useState<number>(0.85);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const [isAutoPlaying, setIsAutoPlaying] = useState<boolean>(false);
  const [loopLineIdx, setLoopLineIdx] = useState<number | null>(null);
  const [revealedPinyinLines, setRevealedPinyinLines] = useState<Record<number, boolean>>({});
  const [revealedClozeLines, setRevealedClozeLines] = useState<Record<number, boolean>>({});

  // Add Custom Song Modal
  const [showAddSong, setShowAddSong] = useState(false);
  const [newTitleHanzi, setNewTitleHanzi] = useState('');
  const [newTitleVi, setNewTitleVi] = useState('');
  const [newArtist, setNewArtist] = useState('');
  const [newLevel, setNewLevel] = useState<Exclude<HuayuLevel, 'all'>>('beginner');
  const [newYoutubeUrl, setNewYoutubeUrl] = useState('');
  const [newLyricsRaw, setNewLyricsRaw] = useState('');

  const autoPlayRef = useRef<boolean>(false);
  const loopIdxRef = useRef<number | null>(null);
  const loopTimerRef = useRef<number | null>(null);

  const activeSong = useMemo(
    () => allSongs.find((s) => s.id === selectedSongId) || allSongs[0],
    [allSongs, selectedSongId]
  );

  const stopSpeech = useCallback(() => {
    autoPlayRef.current = false;
    loopIdxRef.current = null;
    if (loopTimerRef.current) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    setIsAutoPlaying(false);
    setLoopLineIdx(null);
    setPlayingLineIdx(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, [stopSpeech]);

  const handleSelectSong = (id: string) => {
    stopSpeech();
    setSelectedSongId(id);
    setRevealedPinyinLines({});
    setRevealedClozeLines({});
  };

  const speakChineseText = useCallback(
    (text: string, rate: number, onEnd?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        onShowMessage(
          'Trình duyệt không hỗ trợ đọc giọng nói',
          'Bạn có thể bấm nút "Mở MV YouTube" để nghe trực tiếp giọng ca sĩ nhé.',
          'info'
        );
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'zh-CN';
      utter.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const zhVoice = voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
      if (zhVoice) utter.voice = zhVoice;
      utter.onend = () => onEnd?.();
      utter.onerror = () => onEnd?.();
      window.speechSynthesis.speak(utter);
    },
    [onShowMessage]
  );

  const handlePlaySingleLine = (idx: number) => {
    if (!activeSong) return;
    stopSpeech();
    setPlayingLineIdx(idx);
    speakChineseText(activeSong.lines[idx].hanzi, speechRate, () => {
      setPlayingLineIdx((cur) => (cur === idx ? null : cur));
    });
  };

  const handleToggleLoopLine = (idx: number) => {
    if (!activeSong) return;
    if (loopLineIdx === idx) {
      stopSpeech();
      return;
    }
    stopSpeech();
    loopIdxRef.current = idx;
    setLoopLineIdx(idx);
    setPlayingLineIdx(idx);

    const runLoop = () => {
      if (loopIdxRef.current !== idx) return;
      speakChineseText(activeSong.lines[idx].hanzi, speechRate, () => {
        if (loopIdxRef.current !== idx) return;
        loopTimerRef.current = window.setTimeout(runLoop, 700);
      });
    };
    runLoop();
  };

  const handleToggleAutoPlaySong = () => {
    if (!activeSong) return;
    if (isAutoPlaying) {
      stopSpeech();
      return;
    }
    stopSpeech();
    autoPlayRef.current = true;
    setIsAutoPlaying(true);

    const playStep = (idx: number) => {
      if (!autoPlayRef.current || idx >= activeSong.lines.length) {
        stopSpeech();
        return;
      }
      setPlayingLineIdx(idx);
      speakChineseText(activeSong.lines[idx].hanzi, speechRate, () => {
        if (!autoPlayRef.current) return;
        loopTimerRef.current = window.setTimeout(() => playStep(idx + 1), 450);
      });
    };
    playStep(0);
  };

  const handleCreateCustomSong = (e: React.FormEvent) => {
    e.preventDefault();
    const titleHanzi = newTitleHanzi.trim();
    if (!titleHanzi) return;

    const parsedLines: HuayuSongLine[] = newLyricsRaw
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean)
      .map((rawLine) => {
        const parts = rawLine.split('|').map((p) => p.trim());
        return {
          hanzi: parts[0] || rawLine,
          pinyin: parts[1] || '',
          meaning: parts[2] || '',
        };
      });

    if (parsedLines.length === 0) {
      onShowMessage('Chưa có lời bài hát', 'Hãy dán ít nhất 1 dòng lời bài hát vào khung nhé.', 'danger');
      return;
    }

    const ytUrl =
      newYoutubeUrl.trim() ||
      `https://www.youtube.com/results?search_query=${encodeURIComponent(
        `${titleHanzi} pinyin lyrics`
      )}`;

    const created: HuayuSongItem = {
      id: `custom_song_${Date.now()}`,
      titleHanzi,
      titlePinyin: newTitleVi.trim() || titleHanzi,
      titleVi: newTitleVi.trim() || titleHanzi,
      artist: newArtist.trim() || 'Bài hát cá nhân',
      level: newLevel,
      bpmFeel: 'Tự thêm • Tùy chỉnh',
      moodTags: ['Cá nhân', LEVEL_BADGE[newLevel]],
      youtubeUrl: ytUrl,
      whyGreat: 'Bài hát yêu thích bạn tự lưu vào Phòng Hát & Học để vừa hát vừa ôn tập mỗi ngày.',
      lines: parsedLines,
      vocab: [],
      isCustom: true,
      createdAt: Date.now(),
    };

    onAddCustomSong(created);
    setSelectedSongId(created.id);
    setShowAddSong(false);
    setNewTitleHanzi('');
    setNewTitleVi('');
    setNewArtist('');
    setNewYoutubeUrl('');
    setNewLyricsRaw('');
    onShowMessage(
      '🎤 ĐÃ LƯU BÀI HÁT MỚI!',
      `Đã thêm "${titleHanzi}" (${parsedLines.length} câu) vào Phòng Hát & Học của bạn.`,
      'seal'
    );
  };

  const clozeStats = useMemo(() => {
    if (!activeSong) return { done: 0, total: 0 };
    const total = activeSong.lines.filter((l) => Boolean(getAutoClozeTarget(l))).length;
    const done = activeSong.lines.filter(
      (l, idx) => Boolean(getAutoClozeTarget(l)) && Boolean(revealedClozeLines[idx])
    ).length;
    return { done, total };
  }, [activeSong, revealedClozeLines]);

  const isLearned = activeSong ? learnedSet.has(activeSong.id) : false;

  return (
    <div className="hy-song-studio">
      {/* LEFT SIDEBAR: SONG PLAYLIST */}
      <aside className="hy-song-sidebar">
        <div className="hy-song-side-head">
          <div>
            <strong>🎤 Kho Bài Hát Học Nhanh ({allSongs.length})</strong>
            <span>Đã thuộc: {learnedSet.size}/{allSongs.length} bài</span>
          </div>
          <button
            type="button"
            className="huayu-pill-btn is-primary"
            style={{ padding: '6px 10px', fontSize: 12 }}
            onClick={() => setShowAddSong(true)}
            title="Dán lời bài hát yêu thích từ Facebook/TikTok/YouTube vào học"
          >
            <PlusCircle size={13} />
            <span>Thêm bài</span>
          </button>
        </div>

        <div className="hy-song-list">
          {allSongs.map((song) => {
            const active = activeSong?.id === song.id;
            const learned = learnedSet.has(song.id);
            return (
              <button
                key={song.id}
                type="button"
                className={`hy-song-item ${active ? 'is-active' : ''}`}
                onClick={() => handleSelectSong(song.id)}
              >
                <div className="hy-song-item-top">
                  <span className="hy-song-lvl">{LEVEL_BADGE[song.level]}</span>
                  {learned && <span className="hy-song-done-tag">✓ Đã thuộc</span>}
                  {song.isCustom && <span className="huayu-custom-badge">Cá nhân</span>}
                </div>
                <strong className="hy-song-hanzi-name">{song.titleHanzi}</strong>
                <div className="hy-song-vi-name">{song.titleVi}</div>
                <div className="hy-song-artist">{song.artist}</div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* RIGHT MAIN STAGE: INTERACTIVE KARAOKE LYRICS PLAYER */}
      {activeSong && (
        <div className="hy-song-stage">
          {/* Song Hero Card */}
          <div className="hy-song-hero">
            <div className="hy-song-hero-top">
              <div style={{ minWidth: 0, flex: 1 }}>
                <div className="hy-song-hero-badges">
                  <span className="hy-song-lvl">{LEVEL_BADGE[activeSong.level]}</span>
                  <span className="hy-song-bpm">🎵 {activeSong.bpmFeel}</span>
                  {activeSong.moodTags.map((t) => (
                    <span key={t} className="huayu-tag">
                      #{t}
                    </span>
                  ))}
                </div>
                <h2 className="hy-song-stage-title">
                  {activeSong.titleHanzi}{' '}
                  <span className="hy-song-stage-vi">— {activeSong.titleVi}</span>
                </h2>
                <div className="hy-song-stage-pinyin">
                  {renderColoredPinyin(activeSong.titlePinyin, toneColors)} • {activeSong.artist}
                </div>
              </div>

              <div className="hy-song-hero-actions">
                <button
                  type="button"
                  className={`huayu-pill-btn ${isLearned ? 'is-learned' : ''}`}
                  onClick={() => onToggleLearnedSong(activeSong.id)}
                >
                  <CheckCircle2 size={14} />
                  <span>{isLearned ? 'Đã thuộc bài này' : 'Đánh dấu đã thuộc'}</span>
                </button>
                <button
                  type="button"
                  className="huayu-pomo-btn"
                  onClick={() =>
                    onStartStudyPomodoro({
                      id: activeSong.id,
                      title: `Hát & Học: ${activeSong.titleHanzi} (${activeSong.titleVi})`,
                      url: activeSong.youtubeUrl,
                      category: 'music',
                      level: activeSong.level,
                      tags: activeSong.moodTags,
                      desc: activeSong.whyGreat,
                    })
                  }
                >
                  <Timer size={13} />
                  <span>Học Pomo</span>
                </button>
                <a
                  href={activeSong.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="huayu-visit-btn"
                >
                  <Music size={13} />
                  <span>Mở MV YouTube</span>
                  <ExternalLink size={12} />
                </a>
                {activeSong.isCustom && (
                  <button
                    type="button"
                    className="huayu-card-icon-btn is-danger"
                    title="Xóa bài hát cá nhân này"
                    onClick={() => {
                      stopSpeech();
                      onDeleteCustomSong(activeSong.id);
                      setSelectedSongId(HUAYU_CURATED_SONGS[0].id);
                    }}
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>

            <div className="hy-song-why-box">
              <strong>🧠 Vì sao học bài này cực vào não:</strong> {activeSong.whyGreat}
            </div>
          </div>

          {/* Interactive Study Controls Bar */}
          <div className="hy-song-toolbar">
            <div className="hy-song-tool-group">
              <button
                type="button"
                className={`huayu-pill-btn ${isAutoPlaying ? 'is-primary' : ''}`}
                onClick={handleToggleAutoPlaySong}
              >
                {isAutoPlaying ? <Square size={13} /> : <Play size={13} />}
                <span>{isAutoPlaying ? 'Dừng đọc cả bài' : 'Đọc nối tiếp cả bài (zh-CN)'}</span>
              </button>

              <div className="hy-speed-pills" title="Tốc độ giọng đọc tiếng Trung">
                {[
                  { val: 0.6, label: '0.6x Chậm' },
                  { val: 0.85, label: '0.85x Vừa' },
                  { val: 1.0, label: '1.0x Chuẩn' },
                ].map((sp) => (
                  <button
                    key={sp.val}
                    type="button"
                    className={`hy-speed-btn ${speechRate === sp.val ? 'is-active' : ''}`}
                    onClick={() => setSpeechRate(sp.val)}
                  >
                    {sp.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="hy-song-tool-group">
              <div className="hy-mode-pills">
                <button
                  type="button"
                  className={`hy-mode-btn ${studyMode === 'FULL' ? 'is-active' : ''}`}
                  onClick={() => setStudyMode('FULL')}
                >
                  <Eye size={13} /> Đầy đủ
                </button>
                <button
                  type="button"
                  className={`hy-mode-btn ${studyMode === 'NO_PINYIN' ? 'is-active' : ''}`}
                  onClick={() => {
                    setStudyMode('NO_PINYIN');
                    setRevealedPinyinLines({});
                  }}
                >
                  <EyeOff size={13} /> Ẩn Pinyin
                </button>
                <button
                  type="button"
                  className={`hy-mode-btn ${studyMode === 'CLOZE' ? 'is-active' : ''}`}
                  onClick={() => {
                    setStudyMode('CLOZE');
                    setRevealedClozeLines({});
                  }}
                >
                  <HelpCircle size={13} /> Đục lỗ đoán chữ
                </button>
              </div>

              <button
                type="button"
                className={`hy-speed-btn ${toneColors ? 'is-active' : ''}`}
                onClick={() => setToneColors((v) => !v)}
                title="Tô màu 4 thanh điệu Pinyin giúp não ghi nhớ thị giác nhanh gấp đôi"
              >
                <Palette size={13} /> Tô màu thanh điệu
              </button>
            </div>
          </div>

          {/* Tone Color Legend & Cloze Quiz Progress */}
          <div className="hy-tone-legend-bar">
            {toneColors && (
              <div className="hy-tone-legend">
                <span>🎨 Màu thanh điệu:</span>
                <span className="hy-tone-1">● Thanh 1 (ā cao ngang)</span>
                <span className="hy-tone-2">● Thanh 2 (á đi lên)</span>
                <span className="hy-tone-3">● Thanh 3 (ǎ xuống-lên)</span>
                <span className="hy-tone-4">● Thanh 4 (à rơi mạnh)</span>
                <span className="hy-tone-5">● Thanh nhẹ</span>
              </div>
            )}

            {studyMode === 'CLOZE' && (
              <div className="hy-cloze-bar">
                <span>
                  🧩 Đã mở: <strong>{clozeStats.done}/{clozeStats.total}</strong> ô trống (bấm vào ô
                  mờ để kiểm tra trí nhớ)
                </span>
                {clozeStats.done > 0 && (
                  <button
                    type="button"
                    className="hy-speed-btn"
                    onClick={() => setRevealedClozeLines({})}
                  >
                    <RotateCcw size={11} /> Ẩn lại tất cả
                  </button>
                )}
              </div>
            )}
          </div>

          {/* LYRICS LINES LIST */}
          <div className="hy-lyrics-list">
            {activeSong.lines.map((line, idx) => {
              const isPlaying = playingLineIdx === idx;
              const isLooping = loopLineIdx === idx;
              const clozeTarget = getAutoClozeTarget(line);
              const isClozeRevealed = Boolean(revealedClozeLines[idx]);
              const isPinyinVisible =
                studyMode === 'FULL' || Boolean(revealedPinyinLines[idx]) || (studyMode === 'CLOZE' && isClozeRevealed);

              const renderHanziLine = () => {
                if (studyMode !== 'CLOZE' || !clozeTarget) {
                  return line.hanzi;
                }
                const splitIdx = line.hanzi.indexOf(clozeTarget);
                if (splitIdx === -1) return line.hanzi;
                const before = line.hanzi.slice(0, splitIdx);
                const after = line.hanzi.slice(splitIdx + clozeTarget.length);
                return (
                  <>
                    {before}
                    <button
                      type="button"
                      className={`hy-cloze-blank ${isClozeRevealed ? 'is-revealed' : ''}`}
                      onClick={(e) => {
                        e.stopPropagation();
                        setRevealedClozeLines((prev) => ({ ...prev, [idx]: !prev[idx] }));
                      }}
                      title={isClozeRevealed ? 'Bấm để ẩn lại' : 'Bấm để xem đáp án'}
                    >
                      {isClozeRevealed ? clozeTarget : '❓ ? ?'}
                    </button>
                    {after}
                  </>
                );
              };

              return (
                <div
                  key={idx}
                  className={`hy-lyric-row ${isPlaying ? 'is-playing' : ''} ${
                    isLooping ? 'is-looping' : ''
                  }`}
                >
                  <div className="hy-lyric-num">{idx + 1}</div>

                  <div className="hy-lyric-content">
                    <div className="hy-lyric-hanzi">{renderHanziLine()}</div>

                    {line.pinyin && (
                      <div className="hy-lyric-pinyin">
                        {isPinyinVisible ? (
                          renderColoredPinyin(line.pinyin, toneColors)
                        ) : (
                          <button
                            type="button"
                            className="hy-peek-pinyin-btn"
                            onClick={() =>
                              setRevealedPinyinLines((prev) => ({ ...prev, [idx]: true }))
                            }
                          >
                            👁️ Bấm hé xem Pinyin câu này
                          </button>
                        )}
                      </div>
                    )}

                    {line.meaning && <div className="hy-lyric-meaning">{line.meaning}</div>}
                  </div>

                  <div className="hy-lyric-actions">
                    <button
                      type="button"
                      className={`huayu-card-icon-btn ${isPlaying && !isLooping ? 'is-active' : ''}`}
                      onClick={() => handlePlaySingleLine(idx)}
                      title={`Đọc câu này (${speechRate}x zh-CN)`}
                    >
                      <Volume2 size={15} />
                    </button>
                    <button
                      type="button"
                      className={`huayu-card-icon-btn ${isLooping ? 'is-loop-active' : ''}`}
                      onClick={() => handleToggleLoopLine(idx)}
                      title={
                        isLooping
                          ? 'Dừng lặp câu này'
                          : 'Lặp đi lặp lại câu này để hát nhẩm / Shadowing'
                      }
                    >
                      <Repeat size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* VOCABULARY HIGHLIGHTS IN THIS SONG */}
          {activeSong.vocab.length > 0 && (
            <div className="hy-song-vocab-section">
              <h4>✨ Từ Vựng Đắt Giá Trong Bài (bấm vào thẻ để nghe phát âm)</h4>
              <div className="hy-song-vocab-grid">
                {activeSong.vocab.map((v, i) => (
                  <button
                    key={i}
                    type="button"
                    className="hy-vocab-pill-card"
                    onClick={() => speakChineseText(v.hanzi, speechRate)}
                    title="Bấm để nghe phát âm chuẩn zh-CN"
                  >
                    <div className="hy-vocab-pill-top">
                      <strong>{v.hanzi}</strong>
                      <Volume2 size={13} />
                    </div>
                    <div className="hy-vocab-pill-py">
                      {renderColoredPinyin(v.pinyin, toneColors)}
                    </div>
                    <div className="hy-vocab-pill-vi">{v.meaning}</div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* MODAL: ADD CUSTOM SONG */}
      {showAddSong && (
        <div className="zen-modal-backdrop" onClick={() => setShowAddSong(false)}>
          <div
            className="zen-modal-card"
            style={{ maxWidth: 680, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <div>
                <span className="zen-tag-red">PHÒNG HÁT &amp; HỌC — BÀI HÁT CÁ NHÂN</span>
                <h3 style={{ marginTop: 4 }}>🎤 Tự Thêm Bài Hát Yêu Thích Vào Học</h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setShowAddSong(false)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateCustomSong} className="zen-form-grid">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="fin-field-label">Tên bài hát (Chữ Hán) *</label>
                  <input
                    type="text"
                    className="zen-input"
                    style={{ width: '100%' }}
                    placeholder="VD: 后来, 稻香, 晴天..."
                    value={newTitleHanzi}
                    onChange={(e) => setNewTitleHanzi(e.target.value)}
                    required
                  />
                </div>
                <div>
                  <label className="fin-field-label">Tên tiếng Việt / Pinyin</label>
                  <input
                    type="text"
                    className="zen-input"
                    style={{ width: '100%' }}
                    placeholder="VD: Sau Này (Hòulái)"
                    value={newTitleVi}
                    onChange={(e) => setNewTitleVi(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="fin-field-label">Ca sĩ</label>
                  <input
                    type="text"
                    className="zen-input"
                    style={{ width: '100%' }}
                    placeholder="VD: Châu Kiệt Luân, Lưu Nhược Anh..."
                    value={newArtist}
                    onChange={(e) => setNewArtist(e.target.value)}
                  />
                </div>
                <div>
                  <label className="fin-field-label">Cấp độ ước lượng</label>
                  <select
                    className="zen-input"
                    style={{ width: '100%' }}
                    value={newLevel}
                    onChange={(e) => setNewLevel(e.target.value as Exclude<HuayuLevel, 'all'>)}
                  >
                    <option value="beginner">Sơ cấp (HSK 1-2)</option>
                    <option value="intermediate">Trung cấp (HSK 2-3)</option>
                    <option value="advanced">Cao cấp (HSK 3-4+)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="fin-field-label">Link MV YouTube / Facebook (tùy chọn — bỏ trống sẽ tự tạo link tìm YouTube)</label>
                <input
                  type="url"
                  className="zen-input"
                  style={{ width: '100%' }}
                  placeholder="https://www.youtube.com/watch?v=..."
                  value={newYoutubeUrl}
                  onChange={(e) => setNewYoutubeUrl(e.target.value)}
                />
              </div>

              <div>
                <label className="fin-field-label">
                  Lời bài hát (mỗi dòng 1 câu theo định dạng: <code>Chữ Hán | Pinyin | Nghĩa Việt</code> — hoặc chỉ dán Chữ Hán cũng được) *
                </label>
                <textarea
                  className="zen-input"
                  rows={7}
                  style={{ width: '100%', resize: 'vertical', fontFamily: 'var(--font-mono)' }}
                  placeholder={
                    '后来我总算学会了如何去爱 | Hòulái wǒ zǒngsuàn xuéhuì le rúhé qù ài | Sau này tôi rốt cuộc cũng học được cách yêu\n可惜你早已远去消失在人海 | Kěxī nǐ zǎoyǐ yuǎnqù xiāoshī zài rénhǎi | Tiếc rằng người đã sớm đi xa tan vào biển người'
                  }
                  value={newLyricsRaw}
                  onChange={(e) => setNewLyricsRaw(e.target.value)}
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setShowAddSong(false)}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="zen-btn zen-btn-seal">
                  Lưu Vào Phòng Hát &amp; Học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
