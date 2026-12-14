// Mini-App #8: SparkStream — Hộp Bắt Sóng & Ghi Nhớ Thông Minh (Thay Thế Zalo Cloud)
// Pure engine: instant URL/platform/hashtag parsing, smart auto-classification,
// spaced flashback resurfacing, MindVault promotion & capture analytics.

import type {
  CaptureHubData,
  MindsetDomain,
  MindsetNoteEntity,
  MindsetSourceType,
  SparkCaptureItem,
  SparkCaptureKind,
  SparkCaptureStatus,
  SparkLinkMeta,
  SparkLinkPlatform,
} from '../types/models';
import { shiftDateStr } from './mountainLaws';

/* =========================================================================
   1. METADATA: 6 NHÓM BẮT SÓNG & TRẠNG THÁI NGẤM
   ========================================================================= */

export interface SparkKindMeta {
  id: SparkCaptureKind;
  label: string;
  shortLabel: string;
  icon: string;
  color: string;
  hint: string;
}

export const SPARK_KIND_ORDER: SparkCaptureKind[] = [
  'VIDEO',
  'STORY',
  'MINDSET',
  'QUOTE',
  'IDEA',
  'LINK',
];

export const SPARK_KIND_META: Record<SparkCaptureKind, SparkKindMeta> = {
  VIDEO: {
    id: 'VIDEO',
    label: 'Video / Reel Hay',
    shortLabel: 'Video',
    icon: '🎬',
    color: '#38bdf8',
    hint: 'Facebook Reel, YouTube, TikTok đáng xem lại',
  },
  STORY: {
    id: 'STORY',
    label: 'Câu Chuyện & Bài Học',
    shortLabel: 'Câu chuyện',
    icon: '📖',
    color: '#fbbf24',
    hint: 'Câu chuyện ngụ ngôn, ảnh chụp bài viết, trải nghiệm đời thực',
  },
  MINDSET: {
    id: 'MINDSET',
    label: 'Tư Duy & Góc Nhìn',
    shortLabel: 'Tư duy',
    icon: '💡',
    color: '#a78bfa',
    hint: 'Góc nhìn sắc bén, triết lý sống, bài học ngộ ra',
  },
  QUOTE: {
    id: 'QUOTE',
    label: 'Câu Từ Tâm Đắc',
    shortLabel: 'Câu từ',
    icon: '💬',
    color: '#2dd4bf',
    hint: 'Câu nói hay, câu tiếng Anh / Trung đắt giá muốn nhớ',
  },
  IDEA: {
    id: 'IDEA',
    label: 'Ý Tưởng & Nâng Cấp Bản Thân',
    shortLabel: 'Ý tưởng',
    icon: '⚡',
    color: '#f97316',
    hint: 'Điều muốn rèn luyện, nâng cấp giao tiếp, kỹ năng, hành động ngay',
  },
  LINK: {
    id: 'LINK',
    label: 'Link & Tài Liệu',
    shortLabel: 'Link Web',
    icon: '🔗',
    color: '#10b981',
    hint: 'Bài viết hay, công cụ hoặc tài nguyên mạng',
  },
};

export const SPARK_STATUS_META: Record<
  SparkCaptureStatus,
  { label: string; icon: string; color: string }
> = {
  INBOX: { label: 'Mới bắt', icon: '📥', color: '#38bdf8' },
  REVIEWED: { label: 'Đã xem lại', icon: '👀', color: '#fbbf24' },
  MASTERED: { label: 'Đã ngấm', icon: '💎', color: '#10b981' },
};

export const SPARK_PLATFORM_META: Record<
  SparkLinkPlatform,
  { label: string; icon: string; color: string }
> = {
  FACEBOOK: { label: 'Facebook', icon: '📘', color: '#3b82f6' },
  YOUTUBE: { label: 'YouTube', icon: '▶️', color: '#ef4444' },
  TIKTOK: { label: 'TikTok', icon: '🎵', color: '#ec4899' },
  INSTAGRAM: { label: 'Instagram', icon: '📸', color: '#f472b6' },
  X: { label: 'X / Twitter', icon: '𝕏', color: '#cbd5e1' },
  WEB: { label: 'Trang Web', icon: '🌐', color: '#10b981' },
};

export const SPARK_DEFAULT_QUICK_TAGS = [
  'TưDuy',
  'GiaoTiếp',
  'CâuChuyện',
  'BàiHọc',
  'VideoHay',
  'CâuTừHay',
  'KỷLuật',
  'SứcKhỏe',
  'TiếngTrung',
  'PhátTriểnBảnThân',
] as const;

