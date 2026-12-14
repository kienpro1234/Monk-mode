// Mini-App #9: Google Dịch Nhanh 5 Ngôn Ngữ (Trung • Anh • Việt • Nhật • Hàn)
// Pure engine: language metadata, local language hints, history/saved management & safe example parsing.

import type {
  TranslateHistoryItem,
  TranslateHubData,
  TranslateLangCode,
  TranslateSourceLang,
} from '../types/models';

export interface TranslateLangMeta {
  code: TranslateLangCode;
  label: string;
  shortLabel: string;
  nativeName: string;
  flag: string;
  speechLang: string;
  ttsCode: string;
  color: string;
  placeholder: string;
}

export const TRANSLATE_LANG_ORDER: TranslateLangCode[] = [
  'vi',
  'zh-CN',
  'en',
  'ja',
  'ko',
];

export const TRANSLATE_LANG_META: Record<TranslateLangCode, TranslateLangMeta> = {
  vi: {
    code: 'vi',
    label: 'Tiếng Việt',
    shortLabel: 'Việt',
    nativeName: 'Tiếng Việt',
    flag: '🇻🇳',
    speechLang: 'vi-VN',
    ttsCode: 'vi',
    color: '#ef4444',
    placeholder: 'Nhập văn bản tiếng Việt cần dịch...',
  },
  'zh-CN': {
    code: 'zh-CN',
    label: 'Tiếng Trung',
    shortLabel: 'Trung',
    nativeName: '中文 (简体)',
    flag: '🇨🇳',
    speechLang: 'zh-CN',
    ttsCode: 'zh-CN',
    color: '#f59e0b',
    placeholder: '输入中文内容 (VD: 学习中文很有趣)...',
  },
  en: {
    code: 'en',
    label: 'Tiếng Anh',
    shortLabel: 'Anh',
    nativeName: 'English',
    flag: '🇬🇧',
    speechLang: 'en-US',
    ttsCode: 'en',
    color: '#38bdf8',
    placeholder: 'Enter English text to translate...',
  },
  ja: {
    code: 'ja',
    label: 'Tiếng Nhật',
    shortLabel: 'Nhật',
    nativeName: '日本語',
    flag: '🇯🇵',
    speechLang: 'ja-JP',
    ttsCode: 'ja',
    color: '#f472b6',
    placeholder: '日本語のテキストを入力してください...',
  },
  ko: {
    code: 'ko',
    label: 'Tiếng Hàn',
    shortLabel: 'Hàn',
    nativeName: '한국어',
    flag: '🇰🇷',
    speechLang: 'ko-KR',
    ttsCode: 'ko',
    color: '#a78bfa',
    placeholder: '번역할 한국어 텍스트를 입력하세요...',
  },
};

export interface TranslateQuickPair {
  id: string;
  label: string;
  sourceLang: TranslateSourceLang;
  targetLang: TranslateLangCode;
}

export const TRANSLATE_QUICK_PAIRS: TranslateQuickPair[] = [
  { id: 'auto-vi', label: '✨ Tự nhận → 🇻🇳 Việt', sourceLang: 'auto', targetLang: 'vi' },
  { id: 'zh-vi', label: '🇨🇳 Trung → 🇻🇳 Việt', sourceLang: 'zh-CN', targetLang: 'vi' },
  { id: 'vi-zh', label: '🇻🇳 Việt → 🇨🇳 Trung', sourceLang: 'vi', targetLang: 'zh-CN' },
  { id: 'en-vi', label: '🇬🇧 Anh → 🇻🇳 Việt', sourceLang: 'en', targetLang: 'vi' },
  { id: 'vi-en', label: '🇻🇳 Việt → 🇬🇧 Anh', sourceLang: 'vi', targetLang: 'en' },
  { id: 'ja-vi', label: '🇯🇵 Nhật → 🇻🇳 Việt', sourceLang: 'ja', targetLang: 'vi' },
  { id: 'ko-vi', label: '🇰🇷 Hàn → 🇻🇳 Việt', sourceLang: 'ko', targetLang: 'vi' },
  { id: 'zh-en', label: '🇨🇳 Trung → 🇬🇧 Anh', sourceLang: 'zh-CN', targetLang: 'en' },
];

