import React, { useEffect, useMemo, useState } from 'react';
import { Check, Crown, Flame, Home, Play, Sparkles, Sun, Moon, X, Zap } from 'lucide-react';
import {
  DailyStrikeTodoEntity,
  DailyWorkShiftRecord,
  MonkDatabaseSchema,
  SIDE_QUEST_GOAL_ID,
  WorkShiftMode,
} from '../types/models';
import { analyzeShiftChronotype } from '../services/chronotypeEngine';
import { getDayOfWeekFromDateStr } from '../services/aiSchedulePlanner';
import { computeAllRitualNeglectStats, getLawConfig } from '../services/mountainLaws';
import { AutoGrowTextarea } from './AutoGrowTextarea';
import { formatDurationHM } from './DurationHMInput';

interface DailyBriefingModalProps {
  isOpen: boolean;
  db: MonkDatabaseSchema;
  todayStr: string;
  nowTick: number;
  activeShiftMode: WorkShiftMode;
  dayShiftStartTime: string;
  nightShiftStartTime: string;
  onConfirmWorkShift: (record: DailyWorkShiftRecord) => void;
  onPopulateTodayFromSchedule: () => void;
  onSetMitStrike: (strikeId: string) => void;
  onQuickCreateMitStrike: (goalId: string, title: string, requiredMins: number) => string | null;
  onCompleteBriefing: (params: {
    mitStrikeId?: string;
    mitTitle?: string;
    moodEnergy: 1 | 2 | 3 | 4 | 5;
    startFocusAfter?: boolean;
  }) => void;
  onSkipToday: () => void;
}

