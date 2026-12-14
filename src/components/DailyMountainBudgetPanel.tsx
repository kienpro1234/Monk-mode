import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Flame,
  ListChecks,
  Moon,
  Play,
  Plus,
  RotateCcw,
  Scissors,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  DailyBudgetSubTask,
  DailyMountainBudgetAllocation,
  DailyMountainBudgetPlan,
  MonkDatabaseSchema,
  SIDE_QUEST_GOAL_ID,
  TodoActivityType,
  WorkShiftMode,
} from '../types/models';
import {
  CHORE_SUBTASK_PRESETS,
  buildSmartBudgetSuggestion,
  computeDailyBudgetAccountabilityHistory,
  computeDailyBudgetProgress,
  computeFreeWindowMins,
  computeRealTimeWindowState,
  computeSleepDurationMins,
  formatHHMMFromMins,
  inferIconForGoal,
  isChoreAllocation,
  resolveSleepWindowForDate,
  trimAllocationsToFitBudget,
  validateDailyBudgetDraft,
} from '../services/mountainBudgetEngine';
import { LiveActiveSessionInput, inferTodoActivityType } from '../services/timeAuditEngine';
import { formatDurationHM } from './DurationHMInput';
import { TimeHMInput } from './TimeHMInput';
import { ZenModal } from './ZenModal';

interface DailyMountainBudgetPanelProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  activeShiftMode: WorkShiftMode;
  nightShiftStartTime: string;
  liveActiveSession: LiveActiveSessionInput | null;
  onSaveDailyBudget: (plan: DailyMountainBudgetPlan, opts?: { silent?: boolean }) => void;
  onStartBudgetPomodoro: (allocation: DailyMountainBudgetAllocation, durationMins: number) => void;
  onStartBudgetSubTaskPomodoro: (
    allocation: DailyMountainBudgetAllocation,
    subTask: DailyBudgetSubTask,
    durationMins: number
  ) => void;
  onOpenMountainStats: () => void;
  onOpenReflectionJournal?: () => void;
  onSaveSleep?: (params: {
    scope: 'TODAY_ONLY' | 'DEFAULT_AND_SCHEDULE';
    durationMins: number;
    startTime?: string;
    endTime?: string;
    silent?: boolean;
  }) => void;
}

const QUICK_DURATION_OPTIONS = [15, 30, 45, 60, 90, 120];
const DAY_BEDTIME_PRESETS = ['22:00', '22:30', '23:00', '23:30', '00:00', '00:30'];
const SLEEP_DURATION_PRESETS = [
  { mins: 360, label: '6h' },
  { mins: 390, label: '6h30p' },
  { mins: 420, label: '7h' },
  { mins: 450, label: '7h30p' },
  { mins: 480, label: '8h' },
];

