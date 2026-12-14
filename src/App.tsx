import React, { Suspense, useEffect, useState, useMemo, useCallback, useRef } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  BellRing,
  BookOpen,
  Bot,
  Brain,
  Calendar,
  Camera,
  ChevronDown,
  ChevronUp,
  Cpu,
  Dumbbell,
  Edit3,
  FileText,
  Flame,
  Globe,
  History,
  KeyRound,
  Languages,
  ListChecks,
  Moon,
  Mountain,
  NotebookPen,
  PieChart,
  RefreshCw,
  Scale,
  ScrollText,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Swords,
  Trophy,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  BookEntity,
  BookHighlightNote,
  BookReadingSessionLog,
  BookStatus,
  BrainDrillId,
  BrainHubData,
  BrainSubTab,
  CaptureHubData,
  ConfirmDeleteTarget,
  DailyBriefingRecord,
  DailyBudgetSubTask,
  DailyMountainBudgetAllocation,
  DailyMountainBudgetPlan,
  DailyStrikeTodoEntity,
  DailyWorkShiftRecord,
  EncryptedPasswordVaultEnvelope,
  FitnessHubData,
  FocusSessionLogEntity,
  HuayuHubData,
  HuayuResourceItem,
  MonkDatabaseSchema,
  MountainMilestoneItem,
  MuscleGroupId,
  OptimizationCategory,
  OptimizationNoteEntity,
  PeakGoalEntity,
  PomoIdleReminderConfig,
  RestDayRecord,
  SacredScrollEntity,
  SavedScheduleProfile,
  SIDE_QUEST_GOAL_ID,
  SparkCaptureItem,
  SparkCaptureSubTab,
  StrikeProofPhotoItem,
  SuperAppId,
  SurvivalDayRecord,
  TaskModificationLog,
  TimeAuditConfig,
  TodoActivityType,
  ToolsHubData,
  TranslateHubData,
  ViolationRootCause,
  WorkShiftMode,
  ZoomedPhotoPayload,
} from './types/models';
import {
  AppBuildInfo,
  DaemonTrayEventPayload,
  DesktopPomoWidgetStatePayload,
  desktopBridge,
  resolveProofImageUrl,
} from './services/desktopBridge';
import { ConfirmedProofBatchItem } from './components/LiveProofModal';
import { getTodayDateStr } from './services/defaultData';
import { soundEngine } from './utils/soundEngine';
import { ShanshuiCanvasBg } from './components/ShanshuiCanvasBg';
import { QuickCommandPalette } from './components/QuickCommandPalette';
import { DailyBriefingModal } from './components/DailyBriefingModal';
import { RoutineRunnerModal, RoutineRunnerStep } from './components/RoutineRunnerModal';
import { PinnedCornerPomoWidget, PinnedCornerPosition } from './components/PinnedCornerPomoWidget';
import {
  PostPomoReadingPromptModal,
  PostPomoReadingPromptState,
} from './components/PostPomoReadingPromptModal';
import { SleepQuickModal } from './components/SleepQuickModal';
import { PomoIdleReminderModal } from './components/PomoIdleReminderModal';
import { formatDurationHM } from './components/DurationHMInput';
import { FloatingCornerSide, FloatingPipTimerController } from './utils/floatingPipTimer';
import { useMonkStore } from './hooks/useMonkStore';
import { useDaemonSync } from './hooks/useDaemonSync';
import { buildFocusSessionLog, useFocusEngine } from './hooks/useFocusEngine';
import {
  computeAllRitualNeglectStats,
  computeHistoricalLongestStreak,
  evaluateDayImmediately,
  evaluatePendingDays,
  evaluatePomoIdleReminderStatus,
  findDayViolations,
  getEffectiveDayStartTime,
  getEffectiveNightStartTime,
  getLawConfig,
  getPomoIdleReminderConfig,
  getShiftDateStr,
  getShiftEndOfDayMs,
  isRitualApplicableForDate,
  isSurvivalDay,
  parseShiftStartHM,
  shiftDateStr,
  VIOLATION_ROOT_CAUSE_META,
} from './services/mountainLaws';
import {
  getDayOfWeekFromDateStr,
  syncPlanPreWorkLock,
  syncPlanSleepSlots,
} from './services/aiSchedulePlanner';
import {
  computeDayTimeAudit,
  getTimeAuditConfig,
  inferTodoActivityType,
} from './services/timeAuditEngine';
import { computeFreeWindowMins } from './services/mountainBudgetEngine';
import {
  computeUnifiedTasksSummary,
  isStrikeBonusOffWindowTitle,
  isStrikeSideQuest,
} from './services/unifiedTasksEngine';
import {
  autoTickReadingRitualsForDate,
  computeReadingLibraryStats,
  findLinkedBookForStrike,
  findMatchingReadingRituals,
} from './services/readingLibraryEngine';
import { GoalsHubView, MountainStats } from './views/GoalsHubView';
import { UnifiedTasksView } from './views/UnifiedTasksView';
import { ReadingLibraryView } from './views/ReadingLibraryView';
import { AIScheduleView } from './views/AIScheduleView';
import { TimeAuditView } from './views/TimeAuditView';
import { SideQuestsView, SideQuestTemplate } from './views/SideQuestsView';
import { RitualsView } from './views/RitualsView';
import { LawsView } from './views/LawsView';
import { TangKinhCacView } from './views/TangKinhCacView';
import { SettingsView } from './views/SettingsView';
import { FocusChamberView } from './views/FocusChamberView';
import { GoalInnerView, InnerGoalTab } from './views/GoalInnerView';
import { AppModals } from './views/AppModals';
import { HuayuHubView } from './views/HuayuHubView';
import { ToolsAppView } from './views/ToolsAppView';
import { NotesAppView, NotesSubTab } from './views/NotesAppView';
import { PasswordVaultView } from './views/PasswordVaultView';
import { FitnessHubView, FitnessSubTab } from './views/FitnessHubView';
import { BrainGymView } from './views/BrainGymView';
import { SparkCaptureView } from './views/SparkCaptureView';
import { TranslateView } from './views/TranslateView';
import {
  computeCaptureStats,
  convertSparkToMindsetNote,
  normalizeCaptureHubData,
} from './services/sparkCaptureEngine';
import {
  TRANSLATE_LANG_META,
  normalizeTranslateHubData,
} from './services/translateEngine';
import { normalizeNotesHubData } from './services/notesEngine';
import {
  computeBrainProfileStats,
  normalizeBrainHubData,
} from './services/brainGymEngine';
import {
  computeMusclePeriodStats,
  normalizeFitnessHubData,
} from './services/fitnessEngine';
import { MUSCLE_GROUPS_11 } from './data/fitnessData';
import {
  formatCompactUsdVndPill,
  normalizeToolsHubData,
} from './services/currencyEngine';

type OuterNavTab =
  | 'GOALS_LIST'
  | 'UNIFIED_TASKS'
  | 'AI_SCHEDULE'
  | 'TIME_AUDIT'
  | 'READING_LIBRARY'
  | 'SIDE_QUESTS'
  | 'RITUALS'
  | 'LAWS'
  | 'TANG_KINH_CAC'
  | 'SETTINGS';

const SIDE_QUEST_TEMPLATES: SideQuestTemplate[] = [
  { title: '🚿 Tắm rửa', mins: 15 },
  { title: '👕 Giặt & phơi quần áo', mins: 15 },
  { title: '🧺 Gấp & cất quần áo', mins: 10 },
  { title: '🧹 Dọn dẹp phòng', mins: 15 },
  { title: '🍽️ Rửa bát', mins: 10 },
  { title: '🍳 Nấu ăn', mins: 25 },
  { title: '🛏️ Gấp chăn, dọn giường', mins: 5 },
  { title: '🗑️ Đổ rác', mins: 5 },
];

class ViewErrorBoundary extends React.Component<
  { resetKey: string; onRecoverToHome: () => void; children: React.ReactNode },
  { error: Error | null }
