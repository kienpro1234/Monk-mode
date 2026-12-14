import {
  MonkDatabaseSchema,
  TranslateLangCode,
  TranslateResultPayload,
  TranslateSourceLang,
} from '../types/models';
import { createDefaultOptimizationNotes, createInitialDatabase } from './defaultData';
import { normalizeToolsHubData } from './currencyEngine';
import { normalizeNotesHubData } from './notesEngine';
import { normalizeFitnessHubData } from './fitnessEngine';
import { normalizeBrainHubData } from './brainGymEngine';
import { normalizeCaptureHubData } from './sparkCaptureEngine';
import { normalizeTranslateHubData, parseGoogleGtxResponse } from './translateEngine';

export interface RunningOSApp {
  Id: number;
  ProcessName: string;
  MainWindowTitle: string;
}

export interface ScreenSourceItem {
  id: string;
  name: string;
  dataUrl: string;
}

export interface SuggestedReturnHomeInfo {
  shiftDateStr: string;
  shiftMode: 'DAY' | 'NIGHT';
  workStartTime: string;
  detectedHHMM: string;
  detectedAtMs: number;
  estimatedWorkMins: number;
}

export interface DaemonStatusInfo {
  ok: boolean;
  pid?: number;
  port?: number;
  startedAt?: number;
  uptimeSec?: number;
  trayRunning?: boolean;
  lastHeartbeatAt?: number;
  lastEvaluationAt?: number;
  pendingCutoffMs?: number;
  pendingMinutesLeft?: number;
  pendingViolationsCount?: number;
  dbUpdatedAt?: number;
  workShiftConfirmed?: boolean;
  suggestedReturnHome?: SuggestedReturnHomeInfo | null;
  pendingTrayAction?: { id: number; type: 'TOGGLE_POMO' } | null;
  recentBlockedProcesses?: Array<{ processName: string; title: string; timestamp: number }>;
  processGuardActive?: boolean;
}

export type DesktopWidgetCorner = 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';

export interface DesktopPomoWidgetStatePayload {
  visible: boolean;
  updatedAtMs?: number;
  mode?: 'POMODORO' | 'FLOWTIME';
  running?: boolean;
  isOvertime?: boolean;
  isBreak?: boolean;
  isSideQuest?: boolean;
  strikeTitle?: string;
  pomoSecondsLeft?: number;
  pomoTotalSeconds?: number;
  overtimeSeconds?: number;
  flowElapsedSeconds?: number;
  pomoSelectedMins?: number;
  allowFlowOvertime?: boolean;
  corner?: DesktopWidgetCorner;
}

export interface DaemonTrayEventPayload {
  id: number;
  type: 'TOGGLE_POMO' | 'OPEN_POMO_REMINDER' | 'WIDGET_ACTION';
  action?:
    | 'TOGGLE_RUN'
    | 'EXTEND_5'
    | 'EXTEND_10'
    | 'FINISH_SESSION'
    | 'FOCUS_APP'
    | 'SET_CORNER'
    | 'CLOSE_WIDGET'
    | 'TOGGLE_WIDGET';
  corner?: DesktopWidgetCorner;
}

export interface AutoStartStatusInfo {
  ok: boolean;
  enabled: boolean;
  command?: string;
  scriptPath?: string;
  reason?: string;
}

export interface AppBuildInfo {
  ok: boolean;
  version: string;
  buildId: string;
  bundleMtimeMs: number;
  cssMtimeMs: number;
  serverNeedsRestart?: boolean;
}

interface ElectronMonkAPI {
  isElectron: boolean;
  loadDB: () => Promise<MonkDatabaseSchema | null>;
  saveDB: (data: MonkDatabaseSchema) => Promise<{ ok: boolean; path?: string }>;
  setMonkLock: (payload: {
    isMonkModeOn: boolean;
    whitelistedApps: string[];
    processGuardEnabled: boolean;
  }) => Promise<{ ok: boolean }>;
  setAlarmHijack: (active: boolean) => Promise<{ ok: boolean }>;
  setWallpaperDataUrl: (dataUrl: string) => Promise<{ ok: boolean; path?: string }>;
  restoreWallpaper: () => Promise<{ ok: boolean; restoredPath?: string; reason?: string }>;
  listRunningApps: () => Promise<RunningOSApp[]>;
  getScreenSources: () => Promise<ScreenSourceItem[]>;
  notify: (payload: { title: string; body: string }) => Promise<{ ok: boolean }>;
  exportScrollPdf: (payload: {
    htmlContent: string;
    defaultFileName: string;
  }) => Promise<{ ok: boolean; filePath?: string; canceled?: boolean }>;
  setContentProtection?: (enabled: boolean) => Promise<{ ok: boolean; enabled?: boolean; error?: string }>;
  captureSafeScreenshot?: (options?: {
    saveToDisk?: boolean;
    revealInFolder?: boolean;
  }) => Promise<{
    ok: boolean;
    copiedToClipboard?: boolean;
    filePath?: string | null;
    protectedDuringCapture?: boolean;
    error?: string;
  }>;
  hardReload?: () => Promise<{ ok: boolean; error?: string }>;
  forceQuitDev: () => Promise<void>;
  onWindowFocusChanged: (cb: (data: { isFocused: boolean; timestamp: number }) => void) => () => void;
  onCloseBlocked: (cb: (data: { message: string }) => void) => () => void;
  onProcessBlocked: (cb: (data: { processName: string; title: string; timestamp: number }) => void) => () => void;
  onDevEmergencyUnlock: (cb: (data: { timestamp: number }) => void) => () => void;
}

