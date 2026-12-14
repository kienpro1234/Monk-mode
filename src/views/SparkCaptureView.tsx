import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Dice5,
  Edit3,
  ExternalLink,
  Flame,
  Image as ImageIcon,
  Inbox,
  LayoutGrid,
  Lightbulb,
  MessageSquarePlus,
  Pin,
  PinOff,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Star,
  Tag,
  Trash2,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  CaptureHubData,
  SparkCaptureItem,
  SparkCaptureKind,
  SparkCaptureStatus,
  SparkCaptureSubTab,
  SparkFollowUpNote,
  SparkLinkMeta,
  SparkViewLayout,
  ZoomedPhotoItem,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  SPARK_DEFAULT_QUICK_TAGS,
  SPARK_KIND_META,
  SPARK_KIND_ORDER,
  SPARK_PLATFORM_META,
  SPARK_STATUS_META,
  buildInitialLinkMeta,
  computeCaptureStats,
  getSparkDisplayTitle,
  parseQuickCaptureInput,
  pickFlashbackItems,
} from '../services/sparkCaptureEngine';
import { desktopBridge, resolveProofImageUrl } from '../services/desktopBridge';
import { compressImagePreservingAspect } from '../utils/proofOfWork';
import {
  HistoryFilterBar,
  HistoryRangeState,
  createDefaultHistoryRange,
  filterItemsByHistoryRange,
  formatFriendlyDateHeading,
  groupItemsByDate,
} from '../components/HistoryFilterBar';

export interface SparkCaptureViewProps {
  data: CaptureHubData;
  todayStr: string;
  initialSubTab?: SparkCaptureSubTab;
  focusComposerNonce?: number;
  onUpdateData: (updater: (prev: CaptureHubData) => CaptureHubData) => void;
  onPromoteToMindVault: (item: SparkCaptureItem) => void;
  onZoomPhoto: (payload: ZoomedPhotoPayload) => void;
  onShowMessage?: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
}

type StatusFacetFilter = 'ALL' | 'INBOX' | 'FAVORITE' | 'MASTERED' | 'WITH_IMAGE';

function formatTimeHM(ts: number): string {
  try {
    const d = new Date(ts);
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  } catch {
    return '';
  }
}

function formatShortDateDM(dateStr: string): string {
  if (!dateStr || !dateStr.includes('-')) return dateStr;
  const parts = dateStr.split('-');
  return `${parts[2]}/${parts[1]}`;
}

function createSampleSparkItems(todayStr: string): SparkCaptureItem[] {
  const now = Date.now();
  return [
    {
      id: `spark-sample-1-${now}`,
      date: todayStr,
      kind: 'STORY',
      status: 'INBOX',
      title: 'Câu chuyện ngựa đen & ngựa trắng',
      content:
        'Câu chuyện ngựa đen & ngựa trắng: dù hoàn cảnh hay người khác đối xử thế nào cũng giữ phong độ cố gắng hết mức. Thứ ở lại cuối cùng là kinh nghiệm và năng lực thật của chính mình, nên càng về sau càng có giá trị.',
      takeaway: 'Cố gắng vì bản lĩnh tích lũy của chính mình, không làm việc theo cảm xúc nhất thời.',
      tags: ['CâuChuyện', 'TưDuy', 'BàiHọc'],
      followUps: [
        {
          id: `fu-sample-1-${now}`,
          text: 'Áp dụng ngay: gặp việc khó hay bị áp lực cũng giữ chất lượng đầu ra cao nhất.',
          createdAt: now - 120000,
        },
      ],
      isPinned: true,
      isFavorite: true,
      reviewCount: 0,
      createdAt: now - 600000,
      updatedAt: now - 600000,
    },
    {
      id: `spark-sample-2-${now}`,
      date: todayStr,
      kind: 'QUOTE',
      status: 'REVIEWED',
      title: 'Be kind for no reason',
      content: 'Be kind for no reason. A little kindness can change someone’s entire day.',
      takeaway: 'Tử tế không cần lý do — vừa nhẹ lòng mình, vừa tạo năng lượng tốt xung quanh.',
      tags: ['CâuTừHay', 'GiaoTiếp'],
      isFavorite: true,
      reviewCount: 1,
      lastReviewedAt: now - 300000,
      createdAt: now - 1800000,
      updatedAt: now - 300000,
    },
    {
      id: `spark-sample-3-${now}`,
      date: todayStr,
      kind: 'IDEA',
      status: 'INBOX',
      title: 'Nâng cấp kỹ năng nói chuyện cuốn hút',
      content:
        'Nâng cấp kỹ năng nói chuyện cuốn hút hơn: nói chậm lại 1 nhịp, lắng nghe kỹ trước khi đáp, kể câu chuyện có điểm nhấn thay vì kể lan man.',
      tags: ['GiaoTiếp', 'PhátTriểnBảnThân'],
      followUps: [
        {
          id: `fu-sample-3-${now}`,
          text: 'Mỗi tuần chọn 1 clip giao tiếp hay để mổ xẻ cách đặt câu hỏi mở.',
          createdAt: now - 90000,
        },
      ],
      reviewCount: 0,
      createdAt: now - 3600000,
      updatedAt: now - 3600000,
    },
  ];
}

