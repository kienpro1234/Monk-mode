import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Briefcase,
  Check,
  Clock,
  Copy,
  History,
  MinusCircle,
  Moon,
  Plus,
  RotateCcw,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  SalaryAllowanceItem,
  UtilitySalaryConfig,
  UtilitySalaryRecord,
} from '../../types/models';
import { SmartNumberInput, formatVietnameseMoneyHint } from './SmartNumberInput';

interface SalaryCalculatorToolProps {
  config?: UtilitySalaryConfig;
  records: UtilitySalaryRecord[];
  onChangeConfig: (next: UtilitySalaryConfig) => void;
  onChangeRecords: (next: UtilitySalaryRecord[]) => void;
  onShowMessage?: (title: string, desc: string, tone?: 'info' | 'seal' | 'danger') => void;
}

export function createDefaultSalaryConfig(): UtilitySalaryConfig {
  return {
    baseSalary: 8_000_000,
    standardWorkDays: 26,
    hoursPerDay: 8,
    actualWorkDays: 26,
    useCustomHourlyRate: false,
    customHourlyRate: 0,
    allowances: [
      { id: 'alw-housing', label: '🏠 Tiền nhà ở', amount: 1_000_000 },
      { id: 'alw-perf', label: '🏆 Tiền hiệu suất', amount: 1_500_000 },
      { id: 'alw-attend', label: '✅ Tiền chuyên cần', amount: 500_000 },
      { id: 'alw-meal', label: '🍽️ Tiền ăn / Xăng xe', amount: 700_000 },
      { id: 'alw-other', label: '✨ Tiền phụ cấp khác', amount: 0 },
    ],
    ot150Hours: 20,
    ot200Hours: 8,
    ot390Hours: 0,
    nightAllowanceMode: 'DIRECT',
    nightAllowanceDirect: 1_200_000,
    nightShiftCount: 10,
    nightShiftRate: 120_000,
    nightHours: 80,
    nightHourPct: 30,
    deductInsurance: 840_000,
    deductTax: 0,
    deductOther: 0,
  };
}

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString('en-US')} ₫`;
}

export interface ComputedSalaryResult {
  hourlyRate: number;
  baseSalaryActual: number;
  totalAllowances: number;
  ot150Pay: number;
  ot200Pay: number;
  ot390Pay: number;
  totalOvertimePay: number;
  totalOvertimeHours: number;
  nightAllowancePay: number;
  grossTotal: number;
  totalDeductions: number;
  netTakeHome: number;
}

export function computeCompanySalary(cfg: UtilitySalaryConfig): ComputedSalaryResult {
  const stdDays = Math.max(1, cfg.standardWorkDays || 26);
  const hrsPerDay = Math.max(1, cfg.hoursPerDay || 8);
  const actualDays = Math.max(0, cfg.actualWorkDays ?? stdDays);
  const baseSalary = Math.max(0, cfg.baseSalary || 0);

  const computedHourly = baseSalary / (stdDays * hrsPerDay);
  const hourlyRate =
    cfg.useCustomHourlyRate && (cfg.customHourlyRate || 0) > 0
      ? cfg.customHourlyRate!
      : computedHourly;

  const baseSalaryActual = (baseSalary * actualDays) / stdDays;
  const totalAllowances = (cfg.allowances || []).reduce(
    (sum, item) => sum + Math.max(0, item.amount || 0),
    0
  );

  const h150 = Math.max(0, cfg.ot150Hours || 0);
  const h200 = Math.max(0, cfg.ot200Hours || 0);
  const h390 = Math.max(0, cfg.ot390Hours || 0);

  const ot150Pay = h150 * hourlyRate * 1.5;
  const ot200Pay = h200 * hourlyRate * 2.0;
  const ot390Pay = h390 * hourlyRate * 3.9;
  const totalOvertimePay = ot150Pay + ot200Pay + ot390Pay;
  const totalOvertimeHours = h150 + h200 + h390;

  let nightAllowancePay = 0;
  if (cfg.nightAllowanceMode === 'BY_SHIFTS') {
    nightAllowancePay = Math.max(0, cfg.nightShiftCount || 0) * Math.max(0, cfg.nightShiftRate || 0);
  } else if (cfg.nightAllowanceMode === 'BY_HOURS_PCT') {
    nightAllowancePay =
      Math.max(0, cfg.nightHours || 0) * hourlyRate * (Math.max(0, cfg.nightHourPct || 0) / 100);
  } else {
    nightAllowancePay = Math.max(0, cfg.nightAllowanceDirect || 0);
  }

  const grossTotal = baseSalaryActual + totalAllowances + totalOvertimePay + nightAllowancePay;
  const totalDeductions =
    Math.max(0, cfg.deductInsurance || 0) +
    Math.max(0, cfg.deductTax || 0) +
    Math.max(0, cfg.deductOther || 0);
  const netTakeHome = grossTotal - totalDeductions;

  return {
    hourlyRate,
    baseSalaryActual,
    totalAllowances,
    ot150Pay,
    ot200Pay,
    ot390Pay,
    totalOvertimePay,
    totalOvertimeHours,
    nightAllowancePay,
    grossTotal,
    totalDeductions,
    netTakeHome,
  };
}

export const SalaryCalculatorTool: React.FC<SalaryCalculatorToolProps> = ({
  config,
  records,
  onChangeConfig,
  onChangeRecords,
  onShowMessage,
}) => {
  const cfg = useMemo<UtilitySalaryConfig>(
    () => ({
      ...createDefaultSalaryConfig(),
      ...(config || {}),
      allowances:
        config?.allowances && config.allowances.length > 0
          ? config.allowances
          : createDefaultSalaryConfig().allowances,
    }),
    [config]
  );

  const [subTab, setSubTab] = useState<'CALC' | 'HISTORY'>('CALC');
  const [newAlwLabel, setNewAlwLabel] = useState('');
  const [saveMonth, setSaveMonth] = useState(() => {
    const d = new Date();
    return `${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  });
  const [saveNote, setSaveNote] = useState('');
  const [copied, setCopied] = useState(false);

  const res = useMemo(() => computeCompanySalary(cfg), [cfg]);

  const patchCfg = (patch: Partial<UtilitySalaryConfig>) => {
    onChangeConfig({ ...cfg, ...patch });
  };

  const handleUpdateAllowance = (id: string, patch: Partial<SalaryAllowanceItem>) => {
    patchCfg({
      allowances: cfg.allowances.map((a) => (a.id === id ? { ...a, ...patch } : a)),
    });
  };

  const handleAddAllowance = () => {
    const label = newAlwLabel.trim();
    if (!label) return;
    patchCfg({
      allowances: [
        ...cfg.allowances,
        { id: `alw-${Date.now()}`, label: `➕ ${label}`, amount: 0 },
      ],
    });
    setNewAlwLabel('');
  };

  const handleRemoveAllowance = (id: string) => {
    patchCfg({
      allowances: cfg.allowances.filter((a) => a.id !== id),
    });
  };

  const handleResetOvertimeMonth = () => {
    patchCfg({
      actualWorkDays: cfg.standardWorkDays,
      ot150Hours: 0,
      ot200Hours: 0,
      ot390Hours: 0,
      nightAllowanceDirect: 0,
      nightShiftCount: 0,
      nightHours: 0,
    });
    onShowMessage?.(
      '🔄 ĐÃ RESET GIỜ TĂNG CA & CA ĐÊM',
      'Giữ nguyên Lương cơ bản & Phụ cấp cố định — sẵn sàng nhập dữ liệu tháng mới!',
      'info'
    );
  };

  const handleSavePayslip = () => {
    const monthLabel = saveMonth.trim() || 'Tháng hiện tại';
    const rec: UtilitySalaryRecord = {
      id: `sal-${Date.now()}`,
      monthLabel,
      savedAt: Date.now(),
      baseSalaryActual: Math.round(res.baseSalaryActual),
      totalAllowances: Math.round(res.totalAllowances),
      totalOvertime: Math.round(res.totalOvertimePay),
      nightAllowance: Math.round(res.nightAllowancePay),
      grossTotal: Math.round(res.grossTotal),
      totalDeductions: Math.round(res.totalDeductions),
      netTakeHome: Math.round(res.netTakeHome),
      otSummary: `150%: ${cfg.ot150Hours}h • 200%: ${cfg.ot200Hours}h • 390%: ${cfg.ot390Hours}h`,
      note: saveNote.trim() || undefined,
    };
    onChangeRecords([rec, ...records].slice(0, 48));
    setSaveNote('');
    onShowMessage?.(
      `💾 ĐÃ LƯU PHIẾU LƯƠNG THÁNG ${monthLabel}`,
      `Lương thực nhận: ${fmtVnd(res.netTakeHome)}`,
      'seal'
    );
  };

  const handleCopyPayslip = () => {
    const lines = [
      `💰 PHIẾU TÍNH LƯƠNG THỰC NHẬN (${saveMonth})`,
      `• Lương cơ bản (${cfg.actualWorkDays}/${cfg.standardWorkDays} công): ${fmtVnd(res.baseSalaryActual)}`,
      `• Tổng phụ cấp: ${fmtVnd(res.totalAllowances)}`,
      ...cfg.allowances
        .filter((a) => a.amount > 0)
        .map((a) => `   - ${a.label}: ${fmtVnd(a.amount)}`),
      `• Tổng lương làm thêm giờ (${res.totalOvertimeHours}h): ${fmtVnd(res.totalOvertimePay)}`,
      ...(cfg.ot150Hours > 0 ? [`   - Tăng ca 150% (${cfg.ot150Hours}h): ${fmtVnd(res.ot150Pay)}`] : []),
      ...(cfg.ot200Hours > 0 ? [`   - Tăng ca 200% (${cfg.ot200Hours}h): ${fmtVnd(res.ot200Pay)}`] : []),
      ...(cfg.ot390Hours > 0 ? [`   - Tăng ca 390% (${cfg.ot390Hours}h): ${fmtVnd(res.ot390Pay)}`] : []),
      `• Trợ cấp ca đêm: ${fmtVnd(res.nightAllowancePay)}`,
      `→ TỔNG THU NHẬP (GROSS): ${fmtVnd(res.grossTotal)}`,
      `• Tổng khấu trừ (BHXH ${fmtVnd(cfg.deductInsurance)} + Thuế ${fmtVnd(cfg.deductTax)} + Khác ${fmtVnd(cfg.deductOther)}): -${fmtVnd(res.totalDeductions)}`,
      `✅ LƯƠNG THỰC NHẬN (NET): ${fmtVnd(res.netTakeHome)}`,
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const netVnHint = formatVietnameseMoneyHint(res.netTakeHome);

  const shareBase = res.grossTotal > 0 ? (res.baseSalaryActual / res.grossTotal) * 100 : 0;
  const shareAlw = res.grossTotal > 0 ? (res.totalAllowances / res.grossTotal) * 100 : 0;
  const shareOt = res.grossTotal > 0 ? (res.totalOvertimePay / res.grossTotal) * 100 : 0;
  const shareNight = res.grossTotal > 0 ? (res.nightAllowancePay / res.grossTotal) * 100 : 0;

  return (
    <div className="ut-panel-root">
      <div className="sal-top-bar">
        <div className="ut-subtabs">
          <button
            type="button"
            className={`ut-subtab-btn ${subTab === 'CALC' ? 'is-active' : ''}`}
            onClick={() => setSubTab('CALC')}
          >
            <Wallet size={15} /> Bảng Tính Lương Thực Nhận
          </button>
          <button
            type="button"
            className={`ut-subtab-btn ${subTab === 'HISTORY' ? 'is-active' : ''}`}
            onClick={() => setSubTab('HISTORY')}
          >
            <History size={15} /> Lịch Sử Phiếu Lương ({records.length})
          </button>
        </div>

        {subTab === 'CALC' && (
          <button
            type="button"
            className="ut-mini-chip"
            onClick={handleResetOvertimeMonth}
            title="Xóa số giờ tăng ca & ca đêm về 0 để bắt đầu tính tháng mới (vẫn giữ Lương CB & Phụ cấp)"
          >
            <RotateCcw size={13} /> Reset tăng ca tháng mới
          </button>
        )}
      </div>

      {subTab === 'CALC' && (
        <div className="sal-layout">
          {/* LEFT COLUMN: 5 COMPONENT INPUT CARDS */}
          <div className="ut-col-stack">
            {/* 1. LƯƠNG CƠ BẢN & ĐƠN GIÁ GIỜ */}
            <div className="ut-card">
              <div className="sal-card-head">
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  <Briefcase size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                  1. Lương Cơ Bản &amp; Quy Chuẩn Giờ Công
                </h4>
                <span className="sal-hourly-badge">
                  1h bình thường = <strong>{fmtVnd(res.hourlyRate)}</strong>
                </span>
              </div>

              <div className="ut-col-stack" style={{ marginTop: 12 }}>
                <div>
                  <label className="zen-label">Lương cơ bản theo hợp đồng (VNĐ / tháng)</label>
                  <SmartNumberInput
                    value={cfg.baseSalary}
                    onChange={(v) => patchCfg({ baseSalary: v })}
                    min={0}
                    formatThousands
                    showZeroShortcuts
                  />
                </div>

                <div className="ut-grid-3">
                  <div>
                    <label className="zen-label">Ngày công chuẩn / tháng</label>
                    <SmartNumberInput
                      value={cfg.standardWorkDays}
                      onChange={(v) => {
                        const prevStd = cfg.standardWorkDays;
                        patchCfg({
                          standardWorkDays: v,
                          actualWorkDays: cfg.actualWorkDays === prevStd ? v : cfg.actualWorkDays,
                        });
                      }}
                      min={1}
                      max={31}
                      allowDecimal
                      formatThousands={false}
                    />
                    <div className="ut-chip-bar" style={{ marginTop: 5 }}>
                      {[22, 24, 26].map((d) => (
                        <button
                          key={d}
                          type="button"
                          className={`ut-mini-chip ${cfg.standardWorkDays === d ? 'is-active' : ''}`}
                          onClick={() => patchCfg({ standardWorkDays: d, actualWorkDays: d })}
                        >
                          {d} công
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="zen-label">Giờ chuẩn / ngày</label>
                    <SmartNumberInput
                      value={cfg.hoursPerDay}
                      onChange={(v) => patchCfg({ hoursPerDay: v })}
                      min={1}
                      max={24}
                      allowDecimal
                      formatThousands={false}
                      suffix="giờ"
                    />
                  </div>

                  <div>
                    <label className="zen-label">Ngày công đi làm thực tế</label>
                    <SmartNumberInput
                      value={cfg.actualWorkDays}
                      onChange={(v) => patchCfg({ actualWorkDays: v })}
                      min={0}
                      max={31}
                      allowDecimal
                      formatThousands={false}
                      suffix="công"
                    />
                  </div>
                </div>

                <label className="ut-check-row">
                  <input
                    type="checkbox"
                    checked={Boolean(cfg.useCustomHourlyRate)}
                    onChange={(e) =>
                      patchCfg({
                        useCustomHourlyRate: e.target.checked,
                        customHourlyRate: cfg.customHourlyRate || Math.round(res.hourlyRate),
                      })
                    }
                  />
                  <span>
                    Tự điền <strong>Đơn giá 1 giờ bình thường</strong> riêng (nếu công ty tính tăng ca theo mức lương riêng)
                  </span>
                </label>

                {cfg.useCustomHourlyRate && (
                  <SmartNumberInput
                    value={cfg.customHourlyRate || 0}
                    onChange={(v) => patchCfg({ customHourlyRate: v })}
                    min={0}
                    formatThousands
                    showZeroShortcuts
                    suffix="/ giờ"
                  />
                )}
              </div>
            </div>

            {/* 2. PHỤ CẤP (NHÀ Ở, HIỆU SUẤT, CHUYÊN CẦN, KHÁC...) */}
            <div className="ut-card">
              <div className="sal-card-head">
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  🎁 2. Các Khoản Phụ Cấp
                </h4>
                <span className="sal-subtotal-pill is-gold">
                  Tổng: {fmtVnd(res.totalAllowances)}
                </span>
              </div>

              <div className="sal-allowance-list">
                {cfg.allowances.map((item) => (
                  <div key={item.id} className="sal-allowance-row">
                    <input
                      type="text"
                      className="zen-input"
                      value={item.label}
                      onChange={(e) => handleUpdateAllowance(item.id, { label: e.target.value })}
                      placeholder="Tên khoản phụ cấp"
                    />
                    <SmartNumberInput
                      value={item.amount}
                      onChange={(v) => handleUpdateAllowance(item.id, { amount: v })}
                      min={0}
                      formatThousands
                      showZeroShortcuts
                    />
                    <button
                      type="button"
                      className="ut-icon-tiny"
                      onClick={() => handleRemoveAllowance(item.id)}
                      title="Xóa khoản phụ cấp này"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                ))}
              </div>

              <div className="sal-add-alw-row">
                <input
                  type="text"
                  className="zen-input"
                  placeholder="Thêm khoản phụ cấp mới (VD: Thưởng KPI, Tiền độc hại, Điện thoại...)"
                  value={newAlwLabel}
                  onChange={(e) => setNewAlwLabel(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddAllowance();
                    }
                  }}
                />
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={handleAddAllowance}
                >
                  <Plus size={14} /> Thêm khoản
                </button>
              </div>
            </div>

            {/* 3. TỔNG LƯƠNG LÀM THÊM GIỜ (TĂNG CA 150% / 200% / 390%) */}
            <div className="ut-card">
              <div className="sal-card-head">
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  <Clock size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                  3. Lương Làm Thêm Giờ (Tăng Ca OT)
                </h4>
                <span className="sal-subtotal-pill is-green">
                  {res.totalOvertimeHours}h = {fmtVnd(res.totalOvertimePay)}
                </span>
              </div>

              <div className="sal-ot-grid">
                <div className="sal-ot-box">
                  <div className="sal-ot-head">
                    <strong>⚡ 1. Tăng ca 150%</strong>
                    <span>×1.5 ({fmtVnd(res.hourlyRate * 1.5)}/h)</span>
                  </div>
                  <SmartNumberInput
                    value={cfg.ot150Hours}
                    onChange={(v) => patchCfg({ ot150Hours: v })}
                    min={0}
                    allowDecimal
                    formatThousands={false}
                    suffix="giờ"
                  />
                  <div className="sal-ot-result">= {fmtVnd(res.ot150Pay)}</div>
                </div>

                <div className="sal-ot-box is-200">
                  <div className="sal-ot-head">
                    <strong>🔥 2. Tăng ca 200%</strong>
                    <span>×2.0 ({fmtVnd(res.hourlyRate * 2.0)}/h)</span>
                  </div>
                  <SmartNumberInput
                    value={cfg.ot200Hours}
                    onChange={(v) => patchCfg({ ot200Hours: v })}
                    min={0}
                    allowDecimal
                    formatThousands={false}
                    suffix="giờ"
                  />
                  <div className="sal-ot-result">= {fmtVnd(res.ot200Pay)}</div>
                </div>

                <div className="sal-ot-box is-390">
                  <div className="sal-ot-head">
                    <strong>💎 3. Tăng ca 390%</strong>
                    <span>×3.9 ({fmtVnd(res.hourlyRate * 3.9)}/h)</span>
                  </div>
                  <SmartNumberInput
                    value={cfg.ot390Hours}
                    onChange={(v) => patchCfg({ ot390Hours: v })}
                    min={0}
                    allowDecimal
                    formatThousands={false}
                    suffix="giờ"
                  />
                  <div className="sal-ot-result">= {fmtVnd(res.ot390Pay)}</div>
                </div>
              </div>
            </div>

            {/* 4. TRỢ CẤP CA ĐÊM */}
            <div className="ut-card">
              <div className="sal-card-head">
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  <Moon size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                  4. Trợ Cấp Ca Đêm
                </h4>
                <span className="sal-subtotal-pill is-cyan">
                  {fmtVnd(res.nightAllowancePay)}
                </span>
              </div>

              <div className="ut-chip-bar" style={{ margin: '10px 0 12px' }}>
                <button
                  type="button"
                  className={`ut-cat-chip ${cfg.nightAllowanceMode === 'DIRECT' ? 'is-active' : ''}`}
                  onClick={() => patchCfg({ nightAllowanceMode: 'DIRECT' })}
                >
                  💵 Nhập trực tiếp số tiền
                </button>
                <button
                  type="button"
                  className={`ut-cat-chip ${cfg.nightAllowanceMode === 'BY_SHIFTS' ? 'is-active' : ''}`}
                  onClick={() => patchCfg({ nightAllowanceMode: 'BY_SHIFTS' })}
                >
                  🌙 Theo số ca đêm × Tiền/ca
                </button>
                <button
                  type="button"
                  className={`ut-cat-chip ${cfg.nightAllowanceMode === 'BY_HOURS_PCT' ? 'is-active' : ''}`}
                  onClick={() => patchCfg({ nightAllowanceMode: 'BY_HOURS_PCT' })}
                >
                  ⏱️ Theo số giờ đêm × % lương giờ
                </button>
              </div>

              {cfg.nightAllowanceMode === 'DIRECT' && (
                <div>
                  <label className="zen-label">Tổng tiền trợ cấp ca đêm tháng này (VNĐ)</label>
                  <SmartNumberInput
                    value={cfg.nightAllowanceDirect}
                    onChange={(v) => patchCfg({ nightAllowanceDirect: v })}
                    min={0}
                    formatThousands
                    showZeroShortcuts
                  />
                </div>
              )}

              {cfg.nightAllowanceMode === 'BY_SHIFTS' && (
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">Số ca đêm trong tháng</label>
                    <SmartNumberInput
                      value={cfg.nightShiftCount}
                      onChange={(v) => patchCfg({ nightShiftCount: v })}
                      min={0}
                      allowDecimal
                      formatThousands={false}
                      suffix="ca"
                    />
                  </div>
                  <div>
                    <label className="zen-label">Mức trợ cấp mỗi ca đêm (VNĐ)</label>
                    <SmartNumberInput
                      value={cfg.nightShiftRate}
                      onChange={(v) => patchCfg({ nightShiftRate: v })}
                      min={0}
                      formatThousands
                      showZeroShortcuts
                    />
                  </div>
                </div>
              )}

              {cfg.nightAllowanceMode === 'BY_HOURS_PCT' && (
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">Tổng số giờ làm ca đêm</label>
                    <SmartNumberInput
                      value={cfg.nightHours}
                      onChange={(v) => patchCfg({ nightHours: v })}
                      min={0}
                      allowDecimal
                      formatThousands={false}
                      suffix="giờ"
                    />
                  </div>
                  <div>
                    <label className="zen-label">Tỷ lệ phụ cấp đêm (% lương 1h)</label>
                    <SmartNumberInput
                      value={cfg.nightHourPct}
                      onChange={(v) => patchCfg({ nightHourPct: v })}
                      min={0}
                      max={200}
                      allowDecimal
                      formatThousands={false}
                      suffix="%"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* 5. TỔNG SỐ TIỀN KHẤU TRỪ (BHXH, THUẾ, KHÁC) */}
            <div className="ut-card">
              <div className="sal-card-head">
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  <MinusCircle size={15} style={{ verticalAlign: -2, marginRight: 6 }} />
                  5. Các Khoản Khấu Trừ (BHXH, Thuế &amp; Khác)
                </h4>
                <span className="sal-subtotal-pill is-red">
                  − {fmtVnd(res.totalDeductions)}
                </span>
              </div>

              <div className="ut-col-stack" style={{ marginTop: 12 }}>
                <div>
                  <div className="sal-field-top-row">
                    <label className="zen-label" style={{ margin: 0 }}>
                      🏥 Bảo hiểm xã hội (BHXH / BHYT / BHTN)
                    </label>
                    <button
                      type="button"
                      className="ut-mini-chip"
                      onClick={() =>
                        patchCfg({ deductInsurance: Math.round(cfg.baseSalary * 0.105) })
                      }
                      title="Tự động điền 10.5% (8% BHXH + 1.5% BHYT + 1% BHTN) trên lương cơ bản"
                    >
                      ✨ Gợi ý 10.5% lương CB ({fmtVnd(cfg.baseSalary * 0.105)})
                    </button>
                  </div>
                  <SmartNumberInput
                    value={cfg.deductInsurance}
                    onChange={(v) => patchCfg({ deductInsurance: v })}
                    min={0}
                    formatThousands
                    showZeroShortcuts
                  />
                </div>

                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">🧾 Thuế thu nhập cá nhân (TNCN)</label>
                    <SmartNumberInput
                      value={cfg.deductTax}
                      onChange={(v) => patchCfg({ deductTax: v })}
                      min={0}
                      formatThousands
                      showZeroShortcuts
                    />
                  </div>
                  <div>
                    <label className="zen-label">📌 Khấu trừ khác (Công đoàn, ứng lương...)</label>
                    <SmartNumberInput
                      value={cfg.deductOther}
                      onChange={(v) => patchCfg({ deductOther: v })}
                      min={0}
                      formatThousands
                      showZeroShortcuts
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT STICKY COLUMN: REALTIME PAYSLIP SUMMARY */}
          <div className="sal-summary-col">
            <div className="ut-card sal-payslip-card">
              <span className="sal-payslip-kicker">🧾 PHIẾU TÍNH LƯƠNG THỰC NHẬN</span>

              <div className="sal-net-hero">
                <span>LƯƠNG THỰC NHẬN (NET)</span>
                <strong>{fmtVnd(res.netTakeHome)}</strong>
                {netVnHint && <small>≈ {netVnHint}</small>}
              </div>

              {/* Stacked Composition Bar */}
              {res.grossTotal > 0 && (
                <div className="sal-comp-bar-wrap">
                  <div className="sal-comp-bar">
                    <div
                      className="sal-seg is-base"
                      style={{ width: `${shareBase}%` }}
                      title={`Lương cơ bản: ${shareBase.toFixed(1)}%`}
                    />
                    <div
                      className="sal-seg is-alw"
                      style={{ width: `${shareAlw}%` }}
                      title={`Phụ cấp: ${shareAlw.toFixed(1)}%`}
                    />
                    <div
                      className="sal-seg is-ot"
                      style={{ width: `${shareOt}%` }}
                      title={`Tăng ca: ${shareOt.toFixed(1)}%`}
                    />
                    <div
                      className="sal-seg is-night"
                      style={{ width: `${shareNight}%` }}
                      title={`Ca đêm: ${shareNight.toFixed(1)}%`}
                    />
                  </div>
                  <div className="sal-comp-legend">
                    <span><i className="is-base" /> CB {shareBase.toFixed(0)}%</span>
                    <span><i className="is-alw" /> PC {shareAlw.toFixed(0)}%</span>
                    <span><i className="is-ot" /> OT {shareOt.toFixed(0)}%</span>
                    <span><i className="is-night" /> Đêm {shareNight.toFixed(0)}%</span>
                  </div>
                </div>
              )}

              {/* Transparent Line-by-Line Formula */}
              <div className="ut-breakdown-list" style={{ marginTop: 14 }}>
                <div className="ut-bd-row">
                  <span>
                    💼 Lương cơ bản ({cfg.actualWorkDays}/{cfg.standardWorkDays} công)
                  </span>
                  <strong>{fmtVnd(res.baseSalaryActual)}</strong>
                </div>

                <div className="ut-bd-row">
                  <span>🎁 Tổng phụ cấp ({cfg.allowances.filter((a) => a.amount > 0).length} khoản)</span>
                  <strong style={{ color: '#f0c878' }}>+ {fmtVnd(res.totalAllowances)}</strong>
                </div>

                <div className="ut-bd-row">
                  <span>⏱️ Tổng làm thêm giờ ({res.totalOvertimeHours}h)</span>
                  <strong style={{ color: '#5cf280' }}>+ {fmtVnd(res.totalOvertimePay)}</strong>
                </div>
                {cfg.ot150Hours > 0 && (
                  <div className="ut-bd-row is-sub">
                    <span>• Tăng ca 150% ({cfg.ot150Hours}h)</span>
                    <span>{fmtVnd(res.ot150Pay)}</span>
                  </div>
                )}
                {cfg.ot200Hours > 0 && (
                  <div className="ut-bd-row is-sub">
                    <span>• Tăng ca 200% ({cfg.ot200Hours}h)</span>
                    <span>{fmtVnd(res.ot200Pay)}</span>
                  </div>
                )}
                {cfg.ot390Hours > 0 && (
                  <div className="ut-bd-row is-sub">
                    <span>• Tăng ca 390% ({cfg.ot390Hours}h)</span>
                    <span>{fmtVnd(res.ot390Pay)}</span>
                  </div>
                )}

                <div className="ut-bd-row">
                  <span>🌙 Trợ cấp ca đêm</span>
                  <strong style={{ color: '#4dd0e1' }}>+ {fmtVnd(res.nightAllowancePay)}</strong>
                </div>

                <div className="ut-bd-row is-sep">
                  <span>
                    <strong>Tổng thu nhập (Gross)</strong>
                  </span>
                  <strong>{fmtVnd(res.grossTotal)}</strong>
                </div>

                <div className="ut-bd-row">
                  <span>🔻 Tổng khấu trừ (BHXH + Thuế + Khác)</span>
                  <strong className="is-neg">− {fmtVnd(res.totalDeductions)}</strong>
                </div>

                <div className="ut-bd-row is-sep" style={{ fontSize: 15 }}>
                  <strong style={{ color: '#4bf070' }}>💰 LƯƠNG THỰC NHẬN</strong>
                  <strong style={{ color: '#4bf070' }}>{fmtVnd(res.netTakeHome)}</strong>
                </div>
              </div>

              {/* Save Month Snapshot & Copy */}
              <div className="sal-save-box">
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">Kỳ lương (Tháng/Năm)</label>
                    <input
                      type="text"
                      className="zen-input"
                      value={saveMonth}
                      onChange={(e) => setSaveMonth(e.target.value)}
                      placeholder="VD: 12/2026"
                    />
                  </div>
                  <div>
                    <label className="zen-label">Ghi chú (tùy chọn)</label>
                    <input
                      type="text"
                      className="zen-input"
                      value={saveNote}
                      onChange={(e) => setSaveNote(e.target.value)}
                      placeholder="VD: Tháng tăng ca nhiều"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    style={{ flex: 1, justifyContent: 'center' }}
                    onClick={handleSavePayslip}
                  >
                    <BookmarkPlus size={15} /> Lưu phiếu lương
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={handleCopyPayslip}
                  >
                    {copied ? <Check size={14} color="#4bf070" /> : <Copy size={14} />}
                    {copied ? 'Đã copy' : 'Copy'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'HISTORY' && (
        <div className="ut-card">
          <h4 className="ut-section-title">
            📊 Lịch Sử Phiếu Lương Đã Lưu ({records.length} kỳ)
          </h4>
          {records.length === 0 ? (
            <p className="ut-muted-hint">
              Chưa có phiếu lương nào được lưu. Hãy điền các thành phần ở tab Bảng Tính Lương rồi bấm “Lưu phiếu lương” để theo dõi thu nhập từng tháng.
            </p>
          ) : (
            <div className="sal-history-list">
              {records.map((rec) => (
                <div key={rec.id} className="sal-history-row">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="sal-hist-head">
                      <span className="sal-hist-month">📅 Tháng {rec.monthLabel}</span>
                      <strong className="sal-hist-net">{fmtVnd(rec.netTakeHome)}</strong>
                      <span className="ut-muted-hint">
                        (Gross {fmtVnd(rec.grossTotal)} − Khấu trừ {fmtVnd(rec.totalDeductions)})
                      </span>
                    </div>
                    <div className="sal-hist-breakdown">
                      <span>CB: {fmtVnd(rec.baseSalaryActual)}</span>
                      <span>• Phụ cấp: {fmtVnd(rec.totalAllowances)}</span>
                      <span>• Tăng ca: {fmtVnd(rec.totalOvertime)} ({rec.otSummary})</span>
                      <span>• Ca đêm: {fmtVnd(rec.nightAllowance)}</span>
                    </div>
                    {rec.note && <div className="ut-muted-hint" style={{ marginTop: 3 }}>📝 {rec.note}</div>}
                  </div>
                  <button
                    type="button"
                    className="ut-icon-tiny"
                    title="Xóa phiếu lương này"
                    onClick={() => onChangeRecords(records.filter((x) => x.id !== rec.id))}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
