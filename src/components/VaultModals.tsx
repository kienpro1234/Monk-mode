import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileKey2,
  KeyRound,
  Plus,
  RefreshCw,
  Shield,
  ShieldAlert,
  Star,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  EncryptedPasswordVaultEnvelope,
  VaultCustomField,
  VaultEntry,
  VaultItemCategory,
} from '../types/models';
import {
  VAULT_CATEGORY_META,
  buildEncryptedVaultExportFile,
  decryptVaultEnvelope,
  evaluatePasswordStrength,
  generateKeyFileContent,
  generateMemorablePassphrase,
  generateStrongPassword,
  generateTotpCode,
  parseBrowserPasswordsCsv,
  parseEncryptedVaultExportFile,
  parseEnpassJson,
} from '../services/vaultCrypto';

function downloadFile(filename: string, content: string, mime: string) {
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

/* =============================================================================
   1. LIVE TOTP 2FA 6-DIGIT AUTHENTICATOR BADGE (RFC 6238)
   ============================================================================= */

export const VaultTotpBadge: React.FC<{
  secret: string;
  onCopyCode: (code: string) => void;
}> = React.memo(({ secret, onCopyCode }) => {
  const [totp, setTotp] = useState<{ code: string; secondsLeft: number } | null>(null);

  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      try {
        const res = await generateTotpCode(secret, Date.now());
        if (!cancelled) setTotp(res);
      } catch {
        if (!cancelled) setTotp(null);
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 1000);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
    };
  }, [secret]);

  if (!totp) return null;
  const formatted = `${totp.code.slice(0, 3)} ${totp.code.slice(3)}`;
  const urgent = totp.secondsLeft <= 5;

  return (
    <button
      type="button"
      className={`vlt-totp-badge ${urgent ? 'is-urgent' : ''}`}
      onClick={(e) => {
        e.stopPropagation();
        onCopyCode(totp.code);
      }}
      title="Bấm để copy mã 2FA (tự đổi mỗi 30 giây)"
    >
      <span className="vlt-totp-label">2FA</span>
      <strong className="vlt-totp-digits">{formatted}</strong>
      <span className="vlt-totp-timer">{totp.secondsLeft}s</span>
      <Copy size={12} />
    </button>
  );
});

/* =============================================================================
   2. VAULT ENTRY CREATE / EDIT MODAL
   ============================================================================= */

