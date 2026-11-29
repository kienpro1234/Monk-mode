import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Binary,
  Calculator,
  Check,
  Copy,
  Delete,
  History,
  Sigma,
  Trash2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { UtilityCalcHistoryItem } from '../../types/models';
import {
  CalcAngleMode,
  computeStatistics,
  decimalToFraction,
  evaluateProExpression,
  formatCalcNumber,
  formatExpressionWithCommas,
  solveCubic,
  solveLinearSystem,
  solveQuadratic,
} from '../../services/proCalcEngine';
import { soundEngine } from '../../utils/soundEngine';
import { SmartNumberInput } from './SmartNumberInput';

type ProCalcMode = 'SCIENTIFIC' | 'EQUATION' | 'PROGRAMMER' | 'GRAPH_STATS';

interface ProCalculatorToolProps {
  history: UtilityCalcHistoryItem[];
  onChangeHistory: (next: UtilityCalcHistoryItem[]) => void;
}

export const ProCalculatorTool: React.FC<ProCalculatorToolProps> = ({
  history,
  onChangeHistory,
}) => {
  const [mode, setMode] = useState<ProCalcMode>('SCIENTIFIC');

  // ===== MODE 1: SCIENTIFIC / STANDARD =====
  const [expr, setExpr] = useState<string>('');
  const [resultVal, setResultVal] = useState<number>(0);
  const [ans, setAns] = useState<number>(0);
  const [memory, setMemory] = useState<number>(0);
  const [angleMode, setAngleMode] = useState<CalcAngleMode>('DEG');
  const [shift2nd, setShift2nd] = useState<boolean>(false);
  const [showFraction, setShowFraction] = useState<boolean>(false);
  const [compactPad, setCompactPad] = useState<boolean>(false);
  const [clickSound, setClickSound] = useState<boolean>(true);
  const [justEvaluated, setJustEvaluated] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const exprInputRef = useRef<HTMLInputElement | null>(null);

  const tapSound = useCallback(() => {
    if (clickSound) soundEngine.playWoodenFish(0.16);
  }, [clickSound]);

  // Live preview while typing!
  const liveEval = useMemo(() => {
    if (!expr.trim()) return { ok: true, value: resultVal };
    return evaluateProExpression(expr, { angleMode, ans, memory });
  }, [expr, angleMode, ans, memory, resultVal]);

  const displayedNumber = justEvaluated ? resultVal : liveEval.ok ? liveEval.value : resultVal;
  const fractionObj = useMemo(() => decimalToFraction(displayedNumber), [displayedNumber]);

  const appendToken = useCallback(
    (tok: string, isOperator: boolean = false) => {
      tapSound();
      setErrorMsg(null);
      setExpr((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          if (isOperator) {
            return formatExpressionWithCommas(`Ans${tok}`);
          }
          return formatExpressionWithCommas(tok);
        }
        return formatExpressionWithCommas(prev + tok);
      });
    },
    [justEvaluated, tapSound]
  );

  const appendQuickZeros = useCallback(
    (zeros: '000' | '000000') => {
      tapSound();
      setErrorMsg(null);
      setExpr((prev) => {
        if (justEvaluated) {
          setJustEvaluated(false);
          const base = resultVal !== 0 && Number.isFinite(resultVal) ? String(resultVal) : '1';
          const mult = zeros === '000000' ? 1_000_000 : 1_000;
          return formatExpressionWithCommas(String(Number(base) * mult));
        }
        const trimmed = prev.trimEnd();
        // If empty or ends with non-digit (e.g. operator or "("), insert 1,000 / 1,000,000
        if (!trimmed || !/[0-9]$/.test(trimmed)) {
          return formatExpressionWithCommas(`${prev}1${zeros}`);
        }
        // If trailing number is just "0", turn into "1000" / "1000000"
        if (/(?:^|[^0-9.])0$/.test(trimmed)) {
          return formatExpressionWithCommas(`${trimmed.slice(0, -1)}1${zeros}`);
        }
        return formatExpressionWithCommas(`${prev}${zeros}`);
      });
    },
    [justEvaluated, resultVal, tapSound]
  );

  const handleEvaluate = useCallback(() => {
    if (!expr.trim()) return;
    tapSound();
    const res = evaluateProExpression(expr, { angleMode, ans, memory });
    if (!res.ok) {
      setErrorMsg(res.error || 'Lỗi cú pháp');
      return;
    }
    setErrorMsg(null);
    setResultVal(res.value);
    setAns(res.value);
    setJustEvaluated(true);
    setShowFraction(false);

    const formattedRes = formatCalcNumber(res.value);
    const entry: UtilityCalcHistoryItem = {
      id: `calc-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      expression: expr.trim(),
      result: formattedRes,
      numericResult: res.value,
      timestamp: Date.now(),
    };
    onChangeHistory([entry, ...history].slice(0, 60));
  }, [expr, angleMode, ans, memory, history, onChangeHistory, tapSound]);

  const handleClearAll = useCallback(() => {
    tapSound();
    setExpr('');
    setResultVal(0);
    setErrorMsg(null);
    setJustEvaluated(false);
    setShowFraction(false);
  }, [tapSound]);

  const handleBackspace = useCallback(() => {
    tapSound();
    setErrorMsg(null);
    setJustEvaluated(false);
    setExpr((prev) => {
      // Remove multi-char tokens cleanly if at the end (e.g. "sin(", "sqrt(", "Ans")
      const multi = prev.match(/(asin|acos|atan|sinh|cosh|tanh|sqrt|cbrt|log2|log|ln|sin|cos|tan|abs|ncr|npr|gcd|lcm|mod)\($|Ans$/i);
      const sliced = multi ? prev.slice(0, prev.length - multi[0].length) : prev.slice(0, -1);
      return formatExpressionWithCommas(sliced);
    });
  }, [tapSound]);

  // Global physical keyboard listener when in SCIENTIFIC mode (if not editing another text box)
  useEffect(() => {
    if (mode !== 'SCIENTIFIC') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const active = document.activeElement as HTMLElement | null;
      const isOtherInput =
        active &&
        active !== exprInputRef.current &&
        (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT');
      if (isOtherInput) return;

      if (active === exprInputRef.current) {
        if (e.key === 'Enter' || e.key === '=') {
          e.preventDefault();
          handleEvaluate();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          handleClearAll();
        }
        return;
      }

      if (/^[0-9.]$/.test(e.key)) {
        e.preventDefault();
        appendToken(e.key, false);
      } else if (e.key === '+') {
        e.preventDefault();
        appendToken('+', true);
      } else if (e.key === '-') {
        e.preventDefault();
        appendToken('−', true);
      } else if (e.key === '*') {
        e.preventDefault();
        appendToken('×', true);
      } else if (e.key === '/') {
        e.preventDefault();
        appendToken('÷', true);
      } else if (e.key === '^') {
        e.preventDefault();
        appendToken('^', true);
      } else if (e.key === '(' || e.key === ')' || e.key === '%' || e.key === '!' || e.key === ',') {
        e.preventDefault();
        appendToken(e.key, false);
      } else if (e.key === 'Enter' || e.key === '=') {
        e.preventDefault();
        handleEvaluate();
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleClearAll();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, appendToken, handleEvaluate, handleBackspace, handleClearAll]);

  const handleCopyText = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey((p) => (p === key ? null : p)), 1300);
  };

  // ===== MODE 2: EQUATION SOLVER =====
  const [eqnKind, setEqnKind] = useState<'QUAD' | 'CUBIC' | 'SYS2' | 'SYS3'>('QUAD');
  const [qa, setQa] = useState(1);
  const [qb, setQb] = useState(-5);
  const [qc, setQc] = useState(6);
  const [ca, setCa] = useState(1);
  const [cb, setCb] = useState(-6);
  const [cc, setCc] = useState(11);
  const [cd, setCd] = useState(-6);
  const [s2, setS2] = useState([
    [2, 1, 5],
    [1, -1, 1],
  ]);
  const [s3, setS3] = useState([
    [1, 1, 1, 6],
    [2, -1, 1, 3],
    [1, 2, -1, 2],
  ]);

  const quadSol = useMemo(() => solveQuadratic(qa, qb, qc), [qa, qb, qc]);
  const cubicSol = useMemo(() => solveCubic(ca, cb, cc, cd), [ca, cb, cc, cd]);
  const sys2Sol = useMemo(
    () => solveLinearSystem([[s2[0][0], s2[0][1]], [s2[1][0], s2[1][1]]], [s2[0][2], s2[1][2]]),
    [s2]
  );
  const sys3Sol = useMemo(
    () =>
      solveLinearSystem(
        [
          [s3[0][0], s3[0][1], s3[0][2]],
          [s3[1][0], s3[1][1], s3[1][2]],
          [s3[2][0], s3[2][1], s3[2][2]],
        ],
        [s3[0][3], s3[1][3], s3[2][3]]
      ),
    [s3]
  );

  // ===== MODE 3: PROGRAMMER (BIGINT 8/16/32/64-BIT + BIT FLIPPER) =====
  const [progBits, setProgBits] = useState<8 | 16 | 32 | 64>(32);
  const [progVal, setProgVal] = useState<bigint>(255n);
  const [progBaseInput, setProgBaseInput] = useState<'HEX' | 'DEC' | 'OCT' | 'BIN'>('DEC');
  const [progOpTarget, setProgOpTarget] = useState<string>('15');

  const bitMask = useMemo(() => (1n << BigInt(progBits)) - 1n, [progBits]);
  const maskedProgVal = progVal & bitMask;

  const setProgFromString = (raw: string, radix: 16 | 10 | 8 | 2) => {
    const clean = raw.replace(/\s+/g, '').trim();
    if (!clean) {
      setProgVal(0n);
      return;
    }
    try {
      const prefix = radix === 16 ? '0x' : radix === 8 ? '0o' : radix === 2 ? '0b' : '';
      const parsed = BigInt(`${prefix}${clean}`);
      setProgVal(parsed & bitMask);
    } catch {
      // ignore invalid chars while typing
    }
  };

  const applyBitwise = (op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR') => {
    tapSound();
    let rhs = 0n;
    try {
      rhs = BigInt(progOpTarget.trim() || '0');
    } catch {
      rhs = 0n;
    }
    if (op === 'NOT') setProgVal(~maskedProgVal & bitMask);
    else if (op === 'SHL') setProgVal((maskedProgVal << 1n) & bitMask);
    else if (op === 'SHR') setProgVal((maskedProgVal >> 1n) & bitMask);
    else if (op === 'AND') setProgVal((maskedProgVal & rhs) & bitMask);
    else if (op === 'OR') setProgVal((maskedProgVal | rhs) & bitMask);
    else if (op === 'XOR') setProgVal((maskedProgVal ^ rhs) & bitMask);
  };

  const toggleSingleBit = (bitIdx: number) => {
    tapSound();
    setProgVal((maskedProgVal ^ (1n << BigInt(bitIdx))) & bitMask);
  };

  // ===== MODE 4: FUNCTION GRAPHER & STATISTICS =====
  const [fnList, setFnList] = useState<Array<{ id: string; expr: string; color: string; enabled: boolean }>>([
    { id: 'f1', expr: 'sin(x)', color: '#35e05c', enabled: true },
    { id: 'f2', expr: 'x^2 / 4 - 2', color: '#4dd0e1', enabled: true },
    { id: 'f3', expr: 'cos(2x)', color: '#f0c878', enabled: false },
  ]);
  const [graphRange, setGraphRange] = useState<number>(10); // [-range, +range]
  const [graphHoverX, setGraphHoverX] = useState<number | null>(null);
  const [statsInput, setStatsInput] = useState<string>('8.5, 9.0, 7.5, 8.0, 9.5, 8.8, 7.8, 9.2');

  const statsRes = useMemo(() => computeStatistics(statsInput), [statsInput]);

  // Compute SVG polylines for active functions
  const graphData = useMemo(() => {
    const W = 620;
    const H = 310;
    const xMin = -graphRange;
    const xMax = graphRange;
    const yMin = -(graphRange * (H / W));
    const yMax = graphRange * (H / W);

    const toSvgX = (x: number) => ((x - xMin) / (xMax - xMin)) * W;
    const toSvgY = (y: number) => H - ((y - yMin) / (yMax - yMin)) * H;

    const samples = 240;
    const paths = fnList
      .filter((f) => f.enabled && f.expr.trim())
      .map((f) => {
        const segments: string[] = [];
        let curSeg = '';
        let prevY: number | null = null;

        for (let i = 0; i <= samples; i++) {
          const x = xMin + (i / samples) * (xMax - xMin);
          const ev = evaluateProExpression(f.expr, { angleMode: 'RAD', ans: 0, memory: 0, x });
          if (!ev.ok || !Number.isFinite(ev.value) || Math.abs(ev.value) > yMax * 5) {
            if (curSeg) {
              segments.push(curSeg);
              curSeg = '';
            }
            prevY = null;
            continue;
          }
          // Break asymptotes (e.g. tan(x), 1/x)
          if (prevY !== null && Math.abs(ev.value - prevY) > (yMax - yMin) * 1.2) {
            if (curSeg) {
              segments.push(curSeg);
              curSeg = '';
            }
          }
          const sx = toSvgX(x).toFixed(1);
          const sy = toSvgY(ev.value).toFixed(1);
          curSeg += curSeg ? ` L${sx},${sy}` : `M${sx},${sy}`;
          prevY = ev.value;
        }
        if (curSeg) segments.push(curSeg);
        return { ...f, segments };
      });

    return { W, H, xMin, xMax, yMin, yMax, toSvgX, toSvgY, paths };
  }, [fnList, graphRange]);

  const hoverEvalPoints = useMemo(() => {
    if (graphHoverX === null) return [];
    return fnList
      .filter((f) => f.enabled && f.expr.trim())
      .map((f) => {
        const ev = evaluateProExpression(f.expr, {
          angleMode: 'RAD',
          ans: 0,
          memory: 0,
          x: graphHoverX,
        });
        return { ...f, ok: ev.ok, y: ev.value };
      });
  }, [fnList, graphHoverX]);

  const displayMainStr = useMemo(() => {
    if (errorMsg) return errorMsg;
    if (showFraction && fractionObj) {
      return `${fractionObj.num} / ${fractionObj.den}`;
    }
    return formatCalcNumber(displayedNumber);
  }, [errorMsg, showFraction, fractionObj, displayedNumber]);

  const renderScientificMode = () => (
    <div className="pcalc-sci-layout">
      {/* Left: Pro Calculator Body */}
      <div className="pcalc-chassis">
        {/* Top Bezel Controls */}
        <div className="pcalc-bezel-bar">
          <div className="pcalc-bezel-group">
            {(['DEG', 'RAD', 'GRAD'] as CalcAngleMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`pcalc-bezel-pill ${angleMode === m ? 'is-active' : ''}`}
                onClick={() => {
                  tapSound();
                  setAngleMode(m);
                }}
              >
                {m}
              </button>
            ))}
          </div>

          <div className="pcalc-bezel-group">
            <button
              type="button"
              className={`pcalc-bezel-pill ${showFraction ? 'is-gold' : ''}`}
              disabled={!fractionObj}
              onClick={() => {
                tapSound();
                setShowFraction((v) => !v);
              }}
              title="Đổi qua lại Phân số chính xác ↔ Số thập phân (như nút S⇔D Casio)"
            >
              S⇔D
            </button>
            <button
              type="button"
              className={`pcalc-bezel-pill ${!compactPad ? 'is-active' : ''}`}
              onClick={() => setCompactPad((v) => !v)}
              title="Chuyển giữa chế độ Khoa Học đầy đủ và Cơ Bản gọn"
            >
              {compactPad ? 'Mở Khoa Học' : 'Gọn'}
            </button>
            <button
              type="button"
              className="pcalc-bezel-pill"
              onClick={() => setClickSound((v) => !v)}
              title={clickSound ? 'Tắt tiếng bấm phím' : 'Bật tiếng bấm phím'}
            >
              {clickSound ? <Volume2 size={13} /> : <VolumeX size={13} />}
            </button>
          </div>
        </div>

        {/* High-Contrast Dual-Line Pro LCD Screen */}
        <div className="pcalc-screen">
          <div className="pcalc-screen-status">
            <span className="pcalc-tag-badge">{angleMode}</span>
            {shift2nd && <span className="pcalc-tag-badge is-shift">2nd SHIFT</span>}
            {memory !== 0 && (
              <span className="pcalc-tag-badge is-mem">M = {formatCalcNumber(memory)}</span>
            )}
            {ans !== 0 && (
              <span className="pcalc-tag-badge">Ans = {formatCalcNumber(ans)}</span>
            )}
            {fractionObj && !showFraction && (
              <span className="pcalc-tag-badge is-frac">
                = {fractionObj.num}/{fractionObj.den}
              </span>
            )}
          </div>

          {/* Direct Editable Expression Input (Supports Live 12,000,000 Separators + Pasting!) */}
          <input
            ref={exprInputRef}
            type="text"
            className="pcalc-expr-input"
            value={expr}
            onChange={(e) => {
              const el = e.target;
              const raw = el.value;
              const caret = el.selectionStart ?? raw.length;
              const nonCommaBeforeCaret = raw.slice(0, caret).replace(/(?<=\d),(?=\d)/g, '').length;
              const formatted = formatExpressionWithCommas(raw);
              setJustEvaluated(false);
              setErrorMsg(null);
              setExpr(formatted);
              window.requestAnimationFrame(() => {
                const target = exprInputRef.current;
                if (!target || document.activeElement !== target) return;
                let seen = 0;
                let pos = formatted.length;
                for (let i = 0; i < formatted.length; i++) {
                  const isThousandComma =
                    formatted[i] === ',' && i > 0 && /\d/.test(formatted[i - 1]) && /\d/.test(formatted[i + 1] || '');
                  if (!isThousandComma) seen++;
                  if (seen >= nonCommaBeforeCaret) {
                    pos = i + 1;
                    break;
                  }
                }
                if (nonCommaBeforeCaret === 0) pos = 0;
                target.setSelectionRange(pos, pos);
              });
            }}
            placeholder="Nhập biểu thức (VD: 12,000,000 + 3,500,000 hoặc 2sin(30))..."
            spellCheck={false}
          />

          <div className="pcalc-result-row">
            <button
              type="button"
              className="pcalc-copy-btn"
              onClick={() => handleCopyText('main', displayMainStr)}
              title="Copy kết quả"
            >
              {copiedKey === 'main' ? <Check size={14} color="#35e05c" /> : <Copy size={14} />}
            </button>
            <div className={`pcalc-result-main ${errorMsg ? 'is-err' : justEvaluated ? 'is-final' : 'is-preview'}`}>
              {!justEvaluated && expr.trim() && !errorMsg && <span className="pcalc-eq-hint">=</span>}
              <span>{displayMainStr}</span>
            </div>
          </div>
        </div>

        {/* Memory Register Strip (MC MR M+ M- MS) */}
        <div className="pcalc-mem-bar">
          <button
            type="button"
            className="pcalc-mem-btn"
            onClick={() => {
              tapSound();
              setMemory(0);
            }}
            title="Xóa bộ nhớ M (Memory Clear)"
          >
            MC
          </button>
          <button
            type="button"
            className="pcalc-mem-btn"
            onClick={() => appendToken('M', false)}
            title="Gọi giá trị bộ nhớ M (Memory Recall)"
          >
            MR
          </button>
          <button
            type="button"
            className="pcalc-mem-btn"
            onClick={() => {
              tapSound();
              if (Number.isFinite(displayedNumber)) setMemory((m) => m + displayedNumber);
            }}
            title="Cộng kết quả hiện tại vào M"
          >
            M+
          </button>
          <button
            type="button"
            className="pcalc-mem-btn"
            onClick={() => {
              tapSound();
              if (Number.isFinite(displayedNumber)) setMemory((m) => m - displayedNumber);
            }}
            title="Trừ kết quả hiện tại khỏi M"
          >
            M−
          </button>
          <button
            type="button"
            className="pcalc-mem-btn"
            onClick={() => {
              tapSound();
              if (Number.isFinite(displayedNumber)) setMemory(displayedNumber);
            }}
            title="Lưu kết quả hiện tại vào M (Memory Store)"
          >
            MS
          </button>
        </div>

        {/* Quick Money / Large Number Zero Shortcuts (000 = Nghìn, 000000 = Triệu) */}
        <div className="pcalc-zero-strip">
          <span className="pcalc-zero-label">Nhập nhanh số lớn:</span>
          <div className="pcalc-zero-actions">
            <button
              type="button"
              className="pcalc-zero-btn"
              onClick={() => appendQuickZeros('000')}
              title="Thêm nhanh 3 số 0 (Nghìn — VD: gõ 12 → bấm 000 → 12,000)"
            >
              +000 <span>(Nghìn)</span>
            </button>
            <button
              type="button"
              className="pcalc-zero-btn is-mil"
              onClick={() => appendQuickZeros('000000')}
              title="Thêm nhanh 6 số 0 (Triệu — VD: gõ 12 → bấm 000000 → 12,000,000)"
            >
              +000,000 <span>(Triệu)</span>
            </button>
          </div>
        </div>

        {/* Scientific Function Matrix (Casio fx-580 Grade!) */}
        {!compactPad && (
          <div className="pcalc-sci-keys">
            <button
              type="button"
              className={`pcalc-key is-shift ${shift2nd ? 'is-active' : ''}`}
              onClick={() => {
                tapSound();
                setShift2nd((v) => !v);
              }}
            >
              2nd
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'asin(' : 'sin(')}
            >
              {shift2nd ? 'sin⁻¹' : 'sin'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'acos(' : 'cos(')}
            >
              {shift2nd ? 'cos⁻¹' : 'cos'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'atan(' : 'tan(')}
            >
              {shift2nd ? 'tan⁻¹' : 'tan'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? '10^' : 'log(')}
            >
              {shift2nd ? '10ˣ' : 'log'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'exp(' : 'ln(')}
            >
              {shift2nd ? 'eˣ' : 'ln'}
            </button>

            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? '³' : '²', true)}
            >
              {shift2nd ? 'x³' : 'x²'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'root(' : '^', !shift2nd)}
            >
              {shift2nd ? 'ⁿ√x' : 'xʸ'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? '∛(' : '√(')}
            >
              {shift2nd ? '∛x' : '√x'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'npr(' : 'ncr(')}
            >
              {shift2nd ? 'nPr' : 'nCr'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'abs(' : '!', !shift2nd)}
            >
              {shift2nd ? '|x|' : 'n!'}
            </button>
            <button
              type="button"
              className="pcalc-key is-fn"
              onClick={() => appendToken(shift2nd ? 'mod(' : '1÷(')}
            >
              {shift2nd ? 'mod' : '1/x'}
            </button>

            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken('(')}>
              (
            </button>
            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken(')')}>
              )
            </button>
            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken(', ')}>
              ,
            </button>
            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken('π')}>
              π
            </button>
            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken('e')}>
              e
            </button>
            <button type="button" className="pcalc-key is-fn" onClick={() => appendToken('Ans')}>
              Ans
            </button>
          </div>
        )}

        {/* Primary Tactile Numpad & Operators */}
        <div className="pcalc-main-keys">
          <button type="button" className="pcalc-key is-danger" onClick={handleClearAll}>
            AC
          </button>
          <button type="button" className="pcalc-key is-util" onClick={handleBackspace}>
            <Delete size={18} />
          </button>
          <button type="button" className="pcalc-key is-util" onClick={() => appendToken('%', true)}>
            %
          </button>
          <button type="button" className="pcalc-key is-op" onClick={() => appendToken('÷', true)}>
            ÷
          </button>

          {['7', '8', '9'].map((d) => (
            <button key={d} type="button" className="pcalc-key is-num" onClick={() => appendToken(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="pcalc-key is-op" onClick={() => appendToken('×', true)}>
            ×
          </button>

          {['4', '5', '6'].map((d) => (
            <button key={d} type="button" className="pcalc-key is-num" onClick={() => appendToken(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="pcalc-key is-op" onClick={() => appendToken('−', true)}>
            −
          </button>

          {['1', '2', '3'].map((d) => (
            <button key={d} type="button" className="pcalc-key is-num" onClick={() => appendToken(d)}>
              {d}
            </button>
          ))}
          <button type="button" className="pcalc-key is-op" onClick={() => appendToken('+', true)}>
            +
          </button>

          <button
            type="button"
            className="pcalc-key is-num"
            onClick={() => {
              tapSound();
              setExpr((prev) => {
                if (!prev) return '-';
                if (prev.startsWith('-')) return prev.slice(1);
                return `-(${prev})`;
              });
            }}
          >
            +/−
          </button>
          <button type="button" className="pcalc-key is-num" onClick={() => appendToken('0')}>
            0
          </button>
          <button type="button" className="pcalc-key is-num" onClick={() => appendToken('.')}>
            .
          </button>
          <button type="button" className="pcalc-key is-equals" onClick={handleEvaluate}>
            =
          </button>
        </div>
      </div>

      {/* Right: Persistent Interactive History Tape */}
      <div className="ut-card pcalc-tape-panel">
        <div className="pcalc-tape-head">
          <strong style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#f6f4ee', fontSize: 14.5 }}>
            <History size={16} color="#4bf070" /> Băng Lịch Sử Tính Toán ({history.length})
          </strong>
          {history.length > 0 && (
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className="ut-mini-chip"
                onClick={() =>
                  handleCopyText(
                    'tape',
                    history
                      .map((h) => `${h.note ? `[${h.note}] ` : ''}${h.expression} = ${h.result}`)
                      .join('\n')
                  )
                }
              >
                {copiedKey === 'tape' ? <Check size={12} color="#4bf070" /> : <Copy size={12} />} Copy
              </button>
              <button
                type="button"
                className="ut-mini-chip"
                onClick={() => onChangeHistory([])}
                title="Xóa toàn bộ lịch sử"
              >
                <Trash2 size={12} /> Xóa
              </button>
            </div>
          )}
        </div>

        <p className="ut-muted-hint" style={{ margin: '0 0 10px', fontSize: 12 }}>
          Bấm biểu thức để sửa lại • Bấm kết quả để chèn tiếp vào công thức • Có thể ghi chú tên từng phép tính!
        </p>

        <div className="pcalc-tape-list">
          {history.length === 0 ? (
            <div className="pcalc-tape-empty">
              <Calculator size={32} opacity={0.3} />
              <span>Chưa có phép tính nào. Nhập trực tiếp bằng bàn phím máy tính hoặc bấm nút!</span>
            </div>
          ) : (
            history.map((item) => (
              <div key={item.id} className="pcalc-tape-row">
                <input
                  type="text"
                  className="pcalc-tape-note"
                  placeholder="Ghi chú phép tính (VD: Tiền hàng)..."
                  value={item.note || ''}
                  onChange={(e) =>
                    onChangeHistory(
                      history.map((h) => (h.id === item.id ? { ...h, note: e.target.value } : h))
                    )
                  }
                />
                <button
                  type="button"
                  className="pcalc-tape-expr"
                  onClick={() => {
                    tapSound();
                    setExpr(item.expression);
                    setJustEvaluated(false);
                  }}
                  title="Bấm để nạp lại biểu thức này"
                >
                  {item.expression}
                </button>
                <div className="pcalc-tape-bottom">
                  <button
                    type="button"
                    className="pcalc-tape-res"
                    onClick={() => appendToken(String(item.numericResult))}
                    title="Bấm để chèn số kết quả này vào phép tính đang gõ"
                  >
                    = {item.result}
                  </button>
                  <button
                    type="button"
                    className="ut-icon-tiny"
                    onClick={() => onChangeHistory(history.filter((h) => h.id !== item.id))}
                    title="Xóa dòng này"
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );

  const renderEquationMode = () => (
    <div className="ut-card">
      <div className="ut-chip-bar" style={{ marginBottom: 16 }}>
        {(
          [
            ['QUAD', 'ax² + bx + c = 0 (Bậc 2)'],
            ['CUBIC', 'ax³ + bx² + cx + d = 0 (Bậc 3)'],
            ['SYS2', 'Hệ PT 2 Ẩn (x, y)'],
            ['SYS3', 'Hệ PT 3 Ẩn (x, y, z)'],
          ] as const
        ).map(([k, lbl]) => (
          <button
            key={k}
            type="button"
            className={`ut-cat-chip ${eqnKind === k ? 'is-active' : ''}`}
            onClick={() => setEqnKind(k)}
          >
            {lbl}
          </button>
        ))}
      </div>

      {eqnKind === 'QUAD' && (
        <div className="ut-split-2">
          <div>
            <h4 className="ut-section-title">📐 Nhập hệ số: ax² + bx + c = 0</h4>
            <div className="ut-grid-3">
              <div>
                <label className="zen-label">Hệ số a</label>
                <SmartNumberInput value={qa} onChange={setQa} allowDecimal allowNegative formatThousands={false} />
              </div>
              <div>
                <label className="zen-label">Hệ số b</label>
                <SmartNumberInput value={qb} onChange={setQb} allowDecimal allowNegative formatThousands={false} />
              </div>
              <div>
                <label className="zen-label">Hệ số c</label>
                <SmartNumberInput value={qc} onChange={setQc} allowDecimal allowNegative formatThousands={false} />
              </div>
            </div>
          </div>
          <div className="pcalc-eqn-result-box">
            <div className="pcalc-eqn-summary">{quadSol.summary}</div>
            {quadSol.roots.map((r, i) => (
              <div key={i} className="pcalc-eqn-root">
                {r}
              </div>
            ))}
            {quadSol.vertex && (
              <div className="ut-muted-hint" style={{ marginTop: 8 }}>
                Đỉnh Parabol I(x₀, y₀) = ({formatCalcNumber(quadSol.vertex.x)}, {formatCalcNumber(quadSol.vertex.y)})
              </div>
            )}
          </div>
        </div>
      )}

      {eqnKind === 'CUBIC' && (
        <div className="ut-split-2">
          <div>
            <h4 className="ut-section-title">📐 Nhập hệ số: ax³ + bx² + cx + d = 0</h4>
            <div className="ut-grid-4">
              <div>
                <label className="zen-label">a</label>
                <SmartNumberInput value={ca} onChange={setCa} allowDecimal allowNegative formatThousands={false} />
              </div>
              <div>
                <label className="zen-label">b</label>
                <SmartNumberInput value={cb} onChange={setCb} allowDecimal allowNegative formatThousands={false} />
              </div>
              <div>
                <label className="zen-label">c</label>
                <SmartNumberInput value={cc} onChange={setCc} allowDecimal allowNegative formatThousands={false} />
              </div>
              <div>
                <label className="zen-label">d</label>
                <SmartNumberInput value={cd} onChange={setCd} allowDecimal allowNegative formatThousands={false} />
              </div>
            </div>
          </div>
          <div className="pcalc-eqn-result-box">
            <div className="pcalc-eqn-summary">{cubicSol.summary}</div>
            {cubicSol.roots.map((r, i) => (
              <div key={i} className="pcalc-eqn-root">
                {r}
              </div>
            ))}
          </div>
        </div>
      )}

      {eqnKind === 'SYS2' && (
        <div className="ut-split-2">
          <div className="ut-col-stack">
            <h4 className="ut-section-title" style={{ margin: 0 }}>
              📐 Hệ phương trình 2 ẩn (a₁x + b₁y = c₁)
            </h4>
            {[0, 1].map((row) => (
              <div key={row} className="pcalc-sys-row">
                <SmartNumberInput
                  value={s2[row][0]}
                  allowDecimal
                  allowNegative
                  formatThousands={false}
                  onChange={(v) => setS2((prev) => prev.map((r, ri) => (ri === row ? [v, r[1], r[2]] : r)))}
                />
                <span>x +</span>
                <SmartNumberInput
                  value={s2[row][1]}
                  allowDecimal
                  allowNegative
                  formatThousands={false}
                  onChange={(v) => setS2((prev) => prev.map((r, ri) => (ri === row ? [r[0], v, r[2]] : r)))}
                />
                <span>y =</span>
                <SmartNumberInput
                  value={s2[row][2]}
                  allowDecimal
                  allowNegative
                  formatThousands={false}
                  onChange={(v) => setS2((prev) => prev.map((r, ri) => (ri === row ? [r[0], r[1], v] : r)))}
                />
              </div>
            ))}
          </div>
          <div className="pcalc-eqn-result-box">
            <div className="pcalc-eqn-summary">{sys2Sol.summary}</div>
            {sys2Sol.formatted?.map((f, i) => (
              <div key={i} className="pcalc-eqn-root">
                {f}
              </div>
            ))}
          </div>
        </div>
      )}

      {eqnKind === 'SYS3' && (
        <div className="ut-split-2">
          <div className="ut-col-stack">
            <h4 className="ut-section-title" style={{ margin: 0 }}>
              📐 Hệ phương trình 3 ẩn (ax + by + cz = d)
            </h4>
            {[0, 1, 2].map((row) => (
              <div key={row} className="pcalc-sys-row is-3">
                {[0, 1, 2, 3].map((col) => (
                  <React.Fragment key={col}>
                    <SmartNumberInput
                      value={s3[row][col]}
                      allowDecimal
                      allowNegative
                      formatThousands={false}
                      onChange={(v) =>
                        setS3((prev) =>
                          prev.map((r, ri) =>
                            ri === row ? r.map((old, ci) => (ci === col ? v : old)) : r
                          )
                        )
                      }
                    />
                    {col === 0 && <span>x+</span>}
                    {col === 1 && <span>y+</span>}
                    {col === 2 && <span>z=</span>}
                  </React.Fragment>
                ))}
              </div>
            ))}
          </div>
          <div className="pcalc-eqn-result-box">
            <div className="pcalc-eqn-summary">{sys3Sol.summary}</div>
            {sys3Sol.formatted?.map((f, i) => (
              <div key={i} className="pcalc-eqn-root">
                {f}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const renderProgrammerMode = () => {
    const hexStr = maskedProgVal.toString(16).toUpperCase();
    const decStr = maskedProgVal.toString(10);
    const octStr = maskedProgVal.toString(8);
    const binRaw = maskedProgVal.toString(2);
    const binGrouped = binRaw.padStart(Math.ceil(binRaw.length / 4) * 4, '0').replace(/(.{4})/g, '$1 ').trim();

    const displayBitCount = Math.min(progBits, 32);

    return (
      <div className="ut-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
          <h4 className="ut-section-title" style={{ margin: 0 }}>
            💻 Máy Tính Lập Trình Viên (BigInt Không Tràn Số)
          </h4>
          <div className="ut-chip-bar">
            {([8, 16, 32, 64] as const).map((b) => (
              <button
                key={b}
                type="button"
                className={`ut-mini-chip ${progBits === b ? 'is-active' : ''}`}
                onClick={() => setProgBits(b)}
              >
                {b}-bit
              </button>
            ))}
            <button type="button" className="ut-mini-chip" onClick={() => setProgVal(0n)}>
              Clear (0)
            </button>
          </div>
        </div>

        {/* Simultaneous 4-Base Live Editor */}
        <div className="pcalc-base-rows">
          {(
            [
              { id: 'HEX', label: 'HEX (16)', radix: 16 as const, val: hexStr },
              { id: 'DEC', label: 'DEC (10)', radix: 10 as const, val: decStr },
              { id: 'OCT', label: 'OCT (8)', radix: 8 as const, val: octStr },
              { id: 'BIN', label: 'BIN (2)', radix: 2 as const, val: binGrouped },
            ] as const
          ).map((row) => (
            <div
              key={row.id}
              className={`pcalc-base-row ${progBaseInput === row.id ? 'is-active' : ''}`}
              onClick={() => setProgBaseInput(row.id)}
            >
              <span className="pcalc-base-tag">{row.label}</span>
              <input
                type="text"
                className="pcalc-base-input"
                value={row.val}
                onChange={(e) => setProgFromString(e.target.value, row.radix)}
                spellCheck={false}
              />
              <button
                type="button"
                className="ut-icon-tiny"
                onClick={(e) => {
                  e.stopPropagation();
                  handleCopyText(row.id, row.val.replace(/\s+/g, ''));
                }}
              >
                {copiedKey === row.id ? <Check size={13} color="#4bf070" /> : <Copy size={13} />}
              </button>
            </div>
          ))}
        </div>

        {/* Bitwise Operators Strip */}
        <div className="pcalc-bitwise-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span className="ut-muted-hint">Toán hạng B (DEC):</span>
            <input
              type="text"
              className="zen-input"
              style={{ width: 110, padding: '6px 10px' }}
              value={progOpTarget}
              onChange={(e) => setProgOpTarget(e.target.value.replace(/[^0-9]/g, ''))}
            />
          </div>
          <div className="ut-chip-bar">
            {(['AND', 'OR', 'XOR', 'NOT', 'SHL', 'SHR'] as const).map((op) => (
              <button
                key={op}
                type="button"
                className="ut-cat-chip"
                onClick={() => applyBitwise(op)}
              >
                {op === 'SHL' ? '<< 1' : op === 'SHR' ? '>> 1' : op}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Bit Flipper Grid */}
        <div style={{ marginTop: 16 }}>
          <span className="ut-field-label" style={{ display: 'block', marginBottom: 8 }}>
            🎛️ Bảng Đảo Bit Trực Tiếp ({displayBitCount} bit thấp — Bấm từng bit để lật 0 ↔ 1):
          </span>
          <div className="pcalc-bit-grid">
            {Array.from({ length: displayBitCount }, (_, idx) => {
              const bitPos = displayBitCount - 1 - idx;
              const isOn = ((maskedProgVal >> BigInt(bitPos)) & 1n) === 1n;
              return (
                <button
                  key={bitPos}
                  type="button"
                  className={`pcalc-bit-cell ${isOn ? 'is-on' : ''}`}
                  onClick={() => toggleSingleBit(bitPos)}
                  title={`Bit ${bitPos} (2^${bitPos} = ${(1n << BigInt(bitPos)).toString()})`}
                >
                  <strong>{isOn ? '1' : '0'}</strong>
                  <span>{bitPos}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  };

  const renderGraphAndStatsMode = () => (
    <div className="ut-col-stack">
      <div className="ut-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h4 className="ut-section-title" style={{ margin: 0 }}>
            📈 Vẽ Đồ Thị Hàm Số Tương Tác y = f(x) (Radian)
          </h4>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => setGraphRange((r) => Math.max(2, Math.round(r * 0.65)))}
              title="Phóng to"
            >
              <ZoomIn size={13} /> Phóng to
            </button>
            <button
              type="button"
              className="ut-mini-chip"
              onClick={() => setGraphRange((r) => Math.min(100, Math.round(r * 1.5)))}
              title="Thu nhỏ"
            >
              <ZoomOut size={13} /> Thu nhỏ
            </button>
            <button type="button" className="ut-mini-chip" onClick={() => setGraphRange(10)}>
              ±10
            </button>
          </div>
        </div>

        <div className="ut-grid-3" style={{ marginBottom: 14 }}>
          {fnList.map((f, idx) => (
            <div key={f.id} className="pcalc-fn-input-card" style={{ borderColor: f.enabled ? `${f.color}88` : undefined }}>
              <label className="ut-check-row" style={{ marginBottom: 6 }}>
                <input
                  type="checkbox"
                  checked={f.enabled}
                  onChange={(e) =>
                    setFnList((prev) =>
                      prev.map((x) => (x.id === f.id ? { ...x, enabled: e.target.checked } : x))
                    )
                  }
                />
                <span style={{ color: f.color, fontWeight: 800 }}>y{idx + 1}(x) =</span>
              </label>
              <input
                type="text"
                className="zen-input"
                value={f.expr}
                onChange={(e) =>
                  setFnList((prev) =>
                    prev.map((x) => (x.id === f.id ? { ...x, expr: e.target.value } : x))
                  )
                }
                placeholder="VD: sin(x), x^2 - 3, ln(x)..."
              />
            </div>
          ))}
        </div>

        <div className="pcalc-graph-stage">
          <svg
            viewBox={`0 0 ${graphData.W} ${graphData.H}`}
            className="pcalc-graph-svg"
            onMouseMove={(e) => {
              const rect = e.currentTarget.getBoundingClientRect();
              const rel = (e.clientX - rect.left) / rect.width;
              setGraphHoverX(graphData.xMin + rel * (graphData.xMax - graphData.xMin));
            }}
            onMouseLeave={() => setGraphHoverX(null)}
          >
            {/* Grid Lines */}
            {Array.from({ length: 11 }, (_, i) => {
              const xVal = graphData.xMin + (i / 10) * (graphData.xMax - graphData.xMin);
              const sx = graphData.toSvgX(xVal);
              return (
                <line
                  key={`gx-${i}`}
                  x1={sx}
                  x2={sx}
                  y1={0}
                  y2={graphData.H}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              );
            })}
            {Array.from({ length: 7 }, (_, i) => {
              const yVal = graphData.yMin + (i / 6) * (graphData.yMax - graphData.yMin);
              const sy = graphData.toSvgY(yVal);
              return (
                <line
                  key={`gy-${i}`}
                  x1={0}
                  x2={graphData.W}
                  y1={sy}
                  y2={sy}
                  stroke="rgba(255,255,255,0.06)"
                  strokeWidth="1"
                />
              );
            })}

            {/* X & Y Axes */}
            <line
              x1={0}
              x2={graphData.W}
              y1={graphData.toSvgY(0)}
              y2={graphData.toSvgY(0)}
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="1.4"
            />
            <line
              x1={graphData.toSvgX(0)}
              x2={graphData.toSvgX(0)}
              y1={0}
              y2={graphData.H}
              stroke="rgba(255,255,255,0.32)"
              strokeWidth="1.4"
            />

            {/* Curves */}
            {graphData.paths.map((p) =>
              p.segments.map((d, si) => (
                <path
                  key={`${p.id}-${si}`}
                  d={d}
                  fill="none"
                  stroke={p.color}
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              ))
            )}

            {/* Interactive Hover Crosshair */}
            {graphHoverX !== null && (
              <>
                <line
                  x1={graphData.toSvgX(graphHoverX)}
                  x2={graphData.toSvgX(graphHoverX)}
                  y1={0}
                  y2={graphData.H}
                  stroke="rgba(255,255,255,0.35)"
                  strokeDasharray="4 4"
                />
                {hoverEvalPoints.map((pt) =>
                  pt.ok && Number.isFinite(pt.y) ? (
                    <circle
                      key={pt.id}
                      cx={graphData.toSvgX(graphHoverX)}
                      cy={graphData.toSvgY(pt.y)}
                      r="5"
                      fill={pt.color}
                      stroke="#fff"
                      strokeWidth="1.5"
                    />
                  ) : null
                )}
              </>
            )}
          </svg>

          <div className="pcalc-graph-readout">
            {graphHoverX !== null ? (
              <>
                <strong>x = {graphHoverX.toFixed(2)}</strong>
                {hoverEvalPoints.map((pt) => (
                  <span key={pt.id} style={{ color: pt.color }}>
                    • {pt.expr} = {pt.ok ? formatCalcNumber(pt.y) : 'N/A'}
                  </span>
                ))}
              </>
            ) : (
              <span className="ut-muted-hint">
                Rê chuột lên đồ thị để đọc tọa độ chính xác (x, y) của các hàm số • Khung x ∈ [−{graphRange}, +{graphRange}]
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Statistics Analyzer */}
      <div className="ut-card">
        <h4 className="ut-section-title">📊 Phân Tích Thống Kê Nhanh Dãy Số</h4>
        <div className="ut-split-2">
          <div>
            <label className="zen-label">Dán dãy số (cách nhau dấu phẩy, khoảng trắng hoặc xuống dòng):</label>
            <textarea
              className="zen-input"
              rows={4}
              value={statsInput}
              onChange={(e) => setStatsInput(e.target.value)}
            />
          </div>
          {statsRes && (
            <div className="ut-kpi-grid">
              <div className="ut-kpi-box is-green">
                <span>Trung bình (x̄) • n = {statsRes.count}</span>
                <strong>{formatCalcNumber(statsRes.mean)}</strong>
              </div>
              <div className="ut-kpi-box is-highlight">
                <span>Tổng (Σx)</span>
                <strong>{formatCalcNumber(statsRes.sum)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>Trung vị (Median)</span>
                <strong>{formatCalcNumber(statsRes.median)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>Min / Max</span>
                <strong>
                  {formatCalcNumber(statsRes.min)} / {formatCalcNumber(statsRes.max)}
                </strong>
              </div>
              <div className="ut-kpi-box">
                <span>Độ lệch chuẩn mẫu (s)</span>
                <strong>{formatCalcNumber(statsRes.sampleStdDev)}</strong>
              </div>
              <div className="ut-kpi-box">
                <span>Độ lệch chuẩn tổng thể (σ)</span>
                <strong>{formatCalcNumber(statsRes.popStdDev)}</strong>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${mode === 'SCIENTIFIC' ? 'is-active' : ''}`}
          onClick={() => setMode('SCIENTIFIC')}
        >
          <Calculator size={15} /> Khoa Học &amp; Tiêu Chuẩn (Casio Pro)
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${mode === 'EQUATION' ? 'is-active' : ''}`}
          onClick={() => setMode('EQUATION')}
        >
          <Sigma size={15} /> Giải Phương Trình &amp; Hệ PT
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${mode === 'PROGRAMMER' ? 'is-active' : ''}`}
          onClick={() => setMode('PROGRAMMER')}
        >
          <Binary size={15} /> Lập Trình Viên (HEX/BIN/Bit)
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${mode === 'GRAPH_STATS' ? 'is-active' : ''}`}
          onClick={() => setMode('GRAPH_STATS')}
        >
          <Activity size={15} /> Đồ Thị Hàm Số &amp; Thống Kê
        </button>
      </div>

      {mode === 'SCIENTIFIC' && renderScientificMode()}
      {mode === 'EQUATION' && renderEquationMode()}
      {mode === 'PROGRAMMER' && renderProgrammerMode()}
      {mode === 'GRAPH_STATS' && renderGraphAndStatsMode()}
    </div>
  );
};
