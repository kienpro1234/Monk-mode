import {
  ActiveWorkoutDraft,
  FitnessExercise,
  FitnessHubData,
  MuscleGroupId,
  WorkoutExerciseLog,
  WorkoutSessionLog,
  WorkoutSetLog,
} from '../types/models';
import {
  BUILT_IN_EXERCISES,
  DEFAULT_CHECKLIST_EXERCISES,
  MUSCLE_GROUPS_11,
  MUSCLE_GROUP_MAP,
  WEEKLY_SPLIT_PRESETS,
  WORKOUT_TEMPLATES,
  WorkoutTemplate,
} from '../data/fitnessData';
import { shiftDateStr } from './mountainLaws';

export type MuscleVolumeStatus = 'NEGLECTED' | 'LOW' | 'BUILDING' | 'OPTIMAL';

export interface MusclePeriodStat {
  muscleId: MuscleGroupId;
  directSets: number;
  secondarySets: number;
  effectiveSets: number; // directSets + secondarySets * 0.5
  weeklyAvgSets: number;
  targetWeeklySets: number;
  pctOfTarget: number;
  sessionsCount: number;
  volumeKg: number;
  lastTrainedDate: string | null;
  status: MuscleVolumeStatus;
}

export interface BodyBalanceDiagnostic {
  id: string;
  severity: 'DANGER' | 'WARNING' | 'INFO' | 'GOOD';
  title: string;
  detail: string;
  focusMuscleId?: MuscleGroupId;
}

export interface FitnessRpgRank {
  totalXp: number;
  level: number;
  xpInLevel: number;
  xpForNextLevel: number;
  progressPct: number;
  tierName: string;
  tierIcon: string;
  tierColor: string;
  totalWorkouts: number;
  totalSets: number;
  totalVolumeKg: number;
  weeklyWorkoutsCount: number;
  coveredMusclesCount: number;
}

export interface ExercisePersonalRecord {
  exerciseId: string;
  exerciseName: string;
  primaryMuscle: MuscleGroupId;
  maxWeightKg: number;
  bestRepsAtMax: number;
  estimated1RmKg: number;
  bestDate: string;
  lastWeightKg: number;
  lastReps: number;
  lastDate: string;
  totalSetsAllTime: number;
}

export function createDefaultFitnessHubData(): FitnessHubData {
  const defaultPreset = WEEKLY_SPLIT_PRESETS[0];
  const defaultTargets: Partial<Record<MuscleGroupId, number>> = {};
  MUSCLE_GROUPS_11.forEach((m) => {
    defaultTargets[m.id] = m.defaultWeeklyTargetSets;
  });

  return {
    weightUnit: 'kg',
    weeklyTargets: defaultTargets,
    checklistExercises: { ...DEFAULT_CHECKLIST_EXERCISES },
    workoutLogs: [],
    activeWorkout: null,
    customExercises: [],
    favoriteExerciseIds: [
      'ex-lateral-raise',
      'ex-incline-press',
      'ex-pull-up',
      'ex-overhead-tricep-ext',
      'ex-hip-thrust',
      'ex-squat',
      'ex-rdl',
    ],
    selectedSplitPresetId: defaultPreset.id,
    weeklySplitPlan: defaultPreset.days.map((d) => ({ ...d, focusMuscles: [...d.focusMuscles] })),
    bodyMetrics: [],
    syncToMonkTimeAudit: true,
  };
}

