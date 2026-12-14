import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity,
  Award,
  BookOpen,
  Brain,
  CheckCircle2,
  Clock,
  Flame,
  Gauge,
  GraduationCap,
  HelpCircle,
  Mountain,
  Play,
  Sparkles,
  Timer,
  TrendingUp,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import type { BrainDifficultyTier, BrainDrillId, BrainHubData, BrainSubTab } from '../types/models';
import {
  BRAIN_DIFFICULTY_META_MAP,
  BRAIN_DIFFICULTY_TIERS,
  BRAIN_DRILL_IDS,
  BRAIN_DRILLS_META,
  BRAIN_PILLARS_META,
  BRAIN_PILLARS_ORDER,
  BRAIN_SCIENCE_PROTOCOLS,
  HANDCRAFTED_DETECTIVE_CASES,
  MENTAL_MATH_TRICKS,
  computeBrainProfileStats,
  getBrainDrillTuning,
  recordBrainSession,
} from '../services/brainGymEngine';
import {
  BrainDrillArena,
  type ArenaCompletePayload,
  type ArenaLastResultMeta,
} from '../components/brain/BrainDrillArena';
import {
  HistoryFilterBar,
  createDefaultHistoryRange,
  filterItemsByHistoryRange,
  formatFriendlyDateHeading,
  groupItemsByDate,
  type HistoryRangeState,
} from '../components/HistoryFilterBar';

interface BrainGymViewProps {
  data: BrainHubData;
  todayStr: string;
  initialSubTab?: BrainSubTab;
  initialLaunchRequest?: { mode: 'SINGLE' | 'DAILY_CIRCUIT'; drillId: BrainDrillId; nonce: number } | null;
  onUpdateData: (updater: (prev: BrainHubData) => BrainHubData) => void;
  onStartBrainPomodoro: (title: string, mins: number, notes: string) => void;
  onLogBrainSessionToMonkAudit: (
    title: string,
    startedAt: number,
    finishedAt: number,
    durationMins: number
  ) => void;
  onShowMessage?: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
}

/* =========================================================================
   CUSTOM SVG 5-PILLAR BRAIN RADAR CHART (CRISP, ZERO EXTERNAL DEPENDENCY)
   ========================================================================= */

