import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, Check, Plus, Trash2, X } from 'lucide-react';
import {
  FinanceBudget,
  FinanceBudgetGroup,
  FinanceCategory,
  FinanceDebtRecord,
  FinanceHubData,
  FinanceRecurringBill,
  FinanceRecurringFrequency,
  FinanceSavingsGoal,
  FinanceTransaction,
  FinanceTransactionType,
  FinanceWallet,
  FinanceWalletType,
  ZoomedPhotoPayload,
} from '../types/models';
import {
  BUDGET_GROUP_META,
  RECURRING_FREQ_META,
  WALLET_TYPE_META,
  formatVnd,
} from '../services/financeEngine';
import { MultiImageAttachBar } from './MultiImageAttachBar';

const QUICK_AMOUNT_CHIPS = [
  { label: '+20k', add: 20_000 },
  { label: '+50k', add: 50_000 },
  { label: '+100k', add: 100_000 },
  { label: '+200k', add: 200_000 },
  { label: '+500k', add: 500_000 },
  { label: '+1tr', add: 1_000_000 },
];

const COLOR_PALETTE = [
  '#5BAE93',
  '#4da6ff',
  '#f0c878',
  '#ff8a65',
  '#e57373',
  '#ba68c8',
  '#4dd0e1',
  '#81c784',
  '#d966a8',
  '#9575cd',
];

const EMOJI_CHOICES = [
  '🍜', '🛒', '🏠', '🛵', '🩺', '☕', '🛍️', '🎬', '📚', '💎', '🏋️', '✈️',
  '💼', '🎁', '💻', '📈', '💰', '💵', '🏦', '📱', '💳', '🐷', '🚗', '🎓',
];

function parseAmountInput(raw: string): number {
  const digits = String(raw || '').replace(/[^\d-]/g, '');
  const n = Number(digits);
  return Number.isFinite(n) ? n : 0;
}