export function normalizeFitnessHubData(raw?: FitnessHubData | null): FitnessHubData {
  const fallback = createDefaultFitnessHubData();
  if (!raw || typeof raw !== 'object') return fallback;

  const mergedTargets: Partial<Record<MuscleGroupId, number>> = { ...fallback.weeklyTargets };
  if (raw.weeklyTargets && typeof raw.weeklyTargets === 'object') {
    for (const m of MUSCLE_GROUPS_11) {
      const val = Number(raw.weeklyTargets[m.id]);
      if (Number.isFinite(val) && val >= 2 && val <= 40) {
        mergedTargets[m.id] = Math.round(val);
      }
    }
  }

  const mergedChecklist: Partial<Record<MuscleGroupId, string[]>> = {};
  for (const m of MUSCLE_GROUPS_11) {
    if (raw.checklistExercises && Array.isArray(raw.checklistExercises[m.id])) {
      mergedChecklist[m.id] = raw.checklistExercises[m.id]!.filter(
        (x): x is string => typeof x === 'string' && x.trim().length > 0
      );
    } else if (!raw.checklistExercises) {
      mergedChecklist[m.id] = [...(DEFAULT_CHECKLIST_EXERCISES[m.id] || [])];
    } else {
      mergedChecklist[m.id] = [];
    }
  }

  return {
    weightUnit: raw.weightUnit === 'lb' ? 'lb' : 'kg',
    weeklyTargets: mergedTargets,
    checklistExercises: mergedChecklist,
    workoutLogs: Array.isArray(raw.workoutLogs) ? raw.workoutLogs : [],
    activeWorkout: raw.activeWorkout || null,
    customExercises: Array.isArray(raw.customExercises) ? raw.customExercises : [],
    favoriteExerciseIds: Array.isArray(raw.favoriteExerciseIds)
      ? raw.favoriteExerciseIds
      : fallback.favoriteExerciseIds,
    selectedSplitPresetId: raw.selectedSplitPresetId || fallback.selectedSplitPresetId,
    weeklySplitPlan:
      Array.isArray(raw.weeklySplitPlan) && raw.weeklySplitPlan.length === 7
        ? raw.weeklySplitPlan
        : fallback.weeklySplitPlan,
    bodyMetrics: Array.isArray(raw.bodyMetrics) ? raw.bodyMetrics : [],
    syncToMonkTimeAudit: raw.syncToMonkTimeAudit !== false,
  };
}

export function getAllExercises(data: FitnessHubData): FitnessExercise[] {
  const custom = Array.isArray(data.customExercises) ? data.customExercises : [];
  return [...BUILT_IN_EXERCISES, ...custom];
}

export function formatWeightDisplay(weightKg: number, unit: 'kg' | 'lb'): string {
  if (!Number.isFinite(weightKg) || weightKg <= 0) return 'BW';
  if (unit === 'lb') {
    const lb = Math.round(weightKg * 2.20462 * 2) / 2;
    return `${lb} lb`;
  }
  const rounded = Math.round(weightKg * 10) / 10;
  return `${rounded} kg`;
}

export function formatVolumeDisplay(volumeKg: number, unit: 'kg' | 'lb'): string {
  const val = unit === 'lb' ? Math.round(volumeKg * 2.20462) : Math.round(volumeKg);
  return `${val.toLocaleString('vi-VN')} ${unit}`;
}

