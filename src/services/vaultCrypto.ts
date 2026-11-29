import {
  EncryptedPasswordVaultEnvelope,
  VaultDecryptedPayload,
  VaultEntry,
  VaultItemCategory,
} from '../types/models';

/* =============================================================================
   ZERO-KNOWLEDGE CRYPTOGRAPHY ENGINE (AES-256-GCM + PBKDF2-SHA256 600,000 ROUNDS)
   Works identically in Browser WebCrypto and Node.js WebCrypto (globalThis.crypto)
   ============================================================================= */

export const VAULT_DEFAULT_ITERATIONS = 600_000;
const KEY_FILE_FORMAT_TAG = 'LEN_NUI_KEYFILE_V1';
const VAULT_EXPORT_FORMAT_TAG = 'LEN_NUI_ENCRYPTED_VAULT_V1';

function getCrypto(): Crypto {
  const c = globalThis.crypto;
  if (!c || !c.subtle) {
    throw new Error('Trình duyệt / môi trường không hỗ trợ Web Crypto API (crypto.subtle).');
  }
  return c;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function generateRandomBytes(length: number): Uint8Array {
  const arr = new Uint8Array(length);
  getCrypto().getRandomValues(arr);
  return arr;
}

/**
 * Generates a cryptographically secure 256-bit physical Key File (.lnkey).
 * Even if an attacker steals the DB AND cracks the Master Password, without this file
 * the AES-256-GCM vault remains mathematically undecryptable.
 */
export function generateKeyFileContent(label: string = 'LenNui-Vault-Key'): string {
  const secretHex = bytesToHex(generateRandomBytes(32));
  return JSON.stringify(
    {
      format: KEY_FILE_FORMAT_TAG,
      label,
      secretHex,
      createdAt: new Date().toISOString(),
      warning:
        'GIỮ FILE NÀY AN TOÀN (USB / thư mục riêng). Nếu mất file này, không ai có thể giải mã két mật khẩu của bạn!',
    },
    null,
    2
  );
}

async function buildCombinedKeyMaterial(
  masterPassword: string,
  keyFileText?: string | null
): Promise<Uint8Array> {
  const encoder = new TextEncoder();
  const pwBytes = encoder.encode(masterPassword);
  if (!keyFileText || !keyFileText.trim()) {
    return pwBytes;
  }
  // Hash key file bytes with SHA-256 so any file format/size cleanly contributes full 256-bit entropy
  const kfBytes = encoder.encode(keyFileText.trim());
  const kfHashBuf = await getCrypto().subtle.digest('SHA-256', kfBytes);
  const kfHash = new Uint8Array(kfHashBuf);

  const sep = encoder.encode('::LEN_NUI_2FA_KEYFILE::');
  const combined = new Uint8Array(pwBytes.length + sep.length + kfHash.length);
  combined.set(pwBytes, 0);
  combined.set(sep, pwBytes.length);
  combined.set(kfHash, pwBytes.length + sep.length);
  return combined;
}

export async function deriveVaultAesKey(
  masterPassword: string,
  saltBytes: Uint8Array,
  iterations: number = VAULT_DEFAULT_ITERATIONS,
  keyFileText?: string | null
): Promise<CryptoKey> {
  const subtle = getCrypto().subtle;
  const material = await buildCombinedKeyMaterial(masterPassword, keyFileText);
  const baseKey = await subtle.importKey('raw', material as BufferSource, 'PBKDF2', false, [
    'deriveKey',
  ]);
  const derived = await subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false, // non-extractable! Even JS code cannot export raw key bytes out of CryptoKey!
    ['encrypt', 'decrypt']
  );
  // Zero out temporary material buffer
  material.fill(0);
  return derived;
}

export async function encryptPayloadWithKey(
  payload: VaultDecryptedPayload,
  aesKey: CryptoKey,
  meta: Omit<EncryptedPasswordVaultEnvelope, 'ivB64' | 'ciphertextB64' | 'itemCountHint' | 'updatedAt'>
): Promise<EncryptedPasswordVaultEnvelope> {
  const subtle = getCrypto().subtle;
  const iv = generateRandomBytes(12); // Fresh 96-bit nonce on EVERY save
  const now = Date.now();
  const stampedPayload: VaultDecryptedPayload = {
    schemaVersion: 1,
    entries: payload.entries,
    updatedAt: now,
  };
  const plaintext = new TextEncoder().encode(JSON.stringify(stampedPayload));
  const cipherBuf = await subtle.encrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    aesKey,
    plaintext as BufferSource
  );
  plaintext.fill(0);

  return {
    ...meta,
    version: 1,
    cipher: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    ivB64: bytesToBase64(iv),
    ciphertextB64: bytesToBase64(new Uint8Array(cipherBuf)),
    itemCountHint: stampedPayload.entries.length,
    updatedAt: now,
  };
}