export const DailyMountainBudgetPanel: React.FC<DailyMountainBudgetPanelProps> = ({
  db,
  todayStr,
  activeShiftMode,
  nightShiftStartTime,
  liveActiveSession,
  onSaveDailyBudget,
  onStartBudgetPomodoro,
  onStartBudgetSubTaskPomodoro,
  onOpenMountainStats,
  onOpenReflectionJournal,
  onSaveSleep,
}) => {
  // Local 1s timer for smooth real-time HH:MM:SS countdown
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activeGoals = useMemo(
    () => (db.peakGoals || []).filter((g) => !g.isCompleted),
    [db.peakGoals]
  );
  const goalsMap = useMemo(
    () => new Map((db.peakGoals || []).map((g) => [g.id, g])),
    [db.peakGoals]
  );

  const existingPlan = db.dailyMountainBudgets?.[todayStr] || null;
  const lastTemplate = db.lastMountainBudgetTemplate || null;
  const todayShiftLog = db.dailyWorkShiftLogs?.[todayStr];
  const todayReflectionsCount = useMemo(
    () => (db.reflectionJournals || []).filter((j) => j.date === todayStr).length,
    [db.reflectionJournals, todayStr]
  );

  const resolvedSleep = useMemo(
    () => resolveSleepWindowForDate({ db, dateStr: todayStr, shiftMode: activeShiftMode }),
    [db, todayStr, activeShiftMode]
  );

  const defaultReturnTime =
    existingPlan?.returnHomeTime ||
    todayShiftLog?.workEndTime ||
    (activeShiftMode === 'NIGHT'
      ? db.climbingSchedulePlan?.nightReturnHomeTime || '07:30'
      : '19:00');
  const defaultBedTime =
    existingPlan?.bedTime ||
    (activeShiftMode === 'DAY' && resolvedSleep.source !== 'DEFAULT'
      ? resolvedSleep.sleepStart
      : undefined) ||
    lastTemplate?.bedTime ||
    (activeShiftMode === 'NIGHT' ? '14:00' : '23:00');

  // 3 clean, dedicated Modal states (zero inline clutter!)
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [showWindowModal, setShowWindowModal] = useState<boolean>(false);
  const [openChoreAllocId, setOpenChoreAllocId] = useState<string | null>(null);

  // Window & Sleep edit draft
  const [returnTimeDraft, setReturnTimeDraft] = useState<string>(defaultReturnTime);
  const [bedTimeDraft, setBedTimeDraft] = useState<string>(defaultBedTime);
  const [sleepStartDraft, setSleepStartDraft] = useState<string>(resolvedSleep.sleepStart);
  const [sleepEndDraft, setSleepEndDraft] = useState<string>(resolvedSleep.sleepEnd);

  useEffect(() => {
    if (existingPlan) {
      setReturnTimeDraft(existingPlan.returnHomeTime);
      setBedTimeDraft(existingPlan.bedTime);
    }
  }, [existingPlan?.returnHomeTime, existingPlan?.bedTime]);

  useEffect(() => {
    setSleepStartDraft(resolvedSleep.sleepStart);
    setSleepEndDraft(resolvedSleep.sleepEnd);
  }, [resolvedSleep.sleepStart, resolvedSleep.sleepEnd]);

  // Add-Mission Modal state
  const [addMode, setAddMode] = useState<'OFFICIAL' | 'BONUS'>('OFFICIAL');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickActType, setQuickActType] = useState<TodoActivityType>('STUDY');
  const [quickMins, setQuickMins] = useState<number>(30);
  const [goalSearch, setGoalSearch] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [modalToast, setModalToast] = useState<string | null>(null);

  // Chore Sub-Pomodoro Modal state
  const [newSubTitle, setNewSubTitle] = useState('');
  const [newSubMins, setNewSubMins] = useState<number>(15);

  const currentReturnTime = existingPlan?.returnHomeTime || returnTimeDraft;
  const currentBedTime = existingPlan?.bedTime || bedTimeDraft;
  const currentAllocations = existingPlan?.allocations || [];

  const activeWindowState = useMemo(
    () =>
      computeRealTimeWindowState({
        dateStr: todayStr,
        returnHomeTime: currentReturnTime,
        bedTime: currentBedTime,
        nowMs,
        shiftMode: activeShiftMode,
        nightShiftStartTime,
      }),
    [todayStr, currentReturnTime, currentBedTime, nowMs, activeShiftMode, nightShiftStartTime]
  );

  const effectivePlanForProgress: DailyMountainBudgetPlan = useMemo(
    () =>
      existingPlan || {
        date: todayStr,
        returnHomeTime: currentReturnTime,
        bedTime: currentBedTime,
        totalFreeMins: activeWindowState.totalWindowMins,
        allocations: [],
        updatedAt: 0,
      },
    [existingPlan, todayStr, currentReturnTime, currentBedTime, activeWindowState.totalWindowMins]
  );

  const activeProgress = useMemo(
    () =>
      computeDailyBudgetProgress(
        db,
        todayStr,
        effectivePlanForProgress,
        liveActiveSession,
        activeWindowState,
        nowMs
      ),
    [db, todayStr, effectivePlanForProgress, liveActiveSession, activeWindowState, nowMs]
  );

  // Quỹ chính thức còn thêm được — KHÔNG bị trừ bởi mục ngoài quỹ HOẶC phần việc đã làm xong sớm trước giờ mở quỹ!
  const remainingCanAddMins = useMemo(() => {
    const byRealTime = Math.max(
      0,
      activeWindowState.remainingMinsCap - activeProgress.officialRemainingMins
    );
    const byTotalWindow = Math.max(
      0,
      activeWindowState.totalWindowMins - activeProgress.officialInWindowReservedMins
    );
    return Math.min(byRealTime, byTotalWindow);
  }, [
    activeWindowState.remainingMinsCap,
    activeWindowState.totalWindowMins,
    activeProgress.officialRemainingMins,
    activeProgress.officialInWindowReservedMins,
  ]);

  const isAddingBonus = addMode === 'BONUS';
  const isOutsideOfficialWindow =
    activeWindowState.status === 'BEFORE_START' || activeWindowState.status === 'ENDED';

  const windowEditValidation = useMemo(
    () =>
      validateDailyBudgetDraft({
        db,
        dateStr: todayStr,
        returnHomeTime: returnTimeDraft,
        bedTime: bedTimeDraft,
        draftAllocations: currentAllocations,
        nowMs,
        shiftMode: activeShiftMode,
        nightShiftStartTime,
        liveActiveSession,
      }),
    [
      db,
      todayStr,
      returnTimeDraft,
      bedTimeDraft,
      currentAllocations,
      nowMs,
      activeShiftMode,
      nightShiftStartTime,
      liveActiveSession,
    ]
  );

  const latestClosedAudit = useMemo(() => {
    const history = computeDailyBudgetAccountabilityHistory({
      db,
      todayStr,
      nowMs,
      shiftMode: activeShiftMode,
      nightShiftStartTime,
      liveActiveSession: null,
      rangeDays: 7,
    });
    return history.latestClosedAudit;
  }, [db, todayStr, activeShiftMode, nightShiftStartTime]);

  const flashModalToast = (msg: string) => {
    setModalToast(msg);
    window.setTimeout(() => {
      setModalToast((cur) => (cur === msg ? null : cur));
    }, 2400);
  };

  const savePlanInstant = (
    nextAllocations: DailyMountainBudgetAllocation[],
    overrideWindow?: { returnHomeTime: string; bedTime: string }
  ) => {
    const rTime = overrideWindow?.returnHomeTime || currentReturnTime;
    const bTime = overrideWindow?.bedTime || currentBedTime;
    const nextPlan: DailyMountainBudgetPlan = {
      date: todayStr,
      returnHomeTime: rTime,
      bedTime: bTime,
      totalFreeMins: computeFreeWindowMins(rTime, bTime),
      allocations: nextAllocations,
      updatedAt: Date.now(),
    };
    setModalError(null);
    onSaveDailyBudget(nextPlan, { silent: true });
  };

  const checkCanAddMins = (addMins: number, forBonus: boolean = false): string | null => {
    if (forBonus) return null;
    if (activeWindowState.status === 'ENDED') {
      return `Đã hết khung quỹ chính hôm nay (${currentBedTime}, quỹ thực còn 0p). Bạn có thể chuyển sang chế độ "⚡ Tranh thủ ngoài quỹ" hoặc mở "Khung giờ" để lùi giờ đi ngủ!`;
    }
    if (addMins > remainingCanAddMins) {
      const over = addMins - remainingCanAddMins;
      return `Không thể thêm ${formatDurationHM(addMins)} vào quỹ chính — Quỹ thực chỉ còn thêm được tối đa ${formatDurationHM(
        remainingCanAddMins
      )} (vượt ${formatDurationHM(over)}).`;
    }
    return null;
  };

  const openAddMissionModal = (preferredMode?: 'OFFICIAL' | 'BONUS') => {
    setModalError(null);
    setModalToast(null);
    setGoalSearch('');
    const nextMode: 'OFFICIAL' | 'BONUS' =
      preferredMode || (isOutsideOfficialWindow ? 'BONUS' : 'OFFICIAL');
    setAddMode(nextMode);
    if (nextMode === 'OFFICIAL' && remainingCanAddMins > 0 && quickMins > remainingCanAddMins) {
      setQuickMins(Math.max(5, Math.min(30, remainingCanAddMins)));
    }
    setShowAddModal(true);
  };

  const openWindowTimeModal = () => {
    setReturnTimeDraft(currentReturnTime);
    setBedTimeDraft(currentBedTime);
    setSleepStartDraft(activeShiftMode === 'DAY' ? currentBedTime : resolvedSleep.sleepStart);
    setSleepEndDraft(resolvedSleep.sleepEnd);
    setShowWindowModal(true);
  };

  const applyQuickSleepDuration = (targetSleepMins: number) => {
    if (activeShiftMode === 'DAY') {
      // Giữ nguyên giờ thức dậy (gắn với giờ đi làm sáng) -> tự tính giờ đi ngủ tương ứng!
      const [eh, em] = (sleepEndDraft || '06:00').split(':').map((x) => parseInt(x, 10) || 0);
      const wakeMins = (((eh % 24) + 24) % 24) * 60 + Math.max(0, Math.min(59, em));
      const nextBed = formatHHMMFromMins(wakeMins - targetSleepMins);
      setBedTimeDraft(nextBed);
      setSleepStartDraft(nextBed);
    } else {
      // Ca Đêm: giữ nguyên giờ bắt đầu ngủ sáng -> tự tính giờ thức dậy chiều!
      const [sh, sm] = (sleepStartDraft || '07:30').split(':').map((x) => parseInt(x, 10) || 0);
      const startMins = (((sh % 24) + 24) % 24) * 60 + Math.max(0, Math.min(59, sm));
      setSleepEndDraft(formatHHMMFromMins(startMins + targetSleepMins));
    }
  };

  const handleQuickAddGoalChip = (goalId: string) => {
    if (
      currentAllocations.some(
        (a) => a.goalId === goalId && Boolean(a.isBonusOffWindow) === isAddingBonus
      )
    ) {
      return;
    }

    if (!isAddingBonus && (remainingCanAddMins < 5 || activeWindowState.status === 'ENDED')) {
      setModalError(
        checkCanAddMins(Math.max(15, quickMins), false) ||
          'Quỹ thời gian thực không đủ để thêm mục mới.'
      );
      return;
    }

    const addMins = isAddingBonus
      ? Math.max(5, Math.min(360, Math.round(quickMins || 30)))
      : Math.max(5, Math.min(quickMins, remainingCanAddMins));
    const err = checkCanAddMins(addMins, isAddingBonus);
    if (err) {
      setModalError(err);
      return;
    }

    if (goalId === SIDE_QUEST_GOAL_ID) {
      const sqAlloc: DailyMountainBudgetAllocation = {
        id: isAddingBonus ? `alloc-bonus-${SIDE_QUEST_GOAL_ID}` : `alloc-${SIDE_QUEST_GOAL_ID}`,
        goalId: SIDE_QUEST_GOAL_ID,
        title: 'Việc vặt & Sinh hoạt',
        icon: '🧹',
        activityType: 'CHORE',
        targetMins: addMins,
        subTasks: [],
        isBonusOffWindow: isAddingBonus,
      };
      savePlanInstant([...currentAllocations, sqAlloc]);
      setShowAddModal(false);
      setOpenChoreAllocId(sqAlloc.id);
      return;
    }

    const g = goalsMap.get(goalId);
    if (!g) return;
    const goalAlloc: DailyMountainBudgetAllocation = {
      id: isAddingBonus ? `alloc-bonus-${g.id}` : `alloc-${g.id}`,
      goalId: g.id,
      title: g.title,
      icon: inferIconForGoal(g.title, g.category),
      activityType: inferTodoActivityType({ goalId: g.id, title: g.title }, goalsMap),
      targetMins: addMins,
      isBonusOffWindow: isAddingBonus,
    };
    savePlanInstant([...currentAllocations, goalAlloc]);
    flashModalToast(
      isAddingBonus
        ? `⚡ Đã thêm "${g.title}" (${formatDurationHM(addMins)}) vào Ngoài quỹ`
        : `Đã thêm "${g.title}" (${formatDurationHM(addMins)}) vào Quỹ chính`
    );
  };

  const handleQuickAddCustom = (startImmediately: boolean) => {
    const clean = quickTitle.trim();
    if (!clean) {
      setModalError('Hãy nhập tên nhiệm vụ trước khi thêm.');
      return;
    }
    const safeMins = Math.max(5, Math.min(360, Math.round(quickMins || 30)));
    const err = checkCanAddMins(safeMins, isAddingBonus);
    if (err) {
      setModalError(err);
      return;
    }

    const existingSame = currentAllocations.find(
      (a) =>
        a.title.trim().toLowerCase() === clean.toLowerCase() &&
        Boolean(a.isBonusOffWindow) === isAddingBonus
    );
    if (existingSame) {
      const updatedAlloc: DailyMountainBudgetAllocation = {
        ...existingSame,
        targetMins: existingSame.targetMins + safeMins,
      };
      savePlanInstant(
        currentAllocations.map((a) => (a.id === existingSame.id ? updatedAlloc : a))
      );
      setQuickTitle('');
      if (startImmediately) {
        setShowAddModal(false);
        if (isChoreAllocation(updatedAlloc)) {
          setOpenChoreAllocId(updatedAlloc.id);
        } else {
          onStartBudgetPomodoro(updatedAlloc, Math.min(safeMins, 25));
        }
      } else {
        flashModalToast(`Đã cộng thêm ${formatDurationHM(safeMins)} vào "${updatedAlloc.title}"`);
      }
      return;
    }

    const slug =
      clean
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') || `item-${Date.now()}`;
    const goalId = `CUSTOM::${slug}`;
    const created: DailyMountainBudgetAllocation = {
      id: `alloc-${isAddingBonus ? 'bonus-' : ''}${goalId}-${Date.now()}`,
      goalId,
      title: clean,
      icon: inferIconForGoal(clean),
      activityType: quickActType,
      targetMins: safeMins,
      subTasks: quickActType === 'CHORE' ? [] : undefined,
      isBonusOffWindow: isAddingBonus,
    };

    savePlanInstant([...currentAllocations, created]);
    setQuickTitle('');

    if (startImmediately) {
      setShowAddModal(false);
      if (isChoreAllocation(created)) {
        setOpenChoreAllocId(created.id);
      } else {
        onStartBudgetPomodoro(created, Math.min(safeMins, safeMins <= 50 ? safeMins : 25));
      }
    } else if (isChoreAllocation(created)) {
      setShowAddModal(false);
      setOpenChoreAllocId(created.id);
    } else {
      flashModalToast(
        isAddingBonus
          ? `⚡ Đã thêm "${clean}" (${formatDurationHM(safeMins)}) — Tranh thủ ngoài quỹ`
          : `Đã thêm "${clean}" (${formatDurationHM(safeMins)}) vào quỹ chính hôm nay`
      );
    }
  };

  const handleAdjustLiveMissionMins = (allocId: string, delta: number) => {
    const targetItem = activeProgress.items.find((it) => it.allocation.id === allocId);
    if (!targetItem) return;
    if (delta > 0 && checkCanAddMins(delta, targetItem.isEffectivelyBonus)) return;
    const nextTarget = Math.max(15, Math.min(720, targetItem.allocation.targetMins + delta));
    if (nextTarget === targetItem.allocation.targetMins) return;
    savePlanInstant(
      currentAllocations.map((a) => (a.id === allocId ? { ...a, targetMins: nextTarget } : a))
    );
  };

  const handleRemoveLiveMission = (allocId: string) => {
    if (openChoreAllocId === allocId) setOpenChoreAllocId(null);
    savePlanInstant(currentAllocations.filter((a) => a.id !== allocId));
  };

  const handleApplySmartInstant = () => {
    const effectivePool =
      activeWindowState.status === 'ACTIVE'
        ? activeWindowState.remainingMinsCap
        : activeWindowState.totalWindowMins;
    if (effectivePool < 15) return;
    const suggested = buildSmartBudgetSuggestion(effectivePool, activeGoals);
    if (suggested.length === 0) return;
    // Giữ lại các mục tranh thủ ngoài quỹ đã có trong ngày!
    const existingBonus = currentAllocations.filter((a) => Boolean(a.isBonusOffWindow));
    savePlanInstant([...existingBonus, ...suggested]);
    setShowWindowModal(false);
  };

  const handleApplyLastTemplateInstant = () => {
    if (!lastTemplate) return;
    const baseAllocs = lastTemplate.allocations
      .filter((a) => !a.isBonusOffWindow)
      .map((a) => ({
        ...a,
        subTasks: isChoreAllocation(a) ? [] : a.subTasks,
      }));
    const winForTemplate = computeRealTimeWindowState({
      dateStr: todayStr,
      returnHomeTime: lastTemplate.returnHomeTime,
      bedTime: lastTemplate.bedTime,
      nowMs,
      shiftMode: activeShiftMode,
      nightShiftStartTime,
    });
    if (winForTemplate.status === 'ENDED') return;
    const trimmed = trimAllocationsToFitBudget(
      baseAllocs,
      {},
      winForTemplate.remainingMinsCap,
      winForTemplate.totalWindowMins
    );
    if (trimmed.length === 0) return;
    const existingBonus = currentAllocations.filter((a) => Boolean(a.isBonusOffWindow));
    setReturnTimeDraft(lastTemplate.returnHomeTime);
    setBedTimeDraft(lastTemplate.bedTime);
    savePlanInstant([...existingBonus, ...trimmed], {
      returnHomeTime: lastTemplate.returnHomeTime,
      bedTime: lastTemplate.bedTime,
    });
    setShowWindowModal(false);
  };

  const effectiveDraftSleepStart = activeShiftMode === 'DAY' ? bedTimeDraft : sleepStartDraft;
  const effectiveDraftSleepMins = useMemo(
    () => computeSleepDurationMins(effectiveDraftSleepStart, sleepEndDraft),
    [effectiveDraftSleepStart, sleepEndDraft]
  );

  const handleSaveWindowTime = (
    autoTrimIfOver: boolean = false,
    sleepScope: 'TODAY_ONLY' | 'DEFAULT_AND_SCHEDULE' = 'DEFAULT_AND_SCHEDULE'
  ) => {
    let nextAllocs = currentAllocations;
    if (currentAllocations.length > 0 && !windowEditValidation.canSave) {
      if (!autoTrimIfOver) return;
      nextAllocs = trimAllocationsToFitBudget(
        currentAllocations,
        windowEditValidation.doneMinsByAllocId,
        windowEditValidation.realTimeRemainingCapMins,
        windowEditValidation.totalWindowMins
      );
    }
    savePlanInstant(nextAllocs, {
      returnHomeTime: returnTimeDraft,
      bedTime: bedTimeDraft,
    });
    if (onSaveSleep) {
      onSaveSleep({
        scope: sleepScope,
        durationMins: effectiveDraftSleepMins,
        startTime: effectiveDraftSleepStart,
        endTime: sleepEndDraft,
        silent: false,
      });
    }
    setShowWindowModal(false);
  };

  const handleAddChoreSubTask = (
    allocationId: string,
    titleRaw: string,
    minsRaw: number,
    iconOverride?: string
  ) => {
    const clean = titleRaw.trim();
    if (!clean) return;
    const mins = Math.max(5, Math.min(120, Math.round(minsRaw || 15)));
    const newTask: DailyBudgetSubTask = {
      id: `sub-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: clean,
      targetMins: mins,
      icon: iconOverride || inferIconForGoal(clean),
      createdAt: Date.now(),
    };
    savePlanInstant(
      currentAllocations.map((a) =>
        a.id === allocationId ? { ...a, subTasks: [...(a.subTasks || []), newTask] } : a
      )
    );
    setNewSubTitle('');
  };

  const handleRemoveChoreSubTask = (allocationId: string, subTaskId: string) => {
    savePlanInstant(
      currentAllocations.map((a) =>
        a.id === allocationId
          ? { ...a, subTasks: (a.subTasks || []).filter((st) => st.id !== subTaskId) }
          : a
      )
    );
  };

  const openChoreItem = useMemo(() => {
    if (!openChoreAllocId) return null;
    return activeProgress.items.find((it) => it.allocation.id === openChoreAllocId) || null;
  }, [openChoreAllocId, activeProgress]);

  const unaddedGoals = useMemo(() => {
    const q = goalSearch.trim().toLowerCase();
    return activeGoals
      .filter(
        (g) =>
          !currentAllocations.some(
            (a) => a.goalId === g.id && Boolean(a.isBonusOffWindow) === isAddingBonus
          )
      )
      .filter((g) => !q || g.title.toLowerCase().includes(q));
  }, [activeGoals, currentAllocations, goalSearch, isAddingBonus]);

  const hasSideQuestOnBoard = currentAllocations.some(
    (a) => a.goalId === SIDE_QUEST_GOAL_ID && Boolean(a.isBonusOffWindow) === isAddingBonus
  );

  return (
    <section className="dmb-root">
      {/* CLEAN COMPACT HEADER */}
      <div className="dmb-header">
        <div>
          <span className="dmb-kicker">
            🎯 QUỸ THỜI GIAN THỰC &amp; NHIỆM VỤ HÔM NAY ({todayStr})
          </span>
          <div className="dmb-title-row">
            <h3 className="dmb-title">
              Khung {currentReturnTime} → {currentBedTime} (
              {formatDurationHM(activeWindowState.totalWindowMins)})
            </h3>
            <button
              type="button"
              className="dmb-sleep-inline-pill"
              onClick={openWindowTimeModal}
              title="Bấm để sửa giờ đi ngủ & giờ thức dậy ngay tại đây — tự động đồng bộ sang Quỹ Thời Gian 24h và Lịch Trình AI"
            >
              <Moon size={12} />
              <span>
                Ngủ {activeShiftMode === 'DAY' ? currentBedTime : resolvedSleep.sleepStart} →{' '}
                {resolvedSleep.sleepEnd} (
                <strong>
                  {formatDurationHM(
                    computeSleepDurationMins(
                      activeShiftMode === 'DAY' ? currentBedTime : resolvedSleep.sleepStart,
                      resolvedSleep.sleepEnd
                    )
                  )}
                </strong>
                )
              </span>
              <Edit3 size={11} style={{ opacity: 0.78 }} />
            </button>
          </div>
        </div>

        <div className="dmb-header-actions">
          {activeProgress.bonusOffWindowDoneMins > 0 && (
            <button
              type="button"
              className="dmb-bonus-earned-pill"
              onClick={onOpenMountainStats}
              title="Tổng thời gian tranh thủ làm thêm ngoài khung quỹ chính hôm nay — bấm xem thống kê cộng dồn"
            >
              <Zap size={13} />
              <span>
                Ngoài quỹ:{' '}
                <strong>+{formatDurationHM(activeProgress.bonusOffWindowDoneMins)}</strong>
              </span>
            </button>
          )}

          <div
            className={`dmb-live-clock-pill is-${activeWindowState.status.toLowerCase()}`}
            title="Đồng hồ đếm ngược thời gian thực quỹ rảnh còn lại đến giờ đi ngủ"
          >
            <Clock size={14} />
            {activeWindowState.status === 'BEFORE_START' ? (
              <span>
                Mở quỹ sau <strong>{activeWindowState.formattedStartsInHMS}</strong>
              </span>
            ) : activeWindowState.status === 'ACTIVE' ? (
              <span>
                Còn lại:{' '}
                <strong className="dmb-live-clock-hms">
                  {activeWindowState.formattedRemainingHMS}
                </strong>{' '}
                <small>({formatDurationHM(activeWindowState.remainingMinsCap)})</small>
              </span>
            ) : (
              <span>⛔ Hết quỹ ({currentBedTime})</span>
            )}
          </div>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            style={{ fontSize: 12.5, padding: '6px 12px' }}
            onClick={() => openAddMissionModal()}
          >
            <Plus size={14} /> Thêm nhiệm vụ
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-ghost"
            style={{ fontSize: 12.5, padding: '6px 10px' }}
            onClick={openWindowTimeModal}
            title="Sửa giờ về nhà, giờ đi ngủ & giờ thức dậy (tự đồng bộ Quỹ 24h & Lịch Trình AI)"
          >
            <Settings2 size={14} /> Khung &amp; Ngủ
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            style={{ fontSize: 12.5, padding: '6px 11px' }}
            onClick={onOpenMountainStats}
          >
            <BarChart3 size={14} /> Thống kê
          </button>
        </div>
      </div>

      {/* =====================================================================
          CLEAN MISSION BOARD CANVAS (ZERO INLINE FORMS, ZERO INLINE DRAWERS!)
          ===================================================================== */}
      <div className="dmb-board">
        {currentAllocations.length === 0 ? (
          <div className="dmb-empty-hero">
            <h4>
              {activeWindowState.status === 'BEFORE_START'
                ? 'Chưa tới giờ mở quỹ — Tranh thủ học trước hay lên lịch cho tối nay?'
                : 'Hôm nay bạn muốn chinh phục những nhiệm vụ nào?'}
            </h4>
            <p>
              {activeWindowState.status === 'BEFORE_START' ? (
                <>
                  Khung quỹ chính{' '}
                  <strong style={{ color: '#4bf070' }}>
                    {currentReturnTime} → {currentBedTime} (
                    {formatDurationHM(activeWindowState.totalWindowMins)})
                  </strong>{' '}
                  chưa mở. Mọi việc bạn làm sớm lúc này sẽ được gắn nhãn{' '}
                  <strong style={{ color: '#ffd479' }}>⚡ Tranh thủ ngoài quỹ</strong>, không trừ
                  vào quỹ chính và tự động cộng vào thống kê giờ tận dụng thêm!
                </>
              ) : (
                <>
                  Quỹ thực tế còn lại của bạn là{' '}
                  <strong style={{ color: '#4bf070' }}>
                    {formatDurationHM(activeWindowState.remainingMinsCap)}
                  </strong>{' '}
                  ({currentReturnTime} → {currentBedTime}). Thêm từng nhiệm vụ theo ý muốn hoặc chia
                  nhanh 1 chạm.
                </>
              )}
            </p>
            <div className="dmb-empty-hero-actions">
              {isOutsideOfficialWindow && (
                <button
                  type="button"
                  className="zen-btn dmb-btn-bonus"
                  onClick={() => openAddMissionModal('BONUS')}
                >
                  <Zap size={15} /> Tranh thủ làm ngoài quỹ
                </button>
              )}
              <button
                type="button"
                className="zen-btn zen-btn-seal"
                onClick={() => openAddMissionModal('OFFICIAL')}
              >
                <Plus size={15} />{' '}
                {activeWindowState.status === 'BEFORE_START'
                  ? `Lên lịch quỹ chính (${currentReturnTime})`
                  : '+ Thêm nhiệm vụ đầu tiên'}
              </button>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                disabled={activeWindowState.remainingMinsCap < 15}
                onClick={handleApplySmartInstant}
              >
                <Sparkles size={14} /> Chia khoa học 1 chạm
              </button>
              {lastTemplate && (
                <button
                  type="button"
                  className="zen-btn zen-btn-ghost"
                  onClick={handleApplyLastTemplateInstant}
                >
                  <RotateCcw size={14} /> Dùng mẫu hôm trước
                </button>
              )}
              <button
                type="button"
                className="zen-btn zen-btn-ghost"
                onClick={openWindowTimeModal}
              >
                <Clock size={14} /> Đổi khung giờ
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Compact Overall Progress Strip */}
            <div className="dmb-overall-strip">
              <div className="dmb-overall-nums">
                {activeProgress.officialCount > 0 ? (
                  <>
                    <span>
                      <Flame
                        size={14}
                        style={{ verticalAlign: -2, color: '#f0c878', marginRight: 4 }}
                      />
                      Quỹ chính:{' '}
                      <strong style={{ color: '#4bf070' }}>
                        {formatDurationHM(activeProgress.officialDoneMins)}
                      </strong>{' '}
                      / {formatDurationHM(activeProgress.officialTargetMins)} (
                      {activeProgress.officialOverallPct}%)
                    </span>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span
                        className={`dmb-law50-status-pill ${
                          activeProgress.allPassed50 ? 'is-safe' : 'is-risk'
                        }`}
                      >
                        {activeProgress.allPassed50 ? (
                          <>
                            <ShieldCheck size={13} /> Luật ≥50%: {activeProgress.passed50Count}/
                            {activeProgress.officialCount} an toàn
                          </>
                        ) : (
                          <>
                            <ShieldAlert size={13} /> Luật ≥50%: {activeProgress.passed50Count}/
                            {activeProgress.officialCount} đạt • còn {activeProgress.failed50Count}{' '}
                            mục &lt;50%
                          </>
                        )}
                      </span>

                      {activeProgress.bonusOffWindowDoneMins > 0 && (
                        <span className="dmb-bonus-inline-pill">
                          <Zap size={12} /> +{formatDurationHM(activeProgress.bonusOffWindowDoneMins)}{' '}
                          ngoài quỹ
                        </span>
                      )}
                    </div>

                    <span>
                      Còn lại:{' '}
                      <strong
                        style={{
                          color:
                            activeProgress.officialRemainingMins === 0 ? '#4bf070' : '#f0c878',
                        }}
                      >
                        {activeProgress.officialRemainingMins === 0
                          ? '0p — Hoàn thành 100%!'
                          : formatDurationHM(activeProgress.officialRemainingMins)}
                      </strong>
                    </span>
                  </>
                ) : (
                  <>
                    <span>
                      <Zap
                        size={14}
                        style={{ verticalAlign: -2, color: '#ffd479', marginRight: 4 }}
                      />
                      Tranh thủ ngoài quỹ:{' '}
                      <strong style={{ color: '#ffd479' }}>
                        +{formatDurationHM(activeProgress.bonusOffWindowDoneMins)}
                      </strong>
                    </span>

                    <span className="dmb-bonus-inline-pill">
                      ✨ Quỹ chính ({currentReturnTime} → {currentBedTime}) còn nguyên{' '}
                      {formatDurationHM(remainingCanAddMins)}
                    </span>

                    <span style={{ color: '#9ab2a6' }}>
                      Chưa đặt lịch quỹ chính (không trừ quỹ)
                    </span>
                  </>
                )}
              </div>

              <div className="zen-progress-track">
                <div
                  className={`zen-progress-fill ${
                    activeProgress.officialCount === 0 ? 'is-bonus-fill' : ''
                  }`}
                  style={{
                    width: `${
                      activeProgress.officialCount > 0
                        ? activeProgress.officialOverallPct
                        : activeProgress.overallPct
                    }%`,
                  }}
                />
              </div>

              {activeProgress.feasibilityStatus === 'DEFICIT_BEHIND' && (
                <div className="dmb-pace-banner is-danger">
                  <AlertTriangle size={15} style={{ flexShrink: 0 }} />
                  <span>
                    <strong>Trễ tiến độ quỹ:</strong> Quỹ thực còn{' '}
                    <strong>{formatDurationHM(activeWindowState.remainingMinsCap)}</strong> nhưng
                    còn <strong>{formatDurationHM(activeProgress.officialRemainingMins)}</strong>{' '}
                    việc quỹ chính (hụt {formatDurationHM(activeProgress.deficitMins)}). Hãy ưu
                    tiên các mục chưa qua 50%!
                  </span>
                </div>
              )}

              {activeProgress.feasibilityStatus === 'WINDOW_ENDED' &&
                activeProgress.officialRemainingMins > 0 && (
                  <div className="dmb-pace-banner is-ended">
                    <ShieldAlert size={15} style={{ flexShrink: 0 }} />
                    <span>
                      <strong>Đã hết khung quỹ ({currentBedTime}):</strong> Còn bỏ dở{' '}
                      <strong>{formatDurationHM(activeProgress.officialRemainingMins)}</strong> — đã
                      lưu tự động vào <strong>Thống kê &amp; Lịch sử Lãng phí</strong>.
                    </span>
                  </div>
                )}
            </div>

            {/* Clean Mission Cards Grid + 1 Sleek "+ Thêm nhiệm vụ" Ghost Card */}
            <div className="dmb-cards-grid">
              {activeProgress.items.map((item) => {
                const {
                  allocation,
                  doneMins,
                  remainingMins,
                  overtimeMins,
                  pct,
                  minPass50Mins,
                  passed50Rule,
                  minsNeededFor50,
                  isCompleted,
                  isRunningNow,
                  isChoreBucket,
                  isEffectivelyBonus,
                  offWindowDoneMins,
                  subTasksProgress,
                } = item;
                const quickPomoMins =
                  remainingMins > 0 && remainingMins < 25 ? Math.max(5, remainingMins) : 25;
                const subDoneCount = subTasksProgress.filter((s) => s.isCompleted).length;

                return (
                  <div
                    key={allocation.id}
                    className={`dmb-mission-card ${isEffectivelyBonus ? 'is-bonus-card' : ''} ${
                      isCompleted ? 'is-done' : ''
                    } ${!isEffectivelyBonus && passed50Rule && !isCompleted ? 'is-safe50' : ''} ${
                      !isEffectivelyBonus && !passed50Rule ? 'is-below50' : ''
                    } ${isRunningNow ? 'is-running' : ''}`}
                  >
                    {/* Radiant Off-Window Bonus Badge Strip */}
                    {isEffectivelyBonus ? (
                      <div className="dmb-bonus-badge-row">
                        <span
                          className="dmb-bonus-badge"
                          title="Hành động tranh thủ làm thêm ngoài khung quỹ chính — không trừ quỹ chính và không tính vi phạm Luật ≥50%"
                        >
                          <Zap size={11} /> Tranh thủ ngoài quỹ
                        </span>
                        <span className="dmb-bonus-exempt-tag">Không trừ quỹ chính</span>
                      </div>
                    ) : (
                      offWindowDoneMins > 0 && (
                        <div className="dmb-bonus-badge-row">
                          <span
                            className="dmb-bonus-headstart-chip"
                            title="Phần thời gian bạn đã tranh thủ làm sớm ngoài khung giờ quỹ chính"
                          >
                            <Zap size={11} /> +{formatDurationHM(offWindowDoneMins)} tranh thủ ngoài
                            quỹ
                          </span>
                        </div>
                      )
                    )}

                    <div className="dmb-mission-top">
                      <div className="dmb-mission-title">
                        <span className="dmb-mission-icon">{allocation.icon}</span>
                        <div>
                          <strong>{allocation.title}</strong>
                          <div className="dmb-mission-meta-inline">
                            <span>
                              {formatDurationHM(doneMins)} / {formatDurationHM(allocation.targetMins)}
                            </span>
                            <span className="dmb-card-mini-step">
                              <button
                                type="button"
                                className="dmb-mini-step-btn"
                                disabled={allocation.targetMins <= 15}
                                onClick={() => handleAdjustLiveMissionMins(allocation.id, -15)}
                                title="Giảm 15 phút"
                              >
                                −15p
                              </button>
                              <button
                                type="button"
                                className="dmb-mini-step-btn"
                                disabled={!isEffectivelyBonus && remainingCanAddMins < 15}
                                onClick={() => handleAdjustLiveMissionMins(allocation.id, 15)}
                                title={
                                  !isEffectivelyBonus && remainingCanAddMins < 15
                                    ? 'Không đủ quỹ thực để tăng +15p'
                                    : 'Tăng thêm 15 phút'
                                }
                              >
                                +15p
                              </button>
                              {doneMins === 0 && !isRunningNow && (
                                <button
                                  type="button"
                                  className="dmb-mini-step-btn is-del"
                                  onClick={() => handleRemoveLiveMission(allocation.id)}
                                  title="Gỡ mục này"
                                >
                                  ×
                                </button>
                              )}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div
                        className={`dmb-countdown-pill ${
                          isEffectivelyBonus
                            ? isCompleted
                              ? 'is-bonus-done'
                              : isRunningNow
                              ? 'is-running'
                              : 'is-bonus'
                            : isCompleted
                            ? 'is-done'
                            : isRunningNow
                            ? 'is-running'
                            : passed50Rule
                            ? 'is-safe50'
                            : 'is-risk50'
                        }`}
                      >
                        {isEffectivelyBonus
                          ? isCompleted
                            ? `⚡ +${formatDurationHM(doneMins)}`
                            : isRunningNow
                            ? `⚡ Đang cày`
                            : `⚡ Còn ${formatDurationHM(remainingMins)}`
                          : isCompleted
                          ? overtimeMins > 0
                            ? `🏆 +${formatDurationHM(overtimeMins)}`
                            : '🏆 100%'
                          : isRunningNow
                          ? `⏱️ Còn ${formatDurationHM(remainingMins)}`
                          : `⏳ Còn ${formatDurationHM(remainingMins)}`}
                      </div>
                    </div>

                    <div className="dmb-mission-bar-wrap">
                      <div className="dmb-mission-bar-track">
                        <div
                          className={`dmb-mission-bar-fill ${
                            isEffectivelyBonus
                              ? 'is-bonus'
                              : isCompleted
                              ? 'is-done'
                              : passed50Rule
                              ? 'is-safe50'
                              : 'is-below50'
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                        {!isEffectivelyBonus && (
                          <div
                            className="dmb-mission-bar-50mark"
                            title={`Mốc ≥50% (${formatDurationHM(minPass50Mins)})`}
                          />
                        )}
                      </div>
                      <span>{pct}%</span>
                    </div>

                    <div
                      className={`dmb-mission-50-hint ${
                        isEffectivelyBonus
                          ? 'is-bonus'
                          : isCompleted
                          ? 'is-done'
                          : passed50Rule
                          ? 'is-safe50'
                          : 'is-below50'
                      }`}
                    >
                      {isEffectivelyBonus
                        ? isCompleted
                          ? `⚡ Xuất sắc! Đã cộng +${formatDurationHM(doneMins)} giờ ngoài quỹ chính`
                          : '⚡ Điểm cộng ngoài giờ — làm bao nhiêu cộng thưởng bấy nhiêu'
                        : isCompleted
                        ? '✓ Hoàn thành trọn mục tiêu'
                        : passed50Rule
                        ? `🛡️ Qua ≥50% • còn ${formatDurationHM(remainingMins)} đạt 100%`
                        : `⚠️ Cần thêm ${formatDurationHM(minsNeededFor50)} để qua mốc 50%`}
                    </div>

                    {isChoreBucket ? (
                      <div className="dmb-chore-card-footer">
                        {subTasksProgress.length > 0 && (
                          <div className="dmb-chore-mini-preview">
                            {subTasksProgress.slice(0, 2).map((sp) => (
                              <span
                                key={sp.subTask.id}
                                className={`dmb-chore-mini-tag ${
                                  sp.isCompleted ? 'is-done' : sp.isRunningNow ? 'is-running' : ''
                                }`}
                              >
                                {sp.subTask.icon || '🧹'} {sp.subTask.title} ({sp.doneMins}/
                                {sp.subTask.targetMins}p)
                              </span>
                            ))}
                            {subTasksProgress.length > 2 && (
                              <span className="dmb-chore-mini-tag">
                                +{subTasksProgress.length - 2} việc
                              </span>
                            )}
                          </div>
                        )}

                        <button
                          type="button"
                          className={`zen-btn ${
                            isEffectivelyBonus ? 'dmb-btn-bonus' : 'zen-btn-seal'
                          }`}
                          style={{
                            width: '100%',
                            justifyContent: 'center',
                            padding: '7px 10px',
                            fontSize: 12.5,
                          }}
                          onClick={() => setOpenChoreAllocId(allocation.id)}
                        >
                          <ListChecks size={14} />
                          <span>
                            {subTasksProgress.length > 0
                              ? `Mở Việc Vặt (${subDoneCount}/${subTasksProgress.length} xong)`
                              : 'Mở tạo Pomodoro Việc Vặt'}
                          </span>
                        </button>
                      </div>
                    ) : (
                      <div className="dmb-mission-actions">
                        <button
                          type="button"
                          className={`zen-btn ${
                            isEffectivelyBonus ? 'dmb-btn-bonus' : 'zen-btn-seal'
                          }`}
                          style={{
                            flex: 1,
                            justifyContent: 'center',
                            padding: '7px 10px',
                            fontSize: 12.5,
                          }}
                          onClick={() => onStartBudgetPomodoro(allocation, quickPomoMins)}
                        >
                          <Play size={13} />
                          <span>
                            {isRunningNow
                              ? 'Đang chạy'
                              : isCompleted
                              ? 'Cày thêm 25p'
                              : `Pomodoro ${quickPomoMins}p`}
                          </span>
                        </button>

                        {!isCompleted && remainingMins >= 45 && (
                          <button
                            type="button"
                            className="zen-btn zen-btn-outline"
                            style={{ padding: '7px 9px', fontSize: 12 }}
                            onClick={() => onStartBudgetPomodoro(allocation, 50)}
                          >
                            50p
                          </button>
                        )}
                        {!isCompleted &&
                          remainingMins > 25 &&
                          remainingMins <= 120 &&
                          remainingMins !== 50 && (
                            <button
                              type="button"
                              className="zen-btn zen-btn-outline"
                              style={{ padding: '7px 9px', fontSize: 12 }}
                              onClick={() => onStartBudgetPomodoro(allocation, remainingMins)}
                            >
                              Trọn {formatDurationHM(remainingMins)}
                            </button>
                          )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Clean "+ Thêm nhiệm vụ" Ghost Card right inside the grid */}
              <button
                type="button"
                className="dmb-add-ghost-card"
                onClick={() => openAddMissionModal()}
                title="Mở cửa sổ thêm nhanh nhiệm vụ mới vào hôm nay"
              >
                <div className="dmb-add-ghost-plus">
                  <Plus size={19} />
                </div>
                <strong>Thêm nhiệm vụ mới</strong>
                <small>
                  {activeWindowState.status === 'BEFORE_START'
                    ? `Quỹ chính còn nguyên ${formatDurationHM(remainingCanAddMins)} • Hoặc ⚡ ngoài quỹ`
                    : activeWindowState.status === 'ENDED'
                    ? 'Hết quỹ chính • Vẫn thêm được ⚡ ngoài quỹ'
                    : remainingCanAddMins > 0
                    ? `Quỹ chính còn thêm được ${formatDurationHM(remainingCanAddMins)}`
                    : 'Đã kín 100% quỹ chính • Hoặc ⚡ ngoài quỹ'}
                </small>
              </button>
            </div>
          </>
        )}
      </div>

      {/* SLIM 1-LINE MICRO FOOTER (Clean, calm, zero banner stacking!) */}
      <div className="dmb-micro-footer">
        <button
          type="button"
          className={`dmb-micro-pill ${todayReflectionsCount > 0 ? 'is-jade' : 'is-amber'}`}
          onClick={() => onOpenReflectionJournal?.()}
          title="Không viết Tự Vấn không bị vi phạm — bấm để viết hoặc xem lịch sử Tự Vấn"
        >
          <Edit3 size={12} />
          {todayReflectionsCount > 0
            ? `Đã viết Tự Vấn hôm nay (${todayReflectionsCount} bài) ✓`
            : 'Hôm nay chưa viết Tự Vấn • Bấm để viết (không tính vi phạm)'}
        </button>

        {latestClosedAudit &&
          (latestClosedAudit.totalMissedMins > 0 || !latestClosedAudit.passedAll50Rule) && (
            <button
              type="button"
              className="dmb-micro-pill is-coral"
              onClick={onOpenMountainStats}
              title="Xem biểu đồ chi tiết việc bỏ dở & lãng phí các ngày trước"
            >
              🔍 {latestClosedAudit.shortLabel}: còn bỏ dở{' '}
              <strong>{formatDurationHM(latestClosedAudit.totalMissedMins)}</strong> • Xem biểu đồ →
            </button>
          )}
      </div>

      {/* =====================================================================
          MODAL #1: PHÒNG POMODORO CON — VIỆC VẶT (Dedicated Clean Window!)
          ===================================================================== */}
      <ZenModal
        isOpen={Boolean(openChoreItem)}
        onClose={() => setOpenChoreAllocId(null)}
        size="lg"
        icon="🧹"
        kicker="PHÒNG POMODORO CON — VIỆC VẶT"
        title={openChoreItem?.allocation.title || 'Việc vặt & Sinh hoạt'}
        subtitle="Tạo từng Pomodoro nhỏ có tên riêng — chạy việc con nào tự trừ trực tiếp vào tổng quỹ Việc vặt hôm nay."
        headerRight={
          openChoreItem && (
            <span
              className={`dmb-countdown-pill ${
                openChoreItem.isCompleted
                  ? 'is-done'
                  : openChoreItem.passed50Rule
                  ? 'is-safe50'
                  : 'is-risk50'
              }`}
            >
              {openChoreItem.isCompleted
                ? '🏆 Đạt 100%'
                : `⏳ Còn ${formatDurationHM(openChoreItem.remainingMins)}`}
            </span>
          )
        }
      >
        {openChoreItem && (
          <>
            {/* 4 Clean Stat Boxes */}
            <div className="dmb-chore-modal-stats">
              <div className="dmb-chore-stat-box">
                <span>Tổng quỹ Việc vặt</span>
                <strong>{formatDurationHM(openChoreItem.allocation.targetMins)}</strong>
              </div>
              <div className="dmb-chore-stat-box">
                <span>Đã chia việc con</span>
                <strong
                  style={{
                    color:
                      openChoreItem.subTasksPlannedMins > openChoreItem.allocation.targetMins
                        ? '#ffab91'
                        : '#4dd0e1',
                  }}
                >
                  {formatDurationHM(openChoreItem.subTasksPlannedMins)}
                </strong>
              </div>
              <div className="dmb-chore-stat-box">
                <span>Đã hoàn thành</span>
                <strong style={{ color: '#4bf070' }}>
                  {formatDurationHM(openChoreItem.doneMins)}
                </strong>
              </div>
              <div className="dmb-chore-stat-box">
                <span>Mốc ≥50% an toàn</span>
                <strong style={{ color: openChoreItem.passed50Rule ? '#4bf070' : '#f0c878' }}>
                  {openChoreItem.passed50Rule
                    ? 'Đã đạt ✓'
                    : `Cần ${formatDurationHM(openChoreItem.minsNeededFor50)}`}
                </strong>
              </div>
            </div>

            {/* Create Sub-Pomodoro Section */}
            <div className="dmb-mod-section">
              <div className="dmb-mod-section-title">
                <span>➕ Tạo Pomodoro việc vặt nhỏ</span>
              </div>

              <div className="dmb-chore-add-form">
                <input
                  type="text"
                  className="zen-input"
                  style={{ flex: 1, minWidth: 210 }}
                  placeholder="Nhập tên việc (VD: Tắm rửa, Dọn phòng, Giặt áo quần, Rửa bát...)"
                  value={newSubTitle}
                  onChange={(e) => setNewSubTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChoreSubTask(openChoreItem.allocation.id, newSubTitle, newSubMins);
                    }
                  }}
                  autoFocus
                />
                <div className="dmb-chore-dur-pills">
                  {[10, 15, 20, 25, 30].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className={`ut-mini-chip ${newSubMins === m ? 'is-active' : ''}`}
                      onClick={() => setNewSubMins(m)}
                    >
                      {m}p
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{ padding: '7px 14px', fontSize: 12.5 }}
                  disabled={!newSubTitle.trim()}
                  onClick={() =>
                    handleAddChoreSubTask(openChoreItem.allocation.id, newSubTitle, newSubMins)
                  }
                >
                  <Plus size={14} /> Thêm
                </button>
              </div>

              <div className="dmb-chore-presets-row">
                <span className="dmb-chore-presets-lbl">Gợi ý 1 chạm:</span>
                {CHORE_SUBTASK_PRESETS.map((preset) => (
                  <button
                    key={preset.title}
                    type="button"
                    className="ut-mini-chip"
                    onClick={() =>
                      handleAddChoreSubTask(
                        openChoreItem.allocation.id,
                        preset.title,
                        preset.targetMins,
                        preset.icon
                      )
                    }
                  >
                    {preset.icon} {preset.title} ({preset.targetMins}p)
                  </button>
                ))}
              </div>
            </div>

            {/* Mini-Pomodoro List */}
            <div className="dmb-mod-section">
              <div className="dmb-mod-section-title">
                <span>📋 Danh sách Pomodoro con ({openChoreItem.subTasksProgress.length})</span>
              </div>

              {openChoreItem.subTasksProgress.length === 0 ? (
                <p className="ut-muted-hint" style={{ margin: 0 }}>
                  Chưa có việc vặt con nào. Bấm một gợi ý nhanh ở trên hoặc nhập tên việc để bắt
                  đầu!
                </p>
              ) : (
                <div className="dmb-chore-subtask-list">
                  {openChoreItem.subTasksProgress.map((sp) => {
                    const runMins =
                      sp.remainingMins > 0 ? Math.max(5, sp.remainingMins) : sp.subTask.targetMins;
                    return (
                      <div
                        key={sp.subTask.id}
                        className={`dmb-chore-subtask-row ${sp.isCompleted ? 'is-done' : ''} ${
                          sp.isRunningNow ? 'is-running' : ''
                        }`}
                      >
                        <div className="dmb-chore-subtask-info">
                          <span className="dmb-chore-sub-icon">{sp.subTask.icon || '🧹'}</span>
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="dmb-chore-sub-title-line">
                              <strong>{sp.subTask.title}</strong>
                              <span className="dmb-chore-sub-mins">
                                {sp.doneMins}p / {sp.subTask.targetMins}p ({sp.pct}%)
                              </span>
                            </div>
                            <div className="dmb-chore-sub-bar-track">
                              <div
                                className="dmb-chore-sub-bar-fill"
                                style={{ width: `${sp.pct}%` }}
                              />
                            </div>
                          </div>
                        </div>

                        <div className="dmb-chore-subtask-actions">
                          <button
                            type="button"
                            className={`zen-btn ${
                              sp.isCompleted ? 'zen-btn-outline' : 'zen-btn-seal'
                            }`}
                            style={{ padding: '6px 12px', fontSize: 12 }}
                            onClick={() => {
                              setOpenChoreAllocId(null);
                              onStartBudgetSubTaskPomodoro(
                                openChoreItem.allocation,
                                sp.subTask,
                                runMins
                              );
                            }}
                          >
                            <Play size={12} />
                            <span>
                              {sp.isRunningNow
                                ? 'Đang chạy'
                                : sp.isCompleted
                                ? 'Chạy thêm'
                                : `Bắt đầu ${runMins}p`}
                            </span>
                          </button>

                          <button
                            type="button"
                            className="ut-icon-tiny"
                            onClick={() =>
                              handleRemoveChoreSubTask(openChoreItem.allocation.id, sp.subTask.id)
                            }
                            title="Xóa việc con này"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </>
        )}
      </ZenModal>

      {/* =====================================================================
          MODAL #2: THÊM NHIỆM VỤ HÔM NAY (Clean, Fast, Multi-Add, Bonus & Official Modes!)
          ===================================================================== */}
      <ZenModal
        isOpen={showAddModal}
        onClose={() => setShowAddModal(false)}
        size="md"
        icon={isAddingBonus ? '⚡' : '🎯'}
        kicker={
          isAddingBonus
            ? 'TRANH THỦ NGOÀI QUỸ CHÍNH THỨC'
            : 'THÊM NHANH VÀO BẢNG QUỸ HÔM NAY'
        }
        title={
          isAddingBonus
            ? 'Thêm Việc Tranh Thủ Ngoài Quỹ'
            : 'Thêm Nhiệm Vụ Quỹ Thời Gian Hôm Nay'
        }
        subtitle={
          isAddingBonus
            ? 'Học/làm tranh thủ trước giờ đi làm hoặc ngoài giờ quỹ — tự gắn badge ⚡ Ngoài quỹ, không trừ quỹ chính và cộng vào thống kê giờ tận dụng thêm.'
            : 'Thêm bao nhiêu mục cũng được — tự lưu ngay, không cần qua bước Chỉnh phân bổ / Chốt quỹ.'
        }
        headerRight={
          isAddingBonus ? (
            <span className="dmb-instant-cap-badge is-bonus">
              ⚡ Ngoài quỹ • Không trừ quỹ chính
            </span>
          ) : (
            <span
              className={`dmb-instant-cap-badge ${
                remainingCanAddMins < 15 ? 'is-empty' : 'is-available'
              }`}
            >
              {activeWindowState.status === 'ENDED'
                ? `⛔ Hết quỹ (${currentBedTime})`
                : `Quỹ chính còn: ${formatDurationHM(remainingCanAddMins)}`}
            </span>
          )
        }
        footer={
          <>
            <span style={{ fontSize: 12, color: isAddingBonus ? '#ffd479' : '#91a89d' }}>
              {isAddingBonus
                ? '⚡ Nhiệm vụ ngoài quỹ là điểm cộng thuần — không trừ quỹ chính và không phạt Luật ≥50%.'
                : 'Luật ≥50%: mỗi nhiệm vụ quỹ chính cần hoàn thành tối thiểu nửa thời lượng đặt ra.'}
            </span>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ fontSize: 12.5, padding: '6px 14px' }}
              onClick={() => setShowAddModal(false)}
            >
              Xong
            </button>
          </>
        }
      >
        {/* Clean 2-Option Mode Switcher: Bonus Off-Window vs Official Window */}
        <div className="dmb-mode-switcher">
          <button
            type="button"
            className={`dmb-mode-opt is-bonus-opt ${isAddingBonus ? 'is-active' : ''}`}
            onClick={() => {
              setAddMode('BONUS');
              setModalError(null);
            }}
          >
            <div className="dmb-mode-opt-head">
              <Zap size={14} />
              <strong>Tranh thủ ngoài quỹ</strong>
              {isOutsideOfficialWindow && <span className="dmb-mode-rec">Gợi ý lúc này</span>}
            </div>
            <small>
              Gắn badge ⚡ Ngoài quỹ • Không trừ quỹ chính (
              {formatDurationHM(activeWindowState.totalWindowMins)}) • Cộng vào thống kê ngoài giờ
            </small>
          </button>

          <button
            type="button"
            className={`dmb-mode-opt is-official-opt ${!isAddingBonus ? 'is-active' : ''}`}
            onClick={() => {
              setAddMode('OFFICIAL');
              setModalError(null);
              if (remainingCanAddMins > 0 && quickMins > remainingCanAddMins) {
                setQuickMins(Math.max(5, Math.min(30, remainingCanAddMins)));
              }
            }}
          >
            <div className="dmb-mode-opt-head">
              <Clock size={14} />
              <strong>
                Quỹ chính ({currentReturnTime} → {currentBedTime})
              </strong>
            </div>
            <small>
              {activeWindowState.status === 'ENDED'
                ? `Đã hết quỹ lúc ${currentBedTime}`
                : `Còn thêm được ${formatDurationHM(remainingCanAddMins)} • Tính kỷ luật Luật ≥50%`}
            </small>
          </button>
        </div>

        {modalToast && (
          <div className="dmb-mod-toast">
            <CheckCircle2 size={15} />
            <span>{modalToast}</span>
          </div>
        )}

        {modalError && (
          <div className="dmb-overbook-alert" style={{ padding: '10px 12px' }}>
            <div className="dmb-overbook-text">
              <ShieldAlert size={16} style={{ flexShrink: 0, color: '#ff8a80' }} />
              <div>
                <p style={{ margin: 0 }}>{modalError}</p>
              </div>
            </div>
            {!isAddingBonus && activeWindowState.status === 'ENDED' && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="zen-btn dmb-btn-bonus"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={() => {
                    setAddMode('BONUS');
                    setModalError(null);
                  }}
                >
                  ⚡ Chuyển sang Ngoài quỹ
                </button>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ fontSize: 12, padding: '5px 10px' }}
                  onClick={() => {
                    setShowAddModal(false);
                    openWindowTimeModal();
                  }}
                >
                  🕒 Đổi giờ ngủ
                </button>
              </div>
            )}
          </div>
        )}

        {/* Step 1: Pick Duration Once (Applies to both custom input & 1-click goal picker!) */}
        <div className="dmb-mod-section">
          <div className="dmb-mod-section-title">
            <span>⏱️ Thời lượng cho mục sắp thêm</span>
            <strong style={{ color: isAddingBonus ? '#ffd479' : '#4bf070' }}>
              {formatDurationHM(quickMins)}
            </strong>
          </div>
          <div className="dmb-chore-dur-pills" style={{ flexWrap: 'wrap', gap: 6 }}>
            {QUICK_DURATION_OPTIONS.map((m) => {
              const overCap = !isAddingBonus && remainingCanAddMins > 0 && m > remainingCanAddMins;
              const disabledBtn = !isAddingBonus && (activeWindowState.status === 'ENDED' || overCap);
              return (
                <button
                  key={m}
                  type="button"
                  className={`ut-mini-chip ${quickMins === m ? 'is-active' : ''}`}
                  disabled={disabledBtn}
                  style={disabledBtn ? { opacity: 0.35, cursor: 'not-allowed' } : undefined}
                  onClick={() => {
                    setQuickMins(m);
                    setModalError(null);
                  }}
                >
                  {formatDurationHM(m)}
                </button>
              );
            })}
            {!isAddingBonus &&
              remainingCanAddMins >= 5 &&
              !QUICK_DURATION_OPTIONS.includes(remainingCanAddMins) && (
                <button
                  type="button"
                  className={`ut-mini-chip ${quickMins === remainingCanAddMins ? 'is-active' : ''}`}
                  onClick={() => {
                    setQuickMins(remainingCanAddMins);
                    setModalError(null);
                  }}
                >
                  Vừa khít {formatDurationHM(remainingCanAddMins)}
                </button>
              )}
          </div>
        </div>

        {/* Step 2A: Custom Activity Quick Input */}
        <div className="dmb-mod-section">
          <div className="dmb-mod-section-title">
            <span>
              {isAddingBonus ? '⚡ Nhập việc tranh thủ làm ngoài quỹ' : '✍️ Nhập nhiệm vụ tự do'}
            </span>
          </div>
          <div className="dmb-instant-form-row">
            <input
              type="text"
              className="zen-input"
              style={{ flex: '1 1 220px' }}
              placeholder={
                isAddingBonus
                  ? 'VD: Học tiếng Trung buổi sáng, Nghe Podcast trước khi đi làm, Đọc sách...'
                  : 'VD: Tập thể dục, Học tiếng Trung, Đọc sách, Dọn nhà...'
              }
              value={quickTitle}
              onChange={(e) => {
                setQuickTitle(e.target.value);
                if (modalError) setModalError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleQuickAddCustom(false);
                }
              }}
              autoFocus
            />
            <select
              className="zen-input"
              style={{ width: 170 }}
              value={quickActType}
              onChange={(e) => setQuickActType(e.target.value as TodoActivityType)}
            >
              <option value="STUDY">📚 Học tập</option>
              <option value="DEEP_WORK">⚔️ Kỹ năng / Dự án</option>
              <option value="HEALTH_REST">💪 Thể dục / Sức khỏe</option>
              <option value="CHORE">🧹 Việc vặt (Pomo con)</option>
            </select>
          </div>

          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              style={{ padding: '7px 14px', fontSize: 12.5 }}
              disabled={
                !quickTitle.trim() || (!isAddingBonus && activeWindowState.status === 'ENDED')
              }
              onClick={() => handleQuickAddCustom(false)}
            >
              <Plus size={14} /> {isAddingBonus ? 'Thêm vào Ngoài quỹ' : 'Thêm vào bảng'}
            </button>
            <button
              type="button"
              className={`zen-btn ${isAddingBonus ? 'dmb-btn-bonus' : 'zen-btn-seal'}`}
              style={{ padding: '7px 14px', fontSize: 12.5 }}
              disabled={
                !quickTitle.trim() || (!isAddingBonus && activeWindowState.status === 'ENDED')
              }
              onClick={() => handleQuickAddCustom(true)}
            >
              <Play size={13} />{' '}
              {isAddingBonus ? 'Thêm & Bắt đầu ngoài quỹ' : 'Thêm & Bắt đầu luôn'}
            </button>
          </div>
        </div>

        {/* Step 2B: Clean Searchable Peak Goals & Side Quest Picker */}
        {(activeGoals.some(
          (g) =>
            !currentAllocations.some(
              (a) => a.goalId === g.id && Boolean(a.isBonusOffWindow) === isAddingBonus
            )
        ) ||
          !hasSideQuestOnBoard) && (
          <div className="dmb-mod-section">
            <div className="dmb-mod-section-title">
              <span>
                {isAddingBonus
                  ? '⛰️ Hoặc bấm 1 chạm tranh thủ leo Đỉnh Núi ngoài quỹ'
                  : '⛰️ Hoặc bấm 1 chạm chọn Đỉnh Núi / Việc Vặt'}
              </span>
              {activeGoals.length > 4 && (
                <div style={{ position: 'relative', width: 190 }}>
                  <Search
                    size={12}
                    style={{
                      position: 'absolute',
                      left: 8,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: '#889d93',
                    }}
                  />
                  <input
                    type="text"
                    className="zen-input"
                    style={{ width: '100%', padding: '4px 8px 4px 25px', fontSize: 11.8 }}
                    placeholder="Lọc nhanh Đỉnh Núi..."
                    value={goalSearch}
                    onChange={(e) => setGoalSearch(e.target.value)}
                  />
                </div>
              )}
            </div>

            <div className="dmb-mod-goal-grid">
              {!hasSideQuestOnBoard && !goalSearch.trim() && (
                <button
                  type="button"
                  className={`dmb-mod-goal-item ${isAddingBonus ? 'is-bonus-item' : ''}`}
                  disabled={
                    !isAddingBonus &&
                    (remainingCanAddMins < 5 || activeWindowState.status === 'ENDED')
                  }
                  onClick={() => handleQuickAddGoalChip(SIDE_QUEST_GOAL_ID)}
                >
                  <span className="dmb-mod-goal-item-name">
                    <span>🧹</span>
                    <span>Việc vặt &amp; Sinh hoạt (Pomo con)</span>
                  </span>
                  <span className="dmb-mod-goal-plus">
                    {isAddingBonus ? '⚡ + Ngoài quỹ' : '+ Thêm'}
                  </span>
                </button>
              )}

              {unaddedGoals.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={`dmb-mod-goal-item ${isAddingBonus ? 'is-bonus-item' : ''}`}
                  disabled={
                    !isAddingBonus &&
                    (remainingCanAddMins < 5 || activeWindowState.status === 'ENDED')
                  }
                  onClick={() => handleQuickAddGoalChip(g.id)}
                  title={g.title}
                >
                  <span className="dmb-mod-goal-item-name">
                    <span>{inferIconForGoal(g.title, g.category)}</span>
                    <span>{g.title}</span>
                  </span>
                  <span className="dmb-mod-goal-plus">
                    {isAddingBonus ? '⚡ + Ngoài quỹ' : '+ Thêm'}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </ZenModal>

      {/* =====================================================================
          MODAL #3: KHUNG GIỜ QUỸ & THỜI GIAN NGỦ (Đồng bộ trực tiếp Lịch AI & Quỹ 24h!)
          ===================================================================== */}
      <ZenModal
        isOpen={showWindowModal}
        onClose={() => setShowWindowModal(false)}
        size="md"
        icon="🌙"
        kicker="KHUNG GIỜ RẢNH & THỜI GIAN NGỦ"
        title="Sửa Khung Quỹ & Giờ Ngủ Ngay Tại Đây"
        subtitle="Chỉnh giờ về nhà, giờ đi ngủ và giờ thức dậy — tự động cập nhật Quỹ thực tế hôm nay, Quỹ 24h và Lịch Trình AI mà không cần chuyển tab."
      >
        {/* Block 1: Free Budget Window */}
        <div className="dmb-mod-section">
          <div className="dmb-mod-section-title">
            <span>🎯 Khung quỹ rảnh hôm nay</span>
            <strong style={{ color: '#4bf070' }}>
              {formatDurationHM(windowEditValidation.totalWindowMins)}{' '}
              <small style={{ color: '#9ab2a6', fontWeight: 500 }}>
                (Quỹ thực còn: {formatDurationHM(windowEditValidation.realTimeRemainingCapMins)})
              </small>
            </strong>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <div className="dmb-clock-field">
              <label className="zen-label">🏠 Giờ về nhà / Bắt đầu rảnh</label>
              <TimeHMInput value={returnTimeDraft} onChange={setReturnTimeDraft} />
            </div>
            <div className="dmb-clock-arrow" style={{ paddingBottom: 8 }}>
              →
            </div>
            <div className="dmb-clock-field">
              <label className="zen-label">🌙 Giờ đi ngủ / Chốt quỹ</label>
              <TimeHMInput
                value={bedTimeDraft}
                onChange={(v) => {
                  setBedTimeDraft(v);
                  if (activeShiftMode === 'DAY') setSleepStartDraft(v);
                }}
              />
            </div>
          </div>

          {activeShiftMode === 'DAY' && (
            <div className="dmb-sleep-presets-row">
              <span className="dmb-sleep-presets-lbl">Chốt giờ ngủ nhanh:</span>
              {DAY_BEDTIME_PRESETS.map((t) => (
                <button
                  key={t}
                  type="button"
                  className={`ut-mini-chip ${bedTimeDraft === t ? 'is-active' : ''}`}
                  onClick={() => {
                    setBedTimeDraft(t);
                    setSleepStartDraft(t);
                  }}
                >
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Block 2: Sleep Duration & Wake-up Time (Direct Sync with AI Schedule & Time Audit!) */}
        <div className="dmb-mod-section dmb-sleep-sync-box">
          <div className="dmb-mod-section-title">
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#d8c4ff' }}>
              <Moon size={14} /> Thời gian ngủ &amp; Giờ thức dậy
            </span>
            <span className="dmb-sleep-dur-badge">
              🛏️ {formatDurationHM(effectiveDraftSleepMins)}
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr auto 1fr',
              gap: 12,
              alignItems: 'end',
            }}
          >
            <div className="dmb-clock-field">
              <label className="zen-label">
                🌙 Giờ đi ngủ {activeShiftMode === 'DAY' ? '(gắn với chốt quỹ)' : ''}
              </label>
              <TimeHMInput
                value={effectiveDraftSleepStart}
                onChange={(v) => {
                  setSleepStartDraft(v);
                  if (activeShiftMode === 'DAY') setBedTimeDraft(v);
                }}
              />
            </div>
            <div className="dmb-clock-arrow" style={{ paddingBottom: 8 }}>
              →
            </div>
            <div className="dmb-clock-field">
              <label className="zen-label">
                <Sun size={12} style={{ verticalAlign: -1, marginRight: 4, color: '#ffd479' }} />
                Giờ thức dậy
              </label>
              <TimeHMInput value={sleepEndDraft} onChange={setSleepEndDraft} />
            </div>
          </div>

          <div className="dmb-sleep-presets-row">
            <span className="dmb-sleep-presets-lbl">Chọn nhanh số tiếng ngủ:</span>
            {SLEEP_DURATION_PRESETS.map((p) => (
              <button
                key={p.mins}
                type="button"
                className={`ut-mini-chip ${effectiveDraftSleepMins === p.mins ? 'is-active' : ''}`}
                onClick={() => applyQuickSleepDuration(p.mins)}
                title={
                  activeShiftMode === 'DAY'
                    ? `Giữ giờ dậy ${sleepEndDraft}, tự đặt giờ đi ngủ để ngủ đủ ${p.label}`
                    : `Giữ giờ bắt đầu ngủ ${effectiveDraftSleepStart}, tự đặt giờ dậy sau ${p.label}`
                }
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="dmb-sleep-sync-hint">
            💡 Nguồn hiện tại:{' '}
            <strong>
              {resolvedSleep.source === 'TODAY_OVERRIDE'
                ? 'Đang chỉnh riêng cho hôm nay'
                : resolvedSleep.source === 'AI_SCHEDULE'
                ? 'Đang đồng bộ từ Lịch Trình AI'
                : 'Đang dùng cấu hình mặc định'}
            </strong>
            . Lưu bên dưới sẽ cập nhật ngay khung giờ quỹ, Quỹ 24h và Lịch Trình AI!
          </div>
        </div>

        {currentAllocations.length > 0 && windowEditValidation.blockingReason && (
          <div className="dmb-overbook-alert">
            <div className="dmb-overbook-text">
              <ShieldAlert size={16} style={{ flexShrink: 0, color: '#ff8a80' }} />
              <div>
                <p style={{ margin: 0 }}>{windowEditValidation.blockingReason}</p>
              </div>
            </div>
          </div>
        )}

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="zen-btn zen-btn-seal"
            style={{ flex: '1 1 210px', justifyContent: 'center' }}
            disabled={currentAllocations.length > 0 && !windowEditValidation.canSave}
            onClick={() => handleSaveWindowTime(false, 'DEFAULT_AND_SCHEDULE')}
            title="Lưu khung quỹ hôm nay, cập nhật mặc định hằng ngày & tự động đồng bộ khung Ngủ trên Lịch Trình AI 7 ngày"
          >
            <Check size={15} /> Lưu &amp; Đồng bộ Lịch AI
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            style={{ justifyContent: 'center' }}
            disabled={currentAllocations.length > 0 && !windowEditValidation.canSave}
            onClick={() => handleSaveWindowTime(false, 'TODAY_ONLY')}
            title="Chỉ thay đổi khung quỹ và giờ ngủ riêng cho hôm nay, không đụng Lịch Trình AI 7 ngày"
          >
            Chỉ đổi hôm nay
          </button>

          {currentAllocations.length > 0 &&
            !windowEditValidation.canSave &&
            windowEditValidation.realTimeRemainingCapMins >= 15 && (
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                style={{ borderColor: 'rgba(255,138,128,0.55)', color: '#ffccc7' }}
                onClick={() => handleSaveWindowTime(true, 'DEFAULT_AND_SCHEDULE')}
              >
                <Scissors size={14} /> Lưu &amp; Tự co gọn
              </button>
            )}
        </div>

        <div className="dmb-mod-section">
          <div className="dmb-mod-section-title">
            <span>⚡ Tiện ích chia nhanh toàn bảng</span>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="ut-mini-chip is-active"
              disabled={activeWindowState.remainingMinsCap < 15}
              onClick={handleApplySmartInstant}
            >
              <Sparkles size={13} /> Chia khoa học tự động theo quỹ thực
            </button>
            {lastTemplate && (
              <button
                type="button"
                className="ut-mini-chip"
                onClick={handleApplyLastTemplateInstant}
              >
                <RotateCcw size={13} /> Nạp lại mẫu hôm trước
              </button>
            )}
          </div>
        </div>
      </ZenModal>
    </section>
  );
};
