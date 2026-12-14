import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Plus, Sparkles, Trash2 } from 'lucide-react';
import { UtilityCountdownItem } from '../../types/models';
import {
  LunarDateInfo,
  convertLunarToSolar,
  convertSolarToLunar,
  getNextTetInfo,
} from '../../services/vietLunarCalendar';
import { SmartNumberInput } from './SmartNumberInput';
import { ZenModal } from '../ZenModal';

interface LunarDateToolProps {
  countdowns: UtilityCountdownItem[];
  onChangeCountdowns: (next: UtilityCountdownItem[]) => void;
}

const WEEKDAY_HEADERS = ['Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy', 'Chủ nhật'];
const WEEKDAY_VI_FULL = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(y: number, m: number, d: number): string {
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

function parseIsoDate(iso: string): { y: number; m: number; d: number } {
  const [y, m, d] = iso.split('-').map(Number);
  return { y: y || 2026, m: m || 1, d: d || 1 };
}

function formatViIso(iso: string): string {
  const { y, m, d } = parseIsoDate(iso);
  return `${pad2(d)}/${pad2(m)}/${y}`;
}

function shiftIsoDate(iso: string, deltaDays: number): string {
  const ms = Date.parse(`${iso}T12:00:00`) + deltaDays * 86400000;
  const d = new Date(ms);
  return toIsoDate(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

interface CalendarCellItem {
  day: number;
  month: number;
  year: number;
  iso: string;
  isCurrentMonth: boolean;
  isSunday: boolean;
  lunar: LunarDateInfo;
}

export const LunarDateTool: React.FC<LunarDateToolProps> = ({
  countdowns,
  onChangeCountdowns,
}) => {
  const today = useMemo(() => {
    const d = new Date();
    return { y: d.getFullYear(), m: d.getMonth() + 1, d: d.getDate() };
  }, []);
  const todayIso = toIsoDate(today.y, today.m, today.d);

  const [subTab, setSubTab] = useState<'CALENDAR' | 'DIFF' | 'COUNTDOWN'>('CALENDAR');
  const [viewYear, setViewYear] = useState(today.y);
  const [viewMonth, setViewMonth] = useState(today.m);
  const [selectedIso, setSelectedIso] = useState(todayIso);

  // Reverse Lunar -> Solar converter inputs
  const [lDay, setLDay] = useState(1);
  const [lMonth, setLMonth] = useState(1);
  const [lYear, setLYear] = useState(today.y + 1);
  const [lLeap, setLLeap] = useState(false);

  // Date Diff & Add/Subtract
  const [diffStart, setDiffStart] = useState(todayIso);
  const [diffEnd, setDiffEnd] = useState(toIsoDate(today.y + 1, 1, 1));
  const [addBase, setAddBase] = useState(todayIso);
  const [addDays, setAddDays] = useState(100);

  // New Countdown Form
  const [cdTitle, setCdTitle] = useState('');
  const [cdDate, setCdDate] = useState('');
  const [cdIcon, setCdIcon] = useState('🎯');
  const [cdNote, setCdNote] = useState('');

  // Quick Add Countdown directly from selected calendar date
  const [calQuickCdOpen, setCalQuickCdOpen] = useState(false);
  const [calQuickTitle, setCalQuickTitle] = useState('');
  const [calQuickIcon, setCalQuickIcon] = useState('🎯');
  const [calQuickNote, setCalQuickNote] = useState('');
  const [calQuickSavedMsg, setCalQuickSavedMsg] = useState<string | null>(null);

  const selectedParts = parseIsoDate(selectedIso);
  const selectedWeekday = useMemo(() => {
    const dt = new Date(selectedParts.y, selectedParts.m - 1, selectedParts.d);
    return WEEKDAY_VI_FULL[dt.getDay()];
  }, [selectedParts.y, selectedParts.m, selectedParts.d]);

  const selectedLunar = useMemo(
    () => convertSolarToLunar(selectedParts.d, selectedParts.m, selectedParts.y, 7),
    [selectedParts.d, selectedParts.m, selectedParts.y]
  );

  const reverseSolar = useMemo(() => {
    if (lDay < 1 || lDay > 30 || lMonth < 1 || lMonth > 12 || lYear < 1900 || lYear > 2100) {
      return null;
    }
    return convertLunarToSolar(lDay, lMonth, lYear, lLeap, 7);
  }, [lDay, lMonth, lYear, lLeap]);

  const nextTet = useMemo(() => getNextTetInfo(new Date()), []);

  // Build full Monday-first calendar grid (including leading/trailing days from prev/next months!)
  const monthCells = useMemo<CalendarCellItem[]>(() => {
    const firstDow = (new Date(viewYear, viewMonth - 1, 1).getDay() + 6) % 7; // 0 = Mon
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const prevMonthYear = viewMonth === 1 ? viewYear - 1 : viewYear;
    const prevMonth = viewMonth === 1 ? 12 : viewMonth - 1;
    const daysInPrevMonth = new Date(prevMonthYear, prevMonth, 0).getDate();
    const nextMonthYear = viewMonth === 12 ? viewYear + 1 : viewYear;
    const nextMonth = viewMonth === 12 ? 1 : viewMonth + 1;

    const cells: CalendarCellItem[] = [];

    // Leading days of previous month
    for (let i = firstDow - 1; i >= 0; i--) {
      const d = daysInPrevMonth - i;
      const dow = new Date(prevMonthYear, prevMonth - 1, d).getDay();
      cells.push({
        day: d,
        month: prevMonth,
        year: prevMonthYear,
        iso: toIsoDate(prevMonthYear, prevMonth, d),
        isCurrentMonth: false,
        isSunday: dow === 0,
        lunar: convertSolarToLunar(d, prevMonth, prevMonthYear, 7),
      });
    }

    // Current month days
    for (let d = 1; d <= daysInMonth; d++) {
      const dow = new Date(viewYear, viewMonth - 1, d).getDay();
      cells.push({
        day: d,
        month: viewMonth,
        year: viewYear,
        iso: toIsoDate(viewYear, viewMonth, d),
        isCurrentMonth: true,
        isSunday: dow === 0,
        lunar: convertSolarToLunar(d, viewMonth, viewYear, 7),
      });
    }

    // Trailing days of next month to complete the final week cleanly
    const remainder = cells.length % 7;
    if (remainder !== 0) {
      const fill = 7 - remainder;
      for (let d = 1; d <= fill; d++) {
        const dow = new Date(nextMonthYear, nextMonth - 1, d).getDay();
        cells.push({
          day: d,
          month: nextMonth,
          year: nextMonthYear,
          iso: toIsoDate(nextMonthYear, nextMonth, d),
          isCurrentMonth: false,
          isSunday: dow === 0,
          lunar: convertSolarToLunar(d, nextMonth, nextMonthYear, 7),
        });
      }
    }

    return cells;
  }, [viewYear, viewMonth]);

  // All holidays occurring inside the currently viewed month
  const monthHolidays = useMemo(() => {
    return monthCells
      .filter((c) => c.isCurrentMonth && c.lunar.holidays.length > 0)
      .flatMap((c) =>
        c.lunar.holidays.map((h) => ({
          iso: c.iso,
          solarLabel: `${pad2(c.day)}/${pad2(c.month)}`,
          lunarLabel: `${c.lunar.day}/${c.lunar.month} Âm`,
          ...h,
        }))
      );
  }, [monthCells]);

  // Date difference calculation
  const diffStats = useMemo(() => {
    const s = Date.parse(`${diffStart}T00:00:00`);
    const e = Date.parse(`${diffEnd}T00:00:00`);
    if (!Number.isFinite(s) || !Number.isFinite(e)) return null;
    const totalDays = Math.round((e - s) / 86400000);
    const absDays = Math.abs(totalDays);
    const weeks = Math.floor(absDays / 7);
    const remDays = absDays % 7;
    const approxMonths = (absDays / 30.4375).toFixed(1);
    const approxYears = (absDays / 365.25).toFixed(2);
    const minMs = Math.min(s, e);
    const maxMs = Math.max(s, e);
    let workDays = 0;
    if (absDays <= 5000) {
      for (let t = minMs; t < maxMs; t += 86400000) {
        const dow = new Date(t).getDay();
        if (dow !== 0 && dow !== 6) workDays++;
      }
    }
    return { totalDays, absDays, weeks, remDays, approxMonths, approxYears, workDays };
  }, [diffStart, diffEnd]);

  const addedResult = useMemo(() => {
    const baseMs = Date.parse(`${addBase}T12:00:00`);
    if (!Number.isFinite(baseMs)) return null;
    const target = new Date(baseMs + addDays * 86400000);
    const y = target.getFullYear();
    const m = target.getMonth() + 1;
    const d = target.getDate();
    const lunar = convertSolarToLunar(d, m, y, 7);
    return {
      iso: toIsoDate(y, m, d),
      weekday: target.toLocaleDateString('vi-VN', { weekday: 'long' }),
      lunar,
    };
  }, [addBase, addDays]);

  const jumpToIso = (iso: string) => {
    setSelectedIso(iso);
    const p = parseIsoDate(iso);
    setViewYear(p.y);
    setViewMonth(p.m);
  };

  const handleStepDay = (delta: number) => {
    jumpToIso(shiftIsoDate(selectedIso, delta));
  };

  const handlePrevMonth = () => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else setViewMonth((m) => m - 1);
  };

  const handleNextMonth = () => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else setViewMonth((m) => m + 1);
  };

  const handleAddCountdown = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cdTitle.trim() || !cdDate) return;
    const palette = ['#4bf070', '#f0c878', '#4dd0e1', '#ce93d8', '#ff8a80'];
    const created: UtilityCountdownItem = {
      id: `cd-${Date.now()}`,
      title: cdTitle.trim(),
      targetDate: cdDate,
      icon: cdIcon || '🎯',
      color: palette[countdowns.length % palette.length],
      note: cdNote.trim() || undefined,
    };
    onChangeCountdowns([...countdowns, created]);
    setCdTitle('');
    setCdNote('');
  };

  const handleQuickAddFromCalendar = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = calQuickTitle.trim();
    if (!cleanTitle || !selectedIso) return;
    const palette = ['#4bf070', '#f0c878', '#4dd0e1', '#ce93d8', '#ff8a80'];
    const created: UtilityCountdownItem = {
      id: `cd-${Date.now()}`,
      title: cleanTitle,
      targetDate: selectedIso,
      icon: calQuickIcon || '🎯',
      color: palette[countdowns.length % palette.length],
      note: calQuickNote.trim() || undefined,
    };
    onChangeCountdowns([...countdowns, created]);
    setCalQuickTitle('');
    setCalQuickNote('');
    setCalQuickCdOpen(false);
    setCalQuickSavedMsg(`Đã thêm "${cleanTitle}" (${formatViIso(selectedIso)}) vào Đếm ngược!`);
    window.setTimeout(() => setCalQuickSavedMsg(null), 4000);
  };

  const todayMidnight = Date.parse(`${todayIso}T00:00:00`);

  const countdownsByDate = useMemo(() => {
    const map = new Map<string, UtilityCountdownItem[]>();
    for (const cd of countdowns) {
      const list = map.get(cd.targetDate) || [];
      list.push(cd);
      map.set(cd.targetDate, list);
    }
    return map;
  }, [countdowns]);

  const selectedDateCountdowns = countdownsByDate.get(selectedIso) || [];
  const selectedDayDiffFromToday = Math.ceil(
    (Date.parse(`${selectedIso}T00:00:00`) - todayMidnight) / 86400000
  );

  const yearOptions = useMemo(() => {
    const yrs: number[] = [];
    for (let y = 1950; y <= 2060; y++) yrs.push(y);
    return yrs;
  }, []);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'CALENDAR' ? 'is-active' : ''}`}
          onClick={() => setSubTab('CALENDAR')}
        >
          <Calendar size={15} /> Lịch Vạn Niên (Âm – Dương VN)
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'COUNTDOWN' ? 'is-active' : ''}`}
          onClick={() => setSubTab('COUNTDOWN')}
        >
          <Sparkles size={15} /> Đếm Ngược Mốc Quan Trọng ({countdowns.length + 1})
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'DIFF' ? 'is-active' : ''}`}
          onClick={() => setSubTab('DIFF')}
        >
          <Clock size={15} /> Khoảng Cách &amp; Cộng/Trừ Ngày
        </button>
      </div>

      {subTab === 'CALENDAR' && (
        <div className="ut-col-stack">
          {/* 1. LỊCH VẠN NIÊN DETAILED DAILY CARD (MATCHES ALL FIELDS IN SCREENSHOT, DARK SUPER-APP THEME) */}
          <div className="ut-card ut-lvn-hero-card">
            <div className="ut-lvn-hero-bar">
              <div className="ut-lvn-hero-title">
                <span>🗓️ LỊCH VẠN NIÊN</span>
                <span className="ut-lvn-weekday-pill">{selectedWeekday}</span>
                <span className="ut-lvn-term-pill">🌿 Tiết {selectedLunar.solarTerm}</span>
              </div>

              <div className="ut-lvn-quick-jump">
                <label className="ut-muted-hint" style={{ whiteSpace: 'nowrap' }}>
                  Xem nhanh theo ngày:
                </label>
                <input
                  type="date"
                  className="zen-input"
                  style={{ width: 158, padding: '5px 9px', fontSize: 12.5 }}
                  value={selectedIso}
                  onChange={(e) => {
                    if (e.target.value) jumpToIso(e.target.value);
                  }}
                />
                {selectedIso !== todayIso && (
                  <button
                    type="button"
                    className="ut-mini-chip is-active"
                    onClick={() => jumpToIso(todayIso)}
                  >
                    Hôm nay
                  </button>
                )}
              </div>
            </div>

            {/* Dual Big Solar & Lunar Date Centerpiece with < > Day Stepper */}
            <div className="ut-lvn-dual-stage">
              <button
                type="button"
                className="ut-lvn-step-btn"
                onClick={() => handleStepDay(-1)}
                title="Ngày hôm trước"
              >
                <ChevronLeft size={20} />
              </button>

              <div className="ut-lvn-dual-cols">
                <div className="ut-lvn-col-side">
                  <span className="ut-lvn-side-label">Dương Lịch</span>
                  <div className="ut-lvn-big-day is-solar">{pad2(selectedParts.d)}</div>
                  <div className="ut-lvn-sub-main">
                    Tháng {selectedParts.m} năm {selectedParts.y}
                  </div>
                </div>

                <div className="ut-lvn-divider" />

                <div className="ut-lvn-col-side">
                  <span className="ut-lvn-side-label">Âm Lịch {selectedLunar.zodiacEmoji}</span>
                  <div className="ut-lvn-big-day is-lunar">{pad2(selectedLunar.day)}</div>
                  <div className="ut-lvn-sub-main">
                    Tháng {selectedLunar.month}
                    {selectedLunar.isLeap ? ' (Nhuận)' : ''} năm {selectedLunar.yearCanChi}
                  </div>
                  <div className="ut-lvn-sub-canchi">
                    Ngày {selectedLunar.dayCanChi} — Tháng {selectedLunar.monthCanChi}
                  </div>
                </div>
              </div>

              <button
                type="button"
                className="ut-lvn-step-btn"
                onClick={() => handleStepDay(1)}
                title="Ngày kế tiếp"
              >
                <ChevronRight size={20} />
              </button>
            </div>

            {/* Detailed Feng Shui / Almanack Lines (Exact Match to Screenshot + Extra Helpful Info) */}
            <div className="ut-lvn-details-box">
              <div className="ut-lvn-detail-row">
                <strong>Mệnh ngày:</strong>
                <span>
                  {selectedLunar.napAm} ({selectedLunar.napAmElement}) —{' '}
                  <span
                    className={`ut-lvn-quality-badge is-${selectedLunar.dayQuality.toLowerCase()}`}
                  >
                    {selectedLunar.dayQuality === 'HOANG_DAO'
                      ? `🟢 Ngày hoàng đạo (${selectedLunar.dayStarName})`
                      : selectedLunar.dayQuality === 'HAC_DAO'
                      ? `⚫ Ngày hắc đạo (${selectedLunar.dayStarName})`
                      : `⚪ Ngày bình thường (${selectedLunar.dayStarName})`}
                  </span>
                </span>
              </div>

              <div className="ut-lvn-detail-row">
                <strong>Giờ hoàng đạo:</strong>
                <span className="ut-lvn-hours-list">
                  {selectedLunar.auspiciousHours.join(', ')}
                </span>
              </div>

              <div className="ut-lvn-detail-row">
                <strong>Tuổi xung:</strong>
                <span>
                  <strong style={{ color: '#ffab91' }}>
                    {selectedLunar.conflictingAges.join(', ')}
                  </strong>
                  <span className="ut-lvn-inline-sep">•</span>
                  <strong>Tam hợp:</strong> {selectedLunar.tamHop.join(', ')}
                  <span className="ut-lvn-inline-sep">•</span>
                  <strong>Lục hợp:</strong> {selectedLunar.lucHop}
                </span>
              </div>

              <div className="ut-lvn-detail-row">
                <strong>Hướng xuất hành:</strong>
                <span>
                  Hỷ Thần: <strong style={{ color: '#4bf070' }}>{selectedLunar.hyThanDir}</strong>
                  <span className="ut-lvn-inline-sep">•</span>
                  Tài Thần: <strong style={{ color: '#f0c878' }}>{selectedLunar.taiThanDir}</strong>
                </span>
              </div>

              {selectedLunar.holidays.length > 0 && (
                <div className="ut-lvn-day-holidays">
                  {selectedLunar.holidays.map((h, i) => (
                    <div
                      key={i}
                      className={`ut-lvn-holiday-pill is-${h.category.toLowerCase()}`}
                    >
                      <span>
                        {h.category === 'OFFICIAL_PAID'
                          ? '🇻🇳'
                          : h.category === 'TRADITIONAL_LUNAR'
                          ? '🏮'
                          : '📌'}{' '}
                        <strong>{h.name}</strong>
                      </span>
                      {h.note && <small>• {h.note}</small>}
                    </div>
                  ))}
                </div>
              )}

              {/* Direct Calendar -> Add to Important Countdown Action Strip */}
              <div className="ut-lvn-cd-bar">
                <div className="ut-lvn-cd-bar-left">
                  <span className="ut-lvn-cd-diff-pill">
                    {selectedDayDiffFromToday === 0
                      ? '📍 Ngày hôm nay'
                      : selectedDayDiffFromToday > 0
                      ? `⏳ Còn ${selectedDayDiffFromToday} ngày nữa`
                      : `🕰️ Đã qua ${Math.abs(selectedDayDiffFromToday)} ngày`}
                  </span>

                  {selectedDateCountdowns.map((cd) => (
                    <span
                      key={cd.id}
                      className="ut-lvn-cd-existing-chip"
                      style={{ borderColor: `${cd.color}66`, color: cd.color }}
                    >
                      {cd.icon} <strong>{cd.title}</strong>
                      <button
                        type="button"
                        onClick={() =>
                          onChangeCountdowns(countdowns.filter((x) => x.id !== cd.id))
                        }
                        title="Xóa mốc đếm ngược này"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>

                <div className="ut-lvn-cd-bar-right">
                  {selectedDateCountdowns.length > 0 && (
                    <button
                      type="button"
                      className="ut-mini-chip"
                      onClick={() => setSubTab('COUNTDOWN')}
                    >
                      Xem tab Đếm ngược →
                    </button>
                  )}
                  <button
                    type="button"
                    className="ut-mini-chip is-gold-cta"
                    onClick={() => {
                      if (!calQuickTitle && selectedLunar.holidays[0]) {
                        setCalQuickTitle(selectedLunar.holidays[0].name);
                      }
                      setCalQuickCdOpen(true);
                    }}
                  >
                    <Plus size={13} />
                    {`🎯 Thêm ${formatViIso(selectedIso)} vào Đếm ngược`}
                  </button>
                </div>
              </div>

              {calQuickSavedMsg && (
                <div className="ut-lvn-cd-toast">
                  <span>✅ {calQuickSavedMsg}</span>
                  <button
                    type="button"
                    className="ut-mini-chip is-active"
                    onClick={() => setSubTab('COUNTDOWN')}
                  >
                    Mở tab Đếm ngược →
                  </button>
                </div>
              )}

              <ZenModal
                isOpen={calQuickCdOpen}
                onClose={() => setCalQuickCdOpen(false)}
                size="sm"
                icon="🎯"
                kicker="ĐẾM NGƯỢC MỐC QUAN TRỌNG"
                title={`Thêm ngày ${formatViIso(selectedIso)} vào Đếm ngược`}
                subtitle={`Âm lịch ${selectedLunar.day}/${selectedLunar.month} năm ${selectedLunar.yearCanChi}`}
              >
                <form
                  style={{ display: 'flex', flexDirection: 'column', gap: 12 }}
                  onSubmit={handleQuickAddFromCalendar}
                >
                  <div className="ut-chip-bar">
                    {[
                      { ic: '🎓', label: 'Thi HSK' },
                      { ic: '🚀', label: 'Deadline dự án' },
                      { ic: '🎂', label: 'Sinh nhật' },
                      { ic: '✈️', label: 'Chuyến đi' },
                    ].map((p) => (
                      <button
                        key={p.label}
                        type="button"
                        className="ut-mini-chip"
                        onClick={() => {
                          setCalQuickIcon(p.ic);
                          setCalQuickTitle(p.label);
                        }}
                      >
                        {p.ic} {p.label}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '76px 1fr', gap: 8 }}>
                    <select
                      className="zen-input"
                      value={calQuickIcon}
                      onChange={(e) => setCalQuickIcon(e.target.value)}
                      aria-label="Chọn biểu tượng"
                    >
                      {['🎯', '🏮', '🎓', '🎂', '🚀', '✈️', '🏆', '💼', '💪', '❤️'].map((ic) => (
                        <option key={ic} value={ic}>
                          {ic}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      className="zen-input"
                      placeholder="Tên mốc quan trọng (VD: Thi HSK 4, Nhận lương, Sinh nhật...)"
                      value={calQuickTitle}
                      onChange={(e) => setCalQuickTitle(e.target.value)}
                      autoFocus
                      required
                    />
                  </div>

                  <input
                    type="text"
                    className="zen-input"
                    placeholder="Ghi chú ngắn (tùy chọn)"
                    value={calQuickNote}
                    onChange={(e) => setCalQuickNote(e.target.value)}
                  />

                  <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
                    <button
                      type="button"
                      className="zen-btn zen-btn-ghost"
                      onClick={() => setCalQuickCdOpen(false)}
                    >
                      Hủy
                    </button>
                    <button type="submit" className="zen-btn zen-btn-seal">
                      <Plus size={14} /> Lưu mốc đếm ngược
                    </button>
                  </div>
                </form>
              </ZenModal>
            </div>
          </div>

          {/* 2. FULL MONTH LỊCH VẠN NIÊN GRID (WITH HOÀNG/HẮC ĐẠO DOTS, CAN CHI & HOLIDAY LABELS) */}
          <div className="ut-card">
            <div className="ut-cal-head" style={{ flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <button type="button" className="zen-btn zen-btn-outline" onClick={handlePrevMonth}>
                  <ChevronLeft size={16} />
                </button>
                <strong style={{ fontSize: 18, color: '#fff', letterSpacing: '0.02em' }}>
                  THÁNG {pad2(viewMonth)} — {viewYear}
                </strong>
                <button type="button" className="zen-btn zen-btn-outline" onClick={handleNextMonth}>
                  <ChevronRight size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <select
                  className="zen-input"
                  style={{ width: 112, padding: '6px 9px', fontSize: 13 }}
                  value={viewMonth}
                  onChange={(e) => setViewMonth(Number(e.target.value))}
                >
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                    <option key={m} value={m}>
                      Tháng {m}
                    </option>
                  ))}
                </select>

                <select
                  className="zen-input"
                  style={{ width: 92, padding: '6px 9px', fontSize: 13 }}
                  value={viewYear}
                  onChange={(e) => setViewYear(Number(e.target.value))}
                >
                  {yearOptions.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => jumpToIso(todayIso)}
                >
                  Hôm nay
                </button>
              </div>
            </div>

            <div className="ut-cal-grid ut-lvn-month-grid">
              {WEEKDAY_HEADERS.map((w, idx) => (
                <div key={w} className={`ut-cal-dow ${idx === 6 ? 'is-sunday-hdr' : ''}`}>
                  {w}
                </div>
              ))}

              {monthCells.map((cell) => {
                const isToday = cell.iso === todayIso;
                const isSel = cell.iso === selectedIso;
                const isSpecialLunar = cell.lunar.day === 1 || cell.lunar.day === 15;
                const primaryHoliday = cell.lunar.holidays[0];
                const hasHoliday = Boolean(primaryHoliday);
                const cellCds = countdownsByDate.get(cell.iso) || [];
                const hasCountdown = cellCds.length > 0;

                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={`ut-lvn-cell ${!cell.isCurrentMonth ? 'is-other-month' : ''} ${
                      isToday ? 'is-today' : ''
                    } ${isSel ? 'is-selected' : ''} ${
                      cell.isSunday || cell.lunar.hasOfficialPaidHoliday ? 'is-red-day' : ''
                    } ${hasCountdown ? 'has-countdown' : ''}`}
                    onClick={() => jumpToIso(cell.iso)}
                    title={`${formatViIso(cell.iso)} • Âm lịch: ${cell.lunar.day}/${cell.lunar.month} (${
                      cell.lunar.dayCanChi
                    }) • ${cell.lunar.dayStarName}${
                      primaryHoliday ? ` • ${primaryHoliday.name}` : ''
                    }${hasCountdown ? ` • 🎯 Mốc đếm ngược: ${cellCds.map((x) => x.title).join(', ')}` : ''}`}
                  >
                    <div className="ut-lvn-cell-top">
                      <span className="ut-lvn-cell-solar">{pad2(cell.day)}</span>
                      {hasCountdown && (
                        <span
                          className="ut-lvn-cd-badge"
                          title={`Đếm ngược: ${cellCds.map((x) => x.title).join(', ')}`}
                        >
                          {cellCds[0].icon}
                        </span>
                      )}
                      {cell.lunar.dayQuality === 'HOANG_DAO' && (
                        <span className="ut-lvn-dot is-hd" title={cell.lunar.dayStarName} />
                      )}
                      {cell.lunar.dayQuality === 'HAC_DAO' && (
                        <span className="ut-lvn-dot is-hc" title={cell.lunar.dayStarName} />
                      )}
                    </div>

                    <div className={`ut-lvn-cell-lunar ${isSpecialLunar ? 'is-key' : ''}`}>
                      {cell.lunar.day === 1
                        ? `${cell.lunar.day}/${cell.lunar.month}${cell.lunar.isLeap ? 'N' : ''}`
                        : cell.lunar.day}
                    </div>

                    <div
                      className={`ut-lvn-cell-foot ${
                        hasCountdown
                          ? 'is-countdown'
                          : hasHoliday
                          ? primaryHoliday.category === 'OFFICIAL_PAID'
                            ? 'is-paid-holiday'
                            : 'is-holiday'
                          : ''
                      }`}
                    >
                      {hasCountdown
                        ? cellCds[0].title
                        : hasHoliday
                        ? primaryHoliday.shortName
                        : cell.lunar.dayCanChi}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Legend */}
            <div className="ut-lvn-legend">
              <span>
                <i className="ut-lvn-dot is-hd" /> Ngày hoàng đạo
              </span>
              <span>
                <i className="ut-lvn-dot is-hc" /> Ngày hắc đạo
              </span>
              <span>
                <i className="ut-lvn-dot is-paid" /> Nghỉ lễ hưởng nguyên lương (12 ngày/năm chuẩn 2026)
              </span>
            </div>
          </div>

          {/* 3. BOTTOM ROW: HOLIDAYS IN CURRENT MONTH + REVERSE LUNAR -> SOLAR CONVERTER */}
          <div className="ut-split-2">
            <div className="ut-card">
              <h4 className="ut-section-title">
                🎉 Ngày Lễ &amp; Sự Kiện Trong Tháng {viewMonth}/{viewYear} ({monthHolidays.length})
              </h4>
              {monthHolidays.length === 0 ? (
                <p className="ut-muted-hint">Không có ngày lễ lớn cố định trong tháng này.</p>
              ) : (
                <div className="ut-lvn-month-holidays">
                  {monthHolidays.map((ev, idx) => (
                    <button
                      key={`${ev.iso}-${idx}`}
                      type="button"
                      className={`ut-lvn-mh-row ${ev.iso === selectedIso ? 'is-active' : ''}`}
                      onClick={() => jumpToIso(ev.iso)}
                    >
                      <span
                        className={`ut-lvn-mh-date ${
                          ev.category === 'OFFICIAL_PAID' ? 'is-paid' : ''
                        }`}
                      >
                        {ev.solarLabel}
                      </span>
                      <div style={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
                        <strong style={{ color: '#f3f6f4', fontSize: 13.5, display: 'block' }}>
                          {ev.name}
                        </strong>
                        <span style={{ fontSize: 11.5, color: '#8f9d97' }}>
                          {ev.lunarLabel}
                          {ev.note ? ` • ${ev.note}` : ''}
                        </span>
                      </div>
                      {ev.category === 'OFFICIAL_PAID' && (
                        <span className="ut-lvn-paid-tag">Nghỉ lễ</span>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="ut-card">
              <h4 className="ut-section-title">🔄 Đổi ngược Âm lịch → Dương lịch</h4>
              <div className="ut-grid-3">
                <div>
                  <label className="zen-label">Ngày Âm</label>
                  <SmartNumberInput
                    value={lDay}
                    onChange={setLDay}
                    min={1}
                    max={30}
                    formatThousands={false}
                  />
                </div>
                <div>
                  <label className="zen-label">Tháng Âm</label>
                  <SmartNumberInput
                    value={lMonth}
                    onChange={setLMonth}
                    min={1}
                    max={12}
                    formatThousands={false}
                  />
                </div>
                <div>
                  <label className="zen-label">Năm Âm</label>
                  <SmartNumberInput
                    value={lYear}
                    onChange={setLYear}
                    min={1900}
                    max={2100}
                    formatThousands={false}
                  />
                </div>
              </div>
              <label className="ut-check-row" style={{ marginTop: 10 }}>
                <input
                  type="checkbox"
                  checked={lLeap}
                  onChange={(e) => setLLeap(e.target.checked)}
                />
                <span>Tháng nhuận (nếu năm đó có tháng nhuận này)</span>
              </label>

              <div className="ut-result-banner" style={{ marginTop: 12 }}>
                {reverseSolar ? (
                  <>
                    <div>
                      <span>Ngày Dương lịch tương ứng:</span>
                      <div style={{ marginTop: 4 }}>
                        <button
                          type="button"
                          className="ut-mini-chip"
                          onClick={() =>
                            jumpToIso(
                              toIsoDate(reverseSolar.year, reverseSolar.month, reverseSolar.day)
                            )
                          }
                        >
                          Xem chi tiết trên lịch →
                        </button>
                      </div>
                    </div>
                    <strong>
                      {pad2(reverseSolar.day)}/{pad2(reverseSolar.month)}/{reverseSolar.year}
                    </strong>
                  </>
                ) : (
                  <span style={{ color: '#ff8a80' }}>
                    Năm {lYear} không có tháng {lMonth} nhuận. Hãy bỏ chọn ô tháng nhuận.
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {subTab === 'COUNTDOWN' && (
        <div className="ut-col-stack">
          <div className="ut-cd-grid">
            <div className="ut-cd-card is-tet">
              <div className="ut-cd-head">
                <span className="ut-cd-icon">🧧</span>
                <div>
                  <strong>
                    Tết Nguyên Đán {nextTet.canChi} {nextTet.emoji}
                  </strong>
                  <span>Mùng 1 Tết • {formatViIso(nextTet.solarDateStr)}</span>
                </div>
              </div>
              <div className="ut-cd-big-num">
                <strong>{nextTet.daysLeft}</strong>
                <span>ngày nữa</span>
              </div>
            </div>

            {countdowns
              .slice()
              .sort((a, b) => a.targetDate.localeCompare(b.targetDate))
              .map((cd) => {
                const targetMs = Date.parse(`${cd.targetDate}T00:00:00`);
                const diff = Math.ceil((targetMs - todayMidnight) / 86400000);
                const isPast = diff < 0;
                return (
                  <div key={cd.id} className="ut-cd-card" style={{ borderColor: `${cd.color}55` }}>
                    <div className="ut-cd-head">
                      <span className="ut-cd-icon">{cd.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong>{cd.title}</strong>
                        <span>{formatViIso(cd.targetDate)}</span>
                      </div>
                      <button
                        type="button"
                        className="ut-icon-tiny"
                        onClick={() => onChangeCountdowns(countdowns.filter((x) => x.id !== cd.id))}
                        title="Xóa mốc đếm ngược"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="ut-cd-big-num" style={{ color: isPast ? '#ff8a80' : cd.color }}>
                      <strong>{diff === 0 ? 'HÔM NAY!' : Math.abs(diff)}</strong>
                      <span>
                        {diff === 0 ? '🔥 Chiến thôi!' : isPast ? 'ngày đã qua' : 'ngày nữa'}
                      </span>
                    </div>
                    {cd.note && <p className="ut-cd-note">{cd.note}</p>}
                  </div>
                );
              })}
          </div>

          <form className="ut-card" onSubmit={handleAddCountdown}>
            <h4 className="ut-section-title">
              ➕ Thêm Mốc Đếm Ngược Cá Nhân (HSK, Deadline, Sinh Nhật...)
            </h4>
            <div className="ut-grid-4">
              <div>
                <label className="zen-label">Icon</label>
                <select
                  className="zen-input"
                  value={cdIcon}
                  onChange={(e) => setCdIcon(e.target.value)}
                >
                  {['🎯', '🏮', '🎓', '🎂', '✈️', '🏆', '💼', '💪', '❤️'].map((ic) => (
                    <option key={ic} value={ic}>
                      {ic}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="zen-label">Tên sự kiện / Mốc mục tiêu</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="VD: Ngày thi HSK 5 • Sinh nhật mẹ..."
                  value={cdTitle}
                  onChange={(e) => setCdTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Ngày đích</label>
                <input
                  type="date"
                  className="zen-input"
                  value={cdDate}
                  onChange={(e) => setCdDate(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Ghi chú (tùy chọn)</label>
                <input
                  type="text"
                  className="zen-input"
                  placeholder="Mục tiêu điểm / việc cần chuẩn bị"
                  value={cdNote}
                  onChange={(e) => setCdNote(e.target.value)}
                />
              </div>
            </div>
            <div style={{ marginTop: 12, display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="zen-btn zen-btn-seal">
                <Plus size={15} /> Lưu mốc đếm ngược
              </button>
            </div>
          </form>
        </div>
      )}

      {subTab === 'DIFF' && (
        <div className="ut-split-2">
          <div className="ut-card">
            <h4 className="ut-section-title">📏 Tính Khoảng Cách Giữa 2 Ngày</h4>
            <div className="ut-grid-2">
              <div>
                <label className="zen-label">Từ ngày</label>
                <input
                  type="date"
                  className="zen-input"
                  value={diffStart}
                  onChange={(e) => setDiffStart(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Đến ngày</label>
                <input
                  type="date"
                  className="zen-input"
                  value={diffEnd}
                  onChange={(e) => setDiffEnd(e.target.value)}
                />
              </div>
            </div>
            {diffStats && (
              <div className="ut-kpi-grid" style={{ marginTop: 14 }}>
                <div className="ut-kpi-box">
                  <span>Tổng số ngày</span>
                  <strong>{diffStats.absDays.toLocaleString('vi-VN')} ngày</strong>
                </div>
                <div className="ut-kpi-box">
                  <span>Quy ra tuần</span>
                  <strong>
                    {diffStats.weeks} tuần {diffStats.remDays} ngày
                  </strong>
                </div>
                <div className="ut-kpi-box">
                  <span>Ngày làm việc (T2–T6)</span>
                  <strong>{diffStats.workDays.toLocaleString('vi-VN')} ngày</strong>
                </div>
                <div className="ut-kpi-box">
                  <span>Tháng / Năm xấp xỉ</span>
                  <strong>
                    {diffStats.approxMonths} tháng ({diffStats.approxYears} năm)
                  </strong>
                </div>
              </div>
            )}
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">➕➖ Cộng / Trừ Ngày Từ Mốc</h4>
            <div className="ut-grid-2">
              <div>
                <label className="zen-label">Ngày gốc</label>
                <input
                  type="date"
                  className="zen-input"
                  value={addBase}
                  onChange={(e) => setAddBase(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Số ngày cộng (+) hoặc trừ (-)</label>
                <SmartNumberInput
                  value={addDays}
                  onChange={setAddDays}
                  allowNegative
                  formatThousands
                />
              </div>
            </div>
            <div className="ut-quick-vals" style={{ marginTop: 10 }}>
              {[-90, -30, 30, 60, 90, 100, 180, 365].map((d) => (
                <button key={d} type="button" className="ut-mini-chip" onClick={() => setAddDays(d)}>
                  {d > 0 ? `+${d}d` : `${d}d`}
                </button>
              ))}
            </div>
            {addedResult && (
              <div className="ut-result-banner" style={{ marginTop: 14 }}>
                <div>
                  <span style={{ textTransform: 'capitalize' }}>{addedResult.weekday}</span>
                  <div style={{ fontSize: 12.5, color: '#9eb4ab', marginTop: 2 }}>
                    Âm lịch: {pad2(addedResult.lunar.day)}/{pad2(addedResult.lunar.month)}/
                    {addedResult.lunar.year} ({addedResult.lunar.yearCanChi})
                  </div>
                </div>
                <strong>{formatViIso(addedResult.iso)}</strong>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
