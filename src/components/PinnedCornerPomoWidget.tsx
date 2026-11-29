import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  Check,
  ChevronUp,
  Coffee,
  Maximize2,
  Minimize2,
  Pause,
  PictureInPicture2,
  Play,
  Plus,
  X,
} from 'lucide-react';
import { DailyStrikeTodoEntity } from '../types/models';
import { formatDurationHM } from './DurationHMInput';

export type PinnedCornerPosition = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

interface PinnedCornerPomoWidgetProps {
  focusedStrike: DailyStrikeTodoEntity | null;
  isFocusMinimized: boolean;
  timerMode: 'POMODORO' | 'FLOWTIME';
  pomoSecondsLeft: number;
  pomoTotalSeconds: number;
  pomoRunning: boolean;
  overtimeSeconds: number;
  flowElapsedSeconds: number;
  pomoSelectedMins: number;
  breakSecondsLeft: number | null;
  breakTotalSeconds: number;
  corner: PinnedCornerPosition;
  isPipOpen: boolean;
  onChangeCorner: (next: PinnedCornerPosition) => void;
  onToggleRun: () => void;
  onExtendMinutes: (mins: number) => void;
  onFinishSession: () => void;
  onExpandFocusChamber: () => void;
  onExitFocusMode: () => void;
  onCancelBreak: () => void;
  onTogglePip: () => void;
}

