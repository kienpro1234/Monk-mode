import {
  DailyStrikeTodoEntity,
  MonkDatabaseSchema,
  SIDE_QUEST_GOAL_ID,
} from '../types/models';

export type UnifiedSourceFilter = 'ALL' | 'CLIMB' | 'SIDE_QUEST';
export type UnifiedStatusFilter =
  | 'TODAY_AND_PENDING'
  | 'PENDING_ONLY'
  | 'DONE_TODAY'
  | 'ALL_HISTORY';

export interface UnifiedSourceBreakdownItem {
  sourceId: string;
  isSideQuest: boolean;
  label: string;
  totalToday: number;
  doneToday: number;
  pendingCount: number;
  completedMinsToday: number;
  plannedMinsToday: number;
}

export interface UnifiedTasksSummary {
  todayTotal: number;
  todayDone: number;
  todayCompletionPct: number;
  todayClimbTotal: number;
  todayClimbDone: number;
  todayClimbPending: number;
  todaySideQuestTotal: number;
  todaySideQuestDone: number;
  todaySideQuestPending: number;
  allPendingCount: number;
  allClimbPendingCount: number;
  allSideQuestPendingCount: number;
  pausedPomoCount: number;
  plannedMinsToday: number;
  completedMinsToday: number;
  climbCompletedMinsToday: number;
  sideQuestCompletedMinsToday: number;
  sourceBreakdown: UnifiedSourceBreakdownItem[];
}

export function hasPausedPomodoro(strike: DailyStrikeTodoEntity): boolean {
  return Boolean(
    strike.status !== 'COMPLETED' &&
      strike.savedPomoSecondsLeft != null &&
      strike.savedPomoTotalSeconds != null &&
      strike.savedPomoSecondsLeft > 0 &&
      strike.savedPomoSecondsLeft < strike.savedPomoTotalSeconds
  );
}

export function computeUnifiedTasksSummary(
  db: MonkDatabaseSchema,
  todayStr: string
): UnifiedTasksSummary {
  const allStrikes = db.dailyStrikes || [];
  const goalsMap = new Map((db.peakGoals || []).map((g) => [g.id, g]));

  let todayTotal = 0;
  let todayDone = 0;
  let todayClimbTotal = 0;
  let todayClimbDone = 0;
  let todayClimbPending = 0;
  let todaySideQuestTotal = 0;
  let todaySideQuestDone = 0;
  let todaySideQuestPending = 0;

  let allPendingCount = 0;
  let allClimbPendingCount = 0;
  let allSideQuestPendingCount = 0;
  let pausedPomoCount = 0;

  let plannedMinsToday = 0;
  let completedMinsToday = 0;
  let climbCompletedMinsToday = 0;
  let sideQuestCompletedMinsToday = 0;

  const breakdownMap = new Map<string, UnifiedSourceBreakdownItem>();
  for (const g of db.peakGoals || []) {
    if (!g.isCompleted) {
      breakdownMap.set(g.id, {
        sourceId: g.id,
        isSideQuest: false,
        label: g.title,
        totalToday: 0,
        doneToday: 0,
        pendingCount: 0,
        completedMinsToday: 0,
        plannedMinsToday: 0,
      });
    }
  }
  breakdownMap.set(SIDE_QUEST_GOAL_ID, {
    sourceId: SIDE_QUEST_GOAL_ID,
    isSideQuest: true,
    label: 'Việc Vặt',
    totalToday: 0,
    doneToday: 0,
    pendingCount: 0,
    completedMinsToday: 0,
    plannedMinsToday: 0,
  });

  for (const s of allStrikes) {
    const isSq = s.goalId === SIDE_QUEST_GOAL_ID;
    const isDone = s.status === 'COMPLETED';
    const isToday = s.date === todayStr;

    if (!breakdownMap.has(s.goalId)) {
      const gTitle = goalsMap.get(s.goalId)?.title || 'Đỉnh Núi';
      breakdownMap.set(s.goalId, {
        sourceId: s.goalId,
        isSideQuest: isSq,
        label: isSq ? 'Việc Vặt' : gTitle,
        totalToday: 0,
        doneToday: 0,
        pendingCount: 0,
        completedMinsToday: 0,
        plannedMinsToday: 0,
      });
    }
    const bucket = breakdownMap.get(s.goalId)!;

    if (!isDone) {
      allPendingCount += 1;
      bucket.pendingCount += 1;
      if (isSq) allSideQuestPendingCount += 1;
      else allClimbPendingCount += 1;
      if (hasPausedPomodoro(s)) pausedPomoCount += 1;
    }

    if (isToday) {
      todayTotal += 1;
      bucket.totalToday += 1;
      const req = Math.max(0, s.requiredPomodoroMins || 0);
      const comp = Math.max(0, s.completedPomodoroMins || 0);
      plannedMinsToday += req;
      completedMinsToday += comp;
      bucket.plannedMinsToday += req;
      bucket.completedMinsToday += comp;

      if (isDone) {
        todayDone += 1;
        bucket.doneToday += 1;
      }

      if (isSq) {
        todaySideQuestTotal += 1;
        sideQuestCompletedMinsToday += comp;
        if (isDone) todaySideQuestDone += 1;
        else todaySideQuestPending += 1;
      } else {
        todayClimbTotal += 1;
        climbCompletedMinsToday += comp;
        if (isDone) todayClimbDone += 1;
        else todayClimbPending += 1;
      }
    }
  }

  const sourceBreakdown = Array.from(breakdownMap.values()).filter(
    (b) => b.totalToday > 0 || b.pendingCount > 0 || !b.isSideQuest
  );

  return {
    todayTotal,
    todayDone,
    todayCompletionPct: todayTotal > 0 ? Math.round((todayDone / todayTotal) * 100) : 0,
    todayClimbTotal,
    todayClimbDone,
    todayClimbPending,
    todaySideQuestTotal,
    todaySideQuestDone,
    todaySideQuestPending,
    allPendingCount,
    allClimbPendingCount,
    allSideQuestPendingCount,
    pausedPomoCount,
    plannedMinsToday,
    completedMinsToday,
    climbCompletedMinsToday,
    sideQuestCompletedMinsToday,
    sourceBreakdown,
  };
}

