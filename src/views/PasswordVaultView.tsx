import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Chrome,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  FileKey2,
  FolderOpen,
  KeyRound,
  Keyboard,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Star,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  EncryptedPasswordVaultEnvelope,
  VaultEntry,
  VaultItemCategory,
} from '../types/models';
import { desktopBridge } from '../services/desktopBridge';
import {
  VAULT_CATEGORY_META,
  VAULT_DEFAULT_ITERATIONS,
  computeVaultSecurityAudit,
  createNewEncryptedVault,
  decryptVaultEnvelope,
  encryptPayloadWithKey,
  evaluatePasswordStrength,
  extractHostnameFromUrl,
  generateKeyFileContent,
  parseEncryptedVaultExportFile,
  parseEnpassJson,
} from '../services/vaultCrypto';
import {
  VaultChangeMasterModal,
  VaultEntryEditorModal,
  VaultImportExportModal,
  VaultPasswordGeneratorModal,
  VaultTotpBadge,
} from '../components/VaultModals';

type VaultSubTab = 'ALL' | 'BROWSER' | 'AUDIT' | 'SECURITY';

interface PasswordVaultViewProps {
  envelope: EncryptedPasswordVaultEnvelope | null;
  onSaveEnvelope: (nextEnvelope: EncryptedPasswordVaultEnvelope | null) => void;
  onPlayWoodenFish: (volume?: number) => void;
  onPlayWoodblockStamp: () => void;
  onShowMessage: (title: string, msg: string, type?: 'danger' | 'info' | 'seal') => void;
}

function downloadLocalFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const PasswordVaultView: React.FC<PasswordVaultViewProps> = React.memo(({
  envelope,
  onSaveEnvelope,
  onPlayWoodenFish,
  onPlayWoodblockStamp,
  onShowMessage,
}) => {
  /* =========================================================================
     VOLATILE IN-RAM UNLOCKED STATE (ZERO PERSISTENCE OF PLAINTEXT OR KEY!)
     ========================================================================= */
  const [unlocked, setUnlocked] = useState(false);
  const [entries, setEntries] = useState<VaultEntry[]>([]);
  const cryptoKeyRef = useRef<CryptoKey | null>(null);
  const lastActivityRef = useRef<number>(Date.now());

  // Setup state (when envelope === null)
  const [setupPw1, setSetupPw1] = useState('');
  const [setupPw2, setSetupPw2] = useState('');
  const [setupUseKeyFile, setSetupUseKeyFile] = useState(false);
  const [setupKeyFileText, setSetupKeyFileText] = useState<string | null>(null);
  const [setupKeyFileHint, setSetupKeyFileHint] = useState('');
  const [setupInitialEnpassEntries, setSetupInitialEnpassEntries] = useState<VaultEntry[]>([]);
  const [setupEnpassFileLabel, setSetupEnpassFileLabel] = useState('');
  const [setupBusy, setSetupBusy] = useState(false);
  const [setupErr, setSetupErr] = useState('');

  // Unlock state
  const [unlockPw, setUnlockPw] = useState('');
  const [unlockShowPw, setUnlockShowPw] = useState(false);
  const [unlockKeyFileText, setUnlockKeyFileText] = useState<string | null>(null);
  const [unlockKeyFileName, setUnlockKeyFileName] = useState('');
  const [unlockBusy, setUnlockBusy] = useState(false);
  const [unlockErr, setUnlockErr] = useState('');
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutUntilMs, setLockoutUntilMs] = useState(0);
  const [lockoutSecsLeft, setLockoutSecsLeft] = useState(0);

  // Unlocked UI state
  const [subTab, setSubTab] = useState<VaultSubTab>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [catFilter, setCatFilter] = useState<'ALL' | 'FAV' | VaultItemCategory>('ALL');
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});
  const [clipboardSecsLeft, setClipboardSecsLeft] = useState<number>(0);
  const clipboardTimerRef = useRef<number | null>(null);

  // Modals
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<VaultEntry | null>(null);
  const [generatorOpen, setGeneratorOpen] = useState(false);
  const [changeMasterOpen, setChangeMasterOpen] = useState(false);
  const [importExportOpen, setImportExportOpen] = useState(false);

  // Browser Bridge pairing info
  const [bridgeInfo, setBridgeInfo] = useState<{
    ok: boolean;
    serverUrl?: string;
    pairingToken?: string;
    extensionDir?: string;
    extensionExists?: boolean;
    unlocked?: boolean;
    syncedCount?: number;
  } | null>(null);
  const [showPairingToken, setShowPairingToken] = useState(false);

  const searchRef = useRef<HTMLInputElement | null>(null);

  /* =========================================================================
     PANIC LOCK & RAM ZEROING
     ========================================================================= */

  const lockVaultNow = useCallback(
    (reason?: string) => {
      cryptoKeyRef.current = null;
      setEntries([]);
      setUnlocked(false);
      setRevealedIds({});
      setUnlockPw('');
      setUnlockKeyFileText(null);
      setUnlockKeyFileName('');
      setEditorOpen(false);
      setEditingEntry(null);
      setChangeMasterOpen(false);
      setImportExportOpen(false);
      void desktopBridge.lockVaultBridge();
      if (reason) {
        onShowMessage('🔒 ĐÃ KHÓA KÉT MẬT KHẨU', reason, 'info');
      }
    },
    [onShowMessage]
  );

  // Always lock volatile bridge if component unmounts
  useEffect(() => {
    return () => {
      cryptoKeyRef.current = null;
      if (clipboardTimerRef.current) window.clearInterval(clipboardTimerRef.current);
    };
  }, []);

  // Anti-brute-force countdown ticker
  useEffect(() => {
    if (lockoutUntilMs <= Date.now()) {
      setLockoutSecsLeft(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockoutUntilMs - Date.now()) / 1000));
      setLockoutSecsLeft(rem);
    };
    tick();
    const id = window.setInterval(tick, 500);
    return () => window.clearInterval(id);
  }, [lockoutUntilMs]);

  // Auto-Lock on idle + optional Lock on window hide/blur
  useEffect(() => {
    if (!unlocked || !envelope) return;
    lastActivityRef.current = Date.now();
    const bump = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', bump, { passive: true });
    window.addEventListener('keydown', bump, { passive: true });
    window.addEventListener('click', bump, { passive: true });

    const autoLockMs = Math.max(1, envelope.autoLockMins || 5) * 60_000;
    const timer = window.setInterval(() => {
      if (Date.now() - lastActivityRef.current >= autoLockMs) {
        lockVaultNow(`Tự động khóa sau ${envelope.autoLockMins || 5} phút không thao tác để bảo vệ an toàn.`);
      }
    }, 5000);

    const onVisibility = () => {
      if (document.hidden && envelope.lockOnWindowBlur) {
        lockVaultNow('Đã tự động khóa két khi ẩn cửa sổ ứng dụng.');
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      window.removeEventListener('mousemove', bump);
      window.removeEventListener('keydown', bump);
      window.removeEventListener('click', bump);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(timer);
    };
  }, [unlocked, envelope, lockVaultNow]);

  // Press `/` to search when unlocked
  useEffect(() => {
    if (!unlocked) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [unlocked]);

  /* =========================================================================
     BROWSER AUTOFILL BRIDGE SYNC (VOLATILE RAM ONLY!)
     ========================================================================= */

  const refreshBridgeInfo = useCallback(async () => {
    const info = await desktopBridge.getVaultBridgePairingInfo();
    setBridgeInfo(info);
  }, []);

  const syncToBrowserBridge = useCallback(
    async (nextEntries: VaultEntry[], env: EncryptedPasswordVaultEnvelope | null) => {
      if (!env || env.browserBridgeEnabled === false) {
        await desktopBridge.lockVaultBridge();
        await refreshBridgeInfo();
        return;
      }
      const loginPayload = nextEntries
        .filter((e) => e.category === 'LOGIN' && (e.urls?.length || 0) > 0)
        .map((e) => ({
          id: e.id,
          title: e.title,
          username: e.username || '',
          password: e.password || '',
          urls: e.urls || [],
          totpSecret: e.totpSecret || undefined,
        }));
      await desktopBridge.syncVaultBridgeEntries(loginPayload, Math.max(2, env.autoLockMins || 5));
      await refreshBridgeInfo();
    },
    [refreshBridgeInfo]
  );

  useEffect(() => {
    if (unlocked) {
      void refreshBridgeInfo();
    }
  }, [unlocked, refreshBridgeInfo]);

  /* =========================================================================
     SAFE COPY WITH AUTO-CLEAR CLIPBOARD COUNTDOWN
     ========================================================================= */

  const clearClipboardImmediately = useCallback(() => {
    if (clipboardTimerRef.current) {
      window.clearInterval(clipboardTimerRef.current);
      clipboardTimerRef.current = null;
    }
    setClipboardSecsLeft(0);
    navigator.clipboard?.writeText(' ').catch(() => {});
  }, []);

  const handleCopySecret = useCallback(
    (secret: string, label: string) => {
      if (!secret) return;
      navigator.clipboard?.writeText(secret).catch(() => {});
      onPlayWoodenFish(0.5);
      const secs = Math.max(10, envelope?.clipboardClearSecs || 25);
      setClipboardSecsLeft(secs);
      if (clipboardTimerRef.current) window.clearInterval(clipboardTimerRef.current);
      let remaining = secs;
      clipboardTimerRef.current = window.setInterval(() => {
        remaining -= 1;
        if (remaining <= 0) {
          clearClipboardImmediately();
        } else {
          setClipboardSecsLeft(remaining);
        }
      }, 1000);
      onShowMessage(
        `📋 ĐÃ COPY ${label.toUpperCase()}`,
        `Bộ nhớ tạm (Clipboard) sẽ tự động xóa trắng sau ${secs} giây để chống rò rỉ!`,
        'info'
      );
    },
    [envelope?.clipboardClearSecs, clearClipboardImmediately, onPlayWoodenFish, onShowMessage]
  );

  /* =========================================================================
     PERSIST ENCRYPTED ENVELOPE HELPER
     ========================================================================= */

  const persistEncryptedEntries = useCallback(
    async (
      nextEntries: VaultEntry[],
      metaOverrides?: Partial<
        Pick<
          EncryptedPasswordVaultEnvelope,
          'autoLockMins' | 'clipboardClearSecs' | 'lockOnWindowBlur' | 'browserBridgeEnabled'
        >
      >
    ) => {
      const key = cryptoKeyRef.current;
      if (!key || !envelope) return;
      const nextEnvelope = await encryptPayloadWithKey(
        { schemaVersion: 1, entries: nextEntries, updatedAt: Date.now() },
        key,
        {
          version: 1,
          cipher: 'AES-256-GCM',
          kdf: 'PBKDF2-SHA256',
          iterations: envelope.iterations || VAULT_DEFAULT_ITERATIONS,
          saltB64: envelope.saltB64,
          usesKeyFile: envelope.usesKeyFile,
          keyFileHint: envelope.keyFileHint,
          autoLockMins: metaOverrides?.autoLockMins ?? envelope.autoLockMins ?? 5,
          clipboardClearSecs: metaOverrides?.clipboardClearSecs ?? envelope.clipboardClearSecs ?? 25,
          lockOnWindowBlur: metaOverrides?.lockOnWindowBlur ?? Boolean(envelope.lockOnWindowBlur),
          browserBridgeEnabled:
            metaOverrides?.browserBridgeEnabled ?? envelope.browserBridgeEnabled !== false,
          createdAt: envelope.createdAt,
        }
      );
      setEntries(nextEntries);
      onSaveEnvelope(nextEnvelope);
      void syncToBrowserBridge(nextEntries, nextEnvelope);
    },
    [envelope, onSaveEnvelope, syncToBrowserBridge]
  );

  /* =========================================================================
     SETUP / UNLOCK / RESTORE HANDLERS
     ========================================================================= */

  const handleCreateInitialVault = async (e: React.FormEvent) => {
    e.preventDefault();
    setSetupErr('');
    if (setupPw1.length < 8) {
      setSetupErr('Mật Khẩu Chủ phải dài tối thiểu 8 ký tự (khuyên dùng 12+ ký tự).');
      return;
    }
    if (setupPw1 !== setupPw2) {
      setSetupErr('Hai lần nhập Mật Khẩu Chủ không khớp nhau!');
      return;
    }
    if (setupUseKeyFile && !setupKeyFileText) {
      setSetupErr('Bạn đã bật Chìa Khóa Vật Lý 2FA — hãy bấm "Tạo & Tải file .lnkey" trước!');
      return;
    }
    setSetupBusy(true);
    try {
      const { envelope: createdEnv, cryptoKey, payload } = await createNewEncryptedVault({
        masterPassword: setupPw1,
        keyFileText: setupUseKeyFile ? setupKeyFileText : null,
        keyFileHint: setupUseKeyFile ? setupKeyFileHint : undefined,
        initialEntries: setupInitialEnpassEntries.length > 0 ? setupInitialEnpassEntries : [],
        autoLockMins: 5,
        clipboardClearSecs: 25,
        browserBridgeEnabled: true,
      });
      cryptoKeyRef.current = cryptoKey;
      setEntries(payload.entries);
      setUnlocked(true);
      setSetupPw1('');
      setSetupPw2('');
      setSetupKeyFileText(null);
      setSetupInitialEnpassEntries([]);
      setSetupEnpassFileLabel('');
      onSaveEnvelope(createdEnv);
      onPlayWoodblockStamp();
      void syncToBrowserBridge(payload.entries, createdEnv);
      onShowMessage(
        '🔐 ĐÃ KHỞI TẠO KÉT MẬT KHẨU ZERO-KNOWLEDGE!',
        payload.entries.length > 0
          ? `Đã mã hóa an toàn ${payload.entries.length} mục từ Enpass bằng AES-256-GCM + PBKDF2 600.000 vòng! Hãy xóa file JSON gốc sau khi kiểm tra xong.`
          : 'Két của bạn được bảo vệ bằng AES-256-GCM + PBKDF2 600.000 vòng. Hãy ghi nhớ kỹ Mật Khẩu Chủ!',
        'seal'
      );
    } catch (ex) {
      setSetupErr(ex instanceof Error ? ex.message : 'Lỗi khởi tạo két mật khẩu.');
    } finally {
      setSetupBusy(false);
    }
  };

  const handleUnlockVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!envelope || lockoutSecsLeft > 0) return;
    if (envelope.usesKeyFile && !unlockKeyFileText) {
      setUnlockErr('Két này bật bảo vệ 2 lớp — hãy chọn file Chìa Khóa Vật Lý (.lnkey) của bạn!');
      return;
    }
    setUnlockBusy(true);
    setUnlockErr('');
    try {
      const { payload, cryptoKey } = await decryptVaultEnvelope(
        envelope,
        unlockPw,
        envelope.usesKeyFile ? unlockKeyFileText : null
      );
      cryptoKeyRef.current = cryptoKey;
      setEntries(payload.entries);
      setUnlocked(true);
      setUnlockPw('');
      setUnlockKeyFileText(null);
      setFailedAttempts(0);
      setLockoutUntilMs(0);
      onPlayWoodblockStamp();
      void syncToBrowserBridge(payload.entries, envelope);
    } catch (ex) {
      const nextFails = failedAttempts + 1;
      setFailedAttempts(nextFails);
      const backoffSecs =
        nextFails <= 2 ? 1 : nextFails === 3 ? 3 : nextFails === 4 ? 10 : 30;
      setLockoutUntilMs(Date.now() + backoffSecs * 1000);
      setUnlockErr(
        `${ex instanceof Error ? ex.message : 'Sai mật khẩu chủ!'} (Lần sai #${nextFails} — khóa tạm ${backoffSecs}s)`
      );
    } finally {
      setUnlockBusy(false);
    }
  };

  const handleRestoreEnvelopeFromFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseEncryptedVaultExportFile(String(reader.result || ''));
      if (!parsed) {
        onShowMessage('⚠️ FILE KHÔNG HỢP LỆ', 'Vui lòng chọn đúng file sao lưu .lnvault!', 'danger');
        return;
      }
      lockVaultNow();
      onSaveEnvelope(parsed);
      onPlayWoodblockStamp();
      onShowMessage(
        '📥 ĐÃ NẠP FILE KÉT MÃ HÓA (.lnvault)',
        `Đã khôi phục két mã hóa (${parsed.itemCountHint ?? '?'} mục). Hãy nhập Mật Khẩu Chủ để mở khóa!`,
        'seal'
      );
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  /* =========================================================================
     CRUD & ACTIONS INSIDE UNLOCKED VAULT
     ========================================================================= */

  const handleSaveEntry = useCallback(
    (payload: Omit<VaultEntry, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => {
      const now = Date.now();
      let nextList: VaultEntry[];
      if (existingId) {
        nextList = entries.map((item) =>
          item.id === existingId ? { ...item, ...payload, updatedAt: now } : item
        );
      } else {
        const created: VaultEntry = {
          ...payload,
          id: `vlt-${now}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: now,
          updatedAt: now,
        };
        nextList = [created, ...entries];
      }
      onPlayWoodblockStamp();
      void persistEncryptedEntries(nextList);
      onShowMessage(
        existingId ? '🔐 ĐÃ CẬP NHẬT & MÃ HÓA LẠI' : '🔐 ĐÃ MÃ HÓA & LƯU VÀO KÉT',
        `"${payload.title}" đã được mã hóa AES-256-GCM an toàn.`,
        'seal'
      );
    },
    [entries, persistEncryptedEntries, onPlayWoodblockStamp, onShowMessage]
  );

  const handleDeleteEntry = useCallback(
    (id: string) => {
      onPlayWoodenFish(0.5);
      const nextList = entries.filter((e) => e.id !== id);
      void persistEncryptedEntries(nextList);
    },
    [entries, persistEncryptedEntries, onPlayWoodenFish]
  );

  const handleMergeEntries = useCallback(
    (incoming: VaultEntry[], sourceLabel: string) => {
      const map = new Map(entries.map((e) => [e.id, e]));
      for (const item of incoming) {
        map.set(item.id, item);
      }
      const merged = Array.from(map.values()).sort((a, b) => b.updatedAt - a.updatedAt);
      onPlayWoodblockStamp();
      void persistEncryptedEntries(merged);
      onShowMessage('✅ ĐÃ NHẬP & MÃ HÓA VÀO KÉT', `Đã gộp từ ${sourceLabel}.`, 'seal');
    },
    [entries, persistEncryptedEntries, onPlayWoodblockStamp, onShowMessage]
  );

  const handleChangeMasterPassword = useCallback(
    async (params: {
      newMasterPassword: string;
      keyFileText: string | null;
      keyFileHint?: string;
    }) => {
      const { envelope: nextEnv, cryptoKey } = await createNewEncryptedVault({
        masterPassword: params.newMasterPassword,
        keyFileText: params.keyFileText,
        keyFileHint: params.keyFileHint,
        initialEntries: entries,
        autoLockMins: envelope?.autoLockMins ?? 5,
        clipboardClearSecs: envelope?.clipboardClearSecs ?? 25,
        lockOnWindowBlur: Boolean(envelope?.lockOnWindowBlur),
        browserBridgeEnabled: envelope?.browserBridgeEnabled !== false,
      });
      cryptoKeyRef.current = cryptoKey;
      onSaveEnvelope(nextEnv);
      onPlayWoodblockStamp();
      onShowMessage(
        '🔑 ĐÃ ĐỔI MẬT KHẨU CHỦ & TÁI MÃ HÓA THÀNH CÔNG',
        'Toàn bộ két đã được mã hóa lại với Salt 256-bit mới + 600.000 vòng PBKDF2!',
        'seal'
      );
    },
    [entries, envelope, onSaveEnvelope, onPlayWoodblockStamp, onShowMessage]
  );

  const handleAutoType = useCallback(
    async (entry: VaultEntry) => {
      onPlayWoodenFish(0.6);
      onShowMessage(
        '⌨️ ĐANG TỰ GÕ (AUTO-TYPE)...',
        `Tự chuyển về cửa sổ trước đó và gõ tài khoản "${entry.title}" (không đi qua clipboard)!`,
        'info'
      );
      const res = await desktopBridge.triggerVaultAutoType({
        username: entry.username || '',
        password: entry.password || '',
        pressEnter: false,
        switchPrevWindow: true,
        delayMs: 400,
      });
      if (!res.ok) {
        onShowMessage('⚠️ KHÔNG THỂ AUTO-TYPE', res.error || 'Hãy thử Copy hoặc dùng Extension trình duyệt.', 'danger');
      }
    },
    [onPlayWoodenFish, onShowMessage]
  );

  /* =========================================================================
     COMPUTED FILTERED LIST & SECURITY AUDIT
     ========================================================================= */

  const auditReport = useMemo(() => computeVaultSecurityAudit(entries), [entries]);

  const allVaultTags = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of entries) {
      for (const t of e.tags || []) {
        const clean = String(t || '').trim();
        if (!clean) continue;
        map.set(clean, (map.get(clean) || 0) + 1);
      }
    }
    return Array.from(map.entries())
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
  }, [entries]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...entries]
      .filter((e) => {
        if (catFilter === 'FAV' && !e.isFavorite) return false;
        if (catFilter !== 'ALL' && catFilter !== 'FAV' && e.category !== catFilter) return false;
        if (tagFilter && !(e.tags || []).includes(tagFilter)) return false;
        if (q) {
          const cfText = (e.customFields || []).map((c) => `${c.label} ${c.value}`).join(' ');
          const hay = `${e.title} ${e.username || ''} ${(e.urls || []).join(' ')} ${(e.tags || []).join(' ')} ${e.notes || ''} ${cfText}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (Boolean(a.isFavorite) !== Boolean(b.isFavorite)) return a.isFavorite ? -1 : 1;
        return b.updatedAt - a.updatedAt;
      });
  }, [entries, catFilter, tagFilter, searchQuery]);

  /* =========================================================================
     RENDER 1: FIRST-TIME VAULT SETUP SCREEN
     ========================================================================= */

  if (!envelope) {
    const strength = evaluatePasswordStrength(setupPw1);
    return (
      <div className="vlt-app-root">
        <div className="vlt-gate-wrapper">
          <div className="zen-card vlt-gate-card">
            <div className="vlt-gate-hero">
              <div className="vlt-shield-orb">🛡️</div>
              <span className="zen-tag-red">ZERO-KNOWLEDGE PASSWORD VAULT • AES-256-GCM + PBKDF2 600K</span>
              <h1>🔐 Khởi Tạo Két Mật Khẩu Bất Khả Xâm Phạm</h1>
              <p>
                Toàn bộ tài khoản và mật khẩu của bạn được mã hóa đầu cuối ngay trên RAM trước khi
                ghi xuống ổ cứng. Kể cả có ai sao chép toàn bộ thư mục ứng dụng, thứ họ thu được
                chỉ là dữ liệu mã hóa vô nghĩa nếu không có <strong>Mật Khẩu Chủ</strong> của bạn.
              </p>
            </div>

            <div className="vlt-setup-split">
              <form className="nv-modal-form" onSubmit={handleCreateInitialVault}>
                <h3 style={{ margin: 0, color: '#f6f4ee' }}>1. Tạo Két Mật Khẩu Mới</h3>
                <div>
                  <label className="zen-label">🔑 Đặt Mật Khẩu Chủ (Master Password)</label>
                  <input
                    type="password"
                    className="zen-input"
                    placeholder="Tối thiểu 8 ký tự — nên đặt 1 câu dài dễ nhớ nhưng khó đoán..."
                    value={setupPw1}
                    onChange={(e) => setSetupPw1(e.target.value)}
                    required
                    autoFocus
                  />
                  {setupPw1 && (
                    <div className="vlt-strength-wrap">
                      <div className="vlt-strength-bar-bg">
                        <div
                          className="vlt-strength-bar-fill"
                          style={{ width: `${strength.score}%`, background: strength.color }}
                        />
                      </div>
                      <span style={{ color: strength.color, fontSize: 12, fontWeight: 700 }}>
                        {strength.label} • {strength.entropyBits} bit • Phá mất {strength.crackTimeHint}
                      </span>
                    </div>
                  )}
                </div>

                <div>
                  <label className="zen-label">🔁 Nhập lại Mật Khẩu Chủ</label>
                  <input
                    type="password"
                    className="zen-input"
                    placeholder="Nhập lại chính xác Mật Khẩu Chủ..."
                    value={setupPw2}
                    onChange={(e) => setSetupPw2(e.target.value)}
                    required
                  />
                </div>

                <div className="vlt-keyfile-box">
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={setupUseKeyFile}
                      onChange={(e) => setSetupUseKeyFile(e.target.checked)}
                    />
                    <FileKey2 size={16} color="#f0c878" />
                    <span>Bật thêm Chìa Khóa Vật Lý 2FA (.lnkey — Tùy chọn siêu bảo mật)</span>
                  </label>
                  <p className="nv-muted-empty" style={{ marginTop: 6 }}>
                    Cất file <code>.lnkey</code> vào USB hoặc thư mục riêng. Khi mở két phải có CẢ
                    Mật Khẩu Chủ lẫn file này — chống trộm tuyệt đối 2 lớp!
                  </p>
                  {setupUseKeyFile && (
                    <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="zen-btn zen-btn-seal"
                        style={{ fontSize: 12.5, padding: '7px 12px' }}
                        onClick={() => {
                          const content = generateKeyFileContent();
                          const fname = `len-nui-master-key-${new Date().toISOString().slice(0, 10)}.lnkey`;
                          downloadLocalFile(fname, content, 'application/json;charset=utf-8');
                          setSetupKeyFileText(content);
                          setSetupKeyFileHint(fname);
                        }}
                      >
                        <Download size={14} /> Tạo &amp; Tải file .lnkey ngay
                      </button>
                      {setupKeyFileHint && (
                        <span className="nv-chip" style={{ color: '#a8d8c6' }}>
                          ✓ Đã tạo: {setupKeyFileHint}
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="vlt-keyfile-box" style={{ borderColor: 'rgba(125, 191, 168, 0.35)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
                    <div>
                      <strong style={{ fontSize: 13, color: '#a8d8c6' }}>
                        🔑 Chuyển dữ liệu từ Enpass ngay khi tạo két (Tùy chọn)
                      </strong>
                      <p className="nv-muted-empty" style={{ marginTop: 3 }}>
                        Chọn file Enpass JSON (VD: <code>enpww.json</code>) để mã hóa thẳng toàn bộ tài khoản &amp; thư mục vào két mới!
                      </p>
                    </div>
                    <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', fontSize: 12.5, padding: '7px 12px' }}>
                      <Upload size={14} /> Chọn file Enpass JSON
                      <input
                        type="file"
                        accept=".json,application/json"
                        style={{ display: 'none' }}
                        onChange={(ev) => {
                          const f = ev.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => {
                            const res = parseEnpassJson(String(r.result || ''));
                            if (!res || res.entries.length === 0) {
                              setSetupErr('File đã chọn không đúng định dạng Enpass JSON.');
                              return;
                            }
                            setSetupErr('');
                            setSetupInitialEnpassEntries(res.entries);
                            setSetupEnpassFileLabel(`${f.name} (${res.entries.length} mục • ${res.folderCount} thư mục)`);
                          };
                          r.readAsText(f, 'utf-8');
                          ev.target.value = '';
                        }}
                      />
                    </label>
                  </div>
                  {setupEnpassFileLabel && (
                    <div className="vlt-ok-banner" style={{ marginTop: 8, padding: '7px 11px', fontSize: 12.5 }}>
                      ✓ Đã sẵn sàng nhập: <strong>{setupEnpassFileLabel}</strong> — đặt Mật Khẩu Chủ ở trên rồi bấm Tạo Két!
                    </div>
                  )}
                </div>

                <div className="vlt-warn-inline">
                  <ShieldAlert size={15} />
                  <span>
                    <strong>Nguyên tắc Zero-Knowledge:</strong> App KHÔNG lưu Mật Khẩu Chủ ở bất cứ
                    đâu. Nếu bạn quên, không ai có thể mở lại két!
                  </span>
                </div>

                {setupErr && <div className="vlt-error-banner">{setupErr}</div>}

                <button type="submit" className="zen-btn zen-btn-seal" disabled={setupBusy} style={{ padding: '12px 18px', fontSize: 14.5 }}>
                  <ShieldCheck size={17} />{' '}
                  {setupBusy ? 'Đang khởi tạo mã hóa 600.000 vòng...' : 'Tạo & Mở Két Mật Khẩu Ngay'}
                </button>
              </form>

              {/* Right Column: Restore from another PC */}
              <div className="vlt-restore-side-card">
                <h3 style={{ margin: '0 0 8px', color: '#a8d8c6' }}>
                  2. Đã Có File Két Từ Máy Khác?
                </h3>
                <p className="nv-muted-empty" style={{ marginBottom: 14 }}>
                  Nếu trước đây bạn đã xuất file mã hóa <code>.lnvault</code> từ máy cũ, chỉ cần chọn
                  file đó ở đây rồi nhập Mật Khẩu Chủ là có lại ngay toàn bộ tài khoản &amp; mật khẩu!
                </p>
                <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', display: 'inline-flex' }}>
                  <Upload size={15} /> Nhập file két (.lnvault) từ máy khác
                  <input
                    type="file"
                    accept=".lnvault,.json"
                    style={{ display: 'none' }}
                    onChange={handleRestoreEnvelopeFromFile}
                  />
                </label>

                <div className="vlt-security-specs">
                  <div><strong>🔒 Mã hóa dữ liệu:</strong> AES-256-GCM (xác thực chống sửa đổi)</div>
                  <div><strong>🧮 Băm khóa KDF:</strong> PBKDF2-HMAC-SHA256 (600.000 vòng chuẩn OWASP)</div>
                  <div><strong>🌐 Điền trình duyệt:</strong> Extension Chrome/Edge ghép nối token 256-bit + Auto-Type</div>
                  <div><strong>🧹 Tự dọn dấu vết:</strong> Tự khóa khi rảnh + tự xóa trắng Clipboard</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER 2: LOCKED VAULT GATE SCREEN
     ========================================================================= */

  if (!unlocked) {
    return (
      <div className="vlt-app-root">
        <div className="vlt-gate-wrapper">
          <div className="zen-card vlt-gate-card vlt-lock-card">
            <div className="vlt-gate-hero">
              <div className="vlt-shield-orb is-locked">🔒</div>
              <span className="zen-tag-red">
                KÉT ĐANG KHÓA AN TOÀN • {envelope.cipher} • {(envelope.iterations || VAULT_DEFAULT_ITERATIONS).toLocaleString('vi-VN')} VÒNG
              </span>
              <h1>Nhập Mật Khẩu Chủ Để Giải Mã Két</h1>
              <p>
                Đang bảo vệ an toàn <strong>{envelope.itemCountHint ?? 0} mục bí mật</strong> trong
                dạng mã hóa tuyệt đối. Mọi cầu nối trình duyệt đều đang ngắt cho tới khi bạn mở khóa.
              </p>
            </div>

            <form className="nv-modal-form" onSubmit={handleUnlockVault} style={{ maxWidth: 460, margin: '0 auto', width: '100%' }}>
              <div>
                <label className="zen-label">🔑 Mật Khẩu Chủ</label>
                <div className="vlt-pw-input-row">
                  <input
                    type={unlockShowPw ? 'text' : 'password'}
                    className="zen-input"
                    placeholder="Nhập Mật Khẩu Chủ rồi nhấn Enter..."
                    value={unlockPw}
                    onChange={(e) => setUnlockPw(e.target.value)}
                    disabled={lockoutSecsLeft > 0 || unlockBusy}
                    required
                    autoFocus
                  />
                  <button
                    type="button"
                    className="nv-icon-btn"
                    onClick={() => setUnlockShowPw((v) => !v)}
                  >
                    {unlockShowPw ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </div>

              {envelope.usesKeyFile && (
                <div className="vlt-keyfile-box">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700, fontSize: 13 }}>
                    <FileKey2 size={15} color="#f0c878" />
                    <span>Yêu cầu Chìa Khóa Vật Lý 2FA {envelope.keyFileHint ? `(${envelope.keyFileHint})` : ''}</span>
                  </div>
                  <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 8, flexWrap: 'wrap' }}>
                    <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', fontSize: 12.5, padding: '7px 12px' }}>
                      <Upload size={14} /> Chọn file .lnkey
                      <input
                        type="file"
                        accept=".lnkey,.json,.key,.txt"
                        style={{ display: 'none' }}
                        onChange={(ev) => {
                          const f = ev.target.files?.[0];
                          if (!f) return;
                          const r = new FileReader();
                          r.onload = () => {
                            setUnlockKeyFileText(String(r.result || ''));
                            setUnlockKeyFileName(f.name);
                          };
                          r.readAsText(f, 'utf-8');
                          ev.target.value = '';
                        }}
                      />
                    </label>
                    {unlockKeyFileName && (
                      <span className="nv-chip" style={{ color: '#a8d8c6' }}>
                        ✓ {unlockKeyFileName}
                      </span>
                    )}
                  </div>
                </div>
              )}

              {unlockErr && <div className="vlt-error-banner">{unlockErr}</div>}

              <button
                type="submit"
                className="zen-btn zen-btn-seal"
                disabled={unlockBusy || lockoutSecsLeft > 0}
                style={{ padding: '12px 18px', fontSize: 14.5 }}
              >
                <Unlock size={16} />{' '}
                {lockoutSecsLeft > 0
                  ? `Chờ ${lockoutSecsLeft}s trước khi thử lại...`
                  : unlockBusy
                  ? 'Đang giải mã AES-256-GCM...'
                  : 'Mở Khóa Két Mật Khẩu'}
              </button>

              <div style={{ textAlign: 'center', marginTop: 8 }}>
                <label className="nv-qc-expand-btn" style={{ cursor: 'pointer' }}>
                  📥 Thay thế két hiện tại bằng file sao lưu .lnvault khác
                  <input
                    type="file"
                    accept=".lnvault,.json"
                    style={{ display: 'none' }}
                    onChange={handleRestoreEnvelopeFromFile}
                  />
                </label>
              </div>
            </form>
          </div>
        </div>
      </div>
    );
  }

  /* =========================================================================
     RENDER 3: UNLOCKED VAULT WORKSPACE
     ========================================================================= */

  return (
    <div className="vlt-app-root">
      {/* HEADER */}
      <header className="vlt-top-header">
        <div className="nv-brand-block">
          <div className="vlt-brand-seal">🛡️</div>
          <div>
            <span className="zen-tag-red">
              🟢 ĐANG MỞ KHÓA TRONG RAM • AES-256-GCM • TỰ KHÓA SAU {envelope.autoLockMins || 5} PHÚT
            </span>
            <h1 className="nv-brand-title">🔐 Két Mật Khẩu Zero-Knowledge</h1>
          </div>
        </div>

        <div className="nv-header-controls">
          <button
            type="button"
            className="zen-btn zen-btn-outline"
            onClick={() => setGeneratorOpen(true)}
          >
            <RefreshCw size={14} /> <span>Sinh Mật Khẩu</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            onClick={() => setImportExportOpen(true)}
          >
            <Download size={14} /> <span>Xuất / Nhập .lnvault</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-danger"
            onClick={() => lockVaultNow('Bạn đã khóa két thủ công. Toàn bộ dữ liệu trong RAM & Cầu nối trình duyệt đã được xóa sạch!')}
            title="Khóa két ngay lập tức & xóa dữ liệu giải mã khỏi RAM"
          >
            <Lock size={14} /> <span>Khóa Két Ngay</span>
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            onClick={() => {
              setEditingEntry(null);
              setEditorOpen(true);
            }}
          >
            <Plus size={16} /> <span>Thêm Tài Khoản</span>
          </button>
        </div>
      </header>

      {/* LIVE CLIPBOARD AUTO-CLEAR COUNTDOWN BANNER */}
      {clipboardSecsLeft > 0 && (
        <div className="vlt-clipboard-banner">
          <span>
            🧹 <strong>Bảo vệ Bộ nhớ tạm:</strong> Sẽ tự động xóa trắng mật khẩu khỏi Clipboard sau{' '}
            <strong>{clipboardSecsLeft} giây</strong>.
          </span>
          <button type="button" className="nv-mini-action" onClick={clearClipboardImmediately}>
            Xóa Clipboard ngay
          </button>
        </div>
      )}

      {/* 4 SUBTABS */}
      <nav className="vlt-subtabs-nav" role="tablist">
        {(
          [
            {
              id: 'ALL',
              label: '1. 🔐 Kho Tài Khoản',
              icon: <KeyRound size={15} />,
              badge: `${entries.length} mục`,
            },
            {
              id: 'BROWSER',
              label: '2. 🌐 Tự Điền Trình Duyệt (Chrome/Edge)',
              icon: <Chrome size={15} />,
              badge: envelope.browserBridgeEnabled !== false ? '🟢 Sẵn sàng' : 'Tắt',
            },
            {
              id: 'AUDIT',
              label: '3. 🛡️ Kiểm Toán Bảo Mật',
              icon: <ShieldCheck size={15} />,
              badge: `${auditReport.securityScore}/100`,
            },
            {
              id: 'SECURITY',
              label: '4. ⚙️ An Ninh & Sao Lưu',
              icon: <Settings size={15} />,
              badge: envelope.usesKeyFile ? '2FA KeyFile' : 'AES-256',
            },
          ] as Array<{ id: VaultSubTab; label: string; icon: React.ReactNode; badge: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={subTab === tab.id}
            className={`vlt-subtab-btn ${subTab === tab.id ? 'active' : ''}`}
            onClick={() => {
              onPlayWoodenFish(0.4);
              setSubTab(tab.id);
            }}
          >
            {tab.icon}
            <span>{tab.label}</span>
            <span className="nv-subtab-badge">{tab.badge}</span>
          </button>
        ))}
      </nav>

      {/* ===================================================================
          TAB 1: ALL ACCOUNTS & SECRETS
         =================================================================== */}
      {subTab === 'ALL' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-search-strip" style={{ marginBottom: 14 }}>
            <div className="nv-search-box">
              <Search size={15} />
              <input
                ref={searchRef}
                type="text"
                className="nv-search-input"
                placeholder="Tìm nhanh theo tên trang, email, domain, #tag... (Phím tắt: /)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              {searchQuery && (
                <button type="button" className="nv-clear-btn" onClick={() => setSearchQuery('')}>
                  ✕
                </button>
              )}
            </div>

            <div className="nv-filter-group">
              <button
                type="button"
                className={`nv-filter-pill ${catFilter === 'ALL' ? 'active' : ''}`}
                onClick={() => setCatFilter('ALL')}
              >
                Tất cả ({entries.length})
              </button>
              <button
                type="button"
                className={`nv-filter-pill ${catFilter === 'FAV' ? 'active' : ''}`}
                onClick={() => setCatFilter('FAV')}
              >
                ⭐ Yêu thích ({entries.filter((e) => e.isFavorite).length})
              </button>
              {(Object.keys(VAULT_CATEGORY_META) as VaultItemCategory[]).map((ck) => (
                <button
                  key={ck}
                  type="button"
                  className={`nv-filter-pill ${catFilter === ck ? 'active' : ''}`}
                  onClick={() => setCatFilter(ck)}
                >
                  {VAULT_CATEGORY_META[ck].icon} {VAULT_CATEGORY_META[ck].shortLabel}
                </button>
              ))}
            </div>
          </div>

          {allVaultTags.length > 0 && (
            <div className="vlt-folder-bar">
              <span className="nv-muted-tiny" style={{ fontWeight: 700 }}>
                📁 Thư mục / Nhãn:
              </span>
              <button
                type="button"
                className={`nv-tag-chip ${tagFilter === null ? 'active' : ''}`}
                onClick={() => setTagFilter(null)}
              >
                Tất cả
              </button>
              {allVaultTags.map((t) => (
                <button
                  key={t.tag}
                  type="button"
                  className={`nv-tag-chip ${tagFilter === t.tag ? 'active' : ''}`}
                  onClick={() => setTagFilter(tagFilter === t.tag ? null : t.tag)}
                >
                  #{t.tag} <small>({t.count})</small>
                </button>
              ))}
            </div>
          )}

          {filteredEntries.length === 0 ? (
            <div className="zen-card nv-empty-state">
              <span style={{ fontSize: 38 }}>🔐</span>
              <h4>{entries.length === 0 ? 'Két của bạn đang trống và sẵn sàng!' : 'Không tìm thấy tài khoản nào khớp bộ lọc'}</h4>
              <p>
                Thêm tài khoản Google, Facebook, GitHub, Ngân hàng... hoặc bấm{' '}
                <strong>Nhập từ Enpass JSON / Chrome CSV</strong> để chuyển toàn bộ mật khẩu vào két mã hóa trong 1 giây!
              </p>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setEditingEntry(null);
                    setEditorOpen(true);
                  }}
                >
                  <Plus size={15} /> Thêm tài khoản đầu tiên
                </button>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setImportExportOpen(true)}
                >
                  <Upload size={15} /> Nhập nhanh từ Enpass JSON / Chrome / .lnvault
                </button>
              </div>
            </div>
          ) : (
            <div className="vlt-entries-grid">
              {filteredEntries.map((entry) => {
                const meta = VAULT_CATEGORY_META[entry.category] || VAULT_CATEGORY_META.LOGIN;
                const isRev = Boolean(revealedIds[entry.id]);
                const pwStr = evaluatePasswordStrength(entry.password || '');
                const firstUrl = entry.urls?.[0];
                const hostDisplay = firstUrl ? extractHostnameFromUrl(firstUrl) : '';

                return (
                  <article key={entry.id} className={`vlt-entry-card ${entry.isFavorite ? 'is-fav' : ''}`}>
                    <div className="vlt-entry-top">
                      <div className="vlt-entry-icon" style={{ borderColor: `${meta.color}55`, color: meta.color }}>
                        {meta.icon}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div className="vlt-entry-title-row">
                          <strong>{entry.title}</strong>
                          {entry.isFavorite && <Star size={13} color="#f0c878" fill="#f0c878" />}
                        </div>
                        <div className="vlt-entry-sub">
                          {entry.category === 'CARD'
                            ? entry.cardHolder || 'Thẻ thanh toán'
                            : entry.username || hostDisplay || meta.label}
                        </div>
                      </div>

                      <div className="nv-card-actions">
                        {firstUrl && (
                          <button
                            type="button"
                            className="nv-icon-btn"
                            title={`Mở trang ${firstUrl}`}
                            onClick={() => {
                              const href = /^https?:\/\//i.test(firstUrl) ? firstUrl : `https://${firstUrl}`;
                              window.open(href, '_blank', 'noopener,noreferrer');
                            }}
                          >
                            <ExternalLink size={13} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="nv-icon-btn"
                          title="Chỉnh sửa"
                          onClick={() => {
                            setEditingEntry(entry);
                            setEditorOpen(true);
                          }}
                        >
                          <Edit3 size={13} />
                        </button>
                      </div>
                    </div>

                    {/* Secret Display Row */}
                    {(entry.password || entry.cardNumber) && (
                      <div className="vlt-secret-row">
                        <code className="vlt-secret-val">
                          {isRev
                            ? entry.category === 'CARD'
                              ? `${entry.cardNumber} • ${entry.cardExpiry || '--/--'} • CVV ${entry.cardCvv || '***'}`
                              : entry.password
                            : '••••••••••••••••'}
                        </code>
                        {entry.category === 'LOGIN' && entry.password && (
                          <span
                            className="vlt-strength-dot"
                            style={{ background: pwStr.color }}
                            title={`Độ mạnh: ${pwStr.label} (${pwStr.entropyBits} bit)`}
                          />
                        )}
                        <button
                          type="button"
                          className="nv-icon-btn"
                          onClick={() =>
                            setRevealedIds((prev) => ({ ...prev, [entry.id]: !prev[entry.id] }))
                          }
                          title={isRev ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        >
                          {isRev ? <EyeOff size={13} /> : <Eye size={13} />}
                        </button>
                      </div>
                    )}

                    {/* Live 2FA TOTP Authenticator */}
                    {entry.totpSecret && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <VaultTotpBadge
                          secret={entry.totpSecret}
                          onCopyCode={(code) => handleCopySecret(code, 'mã 2FA 6 số')}
                        />
                      </div>
                    )}

                    {entry.customFields && entry.customFields.length > 0 && (
                      <div className="vlt-custom-fields-box">
                        {entry.customFields.slice(0, isRev ? entry.customFields.length : 3).map((cf) => (
                          <div key={cf.id} className="vlt-cf-line">
                            <span className="vlt-cf-label">{cf.label}:</span>
                            <code className="vlt-cf-val">
                              {cf.hidden && !isRev ? '••••••••' : cf.value}
                            </code>
                            <button
                              type="button"
                              className="nv-icon-btn"
                              style={{ width: 22, height: 22 }}
                              title={`Copy ${cf.label}`}
                              onClick={() => handleCopySecret(cf.value, cf.label)}
                            >
                              <Copy size={11} />
                            </button>
                          </div>
                        ))}
                        {!isRev && entry.customFields.length > 3 && (
                          <span className="nv-muted-tiny">
                            +{entry.customFields.length - 3} trường thêm (bấm 👁 hoặc Sửa để xem hết)
                          </span>
                        )}
                      </div>
                    )}

                    {entry.tags && entry.tags.length > 0 && (
                      <div className="nv-tag-row">
                        {entry.tags.map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={`nv-tag-chip ${tagFilter === t ? 'active' : ''}`}
                            onClick={() => setTagFilter(tagFilter === t ? null : t)}
                          >
                            #{t}
                          </button>
                        ))}
                      </div>
                    )}

                    {entry.notes && (
                      <p className="vlt-entry-note-preview">
                        {isRev ? entry.notes : '🔒 Ghi chú bảo mật (bấm biểu tượng con mắt để xem)'}
                      </p>
                    )}

                    {/* Quick Action Bar */}
                    <div className="vlt-entry-actions">
                      {entry.username && (
                        <button
                          type="button"
                          className="vlt-act-btn"
                          onClick={() => handleCopySecret(entry.username!, 'tên đăng nhập')}
                        >
                          <Copy size={12} /> User
                        </button>
                      )}
                      {entry.password && (
                        <button
                          type="button"
                          className="vlt-act-btn is-primary"
                          onClick={() => handleCopySecret(entry.password!, 'mật khẩu')}
                        >
                          <KeyRound size={12} /> Copy MK
                        </button>
                      )}
                      {entry.cardNumber && (
                        <button
                          type="button"
                          className="vlt-act-btn is-primary"
                          onClick={() => handleCopySecret(entry.cardNumber!, 'số thẻ')}
                        >
                          <Copy size={12} /> Copy Số thẻ
                        </button>
                      )}
                      {entry.category === 'LOGIN' && (entry.username || entry.password) && (
                        <button
                          type="button"
                          className="vlt-act-btn is-autotype"
                          onClick={() => void handleAutoType(entry)}
                          title="Kiểu KeePassXC: Tự nhảy về cửa sổ trình duyệt/app vừa mở trước đó và tự gõ Tài khoản → Tab → Mật khẩu (không dùng clipboard!)"
                        >
                          <Keyboard size={12} /> Tự gõ
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          TAB 2: BROWSER AUTOFILL EXTENSION & AUTO-TYPE GUIDE
         =================================================================== */}
      {subTab === 'BROWSER' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-archive-grid">
            <div className="zen-card">
              <span className="zen-tag-red">🌐 PHƯƠNG ÁN 1 (KHUYÊN DÙNG) — EXTENSION CHROME / EDGE / BRAVE</span>
              <h3 style={{ marginTop: 6, marginBottom: 10 }}>
                Tự điền Tài khoản, Mật khẩu &amp; 2FA trực tiếp trên mọi trang Web
              </h3>

              <div className="vlt-bridge-status-card">
                <div>
                  <strong>Trạng thái Cầu Nối Bảo Mật (Vault Bridge):</strong>
                  <p className="nv-muted-empty" style={{ marginTop: 3 }}>
                    {envelope.browserBridgeEnabled !== false
                      ? `🟢 ĐANG BẬT — Đồng bộ ${bridgeInfo?.syncedCount ?? 0} tài khoản có URL trong RAM (tự hủy ngay khi bạn khóa Két).`
                      : '⚪ ĐANG TẮT — Extension sẽ không nhận được tài khoản nào.'}
                  </p>
                </div>
                <button
                  type="button"
                  className={`zen-btn ${envelope.browserBridgeEnabled !== false ? 'zen-btn-outline' : 'zen-btn-seal'}`}
                  onClick={() => {
                    const nextEnabled = envelope.browserBridgeEnabled === false;
                    void persistEncryptedEntries(entries, { browserBridgeEnabled: nextEnabled });
                  }}
                >
                  {envelope.browserBridgeEnabled !== false ? 'Tắt Cầu Nối' : 'Bật Cầu Nối'}
                </button>
              </div>

              <div className="vlt-pairing-box">
                <label className="zen-label">1. Địa chỉ máy chủ cục bộ (Server URL)</label>
                <div className="vlt-pw-input-row">
                  <input
                    type="text"
                    className="zen-input"
                    readOnly
                    value={bridgeInfo?.serverUrl || 'http://127.0.0.1:5173'}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 13 }}
                  />
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => {
                      navigator.clipboard
                        ?.writeText(bridgeInfo?.serverUrl || 'http://127.0.0.1:5173')
                        .catch(() => {});
                      onShowMessage('📋 ĐÃ COPY SERVER URL', 'Dán vào cài đặt Extension trình duyệt.', 'info');
                    }}
                  >
                    <Copy size={13} /> Copy
                  </button>
                </div>

                <label className="zen-label" style={{ marginTop: 12 }}>
                  2. Mã Ghép Nối 256-bit (Pairing Token — Chống trang web lạ truy cập trộm)
                </label>
                <div className="vlt-pw-input-row">
                  <input
                    type={showPairingToken ? 'text' : 'password'}
                    className="zen-input"
                    readOnly
                    value={bridgeInfo?.pairingToken || '(Khởi động lại app để bật máy chủ cầu nối)'}
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
                  />
                  <button
                    type="button"
                    className="nv-icon-btn"
                    onClick={() => setShowPairingToken((v) => !v)}
                  >
                    {showPairingToken ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    disabled={!bridgeInfo?.pairingToken}
                    onClick={() => {
                      if (!bridgeInfo?.pairingToken) return;
                      navigator.clipboard?.writeText(bridgeInfo.pairingToken).catch(() => {});
                      onShowMessage('🔑 ĐÃ COPY MÃ GHÉP NỐI 256-BIT', 'Dán mã này vào popup của Extension Lên Núi Vault!', 'seal');
                    }}
                  >
                    <Copy size={13} /> Copy Mã
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    title="Tạo mã 256-bit mới (vô hiệu hóa mọi trình duyệt cũ)"
                    onClick={async () => {
                      const res = await desktopBridge.rotateVaultBridgeToken();
                      if (res.ok) {
                        await refreshBridgeInfo();
                        onShowMessage('🔄 ĐÃ ĐỔI MÃ GHÉP NỐI MỚI', 'Mã cũ đã bị thu hồi ngay lập tức.', 'seal');
                      }
                    }}
                  >
                    <RefreshCw size={13} /> Đổi mã
                  </button>
                </div>
              </div>

              <div className="vlt-install-steps">
                <h4>🚀 Cài Extension vào Chrome / Edge / Brave chỉ trong 15 giây:</h4>
                <ol>
                  <li>
                    Mở trình duyệt Chrome/Edge, gõ lên thanh địa chỉ: <code>chrome://extensions</code>{' '}
                    (hoặc <code>edge://extensions</code>).
                  </li>
                  <li>
                    Bật công tắc <strong>Chế độ dành cho nhà phát triển (Developer mode)</strong> ở góc trên bên phải.
                  </li>
                  <li>
                    Bấm <strong>Tải tiện ích đã giải nén (Load unpacked)</strong> → chọn thư mục{' '}
                    <code>extensions\len-nui-autofill</code> (bấm nút bên dưới để mở nhanh thư mục!).
                  </li>
                  <li>
                    Bấm vào biểu tượng 🔐 <strong>Lên Núi Vault</strong> trên thanh công cụ trình duyệt → dán{' '}
                    <strong>Mã Ghép Nối 256-bit</strong> → Xong! Từ nay mỗi khi bạn bấm vào ô đăng
                    nhập trên Google, Facebook, GitHub... bảng tự điền sẽ hiện ra ngay (hoặc bấm{' '}
                    <code>Alt + Shift + L</code>).
                  </li>
                </ol>
                <button
                  type="button"
                  className="zen-btn zen-btn-primary"
                  onClick={async () => {
                    const res = await desktopBridge.openVaultExtensionFolder();
                    if (res.ok) {
                      onShowMessage('📂 ĐÃ MỞ THƯ MỤC EXTENSION', res.folder || 'extensions\\len-nui-autofill', 'info');
                    }
                  }}
                >
                  <FolderOpen size={15} /> Mở thư mục Extension trên máy ngay
                </button>
              </div>
            </div>

            <div className="zen-card">
              <span className="zen-tag-red">⌨️ PHƯƠNG ÁN 2 — TỰ GÕ TRỰC TIẾP (AUTO-TYPE KIỂU KEEPASSXC)</span>
              <h3 style={{ marginTop: 6, marginBottom: 10 }}>
                Không cần cài Extension — Chạy được trên MỌI trình duyệt &amp; App Windows!
              </h3>
              <p className="nv-muted-empty" style={{ marginBottom: 12 }}>
                Dùng được cho cả Google Chrome, Firefox, Zalo PC, Discord, Steam, Game launcher...
                mà <strong>không hề đụng vào Clipboard</strong>:
              </p>
              <ol className="vlt-simple-ol">
                <li>Đặt con trỏ chuột sẵn vào ô nhập Email / Tài khoản ở trình duyệt hoặc app cần đăng nhập.</li>
                <li>Chuyển sang Super App Lên Núi (Alt+Tab), bấm nút <strong>⌨️ Tự gõ</strong> trên tài khoản đó.</li>
                <li>Hệ thống tự Alt+Tab quay lại đúng cửa sổ vừa mở và tự gõ chính xác <code>Tài khoản → Tab → Mật khẩu</code>!</li>
              </ol>

              <div className="vlt-security-specs" style={{ marginTop: 18 }}>
                <div><strong>🛡️ Vì sao cầu nối này chống được hacker web?</strong></div>
                <div>• Máy chủ chỉ lắng nghe nội bộ <code>127.0.0.1</code> — bên ngoài Internet không thể chạm tới.</div>
                <div>• Chặn 100% mọi website (<code>https://evil.com</code>) ngay tại tầng kiểm tra Origin (HTTP 403).</div>
                <div>• Extension khác cài trên Chrome cũng bị chặn vì không có Mã Ghép Nối 256-bit.</div>
                <div>• Khi bạn bấm <strong>Khóa Két</strong> (hoặc hết thời gian chờ), RAM cầu nối bị xóa sạch 0 tài khoản ngay lập tức.</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 3: SECURITY AUDIT DASHBOARD
         =================================================================== */}
      {subTab === 'AUDIT' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-kpi-grid">
            <div className="nv-kpi-card">
              <span className="nv-kpi-label">🛡️ Điểm An Toàn Tổng Thể</span>
              <strong
                className="nv-kpi-val"
                style={{
                  color:
                    auditReport.securityScore >= 85
                      ? '#7DBFA8'
                      : auditReport.securityScore >= 60
                      ? '#f0c878'
                      : '#ff8a80',
                }}
              >
                {auditReport.securityScore} / 100
              </strong>
              <span className="nv-kpi-sub">Trên {auditReport.totalLogins} tài khoản đăng nhập</span>
            </div>

            <div className="nv-kpi-card">
              <span className="nv-kpi-label">🔴 Mật Khẩu Yếu</span>
              <strong className="nv-kpi-val" style={{ color: auditReport.weakEntries.length > 0 ? '#ff8a80' : '#7DBFA8' }}>
                {auditReport.weakEntries.length}
              </strong>
              <span className="nv-kpi-sub">Dưới 55 điểm độ mạnh</span>
            </div>

            <div className="nv-kpi-card">
              <span className="nv-kpi-label">🟠 Dùng Trùng Mật Khẩu</span>
              <strong className="nv-kpi-val" style={{ color: auditReport.reusedGroups.length > 0 ? '#ffb74d' : '#7DBFA8' }}>
                {auditReport.reusedGroups.length} nhóm
              </strong>
              <span className="nv-kpi-sub">Lộ 1 trang sẽ lộ cả loạt!</span>
            </div>

            <div className="nv-kpi-card">
              <span className="nv-kpi-label">⏱️ Đã Bật 2FA TOTP</span>
              <strong className="nv-kpi-val" style={{ color: '#64b5f6' }}>
                {auditReport.with2faCount} / {auditReport.totalLogins}
              </strong>
              <span className="nv-kpi-sub">Xác thực 2 lớp 6 số</span>
            </div>
          </div>

          <div className="nv-archive-grid">
            <div className="zen-card">
              <h3 style={{ marginTop: 0 }}>🔴 Danh sách Mật khẩu Yếu cần đổi ngay ({auditReport.weakEntries.length})</h3>
              {auditReport.weakEntries.length === 0 ? (
                <p className="nv-muted-empty" style={{ color: '#a8d8c6' }}>
                  ✅ Tuyệt vời! Không phát hiện mật khẩu yếu nào trong két của bạn.
                </p>
              ) : (
                <div className="nv-import-list">
                  {auditReport.weakEntries.map((e) => (
                    <div key={e.id} className="nv-import-row">
                      <div>
                        <strong>{e.title}</strong>
                        <div className="nv-muted-tiny">{e.username}</div>
                      </div>
                      <button
                        type="button"
                        className="zen-btn zen-btn-outline"
                        onClick={() => {
                          setEditingEntry(e);
                          setEditorOpen(true);
                        }}
                      >
                        Đổi MK mạnh →
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="zen-card">
              <h3 style={{ marginTop: 0 }}>🟠 Các Nhóm Tài Khoản Đang Dùng Chung Mật Khẩu ({auditReport.reusedGroups.length})</h3>
              {auditReport.reusedGroups.length === 0 ? (
                <p className="nv-muted-empty" style={{ color: '#a8d8c6' }}>
                  ✅ Xuất sắc! Mỗi tài khoản đều có 1 mật khẩu riêng biệt.
                </p>
              ) : (
                <div className="nv-import-list">
                  {auditReport.reusedGroups.map((g, idx) => (
                    <div key={g.passwordHashKey} className="vlt-reuse-group">
                      <strong style={{ color: '#ffb74d', fontSize: 13 }}>
                        <AlertTriangle size={13} /> Nhóm trùng #{idx + 1} ({g.entries.length} tài khoản dùng cùng 1 mật khẩu):
                      </strong>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 6 }}>
                        {g.entries.map((e) => (
                          <button
                            key={e.id}
                            type="button"
                            className="nv-tag-chip"
                            onClick={() => {
                              setEditingEntry(e);
                              setEditorOpen(true);
                            }}
                          >
                            ✏️ {e.title}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 4: SECURITY SETTINGS & HONEST THREAT MODEL
         =================================================================== */}
      {subTab === 'SECURITY' && (
        <div className="nv-tab-content page-fade-in">
          <div className="nv-archive-grid">
            <div className="zen-card">
              <span className="zen-tag-red">⚙️ TÙY CHỈNH PHÒNG THỦ KÉT</span>
              <h3 style={{ marginTop: 6 }}>Tự Khóa, Xóa Clipboard &amp; Mật Khẩu Chủ</h3>

              <div className="nv-modal-form" style={{ marginTop: 12 }}>
                <div className="nv-form-grid-2">
                  <div>
                    <label className="zen-label">⏱️ Tự khóa két khi không thao tác</label>
                    <select
                      className="zen-input"
                      value={envelope.autoLockMins || 5}
                      onChange={(e) =>
                        void persistEncryptedEntries(entries, {
                          autoLockMins: Number(e.target.value),
                        })
                      }
                    >
                      <option value={1}>Sau 1 phút (Cực kỳ nghiêm ngặt)</option>
                      <option value={3}>Sau 3 phút</option>
                      <option value={5}>Sau 5 phút (Khuyên dùng)</option>
                      <option value={15}>Sau 15 phút</option>
                      <option value={30}>Sau 30 phút</option>
                    </select>
                  </div>

                  <div>
                    <label className="zen-label">🧹 Tự xóa trắng Clipboard sau khi Copy</label>
                    <select
                      className="zen-input"
                      value={envelope.clipboardClearSecs || 25}
                      onChange={(e) =>
                        void persistEncryptedEntries(entries, {
                          clipboardClearSecs: Number(e.target.value),
                        })
                      }
                    >
                      <option value={15}>Sau 15 giây</option>
                      <option value={25}>Sau 25 giây (Khuyên dùng)</option>
                      <option value={45}>Sau 45 giây</option>
                      <option value={60}>Sau 60 giây</option>
                    </select>
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 9, cursor: 'pointer', fontSize: 13.5 }}>
                  <input
                    type="checkbox"
                    checked={Boolean(envelope.lockOnWindowBlur)}
                    onChange={(e) =>
                      void persistEncryptedEntries(entries, {
                        lockOnWindowBlur: e.target.checked,
                      })
                    }
                  />
                  <span>Tự khóa két ngay lập tức khi thu nhỏ hoặc ẩn cửa sổ Super App</span>
                </label>

                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 8 }}>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => setChangeMasterOpen(true)}
                  >
                    <KeyRound size={15} /> Đổi Mật Khẩu Chủ / Cài Chìa Khóa Vật Lý 2FA (.lnkey)
                  </button>

                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => setImportExportOpen(true)}
                  >
                    <Download size={15} /> Xuất / Nhập file .lnvault &amp; CSV
                  </button>
                </div>
              </div>
            </div>

            <div className="zen-card">
              <span className="zen-tag-red">🛡️ KIẾN TRÚC BẢO MẬT ZERO-KNOWLEDGE (MINH BẠCH 100%)</span>
              <h3 style={{ marginTop: 6 }}>Vì sao kẻ trộm file máy tính KHÔNG THỂ lấy mật khẩu của bạn?</h3>
              <ul className="vlt-simple-ol" style={{ listStyle: 'none', paddingLeft: 0 }}>
                <li>✅ <strong>Không có chữ rõ trên ổ cứng:</strong> Trong <code>len-nui-db.json</code> chỉ lưu bản mã hóa <code>AES-256-GCM</code> kèm muối ngẫu nhiên 256-bit.</li>
                <li>✅ <strong>Chống dò mật khẩu vét cạn:</strong> Mỗi lần thử mật khẩu phải chạy <code>600.000 vòng PBKDF2-SHA256</code> (chuẩn OWASP) + khóa trễ theo cấp số nhân.</li>
                <li>✅ <strong>Bảo vệ 2 lớp bằng Chìa Khóa Vật Lý (<code>.lnkey</code>):</strong> Nếu bạn bật tính năng này và giữ file <code>.lnkey</code> ở USB riêng, ngay cả khi bị trộm file DB lẫn lộ Mật Khẩu Chủ vẫn bất khả xâm phạm.</li>
                <li>✅ <strong>Di chuyển sang máy mới siêu gọn:</strong> Xuất file <code>.lnvault</code> (đã mã hóa 100%, gửi lên Drive/USB an toàn) → sang máy mới cài app → bấm Nhập <code>.lnvault</code> → nhập Mật Khẩu Chủ là có lại đủ 100%.</li>
                <li>⚠️ <strong>Lưu ý thực tế trung thực:</strong> Nếu máy tính đang bị nhiễm mã độc <em>keylogger sống</em> ghi lại từng phím bạn gõ lúc bạn đang mở khóa két, không một phần mềm nào trên thế giới (kể cả 1Password/Bitwarden) ngăn được keylogger ở tầng hệ điều hành — vì vậy hãy luôn giữ Windows sạch mã độc, bật 2FA cho các tài khoản trọng yếu và khóa két ngay khi dùng xong!</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* MODALS */}
      <VaultEntryEditorModal
        isOpen={editorOpen}
        editingEntry={editingEntry}
        onSave={handleSaveEntry}
        onDelete={handleDeleteEntry}
        onClose={() => setEditorOpen(false)}
      />

      <VaultPasswordGeneratorModal
        isOpen={generatorOpen}
        onCopySecret={handleCopySecret}
        onClose={() => setGeneratorOpen(false)}
      />

      <VaultChangeMasterModal
        isOpen={changeMasterOpen}
        currentUsesKeyFile={Boolean(envelope.usesKeyFile)}
        onConfirmChange={handleChangeMasterPassword}
        onClose={() => setChangeMasterOpen(false)}
      />

      <VaultImportExportModal
        isOpen={importExportOpen}
        currentEnvelope={envelope}
        onMergeEntries={handleMergeEntries}
        onClose={() => setImportExportOpen(false)}
      />
    </div>
  );
});
