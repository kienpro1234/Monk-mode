import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  GraduationCap,
  HelpCircle,
  Keyboard,
  Lightbulb,
  Pause,
  Pin,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import type { BrainDifficultyTier, BrainDrillId, BrainHubData } from '../../types/models';
import {
  BRAIN_DIFFICULTY_META_MAP,
  BRAIN_DIFFICULTY_TIERS,
  BRAIN_DRILLS_META,
  BRAIN_DRILL_GUIDES,
  DAILY_CIRCUIT_GUIDE,
  DAILY_CIRCUIT_STAGES,
  DETECTIVE_CATEGORY_META,
  STROOP_COLORS,
  generateDetectiveCaseDeck,
  generateDualNBackSequence,
  generateLogicPuzzle,
  generateMemorySpanChallenge,
  generateSpeedMathQuestion,
  generateStroopSwitchQuestion,
  generateTaskSwitchTrial,
  getBrainDrillTuning,
  type DetectiveCaseQuestion,
  type DualNBackTrial,
  type LogicPuzzleQuestion,
  type MemorySpanChallenge,
  type RecordBrainSessionInput,
  type SpeedMathQuestion,
  type StroopColorId,
  type StroopSwitchQuestion,
  type TaskSwitchTrial,
} from '../../services/brainGymEngine';
import { soundEngine } from '../../utils/soundEngine';
import { InteractiveBrainTutorial } from './InteractiveBrainTutorial';

export interface ArenaCompletePayload {
  input: RecordBrainSessionInput;
  mistakes: Array<{ prompt: string; yourAnswer: string; correctAnswer: string; tip: string }>;
}

export interface ArenaLastResultMeta {
  levelBefore: number;
  levelAfter: number;
  levelDelta: -1 | 0 | 1;
  levelReason: string;
  syncedToMonk: boolean;
}

interface BrainDrillArenaProps {
  mode: 'SINGLE' | 'DAILY_CIRCUIT';
  drillId: BrainDrillId;
  forceBriefing?: boolean;
  startInTutorial?: boolean;
  data: BrainHubData;
  todayStr: string;
  onExit: () => void;
  onToggleSound: () => void;
  onToggleMathInputMode: () => void;
  onSelectDifficultyTier: (tier: BrainDifficultyTier) => void;
  onToggleSkipBriefing: (drillId: BrainDrillId, skip: boolean) => void;
  onRecordSession: (payload: ArenaCompletePayload) => ArenaLastResultMeta;
}

interface MistakeNote {
  prompt: string;
  yourAnswer: string;
  correctAnswer: string;
  tip: string;
}

interface SummaryData {
  drillId: BrainDrillId;
  isDailyCircuit: boolean;
  durationSecs: number;
  score: number;
  accuracyPct: number;
  avgReactionMs: number;
  switchCostMs: number | null;
  correctCount: number;
  totalCount: number;
  maxCombo: number;
  mistakes: MistakeNote[];
  meta: ArenaLastResultMeta;
}

const DETECTIVE_CASES_PER_SESSION = 5;
const MEMORY_ROUNDS_TOTAL = 6;

