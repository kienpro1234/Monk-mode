import React, { useMemo, useState } from 'react';
import {
  BellRing,
  Check,
  Clock,
  Coffee,
  Flame,
  Moon,
  Mountain,
  Play,
  Plus,
  Sparkles,
  Swords,
  X,
  Zap,
} from 'lucide-react';
import {
  DailyStrikeTodoEntity,
  MonkDatabaseSchema,
  PomoIdleReminderConfig,
  SIDE_QUEST_GOAL_ID,
  TodoActivityType,
} from '../types/models';
import { ACTIVITY_TYPE_META, inferTodoActivityType } from '../services/timeAuditEngine';
import { AutoGrowTextarea } from './AutoGrowTextarea';

interface PomoIdleReminderModalProps {
  isOpen: boolean;
  db: MonkDatabaseSchema;
  todayStr: string;
  idleMins: number;
  config: PomoIdleReminderConfig;
  onStartStrikeFocus: (strike: DailyStrikeTodoEntity) => void;
  onQuickCreateAndFocus: (params: {
    goalId: string;
    title: string;
    activityType: TodoActivityType;
    requiredPomodoroMins: number;
    requiresPhoto: boolean;
  }) => void;
  onBackfillForgottenTime: (params: {
    activityType: TodoActivityType;
    title: string;
    durationMins: number;
  }) => void;
  onSnooze: (mins: number, untilEndOfShift?: boolean) => void;
  onUpdateConfig: (patch: Partial<PomoIdleReminderConfig>) => void;
  onDismiss: () => void;
}

const BACKFILL_TYPES: TodoActivityType[] = ['STUDY', 'DEEP_WORK', 'CHORE', 'HEALTH_REST'];

