import React, { useMemo, useState } from 'react';
import {
  Bot,
  Camera,
  CheckCircle2,
  ChevronRight,
  Clock,
  Compass,
  Edit3,
  FileText,
  Flame,
  LayoutGrid,
  List,
  Mountain,
  Plus,
  Search,
  Swords,
  Trash2,
} from 'lucide-react';
import { AIClimbingSchedulePlan, PeakGoalEntity } from '../types/models';
import {
  getDayOfWeekFromDateStr,
  isSlotActiveNow,
  WEEKDAY_LABELS,
} from '../services/aiSchedulePlanner';
import { inferIconForGoal } from '../services/mountainBudgetEngine';

export interface MountainStats {
  totalStrikes: number;
  completedCount: number;
  pendingCount: number;
  totalPomoMins: number;
  totalPomoHours: number;
  proofPhotosCount: number;
  journalsCount: number;
  violationsCount: number;
}

interface GoalsHubViewProps {
  peakGoals: PeakGoalEntity[];
  nowTick: number;
  todayStr: string;
  climbingSchedulePlan?: AIClimbingSchedulePlan | null;
  getMountainStats: (goalId: string) => MountainStats;
  onOpenCreateGoalModal: () => void;
  onOpenEditGoalModal: (goal: PeakGoalEntity) => void;
  onSelectGoal: (goalId: string) => void;
  onToggleChecklistItem: (goalId: string, itemId: string) => void;
  onRequestDeleteGoal: (goal: PeakGoalEntity, strikeCount: number) => void;
  onGoToRituals: () => void;
  onGoToAISchedule: () => void;
}

type GoalsViewMode = 'GRID' | 'LIST';
type GoalsQuickFilter = 'ALL' | 'TODAY_SCHEDULE' | 'HAS_PENDING' | 'COMPLETED';

const VIEW_MODE_KEY = 'LEN_NUI_GOALS_VIEW_MODE_V1';

function isBoilerplateDesc(text?: string): boolean {
  const clean = (text || '').trim().toLowerCase();
  if (!clean) return true;
  return clean === 'mục tiêu trọng điểm cần chinh phục dứt điểm.';
}

/** Sleek 38px SVG Progress Ring for Mountain Cards */
const MiniProgressRing: React.FC<{ pct: number; isCompleted: boolean }> = ({
  pct,
  isCompleted,
}) => {
  const safePct = Math.max(0, Math.min(100, Math.round(pct || 0)));
  const r = 15.5;
  const c = 2 * Math.PI * r;
  const offset = c * (1 - safePct / 100);
  return (
    <div className={`mhc-ring-wrap ${isCompleted ? 'is-done' : ''}`} title={`Tiến độ ${safePct}%`}>
      <svg width="38" height="38" viewBox="0 0 38 38" className="mhc-ring-svg">
        <circle
          cx="19"
          cy="19"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="3"
        />
        <circle
          cx="19"
          cy="19"
          r={r}
          fill="none"
          stroke={isCompleted ? '#f0c878' : safePct > 0 ? '#4bf070' : '#4a6b5d'}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
          transform="rotate(-90 19 19)"
        />
      </svg>
      <span className="mhc-ring-label">{isCompleted ? '🏆' : `${safePct}%`}</span>
    </div>
  );
};