export function computeMusclePeriodStats(
  data: FitnessHubData,
  todayStr: string,
  rangeDays: 7 | 30 | 90 = 7
): Record<MuscleGroupId, MusclePeriodStat> {
  const allExercises = getAllExercises(data);
  const exMap = new Map(allExercises.map((e) => [e.id, e]));
  const cutoffDate = shiftDateStr(todayStr, -(rangeDays - 1));
  const weeksMultiplier = Math.max(1, rangeDays / 7);

  const directMap: Record<MuscleGroupId, number> = {} as Record<MuscleGroupId, number>;
  const secondaryMap: Record<MuscleGroupId, number> = {} as Record<MuscleGroupId, number>;
  const volumeMap: Record<MuscleGroupId, number> = {} as Record<MuscleGroupId, number>;
  const sessionDatesMap: Record<MuscleGroupId, Set<string>> = {} as Record<MuscleGroupId, Set<string>>;
  const lastDateMap: Record<MuscleGroupId, string | null> = {} as Record<MuscleGroupId, string | null>;

  for (const m of MUSCLE_GROUPS_11) {
    directMap[m.id] = 0;
    secondaryMap[m.id] = 0;
    volumeMap[m.id] = 0;
    sessionDatesMap[m.id] = new Set();
    lastDateMap[m.id] = null;
  }

  for (const session of data.workoutLogs || []) {
    const inWindow = session.date >= cutoffDate && session.date <= todayStr;
    for (const exLog of session.exercises || []) {
      const completedWorkingSets = (exLog.sets || []).filter((s) => s.completed && !s.isWarmup);
      if (completedWorkingSets.length === 0) continue;

      const meta = exMap.get(exLog.exerciseId);
      const primary: MuscleGroupId = meta?.primaryMuscle || exLog.primaryMuscle;
      const secondaries: MuscleGroupId[] = meta?.secondaryMuscles || [];

      if (MUSCLE_GROUP_MAP[primary]) {
        if (!lastDateMap[primary] || session.date > lastDateMap[primary]!) {
          lastDateMap[primary] = session.date;
        }
      }

      if (!inWindow) continue;

      const setsCount = completedWorkingSets.length;
      const vol = completedWorkingSets.reduce(
        (sum, s) => sum + Math.max(0, Number(s.weightKg) || 0) * Math.max(0, Number(s.reps) || 0),
        0
      );

      if (MUSCLE_GROUP_MAP[primary]) {
        directMap[primary] += setsCount;
        volumeMap[primary] += vol;
        sessionDatesMap[primary].add(session.date);
      }

      for (const sec of secondaries) {
        if (sec !== primary && MUSCLE_GROUP_MAP[sec]) {
          secondaryMap[sec] += setsCount;
        }
      }
    }
  }

  const result: Record<MuscleGroupId, MusclePeriodStat> = {} as Record<MuscleGroupId, MusclePeriodStat>;
  for (const m of MUSCLE_GROUPS_11) {
    const direct = directMap[m.id];
    const secondary = secondaryMap[m.id];
    const effective = Math.round((direct + secondary * 0.5) * 10) / 10;
    const weeklyAvg = Math.round((effective / weeksMultiplier) * 10) / 10;
    const target = data.weeklyTargets?.[m.id] ?? m.defaultWeeklyTargetSets;
    const pct = target > 0 ? Math.min(150, Math.round((weeklyAvg / target) * 100)) : 0;

    let status: MuscleVolumeStatus = 'NEGLECTED';
    if (effective <= 0) status = 'NEGLECTED';
    else if (pct < 45) status = 'LOW';
    else if (pct < 85) status = 'BUILDING';
    else status = 'OPTIMAL';

    result[m.id] = {
      muscleId: m.id,
      directSets: direct,
      secondarySets: secondary,
      effectiveSets: effective,
      weeklyAvgSets: weeklyAvg,
      targetWeeklySets: target,
      pctOfTarget: pct,
      sessionsCount: sessionDatesMap[m.id].size,
      volumeKg: Math.round(volumeMap[m.id]),
      lastTrainedDate: lastDateMap[m.id],
      status,
    };
  }

  return result;
}

