import React, { useEffect, useState } from 'react';
import { Check, Clock, Moon, RotateCcw, Sparkles, X } from 'lucide-react';
import { DailySleepRecord, WorkShiftMode } from '../types/models';
import { computeWorkShiftDurationMins } from '../services/timeAuditEngine';
import { DurationHMInput, formatDurationHM } from './DurationHMInput';
import { TimeHMInput } from './TimeHMInput';

interface SleepQuickModalProps {
  isOpen: boolean;
  todayStr: string;
  activeShiftMode: WorkShiftMode;
  currentSleepMins: number;
  currentSleepSource: 'OVERRIDE' | 'AI_SCHEDULE' | 'DEFAULT_CONFIG';
  currentSleepWindowLabel?: string;
  todaySleepRecord?: DailySleepRecord | null;
  defaultSleepMins: number;
  hasSchedulePlan: boolean;
  onSaveSleep: (params: {
    scope: 'TODAY_ONLY' | 'DEFAULT_AND_SCHEDULE';
    durationMins: number;
    startTime?: string;
    endTime?: string;
  }) => void;
  onClearTodayOverride: () => void;
  onClose: () => void;
}

const SLEEP_PRESETS = [
  { mins: 300, label: '5h' },
  { mins: 360, label: '6h' },
  { mins: 390, label: '6h30p' },
  { mins: 420, label: '7h' },
  { mins: 450, label: '7h30p' },
  { mins: 480, label: '8h' },
  { mins: 540, label: '9h' },
  { mins: 630, label: '10h30p' },
];