export const SparkCaptureView: React.FC<SparkCaptureViewProps> = React.memo(
  ({
    data,
    todayStr,
    initialSubTab = 'STREAM',
    focusComposerNonce = 0,
    onUpdateData,
    onPromoteToMindVault,
    onZoomPhoto,
    onShowMessage,
  }) => {
    const [subTab, setSubTab] = useState<SparkCaptureSubTab>(initialSubTab);
    useEffect(() => {
      if (initialSubTab) setSubTab(initialSubTab);
    }, [initialSubTab]);

    // ─── Composer State (2-second Zalo-style capture) ───
    const [draftTitle, setDraftTitle] = useState('');
    const [draftText, setDraftText] = useState('');
    const [draftTakeaway, setDraftTakeaway] = useState('');
    const [showDraftTakeaway, setShowDraftTakeaway] = useState(false);
    const [manualKind, setManualKind] = useState<SparkCaptureKind | null>(null);
    const [draftImages, setDraftImages] = useState<string[]>([]);
    const [draftSelectedTags, setDraftSelectedTags] = useState<string[]>([]);
    const [customTagInput, setCustomTagInput] = useState('');
    const [isDraggingFiles, setIsDraggingFiles] = useState(false);
    const [isCompressingImg, setIsCompressingImg] = useState(false);

    // Live link preview hydration inside composer
    const [previewCache, setPreviewCache] = useState<
      Record<string, { title?: string; description?: string; thumbnailUrl?: string; loading?: boolean }>
    >({});
    const [ignoredLinkUrl, setIgnoredLinkUrl] = useState<string | null>(null);

    const composerRef = useRef<HTMLTextAreaElement | null>(null);
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
      if (focusComposerNonce > 0) {
        setSubTab('STREAM');
        setTimeout(() => composerRef.current?.focus(), 60);
      }
    }, [focusComposerNonce]);

    // Auto-grow composer textarea
    useEffect(() => {
      const el = composerRef.current;
      if (!el) return;
      el.style.height = 'auto';
      el.style.height = `${Math.min(240, Math.max(78, el.scrollHeight))}px`;
    }, [draftText]);

    const parsedDraft = useMemo(
      () => parseQuickCaptureInput(draftText, draftImages.length > 0),
      [draftText, draftImages.length]
    );

    const activeDetectedLink: SparkLinkMeta | null = useMemo(() => {
      if (!parsedDraft.detectedLink) return null;
      if (ignoredLinkUrl === parsedDraft.detectedLink.url) return null;
      const cached = previewCache[parsedDraft.detectedLink.url];
      return {
        ...parsedDraft.detectedLink,
        title: cached?.title || parsedDraft.detectedLink.title,
        description: cached?.description || parsedDraft.detectedLink.description,
        thumbnailUrl: cached?.thumbnailUrl || parsedDraft.detectedLink.thumbnailUrl,
      };
    }, [parsedDraft.detectedLink, ignoredLinkUrl, previewCache]);

    // Fetch link preview metadata asynchronously when user pastes a URL into composer
    useEffect(() => {
      const url = parsedDraft.detectedLink?.url;
      if (!url || ignoredLinkUrl === url) return;
      if (previewCache[url]) return;

      let cancelled = false;
      setPreviewCache((prev) => ({ ...prev, [url]: { loading: true } }));

      const timer = window.setTimeout(async () => {
        try {
          const res = await desktopBridge.fetchLinkPreview(url);
          if (cancelled) return;
          setPreviewCache((prev) => ({
            ...prev,
            [url]: {
              title: res.title,
              description: res.description,
              thumbnailUrl: res.thumbnailUrl,
              loading: false,
            },
          }));
        } catch {
          if (cancelled) return;
          setPreviewCache((prev) => ({ ...prev, [url]: { loading: false } }));
        }
      }, 280);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }, [parsedDraft.detectedLink?.url, ignoredLinkUrl, previewCache]);

    const effectiveDraftKind: SparkCaptureKind = manualKind ?? parsedDraft.suggestedKind;

    const allQuickTags = useMemo(() => {
      const merged = new Set<string>([
        ...(data.customTags || []),
        ...SPARK_DEFAULT_QUICK_TAGS,
      ]);
      return Array.from(merged).slice(0, 16);
    }, [data.customTags]);

    const combinedDraftTags = useMemo(() => {
      return Array.from(new Set([...draftSelectedTags, ...parsedDraft.extractedTags]));
    }, [draftSelectedTags, parsedDraft.extractedTags]);

    const addCompressedImageFiles = useCallback(
      async (files: File[] | Blob[]) => {
        if (!files.length) return;
        setIsCompressingImg(true);
        try {
          const nextUrls: string[] = [];
          for (const f of files.slice(0, 6)) {
            if (f.type && !f.type.startsWith('image/')) continue;
            const { dataUrl } = await compressImagePreservingAspect(f, {
              maxLongEdge: 1500,
              quality: 0.86,
            });
            if (dataUrl) nextUrls.push(dataUrl);
          }
          if (nextUrls.length > 0) {
            setDraftImages((prev) => [...prev, ...nextUrls].slice(0, 8));
          }
        } catch {
          onShowMessage?.('Không đọc được ảnh', 'Vui lòng thử dán lại ảnh hoặc chọn file PNG/JPG.', 'danger');
        } finally {
          setIsCompressingImg(false);
        }
      },
      [onShowMessage]
    );

    const handleComposerPaste = useCallback(
      (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        const imageBlobs: Blob[] = [];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const blob = item.getAsFile();
            if (blob) imageBlobs.push(blob);
          }
        }
        if (imageBlobs.length > 0) {
          e.preventDefault();
          void addCompressedImageFiles(imageBlobs);
        }
      },
      [addCompressedImageFiles]
    );

    const handleComposerDrop = useCallback(
      (e: React.DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setIsDraggingFiles(false);
        const files = Array.from(e.dataTransfer.files || []).filter((f) =>
          f.type.startsWith('image/')
        );
        if (files.length > 0) {
          void addCompressedImageFiles(files);
        }
      },
      [addCompressedImageFiles]
    );

    const toggleDraftTag = useCallback((tag: string) => {
      setDraftSelectedTags((prev) =>
        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
      );
    }, []);

    const handleAddCustomTag = useCallback(() => {
      const cleaned = customTagInput.trim().replace(/^#+/, '').replace(/\s+/g, '');
      if (!cleaned) return;
      setDraftSelectedTags((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
      onUpdateData((prev) => ({
        ...prev,
        customTags: Array.from(new Set([cleaned, ...(prev.customTags || [])])).slice(0, 24),
      }));
      setCustomTagInput('');
    }, [customTagInput, onUpdateData]);

    const hydrateSavedItemLink = useCallback(
      async (itemId: string, url: string) => {
        try {
          const res = await desktopBridge.fetchLinkPreview(url);
          if (!res.ok) return;
          if (!res.title && !res.description && !res.thumbnailUrl) return;
          onUpdateData((prev) => ({
            ...prev,
            items: prev.items.map((it) => {
              if (it.id !== itemId || !it.link) return it;
              return {
                ...it,
                link: {
                  ...it.link,
                  title: it.link.title || res.title,
                  description: it.link.description || res.description,
                  thumbnailUrl: it.link.thumbnailUrl || res.thumbnailUrl,
                },
                updatedAt: Date.now(),
              };
            }),
          }));
        } catch {
          // Graceful no-op when offline
        }
      },
      [onUpdateData]
    );

    const handleSaveQuickCapture = useCallback(() => {
      const cleanTitle = draftTitle.trim();
      const hasTitle = cleanTitle.length > 0;
      const hasContent = parsedDraft.cleanedContent.length > 0;
      const hasLink = Boolean(activeDetectedLink);
      const hasImages = draftImages.length > 0;
      const hasTakeaway = draftTakeaway.trim().length > 0;

      if (!hasTitle && !hasContent && !hasLink && !hasImages && !hasTakeaway) {
        composerRef.current?.focus();
        return;
      }

      const now = Date.now();
      const newId = `spark-${now}-${Math.random().toString(36).slice(2, 6)}`;
      const newItem: SparkCaptureItem = {
        id: newId,
        date: todayStr,
        kind: effectiveDraftKind,
        status: 'INBOX',
        title: cleanTitle || undefined,
        content: parsedDraft.cleanedContent,
        takeaway: draftTakeaway.trim() || undefined,
        link: activeDetectedLink ? { ...activeDetectedLink } : null,
        imageUris: draftImages.length > 0 ? [...draftImages] : [],
        tags: combinedDraftTags,
        followUps: [],
        isPinned: false,
        isFavorite: false,
        reviewCount: 0,
        createdAt: now,
        updatedAt: now,
      };

      onUpdateData((prev) => ({
        ...prev,
        items: [newItem, ...prev.items],
      }));

      // If link had not finished hydrating yet, enrich seamlessly in background
      if (newItem.link?.url && !newItem.link.title) {
        void hydrateSavedItemLink(newId, newItem.link.url);
      }

      // Reset composer cleanly for rapid-fire capture
      setDraftTitle('');
      setDraftText('');
      setDraftTakeaway('');
      setShowDraftTakeaway(false);
      setManualKind(null);
      setDraftImages([]);
      setDraftSelectedTags([]);
      setIgnoredLinkUrl(null);
      window.setTimeout(() => composerRef.current?.focus(), 20);
    }, [
      draftTitle,
      parsedDraft.cleanedContent,
      activeDetectedLink,
      draftImages,
      draftTakeaway,
      todayStr,
      effectiveDraftKind,
      combinedDraftTags,
      onUpdateData,
      hydrateSavedItemLink,
    ]);

    // ─── Stream Filtering & View State ───
    const [historyRange, setHistoryRange] = useState<HistoryRangeState>(() =>
      createDefaultHistoryRange(todayStr, 'ALL')
    );
    const [kindFilter, setKindFilter] = useState<'ALL' | SparkCaptureKind>('ALL');
    const [statusFacet, setStatusFacet] = useState<StatusFacetFilter>('ALL');
    const [tagFilter, setTagFilter] = useState<string | null>(null);

    // Modal states (Detail Viewer + spacious multi-line editing for follow-ups & full Spark card)
    const [viewingDetailId, setViewingDetailId] = useState<string | null>(null);
    const [followUpModal, setFollowUpModal] = useState<{
      mode: 'ADD' | 'EDIT';
      itemId: string;
      followUpId?: string;
      text: string;
    } | null>(null);
    const followUpTextareaRef = useRef<HTMLTextAreaElement | null>(null);

    const [editingId, setEditingId] = useState<string | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [editTakeaway, setEditTakeaway] = useState('');
    const [editKind, setEditKind] = useState<SparkCaptureKind>('MINDSET');
    const [editLinkUrl, setEditLinkUrl] = useState('');
    const [editLinkTitle, setEditLinkTitle] = useState('');
    const [editImages, setEditImages] = useState<string[]>([]);
    const [editFollowUps, setEditFollowUps] = useState<SparkFollowUpNote[]>([]);
    const [editTagsText, setEditTagsText] = useState('');
    const [isCompressingEditImg, setIsCompressingEditImg] = useState(false);
    const editFileInputRef = useRef<HTMLInputElement | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);

    // Flashback Deck state
    const [flashbackSeed, setFlashbackSeed] = useState(0);
    const [flashbackIndex, setFlashbackIndex] = useState(0);
    const [flashbackTakeawayDraft, setFlashbackTakeawayDraft] = useState('');
    const [editingFlashbackTakeaway, setEditingFlashbackTakeaway] = useState(false);

    // Focus & move cursor to end whenever Follow-Up Modal opens
    useEffect(() => {
      if (!followUpModal) return;
      const t = window.setTimeout(() => {
        const el = followUpTextareaRef.current;
        if (el) {
          el.focus();
          const len = el.value.length;
          el.setSelectionRange(len, len);
        }
      }, 25);
      return () => window.clearTimeout(t);
    }, [followUpModal?.itemId, followUpModal?.followUpId, followUpModal?.mode]);

    const stats = useMemo(() => computeCaptureStats(data, todayStr), [data, todayStr]);

    const kindCounts = useMemo(() => {
      const counts: Record<SparkCaptureKind, number> = {
        VIDEO: 0,
        STORY: 0,
        MINDSET: 0,
        QUOTE: 0,
        IDEA: 0,
        LINK: 0,
      };
      for (const it of data.items) {
        counts[it.kind] = (counts[it.kind] || 0) + 1;
      }
      return counts;
    }, [data.items]);

    const filteredStreamItems = useMemo(() => {
      const byRange = filterItemsByHistoryRange(
        data.items,
        todayStr,
        historyRange,
        (it) => it.date,
        (it) =>
          [
            it.title || '',
            it.content,
            it.takeaway || '',
            it.link?.title || '',
            it.link?.description || '',
            it.link?.url || '',
            it.link?.platformLabel || '',
            it.tags.join(' '),
            (it.followUps || []).map((f) => f.text).join(' '),
          ].join(' ')
      );

      const filtered = byRange.filter((it) => {
        if (kindFilter !== 'ALL' && it.kind !== kindFilter) return false;
        if (tagFilter && !it.tags.includes(tagFilter)) return false;
        if (statusFacet === 'INBOX' && it.status !== 'INBOX') return false;
        if (statusFacet === 'FAVORITE' && !it.isFavorite && !it.isPinned) return false;
        if (statusFacet === 'MASTERED' && it.status !== 'MASTERED') return false;
        if (statusFacet === 'WITH_IMAGE' && (!it.imageUris || it.imageUris.length === 0)) {
          return false;
        }
        return true;
      });

      // In CARDS layout surface pinned items first; in ZALO_FEED preserve chronological flow
      if (data.viewLayout === 'CARDS') {
        return [...filtered].sort((a, b) => {
          const pinDiff = (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0);
          if (pinDiff !== 0) return pinDiff;
          return b.createdAt - a.createdAt;
        });
      }
      return [...filtered].sort((a, b) => b.createdAt - a.createdAt);
    }, [data.items, data.viewLayout, todayStr, historyRange, kindFilter, statusFacet, tagFilter]);

    const groupedFeedByDate = useMemo(
      () => groupItemsByDate(filteredStreamItems, (it) => it.date),
      [filteredStreamItems]
    );

    const inboxItems = useMemo(
      () =>
        data.items
          .filter((it) => it.status === 'INBOX')
          .sort((a, b) => b.createdAt - a.createdAt),
      [data.items]
    );

    // Flashback picked IDs (stable while reviewing so updating an item doesn't randomly reshuffle mid-reading)
    const [flashbackIds, setFlashbackIds] = useState<string[]>([]);

    const reshuffleFlashback = useCallback(() => {
      const picked = pickFlashbackItems(data.items, 5);
      setFlashbackIds(picked.map((p) => p.id));
      setFlashbackIndex(0);
      setEditingFlashbackTakeaway(false);
      setFlashbackSeed((s) => s + 1);
    }, [data.items]);

    useEffect(() => {
      if (subTab === 'FLASHBACK' && flashbackIds.length === 0 && data.items.length > 0) {
        const picked = pickFlashbackItems(data.items, 5);
        setFlashbackIds(picked.map((p) => p.id));
        setFlashbackIndex(0);
      }
    }, [subTab, flashbackIds.length, data.items]);

    const flashbackDeck = useMemo(() => {
      const byId = new Map(data.items.map((it) => [it.id, it]));
      const resolved = flashbackIds
        .map((id) => byId.get(id))
        .filter((x): x is SparkCaptureItem => Boolean(x));
      if (resolved.length > 0) return resolved;
      return pickFlashbackItems(data.items, 5);
    }, [data.items, flashbackIds, flashbackSeed]);

    const currentFlashbackItem =
      flashbackDeck[Math.min(flashbackIndex, Math.max(0, flashbackDeck.length - 1))] || null;

    // ─── Item Mutations ───
    const handleSetLayout = useCallback(
      (layout: SparkViewLayout) => {
        onUpdateData((prev) => ({ ...prev, viewLayout: layout }));
      },
      [onUpdateData]
    );

    const handleTogglePin = useCallback(
      (id: string) => {
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) =>
            it.id === id ? { ...it, isPinned: !it.isPinned, updatedAt: Date.now() } : it
          ),
        }));
      },
      [onUpdateData]
    );

    const handleToggleFavorite = useCallback(
      (id: string) => {
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) =>
            it.id === id ? { ...it, isFavorite: !it.isFavorite, updatedAt: Date.now() } : it
          ),
        }));
      },
      [onUpdateData]
    );

    const handleSetStatus = useCallback(
      (id: string, nextStatus: SparkCaptureStatus, bumpReview: boolean = false) => {
        const now = Date.now();
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) => {
            if (it.id !== id) return it;
            return {
              ...it,
              status: nextStatus,
              reviewCount: bumpReview ? it.reviewCount + 1 : it.reviewCount,
              lastReviewedAt: bumpReview ? now : it.lastReviewedAt,
              updatedAt: now,
            };
          }),
          dailyFlashbackReviewedDates: bumpReview
            ? Array.from(new Set([...(prev.dailyFlashbackReviewedDates || []), todayStr]))
            : prev.dailyFlashbackReviewedDates,
        }));
      },
      [onUpdateData, todayStr]
    );

    const handleAddFollowUp = useCallback(
      (id: string, textRaw: string) => {
        const text = textRaw.trim();
        if (!text) return;
        const now = Date.now();
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) => {
            if (it.id !== id) return it;
            return {
              ...it,
              followUps: [
                ...(it.followUps || []),
                {
                  id: `fu-${now}-${Math.random().toString(36).slice(2, 6)}`,
                  text,
                  createdAt: now,
                },
              ],
              updatedAt: now,
            };
          }),
        }));
        setFollowUpModal(null);
      },
      [onUpdateData]
    );

    const handleDeleteFollowUp = useCallback(
      (itemId: string, followUpId: string) => {
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) => {
            if (it.id !== itemId) return it;
            return {
              ...it,
              followUps: (it.followUps || []).filter((f) => f.id !== followUpId),
              updatedAt: Date.now(),
            };
          }),
        }));
        setFollowUpModal((curr) =>
          curr && curr.itemId === itemId && curr.followUpId === followUpId ? null : curr
        );
      },
      [onUpdateData]
    );

    const handleUpdateFollowUp = useCallback(
      (itemId: string, followUpId: string, nextTextRaw: string) => {
        const nextText = nextTextRaw.trim();
        if (!nextText) return;
        const now = Date.now();
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) => {
            if (it.id !== itemId) return it;
            return {
              ...it,
              followUps: (it.followUps || []).map((f) =>
                f.id === followUpId ? { ...f, text: nextText } : f
              ),
              updatedAt: now,
            };
          }),
        }));
        setFollowUpModal(null);
      },
      [onUpdateData]
    );

    const handleSubmitFollowUpModal = useCallback(() => {
      if (!followUpModal) return;
      const trimmed = followUpModal.text.trim();
      if (!trimmed) return;
      if (followUpModal.mode === 'EDIT' && followUpModal.followUpId) {
        handleUpdateFollowUp(followUpModal.itemId, followUpModal.followUpId, trimmed);
      } else {
        handleAddFollowUp(followUpModal.itemId, trimmed);
      }
    }, [followUpModal, handleAddFollowUp, handleUpdateFollowUp]);

    const addCompressedEditImageFiles = useCallback(
      async (files: File[] | Blob[]) => {
        if (!files.length) return;
        setIsCompressingEditImg(true);
        try {
          const nextUrls: string[] = [];
          for (const f of files.slice(0, 6)) {
            if (f.type && !f.type.startsWith('image/')) continue;
            const { dataUrl } = await compressImagePreservingAspect(f, {
              maxLongEdge: 1500,
              quality: 0.86,
            });
            if (dataUrl) nextUrls.push(dataUrl);
          }
          if (nextUrls.length > 0) {
            setEditImages((prev) => [...prev, ...nextUrls].slice(0, 8));
          }
        } catch {
          onShowMessage?.(
            'Không đọc được ảnh',
            'Vui lòng thử dán lại ảnh hoặc chọn file PNG/JPG.',
            'danger'
          );
        } finally {
          setIsCompressingEditImg(false);
        }
      },
      [onShowMessage]
    );

    const handleEditPaste = useCallback(
      (e: React.ClipboardEvent<HTMLElement>) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        const imageBlobs: Blob[] = [];
        for (let i = 0; i < items.length; i++) {
          const item = items[i];
          if (item.kind === 'file' && item.type.startsWith('image/')) {
            const blob = item.getAsFile();
            if (blob) imageBlobs.push(blob);
          }
        }
        if (imageBlobs.length > 0) {
          e.preventDefault();
          void addCompressedEditImageFiles(imageBlobs);
        }
      },
      [addCompressedEditImageFiles]
    );

    const handleStartEdit = useCallback((item: SparkCaptureItem) => {
      setEditingId(item.id);
      setEditTitle(item.title || '');
      setEditContent(item.content || '');
      setEditTakeaway(item.takeaway || '');
      setEditKind(item.kind);
      setEditLinkUrl(item.link?.url || '');
      setEditLinkTitle(item.link?.title || '');
      setEditImages(item.imageUris ? [...item.imageUris] : []);
      setEditFollowUps(item.followUps ? item.followUps.map((f) => ({ ...f })) : []);
      setEditTagsText(item.tags.join(', '));
      setFollowUpModal(null);
      setConfirmDeleteId(null);
    }, []);

    const handleSaveEdit = useCallback(
      (id: string) => {
        const parsedTags = Array.from(
          new Set(
            editTagsText
              .split(/[,\s]+/)
              .map((t) => t.trim().replace(/^#+/, ''))
              .filter(Boolean)
          )
        );
        const cleanUrl = editLinkUrl.trim();
        const cleanLinkTitle = editLinkTitle.trim();
        const cleanedFollowUps = editFollowUps
          .map((f) => ({ ...f, text: f.text.trim() }))
          .filter((f) => f.text.length > 0);

        let urlToHydrate: string | null = null;

        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.map((it) => {
            if (it.id !== id) return it;
            let nextLink: SparkLinkMeta | null = null;
            if (cleanUrl) {
              if (it.link && it.link.url === cleanUrl) {
                nextLink = {
                  ...it.link,
                  title: cleanLinkTitle || undefined,
                };
              } else {
                const freshMeta = buildInitialLinkMeta(cleanUrl);
                nextLink = {
                  ...freshMeta,
                  title: cleanLinkTitle || freshMeta.title,
                };
                if (!nextLink.title) {
                  urlToHydrate = nextLink.url;
                }
              }
            }
            return {
              ...it,
              kind: editKind,
              title: editTitle.trim() || undefined,
              content: editContent.trim(),
              takeaway: editTakeaway.trim() || undefined,
              link: nextLink,
              imageUris: [...editImages],
              followUps: cleanedFollowUps,
              tags: parsedTags,
              updatedAt: Date.now(),
            };
          }),
        }));

        if (urlToHydrate) {
          void hydrateSavedItemLink(id, urlToHydrate);
        }
        setEditingId(null);
      },
      [
        editTitle,
        editContent,
        editTakeaway,
        editKind,
        editLinkUrl,
        editLinkTitle,
        editImages,
        editFollowUps,
        editTagsText,
        onUpdateData,
        hydrateSavedItemLink,
      ]
    );

    const handleDeleteItem = useCallback(
      (id: string) => {
        onUpdateData((prev) => ({
          ...prev,
          items: prev.items.filter((it) => it.id !== id),
        }));
        setConfirmDeleteId(null);
        setViewingDetailId((curr) => (curr === id ? null : curr));
        setFlashbackIds((prev) => prev.filter((fid) => fid !== id));
      },
      [onUpdateData]
    );

    const handleCopyText = useCallback((id: string, text: string) => {
      try {
        void navigator.clipboard.writeText(text);
        setCopiedId(id);
        window.setTimeout(() => setCopiedId((curr) => (curr === id ? null : curr)), 1600);
      } catch {
        // Ignore clipboard errors
      }
    }, []);

    const openSparkGallery = useCallback(
      (item: SparkCaptureItem, clickedIdx: number) => {
        const uris = item.imageUris || [];
        if (uris.length === 0) return;
        const galleryItems: ZoomedPhotoItem[] = uris.map((u, idx) => ({
          id: `${item.id}-img-${idx}`,
          uri: resolveProofImageUrl(u),
          title: `${SPARK_KIND_META[item.kind].icon} ${SPARK_KIND_META[item.kind].label}`,
          caption: item.takeaway || item.content || item.link?.title || 'Ảnh lưu trong Hộp Bắt Sóng',
          dateStr: item.date,
        }));
        const target = galleryItems[clickedIdx] || galleryItems[0];
        onZoomPhoto({
          uri: target.uri,
          title: target.title,
          caption: target.caption,
          dateStr: target.dateStr,
          items: galleryItems,
          activeIndex: clickedIdx,
        });
      },
      [onZoomPhoto]
    );

    // ─── Shared Follow-Up Bubble Renderer (Opens Spacious Modal on Edit / Double-Click) ───
    const renderFollowUpBubble = (
      itemId: string,
      fu: SparkFollowUpNote,
      showTime: boolean = true
    ) => (
      <div key={fu.id} className="sp-followup-bubble">
        <span className="sp-followup-dot">↳</span>
        <span
          className="sp-followup-text"
          title="Nhấn đúp chuột hoặc bấm nút bút để mở cửa sổ sửa rộng rãi"
          onDoubleClick={() =>
            setFollowUpModal({
              mode: 'EDIT',
              itemId,
              followUpId: fu.id,
              text: fu.text,
            })
          }
        >
          {fu.text}
        </span>
        {showTime && <span className="sp-followup-time">{formatTimeHM(fu.createdAt)}</span>}
        <button
          type="button"
          className="sp-followup-edit-btn"
          onClick={() =>
            setFollowUpModal({
              mode: 'EDIT',
              itemId,
              followUpId: fu.id,
              text: fu.text,
            })
          }
          title="Mở cửa sổ sửa dòng ghi chú nối tiếp này"
        >
          <Edit3 size={12} />
        </button>
        <button
          type="button"
          className="sp-followup-del"
          onClick={() => handleDeleteFollowUp(itemId, fu.id)}
          title="Xóa dòng ghi chú nối tiếp này"
        >
          <X size={12} />
        </button>
      </div>
    );

    // ─── Compact Gallery / Feed Card Renderer (Click to open Full Detail Modal) ───
    const renderSparkCard = (
      item: SparkCaptureItem,
      opts?: { mode?: 'CARD' | 'ZALO' | 'INBOX' }
    ) => {
      const mode = opts?.mode ?? 'CARD';
      const kindMeta = SPARK_KIND_META[item.kind];
      const statusMeta = SPARK_STATUS_META[item.status];
      const displayTitle = getSparkDisplayTitle(item);
      const coverImg =
        item.imageUris && item.imageUris.length > 0
          ? resolveProofImageUrl(item.imageUris[0])
          : item.link?.thumbnailUrl || null;
      const imageCount = item.imageUris?.length || 0;
      const followUpCount = item.followUps?.length || 0;
      const hasDistinctTitleAndBody =
        Boolean(item.title?.trim()) &&
        Boolean(item.content?.trim()) &&
        item.title!.trim() !== item.content.trim();

      // Compact Zalo Chronological Row (click opens Detail Modal)
      if (mode === 'ZALO') {
        return (
          <article
            key={item.id}
            role="button"
            tabIndex={0}
            className={`sp-zalo-compact-row ${item.isPinned ? 'is-pinned' : ''} ${
              item.status === 'MASTERED' ? 'is-mastered' : ''
            }`}
            style={{ ['--sp-accent' as string]: kindMeta.color }}
            onClick={() => {
              setConfirmDeleteId(null);
              setViewingDetailId(item.id);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setConfirmDeleteId(null);
                setViewingDetailId(item.id);
              }
            }}
          >
            {coverImg && (
              <div className="sp-zalo-compact-thumb">
                <img
                  src={coverImg}
                  alt={displayTitle}
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget.parentElement as HTMLElement | null)?.classList.add(
                      'is-hidden'
                    );
                  }}
                />
                {imageCount > 1 && <span className="sp-tile-img-count">+{imageCount - 1}</span>}
              </div>
            )}

            <div className="sp-zalo-compact-main">
              <div className="sp-tile-top-row">
                <span
                  className="sp-kind-badge"
                  style={{ borderColor: `${kindMeta.color}55`, color: kindMeta.color }}
                >
                  {kindMeta.icon} {kindMeta.shortLabel}
                </span>
                <span
                  className="sp-status-dot-label"
                  style={{ color: statusMeta.color }}
                  title={statusMeta.label}
                >
                  {statusMeta.icon}
                </span>
                {item.link && (
                  <span className="sp-tile-micro-badge" title={item.link.platformLabel}>
                    🔗 {item.link.platformLabel}
                  </span>
                )}
                {followUpCount > 0 && (
                  <span className="sp-tile-micro-badge" title={`${followUpCount} dòng nối tiếp`}>
                    💬 {followUpCount}
                  </span>
                )}
              </div>

              <h3 className="sp-tile-title is-row">{displayTitle}</h3>
              {hasDistinctTitleAndBody && (
                <p className="sp-tile-subline">{item.content}</p>
              )}
            </div>

            <div
              className="sp-zalo-compact-right"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="sp-time-label">{formatTimeHM(item.createdAt)}</span>
              <button
                type="button"
                className={`sp-icon-btn ${item.isPinned ? 'is-active-pin' : ''}`}
                onClick={() => handleTogglePin(item.id)}
                title={item.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
              >
                {item.isPinned ? <PinOff size={13} /> : <Pin size={13} />}
              </button>
              <button
                type="button"
                className={`sp-icon-btn ${item.isFavorite ? 'is-active-fav' : ''}`}
                onClick={() => handleToggleFavorite(item.id)}
                title={item.isFavorite ? 'Bỏ tâm đắc' : 'Tâm đắc ⭐'}
              >
                <Star size={13} fill={item.isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>
          </article>
        );
      }

      // Ultra-Compact Gallery Tile (Image-First if has photo, Title-First if text-only)
      return (
        <article
          key={item.id}
          role="button"
          tabIndex={0}
          className={`sp-tile-card ${coverImg ? 'has-cover' : 'is-text-only'} ${
            item.isPinned ? 'is-pinned' : ''
          } ${item.status === 'MASTERED' ? 'is-mastered' : ''}`}
          style={{ ['--sp-accent' as string]: kindMeta.color }}
          onClick={() => {
            setConfirmDeleteId(null);
            setViewingDetailId(item.id);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              setConfirmDeleteId(null);
              setViewingDetailId(item.id);
            }
          }}
          title="Bấm để xem chi tiết đầy đủ"
        >
          {coverImg ? (
            <>
              <div className="sp-tile-cover-wrap">
                <img
                  src={coverImg}
                  alt={displayTitle}
                  className="sp-tile-cover-img"
                  loading="lazy"
                  onError={(e) => {
                    (e.currentTarget.parentElement as HTMLElement | null)?.classList.add(
                      'is-hidden'
                    );
                  }}
                />
                <div className="sp-tile-cover-overlay-top">
                  <span
                    className="sp-tile-kind-pill"
                    style={{ borderColor: `${kindMeta.color}66`, color: kindMeta.color }}
                  >
                    {kindMeta.icon} {kindMeta.shortLabel}
                  </span>

                  <div
                    className="sp-tile-quick-icons"
                    onClick={(e) => e.stopPropagation()}
                  >
                    {imageCount > 1 && (
                      <span className="sp-tile-count-pill">🖼️ {imageCount}</span>
                    )}
                    <button
                      type="button"
                      className={`sp-tile-icon-btn ${item.isPinned ? 'is-active-pin' : ''}`}
                      onClick={() => handleTogglePin(item.id)}
                      title={item.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                    >
                      {item.isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                    </button>
                    <button
                      type="button"
                      className={`sp-tile-icon-btn ${item.isFavorite ? 'is-active-fav' : ''}`}
                      onClick={() => handleToggleFavorite(item.id)}
                      title={item.isFavorite ? 'Bỏ tâm đắc' : 'Tâm đắc ⭐'}
                    >
                      <Star size={12} fill={item.isFavorite ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>
              </div>

              <div className="sp-tile-caption">
                <h3 className="sp-tile-title">{displayTitle}</h3>
                <div className="sp-tile-meta-bar">
                  <span className="sp-time-label">{formatShortDateDM(item.date)}</span>
                  <span style={{ color: statusMeta.color }} title={statusMeta.label}>
                    {statusMeta.icon}
                  </span>
                  {item.link && <span title={item.link.platformLabel}>🔗</span>}
                  {followUpCount > 0 && (
                    <span className="sp-tile-meta-count" title={`${followUpCount} dòng nối tiếp`}>
                      💬 {followUpCount}
                    </span>
                  )}
                  {item.promotedToMindsetId && <span title="Đã lưu MindVault">🧠</span>}
                </div>
              </div>
            </>
          ) : (
            <div className="sp-tile-text-body">
              <div className="sp-tile-text-head">
                <span
                  className="sp-kind-badge"
                  style={{ borderColor: `${kindMeta.color}55`, color: kindMeta.color }}
                >
                  {kindMeta.icon} {kindMeta.shortLabel}
                </span>
                <div
                  className="sp-tile-quick-icons"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    className={`sp-tile-icon-btn ${item.isPinned ? 'is-active-pin' : ''}`}
                    onClick={() => handleTogglePin(item.id)}
                    title={item.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                  >
                    {item.isPinned ? <PinOff size={12} /> : <Pin size={12} />}
                  </button>
                  <button
                    type="button"
                    className={`sp-tile-icon-btn ${item.isFavorite ? 'is-active-fav' : ''}`}
                    onClick={() => handleToggleFavorite(item.id)}
                    title={item.isFavorite ? 'Bỏ tâm đắc' : 'Tâm đắc ⭐'}
                  >
                    <Star size={12} fill={item.isFavorite ? 'currentColor' : 'none'} />
                  </button>
                </div>
              </div>

              <h3 className="sp-tile-title is-hero-text">{displayTitle}</h3>

              {hasDistinctTitleAndBody && (
                <p className="sp-tile-text-preview">{item.content}</p>
              )}

              <div className="sp-tile-meta-bar">
                <span className="sp-time-label">{formatShortDateDM(item.date)}</span>
                <span style={{ color: statusMeta.color }} title={statusMeta.label}>
                  {statusMeta.icon}
                </span>
                {item.link && (
                  <span className="sp-tile-meta-count" title={item.link.url}>
                    🔗 {item.link.platformLabel}
                  </span>
                )}
                {followUpCount > 0 && (
                  <span className="sp-tile-meta-count" title={`${followUpCount} dòng nối tiếp`}>
                    💬 {followUpCount}
                  </span>
                )}
                {item.promotedToMindsetId && <span title="Đã lưu MindVault">🧠</span>}
              </div>
            </div>
          )}
        </article>
      );
    };

    const detailNavList = useMemo(
      () => (subTab === 'INBOX' ? inboxItems : filteredStreamItems),
      [subTab, inboxItems, filteredStreamItems]
    );

    const detailItem = useMemo(
      () =>
        viewingDetailId ? data.items.find((it) => it.id === viewingDetailId) || null : null,
      [viewingDetailId, data.items]
    );

    const detailNavIndex = useMemo(
      () => (detailItem ? detailNavList.findIndex((it) => it.id === detailItem.id) : -1),
      [detailItem, detailNavList]
    );

    // Keyboard Escape / Left / Right inside Detail Modal (only when child editor modals are closed)
    useEffect(() => {
      if (!detailItem || followUpModal || editingId) return;
      const onKey = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          setViewingDetailId(null);
        } else if (e.key === 'ArrowLeft' && detailNavIndex > 0) {
          e.preventDefault();
          setConfirmDeleteId(null);
          setViewingDetailId(detailNavList[detailNavIndex - 1].id);
        } else if (
          e.key === 'ArrowRight' &&
          detailNavIndex >= 0 &&
          detailNavIndex < detailNavList.length - 1
        ) {
          e.preventDefault();
          setConfirmDeleteId(null);
          setViewingDetailId(detailNavList[detailNavIndex + 1].id);
        }
      };
      window.addEventListener('keydown', onKey);
      return () => window.removeEventListener('keydown', onKey);
    }, [detailItem, followUpModal, editingId, detailNavIndex, detailNavList]);

    const followUpParentItem = useMemo(
      () =>
        followUpModal
          ? data.items.find((it) => it.id === followUpModal.itemId) || null
          : null,
      [followUpModal, data.items]
    );

    const editingItem = useMemo(
      () => (editingId ? data.items.find((it) => it.id === editingId) || null : null),
      [editingId, data.items]
    );

    const hasActiveFilters =
      kindFilter !== 'ALL' ||
      statusFacet !== 'ALL' ||
      tagFilter !== null ||
      historyRange.search.trim().length > 0 ||
      historyRange.preset !== 'ALL';

    const reviewedToday = (data.dailyFlashbackReviewedDates || []).includes(todayStr);

    return (
      <div className="sp-root">
        {/* ═══ TOP HERO HEADER ═══ */}
        <header className="sp-hero-header">
          <div className="sp-hero-left">
            <div className="sp-hero-icon">
              <Zap size={22} />
            </div>
            <div>
              <div className="sp-hero-eyebrow">MINI-APP #8 • SPARKSTREAM • ALT+8</div>
              <h1 className="sp-hero-title">Hộp Bắt Sóng & Ghi Nhớ Thông Minh</h1>
              <p className="sp-hero-sub">
                Thay thế hoàn toàn việc tự nhắn Zalo: dán ảnh <code>Ctrl+V</code>, quăng link Facebook/YouTube hoặc gõ 1 dòng tư duy trong 2 giây — tự phân loại & nhắc ôn lại để ngấm thật.
              </p>
            </div>
          </div>

          <div className="sp-hero-right">
            <div className="sp-kpi-strip">
              <div className="sp-kpi-pill">
                <span className="sp-kpi-val">{stats.totalItems}</span>
                <span className="sp-kpi-lbl">Tổng note</span>
              </div>
              <div className="sp-kpi-pill is-inbox">
                <span className="sp-kpi-val">{stats.inboxCount}</span>
                <span className="sp-kpi-lbl">Chờ dọn</span>
              </div>
              <div className="sp-kpi-pill is-mastered">
                <span className="sp-kpi-val">{stats.masteredCount}</span>
                <span className="sp-kpi-lbl">Đã ngấm</span>
              </div>
              <div className="sp-kpi-pill is-streak">
                <span className="sp-kpi-val">
                  <Flame size={13} /> {stats.flashbackStreakDays}d
                </span>
                <span className="sp-kpi-lbl">Chuỗi ôn</span>
              </div>
            </div>
          </div>
        </header>

        {/* ═══ SUB-NAVIGATION + LAYOUT SWITCHER ═══ */}
        <div className="sp-subnav-bar">
          <div className="sp-subnav-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'STREAM'}
              className={`sp-subtab-btn ${subTab === 'STREAM' ? 'is-active' : ''}`}
              onClick={() => setSubTab('STREAM')}
            >
              <Waves size={15} />
              <span>Dòng Sóng</span>
              <span className="sp-subtab-count">{stats.totalItems}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'FLASHBACK'}
              className={`sp-subtab-btn ${subTab === 'FLASHBACK' ? 'is-active' : ''}`}
              onClick={() => setSubTab('FLASHBACK')}
            >
              <Sparkles size={15} />
              <span>Góc Nhớ Lại</span>
              {reviewedToday ? (
                <span className="sp-subtab-count is-done">✓ Hôm nay</span>
              ) : (
                <span className="sp-subtab-count is-hot">Ôn ngấm</span>
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'INBOX'}
              className={`sp-subtab-btn ${subTab === 'INBOX' ? 'is-active' : ''}`}
              onClick={() => setSubTab('INBOX')}
            >
              <Inbox size={15} />
              <span>Hộp Chờ Dọn</span>
              {stats.inboxCount > 0 && (
                <span className="sp-subtab-count is-inbox">{stats.inboxCount}</span>
              )}
            </button>
          </div>

          {subTab === 'STREAM' && (
            <div className="sp-layout-toggle" role="group" aria-label="Chế độ hiển thị">
              <button
                type="button"
                className={`sp-layout-btn ${data.viewLayout === 'CARDS' ? 'is-active' : ''}`}
                onClick={() => handleSetLayout('CARDS')}
                title="Lưới thẻ trực quan dễ quét nhanh"
              >
                <LayoutGrid size={14} /> Lưới Thẻ
              </button>
              <button
                type="button"
                className={`sp-layout-btn ${data.viewLayout === 'ZALO_FEED' ? 'is-active' : ''}`}
                onClick={() => handleSetLayout('ZALO_FEED')}
                title="Dòng thời gian nhóm theo ngày quen thuộc như Zalo Cloud"
              >
                <MessageSquarePlus size={14} /> Dòng Zalo
              </button>
            </div>
          )}
        </div>

        {/* ═══ 2-SECOND ZALO-STYLE OMNI-COMPOSER (Always Ready on STREAM & INBOX) ═══ */}
        {(subTab === 'STREAM' || subTab === 'INBOX') && (
          <section
            className={`sp-composer-card ${isDraggingFiles ? 'is-dragging' : ''}`}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDraggingFiles(true);
            }}
            onDragLeave={() => setIsDraggingFiles(false)}
            onDrop={handleComposerDrop}
          >
            <div className="sp-composer-top">
              <input
                type="text"
                className="sp-composer-title-input"
                value={draftTitle}
                onChange={(e) => setDraftTitle(e.target.value)}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveQuickCapture();
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    composerRef.current?.focus();
                  }
                }}
                placeholder="📌 Tiêu đề ngắn gọn để dễ tìm lại (tùy chọn — VD: Câu chuyện ngựa đen ngựa trắng, 2k2 người ta...)"
              />
              <textarea
                ref={composerRef}
                className="sp-composer-textarea"
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                onPaste={handleComposerPaste}
                onKeyDown={(e) => {
                  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    handleSaveQuickCapture();
                  }
                }}
                placeholder="Bắt sóng ngay trong 2 giây: Dán ảnh chụp màn hình (Ctrl+V), dán link Facebook Reel / YouTube / Web, hoặc gõ nhanh câu chuyện, câu từ, tư duy hay... Gõ #tag tự gắn nhãn • Ctrl+Enter để lưu!"
              />
            </div>

            {/* Live Detected Link Preview */}
            {activeDetectedLink && (
              <div className="sp-draft-link-preview">
                {activeDetectedLink.thumbnailUrl && (
                  <img
                    src={activeDetectedLink.thumbnailUrl}
                    alt=""
                    className="sp-draft-link-thumb"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                )}
                <div className="sp-draft-link-meta">
                  <div className="sp-draft-link-head">
                    <span className="sp-platform-pill">
                      {SPARK_PLATFORM_META[activeDetectedLink.platform].icon}{' '}
                      {activeDetectedLink.platformLabel}
                    </span>
                    {previewCache[activeDetectedLink.url]?.loading && (
                      <span className="sp-loading-hint">Đang lấy tiêu đề xem trước...</span>
                    )}
                  </div>
                  <div className="sp-draft-link-title">
                    {activeDetectedLink.title || activeDetectedLink.url}
                  </div>
                  {activeDetectedLink.description && (
                    <div className="sp-draft-link-desc">{activeDetectedLink.description}</div>
                  )}
                </div>
                <button
                  type="button"
                  className="sp-icon-btn"
                  onClick={() => setIgnoredLinkUrl(activeDetectedLink.url)}
                  title="Bỏ thẻ xem trước link này"
                >
                  <X size={14} />
                </button>
              </div>
            )}

            {/* Draft Images Preview Strip */}
            {(draftImages.length > 0 || isCompressingImg) && (
              <div className="sp-draft-images-row">
                {draftImages.map((imgUri, idx) => (
                  <div key={`draft-img-${idx}`} className="sp-draft-img-item">
                    <img src={imgUri} alt={`Ảnh sắp lưu ${idx + 1}`} />
                    <button
                      type="button"
                      className="sp-draft-img-remove"
                      onClick={() =>
                        setDraftImages((prev) => prev.filter((_, i) => i !== idx))
                      }
                      title="Gỡ ảnh này"
                    >
                      <X size={12} />
                    </button>
                  </div>
                ))}
                {isCompressingImg && (
                  <div className="sp-draft-img-loading">Đang xử lý ảnh...</div>
                )}
              </div>
            )}

            {/* Optional 1-Line Distilled Takeaway */}
            {showDraftTakeaway && (
              <div className="sp-draft-takeaway-row">
                <Lightbulb size={15} className="sp-takeaway-ic" />
                <input
                  type="text"
                  className="sp-draft-takeaway-input"
                  value={draftTakeaway}
                  onChange={(e) => setDraftTakeaway(e.target.value)}
                  placeholder="🧠 Đúc kết bài học cốt lõi trong 1 câu (giúp sau này nhìn phát nhớ ngay)..."
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveQuickCapture();
                    }
                  }}
                />
              </div>
            )}

            {/* Kind Selector + Quick Tags Row */}
            <div className="sp-composer-meta-rows">
              <div className="sp-composer-kinds">
                <span className="sp-composer-label">
                  {manualKind ? 'Loại:' : '✨ Tự nhận:'}
                </span>
                {SPARK_KIND_ORDER.map((k) => {
                  const km = SPARK_KIND_META[k];
                  const isActive = effectiveDraftKind === k;
                  return (
                    <button
                      key={k}
                      type="button"
                      className={`sp-kind-chip ${isActive ? 'is-active' : ''}`}
                      style={
                        isActive
                          ? { borderColor: km.color, color: km.color, background: `${km.color}1c` }
                          : undefined
                      }
                      onClick={() => setManualKind((curr) => (curr === k ? null : k))}
                      title={km.hint}
                    >
                      {km.icon} {km.shortLabel}
                    </button>
                  );
                })}
              </div>

              <div className="sp-composer-tags-row">
                <Tag size={13} className="sp-tag-ic" />
                {allQuickTags.map((tag) => {
                  const active = combinedDraftTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      className={`sp-quick-tag-chip ${active ? 'is-active' : ''}`}
                      onClick={() => toggleDraftTag(tag)}
                    >
                      #{tag}
                    </button>
                  );
                })}
                <div className="sp-custom-tag-wrap">
                  <input
                    type="text"
                    className="sp-custom-tag-input"
                    value={customTagInput}
                    onChange={(e) => setCustomTagInput(e.target.value)}
                    placeholder="+ #tag..."
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomTag();
                      }
                    }}
                  />
                  {customTagInput.trim() && (
                    <button
                      type="button"
                      className="sp-custom-tag-add"
                      onClick={handleAddCustomTag}
                    >
                      <Plus size={12} />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Bottom Composer Action Bar */}
            <div className="sp-composer-footer">
              <div className="sp-composer-tools">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    const files = Array.from(e.target.files || []);
                    if (files.length > 0) void addCompressedImageFiles(files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  className="sp-tool-btn"
                  onClick={() => fileInputRef.current?.click()}
                  title="Đính kèm ảnh từ máy tính (hoặc bấm Ctrl+V dán thẳng ảnh chụp màn hình)"
                >
                  <ImageIcon size={14} /> Thêm ảnh / Ctrl+V
                </button>
                <button
                  type="button"
                  className={`sp-tool-btn ${showDraftTakeaway ? 'is-active' : ''}`}
                  onClick={() => setShowDraftTakeaway((v) => !v)}
                  title="Thêm 1 câu đúc kết bài học rút ra"
                >
                  <Lightbulb size={14} /> {showDraftTakeaway ? 'Ẩn đúc kết' : '+ Đúc kết bài học'}
                </button>
                <span className="sp-composer-tip">
                  💡 Kéo thả ảnh hoặc dán trực tiếp link Facebook / YouTube
                </span>
              </div>

              <button
                type="button"
                className="sp-submit-btn"
                onClick={handleSaveQuickCapture}
                disabled={
                  !draftTitle.trim() &&
                  !draftText.trim() &&
                  draftImages.length === 0 &&
                  !draftTakeaway.trim() &&
                  !activeDetectedLink
                }
              >
                <Zap size={15} />
                <span>Bắt Sóng Ngay</span>
                <kbd>Ctrl+Enter</kbd>
              </button>
            </div>
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 1: 🌊 DÒNG SÓNG (MAIN STREAM — CARDS OR ZALO FEED)
           ═══════════════════════════════════════════════════════════════════ */}
        {subTab === 'STREAM' && (
          <section className="sp-stream-section">
            {data.items.length === 0 ? (
              <div className="sp-empty-state">
                <div className="sp-empty-glow">⚡</div>
                <h2>Hộp Bắt Sóng của bạn đã sẵn sàng!</h2>
                <p>
                  Từ giờ thấy câu chuyện hay, video Facebook Reel / YouTube cuốn, câu nói đắt giá hoặc ý tưởng chợt lóe lên — chỉ cần bấm <kbd>Alt+8</kbd> rồi dán thẳng vào ô bên trên. Không còn phải tự nhắn Zalo rồi mất công nhặt lại nữa!
                </p>
                <div className="sp-empty-highlights">
                  <div className="sp-empty-feat">
                    <strong>🖼️ Dán ảnh 1 giây</strong>
                    <span>Chụp màn hình bài viết / câu chuyện → Ctrl+V là nén gọn & lưu ngay.</span>
                  </div>
                  <div className="sp-empty-feat">
                    <strong>🎬 Tự bắt Link & Nối ghi chú</strong>
                    <span>Dán link Facebook/YouTube → tự tách thẻ nguồn + cho phép nối tiếp cảm nhận ngay bên dưới.</span>
                  </div>
                  <div className="sp-empty-feat">
                    <strong>✨ Nhắc ôn để ngấm thật</strong>
                    <span>Góc Nhớ Lại tự chọn lại ghi chú cũ để bạn đọc ngấm, không bao giờ trôi mất như Zalo.</span>
                  </div>
                </div>
                <button
                  type="button"
                  className="sp-sample-btn"
                  onClick={() => {
                    const samples = createSampleSparkItems(todayStr);
                    onUpdateData((prev) => ({
                      ...prev,
                      items: [...samples, ...prev.items],
                    }));
                  }}
                >
                  <Sparkles size={15} /> Nạp thử 3 thẻ mẫu để trải nghiệm giao diện
                </button>
              </div>
            ) : (
              <>
                {/* Smart Filter Controls */}
                <div className="sp-filter-panel">
                  <HistoryFilterBar
                    todayStr={todayStr}
                    state={historyRange}
                    onChange={setHistoryRange}
                    totalCount={data.items.length}
                    filteredCount={filteredStreamItems.length}
                    presets={['TODAY', '3D', '7D', '30D', 'ALL', 'CUSTOM']}
                    searchPlaceholder="Tìm nhanh trong nội dung, đúc kết, link, ghi chú nối tiếp, #tag..."
                    compact
                  />

                  <div className="sp-filter-chips-row">
                    <button
                      type="button"
                      className={`sp-filter-chip ${kindFilter === 'ALL' ? 'is-active' : ''}`}
                      onClick={() => setKindFilter('ALL')}
                    >
                      Tất cả ({data.items.length})
                    </button>
                    {SPARK_KIND_ORDER.map((k) => {
                      const km = SPARK_KIND_META[k];
                      const count = kindCounts[k] || 0;
                      return (
                        <button
                          key={k}
                          type="button"
                          className={`sp-filter-chip ${kindFilter === k ? 'is-active' : ''}`}
                          onClick={() => setKindFilter((curr) => (curr === k ? 'ALL' : k))}
                        >
                          {km.icon} {km.shortLabel}
                          {count > 0 && <span className="sp-chip-num">{count}</span>}
                        </button>
                      );
                    })}

                    <span className="sp-filter-sep" />

                    {(
                      [
                        { id: 'INBOX', label: '📥 Mới bắt', count: stats.inboxCount },
                        { id: 'FAVORITE', label: '⭐ Tâm đắc', count: stats.favoriteCount },
                        { id: 'MASTERED', label: '💎 Đã ngấm', count: stats.masteredCount },
                        { id: 'WITH_IMAGE', label: '🖼️ Có ảnh', count: stats.withImagesCount },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={`sp-filter-chip is-facet ${
                          statusFacet === f.id ? 'is-active' : ''
                        }`}
                        onClick={() =>
                          setStatusFacet((curr) => (curr === f.id ? 'ALL' : f.id))
                        }
                      >
                        {f.label}
                        {f.count > 0 && <span className="sp-chip-num">{f.count}</span>}
                      </button>
                    ))}

                    {hasActiveFilters && (
                      <button
                        type="button"
                        className="sp-clear-filters-btn"
                        onClick={() => {
                          setKindFilter('ALL');
                          setStatusFacet('ALL');
                          setTagFilter(null);
                          setHistoryRange(createDefaultHistoryRange(todayStr, 'ALL'));
                        }}
                      >
                        <X size={12} /> Xóa bộ lọc
                      </button>
                    )}
                  </div>

                  {/* Top Tags Directory Strip */}
                  {stats.topTags.length > 0 && (
                    <div className="sp-top-tags-row">
                      <span className="sp-top-tags-label">Nhãn phổ biến:</span>
                      {stats.topTags.map((t) => (
                        <button
                          key={t.tag}
                          type="button"
                          className={`sp-tag-pill ${tagFilter === t.tag ? 'is-active' : ''}`}
                          onClick={() =>
                            setTagFilter((curr) => (curr === t.tag ? null : t.tag))
                          }
                        >
                          #{t.tag} <span>{t.count}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Items List — CARDS vs ZALO_FEED */}
                {filteredStreamItems.length === 0 ? (
                  <div className="sp-no-results">
                    <p>Không tìm thấy ghi chú nào khớp bộ lọc hiện tại.</p>
                    <button
                      type="button"
                      className="sp-btn-ghost-sm"
                      onClick={() => {
                        setKindFilter('ALL');
                        setStatusFacet('ALL');
                        setTagFilter(null);
                        setHistoryRange(createDefaultHistoryRange(todayStr, 'ALL'));
                      }}
                    >
                      Hiển thị lại toàn bộ ({data.items.length})
                    </button>
                  </div>
                ) : data.viewLayout === 'CARDS' ? (
                  <div className="sp-cards-grid">
                    {filteredStreamItems.map((it) => renderSparkCard(it, { mode: 'CARD' }))}
                  </div>
                ) : (
                  <div className="sp-zalo-stream">
                    {groupedFeedByDate.map((group) => (
                      <div key={group.date} className="sp-date-group">
                        <div className="sp-date-divider">
                          <span>{formatFriendlyDateHeading(group.date, todayStr)}</span>
                        </div>
                        <div className="sp-zalo-group-items">
                          {group.items.map((it) => renderSparkCard(it, { mode: 'ZALO' }))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 2: ✨ GÓC NHỚ LẠI & ÔN NGẤM (SPACED FLASHBACK SPOTLIGHT)
           ═══════════════════════════════════════════════════════════════════ */}
        {subTab === 'FLASHBACK' && (
          <section className="sp-flashback-section">
            {data.items.length === 0 || !currentFlashbackItem ? (
              <div className="sp-empty-state">
                <div className="sp-empty-glow">✨</div>
                <h2>Chưa có hạt giống nào để ôn lại</h2>
                <p>
                  Hãy quay sang tab <strong>🌊 Dòng Sóng</strong> để lưu những câu chuyện, video, câu từ hay đầu tiên của bạn. Sau đó Góc Nhớ Lại sẽ tự chọn ra 5 thẻ vàng mỗi ngày để bạn đọc ngấm!
                </p>
                <button
                  type="button"
                  className="sp-sample-btn"
                  onClick={() => setSubTab('STREAM')}
                >
                  <Waves size={15} /> Về Dòng Sóng bắt đầu lưu
                </button>
              </div>
            ) : (
              <div className="sp-flashback-shell">
                <div className="sp-flashback-topbar">
                  <div>
                    <div className="sp-fb-eyebrow">
                      ✨ ÔN NGẤM MỖI NGÀY • KHÔNG BAO GIỜ TRÔI MẤT NHƯ ZALO
                    </div>
                    <h2 className="sp-fb-heading">
                      Thẻ {Math.min(flashbackIndex + 1, flashbackDeck.length)} /{' '}
                      {flashbackDeck.length}
                      {reviewedToday && (
                        <span className="sp-fb-done-pill">✓ Đã giữ chuỗi hôm nay</span>
                      )}
                    </h2>
                  </div>

                  <div className="sp-fb-nav-controls">
                    <button
                      type="button"
                      className="sp-fb-nav-btn"
                      onClick={() => {
                        setFlashbackIndex((i) =>
                          i <= 0 ? flashbackDeck.length - 1 : i - 1
                        );
                        setEditingFlashbackTakeaway(false);
                      }}
                      disabled={flashbackDeck.length <= 1}
                    >
                      <ChevronLeft size={16} /> Trước
                    </button>
                    <button
                      type="button"
                      className="sp-fb-nav-btn"
                      onClick={() => {
                        setFlashbackIndex((i) => (i + 1) % flashbackDeck.length);
                        setEditingFlashbackTakeaway(false);
                      }}
                      disabled={flashbackDeck.length <= 1}
                    >
                      Tiếp <ChevronRight size={16} />
                    </button>
                    <button
                      type="button"
                      className="sp-fb-shuffle-btn"
                      onClick={reshuffleFlashback}
                    >
                      <Dice5 size={15} /> Xáo bộ mới
                    </button>
                  </div>
                </div>

                {/* Spotlight Reading Card */}
                <div
                  className="sp-fb-spotlight"
                  style={{
                    ['--sp-accent' as string]: SPARK_KIND_META[currentFlashbackItem.kind].color,
                  }}
                >
                  <div className="sp-fb-card-meta">
                    <span
                      className="sp-kind-badge"
                      style={{
                        color: SPARK_KIND_META[currentFlashbackItem.kind].color,
                        borderColor: `${SPARK_KIND_META[currentFlashbackItem.kind].color}55`,
                      }}
                    >
                      {SPARK_KIND_META[currentFlashbackItem.kind].icon}{' '}
                      {SPARK_KIND_META[currentFlashbackItem.kind].label}
                    </span>
                    <span className="sp-status-badge">
                      {SPARK_STATUS_META[currentFlashbackItem.status].icon}{' '}
                      {SPARK_STATUS_META[currentFlashbackItem.status].label}
                    </span>
                    <span className="sp-review-pill">
                      🔁 Đã ôn {currentFlashbackItem.reviewCount} lần
                    </span>
                    <span className="sp-time-label">
                      Lưu ngày {formatFriendlyDateHeading(currentFlashbackItem.date, todayStr)}
                    </span>
                  </div>

                  {currentFlashbackItem.title && (
                    <h2 className="sp-detail-title">{currentFlashbackItem.title}</h2>
                  )}

                  {currentFlashbackItem.link && (
                    <div className="sp-link-card is-large">
                      {currentFlashbackItem.link.thumbnailUrl && (
                        <a
                          href={currentFlashbackItem.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sp-link-thumb-wrap"
                        >
                          <img
                            src={currentFlashbackItem.link.thumbnailUrl}
                            alt=""
                            className="sp-link-thumb"
                          />
                        </a>
                      )}
                      <div className="sp-link-info">
                        <span className="sp-platform-pill">
                          {SPARK_PLATFORM_META[currentFlashbackItem.link.platform].icon}{' '}
                          {currentFlashbackItem.link.platformLabel}
                        </span>
                        <a
                          href={currentFlashbackItem.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sp-link-title"
                        >
                          {currentFlashbackItem.link.title || currentFlashbackItem.link.url}
                        </a>
                        {currentFlashbackItem.link.description && (
                          <p className="sp-link-desc">{currentFlashbackItem.link.description}</p>
                        )}
                      </div>
                    </div>
                  )}

                  {currentFlashbackItem.imageUris &&
                    currentFlashbackItem.imageUris.length > 0 && (
                      <div className="sp-fb-images">
                        {currentFlashbackItem.imageUris.map((uri, idx) => (
                          <button
                            key={`fb-img-${idx}`}
                            type="button"
                            className="sp-fb-img-btn"
                            onClick={() => openSparkGallery(currentFlashbackItem, idx)}
                          >
                            <img src={resolveProofImageUrl(uri)} alt={`Ảnh ${idx + 1}`} />
                          </button>
                        ))}
                      </div>
                    )}

                  {currentFlashbackItem.content && (
                    <div className="sp-fb-body">{currentFlashbackItem.content}</div>
                  )}

                  {/* Takeaway / Inline Reflection Editor */}
                  <div className="sp-fb-takeaway-zone">
                    {editingFlashbackTakeaway ? (
                      <div className="sp-fb-takeaway-edit">
                        <input
                          type="text"
                          autoFocus
                          className="sp-edit-input"
                          value={flashbackTakeawayDraft}
                          onChange={(e) => setFlashbackTakeawayDraft(e.target.value)}
                          placeholder="Đúc kết 1 câu sắc bén nhất bạn rút ra sau khi đọc lại..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              onUpdateData((prev) => ({
                                ...prev,
                                items: prev.items.map((it) =>
                                  it.id === currentFlashbackItem.id
                                    ? {
                                        ...it,
                                        takeaway: flashbackTakeawayDraft.trim() || undefined,
                                        updatedAt: Date.now(),
                                      }
                                    : it
                                ),
                              }));
                              setEditingFlashbackTakeaway(false);
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="sp-btn-primary-sm"
                          onClick={() => {
                            onUpdateData((prev) => ({
                              ...prev,
                              items: prev.items.map((it) =>
                                it.id === currentFlashbackItem.id
                                  ? {
                                      ...it,
                                      takeaway: flashbackTakeawayDraft.trim() || undefined,
                                      updatedAt: Date.now(),
                                    }
                                  : it
                              ),
                            }));
                            setEditingFlashbackTakeaway(false);
                          }}
                        >
                          Lưu đúc kết
                        </button>
                      </div>
                    ) : currentFlashbackItem.takeaway ? (
                      <div className="sp-takeaway-box is-large">
                        <span className="sp-takeaway-label">
                          <Lightbulb size={15} /> Đúc kết vàng:
                        </span>
                        <span className="sp-fb-takeaway-text">
                          {currentFlashbackItem.takeaway}
                        </span>
                        <button
                          type="button"
                          className="sp-btn-ghost-sm"
                          onClick={() => {
                            setFlashbackTakeawayDraft(currentFlashbackItem.takeaway || '');
                            setEditingFlashbackTakeaway(true);
                          }}
                        >
                          Sửa
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="sp-fb-add-takeaway-btn"
                        onClick={() => {
                          setFlashbackTakeawayDraft('');
                          setEditingFlashbackTakeaway(true);
                        }}
                      >
                        <Lightbulb size={14} /> + Viết 1 câu đúc kết cho thẻ này
                      </button>
                    )}
                  </div>

                  {/* Follow-up notes inside Flashback */}
                  {currentFlashbackItem.followUps &&
                    currentFlashbackItem.followUps.length > 0 && (
                      <div className="sp-followups-list">
                        {currentFlashbackItem.followUps.map((fu) =>
                          renderFollowUpBubble(currentFlashbackItem.id, fu, true)
                        )}
                      </div>
                    )}

                  <div className="sp-fb-append-row">
                    <button
                      type="button"
                      className="sp-fb-add-followup-modal-btn"
                      onClick={() =>
                        setFollowUpModal({
                          mode: 'ADD',
                          itemId: currentFlashbackItem.id,
                          text: '',
                        })
                      }
                    >
                      <MessageSquarePlus size={15} />
                      <span>✍️ Đọc lại hôm nay bạn ngộ thêm điều gì? Bấm để viết ghi chú nối tiếp...</span>
                    </button>
                    <button
                      type="button"
                      className="sp-btn-ghost-sm"
                      onClick={() => handleStartEdit(currentFlashbackItem)}
                      title="Mở cửa sổ sửa đầy đủ thẻ này"
                    >
                      <Edit3 size={14} /> Sửa thẻ
                    </button>
                  </div>

                  {/* Big Review Actions */}
                  <div className="sp-fb-actions-row">
                    <button
                      type="button"
                      className="sp-fb-action-reviewed"
                      onClick={() => {
                        handleSetStatus(currentFlashbackItem.id, 'REVIEWED', true);
                        if (flashbackDeck.length > 1) {
                          setFlashbackIndex((i) => (i + 1) % flashbackDeck.length);
                        }
                      }}
                    >
                      👀 Đã đọc lại (+1 lần ôn)
                    </button>

                    <button
                      type="button"
                      className="sp-fb-action-mastered"
                      onClick={() => {
                        handleSetStatus(currentFlashbackItem.id, 'MASTERED', true);
                        if (flashbackDeck.length > 1) {
                          setFlashbackIndex((i) => (i + 1) % flashbackDeck.length);
                        }
                      }}
                    >
                      <CheckCircle2 size={16} /> 💎 Đã ngấm sâu! (+1 ôn & Thẻ tiếp)
                    </button>

                    {!currentFlashbackItem.promotedToMindsetId ? (
                      <button
                        type="button"
                        className="sp-fb-action-promote"
                        onClick={() => onPromoteToMindVault(currentFlashbackItem)}
                      >
                        <Sparkles size={15} /> Thăng hạng sang MindVault
                      </button>
                    ) : (
                      <span className="sp-promoted-pill is-large">
                        <BookmarkCheck size={14} /> Đã lưu ở Kho Tư Duy MindVault
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            TAB 3: 📥 HỘP CHỜ DỌN (TRIAGE INBOX)
           ═══════════════════════════════════════════════════════════════════ */}
        {subTab === 'INBOX' && (
          <section className="sp-inbox-section">
            <div className="sp-inbox-banner">
              <div>
                <h3>📥 Hộp Chờ Dọn ({inboxItems.length} mục mới bắt)</h3>
                <p>
                  Lúc rảnh lướt nhanh qua các ghi chú mới quăng vào: gắn thêm 1 câu đúc kết, đánh dấu <strong>👀 Đã xem</strong> hoặc <strong>💎 Đã ngấm</strong>, hay đẩy tinh hoa sang <strong>MindVault (Alt+4)</strong>.
                </p>
              </div>
              {inboxItems.length > 0 && (
                <button
                  type="button"
                  className="sp-btn-ghost-sm"
                  onClick={() => {
                    const now = Date.now();
                    onUpdateData((prev) => ({
                      ...prev,
                      items: prev.items.map((it) =>
                        it.status === 'INBOX'
                          ? { ...it, status: 'REVIEWED', updatedAt: now }
                          : it
                      ),
                    }));
                  }}
                >
                  <Check size={14} /> Đánh dấu tất cả đã xem
                </button>
              )}
            </div>

            {inboxItems.length === 0 ? (
              <div className="sp-inbox-zero">
                <div className="sp-inbox-zero-icon">✨</div>
                <h3>Hộp Chờ Dọn sạch bóng (Inbox Zero)!</h3>
                <p>
                  Mọi ghi chú bạn bắt sóng đều đã được phân loại & xem lại gọn gàng. Bạn có thể vào{' '}
                  <button
                    type="button"
                    className="sp-inline-link"
                    onClick={() => setSubTab('FLASHBACK')}
                  >
                    ✨ Góc Nhớ Lại
                  </button>{' '}
                  để ôn ngấm các tinh hoa đã lưu!
                </p>
              </div>
            ) : (
              <div className="sp-cards-grid">
                {inboxItems.map((it) => renderSparkCard(it, { mode: 'INBOX' }))}
              </div>
            )}
          </section>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            MODAL 0: XEM CHI TIẾT ĐẦY ĐỦ THẺ SÓNG (BẤM VÀO THẺ GỌN ĐỂ MỞ)
           ═══════════════════════════════════════════════════════════════════ */}
        {detailItem && (() => {
          const kindMeta = SPARK_KIND_META[detailItem.kind];
          const statusMeta = SPARK_STATUS_META[detailItem.status];
          const platformMeta = detailItem.link
            ? SPARK_PLATFORM_META[detailItem.link.platform]
            : null;
          const isConfirmingDelete = confirmDeleteId === detailItem.id;
          const hasPrev = detailNavIndex > 0;
          const hasNext =
            detailNavIndex >= 0 && detailNavIndex < detailNavList.length - 1;

          return (
            <div
              className="sp-modal-backdrop is-detail-modal"
              onClick={() => setViewingDetailId(null)}
              role="dialog"
              aria-modal="true"
              aria-label="Chi tiết thẻ Hộp Bắt Sóng"
            >
              <div
                className="sp-modal-dialog is-detail-dialog"
                style={{ ['--sp-accent' as string]: kindMeta.color }}
                onClick={(e) => e.stopPropagation()}
              >
                {/* Detail Modal Header */}
                <div className="sp-modal-header is-detail-head">
                  <div className="sp-card-badges">
                    <span
                      className="sp-kind-badge"
                      style={{ borderColor: `${kindMeta.color}55`, color: kindMeta.color }}
                    >
                      {kindMeta.icon} {kindMeta.label}
                    </span>
                    <span
                      className="sp-status-badge"
                      style={{
                        color: statusMeta.color,
                        borderColor: `${statusMeta.color}44`,
                      }}
                    >
                      {statusMeta.icon} {statusMeta.label}
                    </span>
                    {detailItem.reviewCount > 0 && (
                      <span className="sp-review-pill">🔁 ×{detailItem.reviewCount}</span>
                    )}
                    {detailItem.promotedToMindsetId && (
                      <span className="sp-promoted-pill">
                        <BookmarkCheck size={12} /> MindVault
                      </span>
                    )}
                  </div>

                  <div className="sp-detail-head-right">
                    <span className="sp-time-label">
                      {formatTimeHM(detailItem.createdAt)} •{' '}
                      {formatFriendlyDateHeading(detailItem.date, todayStr)}
                    </span>

                    {detailNavList.length > 1 && (
                      <div className="sp-detail-nav-arrows">
                        <button
                          type="button"
                          className="sp-icon-btn"
                          disabled={!hasPrev}
                          onClick={() => {
                            if (hasPrev) {
                              setConfirmDeleteId(null);
                              setViewingDetailId(detailNavList[detailNavIndex - 1].id);
                            }
                          }}
                          title="Thẻ trước (←)"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <button
                          type="button"
                          className="sp-icon-btn"
                          disabled={!hasNext}
                          onClick={() => {
                            if (hasNext) {
                              setConfirmDeleteId(null);
                              setViewingDetailId(detailNavList[detailNavIndex + 1].id);
                            }
                          }}
                          title="Thẻ tiếp theo (→)"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      className={`sp-icon-btn ${detailItem.isPinned ? 'is-active-pin' : ''}`}
                      onClick={() => handleTogglePin(detailItem.id)}
                      title={detailItem.isPinned ? 'Bỏ ghim' : 'Ghim lên đầu'}
                    >
                      {detailItem.isPinned ? <PinOff size={15} /> : <Pin size={15} />}
                    </button>
                    <button
                      type="button"
                      className={`sp-icon-btn ${detailItem.isFavorite ? 'is-active-fav' : ''}`}
                      onClick={() => handleToggleFavorite(detailItem.id)}
                      title={detailItem.isFavorite ? 'Bỏ tâm đắc' : 'Đánh dấu tâm đắc ⭐'}
                    >
                      <Star
                        size={15}
                        fill={detailItem.isFavorite ? 'currentColor' : 'none'}
                      />
                    </button>
                    <button
                      type="button"
                      className="sp-icon-btn"
                      onClick={() => setViewingDetailId(null)}
                      title="Đóng (Esc)"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                {/* Detail Modal Scrollable Content */}
                <div className="sp-modal-body is-detail-body">
                  {detailItem.title && (
                    <h2 className="sp-detail-title">{detailItem.title}</h2>
                  )}

                  {/* Rich Link Preview Card */}
                  {detailItem.link && platformMeta && (
                    <div className="sp-link-card is-large">
                      {detailItem.link.thumbnailUrl && (
                        <a
                          href={detailItem.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sp-link-thumb-wrap"
                        >
                          <img
                            src={detailItem.link.thumbnailUrl}
                            alt={detailItem.link.title || detailItem.link.platformLabel}
                            className="sp-link-thumb"
                            onError={(e) => {
                              (e.currentTarget.parentElement as HTMLElement | null)?.classList.add(
                                'is-hidden'
                              );
                            }}
                          />
                        </a>
                      )}
                      <div className="sp-link-info">
                        <div className="sp-link-platform-row">
                          <span
                            className="sp-platform-pill"
                            style={{
                              color: platformMeta.color,
                              borderColor: `${platformMeta.color}44`,
                            }}
                          >
                            {platformMeta.icon} {detailItem.link.platformLabel}
                          </span>
                          <span className="sp-link-domain">{detailItem.link.domain}</span>
                        </div>
                        <a
                          href={detailItem.link.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="sp-link-title"
                        >
                          {detailItem.link.title || detailItem.link.url}
                        </a>
                        {detailItem.link.description && (
                          <p className="sp-link-desc">{detailItem.link.description}</p>
                        )}
                        <div className="sp-link-actions">
                          <a
                            href={detailItem.link.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="sp-link-open-btn"
                          >
                            <ExternalLink size={12} /> Mở nguồn
                          </a>
                          <button
                            type="button"
                            className="sp-link-copy-btn"
                            onClick={() =>
                              handleCopyText(`${detailItem.id}-url`, detailItem.link!.url)
                            }
                          >
                            {copiedId === `${detailItem.id}-url` ? (
                              <Check size={12} />
                            ) : (
                              <Copy size={12} />
                            )}
                            {copiedId === `${detailItem.id}-url` ? 'Đã copy' : 'Copy link'}
                          </button>
                          {!detailItem.link.title && (
                            <button
                              type="button"
                              className="sp-link-copy-btn"
                              onClick={() =>
                                void hydrateSavedItemLink(
                                  detailItem.id,
                                  detailItem.link!.url
                                )
                              }
                            >
                              <RefreshCw size={11} /> Lấy tiêu đề
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Full Images Gallery (Click opens full-screen Lightbox!) */}
                  {detailItem.imageUris && detailItem.imageUris.length > 0 && (
                    <div
                      className={`sp-image-gallery is-detail-gallery ${
                        detailItem.imageUris.length === 1 ? 'is-single' : 'is-multi'
                      }`}
                    >
                      {detailItem.imageUris.map((uri, idx) => (
                        <button
                          key={`${detailItem.id}-dt-img-${idx}`}
                          type="button"
                          className="sp-image-thumb-btn"
                          onClick={() => openSparkGallery(detailItem, idx)}
                          title="Bấm để phóng to toàn màn hình sắc nét"
                        >
                          <img
                            src={resolveProofImageUrl(uri)}
                            alt={`Ảnh đính kèm ${idx + 1}`}
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Full Content */}
                  {detailItem.content && (
                    <div
                      className={`sp-card-content is-detail-text ${
                        detailItem.kind === 'QUOTE' ? 'is-quote-style' : ''
                      }`}
                    >
                      {detailItem.content}
                    </div>
                  )}

                  {/* Golden Takeaway */}
                  {detailItem.takeaway && (
                    <div className="sp-takeaway-box is-large">
                      <span className="sp-takeaway-label">
                        <Lightbulb size={15} /> Đúc kết:
                      </span>
                      <span>{detailItem.takeaway}</span>
                    </div>
                  )}

                  {/* Follow-up Notes Mini-Thread */}
                  <div className="sp-detail-followups-block">
                    <div className="sp-edit-label-row">
                      <span className="sp-edit-label">
                        ↳ Ghi chú nối tiếp ({detailItem.followUps?.length || 0})
                      </span>
                      <button
                        type="button"
                        className="sp-edit-mini-btn"
                        onClick={() =>
                          setFollowUpModal({
                            mode: 'ADD',
                            itemId: detailItem.id,
                            text: '',
                          })
                        }
                      >
                        <MessageSquarePlus size={12} /> + Nối thêm dòng
                      </button>
                    </div>
                    {detailItem.followUps && detailItem.followUps.length > 0 ? (
                      <div className="sp-followups-list">
                        {detailItem.followUps.map((fu) =>
                          renderFollowUpBubble(detailItem.id, fu, true)
                        )}
                      </div>
                    ) : (
                      <div className="sp-detail-empty-fu">
                        Chưa có dòng ghi chú nối tiếp nào — bấm <strong>+ Nối thêm dòng</strong> để ghi thêm cảm nhận mới.
                      </div>
                    )}
                  </div>

                  {/* Tags */}
                  {detailItem.tags.length > 0 && (
                    <div className="sp-card-tags">
                      {detailItem.tags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          className={`sp-tag-pill ${tagFilter === tag ? 'is-active' : ''}`}
                          onClick={() => {
                            setSubTab('STREAM');
                            setTagFilter((curr) => (curr === tag ? null : tag));
                            setViewingDetailId(null);
                          }}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Detail Modal Footer Actions */}
                <div className="sp-modal-footer">
                  <div className="sp-modal-footer-left">
                    {detailItem.status === 'INBOX' && (
                      <button
                        type="button"
                        className="sp-action-pill is-reviewed"
                        onClick={() =>
                          handleSetStatus(detailItem.id, 'REVIEWED', true)
                        }
                      >
                        👀 Đã xem
                      </button>
                    )}

                    <button
                      type="button"
                      className={`sp-action-pill ${
                        detailItem.status === 'MASTERED' ? 'is-mastered' : ''
                      }`}
                      onClick={() =>
                        handleSetStatus(
                          detailItem.id,
                          detailItem.status === 'MASTERED' ? 'REVIEWED' : 'MASTERED',
                          detailItem.status !== 'MASTERED'
                        )
                      }
                    >
                      <CheckCircle2 size={14} />
                      <span>
                        {detailItem.status === 'MASTERED' ? 'Đã ngấm ✓' : 'Đã ngấm'}
                      </span>
                    </button>

                    <button
                      type="button"
                      className="sp-action-pill"
                      onClick={() =>
                        setFollowUpModal({
                          mode: 'ADD',
                          itemId: detailItem.id,
                          text: '',
                        })
                      }
                    >
                      <MessageSquarePlus size={14} />
                      <span>Nối thêm</span>
                    </button>

                    <button
                      type="button"
                      className="sp-action-pill"
                      onClick={() => handleStartEdit(detailItem)}
                    >
                      <Edit3 size={14} />
                      <span>Sửa thẻ</span>
                    </button>

                    {!detailItem.promotedToMindsetId && (
                      <button
                        type="button"
                        className="sp-action-pill is-promote"
                        onClick={() => onPromoteToMindVault(detailItem)}
                      >
                        <Sparkles size={14} />
                        <span>Sang MindVault</span>
                      </button>
                    )}
                  </div>

                  <div className="sp-modal-footer-right">
                    {isConfirmingDelete ? (
                      <div className="sp-confirm-del-row">
                        <button
                          type="button"
                          className="sp-del-confirm-btn"
                          onClick={() => handleDeleteItem(detailItem.id)}
                        >
                          Xóa hẳn
                        </button>
                        <button
                          type="button"
                          className="sp-btn-ghost-sm"
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Hủy
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="sp-icon-btn is-danger"
                        onClick={() => setConfirmDeleteId(detailItem.id)}
                        title="Xóa thẻ này"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* ═══════════════════════════════════════════════════════════════════
            MODAL 1: THÊM / SỬA GHI CHÚ NỐI TIẾP (KHUNG GÕ NHIỀU DÒNG RỘNG RÃI)
           ═══════════════════════════════════════════════════════════════════ */}
        {followUpModal && followUpParentItem && (
          <div
            className="sp-modal-backdrop"
            onClick={() => setFollowUpModal(null)}
            role="dialog"
            aria-modal="true"
            aria-label={
              followUpModal.mode === 'EDIT'
                ? 'Sửa ghi chú nối tiếp'
                : 'Thêm ghi chú nối tiếp'
            }
          >
            <div
              className="sp-modal-dialog is-followup-modal"
              onClick={(e) => e.stopPropagation()}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setFollowUpModal(null);
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleSubmitFollowUpModal();
                }
              }}
            >
              <div className="sp-modal-header">
                <div className="sp-modal-title-group">
                  <div className="sp-modal-icon">
                    {followUpModal.mode === 'EDIT' ? (
                      <Edit3 size={17} />
                    ) : (
                      <MessageSquarePlus size={17} />
                    )}
                  </div>
                  <div>
                    <h3>
                      {followUpModal.mode === 'EDIT'
                        ? 'Sửa Dòng Ghi Chú Nối Tiếp'
                        : 'Thêm Ghi Chú Nối Tiếp'}
                    </h3>
                    <p>
                      Gõ thoải mái nhiều dòng (Enter để xuống dòng • Ctrl+Enter để lưu ngay)
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="sp-icon-btn"
                  onClick={() => setFollowUpModal(null)}
                  title="Đóng (Esc)"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sp-modal-body">
                {/* Compact Parent Context Strip */}
                <div className="sp-modal-context-strip">
                  {((followUpParentItem.imageUris && followUpParentItem.imageUris[0]) ||
                    followUpParentItem.link?.thumbnailUrl) && (
                    <img
                      src={
                        followUpParentItem.imageUris?.[0]
                          ? resolveProofImageUrl(followUpParentItem.imageUris[0])
                          : followUpParentItem.link!.thumbnailUrl
                      }
                      alt=""
                      className="sp-modal-context-thumb"
                    />
                  )}
                  <div className="sp-modal-context-text">
                    <div className="sp-modal-context-meta">
                      <span
                        className="sp-kind-badge"
                        style={{
                          color: SPARK_KIND_META[followUpParentItem.kind].color,
                          borderColor: `${SPARK_KIND_META[followUpParentItem.kind].color}55`,
                        }}
                      >
                        {SPARK_KIND_META[followUpParentItem.kind].icon}{' '}
                        {SPARK_KIND_META[followUpParentItem.kind].shortLabel}
                      </span>
                      {followUpParentItem.link && (
                        <span className="sp-link-domain">
                          {followUpParentItem.link.platformLabel}
                        </span>
                      )}
                    </div>
                    <div className="sp-modal-context-snippet">
                      {followUpParentItem.takeaway ||
                        followUpParentItem.content ||
                        followUpParentItem.link?.title ||
                        followUpParentItem.link?.url ||
                        'Thẻ hình ảnh đã lưu'}
                    </div>
                  </div>
                </div>

                <label className="sp-edit-label">
                  {followUpModal.mode === 'EDIT'
                    ? '✏️ Chỉnh sửa nội dung dòng nối tiếp'
                    : '💬 Cảm nhận, bài học hoặc ghi chú nối tiếp của bạn'}
                </label>
                <textarea
                  ref={followUpTextareaRef}
                  rows={7}
                  className="sp-modal-big-textarea"
                  value={followUpModal.text}
                  onChange={(e) =>
                    setFollowUpModal((curr) =>
                      curr ? { ...curr, text: e.target.value } : null
                    )
                  }
                  placeholder="Viết thoải mái nhiều dòng suy nghĩ, ví dụ ứng dụng, câu từ muốn nhớ... (Nhấn Enter để xuống dòng, Ctrl + Enter để lưu)"
                />

                {followUpModal.mode === 'ADD' &&
                  followUpParentItem.followUps &&
                  followUpParentItem.followUps.length > 0 && (
                    <div className="sp-modal-prev-followups">
                      <span className="sp-edit-label">
                        Các dòng nối tiếp đã có ({followUpParentItem.followUps.length} — bấm vào để sửa):
                      </span>
                      <div className="sp-modal-prev-list">
                        {followUpParentItem.followUps.map((fu) => (
                          <button
                            key={fu.id}
                            type="button"
                            className="sp-modal-prev-item"
                            onClick={() =>
                              setFollowUpModal({
                                mode: 'EDIT',
                                itemId: followUpParentItem.id,
                                followUpId: fu.id,
                                text: fu.text,
                              })
                            }
                            title="Bấm để chuyển sang sửa dòng này"
                          >
                            <span className="sp-followup-dot">↳</span>
                            <span>{fu.text}</span>
                            <Edit3 size={11} />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </div>

              <div className="sp-modal-footer">
                <div className="sp-modal-footer-left">
                  {followUpModal.mode === 'EDIT' && followUpModal.followUpId ? (
                    <button
                      type="button"
                      className="sp-del-confirm-btn"
                      onClick={() =>
                        handleDeleteFollowUp(
                          followUpModal.itemId,
                          followUpModal.followUpId!
                        )
                      }
                    >
                      <Trash2 size={13} /> Xóa dòng này
                    </button>
                  ) : (
                    <span className="sp-modal-char-hint">
                      {followUpModal.text.length} ký tự • Enter xuống dòng
                    </span>
                  )}
                </div>

                <div className="sp-modal-footer-right">
                  <button
                    type="button"
                    className="sp-btn-ghost-sm"
                    onClick={() => setFollowUpModal(null)}
                  >
                    Hủy (Esc)
                  </button>
                  <button
                    type="button"
                    className="sp-submit-btn"
                    disabled={!followUpModal.text.trim()}
                    onClick={handleSubmitFollowUpModal}
                  >
                    <Send size={14} />
                    <span>
                      {followUpModal.mode === 'EDIT'
                        ? 'Lưu chỉnh sửa'
                        : 'Lưu dòng nối tiếp'}
                    </span>
                    <kbd>Ctrl+Enter</kbd>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════════════
            MODAL 2: CHỈNH SỬA TOÀN BỘ THẺ SÓNG (RỘNG RÃI, ĐIỀN SẴN 100%)
           ═══════════════════════════════════════════════════════════════════ */}
        {editingItem && (
          <div
            className="sp-modal-backdrop"
            onClick={() => setEditingId(null)}
            role="dialog"
            aria-modal="true"
            aria-label="Chỉnh sửa thẻ Hộp Bắt Sóng"
          >
            <div
              className="sp-modal-dialog is-edit-card-modal"
              onClick={(e) => e.stopPropagation()}
              onPaste={handleEditPaste}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setEditingId(null);
                } else if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                  e.preventDefault();
                  handleSaveEdit(editingItem.id);
                }
              }}
            >
              <div className="sp-modal-header">
                <div className="sp-modal-title-group">
                  <div className="sp-modal-icon">
                    <Edit3 size={17} />
                  </div>
                  <div>
                    <h3>Chỉnh Sửa Toàn Bộ Thẻ Sóng</h3>
                    <p>
                      Đã điền sẵn toàn bộ link, ảnh, nội dung & dòng nối tiếp • Dán Ctrl+V để thêm ảnh mới
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="sp-icon-btn"
                  onClick={() => setEditingId(null)}
                  title="Đóng (Esc)"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="sp-modal-body">
                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">📌 Tiêu đề sóng (hiển thị nổi bật trên thẻ)</label>
                  <input
                    type="text"
                    className="sp-edit-input"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    placeholder="VD: Câu chuyện ngựa đen ngựa trắng, 2k2 người ta, Be kind for no reason..."
                  />
                </div>

                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">Phân loại</label>
                  <div className="sp-edit-kinds">
                    {SPARK_KIND_ORDER.map((k) => {
                      const km = SPARK_KIND_META[k];
                      return (
                        <button
                          key={k}
                          type="button"
                          className={`sp-kind-chip ${editKind === k ? 'is-active' : ''}`}
                          onClick={() => setEditKind(k)}
                        >
                          {km.icon} {km.shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">
                    🔗 Đường link nguồn (để trống nếu không gắn link)
                  </label>
                  <input
                    type="url"
                    className="sp-edit-input"
                    value={editLinkUrl}
                    onChange={(e) => setEditLinkUrl(e.target.value)}
                    placeholder="https://www.facebook.com/... hoặc YouTube / Web..."
                  />
                  {editLinkUrl.trim() && (
                    <input
                      type="text"
                      className="sp-edit-input"
                      value={editLinkTitle}
                      onChange={(e) => setEditLinkTitle(e.target.value)}
                      placeholder="Tiêu đề ngắn gọn hiển thị cho đường link (tùy chọn)..."
                    />
                  )}
                </div>

                <div className="sp-edit-field-group">
                  <div className="sp-edit-label-row">
                    <label className="sp-edit-label">
                      🖼️ Ảnh đính kèm ({editImages.length})
                    </label>
                    <input
                      ref={editFileInputRef}
                      type="file"
                      accept="image/*"
                      multiple
                      hidden
                      onChange={(e) => {
                        const files = Array.from(e.target.files || []);
                        if (files.length > 0) void addCompressedEditImageFiles(files);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      className="sp-edit-mini-btn"
                      onClick={() => editFileInputRef.current?.click()}
                    >
                      <ImageIcon size={12} /> + Thêm ảnh / Ctrl+V
                    </button>
                  </div>
                  {(editImages.length > 0 || isCompressingEditImg) && (
                    <div className="sp-draft-images-row">
                      {editImages.map((imgUri, idx) => (
                        <div key={`edit-img-${idx}`} className="sp-draft-img-item">
                          <img src={resolveProofImageUrl(imgUri)} alt={`Ảnh ${idx + 1}`} />
                          <button
                            type="button"
                            className="sp-draft-img-remove"
                            onClick={() =>
                              setEditImages((prev) => prev.filter((_, i) => i !== idx))
                            }
                            title="Gỡ ảnh này khỏi sóng"
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                      {isCompressingEditImg && (
                        <div className="sp-draft-img-loading">Đang nén ảnh...</div>
                      )}
                    </div>
                  )}
                </div>

                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">📝 Nội dung ghi nhớ chính</label>
                  <textarea
                    className="sp-edit-textarea"
                    rows={4}
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    placeholder="Viết nội dung chính, câu chuyện, câu nói hoặc ghi chú của bạn..."
                  />
                </div>

                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">🧠 Đúc kết bài học cốt lõi</label>
                  <textarea
                    className="sp-edit-textarea"
                    rows={2}
                    value={editTakeaway}
                    onChange={(e) => setEditTakeaway(e.target.value)}
                    placeholder="Bài học sắc bén nhất bạn muốn nhớ ngay khi nhìn lại..."
                  />
                </div>

                <div className="sp-edit-field-group">
                  <div className="sp-edit-label-row">
                    <label className="sp-edit-label">
                      ↳ Các dòng ghi chú nối tiếp ({editFollowUps.length})
                    </label>
                    <button
                      type="button"
                      className="sp-edit-mini-btn"
                      onClick={() =>
                        setEditFollowUps((prev) => [
                          ...prev,
                          {
                            id: `fu-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                            text: '',
                            createdAt: Date.now(),
                          },
                        ])
                      }
                    >
                      <Plus size={12} /> Thêm dòng nối tiếp
                    </button>
                  </div>
                  {editFollowUps.length > 0 && (
                    <div className="sp-edit-followups-stack">
                      {editFollowUps.map((fu, idx) => (
                        <div key={fu.id} className="sp-edit-followup-row is-multiline">
                          <span className="sp-followup-dot">↳</span>
                          <textarea
                            rows={3}
                            className="sp-edit-textarea"
                            value={fu.text}
                            onChange={(e) =>
                              setEditFollowUps((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, text: e.target.value } : row
                                )
                              )
                            }
                            placeholder={`Dòng ghi chú nối tiếp #${idx + 1}... (Enter xuống dòng thoải mái)`}
                          />
                          <button
                            type="button"
                            className="sp-icon-btn is-danger"
                            onClick={() =>
                              setEditFollowUps((prev) => prev.filter((_, i) => i !== idx))
                            }
                            title="Xóa dòng nối tiếp này"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="sp-edit-field-group">
                  <label className="sp-edit-label">🏷️ Thẻ nhãn (#tag)</label>
                  <input
                    type="text"
                    className="sp-edit-input"
                    value={editTagsText}
                    onChange={(e) => setEditTagsText(e.target.value)}
                    placeholder="Cách nhau dấu phẩy, VD: TưDuy, GiaoTiếp, BàiHọc"
                  />
                </div>
              </div>

              <div className="sp-modal-footer">
                <div className="sp-modal-footer-left">
                  <span className="sp-modal-char-hint">
                    Enter xuống dòng • Ctrl+Enter để lưu toàn bộ
                  </span>
                </div>
                <div className="sp-modal-footer-right">
                  <button
                    type="button"
                    className="sp-btn-ghost-sm"
                    onClick={() => setEditingId(null)}
                  >
                    Hủy (Esc)
                  </button>
                  <button
                    type="button"
                    className="sp-submit-btn"
                    onClick={() => handleSaveEdit(editingItem.id)}
                  >
                    <Check size={15} />
                    <span>Lưu thay đổi</span>
                    <kbd>Ctrl+Enter</kbd>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }
);

SparkCaptureView.displayName = 'SparkCaptureView';
