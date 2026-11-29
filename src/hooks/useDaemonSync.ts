import { useCallback, useEffect, useRef, useState } from 'react';
import { MonkDatabaseSchema } from '../types/models';
import {
  AutoStartStatusInfo,
  DaemonStatusInfo,
  DaemonTrayEventPayload,
  desktopBridge,
} from '../services/desktopBridge';
import {
  getEffectiveNightStartTime,
  getLawConfig,
  getShiftDateStr,
} from '../services/mountainLaws';
import { soundEngine } from '../utils/soundEngine';

export interface UseDaemonSyncOptions {
  dbLoaded: boolean;
  dbRef: React.MutableRefObject<MonkDatabaseSchema>;
  setDb: React.Dispatch<React.SetStateAction<MonkDatabaseSchema>>;
  showSternMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
  onTrayTogglePomo: () => void;
  onOpenPomoReminder?: () => void;
  onWidgetAction?: (evt: DaemonTrayEventPayload) => void;
}

function isDaemonStatusVisiblyEqual(
  prev: DaemonStatusInfo | null,
  next: DaemonStatusInfo
): boolean {
  if (!prev) return false;
  return (
    prev.ok === next.ok &&
    prev.pid === next.pid &&
    prev.port === next.port &&
    prev.trayRunning === next.trayRunning &&
    prev.pendingViolationsCount === next.pendingViolationsCount &&
    prev.workShiftConfirmed === next.workShiftConfirmed &&
    prev.processGuardActive === next.processGuardActive &&
    (prev.suggestedReturnHome?.detectedAtMs || 0) ===
      (next.suggestedReturnHome?.detectedAtMs || 0) &&
    (prev.recentBlockedProcesses?.length || 0) === (next.recentBlockedProcesses?.length || 0)
  );
}

export function useDaemonSync({
  dbLoaded,
  dbRef,
  setDb,
  showSternMessage,
  onTrayTogglePomo,
  onOpenPomoReminder,
  onWidgetAction,
}: UseDaemonSyncOptions) {
  const [daemonStatus, setDaemonStatus] = useState<DaemonStatusInfo | null>(null);
  const [autoStartStatus, setAutoStartStatus] = useState<AutoStartStatusInfo | null>(null);
  const lastHandledEventIdRef = useRef<number>(0);

  const onTrayTogglePomoRef = useRef(onTrayTogglePomo);
  onTrayTogglePomoRef.current = onTrayTogglePomo;
  const onOpenPomoReminderRef = useRef(onOpenPomoReminder);
  onOpenPomoReminderRef.current = onOpenPomoReminder;
  const onWidgetActionRef = useRef(onWidgetAction);
  onWidgetActionRef.current = onWidgetAction;

  const dispatchDaemonEvent = useCallback((evt?: DaemonTrayEventPayload | null) => {
    if (!evt || !evt.type) return;
    if (evt.id && evt.id === lastHandledEventIdRef.current) return;
    if (evt.id) lastHandledEventIdRef.current = evt.id;

    if (evt.type === 'TOGGLE_POMO') {
      onTrayTogglePomoRef.current();
    } else if (evt.type === 'OPEN_POMO_REMINDER') {
      onOpenPomoReminderRef.current?.();
    } else if (evt.type === 'WIDGET_ACTION') {
      onWidgetActionRef.current?.(evt);
    }
  }, []);

  useEffect(() => {
    desktopBridge.getDaemonStatus().then(setDaemonStatus);
    desktopBridge.getAutoStartStatus().then(setAutoStartStatus);
  }, []);

  // Real-time SSE listener for <15ms responses from Native Windows Floating Pomodoro Widget & System Tray
  useEffect(() => {
    if (!dbLoaded) return;
    return desktopBridge.subscribeDaemonEvents((evt) => {
      dispatchDaemonEvent(evt);
    });
  }, [dbLoaded, dispatchDaemonEvent]);

  useEffect(() => {
    if (!dbLoaded) return;
    const syncDaemon = async () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      const [hbRes, status] = await Promise.all([
        desktopBridge.pingHeartbeat(),
        desktopBridge.getDaemonStatus(),
      ]);
      if (status.ok) {
        setDaemonStatus((prev) => (isDaemonStatusVisiblyEqual(prev, status) ? prev : status));
      }

      const prevCfg = getLawConfig(dbRef.current);
      const prevShiftDate = getShiftDateStr(
        Date.now(),
        prevCfg.workShiftMode,
        getEffectiveNightStartTime(prevCfg)
      );
      const prevWorkRecord = dbRef.current.dailyWorkShiftLogs?.[prevShiftDate];

      if (hbRes.evaluated || (!prevWorkRecord && status.workShiftConfirmed)) {
        const latest = await desktopBridge.fetchServerDatabase();
        if (latest && latest.session) {
          const latestCfg = getLawConfig(latest);
          const curShiftDate = getShiftDateStr(
            Date.now(),
            latestCfg.workShiftMode,
            getEffectiveNightStartTime(latestCfg)
          );
          const newlyConfirmed = Boolean(
            !prevWorkRecord && latest.dailyWorkShiftLogs?.[curShiftDate]
          );
          if (hbRes.evaluated || newlyConfirmed) {
            setDb(latest);
          }
          if (newlyConfirmed) {
            soundEngine.playWoodblockStampSound();
            showSternMessage(
              '🏠 ĐÃ ĐỒNG BỘ CHẤM CÔNG TỪ KHAY HỆ THỐNG',
              'Giờ đi làm hôm nay vừa được chốt từ khay hệ thống Windows & cập nhật Quỹ Thời Gian 24h.',
              'seal'
            );
          }
          if (latest.session.pendingOfflineReport?.missedDeadlineWhileOffline) {
            soundEngine.playViolationGong();
          }
        }
      }

      if (hbRes.pendingTrayAction) {
        dispatchDaemonEvent(hbRes.pendingTrayAction);
      }
    };

    const interval = window.setInterval(syncDaemon, 20000);
    const onFocus = () => {
      void syncDaemon();
    };
    const onVisChange = () => {
      if (!document.hidden) void syncDaemon();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVisChange);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVisChange);
    };
  }, [dbLoaded, dbRef, setDb, showSternMessage, dispatchDaemonEvent]);

  const handleDismissReturnHomeSuggestion = useCallback((shiftDateStr: string) => {
    setDaemonStatus((prev) => (prev ? { ...prev, suggestedReturnHome: null } : prev));
    void desktopBridge.dismissReturnHomeSuggestion(shiftDateStr);
  }, []);

  return {
    daemonStatus,
    setDaemonStatus,
    autoStartStatus,
    setAutoStartStatus,
    handleDismissReturnHomeSuggestion,
  };
}