export function computeBodyBalanceDiagnostics(
  weeklyStats: Record<MuscleGroupId, MusclePeriodStat>,
  data: FitnessHubData
): BodyBalanceDiagnostic[] {
  const diags: BodyBalanceDiagnostic[] = [];

  const neglected = MUSCLE_GROUPS_11.filter((m) => weeklyStats[m.id].effectiveSets === 0);
  const totalSetsWeek = MUSCLE_GROUPS_11.reduce((s, m) => s + weeklyStats[m.id].directSets, 0);

  if (totalSetsWeek === 0) {
    diags.push({
      id: 'diag-start',
      severity: 'INFO',
      title: 'Sẵn sàng khởi động tuần tập 11 nhóm cơ!',
      detail:
        'Tuần này bạn chưa ghi hiệp nào. Hãy chọn một buổi tập mẫu (Push/Pull/Legs, Upper/Lower hoặc Tại Nhà) để kích hoạt bản đồ nhiệt cơ thể!',
    });
  } else if (neglected.length > 0) {
    diags.push({
      id: 'diag-neglected',
      severity: neglected.length >= 4 ? 'DANGER' : 'WARNING',
      title: `Phát hiện ${neglected.length}/11 nhóm cơ đang ở mức 0 hiệp tuần này`,
      detail: `Chưa tập: ${neglected.map((m) => m.nameVi.split(' (')[0]).join(', ')}. Bấm nút "Tạo buổi cứu trợ nhóm cơ bỏ quên" trong Phòng Tập để bù ngay!`,
      focusMuscleId: neglected[0].id,
    });
  } else {
    diags.push({
      id: 'diag-all-11',
      severity: 'GOOD',
      title: '🏆 Đỉnh cao! Bạn đã chạm đủ 11/11 nhóm cơ trong 7 ngày qua!',
      detail:
        'Không nhóm cơ nào bị bỏ quên. Tiếp tục duy trì tăng tiến mức tạ (Progressive Overload) để xây hình thể cân đối đẹp từ mọi góc nhìn.',
    });
  }

  // Quad vs Hamstring Knee Safety Check (from Video #10)
  const quadsEff = weeklyStats.quads.effectiveSets;
  const hamsEff = weeklyStats.hamstrings.effectiveSets;
  if (quadsEff >= 4 && hamsEff < quadsEff * 0.6) {
    diags.push({
      id: 'diag-quad-ham',
      severity: 'DANGER',
      title: '⚠️ Cảnh báo lệch Đùi Trước / Đùi Sau (Nguy cơ đau khớp gối)',
      detail: `Đùi trước đang có ${quadsEff} hiệp quy đổi, trong khi Đùi sau chỉ có ${hamsEff} hiệp. Như video giải thích, bỏ quên Đùi sau gây mất cân bằng lực và dễ đau gối — hãy thêm Leg Curl & RDL!`,
      focusMuscleId: 'hamstrings',
    });
  }

  // Glutes & Lower back protection (from Video #8)
  if (totalSetsWeek >= 8 && weeklyStats.glutes.effectiveSets < 3) {
    diags.push({
      id: 'diag-glutes',
      severity: 'WARNING',
      title: '👑 Cơ Mông (lớn nhất cơ thể) đang được tập quá ít',
      detail:
        'Cơ Mông yếu sẽ khiến Lưng Dưới phải gánh thay lực đẩy hông → tăng nguy cơ chấn thương thắt lưng. Hãy thêm Hip Thrust, Deep Squat hoặc Deadlift!',
      focusMuscleId: 'glutes',
    });
  }

  // Triceps = 2/3 upper arm check (from Video #5)
  if (weeklyStats.biceps.directSets >= 6 && weeklyStats.triceps.directSets < weeklyStats.biceps.directSets * 0.65) {
    diags.push({
      id: 'diag-triceps-biceps',
      severity: 'INFO',
      title: '⚡ Bắp tay muốn to nhanh: Đừng để Tay Sau thua Tay Trước!',
      detail: `Tay sau chiếm tới 2/3 chu vi bắp tay! Hiện bạn tập Tay trước (${weeklyStats.biceps.directSets} hiệp) nhiều hơn Tay sau (${weeklyStats.triceps.directSets} hiệp). Nhớ thêm Overhead Extension cho Đầu Dài nhé.`,
      focusMuscleId: 'triceps',
    });
  }

  // Push vs Pull Posture Balance (Chest + Shoulders vs Back)
  const pushSets = weeklyStats.chest.directSets;
  const pullSets = weeklyStats.back.directSets;
  if (pushSets >= 6 && pullSets < pushSets * 0.7) {
    diags.push({
      id: 'diag-push-pull',
      severity: 'WARNING',
      title: '⚖️ Đang Đẩy (Ngực) nhiều hơn Kéo (Lưng)',
      detail: `Ngực đang ${pushSets} hiệp trực tiếp trong khi Lưng mới ${pullSets} hiệp. Cân bằng Kéo ≥ Đẩy giúp chống gù vai và giữ dáng chữ V sắc nét.`,
      focusMuscleId: 'back',
    });
  }

  // Calves frequency insight (from Video #11)
  if (totalSetsWeek >= 10 && weeklyStats.calves.sessionsCount < 2) {
    diags.push({
      id: 'diag-calves-freq',
      severity: 'INFO',
      title: '💎 Bắp Chân thích tần suất cao (2–3+ buổi/tuần)',
      detail: `Tuần này bạn mới tập Bắp chân ${weeklyStats.calves.sessionsCount} buổi. Hãy xen kẽ Standing Calf Raise (thẳng gối) và Seated Calf Raise (gập gối) 3 buổi/tuần để phá vỡ sự "lì đòn"!`,
      focusMuscleId: 'calves',
    });
  }

  // Checklist gap detection (from Video 06:51 Clipboard)
  const emptyChecklistMuscles = MUSCLE_GROUPS_11.filter(
    (m) => !(data.checklistExercises?.[m.id] && data.checklistExercises[m.id]!.length > 0)
  );
  if (emptyChecklistMuscles.length > 0) {
    diags.push({
      id: 'diag-checklist-gap',
      severity: 'WARNING',
      title: `📋 Bảng Kiểm Toán 11 Nhóm Cơ đang trống ${emptyChecklistMuscles.length} ô`,
      detail: `Nhóm cơ chưa gán bài tập cố định: ${emptyChecklistMuscles
        .map((m) => m.nameVi.split(' (')[0])
        .join(', ')}. Vào tab Kiểm Toán 11 Nhóm Cơ để điền bài tập ngay!`,
      focusMuscleId: emptyChecklistMuscles[0].id,
    });
  }

  return diags;
}