declare global {
  interface Window {
    monkDesktopAPI?: ElectronMonkAPI;
  }
}

const LOCAL_STORAGE_KEY = 'LEN_NUI_DESKTOP_DB_V31_CLEAN_START';
const LEGACY_KEYS = ['LEN_NUI_DESKTOP_DB_V20_UNIFIED', 'LEN_NUI_DESKTOP_DB_V30_MULTI_MOUNTAIN'];
const DAEMON_ORIGIN = 'http://127.0.0.1:5173';

function apiUrl(endpoint: string): string {
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
    return `${DAEMON_ORIGIN}${endpoint}`;
  }
  return endpoint;
}

/**
 * Chuẩn hóa URI ảnh Proof-of-Work thành URL hiển thị hợp lệ:
 * - Giữ nguyên URL data:, http(s):, blob:, file: (tương thích ngược với DB cũ).
 * - Tên file thuần (vd: "pow-1763...-a1b2.jpg") hoặc "/api/proofs/..." -> "/api/proofs/<filename>"
 *   (tự động thêm http://127.0.0.1:5173 khi chạy qua file:// hoặc khi in PDF Popup / forceAbsoluteOrigin=true).
 */
export function resolveProofImageUrl(
  uri?: string | null,
  forceAbsoluteOrigin: boolean = false
): string {
  if (!uri) return '';
  const trimmed = String(uri).trim();
  if (!trimmed) return '';
  if (/^(data:|https?:|blob:|file:)/i.test(trimmed)) {
    return trimmed;
  }
  const cleanName = trimmed
    .replace(/^\/?api\/proofs\//i, '')
    .replace(/^\/+/, '');
  if (!cleanName) return '';
  const endpoint = `/api/proofs/${encodeURIComponent(cleanName)}`;
  if (
    forceAbsoluteOrigin ||
    (typeof window !== 'undefined' && window.location.protocol === 'file:')
  ) {
    return `${DAEMON_ORIGIN}${endpoint}`;
  }
  return endpoint;
}

/**
 * Chuẩn hóa URI ảnh bìa sách hoặc tệp sách (PDF/TXT/MD/HTML/EPUB) thành URL hiển thị hợp lệ:
 * - Giữ nguyên data:, http(s):, blob:, file:.
 * - Tên file thuần (vd: "bookfile-1763...-a1b2.pdf") hoặc "/api/books/files/..." -> "/api/books/files/<filename>"
 */
export function resolveBookAssetUrl(
  uri?: string | null,
  forceAbsoluteOrigin: boolean = false
): string {
  if (!uri) return '';
  const trimmed = String(uri).trim();
  if (!trimmed) return '';
  if (/^(data:|https?:|blob:|file:)/i.test(trimmed)) {
    return trimmed;
  }
  const cleanName = trimmed
    .replace(/^\/?api\/books\/files\//i, '')
    .replace(/^\/+/, '');
  if (!cleanName) return '';
  const endpoint = `/api/books/files/${encodeURIComponent(cleanName)}`;
  if (
    forceAbsoluteOrigin ||
    (typeof window !== 'undefined' && window.location.protocol === 'file:')
  ) {
    return `${DAEMON_ORIGIN}${endpoint}`;
  }
  return endpoint;
}

function safeSetLocalStorage(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Bỏ qua QuotaExceededError khi có nhiều ảnh Proof-of-Work (dữ liệu gốc vẫn được lưu an toàn qua /api/db trên ổ cứng)
  }
}

function isLegacyTestDatabase(raw: MonkDatabaseSchema | null): boolean {
  if (!raw || !raw.session) return true;
  if (
    raw.session.id === 'session-current-01' ||
    raw.session.id === 'session-current-v3'
  ) {
    return true;
  }
  return false;
}

function migrateSleepSlotsInPlan(plan: MonkDatabaseSchema['climbingSchedulePlan']) {
  if (!plan || !Array.isArray(plan.days)) return plan ?? null;
  return {
    ...plan,
    days: plan.days.map((d) => ({
      ...d,
      slots: Array.isArray(d.slots)
        ? d.slots.map((sl) =>
            sl.kind === 'REST_ROUTINE' && /ngủ|sleep/i.test(sl.title || '')
              ? { ...sl, kind: 'SLEEP' as const }
              : sl
          )
        : [],
    })),
  };
}

function healCompletedStrikesOnLoad(
  rawStrikes: MonkDatabaseSchema['dailyStrikes'],
  rawLogs: MonkDatabaseSchema['focusSessionLogs']
): MonkDatabaseSchema['dailyStrikes'] {
  if (!Array.isArray(rawStrikes)) return [];
  const logs = Array.isArray(rawLogs) ? rawLogs : [];
  const loggedMinsByStrike = new Map<string, number>();
  const latestEndByStrike = new Map<string, number>();
  for (const l of logs) {
    if (!l?.strikeId) continue;
    loggedMinsByStrike.set(
      l.strikeId,
      (loggedMinsByStrike.get(l.strikeId) || 0) + Math.max(0, l.durationMins || 0)
    );
    const endTs = l.endedAt || l.startedAt || 0;
    if (endTs > (latestEndByStrike.get(l.strikeId) || 0)) {
      latestEndByStrike.set(l.strikeId, endTs);
    }
  }

  return rawStrikes.map((s) => {
    if (!s || s.status === 'COMPLETED' || s.completedAt) return s;
    const hasPhoto =
      Boolean(s.proofPhotoUri) ||
      Boolean(s.proofPhotosList && s.proofPhotosList.length > 0);
    if (s.requiresPhoto && !hasPhoto) return s;

    const effectiveDoneMins = Math.max(
      s.completedPomodoroMins || 0,
      loggedMinsByStrike.get(s.id) || 0
    );
    const targetMins = Math.max(1, s.requiredPomodoroMins || 15);
    if (effectiveDoneMins >= targetMins) {
      return {
        ...s,
        status: 'COMPLETED',
        completedPomodoroMins: effectiveDoneMins,
        completedAt: latestEndByStrike.get(s.id) || s.createdAt || Date.now(),
        savedPomoSecondsLeft: null,
        savedPomoTotalSeconds: null,
        savedPomoSelectedMins: null,
      };
    }
    return s;
  });
}

function upgradeOrNormalizeDb(raw: MonkDatabaseSchema | null): MonkDatabaseSchema | null {
  if (!raw || !raw.session) return null;
  if (isLegacyTestDatabase(raw)) {
    return null; // Force clean initialization without test data
  }
  const normalizedLogs = Array.isArray(raw.focusSessionLogs) ? raw.focusSessionLogs : [];
  return {
    ...raw,
    session: {
      ...raw.session,
      isMonkModeOn: false,
      survivalDays: Array.isArray(raw.session.survivalDays) ? raw.session.survivalDays : [],
    },
    ritualGroups: Array.isArray(raw.ritualGroups) ? raw.ritualGroups : [],
    peakGoals: Array.isArray(raw.peakGoals) ? raw.peakGoals : [],
    dailyStrikes: healCompletedStrikesOnLoad(raw.dailyStrikes, normalizedLogs),
    reflectionJournals: Array.isArray(raw.reflectionJournals) ? raw.reflectionJournals : [],
    sacredScrolls: Array.isArray(raw.sacredScrolls) ? raw.sacredScrolls : [],
    violations: Array.isArray(raw.violations) ? raw.violations : [],
    optimizationNotes: Array.isArray(raw.optimizationNotes)
      ? raw.optimizationNotes
      : createDefaultOptimizationNotes(),
    climbingSchedulePlan: migrateSleepSlotsInPlan(raw.climbingSchedulePlan ?? null),
    focusSessionLogs: normalizedLogs,
    savedScheduleProfiles: Array.isArray(raw.savedScheduleProfiles)
      ? raw.savedScheduleProfiles.map((p) => ({
          ...p,
          plan: migrateSleepSlotsInPlan(p.plan)!,
        }))
      : [],
    dailyWorkShiftLogs:
      raw.dailyWorkShiftLogs && typeof raw.dailyWorkShiftLogs === 'object'
        ? raw.dailyWorkShiftLogs
        : {},
    dailySleepLogs:
      raw.dailySleepLogs && typeof raw.dailySleepLogs === 'object'
        ? raw.dailySleepLogs
        : {},
    dailyBriefings:
      raw.dailyBriefings && typeof raw.dailyBriefings === 'object'
        ? raw.dailyBriefings
        : {},
    books: Array.isArray(raw.books) ? raw.books : [],
    bookReadingLogs: Array.isArray(raw.bookReadingLogs) ? raw.bookReadingLogs : [],
    readingDailyGoalPages:
      typeof raw.readingDailyGoalPages === 'number' && raw.readingDailyGoalPages > 0
        ? raw.readingDailyGoalPages
        : 15,
    readingDailyGoalMins:
      typeof raw.readingDailyGoalMins === 'number' && raw.readingDailyGoalMins > 0
        ? raw.readingDailyGoalMins
        : 20,
    huayuHub:
      raw.huayuHub && typeof raw.huayuHub === 'object'
        ? {
            favorites: Array.isArray(raw.huayuHub.favorites) ? raw.huayuHub.favorites : [],
            customResources: Array.isArray(raw.huayuHub.customResources)
              ? raw.huayuHub.customResources
              : [],
            themeMode: raw.huayuHub.themeMode === 'light' ? 'light' : 'dark',
          }
        : {
            favorites: [],
            customResources: [],
            themeMode: 'dark',
          },
    toolsHub: normalizeToolsHubData(raw.toolsHub),
    financeHub: raw.financeHub,
    notesHub: normalizeNotesHubData(raw.notesHub),
    passwordVault:
      raw.passwordVault &&
      typeof raw.passwordVault === 'object' &&
      raw.passwordVault.cipher === 'AES-256-GCM'
        ? raw.passwordVault
        : null,
    fitnessHub: normalizeFitnessHubData(raw.fitnessHub),
    brainHub: normalizeBrainHubData(raw.brainHub),
    captureHub: normalizeCaptureHubData(raw.captureHub),
    translateHub: normalizeTranslateHubData(raw.translateHub),
  };
}

let pendingSaveTimer: number | null = null;
let pendingSavePayload: MonkDatabaseSchema | null = null;
let pendingSaveAllowEmpty = false;

function scheduleIdleLocalStorageWrite(key: string, serialized: string): void {
  const win = typeof window !== 'undefined' ? (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number }) : null;
  if (win && typeof win.requestIdleCallback === 'function') {
    win.requestIdleCallback(() => safeSetLocalStorage(key, serialized), { timeout: 1500 });
  } else {
    setTimeout(() => safeSetLocalStorage(key, serialized), 0);
  }
}

