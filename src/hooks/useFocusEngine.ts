import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActiveTimerRecoveryState,
  DailyStrikeTodoEntity,
  FocusSessionLogEntity,
  MonkDatabaseSchema,
  PeakGoalEntity,
  TodoActivityType,
} from '../types/models';
import { AmbientSoundMode, soundEngine } from '../utils/soundEngine';
import { desktopBridge } from '../services/desktopBridge';
import { inferTodoActivityType, LiveActiveSessionInput } from '../services/timeAuditEngine';
import { formatDurationHM } from '../components/DurationHMInput';

const TIMER_RECOVERY_STORAGE_KEY = 'LEN_NUI_ACTIVE_TIMER_RECOVERY_V1';

export function computeStrikeAfterFocusMinutes(
  strike: DailyStrikeTodoEntity,
  earnedMins: number,
  endedNowMs: number = Date.now()
): {
  updatedStrike: DailyStrikeTodoEntity;
  autoCompleted: boolean;
  waitingForProof: boolean;
} {
  const safeEarned = Math.max(0, Math.round(earnedMins || 0));
  const nextCompletedMins = (strike.completedPomodoroMins || 0) + safeEarned;
  const targetMins = Math.max(1, strike.requiredPomodoroMins || 15);
  const hasPhoto =
    Boolean(strike.proofPhotoUri) ||
    Boolean(strike.proofPhotosList && strike.proofPhotosList.length > 0);
  const reachedTarget = nextCompletedMins >= targetMins;
  const alreadyDone = strike.status === 'COMPLETED';
  const autoCompleted = !alreadyDone && reachedTarget && (!strike.requiresPhoto || hasPhoto);
  const waitingForProof = !alreadyDone && reachedTarget && Boolean(strike.requiresPhoto && !hasPhoto);

  return {
    updatedStrike: {
      ...strike,
      status: alreadyDone || autoCompleted ? 'COMPLETED' : 'IN_PROGRESS',
      completedAt: autoCompleted ? endedNowMs : strike.completedAt,
      completedPomodoroMins: nextCompletedMins,
      pomodoroSessionsCount: (strike.pomodoroSessionsCount || 0) + (safeEarned > 0 ? 1 : 0),
      savedPomoSecondsLeft: null,
      savedPomoTotalSeconds: null,
      savedPomoSelectedMins: null,
    },
    autoCompleted,
    waitingForProof,
  };
}

export function buildFocusSessionLog(
  strike: DailyStrikeTodoEntity,
  durationMins: number,
  source: FocusSessionLogEntity['source'],
  dateStr: string,
  goals: PeakGoalEntity[],
  endedAtMs: number = Date.now()
): FocusSessionLogEntity {
  const mins = Math.max(1, Math.round(durationMins));
  const goalsMap = new Map(goals.map((g) => [g.id, g]));
  const actType = inferTodoActivityType(strike, goalsMap);
  return {
    id: `flog-${endedAtMs}-${Math.random().toString(36).slice(2, 6)}`,
    date: dateStr,
    startedAt: endedAtMs - mins * 60000,
    endedAt: endedAtMs,
    durationMins: mins,
    activityType: actType,
    goalId: strike.goalId,
    strikeId: strike.id,
    budgetSubTaskId: strike.budgetSubTaskId,
    title: strike.title,
    source,
  };
}

export function computeRecoveredElapsedSeconds(
  snapshot: ActiveTimerRecoveryState | null | undefined,
  nowMs: number = Date.now()
): number {
  if (!snapshot) return 0;
  if (nowMs - (snapshot.savedAtMs || 0) > 12 * 3600 * 1000) return 0;

  let secs = 0;
  if (snapshot.timerMode === 'FLOWTIME') {
    const runningDelta =
      snapshot.running && snapshot.flowStartMs
        ? Math.max(0, Math.floor((nowMs - snapshot.flowStartMs) / 1000))
        : 0;
    secs = Math.max(0, Math.round((snapshot.flowAccumulatedSecs || 0) + runningDelta));
  } else if (snapshot.overtimeStartMs !== null || (snapshot.overtimeBaseSecs || 0) > 0) {
    const otDelta =
      snapshot.running && snapshot.overtimeStartMs
        ? Math.max(0, Math.floor((nowMs - snapshot.overtimeStartMs) / 1000))
        : 0;
    secs = Math.max(0, Math.round(snapshot.pomoTotalSeconds + (snapshot.overtimeBaseSecs || 0) + otDelta));
  } else {
    const rem =
      snapshot.running && snapshot.pomoEndTimeMs
        ? Math.ceil((snapshot.pomoEndTimeMs - nowMs) / 1000)
        : snapshot.pomoSecondsLeft;
    if (rem <= 0) {
      const otAfterTarget =
        snapshot.running && snapshot.pomoEndTimeMs && nowMs > snapshot.pomoEndTimeMs
          ? Math.floor((nowMs - snapshot.pomoEndTimeMs) / 1000)
          : 0;
      secs = Math.max(0, Math.round(snapshot.pomoTotalSeconds + otAfterTarget));
    } else {
      secs = Math.max(0, Math.round(snapshot.pomoTotalSeconds - rem));
    }
  }
  return Math.min(12 * 3600, secs);
}

function readRecoveryFromLocalStorage(): ActiveTimerRecoveryState | null {
  try {
    const raw = localStorage.getItem(TIMER_RECOVERY_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ActiveTimerRecoveryState) : null;
  } catch {
    return null;
  }
}

function writeRecoveryToLocalStorage(snap: ActiveTimerRecoveryState | null) {
  try {
    if (!snap) {
      localStorage.removeItem(TIMER_RECOVERY_STORAGE_KEY);
    } else {
      localStorage.setItem(TIMER_RECOVERY_STORAGE_KEY, JSON.stringify(snap));
    }
  } catch {
    // Ignore storage error
  }
}

export interface InterruptedSessionPrompt {
  snapshot: ActiveTimerRecoveryState;
  strike: DailyStrikeTodoEntity;
  recoveredElapsedSecs: number;
}