function formatClock(secs: number): string {
  const s = Math.max(0, Math.floor(secs));
  const hrs = Math.floor(s / 3600);
  const mins = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const PinnedCornerPomoWidget: React.FC<PinnedCornerPomoWidgetProps> = React.memo(({
  focusedStrike,
  isFocusMinimized,
  timerMode,
  pomoSecondsLeft,
  pomoTotalSeconds,
  pomoRunning,
  overtimeSeconds,
  flowElapsedSeconds,
  pomoSelectedMins,
  breakSecondsLeft,
  breakTotalSeconds,
  corner,
  isPipOpen,
  onChangeCorner,
  onToggleRun,
  onExtendMinutes,
  onFinishSession,
  onExpandFocusChamber,
  onExitFocusMode,
  onCancelBreak,
  onTogglePip,
}) => {
  const [compactPill, setCompactPill] = useState(false);

  const isLeft = corner.endsWith('left');
  const isTop = corner.startsWith('top');

  const toggleHorizontal = () => {
    const v = isTop ? 'top' : 'bottom';
    onChangeCorner(`${v}-${isLeft ? 'right' : 'left'}` as PinnedCornerPosition);
  };

  const toggleVertical = () => {
    const h = isLeft ? 'left' : 'right';
    onChangeCorner(`${isTop ? 'bottom' : 'top'}-${h}` as PinnedCornerPosition);
  };

  // Mode 1: Break timer floating corner pill when no active focusedStrike
  if (!focusedStrike && breakSecondsLeft !== null) {
    const breakPct = Math.min(
      100,
      Math.round(((breakTotalSeconds - breakSecondsLeft) / Math.max(1, breakTotalSeconds)) * 100)
    );
    return (
      <div className={`pinned-corner-pomo corner-${corner} is-break-mode`}>
        <div className="pinned-pomo-top">
          <span className="pinned-pomo-badge is-break">
            <Coffee size={12} /> NGHỈ NGẮN PHỤC HỒI
          </span>
          <div className="pinned-pomo-corner-btns">
            <button
              type="button"
              className={`pinned-mini-btn ${isPipOpen ? 'is-active' : ''}`}
              onClick={onTogglePip}
              title="Bật/tắt đồng hồ nghỉ nổi ngoài Desktop (luôn đè lên mọi app Windows)"
            >
              <PictureInPicture2 size={12} />
            </button>
            <button
              type="button"
              className="pinned-mini-btn"
              onClick={toggleHorizontal}
              title={isLeft ? 'Chuyển sang góc Phải' : 'Chuyển sang góc Trái'}
            >
              {isLeft ? <ArrowRight size={12} /> : <ArrowLeft size={12} />}
            </button>
            <button
              type="button"
              className="pinned-mini-btn"
              onClick={onCancelBreak}
              title="Kết thúc giờ nghỉ"
            >
              <X size={12} />
            </button>
          </div>
        </div>
        <div className="pinned-pomo-clock-row">
          <div className="pinned-pomo-clock">{formatClock(breakSecondsLeft)}</div>
          <span className="pinned-pomo-sub">Thả lỏng mắt &amp; uống nước</span>
        </div>
        <div className="pinned-pomo-progress-track">
          <div className="pinned-pomo-progress-fill is-break" style={{ width: `${breakPct}%` }} />
        </div>
      </div>
    );
  }

  if (!focusedStrike) return null;

  const isOvertime = timerMode === 'POMODORO' && overtimeSeconds > 0;
  const elapsedSeconds =
    timerMode === 'FLOWTIME'
      ? flowElapsedSeconds
      : Math.max(0, pomoTotalSeconds - pomoSecondsLeft) + overtimeSeconds;
  const elapsedActualMins = elapsedSeconds > 0 ? Math.max(1, Math.round(elapsedSeconds / 60)) : 0;

  const clockText =
    timerMode === 'FLOWTIME'
      ? formatClock(flowElapsedSeconds)
      : isOvertime
      ? `+${formatClock(overtimeSeconds)}`
      : formatClock(pomoSecondsLeft);

  const progressPct =
    timerMode === 'FLOWTIME'
      ? Math.min(100, Math.round((flowElapsedSeconds / (45 * 60)) * 100))
      : isOvertime
      ? 100
      : Math.min(
          100,
          Math.round(((pomoTotalSeconds - pomoSecondsLeft) / Math.max(1, pomoTotalSeconds)) * 100)
        );

  if (compactPill) {
    return (
      <div
        className={`pinned-corner-pomo-pill corner-${corner} ${pomoRunning ? 'is-running' : ''} ${
          isOvertime ? 'is-overtime' : ''
        }`}
        onClick={() => {
          if (isFocusMinimized) {
            onExpandFocusChamber();
          } else {
            setCompactPill(false);
          }
        }}
        title={
          isFocusMinimized
            ? `Bấm để quay lại giao diện chính phiên Pomodoro: ${focusedStrike.title.split('\n')[0]}`
            : 'Bấm để mở rộng thẻ đồng hồ Pomodoro góc màn hình'
        }
      >
        <span className={`pinned-live-dot ${pomoRunning ? 'running' : 'paused'}`} />
        <strong className="pinned-pill-clock">{clockText}</strong>
        <span className="pinned-pill-pct">{progressPct}%</span>
        {isFocusMinimized && (
          <button
            type="button"
            className="pinned-mini-btn is-return-pill"
            onClick={(e) => {
              e.stopPropagation();
              onExpandFocusChamber();
            }}
            title="Quay lại giao diện chính phiên Pomodoro này"
          >
            <Maximize2 size={11} />
            <span style={{ fontSize: 10, fontWeight: 700 }}>Mở phiên</span>
          </button>
        )}
        <button
          type="button"
          className="pinned-mini-btn"
          onClick={(e) => {
            e.stopPropagation();
            onToggleRun();
          }}
          title={pomoRunning ? 'Tạm dừng' : 'Chạy tiếp'}
        >
          {pomoRunning ? <Pause size={12} /> : <Play size={12} />}
        </button>
        <button
          type="button"
          className="pinned-mini-btn"
          onClick={(e) => {
            e.stopPropagation();
            setCompactPill(false);
          }}
          title="Mở rộng thẻ điều khiển góc màn hình"
        >
          <ChevronUp size={12} />
        </button>
        <button
          type="button"
          className={`pinned-mini-btn ${isPipOpen ? 'is-active' : ''}`}
          onClick={(e) => {
            e.stopPropagation();
            onTogglePip();
          }}
          title={
            isPipOpen
              ? 'Đang nổi ngoài Desktop — bấm để ẩn'
              : 'Đẩy đồng hồ nổi ra ngoài Desktop Windows (đè lên mọi app)'
          }
        >
          <PictureInPicture2 size={12} />
        </button>
        <button
          type="button"
          className="pinned-mini-btn"
          onClick={(e) => {
            e.stopPropagation();
            toggleHorizontal();
          }}
          title={isLeft ? 'Chuyển sang góc Phải' : 'Chuyển sang góc Trái'}
        >
          {isLeft ? <ArrowRight size={12} /> : <ArrowLeft size={12} />}
        </button>
      </div>
    );
  }

  return (
    <aside
      className={`pinned-corner-pomo corner-${corner} ${pomoRunning ? 'is-running' : ''} ${
        isOvertime ? 'is-overtime' : timerMode === 'FLOWTIME' ? 'is-flowtime' : ''
      }`}
      aria-label="Đồng hồ Pomodoro ghim góc màn hình"
    >
      <div className="pinned-pomo-top">
        <span
          className={`pinned-pomo-badge ${
            isOvertime ? 'is-overtime' : timerMode === 'FLOWTIME' ? 'is-flow' : ''
          }`}
        >
          <span className={`pinned-live-dot ${pomoRunning ? 'running' : 'paused'}`} />
          {isOvertime
            ? 'VƯỢT GIỜ FLOW'
            : timerMode === 'FLOWTIME'
            ? 'FLOWTIME'
            : 'POMODORO'}
        </span>

        <div className="pinned-pomo-corner-btns">
          <button
            type="button"
            className="pinned-mini-btn"
            onClick={toggleHorizontal}
            title={isLeft ? 'Đẩy dính sang góc PHẢI màn hình' : 'Đẩy dính sang góc TRÁI màn hình'}
          >
            {isLeft ? <ArrowRight size={12} /> : <ArrowLeft size={12} />}
            <span style={{ fontSize: 10 }}>{isLeft ? 'Phải' : 'Trái'}</span>
          </button>
          <button
            type="button"
            className="pinned-mini-btn"
            onClick={toggleVertical}
            title={isTop ? 'Đẩy xuống góc dưới' : 'Đẩy lên góc trên'}
          >
            {isTop ? <ArrowDown size={12} /> : <ArrowUp size={12} />}
          </button>
          <button
            type="button"
            className="pinned-mini-btn"
            onClick={() => setCompactPill(true)}
            title="Thu siêu gọn thành viên thuốc ở góc"
          >
            <Minimize2 size={12} />
          </button>
        </div>
      </div>

      <div
        className={`pinned-pomo-return-zone ${isFocusMinimized ? 'is-clickable' : ''}`}
        role={isFocusMinimized ? 'button' : undefined}
        tabIndex={isFocusMinimized ? 0 : undefined}
        onClick={() => {
          if (isFocusMinimized) onExpandFocusChamber();
        }}
        onKeyDown={(e) => {
          if (isFocusMinimized && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            onExpandFocusChamber();
          }
        }}
        title={
          isFocusMinimized
            ? `Bấm vào đây để quay lại giao diện chính phiên Pomodoro: ${focusedStrike.title.split('\n')[0]}`
            : focusedStrike.title
        }
      >
        <div className="pinned-pomo-title-row">
          <div className="pinned-pomo-title">{focusedStrike.title.split('\n')[0]}</div>
          {isFocusMinimized && (
            <span className="pinned-return-hint">
              <ArrowUpRight size={11} />
              <span>Mở phiên</span>
            </span>
          )}
        </div>

        <div className="pinned-pomo-clock-row">
          <div className={`pinned-pomo-clock ${isOvertime ? 'is-overtime' : ''}`}>{clockText}</div>
          <div className="pinned-pomo-sub">
            {isOvertime
              ? `Tổng ${formatDurationHM(elapsedActualMins)}`
              : timerMode === 'FLOWTIME'
              ? `Đã chạy ${formatDurationHM(elapsedActualMins)}`
              : `${elapsedActualMins}/${pomoSelectedMins}p (${progressPct}%)`}
          </div>
        </div>

        <div className="pinned-pomo-progress-track">
          <div
            className={`pinned-pomo-progress-fill ${isOvertime ? 'is-overtime' : ''}`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>

      <div className="pinned-pomo-actions">
        <button
          type="button"
          className="pinned-act-btn is-primary"
          onClick={onToggleRun}
          title={pomoRunning ? 'Tạm dừng đồng hồ' : 'Tiếp tục chạy đồng hồ'}
        >
          {pomoRunning ? <Pause size={13} /> : <Play size={13} />}
          <span>{pomoRunning ? 'Dừng' : 'Chạy'}</span>
        </button>

        {timerMode === 'POMODORO' && (
          <button
            type="button"
            className="pinned-act-btn"
            onClick={() => onExtendMinutes(5)}
            title="Cộng thêm 5 phút vào hiệp hiện tại"
          >
            <Plus size={12} />
            <span>5p</span>
          </button>
        )}

        <button
          type="button"
          className="pinned-act-btn"
          onClick={onFinishSession}
          disabled={elapsedSeconds <= 0}
          title="Chốt hiệp và lưu thời gian tập trung thực tế vào Sổ Quỹ Thời Gian"
        >
          <Check size={13} />
          <span>Chốt</span>
        </button>

        <button
          type="button"
          className={`pinned-act-btn ${isPipOpen ? 'is-active' : ''}`}
          onClick={onTogglePip}
          title={
            isPipOpen
              ? 'Đang nổi ngoài Desktop Windows — bấm để ẩn'
              : 'Bật đồng hồ nổi ngoài Desktop Windows (không viền, kéo thả tự do, luôn đè lên Chrome/VS Code/PDF...)'
          }
        >
          <PictureInPicture2 size={13} />
          <span>{isPipOpen ? 'Đang nổi' : 'Desktop'}</span>
        </button>

        {isFocusMinimized ? (
          <button
            type="button"
            className="pinned-act-btn is-jade is-return-btn"
            onClick={onExpandFocusChamber}
            title="Quay lại giao diện chính phiên Pomodoro này"
          >
            <Maximize2 size={13} />
            <span>Vào phiên</span>
          </button>
        ) : (
          <button
            type="button"
            className="pinned-act-btn"
            onClick={onExitFocusMode}
            title="Thoát & lưu tạm phiên Pomodoro"
          >
            <X size={13} />
          </button>
        )}
      </div>
    </aside>
  );
});
