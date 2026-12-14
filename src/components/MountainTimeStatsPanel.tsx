import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  CheckCircle2,
  ChevronRight,
  Clock,
  Edit3,
  Flame,
  Mountain,
  ShieldAlert,
  ShieldCheck,
  Target,
  Zap,
} from 'lucide-react';
import { MonkDatabaseSchema, WorkShiftMode } from '../types/models';
import {
  DailyBudgetAuditRecord,
  MountainStatsRange,
  computeBonusOffWindowStats,
  computeDailyBudgetAccountabilityHistory,
  computeMountainTimeAnalytics,
} from '../services/mountainBudgetEngine';
import { LiveActiveSessionInput } from '../services/timeAuditEngine';
import { formatDurationHM } from './DurationHMInput';
import { ZenModal } from './ZenModal';

interface MountainTimeStatsPanelProps {
  db: MonkDatabaseSchema;
  todayStr: string;
  activeShiftMode?: WorkShiftMode;
  nightShiftStartTime?: string;
  liveActiveSession: LiveActiveSessionInput | null;
  onSelectGoal: (goalId: string) => void;
  onOpenReflectionJournal?: () => void;
}

type StatsInnerView = 'CHARTS_COACH' | 'DAILY_LOG' | 'MOUNTAIN_RANK';

const RANGE_OPTIONS: Array<{ id: MountainStatsRange; label: string }> = [
  { id: 'TODAY', label: 'Hôm nay' },
  { id: '7D', label: '7 ngày' },
  { id: '30D', label: '30 ngày' },
  { id: 'ALL', label: 'Toàn bộ' },
];

