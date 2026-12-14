import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  Dumbbell,
  Flame,
  Info,
  Plus,
  Scale,
  Search,
  Settings2,
  Star,
  Timer,
  Trophy,
  Upload,
  Wind,
} from 'lucide-react';
import {
  BodyMetricRecord,
  ExerciseDifficulty,
  ExerciseEquipment,
  ExerciseMovementPattern,
  FitnessExercise,
  FitnessHubData,
  MuscleGroupId,
} from '../types/models';
import {
  DIFFICULTY_META,
  EQUIPMENT_META,
  MUSCLE_GROUPS_11,
  MUSCLE_GROUP_MAP,
  PATTERN_META,
} from '../data/fitnessData';
import {
  ExercisePersonalRecord,
  formatWeightDisplay,
} from '../services/fitnessEngine';
import { Exercise3DAnimator } from './Exercise3DAnimator';
import { ZenModal } from './ZenModal';

/* ============================================================================
   1. EXERCISE DETAIL MODAL
   ============================================================================ */
interface ExerciseDetailModalProps {
  exercise: FitnessExercise | null;
  weightUnit: 'kg' | 'lb';
  pr?: ExercisePersonalRecord;
  isFavorite: boolean;
  isInChecklist: boolean;
  hasActiveWorkout: boolean;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
  onToggleChecklist: (muscleId: MuscleGroupId, exerciseId: string) => void;
  onAddToWorkout: (exercise: FitnessExercise) => void;
  onSelectMuscle: (muscleId: MuscleGroupId) => void;
}

