import React, { useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Clock, Plus, Sparkles, Trash2 } from 'lucide-react';
import { UtilityCountdownItem } from '../../types/models';
import {
  convertLunarToSolar,
  convertSolarToLunar,
  getNextTetInfo,
} from '../../services/vietLunarCalendar';

interface LunarDateToolProps {
  countdowns: UtilityCountdownItem[];
  onChangeCountdowns: (next: UtilityCountdownItem[]) => void;
}

const WEEKDAY_HEADERS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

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

  const selectedParts = parseIsoDate(selectedIso);
  const selectedLunar = useMemo(
    () => convertSolarToLunar(selectedParts.d, selectedParts.m, selectedParts.y, 7),
    [selectedParts.d, selectedParts.m, selectedParts.y]
  );

  const reverseSolar = useMemo(
    () => convertLunarToSolar(lDay, lMonth, lYear, lLeap, 7),
    [lDay, lMonth, lYear, lLeap]
  );

  const nextTet = useMemo(() => getNextTetInfo(new Date()), []);

  // Build month calendar grid (Monday-first)
  const monthCells = useMemo(() => {
    const firstDow = (new Date(viewYear, viewMonth - 1, 1).getDay() + 6) % 7; // 0 = Mon
    const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
    const cells: Array<{
      day: number;
      iso: string;
      lunar: ReturnType<typeof convertSolarToLunar>;
    } | null> = [];
    for (let i = 0; i < firstDow; i++) cells.push(null);
    for (let d = 1; d <= daysInMonth; d++) {
      cells.push({
        day: d,
        iso: toIsoDate(viewYear, viewMonth, d),
        lunar: convertSolarToLunar(d, viewMonth, viewYear, 7),
      });
    }
    return cells;
  }, [viewYear, viewMonth]);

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
    // Count weekdays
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
    return { iso: toIsoDate(y, m, d), weekday: target.toLocaleDateString('vi-VN', { weekday: 'long' }), lunar };
  }, [addBase, addDays]);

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

  const todayMidnight = Date.parse(`${todayIso}T00:00:00`);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'CALENDAR' ? 'is-active' : ''}`}
          onClick={() => setSubTab('CALENDAR')}
        >
          <Calendar size={15} /> Lịch Âm – Dương Việt Nam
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
        <div className="ut-split-2">
          {/* Left: Interactive Dual Calendar */}
          <div className="ut-card">
            <div className="ut-cal-head">
              <button type="button" className="zen-btn zen-btn-outline" onClick={handlePrevMonth}>
                <ChevronLeft size={16} />
              </button>
              <div style={{ textAlign: 'center' }}>
                <strong style={{ fontSize: 17, color: '#fff' }}>
                  Tháng {viewMonth} / {viewYear}
                </strong>
                <div style={{ fontSize: 12, color: '#8f9b95' }}>
                  Bấm bất kỳ ngày nào để xem chi tiết Âm lịch &amp; Can Chi
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => {
                    setViewYear(today.y);
                    setViewMonth(today.m);
                    setSelectedIso(todayIso);
                  }}
                >
                  Hôm nay
                </button>
                <button type="button" className="zen-btn zen-btn-outline" onClick={handleNextMonth}>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>

            <div className="ut-cal-grid">
              {WEEKDAY_HEADERS.map((w) => (
                <div key={w} className="ut-cal-dow">
                  {w}
                </div>
              ))}
              {monthCells.map((cell, idx) => {
                if (!cell) return <div key={`empty-${idx}`} className="ut-cal-cell is-empty" />;
                const isToday = cell.iso === todayIso;
                const isSel = cell.iso === selectedIso;
                const isSpecialLunar = cell.lunar.day === 1 || cell.lunar.day === 15;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    className={`ut-cal-cell ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''} ${
                      isSpecialLunar ? 'is-lunar-key' : ''
                    }`}
                    onClick={() => setSelectedIso(cell.iso)}
                  >
                    <span className="ut-cal-solar">{cell.day}</span>
                    <span className="ut-cal-lunar">
                      {cell.lunar.day === 1
                        ? `${cell.lunar.day}/${cell.lunar.month}${cell.lunar.isLeap ? 'N' : ''}`
                        : cell.lunar.day}
                    </span>
                    {cell.lunar.holiday && <span className="ut-cal-dot" title={cell.lunar.holiday} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Selected Day Details + 2-Way Converter */}
          <div className="ut-col-stack">
            <div className="ut-card ut-lunar-hero">
              <div className="ut-lunar-hero-top">
                <span className="ut-lunar-zodiac">{selectedLunar.zodiacEmoji}</span>
                <div>
                  <span className="ut-field-label">Dương lịch: {formatViIso(selectedIso)}</span>
                  <h3 style={{ margin: '4px 0', fontSize: 22, color: '#fff' }}>
                    Âm lịch: {pad2(selectedLunar.day)}/{pad2(selectedLunar.month)}
                    {selectedLunar.isLeap ? ' (Nhuận)' : ''} / {selectedLunar.year}
                  </h3>
                  <div className="ut-lunar-canchi-row">
                    <span>Năm {selectedLunar.yearCanChi}</span>
                    <span>• Tháng {selectedLunar.monthCanChi}</span>
                    <span>• Ngày {selectedLunar.dayCanChi}</span>
                  </div>
                </div>
              </div>
              {selectedLunar.holiday && (
                <div className="ut-lunar-holiday-banner">{selectedLunar.holiday}</div>
              )}

              <div className="ut-field-inline" style={{ marginTop: 12 }}>
                <label className="zen-label">Chọn nhanh ngày Dương lịch:</label>
                <input
                  type="date"
                  className="zen-input"
                  value={selectedIso}
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedIso(e.target.value);
                    const p = parseIsoDate(e.target.value);
                    setViewYear(p.y);
                    setViewMonth(p.m);
                  }}
                />
              </div>
            </div>

            <div className="ut-card">
              <h4 className="ut-section-title">🔄 Đổi ngược Âm lịch → Dương lịch</h4>
              <div className="ut-grid-3">
                <div>
                  <label className="zen-label">Ngày Âm</label>
                  <input
                    type="number"
                    min={1}
                    max={30}
                    className="zen-input"
                    value={lDay}
                    onChange={(e) => setLDay(Math.max(1, Math.min(30, Number(e.target.value) || 1)))}
                  />
                </div>
                <div>
                  <label className="zen-label">Tháng Âm</label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="zen-input"
                    value={lMonth}
                    onChange={(e) => setLMonth(Math.max(1, Math.min(12, Number(e.target.value) || 1)))}
                  />
                </div>
                <div>
                  <label className="zen-label">Năm Âm</label>
                  <input
                    type="number"
                    min={1900}
                    max={2100}
                    className="zen-input"
                    value={lYear}
                    onChange={(e) => setLYear(Number(e.target.value) || today.y)}
                  />
                </div>
              </div>
              <label className="ut-check-row" style={{ marginTop: 10 }}>
                <input type="checkbox" checked={lLeap} onChange={(e) => setLLeap(e.target.checked)} />
                <span>Tháng nhuận (nếu năm đó có tháng nhuận này)</span>
              </label>

              <div className="ut-result-banner" style={{ marginTop: 12 }}>
                {reverseSolar ? (
                  <>
                    <span>Ngày Dương lịch tương ứng:</span>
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
          {/* Built-in Tet Countdown + User Countdowns */}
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
                      <span>{diff === 0 ? '🔥 Chiến thôi!' : isPast ? 'ngày đã qua' : 'ngày nữa'}</span>
                    </div>
                    {cd.note && <p className="ut-cd-note">{cd.note}</p>}
                  </div>
                );
              })}
          </div>

          <form className="ut-card" onSubmit={handleAddCountdown}>
            <h4 className="ut-section-title">➕ Thêm Mốc Đếm Ngược Cá Nhân (HSK, Deadline, Sinh Nhật...)</h4>
            <div className="ut-grid-4">
              <div>
                <label className="zen-label">Icon</label>
                <select className="zen-input" value={cdIcon} onChange={(e) => setCdIcon(e.target.value)}>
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
                <input
                  type="number"
                  className="zen-input"
                  value={addDays}
                  onChange={(e) => setAddDays(Number(e.target.value) || 0)}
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
