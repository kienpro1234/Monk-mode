import React, { useMemo, useState } from 'react';
import {
  Camera,
  Check,
  CheckSquare,
  Clock,
  Edit3,
  Flame,
  History,
  Play,
  Plus,
  Sparkles,
  Square,
  Target,
  ToggleLeft,
  ToggleRight,
  Trash2,
} from 'lucide-react';
import { DailyStrikeTodoEntity, TodoActivityType, ZoomedPhotoPayload } from '../types/models';
import { AutoGrowTextarea } from '../components/AutoGrowTextarea';
import { SafeNumberInput } from '../components/SafeNumberInput';
import { StrikeProofStrip } from '../components/StrikeProofStrip';
import { ZenModal } from '../components/ZenModal';
import { formatDurationHM } from '../components/DurationHMInput';
import {
  HistoryFilterBar,
  HistoryLoadMoreBar,
  HistoryRangeState,
  createDefaultHistoryRange,
  filterItemsByHistoryRange,
  formatFriendlyDateHeading,
  groupItemsByDate,
} from '../components/HistoryFilterBar';
import {
  ACTIVITY_TYPE_META,
  ALL_ACTIVITY_TYPES,
  inferTodoActivityType,
} from '../services/timeAuditEngine';

export interface SideQuestTemplate {
  title: string;
  mins: number;
}

export interface SideQuestStats {
  all: DailyStrikeTodoEntity[];
  today: DailyStrikeTodoEntity[];
  doneToday: DailyStrikeTodoEntity[];
  pending: DailyStrikeTodoEntity[];
  focusMinsToday: number;
}

interface SideQuestsViewProps {
  todayStr: string;
  templates: SideQuestTemplate[];
  stats: SideQuestStats;
  sideQuestTitle: string;
  sideQuestPomo: number;
  sideQuestActivityType: TodoActivityType;
  sideQuestRequiresPhoto: boolean;
  sideQuestShowHistory: boolean;
  onChangeTitle: (v: string) => void;
  onChangePomo: (v: number) => void;
  onChangeActivityType: (v: TodoActivityType) => void;
  onToggleRequiresPhoto: () => void;
  onChangeShowHistory: (v: boolean) => void;
  onCreateSideQuest: (title: string, mins: number, startFocusNow: boolean) => void;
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
  onEnterFocusStrike: (strike: DailyStrikeTodoEntity, autoStart?: boolean) => void;
  onCompleteStrikeAction: (strike: DailyStrikeTodoEntity) => void;
  onOpenProofModal?: (strike: DailyStrikeTodoEntity, markCompleteAfterProof: boolean) => void;
  onDeleteSideQuest: (strikeId: string) => void;
  onZoomPhoto: (photo: ZoomedPhotoPayload) => void;
}