/* =========================================================================
   2. DEFAULT & NORMALIZATION
   ========================================================================= */

export function createDefaultCaptureHubData(): CaptureHubData {
  return {
    items: [],
    viewLayout: 'CARDS',
    customTags: [],
    dailyFlashbackReviewedDates: [],
  };
}

export function normalizeCaptureHubData(raw?: Partial<CaptureHubData> | null): CaptureHubData {
  const base = createDefaultCaptureHubData();
  if (!raw || typeof raw !== 'object') return base;

  const items: SparkCaptureItem[] = Array.isArray(raw.items)
    ? raw.items
        .filter((it): it is SparkCaptureItem => Boolean(it && typeof it === 'object' && typeof it.id === 'string'))
        .map((it) => ({
          id: it.id,
          date: typeof it.date === 'string' && it.date ? it.date : new Date(it.createdAt || Date.now()).toISOString().slice(0, 10),
          kind: SPARK_KIND_ORDER.includes(it.kind) ? it.kind : 'MINDSET',
          status:
            it.status === 'INBOX' || it.status === 'REVIEWED' || it.status === 'MASTERED'
              ? it.status
              : 'INBOX',
          title: typeof it.title === 'string' && it.title.trim() ? it.title.trim() : undefined,
          content: typeof it.content === 'string' ? it.content : '',
          takeaway: typeof it.takeaway === 'string' ? it.takeaway : undefined,
          link:
            it.link && typeof it.link === 'object' && typeof it.link.url === 'string'
              ? it.link
              : null,
          imageUris: Array.isArray(it.imageUris)
            ? it.imageUris.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
            : [],
          tags: Array.isArray(it.tags)
            ? Array.from(new Set(it.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0)))
            : [],
          followUps: Array.isArray(it.followUps)
            ? it.followUps.filter((f) => Boolean(f && typeof f.text === 'string' && f.text.trim()))
            : [],
          isPinned: Boolean(it.isPinned),
          isFavorite: Boolean(it.isFavorite),
          reviewCount: Math.max(0, Math.round(Number(it.reviewCount) || 0)),
          lastReviewedAt:
            typeof it.lastReviewedAt === 'number' && Number.isFinite(it.lastReviewedAt)
              ? it.lastReviewedAt
              : undefined,
          promotedToMindsetId:
            typeof it.promotedToMindsetId === 'string' ? it.promotedToMindsetId : undefined,
          createdAt: Number(it.createdAt) || Date.now(),
          updatedAt: Number(it.updatedAt) || Number(it.createdAt) || Date.now(),
        }))
        .sort((a, b) => b.createdAt - a.createdAt)
    : [];

  return {
    items,
    viewLayout: raw.viewLayout === 'ZALO_FEED' ? 'ZALO_FEED' : 'CARDS',
    customTags: Array.isArray(raw.customTags)
      ? Array.from(new Set(raw.customTags.filter((t) => typeof t === 'string' && t.trim().length > 0)))
      : [],
    dailyFlashbackReviewedDates: Array.isArray(raw.dailyFlashbackReviewedDates)
      ? Array.from(new Set(raw.dailyFlashbackReviewedDates.filter((d) => typeof d === 'string')))
      : [],
  };
}

/* =========================================================================
   3. SMART URL, PLATFORM, YOUTUBE THUMBNAIL & HASHTAG PARSER
   ========================================================================= */

