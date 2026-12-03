import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookOpen,
  Brain,
  Compass,
  Copy,
  Download,
  ExternalLink,
  Headphones,
  Languages,
  Layers,
  Map as MapIcon,
  Mic,
  Moon,
  Music,
  PenTool,
  PlusCircle,
  Search,
  Settings2,
  Sparkles,
  Star,
  Sun,
  Timer,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  HuayuCategoryId,
  HuayuHubData,
  HuayuLevel,
  HuayuMethodStatus,
  HuayuResourceItem,
  HuayuSongItem,
} from '../types/models';
import {
  HUAYU_CATEGORIES,
  HUAYU_DAILY_QUOTES,
  HUAYU_INITIAL_RESOURCES,
  HUAYU_PINYIN_CHART,
} from '../data/huayuHubData';
import {
  HUAYU_BRAIN_METHODS,
  HUAYU_CURATED_SONGS,
  HUAYU_METHOD_COMBOS,
  HUAYU_METHOD_PILLARS,
  HuayuMethodPillar,
} from '../data/huayuBrainMethodsData';
import { HuayuSongStudio } from '../components/HuayuSongStudio';

type HuayuWorkspaceTab = 'RESOURCES' | 'SONGS' | 'METHODS';

interface HuayuHubViewProps {
  data: HuayuHubData;
  onUpdateData: (updater: (prev: HuayuHubData) => HuayuHubData) => void;
  onStartStudyPomodoro: (resource: HuayuResourceItem) => void;
  onShowMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
}

const LEVEL_LABELS: Record<HuayuLevel, string> = {
  all: 'Mọi cấp độ',
  beginner: 'Sơ cấp (HSK 1-2)',
  intermediate: 'Trung cấp (HSK 3-4)',
  advanced: 'Cao cấp (HSK 5-6+)',
};

function renderCategoryIcon(catId: HuayuCategoryId, size: number = 15) {
  switch (catId) {
    case 'music':
      return <Music size={size} />;
    case 'brainhack':
      return <Brain size={size} />;
    case 'listening':
      return <Headphones size={size} />;
    case 'speaking':
      return <Mic size={size} />;
    case 'reading':
      return <BookOpen size={size} />;
    case 'vocab':
      return <Layers size={size} />;
    case 'grammar':
      return <PenTool size={size} />;
    case 'exam':
      return <Award size={size} />;
    case 'dictionary':
      return <Search size={size} />;
    case 'video':
      return <Video size={size} />;
    default:
      return <Compass size={size} />;
  }
}

