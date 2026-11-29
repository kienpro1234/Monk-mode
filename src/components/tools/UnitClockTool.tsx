import React, { useEffect, useMemo, useState } from 'react';
import { Check, Clock, Copy, Globe, RotateCcw, Ruler } from 'lucide-react';
import { SmartNumberInput } from './SmartNumberInput';

type UnitCatId = 'LENGTH' | 'WEIGHT' | 'AREA' | 'TEMP' | 'SPEED' | 'DATA' | 'VOLUME';

interface UnitDef {
  id: string;
  label: string;
  symbol: string;
  toBase: (v: number) => number;
  fromBase: (b: number) => number;
}

const lin = (factor: number) => ({
  toBase: (v: number) => v * factor,
  fromBase: (b: number) => b / factor,
});

const UNIT_CATEGORIES: Record<UnitCatId, { label: string; icon: string; units: UnitDef[] }> = {
  LENGTH: {
    label: 'Độ dài',
    icon: '📏',
    units: [
      { id: 'mm', label: 'Milimet', symbol: 'mm', ...lin(0.001) },
      { id: 'cm', label: 'Centimet', symbol: 'cm', ...lin(0.01) },
      { id: 'm', label: 'Mét', symbol: 'm', ...lin(1) },
      { id: 'km', label: 'Kilômét', symbol: 'km', ...lin(1000) },
      { id: 'in', label: 'Inch', symbol: 'in', ...lin(0.0254) },
      { id: 'ft', label: 'Foot', symbol: 'ft', ...lin(0.3048) },
      { id: 'yd', label: 'Yard', symbol: 'yd', ...lin(0.9144) },
      { id: 'mi', label: 'Dặm (Mile)', symbol: 'mi', ...lin(1609.344) },
      { id: 'nmi', label: 'Hải lý', symbol: 'nmi', ...lin(1852) },
    ],
  },
  WEIGHT: {
    label: 'Cân nặng & Vàng',
    icon: '⚖️',
    units: [
      { id: 'mg', label: 'Miligram', symbol: 'mg', ...lin(0.001) },
      { id: 'g', label: 'Gram', symbol: 'g', ...lin(1) },
      { id: 'kg', label: 'Kilogam', symbol: 'kg', ...lin(1000) },
      { id: 'ton', label: 'Tấn', symbol: 'tấn', ...lin(1_000_000) },
      { id: 'chi', label: 'Chỉ vàng (VN)', symbol: 'chỉ', ...lin(3.75) },
      { id: 'luong', label: 'Lượng / Cây vàng (VN)', symbol: 'lượng', ...lin(37.5) },
      { id: 'oz', label: 'Ounce (oz)', symbol: 'oz', ...lin(28.349523125) },
      { id: 'ozt', label: 'Troy Ounce (Vàng QT)', symbol: 'oz t', ...lin(31.1034768) },
      { id: 'lb', label: 'Pound (lb)', symbol: 'lb', ...lin(453.59237) },
    ],
  },
  AREA: {
    label: 'Diện tích & Đất VN',
    icon: '📐',
    units: [
      { id: 'cm2', label: 'Centimet vuông', symbol: 'cm²', ...lin(0.0001) },
      { id: 'm2', label: 'Mét vuông', symbol: 'm²', ...lin(1) },
      { id: 'sao_bac', label: 'Sào Bắc Bộ (360m²)', symbol: 'sào B', ...lin(360) },
      { id: 'sao_trung', label: 'Sào Trung Bộ (500m²)', symbol: 'sào T', ...lin(500) },
      { id: 'mau_bac', label: 'Mẫu Bắc Bộ (3.600m²)', symbol: 'mẫu B', ...lin(3600) },
      { id: 'ha', label: 'Hecta', symbol: 'ha', ...lin(10000) },
      { id: 'km2', label: 'Kilômét vuông', symbol: 'km²', ...lin(1_000_000) },
      { id: 'ft2', label: 'Square Foot', symbol: 'ft²', ...lin(0.09290304) },
      { id: 'acre', label: 'Acre', symbol: 'acre', ...lin(4046.8564224) },
    ],
  },
  TEMP: {
    label: 'Nhiệt độ',
    icon: '🌡️',
    units: [
      { id: 'c', label: 'Độ C (Celsius)', symbol: '°C', toBase: (v) => v, fromBase: (b) => b },
      {
        id: 'f',
        label: 'Độ F (Fahrenheit)',
        symbol: '°F',
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (b) => (b * 9) / 5 + 32,
      },
      {
        id: 'k',
        label: 'Kelvin',
        symbol: 'K',
        toBase: (v) => v - 273.15,
        fromBase: (b) => b + 273.15,
      },
    ],
  },
  SPEED: {
    label: 'Tốc độ',
    icon: '🚀',
    units: [
      { id: 'ms', label: 'Mét / giây', symbol: 'm/s', ...lin(1) },
      { id: 'kmh', label: 'Km / giờ', symbol: 'km/h', ...lin(1 / 3.6) },
      { id: 'mph', label: 'Dặm / giờ (mph)', symbol: 'mph', ...lin(0.44704) },
      { id: 'kn', label: 'Hải lý / giờ (Knot)', symbol: 'knot', ...lin(0.5144444) },
      { id: 'mach', label: 'Mach (tốc độ âm thanh)', symbol: 'Mach', ...lin(343) },
    ],
  },
  DATA: {
    label: 'Dung lượng & Mạng',
    icon: '💾',
    units: [
      { id: 'bit', label: 'Bit', symbol: 'b', ...lin(0.125) },
      { id: 'byte', label: 'Byte', symbol: 'B', ...lin(1) },
      { id: 'kb', label: 'Kilobyte (1024 B)', symbol: 'KB', ...lin(1024) },
      { id: 'mb', label: 'Megabyte', symbol: 'MB', ...lin(1024 ** 2) },
      { id: 'gb', label: 'Gigabyte', symbol: 'GB', ...lin(1024 ** 3) },
      { id: 'tb', label: 'Terabyte', symbol: 'TB', ...lin(1024 ** 4) },
      { id: 'mbps', label: 'Mbps (tốc độ tải/giây → Byte)', symbol: 'Mbps', ...lin(125_000) },
      { id: 'mbs', label: 'MB/s (tốc độ tải thực)', symbol: 'MB/s', ...lin(1_000_000) },
    ],
  },
  VOLUME: {
    label: 'Thể tích',
    icon: '🧪',
    units: [
      { id: 'ml', label: 'Mililít', symbol: 'ml', ...lin(0.001) },
      { id: 'l', label: 'Lít', symbol: 'L', ...lin(1) },
      { id: 'm3', label: 'Mét khối', symbol: 'm³', ...lin(1000) },
      { id: 'tsp', label: 'Thìa cà phê (tsp)', symbol: 'tsp', ...lin(0.00492892) },
      { id: 'tbsp', label: 'Thìa canh (tbsp)', symbol: 'tbsp', ...lin(0.0147868) },
      { id: 'cup', label: 'Cốc chuẩn (US Cup)', symbol: 'cup', ...lin(0.236588) },
      { id: 'floz', label: 'Fluid Ounce (US)', symbol: 'fl oz', ...lin(0.0295735) },
      { id: 'gal', label: 'Gallon (US)', symbol: 'gal', ...lin(3.785411784) },
    ],
  },
};

