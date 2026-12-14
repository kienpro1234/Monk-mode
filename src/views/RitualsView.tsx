import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  Calendar,
  Check,
  CheckCheck,
  CheckSquare,
  ChevronDown,
  ChevronUp,
  Edit3,
  Flame,
  GripVertical,
  Play,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { MonkDatabaseSchema, RitualCheckItem, RitualGroupEntity } from '../types/models';
import {
  computeAllRitualNeglectStats,
  getLawConfig,
  getRitualDayEvaluation,
  isRitualApplicableForDate,
  isRitualScheduledForDate,
  isRitualSkippedForDate,
} from '../services/mountainLaws';
import { AutoGrowTextarea } from '../components/AutoGrowTextarea';
import { TabPurposeBanner } from '../components/TabPurposeBanner';
import { ZenModal } from '../components/ZenModal';
import { RoutineRunnerStep, inferRitualEstimatedMins } from '../components/RoutineRunnerModal';

const WEEKDAY_PILLS: Array<{ day: number; short: string; label: string }> = [
  { day: 1, short: 'T2', label: 'Thứ 2' },
  { day: 2, short: 'T3', label: 'Thứ 3' },
  { day: 3, short: 'T4', label: 'Thứ 4' },
  { day: 4, short: 'T5', label: 'Thứ 5' },
  { day: 5, short: 'T6', label: 'Thứ 6' },
  { day: 6, short: 'T7', label: 'Thứ 7' },
  { day: 0, short: 'CN', label: 'Chủ Nhật' },
];

export function formatRitualScheduleLabel(daysOfWeek?: number[]): string {
  if (!daysOfWeek || daysOfWeek.length === 0 || daysOfWeek.length === 7) {
    return 'Hằng ngày';
  }
  const sorted = [...daysOfWeek].sort((a, b) => (a === 0 ? 7 : a) - (b === 0 ? 7 : b));
  if (sorted.length === 5 && sorted.join(',') === '1,2,3,4,5') return 'T2–T6 (Ngày thường)';
  if (sorted.length === 2 && sorted.join(',') === '6,0') return 'T7–CN (Cuối tuần)';
  return sorted.map((d) => WEEKDAY_PILLS.find((p) => p.day === d)?.short || '').join(', ');
}

interface RitualsViewProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  ritualStatsToday: { totalItems: number; completedItems: number; pct: number; groupCount: number };
  draggingRitualItem: { groupId: string; itemId: string; itemIndex: number } | null;
  dragOverTargetIndex: { groupId: string; itemIndex: number } | null;
  onPersistDb: (updater: (prev: MonkDatabaseSchema) => MonkDatabaseSchema) => void;
  onPlayWoodenFish: (volume?: number) => void;
  onRequestDeleteGroup: (group: RitualGroupEntity) => void;
  onDragStartItem: (groupId: string, itemId: string, itemIndex: number, e: React.DragEvent) => void;
  onDragOverItem: (groupId: string, itemIndex: number, e: React.DragEvent) => void;
  onDropItem: (groupId: string, targetIndex: number, e: React.DragEvent) => void;
  onDragEndItem: () => void;
  onMoveItem: (groupId: string, fromIndex: number, direction: 'UP' | 'DOWN') => void;
  onLaunchRoutineRunner?: (steps: RoutineRunnerStep[]) => void;
}