export const DailyBriefingModal: React.FC<DailyBriefingModalProps> = ({
  isOpen,
  db,
  todayStr,
  nowTick,
  activeShiftMode,
  dayShiftStartTime,
  nightShiftStartTime,
  onConfirmWorkShift,
  onPopulateTodayFromSchedule,
  onSetMitStrike,
  onQuickCreateMitStrike,
  onCompleteBriefing,
  onSkipToday,
}) => {
  const [moodEnergy, setMoodEnergy] = useState<1 | 2 | 3 | 4 | 5>(4);
  const [selectedMitId, setSelectedMitId] = useState<string>('');
  const [quickMitTitle, setQuickMitTitle] = useState('');
  const [quickMitGoalId, setQuickMitGoalId] = useState<string>('');

  const activeGoals = useMemo(
    () => db.peakGoals.filter((g) => !g.isCompleted),
    [db.peakGoals]
  );

  const todayStrikes = useMemo(
    () =>
      db.dailyStrikes.filter(
        (s) => s.date === todayStr && s.goalId !== SIDE_QUEST_GOAL_ID
      ),
    [db.dailyStrikes, todayStr]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (!quickMitGoalId && activeGoals[0]) {
      setQuickMitGoalId(activeGoals[0].id);
    }
    const existingMit = todayStrikes.find((s) => s.isMitToday) || todayStrikes[0];
    if (existingMit) {
      setSelectedMitId(existingMit.id);
    }
  }, [isOpen, activeGoals, todayStrikes, quickMitGoalId]);

  const chronotype = useMemo(() => analyzeShiftChronotype(db, todayStr), [db, todayStr]);
  const bioProfile = activeShiftMode === 'NIGHT' ? chronotype.night : chronotype.day;

  const existingWorkRec = db.dailyWorkShiftLogs?.[todayStr];
  const workStartTime = activeShiftMode === 'NIGHT' ? nightShiftStartTime : dayShiftStartTime;
  const nowArrivalInfo = useMemo(() => {
    const nowD = new Date(nowTick);
    const nowHHMM = `${String(nowD.getHours()).padStart(2, '0')}:${String(
      nowD.getMinutes()
    ).padStart(2, '0')}`;
    const [sy, sm, sd] = todayStr.split('-').map(Number);
    const [wh, wm] = workStartTime.split(':').map(Number);
    const startMs = new Date(sy, (sm || 1) - 1, sd || 1, wh || 0, wm || 0, 0, 0).getTime();
    const diffMins = Math.round((nowTick - startMs) / 60000);
    return {
      nowHHMM,
      startMs,
      diffMins,
      isPlausible: diffMins >= 15 && diffMins <= 16 * 60,
    };
  }, [nowTick, todayStr, workStartTime]);

  const todayClimbSlotsCount = useMemo(() => {
    const dow = getDayOfWeekFromDateStr(todayStr);
    const day = db.climbingSchedulePlan?.days?.find((d) => d.dayOfWeek === dow);
    return (day?.slots || []).filter((s) => s.kind === 'CLIMB' && s.goalId).length;
  }, [db.climbingSchedulePlan, todayStr]);

  const atRiskRitualsToday = useMemo(() => {
    const summary = computeAllRitualNeglectStats(db, todayStr, getLawConfig(db));
    return summary.willViolateTodayItems;
  }, [db, todayStr]);

  if (!isOpen) return null;

  const handleFinish = (startFocusAfter: boolean) => {
    let finalMitId = selectedMitId;
    let finalMitTitle = todayStrikes.find((s) => s.id === selectedMitId)?.title;

    if (!finalMitId && quickMitTitle.trim() && quickMitGoalId) {
      const createdId = onQuickCreateMitStrike(quickMitGoalId, quickMitTitle.trim(), 45);
      if (createdId) {
        finalMitId = createdId;
        finalMitTitle = quickMitTitle.trim();
      }
    } else if (finalMitId) {
      onSetMitStrike(finalMitId);
    }

    onCompleteBriefing({
      mitStrikeId: finalMitId || undefined,
      mitTitle: finalMitTitle,
      moodEnergy,
      startFocusAfter,
    });
  };

  return (
    <div className="zen-modal-backdrop" onClick={onSkipToday}>
      <div
        className="zen-modal-box daily-briefing-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 740, width: '95%' }}
      >
        <div className="briefing-header">
          <div>
            <span className="zen-tag-red">KHỞI ĐỘNG NGÀY MỚI TRONG 60 GIÂY ({todayStr})</span>
            <h2 style={{ fontSize: 22, color: '#F6F4EE', margin: '6px 0 4px' }}>
              🌅 Nghi Lễ Mở Ngày Tu Luyện — Vào Guồng Tức Thì
            </h2>
            <p className="zen-muted-text" style={{ fontSize: 12.5 }}>
              3 bước siêu gọn để chốt quỹ thời gian, tạo danh sách việc hôm nay từ Lịch AI và chọn đúng 1 việc quan trọng nhất (MIT).
            </p>
          </div>
          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            onClick={onSkipToday}
            title="Đóng và làm sau"
          >
            <X size={18} />
          </button>
        </div>

        {atRiskRitualsToday.length > 0 && (
          <div className="briefing-ritual-danger-alert">
            <strong>
              🚨 Lưu ý Nghi Thức hôm nay ({atRiskRitualsToday.length} bước — 1 lần nữa không làm sẽ tính vi phạm!):
            </strong>
            <div style={{ marginTop: 4, fontSize: 12.5, color: '#ffccbc' }}>
              {atRiskRitualsToday
                .slice(0, 4)
                .map((r) => `• ${r.title} (${r.missedInCurrentCycle}/${r.violationThreshold} lần)`)
                .join('  ')}
              {atRiskRitualsToday.length > 4 ? `  (+${atRiskRitualsToday.length - 4} bước khác)` : ''}
            </div>
          </div>
        )}

        {/* BƯỚC 1: CA LÀM & QUỸ THỜI GIAN */}
        <div className="briefing-step-card">
          <div className="briefing-step-title">
            <span className="briefing-num">1</span>
            <span>
              {activeShiftMode === 'NIGHT' ? <Moon size={15} /> : <Sun size={15} />} Chốt Ca Làm &amp; Quỹ Thời Gian Hôm Nay
            </span>
          </div>
          {existingWorkRec ? (
            <div style={{ color: '#A8D8C6', fontSize: 13.5, fontWeight: 600 }}>
              <Check size={15} style={{ display: 'inline', marginRight: 5 }} />
              {existingWorkRec.isDayOffNoWork
                ? 'Hôm nay đã xác nhận Nghỉ Làm (0h đi làm).'
                : `Đã chốt giờ làm hôm nay: ${formatDurationHM(existingWorkRec.workDurationMins)} (${existingWorkRec.workStartTime}${
                    existingWorkRec.workEndTime ? ` → ${existingWorkRec.workEndTime}` : ''
                  }).`}
            </div>
          ) : (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {nowArrivalInfo.isPlausible && (
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{ fontSize: 12.5 }}
                  onClick={() =>
                    onConfirmWorkShift({
                      date: todayStr,
                      shiftMode: activeShiftMode,
                      workStartTime,
                      workEndTime: nowArrivalInfo.nowHHMM,
                      workStartMs: nowArrivalInfo.startMs,
                      workEndMs: nowTick,
                      workDurationMins: nowArrivalInfo.diffMins,
                      prepLockMins: 60,
                      confirmedAt: Date.now(),
                    })
                  }
                >
                  <Home size={14} /> Xác Nhận Đã Đi Làm Về ({workStartTime} &rarr;{' '}
                  {nowArrivalInfo.nowHHMM} = {formatDurationHM(nowArrivalInfo.diffMins)})
                </button>
              )}
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                style={{ fontSize: 12.5 }}
                onClick={() =>
                  onConfirmWorkShift({
                    date: todayStr,
                    shiftMode: activeShiftMode,
                    workStartTime,
                    workDurationMins: 0,
                    prepLockMins: 0,
                    isDayOffNoWork: true,
                    confirmedAt: Date.now(),
                  })
                }
              >
                🌴 Hôm Nay Nghỉ Làm (0h)
              </button>
              <span className="zen-muted-text" style={{ fontSize: 12 }}>
                (Nếu đang trong ca, có thể bấm sau ở tab Quỹ Thời Gian)
              </span>
            </div>
          )}
        </div>

        {/* BƯỚC 2: ĐỔ LỊCH AI -> TODO & CHỌN 1 MIT */}
        <div className="briefing-step-card">
          <div className="briefing-step-title">
            <span className="briefing-num">2</span>
            <span>
              <Crown size={15} color="#f0c878" /> Đổ Todo Từ Lịch AI &amp; Chọn 1 Nhiệm Vụ Bắt Buộc Xong (MIT)
            </span>
          </div>

          {todayClimbSlotsCount > 0 && (
            <div style={{ marginBottom: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                style={{ fontSize: 12.5, borderColor: '#f0c878', color: '#f0c878' }}
                onClick={onPopulateTodayFromSchedule}
              >
                <Zap size={14} /> ⚡ Đổ {todayClimbSlotsCount} khung Leo Núi Lịch AI thành Todo hôm nay
              </button>
              <span className="zen-muted-text" style={{ fontSize: 12 }}>
                Tự tạo các Todo còn thiếu theo đúng giờ AI đã xếp.
              </span>
            </div>
          )}

          {todayStrikes.length > 0 ? (
            <div className="briefing-mit-list">
              {todayStrikes.map((st) => {
                const isSelected = selectedMitId === st.id;
                const goalObj = db.peakGoals.find((g) => g.id === st.goalId);
                return (
                  <button
                    key={st.id}
                    type="button"
                    className={`briefing-mit-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedMitId(st.id)}
                  >
                    <span>
                      {isSelected ? '👑 ' : '⚔️ '}
                      {st.title}
                    </span>
                    <small>
                      {goalObj?.title} • {st.requiredPomodoroMins}p
                    </small>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="ai-editor-form-grid" style={{ marginTop: 6 }}>
              <div>
                <label className="zen-label">Chọn Đỉnh Núi</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={quickMitGoalId}
                  onChange={(e) => setQuickMitGoalId(e.target.value)}
                >
                  {activeGoals.map((g) => (
                    <option key={g.id} value={g.id}>
                      ⛰️ {g.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="zen-label">Gõ 1 Nhiệm Vụ Quan Trọng Nhất (MIT — Enter để xuống dòng)</label>
                <AutoGrowTextarea
                  minRows={1}
                  maxRows={5}
                  style={{ width: '100%' }}
                  placeholder="VD: Hoàn thành 1 đề nghe HSK6 (45p)"
                  value={quickMitTitle}
                  onChange={(e) => setQuickMitTitle(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* BƯỚC 3: TÂM NIỆM, GIỜ VÀNG SINH HỌC & MỨC NĂNG LƯỢNG */}
        <div className="briefing-step-card">
          <div className="briefing-step-title">
            <span className="briefing-num">3</span>
            <span>
              <Sparkles size={15} color="#A8D8C6" /> Giờ Vàng Sinh Học &amp; Mức Năng Lượng Hôm Nay
            </span>
          </div>

          <div className="briefing-quote-strip">
            “{db.session.mottoText}”
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginTop: 10 }}>
            <div style={{ fontSize: 12.5, color: '#A8D8C6' }}>
              🧬 Giờ Vàng của bạn ({activeShiftMode === 'NIGHT' ? 'Ca Đêm' : 'Ca Ngày'}):{' '}
              <strong style={{ color: '#f0c878' }}>{bioProfile.peakWindowLabel}</strong>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ fontSize: 12, color: '#B8B4A9' }}>Năng lượng:</span>
              {([1, 2, 3, 4, 5] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  className={`pomo-preset-btn ${moodEnergy === lvl ? 'active' : ''}`}
                  style={{ padding: '4px 9px', fontSize: 12 }}
                  onClick={() => setMoodEnergy(lvl)}
                >
                  {lvl === 1 ? '🪫 1' : lvl === 2 ? '😮‍💨 2' : lvl === 3 ? '🙂 3' : lvl === 4 ? '⚡ 4' : '🔥 5'}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="briefing-footer">
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onSkipToday}>
            Để sau
          </button>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => handleFinish(false)}
            >
              <Flame size={15} /> Bước Vào Ngày Tu Luyện
            </button>
            {(selectedMitId || quickMitTitle.trim()) && (
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => handleFinish(true)}
              >
                <Play size={15} /> Bắt Đầu Ngay Todo MIT!
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