export const MountainTimeStatsPanel: React.FC<MountainTimeStatsPanelProps> = ({
  db,
  todayStr,
  activeShiftMode = 'DAY',
  nightShiftStartTime = '19:00',
  liveActiveSession,
  onSelectGoal,
  onOpenReflectionJournal,
}) => {
  const [innerView, setInnerView] = useState<StatsInnerView>('CHARTS_COACH');
  const [range, setRange] = useState<MountainStatsRange>('7D');
  const [auditWindowDays, setAuditWindowDays] = useState<7 | 14>(14);
  const [inspectedDay, setInspectedDay] = useState<DailyBudgetAuditRecord | null>(null);

  const report = useMemo(
    () => computeMountainTimeAnalytics(db, range, todayStr, liveActiveSession),
    [db, range, todayStr, liveActiveSession]
  );

  const nowSnapshot = Date.now();

  const accountability = useMemo(
    () =>
      computeDailyBudgetAccountabilityHistory({
        db,
        todayStr,
        nowMs: nowSnapshot,
        shiftMode: activeShiftMode,
        nightShiftStartTime,
        liveActiveSession,
        rangeDays: auditWindowDays,
      }),
    [db, todayStr, activeShiftMode, nightShiftStartTime, liveActiveSession, auditWindowDays]
  );

  // Thống kê tổng thời gian tranh thủ làm thêm ngoài quỹ chính thức (Hôm nay / 7N / 30N / Toàn bộ)
  const bonusStatsByPeriod = useMemo(() => {
    const common = {
      db,
      todayStr,
      nowMs: nowSnapshot,
      shiftMode: activeShiftMode,
      nightShiftStartTime,
      liveActiveSession,
    };
    return {
      today: computeBonusOffWindowStats({ ...common, range: 'TODAY' }),
      d7: computeBonusOffWindowStats({ ...common, range: '7D' }),
      d30: computeBonusOffWindowStats({ ...common, range: '30D' }),
      all: computeBonusOffWindowStats({ ...common, range: 'ALL' }),
    };
  }, [db, todayStr, activeShiftMode, nightShiftStartTime, liveActiveSession]);

  const maxAuditBarMins = useMemo(
    () =>
      Math.max(
        60,
        ...accountability.days.map((d) =>
          Math.max(
            d.windowTotalMins + d.bonusOffWindowMins,
            d.totalDoneMins + d.totalMissedMins + d.unallocatedWindowMins + d.bonusOffWindowMins
          )
        )
      ),
    [accountability.days]
  );

  const plannedHistoryDesc = useMemo(
    () => [...accountability.days].filter((d) => d.hasPlan || d.bonusOffWindowMins > 0).reverse(),
    [accountability.days]
  );

  const todayReflectionWritten = useMemo(
    () => (db.reflectionJournals || []).some((j) => j.date === todayStr),
    [db.reflectionJournals, todayStr]
  );

  return (
    <div className="mts-root page-fade-in">
      {/* Header */}
      <div className="mts-header">
        <div>
          <span className="dmb-kicker">
            ⛰️ KIỂM TOÁN QUỸ THỜI GIAN, TRANH THỦ NGOÀI QUỸ, LÃNG PHÍ &amp; TỰ VẤN
          </span>
          <h3 className="dmb-title" style={{ marginTop: 3 }}>
            Thống Kê Leo Núi &amp; Kỷ Luật Tận Dụng Quỹ
          </h3>
        </div>

        <div className="ut-chip-bar">
          {([7, 14] as const).map((d) => (
            <button
              key={d}
              type="button"
              className={`ut-cat-chip ${auditWindowDays === d ? 'is-active' : ''}`}
              onClick={() => setAuditWindowDays(d)}
            >
              {d} ngày gần nhất
            </button>
          ))}
        </div>
      </div>

      {/* 6 Summary KPI Cards (Clean Responsive Grid) */}
      <div className="mts-kpi-grid is-six">
        <div className="mts-kpi-card">
          <div className="mts-kpi-label">
            <Clock size={14} /> Tổng giờ đã cày ({RANGE_OPTIONS.find((r) => r.id === range)?.label})
          </div>
          <strong style={{ color: '#4bf070' }}>{formatDurationHM(report.totalMins)}</strong>
          <span>
            {report.totalSessions} phiên • {report.totalActiveDays} ngày
          </span>
        </div>

        <div className="mts-kpi-card is-bonus-kpi">
          <div className="mts-kpi-label" style={{ color: '#ffd479' }}>
            <Zap size={14} /> Tranh thủ ngoài quỹ ({auditWindowDays}N)
          </div>
          <strong style={{ color: '#ffd479' }}>
            {accountability.totalBonusOffWindowMins > 0
              ? `+${formatDurationHM(accountability.totalBonusOffWindowMins)}`
              : '0p'}
          </strong>
          <span>
            Hôm nay +{formatDurationHM(bonusStatsByPeriod.today.totalBonusMins)} • Toàn bộ +
            {formatDurationHM(bonusStatsByPeriod.all.totalBonusMins)}
          </span>
        </div>

        <div className="mts-kpi-card">
          <div className="mts-kpi-label">
            <Award size={14} /> Đỉnh Núi đầu tư nhất
          </div>
          <strong style={{ color: '#f0c878', fontSize: 15.5 }}>
            {report.topMountain
              ? `${report.topMountain.icon} ${report.topMountain.title}`
              : 'Chưa có dữ liệu'}
          </strong>
          <span>
            {report.topMountain
              ? `${formatDurationHM(report.topMountain.totalMins)} (${report.topMountain.sharePct}%)`
              : 'Bấm Pomodoro để ghi nhận'}
          </span>
        </div>

        <div className="mts-kpi-card">
          <div className="mts-kpi-label">
            <Target size={14} /> Đạt Luật ≥50% ({auditWindowDays}N)
          </div>
          <strong
            style={{ color: accountability.failed50DaysCount > 0 ? '#ffab91' : '#4dd0e1' }}
          >
            {accountability.plannedDaysCount > 0
              ? `${accountability.pass50DaysCount}/${
                  accountability.pass50DaysCount + accountability.failed50DaysCount
                } ngày`
              : 'Chưa lập quỹ'}
          </strong>
          <span>
            Trọn 100%: {accountability.perfect100DaysCount} ngày • Hiệu suất{' '}
            {accountability.avgUtilizationPct}%
          </span>
        </div>

        <div className="mts-kpi-card">
          <div className="mts-kpi-label">
            <AlertTriangle size={14} /> Đặt ra bị bỏ dở ({auditWindowDays}N)
          </div>
          <strong style={{ color: accountability.totalMissedMins > 0 ? '#ff8a80' : '#4bf070' }}>
            {formatDurationHM(accountability.totalMissedMins)}
          </strong>
          <span>
            TB {formatDurationHM(accountability.avgMissedPerPlannedDay)}/ngày • Trôi quỹ{' '}
            {formatDurationHM(accountability.totalWastedInWindowMins)}
          </span>
        </div>

        <div className="mts-kpi-card">
          <div className="mts-kpi-label">
            <span>📝</span> Lịch sử Tự Vấn ({auditWindowDays}N)
          </div>
          <strong style={{ color: '#4dd0e1' }}>
            {accountability.reflectionDaysCount}/{accountability.days.length} ngày
          </strong>
          <span>
            {accountability.reflectionRatePct}% •{' '}
            {todayReflectionWritten ? 'Hôm nay ✓' : 'Hôm nay chưa viết'}
          </span>
        </div>
      </div>

      {/* CLEAN 3-SECTION SEGMENTED SWITCHER (NO ENDLESS WALL OF SCROLLING!) */}
      <div className="zen-segment-tabs" style={{ marginBottom: 4 }}>
        <button
          type="button"
          className={`zen-segment-tab ${innerView === 'CHARTS_COACH' ? 'is-active' : ''}`}
          onClick={() => setInnerView('CHARTS_COACH')}
        >
          <span>📊 Biểu Đồ Quỹ, Ngoài Quỹ &amp; Tự Vấn</span>
        </button>
        <button
          type="button"
          className={`zen-segment-tab ${innerView === 'DAILY_LOG' ? 'is-active' : ''}`}
          onClick={() => setInnerView('DAILY_LOG')}
        >
          <span>📋 Nhật Ký Chi Tiết Từng Ngày</span>
          <span className="zen-segment-badge">{plannedHistoryDesc.length}</span>
        </button>
        <button
          type="button"
          className={`zen-segment-tab ${innerView === 'MOUNTAIN_RANK' ? 'is-active' : ''}`}
          onClick={() => setInnerView('MOUNTAIN_RANK')}
        >
          <span>⛰️ Xếp Hạng Thời Gian Leo Núi</span>
          <span className="zen-segment-badge">{report.rankings.length}</span>
        </button>
      </div>

      {/* =====================================================================
          VIEW 1: CHARTS, BONUS OFF-WINDOW ANALYTICS, COACH & REFLECTION STRIP
          ===================================================================== */}
      {innerView === 'CHARTS_COACH' && (
        <div className="ut-col-stack page-fade-in">
          {/* Stacked Discipline, Bonus Off-Window & Waste Chart */}
          <div className="mts-card">
            <div className="mts-chart-top">
              <div>
                <h4 className="ut-section-title" style={{ margin: 0 }}>
                  <BarChart3
                    size={15}
                    style={{ verticalAlign: -2, color: '#4bf070', marginRight: 6 }}
                  />
                  Biểu Đồ Tận Dụng Quỹ, Tranh Thủ Ngoài Quỹ &amp; Bỏ Dở ({auditWindowDays} Ngày)
                </h4>
                <p className="ut-muted-hint" style={{ margin: '3px 0 0', fontSize: 12 }}>
                  Bấm vào bất kỳ cột ngày nào để mở cửa sổ soi chi tiết từng nhiệm vụ, giờ ngoài
                  quỹ &amp; Tự Vấn.
                </p>
              </div>
              <div className="mts-stack-legend">
                <span>
                  <i style={{ background: 'linear-gradient(180deg, #ffd479, #f59e0b)' }} /> ⚡ Ngoài
                  quỹ
                </span>
                <span>
                  <i style={{ background: '#4bf070' }} /> Thực làm
                </span>
                <span>
                  <i style={{ background: '#ef6c6c' }} /> Bỏ dở
                </span>
                <span>
                  <i style={{ background: 'rgba(255,255,255,0.16)' }} /> Quỹ trống
                </span>
                <span>📝 Đã Tự Vấn</span>
              </div>
            </div>

            <div className="mts-stacked-chart">
              {accountability.days.map((d) => {
                const bonusH =
                  d.bonusOffWindowMins > 0
                    ? Math.round((d.bonusOffWindowMins / maxAuditBarMins) * 100)
                    : 0;
                const doneH = d.hasOfficialMissions
                  ? Math.round((d.totalDoneMins / maxAuditBarMins) * 100)
                  : 0;
                const missedH = d.hasOfficialMissions
                  ? Math.round((d.totalMissedMins / maxAuditBarMins) * 100)
                  : 0;
                const unallocH = d.hasOfficialMissions
                  ? Math.round((d.unallocatedWindowMins / maxAuditBarMins) * 100)
                  : 0;
                const hasAnyBar = d.hasOfficialMissions || d.bonusOffWindowMins > 0;
                const statusEmoji = !d.hasOfficialMissions
                  ? d.bonusOffWindowMins > 0
                    ? '⚡'
                    : '·'
                  : d.totalMissedMins === 0
                  ? '🏆'
                  : d.passedAll50Rule
                  ? '🛡️'
                  : d.isWindowClosed
                  ? '❌'
                  : '⏳';

                return (
                  <button
                    key={d.date}
                    type="button"
                    className={`mts-stack-col ${d.isToday ? 'is-today' : ''}`}
                    onClick={() => setInspectedDay(d)}
                    title={`Ngày ${d.date}${
                      d.bonusOffWindowMins > 0
                        ? ` • ⚡ Ngoài quỹ: +${formatDurationHM(d.bonusOffWindowMins)}`
                        : ''
                    } — bấm xem chi tiết`}
                  >
                    <span
                      className="mts-stack-top-val"
                      style={
                        !d.hasOfficialMissions && d.bonusOffWindowMins > 0
                          ? { color: '#ffd479' }
                          : undefined
                      }
                    >
                      {d.hasOfficialMissions
                        ? d.totalMissedMins > 0
                          ? `-${formatDurationHM(d.totalMissedMins)}`
                          : `${d.completionPct}%`
                        : d.bonusOffWindowMins > 0
                        ? `+${formatDurationHM(d.bonusOffWindowMins)}`
                        : '—'}
                    </span>

                    <div className="mts-stack-track">
                      {hasAnyBar ? (
                        <div className="mts-stack-inner">
                          {bonusH > 0 && (
                            <div
                              className="mts-seg-bonus"
                              style={{ height: `${Math.max(5, bonusH)}%` }}
                              title={`⚡ Tranh thủ ngoài quỹ: +${formatDurationHM(
                                d.bonusOffWindowMins
                              )}`}
                            />
                          )}
                          {unallocH > 0 && (
                            <div
                              className="mts-seg-unalloc"
                              style={{ height: `${Math.max(2, unallocH)}%` }}
                            />
                          )}
                          {missedH > 0 && (
                            <div
                              className="mts-seg-missed"
                              style={{ height: `${Math.max(4, missedH)}%` }}
                            />
                          )}
                          {doneH > 0 && (
                            <div
                              className="mts-seg-done"
                              style={{ height: `${Math.max(4, doneH)}%` }}
                            />
                          )}
                        </div>
                      ) : (
                        <div className="mts-stack-empty-bar" />
                      )}
                    </div>

                    <span className="mts-stack-lbl">{d.shortLabel}</span>
                    <div className="mts-stack-badges">
                      <span>{statusEmoji}</span>
                      {d.hasOfficialMissions && d.bonusOffWindowMins > 0 && (
                        <span style={{ color: '#ffd479' }} title="Có giờ tranh thủ ngoài quỹ">
                          ⚡
                        </span>
                      )}
                      <span
                        className={`mts-refl-dot ${d.hasReflection ? 'is-written' : 'is-missing'}`}
                      >
                        {d.hasReflection ? '📝' : '○'}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Dedicated Compact Bonus Off-Window Summary Strip */}
            <div className="mts-bonus-summary-box">
              <div className="mts-bonus-summary-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
                  <span className="dmb-bonus-badge">
                    <Zap size={11} /> Thống kê thời gian tận dụng ngoài quỹ chính thức
                  </span>
                  <span className="ut-muted-hint" style={{ fontSize: 12 }}>
                    Tự động cộng dồn mọi phiên học/làm trước giờ mở quỹ &amp; sau giờ chốt quỹ
                  </span>
                </div>
                {bonusStatsByPeriod.all.bestDay && (
                  <span className="mts-bonus-record-chip">
                    🏅 Kỷ lục: +{formatDurationHM(bonusStatsByPeriod.all.bestDay.bonusMins)} (
                    {bonusStatsByPeriod.all.bestDay.shortLabel})
                  </span>
                )}
              </div>

              <div className="mts-bonus-period-grid">
                <div className="mts-bonus-period-tile">
                  <span>Hôm nay</span>
                  <strong>
                    {bonusStatsByPeriod.today.totalBonusMins > 0
                      ? `+${formatDurationHM(bonusStatsByPeriod.today.totalBonusMins)}`
                      : '0p'}
                  </strong>
                  <small>{bonusStatsByPeriod.today.sessionsCount} phiên ngoài giờ</small>
                </div>
                <div className="mts-bonus-period-tile">
                  <span>7 ngày qua</span>
                  <strong>
                    {bonusStatsByPeriod.d7.totalBonusMins > 0
                      ? `+${formatDurationHM(bonusStatsByPeriod.d7.totalBonusMins)}`
                      : '0p'}
                  </strong>
                  <small>
                    {bonusStatsByPeriod.d7.activeDaysCount} ngày • TB{' '}
                    {formatDurationHM(bonusStatsByPeriod.d7.avgMinsPerBonusDay)}/ngày
                  </small>
                </div>
                <div className="mts-bonus-period-tile">
                  <span>30 ngày qua</span>
                  <strong>
                    {bonusStatsByPeriod.d30.totalBonusMins > 0
                      ? `+${formatDurationHM(bonusStatsByPeriod.d30.totalBonusMins)}`
                      : '0p'}
                  </strong>
                  <small>
                    {bonusStatsByPeriod.d30.activeDaysCount} ngày •{' '}
                    {bonusStatsByPeriod.d30.sessionsCount} phiên
                  </small>
                </div>
                <div className="mts-bonus-period-tile is-total">
                  <span>Tổng toàn thời gian</span>
                  <strong>
                    {bonusStatsByPeriod.all.totalBonusMins > 0
                      ? `+${formatDurationHM(bonusStatsByPeriod.all.totalBonusMins)}`
                      : '0p'}
                  </strong>
                  <small>
                    {bonusStatsByPeriod.all.activeDaysCount} ngày tranh thủ •{' '}
                    {bonusStatsByPeriod.all.sessionsCount} phiên
                  </small>
                </div>
              </div>

              {bonusStatsByPeriod.all.topActivities.length > 0 && (
                <div className="mts-bonus-top-strip">
                  <span className="mts-bonus-top-lbl">Hay tranh thủ nhất:</span>
                  {bonusStatsByPeriod.all.topActivities.slice(0, 5).map((act) =>
                    act.isPeakGoal ? (
                      <button
                        key={act.key}
                        type="button"
                        className="mts-bonus-act-chip is-clickable"
                        onClick={() => onSelectGoal(act.goalId)}
                        title={`Mở Đỉnh Núi "${act.title}" (${act.sessionsCount} phiên ngoài quỹ)`}
                      >
                        <span>
                          {act.icon} {act.title}
                        </span>
                        <strong>+{formatDurationHM(act.totalBonusMins)}</strong>
                      </button>
                    ) : (
                      <span key={act.key} className="mts-bonus-act-chip">
                        <span>
                          {act.icon} {act.title}
                        </span>
                        <strong>+{formatDurationHM(act.totalBonusMins)}</strong>
                      </span>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Visual Reflection Strip */}
            <div className="mts-reflection-strip-box">
              <div className="mts-reflection-strip-head">
                <span>
                  <strong>📝 Lịch Sử Viết Tự Vấn ({auditWindowDays} ngày):</strong>{' '}
                  <span style={{ color: '#4dd0e1' }}>
                    {accountability.reflectionDaysCount}/{accountability.days.length} ngày đã viết (
                    {accountability.reflectionRatePct}%)
                  </span>
                </span>
                {onOpenReflectionJournal && (
                  <button
                    type="button"
                    className="ut-mini-chip is-active"
                    onClick={onOpenReflectionJournal}
                  >
                    <Edit3 size={12} />{' '}
                    {todayReflectionWritten ? 'Xem / Viết thêm Tự Vấn' : 'Viết Tự Vấn hôm nay'}
                  </button>
                )}
              </div>

              <div className="mts-reflection-tiles">
                {accountability.days.map((d) => (
                  <button
                    key={`refl-${d.date}`}
                    type="button"
                    className={`mts-refl-tile ${d.hasReflection ? 'is-written' : 'is-missing'} ${
                      d.isToday ? 'is-today' : ''
                    }`}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setInspectedDay(d)}
                  >
                    <span className="mts-refl-tile-date">{d.shortLabel}</span>
                    <strong className="mts-refl-tile-mark">
                      {d.hasReflection ? `✓ ${d.reflectionCount}` : '○'}
                    </strong>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Smart Discipline Coach + Bottleneck Missions */}
          <div className="mts-coach-panel">
            <div className="mts-coach-grid">
              <div className="mts-coach-insights">
                <h5 className="mts-subhead" style={{ color: '#7dbfa8', marginBottom: 2 }}>
                  🧠 Phân Tích &amp; Gợi Ý Kỷ Luật Thông Minh
                </h5>
                {accountability.coachInsights.map((ins, idx) => (
                  <div key={idx} className={`mts-insight-card is-${ins.level}`}>
                    <strong>{ins.title}</strong>
                    <p>{ins.body}</p>
                  </div>
                ))}
              </div>

              <div className="mts-bottleneck-box">
                <h5 className="mts-subhead">
                  🔥 Top Mục Hay Bị Bỏ Dở / Lãng Phí Nhất ({auditWindowDays}N)
                </h5>
                {accountability.mostMissedMissions.length === 0 ? (
                  <p className="ut-muted-hint" style={{ margin: 0 }}>
                    🎉 Không ghi nhận nhiệm vụ nào bị bỏ dở trong các ngày đã chốt sổ gần đây!
                  </p>
                ) : (
                  <div className="mts-bottleneck-list">
                    {accountability.mostMissedMissions.map((m) => (
                      <div key={m.key} className="mts-bottleneck-row">
                        <div style={{ minWidth: 0 }}>
                          <strong style={{ color: '#f2f5f3', fontSize: 13 }}>
                            {m.icon} {m.title}
                          </strong>
                          <div style={{ fontSize: 11.5, color: '#9ab2a6', marginTop: 2 }}>
                            Bỏ dở {m.missedDaysCount} ngày
                            {m.failed50DaysCount > 0 && (
                              <span style={{ color: '#ff8a80', fontWeight: 700 }}>
                                {' '}
                                • {m.failed50DaysCount} lần &lt;50%
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="mts-missed-pill">
                          −{formatDurationHM(m.totalMissedMins)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          VIEW 2: DAILY AUDIT LOG (CLICK ANY DAY TO INSPECT IN CLEAN MODAL)
          ===================================================================== */}
      {innerView === 'DAILY_LOG' && (
        <div className="mts-card page-fade-in">
          <h4 className="ut-section-title">
            📋 Nhật Ký Kiểm Toán Quỹ Thời Gian Từng Ngày ({auditWindowDays} Ngày Gần Nhất)
          </h4>

          {plannedHistoryDesc.length === 0 ? (
            <p className="ut-muted-hint">
              Chưa có ngày nào lập Quỹ Thời Gian trong {auditWindowDays} ngày qua.
            </p>
          ) : (
            <div className="mts-audit-days-list">
              {plannedHistoryDesc.map((day) => (
                <div
                  key={day.date}
                  className={`mts-audit-day-card ${
                    !day.hasOfficialMissions && day.bonusOffWindowMins > 0
                      ? 'is-bonus-only'
                      : !day.passedAll50Rule && day.isWindowClosed
                      ? 'is-failed50'
                      : day.totalMissedMins === 0
                      ? 'is-perfect'
                      : 'is-partial'
                  }`}
                >
                  <button
                    type="button"
                    className="mts-audit-day-header"
                    onClick={() => setInspectedDay(day)}
                  >
                    <div className="mts-audit-day-left">
                      <strong>
                        {day.isToday ? `Hôm nay (${day.date})` : `${day.shortLabel} (${day.date})`}
                      </strong>
                      {day.returnHomeTime && day.bedTime && (
                        <span className="mts-audit-window-chip">
                          🕒 {day.returnHomeTime} → {day.bedTime}
                        </span>
                      )}
                      {day.hasOfficialMissions && (
                        <span
                          className={`mts-audit-status-pill ${
                            day.totalMissedMins === 0
                              ? 'is-perfect'
                              : day.passedAll50Rule
                              ? 'is-safe'
                              : day.isWindowClosed
                              ? 'is-violated'
                              : 'is-pending'
                          }`}
                        >
                          {day.totalMissedMins === 0 ? (
                            <>
                              <CheckCircle2 size={12} /> Trọn 100%
                            </>
                          ) : day.passedAll50Rule ? (
                            <>
                              <ShieldCheck size={12} /> Đạt ≥50%
                            </>
                          ) : day.isWindowClosed ? (
                            <>
                              <ShieldAlert size={12} /> Vi phạm ({day.failed50Count} mục &lt;50%)
                            </>
                          ) : (
                            <>⏳ Đang chạy</>
                          )}
                        </span>
                      )}
                      {day.bonusOffWindowMins > 0 && (
                        <span className="dmb-bonus-inline-pill" style={{ padding: '2px 8px', fontSize: 11.2 }}>
                          <Zap size={11} /> +{formatDurationHM(day.bonusOffWindowMins)} ngoài quỹ
                        </span>
                      )}
                      <span
                        className={`mts-audit-refl-pill ${
                          day.hasReflection ? 'is-written' : 'is-missing'
                        }`}
                      >
                        {day.hasReflection ? `📝 Tự Vấn (${day.reflectionCount})` : '○ Chưa Tự Vấn'}
                      </span>
                    </div>

                    <div className="mts-audit-day-right">
                      {day.hasOfficialMissions ? (
                        <>
                          <span style={{ color: '#4bf070' }}>
                            Quỹ chính: <strong>{formatDurationHM(day.totalDoneMins)}</strong>/
                            {formatDurationHM(day.totalPlannedMins)}
                          </span>
                          {day.totalMissedMins > 0 && (
                            <span style={{ color: '#ff8a80' }}>
                              Bỏ dở: <strong>{formatDurationHM(day.totalMissedMins)}</strong>
                            </span>
                          )}
                          {day.wastedInWindowMins > 0 && (
                            <span style={{ color: '#f0c878' }}>
                              Lãng phí: <strong>{formatDurationHM(day.wastedInWindowMins)}</strong>
                            </span>
                          )}
                        </>
                      ) : (
                        <span style={{ color: '#ffd479' }}>
                          Ngoài quỹ: <strong>+{formatDurationHM(day.bonusOffWindowMins)}</strong> (
                          {day.bonusSessionsCount} phiên)
                        </span>
                      )}
                      <ChevronRight size={15} />
                    </div>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =====================================================================
          VIEW 3: CUMULATIVE RANKING PER MOUNTAIN + ACTIVITY BREAKDOWN
          ===================================================================== */}
      {innerView === 'MOUNTAIN_RANK' && (
        <div className="ut-col-stack page-fade-in">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <div className="ut-chip-bar">
              {RANGE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  className={`ut-mini-chip ${range === opt.id ? 'is-active' : ''}`}
                  onClick={() => setRange(opt.id)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mts-split-2">
            <div className="mts-card">
              <h4 className="ut-section-title">
                <Flame size={15} style={{ verticalAlign: -2, color: '#f0c878', marginRight: 6 }} />
                Tổng Thời Gian Đã Bỏ Ra Theo Từng Ngọn Núi / Công Việc
              </h4>

              {report.rankings.length === 0 ? (
                <p className="ut-muted-hint">
                  Chưa có phiên tập trung nào trong khoảng thời gian này.
                </p>
              ) : (
                <div className="mts-rank-list">
                  {report.rankings.map((item, idx) => (
                    <div key={item.key} className="mts-rank-row">
                      <div className="mts-rank-top">
                        <div className="mts-rank-left">
                          <span className="mts-rank-idx">#{idx + 1}</span>
                          <span className="mts-rank-icon">{item.icon}</span>
                          <div style={{ minWidth: 0 }}>
                            {item.isPeakGoal ? (
                              <button
                                type="button"
                                className="mts-goal-link"
                                onClick={() => onSelectGoal(item.goalId)}
                              >
                                {item.title}
                              </button>
                            ) : (
                              <strong style={{ color: '#f2f5f3', fontSize: 14 }}>
                                {item.title}
                              </strong>
                            )}
                            <div className="mts-rank-sub">
                              {item.categoryLabel} • {item.sessionsCount} phiên •{' '}
                              {item.activeDaysCount} ngày • TB{' '}
                              {formatDurationHM(item.avgMinsPerActiveDay)}/ngày
                            </div>
                          </div>
                        </div>

                        <div className="mts-rank-right">
                          <strong style={{ color: item.color }}>
                            {formatDurationHM(item.totalMins)}
                          </strong>
                          <span>{item.sharePct}%</span>
                        </div>
                      </div>

                      <div className="mts-bar-track">
                        <div
                          className="mts-bar-fill"
                          style={{
                            width: `${Math.max(4, item.sharePct)}%`,
                            background: item.color,
                          }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mts-card">
              <h4 className="ut-section-title">
                <Mountain
                  size={15}
                  style={{ verticalAlign: -2, color: '#4dd0e1', marginRight: 6 }}
                />
                Phân Bổ Theo Loại Hoạt Động
              </h4>
              {report.activityBreakdown.length === 0 ? (
                <p className="ut-muted-hint">Chưa có dữ liệu phân loại.</p>
              ) : (
                <div className="mts-act-list">
                  {report.activityBreakdown.map((a) => (
                    <div key={a.type} className="mts-act-row">
                      <span>
                        {a.icon} {a.label}
                      </span>
                      <strong style={{ color: a.color }}>
                        {formatDurationHM(a.totalMins)} ({a.sharePct}%)
                      </strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          DEDICATED MODAL: CHI TIẾT KIỂM TOÁN 1 NGÀY (CLICK ANY CHART BAR OR LOG ROW)
          ===================================================================== */}
      <ZenModal
        isOpen={Boolean(inspectedDay)}
        onClose={() => setInspectedDay(null)}
        size="md"
        icon="📅"
        kicker="SOI CHI TIẾT QUỸ THỜI GIAN NGÀY"
        title={
          inspectedDay
            ? inspectedDay.isToday
              ? `Hôm nay (${inspectedDay.date})`
              : `Ngày ${inspectedDay.shortLabel} (${inspectedDay.date})`
            : ''
        }
        subtitle={
          inspectedDay?.hasPlan
            ? `Khung quỹ ${inspectedDay.returnHomeTime} → ${inspectedDay.bedTime} (${formatDurationHM(
                inspectedDay.windowTotalMins
              )})`
            : 'Ngày này chưa lập Quỹ Thời Gian Leo Núi'
        }
        headerRight={
          inspectedDay && (
            <span
              className={`mts-audit-refl-pill ${
                inspectedDay.hasReflection ? 'is-written' : 'is-missing'
              }`}
            >
              {inspectedDay.hasReflection
                ? `📝 Đã Tự Vấn (${inspectedDay.reflectionCount})`
                : '○ Chưa Tự Vấn'}
            </span>
          )
        }
      >
        {inspectedDay && (
          <>
            {inspectedDay.bonusOffWindowMins > 0 && (
              <div className="mts-modal-bonus-banner">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Zap size={16} style={{ color: '#ffd479', flexShrink: 0 }} />
                  <span>
                    Tranh thủ ngoài khung quỹ chính:{' '}
                    <strong style={{ color: '#ffd479' }}>
                      +{formatDurationHM(inspectedDay.bonusOffWindowMins)}
                    </strong>{' '}
                    ({inspectedDay.bonusSessionsCount} phiên ngoài giờ)
                  </span>
                </div>
                <span className="dmb-bonus-exempt-tag">Điểm cộng thuần</span>
              </div>
            )}

            {inspectedDay.hasPlan ? (
              <>
                <div className="dmb-chore-modal-stats">
                  <div className="dmb-chore-stat-box">
                    <span>Thực làm quỹ chính</span>
                    <strong style={{ color: '#4bf070' }}>
                      {formatDurationHM(inspectedDay.totalDoneMins)}
                    </strong>
                  </div>
                  <div className="dmb-chore-stat-box">
                    <span>Tổng đã đặt quỹ chính</span>
                    <strong>{formatDurationHM(inspectedDay.totalPlannedMins)}</strong>
                  </div>
                  <div className="dmb-chore-stat-box">
                    <span>Còn bỏ dở</span>
                    <strong
                      style={{ color: inspectedDay.totalMissedMins > 0 ? '#ff8a80' : '#4bf070' }}
                    >
                      {formatDurationHM(inspectedDay.totalMissedMins)}
                    </strong>
                  </div>
                  <div className="dmb-chore-stat-box">
                    <span>Lãng phí khung quỹ</span>
                    <strong style={{ color: '#f0c878' }}>
                      {formatDurationHM(inspectedDay.wastedInWindowMins)}
                    </strong>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                  {inspectedDay.missions.map((m) => (
                    <div
                      key={m.allocationId}
                      className={`mts-audit-mission-row ${
                        m.isBonusOffWindow
                          ? 'is-bonus'
                          : m.missedMins === 0
                          ? 'is-done'
                          : m.passed50Rule
                          ? 'is-safe50'
                          : 'is-below50'
                      }`}
                    >
                      <div className="mts-audit-mission-top">
                        <span className="mts-audit-mission-name">
                          {m.icon} <strong>{m.title}</strong>
                          {m.isBonusOffWindow ? (
                            <span className="dmb-bonus-badge" style={{ marginLeft: 4 }}>
                              <Zap size={10} /> Ngoài quỹ
                            </span>
                          ) : (
                            m.offWindowDoneMins > 0 && (
                              <span className="dmb-bonus-headstart-chip" style={{ marginLeft: 4 }}>
                                ⚡ +{formatDurationHM(m.offWindowDoneMins)} ngoài quỹ
                              </span>
                            )
                          )}
                        </span>
                        <div className="mts-audit-mission-nums">
                          <span>
                            {formatDurationHM(m.doneMins)} / {formatDurationHM(m.targetMins)} (
                            {m.pct}%)
                          </span>
                          {m.isBonusOffWindow ? (
                            <span style={{ color: '#ffd479', fontWeight: 700 }}>
                              • ⚡ +{formatDurationHM(m.doneMins)} ngoài quỹ
                            </span>
                          ) : m.missedMins > 0 ? (
                            <span
                              style={{
                                color: m.passed50Rule ? '#f0c878' : '#ff8a80',
                                fontWeight: 700,
                              }}
                            >
                              • Dở {formatDurationHM(m.missedMins)}{' '}
                              {!m.passed50Rule ? '❌ (<50%)' : '🛡️ (≥50%)'}
                            </span>
                          ) : (
                            <span style={{ color: '#4bf070', fontWeight: 700 }}>• 🏆 100%</span>
                          )}
                        </div>
                      </div>
                      <div className="dmb-mission-bar-track" style={{ height: 7 }}>
                        <div
                          className={`dmb-mission-bar-fill ${
                            m.isBonusOffWindow
                              ? 'is-bonus'
                              : m.missedMins === 0
                              ? 'is-done'
                              : m.passed50Rule
                              ? 'is-safe50'
                              : 'is-below50'
                          }`}
                          style={{ width: `${m.pct}%` }}
                        />
                        {!m.isBonusOffWindow && <div className="dmb-mission-bar-50mark" />}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <p className="ut-muted-hint" style={{ margin: 0 }}>
                {inspectedDay.bonusOffWindowMins > 0
                  ? `Ngày ${inspectedDay.date} bạn không đặt khung quỹ chính thức nhưng vẫn chủ động tranh thủ thêm được +${formatDurationHM(
                      inspectedDay.bonusOffWindowMins
                    )} ngoài giờ!`
                  : `Ngày ${inspectedDay.date} chưa có kế hoạch Quỹ Thời Gian nào được ghi nhận.`}
              </p>
            )}

            {inspectedDay.isToday && !inspectedDay.hasReflection && onOpenReflectionJournal && (
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  className="zen-btn zen-btn-seal"
                  onClick={() => {
                    setInspectedDay(null);
                    onOpenReflectionJournal();
                  }}
                >
                  <Edit3 size={14} /> Vào viết Tự Vấn hôm nay
                </button>
              </div>
            )}
          </>
        )}
      </ZenModal>
    </div>
  );
};
