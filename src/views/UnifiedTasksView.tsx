import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Camera,
  Check,
  CheckSquare,
  Clock,
  Edit2,
  Flame,
  Layers,
  ListChecks,
  Mountain,
  PauseCircle,
  Play,
  Plus,
  Search,
  Sparkles,
  Square,
  Star,
  Swords,
  ToggleLeft,
  ToggleRight,
  Trash2,
  X,
} from 'lucide-react';
import {
  DailyStrikeTodoEntity,
  MonkDatabaseSchema,
  SIDE_QUEST_GOAL_ID,
  TodoActivityType,
  WorkShiftMode,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  ACTIVITY_TYPE_META,
  ALL_ACTIVITY_TYPES,
  inferTodoActivityType,
} from '../services/timeAuditEngine';
import {
  computeUnifiedTasksSummary,
  filterAndSortUnifiedTasks,
  hasPausedPomodoro,
  UnifiedSourceFilter,
  UnifiedStatusFilter,
} from '../services/unifiedTasksEngine';
import { AutoGrowTextarea } from '../components/AutoGrowTextarea';
import { formatDurationHM } from '../components/DurationHMInput';
import { SafeNumberInput } from '../components/SafeNumberInput';
import { StrikeProofStrip } from '../components/StrikeProofStrip';
import { TabPurposeBanner } from '../components/TabPurposeBanner';

interface UnifiedTasksViewProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  activeShiftMode: WorkShiftMode;
  nightShiftStartTime: string;
  timeLeftTodayLabel: string;
  onEnterFocusStrike: (strike: DailyStrikeTodoEntity, autoStart?: boolean) => void;
  onCompleteStrikeAction: (strike: DailyStrikeTodoEntity) => void;
  onToggleStrikeRequiresPhoto: (strikeId: string) => void;
  onOpenProofModal: (strike: DailyStrikeTodoEntity, markCompleteAfterProof: boolean) => void;
  onRequestEditStrike: (strike: DailyStrikeTodoEntity) => void;
  onRequestDeleteStrike: (strike: DailyStrikeTodoEntity) => void;
  onUpdateSideQuest: (
    strikeId: string,
    patch: {
      title: string;
      notes?: string;
      activityType: TodoActivityType;
      requiredPomodoroMins: number;
      requiresPhoto: boolean;
    }
  ) => void;
  onDeleteSideQuest: (strikeId: string) => void;
  onSetMitStrike: (strikeId: string) => void;
  onNavigateToGoal: (goalId: string) => void;
  onNavigateToSideQuests: () => void;
  onQuickCreateUnifiedTask: (params: {
    goalId: string;
    title: string;
    notes?: string;
    activityType: TodoActivityType;
    requiredPomodoroMins: number;
    requiresPhoto: boolean;
    startFocusNow: boolean;
  }) => void;
  onZoomPhoto: (photo: ZoomedPhotoPayload) => void;
}