function formatNumberSpaced(n: number): string {
  if (!n) return '';
  const sign = n < 0 ? '-' : '';
  return sign + Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

/* =============================================================================
   1. TRANSACTION CREATE / EDIT MODAL
   ============================================================================= */

export interface TransactionModalProps {
  isOpen: boolean;
  editingTx: FinanceTransaction | null;
  initialType?: FinanceTransactionType;
  initialWalletId?: string;
  todayStr: string;
  data: FinanceHubData;
  onSave: (tx: Omit<FinanceTransaction, 'id' | 'createdAt'>, existingId?: string) => void;
  onDelete?: (txId: string) => void;
  onClose: () => void;
  onZoomPhoto?: (photo: ZoomedPhotoPayload) => void;
}

export const FinanceTransactionModal: React.FC<TransactionModalProps> = ({
  isOpen,
  editingTx,
  initialType = 'EXPENSE',
  initialWalletId,
  todayStr,
  data,
  onSave,
  onDelete,
  onClose,
  onZoomPhoto,
}) => {
  const activeWallets = data.wallets.filter((w) => !w.archived);
  const [type, setType] = useState<FinanceTransactionType>(initialType);
  const [amountNum, setAmountNum] = useState<number>(0);
  const [date, setDate] = useState<string>(todayStr);
  const [walletId, setWalletId] = useState<string>(initialWalletId || activeWallets[0]?.id || '');
  const [toWalletId, setToWalletId] = useState<string>(activeWallets[1]?.id || activeWallets[0]?.id || '');
  const [categoryId, setCategoryId] = useState<string>('');
  const [note, setNote] = useState<string>('');
  const [tagsText, setTagsText] = useState<string>('');
  const [receiptUris, setReceiptUris] = useState<string[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    if (editingTx) {
      setType(editingTx.type);
      setAmountNum(editingTx.amount);
      setDate(editingTx.date);
      setWalletId(editingTx.walletId);
      setToWalletId(editingTx.toWalletId || activeWallets.find((w) => w.id !== editingTx.walletId)?.id || '');
      setCategoryId(editingTx.categoryId || '');
      setNote(editingTx.note || '');
      setTagsText((editingTx.tags || []).join(', '));
      setReceiptUris(editingTx.receiptImageUris || []);
    } else {
      const t = initialType;
      setType(t);
      setAmountNum(0);
      setDate(todayStr);
      const w1 = initialWalletId || activeWallets[0]?.id || '';
      setWalletId(w1);
      setToWalletId(activeWallets.find((w) => w.id !== w1)?.id || w1);
      const firstCat = data.categories.find((c) => c.type === (t === 'INCOME' ? 'INCOME' : 'EXPENSE'));
      setCategoryId(firstCat?.id || '');
      setNote('');
      setTagsText('');
      setReceiptUris([]);
    }
  }, [isOpen, editingTx, initialType, initialWalletId, todayStr]);

  if (!isOpen) return null;

  const matchingCategories = data.categories.filter(
    (c) => c.type === (type === 'INCOME' ? 'INCOME' : 'EXPENSE')
  );

  const handleSwitchType = (nextType: FinanceTransactionType) => {
    setType(nextType);
    if (nextType !== 'TRANSFER') {
      const first = data.categories.find((c) => c.type === nextType);
      setCategoryId(first?.id || '');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (amountNum <= 0 || !walletId) return;
    if (type === 'TRANSFER' && (!toWalletId || toWalletId === walletId)) return;
    const tags = tagsText
      .split(',')
      .map((s) => s.trim().replace(/^#/, ''))
      .filter(Boolean);
    onSave(
      {
        type,
        amount: Math.round(Math.abs(amountNum)),
        date,
        walletId,
        toWalletId: type === 'TRANSFER' ? toWalletId : undefined,
        categoryId: type === 'TRANSFER' ? undefined : categoryId || matchingCategories[0]?.id,
        note: note.trim(),
        tags: tags.length > 0 ? tags : undefined,
        receiptImageUris: receiptUris.length > 0 ? receiptUris : undefined,
      },
      editingTx?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-card fin-modal-card"
        style={{ maxWidth: 660, maxHeight: '92vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">SỔ GIAO DỊCH TÀI CHÍNH</span>
            <h3 style={{ marginTop: 4 }}>
              {editingTx ? '✏️ Chỉnh Sửa Giao Dịch' : '💸 Ghi Nhận Giao Dịch Mới'}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* 3-Type Segmented Control */}
        <div className="fin-tx-type-tabs">
          <button
            type="button"
            className={`fin-tx-type-btn is-expense ${type === 'EXPENSE' ? 'active' : ''}`}
            onClick={() => handleSwitchType('EXPENSE')}
          >
            ➖ Chi tiêu
          </button>
          <button
            type="button"
            className={`fin-tx-type-btn is-income ${type === 'INCOME' ? 'active' : ''}`}
            onClick={() => handleSwitchType('INCOME')}
          >
            ➕ Thu nhập
          </button>
          <button
            type="button"
            className={`fin-tx-type-btn is-transfer ${type === 'TRANSFER' ? 'active' : ''}`}
            onClick={() => handleSwitchType('TRANSFER')}
          >
            <ArrowRightLeft size={14} /> Chuyển khoản ví
          </button>
        </div>

        <form onSubmit={handleSubmit} className="zen-form-grid" style={{ marginTop: 14 }}>
          {/* Amount Hero Input */}
          <div className="fin-amount-box">
            <label className="fin-field-label">Số tiền (VNĐ) *</label>
            <div className="fin-amount-input-row">
              <input
                type="text"
                inputMode="numeric"
                className={`fin-amount-hero-input is-${type.toLowerCase()}`}
                placeholder="0"
                value={formatNumberSpaced(amountNum)}
                onChange={(e) => setAmountNum(Math.max(0, parseAmountInput(e.target.value)))}
                autoFocus
                required
              />
              <span className="fin-amount-currency">₫</span>
            </div>
            <div className="fin-quick-chips">
              {QUICK_AMOUNT_CHIPS.map((ch) => (
                <button
                  key={ch.label}
                  type="button"
                  className="fin-chip-btn"
                  onClick={() => setAmountNum((v) => v + ch.add)}
                >
                  {ch.label}
                </button>
              ))}
              <button
                type="button"
                className="fin-chip-btn is-accent"
                onClick={() => setAmountNum((v) => (v > 0 && v < 10_000_000 ? v * 1000 : v))}
                title="Nhân 1.000 (VD: gõ 45 rồi bấm ×1.000 thành 45.000)"
              >
                ×1.000
              </button>
              {amountNum > 0 && (
                <button
                  type="button"
                  className="fin-chip-btn is-clear"
                  onClick={() => setAmountNum(0)}
                >
                  Xóa
                </button>
              )}
            </div>
          </div>

          {/* Wallets + Date */}
          <div style={{ display: 'grid', gridTemplateColumns: type === 'TRANSFER' ? '1fr 1fr 1fr' : '1.2fr 1fr', gap: 12 }}>
            <div>
              <label className="fin-field-label">
                {type === 'INCOME' ? 'Ví nhận tiền *' : type === 'TRANSFER' ? 'Từ ví *' : 'Ví thanh toán *'}
              </label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
                required
              >
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.icon} {w.name}
                  </option>
                ))}
              </select>
            </div>

            {type === 'TRANSFER' && (
              <div>
                <label className="fin-field-label">Sang ví đích *</label>
                <select
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={toWalletId}
                  onChange={(e) => setToWalletId(e.target.value)}
                  required
                >
                  {activeWallets.map((w) => (
                    <option key={w.id} value={w.id} disabled={w.id === walletId}>
                      {w.icon} {w.name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="fin-field-label">Ngày giao dịch *</label>
              <input
                type="date"
                className="zen-input"
                style={{ width: '100%' }}
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Category Visual Grid Picker */}
          {type !== 'TRANSFER' && (
            <div>
              <label className="fin-field-label">Chọn danh mục *</label>
              <div className="fin-cat-picker-grid">
                {matchingCategories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    className={`fin-cat-pick-item ${categoryId === cat.id ? 'is-selected' : ''}`}
                    style={{
                      borderColor: categoryId === cat.id ? cat.color : undefined,
                    }}
                    onClick={() => setCategoryId(cat.id)}
                  >
                    <span className="fin-cat-pick-icon">{cat.icon}</span>
                    <span className="fin-cat-pick-name">{cat.name}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Note & Tags */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 12 }}>
            <div>
              <label className="fin-field-label">Ghi chú chi tiết</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                placeholder={
                  type === 'TRANSFER'
                    ? 'VD: Chuyển tiền sang quỹ tiết kiệm...'
                    : 'VD: Ăn trưa cơm tấm, đổ xăng, đóng tiền điện...'
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </div>
            <div>
              <label className="fin-field-label">Thẻ tag (ngăn cách dấu phẩy)</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                placeholder="VD: cố-định, ăn-ngoài, công-việc"
                value={tagsText}
                onChange={(e) => setTagsText(e.target.value)}
              />
            </div>
          </div>

          {/* Receipt photo attachment */}
          <MultiImageAttachBar
            imageUris={receiptUris}
            onChange={setReceiptUris}
            uploadPrefix="receipt"
            label="🧾 Ảnh hóa đơn / Biên lai (tùy chọn — hỗ trợ Ctrl+V dán ảnh)"
            onZoomPhoto={onZoomPhoto}
            zoomTitle={note ? `${note} (${date})` : `Hóa đơn giao dịch (${date})`}
          />

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6 }}>
            <div>
              {editingTx && onDelete && (
                <button
                  type="button"
                  className="zen-btn zen-btn-danger"
                  onClick={() => {
                    onDelete(editingTx.id);
                    onClose();
                  }}
                >
                  <Trash2 size={15} />
                  <span>Xóa giao dịch</span>
                </button>
              )}
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
                Hủy
              </button>
              <button
                type="submit"
                className="zen-btn zen-btn-seal"
                disabled={amountNum <= 0 || (type === 'TRANSFER' && walletId === toWalletId)}
              >
                <Check size={15} />
                <span>{editingTx ? 'Lưu Thay Đổi' : 'Ghi Giao Dịch'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   2. WALLET CREATE / EDIT MODAL + RECONCILE MODAL
   ============================================================================= */

export interface WalletModalProps {
  isOpen: boolean;
  editingWallet: FinanceWallet | null;
  onSave: (wallet: Omit<FinanceWallet, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}

export const FinanceWalletModal: React.FC<WalletModalProps> = ({
  isOpen,
  editingWallet,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<FinanceWalletType>('BANK');
  const [initialBalance, setInitialBalance] = useState(0);
  const [creditLimit, setCreditLimit] = useState(20_000_000);
  const [icon, setIcon] = useState('🏦');
  const [color, setColor] = useState('#4da6ff');
  const [note, setNote] = useState('');
  const [includeInNetWorth, setIncludeInNetWorth] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    if (editingWallet) {
      setName(editingWallet.name);
      setType(editingWallet.type);
      setInitialBalance(editingWallet.initialBalance);
      setCreditLimit(editingWallet.creditLimit || 20_000_000);
      setIcon(editingWallet.icon);
      setColor(editingWallet.color);
      setNote(editingWallet.note || '');
      setIncludeInNetWorth(editingWallet.includeInNetWorth);
    } else {
      setName('');
      setType('BANK');
      setInitialBalance(0);
      setCreditLimit(20_000_000);
      setIcon('🏦');
      setColor('#4da6ff');
      setNote('');
      setIncludeInNetWorth(true);
    }
  }, [isOpen, editingWallet]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave(
      {
        name: name.trim(),
        type,
        initialBalance: Math.round(initialBalance),
        creditLimit: type === 'CREDIT_CARD' ? Math.max(0, Math.round(creditLimit)) : undefined,
        icon,
        color,
        note: note.trim() || undefined,
        includeInNetWorth,
        archived: editingWallet?.archived || false,
      },
      editingWallet?.id
    );
    onClose();
  };

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div
        className="zen-modal-card"
        style={{ maxWidth: 560, maxHeight: '90vh', overflowY: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">QUẢN LÝ ĐA VÍ & TÀI KHOẢN</span>
            <h3 style={{ marginTop: 4 }}>
              {editingWallet ? '✏️ Sửa Ví / Tài Khoản' : '👛 Thêm Ví / Tài Khoản Mới'}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="zen-form-grid">
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 12 }}>
            <div>
              <label className="fin-field-label">Tên ví / tài khoản *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                placeholder="VD: Vietcombank, Techcombank, MoMo..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Loại tài khoản</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={type}
                onChange={(e) => {
                  const next = e.target.value as FinanceWalletType;
                  setType(next);
                  setIcon(WALLET_TYPE_META[next].icon);
                  setColor(WALLET_TYPE_META[next].defaultColor);
                }}
              >
                {(Object.keys(WALLET_TYPE_META) as FinanceWalletType[]).map((k) => (
                  <option key={k} value={k}>
                    {WALLET_TYPE_META[k].icon} {WALLET_TYPE_META[k].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: type === 'CREDIT_CARD' ? '1fr 1fr' : '1fr', gap: 12 }}>
            <div>
              <label className="fin-field-label">
                {type === 'CREDIT_CARD'
                  ? 'Số dư ban đầu (nhập số âm nếu đang nợ thẻ, VD: -3.000.000)'
                  : 'Số dư ban đầu (VNĐ)'}
              </label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                value={formatNumberSpaced(initialBalance)}
                onChange={(e) => setInitialBalance(parseAmountInput(e.target.value))}
                placeholder="0"
              />
            </div>
            {type === 'CREDIT_CARD' && (
              <div>
                <label className="fin-field-label">Hạn mức tín dụng (VNĐ)</label>
                <input
                  type="text"
                  className="zen-input"
                  style={{ width: '100%' }}
                  value={formatNumberSpaced(creditLimit)}
                  onChange={(e) => setCreditLimit(Math.max(0, parseAmountInput(e.target.value)))}
                />
              </div>
            )}
          </div>

          <div>
            <label className="fin-field-label">Màu nhận diện & Biểu tượng</label>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  style={{
                    width: 24,
                    height: 24,
                    borderRadius: '50%',
                    background: c,
                    border: color === c ? '2.5px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer',
                  }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 8 }}>
              {EMOJI_CHOICES.slice(12).map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`fin-emoji-pick ${icon === em ? 'is-active' : ''}`}
                  onClick={() => setIcon(em)}
                >
                  {em}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="fin-field-label">Ghi chú (tùy chọn)</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Số đuôi tài khoản, mục đích sử dụng..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={includeInNetWorth}
              onChange={(e) => setIncludeInNetWorth(e.target.checked)}
            />
            <span>Tính ví này vào Tổng Tài Sản Ròng (Net Worth)</span>
          </label>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal">
              <Check size={15} />
              <span>{editingWallet ? 'Lưu Ví' : 'Tạo Ví Mới'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   3. RECONCILE WALLET BALANCE MODAL
   ============================================================================= */

export const FinanceReconcileModal: React.FC<{
  wallet: FinanceWallet | null;
  currentBalance: number;
  onConfirm: (walletId: string, actualBalance: number) => void;
  onClose: () => void;
}> = ({ wallet, currentBalance, onConfirm, onClose }) => {
  const [targetBalance, setTargetBalance] = useState(currentBalance);
  useEffect(() => {
    setTargetBalance(currentBalance);
  }, [wallet, currentBalance]);

  if (!wallet) return null;
  const diff = Math.round(targetBalance - currentBalance);

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 12 }}>
          <div>
            <span className="zen-tag-red">ĐỐI SOÁT SỐ DƯ THỰC TẾ</span>
            <h3 style={{ marginTop: 4 }}>
              ⚖️ Điều Chỉnh Số Dư: {wallet.icon} {wallet.name}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <p className="zen-muted-text" style={{ fontSize: 13, marginBottom: 12 }}>
          Số dư hiện tại trên sổ: <strong style={{ color: '#F6F4EE' }}>{formatVnd(currentBalance)}</strong>.
          Nhập đúng số tiền đang có thực tế — hệ thống sẽ tự tạo 1 giao dịch điều chỉnh chênh lệch.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (diff !== 0) onConfirm(wallet.id, targetBalance);
            onClose();
          }}
          className="zen-form-grid"
        >
          <div>
            <label className="fin-field-label">Số dư thực tế hiện có (VNĐ)</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', fontSize: 18, fontWeight: 700 }}
              value={formatNumberSpaced(targetBalance)}
              onChange={(e) => setTargetBalance(parseAmountInput(e.target.value))}
              autoFocus
            />
          </div>
          <div className="fin-reconcile-diff">
            Chênh lệch tự ghi nhận:{' '}
            <strong style={{ color: diff >= 0 ? '#81c784' : '#ff8a80' }}>
              {diff > 0 ? '+' : ''}
              {formatVnd(diff)}
            </strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal" disabled={diff === 0}>
              Cập Nhật Số Dư
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   4. BUDGET & CUSTOM CATEGORY MODAL
   ============================================================================= */

export const FinanceBudgetModal: React.FC<{
  isOpen: boolean;
  editingBudget: FinanceBudget | null;
  categories: FinanceCategory[];
  activeMonthStr: string;
  onSave: (budget: Omit<FinanceBudget, 'id'>, existingId?: string) => void;
  onClose: () => void;
}> = ({ isOpen, editingBudget, categories, activeMonthStr, onSave, onClose }) => {
  const expCats = categories.filter((c) => c.type === 'EXPENSE');
  const [categoryId, setCategoryId] = useState('ALL_EXPENSE');
  const [monthScope, setMonthScope] = useState<'DEFAULT' | 'MONTH'>('DEFAULT');
  const [limitAmount, setLimitAmount] = useState(5_000_000);

  useEffect(() => {
    if (!isOpen) return;
    if (editingBudget) {
      setCategoryId(editingBudget.categoryId);
      setMonthScope(editingBudget.monthKey === 'DEFAULT' ? 'DEFAULT' : 'MONTH');
      setLimitAmount(editingBudget.limitAmount);
    } else {
      setCategoryId('ALL_EXPENSE');
      setMonthScope('DEFAULT');
      setLimitAmount(3_000_000);
    }
  }, [isOpen, editingBudget]);

  if (!isOpen) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">KIỂM SOÁT HẠN MỨC CHI</span>
            <h3 style={{ marginTop: 4 }}>
              {editingBudget ? '✏️ Sửa Hạn Mức Ngân Sách' : '🎯 Thiết Lập Ngân Sách Mới'}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (limitAmount <= 0) return;
            onSave(
              {
                categoryId,
                monthKey: monthScope === 'DEFAULT' ? 'DEFAULT' : activeMonthStr,
                limitAmount: Math.round(limitAmount),
              },
              editingBudget?.id
            );
            onClose();
          }}
          className="zen-form-grid"
        >
          <div>
            <label className="fin-field-label">Áp dụng cho danh mục</label>
            <select
              className="zen-input"
              style={{ width: '100%' }}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
            >
              <option value="ALL_EXPENSE">🎯 Tổng Ngân Sách Chi Tiêu Toàn Tháng</option>
              {expCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="fin-field-label">Hạn mức tối đa (VNĐ) *</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', fontSize: 17, fontWeight: 700 }}
              value={formatNumberSpaced(limitAmount)}
              onChange={(e) => setLimitAmount(Math.max(0, parseAmountInput(e.target.value)))}
              required
            />
            <div className="fin-quick-chips" style={{ marginTop: 8 }}>
              {[500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000].map((val) => (
                <button
                  key={val}
                  type="button"
                  className="fin-chip-btn"
                  onClick={() => setLimitAmount(val)}
                >
                  {val >= 1_000_000 ? `${val / 1_000_000}tr` : `${val / 1000}k`}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="fin-field-label">Phạm vi áp dụng</label>
            <div style={{ display: 'flex', gap: 10 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="radio"
                  checked={monthScope === 'DEFAULT'}
                  onChange={() => setMonthScope('DEFAULT')}
                />
                <span>Lặp lại mọi tháng</span>
              </label>
              <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer' }}>
                <input
                  type="radio"
                  checked={monthScope === 'MONTH'}
                  onChange={() => setMonthScope('MONTH')}
                />
                <span>Riêng tháng {activeMonthStr}</span>
              </label>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal" disabled={limitAmount <= 0}>
              <Check size={15} />
              <span>Lưu Ngân Sách</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FinanceCategoryModal: React.FC<{
  isOpen: boolean;
  onSave: (cat: Omit<FinanceCategory, 'id'>) => void;
  onClose: () => void;
}> = ({ isOpen, onSave, onClose }) => {
  const [name, setName] = useState('');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [icon, setIcon] = useState('🛍️');
  const [color, setColor] = useState('#5BAE93');
  const [budgetGroup, setBudgetGroup] = useState<FinanceBudgetGroup>('WANTS');

  if (!isOpen) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">TÙY BIẾN DANH MỤC</span>
            <h3 style={{ marginTop: 4 }}>➕ Thêm Danh Mục Thu / Chi Mới</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            onSave({
              name: name.trim(),
              type,
              icon,
              color,
              budgetGroup: type === 'EXPENSE' ? budgetGroup : undefined,
              isSystem: false,
            });
            setName('');
            onClose();
          }}
          className="zen-form-grid"
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: 10 }}>
            <div>
              <label className="fin-field-label">Tên danh mục *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                placeholder="VD: Thú cưng, Bảo hiểm, Cổ tức..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Loại</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={type}
                onChange={(e) => setType(e.target.value as 'EXPENSE' | 'INCOME')}
              >
                <option value="EXPENSE">Chi tiêu</option>
                <option value="INCOME">Thu nhập</option>
              </select>
            </div>
          </div>

          {type === 'EXPENSE' && (
            <div>
              <label className="fin-field-label">Nhóm quy tắc 50/30/20</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={budgetGroup}
                onChange={(e) => setBudgetGroup(e.target.value as FinanceBudgetGroup)}
              >
                {(['NEEDS', 'WANTS', 'SAVINGS'] as FinanceBudgetGroup[]).map((g) => (
                  <option key={g} value={g}>
                    {BUDGET_GROUP_META[g].icon} {BUDGET_GROUP_META[g].label}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="fin-field-label">Biểu tượng & Màu</label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
              {EMOJI_CHOICES.map((em) => (
                <button
                  key={em}
                  type="button"
                  className={`fin-emoji-pick ${icon === em ? 'is-active' : ''}`}
                  onClick={() => setIcon(em)}
                >
                  {em}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 8 }}>
              {COLOR_PALETTE.map((c) => (
                <button
                  key={c}
                  type="button"
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: '50%',
                    background: c,
                    border: color === c ? '2.5px solid #fff' : '1px solid rgba(255,255,255,0.2)',
                    cursor: 'pointer',
                  }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal">
              <Plus size={15} />
              <span>Tạo Danh Mục</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   5. SAVINGS GOAL CREATE & CONTRIBUTION MODALS
   ============================================================================= */

export const FinanceSavingsGoalModal: React.FC<{
  isOpen: boolean;
  editingGoal: FinanceSavingsGoal | null;
  onSave: (
    goal: Pick<FinanceSavingsGoal, 'name' | 'icon' | 'color' | 'targetAmount' | 'currentAmount' | 'targetDate' | 'note'>,
    existingId?: string
  ) => void;
  onClose: () => void;
}> = ({ isOpen, editingGoal, onSave, onClose }) => {
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState(30_000_000);
  const [currentAmount, setCurrentAmount] = useState(0);
  const [targetDate, setTargetDate] = useState('');
  const [icon, setIcon] = useState('🐷');
  const [color, setColor] = useState('#f0c878');
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingGoal) {
      setName(editingGoal.name);
      setTargetAmount(editingGoal.targetAmount);
      setCurrentAmount(editingGoal.currentAmount);
      setTargetDate(editingGoal.targetDate || '');
      setIcon(editingGoal.icon);
      setColor(editingGoal.color);
      setNote(editingGoal.note || '');
    } else {
      setName('');
      setTargetAmount(30_000_000);
      setCurrentAmount(0);
      setTargetDate('');
      setIcon('🐷');
      setColor('#f0c878');
      setNote('');
    }
  }, [isOpen, editingGoal]);

  if (!isOpen) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">MỤC TIÊU TÍCH LŨY & QUỸ DỰ PHÒNG</span>
            <h3 style={{ marginTop: 4 }}>
              {editingGoal ? '✏️ Sửa Mục Tiêu Tiết Kiệm' : '🏦 Tạo Mục Tiêu Tiết Kiệm Mới'}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || targetAmount <= 0) return;
            onSave(
              {
                name: name.trim(),
                icon,
                color,
                targetAmount: Math.round(targetAmount),
                currentAmount: Math.max(0, Math.round(currentAmount)),
                targetDate: targetDate || undefined,
                note: note.trim() || undefined,
              },
              editingGoal?.id
            );
            onClose();
          }}
          className="zen-form-grid"
        >
          <div>
            <label className="fin-field-label">Tên mục tiêu *</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Quỹ khẩn cấp 6 tháng, Mua Laptop, Du lịch..."
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <label className="fin-field-label">Số tiền mục tiêu (VNĐ) *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                value={formatNumberSpaced(targetAmount)}
                onChange={(e) => setTargetAmount(Math.max(0, parseAmountInput(e.target.value)))}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Đã có sẵn (VNĐ)</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                value={formatNumberSpaced(currentAmount)}
                onChange={(e) => setCurrentAmount(Math.max(0, parseAmountInput(e.target.value)))}
              />
            </div>
          </div>
          <div>
            <label className="fin-field-label">Hạn mục tiêu (tùy chọn — để tính cần để dành mỗi tháng)</label>
            <input
              type="date"
              className="zen-input"
              style={{ width: '100%' }}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['🐷', '🛡️', '💻', '✈️', '🏠', '🚗', '🎓', '💎', '💍', '📈'].map((em) => (
              <button
                key={em}
                type="button"
                className={`fin-emoji-pick ${icon === em ? 'is-active' : ''}`}
                onClick={() => setIcon(em)}
              >
                {em}
              </button>
            ))}
          </div>
          <div>
            <label className="fin-field-label">Ghi chú động lực</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Trích 20% lương mỗi tháng vào hũ này..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal">
              Lưu Mục Tiêu
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FinanceSavingsContributeModal: React.FC<{
  goal: FinanceSavingsGoal | null;
  mode: 'DEPOSIT' | 'WITHDRAW';
  wallets: FinanceWallet[];
  todayStr: string;
  onConfirm: (params: {
    goalId: string;
    signedAmount: number;
    date: string;
    note: string;
    walletId?: string;
    recordWalletTx: boolean;
  }) => void;
  onClose: () => void;
}> = ({ goal, mode, wallets, todayStr, onConfirm, onClose }) => {
  const activeWallets = wallets.filter((w) => !w.archived);
  const [amount, setAmount] = useState(1_000_000);
  const [date, setDate] = useState(todayStr);
  const [note, setNote] = useState('');
  const [walletId, setWalletId] = useState(activeWallets[0]?.id || '');
  const [recordWalletTx, setRecordWalletTx] = useState(true);

  useEffect(() => {
    setAmount(1_000_000);
    setDate(todayStr);
    setNote('');
    setWalletId(activeWallets[0]?.id || '');
  }, [goal, mode, todayStr]);

  if (!goal) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 12 }}>
          <div>
            <span className="zen-tag-red">
              {mode === 'DEPOSIT' ? 'NẠP TIỀN VÀO MỤC TIÊU' : 'RÚT TIỀN TỪ MỤC TIÊU'}
            </span>
            <h3 style={{ marginTop: 4 }}>
              {goal.icon} {goal.name}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (amount <= 0) return;
            onConfirm({
              goalId: goal.id,
              signedAmount: mode === 'DEPOSIT' ? Math.round(amount) : -Math.round(amount),
              date,
              note: note.trim() || (mode === 'DEPOSIT' ? `Nạp quỹ: ${goal.name}` : `Rút quỹ: ${goal.name}`),
              walletId: recordWalletTx ? walletId : undefined,
              recordWalletTx,
            });
            onClose();
          }}
          className="zen-form-grid"
        >
          <div>
            <label className="fin-field-label">Số tiền (VNĐ) *</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', fontSize: 18, fontWeight: 700 }}
              value={formatNumberSpaced(amount)}
              onChange={(e) => setAmount(Math.max(0, parseAmountInput(e.target.value)))}
              autoFocus
              required
            />
          </div>
          <div>
            <label className="fin-field-label">Ngày</label>
            <input
              type="date"
              className="zen-input"
              style={{ width: '100%' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={recordWalletTx}
              onChange={(e) => setRecordWalletTx(e.target.checked)}
            />
            <span>
              {mode === 'DEPOSIT'
                ? 'Đồng thời trừ tiền từ Ví & ghi vào Sổ Giao Dịch'
                : 'Đồng thời cộng tiền về Ví & ghi vào Sổ Giao Dịch'}
            </span>
          </label>
          {recordWalletTx && (
            <select
              className="zen-input"
              style={{ width: '100%' }}
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
            >
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.icon} {w.name}
                </option>
              ))}
            </select>
          )}
          <div>
            <label className="fin-field-label">Ghi chú</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Trích lương tháng này..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal" disabled={amount <= 0}>
              {mode === 'DEPOSIT' ? '➕ Nạp Vào Hũ' : '➖ Rút Từ Hũ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

/* =============================================================================
   6. RECURRING BILL & DEBT MODALS
   ============================================================================= */

export const FinanceRecurringModal: React.FC<{
  isOpen: boolean;
  editingBill: FinanceRecurringBill | null;
  data: FinanceHubData;
  todayStr: string;
  onSave: (bill: Omit<FinanceRecurringBill, 'id' | 'createdAt'>, existingId?: string) => void;
  onClose: () => void;
}> = ({ isOpen, editingBill, data, todayStr, onSave, onClose }) => {
  const activeWallets = data.wallets.filter((w) => !w.archived);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<'EXPENSE' | 'INCOME'>('EXPENSE');
  const [amount, setAmount] = useState(500_000);
  const [walletId, setWalletId] = useState(activeWallets[0]?.id || '');
  const [categoryId, setCategoryId] = useState('cat-housing');
  const [frequency, setFrequency] = useState<FinanceRecurringFrequency>('MONTHLY');
  const [nextDueDate, setNextDueDate] = useState(todayStr);
  const [note, setNote] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (editingBill) {
      setTitle(editingBill.title);
      setType(editingBill.type);
      setAmount(editingBill.amount);
      setWalletId(editingBill.walletId);
      setCategoryId(editingBill.categoryId);
      setFrequency(editingBill.frequency);
      setNextDueDate(editingBill.nextDueDate);
      setNote(editingBill.note || '');
    } else {
      setTitle('');
      setType('EXPENSE');
      setAmount(500_000);
      setWalletId(activeWallets[0]?.id || '');
      setCategoryId(data.categories.find((c) => c.type === 'EXPENSE')?.id || '');
      setFrequency('MONTHLY');
      setNextDueDate(todayStr);
      setNote('');
    }
  }, [isOpen, editingBill, todayStr]);

  if (!isOpen) return null;
  const cats = data.categories.filter((c) => c.type === type);

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">HÓA ĐƠN & THU NHẬP ĐỊNH KỲ</span>
            <h3 style={{ marginTop: 4 }}>
              {editingBill ? '✏️ Sửa Khoản Định Kỳ' : '🔁 Thêm Hóa Đơn / Thu Nhập Định Kỳ'}
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim() || amount <= 0) return;
            onSave(
              {
                title: title.trim(),
                type,
                amount: Math.round(amount),
                walletId,
                categoryId: categoryId || cats[0]?.id || 'cat-other-exp',
                frequency,
                nextDueDate,
                active: editingBill?.active ?? true,
                note: note.trim() || undefined,
                lastPaidDate: editingBill?.lastPaidDate,
              },
              editingBill?.id
            );
            onClose();
          }}
          className="zen-form-grid"
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 1fr', gap: 10 }}>
            <div>
              <label className="fin-field-label">Tên hóa đơn / khoản định kỳ *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                placeholder="VD: Tiền thuê nhà, Internet, Gym, Lương..."
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Loại</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={type}
                onChange={(e) => {
                  const nt = e.target.value as 'EXPENSE' | 'INCOME';
                  setType(nt);
                  setCategoryId(data.categories.find((c) => c.type === nt)?.id || '');
                }}
              >
                <option value="EXPENSE">➖ Chi cố định</option>
                <option value="INCOME">➕ Thu cố định</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="fin-field-label">Số tiền mỗi kỳ (VNĐ) *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                value={formatNumberSpaced(amount)}
                onChange={(e) => setAmount(Math.max(0, parseAmountInput(e.target.value)))}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Chu kỳ lặp</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as FinanceRecurringFrequency)}
              >
                {(Object.keys(RECURRING_FREQ_META) as FinanceRecurringFrequency[]).map((f) => (
                  <option key={f} value={f}>
                    {RECURRING_FREQ_META[f].label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10 }}>
            <div>
              <label className="fin-field-label">Ngày đến hạn tiếp theo</label>
              <input
                type="date"
                className="zen-input"
                style={{ width: '100%' }}
                value={nextDueDate}
                onChange={(e) => setNextDueDate(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Ví mặc định</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={walletId}
                onChange={(e) => setWalletId(e.target.value)}
              >
                {activeWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.icon} {w.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="fin-field-label">Danh mục</label>
              <select
                className="zen-input"
                style={{ width: '100%' }}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {cats.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="fin-field-label">Ghi chú</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="VD: Thanh toán ngày 5 hàng tháng..."
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal">
              Lưu Khoản Định Kỳ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FinanceDebtModal: React.FC<{
  isOpen: boolean;
  onSave: (debt: Pick<FinanceDebtRecord, 'direction' | 'personName' | 'totalAmount' | 'dueDate' | 'note'>) => void;
  onClose: () => void;
}> = ({ isOpen, onSave, onClose }) => {
  const [direction, setDirection] = useState<'I_OWE' | 'OWED_TO_ME'>('I_OWE');
  const [personName, setPersonName] = useState('');
  const [totalAmount, setTotalAmount] = useState(1_000_000);
  const [dueDate, setDueDate] = useState('');
  const [note, setNote] = useState('');

  if (!isOpen) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 14 }}>
          <div>
            <span className="zen-tag-red">SỔ THEO DÕI VAY & CHO VAY</span>
            <h3 style={{ marginTop: 4 }}>🤝 Ghi Nhận Khoản Vay / Cho Vay</h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!personName.trim() || totalAmount <= 0) return;
            onSave({
              direction,
              personName: personName.trim(),
              totalAmount: Math.round(totalAmount),
              dueDate: dueDate || undefined,
              note: note.trim() || undefined,
            });
            setPersonName('');
            setNote('');
            onClose();
          }}
          className="zen-form-grid"
        >
          <div className="fin-tx-type-tabs">
            <button
              type="button"
              className={`fin-tx-type-btn is-expense ${direction === 'I_OWE' ? 'active' : ''}`}
              onClick={() => setDirection('I_OWE')}
            >
              🔻 Tôi đi vay (Phải trả)
            </button>
            <button
              type="button"
              className={`fin-tx-type-btn is-income ${direction === 'OWED_TO_ME' ? 'active' : ''}`}
              onClick={() => setDirection('OWED_TO_ME')}
            >
              🟢 Tôi cho vay (Phải thu)
            </button>
          </div>

          <div>
            <label className="fin-field-label">Tên người / tổ chức *</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Minh, Anh Hùng, Thẻ trả góp..."
              value={personName}
              onChange={(e) => setPersonName(e.target.value)}
              required
            />
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <div>
              <label className="fin-field-label">Tổng số tiền (VNĐ) *</label>
              <input
                type="text"
                className="zen-input"
                style={{ width: '100%' }}
                value={formatNumberSpaced(totalAmount)}
                onChange={(e) => setTotalAmount(Math.max(0, parseAmountInput(e.target.value)))}
                required
              />
            </div>
            <div>
              <label className="fin-field-label">Ngày hẹn trả</label>
              <input
                type="date"
                className="zen-input"
                style={{ width: '100%' }}
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="fin-field-label">Ghi chú</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%' }}
              placeholder="VD: Vay ứng mua xe, không lãi suất..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal">
              Lưu Khoản Vay / Nợ
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export const FinanceDebtPaymentModal: React.FC<{
  debt: FinanceDebtRecord | null;
  wallets: FinanceWallet[];
  todayStr: string;
  onConfirm: (params: {
    debtId: string;
    amount: number;
    date: string;
    walletId?: string;
    recordWalletTx: boolean;
    note: string;
  }) => void;
  onClose: () => void;
}> = ({ debt, wallets, todayStr, onConfirm, onClose }) => {
  const activeWallets = wallets.filter((w) => !w.archived);
  const remaining = debt ? Math.max(0, debt.totalAmount - debt.paidAmount) : 0;
  const [amount, setAmount] = useState(remaining);
  const [date, setDate] = useState(todayStr);
  const [walletId, setWalletId] = useState(activeWallets[0]?.id || '');
  const [recordWalletTx, setRecordWalletTx] = useState(true);
  const [note, setNote] = useState('');

  useEffect(() => {
    setAmount(remaining);
    setDate(todayStr);
    setNote('');
  }, [debt, remaining, todayStr]);

  if (!debt) return null;

  return (
    <div className="zen-modal-backdrop" onClick={onClose}>
      <div className="zen-modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="section-header-row" style={{ marginBottom: 12 }}>
          <div>
            <span className="zen-tag-red">
              {debt.direction === 'I_OWE' ? 'TRẢ NỢ / TRẢ GÓP' : 'THU HỒI KHOẢN CHO VAY'}
            </span>
            <h3 style={{ marginTop: 4 }}>
              🤝 {debt.personName} (Còn {formatVnd(remaining)})
            </h3>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (amount <= 0) return;
            onConfirm({
              debtId: debt.id,
              amount: Math.min(remaining, Math.round(amount)),
              date,
              walletId: recordWalletTx ? walletId : undefined,
              recordWalletTx,
              note:
                note.trim() ||
                (debt.direction === 'I_OWE'
                  ? `Trả nợ ${debt.personName}`
                  : `Thu nợ từ ${debt.personName}`),
            });
            onClose();
          }}
          className="zen-form-grid"
        >
          <div>
            <label className="fin-field-label">Số tiền đợt này (VNĐ) *</label>
            <input
              type="text"
              className="zen-input"
              style={{ width: '100%', fontSize: 18, fontWeight: 700 }}
              value={formatNumberSpaced(amount)}
              onChange={(e) => setAmount(Math.max(0, parseAmountInput(e.target.value)))}
              required
            />
          </div>
          <div>
            <label className="fin-field-label">Ngày thanh toán</label>
            <input
              type="date"
              className="zen-input"
              style={{ width: '100%' }}
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, cursor: 'pointer' }}>
            <input
              type="checkbox"
              checked={recordWalletTx}
              onChange={(e) => setRecordWalletTx(e.target.checked)}
            />
            <span>
              {debt.direction === 'I_OWE'
                ? 'Tự động trừ tiền từ Ví & ghi giao dịch Chi'
                : 'Tự động cộng tiền vào Ví & ghi giao dịch Thu'}
            </span>
          </label>
          {recordWalletTx && (
            <select
              className="zen-input"
              style={{ width: '100%' }}
              value={walletId}
              onChange={(e) => setWalletId(e.target.value)}
            >
              {activeWallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.icon} {w.name}
                </option>
              ))}
            </select>
          )}
          <input
            type="text"
            className="zen-input"
            style={{ width: '100%' }}
            placeholder="Ghi chú đợt thanh toán..."
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="zen-btn zen-btn-outline" onClick={onClose}>
              Hủy
            </button>
            <button type="submit" className="zen-btn zen-btn-seal" disabled={amount <= 0}>
              Xác Nhận Thanh Toán
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