export const ExerciseDetailModal: React.FC<ExerciseDetailModalProps> = ({
  exercise,
  weightUnit,
  pr,
  isFavorite,
  isInChecklist,
  hasActiveWorkout,
  onClose,
  onToggleFavorite,
  onToggleChecklist,
  onAddToWorkout,
  onSelectMuscle,
}) => {
  if (!exercise) return null;
  const primarySpec = MUSCLE_GROUP_MAP[exercise.primaryMuscle];
  const eqMeta = EQUIPMENT_META[exercise.equipment];
  const diffMeta = DIFFICULTY_META[exercise.difficulty];
  const patMeta = PATTERN_META[exercise.pattern];

  return (
    <ZenModal
      isOpen={Boolean(exercise)}
      onClose={onClose}
      size="lg"
      kicker={`#${primarySpec.order} ${primarySpec.nameVi.toUpperCase()} • ${exercise.subPartLabel.toUpperCase()}`}
      title={exercise.nameVi}
      subtitle={`${exercise.nameEn} • ${eqMeta.icon} ${eqMeta.label} • ${exercise.recommendedSetsReps}`}
      icon={<Dumbbell size={20} style={{ color: primarySpec.color }} />}
      headerRight={
        <button
          type="button"
          className={`fit-icon-btn ${isFavorite ? 'is-fav' : ''}`}
          onClick={() => onToggleFavorite(exercise.id)}
          title={isFavorite ? 'Bỏ yêu thích' : 'Lưu bài tập yêu thích'}
        >
          <Star size={16} fill={isFavorite ? '#FACC15' : 'none'} />
        </button>
      }
      footer={
        <div className="fit-modal-footer-row">
          <button
            type="button"
            className={`zen-btn ${isInChecklist ? 'zen-btn-outline' : 'zen-btn-ghost'}`}
            onClick={() => onToggleChecklist(exercise.primaryMuscle, exercise.id)}
          >
            <CheckCircle2 size={15} />
            {isInChecklist ? 'Đã có trong Checklist 11 nhóm' : '+ Gắn vào Checklist 11 nhóm'}
          </button>
          <button
            type="button"
            className="zen-btn zen-btn-primary"
            onClick={() => {
              onAddToWorkout(exercise);
              onClose();
            }}
          >
            <Plus size={15} />
            {hasActiveWorkout ? 'Thêm vào buổi đang tập' : 'Bắt đầu tập bài này ngay'}
          </button>
        </div>
      }
    >
      {/* Interactive 3D Exercise Animation Studio */}
      <div style={{ marginBottom: 14 }}>
        <Exercise3DAnimator exercise={exercise} height={315} />
      </div>

      {/* Top Tags & PR Row */}
      <div className="fit-detail-badges-row">
        <span
          className="fit-pill-badge"
          style={{ borderColor: primarySpec.color, color: primarySpec.color }}
        >
          Nhóm chính: {primarySpec.nameVi}
        </span>
        <span className="fit-pill-badge" style={{ borderColor: diffMeta.color, color: diffMeta.color }}>
          Độ khó: {diffMeta.label}
        </span>
        <span className="fit-pill-badge" style={{ borderColor: patMeta.color, color: patMeta.color }}>
          Chuyển động: {patMeta.label}
        </span>
        <span className="fit-pill-badge">
          <Timer size={12} /> Nghỉ: {exercise.restSeconds}s
        </span>
        {exercise.isHomeFriendly && (
          <span className="fit-pill-badge is-home">🏠 Tập tại nhà được</span>
        )}
        {exercise.isVideoFeatured && (
          <span className="fit-pill-badge is-video">🎬 Bài chuẩn trong Video</span>
        )}
      </div>

      {/* Personal Record Banner if logged */}
      {pr && (
        <div className="fit-detail-pr-strip">
          <div className="fit-detail-pr-item">
            <Trophy size={15} color="#FACC15" />
            <span>
              Kỷ lục (PR): <strong>{formatWeightDisplay(pr.maxWeightKg, weightUnit)}</strong> ×{' '}
              <strong>{pr.bestRepsAtMax} reps</strong>
              {pr.estimated1RmKg > 0 && (
                <> (Ước tính 1RM: <strong>{formatWeightDisplay(pr.estimated1RmKg, weightUnit)}</strong>)</>
              )}
            </span>
          </div>
          <span className="fit-detail-pr-sub">
            Lần gần nhất ({pr.lastDate}): {formatWeightDisplay(pr.lastWeightKg, weightUnit)} × {pr.lastReps} • Tổng {pr.totalSetsAllTime} hiệp
          </span>
        </div>
      )}

      {/* Why It Works (Biomechanics Insight) */}
      <div className="fit-detail-section is-highlight">
        <h4>
          <Info size={15} color={primarySpec.color} /> Tại sao bài tập này hiệu quả? (Cơ sinh học)
        </h4>
        <p>{exercise.whyItWorks}</p>
      </div>

      {/* Step-by-step Form Cues */}
      <div className="fit-detail-section">
        <h4>
          <CheckCircle2 size={15} color="#4ADE80" /> Kỹ thuật chuẩn từng bước (Form Cues)
        </h4>
        <ul className="fit-cue-list">
          {exercise.formCues.map((cue, idx) => (
            <li key={idx}>
              <span className="fit-cue-num">{idx + 1}</span>
              <span>{cue}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Breathing & Common Mistakes 2-col */}
      <div className="fit-detail-two-col">
        <div className="fit-detail-section is-warning">
          <h4>
            <AlertTriangle size={15} color="#F87171" /> Lỗi sai cần tránh
          </h4>
          <ul className="fit-mistake-list">
            {exercise.commonMistakes.map((m, idx) => (
              <li key={idx}>{m}</li>
            ))}
          </ul>
        </div>
        <div className="fit-detail-section is-breath">
          <h4>
            <Wind size={15} color="#38BDF8" /> Nhịp hít thở chuẩn
          </h4>
          <p>{exercise.breathingCue}</p>
          {exercise.secondaryMuscles.length > 0 && (
            <div className="fit-secondary-muscles-box">
              <span className="fit-sec-label">Nhóm cơ phối hợp (+0.5 hiệp quy đổi):</span>
              <div className="fit-sec-chips">
                {exercise.secondaryMuscles.map((mid) => {
                  const s = MUSCLE_GROUP_MAP[mid];
                  if (!s) return null;
                  return (
                    <button
                      key={mid}
                      type="button"
                      className="fit-sec-chip"
                      style={{ borderColor: s.color, color: s.color }}
                      onClick={() => {
                        onSelectMuscle(mid);
                        onClose();
                      }}
                    >
                      #{s.order} {s.nameVi.split(' (')[0]}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </ZenModal>
  );
};

/* ============================================================================
   2. EXERCISE PICKER MODAL (Add to Workout or Checklist)
   ============================================================================ */
interface ExercisePickerModalProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  exercises: FitnessExercise[];
  initialMuscle?: MuscleGroupId | 'ALL';
  selectedIds?: string[];
  onSelect: (exercise: FitnessExercise) => void;
  onClose: () => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  title,
  subtitle,
  exercises,
  initialMuscle = 'ALL',
  selectedIds = [],
  onSelect,
  onClose,
}) => {
  const [query, setQuery] = useState('');
  const [muscleFilter, setMuscleFilter] = useState<MuscleGroupId | 'ALL'>(initialMuscle);

  React.useEffect(() => {
    if (isOpen) {
      setQuery('');
      setMuscleFilter(initialMuscle);
    }
  }, [isOpen, initialMuscle]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return exercises.filter((ex) => {
      if (muscleFilter !== 'ALL' && ex.primaryMuscle !== muscleFilter) return false;
      if (!q) return true;
      const spec = MUSCLE_GROUP_MAP[ex.primaryMuscle];
      return (
        ex.nameVi.toLowerCase().includes(q) ||
        ex.nameEn.toLowerCase().includes(q) ||
        ex.subPartLabel.toLowerCase().includes(q) ||
        spec.nameVi.toLowerCase().includes(q) ||
        spec.nameEn.toLowerCase().includes(q)
      );
    });
  }, [exercises, muscleFilter, query]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  return (
    <ZenModal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      kicker="CHỌN BÀI TẬP"
      title={title}
      subtitle={subtitle}
      icon={<Dumbbell size={18} color="#FF9F43" />}
    >
      <div className="fit-picker-controls">
        <div className="fit-search-input-wrap">
          <Search size={15} />
          <input
            type="text"
            className="fit-search-input"
            placeholder="Tìm bài tập (VD: Lateral Raise, Squat, RDL, Tay sau, Đùi sau...)"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            autoFocus
          />
        </div>
        <div className="fit-picker-muscle-chips">
          <button
            type="button"
            className={`fit-chip-btn ${muscleFilter === 'ALL' ? 'is-active' : ''}`}
            onClick={() => setMuscleFilter('ALL')}
          >
            Tất cả (11 nhóm)
          </button>
          {MUSCLE_GROUPS_11.map((m) => (
            <button
              key={m.id}
              type="button"
              className={`fit-chip-btn ${muscleFilter === m.id ? 'is-active' : ''}`}
              style={
                muscleFilter === m.id
                  ? { borderColor: m.color, color: '#fff', background: `${m.color}28` }
                  : undefined
              }
              onClick={() => setMuscleFilter(m.id)}
            >
              <span className="fit-chip-dot" style={{ background: m.color }} />
              {m.nameVi.split(' (')[0]}
            </button>
          ))}
        </div>
      </div>

      <div className="fit-picker-list">
        {filtered.map((ex) => {
          const spec = MUSCLE_GROUP_MAP[ex.primaryMuscle];
          const isChosen = selectedSet.has(ex.id);
          return (
            <button
              key={ex.id}
              type="button"
              className={`fit-picker-row ${isChosen ? 'is-selected' : ''}`}
              onClick={() => onSelect(ex)}
            >
              <div className="fit-picker-row-left">
                <span className="fit-picker-dot" style={{ background: spec.color }} />
                <div>
                  <div className="fit-picker-name">
                    {ex.nameVi} <span className="fit-picker-en">({ex.nameEn})</span>
                  </div>
                  <div className="fit-picker-meta">
                    #{spec.order} {spec.nameVi.split(' (')[0]} • {ex.subPartLabel} •{' '}
                    {EQUIPMENT_META[ex.equipment].label}
                    {ex.isHomeFriendly ? ' • 🏠 Tại nhà' : ''}
                  </div>
                </div>
              </div>
              <span className="fit-picker-action">
                {isChosen ? (
                  <>
                    <Check size={14} /> Đã chọn
                  </>
                ) : (
                  <>
                    <Plus size={14} /> Thêm
                  </>
                )}
              </span>
            </button>
          );
        })}
        {filtered.length === 0 && (
          <div className="fit-empty-note">Không tìm thấy bài tập nào khớp từ khóa "{query}".</div>
        )}
      </div>
    </ZenModal>
  );
};

/* ============================================================================
   3. CREATE CUSTOM EXERCISE MODAL
   ============================================================================ */
interface CustomExerciseModalProps {
  isOpen: boolean;
  defaultMuscle: MuscleGroupId;
  onSave: (exercise: FitnessExercise) => void;
  onClose: () => void;
}

export const CustomExerciseModal: React.FC<CustomExerciseModalProps> = ({
  isOpen,
  defaultMuscle,
  onSave,
  onClose,
}) => {
  const [nameVi, setNameVi] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [primaryMuscle, setPrimaryMuscle] = useState<MuscleGroupId>(defaultMuscle);
  const [subPartLabel, setSubPartLabel] = useState('');
  const [equipment, setEquipment] = useState<ExerciseEquipment>('DUMBBELL');
  const [pattern, setPattern] = useState<ExerciseMovementPattern>('PUSH');
  const [difficulty, setDifficulty] = useState<ExerciseDifficulty>('BEGINNER');
  const [recommendedSetsReps, setRecommendedSetsReps] = useState('3 hiệp × 10–12 reps');
  const [restSeconds, setRestSeconds] = useState(75);
  const [whyItWorks, setWhyItWorks] = useState('');
  const [cuesText, setCuesText] = useState('');
  const [isHomeFriendly, setIsHomeFriendly] = useState(true);

  React.useEffect(() => {
    if (isOpen) {
      setNameVi('');
      setNameEn('');
      setPrimaryMuscle(defaultMuscle);
      setSubPartLabel('');
      setWhyItWorks('');
      setCuesText('');
    }
  }, [isOpen, defaultMuscle]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameVi.trim()) return;
    const cues = cuesText
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);

    const created: FitnessExercise = {
      id: `ex-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      nameVi: nameVi.trim(),
      nameEn: nameEn.trim() || nameVi.trim(),
      primaryMuscle,
      secondaryMuscles: [],
      subPartLabel: subPartLabel.trim() || 'Bài tập cá nhân',
      equipment,
      pattern,
      difficulty,
      recommendedSetsReps: recommendedSetsReps.trim() || '3 hiệp × 10–12 reps',
      restSeconds: Math.max(15, Math.min(300, Number(restSeconds) || 75)),
      whyItWorks:
        whyItWorks.trim() ||
        `Bài tập tùy biến cho nhóm cơ ${MUSCLE_GROUP_MAP[primaryMuscle].nameVi}.`,
      formCues: cues.length > 0 ? cues : ['Giữ cột sống trung lập, kiểm soát tốc độ hạ tạ 2–3 giây.'],
      commonMistakes: ['Tránh chọn mức tạ vượt kiểm soát làm hỏng kỹ thuật.'],
      breathingCue: 'Thở ra khi dùng lực (pha co cơ), hít vào khi hạ tạ.',
      isHomeFriendly,
      isCustom: true,
      createdAt: Date.now(),
    };
    onSave(created);
    onClose();
  };

  return (
    <ZenModal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      kicker="THƯ VIỆN CÁ NHÂN"
      title="Thêm Bài Tập Mới"
      subtitle="Bổ sung bài tập yêu thích của riêng bạn vào kho 11 nhóm cơ"
      icon={<Plus size={18} color="#FF9F43" />}
      footer={
        <div className="fit-modal-footer-row">
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button
            type="submit"
            form="fit-custom-ex-form"
            className="zen-btn zen-btn-primary"
            disabled={!nameVi.trim()}
          >
            <Check size={15} /> Lưu Bài Tập
          </button>
        </div>
      }
    >
      <form id="fit-custom-ex-form" onSubmit={handleSubmit} className="fit-form-stack">
        <div className="fit-form-grid-2">
          <label className="fit-field">
            <span>Tên bài tập (Tiếng Việt) *</span>
            <input
              type="text"
              required
              placeholder="VD: Hít đất kê chân cao"
              value={nameVi}
              onChange={(e) => setNameVi(e.target.value)}
            />
          </label>
          <label className="fit-field">
            <span>Tên tiếng Anh (Tùy chọn)</span>
            <input
              type="text"
              placeholder="VD: Decline Push-Up"
              value={nameEn}
              onChange={(e) => setNameEn(e.target.value)}
            />
          </label>
        </div>

        <div className="fit-form-grid-2">
          <label className="fit-field">
            <span>Nhóm cơ chính (1 trong 11 nhóm)</span>
            <select
              value={primaryMuscle}
              onChange={(e) => setPrimaryMuscle(e.target.value as MuscleGroupId)}
            >
              {MUSCLE_GROUPS_11.map((m) => (
                <option key={m.id} value={m.id}>
                  #{m.order} {m.nameVi} ({m.nameEn})
                </option>
              ))}
            </select>
          </label>
          <label className="fit-field">
            <span>Phần cơ / Bó cơ tác động</span>
            <input
              type="text"
              placeholder="VD: Ngực Trên, Delta Giữa..."
              value={subPartLabel}
              onChange={(e) => setSubPartLabel(e.target.value)}
            />
          </label>
        </div>

        <div className="fit-form-grid-3">
          <label className="fit-field">
            <span>Dụng cụ</span>
            <select
              value={equipment}
              onChange={(e) => setEquipment(e.target.value as ExerciseEquipment)}
            >
              {(Object.keys(EQUIPMENT_META) as ExerciseEquipment[]).map((k) => (
                <option key={k} value={k}>
                  {EQUIPMENT_META[k].label}
                </option>
              ))}
            </select>
          </label>
          <label className="fit-field">
            <span>Kiểu chuyển động</span>
            <select
              value={pattern}
              onChange={(e) => setPattern(e.target.value as ExerciseMovementPattern)}
            >
              {(Object.keys(PATTERN_META) as ExerciseMovementPattern[]).map((k) => (
                <option key={k} value={k}>
                  {PATTERN_META[k].label}
                </option>
              ))}
            </select>
          </label>
          <label className="fit-field">
            <span>Độ khó</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as ExerciseDifficulty)}
            >
              {(Object.keys(DIFFICULTY_META) as ExerciseDifficulty[]).map((k) => (
                <option key={k} value={k}>
                  {DIFFICULTY_META[k].label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="fit-form-grid-2">
          <label className="fit-field">
            <span>Gợi ý Hiệp × Reps</span>
            <input
              type="text"
              value={recommendedSetsReps}
              onChange={(e) => setRecommendedSetsReps(e.target.value)}
            />
          </label>
          <label className="fit-field">
            <span>Thời gian nghỉ giữa hiệp (giây)</span>
            <input
              type="number"
              min={15}
              max={300}
              value={restSeconds}
              onChange={(e) => setRestSeconds(Number(e.target.value))}
            />
          </label>
        </div>

        <label className="fit-field">
          <span>Ghi chú cơ sinh học / Lý do chọn bài</span>
          <textarea
            rows={2}
            placeholder="Bài này đánh vào phần nào và lưu ý quan trọng..."
            value={whyItWorks}
            onChange={(e) => setWhyItWorks(e.target.value)}
          />
        </label>

        <label className="fit-field">
          <span>Các bước kỹ thuật (mỗi dòng 1 ý)</span>
          <textarea
            rows={3}
            placeholder={'Giữ thẳng lưng\nHạ chậm 2 giây...'}
            value={cuesText}
            onChange={(e) => setCuesText(e.target.value)}
          />
        </label>

        <label className="fit-checkbox-row">
          <input
            type="checkbox"
            checked={isHomeFriendly}
            onChange={(e) => setIsHomeFriendly(e.target.checked)}
          />
          <span>🏠 Có thể tập tại nhà (không cần máy phòng Gym)</span>
        </label>
      </form>
    </ZenModal>
  );
};

/* ============================================================================
   4. BODY METRICS MODAL (Weight / Body Fat % / Waist for Abs Visibility)
   ============================================================================ */
interface BodyMetricModalProps {
  isOpen: boolean;
  todayStr: string;
  onSave: (record: BodyMetricRecord) => void;
  onClose: () => void;
}

export const BodyMetricModal: React.FC<BodyMetricModalProps> = ({
  isOpen,
  todayStr,
  onSave,
  onClose,
}) => {
  const [weightKg, setWeightKg] = useState('');
  const [bodyFatPct, setBodyFatPct] = useState('');
  const [waistCm, setWaistCm] = useState('');
  const [note, setNote] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setWeightKg('');
      setBodyFatPct('');
      setWaistCm('');
      setNote('');
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const w = parseFloat(weightKg);
    const bf = parseFloat(bodyFatPct);
    const wst = parseFloat(waistCm);
    if (!Number.isFinite(w) && !Number.isFinite(bf) && !Number.isFinite(wst)) return;

    onSave({
      id: `bm-${Date.now()}`,
      date: todayStr,
      weightKg: Number.isFinite(w) ? Math.round(w * 10) / 10 : undefined,
      bodyFatPct: Number.isFinite(bf) ? Math.round(bf * 10) / 10 : undefined,
      waistCm: Number.isFinite(wst) ? Math.round(wst * 10) / 10 : undefined,
      note: note.trim() || undefined,
      createdAt: Date.now(),
    });
    onClose();
  };

  return (
    <ZenModal
      isOpen={isOpen}
      onClose={onClose}
      size="sm"
      kicker="CHỈ SỐ HÌNH THỂ & LỘ 6 MÚI"
      title="Ghi Nhận Chỉ Số Cơ Thể"
      subtitle="Xây cơ bằng tập luyện — lộ 6 múi bằng theo dõi cân nặng, mỡ cơ thể & vòng eo"
      icon={<Scale size={18} color="#38BDF8" />}
      footer={
        <div className="fit-modal-footer-row">
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            Hủy
          </button>
          <button type="submit" form="fit-body-metric-form" className="zen-btn zen-btn-primary">
            <Check size={15} /> Lưu Chỉ Số
          </button>
        </div>
      }
    >
      <form id="fit-body-metric-form" onSubmit={handleSubmit} className="fit-form-stack">
        <div className="fit-form-grid-3">
          <label className="fit-field">
            <span>Cân nặng (kg)</span>
            <input
              type="number"
              step="0.1"
              min={25}
              max={250}
              placeholder="68.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
            />
          </label>
          <label className="fit-field">
            <span>Mỡ cơ thể (%)</span>
            <input
              type="number"
              step="0.1"
              min={3}
              max={60}
              placeholder="15.0"
              value={bodyFatPct}
              onChange={(e) => setBodyFatPct(e.target.value)}
            />
          </label>
          <label className="fit-field">
            <span>Vòng eo (cm)</span>
            <input
              type="number"
              step="0.5"
              min={45}
              max={180}
              placeholder="78"
              value={waistCm}
              onChange={(e) => setWaistCm(e.target.value)}
            />
          </label>
        </div>
        <label className="fit-field">
          <span>Ghi chú (VD: Đang siết mỡ / tăng cơ sạch)</span>
          <input
            type="text"
            placeholder="Đo buổi sáng lúc đói..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </label>
      </form>
    </ZenModal>
  );
};

/* ============================================================================
   5. SETTINGS, WEEKLY SET TARGETS & BACKUP MODAL
   ============================================================================ */
interface FitnessSettingsModalProps {
  isOpen: boolean;
  data: FitnessHubData;
  onUpdateData: (updater: (prev: FitnessHubData) => FitnessHubData) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onClose: () => void;
}

export const FitnessSettingsModal: React.FC<FitnessSettingsModalProps> = ({
  isOpen,
  data,
  onUpdateData,
  onExportJson,
  onImportJson,
  onClose,
}) => {
  return (
    <ZenModal
      isOpen={isOpen}
      onClose={onClose}
      size="md"
      kicker="CẤU HÌNH THỂ HÌNH 11 NHÓM CƠ"
      title="Mục Tiêu Hiệp Tuần & Tùy Chỉnh"
      subtitle="Đặt số hiệp mục tiêu mỗi tuần (chuẩn khoa học 8–16 hiệp/nhóm) để Bản Đồ Nhiệt chấm điểm chính xác"
      icon={<Settings2 size={18} color="#FF9F43" />}
    >
      <div className="fit-form-stack">
        {/* Unit & Monk Sync */}
        <div className="fit-settings-top-box">
          <div className="fit-settings-row">
            <div>
              <strong>Đơn vị trọng lượng tạ</strong>
              <p>Hiển thị khối lượng tạ theo Kilogram (kg) hoặc Pound (lb).</p>
            </div>
            <div className="fit-seg-toggle">
              <button
                type="button"
                className={data.weightUnit === 'kg' ? 'is-active' : ''}
                onClick={() => onUpdateData((prev) => ({ ...prev, weightUnit: 'kg' }))}
              >
                KG
              </button>
              <button
                type="button"
                className={data.weightUnit === 'lb' ? 'is-active' : ''}
                onClick={() => onUpdateData((prev) => ({ ...prev, weightUnit: 'lb' }))}
              >
                LB
              </button>
            </div>
          </div>

          <label className="fit-checkbox-row" style={{ marginTop: 10 }}>
            <input
              type="checkbox"
              checked={data.syncToMonkTimeAudit !== false}
              onChange={(e) =>
                onUpdateData((prev) => ({ ...prev, syncToMonkTimeAudit: e.target.checked }))
              }
            />
            <span>
              ⛰️ Tự động ghi nhận thời gian buổi tập vào <strong>Quỹ Thời Gian (Sức Khỏe)</strong> của Lên Núi
            </span>
          </label>
        </div>

        {/* 11 Muscle Weekly Targets */}
        <div className="fit-targets-grid">
          {MUSCLE_GROUPS_11.map((m) => {
            const val = data.weeklyTargets?.[m.id] ?? m.defaultWeeklyTargetSets;
            return (
              <div key={m.id} className="fit-target-item">
                <div className="fit-target-label">
                  <span className="fit-chip-dot" style={{ background: m.color }} />
                  <span>
                    #{m.order} {m.nameVi.split(' (')[0]}
                  </span>
                </div>
                <div className="fit-target-input-wrap">
                  <input
                    type="number"
                    min={4}
                    max={30}
                    value={val}
                    onChange={(e) => {
                      const n = Math.max(4, Math.min(30, Number(e.target.value) || m.defaultWeeklyTargetSets));
                      onUpdateData((prev) => ({
                        ...prev,
                        weeklyTargets: { ...(prev.weeklyTargets || {}), [m.id]: n },
                      }));
                    }}
                  />
                  <span>hiệp/tuần</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* JSON Backup / Import */}
        <div className="fit-backup-strip">
          <button type="button" className="zen-btn zen-btn-outline" onClick={onExportJson}>
            <Download size={14} /> Xuất Sao Lưu JSON Thể Hình
          </button>
          <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer' }}>
            <Upload size={14} /> Nhập File JSON
            <input
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) onImportJson(file);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </div>
    </ZenModal>
  );
};

/* ============================================================================
   6. QUICK REST TIMER FLOATING BAR HELPER (Inline component inside Workout tab)
   ============================================================================ */
export const QuickWorkoutTipBanner: React.FC<{ text: string }> = ({ text }) => (
  <div className="fit-quick-tip-banner">
    <Flame size={14} color="#FF9F43" />
    <span>{text}</span>
  </div>
);
