import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowDownUp,
  ArrowLeftRight,
  Calculator,
  Check,
  ChevronDown,
  ChevronUp,
  Columns,
  Copy,
  Delete,
  MoreHorizontal,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  TrendingDown,
  TrendingUp,
  X,
} from 'lucide-react';
import { CurrencyChartRange, CurrencyToolState } from '../types/models';
import {
  CURRENCY_CATALOG,
  CURRENCY_CATEGORY_LABELS,
  CURRENCY_MAP,
  CurrencyCategory,
  CurrencyHistorySeries,
  DEFAULT_WATCHLIST,
  FALLBACK_USD_RATES,
  convertCurrencyAmount,
  evaluateAmountExpression,
  fetchLatestUsdRates,
  fetchPairHistorySeries,
  formatCurrencyPillValue,
} from '../services/currencyEngine';
import { CurrencyFlag } from './CurrencyFlags';

interface CurrencyConverterToolProps {
  state: CurrencyToolState;
  onUpdateState: (updater: (prev: CurrencyToolState) => CurrencyToolState) => void;
  onShowMessage?: (title: string, desc: string, tone?: 'info' | 'seal' | 'danger') => void;
}

const CHART_RANGES: CurrencyChartRange[] = ['1D', '1W', '1M', '3M', '6M', '1Y', '2Y'];

const PRESET_AMOUNTS = [
  { label: '1', val: '1' },
  { label: '10', val: '10' },
  { label: '100', val: '100' },
  { label: '1.000', val: '1000' },
  { label: '100k', val: '100000' },
  { label: '1M', val: '1000000' },
];