export const GoalsHubView: React.FC<GoalsHubViewProps> = React.memo(
  ({
    peakGoals,
    nowTick,
    todayStr,
    climbingSchedulePlan,
    getMountainStats,
    onOpenCreateGoalModal,
    onOpenEditGoalModal,
    onSelectGoal,
    onRequestDeleteGoal,
    onGoToRituals,
    onGoToAISchedule,
  }) => {
    const [viewMode, setViewMode] = useState<GoalsViewMode>(() => {
      try {
        const saved = localStorage.getItem(VIEW_MODE_KEY);
        return saved === 'LIST' ? 'LIST' : 'GRID';
      } catch {
        return 'GRID';
      }
    });
    const [searchQuery, setSearchQuery] = useState('');
    const [quickFilter, setQuickFilter] = useState<GoalsQuickFilter>('ALL');
    const [categoryFilter, setCategoryFilter] = useState<string>('ALL');

    const handleChangeViewMode = (mode: GoalsViewMode) => {
      setViewMode(mode);
      try {
        localStorage.setItem(VIEW_MODE_KEY, mode);
      } catch {
        // ignore storage errors
      }
    };

    const todayDow = useMemo(() => getDayOfWeekFromDateStr(todayStr), [todayStr]);
    const todayScheduleDay = useMemo(() => {
      if (!climbingSchedulePlan) return null;
      return climbingSchedulePlan.days.find((d) => d.dayOfWeek === todayDow) || null;
    }, [climbingSchedulePlan, todayDow]);

    // Only keep actual CLIMB slots for the sleek 1-row today compass strip (drop sleep/prep/break clutter!)
    const todayClimbSlots = useMemo(() => {
      if (!todayScheduleDay) return [];
      return todayScheduleDay.slots.filter((s) => s.kind === 'CLIMB');
    }, [todayScheduleDay]);

    const todayClimbSlotsByGoal = useMemo(() => {
      const map = new Map<string, string[]>();
      for (const slot of todayClimbSlots) {
        if (slot.goalId) {
          const list = map.get(slot.goalId) || [];
          list.push(`${slot.startTime}–${slot.endTime}`);
          map.set(slot.goalId, list);
        }
      }
      return map;
    }, [todayClimbSlots]);

    const categories = useMemo(() => {
      const set = new Set<string>();
      for (const g of peakGoals) {
        const c = (g.category || '').trim();
        if (c) set.add(c);
      }
      return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [peakGoals]);

    const enrichedGoals = useMemo(() => {
      return peakGoals.map((goal, idx) => {
        const stats = getMountainStats(goal.id);
        const daysClimbing = Math.max(
          1,
          Math.ceil((nowTick - (goal.createdAt || nowTick)) / 86400000)
        );
        const todaySlotTimes = todayClimbSlotsByGoal.get(goal.id) || [];
        const milestonesTotal = goal.milestones?.length || 0;
        const milestonesDone = goal.milestones?.filter((m) => m.isCompleted).length || 0;
        const icon = inferIconForGoal(goal.title, goal.category);
        return {
          goal,
          index: idx + 1,
          stats,
          daysClimbing,
          todaySlotTimes,
          milestonesTotal,
          milestonesDone,
          icon,
        };
      });
    }, [peakGoals, getMountainStats, nowTick, todayClimbSlotsByGoal]);

    const counts = useMemo(() => {
      let active = 0;
      let completed = 0;
      let scheduledToday = 0;
      let hasPending = 0;
      for (const item of enrichedGoals) {
        if (item.goal.isCompleted) completed++;
        else active++;
        if (item.todaySlotTimes.length > 0) scheduledToday++;
        if (!item.goal.isCompleted && item.stats.pendingCount > 0) hasPending++;
      }
      return { active, completed, scheduledToday, hasPending };
    }, [enrichedGoals]);

    const visibleGoals = useMemo(() => {
      const q = searchQuery.trim().toLowerCase();
      return enrichedGoals.filter((item) => {
        if (quickFilter === 'TODAY_SCHEDULE' && item.todaySlotTimes.length === 0) return false;
        if (quickFilter === 'HAS_PENDING' && (item.goal.isCompleted || item.stats.pendingCount === 0))
          return false;
        if (quickFilter === 'COMPLETED' && !item.goal.isCompleted) return false;
        if (categoryFilter !== 'ALL' && (item.goal.category || '').trim() !== categoryFilter)
          return false;
        if (q) {
          const hay = `${item.goal.title} ${item.goal.category || ''} ${item.goal.description || ''}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });
    }, [enrichedGoals, quickFilter, categoryFilter, searchQuery]);

    return (
      <section className="module-block">
        {/* SLEEK HEADER */}
        <div className="mhc-hub-header">
          <div>
            <span className="zen-tag-red">CÁC ĐỈNH NÚI MỤC TIÊU (MULTI-GOAL TRACKER)</span>
            <h2 className="section-title" style={{ marginTop: 4, fontSize: 22 }}>
              ⛰️ {peakGoals.length} Đỉnh Núi Đang Theo Đuổi
              {counts.completed > 0 && (
                <small style={{ marginLeft: 10, fontSize: 13, color: '#f0c878', fontWeight: 600 }}>
                  🏆 {counts.completed} đã chinh phục
                </small>
              )}
            </h2>
          </div>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            style={{ padding: '9px 16px', fontSize: 13.5 }}
            onClick={onOpenCreateGoalModal}
          >
            <Plus size={16} />
            <span>Dựng Đỉnh Núi Mới</span>
          </button>
        </div>

        {/* SLIM 1-LINE TODAY CLIMBING COMPASS (ONLY CLIMB SLOTS — ZERO SLEEP/BREAK NOISE!) */}
        {peakGoals.length > 0 && (
          <div className="mhc-compass-bar">
            <div className="mhc-compass-label">
              <Compass size={15} color="#f0c878" />
              <strong>Lịch leo hôm nay ({WEEKDAY_LABELS[todayDow]}):</strong>
            </div>

            {todayClimbSlots.length > 0 ? (
              <div className="mhc-compass-pills">
                {todayClimbSlots.map((slot) => {
                  const isNow = isSlotActiveNow(slot, nowTick);
                  const canJump = Boolean(slot.goalId);
                  return (
                    <button
                      key={slot.id}
                      type="button"
                      disabled={!canJump}
                      className={`mhc-compass-chip ${isNow ? 'is-now' : ''}`}
                      onClick={() => slot.goalId && onSelectGoal(slot.goalId)}
                      title={`Bấm để vào ${slot.title} (${slot.startTime}–${slot.endTime})`}
                    >
                      <span className="mhc-compass-time">
                        {slot.startTime}–{slot.endTime}
                      </span>
                      <span className="mhc-compass-name">{slot.title}</span>
                      {isNow && <span className="mhc-compass-now">ĐANG GIỜ</span>}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className="mhc-compass-empty">
                Chưa có khung giờ leo núi AI hôm nay — bấm nút bên phải để AI tự xếp lịch tuần.
              </span>
            )}

            <button
              type="button"
              className="zen-btn zen-btn-ghost"
              style={{ padding: '5px 10px', fontSize: 12, marginLeft: 'auto', whiteSpace: 'nowrap' }}
              onClick={onGoToAISchedule}
            >
              <Bot size={13} /> Lịch AI →
            </button>
          </div>
        )}

        {/* EMPTY STATE */}
        {peakGoals.length === 0 ? (
          <div className="zen-card" style={{ textAlign: 'center', padding: '48px 28px' }}>
            <Mountain size={50} color="#A8D8C6" style={{ margin: '0 auto 14px' }} />
            <h3 style={{ fontSize: 21, marginBottom: 8 }}>
              Chưa Có Đỉnh Núi Nào Được Dựng
            </h3>
            <p className="zen-muted-text" style={{ maxWidth: 560, margin: '0 auto 22px', fontSize: 14 }}>
              Hãy dựng <strong>Ngọn Núi Đầu Tiên</strong> — mục tiêu lớn bạn quyết tâm chinh phục,
              sau đó bấm vào từng núi để lập Công Phá, chạy Pomodoro và lưu bằng chứng.
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
              <button type="button" className="zen-btn zen-btn-seal" onClick={onOpenCreateGoalModal}>
                <Plus size={17} /> Dựng Ngọn Núi Đầu Tiên
              </button>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onGoToRituals}>
                <Flame size={15} /> Thiết Lập Nghi Thức
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* SMART FILTER, SEARCH & LAYOUT SWITCHER BAR */}
            <div className="mhc-toolbar">
              <div className="mhc-search-wrap">
                <Search size={14} className="mhc-search-icon" />
                <input
                  type="text"
                  className="zen-input mhc-search-input"
                  placeholder="Tìm nhanh đỉnh núi (VD: HSK6, guitar, body, sách)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <div className="mhc-filter-pills">
                <button
                  type="button"
                  className={`hfb-chip ${quickFilter === 'ALL' ? 'is-active' : ''}`}
                  onClick={() => setQuickFilter('ALL')}
                >
                  Tất cả ({peakGoals.length})
                </button>
                {counts.scheduledToday > 0 && (
                  <button
                    type="button"
                    className={`hfb-chip ${quickFilter === 'TODAY_SCHEDULE' ? 'is-active' : ''}`}
                    onClick={() => setQuickFilter('TODAY_SCHEDULE')}
                  >
                    🎯 Lịch hôm nay ({counts.scheduledToday})
                  </button>
                )}
                {counts.hasPending > 0 && (
                  <button
                    type="button"
                    className={`hfb-chip ${quickFilter === 'HAS_PENDING' ? 'is-active' : ''}`}
                    onClick={() => setQuickFilter('HAS_PENDING')}
                  >
                    ⏳ Có việc chờ ({counts.hasPending})
                  </button>
                )}
                {counts.completed > 0 && (
                  <button
                    type="button"
                    className={`hfb-chip ${quickFilter === 'COMPLETED' ? 'is-active' : ''}`}
                    onClick={() => setQuickFilter('COMPLETED')}
                  >
                    🏆 Đã chinh phục ({counts.completed})
                  </button>
                )}

                {categories.length > 1 && (
                  <select
                    className="zen-input"
                    style={{ padding: '4px 10px', fontSize: 12, height: 30 }}
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    aria-label="Lọc theo danh mục"
                  >
                    <option value="ALL">Mọi danh mục</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="mhc-view-switch" role="group" aria-label="Kiểu hiển thị">
                <button
                  type="button"
                  className={`mhc-view-btn ${viewMode === 'GRID' ? 'is-active' : ''}`}
                  onClick={() => handleChangeViewMode('GRID')}
                  title="Chế độ Thẻ Gọn (3–4 cột)"
                >
                  <LayoutGrid size={14} /> Thẻ gọn
                </button>
                <button
                  type="button"
                  className={`mhc-view-btn ${viewMode === 'LIST' ? 'is-active' : ''}`}
                  onClick={() => handleChangeViewMode('LIST')}
                  title="Chế độ Danh Sách Siêu Gọn (1 dòng/núi)"
                >
                  <List size={14} /> Danh sách
                </button>
              </div>
            </div>

            {visibleGoals.length === 0 ? (
              <div className="empty-state-box" style={{ padding: '32px 20px', textAlign: 'center' }}>
                Không tìm thấy Đỉnh Núi nào khớp bộ lọc hiện tại.{' '}
                <button
                  type="button"
                  className="ut-mini-chip is-active"
                  style={{ marginLeft: 8 }}
                  onClick={() => {
                    setSearchQuery('');
                    setQuickFilter('ALL');
                    setCategoryFilter('ALL');
                  }}
                >
                  Xem tất cả ({peakGoals.length})
                </button>
              </div>
            ) : viewMode === 'GRID' ? (
              /* ===============================================================
                 COMPACT LUXURY GRID VIEW (6–9 MOUNTAINS VISIBLE ON ONE SCREEN!)
                 =============================================================== */
              <div className="mhc-compact-grid">
                {visibleGoals.map((item) => {
                  const {
                    goal,
                    index,
                    stats,
                    daysClimbing,
                    todaySlotTimes,
                    milestonesTotal,
                    milestonesDone,
                    icon,
                  } = item;
                  const customDesc = !isBoilerplateDesc(goal.description) ? goal.description.trim() : '';
                  const daysLeft = goal.targetEndTime
                    ? Math.max(0, Math.ceil((goal.targetEndTime - nowTick) / 86400000))
                    : null;

                  return (
                    <div
                      key={goal.id}
                      className={`mhc-card ${goal.isCompleted ? 'is-conquered' : ''} ${
                        todaySlotTimes.length > 0 ? 'is-today-scheduled' : ''
                      }`}
                      onClick={() => onSelectGoal(goal.id)}
                    >
                      {/* Top Row: Icon + Index/Tags + Precision Progress Ring */}
                      <div className="mhc-card-top">
                        <div className="mhc-card-top-left">
                          <span className="mhc-icon-box">{icon}</span>
                          <div className="mhc-tags-cluster">
                            <span className="mhc-idx-tag">#{index}</span>
                            {goal.category && <span className="mhc-cat-pill">{goal.category}</span>}
                            {todaySlotTimes.length > 0 && (
                              <span className="mhc-sched-pill" title={`Lịch hôm nay: ${todaySlotTimes.join(', ')}`}>
                                🎯 {todaySlotTimes[0]}
                              </span>
                            )}
                            {!goal.isCompleted && stats.pendingCount > 0 && (
                              <span className="mhc-pending-pill">
                                <span className="urgent-ping-dot is-red" />
                                {stats.pendingCount} chờ
                              </span>
                            )}
                          </div>
                        </div>

                        <MiniProgressRing pct={goal.progressPct} isCompleted={goal.isCompleted} />
                      </div>

                      {/* Title (Clean 2-line max) */}
                      <h3 className="mhc-card-title" title={goal.title}>
                        {goal.title}
                      </h3>

                      {/* Subtle 1-line meta (custom desc OR checklist + days climbing) */}
                      <div className="mhc-card-sub">
                        {customDesc ? (
                          <span className="mhc-card-desc" title={customDesc}>
                            {customDesc}
                          </span>
                        ) : (
                          <span>
                            {milestonesTotal > 0 ? (
                              <>
                                <CheckCircle2 size={11} style={{ verticalAlign: -1, marginRight: 3, color: '#7dbfa8' }} />
                                {milestonesDone}/{milestonesTotal} mốc •{' '}
                              </>
                            ) : null}
                            Đã leo {daysClimbing} ngày
                            {daysLeft !== null && ` • Còn ${daysLeft} ngày`}
                          </span>
                        )}
                      </div>

                      {/* Thin Glowing Progress Bar */}
                      <div className="mhc-bar-track">
                        <div
                          className={`mhc-bar-fill ${goal.isCompleted ? 'is-done' : ''}`}
                          style={{ width: `${Math.max(goal.progressPct > 0 ? 4 : 0, goal.progressPct)}%` }}
                        />
                      </div>

                      {/* Clean 1-Line Compact Stats + Hover Actions */}
                      <div className="mhc-card-footer">
                        <div className="mhc-micro-stats">
                          <span title={`Công phá đã hoàn thành: ${stats.completedCount}`}>
                            <Swords size={12} /> {stats.completedCount}
                          </span>
                          <span title={`Tổng Pomodoro: ${stats.totalPomoHours} giờ (${stats.totalPomoMins}p)`}>
                            <Clock size={12} />{' '}
                            {stats.totalPomoMins >= 60
                              ? `${stats.totalPomoHours}h`
                              : `${stats.totalPomoMins}p`}
                          </span>
                          <span title={`Ảnh bằng chứng PoW: ${stats.proofPhotosCount}`}>
                            <Camera size={12} /> {stats.proofPhotosCount}
                          </span>
                          <span title={`Bài Tự Vấn: ${stats.journalsCount}`}>
                            <FileText size={12} /> {stats.journalsCount}
                          </span>
                        </div>

                        <div
                          className="mhc-card-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="mhc-icon-action"
                            title="Sửa Đỉnh Núi"
                            onClick={() => onOpenEditGoalModal(goal)}
                          >
                            <Edit3 size={13} />
                          </button>
                          <button
                            type="button"
                            className="mhc-icon-action is-del"
                            title="Xóa Đỉnh Núi"
                            onClick={() => onRequestDeleteGoal(goal, stats.totalStrikes)}
                          >
                            <Trash2 size={13} />
                          </button>
                          <span className="mhc-enter-arrow" onClick={() => onSelectGoal(goal.id)}>
                            <ChevronRight size={15} />
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              /* ===============================================================
                 ULTRA-COMPACT LIST VIEW (ALL 9–15 MOUNTAINS IN 1 GLANCE!)
                 =============================================================== */
              <div className="mhc-list-stack">
                {visibleGoals.map((item) => {
                  const {
                    goal,
                    index,
                    stats,
                    daysClimbing,
                    todaySlotTimes,
                    milestonesTotal,
                    milestonesDone,
                    icon,
                  } = item;

                  return (
                    <div
                      key={goal.id}
                      className={`mhc-list-row ${goal.isCompleted ? 'is-conquered' : ''} ${
                        todaySlotTimes.length > 0 ? 'is-today-scheduled' : ''
                      }`}
                      onClick={() => onSelectGoal(goal.id)}
                    >
                      <span className="mhc-idx-tag">#{index}</span>
                      <span className="mhc-icon-box is-sm">{icon}</span>

                      <div className="mhc-list-main">
                        <div className="mhc-list-title-line">
                          <strong title={goal.title}>{goal.title}</strong>
                          {goal.category && <span className="mhc-cat-pill">{goal.category}</span>}
                          {todaySlotTimes.length > 0 && (
                            <span className="mhc-sched-pill">🎯 {todaySlotTimes[0]}</span>
                          )}
                          {!goal.isCompleted && stats.pendingCount > 0 && (
                            <span className="mhc-pending-pill">{stats.pendingCount} chờ</span>
                          )}
                        </div>
                        <span className="mhc-list-meta">
                          Đã leo {daysClimbing} ngày
                          {milestonesTotal > 0 ? ` • Checklist ${milestonesDone}/${milestonesTotal}` : ''}
                        </span>
                      </div>

                      <div className="mhc-list-progress">
                        <div className="mhc-bar-track" style={{ width: 92 }}>
                          <div
                            className={`mhc-bar-fill ${goal.isCompleted ? 'is-done' : ''}`}
                            style={{ width: `${goal.progressPct}%` }}
                          />
                        </div>
                        <strong style={{ fontSize: 12.5, color: goal.isCompleted ? '#f0c878' : '#8df0a5', minWidth: 34, textAlign: 'right' }}>
                          {goal.progressPct}%
                        </strong>
                      </div>

                      <div className="mhc-micro-stats is-list">
                        <span title="Công phá xong">
                          <Swords size={12} /> {stats.completedCount}
                        </span>
                        <span title="Giờ Pomodoro">
                          <Clock size={12} />{' '}
                          {stats.totalPomoMins >= 60 ? `${stats.totalPomoHours}h` : `${stats.totalPomoMins}p`}
                        </span>
                        <span title="Ảnh PoW">
                          <Camera size={12} /> {stats.proofPhotosCount}
                        </span>
                        <span title="Tự vấn">
                          <FileText size={12} /> {stats.journalsCount}
                        </span>
                      </div>

                      <div className="mhc-card-actions" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          className="mhc-icon-action"
                          title="Sửa Đỉnh Núi"
                          onClick={() => onOpenEditGoalModal(goal)}
                        >
                          <Edit3 size={13} />
                        </button>
                        <button
                          type="button"
                          className="mhc-icon-action is-del"
                          title="Xóa Đỉnh Núi"
                          onClick={() => onRequestDeleteGoal(goal, stats.totalStrikes)}
                        >
                          <Trash2 size={13} />
                        </button>
                        <span className="mhc-enter-arrow" onClick={() => onSelectGoal(goal.id)}>
                          <ChevronRight size={15} />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </section>
    );
  }
);
