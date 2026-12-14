import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Check,
  ClipboardPaste,
  Copy,
  History,
  Languages,
  RefreshCw,
  Search,
  Sparkles,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';
import {
  TranslateHistoryItem,
  TranslateHubData,
  TranslateLangCode,
  TranslateResultPayload,
  TranslateSourceLang,
} from '../types/models';
import {
  TRANSLATE_LANG_META,
  TRANSLATE_LANG_ORDER,
  TRANSLATE_MAX_CHARS,
  TRANSLATE_QUICK_PAIRS,
  findSavedTranslation,
  guessLanguageLocally,
  parseExampleHighlightSegments,
  toggleSavedTranslation,
  upsertTranslateHistory,
} from '../services/translateEngine';
import { desktopBridge } from '../services/desktopBridge';

export interface TranslateViewProps {
  data: TranslateHubData;
  focusInputNonce?: number;
  onUpdateData: (updater: (prev: TranslateHubData) => TranslateHubData) => void;
  onSendToSparkCapture?: (payload: {
    sourceText: string;
    translatedText: string;
    sourceLangLabel: string;
    targetLangLabel: string;
    sourceTranslit?: string;
    targetTranslit?: string;
    langTag: string;
  }) => void;
  onShowMessage?: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
}

type BottomDrawerMode = 'NONE' | 'HISTORY' | 'SAVED';