> {
  state: { error: Error | null } = { error: null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  componentDidUpdate(prevProps: { resetKey: string }) {
    if (prevProps.resetKey !== this.props.resetKey && this.state.error) {
      this.setState({ error: null });
    }
  }

  render() {
    if (this.state.error) {
      return (
        <div className="zen-lazy-loading-card" style={{ borderColor: '#ef5350', maxWidth: 620 }}>
          <strong style={{ color: '#ff8a80', display: 'block', marginBottom: 8 }}>
            ⚠️ Phát hiện lỗi hiển thị tại màn hình này
          </strong>
          <p style={{ fontSize: 13, color: '#d4dcd8', marginBottom: 14 }}>
            {this.state.error.message || 'Đã xảy ra lỗi không mong muốn khi dựng giao diện.'}
          </p>
          <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
            <button
              type="button"
              className="zen-btn zen-btn-primary"
              onClick={() => {
                this.setState({ error: null });
                this.props.onRecoverToHome();
              }}
            >
              ⛰️ Quay về Các Đỉnh Núi
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => window.location.reload()}
            >
              🔄 Tải lại ứng dụng (F5)
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export const App: React.FC = () => {
  // Super App Shell State (MONK = Lên Núi, CHINESE = Huáyǔ Hub, TOOLS = Tiện Ích, NOTES = MindVault, VAULT = Két Mật Khẩu, FITNESS = Body Forge 11 Nhóm Cơ, BRAIN = Luyện Não MindSharp, CAPTURE = Hộp Bắt Sóng SparkStream, TRANSLATE = Google Dịch 5 Ngôn Ngữ)
  const [activeSuperApp, setActiveSuperApp] = useState<SuperAppId>(() => {
    try {
      const saved = localStorage.getItem('LEN_NUI_ACTIVE_SUPER_APP_V1');
      if (saved === 'FINANCE') return 'TOOLS';
      if (
        saved === 'MONK' ||
        saved === 'CHINESE' ||
        saved === 'TOOLS' ||
        saved === 'NOTES' ||
        saved === 'VAULT' ||
        saved === 'FITNESS' ||
        saved === 'BRAIN' ||
        saved === 'CAPTURE' ||
        saved === 'TRANSLATE'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'MONK';
  });
  const [notesInitialSubTab, setNotesInitialSubTab] = useState<NotesSubTab>('OVERVIEW');
  const [fitnessInitialSubTab, setFitnessInitialSubTab] = useState<FitnessSubTab>('ANATOMY');
  const [fitnessInitialMuscleId, setFitnessInitialMuscleId] = useState<MuscleGroupId | null>(null);
  const [brainInitialSubTab, setBrainInitialSubTab] = useState<BrainSubTab>('ARENA');
  const [brainLaunchRequest, setBrainLaunchRequest] = useState<{
    mode: 'SINGLE' | 'DAILY_CIRCUIT';
    drillId: BrainDrillId;
    nonce: number;
  } | null>(null);
  const [captureInitialSubTab, setCaptureInitialSubTab] = useState<SparkCaptureSubTab>('STREAM');
  const [captureFocusNonce, setCaptureFocusNonce] = useState<number>(0);
  const [translateFocusNonce, setTranslateFocusNonce] = useState<number>(0);

  // Navigation & Clock State
  const [outerTab, setOuterTab] = useState<OuterNavTab>('GOALS_LIST');
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(null);
  const [innerTab, setInnerTab] = useState<InnerGoalTab>('DAILY_STRIKES');
  const [nowTick, setNowTick] = useState(Date.now());
  const [globalMottoDraft, setGlobalMottoDraft] = useState(
    'Kỷ luật là đôi cánh đưa ta qua mọi đỉnh núi.'
  );
  const [confirmResetMode, setConfirmResetMode] = useState<
    'NONE' | 'KEEP_RITUAL_FRAMES' | 'TOTAL_WIPE'
  >('NONE');
  const [commandPaletteOpen, setCommandPaletteOpen] = useState<boolean>(false);
  const [headerCompact, setHeaderCompact] = useState<boolean>(() => {
    try {
      return localStorage.getItem('LEN_NUI_HEADER_COMPACT_V1') === '1';
    } catch {
      return false;
    }
  });
  const toggleHeaderCompact = useCallback(() => {
    setHeaderCompact((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('LEN_NUI_HEADER_COMPACT_V1', next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  }, []);

  // Daily Briefing 60s Launchpad & Routine Runner State
  const [briefingManualOpen, setBriefingManualOpen] = useState<boolean>(false);
  const [briefingSkippedThisRun, setBriefingSkippedThisRun] = useState<boolean>(false);
  const [routineRunnerSteps, setRoutineRunnerSteps] = useState<RoutineRunnerStep[] | null>(null);
  const lastCreatedMitRef = useRef<DailyStrikeTodoEntity | null>(null);

  // Pinned Left/Right Corner Pomodoro HUD & App-Level Desktop PiP State
  const [isFocusMinimized, setIsFocusMinimized] = useState<boolean>(false);
  const [pinnedCorner, setPinnedCorner] = useState<PinnedCornerPosition>(() => {
    try {
      const saved = localStorage.getItem('LEN_NUI_PINNED_POMO_CORNER_V1');
      if (
        saved === 'bottom-right' ||
        saved === 'bottom-left' ||
        saved === 'top-right' ||
        saved === 'top-left'
      ) {
        return saved;
      }
    } catch {
      // ignore storage errors
    }
    return 'bottom-right';
  });
  const [alwaysShowCornerHud, setAlwaysShowCornerHud] = useState<boolean>(true);
  const [desktopWidgetMode, setDesktopWidgetMode] = useState<
    'NONE' | 'NATIVE_WINDOWS' | 'WEB_PIP'
  >('NONE');
  const isPipOpen = desktopWidgetMode !== 'NONE';
  const lastNativeWidgetSyncAtRef = useRef<number>(0);
  const lastNativeWidgetKeyRef = useRef<string>('');
  const pipControllerRef = useRef<FloatingPipTimerController | null>(null);
  if (!pipControllerRef.current && typeof window !== 'undefined') {
    pipControllerRef.current = new FloatingPipTimerController();
  }

  // Modals & Overlays
  const [proofModalTarget, setProofModalTarget] = useState<{
    strikeId: string;
    title: string;
    markCompleteAfterProof: boolean;
  } | null>(null);
  const [viewingScroll, setViewingScroll] = useState<SacredScrollEntity | null>(null);
  const [ceremonyScroll, setCeremonyScroll] = useState<SacredScrollEntity | null>(null);
  const [conqueringGoalId, setConqueringGoalId] = useState<string | null>(null);
  const [violationModalOpen, setViolationModalOpen] = useState(false);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<ConfirmDeleteTarget | null>(null);
  const [postPomoReadingPrompt, setPostPomoReadingPrompt] =
    useState<PostPomoReadingPromptState | null>(null);
  const [sleepModalOpen, setSleepModalOpen] = useState(false);
  const [pomoReminderModalOpen, setPomoReminderModalOpen] = useState(false);
  const appMountAtMsRef = useRef<number>(Date.now());
  const [lastLocalPomoActivityMs, setLastLocalPomoActivityMs] = useState<number>(0);
  const [lastLocalPomoRemindedMs, setLastLocalPomoRemindedMs] = useState<number>(0);
  const lastLocalPomoActivityMsRef = useRef<number>(0);
  const lastLocalPomoRemindedMsRef = useRef<number>(0);
  const prevPomoRunningRef = useRef<boolean>(false);

  const markLocalPomoReminded = useCallback((ts: number = Date.now()) => {
    lastLocalPomoRemindedMsRef.current = ts;
    setLastLocalPomoRemindedMs(ts);
  }, []);

  const markLocalPomoActivity = useCallback((ts: number = Date.now()) => {
    lastLocalPomoActivityMsRef.current = ts;
    setLastLocalPomoActivityMs(ts);
  }, []);
  const [zoomedHistoryPhoto, setZoomedHistoryPhoto] = useState<ZoomedPhotoPayload | null>(null);

  const [sternToast, setSternToast] = useState<{
    title: string;
    message: string;
    type: 'danger' | 'info' | 'seal';
  } | null>(null);

  // Create / Edit Mountain (Goal) Modal State
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [goalTitleDraft, setGoalTitleDraft] = useState('');
  const [goalCategoryDraft, setGoalCategoryDraft] = useState('Ngoại Ngữ & Chứng Chỉ');
  const [goalDescDraft, setGoalDescDraft] = useState('');
  const [goalVowDraft, setGoalVowDraft] = useState('');
  const [goalHasDeadlineDraft, setGoalHasDeadlineDraft] = useState(false);
  const [goalTargetDateDraft, setGoalTargetDateDraft] = useState('');
  const [goalMilestonesDraft, setGoalMilestonesDraft] = useState<MountainMilestoneItem[]>([]);
  const [newMilestoneText, setNewMilestoneText] = useState('');

  // Drag and Drop reordering state for Ritual Checkboxes
  const [draggingRitualItem, setDraggingRitualItem] = useState<{
    groupId: string;
    itemId: string;
    itemIndex: number;
  } | null>(null);
  const [dragOverTargetIndex, setDragOverTargetIndex] = useState<{
    groupId: string;
    itemIndex: number;
  } | null>(null);

  // Side Quests form state
  const [sideQuestTitle, setSideQuestTitle] = useState('');
  const [sideQuestPomo, setSideQuestPomo] = useState(15);
  const [sideQuestActivityType, setSideQuestActivityType] = useState<TodoActivityType>('CHORE');
  const [sideQuestRequiresPhoto, setSideQuestRequiresPhoto] = useState(false);
  const [sideQuestShowHistory, setSideQuestShowHistory] = useState(false);

  // Task modification quota modals
  const [strikeBeingEdited, setStrikeBeingEdited] = useState<DailyStrikeTodoEntity | null>(null);
  const [editStrikeTitle, setEditStrikeTitle] = useState('');
  const [editStrikePomo, setEditStrikePomo] = useState(25);
  const [editStrikeActivityType, setEditStrikeActivityType] =
    useState<TodoActivityType>('DEEP_WORK');
  const [editStrikeRequiresPhoto, setEditStrikeRequiresPhoto] = useState(true);
  const [strikeBeingDeleted, setStrikeBeingDeleted] = useState<DailyStrikeTodoEntity | null>(null);
  const [showQuotaExhaustedModal, setShowQuotaExhaustedModal] = useState(false);

  const showSternMessage = useCallback(
    (title: string, message: string, type: 'danger' | 'info' | 'seal' = 'info') => {
      setSternToast({ title, message, type });
    },
    []
  );

  // Auto-dismiss non-critical toasts after 4.5s
  useEffect(() => {
    if (!sternToast || sternToast.type === 'danger') return;
    const t = window.setTimeout(() => setSternToast(null), 4500);
    return () => window.clearTimeout(t);
  }, [sternToast]);

  // Core DB Store Hook
  const {
    db,
    setDb,
    dbRef,
    dbLoaded,
    lawVerdict,
    setLawVerdict,
    persistDb,
    announceLawVerdict,
  } = useMonkStore({ showSternMessage, setGlobalMottoDraft });

  // Shift Date & Law Config Derived Values
  const lawConfig = useMemo(() => getLawConfig(db), [db]);
  const activeShiftMode: WorkShiftMode = lawConfig.workShiftMode || 'DAY';
  const dayShiftStartTime = getEffectiveDayStartTime(lawConfig);
  const nightShiftStartTime = getEffectiveNightStartTime(lawConfig);
  const maxDailyTaskMods = lawConfig.maxDailyTaskModifications ?? 3;

  const todayStr = useMemo(
    () => getShiftDateStr(nowTick, activeShiftMode, nightShiftStartTime),
    [nowTick, activeShiftMode, nightShiftStartTime]
  );

  const displayDateVn = useMemo(() => {
    const d = new Date(nowTick);
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    return `${day}/${month}/${d.getFullYear()}`;
  }, [nowTick]);

  // Background Daemon Sync Hook
  const handleTogglePomoRunRef = useRef<() => void>(() => {});
  const handleWidgetActionRef = useRef<(evt: DaemonTrayEventPayload) => void>(() => {});
  const {
    daemonStatus,
    setDaemonStatus,
    autoStartStatus,
    setAutoStartStatus,
    handleDismissReturnHomeSuggestion,
  } = useDaemonSync({
    dbLoaded,
    dbRef,
    setDb,
    showSternMessage,
    onTrayTogglePomo: () => handleTogglePomoRunRef.current(),
    onOpenPomoReminder: () => setPomoReminderModalOpen(true),
    onWidgetAction: (evt) => handleWidgetActionRef.current(evt),
  });

  // Drift-Free Pomodoro / Flowtime 2.0 + Crash-Safe Recovery Hook
  const {
    focusedStrikeId,
    setFocusedStrikeId,
    focusedStrike,
    focusedActivityType,
    timerMode,
    allowFlowOvertime,
    setAllowFlowOvertime,
    pomoSecondsLeft,
    pomoTotalSeconds,
    pomoRunning,
    overtimeSeconds,
    flowElapsedSeconds,
    pomoSelectedMins,
    ambientMode,
    ambientVolume,
    breakSecondsLeft,
    breakTotalSeconds,
    liveActiveSession,
    interruptedSession,
    enterFocusModeForStrike,
    handleTogglePomoRun,
    handleChangeTimerMode,
    handleExtendPomoMinutes,
    handleSelectDuration,
    handleExitFocusMode,
    handleResetPomoTimer,
    startBreakTimer,
    cancelBreakTimer,
    handleChangeAmbientMode,
    handleChangeAmbientVolume,
    handleFinishActualPomoSession,
    getUnsavedActualMinsForStrike,
    handleResumeInterruptedSession,
    handleCommitInterruptedSession,
    handleDiscardInterruptedSession,
  } = useFocusEngine({
    db,
    dbRef,
    dbLoaded,
    todayStr,
    persistDb,
    showSternMessage,
    onSessionLogged: ({ strike, earnedMins }) => {
      const linkedBook = findLinkedBookForStrike(strike, dbRef.current.books);
      if (linkedBook) {
        setPostPomoReadingPrompt({
          bookId: linkedBook.id,
          earnedMins,
          alreadyLoggedToTimeAudit: true,
        });
      }
    },
  });
  handleTogglePomoRunRef.current = handleTogglePomoRun;

  const focusedStrikeIdRef = useRef<string | null>(focusedStrikeId);
  focusedStrikeIdRef.current = focusedStrikeId;

  const focusedBookId = useMemo(
    () => findLinkedBookForStrike(focusedStrike, db.books)?.id || null,
    [focusedStrike, db.books]
  );

  // Stable shared callbacks so memoized heavy views (RitualsView, LawsView, TimeAuditView, UnifiedTasksView, AIScheduleView...)
  // skip re-rendering completely on 1-second Pomodoro ticks!
  const playWoodenFishCb = useCallback((v?: number) => soundEngine.playWoodenFish(v), []);
  const playWoodblockStampCb = useCallback(() => soundEngine.playWoodblockStampSound(), []);
  const playTempleBellCb = useCallback((v?: number) => soundEngine.playTempleBell(v), []);
  const goToRitualsTabCb = useCallback(() => setOuterTab('RITUALS'), []);
  const goToAIScheduleTabCb = useCallback(() => setOuterTab('AI_SCHEDULE'), []);
  const openSleepModalCb = useCallback(() => {
    soundEngine.playWoodenFish(0.6);
    setSleepModalOpen(true);
  }, []);
  const openPomoReminderCb = useCallback(() => {
    soundEngine.playWoodenFish(0.6);
    setPomoReminderModalOpen(true);
  }, []);
  const selectGoalMinimizeFocusCb = useCallback((goalId: string) => {
    soundEngine.playWoodenFish(0.6);
    if (focusedStrikeIdRef.current) setIsFocusMinimized(true);
    if (goalId === SIDE_QUEST_GOAL_ID) {
      setSelectedGoalId(null);
      setOuterTab('SIDE_QUESTS');
      return;
    }
    const exists = dbRef.current.peakGoals.some((g) => g.id === goalId);
    if (!exists) {
      setSelectedGoalId(null);
      setOuterTab('UNIFIED_TASKS');
      return;
    }
    setSelectedGoalId(goalId);
    setInnerTab('DAILY_STRIKES');
  }, [dbRef]);
  const navigateToSideQuestsCb = useCallback(() => {
    soundEngine.playWoodenFish(0.6);
    if (focusedStrikeIdRef.current) setIsFocusMinimized(true);
    setSelectedGoalId(null);
    setOuterTab('SIDE_QUESTS');
  }, []);
  const openProofModalCb = useCallback(
    (strike: DailyStrikeTodoEntity, markCompleteAfterProof: boolean) => {
      setProofModalTarget({
        strikeId: strike.id,
        title: strike.title,
        markCompleteAfterProof,
      });
    },
    []
  );
  const deleteSideQuestCb = useCallback(
    (strikeId: string) =>
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.filter((s) => s.id !== strikeId),
      })),
    [persistDb]
  );
  const requestDeleteRitualGroupCb = useCallback(
    (group: { id: string; title: string; items: unknown[] }) =>
      setConfirmDeleteTarget({
        kind: 'RITUAL_GROUP',
        id: group.id,
        title: group.title,
        itemCount: group.items.length,
      }),
    []
  );
  const requestDeleteGoalCb = useCallback(
    (goal: PeakGoalEntity, strikeCount: number) =>
      setConfirmDeleteTarget({
        kind: 'GOAL',
        id: goal.id,
        title: goal.title,
        strikeCount,
      }),
    []
  );
  const launchRoutineRunnerCb = useCallback((steps: RoutineRunnerStep[]) => {
    soundEngine.playTempleBell(0.75);
    setRoutineRunnerSteps(steps);
  }, []);
  const enterFocusStrikeOptStartCb = useCallback(
    (strike: DailyStrikeTodoEntity, autoStart?: boolean) => {
      setPomoReminderModalOpen(false);
      setIsFocusMinimized(false);
      enterFocusModeForStrike(strike, Boolean(autoStart));
    },
    [enterFocusModeForStrike]
  );
  const enterFocusStrikePausedCb = useCallback(
    (strike: DailyStrikeTodoEntity) => {
      setPomoReminderModalOpen(false);
      setIsFocusMinimized(false);
      enterFocusModeForStrike(strike, false);
    },
    [enterFocusModeForStrike]
  );

  const isFocusFullScreen = Boolean(focusedStrike && !isFocusMinimized);

  const openFocusStrike = useCallback(
    (
      strike: DailyStrikeTodoEntity,
      autoStart: boolean = false,
      overrideDurationMins?: number
    ) => {
      setPomoReminderModalOpen(false);
      setIsFocusMinimized(false);
      enterFocusModeForStrike(strike, autoStart, overrideDurationMins);
    },
    [enterFocusModeForStrike]
  );

  const handleReturnToFocusChamber = useCallback(() => {
    soundEngine.playWoodenFish(0.6);
    setActiveSuperApp('MONK');
    try {
      localStorage.setItem('LEN_NUI_ACTIVE_SUPER_APP_V1', 'MONK');
    } catch {
      // ignore
    }
    setCommandPaletteOpen(false);
    setViolationModalOpen(false);
    setPomoReminderModalOpen(false);
    setSleepModalOpen(false);
    setGoalModalOpen(false);
    setIsFocusMinimized(false);
  }, []);

  const handleSwitchSuperApp = useCallback((nextApp: SuperAppId) => {
    soundEngine.playWoodenFish(0.55);
    setActiveSuperApp(nextApp);
    try {
      localStorage.setItem('LEN_NUI_ACTIVE_SUPER_APP_V1', nextApp);
    } catch {
      // ignore
    }
    if (nextApp !== 'MONK' && focusedStrikeIdRef.current) {
      setIsFocusMinimized(true);
    }
  }, []);

  // Global Super App hotkeys: Alt+1 (Monk), Alt+2 (Huáyǔ Hub), Alt+3 (Tiện Ích), Alt+4 (Ghi Chú & Tư Duy), Alt+5 (Két Mật Khẩu), Alt+6 (Thể Hình 11 Nhóm Cơ), Alt+7 (Luyện Não MindSharp), Alt+8 (Hộp Bắt Sóng SparkStream)
  useEffect(() => {
    const onAltSwitch = (e: KeyboardEvent) => {
      if (!e.altKey || e.ctrlKey || e.metaKey || isFocusFullScreen) return;
      if (e.key === '1') {
        e.preventDefault();
        handleSwitchSuperApp('MONK');
      } else if (e.key === '2') {
        e.preventDefault();
        handleSwitchSuperApp('CHINESE');
      } else if (e.key === '3') {
        e.preventDefault();
        handleSwitchSuperApp('TOOLS');
      } else if (e.key === '4') {
        e.preventDefault();
        handleSwitchSuperApp('NOTES');
      } else if (e.key === '5') {
        e.preventDefault();
        handleSwitchSuperApp('VAULT');
      } else if (e.key === '6') {
        e.preventDefault();
        handleSwitchSuperApp('FITNESS');
      } else if (e.key === '7') {
        e.preventDefault();
        handleSwitchSuperApp('BRAIN');
      } else if (e.key === '8') {
        e.preventDefault();
        handleSwitchSuperApp('CAPTURE');
        setCaptureFocusNonce((n) => n + 1);
      } else if (e.key === '9') {
        e.preventDefault();
        handleSwitchSuperApp('TRANSLATE');
        setTranslateFocusNonce((n) => n + 1);
      }
    };
    window.addEventListener('keydown', onAltSwitch);
    return () => window.removeEventListener('keydown', onAltSwitch);
  }, [isFocusFullScreen, handleSwitchSuperApp]);

  // =========================================================================
  // INSTANT HARD REFRESH (F5 / Ctrl+R) & LIVE NEW-BUILD DETECTOR
  // =========================================================================
  const initialBuildIdRef = useRef<string | null>(null);
  const [availableUpdateInfo, setAvailableUpdateInfo] = useState<AppBuildInfo | null>(null);
  const [isHardReloading, setIsHardReloading] = useState(false);

  const handleHardRefreshApp = useCallback(() => {
    setIsHardReloading(true);
    void desktopBridge.hardReloadApp();
  }, []);

  useEffect(() => {
    const onRefreshKey = (e: KeyboardEvent) => {
      const keyLower = e.key.toLowerCase();
      const isF5 = e.key === 'F5';
      const isCtrlR = (e.ctrlKey || e.metaKey) && !e.altKey && keyLower === 'r';
      if (isF5 || isCtrlR) {
        e.preventDefault();
        handleHardRefreshApp();
      }
    };
    window.addEventListener('keydown', onRefreshKey);
    return () => window.removeEventListener('keydown', onRefreshKey);
  }, [handleHardRefreshApp]);

  useEffect(() => {
    let cancelled = false;
    const checkBuildVersion = async () => {
      if (document.visibilityState === 'hidden') return;
      const info = await desktopBridge.getAppBuildInfo();
      if (cancelled || !info) return;
      if (initialBuildIdRef.current === null) {
        initialBuildIdRef.current = info.buildId;
      } else if (info.buildId !== initialBuildIdRef.current) {
        setAvailableUpdateInfo(info);
      }
    };
    void checkBuildVersion();
    const interval = window.setInterval(() => void checkBuildVersion(), 8000);
    const onFocus = () => void checkBuildVersion();
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, []);

  const handleSavePasswordVaultEnvelope = useCallback(
    (nextEnvelope: EncryptedPasswordVaultEnvelope | null) => {
      persistDb((prev) => ({
        ...prev,
        passwordVault: nextEnvelope,
      }));
    },
    [persistDb]
  );

  /* =========================================================================
     STREAM & SCREEN-RECORDING PRIVACY SHIELD (PASSWORD VAULT)
     ========================================================================= */
  const isNativeStreamShield = desktopBridge.isNativeStreamShieldSupported();
  const [streamShieldMode, setStreamShieldMode] = useState<'AUTO' | 'ALWAYS' | 'OFF'>(() => {
    try {
      const saved = localStorage.getItem('LEN_NUI_STREAM_SHIELD_MODE_V2');
      if (saved === 'AUTO' || saved === 'ALWAYS' || saved === 'OFF') return saved;
    } catch {
      // ignore
    }
    // On Electron Native, ALWAYS 24/7 OS protection is invisible to user's own eyes yet blocks 100% of OBS/Discord/Meet/Zoom!
    return desktopBridge.isNativeStreamShieldSupported() ? 'ALWAYS' : 'AUTO';
  });
  const [detectedStreamApps, setDetectedStreamApps] = useState<
    Array<{ processName: string; title: string; reason: string }>
  >([]);
  const [streamDaemonOutdated, setStreamDaemonOutdated] = useState(false);
  const [streamBrowserBypassed, setStreamBrowserBypassed] = useState(false);
  const isSensitiveSuperApp = activeSuperApp === 'VAULT';

  // Reset browser fallback bypass whenever leaving Vault
  useEffect(() => {
    if (!isSensitiveSuperApp && streamBrowserBypassed) {
      setStreamBrowserBypassed(false);
    }
  }, [isSensitiveSuperApp, streamBrowserBypassed]);

  // Poll active livestream / screen-recording / meeting apps (OBS, Discord, Meet, Zoom, Teams...)
  useEffect(() => {
    if (streamShieldMode === 'OFF') {
      setDetectedStreamApps([]);
      setStreamDaemonOutdated(false);
      return;
    }
    let cancelled = false;
    const probe = async (force: boolean = false) => {
      const res = await desktopBridge.getStreamShieldStatus(force);
      if (!cancelled) {
        if (res.ok) {
          setStreamDaemonOutdated(false);
          setDetectedStreamApps(res.detectedApps || []);
        } else {
          setStreamDaemonOutdated(true);
        }
      }
    };
    void probe(true);
    const id = window.setInterval(() => void probe(false), 4500);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [streamShieldMode, activeSuperApp]);

  const shouldEnforceStreamShield =
    isSensitiveSuperApp &&
    (streamShieldMode === 'ALWAYS' ||
      (streamShieldMode === 'AUTO' && detectedStreamApps.length > 0));

  // Apply native Windows OS WDA_EXCLUDEFROMCAPTURE (Black on OBS/Discord/Meet/Zoom, clear to user eyes!)
  useEffect(() => {
    if (!isNativeStreamShield) return;
    void desktopBridge.setStreamContentProtection(shouldEnforceStreamShield);
    return () => {
      void desktopBridge.setStreamContentProtection(false);
    };
  }, [isNativeStreamShield, shouldEnforceStreamShield]);

  const cycleStreamShieldMode = useCallback(() => {
    soundEngine.playWoodenFish(0.5);
    setStreamShieldMode((prev) => {
      const next: 'AUTO' | 'ALWAYS' | 'OFF' =
        prev === 'ALWAYS' ? 'AUTO' : prev === 'AUTO' ? 'OFF' : 'ALWAYS';
      try {
        localStorage.setItem('LEN_NUI_STREAM_SHIELD_MODE_V2', next);
      } catch {
        // ignore
      }
      const desc =
        next === 'ALWAYS'
          ? 'Luôn bật chống quay màn hình 24/7 mỗi khi mở Két Mật Khẩu — Discord/OBS/Meet thấy đen thui, mắt bạn vẫn thấy rõ (chụp ảnh chủ động bằng nút Chụp ảnh hoặc Ctrl+Shift+S).'
          : next === 'AUTO'
          ? 'Tự động phát hiện OBS / Discord / Google Meet / Zoom → che đen Két Mật Khẩu trên stream (khi không mở app stream vẫn dùng Win+Shift+S bình thường).'
          : 'Đã tạm tắt lá chắn chống quay màn hình.';
      showSternMessage(
        `🛡️ STREAM SHIELD: ${next === 'ALWAYS' ? 'LUÔN BẬT 24/7' : next === 'AUTO' ? 'TỰ ĐỘNG' : 'TẮT'}`,
        desc,
        next === 'OFF' ? 'danger' : 'seal'
      );
      return next;
    });
  }, [showSternMessage]);

  const handleSafeAppScreenshot = useCallback(async () => {
    soundEngine.playWoodenFish(0.6);
    if (!isNativeStreamShield) {
      showSternMessage(
        '📸 CHỤP ẢNH MÀN HÌNH',
        'Khi không phát hiện app Live Stream, bạn bấm trực tiếp Win + Shift + S như bình thường. Nếu muốn vừa live stream đen thui vừa chụp ảnh 1 chạm, hãy mở app bằng Chay-App-Len-Nui.bat (cửa sổ Electron Native).',
        'info'
      );
      return;
    }
    const res = await desktopBridge.captureSafeScreenshot({ saveToDisk: true });
    if (res.ok) {
      showSternMessage(
        '📸 ĐÃ CHỤP ẢNH MÀN HÌNH AN TOÀN!',
        `Đã copy ảnh rõ nét thẳng vào Clipboard (Ctrl+V để dán ngay)${
          res.filePath ? ` & lưu tại ${res.filePath}` : ''
        }.${res.protectedDuringCapture ? ' (Live Stream vẫn đen thui 100% trong suốt lúc chụp!)' : ''}`,
        'seal'
      );
    } else {
      showSternMessage('⚠️ CHỤP ẢNH THẤT BẠI', res.error || 'Không thể chụp cửa sổ ứng dụng.', 'danger');
    }
  }, [isNativeStreamShield, showSternMessage]);

  // Shortcut Ctrl+Shift+S for intentional safe screenshot even while Stream Shield is active
  useEffect(() => {
    const onShotKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 's') {
        if (!isNativeStreamShield) return;
        e.preventDefault();
        void handleSafeAppScreenshot();
      }
    };
    window.addEventListener('keydown', onShotKey);
    return () => window.removeEventListener('keydown', onShotKey);
  }, [isNativeStreamShield, handleSafeAppScreenshot]);

  const notesTotalCount = useMemo(() => {
    const diaryCnt = Array.isArray(db.notesHub?.diaryEntries) ? db.notesHub!.diaryEntries.length : 0;
    const mindCnt = Array.isArray(db.notesHub?.mindsetNotes) ? db.notesHub!.mindsetNotes.length : 0;
    const hackCnt = Array.isArray(db.optimizationNotes) ? db.optimizationNotes.length : 0;
    return diaryCnt + mindCnt + hackCnt;
  }, [db.notesHub, db.optimizationNotes]);

  const huayuHubData = useMemo<HuayuHubData>(
    () =>
      db.huayuHub || {
        favorites: [],
        customResources: [],
        themeMode: 'dark',
      },
    [db.huayuHub]
  );

  const toolsHubData = useMemo<ToolsHubData>(
    () => normalizeToolsHubData(db.toolsHub),
    [db.toolsHub]
  );

  const toolsUsdVndPill = useMemo(
    () => formatCompactUsdVndPill(toolsHubData.currency.cachedRatesUsd),
    [toolsHubData.currency.cachedRatesUsd]
  );

  const fitnessHubData = useMemo<FitnessHubData>(
    () => normalizeFitnessHubData(db.fitnessHub),
    [db.fitnessHub]
  );

  const fitnessTabPill = useMemo(() => {
    if (fitnessHubData.activeWorkout) return '🔥 Đang tập';
    const stats = computeMusclePeriodStats(fitnessHubData, todayStr, 7);
    const covered = MUSCLE_GROUPS_11.filter((m) => stats[m.id].effectiveSets > 0).length;
    return `💪 ${covered}/11`;
  }, [fitnessHubData, todayStr]);

  const handleUpdateFitnessHub = useCallback(
    (updater: (prev: FitnessHubData) => FitnessHubData) => {
      persistDb((prev) => {
        const current = normalizeFitnessHubData(prev.fitnessHub);
        return {
          ...prev,
          fitnessHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handleStartFitnessPomodoro = useCallback(
    (title: string, mins: number, notes: string) => {
      const cleanTitle = title.trim() || '💪 Tập Thể Hình 11 Nhóm Cơ';
      const existing = dbRef.current.dailyStrikes.find(
        (s) => s.date === todayStr && s.title === cleanTitle && s.status !== 'COMPLETED'
      );
      if (existing) {
        soundEngine.playTempleBell(0.8);
        enterFocusModeForStrike(existing, true);
        setIsFocusMinimized(true);
        showSternMessage(
          '⏱️ ĐÃ BẬT POMODORO TẬP THỂ HÌNH!',
          `Đồng hồ đang chạy ở góc cho "${cleanTitle}" và tự đồng bộ vào Quỹ Thời Gian Lên Núi.`,
          'seal'
        );
        return;
      }

      const healthGoal = dbRef.current.peakGoals.find(
        (g) =>
          !g.isCompleted &&
          /thể chất|thể hình|gym|tập|sức khỏe|body|workout|fitness|chạy/i.test(
            `${g.title} ${g.category || ''}`
          )
      );
      const now = Date.now();
      const created: DailyStrikeTodoEntity = {
        id: `fit-strike-${now}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: healthGoal ? healthGoal.id : SIDE_QUEST_GOAL_ID,
        date: todayStr,
        title: cleanTitle,
        notes: notes || 'Khởi tạo từ Body Forge — Thể Hình 11 Nhóm Cơ',
        activityType: 'HEALTH_REST',
        status: 'IN_PROGRESS',
        requiredPomodoroMins: Math.max(10, Math.min(120, Math.round(mins || 40))),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      enterFocusModeForStrike(created, true);
      setIsFocusMinimized(true);
      showSternMessage(
        '⏱️ ĐÃ BẬT POMODORO TẬP THỂ HÌNH!',
        `Đồng hồ ${created.requiredPomodoroMins}p đang chạy cho "${cleanTitle}"${
          healthGoal ? ` (gắn vào núi "${healthGoal.title}")` : ''
        } — tự cộng vào Quỹ Thời Gian!`,
        'seal'
      );
    },
    [dbRef, todayStr, enterFocusModeForStrike, persistDb, showSternMessage]
  );

  const handleLogFitnessWorkoutToMonkAudit = useCallback(
    (title: string, startedAt: number, finishedAt: number, durationMins: number) => {
      const healthGoal = dbRef.current.peakGoals.find(
        (g) =>
          !g.isCompleted &&
          /thể chất|thể hình|gym|tập|sức khỏe|body|workout|fitness/i.test(
            `${g.title} ${g.category || ''}`
          )
      );
      const logItem: FocusSessionLogEntity = {
        id: `fit-audit-${finishedAt}-${Math.random().toString(36).slice(2, 5)}`,
        date: todayStr,
        startedAt,
        endedAt: finishedAt,
        durationMins: Math.max(1, durationMins),
        activityType: 'HEALTH_REST',
        goalId: healthGoal?.id,
        title,
        source: 'MANUAL_LOG',
      };
      persistDb((prev) => ({
        ...prev,
        focusSessionLogs: [logItem, ...(prev.focusSessionLogs || [])],
      }));
    },
    [dbRef, todayStr, persistDb]
  );

  // =========================================================================
  // MINI-APP #7: BRAIN GYM (LUYỆN NÃO KHOA HỌC — MINDSHARP)
  // =========================================================================
  const brainHubData = useMemo<BrainHubData>(
    () => normalizeBrainHubData(db.brainHub),
    [db.brainHub]
  );

  const brainTabPill = useMemo(() => {
    const st = computeBrainProfileStats(brainHubData, todayStr);
    if (st.dailyCircuitDoneToday) return `⚡ ${st.brainIndex}`;
    if (st.streakDays > 0) return `🔥 ${st.streakDays}d`;
    return `🧠 ${st.brainIndex}`;
  }, [brainHubData, todayStr]);

  const handleUpdateBrainHub = useCallback(
    (updater: (prev: BrainHubData) => BrainHubData) => {
      persistDb((prev) => {
        const current = normalizeBrainHubData(prev.brainHub);
        return {
          ...prev,
          brainHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handleStartBrainPomodoro = useCallback(
    (title: string, mins: number, notes: string) => {
      const cleanTitle = title.trim() || '🧠 Luyện Não Khoa Học — MindSharp';
      const existing = dbRef.current.dailyStrikes.find(
        (s) => s.date === todayStr && s.title === cleanTitle && s.status !== 'COMPLETED'
      );
      if (existing) {
        soundEngine.playTempleBell(0.8);
        enterFocusModeForStrike(existing, true);
        setIsFocusMinimized(true);
        return;
      }

      const brainGoal = dbRef.current.peakGoals.find(
        (g) =>
          !g.isCompleted &&
          /luyện não|trí nhớ|tính toán|não bộ|tư duy|logic|brain|iq/i.test(
            `${g.title} ${g.category || ''}`
          )
      );
      const now = Date.now();
      const created: DailyStrikeTodoEntity = {
        id: `brain-strike-${now}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: brainGoal ? brainGoal.id : SIDE_QUEST_GOAL_ID,
        date: todayStr,
        title: cleanTitle,
        notes: notes || 'Khởi tạo từ Mini-App Luyện Não — MindSharp',
        activityType: 'STUDY',
        status: 'IN_PROGRESS',
        requiredPomodoroMins: Math.max(5, Math.min(90, Math.round(mins || 15))),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      enterFocusModeForStrike(created, true);
      setIsFocusMinimized(true);
    },
    [dbRef, todayStr, enterFocusModeForStrike, persistDb]
  );

  const handleLogBrainSessionToMonkAudit = useCallback(
    (title: string, startedAt: number, finishedAt: number, durationMins: number) => {
      const brainGoal = dbRef.current.peakGoals.find(
        (g) =>
          !g.isCompleted &&
          /luyện não|trí nhớ|tính toán|não bộ|tư duy|logic|brain|iq/i.test(
            `${g.title} ${g.category || ''}`
          )
      );
      const logItem: FocusSessionLogEntity = {
        id: `brain-audit-${finishedAt}-${Math.random().toString(36).slice(2, 5)}`,
        date: todayStr,
        startedAt,
        endedAt: finishedAt,
        durationMins: Math.max(1, durationMins),
        activityType: 'STUDY',
        goalId: brainGoal?.id,
        title,
        source: 'MANUAL_LOG',
      };
      persistDb((prev) => ({
        ...prev,
        focusSessionLogs: [logItem, ...(prev.focusSessionLogs || [])],
      }));
    },
    [dbRef, todayStr, persistDb]
  );

  // =========================================================================
  // MINI-APP #8: SPARKSTREAM (HỘP BẮT SÓNG & GHI NHỚ THÔNG MINH THAY ZALO)
  // =========================================================================
  const captureHubData = useMemo<CaptureHubData>(
    () => normalizeCaptureHubData(db.captureHub),
    [db.captureHub]
  );

  const captureTabPill = useMemo(() => {
    const st = computeCaptureStats(captureHubData, todayStr);
    if (st.inboxCount > 0) return `📥 ${st.inboxCount} mới`;
    if (st.totalItems > 0) return `⚡ ${st.totalItems}`;
    return '⚡ Mới';
  }, [captureHubData, todayStr]);

  const handleUpdateCaptureHub = useCallback(
    (updater: (prev: CaptureHubData) => CaptureHubData) => {
      persistDb((prev) => {
        const current = normalizeCaptureHubData(prev.captureHub);
        return {
          ...prev,
          captureHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handlePromoteSparkToMindVault = useCallback(
    (item: SparkCaptureItem) => {
      const converted = convertSparkToMindsetNote(item);
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => {
        const currentNotes = normalizeNotesHubData(prev.notesHub);
        const currentCapture = normalizeCaptureHubData(prev.captureHub);
        return {
          ...prev,
          notesHub: {
            ...currentNotes,
            mindsetNotes: [converted, ...currentNotes.mindsetNotes],
          },
          captureHub: {
            ...currentCapture,
            items: currentCapture.items.map((it) =>
              it.id === item.id
                ? {
                    ...it,
                    status: it.status === 'INBOX' ? 'REVIEWED' : it.status,
                    promotedToMindsetId: converted.id,
                    updatedAt: Date.now(),
                  }
                : it
            ),
          },
        };
      });
      showSternMessage(
        '🚀 ĐÃ THĂNG HẠNG SANG KHO TƯ DUY MINDVAULT!',
        `Đã lưu "${converted.title}" vào Mini-App Ghi Chú & Tư Duy (Alt+4) kèm toàn bộ ảnh, link nguồn và ghi chú nối tiếp!`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  // =========================================================================
  // MINI-APP #9: GOOGLE DỊCH NHANH 5 NGÔN NGỮ (TRANSLATE — ALT+9)
  // =========================================================================
  const translateHubData = useMemo<TranslateHubData>(
    () => normalizeTranslateHubData(db.translateHub),
    [db.translateHub]
  );

  const translateTabPill = useMemo(() => {
    const srcFlag =
      translateHubData.sourceLang === 'auto'
        ? '✨'
        : TRANSLATE_LANG_META[translateHubData.sourceLang].flag;
    const tgtFlag = TRANSLATE_LANG_META[translateHubData.targetLang].flag;
    return `${srcFlag}→${tgtFlag}`;
  }, [translateHubData.sourceLang, translateHubData.targetLang]);

  const handleUpdateTranslateHub = useCallback(
    (updater: (prev: TranslateHubData) => TranslateHubData) => {
      persistDb((prev) => {
        const current = normalizeTranslateHubData(prev.translateHub);
        return {
          ...prev,
          translateHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handleSendTranslationToSparkCapture = useCallback(
    (payload: {
      sourceText: string;
      translatedText: string;
      sourceLangLabel: string;
      targetLangLabel: string;
      sourceTranslit?: string;
      targetTranslit?: string;
      langTag: string;
    }) => {
      const now = Date.now();
      const translitLine = payload.sourceTranslit || payload.targetTranslit;
      const bodyLines = [
        `${payload.sourceText}`,
        ...(translitLine ? [`(${translitLine})`] : []),
        `→ ${payload.translatedText}`,
      ];
      const newSpark: SparkCaptureItem = {
        id: `spark-tr-${now}-${Math.random().toString(36).slice(2, 6)}`,
        date: todayStr,
        kind: 'QUOTE',
        status: 'INBOX',
        content: bodyLines.join('\n'),
        takeaway: `Dịch nhanh (${payload.sourceLangLabel} → ${payload.targetLangLabel})`,
        link: null,
        imageUris: [],
        tags: Array.from(new Set(['DịchNhanh', payload.langTag])),
        followUps: [],
        isPinned: false,
        isFavorite: false,
        reviewCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => {
        const currentCapture = normalizeCaptureHubData(prev.captureHub);
        return {
          ...prev,
          captureHub: {
            ...currentCapture,
            items: [newSpark, ...currentCapture.items],
          },
        };
      });
      showSternMessage(
        '⚡ ĐÃ LƯU VÀO HỘP BẮT SÓNG!',
        `Đã gửi bản dịch (${payload.sourceLangLabel} → ${payload.targetLangLabel}) sang Mini-App #8 Hộp Bắt Sóng (Alt+8) để ôn lại sau.`,
        'seal'
      );
    },
    [todayStr, persistDb, showSternMessage]
  );

  const handleUpdateHuayuHub = useCallback(
    (updater: (prev: HuayuHubData) => HuayuHubData) => {
      persistDb((prev) => {
        const current: HuayuHubData = prev.huayuHub || {
          favorites: [],
          customResources: [],
          themeMode: 'dark',
        };
        return {
          ...prev,
          huayuHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handleUpdateToolsHub = useCallback(
    (updater: (prev: ToolsHubData) => ToolsHubData) => {
      persistDb((prev) => {
        const current = normalizeToolsHubData(prev.toolsHub);
        return {
          ...prev,
          toolsHub: updater(current),
        };
      });
    },
    [persistDb]
  );

  const handleStartChineseResourcePomodoro = useCallback(
    (resource: HuayuResourceItem) => {
      const cleanTitle = `🏮 Học Tiếng Trung: ${resource.title}`;
      const existing = dbRef.current.dailyStrikes.find(
        (s) => s.date === todayStr && s.title === cleanTitle && s.status !== 'COMPLETED'
      );
      if (existing) {
        soundEngine.playTempleBell(0.8);
        enterFocusModeForStrike(existing, true);
        setIsFocusMinimized(true);
        showSternMessage(
          '⏱️ ĐÃ BẬT POMODORO HỌC TIẾNG TRUNG!',
          `Đồng hồ đang chạy ở góc cho "${resource.title}" và tự đồng bộ vào Quỹ Thời Gian của Lên Núi.`,
          'seal'
        );
        return;
      }

      const chineseGoal = dbRef.current.peakGoals.find(
        (g) => !g.isCompleted && /trung|hsk|hán|chinese|hoa ngữ|tocfl/i.test(`${g.title} ${g.category || ''}`)
      );
      const now = Date.now();
      const created: DailyStrikeTodoEntity = {
        id: `zh-strike-${now}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: chineseGoal ? chineseGoal.id : SIDE_QUEST_GOAL_ID,
        date: todayStr,
        title: cleanTitle,
        notes: `Tài nguyên từ Huáyǔ Hub: ${resource.url}${resource.tips ? `\nMẹo học: ${resource.tips}` : ''}`,
        activityType: 'STUDY',
        status: 'IN_PROGRESS',
        requiredPomodoroMins: 25,
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      enterFocusModeForStrike(created, true);
      setIsFocusMinimized(true);
      showSternMessage(
        '⏱️ ĐÃ BẬT POMODORO HỌC TIẾNG TRUNG!',
        `Đồng hồ 25p đang chạy ở góc cho "${resource.title}"${
          chineseGoal ? ` (gắn vào núi "${chineseGoal.title}")` : ''
        } — tự động cộng vào Quỹ Thời Gian!`,
        'seal'
      );
    },
    [dbRef, todayStr, enterFocusModeForStrike, persistDb, showSternMessage]
  );

  const handleChangePinnedCorner = useCallback((next: PinnedCornerPosition) => {
    setPinnedCorner(next);
    try {
      localStorage.setItem('LEN_NUI_PINNED_POMO_CORNER_V1', next);
    } catch {
      // ignore
    }
    pipControllerRef.current?.moveToCorner(next.endsWith('left') ? 'left' : 'right');
  }, []);

  const handleExitFocusAndCleanup = useCallback(() => {
    setIsFocusMinimized(false);
    pipControllerRef.current?.close();
    if (desktopWidgetMode === 'NATIVE_WINDOWS') {
      void desktopBridge.syncDesktopPomoWidget({ visible: false });
    }
    setDesktopWidgetMode('NONE');
    handleExitFocusMode();
  }, [handleExitFocusMode, desktopWidgetMode]);

  const buildPipSnapshot = useCallback(() => {
    const fmtClock = (secs: number) => {
      const s = Math.max(0, Math.floor(secs));
      const h = Math.floor(s / 3600);
      const m = Math.floor((s % 3600) / 60);
      const r = s % 60;
      return h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
        : `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    };

    if (!focusedStrike && breakSecondsLeft !== null) {
      const breakPct = Math.min(
        100,
        Math.round(((breakTotalSeconds - breakSecondsLeft) / Math.max(1, breakTotalSeconds)) * 100)
      );
      return {
        strikeTitle: 'Nghỉ ngắn phục hồi',
        mode: 'POMODORO' as const,
        running: true,
        isOvertime: false,
        isBreak: true,
        isSideQuest: false,
        clockText: fmtClock(breakSecondsLeft),
        subText: 'Thả lỏng mắt & uống nước',
        progressPct: breakPct,
        side: (pinnedCorner.endsWith('left') ? 'left' : 'right') as FloatingCornerSide,
      };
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
        ? fmtClock(flowElapsedSeconds)
        : isOvertime
        ? `+${fmtClock(overtimeSeconds)}`
        : fmtClock(pomoSecondsLeft);
    const progressPct =
      timerMode === 'FLOWTIME'
        ? Math.min(100, Math.round((flowElapsedSeconds / (45 * 60)) * 100))
        : isOvertime
        ? 100
        : Math.min(
            100,
            Math.round(((pomoTotalSeconds - pomoSecondsLeft) / Math.max(1, pomoTotalSeconds)) * 100)
          );
    const subText = isOvertime
      ? `Tổng ${formatDurationHM(elapsedActualMins)} (vượt giờ)`
      : timerMode === 'FLOWTIME'
      ? `Đã chạy ${formatDurationHM(elapsedActualMins)}`
      : `${elapsedActualMins}/${pomoSelectedMins} phút`;
    return {
      strikeTitle: focusedStrike.title.split('\n')[0],
      mode: timerMode,
      running: pomoRunning,
      isOvertime,
      isBreak: false,
      isSideQuest: isStrikeSideQuest(focusedStrike),
      clockText,
      subText,
      progressPct,
      side: (pinnedCorner.endsWith('left') ? 'left' : 'right') as FloatingCornerSide,
    };
  }, [
    focusedStrike,
    breakSecondsLeft,
    breakTotalSeconds,
    timerMode,
    overtimeSeconds,
    flowElapsedSeconds,
    pomoTotalSeconds,
    pomoSecondsLeft,
    pomoSelectedMins,
    pomoRunning,
    pinnedCorner,
  ]);

  const buildNativeWidgetPayload = useCallback(
    (visible: boolean): DesktopPomoWidgetStatePayload | null => {
      if (!visible) return { visible: false, updatedAtMs: Date.now() };
      if (!focusedStrike && breakSecondsLeft !== null) {
        return {
          visible: true,
          updatedAtMs: Date.now(),
          mode: 'POMODORO',
          running: true,
          isOvertime: false,
          isBreak: true,
          isSideQuest: false,
          strikeTitle: 'Nghỉ ngắn phục hồi',
          pomoSecondsLeft: breakSecondsLeft,
          pomoTotalSeconds: Math.max(1, breakTotalSeconds),
          overtimeSeconds: 0,
          flowElapsedSeconds: 0,
          pomoSelectedMins: Math.max(1, Math.round(breakTotalSeconds / 60)),
          allowFlowOvertime: false,
          corner: pinnedCorner,
        };
      }
      if (!focusedStrike) return null;
      return {
        visible: true,
        updatedAtMs: Date.now(),
        mode: timerMode,
        running: pomoRunning,
        isOvertime: timerMode === 'POMODORO' && overtimeSeconds > 0,
        isBreak: false,
        isSideQuest: isStrikeSideQuest(focusedStrike),
        strikeTitle: focusedStrike.title.split('\n')[0],
        pomoSecondsLeft,
        pomoTotalSeconds,
        overtimeSeconds,
        flowElapsedSeconds,
        pomoSelectedMins,
        allowFlowOvertime,
        corner: pinnedCorner,
      };
    },
    [
      focusedStrike,
      breakSecondsLeft,
      breakTotalSeconds,
      timerMode,
      pomoRunning,
      overtimeSeconds,
      pomoSecondsLeft,
      pomoTotalSeconds,
      flowElapsedSeconds,
      pomoSelectedMins,
      allowFlowOvertime,
      pinnedCorner,
    ]
  );

  const handleTogglePip = useCallback(async () => {
    const ctrl = pipControllerRef.current;
    if (desktopWidgetMode !== 'NONE') {
      ctrl?.close();
      void desktopBridge.syncDesktopPomoWidget({ visible: false });
      setDesktopWidgetMode('NONE');
      return;
    }

    const nativePayload = buildNativeWidgetPayload(true);
    const snap = buildPipSnapshot();
    if (!nativePayload || !snap) return;

    // 1. Primary: Native Windows Always-on-Top Borderless Zen Floating Widget (via tray-helper.ps1)
    const nativeRes = await desktopBridge.syncDesktopPomoWidget(nativePayload);
    if (nativeRes.ok && nativeRes.nativeTrayActive) {
      ctrl?.close();
      lastNativeWidgetSyncAtRef.current = Date.now();
      lastNativeWidgetKeyRef.current = `${focusedStrike?.id || 'break'}|${pomoRunning}|${timerMode}|${pomoTotalSeconds}|${pomoSelectedMins}|${allowFlowOvertime}|${pinnedCorner}|${breakSecondsLeft !== null}`;
      setDesktopWidgetMode('NATIVE_WINDOWS');
      soundEngine.playWoodenFish(0.65);
      showSternMessage(
        '🪟 ĐÃ BẬT ĐỒNG HỒ NỔI NGOÀI DESKTOP (WINDOWS)',
        'Thẻ đồng hồ đang nổi đè lên mọi app Windows (Chrome, VS Code, PDF...). Kéo thả tự do, đổi 4 góc hoặc nhấp đúp để thu thành viên thuốc!',
        'seal'
      );
      return;
    }

    // 2. Fallback: Fixed Web Document PiP / Popup Window (when browser-only or daemon not restarted yet)
    if (!ctrl) return;
    const preferredSide: FloatingCornerSide = pinnedCorner.endsWith('left') ? 'left' : 'right';
    const ok = await ctrl.open(
      snap,
      {
        onToggleRun: handleTogglePomoRun,
        onExtend5: () => handleExtendPomoMinutes(5),
        onFinishSession: handleFinishActualPomoSession,
        onFocusApp: handleReturnToFocusChamber,
        onSwitchCornerSide: (side) => {
          const v = pinnedCorner.startsWith('top') ? 'top' : 'bottom';
          handleChangePinnedCorner(`${v}-${side}` as PinnedCornerPosition);
        },
        onClosed: () => setDesktopWidgetMode('NONE'),
      },
      preferredSide
    );
    if (ok) {
      setDesktopWidgetMode('WEB_PIP');
      if (daemonStatus?.ok) {
        showSternMessage(
          '🪟 ĐÃ MỞ ĐỒNG HỒ NỔI CHẾ ĐỘ TRÌNH DUYỆT',
          'Khởi động lại app 1 lần từ System Tray để nâng cấp sang Đồng Hồ Nổi Native Windows không viền, kéo thả tự do & đè lên mọi cửa sổ!',
          'info'
        );
      }
    }
  }, [
    desktopWidgetMode,
    buildNativeWidgetPayload,
    buildPipSnapshot,
    focusedStrike?.id,
    pomoRunning,
    timerMode,
    pomoTotalSeconds,
    pomoSelectedMins,
    allowFlowOvertime,
    pinnedCorner,
    breakSecondsLeft,
    handleTogglePomoRun,
    handleExtendPomoMinutes,
    handleFinishActualPomoSession,
    handleChangePinnedCorner,
    daemonStatus?.ok,
    showSternMessage,
  ]);

  // Wire instant SSE actions from Native Windows Desktop Floating Widget
  handleWidgetActionRef.current = (evt) => {
    const act = evt.action;
    if (act === 'TOGGLE_RUN') {
      handleTogglePomoRun();
    } else if (act === 'EXTEND_5') {
      handleExtendPomoMinutes(5);
    } else if (act === 'EXTEND_10') {
      handleExtendPomoMinutes(10);
    } else if (act === 'FINISH_SESSION') {
      handleFinishActualPomoSession();
    } else if (act === 'FOCUS_APP') {
      handleReturnToFocusChamber();
    } else if (act === 'SET_CORNER' && evt.corner) {
      handleChangePinnedCorner(evt.corner);
    } else if (act === 'CLOSE_WIDGET') {
      pipControllerRef.current?.close();
      setDesktopWidgetMode('NONE');
    } else if (act === 'TOGGLE_WIDGET') {
      void handleTogglePip();
    }
  };

  useEffect(() => {
    const hasActiveClock = Boolean(focusedStrike || breakSecondsLeft !== null);
    if (!hasActiveClock && desktopWidgetMode !== 'NONE') {
      pipControllerRef.current?.close();
      if (desktopWidgetMode === 'NATIVE_WINDOWS') {
        void desktopBridge.syncDesktopPomoWidget({ visible: false });
      }
      setDesktopWidgetMode('NONE');
      return;
    }

    if (desktopWidgetMode === 'NATIVE_WINDOWS') {
      const payload = buildNativeWidgetPayload(true);
      if (!payload) return;
      const syncKey = `${focusedStrike?.id || 'break'}|${pomoRunning}|${timerMode}|${pomoTotalSeconds}|${pomoSelectedMins}|${allowFlowOvertime}|${pinnedCorner}|${breakSecondsLeft !== null}|${
        pomoRunning ? '' : `${pomoSecondsLeft}:${overtimeSeconds}:${flowElapsedSeconds}`
      }`;
      const now = Date.now();
      if (
        syncKey !== lastNativeWidgetKeyRef.current ||
        now - lastNativeWidgetSyncAtRef.current >= 8000
      ) {
        lastNativeWidgetKeyRef.current = syncKey;
        lastNativeWidgetSyncAtRef.current = now;
        void desktopBridge.syncDesktopPomoWidget(payload);
      }
      return;
    }

    const snap = buildPipSnapshot();
    if (desktopWidgetMode === 'WEB_PIP' && snap && pipControllerRef.current) {
      pipControllerRef.current.setCallbacks({
        onToggleRun: handleTogglePomoRun,
        onExtend5: () => handleExtendPomoMinutes(5),
        onFinishSession: handleFinishActualPomoSession,
        onFocusApp: handleReturnToFocusChamber,
        onSwitchCornerSide: (side) => {
          const v = pinnedCorner.startsWith('top') ? 'top' : 'bottom';
          handleChangePinnedCorner(`${v}-${side}` as PinnedCornerPosition);
        },
        onClosed: () => setDesktopWidgetMode('NONE'),
      });
      pipControllerRef.current.update(snap);
    }
  }, [
    focusedStrike,
    breakSecondsLeft,
    desktopWidgetMode,
    buildNativeWidgetPayload,
    buildPipSnapshot,
    pomoRunning,
    timerMode,
    pomoTotalSeconds,
    pomoSecondsLeft,
    overtimeSeconds,
    flowElapsedSeconds,
    pomoSelectedMins,
    allowFlowOvertime,
    handleTogglePomoRun,
    handleExtendPomoMinutes,
    handleFinishActualPomoSession,
    pinnedCorner,
    handleChangePinnedCorner,
  ]);

  useEffect(() => {
    const onUnload = () => {
      pipControllerRef.current?.close();
      try {
        if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
          navigator.sendBeacon(
            '/api/daemon/pomo-widget-state',
            new Blob([JSON.stringify({ visible: false })], { type: 'application/json' })
          );
        }
      } catch {
        // ignore
      }
    };
    window.addEventListener('beforeunload', onUnload);
    return () => {
      window.removeEventListener('beforeunload', onUnload);
      pipControllerRef.current?.close();
    };
  }, []);

  // 30s Visibility-Aware Clock Ticker (prevents idle full-app re-renders while Pomodoro uses its own dedicated loop)
  useEffect(() => {
    const id = window.setInterval(() => {
      if (!document.hidden) {
        setNowTick(Date.now());
      }
    }, 30000);
    const onVisChange = () => {
      if (!document.hidden) {
        setNowTick(Date.now());
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, []);

  // Drag & Drop handlers for Ritual Items
  const handleDragStartRitualItem = useCallback(
    (groupId: string, itemId: string, itemIndex: number, e: React.DragEvent) => {
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', itemId);
      setDraggingRitualItem({ groupId, itemId, itemIndex });
    },
    []
  );

  const handleDragOverRitualItem = useCallback(
    (groupId: string, itemIndex: number, e: React.DragEvent) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
      setDragOverTargetIndex((prev) => {
        if (prev?.groupId === groupId && prev?.itemIndex === itemIndex) return prev;
        return { groupId, itemIndex };
      });
    },
    []
  );

  const handleDropRitualItem = useCallback(
    (groupId: string, targetIndex: number, e: React.DragEvent) => {
      e.preventDefault();
      if (!draggingRitualItem || draggingRitualItem.groupId !== groupId) {
        setDraggingRitualItem(null);
        setDragOverTargetIndex(null);
        return;
      }
      const fromIndex = draggingRitualItem.itemIndex;
      if (fromIndex === targetIndex) {
        setDraggingRitualItem(null);
        setDragOverTargetIndex(null);
        return;
      }
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).map((g) => {
          if (g.id !== groupId) return g;
          const nextItems = [...g.items];
          const [movedItem] = nextItems.splice(fromIndex, 1);
          nextItems.splice(targetIndex, 0, movedItem);
          return { ...g, items: nextItems };
        }),
      }));
      soundEngine.playWoodenFish(0.7);
      setDraggingRitualItem(null);
      setDragOverTargetIndex(null);
    },
    [draggingRitualItem, persistDb]
  );

  const handleDragEndRitualItem = useCallback(() => {
    setDraggingRitualItem(null);
    setDragOverTargetIndex(null);
  }, []);

  const handleMoveRitualItem = useCallback(
    (groupId: string, fromIndex: number, direction: 'UP' | 'DOWN') => {
      const targetIndex = direction === 'UP' ? fromIndex - 1 : fromIndex + 1;
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).map((g) => {
          if (g.id !== groupId) return g;
          if (targetIndex < 0 || targetIndex >= g.items.length) return g;
          const nextItems = [...g.items];
          const temp = nextItems[fromIndex];
          nextItems[fromIndex] = nextItems[targetIndex];
          nextItems[targetIndex] = temp;
          return { ...g, items: nextItems };
        }),
      }));
      soundEngine.playWoodenFish(0.6);
    },
    [persistDb]
  );

  // Evaluate day turnover automatically while UI is open
  useEffect(() => {
    if (!dbLoaded) return;
    const res = evaluatePendingDays(dbRef.current, todayStr);
    if (!res.changed) return;
    setDb(res.db);
    desktopBridge.saveDatabase(res.db);
    announceLawVerdict(res);
  }, [todayStr, dbLoaded, announceLawVerdict]);

  const lawsActive = Boolean(db.session.lawsAcceptedAt);
  const todayLawPreview = useMemo(
    () => findDayViolations(db, todayStr, lawConfig),
    [db, todayStr, lawConfig]
  );

  const timeLeftToday = useMemo(() => {
    const isNight = activeShiftMode === 'NIGHT';
    let endMs: number;
    let deadlineTitle: string;

    if (!isNight) {
      const target = new Date(nowTick);
      target.setHours(23, 59, 59, 999);
      endMs = target.getTime();
      deadlineTitle = '23:59 đêm nay';
    } else {
      const now = new Date(nowTick);
      const { hour: nh, minute: nm } = parseShiftStartHM(nightShiftStartTime, 19);
      const nowMins = now.getHours() * 60 + now.getMinutes();
      const cutoffMins = nh * 60 + nm;
      if (nowMins < cutoffMins) {
        const target = new Date(nowTick);
        target.setHours(nh, nm, 0, 0);
        endMs = target.getTime();
        deadlineTitle = `${nightShiftStartTime} tối nay`;
      } else {
        const target = new Date(nowTick + 86400000);
        target.setHours(nh, nm, 0, 0);
        endMs = target.getTime();
        deadlineTitle = `${nightShiftStartTime} tối mai`;
      }
    }

    const diff = Math.max(0, endMs - nowTick);
    const h = Math.floor(diff / 3600000);
    const m = Math.floor((diff % 3600000) / 60000);

    return {
      h,
      m,
      endMs,
      isNight,
      label: `${h} giờ ${String(m).padStart(2, '0')} phút`,
      deadlineTitle,
    };
  }, [nowTick, activeShiftMode, nightShiftStartTime]);

  const todayTaskMods = useMemo(() => {
    const logs = db.taskModificationLogs || [];
    return logs.filter((l) => l.date === todayStr);
  }, [db.taskModificationLogs, todayStr]);
  const remainingTaskMods = Math.max(0, maxDailyTaskMods - todayTaskMods.length);

  const handleUpdateShiftConfig = useCallback(
    (updates: {
      mode?: WorkShiftMode;
      dayShiftStartTime?: string;
      nightShiftStartTime?: string;
      silent?: boolean;
    }) => {
      const currentCfg = getLawConfig(dbRef.current);
      const nextMode = updates.mode ?? currentCfg.workShiftMode ?? 'DAY';
      const nextDayStart = updates.dayShiftStartTime ?? getEffectiveDayStartTime(currentCfg);
      const nextNightStart = updates.nightShiftStartTime ?? getEffectiveNightStartTime(currentCfg);
      const parsedNight = parseShiftStartHM(nextNightStart, 19);

      if (!updates.silent) soundEngine.playTempleBell(0.85);
      persistDb((prev) => {
        const prevCfg = getLawConfig(prev);
        const nextPlan = prev.climbingSchedulePlan
          ? syncPlanPreWorkLock(prev.climbingSchedulePlan, {
              dayWorkStartTime: nextDayStart,
              nightWorkStartTime: nextNightStart,
            })
          : prev.climbingSchedulePlan;
        return {
          ...prev,
          climbingSchedulePlan: nextPlan,
          session: {
            ...prev.session,
            lawConfig: {
              ...prevCfg,
              workShiftMode: nextMode,
              dayShiftStartTime: nextDayStart,
              nightShiftStartTime: nextNightStart,
              nightShiftStartHour: parsedNight.hour,
            },
          },
        };
      });
      if (!updates.silent) {
        if (nextMode === 'NIGHT') {
          showSternMessage(
            `🌙 ĐÃ KÍCH HOẠT CA ĐÊM (VÀO CA ${nextNightStart})`,
            `Hạn chót Luật Núi được điều chỉnh về ${nextNightStart} hôm sau và khung khóa cứng 1 tiếng trước khi đi làm đã tự động cập nhật!`,
            'seal'
          );
        } else {
          showSternMessage(
            `☀️ ĐÃ KÍCH HOẠT CA NGÀY (VÀO CA ${nextDayStart})`,
            `Hạn chót Luật Núi là 23:59 đêm nay và khung khóa cứng 1 tiếng trước giờ vào ca (${nextDayStart}) đã tự động cập nhật!`,
            'seal'
          );
        }
      }
    },
    [persistDb, showSternMessage]
  );

  const handleSwitchWorkShift = useCallback(
    (newMode: WorkShiftMode) => handleUpdateShiftConfig({ mode: newMode }),
    [handleUpdateShiftConfig]
  );

  // Rest Day Registration & Cancellation (Thẻ Ngày Nghỉ Có Phép)
  const handleRegisterRestDay = useCallback(
    (dateStr: string, reason: string) => {
      const cfg = getLawConfig(dbRef.current);
      const maxCap = cfg.maxMonthlyRestDays ?? 2;
      const nowMs = Date.now();
      const dayEnd = getShiftEndOfDayMs(
        dateStr,
        cfg.workShiftMode,
        getEffectiveNightStartTime(cfg)
      );
      if (dateStr < todayStr || nowMs >= dayEnd) {
        soundEngine.playViolationGong();
        showSternMessage(
          'KHÔNG THỂ ĐĂNG KÝ NGÀY ĐÃ QUA',
          'Thẻ Ngày Nghỉ Có Phép bắt buộc phải đăng ký trước giờ chốt sổ của ngày đó.',
          'danger'
        );
        return;
      }

      const existing = dbRef.current.session.restDays || [];
      if (existing.some((r) => r.date === dateStr)) return;
      const monthPrefix = dateStr.slice(0, 7);
      const usedCount = existing.filter((r) => r.date.startsWith(monthPrefix)).length;
      if (usedCount >= maxCap) {
        soundEngine.playViolationGong();
        showSternMessage(
          'HẾT HẠN NGẠCH NGÀY NGHỈ THÁNG NÀY',
          `Tháng ${monthPrefix} chỉ cho phép tối đa ${maxCap} Thẻ Ngày Nghỉ Có Phép.`,
          'danger'
        );
        return;
      }

      const record: RestDayRecord = {
        date: dateStr,
        reason,
        registeredAt: nowMs,
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          restDays: [record, ...(prev.session.restDays || [])],
        },
      }));
      showSternMessage(
        '🎋 ĐÃ CẤP THẺ NGÀY NGHỈ CÓ PHÉP',
        `Ngày ${dateStr} đã được ghi nhận nghỉ có phép (${reason}). Mọi điều luật trong ngày này được miễn xét và Streak vẫn được giữ nguyên.`,
        'seal'
      );
    },
    [todayStr, persistDb, showSternMessage]
  );

  const handleCancelRestDay = useCallback(
    (dateStr: string) => {
      const cfg = getLawConfig(dbRef.current);
      const dayEnd = getShiftEndOfDayMs(
        dateStr,
        cfg.workShiftMode,
        getEffectiveNightStartTime(cfg)
      );
      if (Date.now() >= dayEnd) return;
      soundEngine.playWoodenFish(0.6);
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          restDays: (prev.session.restDays || []).filter((r) => r.date !== dateStr),
        },
      }));
      showSternMessage(
        'ĐÃ HỦY THẺ NGHỈ CÓ PHÉP',
        `Ngày ${dateStr} đã quay về ngày kỷ luật bình thường và 1 thẻ tháng đã được hoàn lại.`,
        'info'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleChangeMaxMonthlyRestDays = useCallback(
    (cap: number) => {
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          lawConfig: { ...getLawConfig(prev), maxMonthlyRestDays: cap },
        },
      }));
    },
    [persistDb]
  );

  // Survival Day (MVD) & Violation Post-Mortem Handlers
  const handleActivateSurvivalDay = useCallback(
    (dateStr: string, reason: string) => {
      const cfg = getLawConfig(dbRef.current);
      const maxCap = cfg.maxMonthlySurvivalDays ?? 4;
      const nowMs = Date.now();
      const dayEnd = getShiftEndOfDayMs(
        dateStr,
        cfg.workShiftMode,
        getEffectiveNightStartTime(cfg)
      );
      if (dateStr < todayStr || nowMs >= dayEnd) {
        soundEngine.playViolationGong();
        showSternMessage(
          'KHÔNG THỂ KÍCH HOẠT NGÀY ĐÃ QUA',
          'Chế độ Ngày Sinh Tồn (MVD) phải kích hoạt trước giờ chốt sổ của ngày đó.',
          'danger'
        );
        return;
      }

      const existing = dbRef.current.session.survivalDays || [];
      if (existing.some((r) => r.date === dateStr)) return;
      const monthPrefix = dateStr.slice(0, 7);
      const usedCount = existing.filter((r) => r.date.startsWith(monthPrefix)).length;
      if (usedCount >= maxCap) {
        soundEngine.playViolationGong();
        showSternMessage(
          'ĐÃ DÙNG HẾT THẺ NGÀY SINH TỒN THÁNG NÀY',
          `Tháng ${monthPrefix} giới hạn tối đa ${maxCap} Thẻ Ngày Sinh Tồn (MVD) để tránh lạm dụng.`,
          'danger'
        );
        return;
      }

      const record: SurvivalDayRecord = {
        date: dateStr,
        reason: reason.trim() || 'Tăng ca / Kiệt sức',
        activatedAt: nowMs,
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          survivalDays: [record, ...(prev.session.survivalDays || [])],
        },
      }));
      showSternMessage(
        '🛟 ĐÃ KÍCH HOẠT NGÀY SINH TỒN (MVD)',
        `Ngày ${dateStr} hạ chuẩn giữ chuỗi xuống ≥ 15 phút tập trung thật (hoặc 1 Todo xong) + ≥ 50% Nghi Thức.`,
        'seal'
      );
    },
    [todayStr, persistDb, showSternMessage]
  );

  const handleCancelSurvivalDay = useCallback(
    (dateStr: string) => {
      const cfg = getLawConfig(dbRef.current);
      const dayEnd = getShiftEndOfDayMs(
        dateStr,
        cfg.workShiftMode,
        getEffectiveNightStartTime(cfg)
      );
      if (Date.now() >= dayEnd) return;
      soundEngine.playWoodenFish(0.6);
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          survivalDays: (prev.session.survivalDays || []).filter((r) => r.date !== dateStr),
        },
      }));
      showSternMessage(
        'ĐÃ HỦY CHẾ ĐỘ NGÀY SINH TỒN',
        `Ngày ${dateStr} đã trở lại chuẩn Luật Núi đầy đủ và hoàn lại 1 thẻ MVD tháng này.`,
        'info'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleChangeMaxMonthlySurvivalDays = useCallback(
    (cap: number) => {
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          lawConfig: { ...getLawConfig(prev), maxMonthlySurvivalDays: cap },
        },
      }));
    },
    [persistDb]
  );

  const handleUpdateViolationPostMortem = useCallback(
    (violationId: string, rootCause: ViolationRootCause, postMortemNote?: string) => {
      soundEngine.playWoodblockStampSound();
      const trimmedNote = postMortemNote?.trim();
      persistDb((prev) => ({
        ...prev,
        violations: (prev.violations || []).map((v) =>
          v.id === violationId
            ? {
                ...v,
                rootCause,
                postMortemNote: trimmedNote !== undefined ? trimmedNote : v.postMortemNote,
              }
            : v
        ),
      }));
      setLawVerdict((prev) =>
        prev
          ? {
              ...prev,
              newViolations: prev.newViolations.map((v) =>
                v.id === violationId
                  ? {
                      ...v,
                      rootCause,
                      postMortemNote: trimmedNote !== undefined ? trimmedNote : v.postMortemNote,
                    }
                  : v
              ),
            }
          : prev
      );
      showSternMessage(
        '🩺 ĐÃ GHI NHẬN KHÁM NGHIỆM VI PHẠM',
        `Nguyên nhân gốc: "${VIOLATION_ROOT_CAUSE_META[rootCause].label}". Hệ thống sẽ tổng hợp xu hướng cuối tháng.`,
        'seal'
      );
    },
    [persistDb, setLawVerdict, showSternMessage]
  );

  // Task Modification Quota Handlers
  const handleRequestEditStrike = useCallback(
    (strike: DailyStrikeTodoEntity) => {
      if (remainingTaskMods <= 0) {
        soundEngine.playViolationGong();
        setShowQuotaExhaustedModal(true);
        return;
      }
      soundEngine.playWoodenFish(0.6);
      setStrikeBeingEdited(strike);
      setEditStrikeTitle(strike.title);
      setEditStrikePomo(strike.requiredPomodoroMins || 25);
      setEditStrikeActivityType(
        inferTodoActivityType(strike, new Map(db.peakGoals.map((g) => [g.id, g])))
      );
      setEditStrikeRequiresPhoto(Boolean(strike.requiresPhoto));
    },
    [remainingTaskMods, db.peakGoals]
  );

  const handleConfirmEditStrike = useCallback(() => {
    if (!strikeBeingEdited || !editStrikeTitle.trim()) return;
    if (remainingTaskMods <= 0) {
      setShowQuotaExhaustedModal(true);
      return;
    }

    const log: TaskModificationLog = {
      id: `task-mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: todayStr,
      timestamp: Date.now(),
      type: 'EDIT',
      goalId: strikeBeingEdited.goalId,
      goalTitle: db.peakGoals.find((g) => g.id === strikeBeingEdited.goalId)?.title,
      strikeId: strikeBeingEdited.id,
      oldTitle: strikeBeingEdited.title,
      newTitle: editStrikeTitle.trim(),
    };

    persistDb((prev) => ({
      ...prev,
      dailyStrikes: prev.dailyStrikes.map((s) =>
        s.id === strikeBeingEdited.id
          ? {
              ...s,
              title: editStrikeTitle.trim(),
              requiredPomodoroMins: editStrikePomo,
              activityType: editStrikeActivityType,
              requiresPhoto: editStrikeRequiresPhoto,
            }
          : s
      ),
      taskModificationLogs: [...(prev.taskModificationLogs || []), log],
    }));

    soundEngine.playTempleBell(0.85);
    setStrikeBeingEdited(null);
    showSternMessage(
      '✏️ ĐÃ CẬP NHẬT NHIỆM VỤ CÔNG PHÁ',
      `Bạn đã sử dụng 1 lượt sửa đổi. Hôm nay còn lại ${remainingTaskMods - 1}/${maxDailyTaskMods} lượt sửa/hủy. Hãy kiên định tập trung hoàn thành nó!`,
      'info'
    );
  }, [
    strikeBeingEdited,
    editStrikeTitle,
    editStrikePomo,
    editStrikeActivityType,
    editStrikeRequiresPhoto,
    remainingTaskMods,
    maxDailyTaskMods,
    todayStr,
    db.peakGoals,
    persistDb,
    showSternMessage,
  ]);

  const handleRequestDeleteStrike = useCallback(
    (strike: DailyStrikeTodoEntity) => {
      if (remainingTaskMods <= 0) {
        soundEngine.playViolationGong();
        setShowQuotaExhaustedModal(true);
        return;
      }
      soundEngine.playWoodenFish(0.6);
      setStrikeBeingDeleted(strike);
    },
    [remainingTaskMods]
  );

  const handleConfirmDeleteStrike = useCallback(() => {
    if (!strikeBeingDeleted) return;
    if (remainingTaskMods <= 0) {
      setShowQuotaExhaustedModal(true);
      return;
    }

    const log: TaskModificationLog = {
      id: `task-mod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      date: todayStr,
      timestamp: Date.now(),
      type: 'DELETE',
      goalId: strikeBeingDeleted.goalId,
      goalTitle: db.peakGoals.find((g) => g.id === strikeBeingDeleted.goalId)?.title,
      strikeId: strikeBeingDeleted.id,
      oldTitle: strikeBeingDeleted.title,
    };

    persistDb((prev) => ({
      ...prev,
      dailyStrikes: prev.dailyStrikes.filter((s) => s.id !== strikeBeingDeleted.id),
      taskModificationLogs: [...(prev.taskModificationLogs || []), log],
    }));

    soundEngine.playWoodblockStampSound();
    setStrikeBeingDeleted(null);
    showSternMessage(
      '🗑️ ĐÃ HỦY BỎ NHIỆM VỤ',
      `Bạn đã sử dụng 1 lượt hủy Todo hôm nay (còn lại ${remainingTaskMods - 1}/${maxDailyTaskMods} lượt). Hãy suy nghĩ thật kỹ trước khi đặt ra mục tiêu mới!`,
      'info'
    );
  }, [
    strikeBeingDeleted,
    remainingTaskMods,
    maxDailyTaskMods,
    todayStr,
    db.peakGoals,
    persistDb,
    showSternMessage,
  ]);

  // Confirm Delete Goal or Ritual Group
  const handleConfirmDeleteTarget = useCallback(() => {
    if (!confirmDeleteTarget) return;
    soundEngine.playWoodblockStampSound();
    if (confirmDeleteTarget.kind === 'GOAL') {
      const targetId = confirmDeleteTarget.id;
      persistDb((prev) => ({
        ...prev,
        peakGoals: prev.peakGoals.filter((g) => g.id !== targetId),
        dailyStrikes: prev.dailyStrikes.filter((s) => s.goalId !== targetId),
      }));
      if (selectedGoalId === targetId) setSelectedGoalId(null);
      showSternMessage(
        '🗑️ ĐÃ XÓA ĐỈNH NÚI',
        `Đỉnh núi "${confirmDeleteTarget.title}" đã được xóa khỏi danh sách.`,
        'info'
      );
    } else {
      const groupId = confirmDeleteTarget.id;
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).filter((g) => g.id !== groupId),
      }));
      showSternMessage(
        '🗑️ ĐÃ XÓA NHÓM NGHI THỨC',
        `Nhóm "${confirmDeleteTarget.title}" đã được xóa khỏi bảng Nghi Thức.`,
        'info'
      );
    }
    setConfirmDeleteTarget(null);
  }, [confirmDeleteTarget, persistDb, selectedGoalId, showSternMessage]);

  const handleAcceptLaws = useCallback(() => {
    soundEngine.playWoodblockStampSound();
    persistDb((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        lawsAcceptedAt: Date.now(),
        lastEvaluatedDate: shiftDateStr(todayStr, -1),
        lawConfig: getLawConfig(prev),
      },
    }));
    showSternMessage(
      '📜 ĐÃ KÝ CAM KẾT TUÂN THỦ LUẬT NÚI',
      `Luật Núi có hiệu lực ngay từ hôm nay. Hệ thống tự động xét duyệt mỗi ngày vào ${
        activeShiftMode === 'NIGHT' ? `${nightShiftStartTime} tối hôm sau (Ca Đêm)` : '23:59 mỗi đêm'
      } hoặc ngay khi mở app vào ngày mới.`,
      'seal'
    );
  }, [persistDb, todayStr, showSternMessage, activeShiftMode, nightShiftStartTime]);

  const handleToggleLaw = (key: keyof typeof lawConfig) => {
    soundEngine.playWoodenFish(0.5);
    persistDb((prev) => {
      const cfg = getLawConfig(prev);
      return {
        ...prev,
        session: { ...prev.session, lawConfig: { ...cfg, [key]: !cfg[key] } },
      };
    });
  };

  const handleChangeRitualThresholdPct = useCallback(
    (pct: number) => {
      const clamped = Math.max(50, Math.min(100, Math.round(pct)));
      soundEngine.playWoodenFish(0.55);
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          lawConfig: { ...getLawConfig(prev), ritualPassThresholdPct: clamped },
        },
      }));
      showSternMessage(
        `🎯 ĐÃ CẬP NHẬT NGƯỠNG LUẬT 2: ≥ ${clamped}%`,
        `Từ giờ Luật Nghi Thức yêu cầu hoàn thành tối thiểu ${clamped}% tổng số bước nghi thức trong ngày.`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleToggleRitualNeglectLaw = useCallback(() => {
    soundEngine.playWoodenFish(0.55);
    persistDb((prev) => {
      const cfg = getLawConfig(prev);
      const nextEnabled = cfg.ritualNeglectLawEnabled === false;
      return {
        ...prev,
        session: {
          ...prev.session,
          lawConfig: { ...cfg, ritualNeglectLawEnabled: nextEnabled },
        },
      };
    });
  }, [persistDb]);

  const handleChangeRitualMaxConsecutiveMisses = useCallback(
    (limit: number) => {
      const clamped = Math.max(2, Math.min(14, Math.round(limit)));
      soundEngine.playWoodenFish(0.55);
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          lawConfig: {
            ...getLawConfig(prev),
            ritualNeglectLawEnabled: true,
            ritualMaxConsecutiveMisses: clamped,
          },
        },
      }));
      showSternMessage(
        `🔁 ĐÃ CẬP NHẬT MỐC VI PHẠM LUẬT 2B: ${clamped} LẦN LIÊN TIẾP`,
        `Từ giờ checkbox Nghi Thức nào bị bỏ sót ${clamped - 1} lần liên tiếp sẽ cảnh báo đỏ "1 lần nữa không làm sẽ tính vi phạm!", và lần thứ ${clamped} sẽ tính vi phạm.`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleToggleRitualItemToday = useCallback(
    (groupId: string, itemId: string) => {
      soundEngine.playWoodenFish(0.65);
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).map((g) =>
          g.id === groupId
            ? {
                ...g,
                items: g.items.map((x) => {
                  if (x.id !== itemId) return x;
                  const nextDates = { ...(x.completedDates || {}) };
                  const nextMissed = x.missedDates ? { ...x.missedDates } : undefined;
                  if (nextDates[todayStr]) {
                    delete nextDates[todayStr];
                  } else {
                    nextDates[todayStr] = Date.now();
                    if (nextMissed && nextMissed[todayStr]) {
                      delete nextMissed[todayStr];
                    }
                  }
                  return {
                    ...x,
                    completedDates: nextDates,
                    missedDates: nextMissed,
                    consecutiveMisses: nextDates[todayStr] ? 0 : x.consecutiveMisses,
                  };
                }),
              }
            : g
        ),
      }));
    },
    [persistDb, todayStr]
  );

  const handleRunLawEvaluationTodayNow = () => {
    const res = evaluateDayImmediately(db, todayStr);
    setDb(res.db);
    desktopBridge.saveDatabase(res.db);
    if (res.newViolations.length > 0) {
      soundEngine.playViolationGong();
      setLawVerdict(res);
      showSternMessage(
        `🚨 HỆ THỐNG LUẬT NÚI PHÁT HIỆN ${res.newViolations.length} VI PHẠM!`,
        res.newViolations.map((v) => v.reason).join(' | '),
        'danger'
      );
    } else {
      soundEngine.playTempleBell(0.85);
      showSternMessage(
        '✅ XÉT DUYỆT HÔM NAY HOÀN TẤT — 0 VI PHẠM!',
        `Bạn đã hoàn thành trọn vẹn nghĩa vụ trong ngày ${todayStr} theo Bộ Luật Núi. Chuỗi ngày kỷ luật hiện tại: ${res.db.session.currentStreak} ngày!`,
        'seal'
      );
    }
  };

  const selectedGoal: PeakGoalEntity | null = useMemo(() => {
    if (!selectedGoalId) return null;
    return db.peakGoals.find((g) => g.id === selectedGoalId) || null;
  }, [db.peakGoals, selectedGoalId]);

  // Global Keyboard Shortcuts (Ctrl+K, Ctrl+1..9/0, Space/Esc in Focus Mode)
  useEffect(() => {
    const tabMap: OuterNavTab[] = [
      'GOALS_LIST',
      'UNIFIED_TASKS',
      'AI_SCHEDULE',
      'TIME_AUDIT',
      'READING_LIBRARY',
      'SIDE_QUESTS',
      'RITUALS',
      'LAWS',
      'TANG_KINH_CAC',
      'SETTINGS',
    ];
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setCommandPaletteOpen((v) => !v);
        return;
      }

      if (activeSuperApp === 'MONK' && (e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey) {
        if (e.key >= '0' && e.key <= '9') {
          const idx = e.key === '0' ? 9 : Number(e.key) - 1;
          if (tabMap[idx]) {
            e.preventDefault();
            if (focusedStrikeId) {
              setIsFocusMinimized(true);
            }
            setSelectedGoalId(null);
            setOuterTab(tabMap[idx]);
            return;
          }
        }
      }

      if (commandPaletteOpen) return;

      if (focusedStrikeId && !isFocusMinimized && !isTyping) {
        if (e.code === 'Space') {
          e.preventDefault();
          handleTogglePomoRun();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          setIsFocusMinimized(true);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeSuperApp, commandPaletteOpen, focusedStrikeId, isFocusMinimized, handleTogglePomoRun]);

  const getMountainStats = useCallback(
    (goalId: string): MountainStats => {
      const goalStrikes = db.dailyStrikes.filter(
        (s) => s.goalId === goalId && !isStrikeSideQuest(s)
      );
      const completedStrikes = goalStrikes.filter((s) => s.status === 'COMPLETED');
      const todayPendingStrikes = goalStrikes.filter((s) => s.status !== 'COMPLETED');
      const strikePomoMins = goalStrikes.reduce(
        (sum, s) => sum + (s.completedPomodoroMins || 0),
        0
      );
      const unlinkedLogMins = (db.focusSessionLogs || [])
        .filter(
          (l) =>
            l.goalId === goalId &&
            !l.strikeId &&
            l.activityType !== 'WORK_SHIFT'
        )
        .reduce((sum, l) => sum + Math.max(0, l.durationMins || 0), 0);
      const totalPomoMins = strikePomoMins + unlinkedLogMins;
      const totalPomoHours = Number((totalPomoMins / 60).toFixed(1));

      let proofPhotosCount = 0;
      for (const s of goalStrikes) {
        if (s.proofPhotosList && s.proofPhotosList.length > 0) {
          proofPhotosCount += s.proofPhotosList.length;
        } else if (s.proofPhotoUri) {
          proofPhotosCount += 1;
        }
      }

      return {
        totalStrikes: goalStrikes.length,
        completedCount: completedStrikes.length,
        pendingCount: todayPendingStrikes.length,
        totalPomoMins,
        totalPomoHours,
        proofPhotosCount,
        journalsCount: db.reflectionJournals.filter((j) => j.goalId === goalId).length,
        violationsCount: db.violations.filter(
          (v) =>
            v.goalId === goalId ||
            Boolean(v.affectedGoalIds?.includes(goalId)) ||
            Boolean(v.subLogs?.some((s) => s.goalId === goalId))
        ).length,
      };
    },
    [db.dailyStrikes, db.focusSessionLogs, db.reflectionJournals, db.violations]
  );

  // Ritual Groups stats today (respecting weekday schedule, N/A skips, and conditional triggers)
  const ritualStatsToday = useMemo(() => {
    const groups = db.ritualGroups || [];
    let totalItems = 0;
    let completedItems = 0;
    for (const g of groups) {
      for (const item of g.items) {
        if (!isRitualApplicableForDate(item, todayStr)) continue;
        totalItems++;
        if (item.completedDates?.[todayStr]) {
          completedItems++;
        }
      }
    }
    const pct = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 100;
    return {
      totalItems,
      completedItems,
      pct: totalItems === 0 ? 0 : pct,
      groupCount: groups.length,
    };
  }, [db.ritualGroups, todayStr]);

  // Goal Create / Edit Handlers
  const handleOpenCreateGoalModal = useCallback(() => {
    setEditingGoalId(null);
    setGoalTitleDraft('');
    setGoalCategoryDraft('Ngoại Ngữ & Chứng Chỉ');
    setGoalDescDraft('');
    setGoalVowDraft(
      'Tương lai nhìn lại sẽ là cảm ơn vì hôm nay đã nỗ lực hết mình, chứ không phải hai chữ "Giá như..."'
    );
    setGoalHasDeadlineDraft(false);
    const defaultDate = new Date(Date.now() + 60 * 86400000);
    setGoalTargetDateDraft(getTodayDateStr(defaultDate.getTime()));
    setGoalMilestonesDraft([]);
    setNewMilestoneText('');
    setGoalModalOpen(true);
  }, []);

  const handleOpenEditGoalModal = useCallback((goal: PeakGoalEntity) => {
    setEditingGoalId(goal.id);
    setGoalTitleDraft(goal.title);
    setGoalCategoryDraft(goal.category || 'Mục Tiêu Trọng Điểm');
    setGoalDescDraft(goal.description);
    setGoalVowDraft(
      goal.futureSelfVow ||
        'Tương lai nhìn lại sẽ là cảm ơn vì hôm nay đã nỗ lực hết mình, chứ không phải hai chữ "Giá như..."'
    );
    if (goal.targetEndTime || goal.targetDays) {
      setGoalHasDeadlineDraft(true);
      const ms = goal.targetEndTime || goal.createdAt + (goal.targetDays || 60) * 86400000;
      setGoalTargetDateDraft(getTodayDateStr(ms));
    } else {
      setGoalHasDeadlineDraft(false);
      const defaultDate = new Date(Date.now() + 60 * 86400000);
      setGoalTargetDateDraft(getTodayDateStr(defaultDate.getTime()));
    }
    setGoalMilestonesDraft(goal.milestones && goal.milestones.length > 0 ? [...goal.milestones] : []);
    setNewMilestoneText('');
    setGoalModalOpen(true);
  }, []);

  const handleSaveGoalModal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!goalTitleDraft.trim()) return;

    const cleanMilestones = goalMilestonesDraft.filter((m) => m.title.trim().length > 0);
    const completedMsCount = cleanMilestones.filter((m) => m.isCompleted).length;
    const computedPct =
      cleanMilestones.length > 0 ? Math.round((completedMsCount / cleanMilestones.length) * 100) : 0;

    let finalTargetDays: number | undefined = undefined;
    let finalTargetEndTime: number | undefined = undefined;
    if (goalHasDeadlineDraft && goalTargetDateDraft) {
      const [y, m, d] = goalTargetDateDraft.split('-').map(Number);
      const targetMs = new Date(y, m - 1, d, 23, 59, 59, 999).getTime();
      finalTargetEndTime = targetMs;
      const baseTime = editingGoalId
        ? db.peakGoals.find((g) => g.id === editingGoalId)?.createdAt || nowTick
        : nowTick;
      finalTargetDays = Math.max(1, Math.ceil((targetMs - baseTime) / 86400000));
    }

    if (editingGoalId) {
      persistDb((prev) => ({
        ...prev,
        peakGoals: prev.peakGoals.map((g) =>
          g.id === editingGoalId
            ? {
                ...g,
                title: goalTitleDraft.trim(),
                category: goalCategoryDraft.trim() || 'Mục Tiêu Lớn',
                description: goalDescDraft.trim(),
                futureSelfVow: goalVowDraft.trim(),
                targetDays: finalTargetDays,
                targetEndTime: finalTargetEndTime,
                milestones: cleanMilestones,
                targetMetric: Math.max(1, cleanMilestones.length),
                currentMetric: completedMsCount,
                progressPct: computedPct,
              }
            : g
        ),
      }));
      showSternMessage(
        'ĐÃ CẬP NHẬT ĐỈNH NÚI',
        `Đã lưu thay đổi cho ngọn núi: "${goalTitleDraft.trim()}".`,
        'info'
      );
    } else {
      const newGoal: PeakGoalEntity = {
        id: `goal-${Date.now()}`,
        sessionId: db.session.id,
        title: goalTitleDraft.trim(),
        category: goalCategoryDraft.trim() || 'Mục Tiêu Lớn',
        description: goalDescDraft.trim() || 'Mục tiêu trọng điểm cần chinh phục dứt điểm.',
        futureSelfVow:
          goalVowDraft.trim() ||
          'Tương lai nhìn lại sẽ là cảm ơn vì đã nỗ lực, chứ không phải là "Giá như..."',
        unit: 'mục',
        targetMetric: Math.max(1, cleanMilestones.length),
        currentMetric: completedMsCount,
        progressPct: computedPct,
        targetDays: finalTargetDays,
        targetEndTime: finalTargetEndTime,
        milestones: cleanMilestones,
        isCompleted: false,
        createdAt: nowTick,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        peakGoals: [newGoal, ...prev.peakGoals],
      }));
      showSternMessage(
        '⛰️ ĐÃ DỰNG NGỌN NÚI MỚI ĐỂ CHINH PHỤC!',
        `Ngọn núi "${newGoal.title}" đã sẵn sàng. Hãy bấm vào ngọn núi để bắt đầu lên danh sách Công Phá mỗi ngày!`,
        'seal'
      );
    }
    setGoalModalOpen(false);
  };

  // Checklist Handlers
  const handleToggleMilestone = useCallback(
    (goalId: string, milestoneId: string) => {
      soundEngine.playWoodenFish(0.65);
      const now = Date.now();
      persistDb((prev) => ({
        ...prev,
        peakGoals: prev.peakGoals.map((g) => {
          if (g.id !== goalId || !g.milestones) return g;
          const nextMilestones = g.milestones.map((m) =>
            m.id === milestoneId
              ? {
                  ...m,
                  isCompleted: !m.isCompleted,
                  completedAt: !m.isCompleted ? now : undefined,
                }
              : m
          );
          const doneCount = nextMilestones.filter((m) => m.isCompleted).length;
          const pct =
            nextMilestones.length > 0 ? Math.round((doneCount / nextMilestones.length) * 100) : 0;
          return {
            ...g,
            milestones: nextMilestones,
            currentMetric: doneCount,
            targetMetric: nextMilestones.length,
            progressPct: pct,
          };
        }),
      }));
    },
    [persistDb]
  );

  const handleQuickAddChecklistItem = useCallback(
    (goalId: string, rawTitle: string) => {
      const title = rawTitle.trim();
      if (!title) return;
      soundEngine.playWoodenFish(0.65);
      persistDb((prev) => ({
        ...prev,
        peakGoals: prev.peakGoals.map((g) => {
          if (g.id !== goalId) return g;
          const nextList: MountainMilestoneItem[] = [
            ...(g.milestones || []),
            {
              id: `chk-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
              title,
              isCompleted: false,
            },
          ];
          const doneCount = nextList.filter((m) => m.isCompleted).length;
          return {
            ...g,
            unit: 'mục',
            milestones: nextList,
            currentMetric: doneCount,
            targetMetric: nextList.length,
            progressPct: Math.round((doneCount / nextList.length) * 100),
          };
        }),
      }));
    },
    [persistDb]
  );

  const handleDeleteChecklistItem = useCallback(
    (goalId: string, itemId: string) => {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        peakGoals: prev.peakGoals.map((g) => {
          if (g.id !== goalId) return g;
          const nextList = (g.milestones || []).filter((m) => m.id !== itemId);
          const doneCount = nextList.filter((m) => m.isCompleted).length;
          return {
            ...g,
            milestones: nextList,
            currentMetric: doneCount,
            targetMetric: nextList.length,
            progressPct: nextList.length > 0 ? Math.round((doneCount / nextList.length) * 100) : 0,
          };
        }),
      }));
    },
    [persistDb]
  );

  // Conquer Ceremony
  const handleLaunchConquerMountainCeremony = (goal: PeakGoalEntity) => {
    soundEngine.playTempleBell(1.0);
    const goalStrikes = db.dailyStrikes.filter((s) => s.goalId === goal.id);
    const goalJournals = db.reflectionJournals.filter((j) => j.goalId === goal.id);
    const goalViolations = db.violations.filter(
      (v) =>
        v.goalId === goal.id ||
        Boolean(v.affectedGoalIds?.includes(goal.id)) ||
        Boolean(v.subLogs?.some((s) => s.goalId === goal.id))
    );
    const totalPomoMins = goalStrikes.reduce(
      (sum, s) => sum + (s.completedPomodoroMins || 0),
      0
    );
    const totalHours = Number((totalPomoMins / 60).toFixed(1));
    const daysSpent = Math.max(
      1,
      Math.ceil((nowTick - (goal.createdAt || db.session.startTime)) / 86400000)
    );
    let totalProofPhotos = 0;
    for (const s of goalStrikes) {
      if (s.proofPhotosList && s.proofPhotosList.length > 0) {
        totalProofPhotos += s.proofPhotosList.length;
      } else if (s.proofPhotoUri) {
        totalProofPhotos += 1;
      }
    }

    const completedGoalSnapshot: PeakGoalEntity = {
      ...goal,
      progressPct: 100,
      isCompleted: true,
      completedAt: nowTick,
      milestones: (goal.milestones || []).map((m) => ({ ...m, isCompleted: true })),
    };

    const newScroll: SacredScrollEntity = {
      id: `scroll-${Date.now()}`,
      sessionId: db.session.id,
      goalId: goal.id,
      title: `Chứng Nhận Chinh Phục: ${goal.title}`,
      mottoText: goal.futureSelfVow || db.session.mottoText,
      futureSelfVow: goal.futureSelfVow || db.session.mottoText,
      sealedAt: nowTick,
      totalDaysSpent: daysSpent,
      initialDaysCommitted: goal.targetDays || db.session.initialDays,
      totalPomodoroHours: totalHours,
      totalCompletedTodos: goalStrikes.filter((s) => s.status === 'COMPLETED').length,
      totalProofPhotos,
      totalJournals: goalJournals.length,
      violationCount: goalViolations.length,
      sealHash: `CHU-SA-${Math.random().toString(16).substring(2, 10).toUpperCase()}`,
      snapshotJson: JSON.stringify({
        session: db.session,
        goals: [completedGoalSnapshot],
        rituals: [],
        ritualGroups: db.ritualGroups || [],
        strikes: goalStrikes,
        journals: goalJournals,
        violations: goalViolations,
      }),
      exportedPdfUri: null,
    };

    setConqueringGoalId(goal.id);
    setCeremonyScroll(newScroll);
  };

  const handleFinishConquerCeremony = () => {
    if (!ceremonyScroll) return;
    persistDb((prev) => ({
      ...prev,
      peakGoals: prev.peakGoals.map((g) =>
        g.id === conqueringGoalId
          ? {
              ...g,
              progressPct: 100,
              isCompleted: true,
              completedAt: nowTick,
              milestones: (g.milestones || []).map((m) => ({ ...m, isCompleted: true })),
            }
          : g
      ),
      sacredScrolls: [
        ceremonyScroll,
        ...prev.sacredScrolls.filter((s) => s.goalId !== conqueringGoalId),
      ],
    }));
    setCeremonyScroll(null);
    setConqueringGoalId(null);
    setSelectedGoalId(null);
    setOuterTab('TANG_KINH_CAC');
    showSternMessage(
      '🏆 ĐẠI SỰ VIÊN THÀNH — ĐÃ LƯU CHỨNG NHẬN VÀO TÀNG KINH CÁC!',
      'Toàn bộ lịch sử Todo Công Phá, chuỗi ảnh bằng chứng theo mốc thời gian và nhật ký Tự Vấn của Đỉnh Núi đã được đóng dấu lưu trữ vĩnh viễn.',
      'seal'
    );
  };

  // PoW & Strike Completion Handlers
  const handleToggleStrikeRequiresPhoto = (strikeId: string) => {
    soundEngine.playWoodenFish(0.5);
    persistDb((prev) => ({
      ...prev,
      dailyStrikes: prev.dailyStrikes.map((s) =>
        s.id === strikeId ? { ...s, requiresPhoto: !s.requiresPhoto } : s
      ),
    }));
  };

  const handleCompleteStrikeAction = (strike: DailyStrikeTodoEntity) => {
    const isDone = strike.status === 'COMPLETED';
    if (isDone) {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.id === strike.id ? { ...s, status: 'IN_PROGRESS' } : s
        ),
      }));
      return;
    }

    const hasPhoto =
      Boolean(strike.proofPhotoUri) ||
      Boolean(strike.proofPhotosList && strike.proofPhotosList.length > 0);
    if (strike.requiresPhoto && !hasPhoto) {
      setProofModalTarget({
        strikeId: strike.id,
        title: strike.title,
        markCompleteAfterProof: true,
      });
      return;
    }

    const extraMins = getUnsavedActualMinsForStrike(strike);
    if (focusedStrikeId === strike.id) {
      handleResetPomoTimer(pomoSelectedMins);
    }

    const doneNow = Date.now();
    soundEngine.playWoodblockStampSound();
    persistDb((prev) => ({
      ...prev,
      focusSessionLogs:
        extraMins > 0
          ? [
              buildFocusSessionLog(
                strike,
                extraMins,
                'POMODORO_EARLY_FINISH',
                todayStr,
                prev.peakGoals,
                doneNow
              ),
              ...(prev.focusSessionLogs || []),
            ]
          : prev.focusSessionLogs || [],
      dailyStrikes: prev.dailyStrikes.map((s) =>
        s.id === strike.id
          ? {
              ...s,
              status: 'COMPLETED',
              completedAt: doneNow,
              completedPomodoroMins: (s.completedPomodoroMins || 0) + extraMins,
              pomodoroSessionsCount:
                extraMins > 0 ? (s.pomodoroSessionsCount || 0) + 1 : s.pomodoroSessionsCount || 0,
              savedPomoSecondsLeft: null,
              savedPomoTotalSeconds: null,
              savedPomoSelectedMins: null,
            }
          : s
      ),
    }));

    const linkedBook = findLinkedBookForStrike(strike, dbRef.current.books);
    if (linkedBook && (extraMins > 0 || (strike.completedPomodoroMins || 0) === 0)) {
      setPostPomoReadingPrompt({
        bookId: linkedBook.id,
        earnedMins:
          extraMins > 0
            ? extraMins
            : Math.max(5, strike.requiredPomodoroMins || 15),
        alreadyLoggedToTimeAudit: extraMins > 0,
      });
    }
  };

  const handleProofBatchConfirmed = async (items: ConfirmedProofBatchItem[]) => {
    if (!proofModalTarget || items.length === 0) return;
    const { strikeId, markCompleteAfterProof } = proofModalTarget;
    setProofModalTarget(null);

    // Upload all proof images sequentially to preserve exact user-chosen order
    const uploadedEntries: Array<{
      storedUri: string;
      caption: string;
      analysis: ConfirmedProofBatchItem['analysis'];
    }> = [];
    for (const item of items) {
      const storedUri = await desktopBridge.uploadProofImage(item.dataUrl, 'pow');
      if (storedUri) {
        uploadedEntries.push({
          storedUri,
          caption: item.caption,
          analysis: item.analysis,
        });
      }
    }
    if (uploadedEntries.length === 0) return;

    const targetStrike = dbRef.current.dailyStrikes.find((s) => s.id === strikeId);
    const extraMins =
      markCompleteAfterProof && targetStrike ? getUnsavedActualMinsForStrike(targetStrike) : 0;
    if (markCompleteAfterProof && focusedStrikeId === strikeId) {
      handleResetPomoTimer(pomoSelectedMins);
    }

    const powNow = Date.now();
    soundEngine.playWoodblockStampSound();
    persistDb((prev) => ({
      ...prev,
      focusSessionLogs:
        extraMins > 0 && targetStrike
          ? [
              buildFocusSessionLog(
                targetStrike,
                extraMins,
                'POMODORO_EARLY_FINISH',
                todayStr,
                prev.peakGoals,
                powNow
              ),
              ...(prev.focusSessionLogs || []),
            ]
          : prev.focusSessionLogs || [],
      dailyStrikes: prev.dailyStrikes.map((s) => {
        if (s.id !== strikeId) return s;
        const nextCompletedMins = (s.completedPomodoroMins || 0) + extraMins;
        const newPhotoItems: StrikeProofPhotoItem[] = uploadedEntries.map((entry, idx) => ({
          id: `proof-${powNow}-${idx}`,
          uri: entry.storedUri,
          caption: entry.caption || s.title,
          capturedAt: powNow + idx,
          pomodoroMins: nextCompletedMins,
        }));
        const existingList =
          s.proofPhotosList && s.proofPhotosList.length > 0
            ? s.proofPhotosList
            : s.proofPhotoUri
            ? [
                {
                  id: `legacy-${s.id}`,
                  uri: s.proofPhotoUri,
                  caption: s.proofPhotoCaption || s.title,
                  capturedAt: s.completedAt || s.createdAt || powNow - 1000,
                  pomodoroMins: s.completedPomodoroMins || 0,
                },
              ]
            : [];
        const combinedList = [...newPhotoItems, ...existingList];
        return {
          ...s,
          status: markCompleteAfterProof ? 'COMPLETED' : s.status,
          completedAt: markCompleteAfterProof ? powNow : s.completedAt,
          completedPomodoroMins: nextCompletedMins,
          pomodoroSessionsCount:
            extraMins > 0 ? (s.pomodoroSessionsCount || 0) + 1 : s.pomodoroSessionsCount || 0,
          savedPomoSecondsLeft: markCompleteAfterProof ? null : s.savedPomoSecondsLeft,
          savedPomoTotalSeconds: markCompleteAfterProof ? null : s.savedPomoTotalSeconds,
          savedPomoSelectedMins: markCompleteAfterProof ? null : s.savedPomoSelectedMins,
          proofPhotoUri: combinedList[0]?.uri || null,
          proofPhotoCaption: combinedList[0]?.caption || undefined,
          proofPhotosList: combinedList,
          proofAnalysis: uploadedEntries[0].analysis,
        };
      }),
    }));

    const count = uploadedEntries.length;
    showSternMessage(
      count > 1
        ? `📷 ĐÃ LƯU ${count} ẢNH BẰNG CHỨNG VÀO TÀNG KINH CÁC!`
        : '📷 ĐÃ LƯU ẢNH BẰNG CHỨNG VÀO TÀNG KINH CÁC!',
      count > 1
        ? `Toàn bộ ${count} bức ảnh (giữ nguyên 100% tỉ lệ gốc) đã được lưu vào kho dữ liệu và gắn dấu mốc thời gian.`
        : 'Bức ảnh (giữ nguyên 100% tỉ lệ gốc) đã được lưu tách rời vào kho lưu trữ và gắn dấu mốc thời gian thực tế.',
      'seal'
    );
  };

  const handleDeleteStrikeProofPhoto = useCallback(
    (strikeId: string, photoId?: string, rawOrResolvedUri?: string) => {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.map((s) => {
          if (s.id !== strikeId) return s;
          const currentList = s.proofPhotosList || [];
          if (currentList.length > 0) {
            const nextList = currentList.filter((p) => {
              if (photoId && p.id === photoId) return false;
              if (
                rawOrResolvedUri &&
                (p.uri === rawOrResolvedUri ||
                  resolveProofImageUrl(p.uri) === rawOrResolvedUri)
              ) {
                return false;
              }
              return true;
            });
            return {
              ...s,
              proofPhotosList: nextList,
              proofPhotoUri: nextList[0]?.uri || null,
              proofPhotoCaption: nextList[0]?.caption || undefined,
            };
          }
          // Legacy single photo cleanup
          return {
            ...s,
            proofPhotoUri: null,
            proofPhotoCaption: undefined,
            proofPhotosList: [],
          };
        }),
      }));
    },
    [persistDb]
  );

  // Global stats across all mountains
  const globalStats = useMemo(() => {
    const activeGoals = db.peakGoals.filter((g) => !g.isCompleted);
    const conqueredGoals = db.peakGoals.filter((g) => g.isCompleted);
    const mountainStrikes = db.dailyStrikes.filter((s) => !isStrikeSideQuest(s));
    const totalCompletedTodos = mountainStrikes.filter((s) => s.status === 'COMPLETED').length;
    const totalPomoMins = mountainStrikes.reduce(
      (sum, s) => sum + (s.completedPomodoroMins || 0),
      0
    );
    return {
      activeGoalsCount: activeGoals.length,
      conqueredCount: Math.max(conqueredGoals.length, db.sacredScrolls.length),
      totalCompletedTodos,
      totalPomoHours: Number((totalPomoMins / 60).toFixed(1)),
    };
  }, [db.peakGoals, db.dailyStrikes, db.sacredScrolls]);

  // Side Quests stats (shift-aware across midnight for NIGHT shift — includes Chore sub-Pomodoros from Budget!)
  const sideQuestStats = useMemo(() => {
    const all = db.dailyStrikes.filter((s) => isStrikeSideQuest(s));
    const today = all.filter((s) => s.date === todayStr);
    const doneToday = all.filter(
      (s) =>
        s.status === 'COMPLETED' &&
        (s.completedAt
          ? getShiftDateStr(s.completedAt, activeShiftMode, nightShiftStartTime) === todayStr
          : s.date === todayStr)
    );
    const pending = all.filter((s) => s.status !== 'COMPLETED');
    const focusMinsToday = doneToday.reduce((sum, s) => sum + (s.completedPomodoroMins || 0), 0);
    return { all, today, doneToday, pending, focusMinsToday };
  }, [db.dailyStrikes, todayStr, activeShiftMode, nightShiftStartTime]);

  const createSideQuest = (title: string, mins: number, startFocusNow: boolean) => {
    const clean = title.trim();
    if (!clean) return;
    const inferredAct =
      sideQuestActivityType !== 'CHORE'
        ? sideQuestActivityType
        : inferTodoActivityType({ goalId: SIDE_QUEST_GOAL_ID, title: clean }, new Map());
    const created: DailyStrikeTodoEntity = {
      id: `side-${Date.now()}`,
      goalId: SIDE_QUEST_GOAL_ID,
      date: todayStr,
      title: clean,
      notes: '',
      activityType: inferredAct,
      status: 'PENDING',
      requiredPomodoroMins: Math.max(5, mins),
      completedPomodoroMins: 0,
      pomodoroSessionsCount: 0,
      requiresPhoto: sideQuestRequiresPhoto,
      proofPhotoUri: null,
      proofPhotosList: [],
      proofAnalysis: null,
      createdAt: Date.now(),
    };
    soundEngine.playWoodenFish(0.6);
    persistDb((prev) => ({ ...prev, dailyStrikes: [created, ...prev.dailyStrikes] }));
    if (startFocusNow) {
      soundEngine.playTempleBell(0.85);
      openFocusStrike(created, true);
    }
  };

  const handleUpdateSideQuest = useCallback(
    (
      strikeId: string,
      patch: {
        title: string;
        notes?: string;
        activityType: TodoActivityType;
        requiredPomodoroMins: number;
        requiresPhoto: boolean;
      }
    ) => {
      const cleanTitle = patch.title.trim();
      if (!cleanTitle) return;
      soundEngine.playWoodenFish(0.6);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.id === strikeId
            ? {
                ...s,
                title: cleanTitle,
                notes: patch.notes ?? '',
                activityType: patch.activityType,
                requiredPomodoroMins: Math.max(5, Math.min(180, patch.requiredPomodoroMins || 15)),
                requiresPhoto: patch.requiresPhoto,
              }
            : s
        ),
      }));
      showSternMessage('✏️ ĐÃ CẬP NHẬT VIỆC VẶT', `Đã lưu thay đổi cho "${cleanTitle}".`, 'seal');
    },
    [persistDb, showSternMessage]
  );

  const unifiedSummary = useMemo(
    () => computeUnifiedTasksSummary(db, todayStr),
    [db, todayStr]
  );

  const [timeAuditInitialSubTab, setTimeAuditInitialSubTab] = useState<
    'TODAY_REALTIME' | 'MOUNTAIN_STATS' | 'CHARTS' | 'WEEKLY_REVIEW' | 'CHRONOTYPE'
  >('TODAY_REALTIME');
  const [timeAuditSubTabNonce, setTimeAuditSubTabNonce] = useState<number>(0);

  const handleSaveDailyBudget = useCallback(
    (plan: DailyMountainBudgetPlan, opts?: { silent?: boolean }) => {
      soundEngine.playWoodenFish(opts?.silent ? 0.35 : 0.65);
      const officialAllocs = (plan.allocations || []).filter((a) => !a.isBonusOffWindow);
      const now = Date.now();
      persistDb((prev) => {
        // Sync matching today's budget-* strikes if user adjusted targetMins via -15p/+15p
        const allocTargetByKey = new Map<string, number>();
        for (const a of plan.allocations || []) {
          const title = a.isBonusOffWindow ? `⚡ Ngoài quỹ: ${a.title}` : `🎯 Quỹ ngày: ${a.title}`;
          allocTargetByKey.set(`${a.goalId}::${title}`, Math.max(5, Math.round(a.targetMins || 15)));
        }
        const syncedStrikes = prev.dailyStrikes.map((s) => {
          if (s.date !== plan.date || !s.id.startsWith('budget-') || s.budgetSubTaskId) return s;
          const nextTarget = allocTargetByKey.get(`${s.goalId}::${s.title}`);
          if (!nextTarget || nextTarget === s.requiredPomodoroMins) return s;
          const reached = (s.completedPomodoroMins || 0) >= nextTarget;
          const hasPhoto =
            Boolean(s.proofPhotoUri) ||
            Boolean(s.proofPhotosList && s.proofPhotosList.length > 0);
          const autoDone = s.status !== 'COMPLETED' && reached && (!s.requiresPhoto || hasPhoto);
          return {
            ...s,
            requiredPomodoroMins: nextTarget,
            status: autoDone ? ('COMPLETED' as const) : s.status,
            completedAt: autoDone ? now : s.completedAt,
          };
        });

        return {
          ...prev,
          dailyStrikes: syncedStrikes,
          dailyMountainBudgets: {
            ...(prev.dailyMountainBudgets || {}),
            [plan.date]: plan,
          },
          lastMountainBudgetTemplate:
            officialAllocs.length > 0
              ? { ...plan, allocations: officialAllocs }
              : prev.lastMountainBudgetTemplate
              ? {
                  ...prev.lastMountainBudgetTemplate,
                  returnHomeTime: plan.returnHomeTime,
                  bedTime: plan.bedTime,
                  totalFreeMins: plan.totalFreeMins,
                }
              : undefined,
        };
      });
      if (!opts?.silent) {
        showSternMessage(
          '🎯 ĐÃ CHỐT QUỸ THỜI GIAN HÔM NAY!',
          `Đã chia ${plan.allocations.length} mục tiêu từ ${plan.returnHomeTime} → ${plan.bedTime}. Bấm ▶ Pomodoro trên từng ngọn núi (hoặc tạo Pomodoro con cho Việc vặt) để bắt đầu đếm ngược trừ giờ ngay!`,
          'seal'
        );
      }
    },
    [persistDb, showSternMessage]
  );

  const handleStartBudgetPomodoro = useCallback(
    (allocation: DailyMountainBudgetAllocation, durationMins: number) => {
      const safeMins = Math.max(5, Math.min(180, Math.round(durationMins || 25)));
      const targetMins = Math.max(5, Math.round(allocation.targetMins || safeMins));
      const budgetTitle = allocation.isBonusOffWindow
        ? `⚡ Ngoài quỹ: ${allocation.title}`
        : `🎯 Quỹ ngày: ${allocation.title}`;

      // If Focus timer is already running for this allocation, simply maximize it!
      if (
        focusedStrike &&
        focusedStrike.date === todayStr &&
        focusedStrike.goalId === allocation.goalId &&
        focusedStrike.title === budgetTitle &&
        !focusedStrike.budgetSubTaskId
      ) {
        setIsFocusMinimized(false);
        return;
      }

      // Reuse today's matching strike (even if already COMPLETED for "Cày thêm 25p") to avoid duplicate Todo rows!
      const existing = dbRef.current.dailyStrikes.find(
        (s) =>
          s.date === todayStr &&
          s.goalId === allocation.goalId &&
          s.title === budgetTitle &&
          !s.budgetSubTaskId
      );

      if (existing) {
        const updated: DailyStrikeTodoEntity = {
          ...existing,
          requiredPomodoroMins: targetMins,
          status: existing.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
        };
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) => (s.id === existing.id ? updated : s)),
        }));
        soundEngine.playTempleBell(0.8);
        openFocusStrike(updated, true, safeMins);
        return;
      }

      const now = Date.now();
      const created: DailyStrikeTodoEntity = {
        id: `budget-${now}-${Math.random().toString(36).slice(2, 6)}`,
        goalId: allocation.goalId,
        date: todayStr,
        title: budgetTitle,
        notes: `Tự động tạo từ Quỹ thời gian hôm nay (${allocation.title} — mục tiêu ${targetMins}p).`,
        activityType: allocation.activityType,
        status: 'IN_PROGRESS',
        requiredPomodoroMins: targetMins,
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      soundEngine.playTempleBell(0.85);
      openFocusStrike(created, true, safeMins);
    },
    [focusedStrike, todayStr, dbRef, persistDb, openFocusStrike]
  );

  const handleStartBudgetSubTaskPomodoro = useCallback(
    (
      allocation: DailyMountainBudgetAllocation,
      subTask: DailyBudgetSubTask,
      durationMins: number
    ) => {
      const safeMins = Math.max(5, Math.min(180, Math.round(durationMins || subTask.targetMins || 15)));
      const subTargetMins = Math.max(5, Math.round(subTask.targetMins || safeMins));
      if (
        focusedStrike &&
        focusedStrike.date === todayStr &&
        focusedStrike.budgetSubTaskId === subTask.id
      ) {
        setIsFocusMinimized(false);
        return;
      }

      // Reuse today's sub-task strike (including COMPLETED when clicking "Chạy thêm") to avoid duplicate rows!
      const existing = dbRef.current.dailyStrikes.find(
        (s) => s.date === todayStr && s.budgetSubTaskId === subTask.id
      );

      if (existing) {
        const updated: DailyStrikeTodoEntity = {
          ...existing,
          title: subTask.title,
          activityType: 'CHORE',
          requiredPomodoroMins: subTargetMins,
          status: existing.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
        };
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) => (s.id === existing.id ? updated : s)),
        }));
        soundEngine.playTempleBell(0.8);
        openFocusStrike(updated, true, safeMins);
        return;
      }

      const now = Date.now();
      const created: DailyStrikeTodoEntity = {
        id: `budget-sub-${now}-${Math.random().toString(36).slice(2, 6)}`,
        goalId: allocation.goalId,
        date: todayStr,
        title: subTask.title,
        notes: `Pomodoro con của "${allocation.title}" (tự trừ vào tổng quỹ ${allocation.targetMins}p việc vặt hôm nay).`,
        activityType: 'CHORE',
        budgetSubTaskId: subTask.id,
        status: 'IN_PROGRESS',
        requiredPomodoroMins: subTargetMins,
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      soundEngine.playTempleBell(0.85);
      openFocusStrike(created, true, safeMins);
    },
    [focusedStrike, todayStr, dbRef, persistDb, openFocusStrike]
  );

  const handleOpenMountainStats = useCallback(() => {
    setTimeAuditInitialSubTab('MOUNTAIN_STATS');
    setTimeAuditSubTabNonce((n) => n + 1);
    setOuterTab('TIME_AUDIT');
    setSelectedGoalId(null);
  }, []);

  const handleQuickCreateUnifiedTask = useCallback(
    (params: {
      goalId: string;
      title: string;
      notes?: string;
      activityType: TodoActivityType;
      requiredPomodoroMins: number;
      requiresPhoto: boolean;
      startFocusNow: boolean;
    }) => {
      const clean = params.title.trim();
      if (!clean) return;
      const now = Date.now();
      const isSq = params.goalId === SIDE_QUEST_GOAL_ID;
      const created: DailyStrikeTodoEntity = {
        id: `${isSq ? 'side' : 'strike'}-${now}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: params.goalId,
        date: todayStr,
        title: clean,
        notes: (params.notes || '').trim(),
        activityType: params.activityType,
        status: 'PENDING',
        requiredPomodoroMins: Math.max(5, Math.min(180, Math.round(params.requiredPomodoroMins || 25))),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: params.requiresPhoto,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
      };
      soundEngine.playWoodenFish(0.65);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      if (params.startFocusNow) {
        soundEngine.playTempleBell(0.85);
        openFocusStrike(created, true);
      } else {
        showSternMessage(
          isSq ? '✓ ĐÃ THÊM VIỆC VẶT VÀO BẢNG TẬP TRUNG' : '⚔️ ĐÃ THÊM CÔNG PHÁ VÀO BẢNG TẬP TRUNG',
          `Đã tạo "${clean.split('\n')[0]}". Bấm trực tiếp vào thẻ việc bất cứ lúc nào để tập trung Pomodoro.`,
          'seal'
        );
      }
    },
    [todayStr, persistDb, openFocusStrike, showSternMessage]
  );

  // Direct Reflection Journal Shortcut (Gentle reminder only — NO violation penalty!)
  const todayJournalStatus = useMemo(() => {
    const validGoalIds = new Set(db.peakGoals.map((g) => g.id));
    const todayMountainStrikes = db.dailyStrikes.filter(
      (s) => s.date === todayStr && validGoalIds.has(s.goalId)
    );
    const hasTodayMountainStrikes = todayMountainStrikes.length > 0;
    const hasTodayBudget = Boolean(db.dailyMountainBudgets?.[todayStr]?.allocations?.length);
    const hasActiveGoals = db.peakGoals.some((g) => !g.isCompleted);
    const hasWrittenJournalToday = db.reflectionJournals.some((j) => j.date === todayStr);
    // Remind gently whenever reminder toggle isn't explicitly disabled and user hasn't reflected today
    const needsJournalToday =
      lawConfig.journalLawEnabled !== false &&
      (hasTodayMountainStrikes || hasTodayBudget || hasActiveGoals) &&
      !hasWrittenJournalToday;

    // Pick best mountain: most recently touched strike today -> first active goal -> first goal
    let preferredGoalId: string | null = null;
    if (todayMountainStrikes.length > 0) {
      const sorted = [...todayMountainStrikes].sort(
        (a, b) =>
          (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0)
      );
      preferredGoalId = sorted[0].goalId;
    } else {
      const firstActive = db.peakGoals.find((g) => !g.isCompleted) || db.peakGoals[0];
      preferredGoalId = firstActive ? firstActive.id : null;
    }

    return {
      hasTodayMountainStrikes,
      hasWrittenJournalToday,
      needsJournalToday,
      preferredGoalId,
      todayMountainStrikesCount: todayMountainStrikes.length,
    };
  }, [
    db.peakGoals,
    db.dailyStrikes,
    db.dailyMountainBudgets,
    db.reflectionJournals,
    todayStr,
    lawConfig.journalLawEnabled,
  ]);

  const handleOpenReflectionJournal = useCallback(
    (preferredGoalId?: string) => {
      const targetId = preferredGoalId || todayJournalStatus.preferredGoalId;
      if (!targetId) {
        soundEngine.playWoodenFish(0.5);
        setSelectedGoalId(null);
        setOuterTab('GOALS_LIST');
        showSternMessage(
          '⛰️ CHƯA CÓ ĐỈNH NÚI ĐỂ VIẾT TỰ VẤN',
          'Hãy tạo ít nhất 1 Đỉnh Núi (Goal) trước rồi viết Tự Vấn gắn với hành trình của bạn!',
          'info'
        );
        return;
      }
      soundEngine.playWoodenFish(0.65);
      if (focusedStrikeId) setIsFocusMinimized(true);
      setSelectedGoalId(targetId);
      setInnerTab('REFLECTION');
    },
    [todayJournalStatus.preferredGoalId, focusedStrikeId, showSternMessage]
  );

  const handleSaveSleep = useCallback(
    (params: {
      scope: 'TODAY_ONLY' | 'DEFAULT_AND_SCHEDULE';
      durationMins: number;
      startTime?: string;
      endTime?: string;
      silent?: boolean;
    }) => {
      const safeMins = Math.max(30, Math.min(16 * 60, Math.round(params.durationMins || 420)));
      const now = Date.now();
      if (!params.silent) {
        soundEngine.playWoodblockStampSound();
      }
      const nextBedFromSleep =
        activeShiftMode === 'DAY' && params.startTime ? params.startTime : undefined;

      if (params.scope === 'TODAY_ONLY') {
        persistDb((prev) => {
          const existingWork = prev.dailyWorkShiftLogs?.[todayStr];
          const existingBudget = prev.dailyMountainBudgets?.[todayStr];
          const nextBudgets =
            nextBedFromSleep && existingBudget
              ? {
                  ...(prev.dailyMountainBudgets || {}),
                  [todayStr]: {
                    ...existingBudget,
                    bedTime: nextBedFromSleep,
                    totalFreeMins: computeFreeWindowMins(
                      existingBudget.returnHomeTime,
                      nextBedFromSleep
                    ),
                    updatedAt: now,
                  },
                }
              : prev.dailyMountainBudgets;
          return {
            ...prev,
            dailyMountainBudgets: nextBudgets,
            dailySleepLogs: {
              ...(prev.dailySleepLogs || {}),
              [todayStr]: {
                date: todayStr,
                durationMins: safeMins,
                startTime: params.startTime,
                endTime: params.endTime,
                updatedAt: now,
              },
            },
            dailyWorkShiftLogs: existingWork
              ? {
                  ...(prev.dailyWorkShiftLogs || {}),
                  [todayStr]: {
                    ...existingWork,
                    sleepOverrideMins: safeMins,
                  },
                }
              : prev.dailyWorkShiftLogs,
          };
        });
        if (!params.silent) {
          showSternMessage(
            `🛏️ ĐÃ LƯU GIỜ NGỦ HÔM NAY: ${formatDurationHM(safeMins)}`,
            params.startTime && params.endTime
              ? `Đã ghi nhận giấc ngủ ${params.startTime}–${params.endTime} (${formatDurationHM(
                  safeMins
                )}) cho ngày ${todayStr} và cập nhật Quỹ Thời Gian!`
              : `Đã ghi nhận thời gian ngủ ${formatDurationHM(
                  safeMins
                )} cho ngày ${todayStr} và cập nhật Quỹ Thời Gian!`,
            'seal'
          );
        }
      } else {
        const nextHours = Number((safeMins / 60).toFixed(2));
        persistDb((prev) => {
          const nextDailySleep = { ...(prev.dailySleepLogs || {}) };
          delete nextDailySleep[todayStr];
          const existingWork = prev.dailyWorkShiftLogs?.[todayStr];
          const nextWorkLogs = existingWork
            ? {
                ...(prev.dailyWorkShiftLogs || {}),
                [todayStr]: { ...existingWork, sleepOverrideMins: undefined },
              }
            : prev.dailyWorkShiftLogs;
          const nextPlan = prev.climbingSchedulePlan
            ? syncPlanSleepSlots(prev.climbingSchedulePlan, {
                durationMins: safeMins,
                startTime: params.startTime,
                endTime: params.endTime,
              })
            : prev.climbingSchedulePlan;
          const existingBudget = prev.dailyMountainBudgets?.[todayStr];
          const nextBudgets =
            nextBedFromSleep && existingBudget
              ? {
                  ...(prev.dailyMountainBudgets || {}),
                  [todayStr]: {
                    ...existingBudget,
                    bedTime: nextBedFromSleep,
                    totalFreeMins: computeFreeWindowMins(
                      existingBudget.returnHomeTime,
                      nextBedFromSleep
                    ),
                    updatedAt: now,
                  },
                }
              : prev.dailyMountainBudgets;
          const nextTemplate =
            nextBedFromSleep && prev.lastMountainBudgetTemplate
              ? {
                  ...prev.lastMountainBudgetTemplate,
                  bedTime: nextBedFromSleep,
                  totalFreeMins: computeFreeWindowMins(
                    prev.lastMountainBudgetTemplate.returnHomeTime,
                    nextBedFromSleep
                  ),
                }
              : prev.lastMountainBudgetTemplate;
          return {
            ...prev,
            dailyMountainBudgets: nextBudgets,
            lastMountainBudgetTemplate: nextTemplate,
            dailySleepLogs: nextDailySleep,
            dailyWorkShiftLogs: nextWorkLogs,
            climbingSchedulePlan: nextPlan,
            session: {
              ...prev.session,
              timeAuditConfig: {
                ...(prev.session.timeAuditConfig || {}),
                sleepHoursPerDay: nextHours,
              },
            },
          };
        });
        if (!params.silent) {
          showSternMessage(
            `🌙 ĐÃ ĐẶT GIỜ NGỦ MẶC ĐỊNH: ${formatDurationHM(safeMins)}`,
            'Đã cập nhật mặc định hằng ngày, Quỹ Thời Gian & tự động đồng bộ khung Ngủ trong Lịch Trình AI 7 ngày!',
            'seal'
          );
        }
      }
    },
    [todayStr, activeShiftMode, persistDb, showSternMessage]
  );

  const handleClearTodaySleepOverride = useCallback(() => {
    soundEngine.playWoodenFish(0.55);
    persistDb((prev) => {
      const nextDailySleep = { ...(prev.dailySleepLogs || {}) };
      delete nextDailySleep[todayStr];
      const existingWork = prev.dailyWorkShiftLogs?.[todayStr];
      const nextWorkLogs = existingWork
        ? {
            ...(prev.dailyWorkShiftLogs || {}),
            [todayStr]: { ...existingWork, sleepOverrideMins: undefined },
          }
        : prev.dailyWorkShiftLogs;
      return {
        ...prev,
        dailySleepLogs: nextDailySleep,
        dailyWorkShiftLogs: nextWorkLogs,
      };
    });
    showSternMessage(
      '↺ ĐÃ HOÀN TÁC GIỜ NGỦ HÔM NAY',
      'Hôm nay sẽ quay về dùng giờ ngủ mặc định / Lịch AI.',
      'info'
    );
  }, [todayStr, persistDb, showSternMessage]);

  // Reading Library (Thư Phòng Sách) Stats & Handlers
  const readingStats = useMemo(
    () => computeReadingLibraryStats(db, todayStr),
    [db, todayStr]
  );

  const handleSaveBook = useCallback(
    (payload: Omit<BookEntity, 'highlights' | 'createdAt' | 'updatedAt'> & { id?: string }) => {
      const now = Date.now();
      soundEngine.playWoodblockStampSound();
      if (payload.id) {
        persistDb((prev) => ({
          ...prev,
          books: (prev.books || []).map((b) =>
            b.id === payload.id
              ? {
                  ...b,
                  ...payload,
                  startedAt:
                    payload.status === 'READING' && !b.startedAt ? now : b.startedAt,
                  completedAt:
                    payload.status === 'COMPLETED' && !b.completedAt ? now : b.completedAt,
                  updatedAt: now,
                }
              : b
          ),
        }));
        showSternMessage(
          '📚 ĐÃ CẬP NHẬT SÁCH',
          `Đã lưu thông tin mới cho "${payload.title.split('\n')[0]}".`,
          'seal'
        );
      } else {
        const created: BookEntity = {
          id: `book-${now}-${Math.random().toString(36).slice(2, 5)}`,
          title: payload.title,
          author: payload.author,
          category: payload.category,
          coverColor: payload.coverColor || 'jade',
          coverImageUri: payload.coverImageUri,
          bookFileUri: payload.bookFileUri,
          bookFileName: payload.bookFileName,
          bookFileMime: payload.bookFileMime,
          bookFileSizeBytes: payload.bookFileSizeBytes,
          readUrl: payload.readUrl,
          status: payload.status,
          totalPages: Math.max(1, payload.totalPages || 200),
          currentPage: Math.max(0, Math.min(payload.totalPages || 200, payload.currentPage || 0)),
          linkedGoalId: payload.linkedGoalId,
          whyRead: payload.whyRead,
          rating: payload.rating,
          highlights: [],
          startedAt: payload.status === 'READING' ? now : undefined,
          completedAt: payload.status === 'COMPLETED' ? now : undefined,
          createdAt: now,
          updatedAt: now,
        };
        persistDb((prev) => ({
          ...prev,
          books: [created, ...(prev.books || [])],
        }));
        showSternMessage(
          '📚 ĐÃ THÊM SÁCH VÀO THƯ PHÒNG',
          `"${created.title.split('\n')[0]}" đã được xếp vào kệ ${
            created.status === 'READING' ? 'Đang đọc' : 'Lưu đọc sau'
          }.`,
          'seal'
        );
      }
    },
    [persistDb, showSternMessage]
  );

  const handleDeleteBook = useCallback(
    (bookId: string) => {
      const target = (dbRef.current.books || []).find((b) => b.id === bookId);
      const others = (dbRef.current.books || []).filter((b) => b.id !== bookId);
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        books: (prev.books || []).filter((b) => b.id !== bookId),
      }));
      if (target?.coverImageUri && !others.some((b) => b.coverImageUri === target.coverImageUri)) {
        void desktopBridge.deleteBookAssetFile(target.coverImageUri);
      }
      if (target?.bookFileUri && !others.some((b) => b.bookFileUri === target.bookFileUri)) {
        void desktopBridge.deleteBookAssetFile(target.bookFileUri);
      }
    },
    [dbRef, persistDb]
  );

  const handleChangeBookStatus = useCallback(
    (bookId: string, status: BookStatus) => {
      const now = Date.now();
      soundEngine.playWoodenFish(0.7);
      persistDb((prev) => ({
        ...prev,
        books: (prev.books || []).map((b) => {
          if (b.id !== bookId) return b;
          return {
            ...b,
            status,
            currentPage: status === 'COMPLETED' ? b.totalPages : b.currentPage,
            startedAt: status === 'READING' && !b.startedAt ? now : b.startedAt,
            completedAt: status === 'COMPLETED' ? now : b.completedAt,
            updatedAt: now,
          };
        }),
      }));
    },
    [persistDb]
  );

  const handleRateBook = useCallback(
    (bookId: string, rating: 1 | 2 | 3 | 4 | 5) => {
      soundEngine.playWoodenFish(0.55);
      persistDb((prev) => ({
        ...prev,
        books: (prev.books || []).map((b) =>
          b.id === bookId ? { ...b, rating, updatedAt: Date.now() } : b
        ),
      }));
    },
    [persistDb]
  );

  const handleLogReadingSession = useCallback(
    (params: {
      bookId: string;
      newCurrentPage?: number;
      pagesDelta?: number;
      durationMins: number;
      note?: string;
      syncToTimeAudit: boolean;
      highlightNote?: string;
    }) => {
      const snapshotDb = dbRef.current;
      const targetBook = (snapshotDb.books || []).find((b) => b.id === params.bookId);
      if (!targetBook) return;
      const now = Date.now();
      const nextPage =
        params.newCurrentPage !== undefined
          ? Math.max(0, Math.min(targetBook.totalPages, Math.round(params.newCurrentPage)))
          : Math.max(
              0,
              Math.min(targetBook.totalPages, targetBook.currentPage + (params.pagesDelta || 0))
            );
      const pagesRead = Math.max(0, nextPage - targetBook.currentPage);
      const mins = Math.max(1, Math.round(params.durationMins || 15));
      const reachedEnd = nextPage >= targetBook.totalPages;

      const readingLog: BookReadingSessionLog = {
        id: `rlog-${now}-${Math.random().toString(36).slice(2, 5)}`,
        bookId: targetBook.id,
        date: todayStr,
        pagesRead,
        durationMins: mins,
        note: params.note,
        loggedAt: now,
      };

      const quickHighlight: BookHighlightNote | null =
        params.highlightNote && params.highlightNote.trim()
          ? {
              id: `bhl-${now}-${Math.random().toString(36).slice(2, 5)}`,
              content: params.highlightNote.trim(),
              page: nextPage > 0 ? nextPage : undefined,
              createdAt: now,
            }
          : null;

      const studyAuditLog: FocusSessionLogEntity | null = params.syncToTimeAudit
        ? {
            id: `flog-book-${now}-${Math.random().toString(36).slice(2, 5)}`,
            date: todayStr,
            startedAt: now - mins * 60000,
            endedAt: now,
            durationMins: mins,
            activityType: 'STUDY',
            goalId: targetBook.linkedGoalId,
            title: `📖 Đọc sách: ${targetBook.title.split('\n')[0]} (+${pagesRead} trang)`,
            source: 'MANUAL_LOG',
          }
        : null;

      // Check whether this reading session achieves the daily reading goal -> auto-tick matching Rituals!
      const projectedLogs = [readingLog, ...(snapshotDb.bookReadingLogs || [])];
      const projectedStats = computeReadingLibraryStats(
        { ...snapshotDb, bookReadingLogs: projectedLogs },
        todayStr
      );
      const preTickCheck = projectedStats.todayGoalReached
        ? autoTickReadingRitualsForDate(snapshotDb.ritualGroups, todayStr, now)
        : { nextRitualGroups: snapshotDb.ritualGroups || [], newlyTickedTitles: [] };

      soundEngine.playWoodblockStampSound();
      persistDb((prev) => {
        const nextReadingLogs = [readingLog, ...(prev.bookReadingLogs || [])];
        const nextStats = computeReadingLibraryStats(
          { ...prev, bookReadingLogs: nextReadingLogs },
          todayStr
        );
        const tickedRes = nextStats.todayGoalReached
          ? autoTickReadingRitualsForDate(prev.ritualGroups, todayStr, now)
          : { nextRitualGroups: prev.ritualGroups || [], newlyTickedTitles: [] };

        return {
          ...prev,
          books: (prev.books || []).map((b) =>
            b.id === targetBook.id
              ? {
                  ...b,
                  currentPage: nextPage,
                  status: reachedEnd ? 'COMPLETED' : 'READING',
                  highlights: quickHighlight
                    ? [quickHighlight, ...(b.highlights || [])]
                    : b.highlights || [],
                  startedAt: b.startedAt || now,
                  completedAt: reachedEnd ? now : b.completedAt,
                  updatedAt: now,
                }
              : b
          ),
          bookReadingLogs: nextReadingLogs,
          ritualGroups: tickedRes.nextRitualGroups,
          focusSessionLogs: studyAuditLog
            ? [studyAuditLog, ...(prev.focusSessionLogs || [])]
            : prev.focusSessionLogs || [],
        };
      });

      const ritualSuffix =
        preTickCheck.newlyTickedTitles.length > 0
          ? ` • ✨ Tự động tick Nghi Thức: "${preTickCheck.newlyTickedTitles.join(', ')}"!`
          : '';
      showSternMessage(
        reachedEnd
          ? '🏆 CHÚC MỪNG HOÀN THÀNH QUYỂN SÁCH!'
          : preTickCheck.newlyTickedTitles.length > 0
          ? '✨ ĐẠT MỤC TIÊU ĐỌC & TỰ TICK NGHI THỨC!'
          : '📖 ĐÃ GHI NHẬN PHIÊN ĐỌC SÁCH!',
        `+${pagesRead} trang (${nextPage}/${targetBook.totalPages}) • ${mins} phút${
          params.syncToTimeAudit ? ' (đã cộng Quỹ Thời Gian)' : ''
        }${ritualSuffix}`,
        'seal'
      );
    },
    [dbRef, todayStr, persistDb, showSternMessage]
  );

  const handleQuickCreateReadingRitual = useCallback(() => {
    const existing = findMatchingReadingRituals(dbRef.current, todayStr);
    if (existing.length > 0) {
      showSternMessage(
        '🔗 ĐÃ CÓ NGHI THỨC ĐỌC SÁCH',
        `Nghi thức "${existing[0].itemTitle}" đã được tự động liên kết với Thư Phòng Sách.`,
        'info'
      );
      return;
    }
    const now = Date.now();
    const alreadyReachedToday = computeReadingLibraryStats(dbRef.current, todayStr).todayGoalReached;
    const estMins = Math.max(5, Math.round(dbRef.current.readingDailyGoalMins || 20));
    const newItem = {
      id: `rcheck-read-${now}-${Math.random().toString(36).slice(2, 5)}`,
      title: 'Đọc sách mỗi ngày',
      completedDates: alreadyReachedToday ? { [todayStr]: now } : {},
      createdAt: now,
      estimatedMins: estMins,
    };
    soundEngine.playWoodblockStampSound();
    persistDb((prev) => ({
      ...prev,
      ritualGroups: [
        ...(prev.ritualGroups || []),
        {
          id: `rgroup-reading-${now}`,
          title: 'Thói quen đọc sách & tích lũy tri thức',
          subtitle: 'Tự động đánh dấu hoàn thành khi bạn đạt mục tiêu đọc trong Thư Phòng Sách',
          iconType: 'CUSTOM',
          items: [newItem],
          createdAt: now,
        },
      ],
    }));
    showSternMessage(
      '🔗 ĐÃ TẠO & LIÊN KẾT NGHI THỨC ĐỌC SÁCH!',
      alreadyReachedToday
        ? 'Đã thêm "Đọc sách mỗi ngày" vào Nghi Thức và tự tick xong hôm nay (do bạn đã đạt mục tiêu đọc)!'
        : 'Đã thêm "Đọc sách mỗi ngày" vào tab Nghi Thức. Từ nay mỗi khi đạt mục tiêu đọc ở Thư Phòng, hệ thống sẽ tự tick hoàn thành!',
      'seal'
    );
  }, [dbRef, todayStr, persistDb, showSternMessage]);

  const handleAddBookHighlight = useCallback(
    (bookId: string, content: string, page?: number, imageUris?: string[]) => {
      const clean = content.trim();
      const cleanImages = (imageUris || []).filter(Boolean);
      if (!clean && cleanImages.length === 0) return;
      const now = Date.now();
      const note: BookHighlightNote = {
        id: `bhl-${now}-${Math.random().toString(36).slice(2, 5)}`,
        content: clean || `📷 Ảnh chụp trang sách (${cleanImages.length} ảnh)`,
        page: page && page > 0 ? Math.round(page) : undefined,
        imageUris: cleanImages.length > 0 ? cleanImages : undefined,
        createdAt: now,
      };
      soundEngine.playWoodenFish(0.7);
      persistDb((prev) => ({
        ...prev,
        books: (prev.books || []).map((b) =>
          b.id === bookId
            ? { ...b, highlights: [note, ...(b.highlights || [])], updatedAt: now }
            : b
        ),
      }));
    },
    [persistDb]
  );

  const handleDeleteBookHighlight = useCallback(
    (bookId: string, highlightId: string) => {
      persistDb((prev) => ({
        ...prev,
        books: (prev.books || []).map((b) =>
          b.id === bookId
            ? { ...b, highlights: (b.highlights || []).filter((h) => h.id !== highlightId) }
            : b
        ),
      }));
    },
    [persistDb]
  );

  const handleUpdateReadingGoals = useCallback(
    (dailyPages: number, dailyMins: number) => {
      const pages = Math.max(1, Math.min(500, Math.round(dailyPages || 15)));
      const mins = Math.max(5, Math.min(300, Math.round(dailyMins || 20)));
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        readingDailyGoalPages: pages,
        readingDailyGoalMins: mins,
      }));
      showSternMessage(
        '🎯 ĐÃ CẬP NHẬT MỤC TIÊU ĐỌC SÁCH MỖI NGÀY',
        `Chỉ tiêu mới: ${pages} trang hoặc ${mins} phút mỗi ngày.`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleStartReadingPomodoro = useCallback(
    (book: BookEntity, mins: number = 25, opts?: { minimizeToCorner?: boolean }) => {
      const cleanName = book.title.split('\n')[0];
      const title = `📖 Đọc sách: ${cleanName}`;
      const existing = dbRef.current.dailyStrikes.find(
        (s) =>
          s.date === todayStr &&
          (s.linkedBookId === book.id || s.title === title) &&
          s.status !== 'COMPLETED'
      );
      if (existing) {
        const linkedExisting =
          existing.linkedBookId === book.id ? existing : { ...existing, linkedBookId: book.id };
        if (existing.linkedBookId !== book.id) {
          persistDb((prev) => ({
            ...prev,
            dailyStrikes: prev.dailyStrikes.map((s) =>
              s.id === existing.id ? { ...s, linkedBookId: book.id } : s
            ),
          }));
        }
        soundEngine.playTempleBell(0.8);
        if (opts?.minimizeToCorner) {
          enterFocusModeForStrike(linkedExisting, true);
          setIsFocusMinimized(true);
        } else {
          openFocusStrike(linkedExisting, true);
        }
        return;
      }
      const now = Date.now();
      const targetGoalId =
        book.linkedGoalId && dbRef.current.peakGoals.some((g) => g.id === book.linkedGoalId)
          ? book.linkedGoalId
          : SIDE_QUEST_GOAL_ID;
      const created: DailyStrikeTodoEntity = {
        id: `read-strike-${now}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: targetGoalId,
        date: todayStr,
        title,
        notes: `Tiếp tục đọc từ trang ${book.currentPage}/${book.totalPages}. Khi chốt hiệp Pomodoro, hệ thống sẽ tự bật ô hỏi nhanh số trang vừa đọc!`,
        activityType: 'STUDY',
        status: 'IN_PROGRESS',
        requiredPomodoroMins: Math.max(10, Math.min(120, Math.round(mins || 25))),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: false,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        linkedBookId: book.id,
        createdAt: now,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      if (opts?.minimizeToCorner) {
        enterFocusModeForStrike(created, true);
        setIsFocusMinimized(true);
      } else {
        openFocusStrike(created, true);
      }
    },
    [dbRef, todayStr, persistDb, openFocusStrike, enterFocusModeForStrike]
  );

  const handleCreateStrikeFromSlot = useCallback(
    (params: {
      goalId: string;
      title: string;
      notes?: string;
      pomodoroMins: number;
      scheduledTime?: string;
      enterFocusNow?: boolean;
    }) => {
      const clean = params.title.trim();
      if (!clean || !params.goalId) return;
      const goalsMap = new Map(dbRef.current.peakGoals.map((g) => [g.id, g]));
      const created: DailyStrikeTodoEntity = {
        id: `strike-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        goalId: params.goalId,
        date: todayStr,
        title: clean,
        notes: params.notes || '',
        activityType: inferTodoActivityType({ goalId: params.goalId, title: clean }, goalsMap),
        scheduledTime: params.scheduledTime,
        status: 'PENDING',
        requiredPomodoroMins: Math.max(5, Math.min(180, params.pomodoroMins || 25)),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: true,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: Date.now(),
      };
      soundEngine.playWoodenFish(0.65);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [created, ...prev.dailyStrikes],
      }));
      if (params.enterFocusNow) {
        soundEngine.playTempleBell(0.85);
        openFocusStrike(created, true);
      } else {
        showSternMessage(
          '⚔️ ĐÃ LÊN CÔNG PHÁ TỪ LỊCH TRÌNH AI!',
          `Đã thêm "${created.title}" vào danh sách Công Phá hôm nay.`,
          'seal'
        );
      }
    },
    [todayStr, persistDb, openFocusStrike, showSternMessage]
  );

  // Đợt 2: 1-Click Populate All Today's AI CLIMB Slots Into Daily Strikes
  const handlePopulateTodayFromSchedule = useCallback(() => {
    const plan = dbRef.current.climbingSchedulePlan;
    if (!plan || !Array.isArray(plan.days)) return;
    const todayDow = getDayOfWeekFromDateStr(todayStr);
    const dayObj = plan.days.find((d) => d.dayOfWeek === todayDow);
    if (!dayObj) return;

    const goalsMap = new Map(dbRef.current.peakGoals.map((g) => [g.id, g]));
    const climbSlots = dayObj.slots.filter((sl) => sl.kind === 'CLIMB' && sl.goalId && goalsMap.has(sl.goalId));
    if (climbSlots.length === 0) {
      showSternMessage(
        'HÔM NAY KHÔNG CÓ KHUNG LEO NÚI NÀO',
        'Ngày hôm nay trên lịch là ngày nghỉ / tổng kết hoặc chưa có Đỉnh Núi gắn vào.',
        'info'
      );
      return;
    }

    const existingToday = dbRef.current.dailyStrikes.filter((s) => s.date === todayStr);
    const toCreate: DailyStrikeTodoEntity[] = [];

    climbSlots.forEach((sl, idx) => {
      const timeRange = `${sl.startTime}-${sl.endTime}`;
      const alreadyExists = existingToday.some(
        (s) => s.goalId === sl.goalId && s.scheduledTime === timeRange
      );
      if (alreadyExists) return;
      const g = goalsMap.get(sl.goalId!);
      const title = sl.suggestedTask || `Công phá ${g?.title || sl.title}`;
      toCreate.push({
        id: `strike-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 5)}`,
        goalId: sl.goalId!,
        date: todayStr,
        title,
        notes: sl.notes || `Khởi tạo tự động từ Lịch AI (${timeRange})`,
        activityType: inferTodoActivityType({ goalId: sl.goalId!, title }, goalsMap),
        scheduledTime: timeRange,
        status: 'PENDING',
        requiredPomodoroMins: Math.max(5, Math.min(180, sl.pomodoroMins || 45)),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: true,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: Date.now() + idx,
      });
    });

    if (toCreate.length === 0) {
      soundEngine.playWoodenFish(0.6);
      showSternMessage(
        '✓ TOÀN BỘ LỊCH HÔM NAY ĐÃ CÓ TODO',
        'Mọi khung giờ leo núi hôm nay đều đã được tạo Todo Công Phá rồi!',
        'info'
      );
      return;
    }

    soundEngine.playWoodblockStampSound();
    persistDb((prev) => ({
      ...prev,
      dailyStrikes: [...toCreate.reverse(), ...prev.dailyStrikes],
    }));
    showSternMessage(
      `⚡ ĐÃ ĐỔ ${toCreate.length} TODO CÔNG PHÁ CHO HÔM NAY!`,
      'Tất cả các khung leo núi hôm nay đã sẵn sàng trong các Đỉnh Núi & Bảng Việc Cần Làm.',
      'seal'
    );
  }, [todayStr, persistDb, showSternMessage]);

  // Daily Briefing 60s Launchpad & Routine Runner Handlers
  const handleSetMitStrike = useCallback(
    (strikeId: string) => {
      soundEngine.playWoodenFish(0.65);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.date === todayStr ? { ...s, isMitToday: s.id === strikeId } : s
        ),
      }));
    },
    [todayStr, persistDb]
  );

  const handleQuickCreateMitStrike = useCallback(
    (goalId: string, title: string, requiredMins: number): string | null => {
      const clean = title.trim();
      if (!clean) return null;
      const targetGoalId =
        goalId ||
        dbRef.current.peakGoals.find((g) => !g.isCompleted)?.id ||
        dbRef.current.peakGoals[0]?.id;
      if (!targetGoalId) return null;

      const now = Date.now();
      const createdId = `strike-${now}-mit-${Math.random().toString(36).slice(2, 5)}`;
      const goalsMap = new Map(dbRef.current.peakGoals.map((g) => [g.id, g]));
      const created: DailyStrikeTodoEntity = {
        id: createdId,
        goalId: targetGoalId,
        date: todayStr,
        title: clean,
        notes: 'Nhiệm vụ trọng tâm MIT khởi tạo từ Hộp thoại Khởi Động Ngày Mới',
        activityType: inferTodoActivityType({ goalId: targetGoalId, title: clean }, goalsMap),
        status: 'PENDING',
        requiredPomodoroMins: Math.max(5, Math.min(180, Math.round(requiredMins || 25))),
        completedPomodoroMins: 0,
        pomodoroSessionsCount: 0,
        requiresPhoto: true,
        proofPhotoUri: null,
        proofPhotosList: [],
        proofAnalysis: null,
        createdAt: now,
        isMitToday: true,
      };
      lastCreatedMitRef.current = created;
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: [
          created,
          ...prev.dailyStrikes.map((s) => (s.date === todayStr ? { ...s, isMitToday: false } : s)),
        ],
      }));
      return createdId;
    },
    [dbRef, todayStr, persistDb]
  );

  const handleCompleteBriefing = useCallback(
    (params: {
      mitStrikeId?: string;
      mitTitle?: string;
      moodEnergy: 1 | 2 | 3 | 4 | 5;
      startFocusAfter?: boolean;
    }) => {
      const record: DailyBriefingRecord = {
        date: todayStr,
        completedAt: Date.now(),
        mitStrikeId: params.mitStrikeId,
        mitTitle: params.mitTitle,
        moodEnergy: params.moodEnergy,
        skipped: false,
      };
      soundEngine.playTempleBell(0.85);
      persistDb((prev) => ({
        ...prev,
        dailyBriefings: {
          ...(prev.dailyBriefings || {}),
          [todayStr]: record,
        },
        dailyStrikes: params.mitStrikeId
          ? prev.dailyStrikes.map((s) =>
              s.date === todayStr ? { ...s, isMitToday: s.id === params.mitStrikeId } : s
            )
          : prev.dailyStrikes,
      }));
      setBriefingManualOpen(false);
      setBriefingSkippedThisRun(true);

      if (params.startFocusAfter && params.mitStrikeId) {
        const found =
          dbRef.current.dailyStrikes.find((s) => s.id === params.mitStrikeId) ||
          (lastCreatedMitRef.current?.id === params.mitStrikeId ? lastCreatedMitRef.current : undefined);
        if (found) {
          openFocusStrike(found, true);
        }
      }
    },
    [todayStr, persistDb, dbRef, openFocusStrike]
  );

  const handleSkipBriefingToday = useCallback(() => {
    const record: DailyBriefingRecord = {
      date: todayStr,
      completedAt: Date.now(),
      skipped: true,
    };
    persistDb((prev) => ({
      ...prev,
      dailyBriefings: {
        ...(prev.dailyBriefings || {}),
        [todayStr]: record,
      },
    }));
    setBriefingManualOpen(false);
    setBriefingSkippedThisRun(true);
  }, [todayStr, persistDb]);

  const handleCompleteRoutineRunnerStep = useCallback(
    (groupId: string, itemId: string) => {
      soundEngine.playWoodenFish(0.7);
      const doneNow = Date.now();
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).map((g) =>
          g.id === groupId
            ? {
                ...g,
                items: g.items.map((x) => {
                  if (x.id !== itemId || x.completedDates?.[todayStr]) return x;
                  const nextMissed = x.missedDates ? { ...x.missedDates } : undefined;
                  if (nextMissed && nextMissed[todayStr]) {
                    delete nextMissed[todayStr];
                  }
                  return {
                    ...x,
                    completedDates: {
                      ...(x.completedDates || {}),
                      [todayStr]: doneNow,
                    },
                    missedDates: nextMissed,
                    consecutiveMisses: 0,
                  };
                }),
              }
            : g
        ),
      }));
    },
    [persistDb, todayStr]
  );

  const handleMarkRoutineStepNotApplicable = useCallback(
    (groupId: string, itemId: string) => {
      soundEngine.playWoodenFish(0.5);
      const now = Date.now();
      persistDb((prev) => ({
        ...prev,
        ritualGroups: (prev.ritualGroups || []).map((g) =>
          g.id === groupId
            ? {
                ...g,
                items: g.items.map((x) => {
                  if (x.id !== itemId) return x;
                  const nextDone = { ...(x.completedDates || {}) };
                  delete nextDone[todayStr];
                  const nextMissed = x.missedDates ? { ...x.missedDates } : undefined;
                  if (nextMissed && nextMissed[todayStr]) {
                    delete nextMissed[todayStr];
                  }
                  const nextActivated = x.activatedDates ? { ...x.activatedDates } : undefined;
                  if (nextActivated && nextActivated[todayStr]) {
                    delete nextActivated[todayStr];
                  }
                  return {
                    ...x,
                    completedDates: nextDone,
                    missedDates: nextMissed,
                    activatedDates: nextActivated,
                    skippedDates: {
                      ...(x.skippedDates || {}),
                      [todayStr]: { at: now },
                    },
                  };
                }),
              }
            : g
        ),
      }));
    },
    [persistDb, todayStr]
  );

  // Đợt 2: Save / Load / Delete Shift Schedule Profiles
  const handleSaveScheduleProfile = useCallback(
    (name: string) => {
      const plan = dbRef.current.climbingSchedulePlan;
      if (!plan) return;
      const cleanName = name.trim() || 'Mẫu lịch tuần';
      const profile: SavedScheduleProfile = {
        id: `sprof-${Date.now()}`,
        name: cleanName,
        savedAt: Date.now(),
        shiftMode: plan.shiftMode,
        dayShiftStartTime: plan.dayWorkStartTime || dayShiftStartTime,
        nightShiftStartTime: plan.nightWorkStartTime || nightShiftStartTime,
        plan: JSON.parse(JSON.stringify(plan)),
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        savedScheduleProfiles: [profile, ...(prev.savedScheduleProfiles || [])],
      }));
      showSternMessage(
        '📂 ĐÃ LƯU MẪU LỊCH THEO CA!',
        `Đã lưu mẫu "${cleanName}". Từ nay bạn có thể đổi sang lịch này chỉ với 1 click.`,
        'seal'
      );
    },
    [dayShiftStartTime, nightShiftStartTime, persistDb, showSternMessage]
  );

  const handleLoadScheduleProfile = useCallback(
    (profileId: string) => {
      const found = (dbRef.current.savedScheduleProfiles || []).find((p) => p.id === profileId);
      if (!found) return;
      soundEngine.playTempleBell(0.9);
      const parsedNight = parseShiftStartHM(found.nightShiftStartTime, 19);
      persistDb((prev) => ({
        ...prev,
        climbingSchedulePlan: JSON.parse(JSON.stringify(found.plan)),
        session: {
          ...prev.session,
          lawConfig: {
            ...getLawConfig(prev),
            workShiftMode: found.shiftMode,
            dayShiftStartTime: found.dayShiftStartTime,
            nightShiftStartTime: found.nightShiftStartTime,
            nightShiftStartHour: parsedNight.hour,
          },
        },
      }));
      showSternMessage(
        `📂 ĐÃ ÁP DỤNG MẪU: "${found.name}"`,
        `Đã chuyển sang Lịch Tuần + Ca ${
          found.shiftMode === 'NIGHT'
            ? `Đêm (${found.nightShiftStartTime})`
            : `Ngày (${found.dayShiftStartTime})`
        } & đồng bộ Luật Núi!`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleDeleteScheduleProfile = useCallback(
    (profileId: string) => {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        savedScheduleProfiles: (prev.savedScheduleProfiles || []).filter((p) => p.id !== profileId),
      }));
    },
    [persistDb]
  );

  // Smart Time Audit Manual Logging & Config Handlers
  const handleAddManualTimeLog = useCallback(
    (params: {
      date: string;
      activityType: TodoActivityType;
      title: string;
      durationMins: number;
    }) => {
      const cleanTitle = params.title.trim();
      if (!cleanTitle) return;
      const mins = Math.max(1, Math.min(1440, Math.round(params.durationMins || 30)));
      const now = Date.now();
      const entry: FocusSessionLogEntity = {
        id: `mlog-${now}-${Math.random().toString(36).slice(2, 6)}`,
        date: params.date || todayStr,
        startedAt: now - mins * 60000,
        endedAt: now,
        durationMins: mins,
        activityType: params.activityType,
        title: cleanTitle,
        source: 'MANUAL_LOG',
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        focusSessionLogs: [entry, ...(prev.focusSessionLogs || [])],
      }));
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      const durText = h > 0 ? `${h}h ${m}p (${mins} phút)` : `${mins} phút`;
      showSternMessage(
        '⏱️ ĐÃ GHI SỔ QUỸ THỜI GIAN',
        `Đã cộng +${durText} "${cleanTitle}" vào ngày ${entry.date}.`,
        'seal'
      );
    },
    [todayStr, persistDb, showSternMessage]
  );

  const handleDeleteTimeLog = useCallback(
    (logId: string) => {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => ({
        ...prev,
        focusSessionLogs: (prev.focusSessionLogs || []).filter((l) => l.id !== logId),
      }));
    },
    [persistDb]
  );

  const handleUpdateTimeAuditConfig = useCallback(
    (patch: Partial<TimeAuditConfig>) => {
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          timeAuditConfig: {
            ...(prev.session.timeAuditConfig || {}),
            ...patch,
          },
        },
      }));
    },
    [persistDb]
  );

  const handleConfirmWorkShift = useCallback(
    (record: DailyWorkShiftRecord) => {
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        dailyWorkShiftLogs: {
          ...(prev.dailyWorkShiftLogs || {}),
          [record.date]: record,
        },
      }));
      setDaemonStatus((prev) => (prev ? { ...prev, suggestedReturnHome: null } : prev));
      const durText = record.isDayOffNoWork
        ? '0h (Hôm nay nghỉ làm)'
        : `${formatDurationHM(record.workDurationMins)} (${record.workStartTime}${
            record.workEndTime ? ` → ${record.workEndTime}` : ''
          })`;
      showSternMessage(
        '🏠 ĐÃ CHỐT GIỜ ĐI LÀM & TÍNH QUỸ RẢNH',
        `Ngày ${record.date}: Đã ghi nhận thời gian đi làm ${durText}. Hệ thống đã tự động cập nhật realtime Quỹ Thời Gian Rảnh 24h.`,
        'seal'
      );
    },
    [persistDb, showSternMessage]
  );

  const handleClearWorkShift = useCallback(
    (dateStr: string) => {
      soundEngine.playWoodenFish(0.5);
      persistDb((prev) => {
        const next = { ...(prev.dailyWorkShiftLogs || {}) };
        delete next[dateStr];
        return {
          ...prev,
          dailyWorkShiftLogs: next,
        };
      });
    },
    [persistDb]
  );

  const pinnedOptimizationNotes = useMemo(() => {
    const all = db.optimizationNotes || [];
    return [...all].sort((a, b) => {
      if (Boolean(a.isPinned) !== Boolean(b.isPinned)) return a.isPinned ? -1 : 1;
      return (b.updatedAt || b.createdAt) - (a.updatedAt || a.createdAt);
    });
  }, [db.optimizationNotes]);

  const handleSaveQuickOptimizationNote = useCallback(
    (params: {
      title: string;
      content: string;
      category: OptimizationCategory;
      timeSavedHint?: string;
    }) => {
      const now = Date.now();
      const created: OptimizationNoteEntity = {
        id: `opt-${now}-${Math.random().toString(36).slice(2, 6)}`,
        title: params.title,
        content: params.content,
        category: params.category,
        goalId:
          focusedStrike &&
          !isStrikeSideQuest(focusedStrike) &&
          db.peakGoals.some((g) => g.id === focusedStrike.goalId)
            ? focusedStrike.goalId
            : undefined,
        timeSavedHint: params.timeSavedHint,
        isPinned: true,
        appliedCount: 0,
        createdAt: now,
        updatedAt: now,
      };
      soundEngine.playWoodblockStampSound();
      persistDb((prev) => ({
        ...prev,
        optimizationNotes: [created, ...(prev.optimizationNotes || [])],
      }));
      showSternMessage(
        '💡 ĐÃ LƯU Ý TƯỞNG VÀO SỔ BÍ KÍP!',
        `Đã lưu "${created.title}" vào Sổ Bí Kíp Tối Ưu.`,
        'seal'
      );
    },
    [focusedStrike, persistDb, showSternMessage]
  );

  const handleApplyOptimizationNote = useCallback(
    (note: OptimizationNoteEntity) => {
      soundEngine.playWoodenFish(0.75);
      const nextCount = (note.appliedCount || 0) + 1;
      persistDb((prev) => ({
        ...prev,
        optimizationNotes: (prev.optimizationNotes || []).map((n) =>
          n.id === note.id
            ? { ...n, appliedCount: nextCount, lastAppliedDate: todayStr, updatedAt: Date.now() }
            : n
        ),
      }));
      showSternMessage(
        '⚡ ĐÃ ÁP DỤNG BÍ KÍP TỐI ƯU!',
        `Đã ghi nhận áp dụng "${note.title}" (${nextCount} lần).`,
        'seal'
      );
    },
    [todayStr, persistDb, showSternMessage]
  );

  const focusIsSideQuest = focusedStrike ? isStrikeSideQuest(focusedStrike) : false;
  const focusContextTitle = focusIsSideQuest
    ? '🧹 Việc Vặt & Sinh Hoạt'
    : db.peakGoals.find((g) => g.id === focusedStrike?.goalId)?.title ||
      (focusedStrike && isStrikeBonusOffWindowTitle(focusedStrike.title)
        ? '⚡ Tranh Thủ Ngoài Quỹ'
        : focusedStrike?.goalId?.startsWith('CUSTOM::')
        ? '🎯 Quỹ Thời Gian Hôm Nay'
        : 'Đỉnh Núi đã xóa');

  const todayTimeAudit = useMemo(
    () => computeDayTimeAudit(db, todayStr, todayStr, nowTick, liveActiveSession),
    [db, todayStr, nowTick, liveActiveSession]
  );

  const isSurvivalDayToday = useMemo(() => isSurvivalDay(db, todayStr), [db, todayStr]);
  const hasRecentViolationTodayOrYesterday = useMemo(() => {
    const yesterdayStr = shiftDateStr(todayStr, -1);
    return (db.violations || []).some(
      (v) => v.date === todayStr || v.date === yesterdayStr
    );
  }, [db.violations, todayStr]);

  const shouldShowDailyBriefing =
    briefingManualOpen ||
    (activeSuperApp === 'MONK' &&
      dbLoaded &&
      !briefingSkippedThisRun &&
      !db.dailyBriefings?.[todayStr] &&
      db.peakGoals.length > 0 &&
      !focusedStrikeId &&
      !interruptedSession &&
      !lawVerdict &&
      !ceremonyScroll);

  // Smart Post-Work Anti-Idle Pomodoro Reminder
  useEffect(() => {
    if (pomoRunning) {
      markLocalPomoActivity(Date.now());
      if (pomoReminderModalOpen) {
        setPomoReminderModalOpen(false);
      }
    } else if (prevPomoRunningRef.current) {
      markLocalPomoActivity(Date.now());
    }
    prevPomoRunningRef.current = pomoRunning;
  }, [pomoRunning, pomoReminderModalOpen, markLocalPomoActivity]);

  const pomoIdleConfig = useMemo(() => getPomoIdleReminderConfig(db), [db]);
  const pomoIdleStatus = useMemo(
    () =>
      evaluatePomoIdleReminderStatus({
        db,
        nowMs: Math.max(nowTick, lastLocalPomoRemindedMs, lastLocalPomoActivityMs),
        isPomoRunning: pomoRunning,
        isOnBreak: breakSecondsLeft !== null,
        isRoutineRunning: Boolean(routineRunnerSteps && routineRunnerSteps.length > 0),
        lastActivityOverrideMs: lastLocalPomoActivityMs,
        lastRemindedAtMs: lastLocalPomoRemindedMs,
        fallbackStartMs: appMountAtMsRef.current,
      }),
    [
      db,
      nowTick,
      pomoRunning,
      breakSecondsLeft,
      routineRunnerSteps,
      lastLocalPomoActivityMs,
      lastLocalPomoRemindedMs,
    ]
  );

  useEffect(() => {
    if (
      !dbLoaded ||
      !pomoIdleStatus.shouldTriggerNow ||
      pomoReminderModalOpen ||
      isFocusFullScreen ||
      shouldShowDailyBriefing ||
      Boolean(ceremonyScroll) ||
      Boolean(lawVerdict) ||
      Boolean(interruptedSession)
    ) {
      return;
    }
    const now = Date.now();
    // Belt-and-suspenders cooldown guard: never re-open immediately after user dismissed or already reminded
    if (
      lastLocalPomoRemindedMsRef.current > 0 &&
      now - lastLocalPomoRemindedMsRef.current < pomoIdleConfig.intervalMins * 60000
    ) {
      return;
    }
    markLocalPomoReminded(now);
    setPomoReminderModalOpen(true);
    if (pomoIdleConfig.playSoundAlert !== false) {
      soundEngine.playTempleBell(0.65);
    }
  }, [
    dbLoaded,
    pomoIdleStatus.shouldTriggerNow,
    pomoReminderModalOpen,
    isFocusFullScreen,
    shouldShowDailyBriefing,
    ceremonyScroll,
    lawVerdict,
    interruptedSession,
    pomoIdleConfig.playSoundAlert,
    pomoIdleConfig.intervalMins,
    markLocalPomoReminded,
  ]);

  const handleUpdatePomoIdleConfig = useCallback(
    (patch: Partial<PomoIdleReminderConfig>) => {
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          pomoIdleReminderConfig: {
            ...getPomoIdleReminderConfig(prev),
            ...patch,
          },
        },
      }));
    },
    [persistDb]
  );

  const handleSnoozePomoIdle = useCallback(
    (mins: number, untilEndOfShift: boolean = false) => {
      const now = Date.now();
      const snoozedUntilMs = untilEndOfShift
        ? getShiftEndOfDayMs(todayStr, activeShiftMode, nightShiftStartTime)
        : now + Math.max(5, Math.min(480, Math.round(mins || 30))) * 60000;
      soundEngine.playWoodenFish(0.55);
      markLocalPomoReminded(now);
      setPomoReminderModalOpen(false);
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          pomoIdleReminderConfig: {
            ...getPomoIdleReminderConfig(prev),
            snoozedUntilMs,
          },
        },
      }));
      void desktopBridge.sendPomoReminderAction({
        action: 'SNOOZE',
        mins,
        untilEndOfShift,
      });
      showSternMessage(
        untilEndOfShift
          ? '🌙 ĐÃ TẠM TẮT NHẮC POMODORO ĐẾN HẾT CA'
          : `☕ ĐÃ HOÃN NHẮC POMODORO ${mins} PHÚT`,
        untilEndOfShift
          ? 'Hệ thống sẽ không nhắc lại cho đến khi bước sang ngày/ca mới.'
          : `Hệ thống sẽ tự động nhắc lại sau ${mins} phút nếu bạn vẫn chưa chạy Pomodoro.`,
        'info'
      );
    },
    [todayStr, activeShiftMode, nightShiftStartTime, persistDb, showSternMessage, markLocalPomoReminded]
  );

  const handleDismissPomoReminder = useCallback(() => {
    markLocalPomoReminded(Date.now());
    setPomoReminderModalOpen(false);
    void desktopBridge.sendPomoReminderAction({ action: 'DISMISS' });
  }, [markLocalPomoReminded]);

  const handleBackfillForgottenPomoTime = useCallback(
    (params: { activityType: TodoActivityType; title: string; durationMins: number }) => {
      handleAddManualTimeLog({
        date: todayStr,
        activityType: params.activityType,
        title: params.title,
        durationMins: params.durationMins,
      });
      const now = Date.now();
      markLocalPomoActivity(now);
      markLocalPomoReminded(now);
      setPomoReminderModalOpen(false);
      void desktopBridge.sendPomoReminderAction({ action: 'DISMISS' });
    },
    [handleAddManualTimeLog, todayStr, markLocalPomoActivity, markLocalPomoReminded]
  );

  const longestStreak = useMemo(
    () => computeHistoricalLongestStreak(db),
    [db.session.longestStreak, db.session.currentStreak, db.violations]
  );

  const ritualThresholdPct = lawConfig.ritualPassThresholdPct ?? 70;
  const ritualNeglectSummary = useMemo(
    () => computeAllRitualNeglectStats(db, todayStr, lawConfig),
    [db, todayStr, lawConfig]
  );
  const ritualAtRiskCount = ritualNeglectSummary.willViolateTodayItems.length;
  const ritualsRemainingToday = Math.max(
    0,
    ritualStatsToday.totalItems - ritualStatsToday.completedItems
  );
  const ritualUrgentLevel: 'none' | 'red' | 'amber' =
    ritualAtRiskCount > 0
      ? 'red'
      : ritualsRemainingToday === 0
      ? 'none'
      : ritualStatsToday.pct < ritualThresholdPct
      ? 'red'
      : 'amber';
  const unifiedUrgentLevel: 'none' | 'red' | 'amber' =
    unifiedSummary.allClimbPendingCount > 0
      ? 'red'
      : unifiedSummary.allSideQuestPendingCount > 0
      ? 'amber'
      : 'none';
  const readingNeedsToday = readingStats.readingCount > 0 && !readingStats.todayGoalReached;

  return (
    <div
      className={`monk-app-shell ${isFocusFullScreen ? 'fullscreen-todo-mode' : ''} ${
        db.session.reduceMotion ? 'reduce-motion-on' : ''
      }`}
    >
      <ShanshuiCanvasBg
        isMonkModeOn={false}
        isLockScreenView={false}
        reduceMotion={Boolean(db.session.reduceMotion)}
        streakDays={db.session.currentStreak || 0}
        isFocusing={Boolean(focusedStrike)}
        isOvertimeFlow={Boolean(
          focusedStrike &&
            ((timerMode === 'POMODORO' && overtimeSeconds > 0) ||
              (timerMode === 'FLOWTIME' && flowElapsedSeconds >= 45 * 60))
        )}
        hasRecentViolation={hasRecentViolationTodayOrYesterday}
        isSurvivalDayToday={isSurvivalDayToday}
      />

      {/* Stern Toast Banner */}
      {sternToast && (
        <div className={`stern-toast-banner toast-${sternToast.type}`}>
          <div className="stern-toast-content">
            <AlertTriangle size={20} />
            <div>
              <strong>{sternToast.title}</strong>
              <p>{sternToast.message}</p>
            </div>
          </div>
          <button type="button" className="stern-toast-close" onClick={() => setSternToast(null)}>
            Đã rõ
          </button>
        </div>
      )}

      {/* Crash-Safe Interrupted Focus Session Recovery Banner */}
      {interruptedSession && !isFocusFullScreen && (
        <div className="crash-recovery-banner">
          <div className="offline-catchup-body">
            <History size={22} color="#4dd0e1" />
            <div>
              <strong>
                🛡️ PHÁT HIỆN PHIÊN TẬP TRUNG ĐANG CHẠY DỞ KHI ĐÓNG APP (
                {interruptedSession.snapshot.timerMode === 'FLOWTIME'
                  ? 'FLOWTIME'
                  : interruptedSession.snapshot.overtimeStartMs ||
                    interruptedSession.snapshot.overtimeBaseSecs > 0
                  ? 'VƯỢT GIỜ FLOW'
                  : 'POMODORO'}
                )
              </strong>
              <p>
                Todo: <strong>{interruptedSession.strike.title}</strong> &bull; Đã tích lũy:{' '}
                <strong>
                  {String(Math.floor(interruptedSession.recoveredElapsedSecs / 60)).padStart(
                    2,
                    '0'
                  )}
                  :{String(interruptedSession.recoveredElapsedSecs % 60).padStart(2, '0')}
                </strong>{' '}
                (
                {Math.max(1, Math.round(interruptedSession.recoveredElapsedSecs / 60))} phút).
              </p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zen-btn zen-btn-primary"
              onClick={handleResumeInterruptedSession}
            >
              ▶ Tiếp tục phiên
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={handleCommitInterruptedSession}
            >
              ✅ Lưu {Math.max(1, Math.round(interruptedSession.recoveredElapsedSecs / 60))}p vào lịch sử
            </button>
            <button
              type="button"
              className="stern-toast-close"
              onClick={handleDiscardInterruptedSession}
            >
              Bỏ qua
            </button>
          </div>
        </div>
      )}

      {/* Offline Catch-Up Banner */}
      {db.session.pendingOfflineReport && !isFocusFullScreen && (
        <div
          className={`offline-catchup-banner ${
            db.session.pendingOfflineReport.missedDeadlineWhileOffline ||
            db.session.pendingOfflineReport.missedDates.length > 0
              ? 'is-violation'
              : 'is-info'
          }`}
        >
          <div className="offline-catchup-body">
            <Cpu size={22} />
            <div>
              <strong>
                {db.session.pendingOfflineReport.missedDeadlineWhileOffline
                  ? '⏰ PHÁT HIỆN TẮT MÁY TRƯỚC GIỜ CHỐT SỔ — ĐÃ TỰ ĐỘNG XÉT DUYỆT BÙ!'
                  : '🛡️ BÁO CÁO ĐỐI SOÁT THỜI GIAN CHẠY NỀN'}
              </strong>
              <p>{db.session.pendingOfflineReport.summary}</p>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="zen-btn zen-btn-outline"
              onClick={() => setViolationModalOpen(true)}
            >
              Xem Sổ Án
            </button>
            <button
              type="button"
              className="stern-toast-close"
              onClick={() =>
                persistDb((prev) => ({
                  ...prev,
                  session: { ...prev.session, pendingOfflineReport: null },
                }))
              }
            >
              Đã hiểu & Xác nhận
            </button>
          </div>
        </div>
      )}

      {/* SUPER APP SWITCHER BAR (ALL-IN-ONE OS DOCK) */}
      {!isFocusFullScreen && (
        <div className="super-app-switcher-bar" role="navigation" aria-label="Chuyển đổi Mini-App trong Super App">
          <div className="super-app-brand-chip">
            <span className="super-app-orb">⚡</span>
            <strong>SUPER APP</strong>
            <span className="super-app-sub">ALL-IN-ONE</span>
          </div>

          <div className="super-app-tabs">
            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'MONK' ? 'is-active is-monk' : ''}`}
              onClick={() => handleSwitchSuperApp('MONK')}
              title="Lên Núi (Monk Mode — Kỷ luật, Công phá, Pomodoro, Nghi thức, Luật núi) • Phím tắt Alt+1"
            >
              <Mountain size={15} />
              <span className="super-app-tab-name">Lên Núi (Monk)</span>
              <span className="super-app-tab-pill">
                {focusedStrike && pomoRunning
                  ? `🔥 ${String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:${String(
                      pomoSecondsLeft % 60
                    ).padStart(2, '0')}`
                  : `🔥 ${db.session.currentStreak}d`}
              </span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'CHINESE' ? 'is-active is-chinese' : ''}`}
              onClick={() => handleSwitchSuperApp('CHINESE')}
              title="Huáyǔ Hub (华语枢纽 — Cẩm nang học Tiếng Trung All-in-One) • Phím tắt Alt+2"
            >
              <Languages size={15} />
              <span className="super-app-tab-name">Huáyǔ Hub (Tiếng Trung)</span>
              <span className="super-app-tab-pill">⭐ {huayuHubData.favorites.length}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'TOOLS' ? 'is-active is-tools' : ''}`}
              onClick={() => handleSwitchSuperApp('TOOLS')}
              title="Trạm Tiện Ích Đa Năng (Chuyển Đổi Tiền Tệ Live + Biểu Đồ Tỷ Giá 1D→2Y...) • Phím tắt Alt+3"
            >
              <Wrench size={15} />
              <span className="super-app-tab-name">Tiện Ích</span>
              <span className="super-app-tab-pill">{toolsUsdVndPill}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'NOTES' ? 'is-active is-notes' : ''}`}
              onClick={() => handleSwitchSuperApp('NOTES')}
              title="MindVault — Sổ Ghi Chú, Nhật Ký, Kho Tư Duy & Mẹo/Bí Kíp/Ý Tưởng • Phím tắt Alt+4"
            >
              <NotebookPen size={15} />
              <span className="super-app-tab-name">Ghi Chú &amp; Tư Duy</span>
              <span className="super-app-tab-pill">📝 {notesTotalCount}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'VAULT' ? 'is-active is-vault' : ''}`}
              onClick={() => handleSwitchSuperApp('VAULT')}
              title="Két Mật Khẩu Zero-Knowledge (AES-256-GCM • Tự điền trình duyệt Chrome/Edge • 2FA TOTP) • Phím tắt Alt+5"
            >
              <KeyRound size={15} />
              <span className="super-app-tab-name">Két Mật Khẩu</span>
              <span className="super-app-tab-pill">
                {db.passwordVault ? `🔒 ${db.passwordVault.itemCountHint ?? 0}` : '🔒 Mới'}
              </span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'FITNESS' ? 'is-active is-fitness' : ''}`}
              onClick={() => handleSwitchSuperApp('FITNESS')}
              title="Body Forge — Thể Hình 11 Nhóm Cơ (Bản đồ giải phẫu 2 mặt • Insight cơ sinh học • Phòng tập & Kiểm toán 11 nhóm cơ) • Phím tắt Alt+6"
            >
              <Dumbbell size={15} />
              <span className="super-app-tab-name">Thể Hình 11 Cơ</span>
              <span className="super-app-tab-pill">{fitnessTabPill}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'BRAIN' ? 'is-active is-brain' : ''}`}
              onClick={() => handleSwitchSuperApp('BRAIN')}
              title="MindSharp — Luyện Não Khoa Học (Tính nhẩm siêu tốc • Dual N-Back • Stroop • Chuyển ngữ cảnh • Logic & Trí nhớ) • Phím tắt Alt+7"
            >
              <Brain size={15} />
              <span className="super-app-tab-name">Luyện Não</span>
              <span className="super-app-tab-pill">{brainTabPill}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'CAPTURE' ? 'is-active is-capture' : ''}`}
              onClick={() => handleSwitchSuperApp('CAPTURE')}
              title="SparkStream — Hộp Bắt Sóng & Ghi Nhớ Thông Minh (Thay thế tự nhắn Zalo: dán ảnh Ctrl+V, link Facebook/YouTube, nối ghi chú & Góc Nhớ Lại) • Phím tắt Alt+8"
            >
              <Zap size={15} />
              <span className="super-app-tab-name">Hộp Bắt Sóng</span>
              <span className="super-app-tab-pill">{captureTabPill}</span>
            </button>

            <button
              type="button"
              className={`super-app-tab ${activeSuperApp === 'TRANSLATE' ? 'is-active is-translate' : ''}`}
              onClick={() => {
                handleSwitchSuperApp('TRANSLATE');
                setTranslateFocusNonce((n) => n + 1);
              }}
              title="Dịch Nhanh (Google Dịch 5 Ngôn Ngữ: Trung • Anh • Việt • Nhật • Hàn — Tự nhận diện, Pinyin/Romaji, Từ điển & Phát âm chuẩn) • Phím tắt Alt+9"
            >
              <Globe size={15} />
              <span className="super-app-tab-name">Dịch Nhanh</span>
              <span className="super-app-tab-pill">{translateTabPill}</span>
            </button>
          </div>

          <div className="super-app-right-meta">
            {focusedStrike && activeSuperApp !== 'MONK' && (
              <button
                type="button"
                className="super-app-pomo-return-pill"
                onClick={handleReturnToFocusChamber}
                title="Quay thẳng lại Phòng Tập Trung của phiên Pomodoro đang chạy"
              >
                <span className={`pinned-live-dot ${pomoRunning ? 'running' : 'paused'}`} />
                <span>Mở phiên Pomodoro</span>
              </button>
            )}

            <button
              type="button"
              className={`super-app-shield-pill ${
                shouldEnforceStreamShield
                  ? 'is-active-shield'
                  : detectedStreamApps.length > 0 && streamShieldMode === 'AUTO'
                  ? 'is-stream-detected'
                  : streamShieldMode === 'ALWAYS'
                  ? 'is-always'
                  : streamShieldMode === 'OFF'
                  ? 'is-off'
                  : ''
              }`}
              onClick={cycleStreamShieldMode}
              title={
                shouldEnforceStreamShield
                  ? isNativeStreamShield
                    ? `ĐANG CHE ĐEN TRÊN STREAM (${detectedStreamApps.map((a) => a.processName).join(', ') || 'Luôn bật 24/7'}) — Mắt bạn thấy rõ, OBS/Discord/Meet thấy đen thui! Bấm để đổi chế độ.`
                    : `ĐANG PHỦ MÀN ĐEN BẢO VỆ (${detectedStreamApps.map((a) => a.processName).join(', ') || 'Luôn bật'}) — Bấm để đổi chế độ.`
                  : detectedStreamApps.length > 0
                  ? `Phát hiện đang mở: ${detectedStreamApps.map((a) => a.processName).join(', ')} • Nếu chuyển sang Két Mật Khẩu sẽ tự động che đen trên Stream! Bấm để đổi chế độ.`
                  : 'Lá Chắn Chống Lộ Live Stream cho Két Mật Khẩu (Bấm đổi: Tự động → Luôn bật 24/7 → Tắt)'
              }
            >
              {shouldEnforceStreamShield ? (
                <ShieldCheck size={13} />
              ) : detectedStreamApps.length > 0 && streamShieldMode !== 'OFF' ? (
                <ShieldAlert size={13} />
              ) : (
                <ShieldCheck size={13} />
              )}
              <span>
                {!isNativeStreamShield && streamDaemonOutdated
                  ? '⚠️ Cần mở lại app để bật Shield'
                  : shouldEnforceStreamShield
                  ? isNativeStreamShield
                    ? '🛡️ Đen trên Stream'
                    : '🛡️ Đang che đen'
                  : detectedStreamApps.length > 0 && streamShieldMode === 'AUTO'
                  ? `🎥 Đang Stream (${detectedStreamApps[0].processName})`
                  : streamShieldMode === 'ALWAYS'
                  ? '🛡️ Shield 24/7'
                  : streamShieldMode === 'OFF'
                  ? 'Shield: Tắt'
                  : '🛡️ Stream Shield'}
              </span>
            </button>

            {isNativeStreamShield && isSensitiveSuperApp && (
              <button
                type="button"
                className="super-app-shot-pill"
                onClick={() => void handleSafeAppScreenshot()}
                title="Chụp ảnh màn hình giao diện này (rõ nét vào Clipboard + file PNG ngay cả khi Stream đang bị che đen!) • Phím tắt Ctrl+Shift+S"
              >
                <Camera size={13} />
                <span>Chụp ảnh</span>
              </button>
            )}

            <button
              type="button"
              className={`super-app-refresh-pill ${availableUpdateInfo ? 'has-update' : ''} ${
                isHardReloading ? 'is-reloading' : ''
              }`}
              onClick={handleHardRefreshApp}
              title={
                availableUpdateInfo
                  ? `Phát hiện bản cập nhật mới v${availableUpdateInfo.version}! Bấm hoặc nhấn F5 để nạp giao diện mới ngay lập tức (không cần tắt app).${
                      availableUpdateInfo.serverNeedsRestart
                        ? ' (Lưu ý: Server nền cũng có thay đổi — khởi động lại 1 lần từ System Tray nếu cần kích hoạt tính năng server mới.)'
                        : ''
                    }`
                  : 'Làm mới ứng dụng & nạp phiên bản build mới nhất ngay (Phím tắt F5 hoặc Ctrl+R — tự lưu dữ liệu trước khi tải lại)'
              }
            >
              <RefreshCw size={13} className={isHardReloading ? 'spin-icon' : ''} />
              <span>
                {isHardReloading
                  ? 'Đang nạp...'
                  : availableUpdateInfo
                  ? `✨ Bản mới v${availableUpdateInfo.version} • F5`
                  : 'F5'}
              </span>
            </button>

            <span className="super-app-hotkey-hint" title="Phím tắt chuyển nhanh giữa 9 ứng dụng">
              Alt + 1..9
            </span>
          </div>
        </div>
      )}

      {/* ZONE 1: GLOBAL APP CHROME (TOP HEADER + NAVIGATION RAIL — MONK MINI-APP) */}
      {!isFocusFullScreen && activeSuperApp === 'MONK' && (
        <div className={`app-global-chrome ${headerCompact ? 'is-compact-header' : ''}`}>
          {headerCompact ? (
            <header className="monk-compact-header">
              <div className="compact-header-left">
                <button
                  type="button"
                  className="compact-brand-btn"
                  onClick={() => {
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('GOALS_LIST');
                  }}
                  title="Về Danh Sách Các Đỉnh Núi"
                >
                  <span className="compact-brand-seal">山</span>
                  <strong>LÊN NÚI</strong>
                </button>

                <span className="compact-divider" />

                <span className="compact-date-chip">
                  <Calendar size={12} color="#7DBFA8" />
                  <strong>{displayDateVn}</strong>
                  <span className="compact-muted">• còn {timeLeftToday.label}</span>
                </span>

                <button
                  type="button"
                  className={`header-audit-pill ${
                    todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG'
                      ? 'is-awaiting'
                      : todayTimeAudit.wastedMins >= 150
                      ? 'has-waste'
                      : 'is-clean'
                  }`}
                  onClick={() => {
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('TIME_AUDIT');
                  }}
                  title="Mở Bảng Kiểm Toán Quỹ Thời Gian"
                >
                  <PieChart size={12} />
                  {todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG' ? (
                    <span>Chờ chốt tan ca</span>
                  ) : (
                    <span>
                      Hiệu suất <strong>{todayTimeAudit.utilizationPct}%</strong> • Lãng phí{' '}
                      <strong>{todayTimeAudit.wastedMins}p</strong>
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="header-cmd-pill header-sleep-pill"
                  onClick={() => {
                    soundEngine.playWoodenFish(0.6);
                    setSleepModalOpen(true);
                  }}
                  title="Chỉnh nhanh giờ ngủ"
                >
                  <Moon size={12} color="#ce93d8" />
                  <span>
                    Ngủ: <strong>{formatDurationHM(todayTimeAudit.budgetBreakdown.sleepMins)}</strong>
                  </span>
                </button>

                {(pomoIdleStatus.activeMonitoring ||
                  pomoIdleStatus.suppressReason === 'SNOOZED') && (
                  <button
                    type="button"
                    className={`header-cmd-pill pomo-idle-header-pill ${
                      pomoIdleStatus.suppressReason === 'SNOOZED'
                        ? 'is-snoozed'
                        : pomoIdleStatus.idleMins >= Math.round(pomoIdleStatus.intervalMins * 0.7)
                        ? 'is-urgent'
                        : ''
                    }`}
                    onClick={() => {
                      soundEngine.playWoodenFish(0.6);
                      setPomoReminderModalOpen(true);
                    }}
                  >
                    <BellRing size={12} />
                    <span>
                      {pomoIdleStatus.suppressReason === 'SNOOZED'
                        ? `Hoãn (${pomoIdleStatus.minsUntilNextReminder}p)`
                        : `Chưa Pomo: ${pomoIdleStatus.idleMins}/${pomoIdleStatus.intervalMins}p`}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className={`header-cmd-pill ${
                    todayJournalStatus.needsJournalToday
                      ? 'header-pill-urgent-amber'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? 'header-pill-journal-done'
                      : ''
                  }`}
                  onClick={() => handleOpenReflectionJournal()}
                  title={
                    todayJournalStatus.needsJournalToday
                      ? 'Nhắc nhở: Hôm nay bạn chưa viết Tự Vấn (không tính vi phạm) — bấm để vào viết ngay!'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? 'Hôm nay đã viết Tự Vấn ✓'
                      : 'Mở màn hình Viết Tự Vấn'
                  }
                >
                  <Edit3 size={12} />
                  <span>
                    {todayJournalStatus.needsJournalToday
                      ? 'Chưa Tự Vấn'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? 'Tự Vấn ✓'
                      : 'Tự Vấn'}
                  </span>
                </button>
              </div>

              <div className="compact-header-right">
                <button
                  type="button"
                  className="header-cmd-pill"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Tìm nhanh toàn app (Ctrl+K)"
                >
                  <Search size={12} />
                  <span>Ctrl+K</span>
                </button>

                <button
                  type="button"
                  className="compact-streak-pill"
                  onClick={() => {
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('LAWS');
                  }}
                  title={`Chuỗi hiện tại: ${db.session.currentStreak} ngày • Kỷ lục dài nhất lịch sử: ${longestStreak} ngày — bấm xem Luật Núi`}
                >
                  <Flame size={13} color="#ff9800" />
                  <strong>{db.session.currentStreak}d</strong>
                  <span className="compact-streak-sep">•</span>
                  <Trophy size={11} color="#f0c878" />
                  <span className="compact-streak-best-num">{longestStreak}d</span>
                </button>

                <button
                  type="button"
                  className={`compact-vio-pill ${
                    db.session.violationCount > 0 ? 'has-vio' : 'clean'
                  }`}
                  onClick={() => setViolationModalOpen(true)}
                  title="Xem Sổ Án Vi Phạm & Luật Núi"
                >
                  {db.session.violationCount > 0 ? (
                    <ShieldAlert size={13} />
                  ) : (
                    <ShieldCheck size={13} />
                  )}
                  <span>{db.session.violationCount} VP</span>
                </button>

                <button
                  type="button"
                  className="header-collapse-btn"
                  onClick={toggleHeaderCompact}
                  title="Mở rộng thanh đầu trang đầy đủ (Tâm niệm & Trạng thái Luật)"
                >
                  <span>Mở rộng</span>
                  <ChevronDown size={13} />
                </button>
              </div>
            </header>
          ) : (
            <header className="monk-top-header v3-top-header">
          <div
            className="brand-identity"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              setSelectedGoalId(null);
              if (focusedStrikeId) setIsFocusMinimized(true);
              setOuterTab('GOALS_LIST');
            }}
          >
            <div className="brand-seal-icon">山</div>
            <div>
              <div className="brand-subtitle">HỆ THỐNG PHÁT TRIỂN BẢN THÂN & KỶ LUẬT THÉP</div>
              <h1 className="brand-title">LÊN NÚI (ASCEND THE MOUNTAIN)</h1>
              <div
                style={{
                  display: 'flex',
                  gap: 8,
                  marginTop: 8,
                  flexWrap: 'wrap',
                  alignItems: 'center',
                }}
              >
                <span className="time-window-pill">
                  ⛰️ {db.peakGoals.length} Đỉnh Núi &bull; ⚔️ {globalStats.totalCompletedTodos}{' '}
                  Todo đã xong ({globalStats.totalPomoHours}h Pomodoro)
                </span>
                <span
                  className={`daemon-live-pill ${daemonStatus?.ok ? 'online' : 'offline'}`}
                  title={
                    daemonStatus?.ok
                      ? `Trình chạy nền đang bảo vệ kỷ luật (PID ${daemonStatus.pid || '-'})`
                      : 'Đang mở dạng trình duyệt tĩnh (khuyên chạy qua script để kích hoạt chạy nền 24/7)'
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('SETTINGS');
                  }}
                >
                  <Cpu size={12} />
                  <span>{daemonStatus?.ok ? 'Chạy nền 24/7: BẬT' : 'Chưa bật trình nền'}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="hero-vow-banner">
            <div className="hero-vow-top-row">
              <div className="hero-vow-tag">
                <Sparkles size={14} color="#f0c878" />
                <span>TÂM NIỆM SỐNG — KHÔNG ĐỂ MỘT GIÂY PHÚT NÀO LÃNG PHÍ</span>
              </div>

              <div className="hero-datetime-box">
                <div className="hero-calendar-date">
                  <Calendar size={15} color="#7DBFA8" />
                  <span>
                    Hôm nay: <strong style={{ color: '#F6F4EE' }}>{displayDateVn}</strong>
                  </span>
                </div>

                <button
                  type="button"
                  className={`shift-mode-pill ${
                    activeShiftMode === 'NIGHT' ? 'night-shift' : 'day-shift'
                  }`}
                  onClick={() =>
                    handleSwitchWorkShift(activeShiftMode === 'NIGHT' ? 'DAY' : 'NIGHT')
                  }
                  title={`Đang áp dụng: ${
                    activeShiftMode === 'NIGHT'
                      ? `Ca Đêm (vào ca ${nightShiftStartTime} – chốt ${nightShiftStartTime} hôm sau)`
                      : `Ca Ngày (vào ca ${dayShiftStartTime} – chốt 23:59)`
                  }. Bấm để chuyển đổi ca.`}
                >
                  {activeShiftMode === 'NIGHT' ? (
                    <>
                      <Moon size={13} color="#f0c878" />
                      <span>Ca Đêm (vào {nightShiftStartTime})</span>
                    </>
                  ) : (
                    <>
                      <Sun size={13} color="#ffb74d" />
                      <span>Ca Ngày (vào {dayShiftStartTime})</span>
                    </>
                  )}
                </button>

                <span className="hero-deadline-hint">
                  Hạn chót: <strong>{timeLeftToday.deadlineTitle}</strong> (còn {timeLeftToday.label})
                </span>

                <button
                  type="button"
                  className={`header-audit-pill ${
                    todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG'
                      ? 'is-awaiting'
                      : todayTimeAudit.wastedMins >= 150
                      ? 'has-waste'
                      : 'is-clean'
                  }`}
                  onClick={() => {
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('TIME_AUDIT');
                  }}
                  title="Bấm để mở Bảng Kiểm Toán Quỹ Thời Gian & Chốt Giờ Đi Làm Về"
                >
                  <PieChart size={13} />
                  {todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG' ? (
                    <span>🏠 Chờ xác nhận đã đi làm về</span>
                  ) : (
                    <span>
                      Hiệu suất: <strong>{todayTimeAudit.utilizationPct}%</strong> &bull; Lãng phí:{' '}
                      <strong>{todayTimeAudit.wastedMins}p</strong>
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  className="header-cmd-pill header-sleep-pill"
                  onClick={() => {
                    soundEngine.playWoodenFish(0.6);
                    setSleepModalOpen(true);
                  }}
                  title="Chỉnh nhanh thời gian ngủ (Hôm nay hoặc Mặc định + Đồng bộ Lịch AI) mà không cần vào Lịch AI"
                >
                  <Moon size={12} color="#ce93d8" />
                  <span>
                    Ngủ: <strong>{formatDurationHM(todayTimeAudit.budgetBreakdown.sleepMins)}</strong>
                  </span>
                </button>

                {(pomoIdleStatus.activeMonitoring ||
                  pomoIdleStatus.suppressReason === 'SNOOZED') && (
                  <button
                    type="button"
                    className={`header-cmd-pill pomo-idle-header-pill ${
                      pomoIdleStatus.suppressReason === 'SNOOZED'
                        ? 'is-snoozed'
                        : pomoIdleStatus.idleMins >= Math.round(pomoIdleStatus.intervalMins * 0.7)
                        ? 'is-urgent'
                        : ''
                    }`}
                    onClick={() => {
                      soundEngine.playWoodenFish(0.6);
                      setPomoReminderModalOpen(true);
                    }}
                    title={
                      pomoIdleStatus.suppressReason === 'SNOOZED'
                        ? `Đang hoãn nhắc Pomodoro (tự nhắc lại sau ${pomoIdleStatus.minsUntilNextReminder}p). Bấm để mở hộp vào Pomodoro ngay.`
                        : `Bạn đã không chạy Pomodoro ${pomoIdleStatus.idleMins} phút (tự nhắc ở mốc ${pomoIdleStatus.intervalMins}p). Bấm để vào Pomodoro hoặc ghi bù phút đã làm.`
                    }
                  >
                    <BellRing
                      size={12}
                      color={
                        pomoIdleStatus.suppressReason === 'SNOOZED'
                          ? '#a8b3ad'
                          : pomoIdleStatus.idleMins >= pomoIdleStatus.intervalMins
                          ? '#ff8a80'
                          : '#f5b864'
                      }
                    />
                    <span>
                      {pomoIdleStatus.suppressReason === 'SNOOZED' ? (
                        <>Hoãn nhắc ({pomoIdleStatus.minsUntilNextReminder}p)</>
                      ) : (
                        <>
                          Chưa Pomo:{' '}
                          <strong>
                            {pomoIdleStatus.idleMins}/{pomoIdleStatus.intervalMins}p
                          </strong>
                        </>
                      )}
                    </span>
                  </button>
                )}

                <button
                  type="button"
                  className={`header-cmd-pill ${
                    todayJournalStatus.needsJournalToday
                      ? 'header-pill-urgent-amber'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? 'header-pill-journal-done'
                      : ''
                  }`}
                  onClick={() => handleOpenReflectionJournal()}
                  title={
                    todayJournalStatus.needsJournalToday
                      ? 'Nhắc nhở: Hôm nay bạn chưa viết Tự Vấn (không còn tính vi phạm) — hãy dành 2 phút viết Tự Vấn cuối ngày nhé!'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? 'Hôm nay đã viết Tự Vấn (bấm để xem hoặc viết thêm)'
                      : 'Nhảy thẳng tới màn hình Viết Tự Vấn mà không cần đi tìm từng Đỉnh Núi'
                  }
                >
                  {todayJournalStatus.needsJournalToday ? (
                    <span className="urgent-ping-dot is-amber" />
                  ) : (
                    <Edit3
                      size={12}
                      color={todayJournalStatus.hasWrittenJournalToday ? '#81c784' : '#f0c878'}
                    />
                  )}
                  <span>
                    {todayJournalStatus.needsJournalToday
                      ? '📝 Chưa viết Tự Vấn'
                      : todayJournalStatus.hasWrittenJournalToday
                      ? '✍️ Đã Tự Vấn ✓'
                      : '✍️ Viết Tự Vấn'}
                  </span>
                </button>

                <button
                  type="button"
                  className={`header-cmd-pill ${
                    unifiedUrgentLevel === 'red'
                      ? 'header-pill-urgent-red'
                      : unifiedUrgentLevel === 'amber'
                      ? 'header-pill-urgent-amber'
                      : ''
                  }`}
                  onClick={() => {
                    soundEngine.playWoodenFish(0.6);
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('UNIFIED_TASKS');
                  }}
                  title="Mở Bảng Việc Tập Trung (gộp chung Công Phá Đỉnh Núi + Việc Vặt để bấm làm ngay)"
                >
                  {unifiedUrgentLevel !== 'none' ? (
                    <span
                      className={`urgent-ping-dot ${
                        unifiedUrgentLevel === 'red' ? 'is-red' : 'is-amber'
                      }`}
                    />
                  ) : (
                    <Zap size={12} color="#7DBFA8" />
                  )}
                  <span>Bảng Việc ({unifiedSummary.allPendingCount} chờ)</span>
                </button>

                <button
                  type="button"
                  className={`header-cmd-pill ${readingNeedsToday ? 'header-pill-urgent-amber' : ''}`}
                  onClick={() => {
                    soundEngine.playWoodenFish(0.6);
                    setSelectedGoalId(null);
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setOuterTab('READING_LIBRARY');
                  }}
                  title="Mở Thư Phòng Sách (Sách đang đọc & Kệ lưu đọc sau)"
                >
                  <BookOpen size={12} color="#7DBFA8" />
                  <span>
                    Thư Phòng ({readingStats.todayPages}/{readingStats.dailyGoalPages}tr)
                  </span>
                </button>

                <button
                  type="button"
                  className="header-cmd-pill"
                  onClick={() => {
                    soundEngine.playWoodenFish(0.6);
                    setBriefingManualOpen(true);
                  }}
                  title="Mở Hộp Thoại Khởi Động Ngày Mới 60 Giây (Chốt Ca • Đổ Lịch AI • Chọn 1 MIT)"
                >
                  <Sparkles size={12} color="#f0c878" />
                  <span>Khởi Động Ngày</span>
                </button>

                <button
                  type="button"
                  className="header-cmd-pill"
                  onClick={() => setCommandPaletteOpen(true)}
                  title="Mở bảng tìm kiếm nhanh toàn app (Ctrl+K)"
                >
                  <Search size={12} />
                  <span>Tìm nhanh (Ctrl+K)</span>
                </button>

                <button
                  type="button"
                  className="header-collapse-btn"
                  onClick={toggleHeaderCompact}
                  title="Thu gọn phần đầu trang thành 1 dòng để dành tối đa không gian cho nội dung"
                >
                  <span>Thu gọn</span>
                  <ChevronUp size={13} />
                </button>
              </div>
            </div>

            <div className="hero-vow-body-row">
              <div className="motto-quote-display-large">
                “{selectedGoal?.futureSelfVow || db.session.mottoText}”
              </div>

              <div
                className="hero-streak-badge"
                title={`Chuỗi hiện tại: ${db.session.currentStreak} ngày liên tục • Kỷ lục dài nhất lịch sử: ${longestStreak} ngày! Bấm để xem Luật Núi & Bản Đồ Nhiệt.`}
                onClick={() => {
                  setSelectedGoalId(null);
                  if (focusedStrikeId) setIsFocusMinimized(true);
                  setOuterTab('LAWS');
                }}
              >
                <div className="hero-streak-icon-wrap">
                  <Flame size={28} color="#ff9800" className="streak-flame-anim" />
                </div>
                <div className="hero-streak-text-wrap">
                  <div className="hero-streak-number">
                    {db.session.currentStreak} <span className="hero-streak-unit">NGÀY</span>
                  </div>
                  <div className="hero-streak-label">CHUỖI KỶ LUẬT</div>
                  <div className="hero-streak-best">
                    <Trophy size={11} color="#f0c878" />
                    <span>
                      Kỷ lục: <strong>{longestStreak} ngày</strong>
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div
            className={`violation-critical-card ${
              db.session.violationCount > 0 ? 'has-violations' : 'zero-violations'
            }`}
            onClick={() => setViolationModalOpen(true)}
            title="Bấm để xem Sổ Án Vi Phạm & Cơ chế Hệ thống tự động xét Luật Núi"
          >
            <div className="violation-card-top">
              <div className="violation-title-badge">
                {db.session.violationCount > 0 ? (
                  <>
                    <ShieldAlert size={18} />
                    <span>CẢNH BÁO VI PHẠM LUẬT NÚI</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck size={18} color="#7DBFA8" />
                    <span>TRẠNG THÁI KỶ LUẬT LUẬT NÚI</span>
                  </>
                )}
              </div>
              <span className="violation-count-pill">
                {db.session.violationCount > 0
                  ? `${db.session.violationCount} LẦN VI PHẠM`
                  : '0 VI PHẠM'}
              </span>
            </div>

            <div className="violation-card-body">
              {db.session.violationCount > 0 ? (
                <p className="violation-warning-text">
                  ⚠️ <strong>NGHIÊM TRỌNG:</strong> Hệ thống đã ghi nhận{' '}
                  <strong>{db.session.violationCount} lần vi phạm Luật Núi</strong>! Mỗi lần bỏ dở
                  Todo hoặc Nghi thức trong ngày là một vết sẹo kéo lùi ngày chạm đỉnh.
                </p>
              ) : todayLawPreview.length > 0 ? (
                <p className="violation-warning-text">
                  ⏳ <strong>CHƯA CÓ VI PHẠM:</strong> Hôm nay còn{' '}
                  <strong>{todayLawPreview.length} nghĩa vụ</strong> cần hoàn thành trước{' '}
                  {timeLeftToday.deadlineTitle} (còn {timeLeftToday.label}).
                </p>
              ) : (
                <p className="violation-warning-text">
                  ✅ <strong>KỶ LUẬT NGHIÊM MINH:</strong> Chưa có lỗi vi phạm nào. Hệ thống tự động
                  xét duyệt Todo & Nghi thức (ngưỡng ≥{lawConfig.ritualPassThresholdPct ?? 70}%) vào{' '}
                  {timeLeftToday.deadlineTitle}.
                </p>
              )}
            </div>

            <div className="violation-card-footer">
              <span>
                {db.violations[0]
                  ? `Gần nhất (${db.violations[0].date}): ${db.violations[0].reason.slice(0, 42)}...`
                  : 'Hệ thống tự động tính xét theo Bộ Luật Núi'}
              </span>
              <span className="violation-action-link">Xem Luật & Sổ Án &rarr;</span>
            </div>
          </div>
        </header>
          )}

          {/* NAVIGATION BAR */}
          {!selectedGoal ? (
          <nav className="monk-module-nav outer-ten-tabs-nav">
            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'GOALS_LIST' ? 'active' : ''} ${
                unifiedSummary.allClimbPendingCount > 0 && outerTab !== 'GOALS_LIST'
                  ? 'tab-has-urgent-red'
                  : ''
              }`}
              onClick={() => setOuterTab('GOALS_LIST')}
            >
              {unifiedSummary.allClimbPendingCount > 0 && (
                <span
                  className="tab-urgent-badge is-red"
                  title={`Còn ${unifiedSummary.allClimbPendingCount} Công Phá Đỉnh Núi đang chờ`}
                >
                  <span className="urgent-ping-dot is-red" />
                  {unifiedSummary.allClimbPendingCount}
                </span>
              )}
              <Mountain size={20} />
              <div>
                <div className="tab-main-name">1. Các Đỉnh Núi</div>
                <div className="tab-sub-role">{db.peakGoals.length} mục tiêu đang theo dõi</div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'UNIFIED_TASKS' ? 'active' : ''} ${
                unifiedUrgentLevel === 'red' && outerTab !== 'UNIFIED_TASKS'
                  ? 'tab-has-urgent-red tab-urgent-bounce'
                  : unifiedUrgentLevel === 'amber' && outerTab !== 'UNIFIED_TASKS'
                  ? 'tab-has-urgent-amber tab-urgent-bounce'
                  : ''
              }`}
              onClick={() => setOuterTab('UNIFIED_TASKS')}
            >
              {unifiedUrgentLevel !== 'none' && (
                <span
                  className={`tab-urgent-badge ${
                    unifiedUrgentLevel === 'red' ? 'is-red' : 'is-amber'
                  }`}
                  title={`Còn ${unifiedSummary.allPendingCount} việc đang chờ (⛰️ ${unifiedSummary.allClimbPendingCount} Công Phá • 🧹 ${unifiedSummary.allSideQuestPendingCount} Việc Vặt)`}
                >
                  <span
                    className={`urgent-ping-dot ${
                      unifiedUrgentLevel === 'red' ? 'is-red' : 'is-amber'
                    }`}
                  />
                  {unifiedSummary.allPendingCount} chờ
                </span>
              )}
              <ListChecks size={20} />
              <div>
                <div className="tab-main-name">2. ⚡ Bảng Việc Tập Trung</div>
                <div className="tab-sub-role">
                  ⛰️ {unifiedSummary.allClimbPendingCount} công phá &bull; 🧹{' '}
                  {unifiedSummary.allSideQuestPendingCount} việc vặt
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'AI_SCHEDULE' ? 'active' : ''}`}
              onClick={() => setOuterTab('AI_SCHEDULE')}
            >
              <Bot size={20} />
              <div>
                <div className="tab-main-name">3. Lịch Trình AI</div>
                <div className="tab-sub-role">
                  {db.climbingSchedulePlan
                    ? db.climbingSchedulePlan.shiftMode === 'NIGHT'
                      ? 'Ca Đêm • Lịch 7 ngày'
                      : 'Ca Ngày • Lịch 7 ngày'
                    : 'Xếp khung giờ cân bằng'}
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'TIME_AUDIT' ? 'active' : ''} ${
                todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG' && outerTab !== 'TIME_AUDIT'
                  ? 'tab-has-urgent-amber'
                  : ''
              }`}
              onClick={() => setOuterTab('TIME_AUDIT')}
            >
              {todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG' && (
                <span className="tab-urgent-badge is-amber" title='Chờ xác nhận "Đã đi làm về"'>
                  <span className="urgent-ping-dot is-amber" />
                  Chốt ca
                </span>
              )}
              <PieChart size={20} />
              <div>
                <div className="tab-main-name">4. Quỹ Thời Gian</div>
                <div className="tab-sub-role">
                  {todayTimeAudit.verdictLevel === 'AWAITING_WORK_LOG'
                    ? 'Chờ bấm "Đã đi làm về" • Tính quỹ rảnh 24h'
                    : `Tận dụng ${todayTimeAudit.utilizationPct}% • Điểm ${todayTimeAudit.realEffortScore}/100`}
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'READING_LIBRARY' ? 'active' : ''} ${
                readingNeedsToday && outerTab !== 'READING_LIBRARY' ? 'tab-has-urgent-amber' : ''
              }`}
              onClick={() => setOuterTab('READING_LIBRARY')}
            >
              {readingNeedsToday && (
                <span
                  className="tab-urgent-badge is-amber"
                  title={`Hôm nay mới đọc ${readingStats.todayPages}/${readingStats.dailyGoalPages} trang`}
                >
                  <span className="urgent-ping-dot is-amber" />
                  Đọc sách
                </span>
              )}
              <BookOpen size={20} />
              <div>
                <div className="tab-main-name">5. 📚 Thư Phòng Sách</div>
                <div className="tab-sub-role">
                  {readingStats.readingCount} đang đọc &bull; {readingStats.wantToReadCount} đọc sau
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'SIDE_QUESTS' ? 'active' : ''} ${
                sideQuestStats.pending.length > 0 && outerTab !== 'SIDE_QUESTS'
                  ? 'tab-has-urgent-amber tab-urgent-bounce'
                  : ''
              }`}
              onClick={() => setOuterTab('SIDE_QUESTS')}
            >
              {sideQuestStats.pending.length > 0 && (
                <span
                  className="tab-urgent-badge is-amber"
                  title={`Còn ${sideQuestStats.pending.length} Việc Vặt đang chờ`}
                >
                  <span className="urgent-ping-dot is-amber" />
                  {sideQuestStats.pending.length}
                </span>
              )}
              <Sparkles size={20} />
              <div>
                <div className="tab-main-name">6. Việc Vặt</div>
                <div className="tab-sub-role">Còn {sideQuestStats.pending.length} việc chờ</div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'RITUALS' ? 'active' : ''} ${
                ritualUrgentLevel === 'red' && outerTab !== 'RITUALS'
                  ? 'tab-has-urgent-red tab-urgent-bounce'
                  : ritualUrgentLevel === 'amber' && outerTab !== 'RITUALS'
                  ? 'tab-has-urgent-amber'
                  : ''
              }`}
              onClick={() => setOuterTab('RITUALS')}
            >
              {ritualUrgentLevel !== 'none' && (
                <span
                  className={`tab-urgent-badge ${
                    ritualUrgentLevel === 'red' ? 'is-red' : 'is-amber'
                  }`}
                  title={
                    ritualAtRiskCount > 0
                      ? `🚨 ${ritualAtRiskCount} bước Nghi Thức sắp chạm mốc vi phạm (1 lần nữa không làm sẽ tính vi phạm!)`
                      : `Còn ${ritualsRemainingToday} bước Nghi Thức hôm nay (${ritualStatsToday.pct}%)`
                  }
                >
                  <span
                    className={`urgent-ping-dot ${
                      ritualUrgentLevel === 'red' ? 'is-red' : 'is-amber'
                    }`}
                  />
                  {ritualAtRiskCount > 0 ? `🚨${ritualAtRiskCount}` : ritualsRemainingToday}
                </span>
              )}
              <Flame size={20} />
              <div>
                <div className="tab-main-name">7. Nghi Thức</div>
                <div className="tab-sub-role">
                  {ritualAtRiskCount > 0 ? (
                    <span style={{ color: '#ff8a80', fontWeight: 700 }}>
                      🚨 {ritualAtRiskCount} bước sắp vi phạm!
                    </span>
                  ) : (
                    <>
                      {ritualStatsToday.completedItems}/{ritualStatsToday.totalItems} bước (
                      {ritualStatsToday.pct}%)
                    </>
                  )}
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'LAWS' ? 'active' : ''} ${
                lawsActive && todayLawPreview.length > 0 && outerTab !== 'LAWS'
                  ? 'tab-has-urgent-red'
                  : ''
              }`}
              onClick={() => setOuterTab('LAWS')}
            >
              {lawsActive && todayLawPreview.length > 0 && (
                <span
                  className="tab-urgent-badge is-red"
                  title={`Còn ${todayLawPreview.length} đầu mục Luật Núi cần hoàn thành trước giờ chốt`}
                >
                  <span className="urgent-ping-dot is-red" />
                  {todayLawPreview.length}
                </span>
              )}
              <Scale size={20} />
              <div>
                <div className="tab-main-name">8. Luật Núi</div>
                <div className="tab-sub-role">
                  {activeShiftMode === 'NIGHT' ? `Tự xét ${nightShiftStartTime}` : 'Tự xét 23:59'}
                </div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab tab-tang-kinh-cac ${
                outerTab === 'TANG_KINH_CAC' ? 'active' : ''
              }`}
              onClick={() => setOuterTab('TANG_KINH_CAC')}
            >
              <ScrollText size={20} />
              <div>
                <div className="tab-main-name">9. Tàng Kinh Các</div>
                <div className="tab-sub-role">{db.sacredScrolls.length} núi đã chinh phục</div>
              </div>
            </button>

            <button
              type="button"
              className={`module-nav-tab ${outerTab === 'SETTINGS' ? 'active' : ''}`}
              onClick={() => {
                setConfirmResetMode('NONE');
                setOuterTab('SETTINGS');
              }}
            >
              <Settings size={20} />
              <div>
                <div className="tab-main-name">10. Cài Đặt &amp; Nền</div>
                <div className="tab-sub-role">Chạy nền, Auto-Start &amp; Data</div>
              </div>
            </button>
          </nav>
        ) : (
          <div className="inner-mountain-nav-wrapper">
            <div className="inner-mountain-context-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => {
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setSelectedGoalId(null);
                    setOuterTab('GOALS_LIST');
                  }}
                >
                  <ArrowLeft size={15} />
                  <span>Quay Lại Danh Sách Các Đỉnh Núi</span>
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ borderColor: '#3E8A72', color: '#A8D8C6' }}
                  onClick={() => {
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setSelectedGoalId(null);
                    setOuterTab('UNIFIED_TASKS');
                  }}
                  title="Đi thẳng ra Bảng Việc Tập Trung (Công Phá + Việc Vặt)"
                >
                  <Zap size={14} />
                  <span>Bảng Việc Tập Trung ({unifiedSummary.allPendingCount})</span>
                </button>

                <div className="inner-mountain-title-pill">
                  <span className="zen-tag-red">ĐANG Ở TRÊN ĐỈNH NÚI</span>
                  <strong>⛰️ {selectedGoal.title}</strong>
                  <span className="pomo-pill">Tiến độ: {selectedGoal.progressPct}%</span>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                {db.peakGoals.length > 1 && (
                  <select
                    className="zen-input"
                    style={{ padding: '6px 10px', fontSize: 12.5 }}
                    value={selectedGoal.id}
                    onChange={(e) => {
                      if (focusedStrikeId) setIsFocusMinimized(true);
                      setSelectedGoalId(e.target.value);
                    }}
                  >
                    {db.peakGoals.map((g, idx) => (
                      <option key={g.id} value={g.id}>
                        Chuyển nhanh: Núi #{idx + 1} — {g.title.slice(0, 38)} ({g.progressPct}%)
                      </option>
                    ))}
                  </select>
                )}

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => {
                    if (focusedStrikeId) setIsFocusMinimized(true);
                    setSelectedGoalId(null);
                    setOuterTab('LAWS');
                  }}
                >
                  <Scale size={14} />
                  <span>Đọc Luật Núi</span>
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  style={{ padding: '6px 11px', fontSize: 12.5 }}
                  onClick={() => handleOpenEditGoalModal(selectedGoal)}
                >
                  <Edit3 size={14} />
                  <span>Sửa Ngọn Núi & Checklist</span>
                </button>

                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{ padding: '6px 13px', fontSize: 12.5 }}
                  onClick={() => handleLaunchConquerMountainCeremony(selectedGoal)}
                >
                  <Award size={15} />
                  <span>Đóng Dấu Chinh Phục Đỉnh Núi (Lưu Tàng Kinh Các)</span>
                </button>
              </div>
            </div>

            <nav className="monk-module-nav inner-four-tabs-nav">
              <button
                type="button"
                className={`module-nav-tab ${innerTab === 'DAILY_STRIKES' ? 'active' : ''}`}
                onClick={() => setInnerTab('DAILY_STRIKES')}
              >
                <Swords size={18} />
                <div>
                  <div className="tab-main-name">1. Công Phá (Todo & Focus Pomodoro)</div>
                  <div className="tab-sub-role">
                    Ấn vào từng Todo để vào màn hình tập trung toàn màn hình
                  </div>
                </div>
              </button>

              <button
                type="button"
                className={`module-nav-tab ${innerTab === 'REFLECTION' ? 'active' : ''}`}
                onClick={() => {
                  if (focusedStrikeId) setIsFocusMinimized(true);
                  setInnerTab('REFLECTION');
                }}
              >
                <FileText size={18} />
                <div>
                  <div className="tab-main-name">2. Tự Vấn (Nhật Ký Đỉnh Núi)</div>
                  <div className="tab-sub-role">
                    Ghi chép bài học & tự vấn gắn riêng với ngọn núi này
                  </div>
                </div>
              </button>

              <button
                type="button"
                className={`module-nav-tab ${innerTab === 'MOUNTAIN_HISTORY' ? 'active' : ''}`}
                onClick={() => {
                  if (focusedStrikeId) setIsFocusMinimized(true);
                  setInnerTab('MOUNTAIN_HISTORY');
                }}
              >
                <History size={18} />
                <div>
                  <div className="tab-main-name">3. Hành Trình & Bằng Chứng PoW</div>
                  <div className="tab-sub-role">Lịch sử Todo, Checklist & Ảnh bằng chứng</div>
                </div>
              </button>

              <button
                type="button"
                className={`module-nav-tab ${innerTab === 'RITUALS' ? 'active' : ''}`}
                onClick={() => {
                  if (focusedStrikeId) setIsFocusMinimized(true);
                  setInnerTab('RITUALS');
                }}
              >
                <Flame size={18} />
                <div>
                  <div className="tab-main-name">4. Nghi Thức Đầu Buổi (Rituals)</div>
                  <div className="tab-sub-role">
                    Kiểm tra nhanh thói quen trước khi ngồi vào bàn học
                  </div>
                </div>
              </button>
            </nav>
          </div>
          )}
        </div>
      )}

      {/* MAIN WORKSPACE CONTENT */}
      <main className={`monk-workspace-main ${isFocusFullScreen ? 'fullscreen-todo-main' : ''}`}>
        <ViewErrorBoundary
          resetKey={`${activeSuperApp}-${outerTab}-${selectedGoalId || ''}-${focusedStrikeId || ''}-${isFocusMinimized}`}
          onRecoverToHome={() => {
            setIsFocusMinimized(false);
            setFocusedStrikeId(null);
            setSelectedGoalId(null);
            setOuterTab('GOALS_LIST');
            setActiveSuperApp('MONK');
          }}
        >
        {isFocusFullScreen && focusedStrike && (
          <section className="module-block">
            <Suspense fallback={<div className="zen-lazy-loading-card">🎋 Đang mở Phòng Tập Trung...</div>}>
              <FocusChamberView
                focusedStrike={focusedStrike}
                focusIsSideQuest={focusIsSideQuest}
                focusContextTitle={focusContextTitle}
                timerMode={timerMode}
                allowFlowOvertime={allowFlowOvertime}
                pomoSecondsLeft={pomoSecondsLeft}
                pomoTotalSeconds={pomoTotalSeconds}
                pomoRunning={pomoRunning}
                overtimeSeconds={overtimeSeconds}
                flowElapsedSeconds={flowElapsedSeconds}
                pomoSelectedMins={pomoSelectedMins}
                activityType={focusedActivityType}
                ambientMode={ambientMode}
                ambientVolume={ambientVolume}
                breakSecondsLeft={breakSecondsLeft}
                breakTotalSeconds={breakTotalSeconds}
                pinnedOptimizationNotes={pinnedOptimizationNotes}
                pinnedCorner={pinnedCorner}
                alwaysShowCornerHud={alwaysShowCornerHud}
                isPipOpen={isPipOpen}
                onChangePinnedCorner={handleChangePinnedCorner}
                onToggleAlwaysShowCornerHud={() => setAlwaysShowCornerHud((v) => !v)}
                onMinimizeToCorner={() => {
                  soundEngine.playWoodenFish(0.55);
                  setIsFocusMinimized(true);
                }}
                onTogglePip={() => void handleTogglePip()}
                onExitFocus={handleExitFocusAndCleanup}
                onChangeTimerMode={handleChangeTimerMode}
                onToggleAllowFlowOvertime={() => setAllowFlowOvertime((v) => !v)}
                onExtendPomoMinutes={handleExtendPomoMinutes}
                onSelectDuration={handleSelectDuration}
                onToggleRun={handleTogglePomoRun}
                onResetTimer={() => handleResetPomoTimer()}
                onFinishActualSession={handleFinishActualPomoSession}
                onChangeActivityType={(nextType) => {
                  soundEngine.playWoodenFish(0.5);
                  persistDb((prev) => ({
                    ...prev,
                    dailyStrikes: prev.dailyStrikes.map((s) =>
                      s.id === focusedStrike.id ? { ...s, activityType: nextType } : s
                    ),
                  }));
                }}
                onChangeAmbientMode={handleChangeAmbientMode}
                onChangeAmbientVolume={handleChangeAmbientVolume}
                onStartBreak={startBreakTimer}
                onCancelBreak={cancelBreakTimer}
                onUpdateNotes={(strikeId, notes) => {
                  persistDb((prev) => ({
                    ...prev,
                    dailyStrikes: prev.dailyStrikes.map((s) =>
                      s.id === strikeId ? { ...s, notes } : s
                    ),
                  }));
                }}
                onSaveQuickOptimizationNote={handleSaveQuickOptimizationNote}
                onApplyOptimizationNote={handleApplyOptimizationNote}
                onToggleRequiresPhoto={handleToggleStrikeRequiresPhoto}
                onOpenProofModal={(strike, markCompleteAfterProof) =>
                  setProofModalTarget({
                    strikeId: strike.id,
                    title: strike.title,
                    markCompleteAfterProof,
                  })
                }
                onCompleteStrikeAction={handleCompleteStrikeAction}
                onZoomPhoto={setZoomedHistoryPhoto}
                onDeleteProofPhoto={handleDeleteStrikeProofPhoto}
              />
            </Suspense>
          </section>
        )}

        {!isFocusFullScreen && activeSuperApp === 'CHINESE' && (
          <HuayuHubView
            data={huayuHubData}
            onUpdateData={handleUpdateHuayuHub}
            onStartStudyPomodoro={handleStartChineseResourcePomodoro}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen &&
          isSensitiveSuperApp &&
          !isNativeStreamShield &&
          (!shouldEnforceStreamShield || streamBrowserBypassed) && (
            <div className="stream-non-electron-warn-bar">
              <ShieldAlert size={16} color="#ffb74d" />
              <span>
                <strong>Cảnh báo bảo vệ Live Stream:</strong> Cửa sổ này đang chạy trên trình duyệt
                Chrome/Edge cũ nên Windows không thể che đen riêng trên Discord/OBS. Hãy{' '}
                <strong>đóng cửa sổ này và bấm chạy lại file <code>Chay-App-Len-Nui.bat</code> 1 lần</strong>{' '}
                — hệ thống sẽ tự nâng cấp máy chủ nền và mở cửa sổ <strong>Electron Native</strong>{' '}
                (mắt bạn thấy rõ, Discord/OBS thấy đen thui 100%)!
              </span>
            </div>
          )}

        {!isFocusFullScreen &&
          isSensitiveSuperApp &&
          shouldEnforceStreamShield &&
          !isNativeStreamShield &&
          !streamBrowserBypassed && (
            <div className="stream-blackout-curtain">
              <div className="stream-blackout-inner">
                <div className="stream-blackout-icon">🎥🛡️</div>
                <h2>ĐÃ CHE ĐEN GIAO DIỆN KÉT MẬT KHẨU ĐỂ CHỐNG LỘ LIVE STREAM</h2>
                <p>
                  {detectedStreamApps.length > 0 ? (
                    <>
                      Phát hiện đang chạy ứng dụng họp / live stream:{' '}
                      <strong>{detectedStreamApps.map((a) => a.processName).join(', ')}</strong>.
                      Toàn bộ thông tin nhạy cảm đã được chặn hiển thị để tránh lỡ tay làm lộ trên
                      stream!
                    </>
                  ) : (
                    <>
                      Chế độ <strong>Stream Shield 24/7</strong> đang bật nên màn hình nhạy cảm được
                      che đen tuyệt đối.
                    </>
                  )}
                </p>
                <div className="stream-blackout-tip">
                  💡 <strong>Mẹo nâng cấp:</strong> Khi bạn mở app qua{' '}
                  <code>Chay-App-Len-Nui.bat</code> (cửa sổ <strong>Electron Native</strong>),
                  Windows sẽ dùng chế độ <em>mắt bạn nhìn thấy rõ 100% nhưng OBS / Discord / Google
                  Meet / Zoom chỉ thấy màu đen thui</em>, đồng thời bấm <code>Ctrl + Shift + S</code>{' '}
                  vẫn chụp ảnh rõ nét bình thường!
                </div>
                <div className="stream-blackout-actions">
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => handleSwitchSuperApp('MONK')}
                  >
                    ← Quay về Lên Núi (Monk) an toàn
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => setStreamBrowserBypassed(true)}
                  >
                    👁️ Tôi chắc chắn không share màn hình — Hiện tạm
                  </button>
                </div>
              </div>
            </div>
          )}

        {!isFocusFullScreen && activeSuperApp === 'TOOLS' && (
          <ToolsAppView
            data={toolsHubData}
            onUpdateData={handleUpdateToolsHub}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'NOTES' && (
          <NotesAppView
            db={db}
            todayStr={todayStr}
            initialSubTab={notesInitialSubTab}
            onPersistDb={persistDb}
            onPlayWoodenFish={playWoodenFishCb}
            onPlayWoodblockStamp={playWoodblockStampCb}
            onShowMessage={showSternMessage}
            onZoomPhoto={setZoomedHistoryPhoto}
          />
        )}

        {!isFocusFullScreen &&
          activeSuperApp === 'VAULT' &&
          (!shouldEnforceStreamShield || isNativeStreamShield || streamBrowserBypassed) && (
          <PasswordVaultView
            envelope={db.passwordVault || null}
            onSaveEnvelope={handleSavePasswordVaultEnvelope}
            onPlayWoodenFish={playWoodenFishCb}
            onPlayWoodblockStamp={playWoodblockStampCb}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'FITNESS' && (
          <FitnessHubView
            data={fitnessHubData}
            todayStr={todayStr}
            initialSubTab={fitnessInitialSubTab}
            initialMuscleId={fitnessInitialMuscleId}
            onUpdateData={handleUpdateFitnessHub}
            onStartWorkoutPomodoro={handleStartFitnessPomodoro}
            onLogWorkoutToMonkAudit={handleLogFitnessWorkoutToMonkAudit}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'BRAIN' && (
          <BrainGymView
            data={brainHubData}
            todayStr={todayStr}
            initialSubTab={brainInitialSubTab}
            initialLaunchRequest={brainLaunchRequest}
            onUpdateData={handleUpdateBrainHub}
            onStartBrainPomodoro={handleStartBrainPomodoro}
            onLogBrainSessionToMonkAudit={handleLogBrainSessionToMonkAudit}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'CAPTURE' && (
          <SparkCaptureView
            data={captureHubData}
            todayStr={todayStr}
            initialSubTab={captureInitialSubTab}
            focusComposerNonce={captureFocusNonce}
            onUpdateData={handleUpdateCaptureHub}
            onPromoteToMindVault={handlePromoteSparkToMindVault}
            onZoomPhoto={setZoomedHistoryPhoto}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'TRANSLATE' && (
          <TranslateView
            data={translateHubData}
            focusInputNonce={translateFocusNonce}
            onUpdateData={handleUpdateTranslateHub}
            onSendToSparkCapture={handleSendTranslationToSparkCapture}
            onShowMessage={showSternMessage}
          />
        )}

        {!isFocusFullScreen && activeSuperApp === 'MONK' && !selectedGoal && (
          <>
            {outerTab === 'GOALS_LIST' && (
              <GoalsHubView
                peakGoals={db.peakGoals}
                nowTick={nowTick}
                todayStr={todayStr}
                climbingSchedulePlan={db.climbingSchedulePlan}
                getMountainStats={getMountainStats}
                onOpenCreateGoalModal={handleOpenCreateGoalModal}
                onOpenEditGoalModal={handleOpenEditGoalModal}
                onSelectGoal={selectGoalMinimizeFocusCb}
                onToggleChecklistItem={handleToggleMilestone}
                onRequestDeleteGoal={requestDeleteGoalCb}
                onGoToRituals={goToRitualsTabCb}
                onGoToAISchedule={goToAIScheduleTabCb}
              />
            )}

            {outerTab === 'UNIFIED_TASKS' && (
              <UnifiedTasksView
                db={db}
                todayStr={todayStr}
                activeShiftMode={activeShiftMode}
                nightShiftStartTime={nightShiftStartTime}
                timeLeftTodayLabel={timeLeftToday.label}
                onEnterFocusStrike={enterFocusStrikeOptStartCb}
                onCompleteStrikeAction={handleCompleteStrikeAction}
                onToggleStrikeRequiresPhoto={handleToggleStrikeRequiresPhoto}
                onOpenProofModal={openProofModalCb}
                onRequestEditStrike={handleRequestEditStrike}
                onRequestDeleteStrike={handleRequestDeleteStrike}
                onUpdateSideQuest={handleUpdateSideQuest}
                onDeleteSideQuest={deleteSideQuestCb}
                onSetMitStrike={handleSetMitStrike}
                onNavigateToGoal={selectGoalMinimizeFocusCb}
                onNavigateToSideQuests={navigateToSideQuestsCb}
                onQuickCreateUnifiedTask={handleQuickCreateUnifiedTask}
                liveActiveSession={liveActiveSession}
                onSaveDailyBudget={handleSaveDailyBudget}
                onStartBudgetPomodoro={handleStartBudgetPomodoro}
                onStartBudgetSubTaskPomodoro={handleStartBudgetSubTaskPomodoro}
                onOpenMountainStats={handleOpenMountainStats}
                onOpenReflectionJournal={handleOpenReflectionJournal}
                onSaveSleep={handleSaveSleep}
                onZoomPhoto={setZoomedHistoryPhoto}
              />
            )}

            {outerTab === 'READING_LIBRARY' && (
              <ReadingLibraryView
                db={db}
                todayStr={todayStr}
                focusedBookId={focusedBookId}
                onSaveBook={handleSaveBook}
                onDeleteBook={handleDeleteBook}
                onChangeBookStatus={handleChangeBookStatus}
                onRateBook={handleRateBook}
                onLogReadingSession={handleLogReadingSession}
                onAddBookHighlight={handleAddBookHighlight}
                onDeleteBookHighlight={handleDeleteBookHighlight}
                onUpdateReadingGoals={handleUpdateReadingGoals}
                onStartReadingPomodoro={handleStartReadingPomodoro}
                onQuickCreateReadingRitual={handleQuickCreateReadingRitual}
                onZoomPhoto={setZoomedHistoryPhoto}
              />
            )}

            <Suspense
              fallback={<div className="zen-lazy-loading-card">🎋 Đang mở quyển trục...</div>}
            >
              {outerTab === 'AI_SCHEDULE' && (
                <AIScheduleView
                  db={db}
                  todayStr={todayStr}
                  nowTick={nowTick}
                  activeShiftMode={activeShiftMode}
                  dayShiftStartTime={dayShiftStartTime}
                  nightShiftStartTime={nightShiftStartTime}
                  onPersistDb={persistDb}
                  onCreateStrikeFromSlot={handleCreateStrikeFromSlot}
                  onEnterFocusStrike={enterFocusStrikePausedCb}
                  onSelectGoal={selectGoalMinimizeFocusCb}
                  onUpdateShiftConfig={handleUpdateShiftConfig}
                  onPopulateTodayFromSchedule={handlePopulateTodayFromSchedule}
                  onSaveScheduleProfile={handleSaveScheduleProfile}
                  onLoadScheduleProfile={handleLoadScheduleProfile}
                  onDeleteScheduleProfile={handleDeleteScheduleProfile}
                  onPlayWoodenFish={playWoodenFishCb}
                  onPlayTempleBell={playTempleBellCb}
                  onShowMessage={showSternMessage}
                />
              )}

              {outerTab === 'TIME_AUDIT' && (
                <TimeAuditView
                  db={db}
                  todayStr={todayStr}
                  nowTick={nowTick}
                  activeShiftMode={activeShiftMode}
                  dayShiftStartTime={dayShiftStartTime}
                  nightShiftStartTime={nightShiftStartTime}
                  liveActiveSession={liveActiveSession}
                  initialSubTab={timeAuditInitialSubTab}
                  initialSubTabNonce={timeAuditSubTabNonce}
                  suggestedReturnHome={daemonStatus?.suggestedReturnHome}
                  onDismissReturnHomeSuggestion={handleDismissReturnHomeSuggestion}
                  onAddManualTimeLog={handleAddManualTimeLog}
                  onDeleteTimeLog={handleDeleteTimeLog}
                  onUpdateTimeAuditConfig={handleUpdateTimeAuditConfig}
                  onConfirmWorkShift={handleConfirmWorkShift}
                  onClearWorkShift={handleClearWorkShift}
                  onOpenSleepModal={openSleepModalCb}
                  isPomoRunning={pomoRunning}
                  pomoIdleStatus={pomoIdleStatus}
                  onOpenPomoReminder={openPomoReminderCb}
                  onUpdatePomoIdleConfig={handleUpdatePomoIdleConfig}
                  onSnoozePomoIdle={handleSnoozePomoIdle}
                  onGoToAIScheduleTab={goToAIScheduleTabCb}
                  onSelectGoal={selectGoalMinimizeFocusCb}
                  onOpenReflectionJournal={handleOpenReflectionJournal}
                />
              )}

              {outerTab === 'SIDE_QUESTS' && (
                <SideQuestsView
                  todayStr={todayStr}
                  templates={SIDE_QUEST_TEMPLATES}
                  stats={sideQuestStats}
                  sideQuestTitle={sideQuestTitle}
                  sideQuestPomo={sideQuestPomo}
                  sideQuestActivityType={sideQuestActivityType}
                  sideQuestRequiresPhoto={sideQuestRequiresPhoto}
                  sideQuestShowHistory={sideQuestShowHistory}
                  onChangeTitle={setSideQuestTitle}
                  onChangePomo={setSideQuestPomo}
                  onChangeActivityType={setSideQuestActivityType}
                  onToggleRequiresPhoto={() => setSideQuestRequiresPhoto((v) => !v)}
                  onChangeShowHistory={setSideQuestShowHistory}
                  onCreateSideQuest={createSideQuest}
                  onUpdateSideQuest={handleUpdateSideQuest}
                  onEnterFocusStrike={(strike, autoStart) =>
                    openFocusStrike(strike, Boolean(autoStart))
                  }
                  onCompleteStrikeAction={handleCompleteStrikeAction}
                  onOpenProofModal={(strike, markCompleteAfterProof) =>
                    setProofModalTarget({
                      strikeId: strike.id,
                      title: strike.title,
                      markCompleteAfterProof,
                    })
                  }
                  onDeleteSideQuest={(strikeId) =>
                    persistDb((prev) => ({
                      ...prev,
                      dailyStrikes: prev.dailyStrikes.filter((s) => s.id !== strikeId),
                    }))
                  }
                  onZoomPhoto={setZoomedHistoryPhoto}
                />
              )}

              {outerTab === 'RITUALS' && (
                <RitualsView
                  db={db}
                  todayStr={todayStr}
                  ritualStatsToday={ritualStatsToday}
                  draggingRitualItem={draggingRitualItem}
                  dragOverTargetIndex={dragOverTargetIndex}
                  onPersistDb={persistDb}
                  onPlayWoodenFish={playWoodenFishCb}
                  onRequestDeleteGroup={requestDeleteRitualGroupCb}
                  onDragStartItem={handleDragStartRitualItem}
                  onDragOverItem={handleDragOverRitualItem}
                  onDropItem={handleDropRitualItem}
                  onDragEndItem={handleDragEndRitualItem}
                  onMoveItem={handleMoveRitualItem}
                  onLaunchRoutineRunner={launchRoutineRunnerCb}
                />
              )}

              {outerTab === 'LAWS' && (
                <LawsView
                  db={db}
                  todayStr={todayStr}
                  nowTick={nowTick}
                  lawsActive={lawsActive}
                  activeShiftMode={activeShiftMode}
                  dayShiftStartTime={dayShiftStartTime}
                  nightShiftStartTime={nightShiftStartTime}
                  timeLeftToday={timeLeftToday}
                  todayLawPreview={todayLawPreview}
                  lawConfig={lawConfig}
                  onAcceptLaws={handleAcceptLaws}
                  onRunLawEvaluationTodayNow={handleRunLawEvaluationTodayNow}
                  onSwitchWorkShift={handleSwitchWorkShift}
                  onUpdateShiftConfig={handleUpdateShiftConfig}
                  onToggleLaw={handleToggleLaw}
                  onChangeRitualThresholdPct={handleChangeRitualThresholdPct}
                  onToggleRitualNeglectLaw={handleToggleRitualNeglectLaw}
                  onChangeRitualMaxConsecutiveMisses={handleChangeRitualMaxConsecutiveMisses}
                  onToggleRitualItem={handleToggleRitualItemToday}
                  onGoToRitualsTab={goToRitualsTabCb}
                  onSelectGoal={selectGoalMinimizeFocusCb}
                  onOpenReflectionJournal={handleOpenReflectionJournal}
                  onGoToAIScheduleTab={goToAIScheduleTabCb}
                  onRegisterRestDay={handleRegisterRestDay}
                  onCancelRestDay={handleCancelRestDay}
                  onChangeMaxMonthlyRestDays={handleChangeMaxMonthlyRestDays}
                  onActivateSurvivalDay={handleActivateSurvivalDay}
                  onCancelSurvivalDay={handleCancelSurvivalDay}
                  onChangeMaxMonthlySurvivalDays={handleChangeMaxMonthlySurvivalDays}
                  onUpdateViolationPostMortem={handleUpdateViolationPostMortem}
                />
              )}

              {outerTab === 'TANG_KINH_CAC' && (
                <TangKinhCacView
                  db={db}
                  todayStr={todayStr}
                  sacredScrolls={db.sacredScrolls}
                  onOpenScroll={(scroll) => {
                    soundEngine.playWoodenFish(0.65);
                    setViewingScroll(scroll);
                  }}
                />
              )}

              {outerTab === 'SETTINGS' && (
                <SettingsView
                  db={db}
                  todayStr={todayStr}
                  daemonStatus={daemonStatus}
                  autoStartStatus={autoStartStatus}
                  confirmResetMode={confirmResetMode}
                  globalMottoDraft={globalMottoDraft}
                  todayTaskModsCount={todayTaskMods.length}
                  maxDailyTaskMods={maxDailyTaskMods}
                  onSetConfirmResetMode={setConfirmResetMode}
                  onChangeGlobalMottoDraft={setGlobalMottoDraft}
                  onPersistDb={persistDb}
                  onReplaceDb={setDb}
                  onSetAutoStartStatus={setAutoStartStatus}
                  onAnnounceLawVerdict={announceLawVerdict}
                  onResetSelectedStateAfterWipe={(fresh) => {
                    setDb(fresh);
                    setSelectedGoalId(null);
                    setFocusedStrikeId(null);
                    setGlobalMottoDraft(fresh.session.mottoText);
                  }}
                  onPlayTempleBell={(v) => soundEngine.playTempleBell(v)}
                  onShowMessage={showSternMessage}
                  onOpenPomoReminderNow={() => setPomoReminderModalOpen(true)}
                />
              )}
            </Suspense>
          </>
        )}

        {!isFocusFullScreen && activeSuperApp === 'MONK' && selectedGoal && (
          <Suspense
            fallback={<div className="zen-lazy-loading-card">🎋 Đang mở chi tiết Đỉnh Núi...</div>}
          >
            <GoalInnerView
              db={db}
              selectedGoal={selectedGoal}
              innerTab={innerTab}
              todayStr={todayStr}
              nowTick={nowTick}
              remainingTaskMods={remainingTaskMods}
              maxDailyTaskMods={maxDailyTaskMods}
              ritualStatsToday={ritualStatsToday}
              draggingRitualItem={draggingRitualItem}
              dragOverTargetIndex={dragOverTargetIndex}
              onChangeInnerTab={setInnerTab}
              onSwitchGoal={(goalId) => {
                soundEngine.playWoodenFish(0.5);
                setSelectedGoalId(goalId);
              }}
              onPersistDb={persistDb}
              onToggleMilestone={handleToggleMilestone}
              onQuickAddChecklistItem={handleQuickAddChecklistItem}
              onDeleteChecklistItem={handleDeleteChecklistItem}
              onEnterFocusStrike={enterFocusStrikePausedCb}
              onCompleteStrikeAction={handleCompleteStrikeAction}
              onToggleStrikeRequiresPhoto={handleToggleStrikeRequiresPhoto}
              onOpenProofModal={openProofModalCb}
              onRequestEditStrike={handleRequestEditStrike}
              onRequestDeleteStrike={handleRequestDeleteStrike}
              onLaunchConquerCeremony={handleLaunchConquerMountainCeremony}
              onZoomPhoto={setZoomedHistoryPhoto}
              onPlayWoodenFish={playWoodenFishCb}
              onPlayWoodblockStamp={playWoodblockStampCb}
              onShowMessage={showSternMessage}
              onRequestDeleteRitualGroup={requestDeleteRitualGroupCb}
              onDragStartRitualItem={handleDragStartRitualItem}
              onDragOverRitualItem={handleDragOverRitualItem}
              onDropRitualItem={handleDropRitualItem}
              onDragEndRitualItem={handleDragEndRitualItem}
              onMoveRitualItem={handleMoveRitualItem}
            />
          </Suspense>
        )}
        </ViewErrorBoundary>
      </main>

      {/* GLOBAL MODALS */}
      <AppModals
        db={db}
        todayStr={todayStr}
        timeLeftTodayLabel={timeLeftToday.label}
        todayLawPreview={todayLawPreview}
        remainingTaskMods={remainingTaskMods}
        maxDailyTaskMods={maxDailyTaskMods}
        goalModalOpen={goalModalOpen}
        editingGoalId={editingGoalId}
        goalTitleDraft={goalTitleDraft}
        goalCategoryDraft={goalCategoryDraft}
        goalDescDraft={goalDescDraft}
        goalVowDraft={goalVowDraft}
        goalHasDeadlineDraft={goalHasDeadlineDraft}
        goalTargetDateDraft={goalTargetDateDraft}
        goalMilestonesDraft={goalMilestonesDraft}
        newMilestoneText={newMilestoneText}
        onCloseGoalModal={() => setGoalModalOpen(false)}
        onSaveGoalModal={handleSaveGoalModal}
        onChangeGoalTitle={setGoalTitleDraft}
        onChangeGoalCategory={setGoalCategoryDraft}
        onChangeGoalDesc={setGoalDescDraft}
        onChangeGoalVow={setGoalVowDraft}
        onChangeGoalHasDeadline={setGoalHasDeadlineDraft}
        onChangeGoalTargetDate={setGoalTargetDateDraft}
        onChangeGoalMilestones={setGoalMilestonesDraft}
        onChangeNewMilestoneText={setNewMilestoneText}
        confirmDeleteTarget={confirmDeleteTarget}
        onCancelDeleteTarget={() => setConfirmDeleteTarget(null)}
        onConfirmDeleteTarget={handleConfirmDeleteTarget}
        violationModalOpen={violationModalOpen}
        lawVerdict={lawVerdict}
        onCloseViolationModal={() => {
          setViolationModalOpen(false);
          setLawVerdict(null);
        }}
        onGoToLawsTab={() => {
          setViolationModalOpen(false);
          setLawVerdict(null);
          if (focusedStrikeId) setIsFocusMinimized(true);
          setSelectedGoalId(null);
          setOuterTab('LAWS');
        }}
        onRunLawEvaluationTodayNow={handleRunLawEvaluationTodayNow}
        onUpdateViolationPostMortem={handleUpdateViolationPostMortem}
        proofModalTarget={proofModalTarget}
        onConfirmProofBatch={handleProofBatchConfirmed}
        onCancelProof={() => setProofModalTarget(null)}
        viewingScroll={viewingScroll}
        ceremonyScroll={ceremonyScroll}
        onFinishCeremony={handleFinishConquerCeremony}
        onCloseScrollViewer={() => {
          setViewingScroll(null);
          setCeremonyScroll(null);
        }}
        onExportedScrollPdf={(scrollId, pdfPath) => {
          persistDb((prev) => ({
            ...prev,
            sacredScrolls: prev.sacredScrolls.map((s) =>
              s.id === scrollId ? { ...s, exportedPdfUri: pdfPath } : s
            ),
          }));
        }}
        zoomedHistoryPhoto={zoomedHistoryPhoto}
        onCloseZoomedPhoto={() => setZoomedHistoryPhoto(null)}
        onDeleteStrikeProofPhoto={handleDeleteStrikeProofPhoto}
        strikeBeingEdited={strikeBeingEdited}
        editStrikeTitle={editStrikeTitle}
        editStrikePomo={editStrikePomo}
        editStrikeActivityType={editStrikeActivityType}
        editStrikeRequiresPhoto={editStrikeRequiresPhoto}
        onChangeEditStrikeTitle={setEditStrikeTitle}
        onChangeEditStrikePomo={setEditStrikePomo}
        onChangeEditStrikeActivityType={setEditStrikeActivityType}
        onToggleEditStrikeRequiresPhoto={() => setEditStrikeRequiresPhoto((v) => !v)}
        onCloseEditStrike={() => setStrikeBeingEdited(null)}
        onConfirmEditStrike={handleConfirmEditStrike}
        strikeBeingDeleted={strikeBeingDeleted}
        onCloseDeleteStrike={() => setStrikeBeingDeleted(null)}
        onConfirmDeleteStrike={handleConfirmDeleteStrike}
        showQuotaExhaustedModal={showQuotaExhaustedModal}
        onCloseQuotaExhaustedModal={() => setShowQuotaExhaustedModal(false)}
      />

      <DailyBriefingModal
        isOpen={shouldShowDailyBriefing}
        db={db}
        todayStr={todayStr}
        nowTick={nowTick}
        activeShiftMode={activeShiftMode}
        dayShiftStartTime={dayShiftStartTime}
        nightShiftStartTime={nightShiftStartTime}
        onConfirmWorkShift={handleConfirmWorkShift}
        onPopulateTodayFromSchedule={handlePopulateTodayFromSchedule}
        onSetMitStrike={handleSetMitStrike}
        onQuickCreateMitStrike={handleQuickCreateMitStrike}
        onCompleteBriefing={handleCompleteBriefing}
        onSkipToday={handleSkipBriefingToday}
      />

      <RoutineRunnerModal
        isOpen={Boolean(routineRunnerSteps && routineRunnerSteps.length > 0)}
        steps={routineRunnerSteps || []}
        onCompleteStep={handleCompleteRoutineRunnerStep}
        onMarkNotApplicableStep={handleMarkRoutineStepNotApplicable}
        onClose={() => setRoutineRunnerSteps(null)}
      />

      <QuickCommandPalette
        isOpen={commandPaletteOpen}
        db={db}
        onClose={() => setCommandPaletteOpen(false)}
        onSelectOuterTab={(tab) => {
          handleSwitchSuperApp('MONK');
          if (focusedStrikeId) setIsFocusMinimized(true);
          setSelectedGoalId(null);
          setOuterTab(tab);
        }}
        onOpenToolsHub={(toolId) => {
          if (toolId) {
            handleUpdateToolsHub((prev) => ({ ...prev, activeToolId: toolId }));
          }
          handleSwitchSuperApp('TOOLS');
        }}
        onOpenNotesHub={(targetSubTab = 'OVERVIEW') => {
          setNotesInitialSubTab(targetSubTab);
          handleSwitchSuperApp('NOTES');
        }}
        onOpenPasswordVault={() => {
          handleSwitchSuperApp('VAULT');
        }}
        onOpenFitnessHub={(targetSubTab = 'ANATOMY', targetMuscleId) => {
          setFitnessInitialSubTab(targetSubTab);
          if (targetMuscleId) setFitnessInitialMuscleId(targetMuscleId);
          handleSwitchSuperApp('FITNESS');
        }}
        onOpenBrainGym={(targetSubTab = 'ARENA', launch) => {
          setBrainInitialSubTab(targetSubTab);
          if (launch) {
            setBrainLaunchRequest({ ...launch, nonce: Date.now() });
          } else {
            setBrainLaunchRequest(null);
          }
          handleSwitchSuperApp('BRAIN');
        }}
        onOpenCaptureHub={(targetSubTab = 'STREAM') => {
          setCaptureInitialSubTab(targetSubTab);
          handleSwitchSuperApp('CAPTURE');
          if (targetSubTab === 'STREAM') {
            setCaptureFocusNonce((n) => n + 1);
          }
        }}
        onOpenTranslateHub={(pair) => {
          if (pair) {
            handleUpdateTranslateHub((prev) => ({
              ...prev,
              sourceLang: pair.sourceLang,
              targetLang: pair.targetLang,
            }));
          }
          handleSwitchSuperApp('TRANSLATE');
          setTranslateFocusNonce((n) => n + 1);
        }}
        onSelectGoal={(goalId) => {
          handleSwitchSuperApp('MONK');
          soundEngine.playWoodenFish(0.6);
          if (focusedStrikeId) setIsFocusMinimized(true);
          setSelectedGoalId(goalId);
          setInnerTab('DAILY_STRIKES');
        }}
        onEnterFocusStrike={(strike) => {
          handleSwitchSuperApp('MONK');
          openFocusStrike(strike, false);
        }}
        onOpenReflectionJournal={() => {
          handleSwitchSuperApp('MONK');
          handleOpenReflectionJournal();
        }}
        onOpenSleepModal={() => {
          soundEngine.playWoodenFish(0.6);
          setSleepModalOpen(true);
        }}
        onHardRefreshApp={handleHardRefreshApp}
      />

      {((focusedStrike && (isFocusMinimized || alwaysShowCornerHud)) ||
        (!focusedStrike && breakSecondsLeft !== null)) && (
        <PinnedCornerPomoWidget
          focusedStrike={focusedStrike}
          isFocusMinimized={isFocusMinimized}
          timerMode={timerMode}
          pomoSecondsLeft={pomoSecondsLeft}
          pomoTotalSeconds={pomoTotalSeconds}
          pomoRunning={pomoRunning}
          overtimeSeconds={overtimeSeconds}
          flowElapsedSeconds={flowElapsedSeconds}
          pomoSelectedMins={pomoSelectedMins}
          breakSecondsLeft={breakSecondsLeft}
          breakTotalSeconds={breakTotalSeconds}
          corner={pinnedCorner}
          isPipOpen={isPipOpen}
          onChangeCorner={handleChangePinnedCorner}
          onToggleRun={handleTogglePomoRun}
          onExtendMinutes={handleExtendPomoMinutes}
          onFinishSession={handleFinishActualPomoSession}
          onExpandFocusChamber={handleReturnToFocusChamber}
          onExitFocusMode={handleExitFocusAndCleanup}
          onCancelBreak={cancelBreakTimer}
          onTogglePip={() => void handleTogglePip()}
        />
      )}

      <PostPomoReadingPromptModal
        prompt={postPomoReadingPrompt}
        book={
          postPomoReadingPrompt
            ? (db.books || []).find((b) => b.id === postPomoReadingPrompt.bookId) || null
            : null
        }
        dailyGoalPages={readingStats.dailyGoalPages}
        dailyGoalMins={readingStats.dailyGoalMins}
        todayPagesBefore={readingStats.todayPages}
        todayMinsBefore={readingStats.todayMins}
        matchingRitualTitle={
          postPomoReadingPrompt
            ? findMatchingReadingRituals(db, todayStr).find((r) => !r.completedToday)?.itemTitle ||
              null
            : null
        }
        onConfirm={({ bookId, newCurrentPage, durationMins, syncToTimeAudit, highlightNote }) => {
          handleLogReadingSession({
            bookId,
            newCurrentPage,
            durationMins,
            syncToTimeAudit,
            highlightNote,
          });
          setPostPomoReadingPrompt(null);
        }}
        onClose={() => setPostPomoReadingPrompt(null)}
      />

      <SleepQuickModal
        isOpen={sleepModalOpen}
        todayStr={todayStr}
        activeShiftMode={activeShiftMode}
        currentSleepMins={todayTimeAudit.budgetBreakdown.sleepMins}
        currentSleepSource={todayTimeAudit.budgetBreakdown.sleepSource}
        currentSleepWindowLabel={todayTimeAudit.budgetBreakdown.sleepWindowLabel}
        todaySleepRecord={db.dailySleepLogs?.[todayStr] || null}
        defaultSleepMins={Math.round(getTimeAuditConfig(db).sleepHoursPerDay * 60)}
        hasSchedulePlan={Boolean(db.climbingSchedulePlan?.days?.length)}
        onSaveSleep={handleSaveSleep}
        onClearTodayOverride={handleClearTodaySleepOverride}
        onClose={() => setSleepModalOpen(false)}
      />

      <PomoIdleReminderModal
        isOpen={pomoReminderModalOpen}
        db={db}
        todayStr={todayStr}
        idleMins={pomoIdleStatus.idleMins}
        config={pomoIdleConfig}
        onStartStrikeFocus={(strike) => {
          const now = Date.now();
          markLocalPomoActivity(now);
          markLocalPomoReminded(now);
          setPomoReminderModalOpen(false);
          void desktopBridge.sendPomoReminderAction({ action: 'DISMISS' });
          soundEngine.playTempleBell(0.75);
          openFocusStrike(strike, true);
        }}
        onQuickCreateAndFocus={(params) => {
          const now = Date.now();
          markLocalPomoActivity(now);
          markLocalPomoReminded(now);
          setPomoReminderModalOpen(false);
          void desktopBridge.sendPomoReminderAction({ action: 'DISMISS' });
          handleQuickCreateUnifiedTask({
            goalId: params.goalId,
            title: params.title,
            activityType: params.activityType,
            requiredPomodoroMins: params.requiredPomodoroMins,
            requiresPhoto: params.requiresPhoto,
            startFocusNow: true,
          });
        }}
        onBackfillForgottenTime={handleBackfillForgottenPomoTime}
        onSnooze={handleSnoozePomoIdle}
        onUpdateConfig={handleUpdatePomoIdleConfig}
        onDismiss={handleDismissPomoReminder}
      />
    </div>
  );
};
