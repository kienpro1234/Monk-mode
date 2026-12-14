import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Flame,
  Keyboard,
  Lightbulb,
  Play,
  RotateCcw,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Volume2,
  VolumeX,
  XCircle,
  Zap,
} from 'lucide-react';
import type { BrainDrillId, BrainHubData } from '../../types/models';
import {
  BRAIN_DRILLS_META,
  DAILY_CIRCUIT_STAGES,
  STROOP_COLORS,
  generateDualNBackSequence,
  generateLogicPuzzle,
  generateMemorySpanChallenge,
  generateSpeedMathQuestion,
  generateStroopSwitchQuestion,
  generateTaskSwitchTrial,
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
  data: BrainHubData;
  todayStr: string;
  onExit: () => void;
  onToggleSound: () => void;
  onToggleMathInputMode: () => void;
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

export const BrainDrillArena: React.FC<BrainDrillArenaProps> = ({
  mode,
  drillId: initialDrillId,
  data,
  todayStr,
  onExit,
  onToggleSound,
  onToggleMathInputMode,
  onRecordSession,
}) => {
  const isCircuit = mode === 'DAILY_CIRCUIT';
  const [circuitStageIdx, setCircuitStageIdx] = useState(0);
  const [circuitSummaries, setCircuitSummaries] = useState<SummaryData[]>([]);
  const [phase, setPhase] = useState<'READY_COUNTDOWN' | 'PLAYING' | 'STAGE_BREAK' | 'SUMMARY'>('PLAYING');
  const [breakCountdown, setBreakCountdown] = useState(3);

  const activeDrillId: BrainDrillId = isCircuit
    ? DAILY_CIRCUIT_STAGES[circuitStageIdx]?.drillId || 'SPEED_MATH'
    : initialDrillId;
  const activeMeta = BRAIN_DRILLS_META[activeDrillId];
  const activeLevel = data.drillProgress[activeDrillId]?.level || (activeDrillId === 'DUAL_N_BACK' ? 2 : 1);
  const stageDurationSecs = isCircuit
    ? DAILY_CIRCUIT_STAGES[circuitStageIdx]?.durationSecs || 60
    : activeMeta.defaultDurationSecs;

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
  const MEMORY_ROUNDS_TOTAL = 6;
  const [memRound, setMemRound] = useState(0);
  const [memChallenge, setMemChallenge] = useState<MemorySpanChallenge>(() =>
    generateMemorySpanChallenge(activeLevel, 'SPATIAL')
  );
  const [memStage, setMemStage] = useState<'SHOWING' | 'RECALL' | 'RESULT'>('SHOWING');
  const [memPickedCells, setMemPickedCells] = useState<number[]>([]);
  const [memTypedReverse, setMemTypedReverse] = useState('');
  const [memLastCorrect, setMemLastCorrect] = useState<boolean | null>(null);
  const memInputRef = useRef<HTMLInputElement | null>(null);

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
      scoreRef.current = 0;
      correctRef.current = 0;
      totalRef.current = 0;
      maxComboRef.current = 0;
      comboRef.current = 0;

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
        setNBackTrials(generateDualNBackSequence(targetLevel));
        setNBackIdx(0);
        setNBackLit(true);
        setNBackPressedPos(false);
        setNBackPressedAudio(false);
        setNBackPosFeedback('NONE');
        setNBackAudioFeedback('NONE');
      } else if (targetDrill === 'STROOP_SWITCH') {
        setStroopQ(generateStroopSwitchQuestion(targetLevel));
      } else if (targetDrill === 'TASK_SWITCH') {
        setTaskSwitchQ(generateTaskSwitchTrial(targetLevel));
      } else if (targetDrill === 'LOGIC_MATRIX') {
        setLogicQ(generateLogicPuzzle(targetLevel));
      } else if (targetDrill === 'MEMORY_SPAN') {
        setMemRound(0);
        setMemChallenge(generateMemorySpanChallenge(targetLevel, 'SPATIAL'));
        setMemStage('SHOWING');
        setMemPickedCells([]);
        setMemTypedReverse('');
        setMemLastCorrect(null);
      }
    },
    []
  );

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
          isDailyCircuit: isCircuit,
          durationSecs: elapsedSecs,
          score: finalScore,
          accuracyPct: finalAcc,
          avgReactionMs,
          switchCostMs,
          correctCount: finalCorrect,
          totalCount: finalTotal,
          maxCombo: maxComboRef.current,
          markDailyCircuitComplete: isFinalCircuitStage,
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

  // Stage countdown timer (for timed drills: SPEED_MATH, STROOP_SWITCH, TASK_SWITCH, LOGIC_MATRIX)
  const isTimedDrill =
    activeDrillId === 'SPEED_MATH' ||
    activeDrillId === 'STROOP_SWITCH' ||
    activeDrillId === 'TASK_SWITCH' ||
    activeDrillId === 'LOGIC_MATRIX';

  useEffect(() => {
    if (phase !== 'PLAYING' || !isTimedDrill) return;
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
  }, [phase, isTimedDrill, finishStage]);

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
      opts?: { isSwitch?: boolean; mistake?: MistakeNote; basePoints?: number }
    ) => {
      totalRef.current += 1;
      setTotalCount(totalRef.current);

      if (rtMs > 80 && rtMs < 25000) {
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
        triggerFlash('HIT', `+${pts} • ${Math.round(rtMs)}ms`);
      } else {
        comboRef.current = 0;
        setCombo(0);
        if (opts?.mistake) mistakesRef.current.push(opts.mistake);
        playMiss();
        triggerFlash('MISS', 'Sai rồi');
      }
    },
    [playHit, playMiss, triggerFlash]
  );

  /* =========================================================================
     DRILL #1: SPEED MATH HANDLERS
     ========================================================================= */
  const submitMathAnswer = useCallback(
    (chosenValue: number) => {
      if (phase !== 'PLAYING' || activeDrillId !== 'SPEED_MATH') return;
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
    [activeDrillId, activeLevel, mathQ, phase, registerTrialOutcome]
  );

  useEffect(() => {
    if (phase === 'PLAYING' && activeDrillId === 'SPEED_MATH' && data.mathInputMode === 'TYPING') {
      mathInputRef.current?.focus();
    }
  }, [phase, activeDrillId, data.mathInputMode, mathQ.id]);

  /* =========================================================================
     DRILL #2: DUAL N-BACK ENGINE LOOP
     ========================================================================= */
  const currentNBackTrial = nBackTrials[nBackIdx];

  useEffect(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK') return;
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

    // Play distinct musical tone for the letter
    if (data.soundEnabled) {
      soundEngine.playBrainTone(trial.freq, 0.5);
    }

    const unlitTimer = window.setTimeout(() => {
      setNBackLit(false);
    }, 820);

    const evaluateTimer = window.setTimeout(() => {
      if (nBackIdx >= activeLevel) {
        const pressedPos = nBackPressedPosRef.current;
        const pressedAud = nBackPressedAudioRef.current;

        // Evaluate position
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

        // Evaluate audio/letter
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

        // End of sequence?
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
    }, 2400);

    return () => {
      window.clearTimeout(unlitTimer);
      window.clearTimeout(evaluateTimer);
    };
  }, [phase, activeDrillId, nBackIdx, nBackTrials, activeLevel, data.soundEnabled, finishStage]);

  const pressNBackPos = useCallback(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK' || nBackIdx < activeLevel) return;
    if (nBackPressedPosRef.current) return;
    nBackPressedPosRef.current = true;
    setNBackPressedPos(true);
    reactionTimesRef.current.push(Date.now() - itemShownAtRef.current);
  }, [phase, activeDrillId, nBackIdx, activeLevel]);

  const pressNBackAudio = useCallback(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'DUAL_N_BACK' || nBackIdx < activeLevel) return;
    if (nBackPressedAudioRef.current) return;
    nBackPressedAudioRef.current = true;
    setNBackPressedAudio(true);
    reactionTimesRef.current.push(Date.now() - itemShownAtRef.current);
  }, [phase, activeDrillId, nBackIdx, activeLevel]);

  /* =========================================================================
     DRILL #3: STROOP SWITCH HANDLER
     ========================================================================= */
  const submitStroop = useCallback(
    (colorId: StroopColorId) => {
      if (phase !== 'PLAYING' || activeDrillId !== 'STROOP_SWITCH') return;
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = colorId === stroopQ.correctColorId;
      registerTrialOutcome(isCorrect, rt, {
        isSwitch: stroopQ.isSwitch,
        basePoints: 55 + activeLevel * 5,
      });
      setStroopQ(generateStroopSwitchQuestion(activeLevel, stroopQ.rule));
      itemShownAtRef.current = Date.now();
    },
    [activeDrillId, activeLevel, phase, registerTrialOutcome, stroopQ]
  );

  /* =========================================================================
     DRILL #4: TASK SWITCH HANDLER
     ========================================================================= */
  const submitTaskSwitch = useCallback(
    (side: 'LEFT' | 'RIGHT') => {
      if (phase !== 'PLAYING' || activeDrillId !== 'TASK_SWITCH') return;
      const rt = Date.now() - itemShownAtRef.current;
      const isCorrect = side === taskSwitchQ.correctSide;
      registerTrialOutcome(isCorrect, rt, {
        isSwitch: taskSwitchQ.isSwitch,
        basePoints: 55 + activeLevel * 5,
      });
      setTaskSwitchQ(generateTaskSwitchTrial(activeLevel, taskSwitchQ.rule));
      itemShownAtRef.current = Date.now();
    },
    [activeDrillId, activeLevel, phase, registerTrialOutcome, taskSwitchQ]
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
      if (phase !== 'PLAYING' || activeDrillId !== 'LOGIC_MATRIX' || logicReveal) return;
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
    [activeDrillId, activeLevel, advanceLogicQuestion, logicQ, logicReveal, phase, registerTrialOutcome]
  );

  /* =========================================================================
     DRILL #6: MEMORY SPAN ENGINE
     ========================================================================= */
  useEffect(() => {
    if (phase !== 'PLAYING' || activeDrillId !== 'MEMORY_SPAN' || memStage !== 'SHOWING') return;
    const waitMs = memChallenge.mode === 'SPATIAL' ? memChallenge.flashMs : memChallenge.showMs;
    const t = window.setTimeout(() => {
      setMemStage('RECALL');
      itemShownAtRef.current = Date.now();
      if (memChallenge.mode === 'REVERSE_DIGITS') {
        window.setTimeout(() => memInputRef.current?.focus(), 40);
      }
    }, waitMs);
    return () => window.clearTimeout(t);
  }, [phase, activeDrillId, memStage, memChallenge]);

  const advanceMemoryRound = useCallback(
    (wasCorrect: boolean) => {
      const nextRound = memRound + 1;
      if (nextRound >= MEMORY_ROUNDS_TOTAL) {
        window.setTimeout(() => finishStage(), 650);
        return;
      }
      window.setTimeout(() => {
        setMemRound(nextRound);
        const nextMode = nextRound % 2 === 0 ? 'SPATIAL' : 'REVERSE_DIGITS';
        const dynamicLvl = Math.max(1, Math.min(10, activeLevel + (wasCorrect ? 0 : 0)));
        setMemChallenge(generateMemorySpanChallenge(dynamicLvl, nextMode));
        setMemStage('SHOWING');
        setMemPickedCells([]);
        setMemTypedReverse('');
        setMemLastCorrect(null);
      }, 900);
    },
    [activeLevel, finishStage, memRound]
  );

  const handleTapSpatialCell = useCallback(
    (cellIdx: number) => {
      if (
        phase !== 'PLAYING' ||
        activeDrillId !== 'MEMORY_SPAN' ||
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
        advanceMemoryRound(false);
        return;
      }

      if (data.soundEnabled) soundEngine.playBrainHit(nextPicked.length, 0.35);

      if (nextPicked.length >= memChallenge.targets.length) {
        const rt = Date.now() - itemShownAtRef.current;
        setMemStage('RESULT');
        setMemLastCorrect(true);
        registerTrialOutcome(true, rt, { basePoints: 140 + activeLevel * 12 });
        advanceMemoryRound(true);
      }
    },
    [
      activeDrillId,
      activeLevel,
      advanceMemoryRound,
      data.soundEnabled,
      memChallenge,
      memPickedCells,
      memStage,
      phase,
      registerTrialOutcome,
    ]
  );

  const submitReverseDigits = useCallback(
    (val: string) => {
      if (
        phase !== 'PLAYING' ||
        activeDrillId !== 'MEMORY_SPAN' ||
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
      advanceMemoryRound(isCorrect);
    },
    [activeDrillId, activeLevel, advanceMemoryRound, memChallenge, memStage, phase, registerTrialOutcome]
  );

  /* =========================================================================
     GLOBAL KEYBOARD CONTROLS (INSTANT, ZERO-FRICTION)
     ========================================================================= */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onExit();
        return;
      }
      if (phase !== 'PLAYING') return;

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
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeDrillId,
    advanceLogicQuestion,
    data.mathInputMode,
    logicQ.options.length,
    logicReveal,
    mathQ.choices,
    onExit,
    phase,
    pressNBackAudio,
    pressNBackPos,
    submitLogicOption,
    submitMathAnswer,
    submitStroop,
    submitTaskSwitch,
  ]);

  // Replay handler
  const handleReplay = () => {
    if (isCircuit) {
      setCircuitStageIdx(0);
      setCircuitSummaries([]);
      setSummary(null);
      const first = DAILY_CIRCUIT_STAGES[0];
      resetStageState(first.drillId, data.drillProgress[first.drillId]?.level || 1, first.durationSecs);
      setPhase('PLAYING');
    } else {
      setSummary(null);
      const nextLvl = data.drillProgress[activeDrillId]?.level || (activeDrillId === 'DUAL_N_BACK' ? 2 : 1);
      resetStageState(activeDrillId, nextLvl, activeMeta.defaultDurationSecs);
      setPhase('PLAYING');
    }
  };

  const progressPct = useMemo(() => {
    if (activeDrillId === 'DUAL_N_BACK') {
      return Math.min(100, Math.round(((nBackIdx + 1) / Math.max(1, nBackTrials.length)) * 100));
    }
    if (activeDrillId === 'MEMORY_SPAN') {
      return Math.min(100, Math.round(((memRound + 1) / MEMORY_ROUNDS_TOTAL) * 100));
    }
    return Math.max(0, Math.min(100, Math.round((timeLeftSecs / Math.max(1, stageDurationSecs)) * 100)));
  }, [activeDrillId, memRound, nBackIdx, nBackTrials.length, stageDurationSecs, timeLeftSecs]);

  const liveAccPct = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 100;

  /* =========================================================================
     RENDER: STAGE BREAK (DAILY 3-MIN CIRCUIT)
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
              <p>{nextMeta.subtitle}</p>
            </div>
          </div>
          <div className="bg-break-countdown">{breakCountdown}</div>
          <p className="bg-break-hint">Hít sâu 1 nhịp — não đang chuyển trục thần kinh...</p>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER: POST-SESSION SUMMARY
     ========================================================================= */
  if (phase === 'SUMMARY' && summary) {
    const allMistakes = isCircuit
      ? circuitSummaries.flatMap((s) => s.mistakes).slice(0, 6)
      : summary.mistakes.slice(0, 5);
    const totalCircuitScore = isCircuit
      ? circuitSummaries.reduce((sum, s) => sum + s.score, 0)
      : summary.score;
    const avgCircuitAcc = isCircuit && circuitSummaries.length > 0
      ? Math.round(circuitSummaries.reduce((sum, s) => sum + s.accuracyPct, 0) / circuitSummaries.length)
      : summary.accuracyPct;
    const totalCircuitSecs = isCircuit
      ? circuitSummaries.reduce((sum, s) => sum + s.durationSecs, 0)
      : summary.durationSecs;

    return (
      <div className="bg-arena-shell">
        <div className="bg-summary-card">
          <div className="bg-summary-header">
            <span className="bg-summary-kicker">
              {isCircuit ? '🔥 HOÀN THÀNH KHỞI ĐỘNG NÃO 3 PHÚT!' : `${activeMeta.icon} KẾT QUẢ PHIÊN LUYỆN NÃO`}
            </span>
            <h2>
              {isCircuit
                ? 'Não Bộ Đã Được Đánh Thức Sắc Bén!'
                : activeMeta.title}
            </h2>
            {summary.meta.syncedToMonk && (
              <div className="bg-sync-toast">
                <CheckCircle2 size={14} />
                <span>Đã tự động cộng thời gian luyện vào Nhật ký Lên Núi & Đỉnh Núi Luyện Não!</span>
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
              <span>Phản xạ TB</span>
              <strong>{summary.avgReactionMs > 0 ? `${summary.avgReactionMs} ms` : '—'}</strong>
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
                    <span>{cs.correctCount}/{cs.totalCount} đúng ({cs.accuracyPct}%)</span>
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
                <span>Ôn nhanh {allMistakes.length} câu sai để não ghi nhớ thuật toán chuẩn:</span>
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
              <span>{isCircuit ? 'Chạy Lại Mạch 3 Phút' : 'Luyện Tiếp 1 Ván Nữa'}</span>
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
     RENDER: ACTIVE GAMEPLAY ARENA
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
        {lastReactionBadge && (
          <div className={`bg-floating-badge ${feedbackFlash === 'MISS' ? 'is-miss' : 'is-hit'}`}>
            {lastReactionBadge}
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
                    // Lightning auto-submit the instant typed string matches exact answer!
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
                  👀 Bước khởi động {nBackIdx + 1}/{activeLevel} — Chỉ cần ghi nhớ vị trí & chữ cái!
                </span>
              ) : (
                <span>
                  ⚡ So sánh với đúng <strong>{activeLevel} bước trước</strong>! Bấm A (Vị trí) và/hoặc L (Âm/Chữ)
                </span>
              )}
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
                    <strong>Giải thích logic:</strong>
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
                    <p className="bg-mem-status">👀 Ghi nhớ dãy số này — lát nữa nhập <strong>NGƯỢC TỪ PHẢI SANG TRÁI</strong>!</p>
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
        <span>{activeMeta.controlsHint}</span>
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
        ) : activeDrillId === 'MEMORY_SPAN' ? (
          <button type="button" className="bg-early-finish-link" onClick={() => finishStage()}>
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
