import React, { useMemo, useState } from 'react';
import { Briefcase, Check, Copy, Percent, Plus, TrendingUp, Users, X } from 'lucide-react';

type CalcTab = 'SALARY' | 'SPLIT' | 'COMPOUND' | 'DISCOUNT';

const REGION_MIN_WAGE: Record<'1' | '2' | '3' | '4', { label: string; capBhtn: number }> = {
  '1': { label: 'Vùng I (HN, TP.HCM, Hải Phòng... — 4,96tr)', capBhtn: 99_200_000 },
  '2': { label: 'Vùng II (Đà Nẵng, Cần Thơ, Bắc Ninh... — 4,41tr)', capBhtn: 88_200_000 },
  '3': { label: 'Vùng III (3,86tr)', capBhtn: 77_200_000 },
  '4': { label: 'Vùng IV (3,45tr)', capBhtn: 69_000_000 },
};

const BHXH_BASE_CAP = 46_800_000; // 20 x 2.34tr lương cơ sở

function fmtVnd(n: number): string {
  return `${Math.round(n).toLocaleString('vi-VN')} ₫`;
}

function computePitVietnam(taxableIncome: number): {
  totalTax: number;
  brackets: Array<{ label: string; rate: number; amount: number }>;
} {
  const tiers = [
    { limit: 5_000_000, rate: 0.05, label: 'Bậc 1 (≤ 5tr • 5%)' },
    { limit: 10_000_000, rate: 0.1, label: 'Bậc 2 (5–10tr • 10%)' },
    { limit: 18_000_000, rate: 0.15, label: 'Bậc 3 (10–18tr • 15%)' },
    { limit: 32_000_000, rate: 0.2, label: 'Bậc 4 (18–32tr • 20%)' },
    { limit: 52_000_000, rate: 0.25, label: 'Bậc 5 (32–52tr • 25%)' },
    { limit: 80_000_000, rate: 0.3, label: 'Bậc 6 (52–80tr • 30%)' },
    { limit: Infinity, rate: 0.35, label: 'Bậc 7 (> 80tr • 35%)' },
  ];
  let prev = 0;
  let totalTax = 0;
  const brackets: Array<{ label: string; rate: number; amount: number }> = [];
  for (const t of tiers) {
    const slice = Math.max(0, Math.min(taxableIncome, t.limit) - prev);
    const amount = slice * t.rate;
    totalTax += amount;
    if (slice > 0) brackets.push({ label: t.label, rate: t.rate, amount });
    prev = t.limit;
  }
  return { totalTax, brackets };
}

function calcGrossToNet(
  gross: number,
  dependents: number,
  region: '1' | '2' | '3' | '4',
  customInsBase: number | null,
  selfDeduct: number,
  depDeduct: number
) {
  const insSalary = customInsBase !== null && customInsBase > 0 ? customInsBase : gross;
  const bhxhBase = Math.min(insSalary, BHXH_BASE_CAP);
  const bhtnBase = Math.min(insSalary, REGION_MIN_WAGE[region].capBhtn);

  const bhxh = bhxhBase * 0.08;
  const bhyt = bhxhBase * 0.015;
  const bhtn = bhtnBase * 0.01;
  const totalIns = bhxh + bhyt + bhtn;

  const incomeBeforeTax = Math.max(0, gross - totalIns);
  const familyDeduction = selfDeduct + dependents * depDeduct;
  const taxableIncome = Math.max(0, incomeBeforeTax - familyDeduction);
  const { totalTax, brackets } = computePitVietnam(taxableIncome);
  const net = Math.max(0, incomeBeforeTax - totalTax);

  const employerCost = gross + bhxhBase * 0.175 + bhxhBase * 0.03 + bhtnBase * 0.01;
  return {
    gross,
    net,
    bhxh,
    bhyt,
    bhtn,
    totalIns,
    incomeBeforeTax,
    familyDeduction,
    taxableIncome,
    totalTax,
    brackets,
    employerCost,
  };
}