function formatViDateLabel(isoDate: string): string {
  if (!isoDate || !/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return isoDate;
  const [y, m, d] = isoDate.split('-');
  return `${d}/${m}/${y}`;
}

function formatLiveTimestampBadge(ts?: number, fallbackDate?: string): string {
  if (!ts || ts <= 0) {
    return fallbackDate ? `Tỷ giá lưu (${formatViDateLabel(fallbackDate)})` : 'Chưa đồng bộ live';
  }
  const d = new Date(ts);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const mo = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${hh}:${mm}:${ss} • ${dd}/${mo}/${yyyy}`;
}

export const CurrencyConverterTool: React.FC<CurrencyConverterToolProps> = ({
  state,
  onUpdateState,
  onShowMessage,
}) => {
  const [subMode, setSubMode] = useState<'CONVERT' | 'CHART'>('CONVERT');
  const [isFetchingLive, setIsFetchingLive] = useState(false);
  const [liveError, setLiveError] = useState<string | null>(null);
  const [showCalculator, setShowCalculator] = useState(false);
  const [showMoreMenu, setShowMoreMenu] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Picker modal state: null | 'WATCHLIST' | 'CHART_BASE' | 'CHART_QUOTE'
  const [pickerMode, setPickerMode] = useState<'WATCHLIST' | 'CHART_BASE' | 'CHART_QUOTE' | null>(null);
  const [pickerQuery, setPickerQuery] = useState('');

  // Chart history state
  const [chartSeries, setChartSeries] = useState<CurrencyHistorySeries | null>(null);
  const [isLoadingChart, setIsLoadingChart] = useState(false);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeInputRef = useRef<HTMLInputElement | null>(null);
  const moreMenuRef = useRef<HTMLDivElement | null>(null);

  const usdRates = useMemo(
    () => ({ ...FALLBACK_USD_RATES, ...(state.cachedRatesUsd || {}) }),
    [state.cachedRatesUsd]
  );

  // Close options popover on outside click
  useEffect(() => {
    if (!showMoreMenu) return;
    const onDocClick = (e: MouseEvent) => {
      if (moreMenuRef.current && !moreMenuRef.current.contains(e.target as Node)) {
        setShowMoreMenu(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [showMoreMenu]);

  const refreshLiveRates = useCallback(
    async (silent: boolean = false) => {
      setIsFetchingLive(true);
      setLiveError(null);
      try {
        const res = await fetchLatestUsdRates();
        onUpdateState((prev) => ({
          ...prev,
          cachedRatesUsd: res.rates,
          cachedRatesDate: res.date,
          cachedRatesUpdatedAt: res.updatedAt,
          cachedRatesSource: res.source,
        }));
        if (!silent && onShowMessage) {
          onShowMessage(
            '💱 ĐÃ CẬP NHẬT TỶ GIÁ THỰC!',
            `Đồng bộ chuẩn lúc ${formatLiveTimestampBadge(res.updatedAt, res.date)} từ ${res.source} (${Object.keys(res.rates).length} tiền tệ).`,
            'seal'
          );
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Lỗi tải tỷ giá trực tuyến';
        setLiveError(msg);
        if (!silent && onShowMessage) {
          onShowMessage('⚠️ KHÔNG THỂ CẬP NHẬT TỶ GIÁ', msg, 'danger');
        }
      } finally {
        setIsFetchingLive(false);
      }
    },
    [onUpdateState, onShowMessage]
  );

  // Always auto-sync live spot rates on open if stale (> 3 mins) or from legacy source, plus refresh every 5 mins while open
  useEffect(() => {
    const ageMs = Date.now() - (state.cachedRatesUpdatedAt || 0);
    const isOldSource = !state.cachedRatesSource?.includes('Coinbase');
    if (!state.cachedRatesUpdatedAt || ageMs > 3 * 60 * 1000 || isOldSource) {
      void refreshLiveRates(true);
    }
    const timer = window.setInterval(() => {
      void refreshLiveRates(true);
    }, 5 * 60 * 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Load real historical chart series whenever Chart view (or Split mode) is visible
  const isChartVisible = subMode === 'CHART' || Boolean(state.splitDesktopMode);

  useEffect(() => {
    if (!isChartVisible) return;
    let cancelled = false;
    setIsLoadingChart(true);
    setHoverIdx(null);

    fetchPairHistorySeries(
      state.chartBase,
      state.chartQuote,
      state.chartRange,
      usdRates,
      state.cachedRatesDate
    )
      .then((series) => {
        if (!cancelled) {
          setChartSeries(series);
          setIsLoadingChart(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsLoadingChart(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [
    isChartVisible,
    state.chartBase,
    state.chartQuote,
    state.chartRange,
    state.cachedRatesDate,
    usdRates,
  ]);

  const numericBaseAmount = useMemo(
    () => evaluateAmountExpression(state.baseAmountInput, state.numberStyle),
    [state.baseAmountInput, state.numberStyle]
  );

  const isExpressionActive = useMemo(
    () => /[+\-*/×÷()]/.test(state.baseAmountInput.trim().replace(/^-/, '')),
    [state.baseAmountInput]
  );

  const handleSelectRowAsActive = (code: string) => {
    if (code === state.activeCurrency) {
      activeInputRef.current?.focus();
      activeInputRef.current?.select();
      return;
    }
    const converted = convertCurrencyAmount(numericBaseAmount, state.activeCurrency, code, usdRates);
    const nextInput =
      converted === 0
        ? '1'
        : converted >= 100
        ? String(Number(converted.toFixed(2)))
        : converted >= 1
        ? String(Number(converted.toFixed(4)))
        : String(Number(converted.toFixed(6)));
    onUpdateState((prev) => ({
      ...prev,
      activeCurrency: code,
      baseAmountInput: formatCurrencyInputLive(
        prev.numberStyle === 'EU_VN' ? nextInput.replace('.', ',') : nextInput,
        prev.numberStyle
      ),
    }));
    window.setTimeout(() => {
      activeInputRef.current?.focus();
      activeInputRef.current?.select();
    }, 20);
  };

  const formatCurrencyInputLive = useCallback(
    (raw: string, numStyle: 'EU_VN' | 'US'): string => {
      const cleaned = raw.replace(/[^0-9.,+\-*/×÷()\s]/g, '');
      const hasOps = /[+\-*/×÷()]/.test(cleaned.trim().replace(/^-/, ''));
      if (hasOps) return cleaned;

      const decSep = numStyle === 'EU_VN' ? ',' : '.';
      const thouSep = numStyle === 'EU_VN' ? '.' : ',';
      // Strip existing thousand separators
      const stripped = cleaned.split(thouSep).join('');
      const parts = stripped.split(decSep);
      let intPart = (parts[0] || '').replace(/\D/g, '');
      const hasDec = parts.length > 1;
      const decPart = hasDec ? parts.slice(1).join('').replace(/\D/g, '') : '';

      if (intPart.length > 1) {
        intPart = intPart.replace(/^0+/, '') || '0';
      } else if (intPart === '' && hasDec) {
        intPart = '0';
      }

      const grouped = intPart ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thouSep) : '';
      return hasDec ? `${grouped}${decSep}${decPart}` : grouped;
    },
    []
  );

  const handleInputChange = (val: string) => {
    const formatted = formatCurrencyInputLive(val, state.numberStyle);
    onUpdateState((prev) => ({ ...prev, baseAmountInput: formatted }));
  };

  const handleAppendCurrencyZeros = (zeros: '000' | '000000') => {
    onUpdateState((prev) => {
      const curNum = evaluateAmountExpression(prev.baseAmountInput, prev.numberStyle);
      const base = curNum > 0 ? curNum : 1;
      const mult = zeros === '000000' ? 1_000_000 : 1_000;
      const nextNum = Math.round(base * mult * 1e6) / 1e6;
      if (!Number.isFinite(nextNum) || nextNum > 999_999_999_999_999) return prev;
      const rawStr = prev.numberStyle === 'EU_VN' ? String(nextNum).replace('.', ',') : String(nextNum);
      return {
        ...prev,
        baseAmountInput: formatCurrencyInputLive(rawStr, prev.numberStyle),
      };
    });
  };

  const commitEvaluatedExpression = () => {
    if (!isExpressionActive) return;
    const val = evaluateAmountExpression(state.baseAmountInput, state.numberStyle);
    const formatted =
      val >= 100 ? String(Number(val.toFixed(2))) : String(Number(val.toFixed(4)));
    onUpdateState((prev) => ({
      ...prev,
      baseAmountInput: formatCurrencyInputLive(
        prev.numberStyle === 'EU_VN' ? formatted.replace('.', ',') : formatted,
        prev.numberStyle
      ),
    }));
  };

  const handleCalcButton = (key: string) => {
    if (key === 'C') {
      onUpdateState((prev) => ({ ...prev, baseAmountInput: '0' }));
      return;
    }
    if (key === 'BACK') {
      onUpdateState((prev) => {
        const next = prev.baseAmountInput.slice(0, -1);
        return {
          ...prev,
          baseAmountInput: next ? formatCurrencyInputLive(next, prev.numberStyle) : '0',
        };
      });
      return;
    }
    if (key === '=') {
      commitEvaluatedExpression();
      return;
    }
    if (key === '000' || key === '000000') {
      handleAppendCurrencyZeros(key);
      return;
    }
    onUpdateState((prev) => {
      const cur = prev.baseAmountInput;
      if ((cur === '0' || cur === '') && /^[0-9]+$/.test(key)) {
        return { ...prev, baseAmountInput: formatCurrencyInputLive(key, prev.numberStyle) };
      }
      return { ...prev, baseAmountInput: formatCurrencyInputLive(cur + key, prev.numberStyle) };
    });
  };

  const handleCopyValue = (code: string, value: number) => {
    const text = formatCurrencyPillValue(value, code, state.numberStyle, { includeSymbol: true });
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 1400);
  };

  const handleOpenPairChart = (baseCode: string, quoteCode: string) => {
    const finalQuote = baseCode === quoteCode ? (baseCode === 'VND' ? 'USD' : 'VND') : quoteCode;
    onUpdateState((prev) => ({
      ...prev,
      chartBase: baseCode,
      chartQuote: finalQuote,
    }));
    if (!state.splitDesktopMode) {
      setSubMode('CHART');
    }
  };

  const handleMoveWatchlist = (code: string, dir: -1 | 1) => {
    onUpdateState((prev) => {
      const idx = prev.watchlist.indexOf(code);
      if (idx < 0) return prev;
      const target = idx + dir;
      if (target < 0 || target >= prev.watchlist.length) return prev;
      const next = [...prev.watchlist];
      [next[idx], next[target]] = [next[target], next[idx]];
      return { ...prev, watchlist: next };
    });
  };

  const handleToggleWatchlistCurrency = (code: string) => {
    onUpdateState((prev) => {
      const exists = prev.watchlist.includes(code);
      if (exists) {
        if (prev.watchlist.length <= 2) return prev;
        const nextList = prev.watchlist.filter((c) => c !== code);
        return {
          ...prev,
          watchlist: nextList,
          activeCurrency: prev.activeCurrency === code ? nextList[0] : prev.activeCurrency,
        };
      }
      return {
        ...prev,
        watchlist: [...prev.watchlist, code],
      };
    });
  };

  const handleSwapChartPair = () => {
    onUpdateState((prev) => ({
      ...prev,
      chartBase: prev.chartQuote,
      chartQuote: prev.chartBase,
    }));
  };

  // Filtered catalog for Currency Picker Modal
  const groupedPickerItems = useMemo(() => {
    const q = pickerQuery.trim().toLowerCase();
    const filtered = CURRENCY_CATALOG.filter((c) => {
      if (!q) return true;
      return (
        c.code.toLowerCase().includes(q) ||
        c.name.toLowerCase().includes(q) ||
        c.viName.toLowerCase().includes(q)
      );
    });
    const groups: Array<{ cat: CurrencyCategory; items: typeof filtered }> = [];
    const order: CurrencyCategory[] = [
      'POPULAR',
      'ASIA',
      'EUROPE',
      'AMERICAS',
      'MIDDLE_EAST_AFRICA',
      'CRYPTO_METAL',
    ];
    for (const cat of order) {
      const items = filtered.filter((i) => i.category === cat);
      if (items.length > 0) groups.push({ cat, items });
    }
    return groups;
  }, [pickerQuery]);

  /* ==========================================================================
     RENDER CONVERT PANEL (SCREENSHOT 1 STYLE)
     ========================================================================== */
  const renderConvertPanel = () => (
    <div className="cur-panel cur-convert-panel">
      {/* Top Bar — Currency | + | refresh | ... */}
      <div className="cur-top-bar">
        <div className="cur-top-left">
          <h2 className="cur-app-title">Currency</h2>
          <span className="cur-sync-meta" title={`Nguồn tỷ giá chuẩn: ${state.cachedRatesSource || 'Offline'}`}>
            <span className={`cur-live-dot ${liveError ? 'is-err' : isFetchingLive ? 'is-sync' : 'is-ok'}`} />
            {isFetchingLive
              ? 'Đang đồng bộ tỷ giá trực tiếp...'
              : liveError
              ? 'Đang dùng tỷ giá đã lưu'
              : `Live ${formatLiveTimestampBadge(state.cachedRatesUpdatedAt, state.cachedRatesDate)} • ${
                  state.cachedRatesSource || 'Spot FX'
                }`}
          </span>
        </div>

        <div className="cur-top-actions">
          <button
            type="button"
            className="cur-circle-btn"
            onClick={() => {
              setPickerQuery('');
              setPickerMode('WATCHLIST');
            }}
            title="Thêm / Bớt loại tiền tệ trong danh sách"
          >
            <Plus size={19} />
          </button>

          <button
            type="button"
            className={`cur-circle-btn ${isFetchingLive ? 'is-spinning' : ''}`}
            onClick={() => void refreshLiveRates(false)}
            title="Làm mới tỷ giá trực tuyến ngay"
          >
            <RefreshCw size={16} />
          </button>

          <div className="cur-more-wrap" ref={moreMenuRef}>
            <button
              type="button"
              className="cur-circle-btn"
              onClick={() => setShowMoreMenu((v) => !v)}
              title="Tùy chọn hiển thị & định dạng"
            >
              <MoreHorizontal size={19} />
            </button>

            {showMoreMenu && (
              <div className="cur-more-dropdown">
                <button
                  type="button"
                  className="cur-more-item"
                  onClick={() => {
                    onUpdateState((prev) => {
                      const nextStyle = prev.numberStyle === 'EU_VN' ? 'US' : 'EU_VN';
                      const curVal = evaluateAmountExpression(prev.baseAmountInput, prev.numberStyle);
                      const rawStr =
                        nextStyle === 'EU_VN' ? String(curVal).replace('.', ',') : String(curVal);
                      return {
                        ...prev,
                        numberStyle: nextStyle,
                        baseAmountInput: formatCurrencyInputLive(rawStr, nextStyle),
                      };
                    });
                    setShowMoreMenu(false);
                  }}
                >
                  <span>🔢 Định dạng số</span>
                  <strong>{state.numberStyle === 'EU_VN' ? '1.234,56' : '1,234.56'}</strong>
                </button>
                <button
                  type="button"
                  className="cur-more-item"
                  onClick={() => {
                    setShowCalculator((v) => !v);
                    setShowMoreMenu(false);
                  }}
                >
                  <span>🧮 Bàn phím tính nhanh</span>
                  <strong>{showCalculator ? 'Đang bật' : 'Tắt'}</strong>
                </button>
                <button
                  type="button"
                  className="cur-more-item"
                  onClick={() => {
                    onUpdateState((prev) => ({
                      ...prev,
                      splitDesktopMode: !prev.splitDesktopMode,
                    }));
                    setShowMoreMenu(false);
                  }}
                >
                  <span>🖥️ Xem Song Song (Convert + Chart)</span>
                  <strong>{state.splitDesktopMode ? 'Đang bật' : 'Tắt'}</strong>
                </button>
                <div className="cur-more-divider" />
                <button
                  type="button"
                  className="cur-more-item is-danger"
                  onClick={() => {
                    onUpdateState((prev) => ({
                      ...prev,
                      watchlist: [...DEFAULT_WATCHLIST],
                      activeCurrency: 'USD',
                      baseAmountInput: '1',
                    }));
                    setShowMoreMenu(false);
                  }}
                >
                  <RotateCcw size={13} />
                  <span>Khôi phục danh sách mặc định</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick Preset Amounts & Zero Shortcuts Strip */}
      <div className="cur-preset-strip">
        <div className="cur-preset-chips">
          {PRESET_AMOUNTS.map((p) => (
            <button
              key={p.val}
              type="button"
              className={`cur-preset-chip ${
                numericBaseAmount === Number(p.val) && !isExpressionActive ? 'is-active' : ''
              }`}
              onClick={() =>
                onUpdateState((prev) => ({
                  ...prev,
                  baseAmountInput: formatCurrencyInputLive(p.val, prev.numberStyle),
                }))
              }
            >
              {p.label}
            </button>
          ))}
          <button
            type="button"
            className="cur-preset-chip is-zero-short"
            onClick={() => handleAppendCurrencyZeros('000')}
            title="Thêm nhanh 3 số 0 (Nghìn)"
          >
            +000
          </button>
          <button
            type="button"
            className="cur-preset-chip is-zero-short is-mil"
            onClick={() => handleAppendCurrencyZeros('000000')}
            title="Thêm nhanh 6 số 0 (Triệu)"
          >
            +000,000
          </button>
        </div>
        <div className="cur-preset-right">
          <button
            type="button"
            className={`cur-preset-chip ${showCalculator ? 'is-active' : ''}`}
            onClick={() => setShowCalculator((v) => !v)}
            title="Mở / Đóng bàn phím máy tính nhanh"
          >
            <Calculator size={13} /> Máy tính
          </button>
          <button
            type="button"
            className={`cur-preset-chip cur-split-toggle-chip ${state.splitDesktopMode ? 'is-active' : ''}`}
            onClick={() =>
              onUpdateState((prev) => ({ ...prev, splitDesktopMode: !prev.splitDesktopMode }))
            }
            title="Hiển thị song song Chuyển Đổi + Biểu Đồ trên màn hình rộng"
          >
            <Columns size={13} /> Song song
          </button>
        </div>
      </div>

      {/* Currency Watchlist Rows (Matching Screenshot 2!) */}
      <div className="cur-list">
        {state.watchlist.map((code, index) => {
          const meta = CURRENCY_MAP[code] || {
            code,
            name: code,
            viName: code,
            symbol: `${code} `,
            countryCode: code.slice(0, 2).toLowerCase(),
            category: 'POPULAR' as CurrencyCategory,
          };
          const isActive = code === state.activeCurrency;
          const converted = isActive
            ? numericBaseAmount
            : convertCurrencyAmount(numericBaseAmount, state.activeCurrency, code, usdRates);
          const formattedVal = formatCurrencyPillValue(converted, code, state.numberStyle, {
            isBaseActive: isActive,
            includeSymbol: true,
          });
          const unitRate =
            !isActive
              ? convertCurrencyAmount(1, state.activeCurrency, code, usdRates)
              : 1;

          return (
            <div
              key={code}
              className={`cur-row ${isActive ? 'is-active' : ''}`}
              onClick={() => handleSelectRowAsActive(code)}
            >
              <div className="cur-row-left">
                <CurrencyFlag code={code} size={40} />
                <div className="cur-row-info">
                  <div className="cur-row-name">
                    {meta.name}
                    <span className="cur-row-vi-sub">• {meta.viName}</span>
                  </div>
                  <div className="cur-row-code-line">
                    <span className="cur-row-code">{code}</span>
                    {!isActive && (
                      <span className="cur-row-unit-rate">
                        1 {state.activeCurrency} ={' '}
                        {formatCurrencyPillValue(unitRate, code, state.numberStyle, {
                          includeSymbol: true,
                        })}
                      </span>
                    )}
                    {isActive && isExpressionActive && (
                      <span className="cur-row-expr-result">
                        = {formatCurrencyPillValue(numericBaseAmount, code, state.numberStyle)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="cur-row-right">
                {/* Subtle hover tools: Chart, Copy, Move Up/Down, Remove */}
                <div className="cur-row-actions" onClick={(e) => e.stopPropagation()}>
                  <button
                    type="button"
                    className="cur-mini-act-btn"
                    onClick={() => handleOpenPairChart(state.activeCurrency, code)}
                    title={`Xem biểu đồ tỷ giá ${code} / 1 ${state.activeCurrency}`}
                  >
                    <TrendingUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="cur-mini-act-btn"
                    onClick={() => handleCopyValue(code, converted)}
                    title="Copy giá trị"
                  >
                    {copiedCode === code ? <Check size={13} color="#2be357" /> : <Copy size={13} />}
                  </button>
                  {index > 0 && (
                    <button
                      type="button"
                      className="cur-mini-act-btn"
                      onClick={() => handleMoveWatchlist(code, -1)}
                      title="Đưa lên trên"
                    >
                      <ChevronUp size={13} />
                    </button>
                  )}
                  {index < state.watchlist.length - 1 && (
                    <button
                      type="button"
                      className="cur-mini-act-btn"
                      onClick={() => handleMoveWatchlist(code, 1)}
                      title="Đưa xuống dưới"
                    >
                      <ChevronDown size={13} />
                    </button>
                  )}
                  {state.watchlist.length > 2 && (
                    <button
                      type="button"
                      className="cur-mini-act-btn is-del"
                      onClick={() => handleToggleWatchlistCurrency(code)}
                      title="Ẩn khỏi danh sách"
                    >
                      <X size={13} />
                    </button>
                  )}
                </div>

                {/* Iconic Green Pill Value */}
                {isActive ? (
                  <div className="cur-value-pill is-active" onClick={(e) => e.stopPropagation()}>
                    <span className="cur-pill-sym">{meta.symbol}</span>
                    <input
                      ref={activeInputRef}
                      type="text"
                      inputMode="decimal"
                      className="cur-pill-input"
                      value={state.baseAmountInput}
                      onChange={(e) => handleInputChange(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          commitEvaluatedExpression();
                          (e.target as HTMLInputElement).blur();
                        }
                      }}
                      aria-label={`Nhập số tiền ${code}`}
                      style={{
                        width: `${Math.max(4, Math.min(22, state.baseAmountInput.length + 1))}ch`,
                      }}
                    />
                  </div>
                ) : (
                  <div className="cur-value-pill">{formattedVal}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Collapsible Quick Calculator Keypad */}
      {showCalculator && (
        <div className="cur-calc-drawer">
          <div className="cur-calc-grid">
            <button type="button" className="cur-calc-key is-fn" onClick={() => handleCalcButton('C')}>
              C
            </button>
            <button type="button" className="cur-calc-key is-op" onClick={() => handleCalcButton('/')}>
              ÷
            </button>
            <button type="button" className="cur-calc-key is-op" onClick={() => handleCalcButton('*')}>
              ×
            </button>
            <button type="button" className="cur-calc-key is-fn" onClick={() => handleCalcButton('BACK')}>
              <Delete size={16} />
            </button>

            {['7', '8', '9'].map((n) => (
              <button key={n} type="button" className="cur-calc-key" onClick={() => handleCalcButton(n)}>
                {n}
              </button>
            ))}
            <button type="button" className="cur-calc-key is-op" onClick={() => handleCalcButton('-')}>
              −
            </button>

            {['4', '5', '6'].map((n) => (
              <button key={n} type="button" className="cur-calc-key" onClick={() => handleCalcButton(n)}>
                {n}
              </button>
            ))}
            <button type="button" className="cur-calc-key is-op" onClick={() => handleCalcButton('+')}>
              +
            </button>

            {['1', '2', '3'].map((n) => (
              <button key={n} type="button" className="cur-calc-key" onClick={() => handleCalcButton(n)}>
                {n}
              </button>
            ))}
            <button type="button" className="cur-calc-key is-eq" onClick={() => handleCalcButton('=')}>
              =
            </button>

            <button type="button" className="cur-calc-key is-op" onClick={() => handleCalcButton('000')}>
              000
            </button>
            <button type="button" className="cur-calc-key" onClick={() => handleCalcButton('0')}>
              0
            </button>
            <button
              type="button"
              className="cur-calc-key"
              onClick={() => handleCalcButton(state.numberStyle === 'EU_VN' ? ',' : '.')}
            >
              {state.numberStyle === 'EU_VN' ? ',' : '.'}
            </button>
            <button
              type="button"
              className="cur-calc-key is-op"
              onClick={() => handleCalcButton('000000')}
              title="Thêm 6 số 0 (Triệu)"
            >
              +6 số 0
            </button>
          </div>
        </div>
      )}
    </div>
  );

  /* ==========================================================================
     RENDER CHART PANEL (SCREENSHOT 2 STYLE — FREE ALL PAIRS!)
     ========================================================================== */
  const renderChartPanel = () => {
    const pts = chartSeries?.points || [];
    const livePairRate = convertCurrencyAmount(1, state.chartBase, state.chartQuote, usdRates);
    const activePoint =
      hoverIdx !== null && pts[hoverIdx]
        ? pts[hoverIdx]
        : pts.length > 0
        ? pts[pts.length - 1]
        : { date: state.cachedRatesDate || '', rate: livePairRate };

    const startRate = chartSeries?.startRate || livePairRate;
    const displayRate = activePoint.rate || livePairRate;
    const displayChangePct =
      startRate > 0 ? ((displayRate - startRate) / startRate) * 100 : chartSeries?.changePct || 0;
    const isDown = (chartSeries ? chartSeries.changePct : displayChangePct) < 0;
    const strokeColor = isDown ? '#ff3b30' : '#22e250';
    const gradId = isDown ? 'curChartGradDown' : 'curChartGradUp';

    // Build SVG coordinates
    const W = 640;
    const H = 260;
    const padTop = 18;
    const padBottom = 16;
    const plotH = H - padTop - padBottom;

    let minVal = chartSeries?.low ?? livePairRate;
    let maxVal = chartSeries?.high ?? livePairRate;
    if (maxVal <= minVal) {
      const eps = Math.max(Math.abs(minVal) * 0.005, 0.0001);
      minVal -= eps;
      maxVal += eps;
    } else {
      const margin = (maxVal - minVal) * 0.08;
      minVal -= margin;
      maxVal += margin;
    }

    const coords = pts.map((p, idx) => {
      const x = pts.length <= 1 ? W / 2 : (idx / (pts.length - 1)) * W;
      const y = padTop + (1 - (p.rate - minVal) / (maxVal - minVal)) * plotH;
      return { x, y, ...p };
    });

    const linePath =
      coords.length > 1
        ? coords.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x.toFixed(1)},${c.y.toFixed(1)}`).join(' ')
        : coords.length === 1
        ? `M0,${coords[0].y.toFixed(1)} L${W},${coords[0].y.toFixed(1)}`
        : '';

    const areaPath =
      coords.length > 1
        ? `${linePath} L${coords[coords.length - 1].x.toFixed(1)},${H} L${coords[0].x.toFixed(1)},${H} Z`
        : '';

    const hoveredCoord = hoverIdx !== null && coords[hoverIdx] ? coords[hoverIdx] : null;

    const handleSvgMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
      if (coords.length < 2) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      const idx = Math.round(relX * (coords.length - 1));
      setHoverIdx(idx);
    };

    const pctAbsStr = Math.abs(displayChangePct).toFixed(2);
    const pctFormatted = state.numberStyle === 'EU_VN' ? pctAbsStr.replace('.', ',') : pctAbsStr;

    return (
      <div className={`cur-panel cur-chart-panel ${isDown ? 'is-trend-down' : 'is-trend-up'}`}>
        {/* Header: USD per 1 EUR + Swap Button */}
        <div className="cur-chart-header">
          <div>
            <h2 className="cur-chart-title">
              {state.chartQuote} per 1 {state.chartBase}
            </h2>
            <div className="cur-chart-rate-row">
              <span className="cur-chart-big-rate">
                {formatCurrencyPillValue(displayRate, state.chartQuote, state.numberStyle, {
                  includeSymbol: true,
                })}
              </span>
              <span className={`cur-chart-delta ${displayChangePct < 0 ? 'is-down' : 'is-up'}`}>
                {displayChangePct < 0 ? (
                  <>
                    <TrendingDown size={18} /> {pctFormatted}%
                  </>
                ) : (
                  <>
                    <TrendingUp size={18} /> +{pctFormatted}%
                  </>
                )}
              </span>
              {hoveredCoord && (
                <span className="cur-chart-hover-date">{formatViDateLabel(hoveredCoord.date)}</span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="cur-swap-btn"
            onClick={handleSwapChartPair}
            title={`Đảo cặp tiền tệ (${state.chartQuote} ↔ ${state.chartBase})`}
          >
            <ArrowDownUp size={18} />
          </button>
        </div>

        {/* Interactive Smooth Area Chart Stage */}
        <div className="cur-chart-stage">
          {isLoadingChart && coords.length === 0 ? (
            <div className="cur-chart-loading">
              <RefreshCw size={22} className="cur-spin-icon" />
              <span>Đang tải dữ liệu lịch sử thực ({state.chartRange})...</span>
            </div>
          ) : (
            <>
              <svg
                viewBox={`0 0 ${W} ${H}`}
                preserveAspectRatio="none"
                className="cur-chart-svg"
                onMouseMove={handleSvgMouseMove}
                onMouseLeave={() => setHoverIdx(null)}
              >
                <defs>
                  <linearGradient id="curChartGradDown" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ff3b30" stopOpacity="0.44" />
                    <stop offset="78%" stopColor="#7a0d08" stopOpacity="0.16" />
                    <stop offset="100%" stopColor="#080405" stopOpacity="0" />
                  </linearGradient>
                  <linearGradient id="curChartGradUp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#22e250" stopOpacity="0.38" />
                    <stop offset="78%" stopColor="#0b4d1d" stopOpacity="0.14" />
                    <stop offset="100%" stopColor="#040806" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Subtle start-of-period reference dashed line */}
                {coords.length > 1 && (
                  <line
                    x1="0"
                    x2={W}
                    y1={coords[0].y}
                    y2={coords[0].y}
                    stroke="rgba(255,255,255,0.12)"
                    strokeDasharray="4 5"
                    strokeWidth="1"
                  />
                )}

                {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth="3.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {/* Hover Crosshair & Glowing Dot */}
                {hoveredCoord && (
                  <>
                    <line
                      x1={hoveredCoord.x}
                      x2={hoveredCoord.x}
                      y1={0}
                      y2={H}
                      stroke="rgba(255,255,255,0.35)"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                    <circle
                      cx={hoveredCoord.x}
                      cy={hoveredCoord.y}
                      r="7"
                      fill={strokeColor}
                      opacity="0.28"
                    />
                    <circle
                      cx={hoveredCoord.x}
                      cy={hoveredCoord.y}
                      r="4.2"
                      fill="#ffffff"
                      stroke={strokeColor}
                      strokeWidth="2.4"
                    />
                  </>
                )}
              </svg>

              {isLoadingChart && (
                <div className="cur-chart-updating-pill">
                  <RefreshCw size={12} className="cur-spin-icon" /> Đang tải {state.chartRange}...
                </div>
              )}

              {/* Min / Max / Avg Summary Strip */}
              {chartSeries && (
                <div className="cur-chart-stats-bar">
                  <div className="cur-chart-stat">
                    <span>Cao nhất ({state.chartRange})</span>
                    <strong>
                      {formatCurrencyPillValue(chartSeries.high, state.chartQuote, state.numberStyle)}
                    </strong>
                  </div>
                  <div className="cur-chart-stat">
                    <span>Thấp nhất</span>
                    <strong>
                      {formatCurrencyPillValue(chartSeries.low, state.chartQuote, state.numberStyle)}
                    </strong>
                  </div>
                  <div className="cur-chart-stat">
                    <span>Trung bình</span>
                    <strong>
                      {formatCurrencyPillValue(chartSeries.avg, state.chartQuote, state.numberStyle)}
                    </strong>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Timeframe Pill Bar: 1D | 1W | 1M | 3M | 6M | 1Y | 2Y */}
        <div className="cur-range-bar">
          {CHART_RANGES.map((r) => (
            <button
              key={r}
              type="button"
              className={`cur-range-btn ${state.chartRange === r ? 'is-active' : ''}`}
              onClick={() => onUpdateState((prev) => ({ ...prev, chartRange: r }))}
            >
              {r}
            </button>
          ))}
        </div>

        {/* Pair Selector Glass Pills (Exact Screenshot 3 Layout — 100% Free!) */}
        <div className="cur-pair-pills">
          <button
            type="button"
            className="cur-pair-pill"
            onClick={() => {
              setPickerQuery('');
              setPickerMode('CHART_BASE');
            }}
            title="Chọn đồng tiền gốc (1 đơn vị)"
          >
            <CurrencyFlag code={state.chartBase} size={38} />
            <div className="cur-pair-pill-text">
              <strong>{state.chartBase}</strong>
              <span>{CURRENCY_MAP[state.chartBase]?.viName || state.chartBase}</span>
            </div>
          </button>

          <button
            type="button"
            className="cur-pair-pill"
            onClick={() => {
              setPickerQuery('');
              setPickerMode('CHART_QUOTE');
            }}
            title="Chọn đồng tiền quy đổi"
          >
            <CurrencyFlag code={state.chartQuote} size={38} />
            <div className="cur-pair-pill-text">
              <strong>{state.chartQuote}</strong>
              <span>{CURRENCY_MAP[state.chartQuote]?.viName || state.chartQuote}</span>
            </div>
          </button>
        </div>

        <p className="cur-chart-free-note">
          ✨ Miễn phí 100% — Tự do chọn mọi cặp tiền tệ (USD, VND, CNY, EUR, JPY, BTC, Vàng...) &amp; rê chuột lên biểu đồ để xem tỷ giá từng ngày.
        </p>
      </div>
    );
  };

  return (
    <div className={`cur-studio-root ${state.splitDesktopMode ? 'is-split-desktop' : ''}`}>
      {/* Main Stage: Single Focused Panel OR Split Side-by-Side */}
      <div className={`cur-stage-layout ${state.splitDesktopMode ? 'is-split' : 'is-single'}`}>
        {(state.splitDesktopMode || subMode === 'CONVERT') && renderConvertPanel()}
        {(state.splitDesktopMode || subMode === 'CHART') && renderChartPanel()}
      </div>

      {/* Iconic Bottom Floating Glass Pill Switcher (Convert | Chart) */}
      {!state.splitDesktopMode && (
        <div className="cur-bottom-dock-wrap">
          <div className="cur-bottom-dock">
            <button
              type="button"
              className={`cur-dock-tab ${subMode === 'CONVERT' ? 'is-active' : ''}`}
              onClick={() => setSubMode('CONVERT')}
            >
              <ArrowLeftRight size={19} />
              <span>Convert</span>
            </button>
            <button
              type="button"
              className={`cur-dock-tab ${subMode === 'CHART' ? 'is-active' : ''}`}
              onClick={() => setSubMode('CHART')}
            >
              <TrendingUp size={19} />
              <span>Chart</span>
            </button>
          </div>
        </div>
      )}

      {/* Searchable Currency Picker Modal (for + Watchlist, Chart Base, Chart Quote) */}
      {pickerMode && (
        <div className="zen-modal-backdrop" onClick={() => setPickerMode(null)}>
          <div
            className="zen-modal-card cur-picker-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="cur-picker-header">
              <div>
                <span className="zen-tag-red">💱 CHỌN TIỀN TỆ — 65+ QUỐC GIA &amp; CRYPTO</span>
                <h3>
                  {pickerMode === 'WATCHLIST'
                    ? 'Thêm / Bớt tiền tệ trên bảng Chuyển Đổi'
                    : pickerMode === 'CHART_BASE'
                    ? 'Chọn đồng tiền gốc (Base — 1 đơn vị)'
                    : 'Chọn đồng tiền quy đổi (Quote)'}
                </h3>
              </div>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => setPickerMode(null)}
              >
                <X size={16} />
              </button>
            </div>

            <div className="cur-picker-search">
              <Search size={16} color="#8b9692" />
              <input
                type="text"
                placeholder="Tìm theo mã (USD, VND, CNY, JPY, BTC...) hoặc tên tiền tệ..."
                value={pickerQuery}
                onChange={(e) => setPickerQuery(e.target.value)}
                autoFocus
              />
              {pickerQuery && (
                <button type="button" onClick={() => setPickerQuery('')}>
                  <X size={14} />
                </button>
              )}
            </div>

            <div className="cur-picker-scroll">
              {groupedPickerItems.map((grp) => (
                <div key={grp.cat} className="cur-picker-group">
                  <div className="cur-picker-group-title">{CURRENCY_CATEGORY_LABELS[grp.cat]}</div>
                  <div className="cur-picker-grid">
                    {grp.items.map((item) => {
                      const selected =
                        pickerMode === 'WATCHLIST'
                          ? state.watchlist.includes(item.code)
                          : pickerMode === 'CHART_BASE'
                          ? state.chartBase === item.code
                          : state.chartQuote === item.code;

                      return (
                        <button
                          key={item.code}
                          type="button"
                          className={`cur-picker-item ${selected ? 'is-selected' : ''}`}
                          onClick={() => {
                            if (pickerMode === 'WATCHLIST') {
                              handleToggleWatchlistCurrency(item.code);
                            } else if (pickerMode === 'CHART_BASE') {
                              onUpdateState((prev) => ({
                                ...prev,
                                chartBase: item.code,
                                chartQuote:
                                  prev.chartQuote === item.code ? prev.chartBase : prev.chartQuote,
                              }));
                              setPickerMode(null);
                            } else {
                              onUpdateState((prev) => ({
                                ...prev,
                                chartQuote: item.code,
                                chartBase:
                                  prev.chartBase === item.code ? prev.chartQuote : prev.chartBase,
                              }));
                              setPickerMode(null);
                            }
                          }}
                        >
                          <CurrencyFlag code={item.code} size={32} />
                          <div className="cur-picker-item-meta">
                            <strong>
                              {item.code} <span className="cur-picker-sym">{item.symbol}</span>
                            </strong>
                            <span>
                              {item.name} • {item.viName}
                            </span>
                          </div>
                          {selected && (
                            <span className="cur-picker-check">
                              <Check size={15} />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
              {groupedPickerItems.length === 0 && (
                <div className="cur-picker-empty">
                  Không tìm thấy tiền tệ nào khớp với “{pickerQuery}”.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
