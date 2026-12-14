import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  Box,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Film,
  Flame,
  Home,
  Info,
  Layers,
  Play,
  Plus,
  RefreshCw,
  Scale,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  Square,
  Star,
  Target,
  Timer,
  Trash2,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ActiveWorkoutDraft,
  BodyMetricRecord,
  ExerciseEquipment,
  FitnessExercise,
  FitnessHubData,
  MuscleGroupId,
  WorkoutSessionLog,
} from '../types/models';
import {
  DIFFICULTY_META,
  EQUIPMENT_META,
  MUSCLE_GROUPS_11,
  MUSCLE_GROUP_MAP,
  WEEKLY_SPLIT_PRESETS,
  WORKOUT_TEMPLATES,
  WorkoutTemplate,
} from '../data/fitnessData';
import {
  buildNeglectedRescueDraft,
  buildSingleMuscleDraft,
  buildWorkoutDraftFromTemplate,
  computeBodyBalanceDiagnostics,
  computeExercisePersonalRecords,
  computeFitnessRpgRank,
  computeMusclePeriodStats,
  createExerciseLogItem,
  finalizeWorkoutSession,
  formatVolumeDisplay,
  formatWeightDisplay,
  getAllExercises,
  getTemplateById,
  getWeekdayViLabel,
  normalizeFitnessHubData,
} from '../services/fitnessEngine';
import { BodyMapDisplayMode, MuscleBodyMapSvg } from '../components/MuscleBodyMapSvg';
import { HumanBody3DViewer } from '../components/HumanBody3DViewer';
import { Exercise3DAnimator } from '../components/Exercise3DAnimator';
import {
  BodyMetricModal,
  CustomExerciseModal,
  ExerciseDetailModal,
  ExercisePickerModal,
  FitnessSettingsModal,
  QuickWorkoutTipBanner,
} from '../components/FitnessModals';
import { soundEngine } from '../utils/soundEngine';

export type FitnessSubTab = 'ANATOMY' | 'EXERCISES' | 'WORKOUT' | 'AUDIT' | 'PROGRESS';

interface FitnessHubViewProps {
  data: FitnessHubData;
  todayStr: string;
  initialSubTab?: FitnessSubTab;
  initialMuscleId?: MuscleGroupId | null;
  onUpdateData: (updater: (prev: FitnessHubData) => FitnessHubData) => void;
  onStartWorkoutPomodoro: (title: string, mins: number, notes: string) => void;
  onLogWorkoutToMonkAudit?: (
    title: string,
    startedAt: number,
    finishedAt: number,
    durationMins: number
  ) => void;
  onShowMessage: (title: string, msg: string, type?: 'danger' | 'info' | 'seal') => void;
}