export const UnifiedTasksView: React.FC<UnifiedTasksViewProps> = React.memo(({
  db,
  todayStr,
  activeShiftMode,
  nightShiftStartTime,
  timeLeftTodayLabel,
  onEnterFocusStrike,
  onCompleteStrikeAction,
  onToggleStrikeRequiresPhoto,
  onOpenProofModal,
  onRequestEditStrike,
  onRequestDeleteStrike,
  onUpdateSideQuest,
  onDeleteSideQuest,
  onSetMitStrike,
  onNavigateToGoal,
  onNavigateToSideQuests,
  onQuickCreateUnifiedTask,
  onZoomPhoto,
}) => {
  const [sourceFilter, setSourceFilter] = useState<UnifiedSourceFilter>('ALL');
  const [goalIdFilter, setGoalIdFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<UnifiedStatusFilter>('TODAY_AND_PENDING');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [viewMode, setViewMode] = useState<'PRIORITY_LIST' | 'GROUPED_BY_SOURCE'>('PRIORITY_LIST');

  // Quick-Add 2-in-1 Bar State
  const activeGoals = useMemo(
    () => (db.peakGoals || []).filter((g) => !g.isCompleted),
    [db.peakGoals]
  );
  const defaultGoalId = activeGoals[0]?.id || db.peakGoals[0]?.id || SIDE_QUEST_GOAL_ID;
  const [quickAddOpen, setQuickAddOpen] = useState<boolean>(true);
  const [quickTargetId, setQuickTargetId] = useState<string>(defaultGoalId);
  const [quickTitle, setQuickTitle] = useState<string>('');
  const [quickNotes, setQuickNotes] = useState<string>('');
  const [quickPomoMins, setQuickPomoMins] = useState<number>(25);
  const [quickRequiresPhoto, setQuickRequiresPhoto] = useState<boolean>(
    defaultGoalId !== SIDE_QUEST_GOAL_ID
  );
  const [customQuickActivityType, setCustomQuickActivityType] = useState<TodoActivityType | null>(
    null
  );

  // Inline Edit for Side Quests
  const [editingSideQuestId, setEditingSideQuestId] = useState<string | null>(null);
  const [editSqTitle, setEditSqTitle] = useState<string>('');
  const [editSqNotes, setEditSqNotes] = useState<string>('');
  const [editSqActivityType, setEditSqActivityType] = useState<TodoActivityType>('CHORE');
  const [editSqPomoMins, setEditSqPomoMins] = useState<number>(15);
  const [editSqRequiresPhoto, setEditSqRequiresPhoto] = useState<boolean>(false);

  const goalsMap = useMemo(
    () => new Map((db.peakGoals || []).map((g) => [g.id, g])),
    [db.peakGoals]
  );

  const effectiveQuickTargetId =
    quickTargetId === SIDE_QUEST_GOAL_ID || goalsMap.has(quickTargetId)
      ? quickTargetId
      : defaultGoalId;

  const defaultQuickActivityType = useMemo(
    () =>
      inferTodoActivityType(
        { goalId: effectiveQuickTargetId, title: quickTitle },
        goalsMap
      ),
    [effectiveQuickTargetId, quickTitle, goalsMap]
  );
  const effectiveQuickActivityType = customQuickActivityType || defaultQuickActivityType;

  const summary = useMemo(
    () => computeUnifiedTasksSummary(db, todayStr),
    [db, todayStr]
  );

  const visibleTasks = useMemo(
    () =>
      filterAndSortUnifiedTasks(db, todayStr, {
        sourceFilter,
        goalIdFilter,
        statusFilter,
        searchQuery,
      }),
    [db, todayStr, sourceFilter, goalIdFilter, statusFilter, searchQuery]
  );

  const groupedTasks = useMemo(() => {
    const groups = new Map<
      string,
      { sourceId: string; isSideQuest: boolean; label: string; items: DailyStrikeTodoEntity[] }
    >();
    for (const strike of visibleTasks) {
      const isSq = strike.goalId === SIDE_QUEST_GOAL_ID;
      const label = isSq
        ? 'Việc Vặt Hàng Ngày (Side Quests)'
        : goalsMap.get(strike.goalId)?.title || 'Đỉnh Núi';
      if (!groups.has(strike.goalId)) {
        groups.set(strike.goalId, {
          sourceId: strike.goalId,
          isSideQuest: isSq,
          label,
          items: [],
        });
      }
      groups.get(strike.goalId)!.items.push(strike);
    }
    return Array.from(groups.values()).sort((a, b) => {
      if (a.isSideQuest !== b.isSideQuest) return a.isSideQuest ? 1 : -1;
      return a.label.localeCompare(b.label);
    });
  }, [visibleTasks, goalsMap]);

  const handleSelectQuickTarget = (nextId: string) => {
    setQuickTargetId(nextId);
    setQuickRequiresPhoto(nextId !== SIDE_QUEST_GOAL_ID);
    if (nextId === SIDE_QUEST_GOAL_ID && quickPomoMins > 30) {
      setQuickPomoMins(15);
    } else if (nextId !== SIDE_QUEST_GOAL_ID && quickPomoMins < 20) {
      setQuickPomoMins(25);
    }
    setCustomQuickActivityType(null);
  };

  const handleSubmitQuickAdd = (startFocusNow: boolean) => {
    const cleanTitle = quickTitle.trim();
    if (!cleanTitle) return;
    onQuickCreateUnifiedTask({
      goalId: effectiveQuickTargetId,
      title: cleanTitle,
      notes: quickNotes.trim(),
      activityType: effectiveQuickActivityType,
      requiredPomodoroMins: Math.max(5, Math.min(180, quickPomoMins || 25)),
      requiresPhoto: quickRequiresPhoto,
      startFocusNow,
    });
    setQuickTitle('');
    setQuickNotes('');
    setCustomQuickActivityType(null);
  };

  const startEditingSideQuest = (strike: DailyStrikeTodoEntity) => {
    setEditingSideQuestId(strike.id);
    setEditSqTitle(strike.title);
    setEditSqNotes(strike.notes || '');
    setEditSqActivityType(inferTodoActivityType(strike, goalsMap));
    setEditSqPomoMins(strike.requiredPomodoroMins || 15);
    setEditSqRequiresPhoto(Boolean(strike.requiresPhoto));
  };

  const handleSaveSideQuestEdit = (strikeId: string) => {
    const cleanTitle = editSqTitle.trim();
    if (!cleanTitle) return;
    onUpdateSideQuest(strikeId, {
      title: cleanTitle,
      notes: editSqNotes.trim(),
      activityType: editSqActivityType,
      requiredPomodoroMins: Math.max(5, Math.min(180, editSqPomoMins || 15)),
      requiresPhoto: editSqRequiresPhoto,
    });
    setEditingSideQuestId(null);
  };

  const renderTaskCard = (strike: DailyStrikeTodoEntity) => {
    const isSq = strike.goalId === SIDE_QUEST_GOAL_ID;
    const isDone = strike.status === 'COMPLETED';
    const isPaused = hasPausedPomodoro(strike);
    const isMit = Boolean(strike.isMitToday && strike.date === todayStr);
    const parentGoal = !isSq ? goalsMap.get(strike.goalId) : undefined;
    const actType = inferTodoActivityType(strike, goalsMap);
    const actMeta = ACTIVITY_TYPE_META[actType];

    const hasPhoto =
      Boolean(strike.proofPhotoUri) ||
      Boolean(strike.proofPhotosList && strike.proofPhotosList.length > 0);

    if (isSq && editingSideQuestId === strike.id) {
      return (
        <div
          key={strike.id}
          className="task-interactive-row unified-task-row is-sidequest-row"
          style={{ cursor: 'default' }}
        >
          <div style={{ width: '100%' }} onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 8,
              }}
            >
              <strong style={{ color: '#80deea', fontSize: 13 }}>
                ✏️ Chỉnh sửa Việc Vặt (hỗ trợ xuống dòng với Enter / Shift+Enter):
              </strong>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                style={{ padding: '4px 8px', fontSize: 12 }}
                onClick={() => setEditingSideQuestId(null)}
              >
                <X size={14} /> Đóng
              </button>
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: '1.3fr 1fr 0.8fr',
                gap: 10,
                alignItems: 'start',
                marginBottom: 10,
              }}
            >
              <div>
                <label className="zen-label">Tên Việc Vặt *</label>
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={5}
                  style={{ width: '100%' }}
                  value={editSqTitle}
                  onChange={(e) => setEditSqTitle(e.target.value)}
                  onCtrlEnter={() => handleSaveSideQuestEdit(strike.id)}
                  autoFocus
                />
              </div>
              <div>
                <label className="zen-label">Ghi chú</label>
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={5}
                  style={{ width: '100%' }}
                  placeholder="Các bước nhỏ..."
                  value={editSqNotes}
                  onChange={(e) => setEditSqNotes(e.target.value)}
                  onCtrlEnter={() => handleSaveSideQuestEdit(strike.id)}
                />
              </div>
              <div>
                <label className="zen-label">Loại hoạt động</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={editSqActivityType}
                  onChange={(e) => setEditSqActivityType(e.target.value as TodoActivityType)}
                >
                  {ALL_ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: 10,
                flexWrap: 'wrap',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <SafeNumberInput
                  className="zen-input"
                  style={{ width: 68, padding: '4px 8px', textAlign: 'center' }}
                  min={5}
                  max={180}
                  fallback={15}
                  value={editSqPomoMins}
                  onChange={setEditSqPomoMins}
                  ariaLabel="Thời lượng việc vặt (phút)"
                />
                <button
                  type="button"
                  className={`pow-toggle-switch ${editSqRequiresPhoto ? 'on' : 'off'}`}
                  onClick={() => setEditSqRequiresPhoto((v) => !v)}
                >
                  {editSqRequiresPhoto ? (
                    <>
                      <ToggleRight size={18} color="#66bb6a" />
                      <span>Live PoW: BẬT</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft size={18} color="#B8B4A9" />
                      <span>Live PoW: TẮT</span>
                    </>
                  )}
                </button>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                style={{ padding: '6px 14px', fontSize: 12.5 }}
                onClick={() => handleSaveSideQuestEdit(strike.id)}
              >
                <Check size={14} /> Lưu thay đổi
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div
        key={strike.id}
        className={`task-interactive-row clickable-strike-row unified-task-row ${
          isSq ? 'is-sidequest-row' : 'is-climb-row'
        } ${isMit ? 'is-mit-row' : ''} ${isPaused ? 'is-paused-row' : ''} ${
          isDone ? 'row-completed' : ''
        }`}
        onClick={() => onEnterFocusStrike(strike, false)}
        title="Bấm trực tiếp để mở Buồng Tập Trung Pomodoro / Flowtime cho việc này"
      >
        <div
          className="task-check-col"
          onClick={(e) => {
            e.stopPropagation();
            onCompleteStrikeAction(strike);
          }}
        >
          <button
            type="button"
            className={`checkbox-square-btn ${isDone ? 'checked' : ''}`}
            title={
              isDone
                ? 'Đã hoàn thành (Bấm để mở lại nếu cần)'
                : strike.requiresPhoto && !hasPhoto
                ? 'Bấm để tải ảnh PoW & hoàn thành'
                : 'Bấm để đánh dấu hoàn thành'
            }
          >
            {isDone ? <CheckSquare size={22} /> : <Square size={22} />}
          </button>
        </div>

        <div className="task-body-col">
          <div className="ritual-meta-tags">
            <button
              type="button"
              className={`unified-source-badge ${isSq ? 'is-sidequest' : 'is-climb'}`}
              onClick={(e) => {
                e.stopPropagation();
                if (isSq) onNavigateToSideQuests();
                else onNavigateToGoal(strike.goalId);
              }}
              title={
                isSq
                  ? 'Bấm để mở Tab Việc Vặt'
                  : `Bấm để đi tới Đỉnh Núi: ${parentGoal?.title || 'Đỉnh Núi'}`
              }
            >
              {isSq ? (
                <>
                  <Sparkles size={11} />
                  <span>VIỆC VẶT (KHÔNG PHẠT LUẬT)</span>
                </>
              ) : (
                <>
                  <Mountain size={11} />
                  <span>CÔNG PHÁ &bull; {parentGoal?.title || 'Đỉnh Núi'}</span>
                </>
              )}
              <ArrowUpRight size={11} />
            </button>

            {isMit && (
              <span className="time-window-pill" style={{ borderColor: '#ffd54f', color: '#ffe082', background: 'rgba(255, 213, 79, 0.16)', fontWeight: 700 }}>
                ⭐ MIT HÔM NAY
              </span>
            )}

            <span
              className="activity-type-pill"
              style={{ borderColor: actMeta.color, color: actMeta.color }}
            >
              {actMeta.icon} {actMeta.shortLabel}
            </span>

            {strike.date !== todayStr && (
              <span className="time-window-pill">Ngày: {strike.date}</span>
            )}

            {strike.scheduledTime && (
              <span className="time-window-pill" style={{ borderColor: '#f0c878', color: '#f0c878' }}>
                ⏰ {strike.scheduledTime}
              </span>
            )}

            <span className="pomo-pill">
              <Flame size={12} /> Mục tiêu: {strike.requiredPomodoroMins}p &bull; Thực tế:{' '}
              {strike.completedPomodoroMins || 0}p
            </span>

            {isPaused && (
              <span
                className="time-window-pill"
                style={{
                  borderColor: '#ffb74d',
                  color: '#ffe0b2',
                  background: 'rgba(255, 152, 0, 0.18)',
                }}
              >
                <PauseCircle size={11} /> Đang dở:{' '}
                {String(Math.floor((strike.savedPomoSecondsLeft || 0) / 60)).padStart(2, '0')}:
                {String((strike.savedPomoSecondsLeft || 0) % 60).padStart(2, '0')}
              </span>
            )}

            <button
              type="button"
              className={`pow-pill-toggle ${strike.requiresPhoto ? 'pow-on' : 'pow-off'}`}
              onClick={(e) => {
                e.stopPropagation();
                onToggleStrikeRequiresPhoto(strike.id);
              }}
              title="Bật / Tắt yêu cầu ảnh PoW"
            >
              <Camera size={12} />
              <span>{strike.requiresPhoto ? 'PoW: BẬT' : 'PoW: TẮT'}</span>
            </button>
          </div>

          <div
            className="task-row-title"
            style={{
              textDecoration: isDone ? 'line-through' : 'none',
              color: isDone ? '#9E9A8E' : '#F6F4EE',
            }}
          >
            {strike.title}
          </div>

          {strike.notes && (
            <div className="unified-task-notes">{strike.notes}</div>
          )}

          <StrikeProofStrip
            strike={strike}
            onZoomPhoto={onZoomPhoto}
            onAddMorePhotos={() => onOpenProofModal(strike, false)}
          />
        </div>

        <div className="task-actions-col" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            className={`zen-btn ${isDone ? 'zen-btn-outline' : 'zen-btn-seal'}`}
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={() => onEnterFocusStrike(strike, !isDone)}
          >
            <Play size={13} />
            <span>{isPaused ? 'Chạy Tiếp' : isDone ? 'Ôn / Làm Thêm' : 'Chiến Ngay'}</span>
          </button>

          {!isSq && !isDone && strike.date === todayStr && (
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{
                padding: '5px 9px',
                fontSize: 12,
                borderColor: isMit ? '#ffd54f' : undefined,
                color: isMit ? '#ffe082' : undefined,
              }}
              onClick={() => onSetMitStrike(strike.id)}
              title="Đặt làm Nhiệm Vụ Quan Trọng Nhất (MIT) hôm nay"
            >
              <Star size={13} /> {isMit ? 'MIT' : 'Đặt MIT'}
            </button>
          )}

          {!isDone && strike.requiresPhoto && !hasPhoto && (
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '5px 9px', fontSize: 12 }}
              onClick={() => onOpenProofModal(strike, true)}
              title="Gửi ảnh bằng chứng & hoàn thành"
            >
              <Camera size={13} /> PoW
            </button>
          )}

          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: '5px 8px', fontSize: 12 }}
            onClick={() => {
              if (isSq) startEditingSideQuest(strike);
              else onRequestEditStrike(strike);
            }}
            title={isSq ? 'Sửa Việc Vặt' : 'Sửa Công Phá (tính hạn ngạch ngày)'}
          >
            <Edit2 size={13} />
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: '5px 8px', fontSize: 12, color: '#ff8a80' }}
            onClick={() => {
              if (isSq) onDeleteSideQuest(strike.id);
              else onRequestDeleteStrike(strike);
            }}
            title="Xóa Todo"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>
    );
  };

  return (
    <section className="module-block">
      <div className="zen-card module-column-card">
        <div className="section-header-row" style={{ marginBottom: 10 }}>
          <div style={{ flex: '1 1 420px', minWidth: 0 }}>
            <span className="zen-tag-red">BẢNG ĐIỀU HÀNH TODO TẬP TRUNG (UNIFIED COMMAND BOARD)</span>
            <h2 className="section-title" style={{ marginTop: 6 }}>
              ⚡ Tổng Hợp Công Phá Đỉnh Núi &amp; Việc Vặt Trong 1 Nơi
            </h2>
          </div>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            onClick={() => setQuickAddOpen((v) => !v)}
          >
            <Plus size={16} />
            <span>{quickAddOpen ? 'Thu gọn form thêm nhanh' : '+ Thêm Nhanh Việc Mới'}</span>
          </button>
        </div>

        <TabPurposeBanner
          purpose="Gom toàn bộ Công Phá từ mọi Đỉnh Núi và các Việc Vặt vào chung 1 bảng điều hành. Bấm trực tiếp vào bất kỳ dòng nào để vào ngay Phòng Tập Trung Pomodoro/Flowtime, hoặc bấm vào badge nguồn để nhảy thẳng tới Ngọn Núi / Việc Vặt tương ứng."
          steps={[
            'Phân biệt rõ qua badge: ⛰️ CÔNG PHÁ (Luật 1) vs 🧹 VIỆC VẶT',
            'Việc đang tạm dừng / MIT được ưu tiên đưa lên đầu danh sách',
            'Click thẳng vào thẻ việc để chạy đồng hồ Tập Trung không cần đi tìm',
          ]}
        />

        {/* 4-CARD COMMAND KPI STRIP */}
        <div className="unified-kpi-grid">
          <div className="unified-kpi-card">
            <div className="unified-kpi-label">Tiến độ hôm nay</div>
            <div className="unified-kpi-value">
              {summary.todayDone}/{summary.todayTotal}{' '}
              <small style={{ color: '#7DBFA8', fontSize: 13 }}>
                ({summary.todayCompletionPct}%)
              </small>
            </div>
            <div className="unified-kpi-sub">
              ⛰️ Công phá: {summary.todayClimbDone}/{summary.todayClimbTotal} &bull; 🧹 Việc vặt:{' '}
              {summary.todaySideQuestDone}/{summary.todaySideQuestTotal}
            </div>
          </div>

          <div className="unified-kpi-card">
            <div className="unified-kpi-label">Việc đang chờ &amp; dở dang</div>
            <div className="unified-kpi-value">
              {summary.allPendingCount}{' '}
              {summary.pausedPomoCount > 0 && (
                <small style={{ color: '#ffb74d', fontSize: 12.5 }}>
                  ({summary.pausedPomoCount} đang chạy dở)
                </small>
              )}
            </div>
            <div className="unified-kpi-sub">
              ⛰️ {summary.allClimbPendingCount} Công phá &bull; 🧹 {summary.allSideQuestPendingCount}{' '}
              Việc vặt
            </div>
          </div>

          <div className="unified-kpi-card">
            <div className="unified-kpi-label">Thời lượng tập trung hôm nay</div>
            <div className="unified-kpi-value">
              {formatDurationHM(summary.completedMinsToday)}
              <small style={{ color: '#B8B4A9', fontSize: 12.5 }}>
                {' '}
                / {formatDurationHM(summary.plannedMinsToday)}
              </small>
            </div>
            <div className="unified-kpi-sub">
              ⛰️ {formatDurationHM(summary.climbCompletedMinsToday)} &bull; 🧹{' '}
              {formatDurationHM(summary.sideQuestCompletedMinsToday)}
            </div>
          </div>

          <div className="unified-kpi-card">
            <div className="unified-kpi-label">Kiểm soát Luật 1 ({activeShiftMode === 'NIGHT' ? `Ca Đêm ${nightShiftStartTime}` : 'Ca Ngày 23:59'})</div>
            <div
              className="unified-kpi-value"
              style={{
                color: summary.todayClimbPending > 0 ? '#ffb74d' : '#81c784',
              }}
            >
              {summary.todayClimbPending > 0
                ? `Còn ${summary.todayClimbPending} Công Phá`
                : 'Đã sạch Công Phá'}
            </div>
            <div className="unified-kpi-sub">
              Hạn chốt còn {timeLeftTodayLabel} &bull; Việc vặt không phạt Luật
            </div>
          </div>
        </div>

        {/* OVERALL PROGRESS BAR */}
        <div className="zen-progress-track" style={{ marginBottom: 14 }}>
          <div
            className="zen-progress-fill"
            style={{ width: `${summary.todayCompletionPct}%` }}
          />
        </div>

        {/* SOURCE BREAKDOWN PILL STRIP */}
        <div className="unified-source-strip">
          <button
            type="button"
            className={`unified-source-pill ${
              sourceFilter === 'ALL' && goalIdFilter === 'ALL' ? 'is-active' : ''
            }`}
            onClick={() => {
              setSourceFilter('ALL');
              setGoalIdFilter('ALL');
            }}
          >
            🌐 Tất cả ({summary.allPendingCount} chờ)
          </button>

          {summary.sourceBreakdown.map((item) => {
            const isSelected = goalIdFilter === item.sourceId;
            return (
              <button
                key={item.sourceId}
                type="button"
                className={`unified-source-pill ${item.isSideQuest ? 'is-sidequest' : 'is-climb'} ${
                  isSelected ? 'is-active' : ''
                }`}
                onClick={() => {
                  if (isSelected) {
                    setGoalIdFilter('ALL');
                    setSourceFilter('ALL');
                  } else {
                    setGoalIdFilter(item.sourceId);
                    setSourceFilter(item.isSideQuest ? 'SIDE_QUEST' : 'CLIMB');
                  }
                }}
              >
                {item.isSideQuest ? '🧹' : '⛰️'} {item.label} &bull; {item.doneToday}/
                {item.totalToday}
                {item.pendingCount > 0 ? ` (${item.pendingCount} chờ)` : ''}
              </button>
            );
          })}
        </div>

        {/* QUICK ADD 2-IN-1 BAR */}
        {quickAddOpen && (
          <form
            className="inline-add-box"
            style={{ marginTop: 12, marginBottom: 16, borderColor: '#3E8A72' }}
            onSubmit={(e) => {
              e.preventDefault();
              handleSubmitQuickAdd(false);
            }}
          >
            <div className="inline-add-header">
              + Thêm Nhanh Việc Mới Trực Tiếp (Enter xuống dòng &bull; Ctrl+Enter thêm nhanh):
            </div>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'minmax(200px, 0.9fr) minmax(0, 1.4fr) minmax(0, 1fr) minmax(160px, 0.7fr)',
                gap: 10,
                alignItems: 'start',
              }}
            >
              <div>
                <label className="zen-label">Thuộc loại / Đỉnh Núi</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={effectiveQuickTargetId}
                  onChange={(e) => handleSelectQuickTarget(e.target.value)}
                >
                  {db.peakGoals.map((g, idx) => (
                    <option key={g.id} value={g.id}>
                      ⛰️ Công Phá #{idx + 1}: {g.title}
                    </option>
                  ))}
                  <option value={SIDE_QUEST_GOAL_ID}>🧹 Việc Vặt (Side Quest — không Luật)</option>
                </select>
              </div>

              <div>
                <label className="zen-label">Nội dung việc cần làm *</label>
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={6}
                  style={{ width: '100%' }}
                  placeholder="Nhập tiêu đề (Enter hoặc Shift+Enter để xuống nhiều dòng)..."
                  value={quickTitle}
                  onChange={(e) => setQuickTitle(e.target.value)}
                  onCtrlEnter={() => handleSubmitQuickAdd(false)}
                  required
                />
              </div>

              <div>
                <label className="zen-label">Ghi chú / các bước (tùy chọn)</label>
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={6}
                  style={{ width: '100%' }}
                  placeholder="Bước 1...\nBước 2..."
                  value={quickNotes}
                  onChange={(e) => setQuickNotes(e.target.value)}
                  onCtrlEnter={() => handleSubmitQuickAdd(false)}
                />
              </div>

              <div>
                <label className="zen-label">Phân loại thời gian</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={effectiveQuickActivityType}
                  onChange={(e) =>
                    setCustomQuickActivityType(e.target.value as TodoActivityType)
                  }
                >
                  {ALL_ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="inline-add-controls">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <Clock size={14} color="#A8D8C6" />
                  <SafeNumberInput
                    className="zen-input"
                    style={{ width: 68, padding: '5px 8px', textAlign: 'center' }}
                    min={5}
                    max={180}
                    fallback={25}
                    value={quickPomoMins}
                    onChange={setQuickPomoMins}
                    ariaLabel="Thời lượng Pomodoro (phút)"
                  />
                  {[15, 25, 45, 60].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`pomo-preset-btn ${quickPomoMins === m ? 'active' : ''}`}
                      onClick={() => setQuickPomoMins(m)}
                    >
                      {m}p
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`pow-toggle-switch ${quickRequiresPhoto ? 'on' : 'off'}`}
                  onClick={() => setQuickRequiresPhoto((v) => !v)}
                >
                  {quickRequiresPhoto ? (
                    <>
                      <ToggleRight size={19} color="#66bb6a" />
                      <span>Live PoW: BẬT</span>
                    </>
                  ) : (
                    <>
                      <ToggleLeft size={19} color="#B8B4A9" />
                      <span>Live PoW: TẮT</span>
                    </>
                  )}
                </button>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button type="submit" className="zen-btn zen-btn-outline">
                  <Plus size={15} />
                  <span>+ Thêm Vào Bảng</span>
                </button>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => handleSubmitQuickAdd(true)}
                  disabled={!quickTitle.trim()}
                >
                  <Swords size={15} />
                  <span>⚡ Thêm &amp; Chiến Ngay</span>
                </button>
              </div>
            </div>
          </form>
        )}

        {/* FILTER & VIEW MODE BAR */}
        <div className="unified-filter-bar">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`zen-btn ${sourceFilter === 'ALL' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
              style={{ padding: '6px 11px', fontSize: 12.5 }}
              onClick={() => {
                setSourceFilter('ALL');
                setGoalIdFilter('ALL');
              }}
            >
              🌐 Tất cả
            </button>
            <button
              type="button"
              className={`zen-btn ${sourceFilter === 'CLIMB' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
              style={{ padding: '6px 11px', fontSize: 12.5 }}
              onClick={() => {
                setSourceFilter('CLIMB');
                if (goalIdFilter === SIDE_QUEST_GOAL_ID) setGoalIdFilter('ALL');
              }}
            >
              ⛰️ Chỉ Công Phá ({summary.allClimbPendingCount})
            </button>
            <button
              type="button"
              className={`zen-btn ${
                sourceFilter === 'SIDE_QUEST' ? 'zen-btn-seal' : 'zen-btn-outline'
              }`}
              style={{ padding: '6px 11px', fontSize: 12.5 }}
              onClick={() => {
                setSourceFilter('SIDE_QUEST');
                setGoalIdFilter(SIDE_QUEST_GOAL_ID);
              }}
            >
              🧹 Chỉ Việc Vặt ({summary.allSideQuestPendingCount})
            </button>
          </div>

          <select
            className="zen-input"
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            value={goalIdFilter}
            onChange={(e) => {
              const val = e.target.value;
              setGoalIdFilter(val);
              if (val === SIDE_QUEST_GOAL_ID) setSourceFilter('SIDE_QUEST');
              else if (val !== 'ALL') setSourceFilter('CLIMB');
            }}
          >
            <option value="ALL">Lọc theo nguồn: Mọi Đỉnh Núi &amp; Việc Vặt</option>
            {db.peakGoals.map((g, idx) => (
              <option key={g.id} value={g.id}>
                ⛰️ Núi #{idx + 1}: {g.title}
              </option>
            ))}
            <option value={SIDE_QUEST_GOAL_ID}>🧹 Chỉ Việc Vặt</option>
          </select>

          <select
            className="zen-input"
            style={{ padding: '6px 10px', fontSize: 12.5 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as UnifiedStatusFilter)}
          >
            <option value="TODAY_AND_PENDING">Hôm nay &amp; Chưa xong</option>
            <option value="PENDING_ONLY">Chỉ việc đang chờ</option>
            <option value="DONE_TODAY">Đã xong hôm nay</option>
            <option value="ALL_HISTORY">Toàn bộ lịch sử</option>
          </select>

          <div className="opt-search-wrap" style={{ flex: '1 1 200px', minWidth: 180 }}>
            <Search size={14} color="#9E9A8E" />
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', paddingLeft: 32, paddingTop: 6, paddingBottom: 6, fontSize: 12.5 }}
              placeholder="Tìm tên việc, ghi chú, tên núi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className={`zen-btn ${
                viewMode === 'PRIORITY_LIST' ? 'zen-btn-seal' : 'zen-btn-outline'
              }`}
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => setViewMode('PRIORITY_LIST')}
            >
              <ListChecks size={14} /> Ưu tiên
            </button>
            <button
              type="button"
              className={`zen-btn ${
                viewMode === 'GROUPED_BY_SOURCE' ? 'zen-btn-seal' : 'zen-btn-outline'
              }`}
              style={{ padding: '6px 10px', fontSize: 12 }}
              onClick={() => setViewMode('GROUPED_BY_SOURCE')}
            >
              <Layers size={14} /> Gom nhóm
            </button>
          </div>
        </div>

        {/* TASK LIST OR GROUPED LIST */}
        {visibleTasks.length === 0 ? (
          <div className="empty-state-box" style={{ padding: '36px 20px', textAlign: 'center' }}>
            <Swords size={38} color="#7DBFA8" style={{ margin: '0 auto 10px' }} />
            <p className="zen-muted-text" style={{ fontSize: 13.5 }}>
              Không có công việc nào khớp bộ lọc hiện tại. Hãy thêm nhanh việc mới ở trên hoặc đổi bộ lọc!
            </p>
          </div>
        ) : viewMode === 'PRIORITY_LIST' ? (
          <div className="tasks-list-stack">
            {visibleTasks.map((strike) => renderTaskCard(strike))}
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {groupedTasks.map((grp) => (
              <div key={grp.sourceId} className="unified-group-section">
                <div className="unified-group-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      className={`unified-source-badge ${
                        grp.isSideQuest ? 'is-sidequest' : 'is-climb'
                      }`}
                    >
                      {grp.isSideQuest ? <Sparkles size={12} /> : <Mountain size={12} />}
                      <span>{grp.label}</span>
                    </span>
                    <span className="zen-muted-text" style={{ fontSize: 12.5 }}>
                      ({grp.items.filter((i) => i.status !== 'COMPLETED').length} đang chờ /{' '}
                      {grp.items.length} tổng)
                    </span>
                  </div>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    style={{ padding: '4px 10px', fontSize: 12 }}
                    onClick={() =>
                      grp.isSideQuest ? onNavigateToSideQuests() : onNavigateToGoal(grp.sourceId)
                    }
                  >
                    <span>{grp.isSideQuest ? 'Mở Tab Việc Vặt' : 'Vào Đỉnh Núi'}</span>
                    <ArrowUpRight size={13} />
                  </button>
                </div>
                <div className="tasks-list-stack">
                  {grp.items.map((strike) => renderTaskCard(strike))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
});