export const SideQuestsView: React.FC<SideQuestsViewProps> = ({
  todayStr,
  templates,
  stats,
  sideQuestTitle,
  sideQuestPomo,
  sideQuestActivityType,
  sideQuestRequiresPhoto,
  sideQuestShowHistory,
  onChangeTitle,
  onChangePomo,
  onChangeActivityType,
  onToggleRequiresPhoto,
  onChangeShowHistory,
  onCreateSideQuest,
  onUpdateSideQuest,
  onEnterFocusStrike,
  onCompleteStrikeAction,
  onOpenProofModal,
  onDeleteSideQuest,
  onZoomPhoto,
}) => {
  const [showCreateModal, setShowCreateModal] = useState<boolean>(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitleDraft, setEditTitleDraft] = useState('');
  const [editNotesDraft, setEditNotesDraft] = useState('');
  const [editActivityTypeDraft, setEditActivityTypeDraft] = useState<TodoActivityType>('CHORE');
  const [editPomoDraft, setEditPomoDraft] = useState(15);
  const [editRequiresPhotoDraft, setEditRequiresPhotoDraft] = useState(false);

  // Smart History Filter (Defaults to last 7 days — never dumps hundreds of rows at once!)
  const [historyFilter, setHistoryFilter] = useState<HistoryRangeState>(() =>
    createDefaultHistoryRange(todayStr, '7D')
  );
  const [historyStatusFilter, setHistoryStatusFilter] = useState<'ALL' | 'DONE' | 'PENDING'>('ALL');
  const [historyTypeFilter, setHistoryTypeFilter] = useState<'ALL' | TodoActivityType>('ALL');
  const [historyLimit, setHistoryLimit] = useState<number>(25);

  const activeList = useMemo(
    () => stats.all.filter((s) => s.date === todayStr || s.status !== 'COMPLETED'),
    [stats.all, todayStr]
  );

  const filteredHistoryList = useMemo(() => {
    const byDateAndSearch = filterItemsByHistoryRange(
      stats.all,
      todayStr,
      historyFilter,
      (s) => s.date,
      (s) => `${s.title} ${s.notes || ''}`
    );
    return byDateAndSearch.filter((s) => {
      if (historyStatusFilter === 'DONE' && s.status !== 'COMPLETED') return false;
      if (historyStatusFilter === 'PENDING' && s.status === 'COMPLETED') return false;
      if (historyTypeFilter !== 'ALL') {
        const t = inferTodoActivityType(s, new Map());
        if (t !== historyTypeFilter) return false;
      }
      return true;
    });
  }, [stats.all, todayStr, historyFilter, historyStatusFilter, historyTypeFilter]);

  const pagedHistoryList = useMemo(
    () => filteredHistoryList.slice(0, historyLimit),
    [filteredHistoryList, historyLimit]
  );

  const groupedHistoryByDate = useMemo(
    () => groupItemsByDate(pagedHistoryList, (s) => s.date),
    [pagedHistoryList]
  );

  const list = sideQuestShowHistory ? pagedHistoryList : activeList;

  const startEditing = (strike: DailyStrikeTodoEntity) => {
    setEditingId(strike.id);
    setEditTitleDraft(strike.title);
    setEditNotesDraft(strike.notes || '');
    setEditActivityTypeDraft(inferTodoActivityType(strike, new Map()));
    setEditPomoDraft(strike.requiredPomodoroMins || 15);
    setEditRequiresPhotoDraft(Boolean(strike.requiresPhoto));
  };

  const handleSaveEdit = (strikeId: string) => {
    const cleanTitle = editTitleDraft.trim();
    if (!cleanTitle) return;
    onUpdateSideQuest(strikeId, {
      title: cleanTitle,
      notes: editNotesDraft.trim(),
      activityType: editActivityTypeDraft,
      requiredPomodoroMins: Math.max(5, Math.min(180, editPomoDraft || 15)),
      requiresPhoto: editRequiresPhotoDraft,
    });
    setEditingId(null);
  };

  return (
    <section className="module-block">
      <div className="zen-card module-column-card side-quest-card">
        <div className="section-header-row" style={{ marginBottom: 10 }}>
          <div style={{ flex: '1 1 360px', minWidth: 0 }}>
            <span className="zen-tag-red">VIỆC VẶT HÀNG NGÀY (SIDE QUESTS — HÀNH ĐỘNG TỨC THÌ)</span>
            <h2 className="section-title" style={{ marginTop: 6 }}>
              🧹 Việc Vặt Trong Ngày — Làm Ngay, Không Trì Hoãn
            </h2>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="side-quest-stats">
              <div>
                <strong>
                  {stats.doneToday.length}/{stats.today.length}
                </strong>
                <span>Xong hôm nay</span>
              </div>
              <div>
                <strong>{stats.focusMinsToday}p</strong>
                <span>Tập trung</span>
              </div>
              <div>
                <strong>{stats.pending.length}</strong>
                <span>Việc chờ</span>
              </div>
            </div>

            <button
              type="button"
              className="zen-btn zen-btn-seal"
              onClick={() => setShowCreateModal(true)}
            >
              <Plus size={15} /> Thêm Việc Vặt
            </button>
          </div>
        </div>

        {/* Templates */}
        <div className="side-quest-templates" style={{ marginBottom: 14 }}>
          <span className="side-quest-templates-label">
            <Sparkles size={13} style={{ display: 'inline', marginRight: 5 }} />
            Bấm làm ngay:
          </span>
          {templates.map((tpl) => (
            <button
              key={tpl.title}
              type="button"
              className="side-quest-chip"
              onClick={() => onCreateSideQuest(tpl.title, tpl.mins, true)}
              title={`Tạo "${tpl.title}" và chạy ngay Pomodoro ${tpl.mins} phút`}
            >
              <span>{tpl.title}</span>
              <small>{tpl.mins}p</small>
              <Play size={11} />
            </button>
          ))}
        </div>

        {/* Clean 2-Tab Mode Switcher */}
        <div className="zen-segment-tabs" style={{ marginBottom: 12 }}>
          <button
            type="button"
            className={`zen-segment-tab ${!sideQuestShowHistory ? 'is-active' : ''}`}
            onClick={() => onChangeShowHistory(false)}
          >
            <Target size={14} />
            <span>Hôm nay &amp; Đang chờ</span>
            <span className="zen-segment-badge">{activeList.length}</span>
          </button>
          <button
            type="button"
            className={`zen-segment-tab ${sideQuestShowHistory ? 'is-active' : ''}`}
            onClick={() => {
              setHistoryLimit(25);
              onChangeShowHistory(true);
            }}
          >
            <History size={14} />
            <span>Lịch sử việc vặt</span>
            <span className="zen-segment-badge">{stats.all.length}</span>
          </button>
        </div>

        {/* SMART HISTORY FILTER BAR (ONLY WHEN VIEWING HISTORY — DEFAULTS TO 7 DAYS!) */}
        {sideQuestShowHistory && (
          <HistoryFilterBar
            todayStr={todayStr}
            state={historyFilter}
            onChange={(next) => {
              setHistoryFilter(next);
              setHistoryLimit(25);
            }}
            totalCount={stats.all.length}
            filteredCount={filteredHistoryList.length}
            searchPlaceholder="Tìm tên việc vặt, ghi chú..."
            extraControls={
              <>
                <select
                  className="zen-input hfb-select"
                  value={historyStatusFilter}
                  onChange={(e) => {
                    setHistoryStatusFilter(e.target.value as 'ALL' | 'DONE' | 'PENDING');
                    setHistoryLimit(25);
                  }}
                >
                  <option value="ALL">Mọi trạng thái</option>
                  <option value="DONE">✓ Đã hoàn thành</option>
                  <option value="PENDING">⏳ Chưa xong</option>
                </select>
                <select
                  className="zen-input hfb-select"
                  value={historyTypeFilter}
                  onChange={(e) => {
                    setHistoryTypeFilter(e.target.value as 'ALL' | TodoActivityType);
                    setHistoryLimit(25);
                  }}
                >
                  <option value="ALL">Mọi loại việc</option>
                  {ALL_ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                    </option>
                  ))}
                </select>
              </>
            }
          />
        )}

        {/* Side Quest List (Grouped by Date in History Mode!) */}
        {(() => {
          const renderSideQuestRow = (strike: DailyStrikeTodoEntity) => {
            const isDone = strike.status === 'COMPLETED';
            const isCarriedOver = !isDone && strike.date !== todayStr;

            return (
              <div
                key={strike.id}
                className={`task-interactive-row clickable-strike-row ${
                  isDone ? 'row-completed' : ''
                }`}
                onClick={() => onEnterFocusStrike(strike)}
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
                      title={isDone ? 'Đã xong (bấm để mở lại)' : 'Bấm để đánh dấu đã xong'}
                    >
                      {isDone ? <CheckSquare size={22} /> : <Square size={22} />}
                    </button>
                  </div>

                  <div className="task-body-col">
                    <div className="ritual-meta-tags">
                      {(() => {
                        const actType = inferTodoActivityType(strike, new Map());
                        const actMeta = ACTIVITY_TYPE_META[actType];
                        return (
                          <span
                            className="activity-type-pill"
                            style={{ borderColor: actMeta.color, color: actMeta.color }}
                          >
                            {actMeta.icon} {actMeta.shortLabel}
                          </span>
                        );
                      })()}
                      <span className="pomo-pill">
                        <Clock size={12} /> Mục tiêu: {strike.requiredPomodoroMins}p &bull; Thực tế:{' '}
                        {strike.completedPomodoroMins || 0}p
                      </span>
                      {strike.savedPomoSecondsLeft != null &&
                        strike.savedPomoTotalSeconds != null &&
                        strike.savedPomoSecondsLeft < strike.savedPomoTotalSeconds && (
                          <span
                            className="time-window-pill"
                            style={{
                              borderColor: '#ffb74d',
                              color: '#ffe0b2',
                              background: 'rgba(255, 152, 0, 0.16)',
                            }}
                          >
                            ⏸ Đang bảo lưu:{' '}
                            {String(Math.floor(strike.savedPomoSecondsLeft / 60)).padStart(2, '0')}:
                            {String(strike.savedPomoSecondsLeft % 60).padStart(2, '0')} /{' '}
                            {strike.savedPomoSelectedMins ||
                              Math.round(strike.savedPomoTotalSeconds / 60)}
                            p
                          </span>
                        )}
                      {isCarriedOver && (
                        <span className="time-window-pill side-quest-carry-pill">
                          ⏳ Tồn từ ngày {strike.date}
                        </span>
                      )}
                      {strike.requiresPhoto && (
                        <span className="time-window-pill">
                          <Camera size={11} /> Cần ảnh PoW
                        </span>
                      )}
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
                      <div style={{ fontSize: 12.5, color: '#B8B4A9', marginTop: 3, whiteSpace: 'pre-wrap' }}>
                        {strike.notes}
                      </div>
                    )}
                    {isDone && strike.completedAt && (
                      <div className="task-done-caption">
                        ✓ Xong lúc {new Date(strike.completedAt).toLocaleString('vi-VN')}
                      </div>
                    )}
                    <StrikeProofStrip
                      strike={strike}
                      onZoomPhoto={onZoomPhoto}
                      onAddMorePhotos={
                        onOpenProofModal ? () => onOpenProofModal(strike, false) : undefined
                      }
                    />
                  </div>

                  <div className="task-actions-col" onClick={(e) => e.stopPropagation()}>
                    {!isDone && (
                      <button
                        type="button"
                        className="zen-btn zen-btn-seal"
                        style={{ padding: '7px 12px', fontSize: 12.5 }}
                        onClick={() => onEnterFocusStrike(strike, true)}
                      >
                        <Play size={14} />
                        <span>
                          {strike.savedPomoSecondsLeft != null &&
                          strike.savedPomoTotalSeconds != null &&
                          strike.savedPomoSecondsLeft < strike.savedPomoTotalSeconds
                            ? '⚡ Tiếp Tục Làm Ngay'
                            : '⚡ Làm Ngay'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      className="zen-btn zen-btn-outline"
                      style={{ padding: '5px 10px', fontSize: 12 }}
                      title="Chỉnh sửa tên, ghi chú hoặc thời lượng Pomodoro"
                      onClick={() => startEditing(strike)}
                    >
                      <Edit3 size={13} /> Sửa
                    </button>
                    <button
                      type="button"
                      className="zen-btn zen-btn-ghost"
                      style={{ padding: '6px 9px', color: '#ff8a80' }}
                      title="Xóa việc vặt này"
                      onClick={() => onDeleteSideQuest(strike.id)}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
              </div>
            );
          };

          if (list.length === 0) {
            return (
              <div className="empty-state-box" style={{ padding: '28px 20px', textAlign: 'center' }}>
                {sideQuestShowHistory ? (
                  <>
                    Không có việc vặt nào trong khoảng lọc này. Thử đổi sang{' '}
                    <strong>30 ngày</strong> hoặc <strong>Tất cả</strong>!
                  </>
                ) : (
                  <>
                    Chưa có việc vặt nào đang chờ. Khi thấy bản thân sắp cầm điện thoại thay vì đi
                    tắm / giặt đồ — bấm 1 chip <strong>⚡</strong> ở trên ngay nhé!
                  </>
                )}
              </div>
            );
          }

          if (!sideQuestShowHistory) {
            return <div className="rituals-list">{list.map(renderSideQuestRow)}</div>;
          }

          return (
            <div className="hfb-date-groups">
              {groupedHistoryByDate.map((grp) => {
                const dayMins = grp.items.reduce(
                  (s, it) => s + (it.completedPomodoroMins || 0),
                  0
                );
                const dayDone = grp.items.filter((it) => it.status === 'COMPLETED').length;
                return (
                  <div key={grp.date} className="hfb-date-group">
                    <div className="hfb-date-group-head">
                      <strong>📅 {formatFriendlyDateHeading(grp.date, todayStr)}</strong>
                      <span>
                        {dayDone}/{grp.items.length} xong
                        {dayMins > 0 ? ` • ⏱️ ${formatDurationHM(dayMins)}` : ''}
                      </span>
                    </div>
                    <div className="rituals-list">{grp.items.map(renderSideQuestRow)}</div>
                  </div>
                );
              })}

              <HistoryLoadMoreBar
                shownCount={pagedHistoryList.length}
                totalCount={filteredHistoryList.length}
                step={25}
                onLoadMore={() => setHistoryLimit((n) => n + 25)}
                onShowAll={() => setHistoryLimit(filteredHistoryList.length)}
              />
            </div>
          );
        })()}

        {/* MODAL: CREATE NEW SIDE QUEST */}
        <ZenModal
          isOpen={showCreateModal}
          onClose={() => setShowCreateModal(false)}
          size="md"
          icon="🧹"
          kicker="VIỆC VẶT HÀNG NGÀY"
          title="Thêm Việc Vặt / Sinh Hoạt Mới"
          subtitle="Tạo nhanh việc sinh hoạt nhỏ với đồng hồ Pomodoro riêng."
        >
          <form
            style={{ display: 'flex', flexDirection: 'column', gap: 14 }}
            onSubmit={(e) => {
              e.preventDefault();
              if (!sideQuestTitle.trim()) return;
              onCreateSideQuest(sideQuestTitle, sideQuestPomo, false);
              onChangeTitle('');
              setShowCreateModal(false);
            }}
          >
            <div>
              <label className="zen-label">Tên việc vặt *</label>
              <AutoGrowTextarea
                minRows={2}
                maxRows={5}
                style={{ width: '100%' }}
                placeholder="VD: Dọn bàn học, tắm rửa, giặt áo quần, đổ rác..."
                value={sideQuestTitle}
                onChange={(e) => onChangeTitle(e.target.value)}
                required
                autoFocus
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 10, alignItems: 'end' }}>
              <div>
                <label className="zen-label">Phân loại hoạt động</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={sideQuestActivityType}
                  onChange={(e) => onChangeActivityType(e.target.value as TodoActivityType)}
                >
                  {ALL_ACTIVITY_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                    </option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <Flame size={14} color="#A8D8C6" />
                <SafeNumberInput
                  className="zen-input"
                  style={{ width: 68, padding: '6px 8px', textAlign: 'center' }}
                  min={5}
                  max={120}
                  fallback={15}
                  value={sideQuestPomo}
                  onChange={onChangePomo}
                  ariaLabel="Thời lượng việc vặt (phút)"
                />
                <span className="zen-muted-text" style={{ fontSize: 13 }}>
                  phút
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                {[5, 10, 15, 25, 30].map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`pomo-preset-btn ${sideQuestPomo === m ? 'active' : ''}`}
                    onClick={() => onChangePomo(m)}
                  >
                    {m}p
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={`pow-toggle-switch ${sideQuestRequiresPhoto ? 'on' : 'off'}`}
                onClick={onToggleRequiresPhoto}
              >
                {sideQuestRequiresPhoto ? (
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

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="zen-btn zen-btn-ghost" onClick={() => setShowCreateModal(false)}>
                Hủy
              </button>
              <button type="submit" className="zen-btn zen-btn-outline" disabled={!sideQuestTitle.trim()}>
                <Plus size={15} /> Thêm Vào Danh Sách
              </button>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                disabled={!sideQuestTitle.trim()}
                onClick={() => {
                  if (!sideQuestTitle.trim()) return;
                  onCreateSideQuest(sideQuestTitle, sideQuestPomo, true);
                  onChangeTitle('');
                  setShowCreateModal(false);
                }}
              >
                <Play size={15} /> ⚡ Làm Ngay
              </button>
            </div>
          </form>
        </ZenModal>

        {/* MODAL: EDIT EXISTING SIDE QUEST */}
        <ZenModal
          isOpen={Boolean(editingId)}
          onClose={() => setEditingId(null)}
          size="md"
          icon="✏️"
          kicker="CHỈNH SỬA VIỆC VẶT"
          title="Chỉnh Sửa Thông Tin Việc Vặt"
        >
          {editingId && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label className="zen-label">Tên Việc Vặt *</label>
                <AutoGrowTextarea
                  minRows={2}
                  maxRows={5}
                  style={{ width: '100%' }}
                  value={editTitleDraft}
                  onChange={(e) => setEditTitleDraft(e.target.value)}
                  onCtrlEnter={() => handleSaveEdit(editingId)}
                  autoFocus
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label className="zen-label">Ghi chú (tùy chọn)</label>
                  <AutoGrowTextarea
                    minRows={1}
                    maxRows={4}
                    style={{ width: '100%' }}
                    placeholder="Ghi chú nhanh..."
                    value={editNotesDraft}
                    onChange={(e) => setEditNotesDraft(e.target.value)}
                    onCtrlEnter={() => handleSaveEdit(editingId)}
                  />
                </div>
                <div>
                  <label className="zen-label">Loại hoạt động</label>
                  <select
                    className="zen-input"
                    style={{ width: '100%' }}
                    value={editActivityTypeDraft}
                    onChange={(e) => setEditActivityTypeDraft(e.target.value as TodoActivityType)}
                  >
                    {ALL_ACTIVITY_TYPES.map((t) => (
                      <option key={t} value={t}>
                        {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12.5, color: '#B8B4A9' }}>Pomodoro:</span>
                  <SafeNumberInput
                    className="zen-input"
                    style={{ width: 66, padding: '4px 8px', textAlign: 'center' }}
                    min={5}
                    max={180}
                    fallback={15}
                    value={editPomoDraft}
                    onChange={setEditPomoDraft}
                    ariaLabel="Thời lượng sửa việc vặt (phút)"
                  />
                  {[5, 10, 15, 25, 30, 45].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`pomo-preset-btn ${editPomoDraft === m ? 'active' : ''}`}
                      onClick={() => setEditPomoDraft(m)}
                    >
                      {m}p
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  className={`pow-toggle-switch ${editRequiresPhotoDraft ? 'on' : 'off'}`}
                  onClick={() => setEditRequiresPhotoDraft((v) => !v)}
                >
                  {editRequiresPhotoDraft ? (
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

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                <button type="button" className="zen-btn zen-btn-ghost" onClick={() => setEditingId(null)}>
                  Hủy
                </button>
                <button type="button" className="zen-btn zen-btn-seal" onClick={() => handleSaveEdit(editingId)}>
                  <Check size={14} /> Lưu Thay Đổi
                </button>
              </div>
            </div>
          )}
        </ZenModal>
      </div>
    </section>
  );
};
