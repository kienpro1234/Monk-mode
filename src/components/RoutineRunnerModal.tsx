import React, { useEffect, useState } from 'react';
import { Ban, Check, ChevronRight, Pause, Play, RotateCcw, SkipForward, Sparkles, X } from 'lucide-react';
import { RitualCheckItem } from '../types/models';
import { soundEngine } from '../utils/soundEngine';

export interface RoutineRunnerStep {
  groupId: string;
  groupTitle: string;
  item: RitualCheckItem;
  estimatedMins: number;
  warningText?: string;
}

export function inferRitualEstimatedMins(item: Pick<RitualCheckItem, 'title' | 'estimatedMins'>): number {
  if (item.estimatedMins && item.estimatedMins > 0) {
    return Math.max(1, Math.min(90, Math.round(item.estimatedMins)));
  }
  const t = (item.title || '').toLowerCase();
  if (/(uống nước|mở monk|hẹn giờ|chỉnh lịch|nhạc lên|bắt đầu|note)/i.test(t)) return 1;
  if (/(dọn giường|dọn bàn|cất đồ|không đụng điện thoại|gấp chăn)/i.test(t)) return 2;
  if (/(rửa bát|vs cá nhân|reflection|đọc|nhẩm từ vựng)/i.test(t)) return 5;
  if (/(tắm|giặt|dọn phòng|dọn dẹp|chuẩn bị)/i.test(t)) return 12;
  if (/(tập thể dục|workout|gym|chạy bộ)/i.test(t)) return 20;
  return 3;
}

interface RoutineRunnerModalProps {
  isOpen: boolean;
  steps: RoutineRunnerStep[];
  onCompleteStep: (groupId: string, itemId: string) => void;
  onMarkNotApplicableStep?: (groupId: string, itemId: string) => void;
  onClose: () => void;
}

