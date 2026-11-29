import { useCallback, useEffect, useRef, useState } from 'react';
import { MonkDatabaseSchema } from '../types/models';
import { createInitialDatabase } from '../services/defaultData';
import { desktopBridge } from '../services/desktopBridge';
import {
  LawEvaluationResult,
  evaluatePendingDays,
  getEffectiveNightStartTime,
  getLawConfig,
  getShiftDateStr,
} from '../services/mountainLaws';
import { soundEngine } from '../utils/soundEngine';

export interface UseMonkStoreOptions {
  showSternMessage: (title: string, message: string, type?: 'danger' | 'info' | 'seal') => void;
  setGlobalMottoDraft: (motto: string) => void;
}

export function useMonkStore({ showSternMessage, setGlobalMottoDraft }: UseMonkStoreOptions) {
  const [db, setDb] = useState<MonkDatabaseSchema>(() => createInitialDatabase());
  const dbRef = useRef(db);
  dbRef.current = db;
  const [dbLoaded, setDbLoaded] = useState(false);
  const [lawVerdict, setLawVerdict] = useState<LawEvaluationResult | null>(null);

  const announceLawVerdict = useCallback(
    (res: LawEvaluationResult) => {
      if (res.newViolations.length > 0) {
        soundEngine.playViolationGong();
        setLawVerdict(res);
      } else if (res.cleanDays.length > 0) {
        showSternMessage(
          '✅ HỆ THỐNG LUẬT NÚI ĐÃ XÉT DUYỆT — KHÔNG CÓ VI PHẠM',
          `Đã xét ${res.cleanDays.length} ngày vừa qua: bạn giữ vững toàn bộ Luật Núi. Chuỗi ngày kỷ luật hiện tại: ${res.db.session.currentStreak} ngày.`,
          'seal'
        );
      }
    },
    [showSternMessage]
  );

  useEffect(() => {
    desktopBridge.loadDatabase().then((loaded) => {
      if (loaded && loaded.session) {
        const cfg = getLawConfig(loaded);
        const shiftDate = getShiftDateStr(
          Date.now(),
          cfg.workShiftMode,
          getEffectiveNightStartTime(cfg)
        );
        const res = evaluatePendingDays(loaded, shiftDate, Date.now());
        setDb(res.db);
        if (res.changed) desktopBridge.saveDatabase(res.db);
        setGlobalMottoDraft(loaded.session.mottoText);
        announceLawVerdict(res);
      }
      setDbLoaded(true);
    });
  }, [announceLawVerdict, setGlobalMottoDraft]);

  const persistDb = useCallback((updater: (prev: MonkDatabaseSchema) => MonkDatabaseSchema) => {
    setDb((prev) => {
      const updated = updater(prev);
      desktopBridge.saveDatabase(updated);
      return updated;
    });
  }, []);

  return {
    db,
    setDb,
    dbRef,
    dbLoaded,
    lawVerdict,
    setLawVerdict,
    persistDb,
    announceLawVerdict,
  };
}