export const HuayuHubView: React.FC<HuayuHubViewProps> = React.memo(({
  data,
  onUpdateData,
  onStartStudyPomodoro,
  onShowMessage,
}) => {
  const [workspaceTab, setWorkspaceTab] = useState<HuayuWorkspaceTab>('RESOURCES');
  const [activeCategory, setActiveCategory] = useState<HuayuCategoryId>('all');
  const [activeLevel, setActiveLevel] = useState<HuayuLevel>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyFavorites, setOnlyFavorites] = useState(false);

  // Methods Research Library Filters
  const [methodPillar, setMethodPillar] = useState<HuayuMethodPillar | 'ALL'>('ALL');
  const [methodSearch, setMethodSearch] = useState('');
  const [methodStatusFilter, setMethodStatusFilter] = useState<'ALL' | 'TRYING' | 'MASTERED'>('ALL');
  const [activeComboId, setActiveComboId] = useState<string | null>(null);
  const [quoteIdx, setQuoteIdx] = useState(() =>
    Math.floor(Math.random() * HUAYU_DAILY_QUOTES.length)
  );

  // Modals
  const [activeModal, setActiveModal] = useState<
    null | 'ADD' | 'PINYIN' | 'ROADMAP' | 'BACKUP'
  >(null);

  // Add resource form state
  const [resTitle, setResTitle] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resCategory, setResCategory] = useState<Exclude<HuayuCategoryId, 'all'>>('listening');
  const [resLevel, setResLevel] = useState<HuayuLevel>('all');
  const [resDesc, setResDesc] = useState('');
  const [resTips, setResTips] = useState('');
  const [resTags, setResTags] = useState('');

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const controlBarRef = useRef<HTMLElement | null>(null);

  const isLightTheme = data.themeMode === 'light';

  const favoriteSet = useMemo(() => new Set(data.favorites || []), [data.favorites]);

  const allResources = useMemo<HuayuResourceItem[]>(() => {
    const customs = (data.customResources || []).map((r) => ({ ...r, isCustom: true }));
    return [...customs, ...HUAYU_INITIAL_RESOURCES];
  }, [data.customResources]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: allResources.length };
    for (const r of allResources) {
      counts[r.category] = (counts[r.category] || 0) + 1;
    }
    return counts;
  }, [allResources]);

  const filteredResources = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return allResources.filter((res) => {
      if (onlyFavorites && !favoriteSet.has(res.id)) return false;
      if (activeCategory !== 'all' && res.category !== activeCategory) return false;
      if (activeLevel !== 'all' && res.level !== 'all' && res.level !== activeLevel) return false;
      if (q) {
        const hit =
          res.title.toLowerCase().includes(q) ||
          res.desc.toLowerCase().includes(q) ||
          (res.tips || '').toLowerCase().includes(q) ||
          (res.tags || []).some((t) => t.toLowerCase().includes(q)) ||
          res.url.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [allResources, onlyFavorites, favoriteSet, activeCategory, activeLevel, searchQuery]);

  // Keyboard shortcuts: '/' focuses search, 'Escape' closes modal
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isEditable =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);
      if (e.key === '/' && !isEditable && !activeModal) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === 'Escape' && activeModal) {
        setActiveModal(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModal]);

  const toggleFavorite = useCallback(
    (id: string) => {
      onUpdateData((prev) => {
        const cur = new Set(prev.favorites || []);
        if (cur.has(id)) cur.delete(id);
        else cur.add(id);
        return { ...prev, favorites: Array.from(cur) };
      });
    },
    [onUpdateData]
  );

  const toggleThemeMode = useCallback(() => {
    onUpdateData((prev) => ({
      ...prev,
      themeMode: prev.themeMode === 'light' ? 'dark' : 'light',
    }));
  }, [onUpdateData]);

  const handleCopyUrl = useCallback(
    async (url: string) => {
      try {
        await navigator.clipboard.writeText(url);
        onShowMessage('📋 ĐÃ SAO CHÉP LIÊN KẾT', url, 'info');
      } catch {
        onShowMessage('Không thể sao chép liên kết', 'Trình duyệt không cho phép truy cập clipboard.', 'danger');
      }
    },
    [onShowMessage]
  );

  const handleAddResourceSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const title = resTitle.trim();
    const url = resUrl.trim();
    if (!title || !url) return;
    const tags = resTags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const newItem: HuayuResourceItem = {
      id: `custom_${Date.now()}`,
      title,
      url,
      category: resCategory,
      level: resLevel,
      desc: resDesc.trim() || 'Tài nguyên cá nhân tự thêm.',
      tips: resTips.trim() || '',
      tags: tags.length > 0 ? tags : ['Cá nhân'],
      pricing: 'Cá nhân',
      featured: false,
      isCustom: true,
      createdAt: Date.now(),
    };

    onUpdateData((prev) => ({
      ...prev,
      customResources: [newItem, ...(prev.customResources || [])],
    }));

    setResTitle('');
    setResUrl('');
    setResDesc('');
    setResTips('');
    setResTags('');
    setActiveModal(null);
    onShowMessage('🏮 ĐÃ THÊM TÀI NGUYÊN TIẾNG TRUNG', `Đã lưu "${title}" vào Huáyǔ Hub.`, 'seal');
  };

  const handleDeleteCustomResource = useCallback(
    (item: HuayuResourceItem) => {
      onUpdateData((prev) => ({
        ...prev,
        customResources: (prev.customResources || []).filter((r) => r.id !== item.id),
        favorites: (prev.favorites || []).filter((fid) => fid !== item.id),
      }));
      onShowMessage('🗑️ ĐÃ XÓA LINK CÁ NHÂN', `Đã xóa "${item.title}" khỏi Huáyǔ Hub.`, 'info');
    },
    [onUpdateData, onShowMessage]
  );

  const handleExportJson = () => {
    const payload = {
      exportDate: new Date().toISOString(),
      customResources: data.customResources || [],
      favorites: data.favorites || [],
      customSongs: data.customSongs || [],
      learnedSongIds: data.learnedSongIds || [],
      methodStatuses: data.methodStatuses || {},
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `huayu-hub-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowMessage('💾 ĐÃ XUẤT SAO LƯU HUÁYǓ HUB', 'Tương thích 100% với bản Huáyǔ Hub độc lập.', 'seal');
  };

  const handleImportJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(String(ev.target?.result || '{}'));
        const nextCustom = Array.isArray(parsed.customResources)
          ? (parsed.customResources as HuayuResourceItem[])
          : null;
        const nextFavs = Array.isArray(parsed.favorites) ? (parsed.favorites as string[]) : null;
        const nextSongs = Array.isArray(parsed.customSongs)
          ? (parsed.customSongs as HuayuSongItem[])
          : null;
        const nextLearned = Array.isArray(parsed.learnedSongIds)
          ? (parsed.learnedSongIds as string[])
          : null;
        if (!nextCustom && !nextFavs && !nextSongs) {
          onShowMessage('File JSON không hợp lệ', 'Không tìm thấy danh sách customResources, favorites hoặc customSongs.', 'danger');
          return;
        }
        onUpdateData((prev) => {
          const existingIds = new Set((prev.customResources || []).map((r) => r.id));
          const mergedCustom = nextCustom
            ? [...nextCustom.filter((r) => r?.id && !existingIds.has(r.id)), ...(prev.customResources || [])]
            : prev.customResources || [];
          const mergedFavs = nextFavs
            ? Array.from(new Set([...(prev.favorites || []), ...nextFavs]))
            : prev.favorites || [];
          const existingSongIds = new Set((prev.customSongs || []).map((s) => s.id));
          const mergedSongs = nextSongs
            ? [...nextSongs.filter((s) => s?.id && !existingSongIds.has(s.id)), ...(prev.customSongs || [])]
            : prev.customSongs || [];
          const mergedLearned = nextLearned
            ? Array.from(new Set([...(prev.learnedSongIds || []), ...nextLearned]))
            : prev.learnedSongIds || [];
          const mergedMethods =
            parsed.methodStatuses && typeof parsed.methodStatuses === 'object'
              ? { ...(prev.methodStatuses || {}), ...(parsed.methodStatuses as Record<string, HuayuMethodStatus>) }
              : prev.methodStatuses || {};
          return {
            ...prev,
            customResources: mergedCustom,
            favorites: mergedFavs,
            customSongs: mergedSongs,
            learnedSongIds: mergedLearned,
            methodStatuses: mergedMethods,
          };
        });
        setActiveModal(null);
        onShowMessage(
          '✅ ĐÃ NHẬP DỮ LIỆU HUÁYǓ HUB',
          'Đã đồng bộ các link cá nhân, bài hát tự thêm và mục Đã Lưu ⭐ từ file JSON vào Super App!',
          'seal'
        );
      } catch {
        onShowMessage('Lỗi đọc file JSON', 'Vui lòng chọn đúng file backup của Huáyǔ Hub.', 'danger');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleAddCustomSong = useCallback(
    (song: HuayuSongItem) => {
      onUpdateData((prev) => ({
        ...prev,
        customSongs: [song, ...(prev.customSongs || [])],
      }));
    },
    [onUpdateData]
  );

  const handleDeleteCustomSong = useCallback(
    (songId: string) => {
      onUpdateData((prev) => ({
        ...prev,
        customSongs: (prev.customSongs || []).filter((s) => s.id !== songId),
        learnedSongIds: (prev.learnedSongIds || []).filter((id) => id !== songId),
      }));
      onShowMessage('🗑️ ĐÃ XÓA BÀI HÁT CÁ NHÂN', 'Đã xóa bài hát khỏi Phòng Hát & Học.', 'info');
    },
    [onUpdateData, onShowMessage]
  );

  const handleToggleLearnedSong = useCallback(
    (songId: string) => {
      onUpdateData((prev) => {
        const cur = new Set(prev.learnedSongIds || []);
        if (cur.has(songId)) cur.delete(songId);
        else cur.add(songId);
        return { ...prev, learnedSongIds: Array.from(cur) };
      });
    },
    [onUpdateData]
  );

  const handleCycleMethodStatus = useCallback(
    (methodId: string) => {
      onUpdateData((prev) => {
        const nextMap: Record<string, HuayuMethodStatus> = { ...(prev.methodStatuses || {}) };
        const cur = nextMap[methodId];
        if (!cur) nextMap[methodId] = 'TRYING';
        else if (cur === 'TRYING') nextMap[methodId] = 'MASTERED';
        else delete nextMap[methodId];
        return { ...prev, methodStatuses: nextMap };
      });
    },
    [onUpdateData]
  );

  const methodStatusMap = data.methodStatuses || {};

  const methodStats = useMemo(() => {
    let trying = 0;
    let mastered = 0;
    const byPillar: Record<string, number> = { ALL: HUAYU_BRAIN_METHODS.length };
    for (const m of HUAYU_BRAIN_METHODS) {
      byPillar[m.pillar] = (byPillar[m.pillar] || 0) + 1;
      const st = methodStatusMap[m.id];
      if (st === 'TRYING') trying++;
      else if (st === 'MASTERED') mastered++;
    }
    return { trying, mastered, byPillar };
  }, [methodStatusMap]);

  const filteredMethods = useMemo(() => {
    const q = methodSearch.trim().toLowerCase();
    const activeCombo = activeComboId
      ? HUAYU_METHOD_COMBOS.find((c) => c.id === activeComboId)
      : null;
    const comboSet = activeCombo ? new Set(activeCombo.methodIds) : null;

    return HUAYU_BRAIN_METHODS.filter((m) => {
      if (comboSet && !comboSet.has(m.id)) return false;
      if (methodPillar !== 'ALL' && m.pillar !== methodPillar) return false;
      if (methodStatusFilter !== 'ALL' && methodStatusMap[m.id] !== methodStatusFilter) {
        return false;
      }
      if (q) {
        const hay = `${m.title} ${m.subtitle} ${m.researchCitation} ${m.empiricalResult} ${m.brainScience} ${m.bestFor} ${m.badge}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [methodPillar, methodSearch, methodStatusFilter, activeComboId, methodStatusMap]);

  const resourceById = useMemo(
    () => Object.fromEntries(allResources.map((r) => [r.id, r])),
    [allResources]
  );

  const totalSongCount = HUAYU_CURATED_SONGS.length + (data.customSongs?.length || 0);

  const currentQuote = HUAYU_DAILY_QUOTES[quoteIdx % HUAYU_DAILY_QUOTES.length];

  return (
    <div className={`huayu-app-root ${isLightTheme ? 'is-light-mode' : 'is-dark-mode'}`}>
      {/* TOP BAR */}
      <header className="huayu-header">
        <div className="huayu-brand">
          <div className="huayu-brand-seal">华</div>
          <div>
            <div className="huayu-brand-title">
              <strong>Huáyǔ Hub</strong>
              <span className="huayu-brand-hanzi">华语枢纽</span>
            </div>
            <div className="huayu-brand-sub">All-in-One Chinese Resource Center • Nghe • Nói • Đọc • HSK</div>
          </div>
        </div>

        <div className="huayu-header-actions">
          <button
            type="button"
            className="huayu-pill-btn"
            onClick={() => setActiveModal('ROADMAP')}
          >
            <MapIcon size={15} />
            <span>Lộ Trình Học</span>
          </button>
          <button
            type="button"
            className="huayu-pill-btn"
            onClick={() => setActiveModal('PINYIN')}
          >
            <Languages size={15} />
            <span>Bảng Pinyin</span>
          </button>
          <button
            type="button"
            className="huayu-pill-btn is-primary"
            onClick={() => setActiveModal('ADD')}
          >
            <PlusCircle size={15} />
            <span>Thêm Link Mới</span>
          </button>
          <button
            type="button"
            className="huayu-icon-btn"
            onClick={() => setActiveModal('BACKUP')}
            title="Sao lưu / Nhập JSON từ bản Huáyǔ Hub cũ"
          >
            <Settings2 size={16} />
          </button>
          <button
            type="button"
            className="huayu-icon-btn"
            onClick={toggleThemeMode}
            title={isLightTheme ? 'Chuyển sang giao diện Tối (Zen)' : 'Chuyển sang giao diện Sáng (Giấy cổ)'}
          >
            {isLightTheme ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* PRIMARY WORKSPACE SWITCHER (Resources • Song Lyrics Studio • Brain-Friendly Methods) */}
      <nav className="huayu-workspace-tabs" aria-label="Không gian học Huáyǔ Hub">
        <button
          type="button"
          className={`huayu-ws-tab ${workspaceTab === 'RESOURCES' ? 'is-active' : ''}`}
          onClick={() => setWorkspaceTab('RESOURCES')}
        >
          <Compass size={16} />
          <div>
            <strong>🌐 Kho Tài Nguyên ({allResources.length})</strong>
            <span>Nhạc/Phim, Học Độc Lạ, Nghe–Nói–Đọc–HSK</span>
          </div>
        </button>

        <button
          type="button"
          className={`huayu-ws-tab is-songs ${workspaceTab === 'SONGS' ? 'is-active' : ''}`}
          onClick={() => setWorkspaceTab('SONGS')}
        >
          <Music size={16} />
          <div>
            <strong>🎤 Phòng Hát &amp; Học ({totalSongCount} bài)</strong>
            <span>Hát theo lời, tô màu thanh điệu, đục lỗ đoán chữ</span>
          </div>
          <span className="huayu-ws-badge">MỚI</span>
        </button>

        <button
          type="button"
          className={`huayu-ws-tab is-methods ${workspaceTab === 'METHODS' ? 'is-active' : ''}`}
          onClick={() => setWorkspaceTab('METHODS')}
        >
          <Brain size={16} />
          <div>
            <strong>📚 Phương Pháp Khoa Học ({HUAYU_BRAIN_METHODS.length})</strong>
            <span>Tổng hợp phương pháp học hiệu quả nhất đã được nghiên cứu</span>
          </div>
          <span className="huayu-ws-badge">NGHIÊN CỨU</span>
        </button>
      </nav>

      {/* =====================================================================
          WORKSPACE 2: INTERACTIVE SONG LYRICS STUDIO
          ===================================================================== */}
      {workspaceTab === 'SONGS' && (
        <HuayuSongStudio
          customSongs={data.customSongs || []}
          learnedSongIds={data.learnedSongIds || []}
          onAddCustomSong={handleAddCustomSong}
          onDeleteCustomSong={handleDeleteCustomSong}
          onToggleLearnedSong={handleToggleLearnedSong}
          onStartStudyPomodoro={onStartStudyPomodoro}
          onShowMessage={onShowMessage}
        />
      )}

      {/* =====================================================================
          WORKSPACE 3: RESEARCH-BACKED LANGUAGE LEARNING METHODS ENCYCLOPEDIA
          ===================================================================== */}
      {workspaceTab === 'METHODS' && (
        <section className="hy-methods-lab">
          <div className="hy-methods-hero">
            <div>
              <span className="huayu-ws-kicker">
                🔬 KHOA HỌC NHẬN THỨC &amp; THỤ ĐẮC NGÔN NGỮ THỨ HAI (SLA) • 16 PHƯƠNG PHÁP THỰC NGHIỆM
              </span>
              <h2>Tổng Hợp Phương Pháp Học Ngoại Ngữ Hiệu Quả Nhất Đã Được Nghiên Cứu</h2>
              <p>
                Kho tổng hợp các phương pháp học ngoại ngữ đã được giới khoa học thần kinh, tâm lý
                học nhận thức và ngôn ngữ học thực nghiệm chứng minh hiệu quả thật sự (áp dụng tốt
                cho <strong>Tiếng Trung</strong> lẫn <strong>mọi ngoại ngữ khác</strong>). Lúc rảnh
                bạn cứ vào đây đọc, chọn thử từng phương pháp và đánh dấu xem cách nào hợp não mình
                nhất!
              </p>
              <div className="hy-method-progress-pills">
                <span className="hy-mp-pill">📚 Tổng kho: <strong>{HUAYU_BRAIN_METHODS.length}</strong> phương pháp</span>
                <span className="hy-mp-pill is-trying">🔥 Đang áp dụng thử: <strong>{methodStats.trying}</strong></span>
                <span className="hy-mp-pill is-mastered">✅ Hợp với tôi: <strong>{methodStats.mastered}</strong></span>
              </div>
            </div>
            <div className="hy-methods-hero-btns">
              <button
                type="button"
                className="huayu-pill-btn is-primary"
                onClick={() => setWorkspaceTab('SONGS')}
              >
                <Music size={15} />
                <span>Thực hành Phòng Hát &amp; Học</span>
              </button>
              <button
                type="button"
                className="huayu-pill-btn"
                onClick={() => {
                  setActiveCategory('music');
                  setOnlyFavorites(false);
                  setWorkspaceTab('RESOURCES');
                }}
              >
                <span>🎵 Web Học Qua Nhạc &amp; Phim</span>
              </button>
              <button
                type="button"
                className="huayu-pill-btn"
                onClick={() => {
                  setActiveCategory('brainhack');
                  setOnlyFavorites(false);
                  setWorkspaceTab('RESOURCES');
                }}
              >
                <span>🧠 Web Thân Thiện Não Bộ</span>
              </button>
            </div>
          </div>

          {/* 3 PROVEN STUDY COMBOS */}
          <div className="hy-combos-section">
            <div className="hy-combos-head">
              <strong>🎯 3 Combo Ghép Phương Pháp Thực Chiến (bấm vào 1 combo để lọc nhanh các phương pháp trong combo đó)</strong>
              {activeComboId && (
                <button
                  type="button"
                  className="hy-speed-btn is-active"
                  onClick={() => setActiveComboId(null)}
                >
                  ✕ Hiện lại tất cả 16 phương pháp
                </button>
              )}
            </div>
            <div className="hy-combos-grid">
              {HUAYU_METHOD_COMBOS.map((combo) => {
                const isSelected = activeComboId === combo.id;
                return (
                  <button
                    key={combo.id}
                    type="button"
                    className={`hy-combo-card ${isSelected ? 'is-active' : ''}`}
                    onClick={() => {
                      setActiveComboId((cur) => (cur === combo.id ? null : combo.id));
                      setMethodPillar('ALL');
                      setMethodStatusFilter('ALL');
                    }}
                  >
                    <div className="hy-combo-top">
                      <span>{combo.icon}</span>
                      <strong>{combo.title}</strong>
                    </div>
                    <div className="hy-combo-target">{combo.target}</div>
                    <div className="hy-combo-sched">⏱️ {combo.schedule}</div>
                    <p>{combo.whyWorks}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* PILLAR FILTERS + SEARCH + PERSONAL STATUS FILTER */}
          <div className="hy-methods-filter-bar">
            <div className="huayu-category-tabs">
              {HUAYU_METHOD_PILLARS.map((pl) => (
                <button
                  key={pl.id}
                  type="button"
                  className={`huayu-cat-tab ${methodPillar === pl.id && !activeComboId ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveComboId(null);
                    setMethodPillar(pl.id);
                  }}
                  title={pl.shortDesc}
                >
                  <span>{pl.icon}</span>
                  <span>{pl.label}</span>
                  <span className="huayu-cat-badge">{methodStats.byPillar[pl.id] || 0}</span>
                </button>
              ))}
            </div>

            <div className="hy-methods-filter-row2">
              <div className="hy-methods-search-wrap">
                <Search size={14} />
                <input
                  type="text"
                  className="zen-input"
                  placeholder="Tìm phương pháp, tác giả (Krashen, Ebbinghaus, Nation, Shadowing, giấc ngủ...)"
                  value={methodSearch}
                  onChange={(e) => setMethodSearch(e.target.value)}
                />
                {methodSearch && (
                  <button
                    type="button"
                    className="hy-search-x"
                    onClick={() => setMethodSearch('')}
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              <div className="hy-mode-pills">
                <button
                  type="button"
                  className={`hy-mode-btn ${methodStatusFilter === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setMethodStatusFilter('ALL')}
                >
                  Tất cả ({HUAYU_BRAIN_METHODS.length})
                </button>
                <button
                  type="button"
                  className={`hy-mode-btn ${methodStatusFilter === 'TRYING' ? 'is-active' : ''}`}
                  onClick={() => setMethodStatusFilter('TRYING')}
                >
                  🔥 Đang áp dụng ({methodStats.trying})
                </button>
                <button
                  type="button"
                  className={`hy-mode-btn ${methodStatusFilter === 'MASTERED' ? 'is-active' : ''}`}
                  onClick={() => setMethodStatusFilter('MASTERED')}
                >
                  ✅ Hợp với tôi ({methodStats.mastered})
                </button>
              </div>
            </div>
          </div>

          {filteredMethods.length === 0 ? (
            <div className="huayu-empty-state">
              <div style={{ fontSize: 38, marginBottom: 8 }}>🔬</div>
              <h3>Không có phương pháp nào khớp bộ lọc hiện tại</h3>
              <p>Hãy xóa từ khóa tìm kiếm hoặc bấm xem lại tất cả 16 phương pháp nghiên cứu.</p>
              <button
                type="button"
                className="huayu-pill-btn is-primary"
                style={{ marginTop: 12 }}
                onClick={() => {
                  setMethodPillar('ALL');
                  setMethodSearch('');
                  setMethodStatusFilter('ALL');
                  setActiveComboId(null);
                }}
              >
                Xem tất cả 16 phương pháp
              </button>
            </div>
          ) : (
            <div className="hy-methods-grid">
              {filteredMethods.map((method) => {
                const globalIdx = HUAYU_BRAIN_METHODS.findIndex((x) => x.id === method.id);
                const pillarMeta = HUAYU_METHOD_PILLARS.find((p) => p.id === method.pillar);
                const st = methodStatusMap[method.id];

                return (
                  <article
                    key={method.id}
                    className={`hy-method-card ${
                      st === 'MASTERED' ? 'is-mastered' : st === 'TRYING' ? 'is-trying' : ''
                    }`}
                  >
                    <div className="hy-method-top">
                      <div className="hy-method-icon-wrap">
                        <span className="hy-method-icon">{method.icon}</span>
                        <span className="hy-method-num">#{globalIdx + 1}</span>
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="hy-method-badges">
                          <span
                            className={`hy-evidence-pill ${
                              method.evidenceLevel === 'GOLD' ? 'is-gold' : ''
                            }`}
                          >
                            {method.evidenceLevel === 'GOLD'
                              ? '🏆 Bằng chứng Vàng'
                              : '⭐ Thực nghiệm xác nhận'}
                          </span>
                          {pillarMeta && (
                            <span className="hy-pillar-tag">
                              {pillarMeta.icon} {pillarMeta.label}
                            </span>
                          )}
                          <span className="hy-method-badge">{method.badge}</span>
                        </div>
                        <h3 className="hy-method-title">{method.title}</h3>
                        <p className="hy-method-sub">{method.subtitle}</p>
                      </div>

                      <button
                        type="button"
                        className={`hy-status-toggle ${
                          st === 'MASTERED' ? 'is-mastered' : st === 'TRYING' ? 'is-trying' : ''
                        }`}
                        onClick={() => handleCycleMethodStatus(method.id)}
                        title="Bấm để chuyển trạng thái theo dõi cá nhân: Chưa thử → Đang áp dụng → Hợp với tôi"
                      >
                        {st === 'MASTERED'
                          ? '✅ Hợp với tôi'
                          : st === 'TRYING'
                          ? '🔥 Đang thử'
                          : '📖 Chưa thử'}
                      </button>
                    </div>

                    {/* Research Citation & Empirical Evidence */}
                    <div className="hy-method-research-box">
                      <div className="hy-research-cite">
                        <strong>📖 Nguồn nghiên cứu:</strong> {method.researchCitation}
                      </div>
                      <div className="hy-research-finding">
                        <strong>🔬 Kết quả thực nghiệm:</strong> {method.empiricalResult}
                      </div>
                      <div className="hy-research-boost">
                        ⚡ <span>{method.retentionBoost}</span> • 🎯 Phù hợp: {method.bestFor}
                      </div>
                    </div>

                    <div className="hy-method-science">
                      <strong>🧬 Cơ chế não bộ giải thích vì sao hiệu quả:</strong>
                      <p>{method.brainScience}</p>
                    </div>

                    <div className="hy-method-steps">
                      <strong>🪜 Cách áp dụng thực tế từng bước:</strong>
                      <ol>
                        {method.steps.map((stepText, sIdx) => (
                          <li key={sIdx}>{stepText}</li>
                        ))}
                      </ol>
                    </div>

                    {method.proWarning && (
                      <div className="hy-method-warning">
                        <AlertTriangle size={14} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{method.proWarning}</span>
                      </div>
                    )}

                    <div className="hy-method-footer">
                      <div className="hy-method-links">
                        {method.openSongStudio && (
                          <button
                            type="button"
                            className="hy-method-chip is-studio"
                            onClick={() => setWorkspaceTab('SONGS')}
                          >
                            <Music size={12} /> Mở Phòng Hát &amp; Học
                          </button>
                        )}
                        {method.linkedResourceIds.map((rid) => {
                          const res = resourceById[rid];
                          if (!res) return null;
                          return (
                            <a
                              key={rid}
                              href={res.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hy-method-chip"
                              title={res.desc}
                            >
                              <span>{res.title.split('—')[0].split('(')[0].trim()}</span>
                              <ExternalLink size={11} />
                            </a>
                          );
                        })}
                      </div>

                      {method.linkedCategory && (
                        <button
                          type="button"
                          className="hy-method-jump-btn"
                          onClick={() => {
                            setActiveCategory(method.linkedCategory!);
                            setOnlyFavorites(false);
                            setWorkspaceTab('RESOURCES');
                          }}
                        >
                          <span>Xem web liên quan</span>
                          <ArrowRight size={13} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          WORKSPACE 1: CURATED RESOURCES DIRECTORY (51+ SITES)
          ===================================================================== */}
      {workspaceTab === 'RESOURCES' && (
        <>
          {/* HERO BANNER */}
          <section className="huayu-hero-banner">
        <div className="huayu-hero-info">
          <h1 className="huayu-hero-heading">
            Làm Chủ Tiếng Trung Toàn Diện{' '}
            <span className="huayu-accent-text">(Nghe • Nói • Đọc)</span>
          </h1>
          <p className="huayu-hero-desc">
            Tất cả tài nguyên học tập tinh hoa được tuyển chọn và phân loại khoa học nhất. Mở lên là
            có ngay mọi thứ bạn cần — đồng bộ lưu vĩnh viễn ngay trong Super App và có thể bấm chạy
            Pomodoro tính giờ học ngay tức thì.
          </p>

          <div
            className="huayu-quote-box"
            onClick={() => setQuoteIdx((i) => (i + 1) % HUAYU_DAILY_QUOTES.length)}
            title="Bấm để đổi danh ngôn tiếng Trung ngẫu nhiên"
          >
            <div className="huayu-quote-hanzi">{currentQuote.hanzi}</div>
            <div className="huayu-quote-pinyin">{currentQuote.pinyin}</div>
            <div className="huayu-quote-meaning">
              “{currentQuote.meaning}” — <span>{currentQuote.author}</span>
            </div>
          </div>
        </div>

        <div className="huayu-hero-stats">
          <button
            type="button"
            className={`huayu-stat-card ${!onlyFavorites ? 'is-active' : ''}`}
            onClick={() => {
              setOnlyFavorites(false);
              controlBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <div className="huayu-stat-num">{allResources.length}</div>
            <div className="huayu-stat-lbl">Tài Nguyên</div>
            <span className="huayu-stat-hint">Xem tất cả</span>
          </button>

          <button
            type="button"
            className={`huayu-stat-card is-fav ${onlyFavorites ? 'is-active' : ''}`}
            onClick={() => {
              setOnlyFavorites((v) => !v);
              controlBarRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }}
          >
            <div className="huayu-stat-num is-gold">{favoriteSet.size}</div>
            <div className="huayu-stat-lbl">Đã Lưu ⭐</div>
            <span className="huayu-stat-hint">Bấm để lọc</span>
          </button>
        </div>
      </section>

      {/* SEARCH & FILTERS */}
      <section className="huayu-control-bar" ref={controlBarRef}>
        <div className="huayu-search-wrap">
          <Search size={17} className="huayu-search-icon" />
          <input
            ref={searchInputRef}
            type="text"
            className="huayu-search-input"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm theo tên web, podcast, kênh youtube, từ vựng, ngữ pháp, HSK... (Nhấn / để tìm nhanh)"
          />
          {searchQuery ? (
            <button
              type="button"
              className="huayu-search-clear"
              onClick={() => setSearchQuery('')}
              title="Xóa từ khóa"
            >
              <X size={14} />
            </button>
          ) : (
            <span className="huayu-shortcut-key">/</span>
          )}
        </div>

        <div className="huayu-category-tabs">
          {HUAYU_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              className={`huayu-cat-tab ${activeCategory === cat.id ? 'is-active' : ''}`}
              onClick={() => setActiveCategory(cat.id)}
            >
              {renderCategoryIcon(cat.id, 14)}
              <span>{cat.name}</span>
              <span className="huayu-cat-badge">{categoryCounts[cat.id] || 0}</span>
            </button>
          ))}
        </div>

        <div className="huayu-sub-filters">
          <div className="huayu-level-group">
            <span className="huayu-level-label">Cấp độ:</span>
            {(['all', 'beginner', 'intermediate', 'advanced'] as HuayuLevel[]).map((lvl) => (
              <button
                key={lvl}
                type="button"
                className={`huayu-level-btn ${activeLevel === lvl ? 'is-active' : ''}`}
                onClick={() => setActiveLevel(lvl)}
              >
                {lvl === 'all' ? 'Tất Cả' : LEVEL_LABELS[lvl]}
              </button>
            ))}
          </div>

          <button
            type="button"
            className={`huayu-fav-toggle-btn ${onlyFavorites ? 'is-active' : ''}`}
            onClick={() => setOnlyFavorites((v) => !v)}
          >
            <Star size={14} fill={onlyFavorites ? 'currentColor' : 'none'} />
            <span>Chỉ hiện mục Đã Lưu ⭐</span>
          </button>
        </div>
      </section>

      {/* ACTIVE FAVORITES FILTER BANNER */}
      {onlyFavorites && filteredResources.length > 0 && (
        <div className="huayu-fav-banner">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Star size={16} fill="#f0c878" color="#f0c878" />
            <span>
              Đang hiển thị riêng <strong>{filteredResources.length}</strong> tài nguyên bạn đã lưu ⭐
            </span>
          </div>
          <button
            type="button"
            className="huayu-pill-btn"
            onClick={() => setOnlyFavorites(false)}
          >
            ✕ Xem tất cả tài nguyên
          </button>
        </div>
      )}

      {/* RESOURCES GRID */}
      {filteredResources.length === 0 ? (
        <div className="huayu-empty-state">
          <div style={{ fontSize: 42, marginBottom: 10 }}>{onlyFavorites ? '⭐' : '🏮'}</div>
          <h3>
            {onlyFavorites
              ? 'Chưa có tài nguyên nào được lưu'
              : 'Không tìm thấy tài nguyên phù hợp'}
          </h3>
          <p>
            {onlyFavorites
              ? 'Hãy nhấp vào biểu tượng ngôi sao ⭐ ở góc trên mỗi thẻ để lưu các trang hay học vào đây!'
              : 'Hãy thử tìm từ khóa khác, bỏ bộ lọc cấp độ hoặc bấm "Thêm Link Mới" để bổ sung.'}
          </p>
          {onlyFavorites && (
            <button
              type="button"
              className="huayu-pill-btn is-primary"
              style={{ marginTop: 14 }}
              onClick={() => setOnlyFavorites(false)}
            >
              <Compass size={15} />
              <span>Xem tất cả tài nguyên</span>
            </button>
          )}
        </div>
      ) : (
        <section className="huayu-resources-grid">
          {filteredResources.map((item) => {
            const isFav = favoriteSet.has(item.id);
            const catMeta = HUAYU_CATEGORIES.find((c) => c.id === item.category);
            return (
              <article
                key={item.id}
                className={`huayu-resource-card ${item.featured ? 'is-featured' : ''}`}
              >
                <div className="huayu-card-top">
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="huayu-card-meta-line">
                      <span>
                        {catMeta?.name || item.category} &bull; {LEVEL_LABELS[item.level]}
                      </span>
                      {item.isCustom && <span className="huayu-custom-badge">Cá nhân</span>}
                    </div>
                    <h3 className="huayu-card-title">{item.title}</h3>
                  </div>

                  <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                    {item.isCustom && (
                      <button
                        type="button"
                        className="huayu-card-icon-btn is-danger"
                        onClick={() => handleDeleteCustomResource(item)}
                        title="Xóa tài nguyên cá nhân này"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                    <button
                      type="button"
                      className={`huayu-star-btn ${isFav ? 'is-starred' : ''}`}
                      onClick={() => toggleFavorite(item.id)}
                      title={isFav ? 'Bỏ lưu yêu thích' : 'Lưu vào yêu thích'}
                    >
                      <Star size={16} fill={isFav ? 'currentColor' : 'none'} />
                    </button>
                  </div>
                </div>

                <p className="huayu-card-desc">{item.desc}</p>

                {item.tips && (
                  <div className="huayu-tips-box">
                    <div className="huayu-tips-head">
                      <Sparkles size={13} />
                      <span>Mẹo học hiệu quả</span>
                    </div>
                    <div>{item.tips}</div>
                  </div>
                )}

                <div className="huayu-tags-row">
                  {(item.tags || []).map((tag) => (
                    <span key={tag} className="huayu-tag">
                      #{tag}
                    </span>
                  ))}
                </div>

                <div className="huayu-card-footer">
                  <span className="huayu-pricing-pill">{item.pricing || 'Miễn phí'}</span>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <button
                      type="button"
                      className="huayu-card-icon-btn"
                      onClick={() => void handleCopyUrl(item.url)}
                      title="Sao chép liên kết"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      className="huayu-pomo-btn"
                      onClick={() => onStartStudyPomodoro(item)}
                      title="Bật đồng hồ Pomodoro 25p học tài nguyên này (tự động ghi giờ học vào Quỹ Thời Gian)"
                    >
                      <Timer size={13} />
                      <span>Học Pomo</span>
                    </button>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="huayu-visit-btn"
                    >
                      <span>Mở trang</span>
                      <ExternalLink size={13} />
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
        </>
      )}

      {/* FOOTER */}
      <footer className="huayu-footer">
        <div className="huayu-footer-quote">锲而不舍，金石可镂。</div>
        <p>Miệt mài không bỏ cuộc, vàng đá cũng có thể đẽo gọt nên hình.</p>
      </footer>

      {/* MODAL: ADD RESOURCE */}
      {activeModal === 'ADD' && (
        <div className="zen-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="zen-modal-card"
            style={{ maxWidth: 620, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <div>
                <span className="zen-tag-red">HUÁYǓ HUB — TÀI NGUYÊN CÁ NHÂN</span>
                <h3 style={{ marginTop: 4 }}>➕ Thêm Tài Nguyên Học Tiếng Trung Mới</h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setActiveModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddResourceSubmit} className="zen-form-grid">
              <div>
                <label className="fin-field-label">Tên website / Kênh / App *</label>
                <input
                  type="text"
                  className="zen-input"
                  style={{ width: '100%' }}
                  placeholder="VD: Bilibili Kênh Học HSK 6, Anki Deck..."
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  required
                />
              </div>
              <div>
                <label className="fin-field-label">Đường dẫn URL *</label>
                <input
                  type="url"
                  className="zen-input"
                  style={{ width: '100%' }}
                  placeholder="https://..."
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label className="fin-field-label">Kỹ năng / Danh mục</label>
                  <select
                    className="zen-input"
                    style={{ width: '100%' }}
                    value={resCategory}
                    onChange={(e) =>
                      setResCategory(e.target.value as Exclude<HuayuCategoryId, 'all'>)
                    }
                  >
                    {HUAYU_CATEGORIES.filter((c) => c.id !== 'all').map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="fin-field-label">Cấp độ phù hợp</label>
                  <select
                    className="zen-input"
                    style={{ width: '100%' }}
                    value={resLevel}
                    onChange={(e) => setResLevel(e.target.value as HuayuLevel)}
                  >
                    {(['all', 'beginner', 'intermediate', 'advanced'] as HuayuLevel[]).map(
                      (lvl) => (
                        <option key={lvl} value={lvl}>
                          {LEVEL_LABELS[lvl]}
                        </option>
                      )
                    )}
                  </select>
                </div>
              </div>
              <div>
                <label className="fin-field-label">Mô tả ngắn gọn</label>
                <textarea
                  className="zen-input"
                  rows={3}
                  style={{ width: '100%', resize: 'vertical' }}
                  placeholder="Trang web này có gì hay, giải quyết vấn đề gì khi học?"
                  value={resDesc}
                  onChange={(e) => setResDesc(e.target.value)}
                />
              </div>
              <div>
                <label className="fin-field-label">Mẹo học tối ưu (Tips)</label>
                <input
                  type="text"
                  className="zen-input"
                  style={{ width: '100%' }}
                  placeholder="VD: Bật phụ đề song ngữ và shadowing 3 lần..."
                  value={resTips}
                  onChange={(e) => setResTips(e.target.value)}
                />
              </div>
              <div>
                <label className="fin-field-label">Thẻ tags (cách nhau bởi dấu phẩy)</label>
                <input
                  type="text"
                  className="zen-input"
                  style={{ width: '100%' }}
                  placeholder="HSK, Shadowing, Giao tiếp, Miễn phí..."
                  value={resTags}
                  onChange={(e) => setResTags(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setActiveModal(null)}
                >
                  Hủy bỏ
                </button>
                <button type="submit" className="zen-btn zen-btn-seal">
                  Lưu Tài Nguyên
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PINYIN CHART */}
      {activeModal === 'PINYIN' && (
        <div className="zen-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="zen-modal-card"
            style={{ maxWidth: 820, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <div>
                <span className="zen-tag-red">TRA CỨU NGỮ ÂM CHUẨN BẮC KINH</span>
                <h3 style={{ marginTop: 4 }}>🔤 Bảng Tra Nhanh Pinyin & 4 Thanh Điệu</h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setActiveModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <h4 className="huayu-modal-subhead">1. Thanh Mẫu (Phụ âm đầu — 23 âm)</h4>
            <div className="huayu-pinyin-grid">
              {HUAYU_PINYIN_CHART.initials.map((item) => (
                <div key={item} className="huayu-pinyin-chip">
                  {item}
                </div>
              ))}
            </div>

            <h4 className="huayu-modal-subhead" style={{ marginTop: 18 }}>
              2. Vận Mẫu (Nguyên âm & Vần chính — 24 âm)
            </h4>
            <div className="huayu-pinyin-grid">
              {HUAYU_PINYIN_CHART.finals.map((item) => (
                <div key={item} className="huayu-pinyin-chip">
                  {item}
                </div>
              ))}
            </div>

            <h4 className="huayu-modal-subhead" style={{ marginTop: 18 }}>
              3. Bốn Thanh Điệu & Thanh Nhẹ Chuẩn Bắc Kinh
            </h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {HUAYU_PINYIN_CHART.tones.map((t) => (
                <div key={t.tone} className="huayu-tone-card">
                  <div className="huayu-tone-head">
                    <strong>{t.tone}</strong>
                    <span className="huayu-tone-mark">{t.mark}</span>
                  </div>
                  <div className="zen-muted-text" style={{ fontSize: 13 }}>
                    {t.desc}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: ROADMAP */}
      {activeModal === 'ROADMAP' && (
        <div className="zen-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="zen-modal-card"
            style={{ maxWidth: 800, maxHeight: '90vh', overflowY: 'auto' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <div>
                <span className="zen-tag-red">CHIẾN LƯỢC TỰ HỌC TOÀN DIỆN</span>
                <h3 style={{ marginTop: 4 }}>🗺️ Lộ Trình Làm Chủ Nghe - Nói - Đọc Tiếng Trung</h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setActiveModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="huayu-roadmap-list">
              <div className="huayu-roadmap-step">
                <div className="huayu-roadmap-num">1</div>
                <div>
                  <h4>Giai đoạn 1: Nền Móng Phát Âm & 500 Chữ Hán Cốt Lõi (HSK 1 - 2)</h4>
                  <p>
                    • <strong>Mục tiêu:</strong> Chuẩn hóa tuyệt đối 4 thanh điệu, phân biệt rõ các
                    cặp âm khó (zh/ch/sh, z/c/s, j/q/x). Hiểu bản chất 214 bộ thủ tượng hình.
                    <br />• <strong>Công cụ trọng tâm:</strong> Yoyo Chinese Pinyin Chart, Pleco,
                    Little Fox Chinese, Anki HSK 1-2.
                  </p>
                </div>
              </div>

              <div className="huayu-roadmap-step">
                <div className="huayu-roadmap-num">2</div>
                <div>
                  <h4>Giai đoạn 2: Luyện Nghe Comprehensible Input & Shadowing (HSK 3 - 4)</h4>
                  <p>
                    • <strong>Kỹ năng Nghe:</strong> Nghe tài nguyên hiểu khoảng 70-80% (TeaTime
                    Chinese, Mandarin Corner). Nghe lặp lại và tắt phụ đề.
                    <br />• <strong>Kỹ năng Nói:</strong> Áp dụng <em>Shadowing</em> (nhại nói
                    ngay lập tức theo tốc độ người bản xứ trên YouGlish & Speechling).
                    <br />• <strong>Kỹ năng Đọc:</strong> Đọc truyện graded readers trên Du Chinese
                    hoặc The Chairman&apos;s Bao mà không nhìn Pinyin trước.
                  </p>
                </div>
              </div>

              <div className="huayu-roadmap-step">
                <div className="huayu-roadmap-num">3</div>
                <div>
                  <h4>Giai đoạn 3: Đắm Chìm Trong Ngôn Ngữ Thực Tế Bản Địa (HSK 5 - 6+)</h4>
                  <p>
                    • <strong>Mục tiêu:</strong> Đọc báo chí, lướt Zhihu, xem video Bilibili, nghe
                    Podcast Ximalaya không cần phiên dịch.
                    <br />• <strong>Ngữ pháp:</strong> Tra cứu triệt để các cấu trúc khó trên AllSet
                    Grammar Wiki.
                    <br />• <strong>Luyện đề:</strong> Bấm giờ làm đề thi thử HSK tại Migii HSK để
                    rèn tốc độ đọc lướt (skimming) và bắt từ khóa khi nghe.
                  </p>
                </div>
              </div>

              <div className="huayu-golden-rule">
                <h5>💡 Quy tắc vàng 70 - 20 - 10:</h5>
                <p>
                  • <strong>70% thời gian:</strong> Nạp ngôn ngữ tự nhiên (Nghe Podcast + Đọc bài
                  khóa thực tế).
                  <br />• <strong>20% thời gian:</strong> Phản xạ đầu ra (Shadowing phát âm + Tập
                  viết nhật ký hoặc nói chuyện trao đổi).
                  <br />• <strong>10% thời gian:</strong> Ôn thẻ lặp lại ngắt quãng Anki và tra ngữ
                  pháp.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: BACKUP / IMPORT */}
      {activeModal === 'BACKUP' && (
        <div className="zen-modal-backdrop" onClick={() => setActiveModal(null)}>
          <div
            className="zen-modal-card"
            style={{ maxWidth: 520 }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="section-header-row" style={{ marginBottom: 14 }}>
              <div>
                <span className="zen-tag-red">ĐỒNG BỘ & SAO LƯU</span>
                <h3 style={{ marginTop: 4 }}>💾 Sao Lưu & Nhập Dữ Liệu Huáyǔ Hub</h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setActiveModal(null)}
              >
                <X size={18} />
              </button>
            </div>

            <p className="zen-muted-text" style={{ fontSize: 13.5, lineHeight: 1.6, marginBottom: 18 }}>
              Mọi link cá nhân và mục Đã Lưu ⭐ tại đây đã được lưu tự động vào ổ cứng cùng cơ sở
              dữ liệu của Super App. Nếu trước đó bạn từng lưu link trên bản{' '}
              <code>index.html</code> cũ, hãy xuất JSON bên bản cũ rồi bấm{' '}
              <strong>Khôi phục / Nhập từ JSON</strong> dưới đây để gom vào ngay!
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                style={{ justifyContent: 'center' }}
                onClick={handleExportJson}
              >
                <Download size={16} />
                <span>Xuất file sao lưu Huáyǔ Hub (.json)</span>
              </button>

              <label
                className="zen-btn zen-btn-seal"
                style={{ justifyContent: 'center', cursor: 'pointer' }}
              >
                <Upload size={16} />
                <span>Khôi phục / Nhập từ file JSON</span>
                <input
                  type="file"
                  accept=".json"
                  style={{ display: 'none' }}
                  onChange={handleImportJson}
                />
              </label>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