function solveNetToGross(
  targetNet: number,
  dependents: number,
  region: '1' | '2' | '3' | '4',
  customInsBase: number | null,
  selfDeduct: number,
  depDeduct: number
) {
  let lo = targetNet;
  let hi = Math.max(targetNet * 2.2, targetNet + 50_000_000);
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    const res = calcGrossToNet(mid, dependents, region, customInsBase, selfDeduct, depDeduct);
    if (res.net < targetNet) lo = mid;
    else hi = mid;
  }
  return calcGrossToNet(Math.round((lo + hi) / 2), dependents, region, customInsBase, selfDeduct, depDeduct);
}

interface SplitPerson {
  id: string;
  name: string;
  itemAmount: number;
}

export const SmartCalcTool: React.FC = () => {
  const [tab, setTab] = useState<CalcTab>('SALARY');

  // 1. Salary Gross <-> Net
  const [salDir, setSalDir] = useState<'GROSS_TO_NET' | 'NET_TO_GROSS'>('GROSS_TO_NET');
  const [salInput, setSalInput] = useState(20_000_000);
  const [dependents, setDependents] = useState(0);
  const [region, setRegion] = useState<'1' | '2' | '3' | '4'>('1');
  const [insMode, setInsMode] = useState<'FULL' | 'CUSTOM'>('FULL');
  const [customIns, setCustomIns] = useState(5_500_000);
  const [deductPreset, setDeductPreset] = useState<'LAW_2025' | 'LAW_2026'>('LAW_2026');

  const selfDeduct = deductPreset === 'LAW_2026' ? 15_500_000 : 11_000_000;
  const depDeduct = deductPreset === 'LAW_2026' ? 6_200_000 : 4_400_000;

  const salRes = useMemo(() => {
    const insBase = insMode === 'CUSTOM' ? customIns : null;
    return salDir === 'GROSS_TO_NET'
      ? calcGrossToNet(salInput, dependents, region, insBase, selfDeduct, depDeduct)
      : solveNetToGross(salInput, dependents, region, insBase, selfDeduct, depDeduct);
  }, [salDir, salInput, dependents, region, insMode, customIns, selfDeduct, depDeduct]);

  // 2. Split Bill
  const [splitMode, setSplitMode] = useState<'EQUAL' | 'ITEMIZED'>('EQUAL');
  const [billTotal, setBillTotal] = useState(1_250_000);
  const [billPeopleCount, setBillPeopleCount] = useState(4);
  const [billVatPct, setBillVatPct] = useState(8);
  const [billTipPct, setBillTipPct] = useState(0);
  const [billDiscount, setBillDiscount] = useState(0);
  const [splitPeople, setSplitPeople] = useState<SplitPerson[]>([
    { id: 'p1', name: 'Tôi', itemAmount: 180_000 },
    { id: 'p2', name: 'Bạn A', itemAmount: 220_000 },
    { id: 'p3', name: 'Bạn B', itemAmount: 150_000 },
  ]);
  const [copiedBill, setCopiedBill] = useState(false);

  const splitComputed = useMemo(() => {
    const subtotal =
      splitMode === 'EQUAL'
        ? billTotal
        : splitPeople.reduce((s, p) => s + (Number(p.itemAmount) || 0), 0);
    const afterDiscount = Math.max(0, subtotal - billDiscount);
    const vatAmt = afterDiscount * (billVatPct / 100);
    const tipAmt = afterDiscount * (billTipPct / 100);
    const grandTotal = afterDiscount + vatAmt + tipAmt;
    const perEqual = billPeopleCount > 0 ? grandTotal / billPeopleCount : 0;
    const perPerson = splitPeople.map((p) => {
      const share = subtotal > 0 ? (p.itemAmount || 0) / subtotal : 1 / Math.max(1, splitPeople.length);
      return { ...p, owed: grandTotal * share };
    });
    return { subtotal, vatAmt, tipAmt, grandTotal, perEqual, perPerson };
  }, [splitMode, billTotal, billPeopleCount, billVatPct, billTipPct, billDiscount, splitPeople]);

  const copySplitSummary = () => {
    const lines = [
      `🧾 CHIA TIỀN NHÓM — Tổng hóa đơn: ${fmtVnd(splitComputed.grandTotal)}`,
      splitMode === 'EQUAL'
        ? `👥 Chia đều ${billPeopleCount} người → Mỗi người: ${fmtVnd(splitComputed.perEqual)}`
        : splitComputed.perPerson.map((p) => `• ${p.name}: ${fmtVnd(p.owed)}`).join('\n'),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopiedBill(true);
    window.setTimeout(() => setCopiedBill(false), 1500);
  };

  // 3. Compound Interest
  const [compInitial, setCompInitial] = useState(50_000_000);
  const [compMonthly, setCompMonthly] = useState(5_000_000);
  const [compRate, setCompRate] = useState(8);
  const [compYears, setCompYears] = useState(10);

  const compSeries = useMemo(() => {
    const rows: Array<{ year: number; principal: number; interest: number; total: number }> = [];
    let balance = compInitial;
    let totalPrincipal = compInitial;
    const monthlyR = compRate / 100 / 12;
    for (let y = 1; y <= Math.max(1, Math.min(40, compYears)); y++) {
      for (let m = 0; m < 12; m++) {
        balance = balance * (1 + monthlyR) + compMonthly;
        totalPrincipal += compMonthly;
      }
      rows.push({
        year: y,
        principal: totalPrincipal,
        interest: Math.max(0, balance - totalPrincipal),
        total: balance,
      });
    }
    return rows;
  }, [compInitial, compMonthly, compRate, compYears]);

  const compFinal = compSeries[compSeries.length - 1] || { principal: 0, interest: 0, total: 0 };

  // 4. Discount & Installment
  const [origPrice, setOrigPrice] = useState(15_990_000);
  const [disc1, setDisc1] = useState(15);
  const [disc2, setDisc2] = useState(5);
  const [extraVat, setExtraVat] = useState(0);
  const [instMonths, setInstMonths] = useState(12);
  const [instFeePct, setInstFeePct] = useState(3.5);
  const [instAnnualRate, setInstAnnualRate] = useState(18);

  const discRes = useMemo(() => {
    const after1 = origPrice * (1 - disc1 / 100);
    const after2 = after1 * (1 - disc2 / 100);
    const finalPrice = after2 * (1 + extraVat / 100);
    const saved = origPrice - finalPrice;

    // 0% installment with conversion fee
    const zeroTotal = finalPrice * (1 + instFeePct / 100);
    const zeroMonthly = instMonths > 0 ? zeroTotal / instMonths : zeroTotal;

    // Reducing balance loan formula (PMT)
    const r = instAnnualRate / 100 / 12;
    const pmtMonthly =
      r > 0 && instMonths > 0
        ? (finalPrice * r * Math.pow(1 + r, instMonths)) / (Math.pow(1 + r, instMonths) - 1)
        : finalPrice / Math.max(1, instMonths);
    const pmtTotal = pmtMonthly * instMonths;

    return { finalPrice, saved, zeroTotal, zeroMonthly, pmtMonthly, pmtTotal };
  }, [origPrice, disc1, disc2, extraVat, instMonths, instFeePct, instAnnualRate]);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'SALARY' ? 'is-active' : ''}`}
          onClick={() => setTab('SALARY')}
        >
          <Briefcase size={15} /> Lương Gross ↔ Net VN
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'SPLIT' ? 'is-active' : ''}`}
          onClick={() => setTab('SPLIT')}
        >
          <Users size={15} /> Chia Tiền Nhóm (Split Bill)
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'COMPOUND' ? 'is-active' : ''}`}
          onClick={() => setTab('COMPOUND')}
        >
          <TrendingUp size={15} /> Lãi Kép Tiết Kiệm
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${tab === 'DISCOUNT' ? 'is-active' : ''}`}
          onClick={() => setTab('DISCOUNT')}
        >
          <Percent size={15} /> Giảm Giá &amp; Trả Góp
        </button>
      </div>

      {/* 1. GROSS <-> NET */}
      {tab === 'SALARY' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">💼 Thông Số Lương &amp; Bảo Hiểm Việt Nam</h4>
            <div className="ut-seg-toggle">
              <button
                type="button"
                className={salDir === 'GROSS_TO_NET' ? 'is-active' : ''}
                onClick={() => setSalDir('GROSS_TO_NET')}
              >
                Gross → Net
              </button>
              <button
                type="button"
                className={salDir === 'NET_TO_GROSS' ? 'is-active' : ''}
                onClick={() => setSalDir('NET_TO_GROSS')}
              >
                Net → Gross
              </button>
            </div>

            <div className="ut-col-stack" style={{ marginTop: 12 }}>
              <div>
                <label className="zen-label">
                  {salDir === 'GROSS_TO_NET' ? 'Mức lương GROSS (VNĐ)' : 'Mức lương NET thực nhận (VNĐ)'}
                </label>
                <input
                  type="number"
                  step={500000}
                  className="zen-input ut-big-num-input"
                  value={salInput}
                  onChange={(e) => setSalInput(Math.max(0, Number(e.target.value) || 0))}
                />
                <div className="ut-quick-vals" style={{ marginTop: 6 }}>
                  {[10, 15, 20, 30, 50].map((m) => (
                    <button
                      key={m}
                      type="button"
                      className="ut-mini-chip"
                      onClick={() => setSalInput(m * 1_000_000)}
                    >
                      {m}tr
                    </button>
                  ))}
                </div>
              </div>

              <div className="ut-grid-2">
                <div>
                  <label className="zen-label">Số người phụ thuộc</label>
                  <input
                    type="number"
                    min={0}
                    max={20}
                    className="zen-input"
                    value={dependents}
                    onChange={(e) => setDependents(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="zen-label">Vùng lương tối thiểu</label>
                  <select
                    className="zen-input"
                    value={region}
                    onChange={(e) => setRegion(e.target.value as '1' | '2' | '3' | '4')}
                  >
                    {(Object.keys(REGION_MIN_WAGE) as Array<'1' | '2' | '3' | '4'>).map((r) => (
                      <option key={r} value={r}>
                        {REGION_MIN_WAGE[r].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="zen-label">Mức giảm trừ gia cảnh áp dụng</label>
                <div className="ut-seg-toggle">
                  <button
                    type="button"
                    className={deductPreset === 'LAW_2026' ? 'is-active' : ''}
                    onClick={() => setDeductPreset('LAW_2026')}
                  >
                    Mới 2026 (15,5tr / 6,2tr)
                  </button>
                  <button
                    type="button"
                    className={deductPreset === 'LAW_2025' ? 'is-active' : ''}
                    onClick={() => setDeductPreset('LAW_2025')}
                  >
                    Cũ (11tr / 4,4tr)
                  </button>
                </div>
              </div>

              <div>
                <label className="zen-label">Mức đóng Bảo hiểm (BHXH / BHYT / BHTN)</label>
                <div className="ut-seg-toggle">
                  <button
                    type="button"
                    className={insMode === 'FULL' ? 'is-active' : ''}
                    onClick={() => setInsMode('FULL')}
                  >
                    Đóng Full lương
                  </button>
                  <button
                    type="button"
                    className={insMode === 'CUSTOM' ? 'is-active' : ''}
                    onClick={() => setInsMode('CUSTOM')}
                  >
                    Mức đóng khác
                  </button>
                </div>
                {insMode === 'CUSTOM' && (
                  <input
                    type="number"
                    step={500000}
                    className="zen-input"
                    style={{ marginTop: 8 }}
                    value={customIns}
                    onChange={(e) => setCustomIns(Math.max(0, Number(e.target.value) || 0))}
                  />
                )}
              </div>
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">📊 Bảng Phân Tích Chi Tiết Thu Nhập</h4>
            <div className="ut-kpi-grid">
              <div className="ut-kpi-box is-highlight">
                <span>Lương GROSS</span>
                <strong>{fmtVnd(salRes.gross)}</strong>
              </div>
              <div className="ut-kpi-box is-green">
                <span>Lương NET Thực Nhận</span>
                <strong>{fmtVnd(salRes.net)}</strong>
              </div>
            </div>

            <div className="ut-breakdown-list" style={{ marginTop: 14 }}>
              <div className="ut-bd-row">
                <span>BHXH (8%)</span>
                <strong className="is-neg">− {fmtVnd(salRes.bhxh)}</strong>
              </div>
              <div className="ut-bd-row">
                <span>BHYT (1,5%)</span>
                <strong className="is-neg">− {fmtVnd(salRes.bhyt)}</strong>
              </div>
              <div className="ut-bd-row">
                <span>BHTN (1%)</span>
                <strong className="is-neg">− {fmtVnd(salRes.bhtn)}</strong>
              </div>
              <div className="ut-bd-row is-sep">
                <span>Thu nhập trước thuế</span>
                <strong>{fmtVnd(salRes.incomeBeforeTax)}</strong>
              </div>
              <div className="ut-bd-row">
                <span>Giảm trừ gia cảnh ({1 + dependents} người)</span>
                <span>− {fmtVnd(salRes.familyDeduction)}</span>
              </div>
              <div className="ut-bd-row">
                <span>Thu nhập chịu thuế TNCN</span>
                <strong>{fmtVnd(salRes.taxableIncome)}</strong>
              </div>
              <div className="ut-bd-row">
                <span>Thuế TNCN phải nộp</span>
                <strong className="is-neg">− {fmtVnd(salRes.totalTax)}</strong>
              </div>
              {salRes.brackets.map((b) => (
                <div key={b.label} className="ut-bd-row is-sub">
                  <span>↳ {b.label}</span>
                  <span>{fmtVnd(b.amount)}</span>
                </div>
              ))}
              <div className="ut-bd-row is-sep">
                <span>Tổng chi phí Công ty trả cho bạn</span>
                <strong style={{ color: '#81d4fa' }}>{fmtVnd(salRes.employerCost)}</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 2. SPLIT BILL */}
      {tab === 'SPLIT' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">🍜 Thông Tin Hóa Đơn Nhóm</h4>
            <div className="ut-seg-toggle">
              <button
                type="button"
                className={splitMode === 'EQUAL' ? 'is-active' : ''}
                onClick={() => setSplitMode('EQUAL')}
              >
                Chia đều nhóm
              </button>
              <button
                type="button"
                className={splitMode === 'ITEMIZED' ? 'is-active' : ''}
                onClick={() => setSplitMode('ITEMIZED')}
              >
                Ai ăn gì tính nấy
              </button>
            </div>

            {splitMode === 'EQUAL' ? (
              <div className="ut-grid-2" style={{ marginTop: 12 }}>
                <div>
                  <label className="zen-label">Tổng tiền món (VNĐ)</label>
                  <input
                    type="number"
                    step={10000}
                    className="zen-input"
                    value={billTotal}
                    onChange={(e) => setBillTotal(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="zen-label">Số người chia</label>
                  <input
                    type="number"
                    min={1}
                    max={50}
                    className="zen-input"
                    value={billPeopleCount}
                    onChange={(e) => setBillPeopleCount(Math.max(1, Number(e.target.value) || 1))}
                  />
                </div>
              </div>
            ) : (
              <div className="ut-col-stack" style={{ marginTop: 12 }}>
                {splitPeople.map((p, idx) => (
                  <div key={p.id} className="ut-person-row">
                    <input
                      type="text"
                      className="zen-input"
                      value={p.name}
                      onChange={(e) =>
                        setSplitPeople((prev) =>
                          prev.map((x) => (x.id === p.id ? { ...x, name: e.target.value } : x))
                        )
                      }
                      placeholder={`Người ${idx + 1}`}
                    />
                    <input
                      type="number"
                      step={5000}
                      className="zen-input"
                      value={p.itemAmount}
                      onChange={(e) =>
                        setSplitPeople((prev) =>
                          prev.map((x) =>
                            x.id === p.id ? { ...x, itemAmount: Math.max(0, Number(e.target.value) || 0) } : x
                          )
                        )
                      }
                    />
                    {splitPeople.length > 1 && (
                      <button
                        type="button"
                        className="ut-icon-tiny"
                        onClick={() => setSplitPeople((prev) => prev.filter((x) => x.id !== p.id))}
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() =>
                    setSplitPeople((prev) => [
                      ...prev,
                      { id: `p-${Date.now()}`, name: `Bạn ${prev.length + 1}`, itemAmount: 100_000 },
                    ])
                  }
                >
                  <Plus size={14} /> Thêm người
                </button>
              </div>
            )}

            <div className="ut-grid-3" style={{ marginTop: 14 }}>
              <div>
                <label className="zen-label">Thuế VAT (%)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  className="zen-input"
                  value={billVatPct}
                  onChange={(e) => setBillVatPct(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <label className="zen-label">Phí PV / Tip (%)</label>
                <input
                  type="number"
                  min={0}
                  max={30}
                  className="zen-input"
                  value={billTipPct}
                  onChange={(e) => setBillTipPct(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <label className="zen-label">Giảm giá / Voucher (₫)</label>
                <input
                  type="number"
                  step={10000}
                  min={0}
                  className="zen-input"
                  value={billDiscount}
                  onChange={(e) => setBillDiscount(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            </div>
          </div>

          <div className="ut-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <h4 className="ut-section-title" style={{ margin: 0 }}>
                🧾 Kết Quả Chia Bill
              </h4>
              <button type="button" className="zen-btn zen-btn-seal" onClick={copySplitSummary}>
                {copiedBill ? <Check size={14} /> : <Copy size={14} />}{' '}
                {copiedBill ? 'Đã copy gửi Zalo!' : 'Copy gửi nhóm'}
              </button>
            </div>

            <div className="ut-kpi-grid">
              <div className="ut-kpi-box is-green">
                <span>Tổng thanh toán</span>
                <strong>{fmtVnd(splitComputed.grandTotal)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>VAT + Tip</span>
                <strong>{fmtVnd(splitComputed.vatAmt + splitComputed.tipAmt)}</strong>
              </div>
            </div>

            <div className="ut-breakdown-list" style={{ marginTop: 14 }}>
              {splitMode === 'EQUAL' ? (
                <div className="ut-result-banner">
                  <span>Mỗi người cần đóng ({billPeopleCount} người):</span>
                  <strong>{fmtVnd(splitComputed.perEqual)}</strong>
                </div>
              ) : (
                splitComputed.perPerson.map((p) => (
                  <div key={p.id} className="ut-bd-row">
                    <span>
                      👤 <strong>{p.name}</strong> (món {fmtVnd(p.itemAmount)})
                    </span>
                    <strong style={{ color: '#4bf070' }}>{fmtVnd(p.owed)}</strong>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. COMPOUND INTEREST */}
      {tab === 'COMPOUND' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">📈 Kế Hoạch Tích Lũy &amp; Lãi Kép</h4>
            <div className="ut-col-stack">
              <div>
                <label className="zen-label">Số tiền gốc ban đầu (VNĐ)</label>
                <input
                  type="number"
                  step={5000000}
                  className="zen-input"
                  value={compInitial}
                  onChange={(e) => setCompInitial(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <label className="zen-label">Góp thêm mỗi tháng (VNĐ)</label>
                <input
                  type="number"
                  step={500000}
                  className="zen-input"
                  value={compMonthly}
                  onChange={(e) => setCompMonthly(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="ut-grid-2">
                <div>
                  <label className="zen-label">Lãi suất kỳ vọng (%/năm)</label>
                  <input
                    type="number"
                    step={0.5}
                    className="zen-input"
                    value={compRate}
                    onChange={(e) => setCompRate(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="zen-label">Thời gian tích lũy (năm)</label>
                  <input
                    type="number"
                    min={1}
                    max={40}
                    className="zen-input"
                    value={compYears}
                    onChange={(e) => setCompYears(Math.max(1, Math.min(40, Number(e.target.value) || 1)))}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">💰 Tài Sản Sau {compYears} Năm</h4>
            <div className="ut-kpi-grid">
              <div className="ut-kpi-box is-green">
                <span>Tổng tài sản đạt được</span>
                <strong>{fmtVnd(compFinal.total)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>Tổng vốn bạn góp</span>
                <strong>{fmtVnd(compFinal.principal)}</strong>
              </div>
              <div className="ut-kpi-box is-highlight">
                <span>Tiền lãi kép sinh thêm</span>
                <strong>+{fmtVnd(compFinal.interest)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>Tỷ trọng tiền lãi</span>
                <strong>
                  {compFinal.total > 0 ? ((compFinal.interest / compFinal.total) * 100).toFixed(1) : '0'}%
                </strong>
              </div>
            </div>

            {/* Clean Stacked Bar Chart */}
            <div className="ut-comp-bars" style={{ marginTop: 16 }}>
              {compSeries.map((r) => {
                const maxVal = compFinal.total || 1;
                const pPct = (r.principal / maxVal) * 100;
                const iPct = (r.interest / maxVal) * 100;
                return (
                  <div
                    key={r.year}
                    className="ut-comp-bar-col"
                    title={`Năm ${r.year}: Tổng ${fmtVnd(r.total)} (Gốc ${fmtVnd(r.principal)} + Lãi ${fmtVnd(
                      r.interest
                    )})`}
                  >
                    <div className="ut-comp-bar-track">
                      <div className="ut-comp-bar-int" style={{ height: `${iPct}%` }} />
                      <div className="ut-comp-bar-prin" style={{ height: `${pPct}%` }} />
                    </div>
                    <span className="ut-comp-bar-yr">{r.year}</span>
                  </div>
                );
              })}
            </div>
            <div className="ut-comp-legend">
              <span>
                <i style={{ background: '#3e8a72' }} /> Vốn gốc đóng vào
              </span>
              <span>
                <i style={{ background: '#35e05c' }} /> Lãi kép tự đẻ ra
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 4. DISCOUNT & INSTALLMENT */}
      {tab === 'DISCOUNT' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">🏷️ Tính Giảm Giá Chồng &amp; VAT</h4>
            <div className="ut-col-stack">
              <div>
                <label className="zen-label">Giá niêm yết gốc (VNĐ)</label>
                <input
                  type="number"
                  step={100000}
                  className="zen-input"
                  value={origPrice}
                  onChange={(e) => setOrigPrice(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div className="ut-grid-3">
                <div>
                  <label className="zen-label">Giảm lần 1 (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    className="zen-input"
                    value={disc1}
                    onChange={(e) => setDisc1(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="zen-label">Voucher chồng (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={99}
                    className="zen-input"
                    value={disc2}
                    onChange={(e) => setDisc2(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
                <div>
                  <label className="zen-label">Cộng VAT (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    className="zen-input"
                    value={extraVat}
                    onChange={(e) => setExtraVat(Math.max(0, Number(e.target.value) || 0))}
                  />
                </div>
              </div>
              <div className="ut-kpi-grid" style={{ marginTop: 6 }}>
                <div className="ut-kpi-box is-green">
                  <span>Giá thực trả</span>
                  <strong>{fmtVnd(discRes.finalPrice)}</strong>
                </div>
                <div className="ut-kpi-box is-highlight">
                  <span>Tiết kiệm được</span>
                  <strong>{fmtVnd(discRes.saved)}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">💳 So Sánh Trả Góp ({instMonths} Tháng)</h4>
            <div className="ut-grid-3">
              <div>
                <label className="zen-label">Số tháng góp</label>
                <select
                  className="zen-input"
                  value={instMonths}
                  onChange={(e) => setInstMonths(Number(e.target.value))}
                >
                  {[3, 6, 9, 12, 18, 24, 36].map((m) => (
                    <option key={m} value={m}>
                      {m} tháng
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="zen-label">Phí chuyển đổi 0% (%)</label>
                <input
                  type="number"
                  step={0.5}
                  className="zen-input"
                  value={instFeePct}
                  onChange={(e) => setInstFeePct(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
              <div>
                <label className="zen-label">Lãi vay tín dụng (%/năm)</label>
                <input
                  type="number"
                  step={1}
                  className="zen-input"
                  value={instAnnualRate}
                  onChange={(e) => setInstAnnualRate(Math.max(0, Number(e.target.value) || 0))}
                />
              </div>
            </div>
            <div className="ut-breakdown-list" style={{ marginTop: 14 }}>
              <div className="ut-bd-row">
                <span>Trả góp 0% (phí {instFeePct}%) — Mỗi tháng</span>
                <strong style={{ color: '#4bf070' }}>{fmtVnd(discRes.zeroMonthly)}/tháng</strong>
              </div>
              <div className="ut-bd-row is-sub">
                <span>↳ Tổng phải trả (chênh {fmtVnd(discRes.zeroTotal - discRes.finalPrice)})</span>
                <span>{fmtVnd(discRes.zeroTotal)}</span>
              </div>
              <div className="ut-bd-row is-sep">
                <span>Trả góp có lãi ({instAnnualRate}%/năm) — Mỗi tháng</span>
                <strong style={{ color: '#f0c878' }}>{fmtVnd(discRes.pmtMonthly)}/tháng</strong>
              </div>
              <div className="ut-bd-row is-sub">
                <span>↳ Tổng phải trả (tiền lãi {fmtVnd(discRes.pmtTotal - discRes.finalPrice)})</span>
                <span>{fmtVnd(discRes.pmtTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
