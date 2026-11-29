import React, { useState } from 'react';
import {
  CategoryBreakdownItem,
  FinancialHealthReport,
  MultiMonthTrendPoint,
  formatCompactVnd,
  formatVnd,
} from '../services/financeEngine';

/* =============================================================================
   1. INTERACTIVE SVG EXPENSE DONUT CHART
   ============================================================================= */

interface ExpenseDonutChartProps {
  items: CategoryBreakdownItem[];
  totalAmount: number;
  privacyMode: boolean;
  centerLabel?: string;
}

export const ExpenseDonutChart: React.FC<ExpenseDonutChartProps> = React.memo(({
  items,
  totalAmount,
  privacyMode,
  centerLabel = 'Tổng chi',
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  if (totalAmount <= 0 || items.length === 0) {
    return (
      <div className="fin-chart-empty">
        <span style={{ fontSize: 28 }}>🍩</span>
        <p>Chưa có dữ liệu chi tiêu trong tháng này để vẽ biểu đồ cơ cấu.</p>
      </div>
    );
  }

  const radius = 64;
  const strokeWidth = 22;
  const cx = 86;
  const cy = 86;
  const circumference = 2 * Math.PI * radius;

  // Group tail slices beyond top 7 into "Khác" for crisp donut readability
  const topSlices = items.slice(0, 7);
  const restAmount = items.slice(7).reduce((s, it) => s + it.amount, 0);
  const slices =
    restAmount > 0
      ? [
          ...topSlices,
          {
            categoryId: '__rest__',
            name: 'Các mục khác',
            icon: '📦',
            color: '#607d8b',
            amount: restAmount,
            pct: Math.round((restAmount / totalAmount) * 1000) / 10,
            count: items.slice(7).reduce((s, it) => s + it.count, 0),
          },
        ]
      : topSlices;

  let cumulativeFraction = 0;
  const hoveredSlice = slices.find((s) => s.categoryId === hoveredId) || null;

  return (
    <div className="fin-donut-layout">
      <div className="fin-donut-svg-wrap">
        <svg viewBox="0 0 172 172" className="fin-donut-svg" aria-label="Biểu đồ cơ cấu chi tiêu">
          <circle
            cx={cx}
            cy={cy}
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth={strokeWidth}
          />
          {slices.map((sl) => {
            const frac = sl.amount / totalAmount;
            const dash = Math.max(2, frac * circumference - 1.5);
            const offset = -cumulativeFraction * circumference;
            cumulativeFraction += frac;
            const isActive = hoveredId === sl.categoryId;
            return (
              <circle
                key={sl.categoryId}
                cx={cx}
                cy={cy}
                r={radius}
                fill="none"
                stroke={sl.color}
                strokeWidth={isActive ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                transform={`rotate(-90 ${cx} ${cy})`}
                style={{
                  cursor: 'pointer',
                  transition: 'stroke-width 0.16s ease, opacity 0.16s ease',
                  opacity: hoveredId && !isActive ? 0.42 : 1,
                }}
                onMouseEnter={() => setHoveredId(sl.categoryId)}
                onMouseLeave={() => setHoveredId(null)}
              />
            );
          })}
        </svg>

        <div className="fin-donut-center">
          <span className="fin-donut-center-lbl">
            {hoveredSlice ? `${hoveredSlice.icon} ${hoveredSlice.name}` : centerLabel}
          </span>
          <strong className="fin-donut-center-val">
            {formatCompactVnd(hoveredSlice ? hoveredSlice.amount : totalAmount, privacyMode)}
          </strong>
          {hoveredSlice && <span className="fin-donut-center-pct">{hoveredSlice.pct}%</span>}
        </div>
      </div>

      <div className="fin-donut-legend">
        {slices.map((sl) => {
          const isActive = hoveredId === sl.categoryId;
          return (
            <div
              key={sl.categoryId}
              className={`fin-donut-legend-row ${isActive ? 'is-active' : ''}`}
              onMouseEnter={() => setHoveredId(sl.categoryId)}
              onMouseLeave={() => setHoveredId(null)}
            >
              <div className="fin-donut-legend-left">
                <span className="fin-legend-dot" style={{ background: sl.color }} />
                <span className="fin-legend-name">
                  {sl.icon} {sl.name}
                </span>
              </div>
              <div className="fin-donut-legend-right">
                <strong>{formatCompactVnd(sl.amount, privacyMode)}</strong>
                <span className="fin-legend-pct">{sl.pct}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

/* =============================================================================
   2. 6-MONTH INCOME VS EXPENSE GROUPED BAR + NET TREND CHART
   ============================================================================= */

interface CashflowTrendChartProps {
  points: MultiMonthTrendPoint[];
  privacyMode: boolean;
}

export const CashflowTrendChart: React.FC<CashflowTrendChartProps> = React.memo(({
  points,
  privacyMode,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(
    1,
    ...points.map((p) => Math.max(p.income, p.expense))
  );
  const hasAnyData = points.some((p) => p.income > 0 || p.expense > 0);

  if (!hasAnyData) {
    return (
      <div className="fin-chart-empty">
        <span style={{ fontSize: 28 }}>📊</span>
        <p>Ghi nhận giao dịch Thu / Chi để xem biểu đồ xu hướng 6 tháng gần nhất.</p>
      </div>
    );
  }

  const width = 480;
  const height = 190;
  const padTop = 18;
  const padBottom = 30;
  const padLeft = 10;
  const padRight = 10;
  const plotH = height - padTop - padBottom;
  const groupW = (width - padLeft - padRight) / Math.max(1, points.length);
  const barW = Math.min(20, groupW * 0.28);

  const activePoint = hoverIdx !== null ? points[hoverIdx] : points[points.length - 1];

  return (
    <div className="fin-trend-wrap">
      <div className="fin-trend-header-meta">
        <div style={{ display: 'flex', gap: 14, fontSize: 12 }}>
          <span style={{ color: '#7DBFA8' }}>● Thu nhập</span>
          <span style={{ color: '#ff8a80' }}>● Chi tiêu</span>
        </div>
        {activePoint && (
          <div className="fin-trend-hover-readout">
            <strong>{activePoint.shortLabel} ({activePoint.monthStr}):</strong>{' '}
            <span style={{ color: '#81c784' }}>
              +{formatCompactVnd(activePoint.income, privacyMode)}
            </span>{' '}
            /{' '}
            <span style={{ color: '#ff8a80' }}>
              -{formatCompactVnd(activePoint.expense, privacyMode)}
            </span>{' '}
            ({' '}
            <strong style={{ color: activePoint.net >= 0 ? '#a8d8c6' : '#ffab91' }}>
              Ròng {activePoint.net >= 0 ? '+' : ''}
              {formatCompactVnd(activePoint.net, privacyMode)}
            </strong>{' '}
            )
          </div>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="fin-trend-svg">
        {[0, 0.25, 0.5, 0.75, 1].map((r) => {
          const y = padTop + plotH * (1 - r);
          return (
            <line
              key={r}
              x1={padLeft}
              y1={y}
              x2={width - padRight}
              y2={y}
              stroke="rgba(255,255,255,0.06)"
              strokeDasharray={r > 0 ? '3 3' : undefined}
            />
          );
        })}

        {points.map((pt, idx) => {
          const cx = padLeft + groupW * idx + groupW / 2;
          const incH = Math.max(pt.income > 0 ? 3 : 0, (pt.income / maxVal) * plotH);
          const expH = Math.max(pt.expense > 0 ? 3 : 0, (pt.expense / maxVal) * plotH);
          const isHover = hoverIdx === idx;
          return (
            <g
              key={pt.monthStr}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {isHover && (
                <rect
                  x={cx - groupW * 0.42}
                  y={padTop - 4}
                  width={groupW * 0.84}
                  height={plotH + 8}
                  rx={6}
                  fill="rgba(255,255,255,0.04)"
                />
              )}
              <rect
                x={cx - barW - 2}
                y={padTop + plotH - incH}
                width={barW}
                height={incH}
                rx={4}
                fill={isHover ? '#7DBFA8' : '#5BAE93'}
              />
              <rect
                x={cx + 2}
                y={padTop + plotH - expH}
                width={barW}
                height={expH}
                rx={4}
                fill={isHover ? '#ff8a80' : '#d8645c'}
              />
              <text
                x={cx}
                y={height - 10}
                textAnchor="middle"
                fontSize="11"
                fontWeight={isHover ? '800' : '600'}
                fill={isHover ? '#f6f4ee' : '#9ea8a4'}
              >
                {pt.shortLabel}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
});

/* =============================================================================
   3. DAILY SPENDING BAR CHART (BURN RATE)
   ============================================================================= */

interface DailySpendBarChartProps {
  series: Array<{ day: number; date: string; amount: number }>;
  avgDailyExpense: number;
  privacyMode: boolean;
}

export const DailySpendBarChart: React.FC<DailySpendBarChartProps> = React.memo(({
  series,
  avgDailyExpense,
  privacyMode,
}) => {
  const [hoverDay, setHoverDay] = useState<number | null>(null);
  const maxVal = Math.max(1, avgDailyExpense * 1.2, ...series.map((s) => s.amount));
  const width = 620;
  const height = 156;
  const padTop = 14;
  const padBottom = 26;
  const plotH = height - padTop - padBottom;
  const colW = width / Math.max(1, series.length);
  const avgY = padTop + plotH * (1 - Math.min(1, avgDailyExpense / maxVal));

  const hoveredItem = hoverDay !== null ? series.find((s) => s.day === hoverDay) : null;

  return (
    <div>
      <div className="fin-trend-header-meta" style={{ marginBottom: 8 }}>
        <span style={{ fontSize: 12, color: '#b8c0bc' }}>
          Trung bình chi/ngày:{' '}
          <strong style={{ color: '#f0c878' }}>{formatVnd(avgDailyExpense, privacyMode)}</strong>
        </span>
        <span style={{ fontSize: 12, color: '#e6e2d8' }}>
          {hoveredItem ? (
            <>
              Ngày <strong>{hoveredItem.date}</strong>:{' '}
              <strong style={{ color: hoveredItem.amount > 0 ? '#ffab91' : '#a8d8c6' }}>
                {formatVnd(hoveredItem.amount, privacyMode)}
              </strong>
            </>
          ) : (
            'Di chuột lên từng cột ngày để xem chi tiết'
          )}
        </span>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="fin-trend-svg">
        {avgDailyExpense > 0 && (
          <line
            x1={0}
            y1={avgY}
            x2={width}
            y2={avgY}
            stroke="#f0c878"
            strokeWidth={1.2}
            strokeDasharray="4 4"
            opacity={0.75}
          />
        )}
        {series.map((pt, idx) => {
          const barH = pt.amount > 0 ? Math.max(3, (pt.amount / maxVal) * plotH) : 1.5;
          const x = idx * colW + colW * 0.16;
          const w = Math.max(4, colW * 0.68);
          const isHover = hoverDay === pt.day;
          const isHigh = pt.amount > avgDailyExpense * 1.5 && avgDailyExpense > 0;
          return (
            <g
              key={pt.day}
              style={{ cursor: 'pointer' }}
              onMouseEnter={() => setHoverDay(pt.day)}
              onMouseLeave={() => setHoverDay(null)}
            >
              <rect
                x={x}
                y={padTop + plotH - barH}
                width={w}
                height={barH}
                rx={2.5}
                fill={
                  pt.amount === 0
                    ? 'rgba(255,255,255,0.08)'
                    : isHover
                    ? '#f0c878'
                    : isHigh
                    ? '#ef5350'
                    : '#5BAE93'
                }
              />
              {(pt.day === 1 || pt.day % 5 === 0 || pt.day === series.length) && (
                <text
                  x={x + w / 2}
                  y={height - 8}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#9ea8a4"
                >
                  {pt.day}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
});

/* =============================================================================
   4. FINANCIAL HEALTH SCORE GAUGE (0-100)
   ============================================================================= */

export const HealthScoreGauge: React.FC<{ report: FinancialHealthReport }> = React.memo(({
  report,
}) => {
  const radius = 56;
  const circ = 2 * Math.PI * radius;
  const dash = (Math.max(0, Math.min(100, report.score)) / 100) * circ;
  const color =
    report.score >= 85
      ? '#5BAE93'
      : report.score >= 70
      ? '#81c784'
      : report.score >= 50
      ? '#f0c878'
      : '#ef5350';

  return (
    <div className="fin-health-gauge-wrap">
      <svg viewBox="0 0 144 144" className="fin-health-gauge-svg">
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="12"
        />
        <circle
          cx="72"
          cy="72"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 72 72)"
        />
      </svg>
      <div className="fin-health-gauge-center">
        <strong style={{ color }}>{report.score}</strong>
        <span>/100</span>
        <em style={{ color }}>{report.grade}</em>
      </div>
    </div>
  );
});
