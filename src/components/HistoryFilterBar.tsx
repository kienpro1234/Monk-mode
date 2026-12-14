import React from 'react';
import { Calendar, ChevronDown, RotateCcw, Search } from 'lucide-react';
import { shiftDateStr } from '../services/mountainLaws';

export type HistoryDatePreset = 'TODAY' | '3D' | '7D' | '30D' | '90D' | 'ALL' | 'CUSTOM';

export interface HistoryRangeState {
  preset: HistoryDatePreset;
  fromDate: string; // YYYY-MM-DD (used when preset === 'CUSTOM')
  toDate: string; // YYYY-MM-DD (used when preset === 'CUSTOM')
  search: string;
}

export function createDefaultHistoryRange(
  todayStr: string,
  defaultPreset: HistoryDatePreset = '7D'
): HistoryRangeState {
  return {
    preset: defaultPreset,
    fromDate: shiftDateStr(todayStr, -6),
    toDate: todayStr,
    search: '',
  };
}

export function getDateBoundsForPreset(
  todayStr: string,
  state: Pick<HistoryRangeState, 'preset' | 'fromDate' | 'toDate'>
): { minDate: string | null; maxDate: string | null } {
  switch (state.preset) {
    case 'TODAY':
      return { minDate: todayStr, maxDate: todayStr };
    case '3D':
      return { minDate: shiftDateStr(todayStr, -2), maxDate: todayStr };
    case '7D':
      return { minDate: shiftDateStr(todayStr, -6), maxDate: todayStr };
    case '30D':
      return { minDate: shiftDateStr(todayStr, -29), maxDate: todayStr };
    case '90D':
      return { minDate: shiftDateStr(todayStr, -89), maxDate: todayStr };
    case 'CUSTOM':
      return {
        minDate: state.fromDate || null,
        maxDate: state.toDate || null,
      };
    case 'ALL':
    default:
      return { minDate: null, maxDate: null };
  }
}

export function filterItemsByHistoryRange<T>(
  items: T[],
  todayStr: string,
  state: HistoryRangeState,
  getDate: (item: T) => string,
  getSearchText?: (item: T) => string
): T[] {
  const { minDate, maxDate } = getDateBoundsForPreset(todayStr, state);
  const q = state.search.trim().toLowerCase();

  return items.filter((item) => {
    const d = getDate(item) || '';
    if (minDate && d && d < minDate) return false;
    if (maxDate && d && d > maxDate) return false;
    if (q && getSearchText) {
      return getSearchText(item).toLowerCase().includes(q);
    }
    return true;
  });
}

export function formatFriendlyDateHeading(dateStr: string, todayStr: string): string {
  if (!dateStr) return 'Không rõ ngày';
  if (dateStr === todayStr) return `Hôm nay (${dateStr.split('-').reverse().join('/')})`;
  const yesterday = shiftDateStr(todayStr, -1);
  if (dateStr === yesterday) return `Hôm qua (${dateStr.split('-').reverse().join('/')})`;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y || 2026, (m || 1) - 1, d || 1, 12);
  const weekday = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'][dt.getDay()] || '';
  return `${weekday}, ${String(d || 1).padStart(2, '0')}/${String(m || 1).padStart(2, '0')}/${y}`;
}

export function groupItemsByDate<T>(
  items: T[],
  getDate: (item: T) => string
): Array<{ date: string; items: T[] }> {
  const map = new Map<string, T[]>();
  for (const it of items) {
    const d = getDate(it) || '0000-00-00';
    const arr = map.get(d);
    if (arr) arr.push(it);
    else map.set(d, [it]);
  }
  return Array.from(map.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([date, list]) => ({ date, items: list }));
}

const PRESET_META: Record<HistoryDatePreset, string> = {
  TODAY: 'Hôm nay',
  '3D': '3 ngày',
  '7D': '7 ngày',
  '30D': '30 ngày',
  '90D': '90 ngày',
  ALL: 'Tất cả',
  CUSTOM: 'Khoảng ngày',
};