interface WorldCity {
  id: string;
  city: string;
  country: string;
  tz: string;
  badge: string;
}

const WORLD_CITIES: WorldCity[] = [
  { id: 'vn', city: 'Hà Nội / TP.HCM', country: 'Việt Nam', tz: 'Asia/Ho_Chi_Minh', badge: 'VN' },
  { id: 'cn', city: 'Bắc Kinh / Thượng Hải', country: 'Trung Quốc', tz: 'Asia/Shanghai', badge: 'CN' },
  { id: 'jp', city: 'Tokyo', country: 'Nhật Bản', tz: 'Asia/Tokyo', badge: 'JP' },
  { id: 'kr', city: 'Seoul', country: 'Hàn Quốc', tz: 'Asia/Seoul', badge: 'KR' },
  { id: 'sg', city: 'Singapore', country: 'Singapore', tz: 'Asia/Singapore', badge: 'SG' },
  { id: 'au', city: 'Sydney', country: 'Úc', tz: 'Australia/Sydney', badge: 'AU' },
  { id: 'uk', city: 'London', country: 'Anh', tz: 'Europe/London', badge: 'UK' },
  { id: 'de', city: 'Berlin / Paris', country: 'Châu Âu (CET)', tz: 'Europe/Berlin', badge: 'EU' },
  { id: 'ny', city: 'New York', country: 'Mỹ (Đông)', tz: 'America/New_York', badge: 'US' },
  { id: 'la', city: 'Los Angeles', country: 'Mỹ (Tây)', tz: 'America/Los_Angeles', badge: 'US' },
];

function formatSmartNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  const abs = Math.abs(v);
  if (abs === 0) return '0';
  if (abs >= 1e9 || abs < 1e-6) return v.toExponential(4);
  if (abs >= 1000) {
    return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(v);
  }
  return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 6 }).format(v);
}