export const RitualsView: React.FC<RitualsViewProps> = React.memo(({
  db,
  todayStr,
  ritualStatsToday,
  draggingRitualItem,
  dragOverTargetIndex,
  onPersistDb,
  onPlayWoodenFish,
  onRequestDeleteGroup,
  onDragStartItem,
  onDragOverItem,
  onDropItem,
  onDragEndItem,
  onMoveItem,
  onLaunchRoutineRunner,
}) => {
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [groupTitleDraft, setGroupTitleDraft] = useState('');
  const [groupSubtitleDraft, setGroupSubtitleDraft] = useState('');
  const [newGroupTitle, setNewGroupTitle] = useState('');
  const [newGroupSubtitle, setNewGroupSubtitle] = useState('');
  const [addingNewGroup, setAddingNewGroup] = useState(false);
  const [newCheckItemTextByGroup, setNewCheckItemTextByGroup] = useState<Record<string, string>>({});
  const [newItemScheduleByGroup, setNewItemScheduleByGroup] = useState<Record<string, number[]>>({});
  const [newItemConditionalByGroup, setNewItemConditionalByGroup] = useState<
    Record<string, boolean>
  >({});
  const [scheduleEditorKey, setScheduleEditorKey] = useState<string | null>(null);
  const [editingCheckItem, setEditingCheckItem] = useState<{
    groupId: string;
    itemId: string;
    text: string;
  } | null>(null);
  const [showChronicDoctor, setShowChronicDoctor] = useState(false);

  const lawConfig = useMemo(() => getLawConfig(db), [db]);

  const lawEvalToday = useMemo(() => {
    return getRitualDayEvaluation(db, todayStr, lawConfig);
  }, [db, todayStr, lawConfig]);

  const neglectSummary = useMemo(() => {
    return computeAllRitualNeglectStats(db, todayStr, lawConfig);
  }, [db, todayStr, lawConfig]);

  const toggleRitualItemToday = (groupId: string, itemId: string) => {
    onPlayWoodenFish(0.65);
    onPersistDb((prev) => ({
      ...prev,
      ritualGroups: (prev.ritualGroups || []).map((g) =>
        g.id === groupId
          ? {
              ...g,
              items: g.items.map((x) => {
                if (x.id !== itemId) return x;
                const nextDates = { ...(x.completedDates || {}) };
                const nextMissed = x.missedDates ? { ...x.missedDates } : undefined;
                const nextSkipped = x.skippedDates ? { ...x.skippedDates } : undefined;
                const nextActivated = x.activatedDates ? { ...x.activatedDates } : undefined;
                if (nextDates[todayStr]) {
                  delete nextDates[todayStr];
                } else {
                  nextDates[todayStr] = Date.now();
                  if (nextMissed && nextMissed[todayStr]) {
                    delete nextMissed[todayStr];
                  }
                  if (nextSkipped && nextSkipped[todayStr]) {
                    delete nextSkipped[todayStr];
                  }
                }
                return {
                  ...x,
                  completedDates: nextDates,
                  missedDates: nextMissed,
                  skippedDates: nextSkipped,
                  activatedDates: nextActivated,
                  consecutiveMisses: nextDates[todayStr] ? 0 : x.consecutiveMisses,
                };
              }),
            }
          : g
      ),
    }));
  };

  const toggleRitualSkippedToday = (groupId: string, itemId: string) => {
    onPlayWoodenFish(0.45);
    onPersistDb((prev) => ({
      ...prev,
      ritualGroups: (prev.ritualGroups || []).map((g) =>
        g.id === groupId
          ? {
              ...g,
              items: g.items.map((x) => {
                if (x.id !== itemId) return x;
                const nextSkipped = { ...(x.skippedDates || {}) };
                const nextDates = { ...(x.completedDates || {}) };
                const nextMissed = x.missedDates ? { ...x.missedDates } : undefined;
                const nextActivated = x.activatedDates ? { ...x.activatedDates } : undefined;
                if (nextSkipped[todayStr]) {
                  delete nextSkipped[todayStr];
                } else {
                  nextSkipped[todayStr] = { at: Date.now() };
                  delete nextDates[todayStr];
                  if (nextMissed && nextMissed[todayStr]) delete nextMissed[todayStr];
                  if (nextActivated && nextActivated[todayStr]) delete nextActivated[todayStr];
                }
                return {
                  ...x,
                  completedDates: nextDates,
                  skippedDates: nextSkipped,
                  missedDates: nextMissed,
                  activatedDates: nextActivated,
                };
              }),
            }
          : g
      ),
    }));
  };

  const toggleRitualActivatedToday = (groupId: string, itemId: string) => {
    onPlayWoodenFish(0.5);
    onPersistDb((prev) => ({
      ...prev,
      ritualGroups: (prev.ritualGroups || []).map((g) =>
        g.id === groupId
          ? {
              ...g,
              items: g.items.map((x) => {
                if (x.id !== itemId) return x;
                const nextActivated = { ...(x.activatedDates || {}) };
                const nextSkipped = x.skippedDates ? { ...x.skippedDates } : undefined;
                if (nextActivated[todayStr]) {
                  delete nextActivated[todayStr];
                } else {
                  nextActivated[todayStr] = Date.now();
                  if (nextSkipped && nextSkipped[todayStr]) delete nextSkipped[todayStr];
                }
                return {
                  ...x,
                  activatedDates: nextActivated,
                  skippedDates: nextSkipped,
                };
              }),
            }
          : g
      ),
    }));
  };

  const remainingRoutineSteps = useMemo<RoutineRunnerStep[]>(() => {
    const out: RoutineRunnerStep[] = [];
    for (const grp of db.ritualGroups || []) {
      for (const it of grp.items || []) {
        if (!isRitualApplicableForDate(it, todayStr)) continue;
        if (it.completedDates?.[todayStr]) continue;
        const st = neglectSummary.byItemId[it.id];
        out.push({
          groupId: grp.id,
          groupTitle: grp.title,
          item: it,
          estimatedMins: inferRitualEstimatedMins(it),
          warningText:
            st && (st.level === 'WILL_VIOLATE_TODAY' || st.level === 'WARNING')
              ? st.warningBannerText || undefined
              : undefined,
        });
      }
    }
    return out;
  }, [db.ritualGroups, todayStr, neglectSummary]);

  const urgentRescueSteps = useMemo<RoutineRunnerStep[]>(() => {
    const urgentIds = new Set(
      [...neglectSummary.willViolateTodayItems, ...neglectSummary.warningItems].map(
        (x) => x.itemId
      )
    );
    return remainingRoutineSteps.filter((s) => urgentIds.has(s.item.id));
  }, [remainingRoutineSteps, neglectSummary]);

  const chronicOrWarnItems = useMemo(() => {
    const seen = new Set<string>();
    const list = [
      ...neglectSummary.willViolateTodayItems,
      ...neglectSummary.warningItems,
      ...neglectSummary.chronicWeakItems,
    ];
    return list.filter((it) => {
      if (seen.has(it.itemId)) return false;
      seen.add(it.itemId);
      return true;
    });
  }, [neglectSummary]);

  const toggleDayInList = (current: number[] | undefined, day: number): number[] => {
    const base = !current || current.length === 0 ? [1, 2, 3, 4, 5, 6, 0] : [...current];
    const next = base.includes(day) ? base.filter((d) => d !== day) : [...base, day];
    // Nếu chọn đủ 7 ngày hoặc rỗng hoàn toàn thì chuẩn hóa về [] (= hằng ngày)
    if (next.length === 7 || next.length === 0) return [];
    return next;
  };

  return (
    <section className="module-block">
      <div className="zen-card module-column-card">
        <div className="section-header-row">
          <div style={{ flex: '1 1 380px', minWidth: 0 }}>
            <span className="zen-tag-red">NGHI THỨC KỶ LUẬT HẰNG NGÀY & THEO THỨ (RITUAL CHECKLIST)</span>
            <h2 className="section-title" style={{ marginTop: 6 }}>
              🔥 Bảng Nghi Thức Cố Định Hằng Ngày ({ritualStatsToday.completedItems}/
              {ritualStatsToday.totalItems} bước áp dụng hôm nay)
            </h2>
            <TabPurposeBanner
              purpose="Bảng checklist các thói quen cố định hằng ngày (hoặc theo ngày thường T2–T6 / cuối tuần T7–CN) để giữ nhịp kỷ luật và đạt chuẩn Luật Núi."
              steps={[
                'Tạo nhóm thói quen (Sáng / Chiều / Tối)',
                'Tick hoàn thành mỗi ngày (đạt ngưỡng Luật)',
                'Kéo thả sắp xếp thứ tự ưu tiên',
              ]}
            />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <div className="ritual-overall-badge">
              <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <strong>{ritualStatsToday.pct}% hôm nay</strong>
                  <span
                    style={{
                      fontSize: 11,
                      padding: '2px 7px',
                      borderRadius: 3,
                      background:
                        lawEvalToday.needMoreCount === 0
                          ? 'rgba(76, 175, 80, 0.22)'
                          : 'rgba(240, 200, 120, 0.16)',
                      color: lawEvalToday.needMoreCount === 0 ? '#a5d6a7' : '#f0c878',
                      border:
                        lawEvalToday.needMoreCount === 0
                          ? '1px solid rgba(76, 175, 80, 0.5)'
                          : '1px solid rgba(240, 200, 120, 0.45)',
                    }}
                  >
                    {lawEvalToday.totalCount === 0
                      ? 'Chưa có bước nào'
                      : lawEvalToday.needMoreCount === 0
                      ? `✓ Đạt chuẩn Luật (≥${lawEvalToday.thresholdPct}%)`
                      : `Cần +${lawEvalToday.needMoreCount} bước để đạt ${lawEvalToday.thresholdPct}%`}
                  </span>
                </div>
                <div className="zen-progress-track" style={{ width: '100%', minWidth: 180 }}>
                  <div className="zen-progress-fill" style={{ width: `${ritualStatsToday.pct}%` }} />
                </div>
              </div>
            </div>

            {onLaunchRoutineRunner && remainingRoutineSteps.length > 0 && (
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                style={{ borderColor: '#f0c878', color: '#f0c878' }}
                onClick={() => {
                  onPlayWoodenFish(0.7);
                  onLaunchRoutineRunner(remainingRoutineSteps);
                }}
                title="Mở chế độ Playlist tuần tự chạy từng bước nghi thức bằng phím Space"
              >
                <Play size={15} />
                <span>▶ Chạy Chuỗi ({remainingRoutineSteps.length} bước)</span>
              </button>
            )}

            <button
              type="button"
              className="zen-btn zen-btn-seal"
              onClick={() => setAddingNewGroup((v) => !v)}
            >
              <Plus size={16} />
              <span>Thêm Nhóm Mới</span>
            </button>
          </div>
        </div>

        {/* Clean Modal to Create a New Ritual Group */}
        <ZenModal
          isOpen={addingNewGroup}
          onClose={() => setAddingNewGroup(false)}
          size="sm"
          icon="🔥"
          kicker="NHÓM NGHI THỨC MỚI"
          title="Tạo Nhóm Nghi Thức Thời Điểm Mới"
          subtitle="Gom các thói quen cố định theo từng mốc trong ngày (Sáng dậy, Tan làm, Trước khi ngủ...)."
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div>
              <label className="zen-label">Tên nhóm Nghi Thức *</label>
              <AutoGrowTextarea
                minRows={1}
                maxRows={3}
                style={{ width: '100%' }}
                placeholder="VD: 🌙 4. Trước khi đi ngủ..."
                value={newGroupTitle}
                onChange={(e) => setNewGroupTitle(e.target.value)}
                autoFocus
              />
            </div>
            <div>
              <label className="zen-label">Mô tả ngắn (tùy chọn)</label>
              <AutoGrowTextarea
                minRows={2}
                maxRows={4}
                style={{ width: '100%' }}
                placeholder="VD: Đọc sách giấy, cất điện thoại, chuẩn bị đồ ngày mai..."
                value={newGroupSubtitle}
                onChange={(e) => setNewGroupSubtitle(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={() => setAddingNewGroup(false)}
              >
                Hủy
              </button>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                disabled={!newGroupTitle.trim()}
                onClick={() => {
                  if (!newGroupTitle.trim()) return;
                  onPersistDb((prev) => ({
                    ...prev,
                    ritualGroups: [
                      ...(prev.ritualGroups || []),
                      {
                        id: `rg-${Date.now()}`,
                        title: newGroupTitle.trim(),
                        subtitle:
                          newGroupSubtitle.trim() ||
                          'Nhóm nghi thức thói quen rèn luyện bản thân mỗi ngày.',
                        items: [],
                        createdAt: Date.now(),
                      },
                    ],
                  }));
                  setNewGroupTitle('');
                  setNewGroupSubtitle('');
                  setAddingNewGroup(false);
                }}
              >
                <Check size={15} /> Lưu Nhóm Mới
              </button>
            </div>
          </div>
        </ZenModal>

        {/* RITUAL NEGLECT RADAR — CHỐNG BỎ SÓT LẶP LẠI TỪNG CHECKBOX */}
        <div
          className={`ritual-neglect-radar ${
            neglectSummary.willViolateTodayItems.length > 0
              ? 'is-critical'
              : chronicOrWarnItems.length > 0
              ? 'is-warning'
              : 'is-calm'
          }`}
        >
          <div className="ritual-neglect-radar-head">
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {neglectSummary.willViolateTodayItems.length > 0 ? (
                <ShieldAlert size={20} color="#ff8a80" />
              ) : chronicOrWarnItems.length > 0 ? (
                <AlertTriangle size={19} color="#f0c878" />
              ) : (
                <ShieldCheck size={19} color="#7DBFA8" />
              )}
              <div>
                <strong style={{ fontSize: 14.5, color: '#F6F4EE' }}>
                  {neglectSummary.willViolateTodayItems.length > 0
                    ? `🚨 BÁO ĐỘNG ĐỎ: ${neglectSummary.willViolateTodayItems.length} bước Nghi Thức sắp chạm mốc VI PHẠM hôm nay!`
                    : chronicOrWarnItems.length > 0
                    ? `⚠️ Radar Chống Bỏ Sót: Phát hiện ${chronicOrWarnItems.length} bước đang bị bỏ sót / yếu kỷ luật`
                    : '🛡️ Radar Chống Bỏ Sót Từng Checkbox: An Toàn (0 bước sắp vi phạm)'}
                </strong>
                <div style={{ fontSize: 12, color: '#B8B4A9', marginTop: 2 }}>
                  Mỗi khi chốt ngày, hệ thống lưu lại các checkbox chưa làm. Bỏ sót liên tiếp{' '}
                  <strong style={{ color: '#f0c878' }}>
                    {neglectSummary.defaultThreshold} lần
                  </strong>{' '}
                  sẽ tính <strong>Vi Phạm Luật 2B</strong> (nhắc đỏ ở lần thứ{' '}
                  {Math.max(1, neglectSummary.defaultThreshold - 1)}).
                  {neglectSummary.rescuedTodayItems.length > 0 && (
                    <span style={{ color: '#81c784', marginLeft: 8 }}>
                      ✓ Đã giải cứu {neglectSummary.rescuedTodayItems.length} bước hôm nay!
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <label
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  fontSize: 12,
                  color: '#cfc9bc',
                }}
                title="Chỉnh nhanh mốc số lần bỏ liên tiếp 1 checkbox để tính vi phạm"
              >
                <span>Mốc vi phạm:</span>
                <select
                  className="zen-input"
                  style={{ padding: '4px 8px', fontSize: 12 }}
                  value={neglectSummary.defaultThreshold}
                  onChange={(e) => {
                    const nextLimit = Math.max(2, Math.min(14, Number(e.target.value) || 3));
                    onPlayWoodenFish(0.5);
                    onPersistDb((prev) => ({
                      ...prev,
                      session: {
                        ...prev.session,
                        lawConfig: {
                          ...getLawConfig(prev),
                          ritualNeglectLawEnabled: true,
                          ritualMaxConsecutiveMisses: nextLimit,
                        },
                      },
                    }));
                  }}
                >
                  <option value={2}>2 lần (Khắt khe • bỏ 1 lần nhắc ngay)</option>
                  <option value={3}>3 lần (Khuyên dùng • bỏ 2 lần nhắc đỏ)</option>
                  <option value={4}>4 lần (Linh hoạt • bỏ 3 lần nhắc đỏ)</option>
                  <option value={5}>5 lần (Khoan dung • bỏ 4 lần nhắc đỏ)</option>
                </select>
              </label>

              {onLaunchRoutineRunner && urgentRescueSteps.length > 0 && (
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{
                    padding: '6px 12px',
                    fontSize: 12,
                    background:
                      neglectSummary.willViolateTodayItems.length > 0 ? '#b71c1c' : undefined,
                    borderColor:
                      neglectSummary.willViolateTodayItems.length > 0 ? '#ff8a80' : undefined,
                  }}
                  onClick={() => {
                    onPlayWoodenFish(0.75);
                    onLaunchRoutineRunner(urgentRescueSteps);
                  }}
                >
                  <Play size={13} />
                  <span>⚡ Chạy Chuỗi Cứu Nguy ({urgentRescueSteps.length} bước)</span>
                </button>
              )}

              {chronicOrWarnItems.length > 0 && (
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ padding: '5px 10px', fontSize: 12 }}
                  onClick={() => setShowChronicDoctor((v) => !v)}
                >
                  {showChronicDoctor ? 'Thu gọn phân tích' : `Xem chi tiết (${chronicOrWarnItems.length})`}
                </button>
              )}
            </div>
          </div>

          {/* Emergency Last-Chance List (Always visible when any item is WILL_VIOLATE_TODAY) */}
          {neglectSummary.willViolateTodayItems.length > 0 && (
            <div className="ritual-neglect-urgent-list">
              {neglectSummary.willViolateTodayItems.map((st) => (
                <div key={st.itemId} className="ritual-neglect-urgent-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 700, fontSize: 13.5, color: '#ffebee' }}>
                      {st.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#ffab91', marginTop: 2 }}>
                      {st.warningBannerText}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className="zen-btn zen-btn-seal"
                      style={{ padding: '5px 11px', fontSize: 12 }}
                      onClick={() => toggleRitualItemToday(st.groupId, st.itemId)}
                    >
                      <Check size={13} /> Hoàn Thành Cứu Chuỗi Ngay
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Habit Doctor — Top Frequently Missed / Chronic Weak Rituals */}
          {showChronicDoctor && chronicOrWarnItems.length > 0 && (
            <div className="ritual-habit-doctor-list">
              <div style={{ fontSize: 12, fontWeight: 700, color: '#f0c878', marginBottom: 6 }}>
                🩺 Bảng Chẩn Đoán Thói Quen Hay Bị Bỏ Sót (14 ngày gần nhất):
              </div>
              {chronicOrWarnItems.slice(0, 8).map((st) => (
                <div key={st.itemId} className="ritual-habit-doctor-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <strong style={{ fontSize: 13, color: '#F6F4EE' }}>{st.title}</strong>
                      <span className="time-window-pill" style={{ fontSize: 10.5 }}>
                        {st.groupTitle.replace(/^[^\p{L}\p{N}]+/u, '').trim()}
                      </span>
                      {st.completionRate14d !== null && (
                        <span
                          className="time-window-pill"
                          style={{
                            fontSize: 10.5,
                            borderColor: st.completionRate14d < 50 ? '#ff8a80' : '#f0c878',
                            color: st.completionRate14d < 50 ? '#ffab91' : '#ffe29a',
                          }}
                        >
                          14 ngày: {st.completedInLast14d}/{st.scheduledInLast14d} ({st.completionRate14d}%)
                        </span>
                      )}
                      {st.pastNeglectViolations > 0 && (
                        <span
                          className="time-window-pill"
                          style={{ fontSize: 10.5, borderColor: '#ef5350', color: '#ff8a80' }}
                        >
                          Đã vi phạm {st.pastNeglectViolations} lần
                        </span>
                      )}
                    </div>
                    {st.coachingHint && (
                      <div style={{ fontSize: 12, color: '#b8b4a9', marginTop: 3 }}>
                        💡 {st.coachingHint}
                      </div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0, flexWrap: 'wrap' }}>
                    {!st.completedToday && st.scheduledToday && (
                      <button
                        type="button"
                        className="pomo-preset-btn"
                        style={{ borderColor: '#7DBFA8', color: '#A8D8C6' }}
                        onClick={() => toggleRitualItemToday(st.groupId, st.itemId)}
                      >
                        ✓ Tick hôm nay
                      </button>
                    )}
                    <button
                      type="button"
                      className="pomo-preset-btn"
                      onClick={() => setScheduleEditorKey(`${st.groupId}:${st.itemId}`)}
                      title="Đổi lịch lặp theo Thứ hoặc chỉnh mốc vi phạm riêng cho bước này"
                    >
                      📅 Đổi lịch / Mốc
                    </button>
                    <button
                      type="button"
                      className="pomo-preset-btn"
                      onClick={() =>
                        setEditingCheckItem({
                          groupId: st.groupId,
                          itemId: st.itemId,
                          text: st.title,
                        })
                      }
                      title="Thu nhỏ mục tiêu bước này để dễ làm hơn"
                    >
                      ✂️ Thu nhỏ bước
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Ritual Groups Grid */}
        <div className="ritual-groups-grid">
          {(db.ritualGroups || []).map((group) => {
            const isEditingGroup = editingGroupId === group.id;
            const scheduledItems = group.items.filter((it) =>
              isRitualApplicableForDate(it, todayStr)
            );
            const skippedTodayCount = group.items.filter((it) =>
              isRitualSkippedForDate(it, todayStr)
            ).length;
            const idleConditionalCount = group.items.filter(
              (it) =>
                Boolean(it.isConditional) &&
                isRitualScheduledForDate(it, todayStr) &&
                !isRitualApplicableForDate(it, todayStr) &&
                !isRitualSkippedForDate(it, todayStr)
            ).length;
            const groupDone = scheduledItems.filter((it) => it.completedDates?.[todayStr]).length;
            const groupPct =
              scheduledItems.length > 0 ? Math.round((groupDone / scheduledItems.length) * 100) : 100;
            const groupAllCompleted = scheduledItems.length > 0 && groupPct === 100;
            const draftDays = newItemScheduleByGroup[group.id] || [];
            const draftIsConditional = Boolean(newItemConditionalByGroup[group.id]);

            return (
              <div
                key={group.id}
                className={`ritual-group-card ${groupAllCompleted ? 'group-all-completed' : ''}`}
              >
                <div className="ritual-group-header">
                  {isEditingGroup ? (
                    <div
                      style={{
                        display: 'flex',
                        gap: 8,
                        flex: 1,
                        flexWrap: 'wrap',
                        alignItems: 'center',
                      }}
                    >
                      <AutoGrowTextarea
                        minRows={1}
                        maxRows={4}
                        value={groupTitleDraft}
                        onChange={(e) => setGroupTitleDraft(e.target.value)}
                        style={{ minWidth: 240 }}
                      />
                      <AutoGrowTextarea
                        minRows={1}
                        maxRows={4}
                        value={groupSubtitleDraft}
                        onChange={(e) => setGroupSubtitleDraft(e.target.value)}
                        style={{ flex: 1, minWidth: 260 }}
                      />
                      <button
                        type="button"
                        className="zen-btn zen-btn-seal"
                        onClick={() => {
                          if (!groupTitleDraft.trim()) return;
                          onPersistDb((prev) => ({
                            ...prev,
                            ritualGroups: (prev.ritualGroups || []).map((g) =>
                              g.id === group.id
                                ? {
                                    ...g,
                                    title: groupTitleDraft.trim(),
                                    subtitle: groupSubtitleDraft.trim(),
                                  }
                                : g
                            ),
                          }));
                          setEditingGroupId(null);
                        }}
                      >
                        <Check size={14} /> Lưu
                      </button>
                      <button
                        type="button"
                        className="zen-btn zen-btn-ghost"
                        onClick={() => setEditingGroupId(null)}
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <div className="ritual-group-header-stack">
                      <div className="ritual-group-header-top">
                        <h3 className="ritual-group-title">{group.title}</h3>
                        <div className="ritual-group-edit-icons">
                          <button
                            type="button"
                            className="ritual-mini-icon-btn"
                            title="Sửa tiêu đề nhóm Nghi Thức"
                            onClick={() => {
                              setEditingGroupId(group.id);
                              setGroupTitleDraft(group.title);
                              setGroupSubtitleDraft(group.subtitle || '');
                            }}
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            type="button"
                            className="ritual-mini-icon-btn"
                            style={{ color: '#ff8a80' }}
                            title="Xóa nhóm Nghi Thức này"
                            onClick={() => onRequestDeleteGroup(group)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      {group.subtitle && (
                        <p className="ritual-group-subtitle">{group.subtitle}</p>
                      )}

                      <div className="ritual-group-header-bar">
                        <div className="ritual-group-pills">
                          <span
                            className={`status-pill-tag ${
                              groupPct === 100 && scheduledItems.length > 0 ? 'done' : 'pending'
                            }`}
                          >
                            {groupDone}/{scheduledItems.length} cần check hôm nay
                          </span>
                          {skippedTodayCount > 0 && (
                            <span className="ritual-na-count-pill">
                              — {skippedTodayCount} KPS
                            </span>
                          )}
                          {idleConditionalCount > 0 && (
                            <span className="ritual-cond-count-pill">
                              ⚡ {idleConditionalCount} tùy tình huống
                            </span>
                          )}
                        </div>

                        <div className="ritual-group-quick-actions">
                          {onLaunchRoutineRunner &&
                            scheduledItems.some((x) => !x.completedDates?.[todayStr]) && (
                              <button
                                type="button"
                                className="zen-btn zen-btn-outline"
                                style={{
                                  padding: '4px 10px',
                                  fontSize: 11.5,
                                  borderColor: 'rgba(240, 200, 120, 0.55)',
                                  color: '#f3d48c',
                                }}
                                title="Chạy chuỗi các bước chưa làm trong nhóm này"
                                onClick={() => {
                                  onPlayWoodenFish(0.6);
                                  const steps = scheduledItems
                                    .filter((x) => !x.completedDates?.[todayStr])
                                    .map((it) => {
                                      const st = neglectSummary.byItemId[it.id];
                                      return {
                                        groupId: group.id,
                                        groupTitle: group.title,
                                        item: it,
                                        estimatedMins: inferRitualEstimatedMins(it),
                                        warningText:
                                          st &&
                                          (st.level === 'WILL_VIOLATE_TODAY' ||
                                            st.level === 'WARNING')
                                            ? st.warningBannerText || undefined
                                            : undefined,
                                      };
                                    });
                                  if (steps.length > 0) onLaunchRoutineRunner(steps);
                                }}
                              >
                                <Play size={12} /> Chạy chuỗi
                              </button>
                            )}
                          {scheduledItems.length > 0 && groupDone < scheduledItems.length && (
                            <button
                              type="button"
                              className="zen-btn zen-btn-outline"
                              style={{ padding: '4px 10px', fontSize: 11.5 }}
                              title="Đánh dấu hoàn thành toàn bộ các bước hôm nay trong nhóm này"
                              onClick={() => {
                                onPlayWoodenFish(0.8);
                                const ts = Date.now();
                                onPersistDb((prev) => ({
                                  ...prev,
                                  ritualGroups: (prev.ritualGroups || []).map((g) =>
                                    g.id === group.id
                                      ? {
                                          ...g,
                                          items: g.items.map((x) => {
                                            if (!isRitualApplicableForDate(x, todayStr)) return x;
                                            const nextMissed = x.missedDates
                                              ? { ...x.missedDates }
                                              : undefined;
                                            if (nextMissed && nextMissed[todayStr]) {
                                              delete nextMissed[todayStr];
                                            }
                                            return {
                                              ...x,
                                              completedDates: {
                                                ...(x.completedDates || {}),
                                                [todayStr]: x.completedDates?.[todayStr] || ts,
                                              },
                                              missedDates: nextMissed,
                                              consecutiveMisses: 0,
                                            };
                                          }),
                                        }
                                      : g
                                  ),
                                }));
                              }}
                            >
                              <CheckCheck size={13} /> Tích xong nhóm
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <div className="ritual-group-progress-row">
                  <div className="zen-progress-track">
                    <div className="zen-progress-fill" style={{ width: `${groupPct}%` }} />
                  </div>
                  <span className="ritual-group-pct-text">{groupPct}%</span>
                </div>

                {/* Checklist Items inside this Group (Draggable + Scheduled) */}
                <div className="ritual-check-items-list">
                  {group.items.map((item: RitualCheckItem, itemIdx: number) => {
                    const checked = Boolean(item.completedDates?.[todayStr]);
                    const scheduledToday = isRitualScheduledForDate(item, todayStr);
                    const skippedToday = isRitualSkippedForDate(item, todayStr);
                    const isConditional = Boolean(item.isConditional);
                    const activatedToday = Boolean(item.activatedDates?.[todayStr]);
                    const applicableToday = isRitualApplicableForDate(item, todayStr);
                    const isConditionalIdle =
                      isConditional && scheduledToday && !checked && !activatedToday && !skippedToday;
                    const scheduleLabel = formatRitualScheduleLabel(item.daysOfWeek);
                    const itemEditorId = `${group.id}:${item.id}`;
                    const isEditingSchedule = scheduleEditorKey === itemEditorId;
                    const isEditingThis =
                      editingCheckItem?.groupId === group.id &&
                      editingCheckItem?.itemId === item.id;
                    const isDraggingThis =
                      draggingRitualItem?.groupId === group.id &&
                      draggingRitualItem?.itemId === item.id;
                    const isDragTarget =
                      dragOverTargetIndex?.groupId === group.id &&
                      dragOverTargetIndex?.itemIndex === itemIdx &&
                      draggingRitualItem?.itemId !== item.id;
                    const neglectStatus = neglectSummary.byItemId[item.id];
                    const rowAlertClass = skippedToday
                      ? 'is-skipped-na'
                      : isConditionalIdle
                      ? 'is-conditional-idle'
                      : neglectStatus?.level === 'WILL_VIOLATE_TODAY'
                      ? 'is-will-violate'
                      : neglectStatus?.level === 'RESCUED_TODAY'
                      ? 'is-rescued-today'
                      : neglectStatus?.level === 'WARNING'
                      ? 'is-miss-warning'
                      : neglectStatus?.level === 'CHRONIC_WEAK'
                      ? 'is-chronic-weak'
                      : '';
                    const hasRecordedHistoryDots = Boolean(
                      neglectStatus?.recent7Days.some(
                        (d) => d.state === 'DONE' || d.state === 'MISSED' || d.state === 'NA'
                      )
                    );

                    return (
                      <div key={item.id}>
                        <div
                          className={`ritual-check-row ${
                            checked ? 'checked' : !applicableToday ? 'off-schedule' : ''
                          } ${rowAlertClass} ${isDraggingThis ? 'is-dragging' : ''} ${
                            isDragTarget ? 'is-drag-over' : ''
                          }`}
                          draggable={!isEditingThis}
                          onDragStart={(e) => onDragStartItem(group.id, item.id, itemIdx, e)}
                          onDragOver={(e) => onDragOverItem(group.id, itemIdx, e)}
                          onDrop={(e) => onDropItem(group.id, itemIdx, e)}
                          onDragEnd={onDragEndItem}
                        >
                          {isEditingThis ? (
                            <div
                              style={{ display: 'flex', gap: 8, width: '100%', alignItems: 'center' }}
                            >
                              <span
                                className="ritual-drag-handle"
                                title="Kéo thả để thay đổi thứ tự bước Nghi Thức"
                              >
                                <GripVertical size={15} />
                              </span>
                              <AutoGrowTextarea
                                minRows={1}
                                maxRows={4}
                                style={{ flex: 1, padding: '6px 10px' }}
                                value={editingCheckItem.text}
                                onChange={(e) =>
                                  setEditingCheckItem({
                                    ...editingCheckItem,
                                    text: e.target.value,
                                  })
                                }
                                autoFocus
                              />
                              <button
                                type="button"
                                className="zen-btn zen-btn-seal"
                                style={{ padding: '6px 10px', fontSize: 12 }}
                                onClick={() => {
                                  if (!editingCheckItem.text.trim()) return;
                                  onPersistDb((prev) => ({
                                    ...prev,
                                    ritualGroups: (prev.ritualGroups || []).map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            items: g.items.map((x) =>
                                              x.id === item.id
                                                ? { ...x, title: editingCheckItem.text.trim() }
                                                : x
                                            ),
                                          }
                                        : g
                                    ),
                                  }));
                                  setEditingCheckItem(null);
                                }}
                              >
                                <Check size={13} /> Lưu
                              </button>
                              <button
                                type="button"
                                className="zen-btn zen-btn-ghost"
                                style={{ padding: '6px 8px', fontSize: 12 }}
                                onClick={() => setEditingCheckItem(null)}
                              >
                                Hủy
                              </button>
                            </div>
                          ) : (
                            <>
                              {/* TIER 1: Full-width Checkbox + Readable Title + Subtle Edit Controls */}
                              <div className="ritual-row-top">
                                <span
                                  className="ritual-drag-handle"
                                  title="Kéo thả để thay đổi thứ tự bước Nghi Thức"
                                >
                                  <GripVertical size={15} />
                                </span>

                                <button
                                  type="button"
                                  className="ritual-check-label"
                                  onClick={() => toggleRitualItemToday(group.id, item.id)}
                                >
                                  <span
                                    className="ritual-checkbox-icon"
                                    style={{
                                      color: checked
                                        ? '#5BAE93'
                                        : neglectStatus?.level === 'WILL_VIOLATE_TODAY'
                                        ? '#ff8a80'
                                        : '#d8d3c5',
                                    }}
                                  >
                                    {checked ? <CheckSquare size={19} /> : <Square size={19} />}
                                  </span>
                                  <span
                                    className="ritual-check-title"
                                    style={{
                                      textDecoration: checked ? 'line-through' : 'none',
                                      color: checked
                                        ? '#9E9A8E'
                                        : scheduledToday
                                        ? '#F6F4EE'
                                        : '#9E9A8E',
                                    }}
                                  >
                                    {item.title}
                                    {item.isConditional && (
                                      <span
                                        className="ritual-conditional-tag"
                                        title="Nghi thức theo tình huống — chỉ tính vào danh sách cần check khi hôm đó có phát sinh"
                                      >
                                        ⚡ Tình huống
                                      </span>
                                    )}
                                    {item.isCritical && (
                                      <span
                                        className="ritual-critical-tag"
                                        title="Nghi thức cốt lõi (mốc nghiêm khắc 2 lần)"
                                      >
                                        ⭐ Cốt lõi
                                      </span>
                                    )}
                                  </span>
                                </button>

                                {checked && item.completedDates?.[todayStr] && (
                                  <span className="ritual-done-time">
                                    ✓{' '}
                                    {new Date(item.completedDates[todayStr]).toLocaleTimeString(
                                      'vi-VN',
                                      { hour: '2-digit', minute: '2-digit' }
                                    )}
                                  </span>
                                )}

                                <div className="ritual-item-actions">
                                  <button
                                    type="button"
                                    className="ritual-mini-icon-btn"
                                    title="Di chuyển lên"
                                    disabled={itemIdx === 0}
                                    onClick={() => onMoveItem(group.id, itemIdx, 'UP')}
                                  >
                                    <ChevronUp size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ritual-mini-icon-btn"
                                    title="Di chuyển xuống"
                                    disabled={itemIdx === group.items.length - 1}
                                    onClick={() => onMoveItem(group.id, itemIdx, 'DOWN')}
                                  >
                                    <ChevronDown size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ritual-mini-icon-btn"
                                    title="Sửa tên bước Nghi Thức"
                                    onClick={() =>
                                      setEditingCheckItem({
                                        groupId: group.id,
                                        itemId: item.id,
                                        text: item.title,
                                      })
                                    }
                                  >
                                    <Edit3 size={13} />
                                  </button>
                                  <button
                                    type="button"
                                    className="ritual-mini-icon-btn"
                                    style={{ color: '#ff8a80' }}
                                    title="Xóa bước này"
                                    onClick={() => {
                                      onPersistDb((prev) => ({
                                        ...prev,
                                        ritualGroups: (prev.ritualGroups || []).map((g) =>
                                          g.id === group.id
                                            ? {
                                                ...g,
                                                items: g.items.filter((x) => x.id !== item.id),
                                              }
                                            : g
                                        ),
                                      }));
                                    }}
                                  >
                                    <Trash2 size={13} />
                                  </button>
                                </div>
                              </div>

                              {/* TIER 2: Full-width Slim Alert / Status Line (NEVER crushed into skinny column) */}
                              {(skippedToday ||
                                isConditionalIdle ||
                                (!skippedToday &&
                                  !isConditionalIdle &&
                                  (neglectStatus?.warningBannerText ||
                                    (neglectStatus?.level === 'HEALTHY' &&
                                      neglectStatus.currentDoneStreak >= 3)))) && (
                                <div className="ritual-row-alert-wrap">
                                  {skippedToday && (
                                    <span className="ritual-neglect-alert-line level-skipped_na">
                                      — Không phát sinh hôm nay (Đã loại khỏi danh sách cần check &amp; miễn phạt Luật 2)
                                    </span>
                                  )}

                                  {isConditionalIdle && (
                                    <span className="ritual-neglect-alert-line level-conditional_idle">
                                      ⚡ Chưa phát sinh hôm nay — không tính vào mẫu số (bấm "+ Có phát sinh" hoặc tích xong nếu có làm)
                                    </span>
                                  )}

                                  {!skippedToday &&
                                    !isConditionalIdle &&
                                    neglectStatus?.warningBannerText && (
                                      <span
                                        className={`ritual-neglect-alert-line level-${neglectStatus.level.toLowerCase()}`}
                                      >
                                        {neglectStatus.warningBannerText}
                                      </span>
                                    )}

                                  {!skippedToday &&
                                    !isConditionalIdle &&
                                    !neglectStatus?.warningBannerText &&
                                    neglectStatus?.level === 'HEALTHY' &&
                                    neglectStatus.currentDoneStreak >= 3 && (
                                      <span className="ritual-neglect-alert-line level-healthy">
                                        <Flame size={11} style={{ flexShrink: 0 }} />
                                        Chuỗi đều đặn {neglectStatus.currentDoneStreak} ngày liên tiếp
                                      </span>
                                    )}
                                </div>
                              )}

                              {/* TIER 3: Clean Compact Metadata & Contextual Action Strip */}
                              <div className="ritual-row-meta">
                                <div className="ritual-row-meta-left">
                                  {hasRecordedHistoryDots && neglectStatus && (
                                    <div
                                      className="ritual-7d-dots"
                                      title={`Lịch sử 7 ngày gần nhất${
                                        neglectStatus.completionRate14d !== null
                                          ? ` • 14 ngày: ${neglectStatus.completedInLast14d}/${neglectStatus.scheduledInLast14d} (${neglectStatus.completionRate14d}%)`
                                          : ''
                                      }${
                                        neglectStatus.skippedInLast14d > 0
                                          ? ` • KPS: ${neglectStatus.skippedInLast14d} ngày`
                                          : ''
                                      }`}
                                    >
                                      {neglectStatus.recent7Days.map((dot) => {
                                        const stateLabel =
                                          dot.state === 'DONE'
                                            ? 'Đã hoàn thành'
                                            : dot.state === 'MISSED'
                                            ? 'Bỏ sót khi chốt ngày'
                                            : dot.state === 'NA'
                                            ? 'Không phát sinh (Miễn tính)'
                                            : dot.state === 'PENDING_TODAY'
                                            ? 'Hôm nay (chưa tích)'
                                            : 'Nghỉ / Không phát sinh';
                                        return (
                                          <span
                                            key={dot.date}
                                            className={`ritual-dot dot-${dot.state.toLowerCase()}`}
                                            title={`${dot.date}: ${stateLabel}`}
                                          />
                                        );
                                      })}
                                    </div>
                                  )}

                                  <button
                                    type="button"
                                    className={`ritual-schedule-badge ${
                                      scheduledToday ? 'on-today' : 'off-today'
                                    }`}
                                    onClick={() =>
                                      setScheduleEditorKey(isEditingSchedule ? null : itemEditorId)
                                    }
                                    title="Bấm để cấu hình lặp lại theo Thứ trong tuần & chế độ Theo tình huống"
                                  >
                                    <Calendar size={11} />
                                    <span>
                                      {scheduleLabel}
                                      {!scheduledToday ? ' • Nghỉ hôm nay' : ''}
                                    </span>
                                  </button>
                                </div>

                                {/* Nút KPS (Không phát sinh hôm nay) hoặc Kích hoạt Nghi thức theo tình huống */}
                                {scheduledToday && !checked && (
                                  isConditional ? (
                                    <button
                                      type="button"
                                      className={`ritual-context-btn ${
                                        activatedToday ? 'is-activated' : 'is-trigger'
                                      }`}
                                      onClick={() => toggleRitualActivatedToday(group.id, item.id)}
                                      title={
                                        activatedToday
                                          ? 'Bấm để bỏ kích hoạt khỏi danh sách cần check hôm nay'
                                          : 'Hôm nay có phát sinh tình huống này (VD: có ăn cơm -> cần rửa bát)? Bấm để đưa vào danh sách cần check hôm nay'
                                      }
                                    >
                                      <Zap size={11} />
                                      <span>
                                        {activatedToday ? 'Đang tính hôm nay (Hủy)' : '+ Có phát sinh'}
                                      </span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      className={`ritual-context-btn ${
                                        skippedToday ? 'is-skipped-active' : 'is-na'
                                      }`}
                                      onClick={() => toggleRitualSkippedToday(group.id, item.id)}
                                      title={
                                        skippedToday
                                          ? 'Bấm để đưa bước này trở lại danh sách cần check hôm nay'
                                          : 'Hôm nay không phát sinh bước này (VD: không ăn -> không có bát rửa)? Bấm để loại khỏi danh sách cần check hôm nay mà không bị tính chưa làm'
                                      }
                                    >
                                      <Ban size={11} />
                                      <span>
                                        {skippedToday ? 'Hoàn tác KPS' : 'Không phát sinh'}
                                      </span>
                                    </button>
                                  )
                                )}
                              </div>
                            </>
                          )}
                        </div>

                        {isEditingSchedule && !isEditingThis && (
                          <div className="ritual-schedule-editor-bar">
                            <span style={{ fontSize: 12, color: '#A8D8C6', fontWeight: 600 }}>
                              Lịch lặp theo Thứ:
                            </span>
                            <button
                              type="button"
                              className={`ritual-day-pill ${
                                !item.daysOfWeek || item.daysOfWeek.length === 0 ? 'active' : ''
                              }`}
                              onClick={() =>
                                onPersistDb((prev) => ({
                                  ...prev,
                                  ritualGroups: (prev.ritualGroups || []).map((g) =>
                                    g.id === group.id
                                      ? {
                                          ...g,
                                          items: g.items.map((x) =>
                                            x.id === item.id ? { ...x, daysOfWeek: [] } : x
                                          ),
                                        }
                                      : g
                                  ),
                                }))
                              }
                            >
                              Hằng ngày
                            </button>
                            <button
                              type="button"
                              className={`ritual-day-pill ${
                                scheduleLabel === 'T2–T6 (Ngày thường)' ? 'active' : ''
                              }`}
                              onClick={() =>
                                onPersistDb((prev) => ({
                                  ...prev,
                                  ritualGroups: (prev.ritualGroups || []).map((g) =>
                                    g.id === group.id
                                      ? {
                                          ...g,
                                          items: g.items.map((x) =>
                                            x.id === item.id
                                              ? { ...x, daysOfWeek: [1, 2, 3, 4, 5] }
                                              : x
                                          ),
                                        }
                                      : g
                                  ),
                                }))
                              }
                            >
                              T2–T6
                            </button>
                            <button
                              type="button"
                              className={`ritual-day-pill ${
                                scheduleLabel === 'T7–CN (Cuối tuần)' ? 'active' : ''
                              }`}
                              onClick={() =>
                                onPersistDb((prev) => ({
                                  ...prev,
                                  ritualGroups: (prev.ritualGroups || []).map((g) =>
                                    g.id === group.id
                                      ? {
                                          ...g,
                                          items: g.items.map((x) =>
                                            x.id === item.id ? { ...x, daysOfWeek: [6, 0] } : x
                                          ),
                                        }
                                      : g
                                  ),
                                }))
                              }
                            >
                              T7–CN
                            </button>
                            <span style={{ opacity: 0.35 }}>|</span>
                            {WEEKDAY_PILLS.map((d) => {
                              const active =
                                !item.daysOfWeek ||
                                item.daysOfWeek.length === 0 ||
                                item.daysOfWeek.includes(d.day);
                              return (
                                <button
                                  key={d.day}
                                  type="button"
                                  className={`ritual-day-pill ${active ? 'active' : ''}`}
                                  title={d.label}
                                  onClick={() => {
                                    const nextDays = toggleDayInList(item.daysOfWeek, d.day);
                                    onPersistDb((prev) => ({
                                      ...prev,
                                      ritualGroups: (prev.ritualGroups || []).map((g) =>
                                        g.id === group.id
                                          ? {
                                              ...g,
                                              items: g.items.map((x) =>
                                                x.id === item.id
                                                  ? { ...x, daysOfWeek: nextDays }
                                                  : x
                                              ),
                                            }
                                          : g
                                      ),
                                    }));
                                  }}
                                >
                                  {d.short}
                                </button>
                              );
                            })}

                            <div className="ritual-item-limit-editor">
                              <span style={{ fontSize: 11.5, color: '#80deea', fontWeight: 600 }}>
                                Kiểu áp dụng:
                              </span>
                              <button
                                type="button"
                                className={`ritual-day-pill ${!item.isConditional ? 'active' : ''}`}
                                onClick={() => {
                                  onPlayWoodenFish(0.45);
                                  onPersistDb((prev) => ({
                                    ...prev,
                                    ritualGroups: (prev.ritualGroups || []).map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            items: g.items.map((x) =>
                                              x.id === item.id ? { ...x, isConditional: false } : x
                                            ),
                                          }
                                        : g
                                    ),
                                  }));
                                }}
                              >
                                Bắt buộc theo lịch
                              </button>
                              <button
                                type="button"
                                className={`ritual-day-pill ${item.isConditional ? 'active' : ''}`}
                                title="Chỉ tính vào danh sách cần check những ngày có phát sinh (VD: rửa bát sau khi ăn, giặt đồ...)"
                                onClick={() => {
                                  onPlayWoodenFish(0.45);
                                  onPersistDb((prev) => ({
                                    ...prev,
                                    ritualGroups: (prev.ritualGroups || []).map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            items: g.items.map((x) =>
                                              x.id === item.id ? { ...x, isConditional: true } : x
                                            ),
                                          }
                                        : g
                                    ),
                                  }));
                                }}
                              >
                                ⚡ Chỉ tính khi phát sinh
                              </button>
                            </div>

                            <div className="ritual-item-limit-editor">
                              <span style={{ fontSize: 11.5, color: '#f0c878', fontWeight: 600 }}>
                                Mốc vi phạm riêng bước này:
                              </span>
                              <select
                                className="zen-input"
                                style={{ padding: '3px 7px', fontSize: 11.5 }}
                                value={
                                  typeof item.maxConsecutiveMissesOverride === 'number'
                                    ? String(item.maxConsecutiveMissesOverride)
                                    : item.isCritical
                                    ? 'CRITICAL'
                                    : 'DEFAULT'
                                }
                                onChange={(e) => {
                                  const raw = e.target.value;
                                  onPlayWoodenFish(0.45);
                                  onPersistDb((prev) => ({
                                    ...prev,
                                    ritualGroups: (prev.ritualGroups || []).map((g) =>
                                      g.id === group.id
                                        ? {
                                            ...g,
                                            items: g.items.map((x) => {
                                              if (x.id !== item.id) return x;
                                              if (raw === 'DEFAULT') {
                                                return {
                                                  ...x,
                                                  isCritical: false,
                                                  maxConsecutiveMissesOverride: undefined,
                                                };
                                              }
                                              if (raw === 'CRITICAL') {
                                                return {
                                                  ...x,
                                                  isCritical: true,
                                                  maxConsecutiveMissesOverride: undefined,
                                                };
                                              }
                                              return {
                                                ...x,
                                                isCritical: false,
                                                maxConsecutiveMissesOverride: Number(raw),
                                              };
                                            }),
                                          }
                                        : g
                                    ),
                                  }));
                                }}
                              >
                                <option value="DEFAULT">
                                  Theo Luật chung ({neglectSummary.defaultThreshold} lần liên tiếp)
                                </option>
                                <option value="CRITICAL">⭐ Cốt lõi / Sống còn (2 lần liên tiếp)</option>
                                <option value="3">3 lần liên tiếp</option>
                                <option value="4">4 lần liên tiếp</option>
                                <option value="5">5 lần liên tiếp</option>
                                <option value="0">Miễn phạt riêng (chỉ theo dõi % tổng)</option>
                              </select>

                              {((item.missedDates && Object.keys(item.missedDates).length > 0) ||
                                (item.consecutiveMisses || 0) > 0) && (
                                <button
                                  type="button"
                                  className="zen-btn zen-btn-ghost"
                                  style={{ padding: '3px 8px', fontSize: 11.5, color: '#A8D8C6' }}
                                  title="Xóa chuỗi bỏ sót đã ghi nhận của bước này (dùng sau khi bạn vừa chỉnh sửa lại mục tiêu bước này)"
                                  onClick={() => {
                                    onPlayWoodenFish(0.5);
                                    onPersistDb((prev) => ({
                                      ...prev,
                                      ritualGroups: (prev.ritualGroups || []).map((g) =>
                                        g.id === group.id
                                          ? {
                                              ...g,
                                              items: g.items.map((x) =>
                                                x.id === item.id
                                                  ? {
                                                      ...x,
                                                      missedDates: {},
                                                      consecutiveMisses: 0,
                                                      lastNeglectViolationDate: undefined,
                                                    }
                                                  : x
                                              ),
                                            }
                                          : g
                                      ),
                                    }));
                                  }}
                                >
                                  <RotateCcw size={11} /> Xóa cảnh báo cũ
                                </button>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Quick Add New Checkbox Item to This Group */}
                <form
                  className="ritual-add-item-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const text = (newCheckItemTextByGroup[group.id] || '').trim();
                    if (!text) return;
                    const chosenDays =
                      draftDays.length > 0 && draftDays.length < 7 ? draftDays : undefined;
                    onPlayWoodenFish(0.5);
                    onPersistDb((prev) => ({
                      ...prev,
                      ritualGroups: (prev.ritualGroups || []).map((g) =>
                        g.id === group.id
                          ? {
                              ...g,
                              items: [
                                ...g.items,
                                {
                                  id: `rcheck-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                  title: text,
                                  completedDates: {},
                                  createdAt: Date.now(),
                                  daysOfWeek: chosenDays,
                                  isConditional: draftIsConditional || undefined,
                                },
                              ],
                            }
                          : g
                      ),
                    }));
                    setNewCheckItemTextByGroup((prev) => ({ ...prev, [group.id]: '' }));
                    setNewItemConditionalByGroup((prev) => ({ ...prev, [group.id]: false }));
                  }}
                >
                  <AutoGrowTextarea
                    minRows={1}
                    maxRows={4}
                    style={{ flex: 1, minWidth: 180, padding: '7px 12px', fontSize: 13 }}
                    placeholder={`+ Thêm bước Nghi Thức mới vào "${group.title}" (Enter để xuống dòng • Ctrl+Enter thêm nhanh)...`}
                    value={newCheckItemTextByGroup[group.id] || ''}
                    onChange={(e) =>
                      setNewCheckItemTextByGroup((prev) => ({
                        ...prev,
                        [group.id]: e.target.value,
                      }))
                    }
                  />
                  <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      className={`ritual-day-pill ${draftDays.length === 0 ? 'active' : ''}`}
                      onClick={() =>
                        setNewItemScheduleByGroup((prev) => ({ ...prev, [group.id]: [] }))
                      }
                    >
                      Hằng ngày
                    </button>
                    <button
                      type="button"
                      className={`ritual-day-pill ${
                        draftDays.join(',') === '1,2,3,4,5' ? 'active' : ''
                      }`}
                      onClick={() =>
                        setNewItemScheduleByGroup((prev) => ({
                          ...prev,
                          [group.id]: [1, 2, 3, 4, 5],
                        }))
                      }
                    >
                      T2–T6
                    </button>
                    <button
                      type="button"
                      className={`ritual-day-pill ${
                        draftDays.join(',') === '6,0' ? 'active' : ''
                      }`}
                      onClick={() =>
                        setNewItemScheduleByGroup((prev) => ({ ...prev, [group.id]: [6, 0] }))
                      }
                    >
                      T7–CN
                    </button>
                    <button
                      type="button"
                      className={`ritual-day-pill ${draftIsConditional ? 'active' : ''}`}
                      title="Chỉ tính vào danh sách cần check khi hôm đó có phát sinh (VD: Rửa bát sau khi ăn)"
                      onClick={() =>
                        setNewItemConditionalByGroup((prev) => ({
                          ...prev,
                          [group.id]: !prev[group.id],
                        }))
                      }
                    >
                      ⚡ Khi phát sinh
                    </button>
                  </div>
                  <button type="submit" className="zen-btn zen-btn-outline" style={{ fontSize: 12.5 }}>
                    <Plus size={14} /> Thêm bước
                  </button>
                </form>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
});