export const SleepQuickModal: React.FC<SleepQuickModalProps> = ({
  isOpen,
  todayStr,
  activeShiftMode,
  currentSleepMins,
  currentSleepSource,
  currentSleepWindowLabel,
  todaySleepRecord,
  defaultSleepMins,
  hasSchedulePlan,
  onSaveSleep,
  onClearTodayOverride,
  onClose,
}) => {
  const [inputMode, setInputMode] = useState<'DURATION' | 'CLOCK_RANGE'>('DURATION');
  const [durationMinsDraft, setDurationMinsDraft] = useState<number>(currentSleepMins || 450);
  const [sleepStartDraft, setSleepStartDraft] = useState<string>(
    todaySleepRecord?.startTime || (activeShiftMode === 'NIGHT' ? '08:00' : '22:30')
  );
  const [sleepEndDraft, setSleepEndDraft] = useState<string>(
    todaySleepRecord?.endTime || (activeShiftMode === 'NIGHT' ? '15:30' : '06:00')
  );

  useEffect(() => {
    if (!isOpen) return;
    setDurationMinsDraft(Math.max(30, Math.round(currentSleepMins || defaultSleepMins || 450)));
    if (todaySleepRecord?.startTime && todaySleepRecord?.endTime) {
      setSleepStartDraft(todaySleepRecord.startTime);
      setSleepEndDraft(todaySleepRecord.endTime);
    } else if (activeShiftMode === 'NIGHT') {
      setSleepStartDraft('08:00');
      setSleepEndDraft('15:30');
    } else {
      setSleepStartDraft('22:30');
      setSleepEndDraft('06:00');
    }
  }, [isOpen, currentSleepMins, defaultSleepMins, todaySleepRecord, activeShiftMode]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const computedRangeMins = computeWorkShiftDurationMins(sleepStartDraft, sleepEndDraft);
  const effectiveDurationMins =
    inputMode === 'CLOCK_RANGE'
      ? Math.max(30, Math.min(16 * 60, computedRangeMins || 420))
      : Math.max(30, Math.min(16 * 60, Math.round(durationMinsDraft || 420)));

  const handleSave = (scope: 'TODAY_ONLY' | 'DEFAULT_AND_SCHEDULE') => {
    onSaveSleep({
      scope,
      durationMins: effectiveDurationMins,
      startTime: inputMode === 'CLOCK_RANGE' ? sleepStartDraft : undefined,
      endTime: inputMode === 'CLOCK_RANGE' ? sleepEndDraft : undefined,
    });
    onClose();
  };

  return (
    <div
      className="zen-modal-backdrop"
      style={{ zIndex: 1040 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="zen-modal-panel" style={{ maxWidth: 560, width: '94%' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 12,
            marginBottom: 14,
          }}
        >
          <div>
            <span className="zen-tag-jade">🛏️ CHỈNH THỜI GIAN NGỦ ĐỘC LẬP</span>
            <h3 className="section-title" style={{ margin: '6px 0 2px', fontSize: 19 }}>
              🌙 Quản Lý Thời Gian Ngủ (Không Cần Vào Lịch AI)
            </h3>
          </div>
          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ padding: 6 }}
            onClick={onClose}
            title="Đóng (ESC)"
          >
            <X size={16} />
          </button>
        </div>

        {/* Current Sleep Status Banner */}
        <div className="sleep-modal-status-box">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <Moon size={16} color="#b39ddb" />
            <span>
              Hôm nay ({todayStr}) đang tính:{' '}
              <strong style={{ color: '#e1bee7', fontSize: 15 }}>
                {formatDurationHM(currentSleepMins)}
              </strong>
              {currentSleepWindowLabel ? ` (${currentSleepWindowLabel})` : ''}
            </span>
          </div>
          <div style={{ fontSize: 12, color: '#a8b5af', marginTop: 4 }}>
            Nguồn hiện tại:{' '}
            <strong>
              {currentSleepSource === 'OVERRIDE'
                ? 'Đã chỉnh riêng cho hôm nay'
                : currentSleepSource === 'AI_SCHEDULE'
                ? 'Đang lấy từ khung Ngủ trong Lịch AI'
                : `Mặc định (${formatDurationHM(defaultSleepMins)})`}
            </strong>
          </div>
        </div>

        {/* Input Mode Tabs */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 14 }}>
          <button
            type="button"
            className={`zen-btn ${inputMode === 'DURATION' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={() => setInputMode('DURATION')}
          >
            <Clock size={14} /> Nhập Số Tiếng &amp; Phút
          </button>
          <button
            type="button"
            className={`zen-btn ${inputMode === 'CLOCK_RANGE' ? 'zen-btn-seal' : 'zen-btn-outline'}`}
            style={{ padding: '6px 12px', fontSize: 12.5 }}
            onClick={() => setInputMode('CLOCK_RANGE')}
          >
            <Moon size={14} /> Nhập Giờ Đi Ngủ → Giờ Dậy (24h)
          </button>
        </div>

        {/* Input Body */}
        {inputMode === 'DURATION' ? (
          <div className="sleep-modal-input-card">
            <label className="zen-label" style={{ marginBottom: 8 }}>
              Tổng thời gian ngủ (Tiếng &amp; Phút):
            </label>
            <DurationHMInput
              valueMins={durationMinsDraft}
              minMins={30}
              maxHours={16}
              onChangeMins={setDurationMinsDraft}
            />

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
              <span style={{ fontSize: 12, color: '#9e9a8e', alignSelf: 'center' }}>
                Chọn nhanh:
              </span>
              {SLEEP_PRESETS.map((p) => (
                <button
                  key={p.mins}
                  type="button"
                  className={`pomo-preset-btn ${durationMinsDraft === p.mins ? 'active' : ''}`}
                  onClick={() => setDurationMinsDraft(p.mins)}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="sleep-modal-input-card">
            <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'center' }}>
              <div>
                <label className="zen-label">Giờ đi ngủ (24h)</label>
                <TimeHMInput
                  value={sleepStartDraft}
                  onChange={setSleepStartDraft}
                  ariaLabel="Giờ đi ngủ"
                />
              </div>
              <span style={{ fontSize: 18, color: '#7dbfa8', marginTop: 18 }}>&rarr;</span>
              <div>
                <label className="zen-label">Giờ thức dậy (24h)</label>
                <TimeHMInput
                  value={sleepEndDraft}
                  onChange={setSleepEndDraft}
                  ariaLabel="Giờ thức dậy"
                />
              </div>
              <div style={{ marginTop: 16 }}>
                <span className="hm-duration-preview-badge">
                  = {formatDurationHM(effectiveDurationMins)}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
              <span style={{ fontSize: 12, color: '#9e9a8e', alignSelf: 'center' }}>Mẫu ca:</span>
              {[
                { s: '22:30', e: '06:00', label: '☀️ 22:30→06:00 (7h30p)' },
                { s: '23:00', e: '06:00', label: '☀️ 23:00→06:00 (7h)' },
                { s: '00:00', e: '06:00', label: '☀️ 00:00→06:00 (6h)' },
                { s: '08:00', e: '15:30', label: '🌙 08:00→15:30 (7h30p)' },
                { s: '07:30', e: '14:30', label: '🌙 07:30→14:30 (7h)' },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  className="pomo-preset-btn"
                  onClick={() => {
                    setSleepStartDraft(preset.s);
                    setSleepEndDraft(preset.e);
                  }}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <div style={{ fontSize: 12, color: '#a8d8c6', marginTop: 10 }}>
          💡 Công thức Quỹ Thời Gian 24h sẽ trừ đúng{' '}
          <strong>{formatDurationHM(effectiveDurationMins)}</strong> thời gian ngủ ngay lập tức.
        </div>

        {/* Save Buttons */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginTop: 16,
            paddingTop: 12,
            borderTop: '1px solid rgba(255,255,255,0.08)',
          }}
        >
          {currentSleepSource === 'OVERRIDE' ? (
            <button
              type="button"
              className="zen-btn zen-btn-ghost"
              style={{ fontSize: 12, color: '#ffab91' }}
              onClick={() => {
                onClearTodayOverride();
                onClose();
              }}
            >
              <RotateCcw size={13} /> Bỏ chỉnh riêng hôm nay
            </button>
          ) : (
            <span />
          )}

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => handleSave('TODAY_ONLY')}
            >
              <Check size={14} /> Lưu Riêng Hôm Nay ({formatDurationHM(effectiveDurationMins)})
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              onClick={() => handleSave('DEFAULT_AND_SCHEDULE')}
            >
              <Sparkles size={14} />{' '}
              {hasSchedulePlan
                ? 'Đặt Mặc Định + Đồng Bộ Lịch AI'
                : 'Đặt Làm Mặc Định Hằng Ngày'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