export const TRANSLATE_MAX_CHARS = 5000;

export function isSupportedTranslateLang(code: unknown): code is TranslateLangCode {
  return (
    code === 'vi' ||
    code === 'zh-CN' ||
    code === 'en' ||
    code === 'ja' ||
    code === 'ko'
  );
}

export function normalizeDetectedLangCode(raw?: string | null): TranslateLangCode | undefined {
  if (!raw) return undefined;
  const lower = String(raw).trim().toLowerCase();
  if (lower === 'vi' || lower.startsWith('vi-')) return 'vi';
  if (lower === 'zh' || lower.startsWith('zh-')) return 'zh-CN';
  if (lower === 'en' || lower.startsWith('en-')) return 'en';
  if (lower === 'ja' || lower.startsWith('ja-')) return 'ja';
  if (lower === 'ko' || lower.startsWith('ko-')) return 'ko';
  return undefined;
}

/**
 * Fast local Unicode script detector for instant visual feedback & auto-target suggestions.
 */
export function guessLanguageLocally(text: string): TranslateLangCode | null {
  const s = text.trim();
  if (!s) return null;
  if (/[\uAC00-\uD7AF\u1100-\u11FF\u3130-\u318F]/.test(s)) return 'ko';
  if (/[\u3040-\u309F\u30A0-\u30FF]/.test(s)) return 'ja';
  if (/[\u4E00-\u9FFF\u3400-\u4DBF]/.test(s)) return 'zh-CN';
  if (
    /[ăâđêôơưàáạảãằắặẳẵầấậẩẫèéẹẻẽềếệểễìíịỉĩòóọỏõồốộổỗờớợởỡùúụủũừứựửữỳýỵỷỹ]/i.test(s)
  ) {
    return 'vi';
  }
  if (/[a-zA-Z]{2,}/.test(s)) return 'en';
  return null;
}

export function createDefaultTranslateHubData(): TranslateHubData {
  return {
    sourceLang: 'auto',
    targetLang: 'vi',
    history: [],
    saved: [],
  };
}

function normalizeHistoryList(raw: unknown): TranslateHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (it): it is TranslateHistoryItem =>
        Boolean(
          it &&
            typeof it === 'object' &&
            typeof (it as TranslateHistoryItem).id === 'string' &&
            typeof (it as TranslateHistoryItem).sourceText === 'string' &&
            typeof (it as TranslateHistoryItem).translatedText === 'string'
        )
    )
    .map((it) => ({
      id: it.id,
      sourceLang:
        it.sourceLang === 'auto' || isSupportedTranslateLang(it.sourceLang)
          ? it.sourceLang
          : 'auto',
      targetLang: isSupportedTranslateLang(it.targetLang) ? it.targetLang : 'vi',
      detectedSourceLang: normalizeDetectedLangCode(it.detectedSourceLang),
      sourceText: it.sourceText.trim(),
      translatedText: it.translatedText.trim(),
      sourceTranslit:
        typeof it.sourceTranslit === 'string' && it.sourceTranslit.trim()
          ? it.sourceTranslit.trim()
          : undefined,
      targetTranslit:
        typeof it.targetTranslit === 'string' && it.targetTranslit.trim()
          ? it.targetTranslit.trim()
          : undefined,
      createdAt: Number(it.createdAt) || Date.now(),
    }))
    .filter((it) => it.sourceText.length > 0 && it.translatedText.length > 0)
    .sort((a, b) => b.createdAt - a.createdAt);
}

export function normalizeTranslateHubData(
  raw?: Partial<TranslateHubData> | null
): TranslateHubData {
  const base = createDefaultTranslateHubData();
  if (!raw || typeof raw !== 'object') return base;
  return {
    sourceLang:
      raw.sourceLang === 'auto' || isSupportedTranslateLang(raw.sourceLang)
        ? raw.sourceLang
        : 'auto',
    targetLang: isSupportedTranslateLang(raw.targetLang) ? raw.targetLang : 'vi',
    history: normalizeHistoryList(raw.history).slice(0, 100),
    saved: normalizeHistoryList(raw.saved).slice(0, 500),
  };
}