export const BrainDrillArena: React.FC<BrainDrillArenaProps> = ({
  mode,
  drillId: initialDrillId,
  forceBriefing = false,
  startInTutorial = false,
  data,
  todayStr,
  onExit,
  onToggleSound,
  onToggleMathInputMode,
  onSelectDifficultyTier,
  onToggleSkipBriefing,
  onRecordSession,
}) => {
  const isCircuit = mode === 'DAILY_CIRCUIT';
  const [circuitStageIdx, setCircuitStageIdx] = useState(0);
  const [circuitSummaries, setCircuitSummaries] = useState<SummaryData[]>([]);

  const activeDrillId: BrainDrillId = isCircuit
    ? DAILY_CIRCUIT_STAGES[circuitStageIdx]?.drillId || 'SPEED_MATH'
    : initialDrillId;
  const activeMeta = BRAIN_DRILLS_META[activeDrillId];
  const storedLevel = data.drillProgress[activeDrillId]?.level || (activeDrillId === 'DUAL_N_BACK' ? 2 : 1);
  const activeTier: BrainDifficultyTier = data.difficultyTier || 'EASY';
  const activeTierMeta = BRAIN_DIFFICULTY_META_MAP[activeTier];
  const tuning = useMemo(
    () => getBrainDrillTuning(activeDrillId, activeTier, storedLevel),
    [activeDrillId, activeTier, storedLevel]
  );

  // Allow explicit override of N for Dual N-Back right from Briefing screen
  const [nBackOverrideLevel, setNBackOverrideLevel] = useState<number | null>(null);
  const activeLevel =
    activeDrillId === 'DUAL_N_BACK'
      ? nBackOverrideLevel ?? tuning.nBackLevel
      : tuning.effectiveLevel;

  const isBriefingSkipped =
    !forceBriefing &&
    !isCircuit &&
    Boolean(data.skippedBriefingDrills?.includes(initialDrillId));

  const [phase, setPhase] = useState<'BRIEFING' | 'TUTORIAL' | 'COUNTDOWN' | 'PLAYING' | 'STAGE_BREAK' | 'SUMMARY'>(
    startInTutorial ? 'TUTORIAL' : isBriefingSkipped ? 'COUNTDOWN' : 'BRIEFING'
  );
  const [countdownNum, setCountdownNum] = useState(3);
  const [breakCountdown, setBreakCountdown] = useState(3);
  const [isPaused, setIsPaused] = useState(false);
  const [showInGameRules, setShowInGameRules] = useState(false);

  const stageDurationSecs = isCircuit
    ? activeTier === 'EASY'
      ? 75
      : DAILY_CIRCUIT_STAGES[circuitStageIdx]?.durationSecs || 60
    : tuning.durationSecs;

  // Common session metrics
  const [timeLeftSecs, setTimeLeftSecs] = useState(stageDurationSecs);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [feedbackFlash, setFeedbackFlash] = useState<'NONE' | 'HIT' | 'MISS'>('NONE');
  const [lastReactionBadge, setLastReactionBadge] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);

  // Refs for accurate ms tracking & anti-stale closures
  const startedAtRef = useRef<number>(Date.now());
  const itemShownAtRef = useRef<number>(Date.now());
  const reactionTimesRef = useRef<number[]>([]);
  const switchReactionTimesRef = useRef<number[]>([]);
  const repeatReactionTimesRef = useRef<number[]>([]);
  const mistakesRef = useRef<MistakeNote[]>([]);
  const solvedCaseIdsRef = useRef<string[]>([]);
  const finishedRef = useRef<boolean>(false);
  const scoreRef = useRef<number>(0);
  const correctRef = useRef<number>(0);
  const totalRef = useRef<number>(0);
  const maxComboRef = useRef<number>(0);
  const comboRef = useRef<number>(0);

  // --- Drill #1: SPEED MATH ---
  const [mathQ, setMathQ] = useState<SpeedMathQuestion>(() => generateSpeedMathQuestion(activeLevel));
  const [mathTyped, setMathTyped] = useState('');
  const [mathLastTip, setMathLastTip] = useState<string | null>(null);
  const mathInputRef = useRef<HTMLInputElement | null>(null);

  // --- Drill #2: DUAL N-BACK ---
  const [nBackTrials, setNBackTrials] = useState<DualNBackTrial[]>(() =>
    generateDualNBackSequence(activeLevel)
  );
  const [nBackIdx, setNBackIdx] = useState(0);
  const [nBackLit, setNBackLit] = useState(true);
  const [nBackPressedPos, setNBackPressedPos] = useState(false);
  const [nBackPressedAudio, setNBackPressedAudio] = useState(false);
  const [nBackPosFeedback, setNBackPosFeedback] = useState<'NONE' | 'HIT' | 'MISS' | 'FALSE'>('NONE');
  const [nBackAudioFeedback, setNBackAudioFeedback] = useState<'NONE' | 'HIT' | 'MISS' | 'FALSE'>('NONE');
  const nBackPressedPosRef = useRef(false);
  const nBackPressedAudioRef = useRef(false);
  const nBackStatsRef = useRef({ hits: 0, falseAlarms: 0, misses: 0, correctRejects: 0 });

  // --- Drill #3: STROOP SWITCH ---
  const [stroopQ, setStroopQ] = useState<StroopSwitchQuestion>(() =>
    generateStroopSwitchQuestion(activeLevel)
  );

  // --- Drill #4: TASK SWITCH ---
  const [taskSwitchQ, setTaskSwitchQ] = useState<TaskSwitchTrial>(() =>
    generateTaskSwitchTrial(activeLevel)
  );

  // --- Drill #5: LOGIC MATRIX ---
  const [logicQ, setLogicQ] = useState<LogicPuzzleQuestion>(() => generateLogicPuzzle(activeLevel));
  const [logicReveal, setLogicReveal] = useState<{
    selectedIdx: number;
    isCorrect: boolean;
  } | null>(null);

  // --- Drill #6: MEMORY SPAN ---
  const [memRound, setMemRound] = useState(0);
  const [memChallenge, setMemChallenge] = useState<MemorySpanChallenge>(() =>
    generateMemorySpanChallenge(activeLevel, 'SPATIAL')
  );
  const [memStage, setMemStage] = useState<'SHOWING' | 'RECALL' | 'RESULT'>('SHOWING');
  const [memPickedCells, setMemPickedCells] = useState<number[]>([]);
  const [memTypedReverse, setMemTypedReverse] = useState('');
  const [memLastCorrect, setMemLastCorrect] = useState<boolean | null>(null);
  const memInputRef = useRef<HTMLInputElement | null>(null);

  // --- Drill #7: DETECTIVE CASE (THÁM TỬ CONAN) ---
  const [detectiveDeck, setDetectiveDeck] = useState<DetectiveCaseQuestion[]>(() =>
    generateDetectiveCaseDeck(activeLevel, data.solvedDetectiveCaseIds || [], DETECTIVE_CASES_PER_SESSION)
  );
  const [detectiveIdx, setDetectiveIdx] = useState(0);
  const [detectiveCaseElapsedSecs, setDetectiveCaseElapsedSecs] = useState(0);
  const [detectiveHintUsed, setDetectiveHintUsed] = useState(false);
  const [detectivePinnedClues, setDetectivePinnedClues] = useState<number[]>([]);
  const [detectiveReveal, setDetectiveReveal] = useState<{
    selectedIdx: number;
    isCorrect: boolean;
    solvedInSecs: number;
  } | null>(null);

  const playHit = useCallback(
    (nextCombo: number) => {
      if (data.soundEnabled) soundEngine.playBrainHit(nextCombo, 0.45);
    },
    [data.soundEnabled]
  );

  const playMiss = useCallback(() => {
    if (data.soundEnabled) soundEngine.playBrainMiss(0.4);
  }, [data.soundEnabled]);

  const triggerFlash = useCallback((kind: 'HIT' | 'MISS', badgeText?: string) => {
    setFeedbackFlash(kind);
    if (badgeText) setLastReactionBadge(badgeText);
    window.setTimeout(() => {
      setFeedbackFlash((prev) => (prev === kind ? 'NONE' : prev));
    }, 260);
  }, []);

  const resetStageState = useCallback(
    (targetDrill: BrainDrillId, targetLevel: number, targetSecs: number) => {
      finishedRef.current = false;
      startedAtRef.current = Date.now();
      itemShownAtRef.current = Date.now();
      reactionTimesRef.current = [];
      switchReactionTimesRef.current = [];
      repeatReactionTimesRef.current = [];
      mistakesRef.current = [];
      solvedCaseIdsRef.current = [];
      scoreRef.current = 0;
      correctRef.current = 0;
      totalRef.current = 0;
      maxComboRef.current = 0;
      comboRef.current = 0;

      setIsPaused(false);
      setShowInGameRules(false);
      setTimeLeftSecs(targetSecs);
      setScore(0);
      setCombo(0);
      setMaxCombo(0);
      setCorrectCount(0);
      setTotalCount(0);
      setFeedbackFlash('NONE');
      setLastReactionBadge(null);
      setMathLastTip(null);
      setLogicReveal(null);

      if (targetDrill === 'SPEED_MATH') {
        setMathQ(generateSpeedMathQuestion(targetLevel));
        setMathTyped('');
      } else if (targetDrill === 'DUAL_N_BACK') {
        nBackStatsRef.current = { hits: 0, falseAlarms: 0, misses: 0, correctRejects: 0 };
        nBackPressedPosRef.current = false;
        nBackPressedAudioRef.current = false;
        setNBackTrials(generateDualNBackSequence(targetLevel, tuning.nBackTotalTrials));
        setNBackIdx(0);
        setNBackLit(true);
        setNBackPressedPos(false);
        setNBackPressedAudio(false);
        setNBackPosFeedback('NONE');
        setNBackAudioFeedback('NONE');
      } else if (targetDrill === 'STROOP_SWITCH') {
        setStroopQ(
          generateStroopSwitchQuestion(targetLevel, undefined, {
            forceSingleRule: tuning.stroopForceSingleRule,
            switchProbOverride: tuning.taskSwitchProb,
          })
        );
      } else if (targetDrill === 'TASK_SWITCH') {
        setTaskSwitchQ(
          generateTaskSwitchTrial(targetLevel, undefined, {
            switchProbOverride: tuning.taskSwitchProb,
          })
        );
      } else if (targetDrill === 'LOGIC_MATRIX') {
        setLogicQ(generateLogicPuzzle(targetLevel));
      } else if (targetDrill === 'MEMORY_SPAN') {
        setMemRound(0);
        setMemChallenge(
          generateMemorySpanChallenge(targetLevel, 'SPATIAL', {
            flashScale: tuning.memoryFlashScale,
            spanOffset: tuning.memorySpanOffset,
          })
        );
        setMemStage('SHOWING');
        setMemPickedCells([]);
        setMemTypedReverse('');
        setMemLastCorrect(null);
      } else if (targetDrill === 'DETECTIVE_CASE') {
        setDetectiveDeck(
          generateDetectiveCaseDeck(
            targetLevel,
            data.solvedDetectiveCaseIds || [],
            DETECTIVE_CASES_PER_SESSION,
            activeTier
          )
        );
        setDetectiveIdx(0);
        setDetectiveCaseElapsedSecs(0);
        setDetectiveHintUsed(false);
        setDetectivePinnedClues([]);
        setDetectiveReveal(null);
      }
    },
    [
      activeTier,
      data.solvedDetectiveCaseIds,
      tuning.memoryFlashScale,
      tuning.memorySpanOffset,
      tuning.nBackTotalTrials,
      tuning.stroopForceSingleRule,
      tuning.taskSwitchProb,
    ]
  );

  // Start playing from Briefing -> crisp 3-2-1 Countdown -> Playing
  const handleStartFromBriefing = useCallback(() => {
    setCountdownNum(3);
    setPhase('COUNTDOWN');
    if (data.soundEnabled) soundEngine.playWoodenFish(0.45);
  }, [data.soundEnabled]);

  useEffect(() => {
    if (phase !== 'COUNTDOWN') return;
    const t = window.setInterval(() => {
      setCountdownNum((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          resetStageState(activeDrillId, activeLevel, stageDurationSecs);
          setPhase('PLAYING');
          if (data.soundEnabled) soundEngine.playBrainHit(4, 0.42);
          return 0;
        }
        if (data.soundEnabled) soundEngine.playWoodenFish(0.32);
        return prev - 1;
      });
    }, 520);
    return () => window.clearInterval(t);
  }, [phase, activeDrillId, activeLevel, stageDurationSecs, data.soundEnabled, resetStageState]);

  // Finalize current drill (or stage)
  const finishStage = useCallback(
    (overrideMetrics?: {
      score?: number;
      accuracyPct?: number;
      correctCount?: number;
      totalCount?: number;
    }) => {
      if (finishedRef.current) return;
      finishedRef.current = true;

      const elapsedSecs = Math.max(
        3,
        Math.round((Date.now() - startedAtRef.current) / 1000)
      );
      const finalTotal = overrideMetrics?.totalCount ?? totalRef.current;
      const finalCorrect = overrideMetrics?.correctCount ?? correctRef.current;
      const finalScore = overrideMetrics?.score ?? scoreRef.current;
      const finalAcc =
        overrideMetrics?.accuracyPct ??
        (finalTotal > 0 ? Math.round((finalCorrect / finalTotal) * 100) : 0);

      const rts = reactionTimesRef.current;
      const avgReactionMs =
        rts.length > 0 ? Math.round(rts.reduce((a, b) => a + b, 0) / rts.length) : 0;

      let switchCostMs: number | null = null;
      if (switchReactionTimesRef.current.length >= 2 && repeatReactionTimesRef.current.length >= 2) {
        const avgSw =
          switchReactionTimesRef.current.reduce((a, b) => a + b, 0) /
          switchReactionTimesRef.current.length;
        const avgRp =
          repeatReactionTimesRef.current.reduce((a, b) => a + b, 0) /
          repeatReactionTimesRef.current.length;
        switchCostMs = Math.round(avgSw - avgRp);
      }

      const isFinalCircuitStage = isCircuit && circuitStageIdx >= DAILY_CIRCUIT_STAGES.length - 1;
      const payload: ArenaCompletePayload = {
        input: {
          date: todayStr,
          drillId: activeDrillId,
          difficultyTier: activeTier,
          isDailyCircuit: isCircuit,
          durationSecs: elapsedSecs,
          score: Math.round(finalScore * tuning.scoreMultiplier),
          accuracyPct: finalAcc,
          avgReactionMs,
          switchCostMs,
          correctCount: finalCorrect,
          totalCount: finalTotal,
          maxCombo: maxComboRef.current,
          markDailyCircuitComplete: isFinalCircuitStage,
          newlySolvedCaseIds: solvedCaseIdsRef.current.length > 0 ? [...solvedCaseIdsRef.current] : undefined,
        },
        mistakes: [...mistakesRef.current],
      };

      const meta = onRecordSession(payload);
      if (data.soundEnabled) {
        if (meta.levelDelta > 0 || finalAcc >= 80) {
          soundEngine.playBrainLevelUp(0.48);
        } else {
          soundEngine.playTempleBell(0.45);
        }
      }

      const stageSummary: SummaryData = {
        drillId: activeDrillId,
        isDailyCircuit: isCircuit,
        durationSecs: elapsedSecs,
        score: finalScore,
        accuracyPct: finalAcc,
        avgReactionMs,
        switchCostMs,
        correctCount: finalCorrect,
        totalCount: finalTotal,
        maxCombo: maxComboRef.current,
        mistakes: [...mistakesRef.current],
        meta,
      };

      if (isCircuit) {
        setCircuitSummaries((prev) => [...prev, stageSummary]);
        if (circuitStageIdx < DAILY_CIRCUIT_STAGES.length - 1) {
          setBreakCountdown(3);
          setPhase('STAGE_BREAK');
        } else {
          setSummary(stageSummary);
          setPhase('SUMMARY');
        }
      } else {
        setSummary(stageSummary);
        setPhase('SUMMARY');
      }
    },
    [activeDrillId, circuitStageIdx, data.soundEnabled, isCircuit, onRecordSession, todayStr]
  );

  // Timed countdown (respects Pause & Logic explanation reading)
  const isTimedDrill =
    activeDrillId === 'SPEED_MATH' ||
    activeDrillId === 'STROOP_SWITCH' ||
    activeDrillId === 'TASK_SWITCH' ||
    activeDrillId === 'LOGIC_MATRIX';

  useEffect(() => {
    if (phase !== 'PLAYING' || !isTimedDrill || isPaused || showInGameRules || Boolean(logicReveal)) {
      return;
    }
    const timer = window.setInterval(() => {
      setTimeLeftSecs((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          window.setTimeout(() => finishStage(), 20);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, isTimedDrill, isPaused, showInGameRules, logicReveal, finishStage]);

  // Detective per-case stopwatch (tracks reading/solving speed without kicking you out!)
  useEffect(() => {
    if (
      phase !== 'PLAYING' ||
      activeDrillId !== 'DETECTIVE_CASE' ||
      isPaused ||
      showInGameRules ||
      Boolean(detectiveReveal)
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setDetectiveCaseElapsedSecs((s) => s + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase, activeDrillId, isPaused, showInGameRules, detectiveReveal]);

  // Inter-stage break countdown for Daily 3-Min Circuit
  useEffect(() => {
    if (phase !== 'STAGE_BREAK') return;
    const t = window.setInterval(() => {
      setBreakCountdown((prev) => {
        if (prev <= 1) {
          window.clearInterval(t);
          const nextIdx = circuitStageIdx + 1;
          const nextStage = DAILY_CIRCUIT_STAGES[nextIdx];
          if (nextStage) {
            const nextLvl = data.drillProgress[nextStage.drillId]?.level || 1;
            setCircuitStageIdx(nextIdx);
            resetStageState(nextStage.drillId, nextLvl, nextStage.durationSecs);
            setPhase('PLAYING');
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(t);
  }, [phase, circuitStageIdx, data.drillProgress, resetStageState]);

  // Helper to record a standard trial result
  const registerTrialOutcome = useCallback(
    (
      isCorrect: boolean,
      rtMs: number,
      opts?: { isSwitch?: boolean; mistake?: MistakeNote; basePoints?: number; maxRtMs?: number }
    ) => {
      totalRef.current += 1;
      setTotalCount(totalRef.current);

      const ceiling = opts?.maxRtMs ?? 25000;
      if (rtMs > 80 && rtMs < ceiling) {
        reactionTimesRef.current.push(rtMs);
        if (opts?.isSwitch === true) switchReactionTimesRef.current.push(rtMs);
        else if (opts?.isSwitch === false) repeatReactionTimesRef.current.push(rtMs);
      }

      if (isCorrect) {
        correctRef.current += 1;
        comboRef.current += 1;
        if (comboRef.current > maxComboRef.current) maxComboRef.current = comboRef.current;

        const speedBonus = rtMs < 1100 ? 35 : rtMs < 2000 ? 20 : rtMs < 3500 ? 10 : 0;
        const pts = (opts?.basePoints ?? 60) + Math.min(80, comboRef.current * 8) + speedBonus;
        scoreRef.current += pts;

        setCorrectCount(correctRef.current);
        setCombo(comboRef.current);
        setMaxCombo(maxComboRef.current);
        setScore(scoreRef.current);
        playHit(comboRef.current);
        triggerFlash('HIT', `+${pts} • ${rtMs >= 10000 ? `${Math.round(rtMs / 1000)}s` : `${Math.round(rtMs)}ms`}`);
      } else {
        comboRef.current = 0;
        setCombo(0);
        if (opts?.mistake) mistakesRef.current.push(opts.mistake);
        playMiss();
        triggerFlash('MISS', 'Chưa chính xác');
      }
    },
    [playHit, playMiss, triggerFlash]
  );

  /* =========================================================================
     DRILL #1: SPEED MATH HANDLERS
     ========================================================================= */
  const submitMathAnswer = useCallback(
    (chosenValue: number) => {
      if (phase !== 'PLAYING' || activeDrillId !== 'SPEED_MATH' || isPaused || showInGameRules) return;
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = chosenValue === mathQ.answer;
      if (!isCorrect) {
        setMathLastTip(`Đáp án: ${mathQ.answer} — ${mathQ.mentalTip}`);
      } else {
        setMathLastTip(null);
      }
      registerTrialOutcome(isCorrect, rt, {
        basePoints: 50 + activeLevel * 6,
        mistake: isCorrect
          ? undefined
          : {
              prompt: mathQ.prompt,
              yourAnswer: String(chosenValue),
              correctAnswer: String(mathQ.answer),
              tip: mathQ.mentalTip,
            },
      });
      setMathQ(generateSpeedMathQuestion(activeLevel));
      setMathTyped('');
      itemShownAtRef.current = Date.now();
    },
    [activeDrillId, activeLevel, isPaused, mathQ, phase, registerTrialOutcome, showInGameRules]
  );

  useEffect(() => {
    if (
      phase === 'PLAYING' &&
      !isPaused &&
      !showInGameRules &&
      activeDrillId === 'SPEED_MATH' &&
      data.mathInputMode === 'TYPING'
    ) {
      mathInputRef.current?.focus();
    }
  }, [phase, isPaused, showInGameRules, activeDrillId, data.mathInputMode, mathQ.id]);

  /* =========================================================================
     DRILL #2: DUAL N-BACK ENGINE LOOP (PAUSES CLEANLY!)
     ========================================================================= */
  const currentNBackTrial = nBackTrials[nBackIdx];

  useEffect(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK' || isPaused || showInGameRules) return;
    if (nBackIdx >= nBackTrials.length) return;

    const trial = nBackTrials[nBackIdx];
    nBackPressedPosRef.current = false;
    nBackPressedAudioRef.current = false;
    setNBackPressedPos(false);
    setNBackPressedAudio(false);
    setNBackPosFeedback('NONE');
    setNBackAudioFeedback('NONE');
    setNBackLit(true);
    itemShownAtRef.current = Date.now();

    if (data.soundEnabled) {
      soundEngine.playBrainTone(trial.freq, 0.5);
    }

    const unlitTimer = window.setTimeout(() => {
      setNBackLit(false);
    }, tuning.nBackLitMs);

    const evaluateTimer = window.setTimeout(() => {
      if (nBackIdx >= activeLevel) {
        const pressedPos = nBackPressedPosRef.current;
        const pressedAud = nBackPressedAudioRef.current;

        if (trial.isPosMatch && pressedPos) {
          nBackStatsRef.current.hits++;
          setNBackPosFeedback('HIT');
          scoreRef.current += 85;
        } else if (trial.isPosMatch && !pressedPos) {
          nBackStatsRef.current.misses++;
          setNBackPosFeedback('MISS');
        } else if (!trial.isPosMatch && pressedPos) {
          nBackStatsRef.current.falseAlarms++;
          setNBackPosFeedback('FALSE');
          scoreRef.current = Math.max(0, scoreRef.current - 25);
        } else {
          nBackStatsRef.current.correctRejects++;
        }

        if (trial.isAudioMatch && pressedAud) {
          nBackStatsRef.current.hits++;
          setNBackAudioFeedback('HIT');
          scoreRef.current += 85;
        } else if (trial.isAudioMatch && !pressedAud) {
          nBackStatsRef.current.misses++;
          setNBackAudioFeedback('MISS');
        } else if (!trial.isAudioMatch && pressedAud) {
          nBackStatsRef.current.falseAlarms++;
          setNBackAudioFeedback('FALSE');
          scoreRef.current = Math.max(0, scoreRef.current - 25);
        } else {
          nBackStatsRef.current.correctRejects++;
        }

        const s = nBackStatsRef.current;
        const signalTotal = s.hits + s.misses + s.falseAlarms;
        const liveAcc = signalTotal > 0 ? Math.round((s.hits / signalTotal) * 100) : 100;
        setScore(scoreRef.current);
        setCorrectCount(s.hits);
        setTotalCount(signalTotal);
        if (
          (trial.isPosMatch && !pressedPos) ||
          (!trial.isPosMatch && pressedPos) ||
          (trial.isAudioMatch && !pressedAud) ||
          (!trial.isAudioMatch && pressedAud)
        ) {
          if (data.soundEnabled) soundEngine.playBrainMiss(0.28);
        } else if ((trial.isPosMatch && pressedPos) || (trial.isAudioMatch && pressedAud)) {
          if (data.soundEnabled) soundEngine.playBrainHit(3, 0.35);
        }

        if (nBackIdx >= nBackTrials.length - 1) {
          window.setTimeout(() => {
            finishStage({
              score: scoreRef.current,
              accuracyPct: liveAcc,
              correctCount: s.hits,
              totalCount: Math.max(1, signalTotal),
            });
          }, 420);
          return;
        }
      }

      window.setTimeout(() => {
        setNBackIdx((i) => i + 1);
      }, 360);
    }, tuning.nBackStepMs);

    return () => {
      window.clearTimeout(unlitTimer);
      window.clearTimeout(evaluateTimer);
    };
  }, [phase, activeDrillId, isPaused, showInGameRules, nBackIdx, nBackTrials, activeLevel, data.soundEnabled, finishStage, tuning.nBackLitMs, tuning.nBackStepMs]);

  const pressNBackPos = useCallback(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK' || isPaused || showInGameRules || nBackIdx < activeLevel) {
      return;
    }
    if (nBackPressedPosRef.current) return;
    nBackPressedPosRef.current = true;
    setNBackPressedPos(true);
    reactionTimesRef.current.push(Date.now() - itemShownAtRef.current);
  }, [phase, activeDrillId, isPaused, showInGameRules, nBackIdx, activeLevel]);

  const pressNBackAudio = useCallback(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK' || isPaused || showInGameRules || nBackIdx < activeLevel) {
      return;
    }
    if (nBackPressedAudioRef.current) return;
    nBackPressedAudioRef.current = true;
    setNBackPressedAudio(true);
    reactionTimesRef.current.push(Date.now() - itemShownAtRef.current);
  }, [phase, activeDrillId, isPaused, showInGameRules, nBackIdx, activeLevel]);

  /* =========================================================================
     DRILL #3: STROOP SWITCH HANDLER
     ========================================================================= */
  const submitStroop = useCallback(
    (colorId: StroopColorId) => {
      if (phase !== 'PLAYING' || activeDrillId !== 'STROOP_SWITCH' || isPaused || showInGameRules) return;
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = colorId === stroopQ.correctColorId;
      registerTrialOutcome(isCorrect, rt, {
        isSwitch: stroopQ.isSwitch,
        basePoints: 55 + activeLevel * 5,
      });
      setStroopQ(
        generateStroopSwitchQuestion(activeLevel, stroopQ.rule, {
          forceSingleRule: tuning.stroopForceSingleRule,
          switchProbOverride: tuning.taskSwitchProb,
        })
      );
      itemShownAtRef.current = Date.now();
    },
    [activeDrillId, activeLevel, isPaused, phase, registerTrialOutcome, showInGameRules, stroopQ, tuning.stroopForceSingleRule, tuning.taskSwitchProb]
  );

  /* =========================================================================
     DRILL #4: TASK SWITCH HANDLER
     ========================================================================= */
  const submitTaskSwitch = useCallback(
    (side: 'LEFT' | 'RIGHT') => {
      if (phase !== 'PLAYING' || activeDrillId !== 'TASK_SWITCH' || isPaused || showInGameRules) return;
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = side === taskSwitchQ.correctSide;
      registerTrialOutcome(isCorrect, rt, {
        isSwitch: taskSwitchQ.isSwitch,
        basePoints: 55 + activeLevel * 5,
      });
      setTaskSwitchQ(
        generateTaskSwitchTrial(activeLevel, taskSwitchQ.rule, {
          switchProbOverride: tuning.taskSwitchProb,
        })
      );
      itemShownAtRef.current = Date.now();
    },
    [activeDrillId, activeLevel, isPaused, phase, registerTrialOutcome, showInGameRules, taskSwitchQ, tuning.taskSwitchProb]
  );

  /* =========================================================================
     DRILL #5: LOGIC MATRIX HANDLER
     ========================================================================= */
  const advanceLogicQuestion = useCallback(() => {
    setLogicReveal(null);
    setLogicQ(generateLogicPuzzle(activeLevel));
    itemShownAtRef.current = Date.now();
  }, [activeLevel]);

  const submitLogicOption = useCallback(
    (optIdx: number) => {
      if (phase !== 'PLAYING' || activeDrillId !== 'LOGIC_MATRIX' || isPaused || showInGameRules || logicReveal) {
        return;
      }
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = optIdx === logicQ.correctIndex;
      registerTrialOutcome(isCorrect, rt, {
        basePoints: 110 + activeLevel * 10,
        mistake: isCorrect
          ? undefined
          : {
              prompt: logicQ.prompt,
              yourAnswer: logicQ.options[optIdx] || '?',
              correctAnswer: logicQ.options[logicQ.correctIndex] || '?',
              tip: logicQ.explanation,
            },
      });
      setLogicReveal({ selectedIdx: optIdx, isCorrect });
      if (isCorrect) {
        window.setTimeout(() => {
          advanceLogicQuestion();
        }, 550);
      }
    },
    [activeDrillId, activeLevel, advanceLogicQuestion, isPaused, logicQ, logicReveal, phase, registerTrialOutcome, showInGameRules]
  );

  /* =========================================================================
     DRILL #6: MEMORY SPAN ENGINE
     ========================================================================= */
  useEffect(() => {
    if (
      phase !== 'PLAYING' ||
      activeDrillId !== 'MEMORY_SPAN' ||
      isPaused ||
      showInGameRules ||
      memStage !== 'SHOWING'
    ) {
      return;
    }
    const waitMs = memChallenge.mode === 'SPATIAL' ? memChallenge.flashMs : memChallenge.showMs;
    const t = window.setTimeout(() => {
      setMemStage('RECALL');
      itemShownAtRef.current = Date.now();
      if (memChallenge.mode === 'REVERSE_DIGITS') {
        window.setTimeout(() => memInputRef.current?.focus(), 40);
      }
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [phase, activeDrillId, isPaused, showInGameRules, memStage, memChallenge]);

  const advanceMemoryRound = useCallback(() => {
    const nextRound = memRound + 1;
    if (nextRound >= MEMORY_ROUNDS_TOTAL) {
      window.setTimeout(() => finishStage(), 650);
      return;
    }
    window.setTimeout(() => {
      setMemRound(nextRound);
      const nextMode = nextRound % 2 === 0 ? 'SPATIAL' : 'REVERSE_DIGITS';
      setMemChallenge(
        generateMemorySpanChallenge(activeLevel, nextMode, {
          flashScale: tuning.memoryFlashScale,
          spanOffset: tuning.memorySpanOffset,
        })
      );
      setMemStage('SHOWING');
      setMemPickedCells([]);
      setMemTypedReverse('');
      setMemLastCorrect(null);
    }, 900);
  }, [activeLevel, finishStage, memRound, tuning.memoryFlashScale, tuning.memorySpanOffset]);

  const handleTapSpatialCell = useCallback(
    (cellIdx: number) => {
      if (
        phase !== 'PLAYING' ||
        activeDrillId !== 'MEMORY_SPAN' ||
        isPaused ||
        showInGameRules ||
        memStage !== 'RECALL' ||
        memChallenge.mode !== 'SPATIAL'
      ) {
        return;
      }
      if (memPickedCells.includes(cellIdx)) return;

      const nextPicked = [...memPickedCells, cellIdx];
      setMemPickedCells(nextPicked);

      const isTarget = memChallenge.targets.includes(cellIdx);
      if (!isTarget) {
        const rt = Date.now() - itemShownAtRef.current;
        setMemStage('RESULT');
        setMemLastCorrect(false);
        registerTrialOutcome(false, rt, { basePoints: 120 });
        advanceMemoryRound();
        return;
      }

      if (data.soundEnabled) soundEngine.playBrainHit(nextPicked.length, 0.35);

      if (nextPicked.length >= memChallenge.targets.length) {
        const rt = Date.now() - itemShownAtRef.current;
        setMemStage('RESULT');
        setMemLastCorrect(true);
        registerTrialOutcome(true, rt, { basePoints: 140 + activeLevel * 12 });
        advanceMemoryRound();
      }
    },
    [
      activeDrillId,
      activeLevel,
      advanceMemoryRound,
      data.soundEnabled,
      isPaused,
      memChallenge,
      memPickedCells,
      memStage,
      phase,
      registerTrialOutcome,
      showInGameRules,
    ]
  );

  const submitReverseDigits = useCallback(
    (val: string) => {
      if (
        phase !== 'PLAYING' ||
        activeDrillId !== 'MEMORY_SPAN' ||
        isPaused ||
        showInGameRules ||
        memStage !== 'RECALL' ||
        memChallenge.mode !== 'REVERSE_DIGITS'
      ) {
        return;
      }
      const cleaned = val.replace(/\D/g, '');
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = cleaned === memChallenge.reversedAnswer;
      setMemStage('RESULT');
      setMemLastCorrect(isCorrect);
      registerTrialOutcome(isCorrect, rt, {
        basePoints: 145 + activeLevel * 12,
        mistake: isCorrect
          ? undefined
          : {
              prompt: `Đảo ngược dãy: ${memChallenge.digits}`,
              yourAnswer: cleaned || '(trống)',
              correctAnswer: memChallenge.reversedAnswer,
              tip: 'Chia nhóm 2-3 số khi đọc từ phải sang trái để não không bị trượt chữ số giữa.',
            },
      });
      advanceMemoryRound();
    },
    [activeDrillId, activeLevel, advanceMemoryRound, isPaused, memChallenge, memStage, phase, registerTrialOutcome, showInGameRules]
  );

  /* =========================================================================
     DRILL #7: DETECTIVE CASE (PHÁ ÁN CONAN) HANDLERS
     ========================================================================= */
  const currentCase = detectiveDeck[detectiveIdx];

  const submitDetectiveAnswer = useCallback(
    (optIdx: number) => {
      if (
        phase !== 'PLAYING' ||
        activeDrillId !== 'DETECTIVE_CASE' ||
        isPaused ||
        showInGameRules ||
        detectiveReveal ||
        !currentCase
      ) {
        return;
      }
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = optIdx === currentCase.correctIndex;
      const solvedInSecs = Math.max(1, detectiveCaseElapsedSecs || Math.round(rt / 1000));

      // Sleuth scoring: big reward for clean deductive accuracy + speed bonus (reduced gently if magnifying glass hint used)
      const speedExtra = solvedInSecs <= 15 ? 90 : solvedInSecs <= 30 ? 50 : solvedInSecs <= 45 ? 20 : 0;
      const hintPenalty = detectiveHintUsed ? 50 : 0;
      const basePoints = Math.max(80, 180 + currentCase.difficulty * 30 + speedExtra - hintPenalty);

      if (isCorrect && !currentCase.id.startsWith('proc-')) {
        solvedCaseIdsRef.current.push(currentCase.id);
      }

      registerTrialOutcome(isCorrect, rt, {
        basePoints,
        maxRtMs: 180000,
        mistake: isCorrect
          ? undefined
          : {
              prompt: `${currentCase.caseCode}: ${currentCase.title}`,
              yourAnswer: currentCase.options[optIdx] || '?',
              correctAnswer: currentCase.options[currentCase.correctIndex] || '?',
              tip: currentCase.keyClueSummary,
            },
      });

      setDetectiveReveal({
        selectedIdx: optIdx,
        isCorrect,
        solvedInSecs,
      });
    },
    [
      activeDrillId,
      currentCase,
      detectiveCaseElapsedSecs,
      detectiveHintUsed,
      detectiveReveal,
      isPaused,
      phase,
      registerTrialOutcome,
      showInGameRules,
    ]
  );

  const advanceDetectiveCase = useCallback(() => {
    const nextIdx = detectiveIdx + 1;
    if (nextIdx >= detectiveDeck.length) {
      finishStage();
      return;
    }
    setDetectiveIdx(nextIdx);
    setDetectiveCaseElapsedSecs(0);
    setDetectiveHintUsed(false);
    setDetectivePinnedClues([]);
    setDetectiveReveal(null);
    itemShownAtRef.current = Date.now();
  }, [detectiveDeck.length, detectiveIdx, finishStage]);

  /* =========================================================================
     GLOBAL KEYBOARD CONTROLS (INSTANT, ZERO-FRICTION + PAUSE)
     ========================================================================= */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        if (showInGameRules) {
          setShowInGameRules(false);
          return;
        }
        if (isPaused) {
          setIsPaused(false);
          return;
        }
        onExit();
        return;
      }

      if (phase === 'BRIEFING') {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          handleStartFromBriefing();
        }
        return;
      }

      if (phase !== 'PLAYING') return;

      // Don't hijack typing keys when focused inside text input
      const tag = (e.target as HTMLElement | null)?.tagName;
      const isInputFocused = tag === 'INPUT' || tag === 'TEXTAREA';

      if (!isInputFocused && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setIsPaused((prev) => !prev);
        setShowInGameRules(false);
        return;
      }

      if (isPaused || showInGameRules) return;

      if (activeDrillId === 'SPEED_MATH' && data.mathInputMode === 'CHOICE') {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && mathQ.choices[idx] !== undefined) {
          e.preventDefault();
          submitMathAnswer(mathQ.choices[idx]);
        }
      } else if (activeDrillId === 'DUAL_N_BACK') {
        const k = e.key.toLowerCase();
        if (k === 'a') {
          e.preventDefault();
          pressNBackPos();
        } else if (k === 'l') {
          e.preventDefault();
          pressNBackAudio();
        }
      } else if (activeDrillId === 'STROOP_SWITCH') {
        const k = e.key.toLowerCase();
        const map: Record<string, StroopColorId> = {
          '1': 'RED',
          a: 'RED',
          '2': 'BLUE',
          s: 'BLUE',
          '3': 'GREEN',
          d: 'GREEN',
          '4': 'YELLOW',
          f: 'YELLOW',
        };
        if (map[k]) {
          e.preventDefault();
          submitStroop(map[k]);
        }
      } else if (activeDrillId === 'TASK_SWITCH') {
        const k = e.key.toLowerCase();
        if (e.key === 'ArrowLeft' || k === 'a') {
          e.preventDefault();
          submitTaskSwitch('LEFT');
        } else if (e.key === 'ArrowRight' || k === 'l' || k === 'd') {
          e.preventDefault();
          submitTaskSwitch('RIGHT');
        }
      } else if (activeDrillId === 'LOGIC_MATRIX') {
        if (logicReveal && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          advanceLogicQuestion();
          return;
        }
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && idx < logicQ.options.length) {
          e.preventDefault();
          submitLogicOption(idx);
        }
      } else if (activeDrillId === 'DETECTIVE_CASE' && currentCase) {
        if (detectiveReveal && (e.key === ' ' || e.key === 'Enter')) {
          e.preventDefault();
          advanceDetectiveCase();
          return;
        }
        if (!detectiveReveal && e.key.toLowerCase() === 'h') {
          e.preventDefault();
          setDetectiveHintUsed(true);
          return;
        }
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (!detectiveReveal && idx >= 0 && idx < currentCase.options.length) {
          e.preventDefault();
          submitDetectiveAnswer(idx);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeDrillId,
    advanceDetectiveCase,
    advanceLogicQuestion,
    currentCase,
    data.mathInputMode,
    detectiveReveal,
    handleStartFromBriefing,
    isPaused,
    logicQ.options.length,
    logicReveal,
    mathQ.choices,
    onExit,
    phase,
    pressNBackAudio,
    pressNBackPos,
    showInGameRules,
    submitDetectiveAnswer,
    submitLogicOption,
    submitMathAnswer,
    submitStroop,
    submitTaskSwitch,
  ]);

  // Replay handler
  const handleReplay = () => {
    setSummary(null);
    if (isCircuit) {
      setCircuitStageIdx(0);
      setCircuitSummaries([]);
    }
    setCountdownNum(3);
    setPhase('COUNTDOWN');
  };

  const progressPct = useMemo(() => {
    if (activeDrillId === 'DUAL_N_BACK') {
      return Math.min(100, Math.round(((nBackIdx + 1) / Math.max(1, nBackTrials.length)) * 100));
    }
    if (activeDrillId === 'MEMORY_SPAN') {
      return Math.min(100, Math.round(((memRound + 1) / MEMORY_ROUNDS_TOTAL) * 100));
    }
    if (activeDrillId === 'DETECTIVE_CASE') {
      return Math.min(100, Math.round(((detectiveIdx + 1) / Math.max(1, detectiveDeck.length)) * 100));
    }
    return Math.max(0, Math.min(100, Math.round((timeLeftSecs / Math.max(1, stageDurationSecs)) * 100)));
  }, [activeDrillId, detectiveDeck.length, detectiveIdx, memRound, nBackIdx, nBackTrials.length, stageDurationSecs, timeLeftSecs]);

  const liveAccPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;
  const activeGuide = isCircuit ? DAILY_CIRCUIT_GUIDE : BRAIN_DRILL_GUIDES[activeDrillId];

  /* =========================================================================
     RENDER PHASE 1B: INTERACTIVE VISUAL WALKTHROUGH (HƯỚNG DẪN TRỰC QUAN)
     ========================================================================= */
  if (phase === 'TUTORIAL') {
    return (
      <InteractiveBrainTutorial
        drillId={activeDrillId}
        soundEnabled={data.soundEnabled}
        onStartRealGame={handleStartFromBriefing}
        onBackToBriefing={() => setPhase('BRIEFING')}
      />
    );
  }

  /* =========================================================================
     RENDER PHASE 1: PRE-GAME BRIEFING (PHỔ BIẾN LUẬT & VÍ DỤ TRỰC QUAN)
     ========================================================================= */
  if (phase === 'BRIEFING') {
    const isSkippedChecked = Boolean(data.skippedBriefingDrills?.includes(activeDrillId));
    const isFirstTime = (data.drillProgress[activeDrillId]?.sessionsCount || 0) === 0;
    return (
      <div className="bg-arena-shell bg-briefing-shell">
        <div className="bg-briefing-card">
          <div className="bg-briefing-header">
            <div className="bg-briefing-title-group">
              <div
                className="bg-briefing-icon"
                style={{
                  borderColor: `${activeMeta.accentHex}77`,
                  color: activeMeta.accentHex,
                }}
              >
                {isCircuit ? '🔥' : activeMeta.icon}
              </div>
              <div>
                <span className="bg-briefing-kicker">
                  📖 HƯỚNG DẪN &amp; LUẬT CHƠI TRƯỚC KHI BẮT ĐẦU • {activeGuide.formatTag}
                </span>
                <h2>
                  {isCircuit ? 'Khởi Động Não 3 Phút (3 Chặng Liên Hoàn)' : activeMeta.title}
                </h2>
                <p className="bg-briefing-headline">{activeGuide.headline}</p>
              </div>
            </div>

            {!isCircuit && (
              <span
                className="bg-hud-level-pill bg-briefing-lvl"
                style={{ borderColor: activeMeta.accentHex, color: activeMeta.accentHex }}
              >
                Hiện tại: {activeMeta.levelLabelPrefix}
                {activeLevel}
              </span>
            )}
          </div>

          <div className="bg-briefing-body-grid">
            {/* Left: 3 Clear Steps + Controls */}
            <div className="bg-briefing-col">
              <div className="bg-briefing-block">
                <h4>📋 Cách chơi trong 3 bước đơn giản</h4>
                <ol className="bg-briefing-steps">
                  {activeGuide.steps.map((st, idx) => (
                    <li key={idx}>
                      <span className="bg-step-num">{idx + 1}</span>
                      <span>{st}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-briefing-block">
                <h4>⌨️ Phím tắt &amp; thao tác</h4>
                <div className="bg-key-legend-grid">
                  {activeGuide.keys.map((k, idx) => (
                    <div key={idx} className="bg-key-legend-item">
                      <span className="bg-key-cap">{k.key}</span>
                      <span>{k.action}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Visual Example Box + Pre-game Settings + Pro Tip */}
            <div className="bg-briefing-col">
              <div className="bg-briefing-example-box">
                <h4>👁️ {activeGuide.exampleTitle}</h4>

                {/* Rich Visual Mini-Demo tailored per drill */}
                {!isCircuit && activeDrillId === 'STROOP_SWITCH' && (
                  <div className="bg-mini-demo bg-demo-stroop">
                    <span className="bg-demo-rule-pill">🎨 LUẬT: CHỌN MÀU MỰC</span>
                    <strong style={{ color: '#38bdf8', fontSize: 28 }}>ĐỎ</strong>
                    <span className="bg-demo-arrow">→ Chọn nút XANH DƯƠNG (Phím 2) ✓</span>
                  </div>
                )}

                {!isCircuit && activeDrillId === 'DUAL_N_BACK' && (
                  <div className="bg-mini-demo bg-demo-nback">
                    <div className="bg-demo-turn">
                      <span>Lượt 1</span>
                      <strong>◰ Ô 1 + K</strong>
                    </div>
                    <span className="bg-demo-arrow">→</span>
                    <div className="bg-demo-turn">
                      <span>Lượt 2</span>
                      <strong>◻ Ô 5 + R</strong>
                    </div>
                    <span className="bg-demo-arrow">→</span>
                    <div className="bg-demo-turn is-match">
                      <span>Lượt 3 (So Lượt 1)</span>
                      <strong>◰ Ô 1 + T ⇒ Bấm A!</strong>
                    </div>
                  </div>
                )}

                {!isCircuit && activeDrillId === 'TASK_SWITCH' && (
                  <div className="bg-mini-demo bg-demo-switch">
                    <div className="bg-demo-zone is-cyan">TRÊN Sáng: E <strong>7</strong> → Số &gt; 5 (→)</div>
                    <div className="bg-demo-zone is-gold">DƯỚI Sáng: <strong>E</strong> 7 → Nguyên âm (←)</div>
                  </div>
                )}

                <div className="bg-example-lines">
                  {activeGuide.exampleLines.map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
                <div className="bg-example-verdict">{activeGuide.exampleVerdict}</div>
              </div>

              {/* 3-Tier Difficulty & Speed Selector (Dễ • Vừa • Khó) */}
              <div className="bg-tier-selector-box">
                <div className="bg-tier-selector-head">
                  <span>🎚️ Chọn Cấp Độ &amp; Tốc Độ Chơi:</span>
                  <span className="bg-tier-live-spec">{tuning.summaryLine}</span>
                </div>
                <div className="bg-tier-cards-3">
                  {BRAIN_DIFFICULTY_TIERS.map((tm) => {
                    const isActive = activeTier === tm.id;
                    return (
                      <button
                        key={tm.id}
                        type="button"
                        className={`bg-tier-card-btn ${isActive ? 'is-active' : ''}`}
                        style={{ '--tier-color': tm.color } as React.CSSProperties}
                        onClick={() => {
                          setNBackOverrideLevel(null);
                          onSelectDifficultyTier(tm.id);
                        }}
                      >
                        <div className="bg-tier-card-title">
                          <span>{tm.icon}</span>
                          <strong>{tm.label}</strong>
                        </div>
                        <p>{tm.tagline}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Pre-game customization options */}
              {!isCircuit && activeDrillId === 'SPEED_MATH' && (
                <div className="bg-pregame-option-row">
                  <span>⚙️ Chọn chế độ nhập:</span>
                  <div className="bg-pregame-pills">
                    <button
                      type="button"
                      className={`bg-pregame-pill ${data.mathInputMode === 'CHOICE' ? 'is-active' : ''}`}
                      onClick={() => {
                        if (data.mathInputMode !== 'CHOICE') onToggleMathInputMode();
                      }}
                    >
                      1-4 Trắc nghiệm (Nhanh)
                    </button>
                    <button
                      type="button"
                      className={`bg-pregame-pill ${data.mathInputMode === 'TYPING' ? 'is-active' : ''}`}
                      onClick={() => {
                        if (data.mathInputMode !== 'TYPING') onToggleMathInputMode();
                      }}
                    >
                      ⌨️ Gõ số trực tiếp (Hardcore)
                    </button>
                  </div>
                </div>
              )}

              {!isCircuit && activeDrillId === 'DUAL_N_BACK' && (
                <div className="bg-pregame-option-row">
                  <span>🎯 Tinh chỉnh mức N (tùy chọn nhanh):</span>
                  <div className="bg-pregame-pills">
                    {[1, 2, 3].map((nVal) => (
                      <button
                        key={nVal}
                        type="button"
                        className={`bg-pregame-pill ${activeLevel === nVal ? 'is-active' : ''}`}
                        onClick={() => setNBackOverrideLevel(nVal)}
                      >
                        {nVal === 1 ? 'N=1 (Dễ nhớ)' : nVal === 2 ? 'N=2 (Chuẩn)' : 'N=3 (Khó)'}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-briefing-protip">
                <Lightbulb size={15} />
                <span>
                  <strong>Mẹo của chuyên gia:</strong> {activeGuide.proTip}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-briefing-footer">
            <div className="bg-briefing-footer-left">
              <button type="button" className="zen-btn-secondary" onClick={onExit}>
                <ArrowLeft size={14} /> Quay lại Phòng Tập
              </button>
              {!isCircuit && (
                <label className="bg-skip-check">
                  <input
                    type="checkbox"
                    checked={isSkippedChecked}
                    onChange={(e) => onToggleSkipBriefing(activeDrillId, e.target.checked)}
                  />
                  <span>Lần sau bỏ qua hướng dẫn của bài này (vẫn xem lại được bằng nút ❓)</span>
                </label>
              )}
            </div>

            <div className="bg-briefing-footer-right">
              {!isCircuit && (
                <button
                  type="button"
                  className={`bg-visual-tut-btn ${isFirstTime ? 'is-featured' : ''}`}
                  onClick={() => setPhase('TUTORIAL')}
                >
                  <GraduationCap size={17} />
                  <span>
                    Hướng Dẫn Trực Quan (Cầm Tay Chỉ Việc)
                    {isFirstTime ? ' ✨' : ''}
                  </span>
                </button>
              )}

              <button
                type="button"
                className="bg-start-now-btn"
                onClick={handleStartFromBriefing}
              >
                <Play size={17} fill="currentColor" />
                <span>Đã Hiểu Luật — Bắt Đầu Ngay! (Enter)</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER PHASE 2: CRISP 3-2-1 READY COUNTDOWN
     ========================================================================= */
  if (phase === 'COUNTDOWN') {
    return (
      <div className="bg-arena-shell">
        <div className="bg-countdown-stage">
          <span className="bg-break-badge">
            {isCircuit ? '🔥 KHỞI ĐỘNG NÃO 3 PHÚT' : `${activeMeta.icon} ${activeMeta.title.toUpperCase()}`}
          </span>
          <div className="bg-countdown-orb">{countdownNum}</div>
          <p className="bg-break-hint">Đặt tay sẵn lên phím — tập trung cao độ!</p>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER PHASE 3: STAGE BREAK (DAILY 3-MIN CIRCUIT)
     ========================================================================= */
  if (phase === 'STAGE_BREAK') {
    const nextStage = DAILY_CIRCUIT_STAGES[circuitStageIdx + 1];
    const nextMeta = nextStage ? BRAIN_DRILLS_META[nextStage.drillId] : activeMeta;
    const justFinished = circuitSummaries[circuitSummaries.length - 1];
    return (
      <div className="bg-arena-shell">
        <div className="bg-break-card">
          <span className="bg-break-badge">🔥 KHỞI ĐỘNG NÃO 3 PHÚT • CHUYỂN CHẶNG</span>
          <h3>Hoàn thành chặng {circuitStageIdx + 1}/3!</h3>
          {justFinished && (
            <div className="bg-break-mini-stats">
              <span>Điểm: <strong>{justFinished.score}</strong></span>
              <span>Chính xác: <strong>{justFinished.accuracyPct}%</strong></span>
              <span>Phản xạ: <strong>{justFinished.avgReactionMs > 0 ? `${justFinished.avgReactionMs}ms` : '—'}</strong></span>
            </div>
          )}
          <div className="bg-break-next-box">
            <span className="bg-break-next-icon">{nextMeta.icon}</span>
            <div>
              <strong>{nextStage?.stageTitle}</strong>
              <p>{nextMeta.controlsHint}</p>
            </div>
          </div>
          <div className="bg-break-countdown">{breakCountdown}</div>
          <p className="bg-break-hint">Hít sâu 1 nhịp — chuyển trục sang chặng kế tiếp...</p>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER PHASE 4: POST-SESSION SUMMARY
     ========================================================================= */
  if (phase === 'SUMMARY' && summary) {
    const allMistakes = isCircuit
      ? circuitSummaries.flatMap((s) => s.mistakes).slice(0, 6)
      : summary.mistakes.slice(0, 5);
    const totalCircuitScore = isCircuit
      ? circuitSummaries.reduce((sum, s) => sum + s.score, 0)
      : summary.score;
    const avgCircuitAcc =
      isCircuit && circuitSummaries.length > 0
        ? Math.round(circuitSummaries.reduce((sum, s) => sum + s.accuracyPct, 0) / circuitSummaries.length)
        : summary.accuracyPct;
    const totalCircuitSecs = isCircuit
      ? circuitSummaries.reduce((sum, s) => sum + s.durationSecs, 0)
      : summary.durationSecs;

    const avgDisplay =
      summary.drillId === 'DETECTIVE_CASE'
        ? summary.avgReactionMs > 0
          ? `${Math.round(summary.avgReactionMs / 1000)}s / vụ`
          : '—'
        : summary.avgReactionMs > 0
        ? `${summary.avgReactionMs} ms`
        : '—';

    return (
      <div className="bg-arena-shell">
        <div className="bg-summary-card">
          <div className="bg-summary-header">
            <span className="bg-summary-kicker">
              {isCircuit
                ? '🔥 HOÀN THÀNH KHỞI ĐỘNG NÃO 3 PHÚT!'
                : activeDrillId === 'DETECTIVE_CASE'
                ? '🕵️ TỔNG KẾT HỒ SƠ ĐIỀU TRA CONAN'
                : `${activeMeta.icon} KẾT QUẢ PHIÊN LUYỆN NÃO`}
            </span>
            <h2>
              {isCircuit
                ? 'Não Bộ Đã Được Đánh Thức Sắc Bén!'
                : activeDrillId === 'DETECTIVE_CASE'
                ? `Phá Thành Công ${summary.correctCount}/${summary.totalCount} Vụ Án!`
                : activeMeta.title}
            </h2>
            {summary.meta.syncedToMonk && (
              <div className="bg-sync-toast">
                <CheckCircle2 size={14} />
                <span>Đã tự động cộng thời gian luyện vào Nhật ký Lên Núi &amp; Đỉnh Núi Luyện Não!</span>
              </div>
            )}
          </div>

          <div className="bg-summary-kpi-grid">
            <div className="bg-summary-kpi">
              <span>Tổng điểm</span>
              <strong style={{ color: '#38bdf8' }}>{totalCircuitScore}</strong>
            </div>
            <div className="bg-summary-kpi">
              <span>Độ chính xác</span>
              <strong style={{ color: avgCircuitAcc >= 80 ? '#10b981' : '#f59e0b' }}>
                {avgCircuitAcc}%
              </strong>
            </div>
            <div className="bg-summary-kpi">
              <span>{activeDrillId === 'DETECTIVE_CASE' ? 'Tốc độ phá án' : 'Phản xạ TB'}</span>
              <strong>{avgDisplay}</strong>
            </div>
            <div className="bg-summary-kpi">
              <span>{summary.switchCostMs !== null ? 'Switch Cost' : 'Max Combo'}</span>
              <strong style={{ color: '#f59e0b' }}>
                {summary.switchCostMs !== null ? `${summary.switchCostMs} ms` : `🔥 x${summary.maxCombo}`}
              </strong>
            </div>
          </div>

          {!isCircuit && (
            <div
              className={`bg-level-banner ${
                summary.meta.levelDelta > 0
                  ? 'is-up'
                  : summary.meta.levelDelta < 0
                  ? 'is-down'
                  : 'is-hold'
              }`}
            >
              <div className="bg-level-banner-left">
                {summary.meta.levelDelta > 0 ? (
                  <TrendingUp size={18} />
                ) : summary.meta.levelDelta < 0 ? (
                  <TrendingDown size={18} />
                ) : (
                  <Sparkles size={18} />
                )}
                <strong>
                  {activeMeta.levelLabelPrefix}
                  {summary.meta.levelBefore}
                  {summary.meta.levelAfter !== summary.meta.levelBefore
                    ? ` → ${activeMeta.levelLabelPrefix}${summary.meta.levelAfter}`
                    : ''}
                </strong>
              </div>
              <span>{summary.meta.levelReason}</span>
            </div>
          )}

          {isCircuit && circuitSummaries.length > 0 && (
            <div className="bg-circuit-breakdown">
              {circuitSummaries.map((cs, i) => {
                const m = BRAIN_DRILLS_META[cs.drillId];
                return (
                  <div key={`${cs.drillId}-${i}`} className="bg-circuit-stage-row">
                    <span>
                      {m.icon} <strong>{m.shortTitle}</strong>
                    </span>
                    <span>
                      {cs.correctCount}/{cs.totalCount} đúng ({cs.accuracyPct}%)
                    </span>
                    <span className="bg-mono">{cs.avgReactionMs > 0 ? `${cs.avgReactionMs}ms` : '—'}</span>
                    <strong style={{ color: '#38bdf8' }}>{cs.score} đ</strong>
                  </div>
                );
              })}
              <div className="bg-circuit-total-note">
                ⏱️ Tổng thời gian: {Math.floor(totalCircuitSecs / 60)}p {totalCircuitSecs % 60}s • Chuỗi luyện não hôm nay đã được thắp sáng!
              </div>
            </div>
          )}

          {allMistakes.length > 0 && (
            <div className="bg-mistakes-box">
              <div className="bg-mistakes-title">
                <Lightbulb size={15} />
                <span>Ôn nhanh {allMistakes.length} câu sai để não ghi nhớ tư duy chuẩn:</span>
              </div>
              <div className="bg-mistakes-list">
                {allMistakes.map((mk, idx) => (
                  <div key={idx} className="bg-mistake-row">
                    <div className="bg-mistake-q">
                      <strong>{mk.prompt}</strong>
                      <span className="bg-mistake-diff">
                        Bạn chọn <s>{mk.yourAnswer}</s> → Đúng: <strong className="is-good">{mk.correctAnswer}</strong>
                      </span>
                    </div>
                    <p className="bg-mistake-tip">💡 {mk.tip}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="bg-summary-actions">
            <button type="button" className="zen-btn-primary bg-btn-big" onClick={handleReplay}>
              <RotateCcw size={15} />
              <span>
                {isCircuit
                  ? 'Chạy Lại Mạch 3 Phút'
                  : activeDrillId === 'DETECTIVE_CASE'
                  ? 'Phá 5 Vụ Án Mới'
                  : 'Luyện Tiếp 1 Ván Nữa'}
              </span>
            </button>
            <button type="button" className="zen-btn-secondary bg-btn-big" onClick={onExit}>
              <ArrowLeft size={15} />
              <span>Về Phòng Tập Não</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER PHASE 5: ACTIVE GAMEPLAY ARENA (WITH PAUSE & IN-GAME HELP)
     ========================================================================= */
  return (
    <div
      className={`bg-arena-shell ${
        feedbackFlash === 'HIT' ? 'is-flash-hit' : feedbackFlash === 'MISS' ? 'is-flash-miss' : ''
      }`}
    >
      {/* Top Distraction-Free HUD */}
      <div className="bg-arena-hud">
        <div className="bg-arena-hud-left">
          <button type="button" className="bg-hud-back-btn" onClick={onExit} title="Thoát phiên (Esc)">
            <ArrowLeft size={15} />
            <span>Thoát</span>
          </button>
          <div className="bg-hud-title-wrap">
            <span className="bg-hud-title">
              {activeMeta.icon} {isCircuit ? DAILY_CIRCUIT_STAGES[circuitStageIdx]?.stageTitle : activeMeta.title}
            </span>
            <span className="bg-hud-level-pill" style={{ borderColor: activeMeta.accentHex, color: activeMeta.accentHex }}>
              {activeMeta.levelLabelPrefix}
              {activeLevel}
            </span>
            <span
              className="bg-hud-tier-pill"
              style={{ borderColor: `${activeTierMeta.color}77`, color: activeTierMeta.color }}
            >
              {activeTierMeta.icon} {activeTierMeta.shortLabel}
            </span>
          </div>
        </div>

        <div className="bg-arena-hud-stats">
          {combo >= 2 && (
            <span className="bg-hud-combo">
              <Flame size={13} /> x{combo}
            </span>
          )}
          <span className="bg-hud-stat">
            Điểm <strong>{score}</strong>
          </span>
          <span className="bg-hud-stat">
            Chuẩn <strong>{liveAccPct}%</strong>
          </span>
          <span className="bg-hud-timer">
            {activeDrillId === 'DUAL_N_BACK'
              ? `Lượt ${Math.min(nBackIdx + 1, nBackTrials.length)}/${nBackTrials.length}`
              : activeDrillId === 'MEMORY_SPAN'
              ? `Vòng ${memRound + 1}/${MEMORY_ROUNDS_TOTAL}`
              : activeDrillId === 'DETECTIVE_CASE'
              ? `Vụ ${detectiveIdx + 1}/${detectiveDeck.length} • ${detectiveCaseElapsedSecs}s`
              : `${timeLeftSecs}s`}
          </span>

          {activeDrillId === 'SPEED_MATH' && (
            <button
              type="button"
              className="bg-hud-icon-btn"
              onClick={onToggleMathInputMode}
              title="Đổi giữa Trắc nghiệm 4 đáp án (1-4) và Gõ số trực tiếp (Hardcore)"
            >
              <Keyboard size={14} />
              <span>{data.mathInputMode === 'TYPING' ? 'Gõ số' : '4 đáp án'}</span>
            </button>
          )}

          <button
            type="button"
            className={`bg-hud-icon-btn ${showInGameRules ? 'is-active' : ''}`}
            onClick={() => setShowInGameRules((v) => !v)}
            title="Tạm dừng và xem lại luật chơi bất cứ lúc nào"
          >
            <HelpCircle size={14} />
            <span>Luật</span>
          </button>

          <button
            type="button"
            className={`bg-hud-icon-btn ${isPaused ? 'is-active' : ''}`}
            onClick={() => {
              setIsPaused((v) => !v);
              setShowInGameRules(false);
            }}
            title="Tạm dừng đồng hồ (Phím P)"
          >
            {isPaused ? <Play size={14} /> : <Pause size={14} />}
          </button>

          <button
            type="button"
            className="bg-hud-icon-btn"
            onClick={onToggleSound}
            title={data.soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
          >
            {data.soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
          </button>
        </div>
      </div>

      {/* Slim Progress Bar */}
      <div className="bg-arena-progress-track">
        <div
          className="bg-arena-progress-fill"
          style={{ width: `${progressPct}%`, background: activeMeta.accentHex }}
        />
      </div>

      {/* Center Stage */}
      <div className="bg-arena-stage">
        {/* PAUSE / IN-GAME RULES OVERLAY */}
        {(isPaused || showInGameRules) && (
          <div className="bg-pause-overlay">
            <div className="bg-pause-card">
              <span className="bg-briefing-kicker">
                {showInGameRules ? '📖 XEM LẠI LUẬT CHƠI (ĐỒNG HỒ ĐANG DỪNG)' : '⏸ ĐANG TẠM DỪNG'}
              </span>
              <h3>
                {activeMeta.icon} {activeMeta.title}
              </h3>
              <ol className="bg-briefing-steps">
                {BRAIN_DRILL_GUIDES[activeDrillId].steps.map((st, idx) => (
                  <li key={idx}>
                    <span className="bg-step-num">{idx + 1}</span>
                    <span>{st}</span>
                  </li>
                ))}
              </ol>
              <div className="bg-key-legend-grid">
                {BRAIN_DRILL_GUIDES[activeDrillId].keys.map((k, idx) => (
                  <div key={idx} className="bg-key-legend-item">
                    <span className="bg-key-cap">{k.key}</span>
                    <span>{k.action}</span>
                  </div>
                ))}
              </div>
              <div className="bg-summary-actions">
                <button
                  type="button"
                  className="zen-btn-primary bg-btn-big"
                  onClick={() => {
                    setIsPaused(false);
                    setShowInGameRules(false);
                  }}
                >
                  <Play size={15} fill="currentColor" /> Tiếp Tục Chơi (P)
                </button>
                {!isCircuit && (
                  <button
                    type="button"
                    className="bg-visual-tut-btn is-compact"
                    onClick={() => {
                      setIsPaused(false);
                      setShowInGameRules(false);
                      setPhase('TUTORIAL');
                    }}
                  >
                    <GraduationCap size={15} /> Hướng Dẫn Trực Quan
                  </button>
                )}
                <button type="button" className="zen-btn-secondary" onClick={handleReplay}>
                  <RotateCcw size={14} /> Chơi Lại
                </button>
                <button type="button" className="zen-btn-secondary" onClick={onExit}>
                  <ArrowLeft size={14} /> Thoát
                </button>
              </div>
            </div>
          </div>
        )}

        {lastReactionBadge && !isPaused && !showInGameRules && (
          <div className={`bg-floating-badge ${feedbackFlash === 'MISS' ? 'is-miss' : 'is-hit'}`}>
            {lastReactionBadge}
          </div>
        )}

        {/* ==================== 7. DETECTIVE CASE (PHÁ ÁN CONAN) ==================== */}
        {activeDrillId === 'DETECTIVE_CASE' && currentCase && (
          <div className="bg-detective-dossier">
            {/* Case Header */}
            <div className="bg-case-top-bar">
              <div className="bg-case-badges">
                <span className="bg-case-code">{currentCase.caseCode}</span>
                <span
                  className="bg-case-cat-pill"
                  style={{
                    borderColor: `${DETECTIVE_CATEGORY_META[currentCase.category].badgeColor}66`,
                    color: DETECTIVE_CATEGORY_META[currentCase.category].badgeColor,
                  }}
                >
                  {DETECTIVE_CATEGORY_META[currentCase.category].icon} {currentCase.categoryLabel}
                </span>
                <span className="bg-case-diff">
                  {'★'.repeat(currentCase.difficulty)}
                  {'☆'.repeat(3 - currentCase.difficulty)}
                </span>
              </div>

              {!detectiveReveal && (
                <button
                  type="button"
                  className={`bg-magnifying-btn ${detectiveHintUsed ? 'is-used' : ''}`}
                  onClick={() => setDetectiveHintUsed(true)}
                  disabled={detectiveHintUsed}
                  title="Soi Kính Lúp Conan để nhận manh mối dẫn đường (Phím H)"
                >
                  <Search size={14} />
                  <span>{detectiveHintUsed ? 'Đã soi Kính Lúp' : 'Kính Lúp Gợi Ý (H)'}</span>
                </button>
              )}
            </div>

            <h2 className="bg-case-title">🕵️ {currentCase.title}</h2>
            <div className="bg-case-scene-box">
              <span className="bg-scene-label">BỐI CẢNH HIỆN TRƯỜNG</span>
              <p>{currentCase.sceneBrief}</p>
            </div>

            {/* Clue & Suspect Cards (Clickable to Pin Suspects!) */}
            <div className="bg-clues-grid">
              {currentCase.clues.map((cl, idx) => {
                const isPinned = detectivePinnedClues.includes(idx);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`bg-clue-card ${isPinned ? 'is-pinned' : ''}`}
                    onClick={() =>
                      setDetectivePinnedClues((prev) =>
                        prev.includes(idx) ? prev.filter((x) => x !== idx) : [...prev, idx]
                      )
                    }
                    title="Bấm để ghim/bỏ ghim manh mối nghi ngờ"
                  >
                    <div className="bg-clue-card-head">
                      <strong>{cl.label}</strong>
                      <div className="bg-clue-head-right">
                        {cl.role && <span className="bg-clue-role">{cl.role}</span>}
                        <Pin size={13} className={isPinned ? 'is-pin-active' : 'is-pin-idle'} />
                      </div>
                    </div>
                    <p className="bg-clue-text">{cl.text}</p>
                    {cl.highlight && <span className="bg-clue-tag">🔎 {cl.highlight}</span>}
                  </button>
                );
              })}
            </div>

            {detectiveHintUsed && !detectiveReveal && (
              <div className="bg-detective-hint-box">
                <Search size={15} />
                <span>
                  <strong>🔍 Gợi ý Kính Lúp Conan:</strong> {currentCase.hint}
                </span>
              </div>
            )}

            {/* Question & 4 Verdict Options */}
            <div className="bg-case-question-bar">
              <strong>❓ {currentCase.question}</strong>
            </div>

            <div className="bg-detective-options">
              {currentCase.options.map((opt, idx) => {
                const isSelected = detectiveReveal?.selectedIdx === idx;
                const isRightAns = detectiveReveal && idx === currentCase.correctIndex;
                return (
                  <button
                    key={`${currentCase.id}-opt-${idx}`}
                    type="button"
                    disabled={Boolean(detectiveReveal)}
                    className={`bg-logic-opt-btn bg-detective-opt ${
                      isRightAns
                        ? 'is-correct'
                        : isSelected && !detectiveReveal?.isCorrect
                        ? 'is-wrong'
                        : ''
                    }`}
                    onClick={() => submitDetectiveAnswer(idx)}
                  >
                    <span className="bg-key-cap">{idx + 1}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {/* Conan Deduction Reveal: "SỰ THẬT CHỈ CÓ MỘT!" */}
            {detectiveReveal && (
              <div
                className={`bg-conan-reveal-box ${
                  detectiveReveal.isCorrect ? 'is-solved' : 'is-missed'
                }`}
              >
                <div className="bg-conan-reveal-head">
                  <div>
                    <span className="bg-conan-tagline">⚡ SỰ THẬT CHỈ CÓ MỘT!</span>
                    <h4>
                      {detectiveReveal.isCorrect
                        ? `🎯 PHÁ ÁN CHUẨN XÁC trong ${detectiveReveal.solvedInSecs} giây!`
                        : '⚠️ Chưa bắt trúng kẽ hở — xem ngay chuỗi suy luận thám tử:'}
                    </h4>
                  </div>
                  <button
                    type="button"
                    className="zen-btn-primary bg-btn-big"
                    onClick={advanceDetectiveCase}
                  >
                    {detectiveIdx + 1 >= detectiveDeck.length
                      ? 'Xem Tổng Kết Hồ Sơ →'
                      : `Vụ Án Tiếp Theo (${detectiveIdx + 2}/${detectiveDeck.length}) →`}
                  </button>
                </div>

                <div className="bg-conan-keyclue">
                  <strong>🔑 Chi tiết chốt hạ:</strong> {currentCase.keyClueSummary}
                </div>

                <ol className="bg-conan-steps">
                  {currentCase.deductionSteps.map((step, sIdx) => (
                    <li key={sIdx}>{step}</li>
                  ))}
                </ol>
              </div>
            )}
          </div>
        )}

        {/* ==================== 1. SPEED MATH ==================== */}
        {activeDrillId === 'SPEED_MATH' && (
          <div className="bg-drill-box bg-math-box">
            <span className="bg-drill-tag">{mathQ.category} • Phản xạ số</span>
            <div className="bg-math-prompt">{mathQ.prompt}</div>

            {data.mathInputMode === 'TYPING' ? (
              <form
                className="bg-math-typing-form"
                onSubmit={(e) => {
                  e.preventDefault();
                  const parsed = Number(mathTyped.trim());
                  if (mathTyped.trim() !== '' && Number.isFinite(parsed)) {
                    submitMathAnswer(parsed);
                  }
                }}
              >
                <input
                  ref={mathInputRef}
                  type="text"
                  inputMode="numeric"
                  className="bg-math-input"
                  placeholder="Gõ đáp án..."
                  value={mathTyped}
                  onChange={(e) => {
                    const nextVal = e.target.value.replace(/[^0-9-]/g, '');
                    setMathTyped(nextVal);
                    if (nextVal === String(mathQ.answer)) {
                      submitMathAnswer(mathQ.answer);
                    }
                  }}
                />
                <button type="submit" className="zen-btn-primary bg-math-submit-btn">
                  Nộp (Enter)
                </button>
                <p className="bg-stage-hint">⚡ Gõ đúng số là tự chấm tức thì • Nhấn Enter nếu muốn nộp đáp án khác</p>
              </form>
            ) : (
              <div className="bg-choice-grid-4">
                {mathQ.choices.map((val, idx) => (
                  <button
                    key={`${mathQ.id}-${idx}`}
                    type="button"
                    className="bg-choice-btn"
                    onClick={() => submitMathAnswer(val)}
                  >
                    <span className="bg-key-cap">{idx + 1}</span>
                    <span className="bg-choice-val">{val}</span>
                  </button>
                ))}
              </div>
            )}

            {mathLastTip && (
              <div className="bg-inline-tip-banner">
                <Lightbulb size={15} />
                <span>{mathLastTip}</span>
              </div>
            )}
          </div>
        )}

        {/* ==================== 2. DUAL N-BACK ==================== */}
        {activeDrillId === 'DUAL_N_BACK' && currentNBackTrial && (
          <div className="bg-drill-box bg-nback-box">
            <div className="bg-nback-header-pill">
              {nBackIdx < activeLevel ? (
                <span>
                  👀 Bước khởi động {nBackIdx + 1}/{activeLevel} — Chỉ cần ghi nhớ vị trí &amp; chữ cái!
                </span>
              ) : (
                <span>
                  ⚡ So sánh với đúng <strong>{activeLevel} bước trước</strong>! Bấm A (Vị trí) và/hoặc L (Âm/Chữ)
                </span>
              )}
            </div>

            {/* Calm Per-Turn Pace Bar so Beginners See Exact Time Left */}
            <div className="bg-nback-pace-wrap">
              <div className="bg-nback-pace-track">
                <div
                  key={`pace-${nBackIdx}-${isPaused ? 'p' : 'r'}`}
                  className={`bg-nback-pace-fill ${isPaused || showInGameRules ? 'is-paused' : ''}`}
                  style={{ animationDuration: `${tuning.nBackStepMs}ms` }}
                />
              </div>
              <span className="bg-nback-pace-label">
                Nhịp {activeTierMeta.icon} {activeTierMeta.shortLabel}: {(tuning.nBackStepMs / 1000).toFixed(1)}s / lượt
              </span>
            </div>

            <div className="bg-nback-visual-row">
              <div className="bg-nback-grid" aria-label="Lưới Dual N-Back 3x3">
                {Array.from({ length: 9 }, (_, cellIdx) => {
                  const isActiveCell = nBackLit && currentNBackTrial.position === cellIdx;
                  return (
                    <div
                      key={cellIdx}
                      className={`bg-nback-cell ${isActiveCell ? 'is-lit' : ''} ${
                        cellIdx === 4 ? 'is-center' : ''
                      }`}
                    >
                      {cellIdx === 4 && !isActiveCell && <span className="bg-nback-cross">+</span>}
                    </div>
                  );
                })}
              </div>

              <div className={`bg-nback-letter-orb ${nBackLit ? 'is-lit' : ''}`}>
                <span className="bg-nback-letter-label">ÂM / CHỮ</span>
                <strong>{nBackLit ? currentNBackTrial.letter : '•'}</strong>
              </div>
            </div>

            <div className="bg-nback-controls">
              <button
                type="button"
                disabled={nBackIdx < activeLevel}
                className={`bg-nback-btn ${nBackPressedPos ? 'is-pressed' : ''} ${
                  nBackPosFeedback !== 'NONE' ? `is-fb-${nBackPosFeedback.toLowerCase()}` : ''
                }`}
                onClick={pressNBackPos}
              >
                <span className="bg-key-cap">A</span>
                <span>📍 Trùng Vị Trí ({activeLevel}-Back)</span>
              </button>

              <button
                type="button"
                disabled={nBackIdx < activeLevel}
                className={`bg-nback-btn ${nBackPressedAudio ? 'is-pressed' : ''} ${
                  nBackAudioFeedback !== 'NONE' ? `is-fb-${nBackAudioFeedback.toLowerCase()}` : ''
                }`}
                onClick={pressNBackAudio}
              >
                <span className="bg-key-cap">L</span>
                <span>🔊 Trùng Âm / Chữ ({activeLevel}-Back)</span>
              </button>
            </div>
          </div>
        )}

        {/* ==================== 3. STROOP SWITCH ==================== */}
        {activeDrillId === 'STROOP_SWITCH' && (
          <div className="bg-drill-box bg-stroop-box">
            <div
              className={`bg-rule-banner ${
                stroopQ.rule === 'INK_COLOR' ? 'is-rule-ink' : 'is-rule-word'
              }`}
            >
              {stroopQ.isSwitch && <span className="bg-switch-alert-pill">⚡ ĐỔI LUẬT!</span>}
              <strong>
                {stroopQ.rule === 'INK_COLOR'
                  ? '🎨 CHỌN MÀU MỰC CỦA CHỮ (Bỏ qua nghĩa!)'
                  : '📝 CHỌN NGHĨA CỦA TỪ (Bỏ qua màu mực!)'}
              </strong>
            </div>

            <div className="bg-stroop-word" style={{ color: stroopQ.inkHex }}>
              {stroopQ.wordText}
            </div>

            <div className="bg-choice-grid-4">
              {STROOP_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  className="bg-stroop-btn"
                  style={{ borderColor: `${c.hex}66` }}
                  onClick={() => submitStroop(c.id)}
                >
                  <span className="bg-key-cap">{c.keyHint}</span>
                  <span className="bg-color-dot" style={{ background: c.hex }} />
                  <span>{c.label}</span>
                </button>
              ))}
            </div>
            <p className="bg-stage-hint">Phím tắt nhanh: 1 / 2 / 3 / 4 hoặc A / S / D / F</p>
          </div>
        )}

        {/* ==================== 4. TASK SWITCH ==================== */}
        {activeDrillId === 'TASK_SWITCH' && (
          <div className="bg-drill-box bg-switch-box">
            <div className="bg-switch-rule-head">
              {taskSwitchQ.isSwitch ? (
                <span className="bg-switch-alert-pill">⚡ CHUYỂN NGỮ CẢNH!</span>
              ) : (
                <span className="bg-switch-stay-pill">Giữ cùng trục</span>
              )}
              <strong>{taskSwitchQ.ruleTitle}</strong>
            </div>

            <div className="bg-switch-zones">
              <div className={`bg-switch-zone is-top ${taskSwitchQ.zone === 'TOP' ? 'is-active' : ''}`}>
                <span className="bg-zone-label">TRỤC SỐ</span>
                {taskSwitchQ.zone === 'TOP' ? (
                  <div className="bg-stimulus-pair">
                    <span className="is-muted-char">{taskSwitchQ.letter}</span>
                    <span className="is-focus-char">{taskSwitchQ.number}</span>
                  </div>
                ) : (
                  <span className="bg-zone-idle">• •</span>
                )}
              </div>

              <div className={`bg-switch-zone is-bottom ${taskSwitchQ.zone === 'BOTTOM' ? 'is-active' : ''}`}>
                <span className="bg-zone-label">TRỤC CHỮ</span>
                {taskSwitchQ.zone === 'BOTTOM' ? (
                  <div className="bg-stimulus-pair">
                    <span className="is-focus-char">{taskSwitchQ.letter}</span>
                    <span className="is-muted-char">{taskSwitchQ.number}</span>
                  </div>
                ) : (
                  <span className="bg-zone-idle">• •</span>
                )}
              </div>
            </div>

            <div className="bg-binary-actions">
              <button
                type="button"
                className="bg-binary-btn"
                onClick={() => submitTaskSwitch('LEFT')}
              >
                <span className="bg-key-cap">← / A</span>
                <strong>{taskSwitchQ.leftLabel}</strong>
              </button>
              <button
                type="button"
                className="bg-binary-btn"
                onClick={() => submitTaskSwitch('RIGHT')}
              >
                <span className="bg-key-cap">→ / L</span>
                <strong>{taskSwitchQ.rightLabel}</strong>
              </button>
            </div>
          </div>
        )}

        {/* ==================== 5. LOGIC MATRIX & DEDUCTION ==================== */}
        {activeDrillId === 'LOGIC_MATRIX' && (
          <div className="bg-drill-box bg-logic-box">
            <span className="bg-drill-tag">🧩 {logicQ.familyLabel}</span>
            <div className="bg-logic-prompt">{logicQ.prompt}</div>

            {logicQ.matrixGrid && (
              <div className="bg-raven-grid">
                {logicQ.matrixGrid.map((row, rIdx) =>
                  row.map((cell, cIdx) => (
                    <div
                      key={`${rIdx}-${cIdx}`}
                      className={`bg-raven-cell ${cell === '?' ? 'is-missing' : ''}`}
                    >
                      {cell}
                    </div>
                  ))
                )}
              </div>
            )}

            <div className="bg-logic-options">
              {logicQ.options.map((opt, idx) => {
                const isSelected = logicReveal?.selectedIdx === idx;
                const isRightAns = logicReveal && idx === logicQ.correctIndex;
                return (
                  <button
                    key={`${logicQ.id}-${idx}`}
                    type="button"
                    disabled={Boolean(logicReveal)}
                    className={`bg-logic-opt-btn ${
                      isRightAns ? 'is-correct' : isSelected && !logicReveal?.isCorrect ? 'is-wrong' : ''
                    }`}
                    onClick={() => submitLogicOption(idx)}
                  >
                    <span className="bg-key-cap">{idx + 1}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>

            {logicReveal && !logicReveal.isCorrect && (
              <div className="bg-logic-explain-box">
                <div className="bg-logic-explain-text">
                  <XCircle size={16} />
                  <div>
                    <strong>Giải thích logic (đồng hồ đã tạm dừng để bạn đọc):</strong>
                    <p>{logicQ.explanation}</p>
                  </div>
                </div>
                <button type="button" className="zen-btn-primary" onClick={advanceLogicQuestion}>
                  Câu tiếp theo (Space / Enter) →
                </button>
              </div>
            )}
          </div>
        )}

        {/* ==================== 6. MEMORY SPAN (CORSI + REVERSE) ==================== */}
        {activeDrillId === 'MEMORY_SPAN' && (
          <div className="bg-drill-box bg-memory-box">
            <span className="bg-drill-tag">
              {memChallenge.mode === 'SPATIAL'
                ? `🎯 Trí Nhớ Không Gian ${memChallenge.gridSize}×${memChallenge.gridSize} (${memChallenge.targets.length} ô)`
                : `🔄 Đảo Ngược Dãy Số (${memChallenge.digits.length} chữ số)`}
            </span>

            {memChallenge.mode === 'SPATIAL' ? (
              <>
                <p className="bg-mem-status">
                  {memStage === 'SHOWING'
                    ? '👀 Tập trung chụp ảnh vị trí các ô phát sáng...'
                    : memStage === 'RECALL'
                    ? `🖱️ Bấm chọn lại đúng ${memChallenge.targets.length} ô vừa sáng (${memPickedCells.length}/${memChallenge.targets.length})`
                    : memLastCorrect
                    ? '✨ Chuẩn xác tuyệt đối!'
                    : '⚠️ Bấm lệch ô — quan sát lại các ô viền xanh!'}
                </p>

                <div
                  className="bg-corsi-grid"
                  style={{
                    gridTemplateColumns: `repeat(${memChallenge.gridSize}, 1fr)`,
                  }}
                >
                  {Array.from({ length: memChallenge.gridSize * memChallenge.gridSize }, (_, idx) => {
                    const isTarget = memChallenge.targets.includes(idx);
                    const isPicked = memPickedCells.includes(idx);
                    const showLit = memStage === 'SHOWING' && isTarget;
                    const showHit = (memStage === 'RECALL' || memStage === 'RESULT') && isPicked && isTarget;
                    const showWrong = memStage === 'RESULT' && isPicked && !isTarget;
                    const showMissed = memStage === 'RESULT' && isTarget && !isPicked;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={memStage !== 'RECALL'}
                        className={`bg-corsi-cell ${showLit ? 'is-lit' : ''} ${showHit ? 'is-hit' : ''} ${
                          showWrong ? 'is-wrong' : ''
                        } ${showMissed ? 'is-missed' : ''}`}
                        onClick={() => handleTapSpatialCell(idx)}
                      />
                    );
                  })}
                </div>
              </>
            ) : (
              <div className="bg-reverse-wrap">
                {memStage === 'SHOWING' ? (
                  <>
                    <p className="bg-mem-status">
                      👀 Ghi nhớ dãy số này — lát nữa nhập <strong>NGƯỢC TỪ PHẢI SANG TRÁI</strong>!
                    </p>
                    <div className="bg-reverse-digits-display">
                      {memChallenge.digits.split('').map((d, i) => (
                        <span key={i} className="bg-digit-tile">
                          {d}
                        </span>
                      ))}
                    </div>
                  </>
                ) : memStage === 'RECALL' ? (
                  <form
                    className="bg-math-typing-form"
                    onSubmit={(e) => {
                      e.preventDefault();
                      submitReverseDigits(memTypedReverse);
                    }}
                  >
                    <p className="bg-mem-status">
                      🔄 Nhập ngược lại <strong>{memChallenge.digits.length} chữ số</strong> (từ cuối về đầu):
                    </p>
                    <input
                      ref={memInputRef}
                      type="text"
                      inputMode="numeric"
                      maxLength={memChallenge.digits.length}
                      className="bg-math-input"
                      placeholder="Nhập dãy ngược..."
                      value={memTypedReverse}
                      onChange={(e) => {
                        const clean = e.target.value.replace(/\D/g, '');
                        setMemTypedReverse(clean);
                        if (clean.length === memChallenge.digits.length) {
                          submitReverseDigits(clean);
                        }
                      }}
                    />
                    <button type="submit" className="zen-btn-primary bg-math-submit-btn">
                      Xác nhận (Enter)
                    </button>
                  </form>
                ) : (
                  <div className="bg-reverse-result">
                    {memLastCorrect ? (
                      <strong className="is-good">✨ Đảo ngược chính xác: {memChallenge.reversedAnswer}!</strong>
                    ) : (
                      <div>
                        <strong className="is-bad">⚠️ Chưa khớp!</strong>
                        <p>
                          Gốc: <strong>{memChallenge.digits}</strong> → Ngược chuẩn:{' '}
                          <strong className="is-good">{memChallenge.reversedAnswer}</strong>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Controls Hint Bar */}
      <div className="bg-arena-footer-hint">
        <Zap size={13} />
        <span>{activeMeta.controlsHint} • Phím P tạm dừng</span>
        {activeDrillId === 'DUAL_N_BACK' ? (
          <button
            type="button"
            className="bg-early-finish-link"
            onClick={() => {
              const s = nBackStatsRef.current;
              const sig = s.hits + s.misses + s.falseAlarms;
              const acc = sig > 0 ? Math.round((s.hits / sig) * 100) : 0;
              finishStage({
                score: scoreRef.current,
                accuracyPct: acc,
                correctCount: s.hits,
                totalCount: sig,
              });
            }}
          >
            Kết thúc sớm &amp; lưu điểm
          </button>
        ) : (
          <button type="button" className="bg-early-finish-link" onClick={() => finishStage()}>
            <Play size={11} /> Chốt sớm
          </button>
        )}
      </div>
    </div>
  );
};