function formatSecondsMMSS(totalSecs: number): string {
  const safe = Math.max(0, Math.floor(totalSecs));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const FitnessHubView: React.FC<FitnessHubViewProps> = ({
  data,
  todayStr,
  initialSubTab,
  initialMuscleId,
  onUpdateData,
  onStartWorkoutPomodoro,
  onLogWorkoutToMonkAudit,
  onShowMessage,
}) => {
  const [subTab, setSubTab] = useState<FitnessSubTab>(initialSubTab || 'ANATOMY');
  const [selectedMuscle, setSelectedMuscle] = useState<MuscleGroupId>(
    initialMuscleId || 'shoulders'
  );
  const [bodyMapMode, setBodyMapMode] = useState<BodyMapDisplayMode>('ANATOMY');
  const [bodyDimension, setBodyDimension] = useState<'3D' | '2D'>('3D');
  const [heatmapRangeDays, setHeatmapRangeDays] = useState<7 | 30 | 90>(7);
  const [anatomyDemoExId, setAnatomyDemoExId] = useState<string | null>(null);
  const [live3dWorkoutExId, setLive3dWorkoutExId] = useState<string | null>(null);
  const [libraryPreviewEx, setLibraryPreviewEx] = useState<FitnessExercise | null>(null);

  // Exercise Library filters
  const [exSearch, setExSearch] = useState('');
  const [exMuscleFilter, setExMuscleFilter] = useState<MuscleGroupId | 'ALL'>('ALL');
  const [exEquipmentFilter, setExEquipmentFilter] = useState<
    ExerciseEquipment | 'ALL' | 'HOME' | 'VIDEO' | 'FAV'
  >('ALL');
  const exSearchRef = useRef<HTMLInputElement | null>(null);

  // Workout Templates filter
  const [templateSplitFilter, setTemplateSplitFilter] = useState<
    'ALL' | 'UPPER_LOWER' | 'PPL' | 'FULL_BODY' | 'HOME'
  >('ALL');

  // Active Workout live timers
  const [workoutNowMs, setWorkoutNowMs] = useState(() => Date.now());
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTotalSeconds, setRestTotalSeconds] = useState<number>(90);
  const [restRunning, setRestRunning] = useState<boolean>(false);
  const [autoStartRest, setAutoStartRest] = useState<boolean>(true);

  // History / Progress state
  const [historySearch, setHistorySearch] = useState('');
  const [expandedLogIds, setExpandedLogIds] = useState<Record<string, boolean>>({});
  const [prMuscleFilter, setPrMuscleFilter] = useState<MuscleGroupId | 'ALL'>('ALL');

  // Modals state
  const [detailExercise, setDetailExercise] = useState<FitnessExercise | null>(null);
  const [pickerState, setPickerState] = useState<
    | { mode: 'WORKOUT' }
    | { mode: 'CHECKLIST'; muscleId: MuscleGroupId }
    | null
  >(null);
  const [customExModalOpen, setCustomExModalOpen] = useState(false);
  const [bodyMetricModalOpen, setBodyMetricModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);

  // Sync external navigation triggers (e.g., Ctrl+K jumping to a muscle)
  useEffect(() => {
    if (initialSubTab) setSubTab(initialSubTab);
  }, [initialSubTab]);

  useEffect(() => {
    if (initialMuscleId) setSelectedMuscle(initialMuscleId);
  }, [initialMuscleId]);

  // '/' hotkey focuses Exercise search when in EXERCISES tab
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        subTab === 'EXERCISES' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        exSearchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [subTab]);

  // Elapsed workout timer tick
  useEffect(() => {
    if (!data.activeWorkout) return;
    const t = window.setInterval(() => setWorkoutNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [data.activeWorkout]);

  // Rest countdown timer tick
  useEffect(() => {
    if (!restRunning) return;
    const t = window.setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          soundEngine.playTempleBell(0.75);
          onShowMessage(
            '🔔 HẾT GIỜ NGHỈ GIỮA HIỆP!',
            'Đã đủ thời gian hồi phục ATP — sẵn sàng vào hiệp tiếp theo với form chuẩn nhất!',
            'seal'
          );
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [restRunning, onShowMessage]);

  const startRestTimer = useCallback((secs: number) => {
    setRestTotalSeconds(secs);
    setRestSecondsLeft(secs);
    setRestRunning(true);
  }, []);

  // Derived engines
  const allExercises = useMemo(() => getAllExercises(data), [data]);
  const exMap = useMemo(() => new Map(allExercises.map((e) => [e.id, e])), [allExercises]);

  const weeklyStats7d = useMemo(
    () => computeMusclePeriodStats(data, todayStr, 7),
    [data, todayStr]
  );

  const displayStats = useMemo(
    () =>
      bodyMapMode === 'HEATMAP' && heatmapRangeDays !== 7
        ? computeMusclePeriodStats(data, todayStr, heatmapRangeDays)
        : weeklyStats7d,
    [bodyMapMode, heatmapRangeDays, data, todayStr, weeklyStats7d]
  );

  const diagnostics = useMemo(
    () => computeBodyBalanceDiagnostics(weeklyStats7d, data),
    [weeklyStats7d, data]
  );

  const rpgRank = useMemo(
    () => computeFitnessRpgRank(data.workoutLogs || [], weeklyStats7d, todayStr),
    [data.workoutLogs, weeklyStats7d, todayStr]
  );

  const personalRecords = useMemo(
    () => computeExercisePersonalRecords(data.workoutLogs || [], allExercises),
    [data.workoutLogs, allExercises]
  );

  const neglectedCount = useMemo(
    () => MUSCLE_GROUPS_11.filter((m) => weeklyStats7d[m.id].effectiveSets === 0).length,
    [weeklyStats7d]
  );

  const favoriteSet = useMemo(
    () => new Set(data.favoriteExerciseIds || []),
    [data.favoriteExerciseIds]
  );

  const activeMuscleSpec = MUSCLE_GROUP_MAP[selectedMuscle];
  const activeMuscleStat = displayStats[selectedMuscle];
  const activeMuscleExercises = useMemo(
    () =>
      allExercises
        .filter((e) => e.primaryMuscle === selectedMuscle)
        .sort((a, b) => Number(Boolean(b.isVideoFeatured)) - Number(Boolean(a.isVideoFeatured))),
    [allExercises, selectedMuscle]
  );

  // Today's scheduled split day
  const todayDayOfWeek = useMemo(() => {
    const [y, m, d] = todayStr.split('-').map(Number);
    return new Date(y, (m || 1) - 1, d || 1).getDay();
  }, [todayStr]);

  const todaySplitPlan = useMemo(
    () => (data.weeklySplitPlan || []).find((d) => d.dayOfWeek === todayDayOfWeek) || null,
    [data.weeklySplitPlan, todayDayOfWeek]
  );

  // Exercise Library filtered list
  const filteredLibraryExercises = useMemo(() => {
    const q = exSearch.trim().toLowerCase();
    return allExercises.filter((ex) => {
      if (exMuscleFilter !== 'ALL' && ex.primaryMuscle !== exMuscleFilter) return false;
      if (exEquipmentFilter === 'HOME' && !ex.isHomeFriendly) return false;
      if (exEquipmentFilter === 'VIDEO' && !ex.isVideoFeatured) return false;
      if (exEquipmentFilter === 'FAV' && !favoriteSet.has(ex.id)) return false;
      if (
        exEquipmentFilter !== 'ALL' &&
        exEquipmentFilter !== 'HOME' &&
        exEquipmentFilter !== 'VIDEO' &&
        exEquipmentFilter !== 'FAV' &&
        ex.equipment !== exEquipmentFilter
      ) {
        return false;
      }
      if (!q) return true;
      const spec = MUSCLE_GROUP_MAP[ex.primaryMuscle];
      return (
        ex.nameVi.toLowerCase().includes(q) ||
        ex.nameEn.toLowerCase().includes(q) ||
        ex.subPartLabel.toLowerCase().includes(q) ||
        ex.whyItWorks.toLowerCase().includes(q) ||
        spec.nameVi.toLowerCase().includes(q) ||
        spec.nameEn.toLowerCase().includes(q)
      );
    });
  }, [allExercises, exMuscleFilter, exEquipmentFilter, exSearch, favoriteSet]);

  // Handlers
  const handleToggleFavorite = useCallback(
    (exerciseId: string) => {
      soundEngine.playWoodenFish(0.45);
      onUpdateData((prev) => {
        const cur = prev.favoriteExerciseIds || [];
        const exists = cur.includes(exerciseId);
        return {
          ...prev,
          favoriteExerciseIds: exists ? cur.filter((x) => x !== exerciseId) : [exerciseId, ...cur],
        };
      });
    },
    [onUpdateData]
  );

  const handleToggleChecklistExercise = useCallback(
    (muscleId: MuscleGroupId, exerciseId: string) => {
      soundEngine.playWoodenFish(0.5);
      onUpdateData((prev) => {
        const curMap = prev.checklistExercises || {};
        const list = curMap[muscleId] || [];
        const exists = list.includes(exerciseId);
        return {
          ...prev,
          checklistExercises: {
            ...curMap,
            [muscleId]: exists ? list.filter((id) => id !== exerciseId) : [...list, exerciseId],
          },
        };
      });
    },
    [onUpdateData]
  );

  const handleStartWorkoutDraft = useCallback(
    (draft: ActiveWorkoutDraft) => {
      soundEngine.playTempleBell(0.75);
      onUpdateData((prev) => ({
        ...prev,
        activeWorkout: draft,
      }));
      setSubTab('WORKOUT');
      setWorkoutNowMs(Date.now());
    },
    [onUpdateData]
  );

  const handleAddExerciseToActiveWorkout = useCallback(
    (exercise: FitnessExercise) => {
      soundEngine.playWoodenFish(0.6);
      const pr = personalRecords[exercise.id];
      const newEntry = createExerciseLogItem(
        exercise,
        3,
        12,
        exercise.equipment === 'BODYWEIGHT' ? 0 : 12,
        pr
      );

      onUpdateData((prev) => {
        if (prev.activeWorkout) {
          return {
            ...prev,
            activeWorkout: {
              ...prev.activeWorkout,
              exercises: [...prev.activeWorkout.exercises, newEntry],
            },
          };
        }
        return {
          ...prev,
          activeWorkout: {
            id: `active-${Date.now()}`,
            title: `Buổi Tập: ${MUSCLE_GROUP_MAP[exercise.primaryMuscle].nameVi.split(' (')[0]}`,
            startedAt: Date.now(),
            exercises: [newEntry],
          },
        };
      });
      setSubTab('WORKOUT');
      onShowMessage(
        '💪 ĐÃ THÊM VÀO PHÒNG TẬP!',
        `Đã thêm "${exercise.nameVi}" vào buổi tập hiện tại.`,
        'info'
      );
    },
    [onUpdateData, personalRecords, onShowMessage]
  );

  const handleUpdateActiveWorkout = useCallback(
    (updater: (draft: ActiveWorkoutDraft) => ActiveWorkoutDraft) => {
      onUpdateData((prev) => {
        if (!prev.activeWorkout) return prev;
        return {
          ...prev,
          activeWorkout: updater(prev.activeWorkout),
        };
      });
    },
    [onUpdateData]
  );

  const handleCompleteWorkout = useCallback(() => {
    const draft = data.activeWorkout;
    if (!draft) return;

    const session = finalizeWorkoutSession(draft, todayStr);
    if (session.totalCompletedSets === 0) {
      onShowMessage(
        '⚠️ Chưa có hiệp nào được tích hoàn thành',
        'Hãy tích chọn (✓) ít nhất 1 hiệp đã tập xong trước khi lưu buổi tập.',
        'danger'
      );
      return;
    }

    soundEngine.playWoodblockStampSound();
    setRestRunning(false);
    setRestSecondsLeft(0);

    onUpdateData((prev) => ({
      ...prev,
      activeWorkout: null,
      workoutLogs: [session, ...(prev.workoutLogs || [])],
    }));

    if (data.syncToMonkTimeAudit !== false && onLogWorkoutToMonkAudit) {
      onLogWorkoutToMonkAudit(
        `💪 Thể hình: ${session.title}`,
        session.startedAt,
        session.finishedAt,
        session.durationMins
      );
    }

    onShowMessage(
      `🏆 CHỐT BUỔI TẬP THÀNH CÔNG! (+${session.xpEarned} XP)`,
      `Hoàn thành ${session.totalCompletedSets} hiệp • ${formatVolumeDisplay(
        session.totalVolumeKg,
        data.weightUnit
      )} tổng tải • Kích hoạt ${session.musclesTrained.length} nhóm cơ${
        data.syncToMonkTimeAudit !== false ? ' (đã cộng vào Quỹ Thời Gian Lên Núi!)' : '.'
      }`,
      'seal'
    );
    setSubTab('PROGRESS');
  }, [data, todayStr, onUpdateData, onLogWorkoutToMonkAudit, onShowMessage]);

  const handleDiscardWorkout = useCallback(() => {
    soundEngine.playWoodenFish(0.4);
    setRestRunning(false);
    setRestSecondsLeft(0);
    onUpdateData((prev) => ({ ...prev, activeWorkout: null }));
    onShowMessage('Đã hủy buổi tập nháp', 'Bạn có thể chọn lại giáo án mới bất cứ lúc nào.', 'info');
  }, [onUpdateData, onShowMessage]);

  const handleRepeatSession = useCallback(
    (log: WorkoutSessionLog) => {
      const clonedExercises = log.exercises.map((exLog) => ({
        ...exLog,
        id: `wex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        sets: exLog.sets.map((s, idx) => ({
          ...s,
          id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${idx}`,
          completed: false,
        })),
      }));
      handleStartWorkoutDraft({
        id: `active-repeat-${Date.now()}`,
        title: log.title,
        templateId: log.templateId,
        startedAt: Date.now(),
        exercises: clonedExercises,
      });
    },
    [handleStartWorkoutDraft]
  );

  const handleApplySplitPreset = useCallback(
    (presetId: string) => {
      const preset = WEEKLY_SPLIT_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      soundEngine.playWoodblockStampSound();
      onUpdateData((prev) => ({
        ...prev,
        selectedSplitPresetId: preset.id,
        weeklySplitPlan: preset.days.map((d) => ({ ...d, focusMuscles: [...d.focusMuscles] })),
      }));
      onShowMessage(
        '📅 ĐÃ ÁP DỤNG LỊCH TẬP TUẦN!',
        `Lịch "${preset.name}" đã được đồng bộ cho cả 7 ngày trong tuần.`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleSaveCustomExercise = useCallback(
    (created: FitnessExercise) => {
      soundEngine.playWoodblockStampSound();
      onUpdateData((prev) => ({
        ...prev,
        customExercises: [created, ...(prev.customExercises || [])],
      }));
      onShowMessage(
        '✅ ĐÃ THÊM BÀI TẬP CÁ NHÂN',
        `"${created.nameVi}" đã có mặt trong nhóm ${MUSCLE_GROUP_MAP[created.primaryMuscle].nameVi}.`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleDeleteCustomExercise = useCallback(
    (exerciseId: string) => {
      onUpdateData((prev) => ({
        ...prev,
        customExercises: (prev.customExercises || []).filter((e) => e.id !== exerciseId),
      }));
    },
    [onUpdateData]
  );

  const handleSaveBodyMetric = useCallback(
    (rec: BodyMetricRecord) => {
      soundEngine.playWoodblockStampSound();
      onUpdateData((prev) => ({
        ...prev,
        bodyMetrics: [rec, ...(prev.bodyMetrics || [])],
      }));
      onShowMessage(
        '📏 ĐÃ LƯU CHỈ SỐ HÌNH THỂ',
        `Đã ghi nhận ngày ${rec.date}${rec.weightKg ? ` • ${rec.weightKg}kg` : ''}${
          rec.bodyFatPct ? ` • ${rec.bodyFatPct}% mỡ` : ''
        }${rec.waistCm ? ` • Eo ${rec.waistCm}cm` : ''}.`,
        'seal'
      );
    },
    [onUpdateData, onShowMessage]
  );

  const handleExportJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'LenNui-BodyForge-11Muscles',
      version: 1,
      fitnessHub: data,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `body-forge-11-muscles-${todayStr}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onShowMessage('💾 Đã xuất sao lưu JSON Thể Hình', 'File sao lưu đã được tải về máy.', 'seal');
  }, [data, todayStr, onShowMessage]);

  const handleImportJson = useCallback(
    (file: File) => {
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || '{}'));
          const candidate = parsed.fitnessHub || parsed;
          if (!candidate || typeof candidate !== 'object' || !Array.isArray(candidate.workoutLogs)) {
            onShowMessage(
              '❌ File JSON không đúng định dạng Thể Hình',
              'Vui lòng chọn file sao lưu xuất từ Body Forge.',
              'danger'
            );
            return;
          }
          const normalized = normalizeFitnessHubData(candidate);
          onUpdateData(() => normalized);
          soundEngine.playWoodblockStampSound();
          onShowMessage(
            '✅ ĐÃ NHẬP DỮ LIỆU THỂ HÌNH THÀNH CÔNG',
            `Khôi phục ${normalized.workoutLogs.length} buổi tập & cấu hình 11 nhóm cơ.`,
            'seal'
          );
        } catch {
          onShowMessage('❌ Không đọc được file JSON', 'File bị lỗi cú pháp hoặc hỏng.', 'danger');
        }
      };
      reader.readAsText(file);
    },
    [onUpdateData, onShowMessage]
  );

  // Active Workout summary counters
  const activeWorkoutSummary = useMemo(() => {
    const aw = data.activeWorkout;
    if (!aw) return null;
    let completedSets = 0;
    let totalSets = 0;
    let volumeKg = 0;
    const muscles = new Set<MuscleGroupId>();
    for (const ex of aw.exercises) {
      totalSets += ex.sets.length;
      for (const s of ex.sets) {
        if (s.completed) {
          completedSets += 1;
          if (!s.isWarmup) {
            volumeKg += Math.max(0, Number(s.weightKg) || 0) * Math.max(0, Number(s.reps) || 0);
            muscles.add(ex.primaryMuscle);
          }
        }
      }
    }
    const elapsedSecs = Math.max(0, Math.floor((workoutNowMs - aw.startedAt) / 1000));
    const liveXp = completedSets > 0 ? 40 + completedSets * 20 + muscles.size * 25 : 0;
    return { completedSets, totalSets, volumeKg: Math.round(volumeKg), elapsedSecs, liveXp };
  }, [data.activeWorkout, workoutNowMs]);

  const filteredHistoryLogs = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    return (data.workoutLogs || []).filter((w) => {
      if (!q) return true;
      return (
        w.title.toLowerCase().includes(q) ||
        w.date.includes(q) ||
        w.exercises.some((e) => e.exerciseName.toLowerCase().includes(q))
      );
    });
  }, [data.workoutLogs, historySearch]);

  const prList = useMemo(() => {
    return Object.values(personalRecords)
      .filter((pr) => prMuscleFilter === 'ALL' || pr.primaryMuscle === prMuscleFilter)
      .sort((a, b) => b.estimated1RmKg - a.estimated1RmKg || b.totalSetsAllTime - a.totalSetsAllTime);
  }, [personalRecords, prMuscleFilter]);

  return (
    <div className="fit-hub-container">
      {/* ==================== TOP HERO HEADER ==================== */}
      <header className="fit-hero-header">
        <div className="fit-hero-brand">
          <div className="fit-hero-icon-badge">
            <Dumbbell size={22} />
          </div>
          <div>
            <div className="fit-hero-kicker">BODY FORGE 3D • GIẢI PHẪU &amp; HOẠT HỌA 11 NHÓM CƠ</div>
            <h1 className="fit-hero-title">Xây Dựng Hình Thể Đẹp Từ Mọi Góc Nhìn</h1>
          </div>
        </div>

        <div className="fit-hero-right">
          {/* RPG Rank Compact Chip */}
          <button
            type="button"
            className="fit-rank-chip"
            onClick={() => setSubTab('PROGRESS')}
            title="Xem hạng RPG, kỷ lục PR & lịch sử tập luyện"
          >
            <span className="fit-rank-icon">{rpgRank.tierIcon}</span>
            <div className="fit-rank-info">
              <div className="fit-rank-top">
                <strong style={{ color: rpgRank.tierColor }}>Lvl {rpgRank.level}</strong>
                <span>{rpgRank.tierName.split(' (')[0]}</span>
              </div>
              <div className="fit-rank-bar">
                <div
                  className="fit-rank-bar-fill"
                  style={{ width: `${rpgRank.progressPct}%`, background: rpgRank.tierColor }}
                />
              </div>
            </div>
          </button>

          {/* 11-Muscle Coverage Pill */}
          <button
            type="button"
            className={`fit-coverage-pill ${rpgRank.coveredMusclesCount === 11 ? 'is-complete' : ''}`}
            onClick={() => setSubTab('AUDIT')}
            title="Xem Kiểm Toán phủ đủ 11 nhóm cơ trong 7 ngày qua"
          >
            <Target size={14} />
            <span>
              <strong>{rpgRank.coveredMusclesCount}/11</strong> nhóm tuần này
            </span>
          </button>

          {data.activeWorkout && subTab !== 'WORKOUT' && (
            <button
              type="button"
              className="fit-live-session-pill"
              onClick={() => setSubTab('WORKOUT')}
            >
              <span className="fit-pulse-dot" />
              Đang tập ({formatSecondsMMSS(activeWorkoutSummary?.elapsedSecs || 0)})
            </button>
          )}

          <button
            type="button"
            className="fit-icon-btn"
            onClick={() => setSettingsModalOpen(true)}
            title="Cài đặt mục tiêu hiệp/tuần, đơn vị kg/lb & sao lưu JSON"
          >
            <Settings2 size={17} />
          </button>
        </div>
      </header>

      {/* ==================== 5 SUB-SPACE NAVIGATION TABS ==================== */}
      <nav className="fit-subnav-bar" aria-label="Điều hướng Body Forge">
        <button
          type="button"
          className={`fit-subnav-tab ${subTab === 'ANATOMY' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playWoodenFish(0.4);
            setSubTab('ANATOMY');
          }}
        >
          <Activity size={15} />
          <span>Bản Đồ &amp; Insight 11 Cơ</span>
        </button>

        <button
          type="button"
          className={`fit-subnav-tab ${subTab === 'EXERCISES' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playWoodenFish(0.4);
            setSubTab('EXERCISES');
          }}
        >
          <Dumbbell size={15} />
          <span>Thư Viện Bài Tập</span>
          <span className="fit-subnav-count">{allExercises.length}</span>
        </button>

        <button
          type="button"
          className={`fit-subnav-tab ${subTab === 'WORKOUT' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playWoodenFish(0.4);
            setSubTab('WORKOUT');
          }}
        >
          <Flame size={15} />
          <span>Phòng Tập &amp; Ghi Hiệp</span>
          {data.activeWorkout && <span className="fit-pulse-dot" />}
        </button>

        <button
          type="button"
          className={`fit-subnav-tab ${subTab === 'AUDIT' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playWoodenFish(0.4);
            setSubTab('AUDIT');
          }}
        >
          <CheckCircle2 size={15} />
          <span>Kiểm Toán 11 Cơ &amp; Lịch</span>
          {neglectedCount > 0 && (
            <span className="fit-subnav-alert">{neglectedCount} thiếu</span>
          )}
        </button>

        <button
          type="button"
          className={`fit-subnav-tab ${subTab === 'PROGRESS' ? 'is-active' : ''}`}
          onClick={() => {
            soundEngine.playWoodenFish(0.4);
            setSubTab('PROGRESS');
          }}
        >
          <Trophy size={15} />
          <span>Tiến Độ, PR &amp; Nhật Ký</span>
          <span className="fit-subnav-count">{(data.workoutLogs || []).length}</span>
        </button>
      </nav>

      {/* ========================================================================
          TAB 1: INTERACTIVE ANATOMY MAP & 11-MUSCLE DEEP INSIGHTS
         ======================================================================== */}
      {subTab === 'ANATOMY' && (
        <div className="fit-anatomy-layout">
          {/* LEFT: BODY MAP + 11 MUSCLE HUD RAIL */}
          <section className="fit-anatomy-left">
            <div className="fit-panel-card">
              <div className="fit-panel-toolbar">
                <div className="fit-seg-toggle">
                  <button
                    type="button"
                    className={bodyMapMode === 'ANATOMY' ? 'is-active' : ''}
                    onClick={() => setBodyMapMode('ANATOMY')}
                  >
                    🧬 Màu Giải Phẫu
                  </button>
                  <button
                    type="button"
                    className={bodyMapMode === 'HEATMAP' ? 'is-active' : ''}
                    onClick={() => setBodyMapMode('HEATMAP')}
                  >
                    🔥 Bản Đồ Nhiệt Tuần
                  </button>
                </div>

                <div className="fit-panel-toolbar-right">
                  {bodyMapMode === 'HEATMAP' && (
                    <div className="fit-range-pills">
                      {([7, 30, 90] as const).map((days) => (
                        <button
                          key={days}
                          type="button"
                          className={heatmapRangeDays === days ? 'is-active' : ''}
                          onClick={() => setHeatmapRangeDays(days)}
                        >
                          {days === 7 ? '7 ngày' : days === 30 ? '30 ngày' : '3 tháng'}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="fit-seg-toggle">
                    <button
                      type="button"
                      className={bodyDimension === '3D' ? 'is-active' : ''}
                      onClick={() => setBodyDimension('3D')}
                      title="Mô hình cơ thể 3D xoay 360°"
                    >
                      🧊 3D
                    </button>
                    <button
                      type="button"
                      className={bodyDimension === '2D' ? 'is-active' : ''}
                      onClick={() => setBodyDimension('2D')}
                      title="Sơ đồ 2D song song Trước & Sau"
                    >
                      🗺️ 2D
                    </button>
                  </div>
                </div>
              </div>

              {bodyDimension === '3D' ? (
                <HumanBody3DViewer
                  selectedMuscle={selectedMuscle}
                  onSelectMuscle={(id) => {
                    soundEngine.playWoodenFish(0.35);
                    setSelectedMuscle(id);
                    setAnatomyDemoExId(null);
                  }}
                  displayMode={bodyMapMode}
                  stats={displayStats}
                  height={465}
                />
              ) : (
                <MuscleBodyMapSvg
                  selectedMuscle={selectedMuscle}
                  onSelectMuscle={(id) => {
                    soundEngine.playWoodenFish(0.35);
                    setSelectedMuscle(id);
                    setAnatomyDemoExId(null);
                  }}
                  displayMode={bodyMapMode}
                  stats={displayStats}
                />
              )}
            </div>

            {/* 11-MUSCLE HUD SELECTOR LADDER (matching the video's 1..11 HUD) */}
            <div className="fit-panel-card">
              <div className="fit-section-mini-head">
                <strong>DANH SÁCH 11 NHÓM CƠ TOÀN THÂN</strong>
                <span>Chọn để mở giải phẫu &amp; bài tập</span>
              </div>
              <div className="fit-muscle-ladder-grid">
                {MUSCLE_GROUPS_11.map((m) => {
                  const st = displayStats[m.id];
                  const isSel = selectedMuscle === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      className={`fit-ladder-btn ${isSel ? 'is-selected' : ''} ${
                        st.effectiveSets === 0 ? 'is-zero' : ''
                      }`}
                      style={
                        isSel
                          ? { borderColor: m.color, boxShadow: `0 0 14px ${m.colorGlow}` }
                          : undefined
                      }
                      onClick={() => {
                        soundEngine.playWoodenFish(0.35);
                        setSelectedMuscle(m.id);
                        setAnatomyDemoExId(null);
                      }}
                    >
                      <span
                        className="fit-ladder-color-bar"
                        style={{ backgroundColor: m.color }}
                      />
                      <span className="fit-ladder-num">
                        {String(m.order).padStart(2, '0')}
                      </span>
                      <span className="fit-ladder-name">
                        {m.nameVi.split(' (')[0]}
                        {m.id === 'glutes' && ' 👑'}
                      </span>
                      <span
                        className={`fit-ladder-sets ${
                          st.effectiveSets === 0
                            ? 'is-zero'
                            : st.status === 'OPTIMAL'
                            ? 'is-optimal'
                            : ''
                        }`}
                      >
                        {st.effectiveSets}/{st.targetWeeklySets}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* RIGHT: DEEP MUSCLE INSIGHT & EXERCISE BLUEPRINT */}
          <section className="fit-anatomy-right">
            <div
              className="fit-insight-hero-card"
              style={{
                borderColor: `${activeMuscleSpec.color}66`,
                background: `linear-gradient(135deg, ${activeMuscleSpec.color}18 0%, rgba(18, 22, 30, 0.94) 65%)`,
              }}
            >
              <div className="fit-insight-hero-top">
                <div>
                  <div className="fit-insight-kicker-row">
                    <span
                      className="fit-order-badge"
                      style={{
                        background: `${activeMuscleSpec.color}28`,
                        borderColor: activeMuscleSpec.color,
                        color: activeMuscleSpec.color,
                      }}
                    >
                      NHÓM CƠ #{activeMuscleSpec.order} / 11
                    </span>
                    {activeMuscleSpec.badgeTag && (
                      <span className="fit-special-tag">{activeMuscleSpec.badgeTag}</span>
                    )}
                  </div>
                  <h2 className="fit-insight-title">
                    {activeMuscleSpec.nameVi}{' '}
                    <span className="fit-insight-en">({activeMuscleSpec.nameEn})</span>
                  </h2>
                  <div className="fit-insight-latin">
                    Giải phẫu: {activeMuscleSpec.latinName} • Tần suất khuyên dùng:{' '}
                    <strong>{activeMuscleSpec.recommendedFrequency}</strong>
                  </div>
                </div>

                <div className="fit-insight-hero-actions">
                  <button
                    type="button"
                    className="zen-btn zen-btn-primary"
                    onClick={() =>
                      handleStartWorkoutDraft(
                        buildSingleMuscleDraft(selectedMuscle, allExercises, personalRecords)
                      )
                    }
                  >
                    <Play size={14} /> Tập nhóm này ngay
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() =>
                      onStartWorkoutPomodoro(
                        `💪 Tập ${activeMuscleSpec.nameVi.split(' (')[0]}`,
                        35,
                        `Mục tiêu: ${activeMuscleSpec.goldenRule}`
                      )
                    }
                    title="Khởi chạy đồng hồ Pomodoro trong Lên Núi và tự cộng vào Quỹ Thời Gian"
                  >
                    <Timer size={14} /> Tập Pomo
                  </button>
                </div>
              </div>

              <p className="fit-insight-tagline">{activeMuscleSpec.shortTagline}</p>

              {/* Weekly Progress Meter for this Muscle */}
              <div className="fit-muscle-vol-box">
                <div className="fit-muscle-vol-row">
                  <span>
                    Khối lượng tuần ({heatmapRangeDays === 7 ? '7 ngày' : `${heatmapRangeDays} ngày`}):{' '}
                    <strong>{activeMuscleStat.effectiveSets} hiệp quy đổi</strong>{' '}
                    <span className="fit-muted">
                      ({activeMuscleStat.directSets} chính + {activeMuscleStat.secondarySets} phụ × 0.5)
                    </span>
                  </span>
                  <span>
                    Mục tiêu: <strong>{activeMuscleStat.targetWeeklySets} hiệp/tuần</strong> ({activeMuscleSpec.optimalSetsRange})
                  </span>
                </div>
                <div className="fit-progress-track">
                  <div
                    className="fit-progress-fill"
                    style={{
                      width: `${Math.min(100, activeMuscleStat.pctOfTarget)}%`,
                      background: activeMuscleSpec.color,
                    }}
                  />
                </div>
              </div>
            </div>

            {/* BIOMECHANICS + AESTHETIC IMPACT */}
            <div className="fit-bio-two-col">
              <div className="fit-bio-card">
                <div className="fit-bio-card-head">
                  <Zap size={15} color={activeMuscleSpec.color} />
                  <strong>Chức Năng Cơ Sinh Học (Nó làm nhiệm vụ gì?)</strong>
                </div>
                <p>{activeMuscleSpec.biomechanicalFunction}</p>
              </div>
              <div className="fit-bio-card">
                <div className="fit-bio-card-head">
                  <Sparkles size={15} color="#FACC15" />
                  <strong>Giá Trị Thẩm Mỹ &amp; Hình Thể</strong>
                </div>
                <p>{activeMuscleSpec.aestheticImpact}</p>
              </div>
            </div>

            {/* SUB-PARTS ANATOMY BREAKDOWN */}
            <div className="fit-panel-card">
              <div className="fit-section-mini-head">
                <strong>
                  <Layers size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                  CẤU TẠO CHI TIẾT CÁC BÓ CƠ ({activeMuscleSpec.subParts.length} PHẦN)
                </strong>
                <span>Bấm vào bài tập để xem kỹ thuật chuẩn</span>
              </div>
              <div className="fit-subparts-grid">
                {activeMuscleSpec.subParts.map((sp) => (
                  <div
                    key={sp.id}
                    className="fit-subpart-card"
                    style={{ borderLeftColor: activeMuscleSpec.color }}
                  >
                    <div className="fit-subpart-head">
                      <strong>{sp.nameVi}</strong>
                      <span>{sp.nameEn}</span>
                    </div>
                    <div className="fit-subpart-loc">📍 {sp.location}</div>
                    <p className="fit-subpart-role">
                      <strong>Vai trò:</strong> {sp.role}
                    </p>
                    <p className="fit-subpart-tip">💡 {sp.keyTip}</p>
                    <div className="fit-subpart-ex-links">
                      {sp.keyExerciseIds.map((exId) => {
                        const found = exMap.get(exId);
                        if (!found) return null;
                        return (
                          <button
                            key={exId}
                            type="button"
                            className="fit-mini-ex-chip"
                            onClick={() => setDetailExercise(found)}
                          >
                            🏋️ {found.nameVi}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* SCIENTIFIC INSIGHTS & WARNINGS */}
            <div className="fit-insights-stack">
              {activeMuscleSpec.insights.map((ins, i) => (
                <div key={i} className={`fit-callout-card is-${ins.kind.toLowerCase()}`}>
                  <div className="fit-callout-icon">
                    {ins.kind === 'INJURY' ? (
                      <ShieldAlert size={18} />
                    ) : ins.kind === 'MISTAKE' ? (
                      <AlertTriangle size={18} />
                    ) : ins.kind === 'GOLD' ? (
                      <Sparkles size={18} />
                    ) : (
                      <Info size={18} />
                    )}
                  </div>
                  <div>
                    <strong>{ins.title}</strong>
                    <p>{ins.content}</p>
                  </div>
                </div>
              ))}

              <div className="fit-golden-rule-banner">
                <Award size={17} color="#FACC15" />
                <div>
                  <span className="fit-golden-rule-kicker">QUY TẮC VÀNG CHO {activeMuscleSpec.nameVi.toUpperCase()}:</span>
                  <strong>{activeMuscleSpec.goldenRule}</strong>
                </div>
              </div>
            </div>

            {/* LIVE 3D EXERCISE ANIMATION SHOWCASE FOR THIS MUSCLE */}
            {activeMuscleExercises.length > 0 && (() => {
              const demoEx =
                activeMuscleExercises.find((e) => e.id === anatomyDemoExId) ||
                activeMuscleExercises[0];
              return (
                <div className="fit-panel-card fit-3d-showcase-card">
                  <div className="fit-section-mini-head">
                    <strong>
                      <Box size={14} style={{ verticalAlign: -2, marginRight: 6, color: activeMuscleSpec.color }} />
                      HOẠT HỌA 3D BÀI TẬP MẪU: {demoEx.nameVi.toUpperCase()}
                    </strong>
                    <button
                      type="button"
                      className="fit-link-btn"
                      onClick={() => setDetailExercise(demoEx)}
                    >
                      Mở toàn màn hình &amp; Form Cues →
                    </button>
                  </div>

                  <div className="fit-3d-demo-switcher">
                    {activeMuscleExercises.map((ex) => (
                      <button
                        key={ex.id}
                        type="button"
                        className={`fit-chip-btn ${demoEx.id === ex.id ? 'is-active' : ''}`}
                        style={
                          demoEx.id === ex.id
                            ? {
                                borderColor: activeMuscleSpec.color,
                                background: `${activeMuscleSpec.color}28`,
                                color: '#fff',
                              }
                            : undefined
                        }
                        onClick={() => {
                          soundEngine.playWoodenFish(0.35);
                          setAnatomyDemoExId(ex.id);
                        }}
                      >
                        🎬 {ex.nameVi}
                      </button>
                    ))}
                  </div>

                  <Exercise3DAnimator exercise={demoEx} height={275} />
                </div>
              );
            })()}

            {/* RECOMMENDED EXERCISES FOR THIS MUSCLE */}
            <div className="fit-panel-card">
              <div className="fit-section-mini-head">
                <strong>
                  🏋️ BÀI TẬP CHUYÊN BIỆT CHO {activeMuscleSpec.nameVi.toUpperCase()} ({activeMuscleExercises.length})
                </strong>
                <button
                  type="button"
                  className="fit-link-btn"
                  onClick={() => {
                    setExMuscleFilter(selectedMuscle);
                    setSubTab('EXERCISES');
                  }}
                >
                  Xem trong Thư viện →
                </button>
              </div>
              <div className="fit-muscle-ex-list">
                {activeMuscleExercises.map((ex) => {
                  const pr = personalRecords[ex.id];
                  const inChecklist = (data.checklistExercises?.[selectedMuscle] || []).includes(
                    ex.id
                  );
                  return (
                    <div key={ex.id} className="fit-ex-row-card">
                      <div
                        className="fit-ex-row-main"
                        onClick={() => setDetailExercise(ex)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') setDetailExercise(ex);
                        }}
                      >
                        <div className="fit-ex-row-title-line">
                          <strong>{ex.nameVi}</strong>
                          <span className="fit-ex-en">{ex.nameEn}</span>
                          {ex.isVideoFeatured && (
                            <span className="fit-mini-tag is-video">🎬 Video</span>
                          )}
                          {ex.isHomeFriendly && (
                            <span className="fit-mini-tag is-home">🏠 Tại nhà</span>
                          )}
                        </div>
                        <div className="fit-ex-row-sub">
                          <span style={{ color: activeMuscleSpec.color }}>{ex.subPartLabel}</span> •{' '}
                          {EQUIPMENT_META[ex.equipment].icon} {EQUIPMENT_META[ex.equipment].label} •{' '}
                          {ex.recommendedSetsReps} • Nghỉ {ex.restSeconds}s
                          {pr && (
                            <span className="fit-pr-inline">
                              {' '}
                              • 🏆 PR: {formatWeightDisplay(pr.maxWeightKg, data.weightUnit)}×{pr.bestRepsAtMax}
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="fit-ex-row-actions">
                        <button
                          type="button"
                          className="fit-tiny-btn is-3d-btn"
                          onClick={() => {
                            soundEngine.playWoodenFish(0.4);
                            setAnatomyDemoExId(ex.id);
                            setDetailExercise(ex);
                          }}
                          title="Xem hoạt họa 3D & hướng dẫn kỹ thuật chuẩn"
                        >
                          <Film size={13} /> 3D
                        </button>
                        <button
                          type="button"
                          className={`fit-tiny-btn ${inChecklist ? 'is-checked' : ''}`}
                          onClick={() => handleToggleChecklistExercise(selectedMuscle, ex.id)}
                          title={
                            inChecklist
                              ? 'Đang có trong Bảng Kiểm Toán 11 nhóm cơ'
                              : 'Gắn vào Bảng Kiểm Toán 11 nhóm cơ'
                          }
                        >
                          <Check size={13} /> {inChecklist ? 'Checklist' : '+List'}
                        </button>
                        <button
                          type="button"
                          className="fit-tiny-btn is-primary"
                          onClick={() => handleAddExerciseToActiveWorkout(ex)}
                          title="Thêm nhanh vào buổi tập đang chạy"
                        >
                          <Plus size={13} /> Tập
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* ========================================================================
          TAB 2: COMPLETE EXERCISE ENCYCLOPEDIA (44+ EXERCISES)
         ======================================================================== */}
      {subTab === 'EXERCISES' && (
        <div className="fit-library-wrap">
          <div className="fit-panel-card fit-library-filter-bar">
            <div className="fit-library-top-row">
              <div className="fit-search-input-wrap" style={{ flex: 1 }}>
                <Search size={15} />
                <input
                  ref={exSearchRef}
                  type="text"
                  className="fit-search-input"
                  placeholder="Tìm bài tập theo tên Việt/Anh, nhóm cơ hoặc bó cơ (Bấm '/' để tìm nhanh)..."
                  value={exSearch}
                  onChange={(e) => setExSearch(e.target.value)}
                />
              </div>

              <div className="fit-library-quick-filters">
                {(
                  [
                    { id: 'ALL', label: 'Tất cả' },
                    { id: 'VIDEO', label: '🎬 Chuẩn Video' },
                    { id: 'HOME', label: '🏠 Tập Tại Nhà' },
                    { id: 'FAV', label: '⭐ Yêu thích' },
                    { id: 'BARBELL', label: '🏋️ Tạ đòn' },
                    { id: 'DUMBBELL', label: '💪 Tạ đơn' },
                    { id: 'CABLE', label: '⛓️ Cáp' },
                    { id: 'MACHINE', label: '⚙️ Máy' },
                    { id: 'BODYWEIGHT', label: '🤸 Bodyweight' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`fit-chip-btn ${exEquipmentFilter === f.id ? 'is-active' : ''}`}
                    onClick={() => setExEquipmentFilter(f.id)}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="zen-btn zen-btn-primary"
                onClick={() => setCustomExModalOpen(true)}
              >
                <Plus size={14} /> Thêm bài mới
              </button>
            </div>

            <div className="fit-picker-muscle-chips" style={{ marginTop: 10 }}>
              <button
                type="button"
                className={`fit-chip-btn ${exMuscleFilter === 'ALL' ? 'is-active' : ''}`}
                onClick={() => setExMuscleFilter('ALL')}
              >
                Toàn bộ 11 nhóm cơ ({allExercises.length})
              </button>
              {MUSCLE_GROUPS_11.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  className={`fit-chip-btn ${exMuscleFilter === m.id ? 'is-active' : ''}`}
                  style={
                    exMuscleFilter === m.id
                      ? { borderColor: m.color, color: '#fff', background: `${m.color}28` }
                      : undefined
                  }
                  onClick={() => setExMuscleFilter(m.id)}
                >
                  <span className="fit-chip-dot" style={{ background: m.color }} />
                  #{m.order} {m.nameVi.split(' (')[0]}
                </button>
              ))}
            </div>
          </div>

          {/* INLINE PINNED 3D PREVIEW STAGE WHEN SELECTED FROM LIBRARY */}
          {libraryPreviewEx && (
            <div className="fit-panel-card fit-3d-showcase-card">
              <div className="fit-section-mini-head">
                <strong>
                  <Box size={14} style={{ verticalAlign: -2, marginRight: 6, color: '#38BDF8' }} />
                  PHÒNG CHIẾU 3D: {libraryPreviewEx.nameVi.toUpperCase()} ({libraryPreviewEx.nameEn})
                </strong>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    type="button"
                    className="fit-tiny-btn is-primary"
                    onClick={() => setDetailExercise(libraryPreviewEx)}
                  >
                    <Info size={12} /> Chi tiết Form Cues
                  </button>
                  <button
                    type="button"
                    className="fit-tiny-btn"
                    onClick={() => setLibraryPreviewEx(null)}
                  >
                    Đóng 3D ×
                  </button>
                </div>
              </div>
              <Exercise3DAnimator exercise={libraryPreviewEx} height={290} />
            </div>
          )}

          <div className="fit-exercise-cards-grid">
            {filteredLibraryExercises.map((ex) => {
              const spec = MUSCLE_GROUP_MAP[ex.primaryMuscle];
              const pr = personalRecords[ex.id];
              const isFav = favoriteSet.has(ex.id);
              return (
                <div
                  key={ex.id}
                  className="fit-lib-card"
                  style={{ borderTopColor: spec.color }}
                >
                  <div className="fit-lib-card-top">
                    <span
                      className="fit-lib-muscle-tag"
                      style={{ color: spec.color, background: `${spec.color}1c` }}
                    >
                      #{spec.order} {spec.nameVi.split(' (')[0]}
                    </span>
                    <div className="fit-lib-top-icons">
                      {ex.isVideoFeatured && <span className="fit-mini-tag is-video">🎬 Video</span>}
                      {ex.isHomeFriendly && <span className="fit-mini-tag is-home">🏠 Nhà</span>}
                      <button
                        type="button"
                        className={`fit-star-btn ${isFav ? 'is-fav' : ''}`}
                        onClick={() => handleToggleFavorite(ex.id)}
                        title="Yêu thích"
                      >
                        <Star size={14} fill={isFav ? '#FACC15' : 'none'} />
                      </button>
                      {ex.isCustom && (
                        <button
                          type="button"
                          className="fit-star-btn is-danger"
                          onClick={() => handleDeleteCustomExercise(ex.id)}
                          title="Xóa bài tập cá nhân"
                        >
                          <Trash2 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="fit-lib-card-title" onClick={() => setDetailExercise(ex)}>
                    {ex.nameVi}
                  </h3>
                  <div className="fit-lib-card-en">
                    {ex.nameEn} • <span style={{ color: spec.color }}>{ex.subPartLabel}</span>
                  </div>

                  <p className="fit-lib-card-desc">{ex.whyItWorks}</p>

                  <div className="fit-lib-meta-strip">
                    <span>
                      {EQUIPMENT_META[ex.equipment].icon} {EQUIPMENT_META[ex.equipment].label.split(' (')[0]}
                    </span>
                    <span>•</span>
                    <span>{ex.recommendedSetsReps}</span>
                    <span>•</span>
                    <span style={{ color: DIFFICULTY_META[ex.difficulty].color }}>
                      {DIFFICULTY_META[ex.difficulty].label}
                    </span>
                  </div>

                  {pr && (
                    <div className="fit-lib-pr-row">
                      <Trophy size={12} color="#FACC15" /> PR:{' '}
                      <strong>
                        {formatWeightDisplay(pr.maxWeightKg, data.weightUnit)} × {pr.bestRepsAtMax}
                      </strong>
                    </div>
                  )}

                  <div className="fit-lib-card-footer">
                    <button
                      type="button"
                      className="fit-tiny-btn is-3d-btn"
                      onClick={() => {
                        soundEngine.playWoodenFish(0.4);
                        setLibraryPreviewEx(ex);
                      }}
                      title="Chiếu nhanh hoạt họa 3D ngay đầu trang"
                    >
                      <Box size={13} /> Chiếu 3D
                    </button>
                    <button
                      type="button"
                      className="zen-btn zen-btn-ghost"
                      onClick={() => setDetailExercise(ex)}
                    >
                      <Film size={13} /> Hoạt họa 3D &amp; Form
                    </button>
                    <button
                      type="button"
                      className="zen-btn zen-btn-primary"
                      onClick={() => handleAddExerciseToActiveWorkout(ex)}
                    >
                      <Plus size={13} /> Tập
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredLibraryExercises.length === 0 && (
            <div className="fit-panel-card fit-empty-note">
              Không có bài tập nào khớp bộ lọc hiện tại. Hãy xóa bớt từ khóa hoặc bấm{' '}
              <strong>+ Thêm bài mới</strong>.
            </div>
          )}
        </div>
      )}

      {/* ========================================================================
          TAB 3: LIVE WORKOUT LOGGER & SMART LAUNCHPAD
         ======================================================================== */}
      {subTab === 'WORKOUT' && (
        <div className="fit-workout-wrap">
          {data.activeWorkout && activeWorkoutSummary ? (
            <>
              {/* LIVE WORKOUT COMMAND HEADER */}
              <div className="fit-live-header-card">
                <div className="fit-live-header-left">
                  <div className="fit-live-kicker">
                    <span className="fit-pulse-dot" /> BUỔI TẬP ĐANG DIỄN RA
                  </div>
                  <input
                    type="text"
                    className="fit-live-title-input"
                    value={data.activeWorkout.title}
                    onChange={(e) =>
                      handleUpdateActiveWorkout((d) => ({ ...d, title: e.target.value }))
                    }
                  />
                  <div className="fit-live-stats-strip">
                    <span>
                      <Clock size={13} /> {formatSecondsMMSS(activeWorkoutSummary.elapsedSecs)}
                    </span>
                    <span>
                      <CheckCircle2 size={13} color="#4ADE80" /> {activeWorkoutSummary.completedSets}/
                      {activeWorkoutSummary.totalSets} hiệp xong
                    </span>
                    <span>
                      <Dumbbell size={13} color="#60A5FA" />{' '}
                      {formatVolumeDisplay(activeWorkoutSummary.volumeKg, data.weightUnit)}
                    </span>
                    <span className="fit-live-xp-pill">
                      <Zap size={12} /> +{activeWorkoutSummary.liveXp} XP
                    </span>
                  </div>
                </div>

                {/* BUILT-IN REST COUNTDOWN TIMER */}
                <div className="fit-rest-timer-card">
                  <div className="fit-rest-timer-top">
                    <span className="fit-rest-label">
                      <Timer size={13} /> NGHỈ GIỮA HIỆP
                    </span>
                    <label className="fit-auto-rest-toggle">
                      <input
                        type="checkbox"
                        checked={autoStartRest}
                        onChange={(e) => setAutoStartRest(e.target.checked)}
                      />
                      <span>Tự đếm khi tick ✓</span>
                    </label>
                  </div>
                  <div className="fit-rest-clock-row">
                    <strong className={`fit-rest-clock ${restRunning ? 'is-running' : ''}`}>
                      {formatSecondsMMSS(restSecondsLeft)}
                    </strong>
                    <div className="fit-rest-presets">
                      {[45, 60, 90, 120, 150].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          className={restTotalSeconds === sec && restRunning ? 'is-active' : ''}
                          onClick={() => startRestTimer(sec)}
                        >
                          {sec}s
                        </button>
                      ))}
                      {restRunning ? (
                        <button
                          type="button"
                          className="is-stop"
                          onClick={() => setRestRunning(false)}
                          title="Dừng đếm nghỉ"
                        >
                          <Square size={11} />
                        </button>
                      ) : restSecondsLeft > 0 ? (
                        <button
                          type="button"
                          className="is-play"
                          onClick={() => setRestRunning(true)}
                          title="Tiếp tục"
                        >
                          <Play size={11} />
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              </div>

              <QuickWorkoutTipBanner text="Mẹo 1 công đôi việc: Giữa 60–120 giây nghỉ giữa các hiệp, bạn có thể bấm Alt+2 lướt nhanh từ vựng Tiếng Trung hoặc nghe audio — buổi tập vẫn tự động lưu sống nguyên vẹn!" />

              {/* EXERCISE LOG CARDS */}
              <div className="fit-live-exercises-stack">
                {data.activeWorkout.exercises.map((exLog, exIdx) => {
                  const spec = MUSCLE_GROUP_MAP[exLog.primaryMuscle];
                  const meta = exMap.get(exLog.exerciseId);
                  const pr = personalRecords[exLog.exerciseId];
                  const doneCount = exLog.sets.filter((s) => s.completed).length;
                  const exVol = exLog.sets
                    .filter((s) => s.completed && !s.isWarmup)
                    .reduce((sum, s) => sum + s.weightKg * s.reps, 0);

                  return (
                    <div
                      key={exLog.id}
                      className="fit-live-ex-card"
                      style={{ borderLeftColor: spec.color }}
                    >
                      <div className="fit-live-ex-head">
                        <div>
                          <div className="fit-live-ex-title-row">
                            <span
                              className="fit-live-ex-num"
                              style={{ background: `${spec.color}28`, color: spec.color }}
                            >
                              {exIdx + 1}
                            </span>
                            <strong>{exLog.exerciseName}</strong>
                            <span className="fit-live-ex-muscle" style={{ color: spec.color }}>
                              {spec.nameVi.split(' (')[0]}
                            </span>
                            {meta && (
                              <>
                                <button
                                  type="button"
                                  className={`fit-inline-info-btn ${
                                    live3dWorkoutExId === exLog.id ? 'is-active-3d' : ''
                                  }`}
                                  onClick={() =>
                                    setLive3dWorkoutExId((cur) =>
                                      cur === exLog.id ? null : exLog.id
                                    )
                                  }
                                  title="Bật / Tắt hoạt họa 3D trực tiếp ngay trong thẻ bài tập"
                                >
                                  <Box size={13} />{' '}
                                  {live3dWorkoutExId === exLog.id ? 'Ẩn 3D' : 'Hoạt họa 3D'}
                                </button>
                                <button
                                  type="button"
                                  className="fit-inline-info-btn"
                                  onClick={() => setDetailExercise(meta)}
                                  title="Xem đầy đủ kỹ thuật chuẩn & lỗi sai cần tránh"
                                >
                                  <Info size={13} /> Form chuẩn
                                </button>
                              </>
                            )}
                          </div>
                          <div className="fit-live-ex-meta">
                            <span>
                              {doneCount}/{exLog.sets.length} hiệp •{' '}
                              {formatVolumeDisplay(exVol, data.weightUnit)}
                            </span>
                            {pr && (
                              <span className="fit-prev-hint">
                                • Lần trước: {formatWeightDisplay(pr.lastWeightKg, data.weightUnit)} ×{' '}
                                {pr.lastReps} (PR: {formatWeightDisplay(pr.maxWeightKg, data.weightUnit)})
                              </span>
                            )}
                          </div>
                        </div>

                        <button
                          type="button"
                          className="fit-star-btn is-danger"
                          onClick={() =>
                            handleUpdateActiveWorkout((d) => ({
                              ...d,
                              exercises: d.exercises.filter((x) => x.id !== exLog.id),
                            }))
                          }
                          title="Xóa bài này khỏi buổi tập"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      {/* LIVE INLINE 3D EXERCISE ANIMATION DRAWER */}
                      {meta && live3dWorkoutExId === exLog.id && (
                        <div className="fit-live-3d-inline">
                          <Exercise3DAnimator exercise={meta} height={240} compact />
                        </div>
                      )}

                      {/* SETS TABLE (Top Challenger Style!) */}
                      <div className="fit-sets-table">
                        <div className="fit-sets-header">
                          <span>Hiệp</span>
                          <span>Mức tạ ({data.weightUnit}) • 0 = BW</span>
                          <span>Số reps</span>
                          <span>Hoàn thành</span>
                          <span />
                        </div>

                        {exLog.sets.map((setItem, sIdx) => {
                          const displayWeight =
                            data.weightUnit === 'lb'
                              ? Math.round(setItem.weightKg * 2.20462 * 2) / 2
                              : setItem.weightKg;
                          return (
                            <div
                              key={setItem.id}
                              className={`fit-set-row ${setItem.completed ? 'is-completed' : ''}`}
                            >
                              <span className="fit-set-idx">#{sIdx + 1}</span>
                              <input
                                type="number"
                                min={0}
                                max={600}
                                step={data.weightUnit === 'lb' ? 2.5 : 1}
                                className="fit-set-input"
                                value={displayWeight}
                                onChange={(e) => {
                                  const rawVal = Math.max(0, Number(e.target.value) || 0);
                                  const weightKg =
                                    data.weightUnit === 'lb'
                                      ? Math.round((rawVal / 2.20462) * 10) / 10
                                      : rawVal;
                                  handleUpdateActiveWorkout((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((ex) =>
                                      ex.id !== exLog.id
                                        ? ex
                                        : {
                                            ...ex,
                                            sets: ex.sets.map((s) =>
                                              s.id === setItem.id ? { ...s, weightKg } : s
                                            ),
                                          }
                                    ),
                                  }));
                                }}
                              />
                              <input
                                type="number"
                                min={1}
                                max={300}
                                className="fit-set-input"
                                value={setItem.reps}
                                onChange={(e) => {
                                  const reps = Math.max(1, Math.min(300, Number(e.target.value) || 1));
                                  handleUpdateActiveWorkout((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((ex) =>
                                      ex.id !== exLog.id
                                        ? ex
                                        : {
                                            ...ex,
                                            sets: ex.sets.map((s) =>
                                              s.id === setItem.id ? { ...s, reps } : s
                                            ),
                                          }
                                    ),
                                  }));
                                }}
                              />
                              <button
                                type="button"
                                className={`fit-set-check-btn ${setItem.completed ? 'is-done' : ''}`}
                                onClick={() => {
                                  const nextDone = !setItem.completed;
                                  soundEngine.playWoodenFish(nextDone ? 0.65 : 0.3);
                                  handleUpdateActiveWorkout((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((ex) =>
                                      ex.id !== exLog.id
                                        ? ex
                                        : {
                                            ...ex,
                                            sets: ex.sets.map((s) =>
                                              s.id === setItem.id ? { ...s, completed: nextDone } : s
                                            ),
                                          }
                                    ),
                                  }));
                                  if (nextDone && autoStartRest) {
                                    startRestTimer(meta?.restSeconds || 90);
                                  }
                                }}
                                title={setItem.completed ? 'Bỏ đánh dấu hiệp' : 'Xác nhận xong hiệp'}
                              >
                                <Check size={15} />
                              </button>
                              <button
                                type="button"
                                className="fit-set-del-btn"
                                onClick={() =>
                                  handleUpdateActiveWorkout((d) => ({
                                    ...d,
                                    exercises: d.exercises.map((ex) =>
                                      ex.id !== exLog.id || ex.sets.length <= 1
                                        ? ex
                                        : { ...ex, sets: ex.sets.filter((s) => s.id !== setItem.id) }
                                    ),
                                  }))
                                }
                                disabled={exLog.sets.length <= 1}
                                title="Xóa hiệp"
                              >
                                ×
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      <div className="fit-live-ex-footer">
                        <button
                          type="button"
                          className="fit-tiny-btn"
                          onClick={() => {
                            const last = exLog.sets[exLog.sets.length - 1];
                            handleUpdateActiveWorkout((d) => ({
                              ...d,
                              exercises: d.exercises.map((ex) =>
                                ex.id !== exLog.id
                                  ? ex
                                  : {
                                      ...ex,
                                      sets: [
                                        ...ex.sets,
                                        {
                                          id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                                          weightKg: last ? last.weightKg : 10,
                                          reps: last ? last.reps : 12,
                                          completed: false,
                                        },
                                      ],
                                    }
                              ),
                            }));
                          }}
                        >
                          <Plus size={13} /> Thêm hiệp
                        </button>

                        <button
                          type="button"
                          className="fit-tiny-btn is-complete-all"
                          onClick={() => {
                            soundEngine.playWoodenFish(0.7);
                            handleUpdateActiveWorkout((d) => ({
                              ...d,
                              exercises: d.exercises.map((ex) =>
                                ex.id !== exLog.id
                                  ? ex
                                  : { ...ex, sets: ex.sets.map((s) => ({ ...s, completed: true })) }
                              ),
                            }));
                          }}
                        >
                          <CheckCircle2 size={13} /> Hoàn thành tất cả
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* BOTTOM LIVE WORKOUT ACTIONS */}
              <div className="fit-live-bottom-bar">
                <div className="fit-live-bottom-left">
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => setPickerState({ mode: 'WORKOUT' })}
                  >
                    <Plus size={15} /> Thêm bài tập
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-ghost"
                    onClick={() =>
                      onStartWorkoutPomodoro(
                        `💪 ${data.activeWorkout?.title || 'Tập Thể Hình'}`,
                        45,
                        'Đang chạy buổi tập trong Body Forge 11 Nhóm Cơ'
                      )
                    }
                  >
                    <Timer size={15} /> Bật kèm Pomodoro
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-ghost"
                    style={{ color: '#f87171' }}
                    onClick={handleDiscardWorkout}
                  >
                    <Trash2 size={14} /> Hủy buổi
                  </button>
                </div>

                <button
                  type="button"
                  className="zen-btn zen-btn-primary fit-finish-workout-btn"
                  onClick={handleCompleteWorkout}
                >
                  <Trophy size={16} /> Hoàn Thành &amp; Lưu Buổi Tập (+{activeWorkoutSummary.liveXp} XP)
                </button>
              </div>
            </>
          ) : (
            /* WORKOUT LAUNCHPAD (NO ACTIVE WORKOUT) */
            <>
              <div className="fit-launchpad-hero-grid">
                {/* Today's Scheduled Workout Card */}
                <div className="fit-launch-hero-card is-today">
                  <div className="fit-launch-kicker">
                    <Calendar size={13} /> LỊCH TẬP HÔM NAY ({getWeekdayViLabel(todayDayOfWeek).toUpperCase()})
                  </div>
                  <h3>{todaySplitPlan ? todaySplitPlan.title : 'Chưa chọn lịch tập tuần'}</h3>
                  {todaySplitPlan && todaySplitPlan.focusMuscles.length > 0 && (
                    <div className="fit-launch-muscle-pills">
                      {todaySplitPlan.focusMuscles.map((mid) => {
                        const s = MUSCLE_GROUP_MAP[mid];
                        return (
                          <span
                            key={mid}
                            style={{ borderColor: s.color, color: s.color }}
                          >
                            {s.nameVi.split(' (')[0]}
                          </span>
                        );
                      })}
                    </div>
                  )}
                  <div className="fit-launch-hero-btns">
                    {todaySplitPlan?.templateId ? (
                      <button
                        type="button"
                        className="zen-btn zen-btn-primary"
                        onClick={() => {
                          const tpl = getTemplateById(todaySplitPlan.templateId);
                          if (tpl) {
                            handleStartWorkoutDraft(
                              buildWorkoutDraftFromTemplate(tpl, allExercises, personalRecords)
                            );
                          }
                        }}
                      >
                        <Play size={14} /> Bắt đầu buổi tập hôm nay
                      </button>
                    ) : (
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        onClick={() => setSubTab('AUDIT')}
                      >
                        📅 Xem &amp; chỉnh lịch tập tuần
                      </button>
                    )}
                    <button
                      type="button"
                      className="zen-btn zen-btn-outline"
                      onClick={() =>
                        handleStartWorkoutDraft({
                          id: `active-blank-${Date.now()}`,
                          title: `Buổi Tập Tự Do (${todayStr})`,
                          startedAt: Date.now(),
                          exercises: [],
                        })
                      }
                    >
                      <Plus size={14} /> Buổi tập trống tự chọn
                    </button>
                  </div>
                </div>

                {/* Smart Rescue Workout for Neglected Muscles */}
                <div className="fit-launch-hero-card is-rescue">
                  <div className="fit-launch-kicker">
                    <Sparkles size={13} /> CỨU TRỢ NHÓM CƠ BỊ BỎ QUÊN (THÔNG MINH)
                  </div>
                  <h3>
                    {neglectedCount > 0
                      ? `Phát hiện ${neglectedCount}/11 nhóm cơ đang ở 0 hiệp tuần này!`
                      : 'Tuyệt vời! Cả 11 nhóm cơ đều đã có hiệp tập tuần này'}
                  </h3>
                  <p>
                    Hệ thống tự động gom tối đa 5 nhóm cơ có số hiệp thấp nhất trong 7 ngày qua để tạo ngay một buổi tập bù chuẩn xác.
                  </p>
                  <button
                    type="button"
                    className="zen-btn zen-btn-primary"
                    onClick={() =>
                      handleStartWorkoutDraft(
                        buildNeglectedRescueDraft(weeklyStats7d, data, personalRecords)
                      )
                    }
                  >
                    <Zap size={14} /> Tạo &amp; Tập Buổi Cứu Trợ Ngay
                  </button>
                </div>
              </div>

              {/* PRE-BUILT WORKOUT TEMPLATES */}
              <div className="fit-panel-card">
                <div className="fit-templates-header">
                  <div>
                    <strong>📋 GIÁO ÁN MẪU CHUẨN 11 NHÓM CƠ (1 CHẠM BẮT ĐẦU)</strong>
                    <p>Mỗi giáo án đã được phối sẵn góc đẩy/kéo/đùi/bắp chân đúng giải phẫu từ video.</p>
                  </div>
                  <div className="fit-seg-toggle">
                    {(
                      [
                        { id: 'ALL', label: 'Tất cả' },
                        { id: 'UPPER_LOWER', label: 'Upper/Lower' },
                        { id: 'PPL', label: 'PPL 6 ngày' },
                        { id: 'HOME', label: '🏠 Tại Nhà' },
                        { id: 'FULL_BODY', label: 'Full Body' },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        className={templateSplitFilter === f.id ? 'is-active' : ''}
                        onClick={() => setTemplateSplitFilter(f.id)}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="fit-templates-grid">
                  {WORKOUT_TEMPLATES.filter(
                    (t) => templateSplitFilter === 'ALL' || t.splitGroup === templateSplitFilter
                  ).map((tpl: WorkoutTemplate) => (
                    <div key={tpl.id} className="fit-template-card">
                      <div className="fit-template-top">
                        <span className="fit-template-badge">
                          {tpl.splitGroup === 'HOME' ? (
                            <>
                              <Home size={11} /> Tại nhà
                            </>
                          ) : (
                            tpl.splitGroup.replace('_', ' / ')
                          )}
                        </span>
                        <span className="fit-template-time">
                          <Clock size={12} /> ~{tpl.estimatedMins} phút • {tpl.exercises.length} bài
                        </span>
                      </div>
                      <h4>{tpl.name}</h4>
                      <p>{tpl.subtitle}</p>
                      <div className="fit-launch-muscle-pills">
                        {tpl.targetMuscles.map((mid) => {
                          const s = MUSCLE_GROUP_MAP[mid];
                          return (
                            <span key={mid} style={{ borderColor: s.color, color: s.color }}>
                              {s.nameVi.split(' (')[0]}
                            </span>
                          );
                        })}
                      </div>
                      <div className="fit-template-ex-preview">
                        {tpl.exercises
                          .slice(0, 4)
                          .map((e) => exMap.get(e.exerciseId)?.nameVi)
                          .filter(Boolean)
                          .join(' • ')}
                        {tpl.exercises.length > 4 ? ` +${tpl.exercises.length - 4} bài` : ''}
                      </div>
                      <div className="fit-template-footer">
                        <button
                          type="button"
                          className="zen-btn zen-btn-primary"
                          onClick={() =>
                            handleStartWorkoutDraft(
                              buildWorkoutDraftFromTemplate(tpl, allExercises, personalRecords)
                            )
                          }
                        >
                          <Play size={14} /> Bắt đầu buổi này
                        </button>
                        <button
                          type="button"
                          className="zen-btn zen-btn-ghost"
                          onClick={() =>
                            onStartWorkoutPomodoro(
                              `💪 ${tpl.name}`,
                              tpl.estimatedMins,
                              tpl.subtitle
                            )
                          }
                          title="Mở Pomodoro trong Lên Núi"
                        >
                          <Timer size={14} /> Pomo
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* ========================================================================
          TAB 4: 11-MUSCLE AUDIT CLIPBOARD (Video 06:51) & WEEKLY SPLIT PLANNER
         ======================================================================== */}
      {subTab === 'AUDIT' && (
        <div className="fit-audit-wrap">
          {/* SMART BIOMECHANICAL DIAGNOSTICS */}
          <div className="fit-diagnostics-grid">
            {diagnostics.map((d) => (
              <div key={d.id} className={`fit-diag-card is-${d.severity.toLowerCase()}`}>
                <div className="fit-diag-head">
                  <strong>{d.title}</strong>
                  {d.focusMuscleId && (
                    <button
                      type="button"
                      className="fit-tiny-btn"
                      onClick={() => {
                        setSelectedMuscle(d.focusMuscleId!);
                        setSubTab('ANATOMY');
                      }}
                    >
                      Soi giải phẫu →
                    </button>
                  )}
                </div>
                <p>{d.detail}</p>
              </div>
            ))}
          </div>

          {/* THE 11-MUSCLE CLIPBOARD TABLE (Directly from Video 06:51!) */}
          <div className="fit-panel-card">
            <div className="fit-templates-header">
              <div>
                <strong>📋 BẢNG KIỂM TOÁN 11 NHÓM CƠ (CLIPBOARD PHỦ TOÀN THÂN)</strong>
                <p>
                  Giống bài kiểm tra cuối video: liệt kê đủ 11 nhóm cơ và bài tập bạn đang dùng cho từng nhóm. Ô nào trống hoặc 0 hiệp/tuần sẽ phát sáng cảnh báo ngay!
                </p>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-primary"
                onClick={() =>
                  handleStartWorkoutDraft(
                    buildNeglectedRescueDraft(weeklyStats7d, data, personalRecords)
                  )
                }
              >
                <Zap size={14} /> Tập bù nhóm đang thiếu
              </button>
            </div>

            <div className="fit-clipboard-table">
              {MUSCLE_GROUPS_11.map((m) => {
                const assignedIds = data.checklistExercises?.[m.id] || [];
                const st = weeklyStats7d[m.id];
                const isBlank = assignedIds.length === 0;
                return (
                  <div
                    key={m.id}
                    className={`fit-clipboard-row ${isBlank ? 'is-blank' : ''} ${
                      st.effectiveSets === 0 ? 'is-zero-week' : ''
                    }`}
                  >
                    <button
                      type="button"
                      className="fit-cb-muscle-col"
                      onClick={() => {
                        setSelectedMuscle(m.id);
                        setSubTab('ANATOMY');
                      }}
                    >
                      <span
                        className="fit-cb-num"
                        style={{ background: `${m.color}28`, color: m.color, borderColor: m.color }}
                      >
                        {m.order}
                      </span>
                      <div>
                        <strong style={{ color: m.color }}>
                          {m.nameVi.split(' (')[0]} {m.id === 'glutes' ? '👑' : ''}
                        </strong>
                        <span>{m.nameEn}</span>
                      </div>
                    </button>

                    <div className="fit-cb-exercises-col">
                      {isBlank ? (
                        <button
                          type="button"
                          className="fit-cb-empty-alert"
                          onClick={() => setPickerState({ mode: 'CHECKLIST', muscleId: m.id })}
                        >
                          ⚠️ Chưa gán bài tập nào! Bấm để thêm bài cho {m.nameVi.split(' (')[0]}
                        </button>
                      ) : (
                        <div className="fit-cb-chips">
                          {assignedIds.map((exId) => {
                            const ex = exMap.get(exId);
                            if (!ex) return null;
                            return (
                              <span key={exId} className="fit-cb-ex-pill">
                                <button
                                  type="button"
                                  className="fit-cb-ex-link"
                                  onClick={() => setDetailExercise(ex)}
                                >
                                  {ex.nameVi}
                                </button>
                                <button
                                  type="button"
                                  className="fit-cb-ex-remove"
                                  onClick={() => handleToggleChecklistExercise(m.id, exId)}
                                  title="Gỡ khỏi Checklist"
                                >
                                  ×
                                </button>
                              </span>
                            );
                          })}
                          <button
                            type="button"
                            className="fit-cb-add-chip"
                            onClick={() => setPickerState({ mode: 'CHECKLIST', muscleId: m.id })}
                          >
                            + Thêm bài
                          </button>
                        </div>
                      )}
                    </div>

                    <div className="fit-cb-volume-col">
                      <div className="fit-cb-vol-top">
                        <strong className={st.effectiveSets === 0 ? 'is-danger-text' : ''}>
                          {st.effectiveSets} / {st.targetWeeklySets} hiệp
                        </strong>
                        <span>{st.pctOfTarget}%</span>
                      </div>
                      <div className="fit-progress-track is-thin">
                        <div
                          className="fit-progress-fill"
                          style={{
                            width: `${Math.min(100, st.pctOfTarget)}%`,
                            background:
                              st.effectiveSets === 0
                                ? '#F87171'
                                : st.status === 'OPTIMAL'
                                ? '#10B981'
                                : m.color,
                          }}
                        />
                      </div>
                    </div>

                    <div className="fit-cb-action-col">
                      <button
                        type="button"
                        className="fit-tiny-btn is-primary"
                        onClick={() =>
                          handleStartWorkoutDraft(
                            buildSingleMuscleDraft(m.id, allExercises, personalRecords)
                          )
                        }
                      >
                        <Play size={12} /> Tập
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* WEEKLY SPLIT PLANNER (4 PRESETS) */}
          <div className="fit-panel-card">
            <div className="fit-templates-header">
              <div>
                <strong>🗓️ LỊCH CHIA BUỔI TUẦN (WEEKLY SPLIT PLANNER)</strong>
                <p>Chọn khung lịch phù hợp quỹ thời gian của bạn — đảm bảo chạm đủ 11 nhóm cơ đều đặn mỗi tuần.</p>
              </div>
            </div>

            <div className="fit-split-presets-row">
              {WEEKLY_SPLIT_PRESETS.map((preset) => {
                const active = data.selectedSplitPresetId === preset.id;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    className={`fit-split-preset-card ${active ? 'is-active' : ''}`}
                    onClick={() => handleApplySplitPreset(preset.id)}
                  >
                    <div className="fit-split-preset-top">
                      <strong>{preset.name}</strong>
                      <span>{preset.daysPerWeek} buổi/tuần</span>
                    </div>
                    <p>{preset.subtitle}</p>
                    <small>🎯 Hợp với: {preset.bestFor}</small>
                  </button>
                );
              })}
            </div>

            <div className="fit-week-days-grid">
              {(data.weeklySplitPlan || []).map((dayPlan) => {
                const isToday = dayPlan.dayOfWeek === todayDayOfWeek;
                const tpl = getTemplateById(dayPlan.templateId);
                return (
                  <div
                    key={dayPlan.dayOfWeek}
                    className={`fit-week-day-card ${isToday ? 'is-today' : ''} ${
                      dayPlan.isRestDay ? 'is-rest' : ''
                    }`}
                  >
                    <div className="fit-week-day-head">
                      <strong>{getWeekdayViLabel(dayPlan.dayOfWeek)}</strong>
                      {isToday && <span className="fit-today-tag">Hôm nay</span>}
                    </div>
                    <div className="fit-week-day-title">{dayPlan.title}</div>
                    <div className="fit-week-day-dots">
                      {dayPlan.focusMuscles.map((mid) => (
                        <span
                          key={mid}
                          className="fit-week-muscle-dot"
                          style={{ background: MUSCLE_GROUP_MAP[mid].color }}
                          title={MUSCLE_GROUP_MAP[mid].nameVi}
                        />
                      ))}
                    </div>
                    {tpl && (
                      <button
                        type="button"
                        className="fit-tiny-btn is-primary"
                        style={{ marginTop: 'auto' }}
                        onClick={() =>
                          handleStartWorkoutDraft(
                            buildWorkoutDraftFromTemplate(tpl, allExercises, personalRecords)
                          )
                        }
                      >
                        <Play size={11} /> Bắt đầu
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================
          TAB 5: PROGRESS, RPG RANK, PERSONAL RECORDS & WORKOUT HISTORY
         ======================================================================== */}
      {subTab === 'PROGRESS' && (
        <div className="fit-progress-wrap">
          {/* RPG RANK & KPI HERO + LIVE 3D HEATMAP HOLOGRAM */}
          <div className="fit-rpg-hero-card">
            <div className="fit-rpg-hologram-slot">
              <HumanBody3DViewer
                selectedMuscle={selectedMuscle}
                displayMode="HEATMAP"
                stats={weeklyStats7d}
                compactHologram
                height={176}
              />
            </div>

            <div className="fit-rpg-left">
              <div
                className="fit-rpg-emblem"
                style={{
                  borderColor: rpgRank.tierColor,
                  boxShadow: `0 0 24px ${rpgRank.tierColor}44`,
                }}
              >
                <span>{rpgRank.tierIcon}</span>
                <strong>LVL {rpgRank.level}</strong>
              </div>
              <div>
                <div className="fit-rpg-kicker">XẾP HẠNG THỂ HÌNH BODY FORGE</div>
                <h2 style={{ color: rpgRank.tierColor }}>{rpgRank.tierName}</h2>
                <div className="fit-rpg-xp-line">
                  <span>
                    Tổng XP: <strong>{rpgRank.totalXp.toLocaleString('vi-VN')} XP</strong>
                  </span>
                  <span>
                    Còn {rpgRank.xpForNextLevel - rpgRank.xpInLevel} XP lên Lvl {rpgRank.level + 1}
                  </span>
                </div>
                <div className="fit-progress-track" style={{ maxWidth: 360 }}>
                  <div
                    className="fit-progress-fill"
                    style={{ width: `${rpgRank.progressPct}%`, background: rpgRank.tierColor }}
                  />
                </div>
              </div>
            </div>

            <div className="fit-rpg-kpis">
              <div className="fit-kpi-box">
                <span>Buổi tập</span>
                <strong>{rpgRank.totalWorkouts}</strong>
                <small>{rpgRank.weeklyWorkoutsCount} buổi tuần này</small>
              </div>
              <div className="fit-kpi-box">
                <span>Tổng số hiệp</span>
                <strong>{rpgRank.totalSets}</strong>
                <small>Hiệp chính thức</small>
              </div>
              <div className="fit-kpi-box">
                <span>Tổng tải trọng</span>
                <strong>{formatVolumeDisplay(rpgRank.totalVolumeKg, data.weightUnit)}</strong>
                <small>Tích lũy toàn thời gian</small>
              </div>
              <div className="fit-kpi-box">
                <span>Độ phủ tuần</span>
                <strong style={{ color: rpgRank.coveredMusclesCount === 11 ? '#10B981' : '#FF9F43' }}>
                  {rpgRank.coveredMusclesCount}/11
                </strong>
                <small>Nhóm cơ toàn thân</small>
              </div>
            </div>
          </div>

          {/* TWO-COL: BODY METRICS (ABS LEAN TRACKER) + PERSONAL RECORDS */}
          <div className="fit-progress-two-col">
            {/* Lean-Abs Body Metrics Card */}
            <div className="fit-panel-card">
              <div className="fit-section-mini-head">
                <strong>
                  <Scale size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                  CHỈ SỐ CƠ THỂ &amp; LỘ 6 MÚI
                </strong>
                <button
                  type="button"
                  className="fit-tiny-btn is-primary"
                  onClick={() => setBodyMetricModalOpen(true)}
                >
                  <Plus size={12} /> Ghi chỉ số
                </button>
              </div>
              <p className="fit-muted-note">
                Nhớ nguyên lý nhóm cơ #7 (Bụng): <strong>Tập để xây múi dày — Giảm mỡ để lộ múi!</strong> Theo dõi cân nặng, % mỡ &amp; vòng eo định kỳ hàng tuần.
              </p>

              {(data.bodyMetrics || []).length === 0 ? (
                <div className="fit-empty-note" style={{ padding: '18px 12px' }}>
                  Chưa có bản ghi chỉ số cơ thể nào. Bấm <strong>+ Ghi chỉ số</strong> để lưu mốc khởi đầu!
                </div>
              ) : (
                <div className="fit-metrics-list">
                  {(data.bodyMetrics || []).slice(0, 8).map((bm) => (
                    <div key={bm.id} className="fit-metric-row">
                      <span className="fit-metric-date">{bm.date}</span>
                      <div className="fit-metric-vals">
                        {bm.weightKg !== undefined && <strong>{bm.weightKg} kg</strong>}
                        {bm.bodyFatPct !== undefined && (
                          <span className="fit-metric-bf">{bm.bodyFatPct}% mỡ</span>
                        )}
                        {bm.waistCm !== undefined && <span>Eo {bm.waistCm} cm</span>}
                      </div>
                      <button
                        type="button"
                        className="fit-set-del-btn"
                        onClick={() =>
                          onUpdateData((prev) => ({
                            ...prev,
                            bodyMetrics: (prev.bodyMetrics || []).filter((x) => x.id !== bm.id),
                          }))
                        }
                        title="Xóa bản ghi"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Personal Records PR Leaderboard */}
            <div className="fit-panel-card">
              <div className="fit-section-mini-head">
                <strong>
                  <TrendingUp size={14} style={{ verticalAlign: -2, marginRight: 6 }} />
                  KỶ LỤC SỨC MẠNH CÁ NHÂN (PR &amp; 1RM)
                </strong>
                <select
                  className="fit-mini-select"
                  value={prMuscleFilter}
                  onChange={(e) => setPrMuscleFilter(e.target.value as MuscleGroupId | 'ALL')}
                >
                  <option value="ALL">Tất cả 11 nhóm cơ</option>
                  {MUSCLE_GROUPS_11.map((m) => (
                    <option key={m.id} value={m.id}>
                      #{m.order} {m.nameVi.split(' (')[0]}
                    </option>
                  ))}
                </select>
              </div>

              {prList.length === 0 ? (
                <div className="fit-empty-note" style={{ padding: '18px 12px' }}>
                  Hoàn thành buổi tập đầu tiên trong <strong>Phòng Tập</strong> để hệ thống tự tính Kỷ Lục PR &amp; ước tính 1RM cho từng bài!
                </div>
              ) : (
                <div className="fit-pr-list">
                  {prList.slice(0, 12).map((pr) => {
                    const spec = MUSCLE_GROUP_MAP[pr.primaryMuscle];
                    return (
                      <div key={pr.exerciseId} className="fit-pr-row">
                        <div className="fit-pr-left">
                          <span className="fit-chip-dot" style={{ background: spec.color }} />
                          <div>
                            <strong>{pr.exerciseName}</strong>
                            <small>
                              {spec.nameVi.split(' (')[0]} • Đạt ngày {pr.bestDate} • {pr.totalSetsAllTime} hiệp
                            </small>
                          </div>
                        </div>
                        <div className="fit-pr-right">
                          <strong>
                            {formatWeightDisplay(pr.maxWeightKg, data.weightUnit)} × {pr.bestRepsAtMax}
                          </strong>
                          {pr.estimated1RmKg > 0 && (
                            <small>1RM ~ {formatWeightDisplay(pr.estimated1RmKg, data.weightUnit)}</small>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* WORKOUT HISTORY LOG */}
          <div className="fit-panel-card">
            <div className="fit-templates-header">
              <div>
                <strong>📜 NHẬT KÝ CÁC BUỔI TẬP ĐÃ HOÀN THÀNH ({filteredHistoryLogs.length})</strong>
                <p>Xem lại từng hiệp đã nâng hoặc bấm "Tập lại" để tăng tiến mức tạ so với lần trước.</p>
              </div>
              <div className="fit-search-input-wrap" style={{ maxWidth: 280 }}>
                <Search size={14} />
                <input
                  type="text"
                  className="fit-search-input"
                  placeholder="Tìm theo tên buổi, bài tập, ngày..."
                  value={historySearch}
                  onChange={(e) => setHistorySearch(e.target.value)}
                />
              </div>
            </div>

            {filteredHistoryLogs.length === 0 ? (
              <div className="fit-empty-note">
                Chưa có buổi tập nào trong nhật ký. Vào <strong>🔥 Phòng Tập &amp; Ghi Hiệp</strong> để bắt đầu buổi đầu tiên!
              </div>
            ) : (
              <div className="fit-history-stack">
                {filteredHistoryLogs.map((w) => {
                  const isExp = Boolean(expandedLogIds[w.id]);
                  return (
                    <div key={w.id} className="fit-history-card">
                      <div className="fit-history-head">
                        <button
                          type="button"
                          className="fit-history-toggle"
                          onClick={() =>
                            setExpandedLogIds((prev) => ({ ...prev, [w.id]: !prev[w.id] }))
                          }
                        >
                          {isExp ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                          <div style={{ textAlign: 'left' }}>
                            <div className="fit-history-title-line">
                              <strong>{w.title}</strong>
                              <span className="fit-history-date">{w.date}</span>
                              <span className="fit-live-xp-pill">+{w.xpEarned} XP</span>
                            </div>
                            <div className="fit-history-sub">
                              ⏱️ {w.durationMins} phút • {w.totalCompletedSets} hiệp •{' '}
                              {formatVolumeDisplay(w.totalVolumeKg, data.weightUnit)} •{' '}
                              {w.musclesTrained
                                .map((mid) => MUSCLE_GROUP_MAP[mid]?.nameVi.split(' (')[0])
                                .filter(Boolean)
                                .join(', ')}
                            </div>
                          </div>
                        </button>

                        <div className="fit-history-actions">
                          <button
                            type="button"
                            className="fit-tiny-btn is-primary"
                            onClick={() => handleRepeatSession(w)}
                            title="Khởi chạy lại buổi tập này với cùng các mức tạ để tăng tiến"
                          >
                            <RefreshCw size={12} /> Tập lại
                          </button>
                          <button
                            type="button"
                            className="fit-star-btn is-danger"
                            onClick={() =>
                              onUpdateData((prev) => ({
                                ...prev,
                                workoutLogs: (prev.workoutLogs || []).filter((x) => x.id !== w.id),
                              }))
                            }
                            title="Xóa buổi tập này khỏi lịch sử"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>

                      {isExp && (
                        <div className="fit-history-details">
                          {w.exercises.map((ex) => {
                            const sp = MUSCLE_GROUP_MAP[ex.primaryMuscle];
                            return (
                              <div key={ex.id} className="fit-history-ex-line">
                                <span
                                  className="fit-chip-dot"
                                  style={{ background: sp?.color || '#FF9F43' }}
                                />
                                <strong>{ex.exerciseName}:</strong>
                                <span className="fit-history-sets-str">
                                  {ex.sets
                                    .map(
                                      (s) =>
                                        `${formatWeightDisplay(s.weightKg, data.weightUnit)} × ${s.reps}`
                                    )
                                    .join('  |  ')}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== MODALS (ZenModal) ==================== */}
      <ExerciseDetailModal
        exercise={detailExercise}
        weightUnit={data.weightUnit}
        pr={detailExercise ? personalRecords[detailExercise.id] : undefined}
        isFavorite={detailExercise ? favoriteSet.has(detailExercise.id) : false}
        isInChecklist={
          detailExercise
            ? (data.checklistExercises?.[detailExercise.primaryMuscle] || []).includes(
                detailExercise.id
              )
            : false
        }
        hasActiveWorkout={Boolean(data.activeWorkout)}
        onClose={() => setDetailExercise(null)}
        onToggleFavorite={handleToggleFavorite}
        onToggleChecklist={handleToggleChecklistExercise}
        onAddToWorkout={handleAddExerciseToActiveWorkout}
        onSelectMuscle={(mid) => {
          setSelectedMuscle(mid);
          setSubTab('ANATOMY');
        }}
      />

      <ExercisePickerModal
        isOpen={Boolean(pickerState)}
        title={
          pickerState?.mode === 'CHECKLIST'
            ? `Gắn bài tập cho #${MUSCLE_GROUP_MAP[pickerState.muscleId].order} ${
                MUSCLE_GROUP_MAP[pickerState.muscleId].nameVi
              }`
            : 'Thêm Bài Tập Vào Buổi Đang Tập'
        }
        subtitle={
          pickerState?.mode === 'CHECKLIST'
            ? 'Bấm vào bài tập để gắn hoặc gỡ khỏi Bảng Kiểm Toán 11 Nhóm Cơ'
            : 'Chọn bất kỳ bài nào trong 11 nhóm cơ để đưa vào Phòng Tập'
        }
        exercises={allExercises}
        initialMuscle={pickerState?.mode === 'CHECKLIST' ? pickerState.muscleId : 'ALL'}
        selectedIds={
          pickerState?.mode === 'CHECKLIST'
            ? data.checklistExercises?.[pickerState.muscleId] || []
            : (data.activeWorkout?.exercises || []).map((e) => e.exerciseId)
        }
        onSelect={(ex) => {
          if (pickerState?.mode === 'CHECKLIST') {
            handleToggleChecklistExercise(pickerState.muscleId, ex.id);
          } else {
            handleAddExerciseToActiveWorkout(ex);
            setPickerState(null);
          }
        }}
        onClose={() => setPickerState(null)}
      />

      <CustomExerciseModal
        isOpen={customExModalOpen}
        defaultMuscle={selectedMuscle}
        onSave={handleSaveCustomExercise}
        onClose={() => setCustomExModalOpen(false)}
      />

      <BodyMetricModal
        isOpen={bodyMetricModalOpen}
        todayStr={todayStr}
        onSave={handleSaveBodyMetric}
        onClose={() => setBodyMetricModalOpen(false)}
      />

      <FitnessSettingsModal
        isOpen={settingsModalOpen}
        data={data}
        onUpdateData={onUpdateData}
        onExportJson={handleExportJson}
        onImportJson={handleImportJson}
        onClose={() => setSettingsModalOpen(false)}
      />
    </div>
  );
};