export function computeFitnessRpgRank(
  workoutLogs: WorkoutSessionLog[],
  weeklyStats: Record<MuscleGroupId, MusclePeriodStat>,
  todayStr: string
): FitnessRpgRank {
  const cutoff7 = shiftDateStr(todayStr, -6);
  let totalXp = 0;
  let totalSets = 0;
  let totalVolumeKg = 0;
  let weeklyWorkoutsCount = 0;

  for (const w of workoutLogs || []) {
    totalXp += Number(w.xpEarned) || (Number(w.totalCompletedSets) || 0) * 15 + 40;
    totalSets += Number(w.totalCompletedSets) || 0;
    totalVolumeKg += Number(w.totalVolumeKg) || 0;
    if (w.date >= cutoff7 && w.date <= todayStr) {
      weeklyWorkoutsCount += 1;
    }
  }

  // Level progression curve: 250 XP per level initially, gently scaling
  let level = 1;
  let remaining = totalXp;
  let xpNeeded = 250;
  while (remaining >= xpNeeded) {
    remaining -= xpNeeded;
    level += 1;
    xpNeeded = Math.round(250 + (level - 1) * 65);
  }

  const progressPct = Math.min(100, Math.round((remaining / xpNeeded) * 100));
  const coveredMusclesCount = MUSCLE_GROUPS_11.filter(
    (m) => weeklyStats[m.id].effectiveSets > 0
  ).length;

  let tierName = 'Tân Binh (Iron)';
  let tierIcon = '🥉';
  let tierColor = '#94A3B8';
  if (level >= 40) {
    tierName = 'Hắc Diện Thạch (Obsidian)';
    tierIcon = '🖤';
    tierColor = '#E879F9';
  } else if (level >= 25) {
    tierName = 'Kim Cương (Diamond)';
    tierIcon = '💎';
    tierColor = '#38BDF8';
  } else if (level >= 15) {
    tierName = 'Bạch Kim (Platinum)';
    tierIcon = '⚔️';
    tierColor = '#52A088';
  } else if (level >= 8) {
    tierName = 'Chiến Binh Vàng (Gold)';
    tierIcon = '🏆';
    tierColor = '#FACC15';
  } else if (level >= 4) {
    tierName = 'Thép Tôi (Silver)';
    tierIcon = '🛡️';
    tierColor = '#CBD5E1';
  }

  return {
    totalXp,
    level,
    xpInLevel: remaining,
    xpForNextLevel: xpNeeded,
    progressPct,
    tierName,
    tierIcon,
    tierColor,
    totalWorkouts: (workoutLogs || []).length,
    totalSets,
    totalVolumeKg: Math.round(totalVolumeKg),
    weeklyWorkoutsCount,
    coveredMusclesCount,
  };
}