function shouldUseElectronFileIpcDb(): boolean {
  return Boolean(
    window.monkDesktopAPI &&
      typeof window !== 'undefined' &&
      window.location.protocol === 'file:'
  );
}

async function commitSaveToHost(
  stampedDb: MonkDatabaseSchema,
  allowEmptyOverwrite: boolean
): Promise<void> {
  // Single JSON.stringify pass instead of serializing twice on the main thread
  const serializedDb = JSON.stringify(stampedDb);
  scheduleIdleLocalStorageWrite(LOCAL_STORAGE_KEY, serializedDb);
  if (shouldUseElectronFileIpcDb()) {
    await window.monkDesktopAPI!.saveDB(stampedDb);
    return;
  }
  try {
    await fetch(apiUrl('/api/db'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: `{"data":${serializedDb},"allowEmptyOverwrite":${allowEmptyOverwrite ? 'true' : 'false'}}`,
    });
  } catch {
    // Saved in localStorage already
  }
}

export function flushPendingDatabaseSave(useBeacon: boolean = false): void {
  if (pendingSaveTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(pendingSaveTimer);
    pendingSaveTimer = null;
  }
  const payload = pendingSavePayload;
  const allowEmpty = pendingSaveAllowEmpty;
  if (!payload) return;
  pendingSavePayload = null;
  pendingSaveAllowEmpty = false;

  const serializedDb = JSON.stringify(payload);
  safeSetLocalStorage(LOCAL_STORAGE_KEY, serializedDb);
  if (shouldUseElectronFileIpcDb()) {
    void window.monkDesktopAPI!.saveDB(payload);
    return;
  }
  if (useBeacon && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    const blob = new Blob(
      [`{"data":${serializedDb},"allowEmptyOverwrite":${allowEmpty ? 'true' : 'false'}}`],
      { type: 'application/json' }
    );
    navigator.sendBeacon(apiUrl('/api/db'), blob);
    return;
  }
  void commitSaveToHost(payload, allowEmpty);
}