function getTzOffsetHours(date: Date, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    timeZoneName: 'shortOffset',
  }).formatToParts(date);
  const tzPart = parts.find((p) => p.type === 'timeZoneName')?.value || 'GMT';
  const m = tzPart.match(/GMT([+-])(\d+)(?::(\d+))?/);
  if (!m) return 0;
  const sign = m[1] === '-' ? -1 : 1;
  return sign * (Number(m[2]) + (Number(m[3] || 0) / 60));
}

export const UnitClockTool: React.FC = () => {
  const [subTab, setSubTab] = useState<'UNIT' | 'CLOCK'>('UNIT');
  const [catId, setCatId] = useState<UnitCatId>('LENGTH');
  const [activeUnitId, setActiveUnitId] = useState<string>('m');
  const [rawVal, setRawVal] = useState<string>('1');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // World Clock live tick + Vietnam time scrubber
  const [nowMs, setNowMs] = useState<number>(Date.now());
  const [scrubMinutes, setScrubMinutes] = useState<number | null>(null); // null = live

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const currentCat = UNIT_CATEGORIES[catId];
  const activeUnit = useMemo(
    () => currentCat.units.find((u) => u.id === activeUnitId) || currentCat.units[0],
    [currentCat, activeUnitId]
  );

  const numericVal = useMemo(() => {
    const parsed = Number(rawVal.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
  }, [rawVal]);

  const baseValue = useMemo(() => activeUnit.toBase(numericVal), [activeUnit, numericVal]);

  const handleSelectCat = (next: UnitCatId) => {
    setCatId(next);
    const defaultIds: Record<UnitCatId, string> = {
      LENGTH: 'm',
      WEIGHT: 'kg',
      AREA: 'm2',
      TEMP: 'c',
      SPEED: 'kmh',
      DATA: 'gb',
      VOLUME: 'l',
    };
    setActiveUnitId(defaultIds[next]);
    setRawVal(next === 'TEMP' ? '25' : '1');
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedId(id);
    window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1300);
  };

  // Compute reference Date for World Clock (either live or scrubbed VN time today)
  const displayDate = useMemo(() => {
    const live = new Date(nowMs);
    if (scrubMinutes === null) return live;
    // Build today in Asia/Ho_Chi_Minh at scrubMinutes
    const vnStr = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(live);
    const hh = String(Math.floor(scrubMinutes / 60)).padStart(2, '0');
    const mm = String(scrubMinutes % 60).padStart(2, '0');
    return new Date(`${vnStr}T${hh}:${mm}:00+07:00`);
  }, [nowMs, scrubMinutes]);

  const vnOffset = useMemo(() => getTzOffsetHours(displayDate, 'Asia/Ho_Chi_Minh'), [displayDate]);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'UNIT' ? 'is-active' : ''}`}
          onClick={() => setSubTab('UNIT')}
        >
          <Ruler size={15} /> Quy Đổi Đơn Vị (7 Nhóm)
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'CLOCK' ? 'is-active' : ''}`}
          onClick={() => setSubTab('CLOCK')}
        >
          <Globe size={15} /> Đồng Hồ Thế Giới &amp; So Sánh Múi Giờ
        </button>
      </div>

      {subTab === 'UNIT' ? (
        <div className="ut-card">
          <div className="ut-chip-bar">
            {(Object.keys(UNIT_CATEGORIES) as UnitCatId[]).map((cid) => (
              <button
                key={cid}
                type="button"
                className={`ut-cat-chip ${catId === cid ? 'is-active' : ''}`}
                onClick={() => handleSelectCat(cid)}
              >
                <span>{UNIT_CATEGORIES[cid].icon}</span>
                <span>{UNIT_CATEGORIES[cid].label}</span>
              </button>
            ))}
          </div>

          <div className="ut-unit-input-banner">
            <div>
              <span className="ut-field-label">Đang quy đổi từ: {activeUnit.label}</span>
              <div className="ut-unit-input-row">
                <SmartNumberInput
                  value={numericVal}
                  onChange={(n) => setRawVal(String(n))}
                  allowDecimal
                  allowNegative={catId === 'TEMP'}
                  formatThousands
                  className="zen-input ut-big-num-input"
                  placeholder="Nhập giá trị..."
                />
                <span className="ut-unit-badge-big">{activeUnit.symbol}</span>
              </div>
            </div>
            <div className="ut-quick-vals">
              {['1', '10', '100', '1000'].map((v) => (
                <button key={v} type="button" className="ut-mini-chip" onClick={() => setRawVal(v)}>
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div className="ut-unit-grid">
            {currentCat.units.map((u) => {
              const val = u.id === activeUnit.id ? numericVal : u.fromBase(baseValue);
              const fmt = formatSmartNum(val);
              const isSelected = u.id === activeUnit.id;
              return (
                <div
                  key={u.id}
                  className={`ut-unit-tile ${isSelected ? 'is-active' : ''}`}
                  onClick={() => {
                    setActiveUnitId(u.id);
                    setRawVal(String(Number(val.toPrecision(8))));
                  }}
                >
                  <div className="ut-unit-tile-top">
                    <span className="ut-unit-tile-name">{u.label}</span>
                    <button
                      type="button"
                      className="ut-icon-tiny"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleCopy(u.id, `${fmt} ${u.symbol}`);
                      }}
                      title="Copy kết quả"
                    >
                      {copiedId === u.id ? <Check size={13} color="#35e05c" /> : <Copy size={13} />}
                    </button>
                  </div>
                  <div className="ut-unit-tile-val">
                    <strong>{fmt}</strong>
                    <span>{u.symbol}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="ut-card">
          <div className="ut-clock-scrubber-box">
            <div className="ut-clock-scrubber-top">
              <div>
                <strong style={{ color: '#f6f4ee', display: 'flex', alignItems: 'center', gap: 7 }}>
                  <Clock size={15} color="#4bf070" />
                  {scrubMinutes === null
                    ? 'Đang xem Giờ Thực Tế (Live từng giây)'
                    : `Đang mô phỏng: ${String(Math.floor(scrubMinutes / 60)).padStart(2, '0')}:${String(
                        scrubMinutes % 60
                      ).padStart(2, '0')} (Giờ Việt Nam)`}
                </strong>
                <span className="ut-muted-hint">
                  Kéo thanh trượt để kiểm tra nhanh 1 khung giờ Việt Nam tương ứng mấy giờ ở Trung Quốc, Mỹ, Âu, Nhật...
                </span>
              </div>
              {scrubMinutes !== null && (
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setScrubMinutes(null)}
                >
                  <RotateCcw size={13} /> Về giờ hiện tại
                </button>
              )}
            </div>
            <input
              type="range"
              min={0}
              max={23 * 60 + 30}
              step={30}
              value={
                scrubMinutes !== null
                  ? scrubMinutes
                  : (() => {
                      const hm = new Intl.DateTimeFormat('en-GB', {
                        timeZone: 'Asia/Ho_Chi_Minh',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      }).format(displayDate);
                      const [h, m] = hm.split(':').map(Number);
                      return h * 60 + Math.floor(m / 30) * 30;
                    })()
              }
              onChange={(e) => setScrubMinutes(Number(e.target.value))}
              className="ut-range-slider"
            />
            <div className="ut-scrub-marks">
              <span>00:00</span>
              <span>06:00</span>
              <span>12:00</span>
              <span>18:00</span>
              <span>23:30</span>
            </div>
          </div>

          <div className="ut-clock-grid">
            {WORLD_CITIES.map((c) => {
              const timeStr = new Intl.DateTimeFormat('en-GB', {
                timeZone: c.tz,
                hour: '2-digit',
                minute: '2-digit',
                second: scrubMinutes === null ? '2-digit' : undefined,
                hour12: false,
              }).format(displayDate);
              const dateStr = new Intl.DateTimeFormat('vi-VN', {
                timeZone: c.tz,
                weekday: 'short',
                day: '2-digit',
                month: '2-digit',
              }).format(displayDate);
              const hourNum = Number(timeStr.slice(0, 2));
              const isDay = hourNum >= 6 && hourNum < 18;
              const diffHrs = getTzOffsetHours(displayDate, c.tz) - vnOffset;
              const diffLabel =
                diffHrs === 0
                  ? 'Cùng giờ VN'
                  : `${diffHrs > 0 ? '+' : ''}${Number(diffHrs.toFixed(1))}h so với VN`;

              return (
                <div
                  key={c.id}
                  className={`ut-clock-tile ${c.id === 'vn' ? 'is-home' : ''} ${
                    isDay ? 'is-day' : 'is-night'
                  }`}
                >
                  <div className="ut-clock-tile-head">
                    <span className="ut-clock-badge">{c.badge}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <strong>{c.city}</strong>
                      <span>{c.country}</span>
                    </div>
                    <span className="ut-day-icon" title={isDay ? 'Ban ngày' : 'Ban đêm'}>
                      {isDay ? '☀️' : '🌙'}
                    </span>
                  </div>
                  <div className="ut-clock-time">{timeStr}</div>
                  <div className="ut-clock-foot">
                    <span>{dateStr}</span>
                    <span className="ut-clock-diff">{diffLabel}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