export function upsertTranslateHistory(
  history: TranslateHistoryItem[],
  entry: Omit<TranslateHistoryItem, 'id' | 'createdAt'>,
  maxItems: number = 80
): TranslateHistoryItem[] {
  const cleanSrc = entry.sourceText.trim();
  const cleanTr = entry.translatedText.trim();
  if (!cleanSrc || !cleanTr) return history;

  const key = `${cleanSrc.toLowerCase()}__${entry.targetLang}`;
  const filtered = history.filter(
    (h) => `${h.sourceText.trim().toLowerCase()}__${h.targetLang}` !== key
  );

  const now = Date.now();
  const nextItem: TranslateHistoryItem = {
    ...entry,
    sourceText: cleanSrc,
    translatedText: cleanTr,
    id: `tr-${now}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  };
  return [nextItem, ...filtered].slice(0, maxItems);
}

export function findSavedTranslation(
  saved: TranslateHistoryItem[],
  sourceText: string,
  targetLang: TranslateLangCode
): TranslateHistoryItem | undefined {
  const norm = sourceText.trim().toLowerCase();
  if (!norm) return undefined;
  return saved.find(
    (it) => it.sourceText.trim().toLowerCase() === norm && it.targetLang === targetLang
  );
}

export function toggleSavedTranslation(
  saved: TranslateHistoryItem[],
  entry: Omit<TranslateHistoryItem, 'id' | 'createdAt'>
): { nextSaved: TranslateHistoryItem[]; isNowSaved: boolean } {
  const existing = findSavedTranslation(saved, entry.sourceText, entry.targetLang);
  if (existing) {
    return {
      nextSaved: saved.filter((it) => it.id !== existing.id),
      isNowSaved: false,
    };
  }
  const now = Date.now();
  const created: TranslateHistoryItem = {
    ...entry,
    sourceText: entry.sourceText.trim(),
    translatedText: entry.translatedText.trim(),
    id: `tr-sav-${now}-${Math.random().toString(36).slice(2, 6)}`,
    createdAt: now,
  };
  return {
    nextSaved: [created, ...saved].slice(0, 500),
    isNowSaved: true,
  };
}

export interface ParsedExampleSegment {
  text: string;
  bold: boolean;
}

/**
 * Safely splits Google Translate example sentences containing <b>...</b> tags
 * into structured segments without ever using innerHTML.
 */
export function parseExampleHighlightSegments(rawHtml: string): ParsedExampleSegment[] {
  const cleaned = String(rawHtml || '')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .normalize('NFC');

  const segments: ParsedExampleSegment[] = [];
  const regex = /<b>([\s\S]*?)<\/b>/gi;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = regex.exec(cleaned)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ text: cleaned.slice(lastIndex, m.index).replace(/<[^>]+>/g, ''), bold: false });
    }
    segments.push({ text: m[1].replace(/<[^>]+>/g, ''), bold: true });
    lastIndex = regex.lastIndex;
  }
  if (lastIndex < cleaned.length) {
    segments.push({ text: cleaned.slice(lastIndex).replace(/<[^>]+>/g, ''), bold: false });
  }
  return segments.filter((s) => s.text.length > 0);
}

/**
 * Parses Google Translate GTX JSON (dj=1) into a clean, NFC-normalized TranslateResultPayload.
 */
export function parseGoogleGtxResponse(raw: any): {
  ok: boolean;
  translatedText: string;
  detectedSourceLang?: TranslateLangCode;
  sourceTranslit?: string;
  targetTranslit?: string;
  spellSuggestion?: string;
  alternatives?: string[];
  dict?: Array<{
    pos: string;
    terms: string[];
    entries: Array<{ word: string; reverseTranslations: string[] }>;
  }>;
  definitions?: Array<{
    pos: string;
    entries: Array<{ gloss: string; example?: string }>;
  }>;
  examples?: string[];
  engine: 'google';
} {
  const nfc = (v: unknown): string =>
    typeof v === 'string' ? v.normalize('NFC') : '';

  const sentences: any[] = Array.isArray(raw?.sentences) ? raw.sentences : [];
  const translatedText = sentences
    .filter((s) => typeof s?.trans === 'string')
    .map((s) => nfc(s.trans))
    .join('')
    .trim();

  const sourceTranslit =
    sentences
      .filter((s) => typeof s?.src_translit === 'string' && s.src_translit.trim())
      .map((s) => nfc(s.src_translit).trim())
      .join(' ') || undefined;

  const targetTranslit =
    sentences
      .filter((s) => typeof s?.translit === 'string' && s.translit.trim())
      .map((s) => nfc(s.translit).trim())
      .join(' ') || undefined;

  const detectedSourceLang = normalizeDetectedLangCode(raw?.src);

  let spellSuggestion: string | undefined;
  if (typeof raw?.spell?.spell_res === 'string' && raw.spell.spell_res.trim()) {
    const cleanSpell = nfc(raw.spell.spell_res).replace(/<[^>]+>/g, '').trim();
    if (cleanSpell) spellSuggestion = cleanSpell;
  }

  // Alternative translations (only meaningful for single-segment / short phrases)
  const alternatives: string[] = [];
  if (Array.isArray(raw?.alternative_translations) && raw.alternative_translations.length === 1) {
    const alts = raw.alternative_translations[0]?.alternative;
    if (Array.isArray(alts)) {
      for (const a of alts) {
        const w = nfc(a?.word_postproc).trim();
        if (w && w !== translatedText && !alternatives.includes(w)) {
          alternatives.push(w);
        }
      }
    }
  }

  // Dictionary groups by part of speech
  const dict: Array<{
    pos: string;
    terms: string[];
    entries: Array<{ word: string; reverseTranslations: string[] }>;
  }> = [];
  if (Array.isArray(raw?.dict)) {
    for (const grp of raw.dict.slice(0, 6)) {
      const pos = nfc(grp?.pos).trim();
      const terms = Array.isArray(grp?.terms)
        ? grp.terms.map((t: unknown) => nfc(t).trim()).filter(Boolean)
        : [];
      const entries = Array.isArray(grp?.entry)
        ? grp.entry
            .slice(0, 10)
            .map((e: any) => ({
              word: nfc(e?.word).trim(),
              reverseTranslations: Array.isArray(e?.reverse_translation)
                ? e.reverse_translation
                    .slice(0, 5)
                    .map((r: unknown) => nfc(r).trim())
                    .filter(Boolean)
                : [],
            }))
            .filter((e: any) => e.word.length > 0)
        : [];
      if (pos || entries.length > 0 || terms.length > 0) {
        dict.push({ pos: pos || 'Nghĩa khác', terms, entries });
      }
    }
  }

  // Definitions
  const definitions: Array<{
    pos: string;
    entries: Array<{ gloss: string; example?: string }>;
  }> = [];
  if (Array.isArray(raw?.definitions)) {
    for (const grp of raw.definitions.slice(0, 4)) {
      const pos = nfc(grp?.pos).trim();
      const entries = Array.isArray(grp?.entry)
        ? grp.entry
            .slice(0, 4)
            .map((e: any) => ({
              gloss: nfc(e?.gloss).trim(),
              example: typeof e?.example === 'string' ? nfc(e.example).trim() : undefined,
            }))
            .filter((e: any) => e.gloss.length > 0)
        : [];
      if (entries.length > 0) {
        definitions.push({ pos: pos || 'Định nghĩa', entries });
      }
    }
  }

  // Examples
  const examples: string[] = [];
  if (Array.isArray(raw?.examples?.example)) {
    for (const ex of raw.examples.example.slice(0, 6)) {
      const txt = nfc(ex?.text).trim();
      if (txt && !examples.includes(txt)) examples.push(txt);
    }
  }

  return {
    ok: translatedText.length > 0,
    translatedText,
    detectedSourceLang,
    sourceTranslit,
    targetTranslit,
    spellSuggestion,
    alternatives: alternatives.length > 0 ? alternatives.slice(0, 5) : undefined,
    dict: dict.length > 0 ? dict : undefined,
    definitions: definitions.length > 0 ? definitions : undefined,
    examples: examples.length > 0 ? examples : undefined,
    engine: 'google',
  };
}