interface VaultEntryEditorModalProps {
  isOpen: boolean;
  editingEntry: VaultEntry | null;
  defaultCategory?: VaultItemCategory;
  onSave: (entry: Omit<VaultEntry, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => void;
  onDelete?: (id: string) => void;
  onClose: () => void;
}

export const VaultEntryEditorModal: React.FC<VaultEntryEditorModalProps> = ({
  isOpen,
  editingEntry,
  defaultCategory = 'LOGIN',
  onSave,
  onDelete,
  onClose,
}) => {
  const [category, setCategory] = useState<VaultItemCategory>(defaultCategory);
  const [title, setTitle] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [urlsText, setUrlsText] = useState('');
  const [totpSecret, setTotpSecret] = useState('');
  const [cardHolder, setCardHolder] = useState('');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardPin, setCardPin] = useState('');
  const [notes, setNotes] = useState('');
  const [tagsText, setTagsText] = useState('');
  const [isFavorite, setIsFavorite] = useState(false);
  const [customFields, setCustomFields] = useState<VaultCustomField[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setShowPw(false);
    if (editingEntry) {
      setCategory(editingEntry.category);
      setTitle(editingEntry.title);
      setUsername(editingEntry.username || '');
      setPassword(editingEntry.password || '');
      setUrlsText((editingEntry.urls || []).join('\n'));
      setTotpSecret(editingEntry.totpSecret || '');
      setCardHolder(editingEntry.cardHolder || '');
      setCardNumber(editingEntry.cardNumber || '');
      setCardExpiry(editingEntry.cardExpiry || '');
      setCardCvv(editingEntry.cardCvv || '');
      setCardPin(editingEntry.cardPin || '');
      setNotes(editingEntry.notes || '');
      setTagsText((editingEntry.tags || []).join(', '));
      setIsFavorite(Boolean(editingEntry.isFavorite));
      setCustomFields(editingEntry.customFields ? [...editingEntry.customFields] : []);
    } else {
      setCategory(defaultCategory);
      setTitle('');
      setUsername('');
      setPassword('');
      setUrlsText('');
      setTotpSecret('');
      setCardHolder('');
      setCardNumber('');
      setCardExpiry('');
      setCardCvv('');
      setCardPin('');
      setNotes('');
      setTagsText('');
      setIsFavorite(false);
      setCustomFields([]);
    }
  }, [isOpen, editingEntry, defaultCategory]);

  if (!isOpen) return null;

  const strength = evaluatePasswordStrength(password);

  const handleQuickGenPassword = () => {
    const next = generateStrongPassword({
      length: 20,
      uppercase: true,
      lowercase: true,
      numbers: true,
      symbols: true,
      excludeAmbiguous: true,
    });
    setPassword(next);
    setShowPw(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const urls = urlsText
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const tags = tagsText
      .split(/[,;\n]+/)
      .map((s) => s.trim().replace(/^#+/, '').toLowerCase())
      .filter(Boolean);
    const cleanCustom = customFields.filter((f) => f.label.trim() || f.value.trim());
    const passwordChanged = !editingEntry || (editingEntry.password || '') !== password;

    onSave(
      {
        category,
        title: title.trim(),
        username: username.trim() || undefined,
        password: password || undefined,
        urls: urls.length > 0 ? urls : undefined,
        totpSecret: totpSecret.trim() || undefined,
        cardHolder: cardHolder.trim() || undefined,
        cardNumber: cardNumber.trim() || undefined,
        cardExpiry: cardExpiry.trim() || undefined,
        cardCvv: cardCvv.trim() || undefined,
        cardPin: cardPin.trim() || undefined,
        notes: notes.trim() || undefined,
        tags: tags.length > 0 ? tags : undefined,
        customFields: cleanCustom.length > 0 ? cleanCustom : undefined,
        isFavorite,
        passwordUpdatedAt: passwordChanged
          ? Date.now()
          : editingEntry?.passwordUpdatedAt || editingEntry?.createdAt || Date.now(),
      },
      editingEntry?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card vlt-editor-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">🔐 MÃ HÓA AES-256-GCM ZERO-KNOWLEDGE</span>
            <h3>{editingEntry ? 'Chỉnh sửa mục trong Két' : 'Lưu Tài Khoản / Bí Mật Mới'}</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="nv-modal-form" onSubmit={handleSubmit}>
          <div>
            <label className="zen-label">Phân loại mục bảo mật</label>
            <div className="nv-source-grid">
              {(Object.keys(VAULT_CATEGORY_META) as VaultItemCategory[]).map((catKey) => {
                const meta = VAULT_CATEGORY_META[catKey];
                const active = category === catKey;
                return (
                  <button
                    key={catKey}
                    type="button"
                    className={`nv-source-card ${active ? 'active' : ''}`}
                    style={active ? { borderColor: meta.color } : undefined}
                    onClick={() => setCategory(catKey)}
                  >
                    <span className="nv-source-icon">{meta.icon}</span>
                    <span>{meta.shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="zen-label">🏷️ Tên hiển thị (VD: Google Cá Nhân, GitHub, Facebook, Vietcombank...)</label>
            <input
              type="text"
              className="zen-input"
              placeholder="Nhập tên dịch vụ / tài khoản..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              autoFocus
            />
          </div>

          {(category === 'LOGIN' || category === 'API_KEY') && (
            <>
              <div className="nv-form-grid-2">
                <div>
                  <label className="zen-label">
                    {category === 'LOGIN' ? '👤 Tài khoản / Email / SĐT' : '🆔 Key ID / Tài khoản dịch vụ'}
                  </label>
                  <input
                    type="text"
                    className="zen-input"
                    placeholder={category === 'LOGIN' ? 'name@gmail.com hoặc username' : 'VD: OpenAI Production Key'}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                  />
                </div>

                <div>
                  <label className="zen-label">
                    {category === 'LOGIN' ? '🔑 Mật khẩu' : '🔐 Secret Key / Token / License'}
                  </label>
                  <div className="vlt-pw-input-row">
                    <input
                      type={showPw ? 'text' : 'password'}
                      className="zen-input"
                      style={{ fontFamily: 'var(--font-mono)' }}
                      placeholder="Nhập hoặc bấm Sinh MK siêu mạnh..."
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                    />
                    <button
                      type="button"
                      className="nv-icon-btn"
                      onClick={() => setShowPw((v) => !v)}
                      title={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    >
                      {showPw ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                    <button
                      type="button"
                      className="zen-btn zen-btn-outline"
                      style={{ padding: '6px 10px', fontSize: 12, whiteSpace: 'nowrap' }}
                      onClick={handleQuickGenPassword}
                      title="Sinh ngẫu nhiên mật khẩu 20 ký tự chuẩn mật mã"
                    >
                      <RefreshCw size={13} /> Sinh MK
                    </button>
                  </div>
                  {password && (
                    <div className="vlt-strength-wrap">
                      <div className="vlt-strength-bar-bg">
                        <div
                          className="vlt-strength-bar-fill"
                          style={{ width: `${strength.score}%`, background: strength.color }}
                        />
                      </div>
                      <span style={{ color: strength.color, fontSize: 11.5, fontWeight: 700 }}>
                        {strength.label} ({strength.entropyBits} bit • Phá mất {strength.crackTimeHint})
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="nv-form-grid-2">
                <div>
                  <label className="zen-label">
                    🌐 Đường dẫn Web để Extension tự nhận diện điền (mỗi dòng 1 link)
                  </label>
                  <textarea
                    className="zen-input"
                    rows={2}
                    placeholder={'https://accounts.google.com\nhttps://mail.google.com'}
                    value={urlsText}
                    onChange={(e) => setUrlsText(e.target.value)}
                  />
                </div>

                <div>
                  <label className="zen-label">
                    ⏱️ Mã bí mật 2FA TOTP (Google Authenticator — tùy chọn)
                  </label>
                  <input
                    type="text"
                    className="zen-input"
                    style={{ fontFamily: 'var(--font-mono)', fontSize: 12.5 }}
                    placeholder="Dán mã Base32 (VD: JBSWY3DP...) hoặc otpauth://..."
                    value={totpSecret}
                    onChange={(e) => setTotpSecret(e.target.value)}
                  />
                  {totpSecret.trim() && (
                    <div style={{ marginTop: 6 }}>
                      <VaultTotpBadge
                        secret={totpSecret}
                        onCopyCode={(code) => navigator.clipboard?.writeText(code).catch(() => {})}
                      />
                    </div>
                  )}
                </div>
              </div>
            </>
          )}

          {category === 'CARD' && (
            <div className="nv-form-grid-2">
              <div>
                <label className="zen-label">👤 Tên chủ thẻ</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="NGUYEN VAN A"
                  value={cardHolder}
                  onChange={(e) => setCardHolder(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">💳 Số thẻ</label>
                <input
                  type="text"
                  className="zen-input"
                  style={{ fontFamily: 'var(--font-mono)' }}
                  placeholder="4214 9400 xxxx xxxx"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">📅 Hết hạn (MM/YY)</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="08/29"
                  value={cardExpiry}
                  onChange={(e) => setCardExpiry(e.target.value)}
                />
              </div>
              <div className="nv-form-grid-2">
                <div>
                  <label className="zen-label">🔒 CVV/CVC</label>
                  <input
                    type="password"
                    className="zen-input"
                    placeholder="***"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                  />
                </div>
                <div>
                  <label className="zen-label">🔢 Mã PIN</label>
                  <input
                    type="password"
                    className="zen-input"
                    placeholder="******"
                    value={cardPin}
                    onChange={(e) => setCardPin(e.target.value)}
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="zen-label">📝 Ghi chú bảo mật / Mã dự phòng (Recovery Codes)</label>
            <textarea
              className="zen-input"
              rows={3}
              placeholder="Lưu câu hỏi bảo mật, recovery codes 2FA hoặc lưu ý quan trọng..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          {/* Custom Fields */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
              <label className="zen-label" style={{ marginBottom: 0 }}>
                🧩 Trường tùy chỉnh thêm ({customFields.length})
              </label>
              <button
                type="button"
                className="nv-tag-sugg-btn"
                onClick={() =>
                  setCustomFields((prev) => [
                    ...prev,
                    { id: `cf-${Date.now()}`, label: '', value: '', hidden: false },
                  ])
                }
              >
                + Thêm trường
              </button>
            </div>
            {customFields.map((cf, idx) => (
              <div key={cf.id} className="vlt-custom-field-row">
                <input
                  type="text"
                  className="zen-input"
                  placeholder="Tên trường (VD: PIN giao dịch)"
                  value={cf.label}
                  onChange={(e) =>
                    setCustomFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x))
                    )
                  }
                />
                <input
                  type={cf.hidden ? 'password' : 'text'}
                  className="zen-input"
                  placeholder="Giá trị"
                  value={cf.value}
                  onChange={(e) =>
                    setCustomFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, value: e.target.value } : x))
                    )
                  }
                />
                <button
                  type="button"
                  className="nv-icon-btn"
                  title={cf.hidden ? 'Đang che ký tự' : 'Hiển thị rõ'}
                  onClick={() =>
                    setCustomFields((prev) =>
                      prev.map((x, i) => (i === idx ? { ...x, hidden: !x.hidden } : x))
                    )
                  }
                >
                  {cf.hidden ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button
                  type="button"
                  className="nv-icon-btn is-danger"
                  onClick={() => setCustomFields((prev) => prev.filter((_, i) => i !== idx))}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>

          <div>
            <label className="zen-label">🏷️ Thẻ phân loại (cách nhau dấu phẩy)</label>
            <input
              type="text"
              className="zen-input"
              placeholder="VD: cong-viec, ngan-hang, mang-xa-hoi, email"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
            />
          </div>

          <div className="nv-modal-footer">
            <div className="nv-footer-left-toggles">
              <button
                type="button"
                className={`nv-toggle-pill ${isFavorite ? 'active' : ''}`}
                onClick={() => setIsFavorite((v) => !v)}
              >
                <Star size={13} /> {isFavorite ? 'Ghim yêu thích ⭐' : 'Đánh dấu yêu thích'}
              </button>
              {editingEntry && onDelete && (
                <button
                  type="button"
                  className="zen-btn zen-btn-danger"
                  onClick={() => {
                    onDelete(editingEntry.id);
                    onClose();
                  }}
                >
                  <Trash2 size={14} /> Xóa vĩnh viễn
                </button>
              )}
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button type="submit" className="zen-btn zen-btn-seal">
                <Check size={15} /> {editingEntry ? 'Mã hóa & Lưu lại' : 'Mã hóa & Lưu vào Két'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   3. CRYPTOGRAPHIC PASSWORD GENERATOR MODAL
   ============================================================================= */

export const VaultPasswordGeneratorModal: React.FC<{
  isOpen: boolean;
  onCopySecret: (secret: string, label: string) => void;
  onClose: () => void;
}> = ({ isOpen, onCopySecret, onClose }) => {
  const [mode, setMode] = useState<'RANDOM' | 'PASSPHRASE'>('RANDOM');
  const [length, setLength] = useState(20);
  const [uppercase, setUppercase] = useState(true);
  const [lowercase, setLowercase] = useState(true);
  const [numbers, setNumbers] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [excludeAmbiguous, setExcludeAmbiguous] = useState(true);
  const [wordCount, setWordCount] = useState(4);
  const [generated, setGenerated] = useState('');

  const regenerate = () => {
    if (mode === 'RANDOM') {
      setGenerated(
        generateStrongPassword({
          length,
          uppercase,
          lowercase,
          numbers,
          symbols,
          excludeAmbiguous,
        })
      );
    } else {
      setGenerated(generateMemorablePassphrase(wordCount, '-'));
    }
  };

  useEffect(() => {
    if (isOpen) regenerate();
  }, [isOpen, mode, length, uppercase, lowercase, numbers, symbols, excludeAmbiguous, wordCount]);

  if (!isOpen) return null;
  const strength = evaluatePasswordStrength(generated);

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card vlt-gen-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">🎲 CRYPTO.GETRANDOMVALUES — SINH MẬT KHẨU KHÔNG LỆCH XÁC SUẤT</span>
            <h3>Lò Rèn Mật Khẩu Siêu Mạnh</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="vlt-gen-output-box">
          <code className="vlt-gen-code">{generated}</code>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={regenerate}>
              <RefreshCw size={14} /> Tạo mới
            </button>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              onClick={() => onCopySecret(generated, 'mật khẩu vừa tạo')}
            >
              <Copy size={14} /> Copy an toàn
            </button>
          </div>
        </div>

        <div className="vlt-strength-wrap" style={{ marginBottom: 14 }}>
          <div className="vlt-strength-bar-bg">
            <div
              className="vlt-strength-bar-fill"
              style={{ width: `${strength.score}%`, background: strength.color }}
            />
          </div>
          <span style={{ color: strength.color, fontSize: 12.5, fontWeight: 700 }}>
            {strength.label} • {strength.entropyBits} bit entropy • Ước tính bẻ khóa: {strength.crackTimeHint}
          </span>
        </div>

        <div className="nv-qc-mode-pills" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className={`nv-qc-pill ${mode === 'RANDOM' ? 'active is-hack' : ''}`}
            onClick={() => setMode('RANDOM')}
          >
            🔐 Mật khẩu ngẫu nhiên (Mạnh nhất)
          </button>
          <button
            type="button"
            className={`nv-qc-pill ${mode === 'PASSPHRASE' ? 'active is-diary' : ''}`}
            onClick={() => setMode('PASSPHRASE')}
          >
            🏔️ Cụm từ dễ nhớ (Passphrase)
          </button>
        </div>

        {mode === 'RANDOM' ? (
          <div className="vlt-gen-controls">
            <label className="zen-label">
              Độ dài mật khẩu: <strong>{length} ký tự</strong>
            </label>
            <input
              type="range"
              min={10}
              max={48}
              value={length}
              onChange={(e) => setLength(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#7DBFA8' }}
            />
            <div className="vlt-gen-checks">
              <label>
                <input type="checkbox" checked={uppercase} onChange={(e) => setUppercase(e.target.checked)} /> Chữ HOA (A–Z)
              </label>
              <label>
                <input type="checkbox" checked={lowercase} onChange={(e) => setLowercase(e.target.checked)} /> Chữ thường (a–z)
              </label>
              <label>
                <input type="checkbox" checked={numbers} onChange={(e) => setNumbers(e.target.checked)} /> Chữ số (0–9)
              </label>
              <label>
                <input type="checkbox" checked={symbols} onChange={(e) => setSymbols(e.target.checked)} /> Ký tự đặc biệt (!@#$%)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={excludeAmbiguous}
                  onChange={(e) => setExcludeAmbiguous(e.target.checked)}
                />{' '}
                Tránh ký tự dễ nhầm (0, O, 1, l, I)
              </label>
            </div>
          </div>
        ) : (
          <div className="vlt-gen-controls">
            <label className="zen-label">
              Số từ trong cụm: <strong>{wordCount} từ</strong>
            </label>
            <input
              type="range"
              min={3}
              max={7}
              value={wordCount}
              onChange={(e) => setWordCount(Number(e.target.value))}
              style={{ width: '100%', accentColor: '#f0c878' }}
            />
          </div>
        )}
      </div>
    </div>
  );
};

/* =============================================================================
   4. CHANGE MASTER PASSWORD & 2FA KEY FILE MODAL
   ============================================================================= */

export const VaultChangeMasterModal: React.FC<{
  isOpen: boolean;
  currentUsesKeyFile: boolean;
  onConfirmChange: (params: {
    newMasterPassword: string;
    keyFileText: string | null;
    keyFileHint?: string;
  }) => Promise<void>;
  onClose: () => void;
}> = ({ isOpen, currentUsesKeyFile, onConfirmChange, onClose }) => {
  const [pw1, setPw1] = useState('');
  const [pw2, setPw2] = useState('');
  const [useKeyFile, setUseKeyFile] = useState(currentUsesKeyFile);
  const [keyFileText, setKeyFileText] = useState<string | null>(null);
  const [keyFileHint, setKeyFileHint] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPw1('');
    setPw2('');
    setUseKeyFile(currentUsesKeyFile);
    setKeyFileText(null);
    setKeyFileHint('');
    setErr('');
    setBusy(false);
  }, [isOpen, currentUsesKeyFile]);

  if (!isOpen) return null;

  const strength = evaluatePasswordStrength(pw1);

  const handleGenerateAndDownloadKeyFile = () => {
    const content = generateKeyFileContent();
    const fname = `len-nui-master-key-${new Date().toISOString().slice(0, 10)}.lnkey`;
    downloadFile(fname, content, 'application/json;charset=utf-8');
    setKeyFileText(content);
    setKeyFileHint(fname);
    setUseKeyFile(true);
  };

  const handleUploadKeyFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setKeyFileText(String(reader.result || ''));
      setKeyFileHint(file.name);
      setUseKeyFile(true);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr('');
    if (pw1.length < 8) {
      setErr('Mật khẩu chủ mới nên dài ít nhất 8 ký tự.');
      return;
    }
    if (pw1 !== pw2) {
      setErr('Hai lần nhập Mật khẩu chủ không khớp.');
      return;
    }
    if (useKeyFile && !keyFileText) {
      setErr('Bạn đã bật Chìa Khóa Vật Lý — hãy bấm "Tạo & Tải file .lnkey" hoặc chọn file .lnkey sẵn có!');
      return;
    }
    setBusy(true);
    try {
      await onConfirmChange({
        newMasterPassword: pw1,
        keyFileText: useKeyFile ? keyFileText : null,
        keyFileHint: useKeyFile ? keyFileHint : undefined,
      });
      onClose();
    } catch (ex) {
      setErr(String(ex));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card vlt-gen-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">🔑 TÁI MÃ HÓA TOÀN BỘ KÉT (SALT MỚI + 600.000 VÒNG PBKDF2)</span>
            <h3>Đổi Mật Khẩu Chủ &amp; Chìa Khóa Vật Lý 2FA</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <form className="nv-modal-form" onSubmit={handleSubmit}>
          <div>
            <label className="zen-label">Mật khẩu chủ mới</label>
            <input
              type="password"
              className="zen-input"
              value={pw1}
              onChange={(e) => setPw1(e.target.value)}
              placeholder="Ít nhất 8 ký tự (khuyên dùng 12+ ký tự hoặc cụm từ dài)"
              required
            />
            {pw1 && (
              <div className="vlt-strength-wrap">
                <div className="vlt-strength-bar-bg">
                  <div
                    className="vlt-strength-bar-fill"
                    style={{ width: `${strength.score}%`, background: strength.color }}
                  />
                </div>
                <span style={{ color: strength.color, fontSize: 11.5, fontWeight: 700 }}>
                  {strength.label} ({strength.entropyBits} bit)
                </span>
              </div>
            )}
          </div>

          <div>
            <label className="zen-label">Nhập lại Mật khẩu chủ mới</label>
            <input
              type="password"
              className="zen-input"
              value={pw2}
              onChange={(e) => setPw2(e.target.value)}
              required
            />
          </div>

          <div className="vlt-keyfile-box">
            <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={useKeyFile}
                onChange={(e) => setUseKeyFile(e.target.checked)}
              />
              <FileKey2 size={16} color="#f0c878" />
              <span>Yêu cầu thêm Chìa Khóa Vật Lý (.lnkey — Bảo mật 2 lớp kiểu KeePassXC)</span>
            </label>
            <p className="nv-muted-empty" style={{ marginTop: 6 }}>
              Kể cả kẻ tấn công trộm được file két VÀ biết Mật Khẩu Chủ, nếu không có file{' '}
              <code>.lnkey</code> trong USB/máy của bạn thì vẫn KHÔNG THỂ giải mã!
            </p>
            {useKeyFile && (
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  style={{ fontSize: 12.5, padding: '7px 12px' }}
                  onClick={handleGenerateAndDownloadKeyFile}
                >
                  <Download size={14} /> Tạo &amp; Tải file .lnkey mới
                </button>
                <label className="zen-btn zen-btn-outline" style={{ fontSize: 12.5, padding: '7px 12px', cursor: 'pointer' }}>
                  <Upload size={14} /> Hoặc chọn file .lnkey đã có
                  <input type="file" accept=".lnkey,.json,.key,.txt" style={{ display: 'none' }} onChange={handleUploadKeyFile} />
                </label>
                {keyFileHint && (
                  <span className="nv-chip" style={{ color: '#a8d8c6' }}>
                    ✓ Đã nạp: {keyFileHint}
                  </span>
                )}
              </div>
            )}
          </div>

          {err && <div className="vlt-error-banner">{err}</div>}

          <div className="nv-modal-footer">
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal" disabled={busy}>
              <KeyRound size={15} /> {busy ? 'Đang tái mã hóa (600.000 vòng)...' : 'Xác nhận đổi & Tái mã hóa Két'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   5. PORTABLE .lnvault EXPORT/IMPORT + CHROME/EDGE CSV IMPORTER MODAL
   ============================================================================= */

export const VaultImportExportModal: React.FC<{
  isOpen: boolean;
  currentEnvelope: EncryptedPasswordVaultEnvelope | null;
  onMergeEntries: (incoming: VaultEntry[], sourceLabel: string) => void;
  onReplaceWithEnvelope?: (envelope: EncryptedPasswordVaultEnvelope) => void;
  onClose: () => void;
}> = ({ isOpen, currentEnvelope, onMergeEntries, onClose }) => {
  const [pendingEnv, setPendingEnv] = useState<EncryptedPasswordVaultEnvelope | null>(null);
  const [importPw, setImportPw] = useState('');
  const [importKeyFileText, setImportKeyFileText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setPendingEnv(null);
    setImportPw('');
    setImportKeyFileText(null);
    setBusy(false);
    setStatusMsg('');
    setErrMsg('');
  }, [isOpen]);

  if (!isOpen) return null;

  const handleExportEncrypted = () => {
    if (!currentEnvelope) return;
    const content = buildEncryptedVaultExportFile(currentEnvelope);
    const fname = `len-nui-ket-mat-khau-${new Date().toISOString().slice(0, 10)}.lnvault`;
    downloadFile(fname, content, 'application/json;charset=utf-8');
    setStatusMsg(`✅ Đã xuất file mã hóa Zero-Knowledge "${fname}". Bạn có thể lưu lên USB, Google Drive hoặc mang sang máy mới để nhập lại!`);
  };

  const handlePickVaultFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg('');
    setStatusMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const env = parseEncryptedVaultExportFile(String(reader.result || ''));
      if (!env) {
        setErrMsg('File không phải định dạng két mã hóa .lnvault hợp lệ!');
        return;
      }
      setPendingEnv(env);
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handleDecryptAndMergeVault = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingEnv) return;
    setBusy(true);
    setErrMsg('');
    try {
      const { payload } = await decryptVaultEnvelope(pendingEnv, importPw, importKeyFileText);
      onMergeEntries(payload.entries, `file .lnvault (${payload.entries.length} mục)`);
      onClose();
    } catch (ex) {
      setErrMsg(ex instanceof Error ? ex.message : 'Không giải mã được file két.');
    } finally {
      setBusy(false);
    }
  };

  const handlePickEnpassJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseEnpassJson(String(reader.result || ''));
      if (!parsed || parsed.entries.length === 0) {
        setErrMsg(
          'Không đọc được danh sách tài khoản từ file Enpass JSON này (cần file JSON xuất từ Enpass chứa trường "items").'
        );
        return;
      }
      onMergeEntries(
        parsed.entries,
        `Enpass JSON (${parsed.entries.length} mục • ${parsed.folderCount} thư mục — HÃY XÓA VĨNH VIỄN FILE JSON GỐC SAU KHI KIỂM TRA XONG!)`
      );
      onClose();
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  const handlePickBrowserCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrMsg('');
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseBrowserPasswordsCsv(String(reader.result || ''));
      if (parsed.length === 0) {
        setErrMsg('Không đọc được tài khoản nào từ file CSV này (hỗ trợ CSV xuất từ Chrome, Edge, Brave, Bitwarden).');
        return;
      }
      onMergeEntries(
        parsed,
        `CSV trình duyệt (${parsed.length} tài khoản — HÃY XÓA VĨNH VIỄN FILE CSV ĐÓ NGAY!)`
      );
      onClose();
    };
    reader.readAsText(file, 'utf-8');
    e.target.value = '';
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card vlt-gen-modal" onClick={(e) => e.stopPropagation()}>
        <div className="nv-modal-header">
          <div>
            <span className="zen-tag-red">📦 DI CHUYỂN SANG MÁY KHÁC &amp; NHẬP TỪ CHROME / EDGE</span>
            <h3>Xuất / Nhập Két Mật Khẩu An Toàn</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
            <X size={16} />
          </button>
        </div>

        <div className="nv-modal-form">
          {/* 1. Export Encrypted .lnvault */}
          <div className="vlt-ie-section">
            <h4>1. 📤 Xuất file Két Đã Mã Hóa (.lnvault) — Để lưu trữ / mang sang máy mới</h4>
            <p className="nv-muted-empty">
              File <code>.lnvault</code> chỉ chứa bản mã hóa <strong>AES-256-GCM</strong> (tuyệt đối
              không có chữ mật khẩu rõ). Kể cả gửi lên Google Drive hay USB bị rơi mất, không ai đọc
              được nếu không có Mật Khẩu Chủ của bạn.
            </p>
            <button
              type="button"
              className="zen-btn zen-btn-seal"
              style={{ marginTop: 10 }}
              onClick={handleExportEncrypted}
              disabled={!currentEnvelope}
            >
              <Download size={15} /> Xuất file .lnvault ngay
            </button>
          </div>

          {/* 2. Import Encrypted .lnvault */}
          <div className="vlt-ie-section">
            <h4>2. 📥 Nhập &amp; Gộp từ file Két (.lnvault) cũ / từ máy khác</h4>
            <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', display: 'inline-flex', marginTop: 8 }}>
              <Upload size={15} /> Chọn file .lnvault cần nhập
              <input type="file" accept=".lnvault,.json" style={{ display: 'none' }} onChange={handlePickVaultFile} />
            </label>

            {pendingEnv && (
              <form onSubmit={handleDecryptAndMergeVault} className="vlt-decrypt-subform">
                <p style={{ fontSize: 12.5, color: '#a8d8c6', margin: '0 0 8px' }}>
                  ✓ Đã đọc file mã hóa ({pendingEnv.itemCountHint ?? '?'} mục). Nhập Mật Khẩu Chủ của
                  file này để giải mã và gộp vào két hiện tại:
                </p>
                <input
                  type="password"
                  className="zen-input"
                  placeholder="Mật khẩu chủ của file .lnvault..."
                  value={importPw}
                  onChange={(e) => setImportPw(e.target.value)}
                  required
                />
                {pendingEnv.usesKeyFile && (
                  <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', fontSize: 12 }}>
                    <FileKey2 size={14} /> Chọn file .lnkey của file két này
                    <input
                      type="file"
                      accept=".lnkey,.json,.key,.txt"
                      style={{ display: 'none' }}
                      onChange={(ev) => {
                        const f = ev.target.files?.[0];
                        if (!f) return;
                        const r = new FileReader();
                        r.onload = () => setImportKeyFileText(String(r.result || ''));
                        r.readAsText(f, 'utf-8');
                      }}
                    />
                  </label>
                )}
                <button type="submit" className="zen-btn zen-btn-primary" disabled={busy}>
                  <Shield size={14} /> {busy ? 'Đang giải mã...' : 'Giải mã & Gộp vào Két'}
                </button>
              </form>
            )}
          </div>

          {/* 3. Import Enpass JSON */}
          <div className="vlt-ie-section" style={{ borderColor: 'rgba(125, 191, 168, 0.4)' }}>
            <h4>3. 🔑 Nhập trọn bộ từ Enpass (.json) — Giữ nguyên Thư mục, URL, 2FA &amp; Trường thêm</h4>
            <p className="nv-muted-empty">
              Chọn file JSON xuất từ ứng dụng <strong>Enpass</strong> (VD: <code>enpww.json</code>)
              để nhập 1 chạm toàn bộ tài khoản, mật khẩu, thư mục phân loại, đường dẫn web và các
              trường phụ (email phụ, SĐT, PIN...) vào két mã hóa <strong>AES-256-GCM</strong> ngay
              trên RAM.
            </p>
            <div className="vlt-warn-inline">
              <ShieldAlert size={14} />
              <span>
                <strong>Lưu ý bảo mật:</strong> File Enpass JSON chứa mật khẩu dạng chữ rõ — sau khi
                nhập và kiểm tra đủ trong Két, hãy <strong>Shift + Delete</strong> xóa vĩnh viễn file
                JSON gốc!
              </span>
            </div>
            <label className="zen-btn zen-btn-seal" style={{ cursor: 'pointer', display: 'inline-flex', marginTop: 10 }}>
              <Upload size={15} /> Chọn file Enpass JSON (.json) để nhập ngay
              <input type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handlePickEnpassJson} />
            </label>
          </div>

          {/* 4. Import Chrome / Edge / Bitwarden CSV */}
          <div className="vlt-ie-section">
            <h4>4. 🌐 Di cư nhanh từ Chrome / Edge / Bitwarden (.csv)</h4>
            <p className="nv-muted-empty">
              Vào Chrome → <em>Trình quản lý mật khẩu → Cài đặt → Xuất mật khẩu (.csv)</em> rồi chọn
              file đó tại đây để đưa toàn bộ tài khoản vào Két mã hóa trong 1 giây.
            </p>
            <div className="vlt-warn-inline">
              <ShieldAlert size={14} />
              <span>
                <strong>Lưu ý bảo mật:</strong> Sau khi nhập xong, nhớ <strong>xóa vĩnh viễn (Shift+Delete)</strong> file CSV gốc khỏi máy!
              </span>
            </div>
            <label className="zen-btn zen-btn-outline" style={{ cursor: 'pointer', display: 'inline-flex', marginTop: 8 }}>
              <Upload size={15} /> Chọn file CSV mật khẩu từ trình duyệt
              <input type="file" accept=".csv,text/csv" style={{ display: 'none' }} onChange={handlePickBrowserCsv} />
            </label>
          </div>

          {statusMsg && <div className="vlt-ok-banner">{statusMsg}</div>}
          {errMsg && <div className="vlt-error-banner">{errMsg}</div>}
        </div>
      </div>
    </div>
  );
};
