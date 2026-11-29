import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Eye, Moon, Play, Square, Volume2, VolumeX, Wind } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';

type WellnessTab = 'SLEEP' | 'BREATH' | 'HEALTH';

interface BreathProtocol {
  id: string;
  title: string;
  subtitle: string;
  phases: Array<{ label: string; secs: number; scale: number; color: string }>;
}

const BREATH_PROTOCOLS: BreathProtocol[] = [
  {
    id: 'box',
    title: 'Box Breathing (4-4-4-4)',
    subtitle: 'Bình tĩnh tức thì, tăng tập trung trước ca học / thi cử',
    phases: [
      { label: 'Hít vào chậm', secs: 4, scale: 1.32, color: '#4bf070' },
      { label: 'Giữ hơi', secs: 4, scale: 1.32, color: '#4dd0e1' },
      { label: 'Thở ra đều', secs: 4, scale: 0.78, color: '#f0c878' },
      { label: 'Giữ rỗng', secs: 4, scale: 0.78, color: '#ce93d8' },
    ],
  },
  {
    id: '478',
    title: 'Thở 4-7-8 (Hạ Nhịp Tim)',
    subtitle: 'Xả căng thẳng sâu & đi vào giấc ngủ nhanh trong 2 phút',
    phases: [
      { label: 'Hít vào bằng mũi', secs: 4, scale: 1.34, color: '#4bf070' },
      { label: 'Giữ hơi nhẹ nhàng', secs: 7, scale: 1.34, color: '#4dd0e1' },
      { label: 'Thở ra chậm qua miệng', secs: 8, scale: 0.75, color: '#f0c878' },
    ],
  },
  {
    id: 'pomo',
    title: 'Xả Não Giữa Pomodoro (4-2-6)',
    subtitle: 'Thư giãn hệ thần kinh phó giao cảm sau mỗi hiệp học sâu',
    phases: [
      { label: 'Hít sâu bụng phình', secs: 4, scale: 1.3, color: '#4bf070' },
      { label: 'Giữ nhẹ', secs: 2, scale: 1.3, color: '#81d4fa' },
      { label: 'Thở ra dài thả lỏng vai', secs: 6, scale: 0.78, color: '#ffb74d' },
    ],
  },
  {
    id: 'eye20',
    title: 'Nghỉ Mắt 20-20-20',
    subtitle: 'Nhìn xa khoảng 6 mét trong 20 giây để chống mỏi & cận mắt',
    phases: [
      { label: '👀 Nhìn ra xa 6m — Thả lỏng mắt', secs: 20, scale: 1.24, color: '#4dd0e1' },
      { label: '😌 Chớp mắt chậm 5 lần', secs: 5, scale: 0.85, color: '#4bf070' },
    ],
  },
];