const BrainRadarSvg: React.FC<{
  pillarScores: Record<(typeof BRAIN_PILLARS_ORDER)[number], number>;
  brainIndex: number;
}> = ({ pillarScores, brainIndex }) => {
  const cx = 150;
  const cy = 148;
  const maxR = 96;
  const rings = [25, 50, 75, 100];

  const getPoint = (idx: number, pct: number) => {
    const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / 5;
    const r = (Math.max(8, Math.min(100, pct)) / 100) * maxR;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    };
  };

  const dataPoints = BRAIN_PILLARS_ORDER.map((pid, idx) => getPoint(idx, pillarScores[pid]));
  const polygonStr = dataPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

  return (
    <svg viewBox="0 0 300 296" className="bg-radar-svg" role="img" aria-label="Biểu đồ Radar 5 trụ cột não bộ">
      <defs>
        <linearGradient id="bgRadarFill" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#38bdf8" stopOpacity="0.42" />
          <stop offset="55%" stopColor="#10b981" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#a78bfa" stopOpacity="0.38" />
        </linearGradient>
      </defs>

      {/* Concentric pentagon grid rings */}
      {rings.map((ringPct) => {
        const pts = BRAIN_PILLARS_ORDER.map((_, idx) => getPoint(idx, ringPct))
          .map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`)
          .join(' ');
        return (
          <polygon
            key={ringPct}
            points={pts}
            fill="none"
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth={ringPct === 100 ? '1.3' : '0.9'}
            strokeDasharray={ringPct === 100 ? undefined : '3 3'}
          />
        );
      })}

      {/* Axes spokes */}
      {BRAIN_PILLARS_ORDER.map((pid, idx) => {
        const edge = getPoint(idx, 100);
        return (
          <line
            key={pid}
            x1={cx}
            y1={cy}
            x2={edge.x}
            y2={edge.y}
            stroke="rgba(148, 163, 184, 0.16)"
            strokeWidth="1"
          />
        );
      })}

      {/* Data polygon */}
      <polygon
        points={polygonStr}
        fill="url(#bgRadarFill)"
        stroke="#38bdf8"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />

      {/* Vertex points + Labels */}
      {BRAIN_PILLARS_ORDER.map((pid, idx) => {
        const meta = BRAIN_PILLARS_META[pid];
        const pt = dataPoints[idx];
        const lbl = getPoint(idx, 126);
        const scoreVal = pillarScores[pid];
        const anchor = idx === 0 ? 'middle' : idx === 1 || idx === 2 ? 'start' : 'end';
        const dx = idx === 1 || idx === 2 ? 4 : idx === 3 || idx === 4 ? -4 : 0;
        const dy = idx === 0 ? -4 : idx === 2 || idx === 3 ? 6 : 2;
        return (
          <g key={pid}>
            <circle cx={pt.x} cy={pt.y} r="4.2" fill={meta.color} stroke="#071110" strokeWidth="1.6" />
            <text
              x={lbl.x + dx}
              y={lbl.y + dy}
              textAnchor={anchor}
              fill="#e2e8f0"
              fontSize="10.5"
              fontWeight="600"
            >
              {meta.shortLabel}
            </text>
            <text
              x={lbl.x + dx}
              y={lbl.y + dy + 13}
              textAnchor={anchor}
              fill={meta.color}
              fontSize="10.5"
              fontWeight="700"
            >
              {scoreVal}/100
            </text>
          </g>
        );
      })}

      {/* Center Brain Index */}
      <circle cx={cx} cy={cy} r="25" fill="rgba(7, 17, 16, 0.88)" stroke="rgba(56, 189, 248, 0.35)" strokeWidth="1.2" />
      <text x={cx} y={cy - 2} textAnchor="middle" fill="#f8fafc" fontSize="14.5" fontWeight="800">
        {brainIndex}
      </text>
      <text x={cx} y={cy + 11} textAnchor="middle" fill="#94a3b8" fontSize="8.5" fontWeight="600">
        BRAIN IQ
      </text>
    </svg>
  );
};

/* =========================================================================
   MAIN MINI-APP #7 VIEW
   ========================================================================= */

export const BrainGymView: React.FC<BrainGymViewProps> = ({
  data,
  todayStr,
  initialSubTab = 'ARENA',
  initialLaunchRequest = null,
  onUpdateData,
  onStartBrainPomodoro,
  onLogBrainSessionToMonkAudit,
  onShowMessage,
}) => {
  const [subTab, setSubTab] = useState<BrainSubTab>(initialSubTab);
  const [activeSession, setActiveSession] = useState<{
    mode: 'SINGLE' | 'DAILY_CIRCUIT';
    drillId: BrainDrillId;
    forceBriefing?: boolean;
    startInTutorial?: boolean;
  } | null>(null);

  const [historyRange, setHistoryRange] = useState<HistoryRangeState>(() =>
    createDefaultHistoryRange(todayStr, '7D')
  );
  const [historyDrillFilter, setHistoryDrillFilter] = useState<BrainDrillId | 'ALL'>('ALL');

  // Sync sub-tab / launch requests from Command Palette (Ctrl+K)
  useEffect(() => {
    setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialLaunchRequest) {
      setActiveSession({
        mode: initialLaunchRequest.mode,
        drillId: initialLaunchRequest.drillId,
      });
    }
  }, [initialLaunchRequest]);

  const profile = useMemo(() => computeBrainProfileStats(data, todayStr), [data, todayStr]);

  const handleToggleSound = useCallback(() => {
    onUpdateData((prev) => ({ ...prev, soundEnabled: !prev.soundEnabled }));
  }, [onUpdateData]);

  const handleToggleMathInputMode = useCallback(() => {
    onUpdateData((prev) => ({
      ...prev,
      mathInputMode: prev.mathInputMode === 'TYPING' ? 'CHOICE' : 'TYPING',
    }));
  }, [onUpdateData]);

  const handleToggleAutoSync = useCallback(() => {
    onUpdateData((prev) => ({ ...prev, autoSyncToMonkAudit: !prev.autoSyncToMonkAudit }));
  }, [onUpdateData]);

  const handleSelectDifficultyTier = useCallback(
    (tier: BrainDifficultyTier) => {
      onUpdateData((prev) => ({ ...prev, difficultyTier: tier }));
    },
    [onUpdateData]
  );

  const handleToggleSkipBriefing = useCallback(
    (drillId: BrainDrillId, skip: boolean) => {
      onUpdateData((prev) => {
        const current = prev.skippedBriefingDrills || [];
        const next = skip
          ? Array.from(new Set([...current, drillId]))
          : current.filter((id) => id !== drillId);
        return { ...prev, skippedBriefingDrills: next };
      });
    },
    [onUpdateData]
  );

  const handleRecordArenaSession = useCallback(
    (payload: ArenaCompletePayload): ArenaLastResultMeta => {
      const prevProg = data.drillProgress[payload.input.drillId];
      const levelBefore = prevProg?.level || (payload.input.drillId === 'DUAL_N_BACK' ? 2 : 1);
      const preview = recordBrainSession(data, payload.input);

      onUpdateData((prev) => recordBrainSession(prev, payload.input).nextData);

      let syncedToMonk = false;
      if (data.autoSyncToMonkAudit && payload.input.durationSecs >= 25) {
        const finishedAt = Date.now();
        const startedAt = finishedAt - payload.input.durationSecs * 1000;
        const durationMins = Math.max(1, Math.round(payload.input.durationSecs / 60));
        const drillMeta = BRAIN_DRILLS_META[payload.input.drillId];
        onLogBrainSessionToMonkAudit(
          `🧠 Luyện Não: ${drillMeta.title} (${payload.input.accuracyPct}%)`,
          startedAt,
          finishedAt,
          durationMins
        );
        syncedToMonk = true;
      }

      return {
        levelBefore,
        levelAfter: preview.sessionRecord.levelAfter,
        levelDelta: preview.levelDelta,
        levelReason: preview.levelReason,
        syncedToMonk,
      };
    },
    [data, onLogBrainSessionToMonkAudit, onUpdateData]
  );

  // Filtered session history for Profile tab
  const filteredSessions = useMemo(() => {
    const byDrill =
      historyDrillFilter === 'ALL'
        ? data.sessions
        : data.sessions.filter((s) => s.drillId === historyDrillFilter);
    return filterItemsByHistoryRange(
      byDrill,
      todayStr,
      historyRange,
      (s) => s.date,
      (s) => `${BRAIN_DRILLS_META[s.drillId]?.title || ''} ${s.date} ${s.isDailyCircuit ? '3 phút' : ''}`
    );
  }, [data.sessions, historyDrillFilter, historyRange, todayStr]);

  const groupedHistory = useMemo(
    () => groupItemsByDate(filteredSessions, (s) => s.date),
    [filteredSessions]
  );

  // Active Game Arena (Distraction-Free Mode)
  if (activeSession) {
    return (
      <div className="bg-root">
        <BrainDrillArena
          key={`${activeSession.mode}-${activeSession.drillId}-${activeSession.forceBriefing ? 'g' : 'p'}-${activeSession.startInTutorial ? 't' : 'n'}`}
          mode={activeSession.mode}
          drillId={activeSession.drillId}
          forceBriefing={activeSession.forceBriefing}
          startInTutorial={activeSession.startInTutorial}
          data={data}
          todayStr={todayStr}
          onExit={() => setActiveSession(null)}
          onToggleSound={handleToggleSound}
          onToggleMathInputMode={handleToggleMathInputMode}
          onSelectDifficultyTier={handleSelectDifficultyTier}
          onToggleSkipBriefing={handleToggleSkipBriefing}
          onRecordSession={handleRecordArenaSession}
        />
      </div>
    );
  }

  const dailyGoalPct = Math.min(100, Math.round((profile.todayMinutes / Math.max(1, data.dailyGoalMins)) * 100));

  return (
    <div className="bg-root">
      {/* Compact Header Strip */}
      <header className="bg-header">
        <div className="bg-header-left">
          <div className="bg-header-icon-box">
            <Brain size={22} />
          </div>
          <div>
            <div className="bg-header-title-row">
              <h1>Luyện Não Khoa Học — MindSharp</h1>
              <span
                className="bg-rank-pill"
                style={{ borderColor: `${profile.rankColor}66`, color: profile.rankColor }}
              >
                {profile.rankBadge} {profile.rankTitle} • {profile.brainIndex}/1000
              </span>
            </div>
            <p className="bg-header-sub">
              Rèn tốc độ tính nhẩm, mở rộng RAM trí nhớ Dual N-Back, giảm độ trễ chuyển mạch &amp; nảy số cực nhanh mỗi ngày.
            </p>
          </div>
        </div>

        <div className="bg-header-actions">
          <button
            type="button"
            className={`bg-ctrl-chip ${data.autoSyncToMonkAudit ? 'is-on' : ''}`}
            onClick={handleToggleAutoSync}
            title="Tự động cộng thời gian luyện não vào Nhật ký Lên Núi & Đỉnh Núi Luyện Não"
          >
            <Mountain size={13} />
            <span>{data.autoSyncToMonkAudit ? 'Tự đồng bộ Quỹ ✓' : 'Đồng bộ Quỹ: Tắt'}</span>
          </button>

          <button
            type="button"
            className={`bg-ctrl-chip ${data.soundEnabled ? 'is-on' : ''}`}
            onClick={handleToggleSound}
            title="Bật/Tắt âm thanh phản hồi & nốt nhạc Dual N-Back"
          >
            {data.soundEnabled ? <Volume2 size={13} /> : <VolumeX size={13} />}
            <span>{data.soundEnabled ? 'Âm thanh' : 'Im lặng'}</span>
          </button>

          <button
            type="button"
            className="zen-btn-secondary bg-pomo-btn"
            onClick={() => {
              onStartBrainPomodoro(
                '🧠 Luyện Não Khoa Học — MindSharp',
                15,
                'Phiên luyện tập trung 15 phút: Tính nhẩm siêu tốc + Dual N-Back + Suy luận Logic'
              );
              onShowMessage?.(
                '⏱️ Đã bật Pomodoro Luyện Não 15p!',
                'Đồng hồ đang chạy ở góc — bạn có thể thoải mái tập liên hoàn ngay trong Phòng Tập Não!',
                'seal'
              );
            }}
          >
            <Timer size={14} />
            <span>Bật Pomo 15p</span>
          </button>
        </div>
      </header>

      {/* Clean 3-Tab Segmented Navigation */}
      <nav className="bg-tab-bar" role="tablist">
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ARENA'}
          className={`bg-tab-btn ${subTab === 'ARENA' ? 'is-active' : ''}`}
          onClick={() => setSubTab('ARENA')}
        >
          <Zap size={15} />
          <span>Phòng Tập Não (7 Bài)</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'PROFILE'}
          className={`bg-tab-btn ${subTab === 'PROFILE' ? 'is-active' : ''}`}
          onClick={() => setSubTab('PROFILE')}
        >
          <Activity size={15} />
          <span>Hồ Sơ &amp; Radar 5 Trụ Cột</span>
          <span className="bg-tab-badge">{profile.totalSessions} phiên</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'SCIENCE'}
          className={`bg-tab-btn ${subTab === 'SCIENCE' ? 'is-active' : ''}`}
          onClick={() => setSubTab('SCIENCE')}
        >
          <BookOpen size={15} />
          <span>Bí Kíp Tính Nhẩm &amp; Khoa Học</span>
        </button>

        {/* Global Quick Difficulty Tier Switcher */}
        <div className="bg-lobby-tier-bar" role="group" aria-label="Chọn cấp độ tốc độ">
          <span className="bg-lobby-tier-label">Tốc độ:</span>
          {BRAIN_DIFFICULTY_TIERS.map((tm) => (
            <button
              key={tm.id}
              type="button"
              className={`bg-lobby-tier-chip ${data.difficultyTier === tm.id ? 'is-active' : ''}`}
              style={{ '--tier-color': tm.color } as React.CSSProperties}
              onClick={() => handleSelectDifficultyTier(tm.id)}
              title={tm.tagline}
            >
              <span>{tm.icon}</span>
              <span>{tm.shortLabel}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* =====================================================================
          TAB 1: PHÒNG TẬP NÃO (2 HERO FEATURED + 6 CORE DRILLS SYMMETRIC 3x2)
          ===================================================================== */}
      {subTab === 'ARENA' && (
        <div className="bg-section-stack">
          {/* Top 2-Card Featured Row: Daily 3-Min Sprint + Conan Detective Deduction */}
          <div className="bg-hero-dual-grid">
            {/* Hero #1: Daily 3-Min Mixed Sprint */}
            <section className="bg-sprint-hero">
              <div className="bg-sprint-hero-left">
                <div className="bg-sprint-top-pills">
                  <span className={`bg-sprint-pill ${profile.dailyCircuitDoneToday ? 'is-done' : 'is-fire'}`}>
                    {profile.dailyCircuitDoneToday ? (
                      <>
                        <CheckCircle2 size={13} /> Đã xong hôm nay
                      </>
                    ) : (
                      <>
                        <Flame size={13} /> Khởi động khi rảnh
                      </>
                    )}
                  </span>
                  <span className="bg-sprint-pill is-streak">
                    🔥 Chuỗi {profile.streakDays} ngày
                  </span>
                  <span className="bg-sprint-pill is-goal">
                    <Clock size={12} /> {profile.todayMinutes}/{data.dailyGoalMins}p ({dailyGoalPct}%)
                  </span>
                </div>

                <h2>🔥 Khởi Động Não 3 Phút</h2>
                <p className="bg-sprint-desc">
                  <strong>60s Tính Nhẩm</strong> → <strong>60s Đổi Ngữ Cảnh</strong> → <strong>60s Suy Luận Logic</strong>.
                  Có bảng phổ biến luật &amp; đếm ngược 3-2-1 trước khi vào trận!
                </p>

                <div className="bg-coach-tip">
                  <Sparkles size={14} />
                  <span>{profile.recommendationText}</span>
                </div>

                <div className="bg-hero-btn-row">
                  <button
                    type="button"
                    className="bg-sprint-cta-btn"
                    onClick={() =>
                      setActiveSession({ mode: 'DAILY_CIRCUIT', drillId: 'SPEED_MATH', forceBriefing: true })
                    }
                  >
                    <Play size={16} fill="currentColor" />
                    <span>Vào Mạch 3 Phút (Có Luật Chơi)</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Hero #2: Featured Conan Detective Mode */}
            {(() => {
              const detMeta = BRAIN_DRILLS_META.DETECTIVE_CASE;
              const detProg = data.drillProgress.DETECTIVE_CASE;
              const solvedCount = (data.solvedDetectiveCaseIds || []).length;
              return (
                <section className="bg-conan-hero">
                  <div className="bg-sprint-top-pills">
                    <span className="bg-sprint-pill is-conan">🕵️ MỚI • SUY LUẬN KIỂU CONAN</span>
                    <span className="bg-sprint-pill is-goal">
                      {detMeta.levelLabelPrefix}
                      {detProg.level} • Đã phá {solvedCount}/{HANDCRAFTED_DETECTIVE_CASES.length}+ vụ
                    </span>
                  </div>

                  <h2>🕵️ Thám Tử Conan — Phá Án &amp; Nảy Số</h2>
                  <p className="bg-sprint-desc">
                    <strong>20 hồ sơ trinh thám kinh điển + sinh vụ án vô hạn</strong>: soi kẽ hở lời khai, phá bằng chứng ngoại phạm, giải mật mã hấp hối &amp; hiện trường kín. Có <strong>Kính Lúp gợi ý</strong> và lật mở chân tướng 3 bước!
                  </p>

                  <div className="bg-conan-mini-stats">
                    <span>Kỷ lục: <strong>{detProg.bestScore > 0 ? detProg.bestScore : '—'}</strong></span>
                    <span>Tốc độ TB: <strong>{detProg.bestAvgReactionMs ? `${Math.round(detProg.bestAvgReactionMs / 1000)}s/vụ` : '—'}</strong></span>
                    <span>Phiên: <strong>{detProg.sessionsCount}</strong></span>
                  </div>

                  <div className="bg-hero-btn-row">
                    <button
                      type="button"
                      className="bg-conan-cta-btn"
                      onClick={() => setActiveSession({ mode: 'SINGLE', drillId: 'DETECTIVE_CASE' })}
                    >
                      <Play size={16} fill="currentColor" />
                      <span>Mở Hồ Sơ Phá Án (5 Vụ)</span>
                    </button>
                    <button
                      type="button"
                      className="bg-rule-ghost-btn is-tut"
                      onClick={() =>
                        setActiveSession({
                          mode: 'SINGLE',
                          drillId: 'DETECTIVE_CASE',
                          startInTutorial: true,
                        })
                      }
                      title="Chạy mô phỏng cầm tay chỉ việc từng bước trên hồ sơ Conan mẫu"
                    >
                      <GraduationCap size={14} /> Hướng dẫn trực quan
                    </button>
                    <button
                      type="button"
                      className="bg-rule-ghost-btn"
                      onClick={() =>
                        setActiveSession({
                          mode: 'SINGLE',
                          drillId: 'DETECTIVE_CASE',
                          forceBriefing: true,
                        })
                      }
                      title="Xem tóm tắt luật chơi"
                    >
                      <HelpCircle size={14} /> Luật
                    </button>
                  </div>
                </section>
              );
            })()}
          </div>

          {/* 6 Core Scientific Drills Symmetric 3x2 Grid */}
          <section className="bg-drills-grid">
            {BRAIN_DRILL_IDS.filter((id) => id !== 'DETECTIVE_CASE').map((id) => {
              const meta = BRAIN_DRILLS_META[id];
              const prog = data.drillProgress[id];
              const pillar = BRAIN_PILLARS_META[meta.pillar];
              const isRecommended = profile.recommendedDrillId === id;

              return (
                <article
                  key={id}
                  className={`bg-drill-card ${isRecommended ? 'is-recommended' : ''}`}
                  style={{ '--drill-accent': meta.accentHex } as React.CSSProperties}
                >
                  <div className="bg-drill-card-top">
                    <div className="bg-drill-icon-wrap" style={{ color: meta.accentHex }}>
                      <span>{meta.icon}</span>
                    </div>
                    <div className="bg-drill-head-meta">
                      <div className="bg-drill-title-line">
                        <h3>{meta.title}</h3>
                        <span className="bg-drill-lvl-pill">
                          {meta.levelLabelPrefix}
                          {prog.level}
                        </span>
                      </div>
                      <div className="bg-drill-sub-tags">
                        <span className="bg-pillar-mini" style={{ color: pillar.color }}>
                          ● {pillar.shortLabel}
                        </span>
                        {isRecommended && <span className="bg-rec-mini">✨ Nên tập</span>}
                      </div>
                    </div>
                  </div>

                  <p className="bg-drill-benefit">{meta.benefit}</p>

                  <div className="bg-drill-stats-strip">
                    <span>
                      Kỷ lục: <strong>{prog.bestScore > 0 ? prog.bestScore : '—'}</strong>
                    </span>
                    <span>
                      Phản xạ:{' '}
                      <strong>
                        {prog.bestAvgReactionMs ? `${prog.bestAvgReactionMs}ms` : '—'}
                      </strong>
                    </span>
                    <span>
                      Đã tập: <strong>{prog.sessionsCount}</strong>
                    </span>
                  </div>

                  <div className="bg-drill-card-foot">
                    <div className="bg-drill-help-pair">
                      <button
                        type="button"
                        className="bg-drill-rule-btn is-tut"
                        onClick={() =>
                          setActiveSession({ mode: 'SINGLE', drillId: id, startInTutorial: true })
                        }
                        title="Mô phỏng trực quan từng bước cầm tay chỉ việc ngay trên bàn chơi"
                      >
                        <GraduationCap size={13} />
                        <span>Trực quan</span>
                      </button>
                      <button
                        type="button"
                        className="bg-drill-rule-btn"
                        onClick={() =>
                          setActiveSession({ mode: 'SINGLE', drillId: id, forceBriefing: true })
                        }
                        title="Xem tóm tắt luật chơi"
                      >
                        <HelpCircle size={13} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="bg-drill-play-btn"
                      onClick={() => setActiveSession({ mode: 'SINGLE', drillId: id })}
                    >
                      <Play size={13} fill="currentColor" />
                      <span>
                        {(() => {
                          const t = getBrainDrillTuning(id, data.difficultyTier, prog.level);
                          if (id === 'DUAL_N_BACK') {
                            return `Tập ${t.nBackLevel}-Back (${(t.nBackStepMs / 1000).toFixed(1)}s)`;
                          }
                          if (id === 'MEMORY_SPAN') return 'Tập 6 vòng';
                          return `Tập ${t.durationSecs}s`;
                        })()}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* =====================================================================
          TAB 2: HỒ SƠ & RADAR 5 TRỤ CỘT + LỊCH SỬ CÓ BỘ LỌC
          ===================================================================== */}
      {subTab === 'PROFILE' && (
        <div className="bg-section-stack">
          <div className="bg-profile-top-grid">
            {/* Left: 5-Pillar Radar Card */}
            <section className="bg-panel-card bg-radar-panel">
              <div className="bg-panel-head">
                <div>
                  <h3>🧭 Bản Đồ Radar 5 Trụ Cột Não Bộ</h3>
                  <p>Cập nhật tự động theo cấp độ thích nghi, độ chính xác &amp; tần suất rèn luyện</p>
                </div>
                <span className="bg-rank-pill" style={{ borderColor: `${profile.rankColor}66`, color: profile.rankColor }}>
                  {profile.rankBadge} {profile.rankTitle}
                </span>
              </div>

              <div className="bg-radar-wrap">
                <BrainRadarSvg pillarScores={profile.pillarScores} brainIndex={profile.brainIndex} />
              </div>

              <div className="bg-coach-tip">
                <TrendingUp size={14} />
                <span>{profile.recommendationText}</span>
              </div>
            </section>

            {/* Right: KPI Strip + 6-Drill Adaptive Progress */}
            <section className="bg-panel-card bg-metrics-panel">
              <div className="bg-panel-head">
                <div>
                  <h3>📊 Chỉ Số Thần Kinh &amp; Độ Nhạy</h3>
                  <p>Phản xạ càng thấp (ms), não xử lý &amp; xoay trục càng bén</p>
                </div>
              </div>

              <div className="bg-kpi-grid-4">
                <div className="bg-kpi-tile">
                  <span className="bg-kpi-label"><Flame size={13} /> Chuỗi ngày</span>
                  <strong style={{ color: '#f59e0b' }}>{profile.streakDays} ngày</strong>
                </div>
                <div className="bg-kpi-tile">
                  <span className="bg-kpi-label"><Gauge size={13} /> Phản xạ TB</span>
                  <strong style={{ color: '#38bdf8' }}>
                    {profile.recentAvgReactionMs ? `${profile.recentAvgReactionMs} ms` : 'Chưa đo'}
                  </strong>
                </div>
                <div className="bg-kpi-tile">
                  <span className="bg-kpi-label"><Zap size={13} /> Switch Cost</span>
                  <strong style={{ color: '#10b981' }}>
                    {profile.recentAvgSwitchCostMs !== null ? `${profile.recentAvgSwitchCostMs} ms` : 'Chưa đo'}
                  </strong>
                </div>
                <div className="bg-kpi-tile">
                  <span className="bg-kpi-label"><Award size={13} /> Tổng thời gian</span>
                  <strong>{profile.totalMinutesAllTime} phút</strong>
                </div>
              </div>

              <div className="bg-mastery-list">
                {BRAIN_DRILL_IDS.map((id) => {
                  const meta = BRAIN_DRILLS_META[id];
                  const prog = data.drillProgress[id];
                  const lvlPct = Math.round((prog.level / meta.maxLevel) * 100);
                  return (
                    <div key={id} className="bg-mastery-row">
                      <div className="bg-mastery-info">
                        <span>
                          {meta.icon} <strong>{meta.shortTitle}</strong>
                        </span>
                        <span className="bg-mastery-meta">
                          {meta.levelLabelPrefix}
                          {prog.level}/{meta.maxLevel} • Kỷ lục {prog.bestScore}đ
                          {prog.bestAvgReactionMs ? ` • ${prog.bestAvgReactionMs}ms` : ''}
                        </span>
                      </div>
                      <div className="bg-mastery-bar-row">
                        <div className="bg-mastery-track">
                          <div
                            className="bg-mastery-fill"
                            style={{ width: `${lvlPct}%`, background: meta.accentHex }}
                          />
                        </div>
                        <button
                          type="button"
                          className="bg-mini-play-btn"
                          onClick={() => setActiveSession({ mode: 'SINGLE', drillId: id })}
                        >
                          ▶ Tập
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Session History with Reusable HistoryFilterBar */}
          <section className="bg-panel-card">
            <div className="bg-panel-head">
              <div>
                <h3>📜 Lịch Sử Phiên Luyện Não</h3>
                <p>Mặc định hiển thị 7 ngày gần nhất • Lọc nhanh theo bài tập hoặc khoảng ngày</p>
              </div>
            </div>

            <HistoryFilterBar
              todayStr={todayStr}
              state={historyRange}
              onChange={setHistoryRange}
              totalCount={data.sessions.length}
              filteredCount={filteredSessions.length}
              searchPlaceholder="Tìm theo tên bài tập, 3 phút..."
              extraControls={
                <select
                  className="zen-input bg-history-select"
                  value={historyDrillFilter}
                  onChange={(e) => setHistoryDrillFilter(e.target.value as BrainDrillId | 'ALL')}
                >
                  <option value="ALL">Tất cả 7 bài tập</option>
                  {BRAIN_DRILL_IDS.map((id) => (
                    <option key={id} value={id}>
                      {BRAIN_DRILLS_META[id].icon} {BRAIN_DRILLS_META[id].title}
                    </option>
                  ))}
                </select>
              }
            />

            {groupedHistory.length === 0 ? (
              <div className="bg-empty-history">
                <p>Chưa có phiên luyện não nào trong khoảng lọc này.</p>
                <button
                  type="button"
                  className="zen-btn-primary"
                  onClick={() => {
                    setSubTab('ARENA');
                    setActiveSession({ mode: 'DAILY_CIRCUIT', drillId: 'SPEED_MATH' });
                  }}
                >
                  🔥 Bắt Đầu Bài 3 Phút Đầu Tiên
                </button>
              </div>
            ) : (
              <div className="bg-history-groups">
                {groupedHistory.map((grp) => (
                  <div key={grp.date} className="bg-history-day-group">
                    <div className="bg-history-day-head">
                      <span>{formatFriendlyDateHeading(grp.date, todayStr)}</span>
                      <span>{grp.items.length} phiên</span>
                    </div>
                    <div className="bg-history-items">
                      {grp.items.map((sess) => {
                        const m = BRAIN_DRILLS_META[sess.drillId];
                        return (
                          <div key={sess.id} className="bg-history-row">
                            <div className="bg-history-left">
                              <span className="bg-history-icon">{m.icon}</span>
                              <div>
                                <div className="bg-history-name">
                                  <strong>{m.title}</strong>
                                  {sess.isDailyCircuit && (
                                    <span className="bg-circuit-mini-tag">🔥 3 Phút</span>
                                  )}
                                  {sess.difficultyTier && (
                                    <span className="bg-tier-hist-tag">
                                      {BRAIN_DIFFICULTY_META_MAP[sess.difficultyTier].icon}{' '}
                                      {BRAIN_DIFFICULTY_META_MAP[sess.difficultyTier].shortLabel}
                                    </span>
                                  )}
                                  <span className="bg-lvl-mini-tag">
                                    {m.levelLabelPrefix}
                                    {sess.levelBefore}
                                    {sess.levelAfter !== sess.levelBefore
                                      ? ` → ${m.levelLabelPrefix}${sess.levelAfter}`
                                      : ''}
                                  </span>
                                </div>
                                <span className="bg-history-sub">
                                  {sess.correctCount}/{sess.totalCount} đúng • {sess.durationSecs}s
                                  {sess.switchCostMs !== null && sess.switchCostMs !== undefined
                                    ? ` • Switch Cost ${sess.switchCostMs}ms`
                                    : ''}
                                </span>
                              </div>
                            </div>
                            <div className="bg-history-right">
                              <span className={`bg-acc-pill ${sess.accuracyPct >= 80 ? 'is-good' : 'is-mid'}`}>
                                {sess.accuracyPct}%
                              </span>
                              <span className="bg-rt-pill">
                                {sess.avgReactionMs > 0 ? `${sess.avgReactionMs}ms` : '—'}
                              </span>
                              <strong className="bg-score-val">{sess.score}đ</strong>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          TAB 3: BÍ KÍP TÍNH NHẨM SIÊU TỐC & KHOA HỌC THẦN KINH
          ===================================================================== */}
      {subTab === 'SCIENCE' && (
        <div className="bg-section-stack">
          <section className="bg-panel-card">
            <div className="bg-panel-head">
              <div>
                <h3>⚡ 6 Thuật Toán Tính Nhẩm Siêu Tốc (Học 1 Lần — Nảy Số Cả Đời)</h3>
                <p>Người tính nhẩm nhanh không có não siêu nhân — họ chỉ đổi cách tách số để giảm tải RAM não bộ!</p>
              </div>
              <button
                type="button"
                className="zen-btn-primary"
                onClick={() => setActiveSession({ mode: 'SINGLE', drillId: 'SPEED_MATH' })}
              >
                <Play size={14} /> Thực hành Tính Nhẩm ngay
              </button>
            </div>

            <div className="bg-tricks-grid">
              {MENTAL_MATH_TRICKS.map((tr) => (
                <div key={tr.id} className="bg-trick-card">
                  <h4>{tr.title}</h4>
                  <div className="bg-trick-formula">{tr.formula}</div>
                  <div className="bg-trick-example">Ví dụ: {tr.example}</div>
                  <p className="bg-trick-why">💡 {tr.whyFast}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-panel-card">
            <div className="bg-panel-head">
              <div>
                <h3>🧬 4 Nguyên Lý Khoa Học Chống "Úng Não" &amp; Tăng Tốc Tư Duy</h3>
                <p>Dựa trên nghiên cứu thần kinh học thực nghiệm — không giật tít, tập trung vào cơ chế thật</p>
              </div>
            </div>

            <div className="bg-science-grid">
              {BRAIN_SCIENCE_PROTOCOLS.map((sc) => (
                <article key={sc.id} className="bg-science-card">
                  <div className="bg-science-head">
                    <span className="bg-science-icon">{sc.icon}</span>
                    <div>
                      <h4>{sc.title}</h4>
                      <span className="bg-evidence-tag">{sc.evidenceTag}</span>
                    </div>
                  </div>
                  <p className="bg-science-summary">{sc.summary}</p>
                  <div className="bg-science-apply">
                    <strong>Cách áp dụng ngay:</strong> {sc.howToApply}
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