export async function createNewEncryptedVault(params: {
  masterPassword: string;
  keyFileText?: string | null;
  keyFileHint?: string;
  initialEntries?: VaultEntry[];
  iterations?: number;
  autoLockMins?: number;
  clipboardClearSecs?: number;
  lockOnWindowBlur?: boolean;
  browserBridgeEnabled?: boolean;
}): Promise<{ envelope: EncryptedPasswordVaultEnvelope; cryptoKey: CryptoKey; payload: VaultDecryptedPayload }> {
  const iterations = params.iterations ?? VAULT_DEFAULT_ITERATIONS;
  const salt = generateRandomBytes(32); // 256-bit random salt
  const cryptoKey = await deriveVaultAesKey(
    params.masterPassword,
    salt,
    iterations,
    params.keyFileText
  );
  const now = Date.now();
  const payload: VaultDecryptedPayload = {
    schemaVersion: 1,
    entries: params.initialEntries ? [...params.initialEntries] : [],
    updatedAt: now,
  };
  const envelope = await encryptPayloadWithKey(payload, cryptoKey, {
    version: 1,
    cipher: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iterations,
    saltB64: bytesToBase64(salt),
    usesKeyFile: Boolean(params.keyFileText && params.keyFileText.trim()),
    keyFileHint: params.keyFileHint?.trim() || undefined,
    autoLockMins: params.autoLockMins ?? 5,
    clipboardClearSecs: params.clipboardClearSecs ?? 25,
    lockOnWindowBlur: Boolean(params.lockOnWindowBlur),
    browserBridgeEnabled: params.browserBridgeEnabled !== false,
    createdAt: now,
  });
  return { envelope, cryptoKey, payload };
}

export async function decryptVaultEnvelope(
  envelope: EncryptedPasswordVaultEnvelope,
  masterPassword: string,
  keyFileText?: string | null
): Promise<{ payload: VaultDecryptedPayload; cryptoKey: CryptoKey }> {
  const subtle = getCrypto().subtle;
  const salt = base64ToBytes(envelope.saltB64);
  const iv = base64ToBytes(envelope.ivB64);
  const ciphertext = base64ToBytes(envelope.ciphertextB64);

  const cryptoKey = await deriveVaultAesKey(
    masterPassword,
    salt,
    envelope.iterations || VAULT_DEFAULT_ITERATIONS,
    keyFileText
  );

  let plainBuf: ArrayBuffer;
  try {
    plainBuf = await subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      cryptoKey,
      ciphertext as BufferSource
    );
  } catch {
    throw new Error(
      envelope.usesKeyFile
        ? 'Sai Mật Khẩu Chủ hoặc sai Chìa Khóa Vật Lý (.lnkey)!'
        : 'Mật Khẩu Chủ không chính xác (hoặc dữ liệu đã bị sửa đổi)!'
    );
  }

  const text = new TextDecoder().decode(plainBuf);
  const parsed = JSON.parse(text) as VaultDecryptedPayload;
  if (!parsed || !Array.isArray(parsed.entries)) {
    throw new Error('Cấu trúc dữ liệu bên trong két không hợp lệ.');
  }
  return { payload: parsed, cryptoKey };
}

/* =============================================================================
   PORTABLE ENCRYPTED .lnvault EXPORT & IMPORT (ZERO-KNOWLEDGE CROSS-MACHINE)
   ============================================================================= */

export function buildEncryptedVaultExportFile(envelope: EncryptedPasswordVaultEnvelope): string {
  return JSON.stringify(
    {
      format: VAULT_EXPORT_FORMAT_TAG,
      exportedAt: new Date().toISOString(),
      note: 'File két mật khẩu đã mã hóa AES-256-GCM (Zero-Knowledge). An toàn khi lưu trữ trên USB/Cloud — chỉ giải mã được bằng Mật Khẩu Chủ của bạn.',
      envelope,
    },
    null,
    2
  );
}