const URL_REGEX = /https?:\/\/[^\s<>"{}|\\^`[\]]+/i;
const HASHTAG_REGEX = /(?:^|\s)#([\p{L}\p{N}_-]{2,32})/gu;

export function extractYouTubeVideoId(rawUrl: string): string | undefined {
  try {
    const u = new URL(rawUrl);
    const host = u.hostname.toLowerCase();
    if (host.includes('youtu.be')) {
      const seg = u.pathname.replace(/^\/+/, '').split('/')[0];
      return seg && seg.length >= 8 ? seg : undefined;
    }
    if (host.includes('youtube.com')) {
      const v = u.searchParams.get('v');
      if (v) return v;
      const m = u.pathname.match(/\/(?:shorts|embed|live)\/([A-Za-z0-9_-]{8,15})/);
      if (m?.[1]) return m[1];
    }
  } catch {
    // ignore invalid URL
  }
  return undefined;
}

export function buildInitialLinkMeta(rawUrl: string): SparkLinkMeta {
  const cleanUrl = rawUrl.trim().replace(/[),.;!?]+$/, '');
  let domain = cleanUrl;
  let pathname = '';
  try {
    const u = new URL(cleanUrl);
    domain = u.hostname.replace(/^www\./i, '');
    pathname = u.pathname.toLowerCase();
  } catch {
    // ignore
  }

  let platform: SparkLinkPlatform = 'WEB';
  let platformLabel = domain;
  let youtubeVideoId: string | undefined;
  let thumbnailUrl: string | undefined;

  if (/facebook\.com|fb\.watch|fb\.com/i.test(domain)) {
    platform = 'FACEBOOK';
    if (pathname.includes('/share/r/') || pathname.includes('/reel')) {
      platformLabel = 'Facebook Reel';
    } else if (pathname.includes('/share/v/') || pathname.includes('/watch') || pathname.includes('/videos')) {
      platformLabel = 'Facebook Video';
    } else {
      platformLabel = 'Facebook';
    }
  } else if (/youtube\.com|youtu\.be/i.test(domain)) {
    platform = 'YOUTUBE';
    platformLabel = pathname.includes('/shorts/') ? 'YouTube Shorts' : 'YouTube';
    youtubeVideoId = extractYouTubeVideoId(cleanUrl);
    if (youtubeVideoId) {
      thumbnailUrl = `https://i.ytimg.com/vi/${youtubeVideoId}/hqdefault.jpg`;
    }
  } else if (/tiktok\.com/i.test(domain)) {
    platform = 'TIKTOK';
    platformLabel = 'TikTok Video';
  } else if (/instagram\.com/i.test(domain)) {
    platform = 'INSTAGRAM';
    platformLabel = pathname.includes('/reel') ? 'Instagram Reel' : 'Instagram';
  } else if (/twitter\.com|x\.com/i.test(domain)) {
    platform = 'X';
    platformLabel = 'X (Twitter)';
  }

  return {
    url: cleanUrl,
    domain,
    platform,
    platformLabel,
    youtubeVideoId,
    thumbnailUrl,
  };
}