interface HistoryFilterBarProps {
  todayStr: string;
  state: HistoryRangeState;
  onChange: (next: HistoryRangeState) => void;
  totalCount: number;
  filteredCount: number;
  presets?: HistoryDatePreset[];
  searchPlaceholder?: string;
  extraControls?: React.ReactNode;
  compact?: boolean;
}

export const HistoryFilterBar: React.FC<HistoryFilterBarProps> = ({
  todayStr,
  state,
  onChange,
  totalCount,
  filteredCount,
  presets = ['TODAY', '3D', '7D', '30D', 'ALL', 'CUSTOM'],
  searchPlaceholder = 'Tìm nhanh theo tên, ghi chú...',
  extraControls,
  compact = false,
}) => {
  const hasCustomFilter = state.search.trim().length > 0 || state.preset === 'CUSTOM';

  return (
    <div className={`hfb-root ${compact ? 'is-compact' : ''}`}>
      <div className="hfb-top-row">
        <div className="hfb-presets" role="group" aria-label="Lọc theo khoảng thời gian">
          {presets.map((p) => (
            <button
              key={p}
              type="button"
              className={`hfb-chip ${state.preset === p ? 'is-active' : ''}`}
              onClick={() => onChange({ ...state, preset: p })}
            >
              {p === 'CUSTOM' && <Calendar size={12} />}
              <span>{PRESET_META[p]}</span>
            </button>
          ))}
        </div>

        <div className="hfb-right-meta">
          <span className="hfb-count-pill">
            Hiển thị <strong>{filteredCount}</strong> / {totalCount} mục
          </span>
          {hasCustomFilter && (
            <button
              type="button"
              className="hfb-reset-btn"
              onClick={() => onChange(createDefaultHistoryRange(todayStr, '7D'))}
              title="Đặt lại bộ lọc về 7 ngày gần nhất"
            >
              <RotateCcw size={12} /> Đặt lại
            </button>
          )}
        </div>
      </div>

      <div className="hfb-controls-row">
        <div className="hfb-search-wrap">
          <Search size={13} className="hfb-search-icon" />
          <input
            type="text"
            className="zen-input hfb-search-input"
            placeholder={searchPlaceholder}
            value={state.search}
            onChange={(e) => onChange({ ...state, search: e.target.value })}
          />
        </div>

        {state.preset === 'CUSTOM' && (
          <div className="hfb-date-range-wrap">
            <input
              type="date"
              className="zen-input hfb-date-input"
              value={state.fromDate}
              max={state.toDate || todayStr}
              onChange={(e) => onChange({ ...state, fromDate: e.target.value })}
              aria-label="Từ ngày"
            />
            <span style={{ color: '#8ca398', fontSize: 12 }}>→</span>
            <input
              type="date"
              className="zen-input hfb-date-input"
              value={state.toDate}
              min={state.fromDate || undefined}
              max={todayStr}
              onChange={(e) => onChange({ ...state, toDate: e.target.value })}
              aria-label="Đến ngày"
            />
          </div>
        )}

        {extraControls}
      </div>
    </div>
  );
};

interface HistoryLoadMoreBarProps {
  shownCount: number;
  totalCount: number;
  step?: number;
  onLoadMore: () => void;
  onShowAll?: () => void;
}

export const HistoryLoadMoreBar: React.FC<HistoryLoadMoreBarProps> = ({
  shownCount,
  totalCount,
  step = 20,
  onLoadMore,
  onShowAll,
}) => {
  const remaining = Math.max(0, totalCount - shownCount);
  if (remaining <= 0) return null;

  return (
    <div className="hfb-load-more-bar">
      <button type="button" className="zen-btn zen-btn-outline hfb-load-more-btn" onClick={onLoadMore}>
        <ChevronDown size={14} />
        <span>
          Xem thêm {Math.min(step, remaining)} mục (còn {remaining} mục nữa)
        </span>
      </button>
      {onShowAll && remaining <= 120 && (
        <button
          type="button"
          className="zen-btn zen-btn-ghost"
          style={{ fontSize: 12, padding: '6px 10px' }}
          onClick={onShowAll}
        >
          Hiện tất cả ({totalCount})
        </button>
      )}
    </div>
  );
};