export function parseEncryptedVaultExportFile(rawText: string): EncryptedPasswordVaultEnvelope | null {
  try {
    const parsed = JSON.parse(rawText);
    const env: EncryptedPasswordVaultEnvelope | undefined =
      parsed?.format === VAULT_EXPORT_FORMAT_TAG && parsed?.envelope
        ? parsed.envelope
        : parsed?.cipher === 'AES-256-GCM' && parsed?.ciphertextB64
        ? parsed
        : undefined;
    if (
      !env ||
      env.cipher !== 'AES-256-GCM' ||
      typeof env.saltB64 !== 'string' ||
      typeof env.ivB64 !== 'string' ||
      typeof env.ciphertextB64 !== 'string'
    ) {
      return null;
    }
    return env;
  } catch {
    return null;
  }
}

/* =============================================================================
   CRYPTOGRAPHICALLY SECURE PASSWORD & PASSPHRASE GENERATOR (NO MODULO BIAS)
   ============================================================================= */

function cryptoRandInt(maxExclusive: number): number {
  if (maxExclusive <= 1) return 0;
  const maxUint = 0xffffffff;
  const limit = maxUint - (maxUint % maxExclusive);
  const buf = new Uint32Array(1);
  while (true) {
    getCrypto().getRandomValues(buf);
    if (buf[0] < limit) return buf[0] % maxExclusive;
  }
}

function cryptoShuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = cryptoRandInt(i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export interface PasswordGenOptions {
  length: number;
  uppercase: boolean;
  lowercase: boolean;
  numbers: boolean;
  symbols: boolean;
  excludeAmbiguous: boolean;
}

export function generateStrongPassword(opts: PasswordGenOptions): string {
  const len = Math.max(8, Math.min(64, Math.round(opts.length || 18)));
  const clean = (s: string) => (opts.excludeAmbiguous ? s.replace(/[0O1lI|]/g, '') : s);

  const sets: string[] = [];
  if (opts.uppercase) sets.push(clean('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));
  if (opts.lowercase) sets.push(clean('abcdefghijklmnopqrstuvwxyz'));
  if (opts.numbers) sets.push(clean('0123456789'));
  if (opts.symbols) sets.push('!@#$%^&*-_=+?');

  if (sets.length === 0) sets.push('abcdefghijklmnopqrstuvwxyz0123456789');
  const fullPool = sets.join('');

  const chars: string[] = [];
  // Guarantee at least 1 char from every enabled pool
  for (const pool of sets) {
    if (chars.length < len) {
      chars.push(pool[cryptoRandInt(pool.length)]);
    }
  }
  while (chars.length < len) {
    chars.push(fullPool[cryptoRandInt(fullPool.length)]);
  }
  return cryptoShuffle(chars).join('');
}

const PASSPHRASE_WORDS = [
  'Nui', 'Rung', 'Suoi', 'May', 'Gio', 'Trang', 'Sao', 'Bien', 'Song', 'Dao',
  'Truc', 'Sen', 'Mai', 'Tung', 'Cuc', 'Lan', 'Ngoc', 'Vang', 'Bac', 'Ngai',
  'Minh', 'An', 'Tam', 'Tri', 'Dung', 'Kien', 'Tin', 'Nhan', 'Hoa', 'Phuc',
  'Thien', 'Dia', 'Phong', 'Vu', 'Quang', 'Thanh', 'Binh', 'Thang', 'Vuong', 'Huy',
  'Tiger', 'Eagle', 'Lotus', 'Cedar', 'Amber', 'Jade', 'Summit', 'River', 'Orbit', 'Pulse',
  'Spark', 'Atlas', 'Zenith', 'Cipher', 'Vault', 'Shield', 'Anchor', 'Prism', 'Quasar', 'Harbor',
];

export function generateMemorablePassphrase(wordCount: number = 4, separator: string = '-'): string {
  const count = Math.max(3, Math.min(8, wordCount));
  const words: string[] = [];
  for (let i = 0; i < count; i++) {
    words.push(PASSPHRASE_WORDS[cryptoRandInt(PASSPHRASE_WORDS.length)]);
  }
  const num = cryptoRandInt(90) + 10;
  words[cryptoRandInt(words.length)] += String(num);
  return words.join(separator);
}

/* =============================================================================
   PASSWORD STRENGTH & ENTROPY ESTIMATOR
   ============================================================================= */

export interface PasswordStrengthInfo {
  score: number; // 0..100
  entropyBits: number;
  label: string;
  color: string;
  crackTimeHint: string;
}

export function evaluatePasswordStrength(password: string): PasswordStrengthInfo {
  if (!password) {
    return { score: 0, entropyBits: 0, label: 'Trống', color: '#90a4ae', crackTimeHint: '0 giây' };
  }
  let pool = 0;
  if (/[a-z]/.test(password)) pool += 26;
  if (/[A-Z]/.test(password)) pool += 26;
  if (/[0-9]/.test(password)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(password)) pool += 32;
  if (pool === 0) pool = 26;

  // Penalize repetitive/sequential common patterns
  const uniqueChars = new Set(password).size;
  const diversityFactor = Math.min(1, uniqueChars / Math.max(1, Math.min(password.length, 14)));
  const isCommonPattern =
    /^(1234|password|qwerty|admin|abc123|111111|000000|iloveyou)/i.test(password) ||
    /^(.)\1+$/.test(password);

  let entropyBits = Math.round(password.length * Math.log2(pool) * (0.6 + 0.4 * diversityFactor));
  if (isCommonPattern) entropyBits = Math.min(entropyBits, 18);

  const score = Math.max(0, Math.min(100, Math.round((entropyBits / 95) * 100)));

  if (score < 32) {
    return {
      score,
      entropyBits,
      label: 'Rất yếu — Dễ bị bẻ ngay',
      color: '#ef5350',
      crackTimeHint: '< 1 phút',
    };
  }
  if (score < 55) {
    return {
      score,
      entropyBits,
      label: 'Yếu — Nên đổi mật khẩu mạnh hơn',
      color: '#ff9800',
      crackTimeHint: 'Vài giờ – Vài ngày',
    };
  }
  if (score < 74) {
    return {
      score,
      entropyBits,
      label: 'Khá ổn',
      color: '#f0c878',
      crackTimeHint: 'Vài năm',
    };
  }
  if (score < 90) {
    return {
      score,
      entropyBits,
      label: 'Mạnh',
      color: '#7DBFA8',
      crackTimeHint: 'Hàng nghìn năm',
    };
  }
  return {
    score,
    entropyBits,
    label: 'Siêu mạnh (Chuẩn quân sự)',
    color: '#4dd0e1',
    crackTimeHint: 'Hàng tỷ năm',
  };
}

/* =============================================================================
   RFC 6238 TOTP 2FA AUTHENTICATOR (HMAC-SHA1 LIVE 6-DIGIT CODES)
   ============================================================================= */

function base32ToBytes(input: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const cleaned = input.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];

  for (let i = 0; i < cleaned.length; i++) {
    const idx = alphabet.indexOf(cleaned[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 0xff);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function extractBase32TotpSecret(rawSecretOrUri: string): string {
  const trimmed = (rawSecretOrUri || '').trim();
  if (!trimmed) return '';
  if (trimmed.toLowerCase().startsWith('otpauth://')) {
    try {
      const u = new URL(trimmed);
      return (u.searchParams.get('secret') || '').replace(/[^A-Za-z2-7]/g, '').toUpperCase();
    } catch {
      const m = trimmed.match(/secret=([A-Za-z2-7]+)/i);
      return m ? m[1].toUpperCase() : '';
    }
  }
  return trimmed.replace(/[^A-Za-z2-7]/g, '').toUpperCase();
}

export async function generateTotpCode(
  secretOrUri: string,
  nowMs: number = Date.now(),
  periodSec: number = 30
): Promise<{ code: string; secondsLeft: number } | null> {
  const secretB32 = extractBase32TotpSecret(secretOrUri);
  if (!secretB32 || secretB32.length < 8) return null;
  const keyBytes = base32ToBytes(secretB32);
  if (keyBytes.length === 0) return null;

  const epochSec = Math.floor(nowMs / 1000);
  const counter = Math.floor(epochSec / periodSec);
  const secondsLeft = periodSec - (epochSec % periodSec);

  const counterBuf = new Uint8Array(8);
  let tmp = counter;
  for (let i = 7; i >= 0; i--) {
    counterBuf[i] = tmp & 0xff;
    tmp = Math.floor(tmp / 256);
  }

  const subtle = getCrypto().subtle;
  const hmacKey = await subtle.importKey(
    'raw',
    keyBytes as BufferSource,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign']
  );
  const sig = new Uint8Array(await subtle.sign('HMAC', hmacKey, counterBuf as BufferSource));
  const offset = sig[sig.length - 1] & 0x0f;
  const binCode =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  const otp = String(binCode % 1_000_000).padStart(6, '0');
  return { code: otp, secondsLeft };
}

/* =============================================================================
   DOMAIN MATCHING (FOR SECURE BROWSER EXTENSION AUTOFILL)
   ============================================================================= */

export function extractHostnameFromUrl(rawUrl: string): string {
  const s = (rawUrl || '').trim().toLowerCase();
  if (!s) return '';
  try {
    const withProto = /^[a-z]+:\/\//i.test(s) ? s : `https://${s}`;
    return new URL(withProto).hostname.replace(/^www\./, '');
  } catch {
    return s.replace(/^https?:\/\//, '').replace(/^www\./, '').split(/[/?#:]/)[0] || '';
  }
}

export function getRegistrableRootDomain(host: string): string {
  const clean = (host || '').toLowerCase().replace(/^www\./, '');
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  // Handle common 2-part country TLDs like .com.vn, .co.uk, .org.vn, .edu.vn
  const last2 = parts.slice(-2).join('.');
  if (/^(com|net|org|edu|gov|co|ac)\.[a-z]{2}$/.test(last2) && parts.length >= 3) {
    return parts.slice(-3).join('.');
  }
  return last2;
}

export function doesEntryMatchHost(entry: VaultEntry, pageHostRaw: string): boolean {
  if (entry.category !== 'LOGIN') return false;
  const pageHost = extractHostnameFromUrl(pageHostRaw);
  if (!pageHost) return false;
  const pageRoot = getRegistrableRootDomain(pageHost);

  for (const rawUrl of entry.urls || []) {
    const entryHost = extractHostnameFromUrl(rawUrl);
    if (!entryHost) continue;
    if (entryHost === pageHost) return true;
    if (pageHost.endsWith(`.${entryHost}`) || entryHost.endsWith(`.${pageHost}`)) return true;
    const entryRoot = getRegistrableRootDomain(entryHost);
    if (entryRoot && pageRoot && entryRoot === pageRoot) return true;
  }
  return false;
}

/* =============================================================================
   SECURITY AUDIT ENGINE & METADATA
   ============================================================================= */

export const VAULT_CATEGORY_META: Record<
  VaultItemCategory,
  { icon: string; label: string; shortLabel: string; color: string }
> = {
  LOGIN: {
    icon: '🌐',
    label: 'Đăng Nhập Web & App',
    shortLabel: 'Đăng nhập',
    color: '#64b5f6',
  },
  CARD: {
    icon: '💳',
    label: 'Thẻ Ngân Hàng / Visa',
    shortLabel: 'Thẻ thanh toán',
    color: '#f0c878',
  },
  API_KEY: {
    icon: '🔑',
    label: 'API Key / SSH / License',
    shortLabel: 'API & Key',
    color: '#ce93d8',
  },
  SECURE_NOTE: {
    icon: '🛡️',
    label: 'Ghi Chú Mật / Mã Khôi Phục',
    shortLabel: 'Ghi chú mật',
    color: '#7DBFA8',
  },
};

export interface VaultSecurityAuditReport {
  securityScore: number; // 0..100
  totalLogins: number;
  weakEntries: VaultEntry[];
  reusedGroups: Array<{ passwordHashKey: string; entries: VaultEntry[] }>;
  oldEntries: VaultEntry[]; // > 180 days
  missing2faCount: number;
  with2faCount: number;
}

export function computeVaultSecurityAudit(
  entries: VaultEntry[],
  nowMs: number = Date.now()
): VaultSecurityAuditReport {
  const logins = entries.filter((e) => e.category === 'LOGIN' && (e.password || '').length > 0);
  const weakEntries: VaultEntry[] = [];
  const oldEntries: VaultEntry[] = [];
  const pwMap = new Map<string, VaultEntry[]>();
  let with2faCount = 0;

  const OLD_MS = 180 * 86400 * 1000;

  for (const e of logins) {
    const pw = e.password || '';
    const strength = evaluatePasswordStrength(pw);
    if (strength.score < 55) weakEntries.push(e);

    const list = pwMap.get(pw) || [];
    list.push(e);
    pwMap.set(pw, list);

    const updatedAt = e.passwordUpdatedAt || e.updatedAt || e.createdAt || nowMs;
    if (nowMs - updatedAt > OLD_MS) oldEntries.push(e);

    if (extractBase32TotpSecret(e.totpSecret || '').length >= 8) {
      with2faCount++;
    }
  }

  const reusedGroups: Array<{ passwordHashKey: string; entries: VaultEntry[] }> = [];
  let reusedEntryCount = 0;
  let gIdx = 0;
  for (const [, group] of pwMap.entries()) {
    if (group.length >= 2) {
      reusedGroups.push({ passwordHashKey: `dup-${++gIdx}`, entries: group });
      reusedEntryCount += group.length;
    }
  }

  const totalLogins = logins.length;
  let securityScore = 100;
  if (totalLogins > 0) {
    const weakPenalty = Math.min(45, Math.round((weakEntries.length / totalLogins) * 60));
    const reusePenalty = Math.min(40, Math.round((reusedEntryCount / totalLogins) * 50));
    const oldPenalty = Math.min(15, Math.round((oldEntries.length / totalLogins) * 20));
    securityScore = Math.max(5, 100 - weakPenalty - reusePenalty - oldPenalty);
  }

  return {
    securityScore,
    totalLogins,
    weakEntries,
    reusedGroups,
    oldEntries,
    missing2faCount: Math.max(0, totalLogins - with2faCount),
    with2faCount,
  };
}

/* =============================================================================
   CHROME / EDGE / BITWARDEN CSV IMPORTER
   ============================================================================= */

function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const s = csvText.replace(/^\uFEFF/, '');

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inQuotes) {
      if (ch === '"' && s[i + 1] === '"') {
        field += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r' || ch === '\n') {
      if (ch === '\r' && s[i + 1] === '\n') i++;
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  }
  return rows;
}

export function parseBrowserPasswordsCsv(csvText: string): VaultEntry[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];
  const headers = rows[0].map((h) => h.trim().toLowerCase());

  const findCol = (...names: string[]) => headers.findIndex((h) => names.includes(h));
  const idxName = findCol('name', 'title', 'website');
  const idxUrl = findCol('url', 'login_uri', 'origin', 'website');
  const idxUser = findCol('username', 'login_username', 'email', 'login');
  const idxPass = findCol('password', 'login_password');
  const idxNote = findCol('note', 'notes', 'extra');
  const idxTotp = findCol('login_totp', 'totp', 'otp');

  if (idxPass === -1 && idxUser === -1) return [];

  const now = Date.now();
  const entries: VaultEntry[] = [];

  for (let i = 1; i < rows.length; i++) {
    const r = rows[i];
    const url = idxUrl >= 0 ? (r[idxUrl] || '').trim() : '';
    const username = idxUser >= 0 ? (r[idxUser] || '').trim() : '';
    const password = idxPass >= 0 ? (r[idxPass] || '').trim() : '';
    const rawName = idxName >= 0 ? (r[idxName] || '').trim() : '';
    const note = idxNote >= 0 ? (r[idxNote] || '').trim() : '';
    const totp = idxTotp >= 0 ? (r[idxTotp] || '').trim() : '';

    if (!username && !password && !url) continue;
    const hostTitle = extractHostnameFromUrl(url) || 'Tài khoản đã nhập';
    entries.push({
      id: `vlt-csv-${now}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      category: 'LOGIN',
      title: rawName || hostTitle,
      username,
      password,
      urls: url ? [url] : [],
      totpSecret: totp || undefined,
      notes: note || undefined,
      tags: ['imported'],
      passwordUpdatedAt: now,
      createdAt: now,
      updatedAt: now,
    });
  }
  return entries;
}

/* =============================================================================
   ENPASS JSON IMPORTER (FULL FOLDERS, MULTI-URL, TOTP 2FA & CUSTOM FIELDS)
   ============================================================================= */

function toMsTimestamp(rawTs: unknown, fallbackMs: number): number {
  const n = Number(rawTs);
  if (!Number.isFinite(n) || n <= 0) return fallbackMs;
  return n < 1e12 ? Math.round(n * 1000) : Math.round(n);
}

function normalizeVaultTag(raw: string): string {
  return String(raw || '')
    .trim()
    .replace(/^#+/, '')
    .replace(/\s+/g, ' ');
}

export interface EnpassImportResult {
  entries: VaultEntry[];
  folderCount: number;
  skippedTrashed: number;
}

export function parseEnpassJson(rawText: string): EnpassImportResult | null {
  try {
    const parsed = JSON.parse(rawText);
    if (!parsed || typeof parsed !== 'object') return null;
    const rawItems = Array.isArray(parsed.items) ? parsed.items : null;
    if (!rawItems) return null;

    // Build folder UUID -> title lookup (including parent folder hierarchy)
    const folderMap = new Map<string, { title: string; parentUuid?: string }>();
    const rawFolders = Array.isArray(parsed.folders) ? parsed.folders : [];
    for (const f of rawFolders) {
      if (f && typeof f.uuid === 'string' && typeof f.title === 'string' && f.title.trim()) {
        folderMap.set(f.uuid, {
          title: normalizeVaultTag(f.title),
          parentUuid: typeof f.parent_uuid === 'string' && f.parent_uuid ? f.parent_uuid : undefined,
        });
      }
    }

    const resolveFolderTags = (folderIds: unknown): string[] => {
      if (!Array.isArray(folderIds)) return [];
      const seen = new Set<string>();
      const out: string[] = [];
      for (const fid of folderIds) {
        let cur = typeof fid === 'string' ? folderMap.get(fid) : undefined;
        let guard = 0;
        while (cur && guard < 5) {
          const key = cur.title.toLowerCase();
          if (cur.title && !seen.has(key)) {
            seen.add(key);
            out.push(cur.title);
          }
          cur = cur.parentUuid ? folderMap.get(cur.parentUuid) : undefined;
          guard++;
        }
      }
      return out;
    };

    const now = Date.now();
    const entries: VaultEntry[] = [];
    let skippedTrashed = 0;

    for (let idx = 0; idx < rawItems.length; idx++) {
      const it = rawItems[idx];
      if (!it || typeof it !== 'object') continue;
      if (it.trashed === 1 || it.trashed === true) {
        skippedTrashed++;
        continue;
      }

      const rawFields = Array.isArray(it.fields) ? [...it.fields] : [];
      rawFields.sort((a, b) => (Number(a?.order) || 0) - (Number(b?.order) || 0));

      let username = '';
      let password = '';
      let passwordUpdatedAt: number | undefined;
      let totpSecret = '';
      let cardHolder = '';
      let cardNumber = '';
      let cardExpiry = '';
      let cardCvv = '';
      let cardPin = '';
      const urls: string[] = [];
      const urlSet = new Set<string>();
      const customFields: Array<{ id: string; label: string; value: string; hidden?: boolean }> = [];

      const rawCat = String(it.category || '').toLowerCase();
      let category: VaultItemCategory = 'LOGIN';
      if (rawCat === 'creditcard' || rawCat === 'finance') category = 'CARD';
      else if (rawCat === 'license' || rawCat === 'computer') category = 'API_KEY';
      else if (rawCat === 'note' || rawCat === 'identity' || rawCat === 'misc') category = 'SECURE_NOTE';
      else category = 'LOGIN';

      // First pass: capture primary username/password/url/totp/card fields
      const consumedFieldIndices = new Set<number>();

      for (let fi = 0; fi < rawFields.length; fi++) {
        const f = rawFields[fi];
        if (!f || f.deleted === 1 || f.deleted === true) continue;
        const fType = String(f.type || '').toLowerCase();
        if (fType === 'section') continue;
        const val = String(f.value ?? '').trim();
        if (!val) continue;

        if (fType === 'url') {
          if (!urlSet.has(val.toLowerCase())) {
            urlSet.add(val.toLowerCase());
            urls.push(val);
          }
          consumedFieldIndices.add(fi);
        } else if (fType === 'totp' && !totpSecret) {
          totpSecret = val;
          consumedFieldIndices.add(fi);
        } else if (fType === 'username' && !username) {
          username = val;
          consumedFieldIndices.add(fi);
        } else if (fType === 'password' && !password) {
          password = val;
          if (f.value_updated_at) {
            passwordUpdatedAt = toMsTimestamp(f.value_updated_at, now);
          }
          consumedFieldIndices.add(fi);
        } else if (category === 'CARD') {
          const lblLower = String(f.label || '').toLowerCase();
          if ((fType === 'ccnumber' || lblLower.includes('number')) && !cardNumber) {
            cardNumber = val;
            consumedFieldIndices.add(fi);
          } else if ((fType === 'cccvc' || lblLower.includes('cvv') || lblLower.includes('cvc')) && !cardCvv) {
            cardCvv = val;
            consumedFieldIndices.add(fi);
          } else if ((fType === 'ccexpiry' || lblLower.includes('expir')) && !cardExpiry) {
            cardExpiry = val;
            consumedFieldIndices.add(fi);
          } else if ((fType === 'ccname' || lblLower.includes('holder')) && !cardHolder) {
            cardHolder = val;
            consumedFieldIndices.add(fi);
          } else if (fType === 'pin' && !cardPin) {
            cardPin = val;
            consumedFieldIndices.add(fi);
          }
        }
      }

      // Fallback username from first email, then first phone, then subtitle
      if (!username) {
        const emailIdx = rawFields.findIndex(
          (f, fi) =>
            !consumedFieldIndices.has(fi) &&
            f &&
            !(f.deleted === 1 || f.deleted === true) &&
            String(f.type || '').toLowerCase() === 'email' &&
            String(f.value ?? '').trim()
        );
        if (emailIdx >= 0) {
          username = String(rawFields[emailIdx].value).trim();
          consumedFieldIndices.add(emailIdx);
        } else {
          const phoneIdx = rawFields.findIndex(
            (f, fi) =>
              !consumedFieldIndices.has(fi) &&
              f &&
              !(f.deleted === 1 || f.deleted === true) &&
              String(f.type || '').toLowerCase() === 'phone' &&
              String(f.value ?? '').trim()
          );
          if (phoneIdx >= 0) {
            username = String(rawFields[phoneIdx].value).trim();
            consumedFieldIndices.add(phoneIdx);
          } else if (typeof it.subtitle === 'string' && it.subtitle.trim()) {
            username = it.subtitle.trim();
          }
        }
      }

      // If an Enpass misc/identity item actually stores a login password + username/url, promote to LOGIN for autofill!
      if (category === 'SECURE_NOTE' && password && (username || urls.length > 0)) {
        category = 'LOGIN';
      }

      // Second pass: preserve ALL remaining non-empty fields in customFields so ZERO data is ever lost!
      for (let fi = 0; fi < rawFields.length; fi++) {
        if (consumedFieldIndices.has(fi)) continue;
        const f = rawFields[fi];
        if (!f || f.deleted === 1 || f.deleted === true) continue;
        const fType = String(f.type || '').toLowerCase();
        if (fType === 'section') continue;
        const val = String(f.value ?? '').trim();
        if (!val) continue;
        // Skip exact duplicate of primary username
        if (val === username && (fType === 'email' || fType === 'username' || fType === 'phone')) {
          continue;
        }
        const label = String(f.label || f.type || 'Trường thêm').trim();
        const isHidden =
          f.sensitive === 1 ||
          f.sensitive === true ||
          fType === 'password' ||
          fType === 'pin' ||
          fType === 'totp';
        customFields.push({
          id: `ep-cf-${f.uid ?? fi}`,
          label,
          value: val,
          hidden: isHidden,
        });
      }

      const folderTags = resolveFolderTags(it.folders);
      const tags = folderTags.length > 0 ? folderTags : ['Enpass'];
      const createdAt = toMsTimestamp(it.createdAt, now);
      const updatedAt = toMsTimestamp(it.updated_at ?? it.field_updated_at, createdAt);
      const title =
        String(it.title || '').trim() ||
        (urls[0] ? extractHostnameFromUrl(urls[0]) : '') ||
        username ||
        `Tài khoản Enpass #${idx + 1}`;
      const noteText = typeof it.note === 'string' && it.note.trim() ? it.note.trim() : undefined;

      entries.push({
        id:
          typeof it.uuid === 'string' && it.uuid.trim()
            ? `vlt-enpass-${it.uuid.trim()}`
            : `vlt-enpass-${now}-${idx}`,
        category,
        title,
        username: username || undefined,
        password: password || undefined,
        urls: urls.length > 0 ? urls : undefined,
        totpSecret: totpSecret || undefined,
        cardHolder: cardHolder || undefined,
        cardNumber: cardNumber || undefined,
        cardExpiry: cardExpiry || undefined,
        cardCvv: cardCvv || undefined,
        cardPin: cardPin || undefined,
        notes: noteText,
        customFields: customFields.length > 0 ? customFields : undefined,
        tags,
        isFavorite: it.favorite === 1 || it.favorite === true,
        passwordUpdatedAt: passwordUpdatedAt || updatedAt,
        createdAt,
        updatedAt,
      });
    }

    return {
      entries,
      folderCount: folderMap.size,
      skippedTrashed,
    };
  } catch {
    return null;
  }
}
