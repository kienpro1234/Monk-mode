import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, FileText, Mountain } from 'lucide-react';
import { ViolationRecord, ViolationRootCause } from '../types/models';
import {
  VIOLATION_ROOT_CAUSE_META,
  VIOLATION_TYPE_LABELS,
  VIOLATION_TYPE_SHORT_LABELS,
  getTodayDateStr,
  getViolationSubLogs,
} from '../services/mountainLaws';
import {
  HistoryFilterBar,
  HistoryLoadMoreBar,
  HistoryRangeState,
  createDefaultHistoryRange,
  filterItemsByHistoryRange,
} from './HistoryFilterBar';

interface ViolationLedgerListProps {
  violations: ViolationRecord[];
  maxHeight?: number | null;
  defaultExpandFirst?: boolean;
  emptyText?: string;
  onUpdateViolationPostMortem?: (
    violationId: string,
    rootCause: ViolationRootCause,
    postMortemNote?: string
  ) => void;
}

export const ViolationLedgerList: React.FC<ViolationLedgerListProps> = ({
  violations,
  maxHeight = 400,
  defaultExpandFirst = false,
  emptyText = '✅ Sổ án hoàn toàn thanh sạch! Hãy tiếp tục duy trì kỷ luật mỗi ngày.',
  onUpdateViolationPostMortem,
}) => {
  const todayStr = useMemo(() => getTodayDateStr(), []);
  const [filterState, setFilterState] = useState<HistoryRangeState>(() =>
    createDefaultHistoryRange(todayStr, violations.length > 8 ? '30D' : 'ALL')
  );
  const [causeFilter, setCauseFilter] = useState<'ALL' | ViolationRootCause>('ALL');
  const [shownLimit, setShownLimit] = useState<number>(15);

  const [expandedMap, setExpandedMap] = useState<Record<string, boolean>>(() => {
    if (defaultExpandFirst && violations.length > 0) {
      return { [violations[0].id]: true };
    }
    return {};
  });

  const filteredViolations = useMemo(() => {
    const byDate = filterItemsByHistoryRange(
      violations,
      todayStr,
      filterState,
      (v) => v.date,
      (v) => `${v.reason} ${v.goalTitle || ''} ${(v.details || []).join(' ')}`
    );
    if (causeFilter === 'ALL') return byDate;
    return byDate.filter((v) => v.rootCause === causeFilter);
  }, [violations, todayStr, filterState, causeFilter]);

  const displayedViolations = useMemo(
    () => filteredViolations.slice(0, shownLimit),
    [filteredViolations, shownLimit]
  );

  const toggleExpand = (id: string) => {
    setExpandedMap((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (violations.length === 0) {
    return (
      <div
        style={{
          padding: 20,
          textAlign: 'center',
          color: '#A8D8C6',
          background: 'rgba(62, 138, 114, 0.1)',
          borderRadius: 8,
          border: '1px dashed rgba(91, 174, 147, 0.35)',
          fontSize: 13.5,
        }}
      >
        {emptyText}
      </div>
    );
  }

  return (
    <div>
      {violations.length > 5 && (
        <HistoryFilterBar
          todayStr={todayStr}
          state={filterState}
          onChange={(next) => {
            setFilterState(next);
            setShownLimit(15);
          }}
          totalCount={violations.length}
          filteredCount={filteredViolations.length}
          presets={['7D', '30D', '90D', 'ALL', 'CUSTOM']}
          searchPlaceholder="Tìm lỗi theo ngày, tên núi, lý do..."
          compact
          extraControls={
            <select
              className="zen-input hfb-select"
              value={causeFilter}
              onChange={(e) => {
                setCauseFilter(e.target.value as 'ALL' | ViolationRootCause);
                setShownLimit(15);
              }}
            >
              <option value="ALL">Mọi nguyên nhân</option>
              {(Object.keys(VIOLATION_ROOT_CAUSE_META) as ViolationRootCause[]).map((c) => (
                <option key={c} value={c}>
                  {VIOLATION_ROOT_CAUSE_META[c].icon} {VIOLATION_ROOT_CAUSE_META[c].shortLabel}
                </option>
              ))}
            </select>
          }
        />
      )}

      <div
        className="violations-log-list"
        style={
          maxHeight && maxHeight > 0
            ? { maxHeight, overflowY: 'auto', paddingRight: 4 }
            : undefined
        }
      >
        {displayedViolations.map((v, idx) => {
        const subLogs = getViolationSubLogs(v);
        const isExpanded = Boolean(expandedMap[v.id]);
        const uniqueShortLawTags: string[] = [];
        for (const s of subLogs) {
          const short = VIOLATION_TYPE_SHORT_LABELS[s.type] || 'Luật Núi';
          if (!uniqueShortLawTags.includes(short)) uniqueShortLawTags.push(short);
        }

        // Collect any extra record-level details (like offline shutdown notice) not already inside subLogs
        const subDetailSet = new Set<string>();
        for (const s of subLogs) {
          for (const d of s.details || []) subDetailSet.add(d);
        }
        const extraTopDetails = (v.details || []).filter((d) => !subDetailSet.has(d));

        const causeMeta = v.rootCause ? VIOLATION_ROOT_CAUSE_META[v.rootCause] : null;

        return (
          <div
            key={v.id}
            className={`vio-consolidated-card ${isExpanded ? 'is-expanded' : ''}`}
          >
            <button
              type="button"
              className="vio-card-header-btn"
              onClick={() => toggleExpand(v.id)}
              aria-expanded={isExpanded}
              title="Bấm để xem hoặc ẩn nhật ký chi tiết toàn bộ lỗi đã mắc trong ngày vi phạm này"
            >
              <div className="vio-card-header-left">
                <div className="vio-card-badges-row">
                  <span className="violation-scar-tag">
                    VI PHẠM #{filteredViolations.length - idx}
                  </span>
                  <strong className="vio-card-date">Ngày {v.date}</strong>
                  <span className="vio-error-count-pill">
                    {subLogs.length} lỗi trong ngày
                  </span>
                  {uniqueShortLawTags.map((tag) => (
                    <span key={tag} className="vio-short-law-tag">
                      {tag}
                    </span>
                  ))}
                  {causeMeta && (
                    <span className="vio-tagged-cause-pill">
                      {causeMeta.icon} {causeMeta.shortLabel}
                    </span>
                  )}
                </div>

                <div className="vio-card-summary-line">{v.reason}</div>
              </div>

              <div className="vio-card-header-right">
                <span className="vio-streak-loss">
                  Streak: {v.previousStreak} → 0
                </span>
                <span className="vio-expand-pill">
                  <FileText size={12} />
                  <span>{isExpanded ? 'Ẩn log' : `Xem log (${subLogs.length})`}</span>
                  {isExpanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                </span>
              </div>
            </button>

            {isExpanded && (
              <div className="vio-log-drawer">
                <div className="vio-log-drawer-title">
                  📜 Nhật ký chi tiết {subLogs.length} lỗi đã mắc trong ngày {v.date} (gộp tính 1
                  lần vi phạm):
                </div>

                <div className="vio-sublogs-stack">
                  {subLogs.map((sub, si) => (
                    <div key={sub.id || `${v.id}-${si}`} className="vio-sublog-row">
                      <div className="vio-sublog-head">
                        <span className="vio-sublog-index">Lỗi #{si + 1}</span>
                        <span className="vio-sublog-law-badge">
                          {VIOLATION_TYPE_LABELS[sub.type] || 'Vi phạm Luật Núi'}
                        </span>
                        {sub.goalTitle && (
                          <span className="vio-sublog-goal-tag">
                            <Mountain size={11} /> {sub.goalTitle}
                          </span>
                        )}
                      </div>

                      <p className="vio-sublog-reason">{sub.reason}</p>

                      {sub.details && sub.details.length > 0 && (
                        <div className="violation-details-chips-grid" style={{ marginTop: 6 }}>
                          {sub.details.map((det, di) => (
                            <span key={di} className="violation-detail-chip">
                              {det}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {extraTopDetails.length > 0 && (
                  <div className="vio-extra-notes">
                    {extraTopDetails.map((note, ni) => (
                      <div key={ni} className="vio-extra-note-line">
                        {note}
                      </div>
                    ))}
                  </div>
                )}

                {onUpdateViolationPostMortem && (
                  <div className="post-mortem-picker-row" style={{ marginTop: 10 }}>
                    <span style={{ fontSize: 11.5, color: '#B8B4A9' }}>
                      Gắn nhãn nguyên nhân ngày này:
                    </span>
                    {(Object.keys(VIOLATION_ROOT_CAUSE_META) as ViolationRootCause[]).map(
                      (cause) => {
                        const meta = VIOLATION_ROOT_CAUSE_META[cause];
                        const active = v.rootCause === cause;
                        return (
                          <button
                            key={cause}
                            type="button"
                            className={`post-mortem-chip ${active ? 'active' : ''}`}
                            onClick={() =>
                              onUpdateViolationPostMortem(v.id, cause, v.postMortemNote)
                            }
                            title={meta.advice}
                          >
                            {meta.icon} {meta.shortLabel}
                          </button>
                        );
                      }
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
      </div>
      <HistoryLoadMoreBar
        shownCount={displayedViolations.length}
        totalCount={filteredViolations.length}
        step={15}
        onLoadMore={() => setShownLimit((n) => n + 15)}
        onShowAll={() => setShownLimit(filteredViolations.length)}
      />
    </div>
  );
};