if (typeof window !== 'undefined') {
  const flushOnExit = () => flushPendingDatabaseSave(true);
  window.addEventListener('beforeunload', flushOnExit);
  window.addEventListener('pagehide', flushOnExit);
}

export const desktopBridge = {
  isElectron(): boolean {
    return Boolean(window.monkDesktopAPI?.isElectron);
  },

  async resetDatabase(includeDefaultRitualFrames: boolean = true): Promise<MonkDatabaseSchema> {
    for (const k of LEGACY_KEYS) {
      localStorage.removeItem(k);
    }
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    const cleanDb = createInitialDatabase(includeDefaultRitualFrames);
    await this.saveDatabase(cleanDb, true);
    return cleanDb;
  },

  async loadDatabase(): Promise<MonkDatabaseSchema> {
    for (const k of LEGACY_KEYS) {
      localStorage.removeItem(k);
    }

    if (shouldUseElectronFileIpcDb()) {
      const loaded = await window.monkDesktopAPI!.loadDB();
      const db = upgradeOrNormalizeDb(loaded);
      if (db && db.session) {
        safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(db));
        return db;
      }
    } else {
      try {
        const res = await fetch(apiUrl('/api/db'));
        if (res.ok) {
          const json = await res.json();
          const upgraded = upgradeOrNormalizeDb(json?.data || null);
          if (upgraded && upgraded.session) {
            safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(upgraded));
            return upgraded;
          }
        }
      } catch {
        // Fallback to localStorage
      }
    }

    const cached = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (cached) {
      try {
        const parsed = upgradeOrNormalizeDb(JSON.parse(cached));
        if (parsed && parsed.session) {
          await this.saveDatabase(parsed);
          return parsed;
        }
      } catch {
        // Ignore
      }
    }

    const initial = createInitialDatabase(true);
    await this.saveDatabase(initial);
    return initial;
  },

  async fetchServerDatabase(): Promise<MonkDatabaseSchema | null> {
    if (window.monkDesktopAPI) {
      const loaded = await window.monkDesktopAPI.loadDB();
      const db = upgradeOrNormalizeDb(loaded);
      if (db && db.session) {
        safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(db));
        return db;
      }
      return null;
    }
    try {
      const res = await fetch(apiUrl('/api/db'));
      if (res.ok) {
        const json = await res.json();
        const upgraded = upgradeOrNormalizeDb(json?.data || null);
        if (upgraded && upgraded.session) {
          safeSetLocalStorage(LOCAL_STORAGE_KEY, JSON.stringify(upgraded));
          return upgraded;
        }
      }
    } catch {
      // Ignore
    }
    return null;
  },

  async saveDatabase(db: MonkDatabaseSchema, allowEmptyOverwrite: boolean = false): Promise<void> {
    const now = Date.now();
    const stampedDb: MonkDatabaseSchema = {
      ...db,
      session: {
        ...db.session,
        lastActiveAt: now,
        maxObservedAt: Math.max(now, db.session.maxObservedAt || 0, db.session.lastActiveAt || 0),
      },
    };
    if (allowEmptyOverwrite || typeof window === 'undefined') {
      if (pendingSaveTimer !== null && typeof window !== 'undefined') {
        window.clearTimeout(pendingSaveTimer);
        pendingSaveTimer = null;
      }
      pendingSavePayload = null;
      pendingSaveAllowEmpty = false;
      await commitSaveToHost(stampedDb, allowEmptyOverwrite);
      return;
    }

    pendingSavePayload = stampedDb;
    pendingSaveAllowEmpty = pendingSaveAllowEmpty || allowEmptyOverwrite;
    if (pendingSaveTimer !== null) {
      window.clearTimeout(pendingSaveTimer);
    }
    pendingSaveTimer = window.setTimeout(() => {
      pendingSaveTimer = null;
      const toSave = pendingSavePayload;
      const allowEmpty = pendingSaveAllowEmpty;
      pendingSavePayload = null;
      pendingSaveAllowEmpty = false;
      if (toSave) {
        void commitSaveToHost(toSave, allowEmpty);
      }
    }, 500);
  },

  flushPendingSave(): void {
    flushPendingDatabaseSave(false);
  },

  async syncMonkLockState(params: {
    isMonkModeOn: boolean;
    whitelistedApps: string[];
    processGuardEnabled: boolean;
  }) {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.setMonkLock(params);
    }
    try {
      await fetch(apiUrl('/api/os/monk-lock'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
    } catch {
      // Ignore
    }
    return { ok: true };
  },

  async setAlarmHijack(active: boolean) {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.setAlarmHijack(active);
    }
    try {
      await fetch(apiUrl('/api/os/alarm-hijack'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ active }),
      });
    } catch {
      // Ignore
    }
    if (active && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else if (!active && document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    return { ok: true };
  },

  async setWindowsWallpaper(dataUrl: string): Promise<{ ok: boolean; path?: string }> {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.setWallpaperDataUrl(dataUrl);
    }
    try {
      const res = await fetch(apiUrl('/api/os/set-wallpaper'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ dataUrl }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async restoreWindowsWallpaper(): Promise<{ ok: boolean; restoredPath?: string; reason?: string }> {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.restoreWallpaper();
    }
    try {
      const res = await fetch(apiUrl('/api/os/restore-wallpaper'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async listRunningApps(): Promise<RunningOSApp[]> {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.listRunningApps();
    }
    try {
      const res = await fetch(apiUrl('/api/os/running-apps'));
      if (res.ok) {
        const data = await res.json();
        return data.apps || [];
      }
    } catch {
      // Ignore
    }
    return [];
  },

  async getScreenCaptureSources(): Promise<ScreenSourceItem[]> {
    if (window.monkDesktopAPI) {
      const sources = await window.monkDesktopAPI.getScreenSources();
      if (sources && sources.length > 0) return sources;
    }
    try {
      const res = await fetch(apiUrl('/api/os/capture-screen'));
      if (res.ok) {
        const data = await res.json();
        if (data.sources && data.sources.length > 0) return data.sources;
      }
    } catch {
      // Ignore
    }
    return [];
  },

  async sendNotification(title: string, body: string) {
    if (window.monkDesktopAPI) {
      await window.monkDesktopAPI.notify({ title, body });
      return;
    }
    try {
      await fetch(apiUrl('/api/os/notify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, body }),
      });
    } catch {
      // Ignore
    }
    if ('Notification' in window) {
      if (Notification.permission === 'granted') {
        new Notification(title, { body });
      } else if (Notification.permission !== 'denied') {
        Notification.requestPermission().then((p) => {
          if (p === 'granted') new Notification(title, { body });
        });
      }
    }
  },

  async getDaemonStatus(): Promise<DaemonStatusInfo> {
    try {
      const res = await fetch(apiUrl('/api/daemon/status'));
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async pingHeartbeat(): Promise<{
    ok: boolean;
    evaluated?: boolean;
    lastActiveAt?: number;
    dbUpdatedAt?: number;
    suggestedReturnHome?: SuggestedReturnHomeInfo | null;
    pendingTrayAction?: DaemonTrayEventPayload | null;
  }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/heartbeat'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async syncDesktopPomoWidget(
    payload: DesktopPomoWidgetStatePayload
  ): Promise<{ ok: boolean; visible?: boolean; nativeTrayActive?: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/pomo-widget-state'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore when offline or older daemon
    }
    return { ok: false, nativeTrayActive: false };
  },

  subscribeDaemonEvents(onEvent: (evt: DaemonTrayEventPayload) => void): () => void {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      return () => {};
    }
    let es: EventSource | null = null;
    try {
      es = new EventSource(apiUrl('/api/daemon/events'));
      es.onmessage = (ev) => {
        try {
          const parsed = JSON.parse(ev.data);
          if (parsed && parsed.type) {
            onEvent(parsed as DaemonTrayEventPayload);
          }
        } catch {
          // ignore keepalive / non-json
        }
      };
    } catch {
      return () => {};
    }
    return () => {
      try {
        es?.close();
      } catch {
        // ignore
      }
    };
  },

  async confirmWorkReturnFromDaemon(): Promise<{
    ok: boolean;
    alreadyConfirmed?: boolean;
    openApp?: boolean;
    reason?: string;
    record?: any;
  }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/confirm-work-return'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async dismissReturnHomeSuggestion(shiftDateStr: string): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/dismiss-return-suggestion'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ shiftDateStr }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async sendPomoReminderAction(payload: {
    action: 'OPEN_POMO' | 'SNOOZE' | 'DISMISS';
    mins?: number;
    untilEndOfShift?: boolean;
  }): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/pomo-reminder-action'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async triggerTestPomoReminderPopup(
    idleMins: number = 20,
    playSound: boolean = true
  ): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/pomo-reminder-test'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idleMins, playSound }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async syncPomodoroStateToDaemon(state: {
    active: boolean;
    running: boolean;
    mode: 'POMODORO' | 'FLOWTIME';
    displayClock: string;
    strikeTitle: string;
  }): Promise<void> {
    try {
      await fetch(apiUrl('/api/daemon/pomodoro-state'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state),
      });
    } catch {
      // Ignore when offline
    }
  },

  async getAutoStartStatus(): Promise<AutoStartStatusInfo> {
    try {
      const res = await fetch(apiUrl('/api/os/autostart'));
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false, enabled: false };
  },

  async setAutoStart(enabled: boolean): Promise<AutoStartStatusInfo> {
    try {
      const res = await fetch(apiUrl('/api/os/autostart'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false, enabled: false };
  },

  async openAppWindow(): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/open-window'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async quitDaemon(): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/daemon/quit'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async uploadProofImage(dataUrl: string, prefix: string = 'pow'): Promise<string> {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      return dataUrl;
    }
    const urlsToTry = [apiUrl('/api/proofs/upload')];
    const fallbackUrl = `${DAEMON_ORIGIN}/api/proofs/upload`;
    if (!urlsToTry.includes(fallbackUrl)) {
      urlsToTry.push(fallbackUrl);
    }
    for (const targetUrl of urlsToTry) {
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, prefix }),
        });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed?.filename) {
            return String(parsed.filename);
          }
        }
      } catch {
        // Thử tiếp URL dự phòng hoặc lưu tạm Base64 nếu daemon đang ngoại tuyến
      }
    }
    return dataUrl;
  },

  async uploadBookCoverImage(dataUrl: string, prefix: string = 'bookcover'): Promise<string> {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      return dataUrl;
    }
    const urlsToTry = [apiUrl('/api/books/upload-cover')];
    const fallbackUrl = `${DAEMON_ORIGIN}/api/books/upload-cover`;
    if (!urlsToTry.includes(fallbackUrl)) {
      urlsToTry.push(fallbackUrl);
    }
    for (const targetUrl of urlsToTry) {
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ dataUrl, prefix }),
        });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed?.filename) {
            return String(parsed.filename);
          }
        }
      } catch {
        // Thử tiếp hoặc giữ dataUrl nén gọn nếu máy chủ chưa nạp route mới
      }
    }
    return dataUrl;
  },

  async uploadBookFile(file: File): Promise<{
    ok: boolean;
    filename?: string;
    originalName?: string;
    sizeBytes?: number;
    mimeType?: string;
    error?: string;
  }> {
    const query = `?name=${encodeURIComponent(file.name || 'book.pdf')}`;
    const urlsToTry = [apiUrl(`/api/books/upload-file${query}`)];
    const fallbackUrl = `${DAEMON_ORIGIN}/api/books/upload-file${query}`;
    if (!urlsToTry.includes(fallbackUrl)) {
      urlsToTry.push(fallbackUrl);
    }
    let lastError = 'Không kết nối được máy chủ cục bộ để lưu tệp sách.';
    for (const targetUrl of urlsToTry) {
      try {
        const res = await fetch(targetUrl, {
          method: 'POST',
          headers: { 'Content-Type': file.type || 'application/octet-stream' },
          body: file,
        });
        if (res.ok) {
          const parsed = await res.json();
          if (parsed?.ok && parsed?.filename) {
            return {
              ok: true,
              filename: String(parsed.filename),
              originalName: String(parsed.originalName || file.name),
              sizeBytes: Number(parsed.sizeBytes || file.size),
              mimeType: String(parsed.mimeType || file.type || ''),
            };
          }
        } else if (res.status === 404) {
          lastError =
            'Máy chủ nền hiện tại là bản cũ chưa có kho tệp sách. Hãy khởi động lại app Lên Núi (từ khay hệ thống -> Thoát -> mở lại) để tải file PDF/sách!';
        } else {
          const errJson = await res.json().catch(() => null);
          lastError = errJson?.error || `Lỗi máy chủ (${res.status}).`;
        }
      } catch {
        // Try next URL
      }
    }
    return { ok: false, error: lastError };
  },

  async deleteBookAssetFile(uri?: string | null): Promise<void> {
    if (!uri) return;
    const trimmed = String(uri).trim();
    if (!trimmed || /^(data:|https?:|blob:|file:)/i.test(trimmed)) return;
    const cleanName = trimmed.replace(/^\/?api\/books\/files\//i, '').replace(/^\/+/, '');
    if (!cleanName) return;
    try {
      await fetch(apiUrl('/api/books/delete-file'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filename: cleanName }),
      });
    } catch {
      // Ignore cleanup error
    }
  },

  async openExternalLinkOrBookFile(params: {
    url?: string;
    bookFileUri?: string;
  }): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/os/open-external'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params),
      });
      if (res.ok) return { ok: true };
    } catch {
      // Fallback below
    }
    if (params.url && typeof window !== 'undefined') {
      window.open(params.url, '_blank', 'noopener,noreferrer');
      return { ok: true };
    }
    if (params.bookFileUri && typeof window !== 'undefined') {
      const resolved = resolveBookAssetUrl(params.bookFileUri);
      if (resolved) {
        window.open(resolved, '_blank', 'noopener,noreferrer');
        return { ok: true };
      }
    }
    return { ok: false };
  },

  async fetchBookTextContent(bookFileUri: string): Promise<string | null> {
    const resolved = resolveBookAssetUrl(bookFileUri);
    if (!resolved) return null;
    try {
      const res = await fetch(resolved);
      if (res.ok) return await res.text();
    } catch {
      // Ignore
    }
    return null;
  },

  async exportScrollToPdf(htmlContent: string, defaultFileName: string) {
    if (window.monkDesktopAPI) {
      return await window.monkDesktopAPI.exportScrollPdf({ htmlContent, defaultFileName });
    }
    const printWin = window.open('', '_blank', 'width=900,height=1100');
    if (printWin) {
      printWin.document.write(htmlContent);
      printWin.document.close();
      setTimeout(() => {
        printWin.focus();
        printWin.print();
      }, 500);
      return { ok: true, filePath: 'Cửa sổ xuất/in PDF Cổ Thư' };
    }
    return { ok: false };
  },

  async cleanupOrphanProofs(): Promise<{
    ok: boolean;
    removedCount?: number;
    freedBytes?: number;
    remainingCount?: number;
  }> {
    flushPendingDatabaseSave(false);
    try {
      const res = await fetch(apiUrl('/api/proofs/cleanup'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async fetchPortableBackup(includeApiKeys: boolean = false): Promise<any | null> {
    flushPendingDatabaseSave(false);
    try {
      const res = await fetch(
        apiUrl(`/api/backup/portable?includeApiKeys=${includeApiKeys ? '1' : '0'}`)
      );
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return null;
  },

  async restorePortableBackup(payload: {
    db: MonkDatabaseSchema;
    embeddedProofs?: Record<string, string>;
  }): Promise<{ ok: boolean; db?: MonkDatabaseSchema; restoredProofsCount?: number }> {
    try {
      const res = await fetch(apiUrl('/api/backup/restore-portable'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  /* =========================================================================
     PASSWORD VAULT — SECURE BROWSER AUTOFILL BRIDGE & STDIN AUTO-TYPE
     ========================================================================= */

  async getVaultBridgePairingInfo(): Promise<{
    ok: boolean;
    serverUrl?: string;
    pairingToken?: string;
    extensionDir?: string;
    extensionExists?: boolean;
    unlocked?: boolean;
    syncedCount?: number;
    expiresAtMs?: number;
  }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/pairing-info'));
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async rotateVaultBridgeToken(): Promise<{ ok: boolean; pairingToken?: string }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/rotate-token'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async syncVaultBridgeEntries(
    entries: Array<{
      id: string;
      title: string;
      username: string;
      password: string;
      urls: string[];
      totpSecret?: string;
    }>,
    ttlMins: number = 5
  ): Promise<{ ok: boolean; syncedCount?: number; expiresAtMs?: number }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/sync'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ entries, ttlMins }),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async lockVaultBridge(): Promise<{ ok: boolean }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/lock'), { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  async triggerVaultAutoType(payload: {
    username?: string;
    password?: string;
    pressEnter?: boolean;
    switchPrevWindow?: boolean;
    delayMs?: number;
  }): Promise<{ ok: boolean; error?: string }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/auto-type'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false, error: 'Không kết nối được máy chủ nền Lên Núi.' };
  },

  async openVaultExtensionFolder(): Promise<{ ok: boolean; folder?: string }> {
    try {
      const res = await fetch(apiUrl('/api/vault-bridge/open-extension-folder'), {
        method: 'POST',
      });
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false };
  },

  /* =========================================================================
     STREAM & SCREEN-RECORDING PRIVACY SHIELD (PASSWORD VAULT)
     ========================================================================= */

  isNativeStreamShieldSupported(): boolean {
    return Boolean(window.monkDesktopAPI?.setContentProtection);
  },

  async setStreamContentProtection(enabled: boolean): Promise<{ ok: boolean; enabled?: boolean }> {
    if (window.monkDesktopAPI?.setContentProtection) {
      try {
        return await window.monkDesktopAPI.setContentProtection(Boolean(enabled));
      } catch {
        return { ok: false, enabled: false };
      }
    }
    return { ok: false, enabled: false };
  },

  async captureSafeScreenshot(options?: {
    saveToDisk?: boolean;
    revealInFolder?: boolean;
  }): Promise<{
    ok: boolean;
    copiedToClipboard?: boolean;
    filePath?: string | null;
    protectedDuringCapture?: boolean;
    error?: string;
  }> {
    if (window.monkDesktopAPI?.captureSafeScreenshot) {
      try {
        return await window.monkDesktopAPI.captureSafeScreenshot(options);
      } catch (err) {
        return { ok: false, error: String(err) };
      }
    }
    return {
      ok: false,
      error: 'Cần mở cửa sổ Electron Native để chụp xuyên lớp chống quay màn hình (hoặc dùng Win+Shift+S khi đã tắt Stream).',
    };
  },

  async getStreamShieldStatus(forceRefresh: boolean = false): Promise<{
    ok: boolean;
    streamingDetected: boolean;
    detectedApps: Array<{ processName: string; title: string; reason: string }>;
  }> {
    try {
      const res = await fetch(
        apiUrl(`/api/daemon/stream-shield-status${forceRefresh ? '?force=1' : ''}`)
      );
      if (res.ok) return await res.json();
    } catch {
      // Ignore
    }
    return { ok: false, streamingDetected: false, detectedApps: [] };
  },

  async getAppBuildInfo(): Promise<AppBuildInfo | null> {
    try {
      const res = await fetch(apiUrl(`/api/app-build-info?_t=${Date.now()}`), {
        cache: 'no-store',
      });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed && parsed.ok && typeof parsed.buildId === 'string') {
          return parsed as AppBuildInfo;
        }
      }
    } catch {
      // Ignore if offline or old daemon without endpoint
    }
    return null;
  },

  async fetchLinkPreview(url: string): Promise<{
    ok: boolean;
    title?: string;
    description?: string;
    thumbnailUrl?: string;
  }> {
    if (!url || !/^https?:\/\//i.test(url.trim())) return { ok: false };
    try {
      const res = await fetch(apiUrl('/api/utils/link-preview'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed && typeof parsed === 'object') {
          return {
            ok: Boolean(parsed.ok),
            title: typeof parsed.title === 'string' ? parsed.title : undefined,
            description: typeof parsed.description === 'string' ? parsed.description : undefined,
            thumbnailUrl: typeof parsed.thumbnailUrl === 'string' ? parsed.thumbnailUrl : undefined,
          };
        }
      }
    } catch {
      // Offline or older daemon without endpoint
    }
    return { ok: false };
  },

  async translateText(params: {
    text: string;
    sourceLang: TranslateSourceLang;
    targetLang: TranslateLangCode;
    signal?: AbortSignal;
  }): Promise<TranslateResultPayload> {
    const cleanText = params.text.trim().slice(0, 5000);
    if (!cleanText) {
      return { ok: false, translatedText: '' };
    }

    // 1. Primary path: local daemon proxy (/api/utils/translate)
    try {
      const res = await fetch(apiUrl('/api/utils/translate'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          sourceLang: params.sourceLang,
          targetLang: params.targetLang,
        }),
        signal: params.signal,
      });
      if (res.ok) {
        const parsed = await res.json();
        if (parsed && typeof parsed.translatedText === 'string') {
          return parsed as TranslateResultPayload;
        }
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { ok: false, translatedText: '' };
      }
      // Fall through to direct CORS GTX call (works immediately after F5 before daemon restart!)
    }

    // 2. Direct fallback to Google Translate GTX (CORS: *)
    try {
      const gtxUrl = new URL('https://translate.googleapis.com/translate_a/single');
      gtxUrl.searchParams.set('client', 'gtx');
      gtxUrl.searchParams.set('sl', params.sourceLang);
      gtxUrl.searchParams.set('tl', params.targetLang);
      gtxUrl.searchParams.set('hl', 'vi');
      for (const dt of ['t', 'bd', 'rm', 'at', 'qca', 'md', 'ex']) {
        gtxUrl.searchParams.append('dt', dt);
      }
      gtxUrl.searchParams.set('dj', '1');
      const res = await fetch(gtxUrl.toString(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams({ q: cleanText }).toString(),
        signal: params.signal,
      });
      if (res.ok) {
        const raw = await res.json();
        return parseGoogleGtxResponse(raw);
      }
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') {
        return { ok: false, translatedText: '' };
      }
    }

    return {
      ok: false,
      translatedText: '',
      error: 'Không thể kết nối dịch thuật. Kiểm tra mạng Internet rồi thử lại.',
    };
  },

  getTranslateTtsUrl(lang: TranslateLangCode, text: string): string {
    return apiUrl(
      `/api/utils/tts?lang=${encodeURIComponent(lang)}&q=${encodeURIComponent(
        text.trim().slice(0, 200)
      )}`
    );
  },

  async hardReloadApp(): Promise<void> {
    // 1. Flush any unsaved DB state immediately before reloading
    try {
      flushPendingDatabaseSave(true);
    } catch {
      // Ignore
    }

    // 2. Clear Web Cache Storage if present
    try {
      if (typeof caches !== 'undefined' && typeof caches.keys === 'function') {
        const names = await caches.keys();
        await Promise.all(names.map((n) => caches.delete(n)));
      }
    } catch {
      // Ignore
    }

    // 3. Native Electron hard reload (clears Chromium HTTP cache + reloadIgnoringCache)
    if (window.monkDesktopAPI?.hardReload) {
      try {
        const res = await window.monkDesktopAPI.hardReload();
        if (res?.ok) return;
      } catch {
        // Fall through to location reload
      }
    }

    // 4. Universal fallback for Browser / Edge --app / Electron prior to 1st restart
    try {
      if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
        const nextUrl = new URL(window.location.href);
        nextUrl.searchParams.set('_r', String(Date.now()));
        window.location.replace(nextUrl.toString());
        return;
      }
    } catch {
      // Ignore
    }
    window.location.reload();
  },
};

// Silently strip temporary ?_r= cache-bust query after a hard refresh so URL stays clean
if (typeof window !== 'undefined' && window.location.search.includes('_r=')) {
  try {
    const cleanUrl = new URL(window.location.href);
    cleanUrl.searchParams.delete('_r');
    window.history.replaceState(null, '', cleanUrl.pathname + cleanUrl.search + cleanUrl.hash);
  } catch {
    // Ignore
  }
}