export function computeExercisePersonalRecords(
  workoutLogs: WorkoutSessionLog[],
  allExercises: FitnessExercise[]
): Record<string, ExercisePersonalRecord> {
  const exMap = new Map(allExercises.map((e) => [e.id, e]));
  const records: Record<string, ExercisePersonalRecord> = {};

  // Sort oldest -> newest so "last" is always the most recent
  const sorted = [...(workoutLogs || [])].sort((a, b) => (a.finishedAt || 0) - (b.finishedAt || 0));

  for (const w of sorted) {
    for (const ex of w.exercises || []) {
      const doneSets = (ex.sets || []).filter((s) => s.completed && !s.isWarmup && s.reps > 0);
      if (doneSets.length === 0) continue;

      const meta = exMap.get(ex.exerciseId);
      let existing = records[ex.exerciseId];

      for (const s of doneSets) {
        const weight = Math.max(0, Number(s.weightKg) || 0);
        const reps = Math.max(1, Number(s.reps) || 1);
        const est1Rm = weight > 0 ? Math.round(weight * (1 + reps / 30) * 10) / 10 : 0;

        if (!existing) {
          existing = {
            exerciseId: ex.exerciseId,
            exerciseName: meta?.nameVi || ex.exerciseName,
            primaryMuscle: meta?.primaryMuscle || ex.primaryMuscle,
            maxWeightKg: weight,
            bestRepsAtMax: reps,
            estimated1RmKg: est1Rm,
            bestDate: w.date,
            lastWeightKg: weight,
            lastReps: reps,
            lastDate: w.date,
            totalSetsAllTime: 1,
          };
          records[ex.exerciseId] = existing;
        } else {
          existing.totalSetsAllTime += 1;
          existing.lastWeightKg = weight;
          existing.lastReps = reps;
          existing.lastDate = w.date;
          if (
            est1Rm > existing.estimated1RmKg ||
            (est1Rm === 0 && reps > existing.bestRepsAtMax) ||
            (weight > existing.maxWeightKg && est1Rm >= existing.estimated1RmKg)
          ) {
            existing.maxWeightKg = Math.max(existing.maxWeightKg, weight);
            existing.bestRepsAtMax = reps;
            existing.estimated1RmKg = est1Rm;
            existing.bestDate = w.date;
          }
        }
      }
    }
  }

  return records;
}