interface UseFocusEngineOptions {
  db: MonkDatabaseSchema;
  dbRef: React.MutableRefObject<MonkDatabaseSchema>;
  dbLoaded: boolean;
  todayStr: string;
  persistDb: (updater: (prev: MonkDatabaseSchema) => MonkDatabaseSchema) => void;
  showSternMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
  onSessionLogged?: (payload: {
    strike: DailyStrikeTodoEntity;
    earnedMins: number;
    source: FocusSessionLogEntity['source'];
  }) => void;
}

export function useFocusEngine({
  db,
  dbRef,
  dbLoaded,
  todayStr,
  persistDb,
  showSternMessage,
  onSessionLogged,
}: UseFocusEngineOptions) {
  const onSessionLoggedRef = useRef(onSessionLogged);
  onSessionLoggedRef.current = onSessionLogged;
  const [focusedStrikeId, setFocusedStrikeId] = useState<string | null>(null);
  const [timerMode, setTimerMode] = useState<'POMODORO' | 'FLOWTIME'>('POMODORO');
  const timerModeRef = useRef<'POMODORO' | 'FLOWTIME'>('POMODORO');
  timerModeRef.current = timerMode;

  const [allowFlowOvertime, setAllowFlowOvertime] = useState<boolean>(true);
  const allowFlowOvertimeRef = useRef<boolean>(true);
  allowFlowOvertimeRef.current = allowFlowOvertime;

  const [pomoSecondsLeft, setPomoSecondsLeft] = useState<number>(25 * 60);
  const [pomoTotalSeconds, setPomoTotalSeconds] = useState<number>(25 * 60);
  const [pomoRunning, setPomoRunning] = useState<boolean>(false);
  const [overtimeSeconds, setOvertimeSeconds] = useState<number>(0);
  const [flowElapsedSeconds, setFlowElapsedSeconds] = useState<number>(0);

  const pomoStartMinsRef = useRef<number>(25);
  const pomoEndTimeMsRef = useRef<number | null>(null);
  const pomoSecondsLeftRef = useRef<number>(25 * 60);
  const pomoCompletedGuardRef = useRef<boolean>(false);
  const overtimeStartMsRef = useRef<number | null>(null);
  const overtimeBaseSecsRef = useRef<number>(0);
  const flowStartMsRef = useRef<number | null>(null);
  const flowAccumulatedSecsRef = useRef<number>(0);

  const [ambientMode, setAmbientMode] = useState<AmbientSoundMode>('OFF');
  const [ambientVolume, setAmbientVolume] = useState<number>(0.35);
  const [breakSecondsLeft, setBreakSecondsLeft] = useState<number | null>(null);
  const [breakTotalSeconds, setBreakTotalSeconds] = useState<number>(300);
  const breakEndTimeMsRef = useRef<number | null>(null);
  const lastTrayPomoSyncAtRef = useRef<number>(0);
  const lastTrayPomoSyncKeyRef = useRef<string>('');

  const [interruptedSession, setInterruptedSession] = useState<InterruptedSessionPrompt | null>(
    null
  );
  const recoveryCheckedRef = useRef<boolean>(false);

  const focusedStrike: DailyStrikeTodoEntity | null = useMemo(() => {
    if (!focusedStrikeId) return null;
    return db.dailyStrikes.find((s) => s.id === focusedStrikeId) || null;
  }, [db.dailyStrikes, focusedStrikeId]);

  const focusedActivityType: TodoActivityType = useMemo(() => {
    if (!focusedStrike) return 'DEEP_WORK';
    return inferTodoActivityType(
      focusedStrike,
      new Map(db.peakGoals.map((g) => [g.id, g]))
    );
  }, [focusedStrike, db.peakGoals]);

  const getLiveRemainingSeconds = useCallback(() => {
    if (pomoRunning && pomoEndTimeMsRef.current !== null) {
      return Math.max(0, Math.ceil((pomoEndTimeMsRef.current - Date.now()) / 1000));
    }
    return pomoSecondsLeftRef.current;
  }, [pomoRunning]);

  const getLiveOvertimeSeconds = useCallback(() => {
    if (timerModeRef.current !== 'POMODORO') return 0;
    if (pomoRunning && overtimeStartMsRef.current !== null) {
      return (
        overtimeBaseSecsRef.current +
        Math.max(0, Math.floor((Date.now() - overtimeStartMsRef.current) / 1000))
      );
    }
    return overtimeBaseSecsRef.current;
  }, [pomoRunning]);

  const getLiveElapsedSeconds = useCallback(() => {
    if (timerModeRef.current === 'FLOWTIME') {
      if (pomoRunning && flowStartMsRef.current !== null) {
        return (
          flowAccumulatedSecsRef.current +
          Math.max(0, Math.floor((Date.now() - flowStartMsRef.current) / 1000))
        );
      }
      return flowAccumulatedSecsRef.current;
    }
    return Math.max(0, pomoTotalSeconds - getLiveRemainingSeconds()) + getLiveOvertimeSeconds();
  }, [pomoRunning, pomoTotalSeconds, getLiveRemainingSeconds, getLiveOvertimeSeconds]);

  const buildRecoverySnapshot = useCallback(
    (runningOverride?: boolean): ActiveTimerRecoveryState | null => {
      if (!focusedStrikeId) return null;
      const target = dbRef.current.dailyStrikes.find((s) => s.id === focusedStrikeId);
      const isRun = runningOverride ?? pomoRunning;
      const snap: ActiveTimerRecoveryState = {
        strikeId: focusedStrikeId,
        strikeTitle: target?.title || '',
        timerMode: timerModeRef.current,
        running: isRun,
        pomoTotalSeconds,
        pomoSelectedMins: pomoStartMinsRef.current,
        pomoEndTimeMs: pomoEndTimeMsRef.current,
        pomoSecondsLeft: pomoSecondsLeftRef.current,
        overtimeBaseSecs: overtimeBaseSecsRef.current,
        overtimeStartMs: overtimeStartMsRef.current,
        flowAccumulatedSecs: flowAccumulatedSecsRef.current,
        flowStartMs: flowStartMsRef.current,
        savedAtMs: Date.now(),
      };
      if (computeRecoveredElapsedSeconds(snap, Date.now()) < 5 && !isRun) {
        return null;
      }
      return snap;
    },
    [focusedStrikeId, dbRef, pomoRunning, pomoTotalSeconds]
  );

  const clearRecoverySnapshot = useCallback(() => {
    writeRecoveryToLocalStorage(null);
    if (dbRef.current.session.activeTimerRecovery) {
      persistDb((prev) => ({
        ...prev,
        session: {
          ...prev.session,
          activeTimerRecovery: null,
        },
      }));
    }
  }, [dbRef, persistDb]);

  // Check once after DB loads if a Flowtime / Overtime / Pomodoro session was interrupted by reload/shutdown
  useEffect(() => {
    if (!dbLoaded || recoveryCheckedRef.current) return;
    recoveryCheckedRef.current = true;
    const localSnap = readRecoveryFromLocalStorage();
    const dbSnap = dbRef.current.session.activeTimerRecovery || null;
    const chosen =
      localSnap && dbSnap
        ? localSnap.savedAtMs >= dbSnap.savedAtMs
          ? localSnap
          : dbSnap
        : localSnap || dbSnap;
    if (!chosen) return;
    const elapsed = computeRecoveredElapsedSeconds(chosen, Date.now());
    const strike = dbRef.current.dailyStrikes.find((s) => s.id === chosen.strikeId);
    if (elapsed >= 15 && strike) {
      setInterruptedSession({
        snapshot: chosen,
        strike,
        recoveredElapsedSecs: elapsed,
      });
    } else {
      writeRecoveryToLocalStorage(null);
    }
  }, [dbLoaded, dbRef]);

  const enterFocusModeForStrike = useCallback(
    (
      strike: DailyStrikeTodoEntity,
      autoStart: boolean = false,
      overrideDurationMins?: number
    ) => {
      setInterruptedSession(null);
      setFocusedStrikeId(strike.id);
      const hasSavedPause =
        !overrideDurationMins &&
        strike.savedPomoSecondsLeft != null &&
        strike.savedPomoTotalSeconds != null &&
        strike.savedPomoSecondsLeft > 0 &&
        strike.savedPomoSecondsLeft < strike.savedPomoTotalSeconds;

      const mins = hasSavedPause
        ? Math.max(5, strike.savedPomoSelectedMins || Math.round(strike.savedPomoTotalSeconds! / 60))
        : Math.max(5, Math.min(180, Math.round(overrideDurationMins || strike.requiredPomodoroMins || 25)));
      const totalSecs = hasSavedPause ? strike.savedPomoTotalSeconds! : mins * 60;
      const leftSecs = hasSavedPause ? strike.savedPomoSecondsLeft! : totalSecs;

      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      flowStartMsRef.current = null;
      flowAccumulatedSecsRef.current = 0;
      setOvertimeSeconds(0);
      setFlowElapsedSeconds(0);
      setTimerMode('POMODORO');
      timerModeRef.current = 'POMODORO';

      pomoStartMinsRef.current = mins;
      pomoSecondsLeftRef.current = leftSecs;
      pomoCompletedGuardRef.current = false;
      setPomoTotalSeconds(totalSecs);
      setPomoSecondsLeft(leftSecs);
      if (autoStart) {
        pomoEndTimeMsRef.current = Date.now() + leftSecs * 1000;
        setPomoRunning(true);
      } else {
        pomoEndTimeMsRef.current = null;
        setPomoRunning(false);
      }
    },
    []
  );

  const handleTogglePomoRun = useCallback(() => {
    if (timerModeRef.current === 'FLOWTIME') {
      if (pomoRunning) {
        const totalFlow =
          flowAccumulatedSecsRef.current +
          (flowStartMsRef.current
            ? Math.max(0, Math.floor((Date.now() - flowStartMsRef.current) / 1000))
            : 0);
        flowAccumulatedSecsRef.current = totalFlow;
        flowStartMsRef.current = null;
        setFlowElapsedSeconds(totalFlow);
        setPomoRunning(false);
        writeRecoveryToLocalStorage(buildRecoverySnapshot(false));
      } else {
        flowStartMsRef.current = Date.now();
        soundEngine.playTempleBell(0.85);
        setPomoRunning(true);
        writeRecoveryToLocalStorage(buildRecoverySnapshot(true));
      }
      return;
    }

    if (pomoRunning) {
      if (overtimeStartMsRef.current !== null) {
        const ot = getLiveOvertimeSeconds();
        overtimeBaseSecsRef.current = ot;
        overtimeStartMsRef.current = null;
        setOvertimeSeconds(ot);
        pomoSecondsLeftRef.current = 0;
        setPomoSecondsLeft(0);
        pomoEndTimeMsRef.current = null;
        setPomoRunning(false);
        writeRecoveryToLocalStorage(buildRecoverySnapshot(false));
        return;
      }

      const rem =
        pomoEndTimeMsRef.current !== null
          ? Math.max(0, Math.ceil((pomoEndTimeMsRef.current - Date.now()) / 1000))
          : pomoSecondsLeftRef.current;
      pomoSecondsLeftRef.current = rem;
      setPomoSecondsLeft(rem);
      pomoEndTimeMsRef.current = null;
      setPomoRunning(false);
      writeRecoveryToLocalStorage(buildRecoverySnapshot(false));

      if (focusedStrikeId && rem > 0 && rem < pomoTotalSeconds) {
        const selectedMins = pomoStartMinsRef.current;
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) =>
            s.id === focusedStrikeId
              ? {
                  ...s,
                  status: s.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
                  savedPomoSecondsLeft: rem,
                  savedPomoTotalSeconds: pomoTotalSeconds,
                  savedPomoSelectedMins: selectedMins,
                }
              : s
          ),
        }));
      }
    } else {
      if (overtimeBaseSecsRef.current > 0) {
        overtimeStartMsRef.current = Date.now();
        soundEngine.playTempleBell(0.65);
        setPomoRunning(true);
        writeRecoveryToLocalStorage(buildRecoverySnapshot(true));
        return;
      }
      const secs =
        pomoSecondsLeftRef.current > 0
          ? pomoSecondsLeftRef.current
          : pomoStartMinsRef.current * 60;
      pomoCompletedGuardRef.current = false;
      pomoSecondsLeftRef.current = secs;
      pomoEndTimeMsRef.current = Date.now() + secs * 1000;
      soundEngine.playTempleBell(0.85);
      setPomoRunning(true);
      writeRecoveryToLocalStorage(buildRecoverySnapshot(true));
    }
  }, [
    pomoRunning,
    focusedStrikeId,
    pomoTotalSeconds,
    persistDb,
    getLiveOvertimeSeconds,
    buildRecoverySnapshot,
  ]);

  const handleChangeTimerMode = useCallback(
    (nextMode: 'POMODORO' | 'FLOWTIME') => {
      if (nextMode === timerModeRef.current) return;
      soundEngine.playWoodenFish(0.6);
      if (pomoRunning) {
        handleTogglePomoRun();
      }
      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      setOvertimeSeconds(0);
      flowStartMsRef.current = null;
      flowAccumulatedSecsRef.current = 0;
      setFlowElapsedSeconds(0);
      timerModeRef.current = nextMode;
      setTimerMode(nextMode);
      writeRecoveryToLocalStorage(null);
    },
    [pomoRunning, handleTogglePomoRun]
  );

  const handleExtendPomoMinutes = useCallback(
    (deltaMins: number) => {
      const addSecs = Math.max(60, Math.round(deltaMins * 60));
      soundEngine.playWoodenFish(0.65);
      if (timerModeRef.current !== 'POMODORO') return;

      const curOt = getLiveOvertimeSeconds();
      if (curOt > 0 || overtimeStartMsRef.current !== null) {
        const workedSecs = pomoTotalSeconds + curOt;
        const nextTotal = workedSecs + addSecs;
        overtimeStartMsRef.current = null;
        overtimeBaseSecsRef.current = 0;
        setOvertimeSeconds(0);
        pomoCompletedGuardRef.current = false;
        pomoStartMinsRef.current = Math.round(nextTotal / 60);
        pomoSecondsLeftRef.current = addSecs;
        setPomoTotalSeconds(nextTotal);
        setPomoSecondsLeft(addSecs);
        if (pomoRunning) {
          pomoEndTimeMsRef.current = Date.now() + addSecs * 1000;
        }
        writeRecoveryToLocalStorage(buildRecoverySnapshot());
        return;
      }

      const curRem = getLiveRemainingSeconds();
      const nextRem = curRem + addSecs;
      const nextTotal = pomoTotalSeconds + addSecs;
      pomoCompletedGuardRef.current = false;
      pomoStartMinsRef.current = Math.round(nextTotal / 60);
      pomoSecondsLeftRef.current = nextRem;
      setPomoTotalSeconds(nextTotal);
      setPomoSecondsLeft(nextRem);
      if (pomoRunning) {
        pomoEndTimeMsRef.current = Date.now() + nextRem * 1000;
      }
      writeRecoveryToLocalStorage(buildRecoverySnapshot());
    },
    [pomoTotalSeconds, pomoRunning, getLiveRemainingSeconds, getLiveOvertimeSeconds, buildRecoverySnapshot]
  );

  const handleSelectDuration = useCallback(
    (mins: number) => {
      if (!focusedStrikeId) return;
      const secs = mins * 60;
      pomoStartMinsRef.current = mins;
      pomoEndTimeMsRef.current = null;
      pomoCompletedGuardRef.current = false;
      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      setOvertimeSeconds(0);
      pomoSecondsLeftRef.current = secs;
      setPomoRunning(false);
      setPomoTotalSeconds(secs);
      setPomoSecondsLeft(secs);
      writeRecoveryToLocalStorage(null);
      persistDb((prev) => ({
        ...prev,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.id === focusedStrikeId
            ? {
                ...s,
                requiredPomodoroMins: mins,
                savedPomoSecondsLeft: null,
                savedPomoTotalSeconds: null,
                savedPomoSelectedMins: null,
              }
            : s
        ),
      }));
    },
    [focusedStrikeId, persistDb]
  );

  const handleExitFocusMode = useCallback(() => {
    if (focusedStrikeId && timerModeRef.current === 'POMODORO') {
      const rem = getLiveRemainingSeconds();
      const selectedMins = pomoStartMinsRef.current;
      if (rem > 0 && rem < pomoTotalSeconds) {
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) =>
            s.id === focusedStrikeId
              ? {
                  ...s,
                  status: s.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
                  savedPomoSecondsLeft: rem,
                  savedPomoTotalSeconds: pomoTotalSeconds,
                  savedPomoSelectedMins: selectedMins,
                }
              : s
          ),
        }));
      } else {
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) =>
            s.id === focusedStrikeId
              ? {
                  ...s,
                  savedPomoSecondsLeft: null,
                  savedPomoTotalSeconds: null,
                  savedPomoSelectedMins: null,
                }
              : s
          ),
        }));
      }
    }
    pomoEndTimeMsRef.current = null;
    overtimeStartMsRef.current = null;
    overtimeBaseSecsRef.current = 0;
    flowStartMsRef.current = null;
    flowAccumulatedSecsRef.current = 0;
    setOvertimeSeconds(0);
    setFlowElapsedSeconds(0);
    setPomoRunning(false);
    setFocusedStrikeId(null);
    clearRecoverySnapshot();
  }, [focusedStrikeId, getLiveRemainingSeconds, pomoTotalSeconds, persistDb, clearRecoverySnapshot]);

  const handleResetPomoTimer = useCallback(
    (minsOverride?: number) => {
      const mins = minsOverride ?? pomoStartMinsRef.current;
      const secs = mins * 60;
      pomoEndTimeMsRef.current = null;
      pomoCompletedGuardRef.current = false;
      pomoSecondsLeftRef.current = secs;
      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      flowStartMsRef.current = null;
      flowAccumulatedSecsRef.current = 0;
      setOvertimeSeconds(0);
      setFlowElapsedSeconds(0);
      setPomoRunning(false);
      setPomoTotalSeconds(secs);
      setPomoSecondsLeft(secs);
      clearRecoverySnapshot();
      if (focusedStrikeId) {
        persistDb((prev) => ({
          ...prev,
          dailyStrikes: prev.dailyStrikes.map((s) =>
            s.id === focusedStrikeId
              ? {
                  ...s,
                  savedPomoSecondsLeft: null,
                  savedPomoTotalSeconds: null,
                  savedPomoSelectedMins: null,
                }
              : s
          ),
        }));
      }
    },
    [focusedStrikeId, persistDb, clearRecoverySnapshot]
  );

  const startBreakTimer = useCallback((mins: number = 5) => {
    const secs = Math.max(60, Math.round(mins * 60));
    breakEndTimeMsRef.current = Date.now() + secs * 1000;
    setBreakTotalSeconds(secs);
    setBreakSecondsLeft(secs);
  }, []);

  const cancelBreakTimer = useCallback(() => {
    breakEndTimeMsRef.current = null;
    setBreakSecondsLeft(null);
  }, []);

  const handleChangeAmbientMode = useCallback(
    (mode: AmbientSoundMode) => {
      setAmbientMode(mode);
      soundEngine.setAmbientSound(mode, ambientVolume);
    },
    [ambientVolume]
  );

  const handleChangeAmbientVolume = useCallback((vol: number) => {
    setAmbientVolume(vol);
    soundEngine.setAmbientVolume(vol);
  }, []);

  const handleFinishActualPomoSession = useCallback(() => {
    if (!focusedStrikeId) return;
    const elapsedSecs = getLiveElapsedSeconds();
    if (elapsedSecs <= 0) {
      soundEngine.playWoodenFish(0.5);
      showSternMessage(
        'CHƯA CÓ THỜI GIAN TẬP TRUNG THỰC TẾ',
        'Đồng hồ chưa chạy giây nào trong hiệp này. Hãy bấm Bắt Đầu trước rồi chốt hiệp khi muốn lưu kết quả!',
        'info'
      );
      return;
    }

    const activeMode = timerModeRef.current;
    const earnedMins = Math.max(1, Math.round(elapsedSecs / 60));
    const plannedMins = pomoStartMinsRef.current;
    const logSource =
      activeMode === 'POMODORO' && elapsedSecs >= pomoTotalSeconds
        ? 'POMODORO_FULL'
        : 'POMODORO_EARLY_FINISH';
    const suggestedBreakMins =
      activeMode === 'FLOWTIME' ? Math.max(5, Math.min(20, Math.round(earnedMins / 5))) : 5;

    soundEngine.playTempleBell(0.95);
    const completedStrikeSnapshot = dbRef.current.dailyStrikes.find(
      (s) => s.id === focusedStrikeId
    );
    handleResetPomoTimer(plannedMins);
    const endedNow = Date.now();
    const previewResult = completedStrikeSnapshot
      ? computeStrikeAfterFocusMinutes(completedStrikeSnapshot, earnedMins, endedNow)
      : null;

    persistDb((prev) => {
      const targetStrike = prev.dailyStrikes.find((s) => s.id === focusedStrikeId);
      const nextLogs = targetStrike
        ? [
            buildFocusSessionLog(
              targetStrike,
              earnedMins,
              logSource,
              todayStr,
              prev.peakGoals,
              endedNow
            ),
            ...(prev.focusSessionLogs || []),
          ]
        : prev.focusSessionLogs || [];
      return {
        ...prev,
        focusSessionLogs: nextLogs,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.id === focusedStrikeId
            ? computeStrikeAfterFocusMinutes(s, earnedMins, endedNow).updatedStrike
            : s
        ),
      };
    });
    startBreakTimer(suggestedBreakMins);
    showSternMessage(
      previewResult?.autoCompleted
        ? '🏆 ĐÃ CHỐT HIỆP & TỰ ĐỘNG HOÀN THÀNH NHIỆM VỤ!'
        : '✓ ĐÃ CHỐT HIỆP TẬP TRUNG!',
      previewResult?.autoCompleted
        ? `Đã cộng +${formatDurationHM(earnedMins)} thực tế và tự động tích hoàn thành "${completedStrikeSnapshot?.title}" trên Danh Sách Todo & Quỹ Thời Gian (kích hoạt nghỉ ${suggestedBreakMins}p).`
        : previewResult?.waitingForProof
        ? `Đã cộng +${formatDurationHM(earnedMins)} thực tế (đủ mục tiêu thời lượng) — hãy tải ảnh PoW để hoàn thành nhiệm vụ này.`
        : `Đã cộng đúng ${formatDurationHM(earnedMins)} (${earnedMins} phút) thực tế vào Sổ Quỹ Thời Gian & kích hoạt đồng hồ nghỉ phục hồi ${suggestedBreakMins}p.`,
      'seal'
    );
    if (completedStrikeSnapshot && onSessionLoggedRef.current) {
      onSessionLoggedRef.current({
        strike: completedStrikeSnapshot,
        earnedMins,
        source: logSource,
      });
    }
  }, [
    focusedStrikeId,
    dbRef,
    getLiveElapsedSeconds,
    pomoTotalSeconds,
    handleResetPomoTimer,
    persistDb,
    todayStr,
    startBreakTimer,
    showSternMessage,
  ]);

  const handleResumeInterruptedSession = useCallback(() => {
    if (!interruptedSession) return;
    const { snapshot, strike, recoveredElapsedSecs } = interruptedSession;
    setInterruptedSession(null);
    setFocusedStrikeId(strike.id);
    pomoCompletedGuardRef.current = false;

    if (snapshot.timerMode === 'FLOWTIME') {
      timerModeRef.current = 'FLOWTIME';
      setTimerMode('FLOWTIME');
      flowAccumulatedSecsRef.current = recoveredElapsedSecs;
      flowStartMsRef.current = Date.now();
      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      setOvertimeSeconds(0);
      setFlowElapsedSeconds(recoveredElapsedSecs);
      pomoEndTimeMsRef.current = null;
      setPomoTotalSeconds(snapshot.pomoTotalSeconds);
      setPomoSecondsLeft(snapshot.pomoTotalSeconds);
      pomoStartMinsRef.current = snapshot.pomoSelectedMins || 25;
      setPomoRunning(true);
    } else if (recoveredElapsedSecs >= snapshot.pomoTotalSeconds) {
      const ot = Math.max(1, recoveredElapsedSecs - snapshot.pomoTotalSeconds);
      timerModeRef.current = 'POMODORO';
      setTimerMode('POMODORO');
      overtimeBaseSecsRef.current = ot;
      overtimeStartMsRef.current = Date.now();
      flowAccumulatedSecsRef.current = 0;
      flowStartMsRef.current = null;
      pomoEndTimeMsRef.current = null;
      pomoSecondsLeftRef.current = 0;
      pomoStartMinsRef.current = snapshot.pomoSelectedMins || Math.round(snapshot.pomoTotalSeconds / 60);
      setPomoTotalSeconds(snapshot.pomoTotalSeconds);
      setPomoSecondsLeft(0);
      setOvertimeSeconds(ot);
      setFlowElapsedSeconds(0);
      setPomoRunning(true);
    } else {
      const rem = Math.max(1, snapshot.pomoTotalSeconds - recoveredElapsedSecs);
      timerModeRef.current = 'POMODORO';
      setTimerMode('POMODORO');
      overtimeStartMsRef.current = null;
      overtimeBaseSecsRef.current = 0;
      flowAccumulatedSecsRef.current = 0;
      flowStartMsRef.current = null;
      pomoStartMinsRef.current = snapshot.pomoSelectedMins || Math.round(snapshot.pomoTotalSeconds / 60);
      pomoSecondsLeftRef.current = rem;
      pomoEndTimeMsRef.current = Date.now() + rem * 1000;
      setPomoTotalSeconds(snapshot.pomoTotalSeconds);
      setPomoSecondsLeft(rem);
      setOvertimeSeconds(0);
      setFlowElapsedSeconds(0);
      setPomoRunning(true);
    }
    soundEngine.playTempleBell(0.75);
  }, [interruptedSession]);

  const handleCommitInterruptedSession = useCallback(() => {
    if (!interruptedSession) return;
    const { snapshot, strike, recoveredElapsedSecs } = interruptedSession;
    const earnedMins = Math.max(1, Math.round(recoveredElapsedSecs / 60));
    const endedNow = Date.now();
    const logSource =
      snapshot.timerMode === 'POMODORO' && recoveredElapsedSecs >= snapshot.pomoTotalSeconds
        ? 'POMODORO_FULL'
        : 'POMODORO_EARLY_FINISH';
    setInterruptedSession(null);
    clearRecoverySnapshot();
    soundEngine.playWoodblockStampSound();
    const previewRes = computeStrikeAfterFocusMinutes(strike, earnedMins, endedNow);
    persistDb((prev) => {
      const target = prev.dailyStrikes.find((s) => s.id === strike.id);
      const nextLogs = target
        ? [
            buildFocusSessionLog(target, earnedMins, logSource, todayStr, prev.peakGoals, endedNow),
            ...(prev.focusSessionLogs || []),
          ]
        : prev.focusSessionLogs || [];
      return {
        ...prev,
        focusSessionLogs: nextLogs,
        dailyStrikes: prev.dailyStrikes.map((s) =>
          s.id === strike.id
            ? computeStrikeAfterFocusMinutes(s, earnedMins, endedNow).updatedStrike
            : s
        ),
      };
    });
    showSternMessage(
      previewRes.autoCompleted
        ? '🛡️ ĐÃ CỨU PHÚT & TỰ ĐỘNG TÍCH HOÀN THÀNH!'
        : '🛡️ ĐÃ CỨU PHÚT TẬP TRUNG THẤT LẠC',
      previewRes.autoCompleted
        ? `Đã cộng +${formatDurationHM(earnedMins)} từ phiên "${strike.title}" và tự động tích hoàn thành trên Danh Sách Todo.`
        : `Đã cộng +${formatDurationHM(earnedMins)} từ phiên "${strike.title}" vừa khôi phục vào Sổ Quỹ Thời Gian.`,
      'seal'
    );
    if (onSessionLoggedRef.current) {
      onSessionLoggedRef.current({
        strike,
        earnedMins,
        source: logSource,
      });
    }
  }, [interruptedSession, clearRecoverySnapshot, persistDb, todayStr, showSternMessage]);

  const handleDiscardInterruptedSession = useCallback(() => {
    setInterruptedSession(null);
    clearRecoverySnapshot();
  }, [clearRecoverySnapshot]);

  // Anti-Drift Pomodoro + Flowtime + Overtime Countdown Loop + Crash-Safe Recovery Snapshot
  useEffect(() => {
    if (!pomoRunning || !focusedStrikeId) return;

    const persistRecoveryOnUnload = () => {
      const snap = buildRecoverySnapshot(true);
      writeRecoveryToLocalStorage(snap);
      if (snap) {
        const nextDb: MonkDatabaseSchema = {
          ...dbRef.current,
          session: {
            ...dbRef.current.session,
            activeTimerRecovery: snap,
          },
          dailyStrikes:
            timerModeRef.current === 'POMODORO' &&
            overtimeStartMsRef.current === null &&
            pomoEndTimeMsRef.current !== null
              ? dbRef.current.dailyStrikes.map((s) => {
                  const rem = Math.max(0, Math.ceil((pomoEndTimeMsRef.current! - Date.now()) / 1000));
                  return s.id === focusedStrikeId && rem > 0 && rem < pomoTotalSeconds
                    ? {
                        ...s,
                        status: s.status === 'COMPLETED' ? 'COMPLETED' : 'IN_PROGRESS',
                        savedPomoSecondsLeft: rem,
                        savedPomoTotalSeconds: pomoTotalSeconds,
                        savedPomoSelectedMins: pomoStartMinsRef.current,
                      }
                    : s;
                })
              : dbRef.current.dailyStrikes,
        };
        desktopBridge.saveDatabase(nextDb, true);
      }
    };

    const periodicSaveId = window.setInterval(() => {
      writeRecoveryToLocalStorage(buildRecoverySnapshot(true));
    }, 10000);

    if (timerModeRef.current === 'FLOWTIME') {
      if (flowStartMsRef.current === null) {
        flowStartMsRef.current = Date.now();
      }
      const syncFlow = () => {
        if (flowStartMsRef.current === null) return;
        const total =
          flowAccumulatedSecsRef.current +
          Math.max(0, Math.floor((Date.now() - flowStartMsRef.current) / 1000));
        setFlowElapsedSeconds(total);
      };
      syncFlow();
      const timer = window.setInterval(syncFlow, 500);
      window.addEventListener('focus', syncFlow);
      document.addEventListener('visibilitychange', syncFlow);
      window.addEventListener('beforeunload', persistRecoveryOnUnload);
      return () => {
        window.clearInterval(timer);
        window.clearInterval(periodicSaveId);
        window.removeEventListener('focus', syncFlow);
        document.removeEventListener('visibilitychange', syncFlow);
        window.removeEventListener('beforeunload', persistRecoveryOnUnload);
      };
    }

    if (overtimeStartMsRef.current === null && pomoEndTimeMsRef.current === null) {
      pomoEndTimeMsRef.current = Date.now() + pomoSecondsLeftRef.current * 1000;
    }

    const syncRemaining = () => {
      if (overtimeStartMsRef.current !== null) {
        const ot =
          overtimeBaseSecsRef.current +
          Math.max(0, Math.floor((Date.now() - overtimeStartMsRef.current) / 1000));
        setOvertimeSeconds(ot);
        return;
      }

      if (!pomoEndTimeMsRef.current || pomoCompletedGuardRef.current) return;
      const rem = Math.max(0, Math.ceil((pomoEndTimeMsRef.current - Date.now()) / 1000));
      if (rem !== pomoSecondsLeftRef.current) {
        pomoSecondsLeftRef.current = rem;
        setPomoSecondsLeft(rem);
      }

      if (rem <= 0) {
        if (allowFlowOvertimeRef.current) {
          soundEngine.playTempleBell(1.0);
          overtimeStartMsRef.current = pomoEndTimeMsRef.current || Date.now();
          overtimeBaseSecsRef.current = 0;
          pomoEndTimeMsRef.current = null;
          pomoSecondsLeftRef.current = 0;
          setPomoSecondsLeft(0);
          setOvertimeSeconds(1);
          writeRecoveryToLocalStorage(buildRecoverySnapshot(true));
          showSternMessage(
            '🌊 ĐÃ ĐẠT MỐC POMODORO — TIẾP TỤC ĐẾM VƯỢT GIỜ FLOW!',
            'Không cắt ngang cảm hứng! Đồng hồ đang tự đếm thêm thời gian vượt giờ. Bấm "Chốt hiệp" bất cứ lúc nào để lưu toàn bộ phút thực tế.',
            'seal'
          );
          return;
        }

        pomoCompletedGuardRef.current = true;
        pomoEndTimeMsRef.current = null;
        soundEngine.playTempleBell(1.0);
        setPomoRunning(false);
        clearRecoverySnapshot();
        const earned = pomoStartMinsRef.current;
        pomoSecondsLeftRef.current = earned * 60;
        setPomoTotalSeconds(earned * 60);
        setPomoSecondsLeft(earned * 60);
        const endedNow = Date.now();
        const completedStrikeSnapshot = dbRef.current.dailyStrikes.find(
          (s) => s.id === focusedStrikeId
        );
        const previewFull = completedStrikeSnapshot
          ? computeStrikeAfterFocusMinutes(completedStrikeSnapshot, earned, endedNow)
          : null;

        persistDb((prev) => {
          const targetStrike = prev.dailyStrikes.find((s) => s.id === focusedStrikeId);
          const nextLogs = targetStrike
            ? [
                buildFocusSessionLog(
                  targetStrike,
                  earned,
                  'POMODORO_FULL',
                  todayStr,
                  prev.peakGoals,
                  endedNow
                ),
                ...(prev.focusSessionLogs || []),
              ]
            : prev.focusSessionLogs || [];
          return {
            ...prev,
            focusSessionLogs: nextLogs,
            dailyStrikes: prev.dailyStrikes.map((s) =>
              s.id === focusedStrikeId
                ? computeStrikeAfterFocusMinutes(s, earned, endedNow).updatedStrike
                : s
            ),
          };
        });
        startBreakTimer(5);
        showSternMessage(
          previewFull?.autoCompleted
            ? '🏆 HOÀN THÀNH POMODORO & TỰ ĐỘNG TÍCH XONG!'
            : '🔔 HOÀN THÀNH 1 HIỆP POMODORO!',
          previewFull?.autoCompleted
            ? `Tuyệt vời! Đã cộng +${earned} phút và tự động tích hoàn thành "${completedStrikeSnapshot?.title}" & kích hoạt nghỉ ngắn 5 phút.`
            : previewFull?.waitingForProof
            ? `Đã cộng +${earned} phút (đủ mục tiêu thời lượng) — hãy gửi ảnh PoW để chốt hoàn thành!`
            : `Tuyệt vời! Đã cộng +${earned} phút tập trung thực tế vào Sổ Quỹ Thời Gian & kích hoạt đồng hồ nghỉ ngắn 5 phút.`,
          'seal'
        );
        if (completedStrikeSnapshot && onSessionLoggedRef.current) {
          onSessionLoggedRef.current({
            strike: completedStrikeSnapshot,
            earnedMins: earned,
            source: 'POMODORO_FULL',
          });
        }
      }
    };

    syncRemaining();
    const timer = window.setInterval(syncRemaining, 500);
    window.addEventListener('focus', syncRemaining);
    document.addEventListener('visibilitychange', syncRemaining);
    window.addEventListener('beforeunload', persistRecoveryOnUnload);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(periodicSaveId);
      window.removeEventListener('focus', syncRemaining);
      document.removeEventListener('visibilitychange', syncRemaining);
      window.removeEventListener('beforeunload', persistRecoveryOnUnload);
    };
  }, [
    pomoRunning,
    timerMode,
    focusedStrikeId,
    pomoTotalSeconds,
    dbRef,
    persistDb,
    todayStr,
    startBreakTimer,
    showSternMessage,
    buildRecoverySnapshot,
    clearRecoverySnapshot,
  ]);

  // Auto-Break Countdown Loop (timestamp-anchored)
  useEffect(() => {
    if (breakSecondsLeft === null) return;
    const tickBreak = () => {
      if (!breakEndTimeMsRef.current) return;
      const rem = Math.max(0, Math.ceil((breakEndTimeMsRef.current - Date.now()) / 1000));
      if (rem <= 0) {
        breakEndTimeMsRef.current = null;
        setBreakSecondsLeft(null);
        soundEngine.playTempleBell(0.75);
        showSternMessage(
          '⏰ HẾT GIỜ NGHỈ NGẮN!',
          'Đã hết giờ nghỉ phục hồi. Bấm Space hoặc Bắt Đầu để quay lại hiệp tiếp theo!',
          'info'
        );
      } else {
        setBreakSecondsLeft(rem);
      }
    };
    const id = window.setInterval(tickBreak, 500);
    return () => window.clearInterval(id);
  }, [breakSecondsLeft !== null, showSternMessage]);

  // Dynamic Window Title + Throttled Tray Pomodoro Sync
  useEffect(() => {
    let displayClock = '';
    if (focusedStrike && timerMode === 'FLOWTIME') {
      const mm = String(Math.floor(flowElapsedSeconds / 60)).padStart(2, '0');
      const ss = String(flowElapsedSeconds % 60).padStart(2, '0');
      displayClock = `${mm}:${ss}`;
      document.title = pomoRunning
        ? `[🌊 ${displayClock}] ${focusedStrike.title} — Lên Núi`
        : `[⏸ ${displayClock}] Flowtime — Lên Núi`;
    } else if (focusedStrike && overtimeSeconds > 0) {
      const mm = String(Math.floor(overtimeSeconds / 60)).padStart(2, '0');
      const ss = String(overtimeSeconds % 60).padStart(2, '0');
      displayClock = `+${mm}:${ss}`;
      document.title = `[🌊 ${displayClock}] Flow vượt giờ — ${focusedStrike.title} — Lên Núi`;
    } else if (focusedStrike && pomoRunning) {
      const mm = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0');
      const ss = String(pomoSecondsLeft % 60).padStart(2, '0');
      displayClock = `${mm}:${ss}`;
      document.title = `[${displayClock}] 🔥 ${focusedStrike.title} — Lên Núi`;
    } else if (focusedStrike) {
      const mm = String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0');
      const ss = String(pomoSecondsLeft % 60).padStart(2, '0');
      displayClock = `${mm}:${ss}`;
      document.title = 'LÊN NÚI (ASCEND THE MOUNTAIN) — Hệ Thống Kỷ Luật Tu Luyện';
    } else if (breakSecondsLeft !== null) {
      const mm = String(Math.floor(breakSecondsLeft / 60)).padStart(2, '0');
      const ss = String(breakSecondsLeft % 60).padStart(2, '0');
      document.title = `[Nghỉ ${mm}:${ss}] 🍵 Nghỉ ngắn — Lên Núi`;
    } else {
      document.title = 'LÊN NÚI (ASCEND THE MOUNTAIN) — Hệ Thống Kỷ Luật Tu Luyện';
    }

    const now = Date.now();
    if (!focusedStrike) {
      if (lastTrayPomoSyncAtRef.current !== -1) {
        lastTrayPomoSyncAtRef.current = -1;
        lastTrayPomoSyncKeyRef.current = '';
        void desktopBridge.syncPomodoroStateToDaemon({
          active: false,
          running: false,
          mode: timerMode,
          displayClock: '',
          strikeTitle: '',
        });
      }
    } else {
      const pausedSyncKey = !pomoRunning
        ? `${focusedStrike.id}|${timerMode}|${displayClock}|paused`
        : '';
      const shouldSyncPaused = !pomoRunning && pausedSyncKey !== lastTrayPomoSyncKeyRef.current;
      const shouldSyncRunning = pomoRunning && now - lastTrayPomoSyncAtRef.current >= 5000;
      if (shouldSyncRunning || shouldSyncPaused) {
        lastTrayPomoSyncAtRef.current = now;
        lastTrayPomoSyncKeyRef.current = pausedSyncKey;
        void desktopBridge.syncPomodoroStateToDaemon({
          active: true,
          running: pomoRunning,
          mode: timerMode,
          displayClock,
          strikeTitle: focusedStrike.title,
        });
      }
    }
  }, [
    focusedStrike,
    timerMode,
    pomoRunning,
    pomoSecondsLeft,
    overtimeSeconds,
    flowElapsedSeconds,
    breakSecondsLeft,
  ]);

  const getUnsavedActualMinsForStrike = useCallback(
    (strike: DailyStrikeTodoEntity): number => {
      if (focusedStrikeId === strike.id) {
        const elapsedSecs = getLiveElapsedSeconds();
        return elapsedSecs > 0 ? Math.max(1, Math.round(elapsedSecs / 60)) : 0;
      }
      if (strike.savedPomoSecondsLeft != null && strike.savedPomoTotalSeconds != null) {
        const elapsedSecs = Math.max(
          0,
          strike.savedPomoTotalSeconds - strike.savedPomoSecondsLeft
        );
        return elapsedSecs > 0 ? Math.max(1, Math.round(elapsedSecs / 60)) : 0;
      }
      return 0;
    },
    [focusedStrikeId, getLiveElapsedSeconds]
  );

  // Derive primitive elapsedMins FIRST so liveActiveSession keeps a stable object reference
  // across 1-second ticks (preventing 60x/min full TimeAudit recomputations!)
  const liveElapsedSecsNow = !focusedStrike
    ? 0
    : timerMode === 'FLOWTIME'
    ? flowElapsedSeconds
    : Math.max(0, pomoTotalSeconds - pomoSecondsLeft) + overtimeSeconds;
  const liveElapsedMinsStable =
    liveElapsedSecsNow >= 30 ? Math.max(1, Math.round(liveElapsedSecsNow / 60)) : 0;

  const liveActiveSession = useMemo<LiveActiveSessionInput | null>(() => {
    if (!focusedStrike || liveElapsedMinsStable <= 0) return null;
    return {
      strikeId: focusedStrike.id,
      goalId: focusedStrike.goalId,
      title: focusedStrike.title,
      activityType: focusedActivityType,
      elapsedMins: liveElapsedMinsStable,
      date: todayStr,
      budgetSubTaskId: focusedStrike.budgetSubTaskId,
    };
  }, [
    focusedStrike,
    focusedActivityType,
    liveElapsedMinsStable,
    todayStr,
  ]);

  return {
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
    pomoSelectedMins: pomoStartMinsRef.current,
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
  };
}
