import http from 'http';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { execFile, spawn } from 'child_process';
import {
  evaluatePendingDays,
  evaluatePomoIdleReminderStatus,
  getCurrentPendingObligations,
  getEffectiveDayStartTime,
  getEffectiveNightStartTime,
  getLawConfig,
  getPomoIdleReminderConfig,
  getShiftDateStr,
  getShiftEndOfDayMs,
  isRestDay,
} from './lawEngine.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT, 'dist');
const DATA_DIR = process.env.LEN_NUI_DATA_DIR
  ? path.resolve(process.env.LEN_NUI_DATA_DIR)
  : path.join(ROOT, 'data');
const DAEMON_LOG_PATH = path.join(DATA_DIR, 'daemon.log');
const PROFILE_DIR = path.join(DATA_DIR, 'desktop-window-profile');
const DB_PATH = path.join(DATA_DIR, 'len-nui-db.json');
const DB_BACKUP_PATH = path.join(DATA_DIR, 'len-nui-db.backup.json');
const HEARTBEAT_PATH = path.join(DATA_DIR, 'heartbeat.json');
const TRAY_STATUS_PATH = path.join(DATA_DIR, 'tray-status.json');
const TRAY_NOTIFY_PATH = path.join(DATA_DIR, 'tray-notify.json');
const TRAY_POMO_ALERT_PATH = path.join(DATA_DIR, 'tray-pomo-alert.json');
const TRAY_POMO_WIDGET_PATH = path.join(DATA_DIR, 'tray-pomo-widget.json');
const WALLPAPER_BACKUP_META = path.join(DATA_DIR, 'wallpaper-backup.json');
const ACTIVE_WALLPAPER_PATH = path.join(DATA_DIR, 'monk-active-wallpaper.png');
const SCREEN_CAPTURE_PATH = path.join(DATA_DIR, 'live-screen-capture.png');
const START_BG_VBS = path.join(ROOT, 'scripts', 'Start-Background.vbs');
const TRAY_PS1_PATH = path.join(ROOT, 'scripts', 'tray-helper.ps1');

const PREFERRED_PORT = Number(process.env.PORT || 5173);
const DAEMON_API_VERSION = '2.5.0';
const IS_BACKGROUND =
  process.argv.includes('--background') || process.env.LEN_NUI_BACKGROUND === 'true';
const NO_WINDOW = process.env.NO_WINDOW === 'true';
const NO_TRAY = process.env.NO_TRAY === 'true';
const SKIP_OS_SIDE_EFFECTS = process.env.SKIP_OS_SIDE_EFFECTS === 'true';
const REGISTRY_RUN_KEY = 'HKCU:\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
const REGISTRY_VALUE_NAME = 'LenNuiMonkMode';
const PROOFS_DIR = path.join(DATA_DIR, 'proofs');
const BOOKS_DIR = path.join(DATA_DIR, 'books');
const BACKUPS_DIR = path.join(DATA_DIR, 'backups');
const VAULT_BRIDGE_TOKEN_PATH = path.join(DATA_DIR, 'vault-bridge-token.json');
const VAULT_EXTENSION_DIR = path.join(ROOT, 'extensions', 'len-nui-autofill');

export function isAllowedLocalOrigin(origin) {
  if (!origin) return true;
  const trimmed = String(origin).trim();
  if (!trimmed || trimmed === 'null') return true;
  return /^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(trimmed);
}

export function isAllowedVaultBridgeOrigin(origin) {
  if (isAllowedLocalOrigin(origin)) return true;
  const trimmed = String(origin || '').trim();
  return /^(chrome-extension|edge-extension|moz-extension):\/\/[a-z0-9_-]+$/i.test(trimmed);
}

/* ============================================================================
   PASSWORD VAULT BRIDGE (IN-RAM ONLY VOLATILE SESSION + 256-BIT PAIRING TOKEN)
   ============================================================================ */

let vaultBridgeRamSession = {
  unlocked: false,
  entries: [], // Held STRICTLY in volatile RAM, wiped on lock/TTL/quit. NEVER persisted!
  expiresAtMs: 0,
};

function clearVaultBridgeRam() {
  vaultBridgeRamSession = { unlocked: false, entries: [], expiresAtMs: 0 };
}

function getOrCreateVaultBridgeToken() {
  ensureDataDir();
  const existing = readJsonSafe(VAULT_BRIDGE_TOKEN_PATH);
  if (existing && typeof existing.token === 'string' && /^[a-f0-9]{64}$/i.test(existing.token)) {
    return existing.token;
  }
  const token = crypto.randomBytes(32).toString('hex');
  writeJsonAtomic(VAULT_BRIDGE_TOKEN_PATH, { token, createdAt: Date.now() });
  return token;
}

function rotateVaultBridgeToken() {
  ensureDataDir();
  const token = crypto.randomBytes(32).toString('hex');
  writeJsonAtomic(VAULT_BRIDGE_TOKEN_PATH, { token, createdAt: Date.now() });
  return token;
}

function verifyVaultBridgeToken(headerVal) {
  if (!headerVal || typeof headerVal !== 'string') return false;
  const expected = getOrCreateVaultBridgeToken();
  const a = Buffer.from(headerVal.trim(), 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function extractVaultHost(rawUrl) {
  const s = String(rawUrl || '').trim().toLowerCase();
  if (!s) return '';
  try {
    const withProto = /^[a-z]+:\/\//i.test(s) ? s : `https://${s}`;
    return new URL(withProto).hostname.replace(/^www\./, '');
  } catch {
    return s.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0] || '';
  }
}

function getVaultRootDomain(host) {
  const clean = String(host || '').toLowerCase().replace(/^www\./, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  const last2 = parts.slice(-2).join('.');
  if (/^(com|net|org|edu|gov|co|ac)\.[a-z]{2}$/.test(last2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return last2;
}

function matchVaultEntryForHost(entry, pageHostRaw) {
  const pageHost = extractVaultHost(pageHostRaw);
  if (!pageHost) return false;
  const pageRoot = getVaultRootDomain(pageHost);
  for (const rawUrl of entry.urls || []) {
    const eHost = extractVaultHost(rawUrl);
    if (!eHost) continue;
    if (eHost === pageHost) return true;
    if (pageHost.endsWith(`.${eHost}`) || eHost.endsWith(`.${pageHost}`)) return true;
    const eRoot = getVaultRootDomain(eHost);
    if (eRoot && pageRoot && eRoot === pageRoot) return true;
  }
  return false;
}

function computeServerTotp6(secretOrUri) {
  try {
    let raw = String(secretOrUri || '').trim();
    if (!raw) return null;
    if (raw.toLowerCase().startsWith('otpauth://')) {
      try {
        raw = new URL(raw).searchParams.get('secret') || '';
      } catch {
        const m = raw.match(/secret=([A-Za-z2-7]+)/i);
        raw = m ? m[1] : '';
      }
    }
    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    const cleaned = raw.toUpperCase().replace(/[^A-Z2-7]/g, '');
    if (cleaned.length < 8) return null;
    let bits = 0;
    let val = 0;
    const bytes = [];
    for (let i = 0; i < cleaned.length; i++) {
      const idx = alphabet.indexOf(cleaned[i]);
      if (idx === -1) continue;
      val = (val << 5) | idx;
      bits += 5;
      if (bits >= 8) {
        bytes.push((val >>> (bits - 8)) & 0xff);
        bits -= 8;
      }
    }
    if (bytes.length === 0) return null;
    const epochSec = Math.floor(Date.now() / 1000);
    const counter = Math.floor(epochSec / 30);
    const secondsLeft = 30 - (epochSec % 30);
    const counterBuf = Buffer.alloc(8);
    counterBuf.writeBigUInt64BE(BigInt(counter), 0);
    const sig = crypto.createHmac('sha1', Buffer.from(bytes)).update(counterBuf).digest();
    const offset = sig[sig.length - 1] & 0x0f;
    const codeInt =
      ((sig[offset] & 0x7f) << 24) |
      ((sig[offset + 1] & 0xff) << 16) |
      ((sig[offset + 2] & 0xff) << 8) |
      (sig[offset + 3] & 0xff);
    return {
      code: String(codeInt % 1_000_000).padStart(6, '0'),
      secondsLeft,
    };
  } catch {
    return null;
  }
}

function escapeSendKeys(str) {
  // Escape special WinForms SendKeys characters safely
  return String(str || '').replace(/([+^%~(){}[\]])/g, '{$1}');
}

function runSecureStdinAutoType({ username = '', password = '', pressEnter = false, switchPrevWindow = true, delayMs = 350 }) {
  return new Promise((resolve) => {
    if (SKIP_OS_SIDE_EFFECTS || process.platform !== 'win32') {
      resolve({ ok: true, simulated: true });
      return;
    }
    const safeDelay = Math.max(150, Math.min(5000, Number(delayMs) || 350));
    const payloadB64 = Buffer.from(
      JSON.stringify({
        u: escapeSendKeys(username),
        p: escapeSendKeys(password),
        enter: Boolean(pressEnter),
        altTab: Boolean(switchPrevWindow),
        delay: safeDelay,
      }),
      'utf8'
    ).toString('base64');

    const psScript = [
      'Add-Type -AssemblyName System.Windows.Forms',
      '$raw = [Console]::In.ReadToEnd().Trim()',
      '$json = [System.Text.Encoding]::UTF8.GetString([Convert]::FromBase64String($raw)) | ConvertFrom-Json',
      'if ($json.altTab) { [System.Windows.Forms.SendKeys]::SendWait("%{TAB}"); Start-Sleep -Milliseconds $json.delay } else { Start-Sleep -Milliseconds $json.delay }',
      'if ($json.u) { [System.Windows.Forms.SendKeys]::SendWait($json.u); Start-Sleep -Milliseconds 90 }',
      'if ($json.u -and $json.p) { [System.Windows.Forms.SendKeys]::SendWait("{TAB}"); Start-Sleep -Milliseconds 90 }',
      'if ($json.p) { [System.Windows.Forms.SendKeys]::SendWait($json.p); Start-Sleep -Milliseconds 80 }',
      'if ($json.enter) { [System.Windows.Forms.SendKeys]::SendWait("{ENTER}") }',
    ].join('\n');

    try {
      const child = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-WindowStyle', 'Hidden', '-ExecutionPolicy', 'Bypass', '-Command', psScript],
        { stdio: ['pipe', 'ignore', 'pipe'], windowsHide: true }
      );
      let stderr = '';
      child.stderr.on('data', (chunk) => {
        stderr += String(chunk);
      });
      child.on('error', (err) => resolve({ ok: false, error: String(err) }));
      child.on('close', (code) => {
        if (code === 0) resolve({ ok: true });
        else resolve({ ok: false, error: stderr.trim() || `PowerShell exited with ${code}` });
      });
      // Pass credentials STRICTLY over stdin — NEVER on command line args and NEVER on disk!
      child.stdin.write(payloadB64 + '\n');
      child.stdin.end();
    } catch (err) {
      resolve({ ok: false, error: String(err) });
    }
  });
}

let actualPort = PREFERRED_PORT;
const startedAt = Date.now();
let lastHeartbeatAt = 0;
let lastEvaluationAt = 0;
let dbUpdatedAt = 0;
let cachedLastDb = null;
let isMonkModeLocked = false;
let isAlarmHijackActive = false;
let processGuardEnabled = false;
let activeWhitelist = [];
let trayChild = null;
let watchdogTimer = null;
let lastReminderSent = { shiftDateStr: '', thirtyMin: false, tenMin: false };
let lastScheduleNotified = { shiftDateStr: '', notifiedKeys: new Set() };
let mockAutoStartEnabled = true;

let processGuardTimer = null;
let isProcessGuardBusy = false;
let recentBlockedProcesses = [];

let lastWatchdogWallClockMs = Date.now();
let lastSuggestedReturnDate = '';
let dismissedReturnDate = '';
let suggestedReturnHome = null;
let lastKnownIdleSec = 0;
let lastIdleCheckAtMs = 0;
let livePomodoroTrayState = null;
let latestPomoWidgetState = null;
let pendingTrayAction = null;
const sseClients = new Set();
const SERVER_BOOT_AT_MS = Date.now();
let lastPomoActivityAtMs = 0;
let lastPomoIdleRemindedAtMs = 0;

export const DEFAULT_DISTRACTING_PROCESSES = [
  'steam',
  'epicgameslauncher',
  'riotclientservices',
  'leagueclient',
  'valorant',
  'discord',
  'spotify',
  'vlc',
  'netflix',
  'tiktok',
];

export const SAFE_SYSTEM_PROCESSES = new Set([
  'electron',
  'explorer',
  'powershell',
  'pwsh',
  'cmd',
  'taskmgr',
  'applicationframehost',
  'systemsettings',
  'textinputhost',
  'code',
  'chrome',
  'msedge',
  'node',
]);

export function formatDurationHMServer(mins) {
  const m = Math.max(0, Math.round(mins || 0));
  if (m < 60) return `${m}p`;
  const h = Math.floor(m / 60);
  const r = m % 60;
  return r === 0 ? `${h}h` : `${h}h${String(r).padStart(2, '0')}p`;
}

export function findProcessesToBlock(
  runningApps = [],
  whitelist = [],
  distractingList = DEFAULT_DISTRACTING_PROCESSES
) {
  const allowedSet = new Set(
    (Array.isArray(whitelist) ? whitelist : [])
      .map((s) => String(s || '').trim().toLowerCase().replace(/\.exe$/i, ''))
      .filter(Boolean)
  );
  const distractingSet = new Set(
    (Array.isArray(distractingList) ? distractingList : DEFAULT_DISTRACTING_PROCESSES).map((s) =>
      String(s || '').trim().toLowerCase().replace(/\.exe$/i, '')
    )
  );
  const matched = [];
  for (const proc of Array.isArray(runningApps) ? runningApps : []) {
    const pName = String(proc?.ProcessName || '').trim().toLowerCase().replace(/\.exe$/i, '');
    if (!pName || SAFE_SYSTEM_PROCESSES.has(pName) || allowedSet.has(pName)) continue;
    if (distractingSet.has(pName)) {
      matched.push(proc);
    }
  }
  return matched;
}

export function computeWorkShiftElapsedNow(db, nowMs = Date.now()) {
  const config = getLawConfig(db);
  const shiftMode = config.workShiftMode || 'DAY';
  const nightStartTime = getEffectiveNightStartTime(config);
  const dayStartTime = getEffectiveDayStartTime(config);
  const shiftDateStr = getShiftDateStr(nowMs, shiftMode, nightStartTime);
  const workStartTime = shiftMode === 'NIGHT' ? nightStartTime : dayStartTime;
  const [sy, sm, sd] = shiftDateStr.split('-').map(Number);
  const [wh, wm] = workStartTime.split(':').map(Number);
  const startMs = new Date(sy, (sm || 1) - 1, sd || 1, wh || 0, wm || 0, 0, 0).getTime();
  const diffMins = Math.round((nowMs - startMs) / 60000);
  const d = new Date(nowMs);
  const nowHHMM = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  return {
    shiftDateStr,
    shiftMode,
    workStartTime,
    nowHHMM,
    startMs,
    diffMins,
    isPlausibleArrival: diffMins >= 15 && diffMins <= 16 * 60,
    isSmartAutoDetectWindow: diffMins >= 4 * 60 && diffMins <= 15 * 60,
  };
}

export function shouldSuggestReturnHome(params) {
  const {
    db,
    nowMs = Date.now(),
    gapSinceLastTickMs = 0,
    lastSuggestedShiftDate = '',
    dismissedShiftDate = '',
    triggerReason = 'watchdog',
    idleJustResumed = false,
  } = params || {};

  if (!db || !db.session) return { shouldSuggest: false, info: null };
  const info = computeWorkShiftElapsedNow(db, nowMs);
  if (db.dailyWorkShiftLogs?.[info.shiftDateStr]) {
    return { shouldSuggest: false, info };
  }
  if (isRestDay(db, info.shiftDateStr, getLawConfig(db))) {
    return { shouldSuggest: false, info };
  }
  if (lastSuggestedShiftDate === info.shiftDateStr || dismissedShiftDate === info.shiftDateStr) {
    return { shouldSuggest: false, info };
  }
  if (!info.isSmartAutoDetectWindow) {
    return { shouldSuggest: false, info };
  }
  const triggeredByActivity =
    triggerReason === 'startup' || gapSinceLastTickMs >= 3 * 60 * 1000 || idleJustResumed;
  return { shouldSuggest: triggeredByActivity, info };
}

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(PROFILE_DIR)) {
    fs.mkdirSync(PROFILE_DIR, { recursive: true });
  }
}

function logDaemon(message) {
  try {
    ensureDataDir();
    const line = `[${new Date().toISOString()}] ${message}\r\n`;
    if (fs.existsSync(DAEMON_LOG_PATH) && fs.statSync(DAEMON_LOG_PATH).size > 65536) {
      fs.writeFileSync(DAEMON_LOG_PATH, line, 'utf-8');
    } else {
      fs.appendFileSync(DAEMON_LOG_PATH, line, 'utf-8');
    }
  } catch {
    // Ignore log error
  }
}

function readJsonSafe(filePath) {
  try {
    if (!fs.existsSync(filePath)) return null;
    const raw = fs.readFileSync(filePath, 'utf-8');
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeJsonAtomic(filePath, data) {
  ensureDataDir();
  const content = JSON.stringify(data, null, 2);
  const tmpPath = `${filePath}.tmp-${process.pid}`;
  try {
    fs.writeFileSync(tmpPath, content, 'utf-8');
    fs.renameSync(tmpPath, filePath);
  } catch {
    try {
      if (fs.existsSync(tmpPath)) fs.unlinkSync(tmpPath);
    } catch {
      // Ignore cleanup error
    }
    fs.writeFileSync(filePath, content, 'utf-8');
  }
  if (filePath === DB_PATH) {
    cachedLastDb = data;
  }
}

let lastDbBackupAt = 0;

function getDbRichnessScore(db) {
  if (!db || typeof db !== 'object') return 0;
  const goals = Array.isArray(db.peakGoals) ? db.peakGoals.length : 0;
  const milestones = Array.isArray(db.peakGoals)
    ? db.peakGoals.reduce((s, g) => s + (Array.isArray(g?.milestones) ? g.milestones.length : 0), 0)
    : 0;
  const ritualItems = Array.isArray(db.ritualGroups)
    ? db.ritualGroups.reduce((s, g) => s + (Array.isArray(g?.items) ? g.items.length : 0), 0)
    : 0;
  const defaultGroupIds = new Set(['ritual-grp-morning', 'ritual-grp-return-home', 'ritual-grp-study-desk']);
  const customGroups = Array.isArray(db.ritualGroups)
    ? db.ritualGroups.filter((g) => g && !defaultGroupIds.has(g.id)).length
    : 0;
  const strikes = Array.isArray(db.dailyStrikes) ? db.dailyStrikes.length : 0;
  const violations = Array.isArray(db.violations) ? db.violations.length : 0;
  const journals = Array.isArray(db.reflectionJournals) ? db.reflectionJournals.length : 0;
  const scrolls = Array.isArray(db.sacredScrolls) ? db.sacredScrolls.length : 0;
  const sideQuests = Array.isArray(db.session?.sideQuests) ? db.session.sideQuests.length : 0;
  const optNotes = Array.isArray(db.optimizationNotes) ? db.optimizationNotes.length : 0;
  const books = Array.isArray(db.books) ? db.books.length : 0;
  const financeTxs = Array.isArray(db.financeHub?.transactions) ? db.financeHub.transactions.length : 0;
  const financeGoals = Array.isArray(db.financeHub?.savingsGoals) ? db.financeHub.savingsGoals.length : 0;
  const huayuCustom = Array.isArray(db.huayuHub?.customResources) ? db.huayuHub.customResources.length : 0;
  const diaryEntries = Array.isArray(db.notesHub?.diaryEntries) ? db.notesHub.diaryEntries.length : 0;
  const mindsetNotes = Array.isArray(db.notesHub?.mindsetNotes) ? db.notesHub.mindsetNotes.length : 0;
  const fitnessWorkouts = Array.isArray(db.fitnessHub?.workoutLogs) ? db.fitnessHub.workoutLogs.length : 0;
  const fitnessCustomEx = Array.isArray(db.fitnessHub?.customExercises) ? db.fitnessHub.customExercises.length : 0;
  const fitnessBodyMetrics = Array.isArray(db.fitnessHub?.bodyMetrics) ? db.fitnessHub.bodyMetrics.length : 0;
  const brainSessions = Array.isArray(db.brainHub?.sessions) ? db.brainHub.sessions.length : 0;
  const brainCircuitDays = Array.isArray(db.brainHub?.dailyCircuitCompletedDates)
    ? db.brainHub.dailyCircuitCompletedDates.length
    : 0;
  const captureItems = Array.isArray(db.captureHub?.items) ? db.captureHub.items.length : 0;
  const translateSaved = Array.isArray(db.translateHub?.saved) ? db.translateHub.saved.length : 0;
  const hasVault = db.passwordVault && typeof db.passwordVault.ciphertextB64 === 'string' ? 1 : 0;
  const vaultItemsHint = hasVault ? Math.max(0, Number(db.passwordVault.itemCountHint) || 0) : 0;
  const hasSchedule = db.climbingSchedulePlan && Array.isArray(db.climbingSchedulePlan.days) ? 1 : 0;
  return (
    goals * 1000 +
    hasVault * 500 +
    vaultItemsHint * 25 +
    milestones * 100 +
    ritualItems * 50 +
    strikes * 30 +
    books * 25 +
    financeTxs * 20 +
    financeGoals * 30 +
    diaryEntries * 25 +
    mindsetNotes * 25 +
    captureItems * 25 +
    translateSaved * 15 +
    fitnessWorkouts * 30 +
    fitnessCustomEx * 15 +
    fitnessBodyMetrics * 10 +
    brainSessions * 20 +
    brainCircuitDays * 25 +
    huayuCustom * 15 +
    violations * 20 +
    journals * 15 +
    scrolls * 15 +
    sideQuests * 10 +
    customGroups * 10 +
    optNotes * 10 +
    hasSchedule * 25
  );
}

function isEssentiallyEmptyDb(db) {
  if (!db || typeof db !== 'object' || !db.session) return true;
  return getDbRichnessScore(db) === 0;
}

function extractBalancedJsonObject(str, startIndex) {
  let depth = 0;
  let inString = false;
  let escaped = false;
  const maxEnd = Math.min(str.length, startIndex + 2_000_000);
  for (let i = startIndex; i < maxEnd; i++) {
    const ch = str[i];
    if (escaped) {
      escaped = false;
      continue;
    }
    if (ch === '\\' && inString) {
      escaped = true;
      continue;
    }
    if (ch === '"') {
      inString = !inString;
      continue;
    }
    if (inString) continue;
    if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) return str.slice(startIndex, i + 1);
    }
  }
  return null;
}

function tryRecoverFromChromiumLevelDb() {
  try {
    if (fs.existsSync(DB_PATH)) return false;
    const levelDbDir = path.join(PROFILE_DIR, 'Default', 'Local Storage', 'leveldb');
    if (!fs.existsSync(levelDbDir)) return false;

    const files = fs
      .readdirSync(levelDbDir)
      .filter((name) => name.endsWith('.log') || name.endsWith('.ldb'))
      .map((name) => path.join(levelDbDir, name));

    const candidates = [];
    for (const filePath of files) {
      let buf;
      try {
        buf = fs.readFileSync(filePath);
      } catch {
        continue;
      }
      const views = [
        buf.toString('utf16le'),
        buf.length > 1 ? buf.subarray(1).toString('utf16le') : '',
        buf.toString('utf8'),
      ];
      for (const text of views) {
        if (!text) continue;
        let idx = 0;
        while (true) {
          const start = text.indexOf('{"session":', idx);
          if (start === -1) break;
          const jsonStr = extractBalancedJsonObject(text, start);
          if (jsonStr) {
            try {
              const parsed = JSON.parse(jsonStr);
              if (parsed?.session?.id && Array.isArray(parsed.peakGoals)) {
                candidates.push(parsed);
              }
            } catch {
              // Skip split/corrupted record
            }
          }
          idx = start + 11;
        }
      }
    }

    if (candidates.length === 0) return false;
    candidates.sort((a, b) => {
      const diff = getDbRichnessScore(b) - getDbRichnessScore(a);
      if (diff !== 0) return diff;
      return (b.session?.lastActiveAt || 0) - (a.session?.lastActiveAt || 0);
    });

    const best = candidates[0];
    if (getDbRichnessScore(best) <= 0) return false;
    writeJsonAtomic(DB_PATH, best);
    logDaemon(
      `Auto-recovered user DB from Chromium LevelDB (session=${best.session.id}, score=${getDbRichnessScore(best)})`
    );
    return true;
  } catch (err) {
    logDaemon(`Chromium LevelDB auto-recovery error: ${String(err)}`);
    return false;
  }
}

function ensureProofsDir() {
  ensureDataDir();
  if (!fs.existsSync(PROOFS_DIR)) {
    fs.mkdirSync(PROOFS_DIR, { recursive: true });
  }
}

function ensureBooksDir() {
  ensureDataDir();
  if (!fs.existsSync(BOOKS_DIR)) {
    fs.mkdirSync(BOOKS_DIR, { recursive: true });
  }
}

const BOOK_MIME_TYPES = {
  '.pdf': 'application/pdf',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.markdown': 'text/markdown; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.epub': 'application/epub+zip',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.mobi': 'application/x-mobipocket-ebook',
  '.azw3': 'application/vnd.amazon.ebook',
  '.cbz': 'application/vnd.comicbook+zip',
};

const ALLOWED_BOOK_FILE_EXTS = new Set(Object.keys(BOOK_MIME_TYPES));

function saveBookCoverDataUrlToFile(dataUrl, prefix = 'bookcover') {
  if (typeof dataUrl !== 'string') return dataUrl;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i.exec(dataUrl.trim());
  if (!match) return dataUrl;
  ensureBooksDir();
  const ext = getProofExtFromMime(match[1]);
  const safePrefix =
    String(prefix || 'bookcover')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 24) || 'bookcover';
  const unique = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(BOOKS_DIR, unique);
  fs.writeFileSync(filePath, Buffer.from(match[2], 'base64'));
  return unique;
}