export function createExerciseLogItem(
  exercise: FitnessExercise,
  defaultSets: number,
  defaultReps: number,
  defaultWeightKg: number,
  pr?: ExercisePersonalRecord
): WorkoutExerciseLog {
  const weight = pr && pr.lastWeightKg > 0 ? pr.lastWeightKg : defaultWeightKg;
  const reps = pr && pr.lastReps > 0 ? pr.lastReps : defaultReps;
  const sets: WorkoutSetLog[] = Array.from({ length: Math.max(1, defaultSets) }, (_, idx) => ({
    id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}-${idx}`,
    weightKg: weight,
    reps,
    completed: false,
  }));

  return {
    id: `wex-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    exerciseId: exercise.id,
    exerciseName: exercise.nameVi,
    primaryMuscle: exercise.primaryMuscle,
    sets,
  };
}

export function buildWorkoutDraftFromTemplate(
  template: WorkoutTemplate,
  allExercises: FitnessExercise[],
  prs: Record<string, ExercisePersonalRecord>
): ActiveWorkoutDraft {
  const exMap = new Map(allExercises.map((e) => [e.id, e]));
  const exercises: WorkoutExerciseLog[] = [];

  for (const item of template.exercises) {
    const ex = exMap.get(item.exerciseId);
    if (!ex) continue;
    exercises.push(
      createExerciseLogItem(ex, item.defaultSets, item.defaultReps, item.defaultWeightKg, prs[ex.id])
    );
  }

  return {
    id: `active-${Date.now()}`,
    title: template.name,
    templateId: template.id,
    startedAt: Date.now(),
    exercises,
  };
}

export function buildNeglectedRescueDraft(
  weeklyStats: Record<MuscleGroupId, MusclePeriodStat>,
  data: FitnessHubData,
  prs: Record<string, ExercisePersonalRecord>
): ActiveWorkoutDraft {
  const allExercises = getAllExercises(data);
  const exMap = new Map(allExercises.map((e) => [e.id, e]));

  // Pick up to 5 muscles with lowest % of weekly target (prioritizing 0 sets)
  const weakest = [...MUSCLE_GROUPS_11]
    .sort((a, b) => {
      const sa = weeklyStats[a.id];
      const sb = weeklyStats[b.id];
      if (sa.effectiveSets === 0 && sb.effectiveSets > 0) return -1;
      if (sb.effectiveSets === 0 && sa.effectiveSets > 0) return 1;
      return sa.pctOfTarget - sb.pctOfTarget;
    })
    .slice(0, 5);

  const exercises: WorkoutExerciseLog[] = [];
  const usedIds = new Set<string>();

  for (const m of weakest) {
    const preferredIds = data.checklistExercises?.[m.id] || DEFAULT_CHECKLIST_EXERCISES[m.id] || [];
    let chosen: FitnessExercise | undefined;
    for (const id of preferredIds) {
      const found = exMap.get(id);
      if (found && !usedIds.has(found.id)) {
        chosen = found;
        break;
      }
    }
    if (!chosen) {
      chosen = allExercises.find((e) => e.primaryMuscle === m.id && !usedIds.has(e.id));
    }
    if (chosen) {
      usedIds.add(chosen.id);
      exercises.push(createExerciseLogItem(chosen, 3, 12, chosen.equipment === 'BODYWEIGHT' ? 0 : 12, prs[chosen.id]));
    }
  }

  return {
    id: `active-rescue-${Date.now()}`,
    title: `🚑 Bù Nhóm Cơ Bỏ Quên (${weakest.map((m) => m.nameVi.split(' (')[0]).slice(0, 3).join(' • ')}${weakest.length > 3 ? '...' : ''})`,
    startedAt: Date.now(),
    exercises,
  };
}

export function buildSingleMuscleDraft(
  muscleId: MuscleGroupId,
  allExercises: FitnessExercise[],
  prs: Record<string, ExercisePersonalRecord>
): ActiveWorkoutDraft {
  const spec = MUSCLE_GROUP_MAP[muscleId];
  const muscleExercises = allExercises
    .filter((e) => e.primaryMuscle === muscleId)
    .sort((a, b) => Number(Boolean(b.isVideoFeatured)) - Number(Boolean(a.isVideoFeatured)))
    .slice(0, 4);

  return {
    id: `active-muscle-${Date.now()}`,
    title: `🎯 Chuyên Sâu: ${spec.nameVi}`,
    startedAt: Date.now(),
    exercises: muscleExercises.map((ex) =>
      createExerciseLogItem(ex, 3, 12, ex.equipment === 'BODYWEIGHT' ? 0 : 15, prs[ex.id])
    ),
  };
}

export function finalizeWorkoutSession(
  draft: ActiveWorkoutDraft,
  todayStr: string
): WorkoutSessionLog {
  const finishedAt = Date.now();
  const durationMins = Math.max(1, Math.round((finishedAt - draft.startedAt) / 60000));

  let totalVolumeKg = 0;
  let totalCompletedSets = 0;
  const muscleSet = new Set<MuscleGroupId>();

  const cleanedExercises: WorkoutExerciseLog[] = [];
  for (const ex of draft.exercises) {
    const completedSets = ex.sets.filter((s) => s.completed);
    if (completedSets.length === 0) continue;
    cleanedExercises.push({
      ...ex,
      sets: completedSets,
    });
    muscleSet.add(ex.primaryMuscle);
    for (const s of completedSets) {
      if (!s.isWarmup) {
        totalCompletedSets += 1;
        totalVolumeKg += Math.max(0, Number(s.weightKg) || 0) * Math.max(0, Number(s.reps) || 0);
      }
    }
  }

  // XP formula: 20 XP per completed working set + 25 XP per distinct muscle hit + 40 base bonus
  const xpEarned = 40 + totalCompletedSets * 20 + muscleSet.size * 25;

  return {
    id: `wlog-${finishedAt}-${Math.random().toString(36).slice(2, 6)}`,
    date: todayStr,
    title: draft.title.trim() || 'Buổi Tập Thể Hình',
    templateId: draft.templateId,
    startedAt: draft.startedAt,
    finishedAt,
    durationMins,
    exercises: cleanedExercises,
    totalVolumeKg: Math.round(totalVolumeKg),
    totalCompletedSets,
    xpEarned,
    musclesTrained: Array.from(muscleSet),
    note: draft.note?.trim() || undefined,
  };
}

export function getTemplateById(id?: string): WorkoutTemplate | undefined {
  if (!id) return undefined;
  return WORKOUT_TEMPLATES.find((t) => t.id === id);
}

export function getWeekdayViLabel(dayOfWeek: number): string {
  switch (dayOfWeek) {
    case 1:
      return 'Thứ 2';
    case 2:
      return 'Thứ 3';
    case 3:
      return 'Thứ 4';
    case 4:
      return 'Thứ 5';
    case 5:
      return 'Thứ 6';
    case 6:
      return 'Thứ 7';
    default:
      return 'Chủ Nhật';
  }
}