export function filterAndSortUnifiedTasks(
  db: MonkDatabaseSchema,
  todayStr: string,
  opts: {
    sourceFilter: UnifiedSourceFilter;
    goalIdFilter: string;
    statusFilter: UnifiedStatusFilter;
    searchQuery: string;
  }
): DailyStrikeTodoEntity[] {
  const allStrikes = db.dailyStrikes || [];
  const goalsMap = new Map((db.peakGoals || []).map((g) => [g.id, g]));
  const query = (opts.searchQuery || '').trim().toLowerCase();

  const filtered = allStrikes.filter((s) => {
    const isSq = s.goalId === SIDE_QUEST_GOAL_ID;
    if (opts.sourceFilter === 'CLIMB' && isSq) return false;
    if (opts.sourceFilter === 'SIDE_QUEST' && !isSq) return false;

    if (opts.goalIdFilter && opts.goalIdFilter !== 'ALL') {
      if (s.goalId !== opts.goalIdFilter) return false;
    }

    const isDone = s.status === 'COMPLETED';
    if (opts.statusFilter === 'TODAY_AND_PENDING') {
      if (s.date !== todayStr && isDone) return false;
    } else if (opts.statusFilter === 'PENDING_ONLY') {
      if (isDone) return false;
    } else if (opts.statusFilter === 'DONE_TODAY') {
      if (s.date !== todayStr || !isDone) return false;
    }

    if (query) {
      const parentTitle = isSq
        ? 'việc vặt side quest'
        : goalsMap.get(s.goalId)?.title || '';
      const haystack = `${s.title} ${s.notes || ''} ${parentTitle}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    const aDone = a.status === 'COMPLETED' ? 1 : 0;
    const bDone = b.status === 'COMPLETED' ? 1 : 0;
    if (aDone !== bDone) return aDone - bDone;

    if (aDone === 0) {
      const aPaused = hasPausedPomodoro(a) ? 0 : 1;
      const bPaused = hasPausedPomodoro(b) ? 0 : 1;
      if (aPaused !== bPaused) return aPaused - bPaused;

      const aMit = a.isMitToday && a.date === todayStr ? 0 : 1;
      const bMit = b.isMitToday && b.date === todayStr ? 0 : 1;
      if (aMit !== bMit) return aMit - bMit;

      const aSq = a.goalId === SIDE_QUEST_GOAL_ID ? 1 : 0;
      const bSq = b.goalId === SIDE_QUEST_GOAL_ID ? 1 : 0;
      if (aSq !== bSq) return aSq - bSq;

      const aTime = a.scheduledTime || '';
      const bTime = b.scheduledTime || '';
      if (aTime && bTime && aTime !== bTime) return aTime.localeCompare(bTime);
      if (aTime && !bTime) return -1;
      if (!aTime && bTime) return 1;

      return (b.createdAt || 0) - (a.createdAt || 0);
    }

    return (b.completedAt || b.createdAt || 0) - (a.completedAt || a.createdAt || 0);
  });
}