export function isVideoLink(meta?: SparkLinkMeta | null): boolean {
  if (!meta) return false;
  if (meta.platform === 'YOUTUBE' || meta.platform === 'TIKTOK') return true;
  if (
    meta.platform === 'FACEBOOK' &&
    (/\/share\/[rv]\//i.test(meta.url) || /\/reel|\/watch|\/videos|fb\.watch/i.test(meta.url))
  ) {
    return true;
  }
  if (meta.platform === 'INSTAGRAM' && /\/reel/i.test(meta.url)) return true;
  return false;
}

export interface ParsedQuickCapture {
  cleanedContent: string;
  detectedLink: SparkLinkMeta | null;
  extractedTags: string[];
  suggestedKind: SparkCaptureKind;
}

export function parseQuickCaptureInput(
  rawText: string,
  hasImages: boolean = false
): ParsedQuickCapture {
  const urlMatch = rawText.match(URL_REGEX);
  const detectedLink = urlMatch ? buildInitialLinkMeta(urlMatch[0]) : null;

  const extractedTags: string[] = [];
  let m: RegExpExecArray | null;
  HASHTAG_REGEX.lastIndex = 0;
  while ((m = HASHTAG_REGEX.exec(rawText)) !== null) {
    if (m[1] && !extractedTags.includes(m[1])) {
      extractedTags.push(m[1]);
    }
  }

  // Strip the raw URL from content body if user pasted link + caption so card stays ultra clean
  let cleanedContent = rawText;
  if (urlMatch) {
    cleanedContent = cleanedContent.replace(urlMatch[0], '').trim();
  }
  cleanedContent = cleanedContent.replace(HASHTAG_REGEX, '').replace(/\n{3,}/g, '\n\n').trim();

  // Smart auto-classification
  let suggestedKind: SparkCaptureKind = 'MINDSET';
  const lower = cleanedContent.toLowerCase();

  if (detectedLink && isVideoLink(detectedLink)) {
    suggestedKind = 'VIDEO';
  } else if (detectedLink) {
    suggestedKind = 'LINK';
  } else if (
    /câu chuyện|truyện|ngụ ngôn|bài học|kể rằng|ngày xưa|ngựa|bài viết/i.test(lower) ||
    (hasImages && cleanedContent.length >= 60)
  ) {
    suggestedKind = 'STORY';
  } else if (
    /tập lại|nâng cấp|cần làm|phải làm|kế hoạch|ý tưởng|sẽ làm|chuẩn bị|hành động|thử làm|mua |học /i.test(lower)
  ) {
    suggestedKind = 'IDEA';
  } else if (
    (cleanedContent.length > 0 && cleanedContent.length <= 95 && !cleanedContent.includes('\n')) ||
    /^["“'「]/.test(cleanedContent)
  ) {
    suggestedKind = 'QUOTE';
  }

  return {
    cleanedContent,
    detectedLink,
    extractedTags,
    suggestedKind,
  };
}

/* =========================================================================
   4. SPACED FLASHBACK RESURFACING (ÔN LẠI ĐỂ NGẤM THẬT — THẮNG ZALO 100%)
   ========================================================================= */

export function pickFlashbackItems(
  items: SparkCaptureItem[],
  limit = 5,
  nowMs: number = Date.now()
): SparkCaptureItem[] {
  if (items.length === 0) return [];
  const DAY_MS = 86400000;

  const scored = items.map((item) => {
    const daysSinceCreated = Math.max(0, (nowMs - item.createdAt) / DAY_MS);
    const daysSinceReviewed = item.lastReviewedAt
      ? Math.max(0, (nowMs - item.lastReviewedAt) / DAY_MS)
      : daysSinceCreated + 3;

    // Prioritize items not reviewed recently, favorites, pinned, inbox & wisdom kinds
    let weight = Math.min(30, daysSinceReviewed * 2.2);
    if (item.status === 'INBOX') weight += 12;
    if (item.isFavorite) weight += 10;
    if (item.isPinned) weight += 8;
    if (item.kind === 'STORY' || item.kind === 'MINDSET' || item.kind === 'QUOTE') weight += 5;
    if (item.reviewCount === 0) weight += 9;
    if (item.status === 'MASTERED') weight *= 0.55; // Still resurface occasionally to keep fresh!

    // Small controlled randomness so shuffling feels genuinely inspiring
    weight += Math.random() * 8;
    return { item, weight };
  });

  scored.sort((a, b) => b.weight - a.weight);
  return scored.slice(0, limit).map((s) => s.item);
}

export function getSparkDisplayTitle(item: SparkCaptureItem): string {
  if (item.title && item.title.trim()) return item.title.trim();
  const contentFirstLine = (item.content || '')
    .split('\n')
    .map((s) => s.trim())
    .find(Boolean);
  if (contentFirstLine) {
    return contentFirstLine.length > 84
      ? `${contentFirstLine.slice(0, 81)}...`
      : contentFirstLine;
  }
  if (item.takeaway && item.takeaway.trim()) return item.takeaway.trim();
  if (item.link?.title && item.link.title.trim()) return item.link.title.trim();
  const fuFirstLine = (item.followUps?.[0]?.text || '')
    .split('\n')
    .map((s) => s.trim())
    .find(Boolean);
  if (fuFirstLine) {
    return fuFirstLine.length > 84 ? `${fuFirstLine.slice(0, 81)}...` : fuFirstLine;
  }
  if (item.link?.platformLabel) return item.link.platformLabel;
  return SPARK_KIND_META[item.kind]?.label || 'Ghi chú đã lưu';
}

/* =========================================================================
   5. CROSS-APP BRIDGE: THĂNG HẠNG 1 CHẠM SANG KHO TƯ DUY MINDVAULT (Alt+4)
   ========================================================================= */

export function convertSparkToMindsetNote(item: SparkCaptureItem): MindsetNoteEntity {
  const now = Date.now();
  const baseText = item.content.trim() || item.link?.title || item.title?.trim() || 'Ghi chú từ Hộp Bắt Sóng';
  const firstLine = (item.title?.trim() || baseText.split('\n')[0].trim());
  const title =
    firstLine.length > 72 ? `${firstLine.slice(0, 69)}...` : firstLine || 'Tư duy từ Hộp Bắt Sóng';

  const sourceType: MindsetSourceType =
    item.kind === 'VIDEO' || item.kind === 'LINK'
      ? 'MEDIA'
      : item.kind === 'STORY' || item.kind === 'QUOTE'
      ? 'PERSON'
      : 'SELF_INSIGHT';

  const allTagsLower = item.tags.map((t) => t.toLowerCase()).join(' ');
  let domain: MindsetDomain = 'SELF_PSYCHOLOGY';
  if (/giaotiep|giao tiếp|quan hệ|tình cảm|người/i.test(`${allTagsLower} ${baseText}`)) {
    domain = 'RELATIONSHIPS';
  } else if (/tiền|tài chính|lương|kinh doanh/i.test(`${allTagsLower} ${baseText}`)) {
    domain = 'MONEY_WEALTH';
  } else if (/sức khỏe|boxing|tập|ngủ|thể dục/i.test(`${allTagsLower} ${baseText}`)) {
    domain = 'HEALTH_LIFESTYLE';
  } else if (/kỷ luật|công việc|code|học|sự nghiệp|nghề/i.test(`${allTagsLower} ${baseText}`)) {
    domain = 'CAREER_DISCIPLINE';
  } else if (item.kind === 'STORY' || item.kind === 'QUOTE') {
    domain = 'PHILOSOPHY';
  }

  const followUpSection =
    item.followUps && item.followUps.length > 0
      ? `\n\n--- Ghi chú nối tiếp ---\n${item.followUps.map((f) => `• ${f.text}`).join('\n')}`
      : '';

  const linkDescSection =
    item.link?.description && !baseText.includes(item.link.description)
      ? `\n\nMô tả nguồn: ${item.link.description}`
      : '';

  return {
    id: `mind-spark-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title,
    coreQuote: item.takeaway?.trim() || baseText,
    elaboration: `${baseText}${linkDescSection}${followUpSection}`.trim(),
    actionableTakeaway: item.takeaway?.trim() || undefined,
    sourceType,
    sourceName: item.link?.platformLabel || item.link?.domain || 'Hộp Bắt Sóng (SparkStream)',
    sourceUrl: item.link?.url,
    domain,
    masteryStage: item.status === 'MASTERED' ? 'INTERNALIZED' : 'NEW',
    reviewCount: item.reviewCount,
    lastReviewedDate: item.lastReviewedAt
      ? new Date(item.lastReviewedAt).toISOString().slice(0, 10)
      : undefined,
    tags: Array.from(new Set([...item.tags, 'SparkStream'])),
    isPinned: item.isPinned,
    isFavorite: item.isFavorite,
    imageUris: item.imageUris && item.imageUris.length > 0 ? [...item.imageUris] : undefined,
    createdAt: now,
    updatedAt: now,
  };
}

/* =========================================================================
   6. ANALYTICS & TAG DIRECTORY
   ========================================================================= */

export interface SparkCaptureStats {
  totalItems: number;
  inboxCount: number;
  reviewedCount: number;
  masteredCount: number;
  favoriteCount: number;
  todayCapturedCount: number;
  withImagesCount: number;
  withLinksCount: number;
  flashbackStreakDays: number;
  topTags: Array<{ tag: string; count: number }>;
}

export function computeCaptureStats(data: CaptureHubData, todayStr: string): SparkCaptureStats {
  let inboxCount = 0;
  let reviewedCount = 0;
  let masteredCount = 0;
  let favoriteCount = 0;
  let todayCapturedCount = 0;
  let withImagesCount = 0;
  let withLinksCount = 0;
  const tagCounts = new Map<string, number>();

  for (const it of data.items) {
    if (it.status === 'INBOX') inboxCount++;
    else if (it.status === 'REVIEWED') reviewedCount++;
    else if (it.status === 'MASTERED') masteredCount++;
    if (it.isFavorite || it.isPinned) favoriteCount++;
    if (it.date === todayStr) todayCapturedCount++;
    if (it.imageUris && it.imageUris.length > 0) withImagesCount++;
    if (it.link?.url) withLinksCount++;
    for (const t of it.tags) {
      tagCounts.set(t, (tagCounts.get(t) || 0) + 1);
    }
  }

  const reviewedDates = new Set(data.dailyFlashbackReviewedDates);
  let flashbackStreakDays = 0;
  let cursor = reviewedDates.has(todayStr) ? todayStr : shiftDateStr(todayStr, -1);
  while (reviewedDates.has(cursor)) {
    flashbackStreakDays++;
    cursor = shiftDateStr(cursor, -1);
    if (flashbackStreakDays > 3650) break;
  }

  const topTags = Array.from(tagCounts.entries())
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 14);

  return {
    totalItems: data.items.length,
    inboxCount,
    reviewedCount,
    masteredCount,
    favoriteCount,
    todayCapturedCount,
    withImagesCount,
    withLinksCount,
    flashbackStreakDays,
    topTags,
  };
}