export const PomoIdleReminderModal: React.FC<PomoIdleReminderModalProps> = ({
  isOpen,
  db,
  todayStr,
  idleMins,
  config,
  onStartStrikeFocus,
  onQuickCreateAndFocus,
  onBackfillForgottenTime,
  onSnooze,
  onUpdateConfig,
  onDismiss,
}) => {
  const activeGoals = useMemo(
    () => (db.peakGoals || []).filter((g) => !g.isCompleted),
    [db.peakGoals]
  );
  const goalsMap = useMemo(
    () => new Map((db.peakGoals || []).map((g) => [g.id, g])),
    [db.peakGoals]
  );

  const [quickTargetId, setQuickTargetId] = useState<string>(
    activeGoals[0]?.id || SIDE_QUEST_GOAL_ID
  );
  const [quickTitle, setQuickTitle] = useState('');
  const [quickMins, setQuickMins] = useState(25);

  const [showBackfill, setShowBackfill] = useState(false);
  const [backfillType, setBackfillType] = useState<TodoActivityType>('STUDY');
  const [backfillTitle, setBackfillTitle] = useState('');
  const [backfillMins, setBackfillMins] = useState<number>(
    Math.max(5, Math.min(180, idleMins || config.intervalMins || 20))
  );

  const pendingTasksToday = useMemo(() => {
    const list = (db.dailyStrikes || []).filter(
      (s) => s.status !== 'COMPLETED' && (s.date === todayStr || s.goalId === SIDE_QUEST_GOAL_ID)
    );
    return [...list]
      .sort((a, b) => {
        const aPaused =
          a.savedPomoSecondsLeft != null &&
          a.savedPomoTotalSeconds != null &&
          a.savedPomoSecondsLeft < a.savedPomoTotalSeconds
            ? 1
            : 0;
        const bPaused =
          b.savedPomoSecondsLeft != null &&
          b.savedPomoTotalSeconds != null &&
          b.savedPomoSecondsLeft < b.savedPomoTotalSeconds
            ? 1
            : 0;
        if (aPaused !== bPaused) return bPaused - aPaused;
        const aMit = a.isMitToday && a.date === todayStr ? 1 : 0;
        const bMit = b.isMitToday && b.date === todayStr ? 1 : 0;
        if (aMit !== bMit) return bMit - aMit;
        const aClimb = a.goalId !== SIDE_QUEST_GOAL_ID ? 1 : 0;
        const bClimb = b.goalId !== SIDE_QUEST_GOAL_ID ? 1 : 0;
        if (aClimb !== bClimb) return bClimb - aClimb;
        return (b.createdAt || 0) - (a.createdAt || 0);
      })
      .slice(0, 5);
  }, [db.dailyStrikes, todayStr]);

  if (!isOpen) return null;

  const effectiveTargetId =
    quickTargetId === SIDE_QUEST_GOAL_ID || goalsMap.has(quickTargetId)
      ? quickTargetId
      : activeGoals[0]?.id || SIDE_QUEST_GOAL_ID;
  const displayIdleMins = Math.max(1, idleMins || config.intervalMins || 20);
  const suggestedBackfill = Math.max(5, Math.min(180, displayIdleMins));

  const handleCreateAndStart = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = quickTitle.trim();
    if (!clean) return;
    const isSq = effectiveTargetId === SIDE_QUEST_GOAL_ID;
    const inferredType = inferTodoActivityType(
      { goalId: effectiveTargetId, title: clean },
      goalsMap
    );
    onQuickCreateAndFocus({
      goalId: effectiveTargetId,
      title: clean,
      activityType: inferredType,
      requiredPomodoroMins: Math.max(5, Math.min(180, quickMins || 25)),
      requiresPhoto: !isSq,
    });
    setQuickTitle('');
  };

  const handleSubmitBackfill = (e: React.FormEvent) => {
    e.preventDefault();
    const mins = Math.max(5, Math.min(240, Math.round(backfillMins || suggestedBackfill)));
    const label =
      backfillTitle.trim() ||
      `Ghi bù (${ACTIVITY_TYPE_META[backfillType].shortLabel} — quên bấm Pomodoro)`;
    onBackfillForgottenTime({
      activityType: backfillType,
      title: label,
      durationMins: mins,
    });
    setBackfillTitle('');
    setShowBackfill(false);
  };

  return (
    <div
      className="zen-modal-backdrop"
      style={{ zIndex: 3600 }}
      onClick={onDismiss}
    >
      <div
        className="zen-modal-card pomo-idle-reminder-modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pomo-idle-modal-head">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, flex: 1, minWidth: 0 }}>
            <div className="pomo-idle-bell-icon">
              <BellRing size={24} color="#ffd54f" />
            </div>
            <div>
              <span className="violation-severe-badge">
                ⏱️ NHẮC VÀO POMODORO — CHỐNG LÃNG PHÍ THỜI GIAN
              </span>
              <h2 style={{ margin: '6px 0 3px', fontSize: 21, color: '#F6F4EE' }}>
                Đã {displayIdleMins} phút chưa chạy Pomodoro!
              </h2>
              <p className="zen-muted-text" style={{ margin: 0, fontSize: 13, lineHeight: 1.5 }}>
                Bạn đã đánh dấu tan ca / đi làm về nhưng chưa bấm Pomodoro cho{' '}
                <strong style={{ color: '#A8D8C6' }}>Công Phá</strong> hay{' '}
                <strong style={{ color: '#80deea' }}>Việc Vặt</strong> — Quỹ Thời Gian 24h đang
                tính khoảng trống này là <strong style={{ color: '#ffab91' }}>chưa ghi nhận (lãng phí)</strong>.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: 6 }}
            onClick={onDismiss}
            title="Đóng tạm (sẽ nhắc lại ở chu kỳ sau)"
          >
            <X size={18} />
          </button>
        </div>

        {/* 1. PICK AN EXISTING PENDING TASK TODAY */}
        {pendingTasksToday.length > 0 && (
          <div className="pomo-idle-section">
            <div className="pomo-idle-section-title">
              <Swords size={14} color="#A8D8C6" />
              <span>1. Bấm 1 phát vào ngay Pomodoro cho việc đang chờ hôm nay:</span>
            </div>
            <div className="pomo-idle-tasks-list">
              {pendingTasksToday.map((task) => {
                const isSq = task.goalId === SIDE_QUEST_GOAL_ID;
                const parentGoal = !isSq ? goalsMap.get(task.goalId) : null;
                const isPaused =
                  task.savedPomoSecondsLeft != null &&
                  task.savedPomoTotalSeconds != null &&
                  task.savedPomoSecondsLeft < task.savedPomoTotalSeconds;
                return (
                  <button
                    key={task.id}
                    type="button"
                    className={`pomo-idle-task-btn ${isSq ? 'is-sq' : 'is-climb'}`}
                    onClick={() => onStartStrikeFocus(task)}
                  >
                    <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        <span
                          className={`unified-source-badge ${isSq ? 'is-sidequest' : 'is-climb'}`}
                          style={{ fontSize: 10.5, padding: '1px 6px' }}
                        >
                          {isSq ? (
                            <>
                              <Sparkles size={10} /> Việc vặt
                            </>
                          ) : (
                            <>
                              <Mountain size={10} /> {parentGoal?.title || 'Công phá'}
                            </>
                          )}
                        </span>
                        {task.isMitToday && task.date === todayStr && (
                          <span style={{ fontSize: 10.5, color: '#ffe082', fontWeight: 700 }}>
                            ⭐ MIT
                          </span>
                        )}
                        {isPaused && (
                          <span style={{ fontSize: 10.5, color: '#ffb74d', fontWeight: 700 }}>
                            ⏸ Đang dở
                          </span>
                        )}
                      </div>
                      <div className="pomo-idle-task-title">{task.title}</div>
                    </div>
                    <span className="pomo-idle-start-pill">
                      <Play size={12} /> {isPaused ? 'Chạy tiếp' : `${task.requiredPomodoroMins}p`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. QUICK CREATE NEW CLIMB OR SIDE QUEST & START POMODORO IMMEDIATELY */}
        <form className="pomo-idle-section" onSubmit={handleCreateAndStart}>
          <div className="pomo-idle-section-title">
            <Zap size={14} color="#f0c878" />
            <span>
              {pendingTasksToday.length > 0 ? '2.' : '1.'} Hoặc tạo nhanh việc bạn đang làm &amp;
              vào Pomodoro liền:
            </span>
          </div>
          <div className="pomo-idle-quick-grid">
            <select
              className="zen-input"
              value={effectiveTargetId}
              onChange={(e) => {
                const nextId = e.target.value;
                setQuickTargetId(nextId);
                setQuickMins(nextId === SIDE_QUEST_GOAL_ID ? 15 : 25);
              }}
            >
              {activeGoals.map((g, idx) => (
                <option key={g.id} value={g.id}>
                  ⛰️ Công Phá #{idx + 1}: {g.title}
                </option>
              ))}
              <option value={SIDE_QUEST_GOAL_ID}>🧹 Việc Vặt (Tắm, dọn phòng, nấu ăn...)</option>
            </select>

            <AutoGrowTextarea
              minRows={1}
              maxRows={3}
              style={{ flex: 1 }}
              placeholder="VD: Ôn từ vựng HSK6, nấu cơm, dọn bàn học..."
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
            />
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
              marginTop: 8,
            }}
          >
            <div style={{ display: 'flex', gap: 5, alignItems: 'center', flexWrap: 'wrap' }}>
              <Clock size={13} color="#A8D8C6" />
              {[10, 15, 25, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`pomo-preset-btn ${quickMins === m ? 'active' : ''}`}
                  onClick={() => setQuickMins(m)}
                >
                  {m}p
                </button>
              ))}
            </div>

            <button
              type="submit"
              className="zen-btn zen-btn-seal"
              disabled={!quickTitle.trim()}
              style={{ padding: '7px 14px', fontSize: 13 }}
            >
              <Flame size={14} />
              <span>⚡ Tạo &amp; Chạy Pomodoro Ngay</span>
            </button>
          </div>
        </form>

        {/* 3. FORGOT TO PRESS POMO? BACKFILL THE LAST X MINUTES! */}
        <div className="pomo-idle-backfill-box">
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 8,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ fontSize: 12.5, color: '#cfe7dd' }}>
              💡 Bạn vừa làm việc / việc vặt nhưng <strong>quên bật Pomodoro</strong>? Ghi bù ngay để
              Quỹ Thời Gian không tính là lãng phí!
            </span>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '4px 10px', fontSize: 12 }}
              onClick={() => {
                setBackfillMins(suggestedBackfill);
                setShowBackfill((v) => !v);
              }}
            >
              <Plus size={12} />
              <span>{showBackfill ? 'Ẩn ghi bù' : `Ghi bù ${suggestedBackfill}p vừa qua`}</span>
            </button>
          </div>

          {showBackfill && (
            <form onSubmit={handleSubmitBackfill} style={{ marginTop: 10 }}>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 8 }}>
                {BACKFILL_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    className={`pomo-preset-btn ${backfillType === t ? 'active' : ''}`}
                    onClick={() => setBackfillType(t)}
                  >
                    {ACTIVITY_TYPE_META[t].icon} {ACTIVITY_TYPE_META[t].shortLabel}
                  </button>
                ))}
              </div>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="text"
                  className="zen-input"
                  style={{ flex: '1 1 200px', fontSize: 12.5, padding: '6px 10px' }}
                  placeholder="Bạn vừa làm gì? (VD: Nấu cơm & dọn bếp, đọc tài liệu...)"
                  value={backfillTitle}
                  onChange={(e) => setBackfillTitle(e.target.value)}
                />
                <label style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12.5 }}>
                  <input
                    type="number"
                    className="zen-input"
                    style={{ width: 68, padding: '5px 8px', textAlign: 'center' }}
                    min={5}
                    max={240}
                    value={backfillMins}
                    onChange={(e) => setBackfillMins(Number(e.target.value) || suggestedBackfill)}
                  />
                  <span>phút</span>
                </label>
                <button
                  type="submit"
                  className="zen-btn zen-btn-seal"
                  style={{ padding: '6px 12px', fontSize: 12.5 }}
                >
                  <Check size={13} /> Lưu Ghi Bù
                </button>
              </div>
            </form>
          )}
        </div>

        {/* FOOTER: SNOOZE & INTERVAL CONTROLS */}
        <div className="pomo-idle-footer">
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: '#9e9a8e', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <Coffee size={13} /> Đang bận/nghỉ:
            </span>
            <button
              type="button"
              className="pomo-preset-btn"
              onClick={() => onSnooze(15)}
            >
              Hoãn 15p
            </button>
            <button
              type="button"
              className="pomo-preset-btn"
              onClick={() => onSnooze(30)}
            >
              Hoãn 30p
            </button>
            <button
              type="button"
              className="pomo-preset-btn"
              onClick={() => onSnooze(60)}
            >
              Hoãn 1 giờ
            </button>
            <button
              type="button"
              className="pomo-preset-btn"
              style={{ borderColor: 'rgba(179, 157, 219, 0.5)', color: '#d1c4e9' }}
              onClick={() => onSnooze(0, true)}
              title="Tạm tắt nhắc Pomodoro cho tới khi kết thúc ngày/ca hiện tại"
            >
              <Moon size={11} style={{ display: 'inline', marginRight: 3 }} />
              Đi ngủ / Tắt hết ca
            </button>
          </div>

          <label
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 12,
              color: '#b8b4a9',
            }}
          >
            <span>Nhắc mỗi:</span>
            <select
              className="zen-input"
              style={{ padding: '3px 7px', fontSize: 12 }}
              value={config.intervalMins}
              onChange={(e) => onUpdateConfig({ intervalMins: Number(e.target.value) || 20 })}
            >
              <option value={10}>10 phút</option>
              <option value={15}>15 phút</option>
              <option value={20}>20 phút (Khuyên dùng)</option>
              <option value={30}>30 phút</option>
              <option value={45}>45 phút</option>
            </select>
          </label>
        </div>
      </div>
    </div>
  );
};