export const TranslateView: React.FC<TranslateViewProps> = React.memo(
  ({
    data,
    focusInputNonce = 0,
    onUpdateData,
    onSendToSparkCapture,
    onShowMessage,
  }) => {
    const [sourceText, setSourceText] = useState('');
    const [result, setResult] = useState<TranslateResultPayload | null>(null);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);
    const [speakingSide, setSpeakingSide] = useState<'SOURCE' | 'TARGET' | string | null>(null);
    const [slowSpeechNext, setSlowSpeechNext] = useState<{ side: string; at: number } | null>(null);

    // Bottom drawers (History & Saved Phrasebook — Google Translate style)
    const [drawerMode, setDrawerMode] = useState<BottomDrawerMode>('NONE');
    const [drawerSearch, setDrawerSearch] = useState('');
    const [savedLangFilter, setSavedLangFilter] = useState<'ALL' | TranslateLangCode>('ALL');

    const inputRef = useRef<HTMLTextAreaElement | null>(null);
    const abortRef = useRef<AbortController | null>(null);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const historyCommitTimerRef = useRef<number | null>(null);
    const latestReqIdRef = useRef(0);

    const sourceLang = data.sourceLang;
    const targetLang = data.targetLang;

    // Focus input when opened via Alt+9
    useEffect(() => {
      if (focusInputNonce > 0) {
        window.setTimeout(() => inputRef.current?.focus(), 40);
      }
    }, [focusInputNonce]);

    // Auto-grow source textarea cleanly
    useEffect(() => {
      const el = inputRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(420, Math.max(150, el.scrollHeight))}px`;
    }, [sourceText]);

    // Cleanup audio & timers on unmount
    useEffect(() => {
      return () => {
        abortRef.current?.abort();
        if (historyCommitTimerRef.current) window.clearTimeout(historyCommitTimerRef.current);
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        try {
          window.speechSynthesis?.cancel();
        } catch {
          // ignore
        }
      };
    }, []);

    const stopAudio = useCallback(() => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      try {
        window.speechSynthesis?.cancel();
      } catch {
        // ignore
      }
      setSpeakingSide(null);
    }, []);

    const speakText = useCallback(
      (sideKey: string, text: string, lang: TranslateLangCode) => {
        const clean = text.trim();
        if (!clean) return;

        // If already speaking this exact side, stop cleanly
        if (speakingSide === sideKey) {
          stopAudio();
          return;
        }
        stopAudio();

        // Google Translate behavior: clicking Listen a 2nd time within 6s plays slowly (0.72x)!
        const now = Date.now();
        const useSlow =
          Boolean(slowSpeechNext && slowSpeechNext.side === sideKey && now - slowSpeechNext.at < 6500);
        setSlowSpeechNext(useSlow ? null : { side: sideKey, at: now });
        const rate = useSlow ? 0.72 : 1.0;

        setSpeakingSide(sideKey);

        const fallbackWebSpeech = () => {
          try {
            if (typeof window === 'undefined' || !window.speechSynthesis) {
              setSpeakingSide(null);
              return;
            }
            window.speechSynthesis.cancel();
            const utter = new SpeechSynthesisUtterance(clean.slice(0, 500));
            utter.lang = TRANSLATE_LANG_META[lang].speechLang;
            utter.rate = rate;
            utter.onend = () => setSpeakingSide((curr) => (curr === sideKey ? null : curr));
            utter.onerror = () => setSpeakingSide((curr) => (curr === sideKey ? null : curr));
            window.speechSynthesis.speak(utter);
          } catch {
            setSpeakingSide(null);
          }
        };

        // Try authentic Google TTS via local daemon first (first 190 chars for crisp playback)
        const ttsUrl = desktopBridge.getTranslateTtsUrl(lang, clean.slice(0, 190));
        const audio = new Audio(ttsUrl);
        audio.playbackRate = rate;
        audioRef.current = audio;

        audio.onended = () => {
          if (audioRef.current === audio) audioRef.current = null;
          setSpeakingSide((curr) => (curr === sideKey ? null : curr));
        };
        audio.onerror = () => {
          if (audioRef.current === audio) audioRef.current = null;
          fallbackWebSpeech();
        };

        audio.play().catch(() => {
          if (audioRef.current === audio) audioRef.current = null;
          fallbackWebSpeech();
        });
      },
      [speakingSide, slowSpeechNext, stopAudio]
    );

    // Core real-time translation runner
    const runTranslate = useCallback(
      async (
        textToTranslate: string,
        sl: TranslateSourceLang,
        tl: TranslateLangCode,
        commitHistoryDelayMs: number = 1400
      ) => {
        const clean = textToTranslate.trim();
        if (historyCommitTimerRef.current) {
          window.clearTimeout(historyCommitTimerRef.current);
          historyCommitTimerRef.current = null;
        }
        if (!clean) {
          abortRef.current?.abort();
          setResult(null);
          setErrorMsg(null);
          setIsLoading(false);
          return;
        }

        // If user explicitly picked identical source & target (not auto), just mirror
        if (sl !== 'auto' && sl === tl) {
          setResult({
            ok: true,
            translatedText: clean,
            detectedSourceLang: sl,
            engine: 'google',
          });
          setErrorMsg(null);
          setIsLoading(false);
          return;
        }

        abortRef.current?.abort();
        const controller = new AbortController();
        abortRef.current = controller;
        const reqId = ++latestReqIdRef.current;

        setIsLoading(true);
        setErrorMsg(null);

        const res = await desktopBridge.translateText({
          text: clean,
          sourceLang: sl,
          targetLang: tl,
          signal: controller.signal,
        });

        if (controller.signal.aborted || reqId !== latestReqIdRef.current) return;

        setIsLoading(false);
        if (!res.ok) {
          setErrorMsg(res.error || 'Không dịch được nội dung lúc này. Vui lòng thử lại.');
          return;
        }

        setResult(res);
        setErrorMsg(null);

        // Save to translation history only after user pauses briefly (avoids cluttering history mid-typing!)
        if (res.translatedText && res.translatedText.toLowerCase() !== clean.toLowerCase()) {
          historyCommitTimerRef.current = window.setTimeout(() => {
            onUpdateData((prev) => ({
              ...prev,
              history: upsertTranslateHistory(prev.history, {
                sourceLang: sl,
                targetLang: tl,
                detectedSourceLang: res.detectedSourceLang,
                sourceText: clean,
                translatedText: res.translatedText,
                sourceTranslit: res.sourceTranslit,
                targetTranslit: res.targetTranslit,
              }),
            }));
          }, commitHistoryDelayMs);
        }
      },
      [onUpdateData]
    );

    // Debounced live translation as user types or changes language pair
    useEffect(() => {
      const clean = sourceText.trim();
      if (!clean) {
        abortRef.current?.abort();
        setResult(null);
        setErrorMsg(null);
        setIsLoading(false);
        return;
      }
      const timer = window.setTimeout(() => {
        void runTranslate(sourceText, sourceLang, targetLang, 1400);
      }, 300);
      return () => window.clearTimeout(timer);
    }, [sourceText, sourceLang, targetLang, runTranslate]);

    // Language switchers (Google Translate smart auto-swap when selecting identical lang)
    const handleSelectSourceLang = useCallback(
      (nextSource: TranslateSourceLang) => {
        onUpdateData((prev) => {
          if (nextSource !== 'auto' && nextSource === prev.targetLang) {
            const fallbackTarget: TranslateLangCode =
              prev.sourceLang !== 'auto'
                ? prev.sourceLang
                : nextSource === 'vi'
                ? 'en'
                : 'vi';
            return {
              ...prev,
              sourceLang: nextSource,
              targetLang: fallbackTarget,
            };
          }
          return { ...prev, sourceLang: nextSource };
        });
      },
      [onUpdateData]
    );

    const handleSelectTargetLang = useCallback(
      (nextTarget: TranslateLangCode) => {
        onUpdateData((prev) => {
          if (prev.sourceLang !== 'auto' && prev.sourceLang === nextTarget) {
            return {
              ...prev,
              sourceLang: prev.targetLang,
              targetLang: nextTarget,
            };
          }
          return { ...prev, targetLang: nextTarget };
        });
      },
      [onUpdateData]
    );

    const handleSwapLanguages = useCallback(() => {
      const effectiveSource: TranslateLangCode =
        sourceLang === 'auto'
          ? result?.detectedSourceLang || guessLanguageLocally(sourceText) || (targetLang === 'vi' ? 'en' : 'vi')
          : sourceLang;

      if (effectiveSource === targetLang) return;

      const nextSource: TranslateLangCode = targetLang;
      const nextTarget: TranslateLangCode = effectiveSource;

      onUpdateData((prev) => ({
        ...prev,
        sourceLang: nextSource,
        targetLang: nextTarget,
      }));

      if (result?.translatedText) {
        setSourceText(result.translatedText);
      }
    }, [sourceLang, targetLang, result, sourceText, onUpdateData]);

    // Shortcut Ctrl+Shift+X to swap languages instantly
    useEffect(() => {
      const onKey = (e: KeyboardEvent) => {
        if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'x') {
          e.preventDefault();
          handleSwapLanguages();
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [handleSwapLanguages]);

    const handleCopy = useCallback((key: string, text: string) => {
      if (!text.trim()) return;
      try {
        void navigator.clipboard.writeText(text);
        setCopiedKey(key);
        window.setTimeout(() => setCopiedKey((curr) => (curr === key ? null : curr)), 1600);
      } catch {
        // ignore
      }
    }, []);

    const handlePasteFromClipboard = useCallback(async () => {
      try {
        const clip = await navigator.clipboard.readText();
        if (clip && clip.trim()) {
          setSourceText(clip.slice(0, TRANSLATE_MAX_CHARS));
          inputRef.current?.focus();
        }
      } catch {
        onShowMessage?.(
          'Không đọc được Clipboard',
          'Hãy bấm trực tiếp vào ô văn bản rồi nhấn Ctrl + V để dán.',
          'info'
        );
      }
    }, [onShowMessage]);

    const effectiveDetectedLang: TranslateLangCode | undefined = useMemo(() => {
      if (sourceLang !== 'auto') return sourceLang;
      return result?.detectedSourceLang || guessLanguageLocally(sourceText) || undefined;
    }, [sourceLang, result?.detectedSourceLang, sourceText]);

    const isCurrentSaved = useMemo(
      () => Boolean(sourceText.trim() && findSavedTranslation(data.saved, sourceText, targetLang)),
      [data.saved, sourceText, targetLang]
    );

    const handleToggleSaveCurrent = useCallback(() => {
      const cleanSrc = sourceText.trim();
      const cleanTr = result?.translatedText?.trim();
      if (!cleanSrc || !cleanTr) return;
      onUpdateData((prev) => {
        const { nextSaved } = toggleSavedTranslation(prev.saved, {
          sourceLang,
          targetLang,
          detectedSourceLang: result?.detectedSourceLang,
          sourceText: cleanSrc,
          translatedText: cleanTr,
          sourceTranslit: result?.sourceTranslit,
          targetTranslit: result?.targetTranslit,
        });
        return { ...prev, saved: nextSaved };
      });
    }, [sourceText, result, sourceLang, targetLang, onUpdateData]);

    const handleLoadHistoryItem = useCallback(
      (item: TranslateHistoryItem) => {
        onUpdateData((prev) => ({
          ...prev,
          sourceLang: item.detectedSourceLang || item.sourceLang,
          targetLang: item.targetLang,
        }));
        setSourceText(item.sourceText);
        setResult({
          ok: true,
          translatedText: item.translatedText,
          detectedSourceLang: item.detectedSourceLang,
          sourceTranslit: item.sourceTranslit,
          targetTranslit: item.targetTranslit,
          engine: 'google',
        });
        setDrawerMode('NONE');
        window.setTimeout(() => inputRef.current?.focus(), 30);
      },
      [onUpdateData]
    );

    const filteredDrawerItems = useMemo(() => {
      const list = drawerMode === 'SAVED' ? data.saved : data.history;
      const q = drawerSearch.trim().toLowerCase();
      return list.filter((it) => {
        if (drawerMode === 'SAVED' && savedLangFilter !== 'ALL') {
          const srcResolved = it.detectedSourceLang || (it.sourceLang !== 'auto' ? it.sourceLang : undefined);
          if (srcResolved !== savedLangFilter && it.targetLang !== savedLangFilter) {
            return false;
          }
        }
        if (!q) return true;
        return (
          it.sourceText.toLowerCase().includes(q) ||
          it.translatedText.toLowerCase().includes(q) ||
          (it.sourceTranslit || '').toLowerCase().includes(q) ||
          (it.targetTranslit || '').toLowerCase().includes(q)
        );
      });
    }, [drawerMode, data.saved, data.history, drawerSearch, savedLangFilter]);

    const sameLanguageAsTarget =
      sourceLang === 'auto' &&
      Boolean(sourceText.trim()) &&
      effectiveDetectedLang === targetLang;

    const textLengthClass =
      sourceText.length > 260 ? 'is-long' : sourceText.length > 100 ? 'is-medium' : 'is-short';

    const hasDetailsPanel = Boolean(
      result &&
        ((result.dict && result.dict.length > 0) ||
          (result.definitions && result.definitions.length > 0) ||
          (result.examples && result.examples.length > 0))
    );

    return (
      <div className="gt-root">
        {/* ═══ TOP GOOGLE TRANSLATE HEADER + QUICK PAIRS ═══ */}
        <header className="gt-topbar">
          <div className="gt-brand">
            <div className="gt-brand-logo">
              <Languages size={20} />
            </div>
            <div>
              <div className="gt-brand-title">
                <span>Dịch Nhanh</span>
                <span className="gt-brand-badge">5 NGÔN NGỮ • ALT+9</span>
              </div>
              <div className="gt-brand-sub">
                Trung 🇨🇳 • Anh 🇬🇧 • Việt 🇻🇳 • Nhật 🇯🇵 • Hàn 🇰🇷 — Dịch tức thì, Pinyin/Romaji, Từ điển &amp; Phát âm chuẩn
              </div>
            </div>
          </div>

          <div className="gt-quick-pairs">
            {TRANSLATE_QUICK_PAIRS.map((pair) => {
              const isActive =
                sourceLang === pair.sourceLang && targetLang === pair.targetLang;
              return (
                <button
                  key={pair.id}
                  type="button"
                  className={`gt-pair-chip ${isActive ? 'is-active' : ''}`}
                  onClick={() =>
                    onUpdateData((prev) => ({
                      ...prev,
                      sourceLang: pair.sourceLang,
                      targetLang: pair.targetLang,
                    }))
                  }
                >
                  {pair.label}
                </button>
              );
            })}
          </div>
        </header>

        {/* ═══ ICONIC 2-PANE GOOGLE TRANSLATE BOARD ═══ */}
        <section className="gt-board">
          {/* Top Unified Language Tab Bar */}
          <div className="gt-lang-bar">
            {/* Source Languages */}
            <div className="gt-lang-tabs is-source" role="tablist" aria-label="Ngôn ngữ nguồn">
              <button
                type="button"
                role="tab"
                aria-selected={sourceLang === 'auto'}
                className={`gt-lang-tab ${sourceLang === 'auto' ? 'is-active' : ''}`}
                onClick={() => handleSelectSourceLang('auto')}
              >
                <Sparkles size={13} />
                <span>
                  {sourceLang === 'auto' && effectiveDetectedLang && sourceText.trim()
                    ? `${TRANSLATE_LANG_META[effectiveDetectedLang].label} — Đã phát hiện`
                    : 'Phát hiện ngôn ngữ'}
                </span>
              </button>

              {TRANSLATE_LANG_ORDER.map((code) => {
                const meta = TRANSLATE_LANG_META[code];
                return (
                  <button
                    key={`src-${code}`}
                    type="button"
                    role="tab"
                    aria-selected={sourceLang === code}
                    className={`gt-lang-tab ${sourceLang === code ? 'is-active' : ''}`}
                    onClick={() => handleSelectSourceLang(code)}
                  >
                    <span className="gt-flag">{meta.flag}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Center Swap Button */}
            <button
              type="button"
              className="gt-swap-btn"
              onClick={handleSwapLanguages}
              title="Đảo chiều ngôn ngữ (Ctrl + Shift + X)"
            >
              <ArrowLeftRight size={17} />
            </button>

            {/* Target Languages */}
            <div className="gt-lang-tabs is-target" role="tablist" aria-label="Ngôn ngữ đích">
              {TRANSLATE_LANG_ORDER.map((code) => {
                const meta = TRANSLATE_LANG_META[code];
                return (
                  <button
                    key={`tgt-${code}`}
                    type="button"
                    role="tab"
                    aria-selected={targetLang === code}
                    className={`gt-lang-tab ${targetLang === code ? 'is-active' : ''}`}
                    onClick={() => handleSelectTargetLang(code)}
                  >
                    <span className="gt-flag">{meta.flag}</span>
                    <span>{meta.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Loading Progress Hairline */}
          <div className={`gt-progress-bar ${isLoading ? 'is-loading' : ''}`} />

          {/* Dual Input / Output Panes */}
          <div className="gt-panes">
            {/* LEFT PANE: SOURCE INPUT */}
            <div className="gt-pane is-source-pane">
              <div className="gt-pane-editor-wrap">
                <textarea
                  ref={inputRef}
                  className={`gt-source-textarea ${textLengthClass}`}
                  value={sourceText}
                  maxLength={TRANSLATE_MAX_CHARS}
                  onChange={(e) => setSourceText(e.target.value)}
                  placeholder={
                    sourceLang === 'auto'
                      ? 'Nhập hoặc dán văn bản (Trung, Anh, Việt, Nhật, Hàn)...'
                      : TRANSLATE_LANG_META[sourceLang].placeholder
                  }
                  spellCheck={false}
                />
                {sourceText && (
                  <button
                    type="button"
                    className="gt-clear-btn"
                    onClick={() => {
                      stopAudio();
                      setSourceText('');
                      setResult(null);
                      setErrorMsg(null);
                      inputRef.current?.focus();
                    }}
                    title="Xóa văn bản nguồn"
                  >
                    <X size={18} />
                  </button>
                )}
              </div>

              {/* Source Transliteration (Pinyin / Romaji / Romanization) */}
              {result?.sourceTranslit && (
                <div className="gt-translit-row">
                  <span className="gt-translit-text">{result.sourceTranslit}</span>
                  <button
                    type="button"
                    className="gt-mini-icon-btn"
                    onClick={() => handleCopy('src-translit', result.sourceTranslit!)}
                    title="Sao chép phiên âm"
                  >
                    {copiedKey === 'src-translit' ? <Check size={12} /> : <Copy size={12} />}
                  </button>
                </div>
              )}

              {/* Did You Mean Spell Suggestion */}
              {result?.spellSuggestion &&
                result.spellSuggestion.toLowerCase() !== sourceText.trim().toLowerCase() && (
                  <div className="gt-spell-bar">
                    <span>Có phải ý bạn là:</span>
                    <button
                      type="button"
                      className="gt-spell-link"
                      onClick={() => setSourceText(result.spellSuggestion!)}
                    >
                      {result.spellSuggestion}
                    </button>
                  </div>
                )}

              {/* Bottom Source Controls */}
              <div className="gt-pane-footer">
                <div className="gt-pane-actions">
                  <button
                    type="button"
                    className={`gt-tool-icon-btn ${speakingSide === 'SOURCE' ? 'is-speaking' : ''}`}
                    disabled={!sourceText.trim()}
                    onClick={() =>
                      speakText(
                        'SOURCE',
                        sourceText,
                        effectiveDetectedLang || (sourceLang !== 'auto' ? sourceLang : 'en')
                      )
                    }
                    title="Nghe phát âm văn bản gốc (Bấm lần 2 trong 6 giây để nghe chậm 0.72×)"
                  >
                    {speakingSide === 'SOURCE' ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    <span>
                      {speakingSide === 'SOURCE'
                        ? 'Dừng'
                        : slowSpeechNext?.side === 'SOURCE'
                        ? 'Nghe chậm'
                        : 'Nghe'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="gt-tool-icon-btn"
                    onClick={() => void handlePasteFromClipboard()}
                    title="Dán nhanh văn bản từ Clipboard"
                  >
                    <ClipboardPaste size={15} />
                    <span>Dán nhanh</span>
                  </button>
                </div>

                <span className="gt-char-counter">
                  {sourceText.length.toLocaleString('vi-VN')} / {TRANSLATE_MAX_CHARS.toLocaleString('vi-VN')}
                </span>
              </div>
            </div>

            {/* RIGHT PANE: TRANSLATION OUTPUT */}
            <div className="gt-pane is-target-pane">
              <div className="gt-output-body">
                {errorMsg ? (
                  <div className="gt-error-box">
                    <span>⚠️ {errorMsg}</span>
                    <button
                      type="button"
                      className="gt-retry-btn"
                      onClick={() => void runTranslate(sourceText, sourceLang, targetLang, 1000)}
                    >
                      <RefreshCw size={13} /> Thử lại
                    </button>
                  </div>
                ) : !sourceText.trim() ? (
                  <div className="gt-output-placeholder">Bản dịch</div>
                ) : (
                  <>
                    <div
                      className={`gt-output-text ${textLengthClass} ${
                        isLoading && !result?.translatedText ? 'is-faded' : ''
                      }`}
                    >
                      {result?.translatedText || (isLoading ? 'Đang dịch...' : '')}
                    </div>

                    {/* Smart 1-click redirect when detected lang === target lang */}
                    {sameLanguageAsTarget && (
                      <div className="gt-same-lang-bar">
                        <span>
                          💡 Văn bản đang là <strong>{TRANSLATE_LANG_META[targetLang].label}</strong> — Dịch sang:
                        </span>
                        <div className="gt-same-lang-btns">
                          {TRANSLATE_LANG_ORDER.filter((c) => c !== targetLang).map((code) => (
                            <button
                              key={`redir-${code}`}
                              type="button"
                              className="gt-same-lang-chip"
                              onClick={() => handleSelectTargetLang(code)}
                            >
                              {TRANSLATE_LANG_META[code].flag} {TRANSLATE_LANG_META[code].label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Target Transliteration (Pinyin / Romaji / Romanization) */}
                    {result?.targetTranslit && (
                      <div className="gt-translit-row is-target">
                        <span className="gt-translit-text">{result.targetTranslit}</span>
                        <button
                          type="button"
                          className="gt-mini-icon-btn"
                          onClick={() => handleCopy('tgt-translit', result.targetTranslit!)}
                          title="Sao chép phiên âm bản dịch"
                        >
                          {copiedKey === 'tgt-translit' ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    )}

                    {/* Alternative natural phrasings */}
                    {result?.alternatives && result.alternatives.length > 0 && (
                      <div className="gt-alt-strip">
                        <span className="gt-alt-label">Cách diễn đạt khác:</span>
                        {result.alternatives.map((alt, idx) => (
                          <button
                            key={`alt-${idx}`}
                            type="button"
                            className="gt-alt-chip"
                            onClick={() => handleCopy(`alt-${idx}`, alt)}
                            title="Bấm để sao chép bản dịch thay thế này"
                          >
                            {alt}
                            {copiedKey === `alt-${idx}` && <Check size={11} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Bottom Target Controls */}
              <div className="gt-pane-footer">
                <div className="gt-pane-actions">
                  <button
                    type="button"
                    className={`gt-tool-icon-btn ${speakingSide === 'TARGET' ? 'is-speaking' : ''}`}
                    disabled={!result?.translatedText}
                    onClick={() =>
                      speakText('TARGET', result?.translatedText || '', targetLang)
                    }
                    title="Nghe phát âm bản dịch (Bấm lần 2 trong 6 giây để nghe chậm 0.72×)"
                  >
                    {speakingSide === 'TARGET' ? <VolumeX size={16} /> : <Volume2 size={16} />}
                    <span>
                      {speakingSide === 'TARGET'
                        ? 'Dừng'
                        : slowSpeechNext?.side === 'TARGET'
                        ? 'Nghe chậm'
                        : 'Nghe'}
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`gt-tool-icon-btn ${copiedKey === 'main-output' ? 'is-copied' : ''}`}
                    disabled={!result?.translatedText}
                    onClick={() => handleCopy('main-output', result?.translatedText || '')}
                    title="Sao chép bản dịch"
                  >
                    {copiedKey === 'main-output' ? <Check size={15} /> : <Copy size={15} />}
                    <span>{copiedKey === 'main-output' ? 'Đã chép ✓' : 'Sao chép'}</span>
                  </button>

                  <button
                    type="button"
                    className={`gt-tool-icon-btn ${isCurrentSaved ? 'is-starred' : ''}`}
                    disabled={!result?.translatedText || !sourceText.trim()}
                    onClick={handleToggleSaveCurrent}
                    title={isCurrentSaved ? 'Bỏ lưu khỏi Sổ Từ' : 'Lưu vào Sổ Từ Của Tôi ⭐'}
                  >
                    <Star size={15} fill={isCurrentSaved ? 'currentColor' : 'none'} />
                    <span>{isCurrentSaved ? 'Đã lưu' : 'Lưu'}</span>
                  </button>
                </div>

                {onSendToSparkCapture && result?.translatedText && sourceText.trim() && (
                  <button
                    type="button"
                    className="gt-spark-bridge-btn"
                    onClick={() => {
                      const srcCode = effectiveDetectedLang || (sourceLang !== 'auto' ? sourceLang : 'en');
                      onSendToSparkCapture({
                        sourceText: sourceText.trim(),
                        translatedText: result.translatedText.trim(),
                        sourceLangLabel: TRANSLATE_LANG_META[srcCode].label,
                        targetLangLabel: TRANSLATE_LANG_META[targetLang].label,
                        sourceTranslit: result.sourceTranslit,
                        targetTranslit: result.targetTranslit,
                        langTag:
                          srcCode === 'zh-CN' || targetLang === 'zh-CN'
                            ? 'TiếngTrung'
                            : srcCode === 'en' || targetLang === 'en'
                            ? 'TiếngAnh'
                            : srcCode === 'ja' || targetLang === 'ja'
                            ? 'TiếngNhật'
                            : srcCode === 'ko' || targetLang === 'ko'
                            ? 'TiếngHàn'
                            : 'NgoạiNgữ',
                      });
                    }}
                    title="Đẩy câu / từ hay này sang Mini-App #8 Hộp Bắt Sóng (Alt+8) để ôn lại sau"
                  >
                    <Zap size={13} />
                    <span>Lưu Hộp Bắt Sóng</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* ═══ RICH DICTIONARY, DEFINITIONS & EXAMPLES PANEL (GOOGLE TRANSLATE STYLE) ═══ */}
        {hasDetailsPanel && result && (
          <section className="gt-details-grid">
            {result.dict && result.dict.length > 0 && (
              <div className="gt-detail-card">
                <div className="gt-detail-head">
                  <Bookmark size={15} />
                  <span>
                    Bản dịch khác của <strong>“{sourceText.trim().slice(0, 48)}”</strong>
                  </span>
                </div>
                <div className="gt-dict-groups">
                  {result.dict.map((grp, gIdx) => (
                    <div key={`dict-grp-${gIdx}`} className="gt-dict-group">
                      <div className="gt-dict-pos">{grp.pos}</div>
                      <div className="gt-dict-entries">
                        {grp.entries.length > 0
                          ? grp.entries.map((entry, eIdx) => (
                              <div key={`entry-${eIdx}`} className="gt-dict-row">
                                <button
                                  type="button"
                                  className="gt-dict-word-btn"
                                  onClick={() => handleCopy(`dict-${gIdx}-${eIdx}`, entry.word)}
                                  title="Bấm để sao chép nghĩa này"
                                >
                                  {entry.word}
                                  {copiedKey === `dict-${gIdx}-${eIdx}` && (
                                    <Check size={11} className="gt-dict-copied-ic" />
                                  )}
                                </button>
                                {entry.reverseTranslations.length > 0 && (
                                  <span className="gt-dict-rev">
                                    {entry.reverseTranslations.join(', ')}
                                  </span>
                                )}
                              </div>
                            ))
                          : grp.terms.map((term, tIdx) => (
                              <span key={`term-${tIdx}`} className="gt-dict-term-chip">
                                {term}
                              </span>
                            ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {((result.definitions && result.definitions.length > 0) ||
              (result.examples && result.examples.length > 0)) && (
              <div className="gt-detail-card">
                {result.definitions && result.definitions.length > 0 && (
                  <div className="gt-def-section">
                    <div className="gt-detail-head">
                      <Sparkles size={15} />
                      <span>Định nghĩa chi tiết</span>
                    </div>
                    {result.definitions.map((dg, idx) => (
                      <div key={`def-grp-${idx}`} className="gt-dict-group">
                        <div className="gt-dict-pos">{dg.pos}</div>
                        <ol className="gt-def-list">
                          {dg.entries.map((d, dIdx) => (
                            <li key={`def-${dIdx}`}>
                              <div className="gt-def-gloss">{d.gloss}</div>
                              {d.example && (
                                <div className="gt-def-example">“{d.example}”</div>
                              )}
                            </li>
                          ))}
                        </ol>
                      </div>
                    ))}
                  </div>
                )}

                {result.examples && result.examples.length > 0 && (
                  <div className="gt-examples-section">
                    <div className="gt-detail-head">
                      <Languages size={15} />
                      <span>Ví dụ thực tế</span>
                    </div>
                    <ul className="gt-example-list">
                      {result.examples.map((ex, idx) => (
                        <li key={`ex-${idx}`}>
                          “
                          {parseExampleHighlightSegments(ex).map((seg, sIdx) =>
                            seg.bold ? (
                              <strong key={sIdx}>{seg.text}</strong>
                            ) : (
                              <React.Fragment key={sIdx}>{seg.text}</React.Fragment>
                            )
                          )}
                          ”
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </section>
        )}

        {/* ═══ ICONIC GOOGLE TRANSLATE CIRCLE BUTTONS: LỊCH SỬ & ĐÃ LƯU ═══ */}
        <div className="gt-circle-actions">
          <button
            type="button"
            className={`gt-circle-btn ${drawerMode === 'HISTORY' ? 'is-active' : ''}`}
            onClick={() => {
              setDrawerSearch('');
              setDrawerMode((curr) => (curr === 'HISTORY' ? 'NONE' : 'HISTORY'));
            }}
          >
            <span className="gt-circle-orb">
              <History size={20} />
            </span>
            <span className="gt-circle-label">Lịch sử ({data.history.length})</span>
          </button>

          <button
            type="button"
            className={`gt-circle-btn ${drawerMode === 'SAVED' ? 'is-active' : ''}`}
            onClick={() => {
              setDrawerSearch('');
              setDrawerMode((curr) => (curr === 'SAVED' ? 'NONE' : 'SAVED'));
            }}
          >
            <span className="gt-circle-orb is-saved">
              <Star size={20} />
            </span>
            <span className="gt-circle-label">Đã lưu ({data.saved.length})</span>
          </button>
        </div>

        {/* ═══ HISTORY / SAVED PHRASEBOOK DRAWER PANEL ═══ */}
        {drawerMode !== 'NONE' && (
          <section className="gt-drawer-panel">
            <div className="gt-drawer-head">
              <div className="gt-drawer-title">
                {drawerMode === 'SAVED' ? (
                  <>
                    <Star size={16} color="#fbbf24" />
                    <h3>Sổ Từ &amp; Câu Đã Lưu ({data.saved.length})</h3>
                  </>
                ) : (
                  <>
                    <History size={16} color="#38bdf8" />
                    <h3>Lịch Sử Dịch Gần Đây ({data.history.length})</h3>
                  </>
                )}
              </div>

              <div className="gt-drawer-controls">
                <div className="gt-drawer-search">
                  <Search size={14} />
                  <input
                    type="text"
                    value={drawerSearch}
                    onChange={(e) => setDrawerSearch(e.target.value)}
                    placeholder="Tìm từ, câu dịch hoặc phiên âm..."
                  />
                  {drawerSearch && (
                    <button
                      type="button"
                      className="gt-mini-icon-btn"
                      onClick={() => setDrawerSearch('')}
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {drawerMode === 'HISTORY' && data.history.length > 0 && (
                  <button
                    type="button"
                    className="gt-drawer-clear-btn"
                    onClick={() =>
                      onUpdateData((prev) => ({ ...prev, history: [] }))
                    }
                  >
                    <Trash2 size={13} /> Xóa lịch sử
                  </button>
                )}

                <button
                  type="button"
                  className="gt-mini-icon-btn"
                  onClick={() => setDrawerMode('NONE')}
                  title="Đóng bảng này"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {drawerMode === 'SAVED' && (
              <div className="gt-saved-lang-filter">
                <button
                  type="button"
                  className={`gt-pair-chip ${savedLangFilter === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setSavedLangFilter('ALL')}
                >
                  Tất cả
                </button>
                {TRANSLATE_LANG_ORDER.map((code) => (
                  <button
                    key={`sf-${code}`}
                    type="button"
                    className={`gt-pair-chip ${savedLangFilter === code ? 'is-active' : ''}`}
                    onClick={() =>
                      setSavedLangFilter((curr) => (curr === code ? 'ALL' : code))
                    }
                  >
                    {TRANSLATE_LANG_META[code].flag} {TRANSLATE_LANG_META[code].label}
                  </button>
                ))}
              </div>
            )}

            {filteredDrawerItems.length === 0 ? (
              <div className="gt-drawer-empty">
                {drawerMode === 'SAVED'
                  ? 'Chưa có từ/câu nào được lưu. Bấm biểu tượng ⭐ Lưu ở ô bản dịch để xây dựng sổ từ riêng của bạn!'
                  : 'Chưa có lịch sử dịch nào khớp từ khóa.'}
              </div>
            ) : (
              <div className="gt-drawer-list">
                {filteredDrawerItems.map((item) => {
                  const srcCode =
                    item.detectedSourceLang ||
                    (item.sourceLang !== 'auto' ? item.sourceLang : undefined);
                  const srcLabel = srcCode
                    ? `${TRANSLATE_LANG_META[srcCode].flag} ${TRANSLATE_LANG_META[srcCode].shortLabel}`
                    : '✨ Tự nhận';
                  const tgtMeta = TRANSLATE_LANG_META[item.targetLang];
                  const isItemStarred = Boolean(
                    findSavedTranslation(data.saved, item.sourceText, item.targetLang)
                  );

                  return (
                    <div key={item.id} className="gt-drawer-item">
                      <button
                        type="button"
                        className="gt-drawer-item-main"
                        onClick={() => handleLoadHistoryItem(item)}
                        title="Bấm để nạp lại vào khung dịch"
                      >
                        <div className="gt-drawer-pair">
                          {srcLabel} → {tgtMeta.flag} {tgtMeta.shortLabel}
                        </div>
                        <div className="gt-drawer-src">{item.sourceText}</div>
                        <div className="gt-drawer-tr">{item.translatedText}</div>
                        {(item.sourceTranslit || item.targetTranslit) && (
                          <div className="gt-drawer-translit">
                            {item.sourceTranslit || item.targetTranslit}
                          </div>
                        )}
                      </button>

                      <div className="gt-drawer-item-actions">
                        <button
                          type="button"
                          className={`gt-mini-icon-btn ${
                            speakingSide === `item-${item.id}` ? 'is-speaking' : ''
                          }`}
                          onClick={() =>
                            speakText(`item-${item.id}`, item.translatedText, item.targetLang)
                          }
                          title="Nghe phát âm bản dịch"
                        >
                          <Volume2 size={14} />
                        </button>
                        <button
                          type="button"
                          className="gt-mini-icon-btn"
                          onClick={() => handleCopy(`item-${item.id}`, item.translatedText)}
                          title="Sao chép bản dịch"
                        >
                          {copiedKey === `item-${item.id}` ? (
                            <Check size={14} />
                          ) : (
                            <Copy size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          className={`gt-mini-icon-btn ${isItemStarred ? 'is-starred' : ''}`}
                          onClick={() =>
                            onUpdateData((prev) => ({
                              ...prev,
                              saved: toggleSavedTranslation(prev.saved, {
                                sourceLang: item.sourceLang,
                                targetLang: item.targetLang,
                                detectedSourceLang: item.detectedSourceLang,
                                sourceText: item.sourceText,
                                translatedText: item.translatedText,
                                sourceTranslit: item.sourceTranslit,
                                targetTranslit: item.targetTranslit,
                              }).nextSaved,
                            }))
                          }
                          title={isItemStarred ? 'Bỏ lưu sao' : 'Lưu vào Sổ Từ ⭐'}
                        >
                          <Star size={14} fill={isItemStarred ? 'currentColor' : 'none'} />
                        </button>
                        {drawerMode === 'HISTORY' && (
                          <button
                            type="button"
                            className="gt-mini-icon-btn is-danger"
                            onClick={() =>
                              onUpdateData((prev) => ({
                                ...prev,
                                history: prev.history.filter((h) => h.id !== item.id),
                              }))
                            }
                            title="Xóa khỏi lịch sử"
                          >
                            <Trash2 size={13} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    );
  }
);

TranslateView.displayName = 'TranslateView';