export const RoutineRunnerModal: React.FC<RoutineRunnerModalProps> = ({
  isOpen,
  steps,
  onCompleteStep,
  onMarkNotApplicableStep,
  onClose,
}) => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(120);
  const [running, setRunning] = useState(true);
  const [completedInSession, setCompletedInSession] = useState(0);
  const [totalElapsedSecs, setTotalElapsedSecs] = useState(0);
  const [isDoneAll, setIsDoneAll] = useState(false);

  useEffect(() => {
    if (!isOpen || steps.length === 0) return;
    setCurrentIdx(0);
    setSecondsLeft(steps[0].estimatedMins * 60);
    setRunning(true);
    setCompletedInSession(0);
    setTotalElapsedSecs(0);
    setIsDoneAll(false);
  }, [isOpen, steps]);

  const currentStep = steps[currentIdx] || null;

  useEffect(() => {
    if (!isOpen || !running || isDoneAll || !currentStep) return;
    const id = window.setInterval(() => {
      setTotalElapsedSecs((s) => s + 1);
      setSecondsLeft((s) => {
        if (s <= 1) {
          soundEngine.playTempleBell(0.7);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isOpen, running, isDoneAll, currentStep]);

  const advanceTo = (nextIdx: number) => {
    if (nextIdx >= steps.length) {
      soundEngine.playWoodblockStampSound();
      setRunning(false);
      setIsDoneAll(true);
      return;
    }
    setCurrentIdx(nextIdx);
    setSecondsLeft(steps[nextIdx].estimatedMins * 60);
  };

  const handleMarkStepDone = () => {
    if (!currentStep || isDoneAll) return;
    soundEngine.playWoodenFish(0.75);
    onCompleteStep(currentStep.groupId, currentStep.item.id);
    setCompletedInSession((c) => c + 1);
    advanceTo(currentIdx + 1);
  };

  const handleSkipStep = () => {
    if (isDoneAll) return;
    soundEngine.playWoodenFish(0.4);
    advanceTo(currentIdx + 1);
  };

  const handleMarkNotApplicable = () => {
    if (!currentStep || isDoneAll || !onMarkNotApplicableStep) return;
    soundEngine.playWoodenFish(0.45);
    onMarkNotApplicableStep(currentStep.groupId, currentStep.item.id);
    advanceTo(currentIdx + 1);
  };

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.code === 'Space' && !isDoneAll) {
        e.preventDefault();
        handleMarkStepDone();
      } else if (e.key.toLowerCase() === 's' && !isDoneAll) {
        e.preventDefault();
        handleSkipStep();
      } else if (e.key.toLowerCase() === 'n' && !isDoneAll && onMarkNotApplicableStep) {
        e.preventDefault();
        handleMarkNotApplicable();
      } else if (e.key.toLowerCase() === 'p' && !isDoneAll) {
        e.preventDefault();
        setRunning((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!isOpen || steps.length === 0) return null;

  const totalSteps = steps.length;
  const pct = isDoneAll ? 100 : Math.round((currentIdx / totalSteps) * 100);
  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-box routine-runner-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 620, width: '94%' }}
      >
        <div className="routine-runner-topbar">
          <span className="zen-tag-red">
            ▶ ROUTINE RUNNER — CHẠY CHUỖI NGHI THỨC ({Math.min(currentIdx + 1, totalSteps)}/{totalSteps})
          </span>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="zen-progress-track" style={{ height: 7, margin: '10px 0 18px' }}>
          <div className="zen-progress-fill" style={{ width: `${pct}%` }} />
        </div>

        {isDoneAll ? (
          <div className="routine-runner-done-box">
            <Sparkles size={44} color="#f0c878" style={{ margin: '0 auto 10px' }} />
            <h2 style={{ color: '#A8D8C6', fontSize: 24 }}>
              🎉 Đã Hoàn Tất Chuỗi Nghi Thức!
            </h2>
            <p className="zen-muted-text" style={{ marginTop: 8, fontSize: 14 }}>
              Bạn vừa hoàn thành <strong>{completedInSession}/{totalSteps}</strong> bước trong{' '}
              <strong>
                {Math.floor(totalElapsedSecs / 60)}p {totalElapsedSecs % 60}s
              </strong>
              . Hệ thống đã tự tick xong toàn bộ vào Luật Nghi Thức hôm nay!
            </p>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              style={{ marginTop: 18 }}
              onClick={onClose}
            >
              <Check size={16} /> Quay Lại Luyện Núi
            </button>
          </div>
        ) : (
          currentStep && (
            <div className="routine-runner-stage">
              <div className="time-window-pill" style={{ marginBottom: 8 }}>
                {currentStep.groupTitle}
              </div>
              {currentStep.warningText && (
                <div className="routine-runner-warning-pill">{currentStep.warningText}</div>
              )}
              <h2 className="routine-runner-step-title">{currentStep.item.title}</h2>

              <div className={`routine-runner-clock ${secondsLeft === 0 ? 'is-overtime' : ''}`}>
                {mm}:{ss}
              </div>
              <div className="zen-muted-text" style={{ fontSize: 12.5, marginBottom: 18 }}>
                {secondsLeft === 0
                  ? '⏰ Đã hết thời gian gợi ý cho bước này — bấm Space để sang bước kế tiếp!'
                  : `Ước tính ${currentStep.estimatedMins} phút • Làm xong bấm Space để tự tick & chuyển bước`}
              </div>

              <div style={{ display: 'flex', gap: 10, justifyContent: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal btn-large-ceremony"
                  onClick={handleMarkStepDone}
                >
                  <Check size={18} />
                  <span>✓ Xong Bước Này &amp; Sang Bước Tiếp (Space)</span>
                  <ChevronRight size={16} />
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setRunning((r) => !r)}
                >
                  {running ? <Pause size={15} /> : <Play size={15} />}
                  <span>{running ? 'Tạm dừng' : 'Tiếp tục'}</span>
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  onClick={() => setSecondsLeft(currentStep.estimatedMins * 60)}
                  title="Đặt lại đồng hồ bước này"
                >
                  <RotateCcw size={14} />
                </button>

                {onMarkNotApplicableStep && (
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    style={{ borderColor: 'rgba(128, 222, 234, 0.5)', color: '#80deea', fontSize: 12.5 }}
                    onClick={handleMarkNotApplicable}
                    title="Đánh dấu bước này hôm nay không phát sinh (VD: không ăn -> không có bát rửa) để không bị tính thiếu"
                  >
                    <Ban size={14} /> Không phát sinh (N)
                  </button>
                )}

                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  onClick={handleSkipStep}
                >
                  <SkipForward size={14} /> Bỏ qua (S)
                </button>
              </div>

              {steps[currentIdx + 1] && (
                <div className="routine-runner-next-preview">
                  Bước kế tiếp: <strong>{steps[currentIdx + 1].item.title}</strong> (~
                  {steps[currentIdx + 1].estimatedMins}p)
                </div>
              )}
            </div>
          )
        )}
      </div>
    </div>
  );
};