function getProofExtFromMime(mime) {
  const lower = String(mime || '').toLowerCase();
  if (lower.includes('png')) return '.png';
  if (lower.includes('webp')) return '.webp';
  return '.jpg';
}

function saveProofDataUrlToFile(dataUrl, prefix = 'pow') {
  if (typeof dataUrl !== 'string') return dataUrl;
  const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,([\s\S]+)$/i.exec(dataUrl.trim());
  if (!match) return dataUrl;
  ensureProofsDir();
  const ext = getProofExtFromMime(match[1]);
  const safePrefix =
    String(prefix || 'pow')
      .replace(/[^a-zA-Z0-9_-]/g, '')
      .slice(0, 24) || 'pow';
  const unique = `${safePrefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
  const filePath = path.join(PROOFS_DIR, unique);
  fs.writeFileSync(filePath, Buffer.from(match[2], 'base64'));
  return unique;
}

function extractEmbeddedProofsFromDb(db) {
  if (!db || typeof db !== 'object') return { db, migratedCount: 0 };
  let migratedCount = 0;

  const processStrike = (s) => {
    if (!s || typeof s !== 'object') return s;
    let changed = false;
    let nextPhotoUri = s.proofPhotoUri;
    if (typeof nextPhotoUri === 'string' && nextPhotoUri.startsWith('data:image/')) {
      nextPhotoUri = saveProofDataUrlToFile(nextPhotoUri, 'pow');
      migratedCount++;
      changed = true;
    }
    let nextList = s.proofPhotosList;
    if (Array.isArray(nextList)) {
      let listChanged = false;
      const mapped = nextList.map((p) => {
        if (p && typeof p.uri === 'string' && p.uri.startsWith('data:image/')) {
          migratedCount++;
          listChanged = true;
          return { ...p, uri: saveProofDataUrlToFile(p.uri, 'pow') };
        }
        return p;
      });
      if (listChanged) {
        nextList = mapped;
        changed = true;
      }
    }
    return changed ? { ...s, proofPhotoUri: nextPhotoUri, proofPhotosList: nextList } : s;
  };

  const nextStrikes = Array.isArray(db.dailyStrikes) ? db.dailyStrikes.map(processStrike) : db.dailyStrikes;

  const nextScrolls = Array.isArray(db.sacredScrolls)
    ? db.sacredScrolls.map((sc) => {
        if (!sc || typeof sc.snapshotJson !== 'string' || !sc.snapshotJson.includes('data:image/')) {
          return sc;
        }
        try {
          const snap = JSON.parse(sc.snapshotJson);
          if (Array.isArray(snap.strikes)) {
            snap.strikes = snap.strikes.map(processStrike);
            return { ...sc, snapshotJson: JSON.stringify(snap) };
          }
        } catch {
          // Ignore malformed snapshot
        }
        return sc;
      })
    : db.sacredScrolls;

  const processImageArray = (arr, prefix) => {
    if (!Array.isArray(arr)) return { arr, changed: false };
    let changed = false;
    const mapped = arr.map((u) => {
      if (typeof u === 'string' && u.startsWith('data:image/')) {
        migratedCount++;
        changed = true;
        return saveProofDataUrlToFile(u, prefix);
      }
      return u;
    });
    return { arr: changed ? mapped : arr, changed };
  };

  const nextJournals = Array.isArray(db.reflectionJournals)
    ? db.reflectionJournals.map((j) => {
        const res = processImageArray(j?.imageUris, 'journal');
        return res.changed ? { ...j, imageUris: res.arr } : j;
      })
    : db.reflectionJournals;

  const nextOptNotes = Array.isArray(db.optimizationNotes)
    ? db.optimizationNotes.map((n) => {
        const res = processImageArray(n?.imageUris, 'opt');
        return res.changed ? { ...n, imageUris: res.arr } : n;
      })
    : db.optimizationNotes;

  const nextBooks = Array.isArray(db.books)
    ? db.books.map((bk) => {
        if (!bk || typeof bk !== 'object') return bk;
        let changed = false;
        let nextCover = bk.coverImageUri;
        if (typeof nextCover === 'string' && nextCover.startsWith('data:image/')) {
          migratedCount++;
          nextCover = saveBookCoverDataUrlToFile(nextCover, 'bookcover');
          changed = true;
        }
        let nextHighlights = bk.highlights;
        if (Array.isArray(nextHighlights)) {
          let hlChanged = false;
          const mappedHl = nextHighlights.map((hl) => {
            const res = processImageArray(hl?.imageUris, 'bookhl');
            if (res.changed) {
              hlChanged = true;
              return { ...hl, imageUris: res.arr };
            }
            return hl;
          });
          if (hlChanged) {
            nextHighlights = mappedHl;
            changed = true;
          }
        }
        return changed ? { ...bk, coverImageUri: nextCover, highlights: nextHighlights } : bk;
      })
    : db.books;

  let nextFinanceHub = db.financeHub;
  if (db.financeHub && Array.isArray(db.financeHub.transactions)) {
    let finChanged = false;
    const mappedTxs = db.financeHub.transactions.map((tx) => {
      const res = processImageArray(tx?.receiptImageUris, 'receipt');
      if (res.changed) {
        finChanged = true;
        return { ...tx, receiptImageUris: res.arr };
      }
      return tx;
    });
    if (finChanged) {
      nextFinanceHub = { ...db.financeHub, transactions: mappedTxs };
    }
  }

  let nextNotesHub = db.notesHub;
  if (db.notesHub && typeof db.notesHub === 'object') {
    let notesChanged = false;
    let nextDiary = db.notesHub.diaryEntries;
    if (Array.isArray(nextDiary)) {
      let diaryChanged = false;
      const mappedDiary = nextDiary.map((d) => {
        const res = processImageArray(d?.imageUris, 'diary');
        if (res.changed) {
          diaryChanged = true;
          return { ...d, imageUris: res.arr };
        }
        return d;
      });
      if (diaryChanged) {
        nextDiary = mappedDiary;
        notesChanged = true;
      }
    }
    let nextMindset = db.notesHub.mindsetNotes;
    if (Array.isArray(nextMindset)) {
      let mindsetChanged = false;
      const mappedMindset = nextMindset.map((m) => {
        const res = processImageArray(m?.imageUris, 'mindset');
        if (res.changed) {
          mindsetChanged = true;
          return { ...m, imageUris: res.arr };
        }
        return m;
      });
      if (mindsetChanged) {
        nextMindset = mappedMindset;
        notesChanged = true;
      }
    }
    if (notesChanged) {
      nextNotesHub = {
        ...db.notesHub,
        diaryEntries: nextDiary,
        mindsetNotes: nextMindset,
      };
    }
  }

  let nextCaptureHub = db.captureHub;
  if (db.captureHub && Array.isArray(db.captureHub.items)) {
    let captureChanged = false;
    const mappedCapture = db.captureHub.items.map((item) => {
      const res = processImageArray(item?.imageUris, 'spark');
      if (res.changed) {
        captureChanged = true;
        return { ...item, imageUris: res.arr };
      }
      return item;
    });
    if (captureChanged) {
      nextCaptureHub = {
        ...db.captureHub,
        items: mappedCapture,
      };
    }
  }

  if (migratedCount === 0) return { db, migratedCount: 0 };
  return {
    db: {
      ...db,
      dailyStrikes: nextStrikes,
      reflectionJournals: nextJournals,
      optimizationNotes: nextOptNotes,
      sacredScrolls: nextScrolls,
      books: nextBooks,
      financeHub: nextFinanceHub,
      notesHub: nextNotesHub,
      captureHub: nextCaptureHub,
    },
    migratedCount,
  };
}

function writeRotatingBackup(dbObj) {
  try {
    ensureDataDir();
    if (!fs.existsSync(BACKUPS_DIR)) {
      fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    }
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    const hh = String(now.getHours()).padStart(2, '0');
    const filePath = path.join(BACKUPS_DIR, `len-nui-db-${y}-${m}-${d}_${hh}.json`);
    writeJsonAtomic(filePath, dbObj);

    const files = fs
      .readdirSync(BACKUPS_DIR)
      .filter((f) => f.startsWith('len-nui-db-') && f.endsWith('.json'))
      .map((f) => ({
        name: f,
        fullPath: path.join(BACKUPS_DIR, f),
        mtimeMs: fs.statSync(path.join(BACKUPS_DIR, f)).mtimeMs,
      }))
      .sort((a, b) => b.mtimeMs - a.mtimeMs);

    for (let i = 7; i < files.length; i++) {
      try {
        fs.unlinkSync(files[i].fullPath);
      } catch {
        // Ignore cleanup failure
      }
    }
  } catch (err) {
    logDaemon(`Rotating backup write warning: ${String(err)}`);
  }
}

function normalizeProofBasename(uri) {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed || /^(data:|https?:|blob:|file:)/i.test(trimmed)) return null;
  const stripped = trimmed.replace(/^\/?api\/proofs\//i, '').replace(/^\/+/, '');
  const base = path.basename(stripped);
  return base && base !== '.' && base !== '..' ? base : null;
}

function collectReferencedProofNames(db) {
  const referenced = new Set();
  if (!db || typeof db !== 'object') return referenced;

  const inspectStrike = (s) => {
    if (!s || typeof s !== 'object') return;
    const mainName = normalizeProofBasename(s.proofPhotoUri);
    if (mainName) referenced.add(mainName);
    if (Array.isArray(s.proofPhotosList)) {
      for (const item of s.proofPhotosList) {
        const nm = normalizeProofBasename(item?.uri);
        if (nm) referenced.add(nm);
      }
    }
  };

  const inspectImageUris = (uris) => {
    if (!Array.isArray(uris)) return;
    for (const u of uris) {
      const nm = normalizeProofBasename(u);
      if (nm) referenced.add(nm);
    }
  };

  if (Array.isArray(db.dailyStrikes)) {
    for (const s of db.dailyStrikes) inspectStrike(s);
  }
  if (Array.isArray(db.reflectionJournals)) {
    for (const j of db.reflectionJournals) inspectImageUris(j?.imageUris);
  }
  if (Array.isArray(db.optimizationNotes)) {
    for (const n of db.optimizationNotes) inspectImageUris(n?.imageUris);
  }
  if (Array.isArray(db.books)) {
    for (const bk of db.books) {
      if (Array.isArray(bk?.highlights)) {
        for (const hl of bk.highlights) inspectImageUris(hl?.imageUris);
      }
    }
  }
  if (Array.isArray(db.financeHub?.transactions)) {
    for (const tx of db.financeHub.transactions) inspectImageUris(tx?.receiptImageUris);
  }
  if (Array.isArray(db.notesHub?.diaryEntries)) {
    for (const d of db.notesHub.diaryEntries) inspectImageUris(d?.imageUris);
  }
  if (Array.isArray(db.notesHub?.mindsetNotes)) {
    for (const m of db.notesHub.mindsetNotes) inspectImageUris(m?.imageUris);
  }
  if (Array.isArray(db.captureHub?.items)) {
    for (const sp of db.captureHub.items) inspectImageUris(sp?.imageUris);
  }
  if (Array.isArray(db.sacredScrolls)) {
    for (const sc of db.sacredScrolls) {
      if (!sc || typeof sc.snapshotJson !== 'string') continue;
      try {
        const snap = JSON.parse(sc.snapshotJson);
        if (Array.isArray(snap?.strikes)) {
          for (const s of snap.strikes) inspectStrike(s);
        }
        if (Array.isArray(snap?.journals)) {
          for (const j of snap.journals) inspectImageUris(j?.imageUris);
        }
      } catch {
        // Ignore malformed snapshot
      }
    }
  }
  return referenced;
}

function cleanupOrphanProofsOnDisk(db) {
  ensureProofsDir();
  const referenced = collectReferencedProofNames(db);
  let removedCount = 0;
  let freedBytes = 0;
  const entries = fs.readdirSync(PROOFS_DIR);
  for (const entry of entries) {
    const fullPath = path.join(PROOFS_DIR, entry);
    try {
      const stat = fs.statSync(fullPath);
      if (!stat.isFile()) continue;
      if (!referenced.has(entry)) {
        freedBytes += stat.size;
        fs.unlinkSync(fullPath);
        removedCount++;
      }
    } catch {
      // Ignore single-file error
    }
  }
  return { ok: true, removedCount, freedBytes, remainingCount: Math.max(0, entries.length - removedCount) };
}

function stripApiKeysFromDb(rawDb) {
  const cloned = JSON.parse(JSON.stringify(rawDb));
  if (cloned?.climbingSchedulePlan) {
    delete cloned.climbingSchedulePlan.geminiApiKey;
    delete cloned.climbingSchedulePlan.externalApiKeys;
  }
  if (Array.isArray(cloned?.savedScheduleProfiles)) {
    for (const p of cloned.savedScheduleProfiles) {
      if (p?.plan) {
        delete p.plan.geminiApiKey;
        delete p.plan.externalApiKeys;
      }
    }
  }
  return cloned;
}

function buildPortableBackupBundle(rawDb, includeApiKeys = false) {
  const dbCopy = includeApiKeys ? JSON.parse(JSON.stringify(rawDb)) : stripApiKeysFromDb(rawDb);
  const referenced = collectReferencedProofNames(dbCopy);
  const embeddedProofs = {};
  if (fs.existsSync(PROOFS_DIR)) {
    for (const fileName of referenced) {
      const fullPath = path.join(PROOFS_DIR, fileName);
      try {
        if (!fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) continue;
        const ext = path.extname(fileName).toLowerCase();
        const mime = ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
        const b64 = fs.readFileSync(fullPath).toString('base64');
        embeddedProofs[fileName] = `data:${mime};base64,${b64}`;
      } catch {
        // Skip unreadable image
      }
    }
  }
  return {
    format: 'LEN_NUI_PORTABLE_BACKUP_V1',
    exportedAt: Date.now(),
    includesApiKeys: Boolean(includeApiKeys),
    db: dbCopy,
    embeddedProofs,
  };
}

function restorePortableBackupBundle(payload) {
  const incomingRawDb = payload?.db;
  if (!incomingRawDb || !incomingRawDb.session || !Array.isArray(incomingRawDb.peakGoals)) {
    return { ok: false, error: 'Dữ liệu sao lưu không hợp lệ.' };
  }
  ensureProofsDir();
  let restoredProofsCount = 0;
  const embedded = payload?.embeddedProofs;
  if (embedded && typeof embedded === 'object') {
    for (const [rawName, dataUrl] of Object.entries(embedded)) {
      const safeName = path.basename(String(rawName || '').trim());
      if (!safeName || safeName !== rawName || safeName.includes('..')) continue;
      if (typeof dataUrl !== 'string') continue;
      const match = /^data:image\/[a-zA-Z0-9.+-]+;base64,([\s\S]+)$/i.exec(dataUrl.trim());
      if (!match) continue;
      try {
        fs.writeFileSync(path.join(PROOFS_DIR, safeName), Buffer.from(match[1], 'base64'));
        restoredProofsCount++;
      } catch {
        // Ignore single proof write failure
      }
    }
  }
  const extracted = extractEmbeddedProofsFromDb(incomingRawDb);
  const finalDb = extracted.db;
  writeJsonAtomic(DB_PATH, finalDb);
  dbUpdatedAt = Date.now();
  return { ok: true, db: finalDb, restoredProofsCount };
}

function runPowerShell(script) {
  return new Promise((resolve) => {
    execFile(
      'powershell.exe',
      ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', script],
      { timeout: 10000, windowsHide: true },
      (error, stdout, stderr) => {
        resolve({
          ok: !error,
          stdout: (stdout || '').trim(),
          stderr: (stderr || '').trim(),
        });
      }
    );
  });
}

function pushTrayNotification(title, body, level = 'info') {
  if (NO_TRAY) return;
  try {
    writeJsonAtomic(TRAY_NOTIFY_PATH, {
      ts: Date.now(),
      title,
      body,
      level,
    });
  } catch {
    // Ignore
  }
}

function pushPomoReminderFloatingPopup(title, body, playSound = true) {
  if (NO_TRAY) return;
  try {
    writeJsonAtomic(TRAY_POMO_ALERT_PATH, {
      active: true,
      ts: Date.now(),
      title,
      body,
      playSound: Boolean(playSound),
    });
  } catch {
    // Ignore
  }
}

function clearPomoReminderFloatingPopup() {
  if (NO_TRAY) return;
  try {
    if (fs.existsSync(TRAY_POMO_ALERT_PATH)) {
      writeJsonAtomic(TRAY_POMO_ALERT_PATH, {
        active: false,
        ts: Date.now(),
      });
    }
  } catch {
    // Ignore
  }
}

function broadcastDaemonEvent(evt) {
  if (!evt) return;
  if (sseClients.size > 0) {
    const line = `data: ${JSON.stringify(evt)}\n\n`;
    for (const clientRes of sseClients) {
      try {
        clientRes.write(line);
      } catch {
        sseClients.delete(clientRes);
      }
    }
  } else {
    pendingTrayAction = evt;
  }
}

function writePomoWidgetFile(stateObj) {
  try {
    ensureDataDir();
    writeJsonAtomic(TRAY_POMO_WIDGET_PATH, stateObj);
  } catch {
    // Ignore
  }
}

function clearPomoWidgetFile() {
  latestPomoWidgetState = null;
  try {
    if (fs.existsSync(TRAY_POMO_WIDGET_PATH)) {
      writeJsonAtomic(TRAY_POMO_WIDGET_PATH, {
        visible: false,
        updatedAtMs: Date.now(),
      });
    }
  } catch {
    // Ignore
  }
}

function formatHHMM(ms) {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function updateTrayStatus(db, pendingInfo) {
  try {
    const streak = db?.session?.currentStreak ?? 0;
    const pendingCount = pendingInfo?.findings?.length ?? 0;
    const cutoffStr = pendingInfo?.cutoffMs ? formatHHMM(pendingInfo.cutoffMs) : '23:59';
    const now = Date.now();

    let workShiftConfirmed = false;
    let workShiftMenuLabel = '🏠 Chốt Giờ Đi Làm Hôm Nay (Mở App)';
    if (db?.session) {
      const workInfo = computeWorkShiftElapsedNow(db, now);
      const existingShift = db.dailyWorkShiftLogs?.[workInfo.shiftDateStr];
      if (existingShift) {
        workShiftConfirmed = true;
        workShiftMenuLabel = existingShift.isDayOffNoWork
          ? '🌴 Hôm nay: Nghỉ làm (0h)'
          : `✅ Đã chốt giờ làm: ${formatDurationHMServer(existingShift.workDurationMins)}`;
      } else if (workInfo.isPlausibleArrival) {
        workShiftMenuLabel = `🏠 Xác Nhận Đã Đi Làm Về (${workInfo.workStartTime}→${workInfo.nowHHMM} = ${formatDurationHMServer(
          workInfo.diffMins
        )})`;
      }
    }

    const pomoActive = Boolean(livePomodoroTrayState?.active);
    const pomoRunning = Boolean(livePomodoroTrayState?.running);
    const pomoModeLabel = livePomodoroTrayState?.mode === 'FLOWTIME' ? 'Flowtime' : 'Pomodoro';
    const pomoClock = livePomodoroTrayState?.displayClock || '00:00';
    const pomoMenuLabel = pomoActive
      ? `${pomoRunning ? '⏸ Tạm Dừng' : '▶ Tiếp Tục'} ${pomoModeLabel} (${pomoClock})`
      : '⏱️ Mở App Bắt Đầu Pomodoro';

    const menuLabel =
      pomoActive && pomoRunning
        ? `🔥 ${pomoModeLabel} ${pomoClock} | Streak ${streak}d`
        : db?.session
        ? `Streak: ${streak} ngày | Việc còn lại: ${pendingCount} (Chốt ${cutoffStr})`
        : 'Lên Núi — Chưa có phiên hoạt động';
    const tooltip =
      pomoActive && pomoRunning
        ? `Lên Núi • ${pomoModeLabel} ${pomoClock}`
        : db?.session
        ? `Lên Núi • Streak ${streak}d • Còn ${pendingCount} mục`
        : 'Lên Núi — Đang chạy nền';
    const summaryTitle =
      pendingCount > 0
        ? `Còn ${pendingCount} hạng mục trước ${cutoffStr}`
        : `Hôm nay sạch sẽ! (Streak ${streak} ngày)`;
    const summaryBody =
      pendingCount > 0
        ? pendingInfo.findings.map((f) => f.reason).join(' ')
        : `Còn ${pendingInfo?.minutesLeft ?? 0} phút đến giờ chốt sổ (${cutoffStr}). Giữ vững kỷ luật!`;

    writeJsonAtomic(TRAY_STATUS_PATH, {
      updatedAt: now,
      streak,
      pendingCount,
      cutoffStr,
      menuLabel,
      tooltip,
      summaryTitle,
      summaryBody,
      workShiftConfirmed,
      workShiftMenuLabel,
      pomoMenuLabel,
    });
  } catch {
    // Ignore
  }
}

async function getWindowsIdleSeconds() {
  const ps = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class IdleCheck {
  [StructLayout(LayoutKind.Sequential)]
  public struct LASTINPUTINFO { public uint cbSize; public uint dwTime; }
  [DllImport("user32.dll")] public static extern bool GetLastInputInfo(ref LASTINPUTINFO plii);
  public static uint GetIdleSec() {
    LASTINPUTINFO lii = new LASTINPUTINFO();
    lii.cbSize = (uint)Marshal.SizeOf(typeof(LASTINPUTINFO));
    if (!GetLastInputInfo(ref lii)) return 0;
    return (uint)((Environment.TickCount - (int)lii.dwTime) / 1000);
  }
}
"@
Write-Output ([IdleCheck]::GetIdleSec())
`;
  const res = await runPowerShell(ps);
  if (!res.ok) return null;
  const parsed = Number(res.stdout);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

async function enforceProcessGuardTick() {
  if (
    !isMonkModeLocked ||
    !processGuardEnabled ||
    isProcessGuardBusy ||
    SKIP_OS_SIDE_EFFECTS ||
    process.platform !== 'win32'
  ) {
    return;
  }
  isProcessGuardBusy = true;
  try {
    const ps = `Get-Process | Where-Object { $_.MainWindowTitle -ne "" } | Select-Object Id, ProcessName, MainWindowTitle | ConvertTo-Json -Compress`;
    const out = await runPowerShell(ps);
    if (!out.ok || !out.stdout) return;
    let apps = [];
    try {
      const parsed = JSON.parse(out.stdout);
      apps = Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      apps = [];
    }
    const toBlock = findProcessesToBlock(apps, activeWhitelist);
    for (const proc of toBlock) {
      const pid = Number(proc.Id);
      if (!Number.isFinite(pid) || pid <= 0) continue;
      await runPowerShell(`Stop-Process -Id ${pid} -Force -ErrorAction SilentlyContinue`);
      const entry = {
        processName: String(proc.ProcessName || ''),
        title: String(proc.MainWindowTitle || ''),
        timestamp: Date.now(),
      };
      recentBlockedProcesses = [entry, ...recentBlockedProcesses].slice(0, 20);
      logDaemon(`Process Guard closed distracting app: ${entry.processName} (${entry.title})`);
      pushTrayNotification(
        `🛡️ Process Guard đã chặn: ${entry.processName}`,
        `Đã tự đóng "${entry.title || entry.processName}" vì đang bật Kỷ Luật Monk Mode.`,
        'warning'
      );
    }
  } finally {
    isProcessGuardBusy = false;
  }
}

async function checkSmartIdleReturnHomeTick() {
  if (SKIP_OS_SIDE_EFFECTS || process.platform !== 'win32') return;
  const rawDb = readJsonSafe(DB_PATH);
  if (!rawDb || !rawDb.session) return;
  const info = computeWorkShiftElapsedNow(rawDb, Date.now());
  if (
    rawDb.dailyWorkShiftLogs?.[info.shiftDateStr] ||
    !info.isSmartAutoDetectWindow ||
    lastSuggestedReturnDate === info.shiftDateStr ||
    dismissedReturnDate === info.shiftDateStr
  ) {
    return;
  }
  const now = Date.now();
  if (now - lastIdleCheckAtMs < 60000) return;
  lastIdleCheckAtMs = now;
  const idleSec = await getWindowsIdleSeconds();
  if (idleSec === null) return;
  const idleJustResumed = lastKnownIdleSec >= 1200 && idleSec < 60;
  lastKnownIdleSec = idleSec;
  if (idleJustResumed) {
    const decision = shouldSuggestReturnHome({
      db: rawDb,
      nowMs: now,
      gapSinceLastTickMs: 0,
      lastSuggestedShiftDate: lastSuggestedReturnDate,
      dismissedShiftDate: dismissedReturnDate,
      triggerReason: 'idle-resume',
      idleJustResumed: true,
    });
    if (decision.shouldSuggest && decision.info) {
      lastSuggestedReturnDate = decision.info.shiftDateStr;
      suggestedReturnHome = {
        shiftDateStr: decision.info.shiftDateStr,
        shiftMode: decision.info.shiftMode,
        workStartTime: decision.info.workStartTime,
        detectedHHMM: decision.info.nowHHMM,
        detectedAtMs: now,
        estimatedWorkMins: decision.info.diffMins,
      };
      pushTrayNotification(
        `🏠 Chào mừng bạn đi làm về lúc ${decision.info.nowHHMM}!`,
        `Chuột phải biểu tượng Lên Núi ở khay hệ thống chọn "Xác Nhận Đã Đi Làm Về" để chốt ${formatDurationHMServer(
          decision.info.diffMins
        )} & tính Quỹ Rảnh hôm nay.`,
        'info'
      );
    }
  }
}

function recordHeartbeat(nowMs, maxObs) {
  lastHeartbeatAt = nowMs;
  const prev = readJsonSafe(HEARTBEAT_PATH);
  const nextMax = Math.max(nowMs, maxObs || 0, prev?.maxObservedAt || 0, prev?.lastActiveAt || 0);
  writeJsonAtomic(HEARTBEAT_PATH, {
    lastActiveAt: nowMs,
    maxObservedAt: nextMax,
    pid: process.pid,
  });
}

function flushShutdownTimestamps() {
  try {
    const now = Date.now();
    const hb = readJsonSafe(HEARTBEAT_PATH);
    const maxObs = Math.max(now, hb?.maxObservedAt || 0, hb?.lastActiveAt || 0);
    recordHeartbeat(now, maxObs);
    const db = readJsonSafe(DB_PATH);
    if (db && db.session) {
      db.session.lastActiveAt = now;
      db.session.maxObservedAt = Math.max(now, db.session.maxObservedAt || 0, maxObs);
      writeJsonAtomic(DB_PATH, db);
    }
  } catch {
    // Ignore during shutdown
  }
}

/**
 * Đọc DB & xét duyệt các ngày còn tồn đọng TRƯỚC khi ghi đè lastActiveAt = now,
 * nhằm phát hiện chính xác trường hợp người dùng tắt máy trước giờ chốt sổ hôm trước.
 */
function runBackgroundEvaluation(triggerReason = 'watchdog') {
  ensureDataDir();
  const now = Date.now();
  const hb = readJsonSafe(HEARTBEAT_PATH);
  const rawDb = readJsonSafe(DB_PATH);

  if (!rawDb || !rawDb.session) {
    recordHeartbeat(now, now);
    updateTrayStatus(null, null);
    return { db: null, evaluated: false };
  }

  // Tự động tách ảnh Proof-of-Work Base64 cũ ra thư mục data/proofs/ nếu còn tồn đọng
  const extracted = extractEmbeddedProofsFromDb(rawDb);
  const cleanRawDb = extracted.db;

  // Khôi phục lastActiveAt & maxObservedAt mới nhất từ heartbeat.json nếu DB chưa kịp ghi trước lúc sập nguồn
  const hydratedDb = {
    ...cleanRawDb,
    session: {
      ...cleanRawDb.session,
      lastActiveAt: Math.max(cleanRawDb.session.lastActiveAt || 0, hb?.lastActiveAt || 0) || cleanRawDb.session.startTime || now,
      maxObservedAt: Math.max(
        cleanRawDb.session.maxObservedAt || 0,
        hb?.maxObservedAt || 0,
        cleanRawDb.session.lastActiveAt || 0
      ),
    },
  };

  isMonkModeLocked = Boolean(hydratedDb.session.isMonkModeOn);

  const config = getLawConfig(hydratedDb);
  const todayShiftStr = getShiftDateStr(
    now,
    config.workShiftMode,
    getEffectiveNightStartTime(config)
  );
  const evalRes = evaluatePendingDays(hydratedDb, todayShiftStr, now);
  lastEvaluationAt = now;

  let activeDb = evalRes.db;
  if (evalRes.changed || extracted.migratedCount > 0) {
    activeDb = {
      ...activeDb,
      session: {
        ...activeDb.session,
        lastActiveAt: now,
        maxObservedAt: Math.max(now, activeDb.session.maxObservedAt || 0),
      },
    };
    writeJsonAtomic(DB_PATH, activeDb);
    dbUpdatedAt = now;

    if (evalRes.newViolations.length > 0) {
      const offlineNote = evalRes.offlineReport?.missedDeadlineWhileOffline
        ? ' (Phát hiện tắt máy trước giờ chốt sổ)'
        : '';
      pushTrayNotification(
        `Lên Núi — Phát hiện ${evalRes.newViolations.length} vi phạm${offlineNote}`,
        evalRes.newViolations[0]?.reason || 'Bạn có ngày chưa hoàn thành nghĩa vụ Luật Núi.',
        'error'
      );
      if (activeDb.session.autoOpenOnViolation !== false && !NO_WINDOW) {
        focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
      }
    } else if (evalRes.cleanDays.length > 0) {
      pushTrayNotification(
        'Lên Núi — Chốt ngày sạch sẽ!',
        `Hoàn thành trọn vẹn ${evalRes.cleanDays.length} ngày qua. Streak hiện tại: ${activeDb.session.currentStreak} ngày.`,
        'info'
      );
    }
  }

  // Cập nhật heartbeat mới nhất SAU khi đánh giá bù xong
  recordHeartbeat(now, activeDb.session.maxObservedAt || now);

  // Kiểm tra phát hiện "Vừa đi làm về" (sau khi bật máy hoặc máy ngủ dậy giữa ca -> mở khóa)
  const gapSinceLastTickMs = lastWatchdogWallClockMs > 0 ? Math.max(0, now - lastWatchdogWallClockMs) : 0;
  lastWatchdogWallClockMs = now;
  if (activeDb.dailyWorkShiftLogs?.[todayShiftStr]) {
    suggestedReturnHome = null;
  } else {
    const returnDecision = shouldSuggestReturnHome({
      db: activeDb,
      nowMs: now,
      gapSinceLastTickMs,
      lastSuggestedShiftDate: lastSuggestedReturnDate,
      dismissedShiftDate: dismissedReturnDate,
      triggerReason,
    });
    if (returnDecision.shouldSuggest && returnDecision.info) {
      lastSuggestedReturnDate = returnDecision.info.shiftDateStr;
      suggestedReturnHome = {
        shiftDateStr: returnDecision.info.shiftDateStr,
        shiftMode: returnDecision.info.shiftMode,
        workStartTime: returnDecision.info.workStartTime,
        detectedHHMM: returnDecision.info.nowHHMM,
        detectedAtMs: now,
        estimatedWorkMins: returnDecision.info.diffMins,
      };
      pushTrayNotification(
        `🏠 Chào mừng bạn đi làm về lúc ${returnDecision.info.nowHHMM}!`,
        `Chuột phải biểu tượng Lên Núi ở khay hệ thống chọn "Xác Nhận Đã Đi Làm Về" để chốt ${formatDurationHMServer(
          returnDecision.info.diffMins
        )} (${returnDecision.info.workStartTime}→${returnDecision.info.nowHHMM}).`,
        'info'
      );
    }
  }

  // Kiểm tra nghĩa vụ hôm nay & gửi nhắc nhở trước giờ chốt sổ (30p & 10p)
  const pendingInfo = getCurrentPendingObligations(activeDb, now);
  updateTrayStatus(activeDb, pendingInfo);

  if (triggerReason === 'watchdog' && pendingInfo.findings.length > 0) {
    if (lastReminderSent.shiftDateStr !== pendingInfo.shiftDateStr) {
      lastReminderSent = { shiftDateStr: pendingInfo.shiftDateStr, thirtyMin: false, tenMin: false };
    }
    const cutoffStr = formatHHMM(pendingInfo.cutoffMs);
    const neglectFinding = pendingInfo.findings.find((f) => f.lawId === 'LAW_RITUAL_NEGLECT');
    const neglectHint = neglectFinding
      ? ` Có ${neglectFinding.neglectAtRiskItems?.length || 1} Nghi Thức ở mốc cuối (1 lần nữa không làm sẽ tính vi phạm!).`
      : '';
    if (pendingInfo.minutesLeft <= 10 && !lastReminderSent.tenMin) {
      lastReminderSent.tenMin = true;
      lastReminderSent.thirtyMin = true;
      pushTrayNotification(
        `KHẨN: Còn ${pendingInfo.minutesLeft} phút trước giờ chốt (${cutoffStr})!`,
        `Vẫn còn ${pendingInfo.findings.length} mục Luật Núi chưa hoàn thành.${neglectHint} Hoàn thành ngay kẻo mất Streak!`,
        'warning'
      );
    } else if (pendingInfo.minutesLeft <= 30 && !lastReminderSent.thirtyMin) {
      lastReminderSent.thirtyMin = true;
      pushTrayNotification(
        `Nhắc nhở: Còn ${pendingInfo.minutesLeft} phút đến giờ chốt (${cutoffStr})`,
        `Bạn còn ${pendingInfo.findings.length} mục chưa xong hôm nay.${neglectHint}`,
        'warning'
      );
    }
  }

  // Nhắc đúng khung giờ Lịch Trình AI & Khóa cứng 1 tiếng trước giờ đi làm
  if (triggerReason === 'watchdog' && Array.isArray(activeDb?.climbingSchedulePlan?.days)) {
    if (lastScheduleNotified.shiftDateStr !== todayShiftStr) {
      lastScheduleNotified = { shiftDateStr: todayShiftStr, notifiedKeys: new Set() };
    }
    const [sy, sm, sd] = todayShiftStr.split('-').map(Number);
    const shiftDow = new Date(sy, sm - 1, sd, 12).getDay();
    const todaySchedule = activeDb.climbingSchedulePlan.days.find((d) => d.dayOfWeek === shiftDow);
    if (todaySchedule && Array.isArray(todaySchedule.slots)) {
      const nowDate = new Date(now);
      const nowMins = nowDate.getHours() * 60 + nowDate.getMinutes();
      for (const slot of todaySchedule.slots) {
        if (!slot || !slot.id || !slot.startTime) continue;
        if (lastScheduleNotified.notifiedKeys.has(slot.id)) continue;
        const parts = String(slot.startTime).split(':').map(Number);
        if (parts.length !== 2 || !Number.isFinite(parts[0]) || !Number.isFinite(parts[1])) continue;
        const startMins = parts[0] * 60 + parts[1];
        if (slot.kind === 'CLIMB' && nowMins >= startMins - 5 && nowMins <= startMins + 2) {
          lastScheduleNotified.notifiedKeys.add(slot.id);
          pushTrayNotification(
            `⏰ Sắp tới giờ leo núi (${slot.startTime}–${slot.endTime})`,
            `${slot.title}${slot.suggestedTask ? ` — ${slot.suggestedTask}` : ''}`,
            'info'
          );
        } else if (slot.kind === 'PREP_WORK' && nowMins >= startMins - 2 && nowMins <= startMins + 3) {
          lastScheduleNotified.notifiedKeys.add(slot.id);
          pushTrayNotification(
            `🎒 KHÓA CỨNG 1 TIẾNG ĐI LÀM (${slot.startTime}–${slot.endTime})`,
            'Dừng leo núi ngay! Ăn uống, chuẩn bị tư trang và di chuyển đi làm đúng giờ.',
            'warning'
          );
        }
      }
    }
  }

  // Kiểm tra Nhắc Vào Pomodoro Chủ Động sau khi đã đánh dấu tan ca / đi làm về
  if (triggerReason === 'watchdog') {
    const isPomoRunningNow = Boolean(
      livePomodoroTrayState?.active &&
        livePomodoroTrayState?.running &&
        now - (livePomodoroTrayState?.updatedAt || 0) < 90_000
    );
    if (isPomoRunningNow) {
      lastPomoActivityAtMs = now;
      clearPomoReminderFloatingPopup();
    } else {
      const idleStatus = evaluatePomoIdleReminderStatus({
        db: activeDb,
        nowMs: now,
        isPomoRunning: false,
        lastActivityOverrideMs: lastPomoActivityAtMs,
        lastRemindedAtMs: lastPomoIdleRemindedAtMs,
        fallbackStartMs: SERVER_BOOT_AT_MS,
      });
      if (idleStatus.shouldTriggerNow) {
        lastPomoIdleRemindedAtMs = now;
        const pomoCfg = getPomoIdleReminderConfig(activeDb);
        const title = `Đã ${Math.max(1, idleStatus.idleMins)} phút chưa bật Pomodoro!`;
        const body =
          'Sau tan ca bạn chưa chạy Pomodoro — Quỹ Thời Gian đang tính là lãng phí. Vào Công Phá / Việc Vặt bật Pomodoro ngay hoặc ghi bù!';
        if (pomoCfg.showDesktopFloatingPopup !== false) {
          pushPomoReminderFloatingPopup(title, body, pomoCfg.playSoundAlert !== false);
        } else {
          pushTrayNotification(`⏱️ ${title}`, body, 'warning');
        }
      }
    }
  }

  return { db: activeDb, evaluated: evalRes.changed, evalRes };
}

async function getWindowsAutoStartStatus() {
  if (SKIP_OS_SIDE_EFFECTS) {
    return {
      ok: true,
      enabled: mockAutoStartEnabled,
      command: `wscript.exe "${START_BG_VBS}"`,
      scriptPath: START_BG_VBS,
      simulated: true,
    };
  }
  const ps = `
$val = (Get-ItemProperty -Path '${REGISTRY_RUN_KEY}' -Name '${REGISTRY_VALUE_NAME}' -ErrorAction SilentlyContinue).'${REGISTRY_VALUE_NAME}'
if ($val) { Write-Output $val }
`;
  const res = await runPowerShell(ps);
  const currentCmd = res.stdout || '';
  return {
    ok: res.ok,
    enabled: Boolean(currentCmd),
    command: currentCmd || `wscript.exe "${START_BG_VBS}"`,
    scriptPath: START_BG_VBS,
  };
}

async function setWindowsAutoStart(enabled) {
  const commandStr = `wscript.exe "${START_BG_VBS}"`;
  if (SKIP_OS_SIDE_EFFECTS) {
    mockAutoStartEnabled = Boolean(enabled);
    return {
      ok: true,
      enabled: mockAutoStartEnabled,
      command: commandStr,
      scriptPath: START_BG_VBS,
      simulated: true,
    };
  }

  const escapedCmd = commandStr.replace(/'/g, "''");
  const ps = enabled
    ? `
New-Item -Path '${REGISTRY_RUN_KEY}' -Force | Out-Null
Set-ItemProperty -Path '${REGISTRY_RUN_KEY}' -Name '${REGISTRY_VALUE_NAME}' -Value '${escapedCmd}' -Force
Write-Output 'ENABLED'
`
    : `
Remove-ItemProperty -Path '${REGISTRY_RUN_KEY}' -Name '${REGISTRY_VALUE_NAME}' -ErrorAction SilentlyContinue
Write-Output 'DISABLED'
`;
  const res = await runPowerShell(ps);
  return {
    ok: res.ok,
    enabled: Boolean(enabled) && res.ok,
    command: commandStr,
    scriptPath: START_BG_VBS,
    reason: res.ok ? undefined : res.stderr || 'Không thể cập nhật Registry Windows.',
  };
}

async function setWindowsWallpaper(imagePath) {
  const escaped = imagePath.replace(/'/g, "''");
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WallpaperSetter {
    [DllImport("user32.dll", CharSet = CharSet.Auto)]
    public static extern int SystemParametersInfo(int uAction, int uParam, string lpvParam, int fuWinIni);
}
"@
[WallpaperSetter]::SystemParametersInfo(20, 0, '${escaped}', 3) | Out-Null
Write-Output "OK"
`;
  return await runPowerShell(psScript);
}

async function backupCurrentWallpaperIfNeeded() {
  ensureDataDir();
  if (fs.existsSync(WALLPAPER_BACKUP_META)) {
    return JSON.parse(fs.readFileSync(WALLPAPER_BACKUP_META, 'utf-8'));
  }
  const psScript = `(Get-ItemProperty -Path 'HKCU:\\Control Panel\\Desktop' -Name WallPaper -ErrorAction SilentlyContinue).WallPaper`;
  const res = await runPowerShell(psScript);
  const currentPath = res.stdout;
  let backupCopyPath = null;
  if (currentPath && fs.existsSync(currentPath)) {
    const ext = path.extname(currentPath) || '.jpg';
    backupCopyPath = path.join(DATA_DIR, `original-wallpaper-backup${ext}`);
    try {
      fs.copyFileSync(currentPath, backupCopyPath);
    } catch {
      backupCopyPath = currentPath;
    }
  }
  const meta = {
    originalPath: currentPath || '',
    backupCopyPath: backupCopyPath || currentPath || '',
    backedUpAt: Date.now(),
  };
  writeJsonAtomic(WALLPAPER_BACKUP_META, meta);
  return meta;
}

async function restoreOriginalWallpaper() {
  ensureDataDir();
  if (!fs.existsSync(WALLPAPER_BACKUP_META)) {
    return { ok: false, reason: 'Chưa có bản sao lưu hình nền mới.' };
  }
  try {
    const meta = JSON.parse(fs.readFileSync(WALLPAPER_BACKUP_META, 'utf-8'));
    const target =
      meta.backupCopyPath && fs.existsSync(meta.backupCopyPath)
        ? meta.backupCopyPath
        : meta.originalPath;
    if (target && fs.existsSync(target)) {
      await setWindowsWallpaper(target);
      return { ok: true, restoredPath: target };
    }
    return { ok: false, reason: 'Không tìm thấy file hình nền gốc.' };
  } catch (err) {
    return { ok: false, reason: String(err) };
  }
}

async function captureDesktopScreenViaPS() {
  ensureDataDir();
  const escaped = SCREEN_CAPTURE_PATH.replace(/'/g, "''");
  const psScript = `
Add-Type -AssemblyName System.Windows.Forms
Add-Type -AssemblyName System.Drawing
$bounds = [System.Windows.Forms.Screen]::PrimaryScreen.Bounds
$bmp = New-Object System.Drawing.Bitmap $bounds.Width, $bounds.Height
$graphics = [System.Drawing.Graphics]::FromImage($bmp)
$graphics.CopyFromScreen($bounds.Location, [System.Drawing.Point]::Empty, $bounds.Size)
$bmp.Save('${escaped}', [System.Drawing.Imaging.ImageFormat]::Png)
$graphics.Dispose()
$bmp.Dispose()
Write-Output "SAVED"
`;
  const res = await runPowerShell(psScript);
  if (res.ok && fs.existsSync(SCREEN_CAPTURE_PATH)) {
    const buf = fs.readFileSync(SCREEN_CAPTURE_PATH);
    return `data:image/png;base64,${buf.toString('base64')}`;
  }
  return null;
}

async function setAppWindowTopMost(topMost) {
  const flag = topMost ? '-1' : '-2';
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinTopMost {
    [DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
}
"@
$procs = Get-Process | Where-Object { $_.MainWindowTitle -like "*LÊN NÚI*" -or $_.MainWindowTitle -like "*ASCEND THE MOUNTAIN*" }
foreach ($p in $procs) {
  if ($p.MainWindowHandle -ne 0) {
    [WinTopMost]::SetWindowPos($p.MainWindowHandle, [IntPtr]${flag}, 0, 0, 0, 0, 0x0001 -bor 0x0002 -bor 0x0040) | Out-Null
    if (${topMost ? '$true' : '$false'}) {
      [WinTopMost]::SetForegroundWindow($p.MainWindowHandle) | Out-Null
    }
  }
}
`;
  await runPowerShell(psScript);
}

async function tryFocusExistingAppWindow(preferElectronOnly = false) {
  const procFilter = preferElectronOnly
    ? `$_.ProcessName -eq 'electron' -and ($_.MainWindowTitle -like "*Lên Núi*" -or $_.MainWindowTitle -like "*LÊN NÚI*" -or $_.MainWindowTitle -like "*ASCEND THE MOUNTAIN*")`
    : `$_.MainWindowTitle -like "*Lên Núi*" -or $_.MainWindowTitle -like "*LÊN NÚI*" -or $_.MainWindowTitle -like "*ASCEND THE MOUNTAIN*" -or $_.MainWindowTitle -like "*Flow vượt giờ*"`;
  const psScript = `
Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public class WinFocus {
    [DllImport("user32.dll")]
    public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
    [DllImport("user32.dll")]
    public static extern bool SetForegroundWindow(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool BringWindowToTop(IntPtr hWnd);
    [DllImport("user32.dll")]
    public static extern bool SetWindowPos(IntPtr hWnd, IntPtr hWndInsertAfter, int X, int Y, int cx, int cy, uint uFlags);
}
"@
$procs = Get-Process | Where-Object { ${procFilter} }
foreach ($p in $procs) {
  if ($p.MainWindowHandle -ne 0) {
    $h = $p.MainWindowHandle
    [WinFocus]::ShowWindow($h, 9) | Out-Null
    [WinFocus]::SetWindowPos($h, [IntPtr](-1), 0, 0, 0, 0, 0x0003) | Out-Null
    [WinFocus]::SetWindowPos($h, [IntPtr](-2), 0, 0, 0, 0, 0x0003) | Out-Null
    [WinFocus]::BringWindowToTop($h) | Out-Null
    [WinFocus]::SetForegroundWindow($h) | Out-Null
    Write-Output "FOCUSED"
    exit 0
  }
}
Write-Output "NONE"
`;
  const res = await runPowerShell(psScript);
  return res.ok && res.stdout.includes('FOCUSED');
}

function findElectronExecutable() {
  if (process.env.LEN_NUI_USE_BROWSER_HOST === '1') return null;
  const candidate = path.join(ROOT, 'node_modules', 'electron', 'dist', 'electron.exe');
  if (fs.existsSync(candidate)) return candidate;
  return null;
}

const STREAM_PROCESS_NAMES = new Set([
  'obs64',
  'obs32',
  'obs',
  'streamlabs obs',
  'streamlabs',
  'discord',
  'discordptb',
  'discordcanary',
  'zoom',
  'teams',
  'ms-teams',
  'webex',
  'ciscowebexstart',
  'bdcam',
  'bandicam',
  'camtasia',
  'camrecorder',
  'loom',
  'xsplit',
  'xsplit.core',
  'action',
  'screenrec',
  'fraps',
  'nvidia broadcast',
  'skype',
  'obs-ffmpeg-mux',
]);

const STREAM_TITLE_REGEX =
  /(google meet|\bmeet\s*[-–]|discord|zoom meeting|microsoft teams|studystream|study together|obs\s+\d|streamlabs|twitch|youtube studio|streamyard|restream|screen\s*shar|chia sẻ màn hình|đang ghi hình|live\s*stream)/i;

let cachedStreamShieldProbe = { checkedAt: 0, detectedApps: [] };

export function classifyStreamAppsFromProcessList(procList) {
  const detected = [];
  const seen = new Set();
  for (const p of Array.isArray(procList) ? procList : []) {
    const pName = String(p?.ProcessName || '').trim();
    const pLower = pName.toLowerCase();
    const title = String(p?.MainWindowTitle || '').trim();
    if (!pLower) continue;
    // Never falsely trigger on our own app window
    if (/lên núi|ascend the mountain/i.test(title)) continue;

    let reason = '';
    if (STREAM_PROCESS_NAMES.has(pLower)) {
      reason = `Ứng dụng live stream / họp nhóm (${pName})`;
    } else if (title && STREAM_TITLE_REGEX.test(title)) {
      reason = `Cửa sổ họp / live stream ("${title.slice(0, 48)}")`;
    }
    if (reason) {
      const key = `${pLower}:${title.slice(0, 30)}`;
      if (!seen.has(key)) {
        seen.add(key);
        detected.push({ processName: pName, title, reason });
      }
    }
  }
  return detected;
}

async function detectActiveStreamApps(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && now - cachedStreamShieldProbe.checkedAt < 3500) {
    return cachedStreamShieldProbe.detectedApps;
  }
  if (SKIP_OS_SIDE_EFFECTS || process.platform !== 'win32') {
    cachedStreamShieldProbe = { checkedAt: now, detectedApps: [] };
    return [];
  }
  // Query ALL processes (not just MainWindowTitle != "") so tray/minimized Discord, OBS, Zoom, Teams are ALWAYS detected!
  const ps = `Get-Process | Select-Object ProcessName, MainWindowTitle | ConvertTo-Json -Compress`;
  const out = await runPowerShell(ps);
  let apps = [];
  if (out.ok && out.stdout) {
    try {
      const parsed = JSON.parse(out.stdout);
      apps = classifyStreamAppsFromProcessList(Array.isArray(parsed) ? parsed : [parsed]);
    } catch {
      apps = [];
    }
  }
  cachedStreamShieldProbe = { checkedAt: now, detectedApps: apps };
  return apps;
}

function findNativeAppHostExecutable() {
  const candidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'),
  ];
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  return null;
}

async function cleanupOrphanedAppProfileProcesses() {
  if (SKIP_OS_SIDE_EFFECTS || process.platform !== 'win32') return false;
  const profileLeaf = path.basename(PROFILE_DIR).replace(/'/g, "''");
  const psScript = `
$cutoff = (Get-Date).AddSeconds(-4)
$targets = Get-CimInstance Win32_Process -Filter "Name='chrome.exe' OR Name='msedge.exe'" -ErrorAction SilentlyContinue | Where-Object {
  $_.CommandLine -like "*${profileLeaf}*" -and $_.CommandLine -notlike "*--type=*" -and $_.CreationDate -lt $cutoff
}
if ($targets) {
  $killed = $false
  foreach ($t in $targets) {
    $gp = Get-Process -Id $t.ProcessId -ErrorAction SilentlyContinue
    if ($gp -and $gp.MainWindowHandle -eq 0) {
      Stop-Process -Id $t.ProcessId -Force -ErrorAction SilentlyContinue
      $killed = $true
    }
  }
  if ($killed) { Write-Output "KILLED_ORPHAN" }
}
`;
  const res = await runPowerShell(psScript);
  return Boolean(res.ok && res.stdout.includes('KILLED_ORPHAN'));
}

async function focusOrLaunchDesktopWindow(url = `http://127.0.0.1:${actualPort}`) {
  if (NO_WINDOW) return;
  ensureDataDir();

  const electronExe = findElectronExecutable();
  const focused = await tryFocusExistingAppWindow(Boolean(electronExe));
  if (focused) {
    logDaemon('Focused existing desktop window');
    return;
  }

  // Prefer Electron Native Host when available so Windows Kernel Stream Shield (WDA_EXCLUDEFROMCAPTURE) works natively!
  if (electronExe) {
    console.log(`[LÊN NÚI DESKTOP] Đang mở cửa sổ Electron Native (hỗ trợ Lá Chắn Live Stream OS) tại: ${url}`);
    logDaemon(`Launching Electron native window (${url})`);
    try {
      const child = spawn(electronExe, [ROOT], {
        cwd: ROOT,
        detached: true,
        stdio: 'ignore',
        env: {
          ...process.env,
          LEN_NUI_SERVER_URL: url,
        },
      });
      child.unref();
      return;
    } catch (err) {
      logDaemon(`Electron launch warning (${String(err)}), falling back to browser host`);
    }
  }

  // If a headless/windowless instance is holding desktop-window-profile lockfile without any window, clear it first
  const cleanedOrphan = await cleanupOrphanedAppProfileProcesses();
  if (cleanedOrphan) {
    await new Promise((r) => setTimeout(r, 400));
  }

  const hostExe = findNativeAppHostExecutable();
  if (hostExe) {
    console.log(`[LÊN NÚI DESKTOP] Đang mở cửa sổ Desktop App tại: ${url}`);
    logDaemon(`Launching desktop window via ${path.basename(hostExe)} (${url})`);

    if (process.platform === 'win32') {
      const escPs = (v) => `'${String(v).replace(/'/g, "''")}'`;
      const argLine = [
        `--app=${url}`,
        `"--user-data-dir=${PROFILE_DIR}"`,
        '--window-size=1440,920',
        '--no-first-run',
        '--no-default-browser-check',
      ].join(' ');
      const psLaunch = `Start-Process -FilePath ${escPs(hostExe)} -ArgumentList ${escPs(argLine)} -WorkingDirectory ${escPs(ROOT)} -WindowStyle Normal`;
      const launched = await runPowerShell(psLaunch);
      if (launched.ok) return;
      logDaemon(`Start-Process launch failed (${launched.stderr || 'unknown'}), falling back to spawn`);
    }

    const child = spawn(
      hostExe,
      [
        `--app=${url}`,
        `--user-data-dir=${PROFILE_DIR}`,
        '--window-size=1440,920',
        '--no-first-run',
        '--no-default-browser-check',
      ],
      {
        cwd: ROOT,
        detached: true,
        stdio: 'ignore',
      }
    );
    child.unref();
    return;
  }

  logDaemon(`Launching URL via default browser (${url})`);
  await runPowerShell(`Start-Process "${url}"`);
}

function isTrayHelperAlive() {
  return Boolean(
    process.platform === 'win32' &&
      !NO_TRAY &&
      !SKIP_OS_SIDE_EFFECTS &&
      trayChild &&
      !trayChild.killed &&
      trayChild.exitCode === null
  );
}

function startTrayHelper(port) {
  if (NO_TRAY || SKIP_OS_SIDE_EFFECTS || process.platform !== 'win32') return;
  if (!fs.existsSync(TRAY_PS1_PATH)) return;
  if (isTrayHelperAlive()) return;

  try {
    const child = spawn(
      'powershell.exe',
      [
        '-NoProfile',
        '-NonInteractive',
        '-ExecutionPolicy',
        'Bypass',
        '-WindowStyle',
        'Hidden',
        '-File',
        TRAY_PS1_PATH,
        '-ServerUrl',
        `http://127.0.0.1:${port}`,
        '-DataDir',
        DATA_DIR,
        '-ParentPid',
        String(process.pid),
      ],
      {
        cwd: ROOT,
        detached: false,
        windowsHide: true,
        stdio: ['ignore', 'ignore', 'pipe'],
      }
    );
    trayChild = child;
    let errBuf = '';
    if (child.stderr) {
      child.stderr.on('data', (chunk) => {
        if (errBuf.length < 2000) errBuf += String(chunk);
      });
    }
    child.on('exit', (code, signal) => {
      if (trayChild === child) trayChild = null;
      logDaemon(
        `Tray helper exited (code=${code}, signal=${signal})${
          errBuf.trim() ? `: ${errBuf.trim().slice(0, 400)}` : ''
        }`
      );
    });
    child.on('error', (err) => {
      if (trayChild === child) trayChild = null;
      logDaemon(`Tray helper spawn error: ${err?.message || err}`);
    });
    logDaemon(`Started tray-helper.ps1 (PID ${child.pid})`);
  } catch (err) {
    console.warn('[LÊN NÚI DAEMON] Không thể khởi tạo Tray Icon:', err);
  }
}

function stopTrayHelper() {
  if (trayChild && !trayChild.killed) {
    try {
      trayChild.kill();
    } catch {
      // Ignore
    }
    trayChild = null;
  }
}

function readJsonBody(req, maxBytes = 35 * 1024 * 1024) {
  return new Promise((resolve) => {
    const chunks = [];
    let totalBytes = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      if (tooLarge) return;
      totalBytes += chunk.length;
      if (totalBytes > maxBytes) {
        tooLarge = true;
        resolve({ __payloadTooLarge: true });
        return;
      }
      chunks.push(chunk);
    });
    req.on('error', () => {
      if (!tooLarge) resolve({});
    });
    req.on('end', () => {
      if (tooLarge) return;
      try {
        const raw = Buffer.concat(chunks).toString('utf-8');
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function getExistingDaemonInfo(port) {
  return new Promise((resolve) => {
    const req = http.get(`http://127.0.0.1:${port}/api/daemon/status`, { timeout: 1200 }, (res) => {
      let body = '';
      res.on('data', (chunk) => {
        body += chunk;
      });
      res.on('end', () => {
        try {
          const parsed = JSON.parse(body);
          resolve({
            running: Boolean(res.statusCode === 200 && parsed?.ok),
            serverVersion: typeof parsed?.serverVersion === 'string' ? parsed.serverVersion : '',
            pid: parsed?.pid || null,
          });
        } catch {
          resolve({ running: false, serverVersion: '', pid: null });
        }
      });
    });
    req.on('error', () => resolve({ running: false, serverVersion: '', pid: null }));
    req.on('timeout', () => {
      req.destroy();
      resolve({ running: false, serverVersion: '', pid: null });
    });
  });
}

async function checkExistingDaemon(port) {
  const info = await getExistingDaemonInfo(port);
  return info.running;
}

function sendPostToDaemon(port, endpoint) {
  return new Promise((resolve) => {
    const req = http.request(
      `http://127.0.0.1:${port}${endpoint}`,
      { method: 'POST', timeout: 2000, headers: { 'Content-Length': '0' } },
      (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      }
    );
    req.on('error', () => resolve(false));
    req.on('timeout', () => {
      req.destroy();
      resolve(false);
    });
    req.end();
  });
}

function decodeHtmlEntitiesSafe(str) {
  if (!str) return '';
  return String(str)
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      try {
        return String.fromCodePoint(parseInt(hex, 16));
      } catch {
        return '';
      }
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      try {
        return String.fromCodePoint(parseInt(dec, 10));
      } catch {
        return '';
      }
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function isPrivateOrBlockedHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (
    h === 'localhost' ||
    h === '0.0.0.0' ||
    h === '::1' ||
    h.endsWith('.local') ||
    h.endsWith('.internal') ||
    h.endsWith('.localhost')
  ) {
    return true;
  }
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) {
    return true;
  }
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) {
    return true;
  }
  if (/^(fc|fd|fe80)/i.test(h)) return true;
  return false;
}

function extractMetaTagContent(html, attrName, attrVal) {
  const escaped = attrVal.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const p1 = new RegExp(
    `<meta[^>]*\\b${attrName}=["']${escaped}["'][^>]*\\bcontent=["']([^"']+)["'][^>]*>`,
    'i'
  );
  const m1 = html.match(p1);
  if (m1?.[1]) return decodeHtmlEntitiesSafe(m1[1]);
  const p2 = new RegExp(
    `<meta[^>]*\\bcontent=["']([^"']+)["'][^>]*\\b${attrName}=["']${escaped}["'][^>]*>`,
    'i'
  );
  const m2 = html.match(p2);
  if (m2?.[1]) return decodeHtmlEntitiesSafe(m2[1]);
  return '';
}

async function fetchSafeLinkPreview(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { ok: false };
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) {
      return { ok: false };
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    let html = '';
    let finalUrl = parsed.href;
    try {
      const response = await fetch(parsed.href, {
        method: 'GET',
        redirect: 'follow',
        signal: controller.signal,
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
          Accept: 'text/html,application/xhtml+xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7',
        },
      });
      if (!response.ok) return { ok: false };
      finalUrl = response.url || parsed.href;
      try {
        const finalParsed = new URL(finalUrl);
        if (isPrivateOrBlockedHost(finalParsed.hostname)) return { ok: false };
      } catch {
        return { ok: false };
      }
      const ct = (response.headers.get('content-type') || '').toLowerCase();
      if (ct && !ct.includes('text/html') && !ct.includes('application/xhtml')) {
        return { ok: false };
      }
      if (response.body && typeof response.body.getReader === 'function') {
        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let bytes = 0;
        const MAX_BYTES = 350 * 1024;
        while (bytes < MAX_BYTES) {
          const { done, value } = await reader.read();
          if (done || !value) break;
          bytes += value.byteLength;
          html += decoder.decode(value, { stream: true });
          if (html.includes('</head>')) break;
        }
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
      } else {
        html = (await response.text()).slice(0, 350000);
      }
    } finally {
      clearTimeout(timer);
    }

    if (!html) return { ok: false };

    let title =
      extractMetaTagContent(html, 'property', 'og:title') ||
      extractMetaTagContent(html, 'name', 'twitter:title') ||
      '';
    if (!title) {
      const tm = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
      if (tm?.[1]) title = decodeHtmlEntitiesSafe(tm[1]);
    }
    if (/^(facebook|log in or sign up to view|đăng nhập hoặc đăng ký để xem|tiktok - make your day|instagram)$/i.test(title)) {
      title = '';
    }
    if (title.length > 220) title = `${title.slice(0, 217)}...`;

    let description =
      extractMetaTagContent(html, 'property', 'og:description') ||
      extractMetaTagContent(html, 'name', 'twitter:description') ||
      extractMetaTagContent(html, 'name', 'description') ||
      '';
    if (description.length > 320) description = `${description.slice(0, 317)}...`;

    let thumbnailUrl =
      extractMetaTagContent(html, 'property', 'og:image') ||
      extractMetaTagContent(html, 'name', 'twitter:image') ||
      '';
    if (thumbnailUrl) {
      try {
        const resolved = new URL(thumbnailUrl, finalUrl);
        thumbnailUrl =
          resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.href : '';
      } catch {
        thumbnailUrl = '';
      }
    }

    const ok = Boolean(title || description || thumbnailUrl);
    return {
      ok,
      title: title || undefined,
      description: description || undefined,
      thumbnailUrl: thumbnailUrl || undefined,
    };
  } catch {
    return { ok: false };
  }
}

const ALLOWED_TRANSLATE_TARGETS = new Set(['vi', 'zh-CN', 'en', 'ja', 'ko']);
const ALLOWED_TRANSLATE_SOURCES = new Set(['auto', 'vi', 'zh-CN', 'en', 'ja', 'ko']);

function normalizeDetectedLangServer(raw) {
  if (!raw) return undefined;
  const lower = String(raw).trim().toLowerCase();
  if (lower === 'vi' || lower.startsWith('vi-')) return 'vi';
  if (lower === 'zh' || lower.startsWith('zh-')) return 'zh-CN';
  if (lower === 'en' || lower.startsWith('en-')) return 'en';
  if (lower === 'ja' || lower.startsWith('ja-')) return 'ja';
  if (lower === 'ko' || lower.startsWith('ko-')) return 'ko';
  return undefined;
}

function nfcStr(v) {
  return typeof v === 'string' ? v.normalize('NFC') : '';
}

async function translateTextViaDaemon(rawText, rawSourceLang, rawTargetLang) {
  const text = String(rawText || '').trim().slice(0, 5000);
  if (!text) {
    return { ok: false, translatedText: '', error: 'Chưa có văn bản để dịch.' };
  }
  const sl = ALLOWED_TRANSLATE_SOURCES.has(rawSourceLang) ? rawSourceLang : 'auto';
  const tl = ALLOWED_TRANSLATE_TARGETS.has(rawTargetLang) ? rawTargetLang : 'vi';

  const gtxUrl = new URL('https://translate.googleapis.com/translate_a/single');
  gtxUrl.searchParams.set('client', 'gtx');
  gtxUrl.searchParams.set('sl', sl);
  gtxUrl.searchParams.set('tl', tl);
  gtxUrl.searchParams.set('hl', 'vi');
  for (const dt of ['t', 'bd', 'rm', 'at', 'qca', 'md', 'ex']) {
    gtxUrl.searchParams.append('dt', dt);
  }
  gtxUrl.searchParams.set('dj', '1');

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 7000);
  try {
    const response = await fetch(gtxUrl.toString(), {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
      },
      body: new URLSearchParams({ q: text }).toString(),
    });
    if (!response.ok) {
      throw new Error(`Google GTX HTTP ${response.status}`);
    }
    const raw = await response.json();
    const sentences = Array.isArray(raw?.sentences) ? raw.sentences : [];
    const translatedText = sentences
      .filter((s) => typeof s?.trans === 'string')
      .map((s) => nfcStr(s.trans))
      .join('')
      .trim();

    const sourceTranslit =
      sentences
        .filter((s) => typeof s?.src_translit === 'string' && s.src_translit.trim())
        .map((s) => nfcStr(s.src_translit).trim())
        .join(' ') || undefined;

    const targetTranslit =
      sentences
        .filter((s) => typeof s?.translit === 'string' && s.translit.trim())
        .map((s) => nfcStr(s.translit).trim())
        .join(' ') || undefined;

    const detectedSourceLang = normalizeDetectedLangServer(raw?.src);

    let spellSuggestion;
    if (typeof raw?.spell?.spell_res === 'string' && raw.spell.spell_res.trim()) {
      const cleaned = nfcStr(raw.spell.spell_res).replace(/<[^>]+>/g, '').trim();
      if (cleaned) spellSuggestion = cleaned;
    }

    const alternatives = [];
    if (Array.isArray(raw?.alternative_translations) && raw.alternative_translations.length === 1) {
      const alts = raw.alternative_translations[0]?.alternative;
      if (Array.isArray(alts)) {
        for (const a of alts) {
          const w = nfcStr(a?.word_postproc).trim();
          if (w && w !== translatedText && !alternatives.includes(w)) {
            alternatives.push(w);
          }
        }
      }
    }

    const dict = [];
    if (Array.isArray(raw?.dict)) {
      for (const grp of raw.dict.slice(0, 6)) {
        const pos = nfcStr(grp?.pos).trim();
        const terms = Array.isArray(grp?.terms)
          ? grp.terms.map((t) => nfcStr(t).trim()).filter(Boolean)
          : [];
        const entries = Array.isArray(grp?.entry)
          ? grp.entry
              .slice(0, 10)
              .map((e) => ({
                word: nfcStr(e?.word).trim(),
                reverseTranslations: Array.isArray(e?.reverse_translation)
                  ? e.reverse_translation
                      .slice(0, 5)
                      .map((r) => nfcStr(r).trim())
                      .filter(Boolean)
                  : [],
              }))
              .filter((e) => e.word.length > 0)
          : [];
        if (pos || entries.length > 0 || terms.length > 0) {
          dict.push({ pos: pos || 'Nghĩa khác', terms, entries });
        }
      }
    }

    const definitions = [];
    if (Array.isArray(raw?.definitions)) {
      for (const grp of raw.definitions.slice(0, 4)) {
        const pos = nfcStr(grp?.pos).trim();
        const entries = Array.isArray(grp?.entry)
          ? grp.entry
              .slice(0, 4)
              .map((e) => ({
                gloss: nfcStr(e?.gloss).trim(),
                example: typeof e?.example === 'string' ? nfcStr(e.example).trim() : undefined,
              }))
              .filter((e) => e.gloss.length > 0)
          : [];
        if (entries.length > 0) {
          definitions.push({ pos: pos || 'Định nghĩa', entries });
        }
      }
    }

    const examples = [];
    if (Array.isArray(raw?.examples?.example)) {
      for (const ex of raw.examples.example.slice(0, 6)) {
        const txt = nfcStr(ex?.text).trim();
        if (txt && !examples.includes(txt)) examples.push(txt);
      }
    }

    return {
      ok: translatedText.length > 0,
      translatedText,
      detectedSourceLang,
      sourceTranslit,
      targetTranslit,
      spellSuggestion,
      alternatives: alternatives.length > 0 ? alternatives.slice(0, 5) : undefined,
      dict: dict.length > 0 ? dict : undefined,
      definitions: definitions.length > 0 ? definitions : undefined,
      examples: examples.length > 0 ? examples : undefined,
      engine: 'google',
    };
  } catch {
    // Graceful fallback to MyMemory when Google GTX fails
    try {
      const mmSl = sl === 'auto' ? (tl === 'vi' ? 'en' : 'vi') : sl;
      const mmUrl = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
        text.slice(0, 500)
      )}&langpair=${encodeURIComponent(`${mmSl}|${tl}`)}`;
      const r2 = await fetch(mmUrl, { signal: AbortSignal.timeout(5000) });
      if (r2.ok) {
        const j2 = await r2.json();
        const tr2 = nfcStr(j2?.responseData?.translatedText).trim();
        if (tr2) {
          return {
            ok: true,
            translatedText: tr2,
            detectedSourceLang: normalizeDetectedLangServer(mmSl),
            engine: 'mymemory',
          };
        }
      }
    } catch {
      // Ignore fallback error
    }
    return {
      ok: false,
      translatedText: '',
      error: 'Không kết nối được máy chủ dịch. Vui lòng kiểm tra mạng Internet.',
    };
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGoogleTtsBuffer(rawLang, rawQuery) {
  const tl = ALLOWED_TRANSLATE_TARGETS.has(rawLang) ? rawLang : 'vi';
  const q = String(rawQuery || '').trim().slice(0, 200);
  if (!q) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&client=gtx&tl=${encodeURIComponent(
      tl
    )}&q=${encodeURIComponent(q)}`;
    const response = await fetch(ttsUrl, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36',
        Referer: 'https://translate.google.com/',
      },
    });
    if (!response.ok) return null;
    const arrBuf = await response.arrayBuffer();
    return Buffer.from(arrBuf);
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.glb': 'model/gltf-binary',
  '.gltf': 'model/gltf+json',
  '.wasm': 'application/wasm',
};

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url || '/', `http://127.0.0.1:${actualPort}`);
  const pathname = urlObj.pathname;

  if (pathname.startsWith('/api/')) {
    const reqOrigin = req.headers.origin;
    const isExtensionBridgeReadRoute =
      pathname === '/api/vault-bridge/status' || pathname === '/api/vault-bridge/match';
    const originAllowed = isExtensionBridgeReadRoute
      ? isAllowedVaultBridgeOrigin(reqOrigin)
      : isAllowedLocalOrigin(reqOrigin);

    if (reqOrigin && !originAllowed) {
      res.statusCode = 403;
      res.setHeader('Content-Type', 'application/json; charset=utf-8');
      res.end(
        JSON.stringify({
          ok: false,
          error: 'Forbidden cross-origin request to local daemon API.',
        })
      );
      return;
    }
    if (reqOrigin && originAllowed) {
      res.setHeader('Access-Control-Allow-Origin', reqOrigin);
      res.setHeader('Vary', 'Origin');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      isExtensionBridgeReadRoute ? 'Content-Type, X-Vault-Bridge-Token' : 'Content-Type'
    );
    if (req.method === 'OPTIONS') {
      res.writeHead(204);
      res.end();
      return;
    }
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    /* --- SECURE PASSWORD VAULT BRIDGE & STDIN AUTO-TYPE ROUTES --- */
    if (pathname.startsWith('/api/vault-bridge/')) {
      // Auto-expire volatile RAM session whenever TTL elapses
      if (
        vaultBridgeRamSession.unlocked &&
        vaultBridgeRamSession.expiresAtMs > 0 &&
        Date.now() > vaultBridgeRamSession.expiresAtMs
      ) {
        clearVaultBridgeRam();
      }

      if (pathname === '/api/vault-bridge/status' && req.method === 'GET') {
        const token = req.headers['x-vault-bridge-token'];
        if (!verifyVaultBridgeToken(token)) {
          res.statusCode = 401;
          res.end(JSON.stringify({ ok: false, error: 'Sai hoặc thiếu Mã Ghép Nối (Pairing Token).' }));
          return;
        }
        res.end(
          JSON.stringify({
            ok: true,
            paired: true,
            unlocked: vaultBridgeRamSession.unlocked,
            syncedCount: vaultBridgeRamSession.unlocked ? vaultBridgeRamSession.entries.length : 0,
            expiresAtMs: vaultBridgeRamSession.expiresAtMs,
          })
        );
        return;
      }

      if (pathname === '/api/vault-bridge/match' && req.method === 'POST') {
        const token = req.headers['x-vault-bridge-token'];
        if (!verifyVaultBridgeToken(token)) {
          res.statusCode = 401;
          res.end(JSON.stringify({ ok: false, error: 'Sai hoặc thiếu Mã Ghép Nối (Pairing Token).' }));
          return;
        }
        if (!vaultBridgeRamSession.unlocked) {
          res.end(JSON.stringify({ ok: true, unlocked: false, matches: [] }));
          return;
        }
        const body = await readJsonBody(req);
        const targetUrl = String(body?.url || body?.origin || '').trim();
        const matches = vaultBridgeRamSession.entries
          .filter((entry) => matchVaultEntryForHost(entry, targetUrl))
          .map((entry) => ({
            id: entry.id,
            title: entry.title,
            username: entry.username || '',
            password: entry.password || '',
            totp: entry.totpSecret ? computeServerTotp6(entry.totpSecret) : null,
          }));
        res.end(JSON.stringify({ ok: true, unlocked: true, matches }));
        return;
      }

      // All management routes below are STRICTLY localhost Super App ONLY!
      if (pathname === '/api/vault-bridge/pairing-info' && req.method === 'GET') {
        res.end(
          JSON.stringify({
            ok: true,
            serverUrl: `http://127.0.0.1:${actualPort}`,
            pairingToken: getOrCreateVaultBridgeToken(),
            extensionDir: VAULT_EXTENSION_DIR,
            extensionExists: fs.existsSync(path.join(VAULT_EXTENSION_DIR, 'manifest.json')),
            unlocked: vaultBridgeRamSession.unlocked,
            syncedCount: vaultBridgeRamSession.entries.length,
            expiresAtMs: vaultBridgeRamSession.expiresAtMs,
          })
        );
        return;
      }

      if (pathname === '/api/vault-bridge/rotate-token' && req.method === 'POST') {
        const nextToken = rotateVaultBridgeToken();
        res.end(JSON.stringify({ ok: true, pairingToken: nextToken }));
        return;
      }

      if (pathname === '/api/vault-bridge/sync' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const rawEntries = Array.isArray(body?.entries) ? body.entries : [];
        const ttlMins = Math.max(1, Math.min(120, Number(body?.ttlMins) || 5));
        const cleanEntries = rawEntries
          .filter((e) => e && typeof e === 'object')
          .map((e) => ({
            id: String(e.id || ''),
            title: String(e.title || ''),
            username: String(e.username || ''),
            password: String(e.password || ''),
            urls: Array.isArray(e.urls) ? e.urls.map(String).filter(Boolean) : [],
            totpSecret: typeof e.totpSecret === 'string' && e.totpSecret.trim() ? e.totpSecret.trim() : undefined,
          }));
        vaultBridgeRamSession = {
          unlocked: true,
          entries: cleanEntries,
          expiresAtMs: Date.now() + ttlMins * 60_000,
        };
        res.end(
          JSON.stringify({
            ok: true,
            syncedCount: cleanEntries.length,
            expiresAtMs: vaultBridgeRamSession.expiresAtMs,
          })
        );
        return;
      }

      if (pathname === '/api/vault-bridge/lock' && req.method === 'POST') {
        clearVaultBridgeRam();
        res.end(JSON.stringify({ ok: true }));
        return;
      }

      if (pathname === '/api/vault-bridge/auto-type' && req.method === 'POST') {
        const body = await readJsonBody(req);
        const result = await runSecureStdinAutoType({
          username: String(body?.username || ''),
          password: String(body?.password || ''),
          pressEnter: Boolean(body?.pressEnter),
          switchPrevWindow: body?.switchPrevWindow !== false,
          delayMs: Number(body?.delayMs) || 350,
        });
        res.end(JSON.stringify(result));
        return;
      }

      if (pathname === '/api/vault-bridge/open-extension-folder' && req.method === 'POST') {
        if (!SKIP_OS_SIDE_EFFECTS && process.platform === 'win32' && fs.existsSync(VAULT_EXTENSION_DIR)) {
          try {
            spawn('explorer.exe', [VAULT_EXTENSION_DIR], { detached: true, stdio: 'ignore' }).unref();
          } catch {
            // Ignore explorer launch errors
          }
        }
        res.end(JSON.stringify({ ok: true, folder: VAULT_EXTENSION_DIR }));
        return;
      }

      res.statusCode = 404;
      res.end(JSON.stringify({ ok: false, error: 'Unknown vault bridge endpoint.' }));
      return;
    }

    if (pathname === '/api/db' && req.method === 'GET') {
      const result = runBackgroundEvaluation('api-db-get');
      res.end(JSON.stringify({ data: result.db || null }));
      return;
    }

    if (pathname === '/api/db' && req.method === 'POST') {
      ensureDataDir();
      const body = await readJsonBody(req);
      if (body?.__payloadTooLarge) {
        res.statusCode = 413;
        res.end(JSON.stringify({ ok: false, error: 'Dữ liệu quá giới hạn cho phép (35MB).' }));
        return;
      }
      if (body?.data && body.data.session) {
        const now = Date.now();
        const extracted = extractEmbeddedProofsFromDb(body.data);
        const incoming = extracted.db;
        const existingDb = cachedLastDb || readJsonSafe(DB_PATH);
        const allowEmptyOverwrite = body?.allowEmptyOverwrite === true;

        if (
          existingDb &&
          !isEssentiallyEmptyDb(existingDb) &&
          isEssentiallyEmptyDb(incoming) &&
          !allowEmptyOverwrite
        ) {
          logDaemon(
            `Blocked accidental empty DB overwrite (existingScore=${getDbRichnessScore(existingDb)})`
          );
          res.end(
            JSON.stringify({
              ok: false,
              skippedOverwrite: true,
              path: DB_PATH,
            })
          );
          return;
        }

        if (
          existingDb &&
          !isEssentiallyEmptyDb(existingDb) &&
          (!fs.existsSync(DB_BACKUP_PATH) ||
            now - lastDbBackupAt > 300000 ||
            getDbRichnessScore(existingDb) > getDbRichnessScore(incoming))
        ) {
          writeJsonAtomic(DB_BACKUP_PATH, existingDb);
          writeRotatingBackup(existingDb);
          lastDbBackupAt = now;
        }

        incoming.session.lastActiveAt = Math.max(incoming.session.lastActiveAt || 0, now);
        incoming.session.maxObservedAt = Math.max(
          incoming.session.maxObservedAt || 0,
          incoming.session.lastActiveAt,
          now
        );
        isMonkModeLocked = Boolean(incoming.session.isMonkModeOn);
        writeJsonAtomic(DB_PATH, incoming);
        cachedLastDb = incoming;
        dbUpdatedAt = now;
        res.end(JSON.stringify({ ok: true, path: DB_PATH }));
        setImmediate(() => {
          try {
            recordHeartbeat(now, incoming.session.maxObservedAt);
            const pendingInfo = getCurrentPendingObligations(incoming, now);
            updateTrayStatus(incoming, pendingInfo);
          } catch {
            // ignore async tray update error
          }
        });
        return;
      }
      res.end(JSON.stringify({ ok: true, path: DB_PATH }));
      return;
    }

    if (pathname === '/api/proofs/upload' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const dataUrl = body?.dataUrl;
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false, error: 'Dữ liệu ảnh không hợp lệ.' }));
        return;
      }
      const filename = saveProofDataUrlToFile(dataUrl, body?.prefix || 'pow');
      res.end(JSON.stringify({ ok: true, filename, url: `/api/proofs/${filename}` }));
      return;
    }

    if (pathname.startsWith('/api/proofs/') && req.method === 'GET') {
      const rawName = decodeURIComponent(pathname.slice('/api/proofs/'.length));
      const safeName = path.basename(rawName);
      if (!safeName || safeName !== rawName || safeName.includes('..')) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Tên tệp không hợp lệ.' }));
        return;
      }
      const imgPath = path.join(PROOFS_DIR, safeName);
      if (!fs.existsSync(imgPath) || !fs.statSync(imgPath).isFile()) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Không tìm thấy ảnh bằng chứng.' }));
        return;
      }
      const ext = path.extname(safeName).toLowerCase();
      const contentType =
        ext === '.png' ? 'image/png' : ext === '.webp' ? 'image/webp' : 'image/jpeg';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      fs.createReadStream(imgPath).pipe(res);
      return;
    }

    if (pathname === '/api/books/upload-cover' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const dataUrl = body?.dataUrl;
      if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false, error: 'Dữ liệu ảnh bìa sách không hợp lệ.' }));
        return;
      }
      const filename = saveBookCoverDataUrlToFile(dataUrl, body?.prefix || 'bookcover');
      res.end(JSON.stringify({ ok: true, filename, url: `/api/books/files/${encodeURIComponent(filename)}` }));
      return;
    }

    if (pathname === '/api/books/upload-file' && req.method === 'POST') {
      ensureBooksDir();
      const rawOriginal = String(urlObj.searchParams.get('name') || 'book.pdf').trim();
      const originalName = path.basename(rawOriginal) || 'book.pdf';
      const rawExt = path.extname(originalName).toLowerCase();
      const safeExt = ALLOWED_BOOK_FILE_EXTS.has(rawExt) ? rawExt : '.pdf';
      const uniqueName = `bookfile-${Date.now()}-${Math.random().toString(36).slice(2, 8)}${safeExt}`;
      const targetPath = path.join(BOOKS_DIR, uniqueName);
      const maxBookBytes = 200 * 1024 * 1024; // 200MB max

      let totalBytes = 0;
      let aborted = false;
      const writeStream = fs.createWriteStream(targetPath);

      await new Promise((resolve) => {
        const failAndCleanup = (statusCode, errorMsg) => {
          if (aborted) return;
          aborted = true;
          try {
            writeStream.destroy();
          } catch {
            // ignore
          }
          try {
            if (fs.existsSync(targetPath)) fs.unlinkSync(targetPath);
          } catch {
            // ignore
          }
          res.statusCode = statusCode;
          res.end(JSON.stringify({ ok: false, error: errorMsg }));
          resolve();
        };

        req.on('data', (chunk) => {
          if (aborted) return;
          totalBytes += chunk.length;
          if (totalBytes > maxBookBytes) {
            failAndCleanup(413, 'Tệp sách vượt quá giới hạn 200MB.');
            return;
          }
          if (!writeStream.write(chunk)) {
            req.pause();
            writeStream.once('drain', () => {
              if (!aborted) req.resume();
            });
          }
        });

        req.on('error', () => {
          failAndCleanup(500, 'Lỗi nhận dữ liệu tệp sách.');
        });

        writeStream.on('error', () => {
          failAndCleanup(500, 'Không thể ghi tệp sách vào thư mục dữ liệu.');
        });

        req.on('end', () => {
          if (aborted) return;
          if (totalBytes <= 0) {
            failAndCleanup(400, 'Tệp sách rỗng.');
            return;
          }
          writeStream.end(() => {
            if (aborted) return;
            const mimeType =
              BOOK_MIME_TYPES[safeExt] ||
              String(req.headers['content-type'] || 'application/octet-stream');
            res.end(
              JSON.stringify({
                ok: true,
                filename: uniqueName,
                originalName,
                sizeBytes: totalBytes,
                mimeType,
                url: `/api/books/files/${encodeURIComponent(uniqueName)}`,
              })
            );
            resolve();
          });
        });
      });
      return;
    }

    if (pathname === '/api/books/delete-file' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const rawName = String(body?.filename || '').trim();
      const safeName = path.basename(rawName);
      if (!safeName || safeName !== rawName || safeName.includes('..')) {
        res.statusCode = 400;
        res.end(JSON.stringify({ ok: false, error: 'Tên tệp không hợp lệ.' }));
        return;
      }
      const targetPath = path.join(BOOKS_DIR, safeName);
      try {
        if (fs.existsSync(targetPath) && fs.statSync(targetPath).isFile()) {
          fs.unlinkSync(targetPath);
        }
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.end(JSON.stringify({ ok: false }));
      }
      return;
    }

    if (pathname.startsWith('/api/books/files/') && (req.method === 'GET' || req.method === 'HEAD')) {
      let rawName = '';
      try {
        rawName = decodeURIComponent(pathname.slice('/api/books/files/'.length));
      } catch {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Tên tệp không hợp lệ.' }));
        return;
      }
      const safeName = path.basename(rawName);
      if (!safeName || safeName !== rawName || safeName.includes('..')) {
        res.statusCode = 400;
        res.end(JSON.stringify({ error: 'Tên tệp không hợp lệ.' }));
        return;
      }
      const assetPath = path.join(BOOKS_DIR, safeName);
      if (!fs.existsSync(assetPath) || !fs.statSync(assetPath).isFile()) {
        res.statusCode = 404;
        res.end(JSON.stringify({ error: 'Không tìm thấy tệp sách hoặc ảnh bìa.' }));
        return;
      }
      const stat = fs.statSync(assetPath);
      const ext = path.extname(safeName).toLowerCase();
      const contentType = BOOK_MIME_TYPES[ext] || 'application/octet-stream';
      res.setHeader('Content-Type', contentType);
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Content-Disposition', `inline; filename="${safeName}"`);
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');

      const rangeHeader = req.headers.range;
      if (rangeHeader && typeof rangeHeader === 'string' && rangeHeader.startsWith('bytes=')) {
        const [startRaw, endRaw] = rangeHeader.replace(/^bytes=/, '').split('-');
        const start = startRaw ? parseInt(startRaw, 10) : 0;
        const end = endRaw ? Math.min(stat.size - 1, parseInt(endRaw, 10)) : stat.size - 1;
        if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start > end || start >= stat.size) {
          res.statusCode = 416;
          res.setHeader('Content-Range', `bytes */${stat.size}`);
          res.end();
          return;
        }
        res.statusCode = 206;
        res.setHeader('Content-Range', `bytes ${start}-${end}/${stat.size}`);
        res.setHeader('Content-Length', String(end - start + 1));
        if (req.method === 'HEAD') {
          res.end();
          return;
        }
        fs.createReadStream(assetPath, { start, end }).pipe(res);
        return;
      }

      res.setHeader('Content-Length', String(stat.size));
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(assetPath).pipe(res);
      return;
    }

    if (pathname === '/api/os/open-external' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body?.url && typeof body.url === 'string') {
        const cleanUrl = body.url.trim();
        if (!/^https?:\/\//i.test(cleanUrl)) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Chỉ hỗ trợ liên kết http:// hoặc https://.' }));
          return;
        }
        if (!SKIP_OS_SIDE_EFFECTS && process.platform === 'win32') {
          const esc = cleanUrl.replace(/'/g, "''");
          await runPowerShell(`Start-Process '${esc}'`);
        }
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      if (body?.bookFileUri && typeof body.bookFileUri === 'string') {
        const stripped = body.bookFileUri
          .trim()
          .replace(/^\/?api\/books\/files\//i, '')
          .replace(/^\/+/, '');
        const safeName = path.basename(stripped);
        if (!safeName || safeName !== stripped || safeName.includes('..')) {
          res.statusCode = 400;
          res.end(JSON.stringify({ ok: false, error: 'Tên tệp sách không hợp lệ.' }));
          return;
        }
        const targetPath = path.join(BOOKS_DIR, safeName);
        if (!fs.existsSync(targetPath) || !fs.statSync(targetPath).isFile()) {
          res.statusCode = 404;
          res.end(JSON.stringify({ ok: false, error: 'Không tìm thấy tệp sách trên ổ cứng.' }));
          return;
        }
        if (!SKIP_OS_SIDE_EFFECTS && process.platform === 'win32') {
          const esc = targetPath.replace(/'/g, "''");
          await runPowerShell(`Start-Process -FilePath '${esc}'`);
        }
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      res.statusCode = 400;
      res.end(JSON.stringify({ ok: false, error: 'Thiếu đường dẫn cần mở.' }));
      return;
    }

    if (pathname === '/api/daemon/stream-shield-status' && req.method === 'GET') {
      const force = urlObj.searchParams.get('force') === '1';
      const detectedApps = await detectActiveStreamApps(force);
      res.end(
        JSON.stringify({
          ok: true,
          streamingDetected: detectedApps.length > 0,
          detectedApps,
          checkedAt: Date.now(),
        })
      );
      return;
    }

    if (pathname === '/api/app-build-info' && req.method === 'GET') {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
      let version = DAEMON_API_VERSION;
      let bundleMtimeMs = 0;
      let cssMtimeMs = 0;
      let htmlMtimeMs = 0;
      let serverFileMtimeMs = 0;
      try {
        const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf-8'));
        if (pkg && typeof pkg.version === 'string') version = pkg.version;
      } catch {
        // ignore
      }
      try {
        bundleMtimeMs = Math.round(fs.statSync(path.join(DIST_DIR, 'app.bundle.js')).mtimeMs);
      } catch {
        // ignore
      }
      try {
        cssMtimeMs = Math.round(fs.statSync(path.join(DIST_DIR, 'shanshui.css')).mtimeMs);
      } catch {
        // ignore
      }
      try {
        htmlMtimeMs = Math.round(fs.statSync(path.join(DIST_DIR, 'index.html')).mtimeMs);
      } catch {
        // ignore
      }
      try {
        serverFileMtimeMs = Math.round(fs.statSync(__filename).mtimeMs);
      } catch {
        // ignore
      }
      const buildId = `${version}-${bundleMtimeMs}-${cssMtimeMs}-${htmlMtimeMs}`;
      res.end(
        JSON.stringify({
          ok: true,
          version,
          buildId,
          bundleMtimeMs,
          cssMtimeMs,
          serverNeedsRestart: serverFileMtimeMs > startedAt + 1500,
        })
      );
      return;
    }

    if (pathname === '/api/daemon/status' && req.method === 'GET') {
      const db = readJsonSafe(DB_PATH);
      const now = Date.now();
      const pendingInfo = db?.session ? getCurrentPendingObligations(db, now) : null;
      const workInfo = db?.session ? computeWorkShiftElapsedNow(db, now) : null;
      res.end(
        JSON.stringify({
          ok: true,
          serverVersion: DAEMON_API_VERSION,
          pid: process.pid,
          port: actualPort,
          startedAt,
          uptimeSec: Math.floor((now - startedAt) / 1000),
          trayRunning: Boolean(trayChild && !trayChild.killed && trayChild.exitCode === null),
          lastHeartbeatAt: lastHeartbeatAt || startedAt,
          lastEvaluationAt: lastEvaluationAt || startedAt,
          dbUpdatedAt,
          workShiftConfirmed: Boolean(
            workInfo && db?.dailyWorkShiftLogs?.[workInfo.shiftDateStr]
          ),
          pendingCutoffMs: pendingInfo?.cutoffMs,
          pendingMinutesLeft: pendingInfo?.minutesLeft,
          pendingViolationsCount: pendingInfo?.findings?.length ?? 0,
          suggestedReturnHome,
          recentBlockedProcesses,
          processGuardActive: Boolean(isMonkModeLocked && processGuardEnabled),
        })
      );
      return;
    }

    if (pathname === '/api/daemon/heartbeat' && req.method === 'POST') {
      const result = runBackgroundEvaluation('ui-heartbeat');
      const actionToDeliver = pendingTrayAction;
      pendingTrayAction = null;
      res.end(
        JSON.stringify({
          ok: true,
          evaluated: result.evaluated,
          lastActiveAt: lastHeartbeatAt,
          dbUpdatedAt,
          suggestedReturnHome,
          pendingTrayAction: actionToDeliver,
        })
      );
      return;
    }

    if (pathname === '/api/daemon/confirm-work-return' && req.method === 'POST') {
      const db = readJsonSafe(DB_PATH);
      if (!db || !db.session) {
        res.end(JSON.stringify({ ok: false, reason: 'Chưa có dữ liệu phiên tu luyện.' }));
        return;
      }
      const now = Date.now();
      const info = computeWorkShiftElapsedNow(db, now);
      if (db.dailyWorkShiftLogs?.[info.shiftDateStr]) {
        suggestedReturnHome = null;
        const rec = db.dailyWorkShiftLogs[info.shiftDateStr];
        pushTrayNotification(
          '✅ Hôm nay đã chốt giờ làm rồi',
          rec.isDayOffNoWork
            ? `Ngày ${info.shiftDateStr}: Đã đánh dấu nghỉ làm (0h).`
            : `Ngày ${info.shiftDateStr}: Đã ghi nhận ${formatDurationHMServer(rec.workDurationMins)}.`,
          'info'
        );
        res.end(JSON.stringify({ ok: true, alreadyConfirmed: true, record: rec }));
        return;
      }
      if (!info.isPlausibleArrival) {
        pushTrayNotification(
          '⏰ Ngoài khung tự động chốt giờ về',
          `Vui lòng tự nhập giờ bắt đầu/kết thúc (hiện cách mốc vào ca ${info.workStartTime} là ${formatDurationHMServer(
            Math.max(0, info.diffMins)
          )}).`,
          'warning'
        );
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
        res.end(JSON.stringify({ ok: false, openApp: true, reason: 'Outside plausible arrival range' }));
        return;
      }
      const record = {
        date: info.shiftDateStr,
        shiftMode: info.shiftMode,
        workStartTime: info.workStartTime,
        workEndTime: info.nowHHMM,
        workStartMs: info.startMs,
        workEndMs: now,
        workDurationMins: info.diffMins,
        prepLockMins: 60,
        confirmedAt: now,
      };
      const updatedDb = {
        ...db,
        dailyWorkShiftLogs: {
          ...(db.dailyWorkShiftLogs || {}),
          [info.shiftDateStr]: record,
        },
        session: {
          ...db.session,
          lastActiveAt: now,
          maxObservedAt: Math.max(now, db.session.maxObservedAt || 0),
        },
      };
      writeJsonAtomic(DB_PATH, updatedDb);
      dbUpdatedAt = now;
      lastSuggestedReturnDate = info.shiftDateStr;
      suggestedReturnHome = null;
      const pendingInfo = getCurrentPendingObligations(updatedDb, now);
      updateTrayStatus(updatedDb, pendingInfo);
      pushTrayNotification(
        `🏠 Đã chốt giờ đi làm: ${formatDurationHMServer(record.workDurationMins)}`,
        `Ngày ${record.date} (${record.workStartTime} → ${record.workEndTime}). Quỹ Thời Gian 24h đã tự cập nhật realtime!`,
        'info'
      );
      res.end(JSON.stringify({ ok: true, record, dbUpdatedAt }));
      return;
    }

    if (pathname === '/api/daemon/dismiss-return-suggestion' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body?.shiftDateStr) {
        dismissedReturnDate = String(body.shiftDateStr);
      }
      suggestedReturnHome = null;
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (pathname === '/api/daemon/pomodoro-state' && req.method === 'POST') {
      const body = await readJsonBody(req);
      livePomodoroTrayState = body?.active
        ? {
            active: true,
            running: Boolean(body.running),
            mode: body.mode === 'FLOWTIME' ? 'FLOWTIME' : 'POMODORO',
            displayClock: String(body.displayClock || '00:00'),
            strikeTitle: String(body.strikeTitle || ''),
            updatedAt: Date.now(),
          }
        : null;
      if (livePomodoroTrayState?.running) {
        lastPomoActivityAtMs = Date.now();
        clearPomoReminderFloatingPopup();
      }
      const db = readJsonSafe(DB_PATH);
      const pendingInfo = db?.session ? getCurrentPendingObligations(db, Date.now()) : null;
      updateTrayStatus(db, pendingInfo);
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (pathname === '/api/daemon/events' && req.method === 'GET') {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream; charset=utf-8',
        'Cache-Control': 'no-cache, no-transform',
        Connection: 'keep-alive',
        'X-Accel-Buffering': 'no',
      });
      res.write(`: connected ${Date.now()}\n\n`);
      sseClients.add(res);
      const keepAlive = setInterval(() => {
        try {
          res.write(`: ping ${Date.now()}\n\n`);
        } catch {
          clearInterval(keepAlive);
          sseClients.delete(res);
        }
      }, 25000);
      req.on('close', () => {
        clearInterval(keepAlive);
        sseClients.delete(res);
      });
      return;
    }

    if (pathname === '/api/daemon/pomo-widget-state' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const now = Date.now();
      const visible = Boolean(body?.visible);
      const validCorners = new Set(['bottom-right', 'bottom-left', 'top-right', 'top-left']);
      const corner = validCorners.has(body?.corner) ? body.corner : 'bottom-right';

      if (!visible) {
        clearPomoWidgetFile();
      } else {
        const sanitized = {
          visible: true,
          updatedAtMs: Number(body?.updatedAtMs) > 0 ? Number(body.updatedAtMs) : now,
          mode: body?.mode === 'FLOWTIME' ? 'FLOWTIME' : 'POMODORO',
          running: Boolean(body?.running),
          isOvertime: Boolean(body?.isOvertime),
          isBreak: Boolean(body?.isBreak),
          isSideQuest: Boolean(body?.isSideQuest),
          strikeTitle: String(body?.strikeTitle || 'Đang tập trung').slice(0, 120),
          pomoSecondsLeft: Math.max(0, Math.round(Number(body?.pomoSecondsLeft) || 0)),
          pomoTotalSeconds: Math.max(1, Math.round(Number(body?.pomoTotalSeconds) || 1500)),
          overtimeSeconds: Math.max(0, Math.round(Number(body?.overtimeSeconds) || 0)),
          flowElapsedSeconds: Math.max(0, Math.round(Number(body?.flowElapsedSeconds) || 0)),
          pomoSelectedMins: Math.max(1, Math.round(Number(body?.pomoSelectedMins) || 25)),
          allowFlowOvertime: body?.allowFlowOvertime !== false,
          corner,
        };
        latestPomoWidgetState = sanitized;
        writePomoWidgetFile(sanitized);
        if (sanitized.running && !sanitized.isBreak) {
          lastPomoActivityAtMs = now;
          clearPomoReminderFloatingPopup();
        }
      }

      if (visible && !isTrayHelperAlive()) {
        startTrayHelper(actualPort);
      }
      const nativeTrayActive = isTrayHelperAlive();
      res.end(JSON.stringify({ ok: true, visible, nativeTrayActive }));
      return;
    }

    if (pathname === '/api/daemon/pomo-widget-action' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body?.action || '').toUpperCase();
      const validCorners = new Set(['bottom-right', 'bottom-left', 'top-right', 'top-left']);
      const corner = validCorners.has(body?.corner) ? body.corner : undefined;
      const now = Date.now();

      if (action === 'CLOSE_WIDGET') {
        clearPomoWidgetFile();
      } else if (action === 'SET_CORNER' && corner && latestPomoWidgetState) {
        latestPomoWidgetState = {
          ...latestPomoWidgetState,
          corner,
          updatedAtMs: now,
        };
        writePomoWidgetFile(latestPomoWidgetState);
      }

      // Broadcast SSE BEFORE OS window focus so the React UI jumps straight into FocusChamberView in <10ms!
      broadcastDaemonEvent({
        id: now,
        type: 'WIDGET_ACTION',
        action,
        corner,
      });

      if (action === 'FOCUS_APP') {
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
      }

      res.end(JSON.stringify({ ok: true, action, corner }));
      return;
    }

    if (pathname === '/api/daemon/pomo-reminder-action' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const action = String(body?.action || 'DISMISS').toUpperCase();
      const now = Date.now();
      clearPomoReminderFloatingPopup();
      lastPomoIdleRemindedAtMs = now;

      if (action === 'OPEN_POMO') {
        broadcastDaemonEvent({ id: now, type: 'OPEN_POMO_REMINDER' });
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
        res.end(JSON.stringify({ ok: true, action: 'OPEN_POMO' }));
        return;
      }

      if (action === 'SNOOZE') {
        let snoozeUntil = now + Math.max(5, Math.min(240, Number(body?.mins) || 30)) * 60000;
        const db = readJsonSafe(DB_PATH);
        if (db && db.session) {
          const cfg = getPomoIdleReminderConfig(db);
          const lawCfg = getLawConfig(db);
          const nightStart = getEffectiveNightStartTime(lawCfg);
          const shiftDate = getShiftDateStr(now, lawCfg.workShiftMode, nightStart);
          if (body?.untilEndOfShift) {
            snoozeUntil = getShiftEndOfDayMs(shiftDate, lawCfg.workShiftMode, nightStart);
          }
          db.session.pomoIdleReminderConfig = {
            ...cfg,
            snoozedUntilMs: snoozeUntil,
          };
          writeJsonAtomic(DB_PATH, db);
          dbUpdatedAt = now;
        }
        res.end(JSON.stringify({ ok: true, action: 'SNOOZE', snoozedUntilMs: snoozeUntil }));
        return;
      }

      res.end(JSON.stringify({ ok: true, action: 'DISMISS' }));
      return;
    }

    if (pathname === '/api/daemon/pomo-reminder-test' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const mins = Math.max(1, Number(body?.idleMins) || 20);
      pushPomoReminderFloatingPopup(
        `Đã ${mins} phút chưa bật Pomodoro! (Thử nghiệm)`,
        'Thẻ nổi luôn nằm trên cùng các ứng dụng Windows khác — bấm "Vào App & Bật Pomodoro Ngay" để vào việc tức thì!',
        body?.playSound !== false
      );
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (pathname === '/api/daemon/tray-pomo-toggle' && req.method === 'POST') {
      if (!livePomodoroTrayState?.active) {
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
        res.end(JSON.stringify({ ok: true, openedWindow: true }));
        return;
      }
      broadcastDaemonEvent({ id: Date.now(), type: 'TOGGLE_POMO' });
      res.end(JSON.stringify({ ok: true, queued: true }));
      return;
    }

    if (pathname === '/api/daemon/tray-widget-toggle' && req.method === 'POST') {
      if (!livePomodoroTrayState?.active) {
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
        res.end(JSON.stringify({ ok: true, openedWindow: true }));
        return;
      }
      broadcastDaemonEvent({ id: Date.now(), type: 'WIDGET_ACTION', action: 'TOGGLE_WIDGET' });
      res.end(JSON.stringify({ ok: true, queued: true }));
      return;
    }

    if (pathname === '/api/daemon/open-window' && req.method === 'POST') {
      await focusOrLaunchDesktopWindow(`http://127.0.0.1:${actualPort}`);
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (pathname === '/api/daemon/quit' && req.method === 'POST') {
      res.end(JSON.stringify({ ok: true }));
      clearVaultBridgeRam();
      flushShutdownTimestamps();
      clearPomoWidgetFile();
      clearPomoReminderFloatingPopup();
      if (watchdogTimer) clearInterval(watchdogTimer);
      if (processGuardTimer) clearInterval(processGuardTimer);
      stopTrayHelper();
      server.close(() => process.exit(0));
      setTimeout(() => process.exit(0), 500);
      return;
    }

    if (pathname === '/api/os/autostart' && req.method === 'GET') {
      const status = await getWindowsAutoStartStatus();
      res.end(JSON.stringify(status));
      return;
    }

    if (pathname === '/api/os/autostart' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const enabled = Boolean(body?.enabled);
      const result = await setWindowsAutoStart(enabled);
      const db = readJsonSafe(DB_PATH);
      if (db && db.session) {
        db.session.autoStartWithWindows = enabled;
        writeJsonAtomic(DB_PATH, db);
        dbUpdatedAt = Date.now();
      }
      res.end(JSON.stringify(result));
      return;
    }

    if (pathname === '/api/os/notify' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body?.title || body?.body) {
        pushTrayNotification(body.title || 'Lên Núi', body.body || '', body.level || 'info');
      }
      res.end(JSON.stringify({ ok: true }));
      return;
    }

    if (pathname === '/api/os/monk-lock' && req.method === 'POST') {
      const body = await readJsonBody(req);
      isMonkModeLocked = Boolean(body?.isMonkModeOn);
      processGuardEnabled = Boolean(body?.processGuardEnabled);
      activeWhitelist = Array.isArray(body?.whitelistedApps) ? body.whitelistedApps : [];
      if (isMonkModeLocked && processGuardEnabled) {
        void enforceProcessGuardTick();
      }
      res.end(JSON.stringify({ ok: true, isMonkModeLocked, processGuardEnabled }));
      return;
    }

    if (pathname === '/api/os/alarm-hijack' && req.method === 'POST') {
      const body = await readJsonBody(req);
      isAlarmHijackActive = Boolean(body?.active);
      await setAppWindowTopMost(isAlarmHijackActive);
      res.end(JSON.stringify({ ok: true, isAlarmHijackActive }));
      return;
    }

    if (pathname === '/api/os/running-apps' && req.method === 'GET') {
      const ps = `Get-Process | Where-Object { $_.MainWindowTitle -ne "" } | Select-Object Id, ProcessName, MainWindowTitle | ConvertTo-Json -Compress`;
      const out = await runPowerShell(ps);
      let apps = [];
      if (out.ok && out.stdout) {
        try {
          const p = JSON.parse(out.stdout);
          apps = Array.isArray(p) ? p : [p];
        } catch {
          apps = [];
        }
      }
      res.end(JSON.stringify({ apps }));
      return;
    }

    if (pathname === '/api/os/set-wallpaper' && req.method === 'POST') {
      ensureDataDir();
      const body = await readJsonBody(req);
      if (body?.dataUrl) {
        await backupCurrentWallpaperIfNeeded();
        const base64Data = String(body.dataUrl).replace(/^data:image\/\w+;base64,/, '');
        fs.writeFileSync(ACTIVE_WALLPAPER_PATH, Buffer.from(base64Data, 'base64'));
        const r = await setWindowsWallpaper(ACTIVE_WALLPAPER_PATH);
        res.end(JSON.stringify({ ok: r.ok, path: ACTIVE_WALLPAPER_PATH }));
        return;
      }
      res.end(JSON.stringify({ ok: false }));
      return;
    }

    if (pathname === '/api/os/restore-wallpaper' && req.method === 'POST') {
      const r = await restoreOriginalWallpaper();
      res.end(JSON.stringify(r));
      return;
    }

    if (pathname === '/api/os/capture-screen' && req.method === 'GET') {
      const dataUrl = await captureDesktopScreenViaPS();
      res.end(
        JSON.stringify({
          sources: dataUrl
            ? [{ id: 'primary-screen', name: 'Màn hình chính (Windows Desktop)', dataUrl }]
            : [],
        })
      );
      return;
    }

    if (pathname === '/api/proofs/cleanup' && req.method === 'POST') {
      const currentDb = readJsonSafe(DB_PATH);
      const result = cleanupOrphanProofsOnDisk(currentDb);
      res.end(JSON.stringify(result));
      return;
    }

    if (pathname === '/api/backup/portable' && req.method === 'GET') {
      const includeKeys = urlObj.searchParams.get('includeApiKeys') === '1';
      const currentDb = readJsonSafe(DB_PATH);
      if (!currentDb || !currentDb.session) {
        res.statusCode = 404;
        res.end(JSON.stringify({ ok: false, error: 'Chưa có cơ sở dữ liệu trên đĩa.' }));
        return;
      }
      const bundle = buildPortableBackupBundle(currentDb, includeKeys);
      res.end(JSON.stringify(bundle));
      return;
    }

    if (pathname === '/api/backup/restore-portable' && req.method === 'POST') {
      const body = await readJsonBody(req);
      if (body?.__payloadTooLarge) {
        res.statusCode = 413;
        res.end(JSON.stringify({ ok: false, error: 'Gói sao lưu vượt quá giới hạn 35MB.' }));
        return;
      }
      const result = restorePortableBackupBundle(body);
      if (!result.ok) {
        res.statusCode = 400;
      }
      res.end(JSON.stringify(result));
      return;
    }

    if (pathname === '/api/utils/link-preview' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const rawUrl = typeof body?.url === 'string' ? body.url.trim() : '';
      const preview = await fetchSafeLinkPreview(rawUrl);
      res.end(JSON.stringify(preview));
      return;
    }

    if (pathname === '/api/utils/translate' && req.method === 'POST') {
      const body = await readJsonBody(req);
      const result = await translateTextViaDaemon(body?.text, body?.sourceLang, body?.targetLang);
      res.end(JSON.stringify(result));
      return;
    }

    if (pathname === '/api/utils/tts' && req.method === 'GET') {
      const lang = urlObj.searchParams.get('lang') || 'vi';
      const q = urlObj.searchParams.get('q') || '';
      const audioBuf = await fetchGoogleTtsBuffer(lang, q);
      if (!audioBuf || audioBuf.length === 0) {
        res.statusCode = 502;
        res.end(JSON.stringify({ ok: false, error: 'TTS unavailable' }));
        return;
      }
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.end(audioBuf);
      return;
    }

    res.statusCode = 404;
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  let relPath;
  try {
    relPath = decodeURIComponent(pathname === '/' ? 'index.html' : pathname.replace(/^\/+/, ''));
  } catch {
    res.statusCode = 400;
    res.end('Bad Request');
    return;
  }
  const distRoot = path.resolve(DIST_DIR);
  const filePath = path.resolve(distRoot, relPath);
  if (filePath !== distRoot && !filePath.startsWith(distRoot + path.sep)) {
    res.statusCode = 403;
    res.end('Forbidden');
    return;
  }
  if (fs.existsSync(filePath) && fs.statSync(filePath).isFile()) {
    const ext = path.extname(filePath).toLowerCase();
    res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    fs.createReadStream(filePath).pipe(res);
  } else {
    res.statusCode = 404;
    res.end('Not Found');
  }
});

function onDaemonListening(port) {
  actualPort = port;
  const url = `http://127.0.0.1:${port}`;
  console.log(`[LÊN NÚI DAEMON] Đang chạy nền tại ${url} (PID ${process.pid})`);
  logDaemon(`Daemon listening at ${url} (PID ${process.pid}, background=${IS_BACKGROUND})`);

  // Chạy kiểm tra xét duyệt bù NGAY KHI BẬT MÁY / KHỞI ĐỘNG
  runBackgroundEvaluation('startup');

  // Đồng bộ tự khởi động cùng Windows theo cấu hình DB (chỉ khi chạy thực tế)
  if (!SKIP_OS_SIDE_EFFECTS) {
    const db = readJsonSafe(DB_PATH);
    const shouldAutoStart = db?.session ? db.session.autoStartWithWindows !== false : true;
    setWindowsAutoStart(shouldAutoStart).catch(() => {});
  }

  clearPomoWidgetFile();
  startTrayHelper(port);

  watchdogTimer = setInterval(() => {
    runBackgroundEvaluation('watchdog');
    void checkSmartIdleReturnHomeTick();
  }, 30000);

  processGuardTimer = setInterval(() => {
    void enforceProcessGuardTick();
  }, 5000);

  if (!IS_BACKGROUND && !NO_WINDOW) {
    focusOrLaunchDesktopWindow(url);
  }
}

server.on('error', async (err) => {
  if (err && err.code === 'EADDRINUSE') {
    const running = await checkExistingDaemon(PREFERRED_PORT);
    if (running) {
      if (!IS_BACKGROUND && !NO_WINDOW) {
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${PREFERRED_PORT}`);
      }
      process.exit(0);
    }
    console.log(`[LÊN NÚI DESKTOP] Cổng ${PREFERRED_PORT} đang bận bởi tiến trình khác, chuyển sang cổng tự động...`);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      const port = typeof addr === 'object' && addr ? addr.port : PREFERRED_PORT;
      onDaemonListening(port);
    });
  } else {
    console.error('[LÊN NÚI DESKTOP] Server error:', err);
  }
});

process.on('SIGINT', () => {
  flushShutdownTimestamps();
  clearPomoWidgetFile();
  if (watchdogTimer) clearInterval(watchdogTimer);
  if (processGuardTimer) clearInterval(processGuardTimer);
  stopTrayHelper();
  process.exit(0);
});
process.on('SIGTERM', () => {
  flushShutdownTimestamps();
  clearPomoWidgetFile();
  if (watchdogTimer) clearInterval(watchdogTimer);
  if (processGuardTimer) clearInterval(processGuardTimer);
  stopTrayHelper();
  process.exit(0);
});

async function main() {
  ensureDataDir();
  tryRecoverFromChromiumLevelDb();

  const existing = await getExistingDaemonInfo(PREFERRED_PORT);
  if (existing.running) {
    if (existing.serverVersion !== DAEMON_API_VERSION) {
      console.log(
        `[LÊN NÚI DAEMON] Phát hiện daemon cũ (${existing.serverVersion || 'legacy'}, PID ${existing.pid}) — tự động nâng cấp lên v${DAEMON_API_VERSION}...`
      );
      logDaemon(
        `Auto-upgrading stale daemon (old=${existing.serverVersion || 'legacy'}, pid=${existing.pid}) -> v${DAEMON_API_VERSION}`
      );
      await sendPostToDaemon(PREFERRED_PORT, '/api/daemon/quit');
      for (let i = 0; i < 15; i++) {
        await new Promise((r) => setTimeout(r, 200));
        const stillUp = await checkExistingDaemon(PREFERRED_PORT);
        if (!stillUp) break;
      }
    } else {
      console.log(`[LÊN NÚI DAEMON] Phát hiện daemon v${DAEMON_API_VERSION} đã chạy nền ở cổng ${PREFERRED_PORT}.`);
      if (!IS_BACKGROUND && !NO_WINDOW) {
        await focusOrLaunchDesktopWindow(`http://127.0.0.1:${PREFERRED_PORT}`);
      }
      process.exit(0);
    }
  }

  server.listen(PREFERRED_PORT, '127.0.0.1', () => {
    const addr = server.address();
    const port = typeof addr === 'object' && addr ? addr.port : PREFERRED_PORT;
    onDaemonListening(port);
  });
}

const IS_MAIN_MODULE =
  typeof process !== 'undefined' &&
  Array.isArray(process.argv) &&
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === path.resolve(__filename);

if (IS_MAIN_MODULE) {
  main();
}