function formatHM(totalMins: number): string {
  const norm = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(norm / 60);
  const m = norm % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function parseHM(hm: string): number {
  const [h, m] = hm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export const SleepBreathHealthTool: React.FC = () => {
  const [tab, setTab] = useState<WellnessTab>('SLEEP');

  // 1. Sleep 90-min cycles
  const [sleepMode, setSleepMode] = useState<'SLEEP_AT' | 'WAKE_AT'>('WAKE_AT');
  const [targetTime, setTargetTime] = useState('06:30');
  const [fallAsleepMins, setFallAsleepMins] = useState(15);

  const sleepResults = useMemo(() => {
    const baseMins = parseHM(targetTime);
    const cycles = [6, 5, 4, 3];
    return cycles.map((c) => {
      const totalSleepMins = c * 90;
      const computed =
        sleepMode === 'WAKE_AT'
          ? baseMins - totalSleepMins - fallAsleepMins
          : baseMins + fallAsleepMins + totalSleepMins;
      const hrs = Math.floor(totalSleepMins / 60);
      const mins = totalSleepMins % 60;
      const tag =
        c === 5
          ? '⭐ Tối ưu nhất (7h30)'
          : c === 6
          ? '💤 Hồi phục sâu (9h)'
          : c === 4
          ? '⚡ Tối thiểu tỉnh táo (6h)'
          : '🌙 Ngủ ngắn chống cháy (4h30)';
      return {
        cycles: c,
        timeStr: formatHM(computed),
        durationLabel: `${hrs}h${mins ? `${mins}p` : ''}`,
        tag,
        isOptimal: c === 5,
      };
    });
  }, [sleepMode, targetTime, fallAsleepMins]);

  // 2. Breathwork Runner
  const [protoId, setProtoId] = useState('box');
  const [breathRunning, setBreathRunning] = useState(false);
  const [phaseIdx, setPhaseIdx] = useState(0);
  const [secLeft, setSecLeft] = useState(4);
  const [cyclesDone, setCyclesDone] = useState(0);
  const [chimeEnabled, setChimeEnabled] = useState(true);

  const protocol = useMemo(
    () => BREATH_PROTOCOLS.find((p) => p.id === protoId) || BREATH_PROTOCOLS[0],
    [protoId]
  );

  useEffect(() => {
    setBreathRunning(false);
    setPhaseIdx(0);
    setSecLeft(protocol.phases[0].secs);
    setCyclesDone(0);
  }, [protocol]);

  useEffect(() => {
    if (!breathRunning) return;
    const id = window.setInterval(() => {
      setSecLeft((prev) => {
        if (prev > 1) return prev - 1;
        setPhaseIdx((pIdx) => {
          const nextIdx = (pIdx + 1) % protocol.phases.length;
          if (nextIdx === 0) setCyclesDone((c) => c + 1);
          if (chimeEnabled) soundEngine.playWoodenFish(0.35);
          setSecLeft(protocol.phases[nextIdx].secs);
          return nextIdx;
        });
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [breathRunning, protocol, chimeEnabled]);

  const currentPhase = protocol.phases[phaseIdx] || protocol.phases[0];

  // 3. Health BMI / BMR / TDEE / Water
  const [gender, setGender] = useState<'MALE' | 'FEMALE'>('MALE');
  const [age, setAge] = useState(24);
  const [heightCm, setHeightCm] = useState(172);
  const [weightKg, setWeightKg] = useState(65);
  const [activity, setActivity] = useState(1.375);

  const healthMetrics = useMemo(() => {
    const hM = Math.max(1, heightCm) / 100;
    const bmi = weightKg / (hM * hM);
    // WHO Asia-Pacific BMI thresholds (accurate for Vietnamese body frame)
    const bmiStatus =
      bmi < 18.5
        ? { label: 'Thiếu cân', color: '#64b5f6' }
        : bmi < 23
        ? { label: 'Cân đối lý tưởng (WHO Châu Á)', color: '#4bf070' }
        : bmi < 25
        ? { label: 'Thừa cân nhẹ', color: '#f0c878' }
        : { label: 'Béo phì / Cần giảm mỡ', color: '#ff6b6b' };

    const idealMin = 18.5 * hM * hM;
    const idealMax = 22.9 * hM * hM;

    // Mifflin-St Jeor BMR
    const bmr =
      gender === 'MALE'
        ? 10 * weightKg + 6.25 * heightCm - 5 * age + 5
        : 10 * weightKg + 6.25 * heightCm - 5 * age - 161;
    const tdee = bmr * activity;
    const waterLiters = Math.max(1.5, (weightKg * 0.035) + (activity >= 1.55 ? 0.5 : 0));
    const waterCups = Math.round((waterLiters * 1000) / 250);

    return { bmi, bmiStatus, idealMin, idealMax, bmr, tdee, waterLiters, waterCups };
  }, [gender, age, heightCm, weightKg, activity]);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'SLEEP' ? 'is-active' : ''}`}
          onClick={() => setTab('SLEEP')}
        >
          <Moon size={15} /> Chu Kỳ Giấc Ngủ 90 Phút
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'BREATH' ? 'is-active' : ''}`}
          onClick={() => setTab('BREATH')}
        >
          <Wind size={15} /> Nhịp Thở &amp; Nghỉ Mắt 20-20-20
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'HEALTH' ? 'is-active' : ''}`}
          onClick={() => setTab('HEALTH')}
        >
          <Activity size={15} /> BMI, TDEE &amp; Nước Uống
        </button>
      </div>

      {/* 1. SLEEP CYCLES */}
      {tab === 'SLEEP' && (
        <div className="ut-card">
          <div className="ut-split-2" style={{ alignItems: 'center' }}>
            <div>
              <h4 className="ut-section-title">😴 Tính Giờ Ngủ / Giờ Dậy Không Bị Uể Oải</h4>
              <p className="ut-muted-hint" style={{ marginBottom: 14 }}>
                Mỗi chu kỳ giấc ngủ dài khoảng <strong>90 phút</strong>. Thức dậy đúng cuối chu kỳ giúp đầu óc
                tỉnh táo ngay thay vì lờ đờ vì bị cắt ngang giấc ngủ sâu.
              </p>

              <div className="ut-seg-toggle">
                <button
                  type="button"
                  className={sleepMode === 'WAKE_AT' ? 'is-active' : ''}
                  onClick={() => setSleepMode('WAKE_AT')}
                >
                  ⏰ Tôi cần thức dậy lúc...
                </button>
                <button
                  type="button"
                  className={sleepMode === 'SLEEP_AT' ? 'is-active' : ''}
                  onClick={() => setSleepMode('SLEEP_AT')}
                >
                  🛏️ Tôi dự định đi ngủ lúc...
                </button>
              </div>

              <div className="ut-grid-2" style={{ marginTop: 14 }}>
                <div>
                  <label className="zen-label">
                    {sleepMode === 'WAKE_AT' ? 'Giờ phải thức dậy' : 'Giờ bắt đầu lên giường'}
                  </label>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="time"
                      className="zen-input ut-big-num-input"
                      value={targetTime}
                      onChange={(e) => setTargetTime(e.target.value)}
                    />
                    {sleepMode === 'SLEEP_AT' && (
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        onClick={() => {
                          const d = new Date();
                          setTargetTime(
                            `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
                          );
                        }}
                      >
                        Bây giờ
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <label className="zen-label">Thời gian chìm vào giấc ngủ: {fallAsleepMins} phút</label>
                  <input
                    type="range"
                    min={5}
                    max={35}
                    step={5}
                    value={fallAsleepMins}
                    onChange={(e) => setFallAsleepMins(Number(e.target.value))}
                    className="ut-range-slider"
                    style={{ marginTop: 12 }}
                  />
                </div>
              </div>
            </div>

            <div className="ut-col-stack">
              <span className="ut-field-label">
                {sleepMode === 'WAKE_AT'
                  ? `🌙 Bạn nên lên giường đi ngủ vào 1 trong các khung giờ vàng sau để dậy lúc ${targetTime}:`
                  : `☀️ Nếu lên giường lúc ${targetTime}, hãy đặt báo thức vào các khung giờ tỉnh táo sau:`}
              </span>
              <div className="ut-sleep-grid">
                {sleepResults.map((r) => (
                  <div key={r.cycles} className={`ut-sleep-tile ${r.isOptimal ? 'is-optimal' : ''}`}>
                    <div className="ut-sleep-time">{r.timeStr}</div>
                    <div className="ut-sleep-meta">
                      <strong>
                        {r.cycles} chu kỳ • {r.durationLabel}
                      </strong>
                      <span>{r.tag}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. BREATHWORK */}
      {tab === 'BREATH' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">🫁 Chọn Bài Tập Thở / Nghỉ Mắt</h4>
            <div className="ut-col-stack">
              {BREATH_PROTOCOLS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`ut-proto-btn ${protoId === p.id ? 'is-active' : ''}`}
                  onClick={() => setProtoId(p.id)}
                >
                  <div>
                    <strong>{p.title}</strong>
                    <span>{p.subtitle}</span>
                  </div>
                  {p.id === 'eye20' ? <Eye size={18} /> : <Wind size={18} />}
                </button>
              ))}
            </div>

            <div style={{ marginTop: 14, display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => {
                  if (!breathRunning && chimeEnabled) soundEngine.playWoodenFish(0.4);
                  setBreathRunning((v) => !v);
                }}
              >
                {breathRunning ? <Square size={15} /> : <Play size={15} />}{' '}
                {breathRunning ? 'Dừng lại' : 'Bắt đầu ngay'}
              </button>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => setChimeEnabled((v) => !v)}
              >
                {chimeEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}{' '}
                {chimeEnabled ? 'Chuông báo pha: Bật' : 'Chuông báo pha: Tắt'}
              </button>
            </div>
          </div>

          <div className="ut-card ut-breath-stage">
            <div className="ut-breath-orb-wrap">
              <div
                className="ut-breath-orb"
                style={{
                  transform: `scale(${breathRunning ? currentPhase.scale : 1})`,
                  borderColor: currentPhase.color,
                  boxShadow: breathRunning ? `0 0 42px ${currentPhase.color}55` : 'none',
                  transitionDuration: breathRunning ? `${Math.min(2.5, currentPhase.secs * 0.6)}s` : '0.4s',
                }}
              >
                <strong style={{ fontSize: 42, color: '#fff' }}>{secLeft}s</strong>
                <span style={{ fontSize: 14, fontWeight: 700, color: currentPhase.color }}>
                  {breathRunning ? currentPhase.label : 'Sẵn sàng'}
                </span>
              </div>
            </div>
            <div className="ut-breath-footer">
              <span>Đã hoàn thành: <strong>{cyclesDone} chu kỳ</strong></span>
              <span>•</span>
              <span>{protocol.title}</span>
            </div>
          </div>
        </div>
      )}

      {/* 3. HEALTH BMI/TDEE/WATER */}
      {tab === 'HEALTH' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">⚖️ Chỉ Số Cơ Thể Của Bạn</h4>
            <div className="ut-seg-toggle">
              <button
                type="button"
                className={gender === 'MALE' ? 'is-active' : ''}
                onClick={() => setGender('MALE')}
              >
                👨 Nam
              </button>
              <button
                type="button"
                className={gender === 'FEMALE' ? 'is-active' : ''}
                onClick={() => setGender('FEMALE')}
              >
                👩 Nữ
              </button>
            </div>
            <div className="ut-grid-3" style={{ marginTop: 12 }}>
              <div>
                <label className="zen-label">Tuổi</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  className="zen-input"
                  value={age}
                  onChange={(e) => setAge(Math.max(10, Number(e.target.value) || 20))}
                />
              </div>
              <div>
                <label className="zen-label">Chiều cao (cm)</label>
                <input
                  type="number"
                  min={100}
                  max={230}
                  className="zen-input"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Math.max(100, Number(e.target.value) || 170))}
                />
              </div>
              <div>
                <label className="zen-label">Cân nặng (kg)</label>
                <input
                  type="number"
                  min={30}
                  max={200}
                  className="zen-input"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Math.max(30, Number(e.target.value) || 60))}
                />
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <label className="zen-label">Mức độ vận động mỗi tuần</label>
              <select
                className="zen-input"
                value={activity}
                onChange={(e) => setActivity(Number(e.target.value))}
              >
                <option value={1.2}>Ít vận động (ngồi bàn làm việc / học nhiều)</option>
                <option value={1.375}>Vận động nhẹ (tập 1–3 buổi/tuần)</option>
                <option value={1.55}>Vận động vừa (tập thể dục 3–5 buổi/tuần)</option>
                <option value={1.725}>Vận động nặng (tập cường độ cao 6–7 buổi/tuần)</option>
              </select>
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">🩺 Kết Quả Phân Tích Sức Khỏe</h4>
            <div className="ut-kpi-grid">
              <div className="ut-kpi-box" style={{ borderColor: `${healthMetrics.bmiStatus.color}66` }}>
                <span>Chỉ số BMI (WHO Châu Á)</span>
                <strong style={{ color: healthMetrics.bmiStatus.color }}>
                  {healthMetrics.bmi.toFixed(1)}
                </strong>
                <small style={{ color: healthMetrics.bmiStatus.color }}>
                  {healthMetrics.bmiStatus.label}
                </small>
              </div>
              <div className="ut-kpi-box is-green">
                <span>💧 Nước nên uống / ngày</span>
                <strong>{healthMetrics.waterLiters.toFixed(1)} Lít</strong>
                <small>≈ {healthMetrics.waterCups} cốc (250ml)</small>
              </div>
              <div className="ut-kpi-box">
                <span>BMR (Năng lượng nền)</span>
                <strong>{Math.round(healthMetrics.bmr).toLocaleString('vi-VN')} kcal</strong>
              </div>
              <div className="ut-kpi-box is-highlight">
                <span>TDEE (Giữ cân hiện tại)</span>
                <strong>{Math.round(healthMetrics.tdee).toLocaleString('vi-VN')} kcal</strong>
              </div>
            </div>

            <div className="ut-breakdown-list" style={{ marginTop: 14 }}>
              <div className="ut-bd-row">
                <span>🎯 Cân nặng lý tưởng cho chiều cao {heightCm}cm</span>
                <strong>
                  {healthMetrics.idealMin.toFixed(1)} – {healthMetrics.idealMax.toFixed(1)} kg
                </strong>
              </div>
              <div className="ut-bd-row">
                <span>🔥 Giảm mỡ lành mạnh (−400 kcal/ngày)</span>
                <strong>{Math.round(healthMetrics.tdee - 400).toLocaleString('vi-VN')} kcal/ngày</strong>
              </div>
              <div className="ut-bd-row">
                <span>💪 Tăng cơ sạch (+300 kcal/ngày)</span>
                <strong>{Math.round(healthMetrics.tdee + 300).toLocaleString('vi-VN')} kcal/ngày</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
