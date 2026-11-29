import React, { useMemo, useRef, useState } from 'react';
import { Dices, RotateCw, Shuffle, Sparkles } from 'lucide-react';
import { soundEngine } from '../../utils/soundEngine';

interface DecisionWheelToolProps {
  options: string[];
  onChangeOptions: (next: string[]) => void;
}

const SLICE_COLORS = [
  '#2e7d32',
  '#1565c0',
  '#6a1b9a',
  '#c62828',
  '#ef6c00',
  '#00838f',
  '#ad1457',
  '#283593',
  '#558b2f',
  '#4527a0',
];

const QUICK_PRESETS = [
  { label: '🍜 Hôm nay ăn gì?', items: ['Cơm tấm', 'Phở bò', 'Bún chả', 'Bánh mì', 'Cơm gà', 'Lẩu / Nướng'] },
  {
    label: '📚 Học / Làm gì trước?',
    items: ['Luyện nghe Tiếng Trung', 'Học 30 từ vựng HSK', 'Công phá việc khó nhất', 'Đọc sách 20 phút'],
  },
  {
    label: '⚡ Nghỉ giải lao 5p',
    items: ['Uống 1 cốc nước', 'Nhìn xa nghỉ mắt', 'Giãn cơ cổ vai gáy', 'Thở 4-4-4-4', 'Đi lại quanh phòng'],
  },
  { label: '✅ Có hay Không?', items: ['CHỐT LÀM NGAY ✅', 'BỎ QUA ❌', 'LÀM LUÔN ĐI 🔥', 'ĐỂ SAU ⏳'] },
];

export const DecisionWheelTool: React.FC<DecisionWheelToolProps> = ({
  options,
  onChangeOptions,
}) => {
  const [rawText, setRawText] = useState(options.join('\n'));
  const [rotationDeg, setRotationDeg] = useState(0);
  const [isSpinning, setIsSpinning] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [removeWinnerNext, setRemoveWinnerNext] = useState(false);
  const [history, setHistory] = useState<string[]>([]);

  // Coin & Random number bonus widgets
  const [coinResult, setCoinResult] = useState<string | null>(null);
  const [randMin, setRandMin] = useState(1);
  const [randMax, setRandMax] = useState(100);
  const [randResult, setRandResult] = useState<number | null>(null);

  const rafRef = useRef<number | null>(null);

  const cleanOptions = useMemo(
    () =>
      rawText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    [rawText]
  );

  const syncText = (nextLines: string[]) => {
    setRawText(nextLines.join('\n'));
    onChangeOptions(nextLines);
  };

  const handleSpin = () => {
    if (isSpinning || cleanOptions.length < 2) return;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);

    let activeList = cleanOptions;
    if (removeWinnerNext && winner && cleanOptions.length > 2) {
      activeList = cleanOptions.filter((o) => o !== winner);
      syncText(activeList);
    }

    setIsSpinning(true);
    setWinner(null);

    const startRot = rotationDeg;
    const extraSpins = 360 * (5 + Math.floor(Math.random() * 4)) + Math.random() * 360;
    const targetRot = startRot + extraSpins;
    const durationMs = 3800;
    const startTs = performance.now();
    const sliceAngle = 360 / activeList.length;
    let lastTickSlice = -1;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTs) / durationMs);
      // Smooth cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3.3);
      const cur = startRot + extraSpins * eased;
      setRotationDeg(cur);

      const curSlice = Math.floor((((360 - (cur % 360)) + 360) % 360) / sliceAngle);
      if (curSlice !== lastTickSlice) {
        lastTickSlice = curSlice;
        soundEngine.playWoodenFish(0.22);
      }

      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        setIsSpinning(false);
        // Pointer is at top (12 o'clock = 270deg in standard SVG circle coordinates, our slice 0 starts at -90deg!)
        const norm = ((360 - (targetRot % 360)) + 360) % 360;
        const winIdx = Math.floor(norm / sliceAngle) % activeList.length;
        const winItem = activeList[winIdx];
        setWinner(winItem);
        setHistory((prev) => [winItem, ...prev].slice(0, 8));
        soundEngine.playTempleBell(0.75);
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  };

  const renderWheelSlices = () => {
    const n = Math.max(2, cleanOptions.length);
    const r = 155;
    const cx = 170;
    const cy = 170;
    const step = (2 * Math.PI) / n;

    return cleanOptions.map((label, idx) => {
      const startAng = -Math.PI / 2 + idx * step;
      const endAng = startAng + step;
      const x1 = cx + r * Math.cos(startAng);
      const y1 = cy + r * Math.sin(startAng);
      const x2 = cx + r * Math.cos(endAng);
      const y2 = cy + r * Math.sin(endAng);
      const largeArc = step > Math.PI ? 1 : 0;
      const d = `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;

      const midAng = startAng + step / 2;
      const midDeg = (midAng * 180) / Math.PI;
      const tx = cx + r * 0.62 * Math.cos(midAng);
      const ty = cy + r * 0.62 * Math.sin(midAng);
      const shortLabel = label.length > 15 ? `${label.slice(0, 14)}…` : label;

      return (
        <g key={`${idx}-${label}`}>
          <path d={d} fill={SLICE_COLORS[idx % SLICE_COLORS.length]} stroke="#0c1012" strokeWidth="2" />
          <text
            x={tx}
            y={ty}
            fill="#ffffff"
            fontSize={n > 8 ? '11' : '12.5'}
            fontWeight="700"
            textAnchor="middle"
            dominantBaseline="middle"
            transform={`rotate(${midDeg}, ${tx}, ${ty})`}
          >
            {shortLabel}
          </text>
        </g>
      );
    });
  };

  return (
    <div className="ut-panel-root">
      <div className="ut-split-2">
        {/* Left: Interactive Spinning Wheel */}
        <div className="ut-card ut-wheel-stage">
          <div className="ut-wheel-wrap">
            <div className="ut-wheel-pointer">▼</div>
            <svg viewBox="0 0 340 340" className="ut-wheel-svg">
              <g transform={`rotate(${rotationDeg}, 170, 170)`}>{renderWheelSlices()}</g>
              <circle cx="170" cy="170" r="24" fill="#121619" stroke="#f0c878" strokeWidth="3" />
              <text x="170" y="175" textAnchor="middle" fill="#f0c878" fontSize="14" fontWeight="800">
                🎲
              </text>
            </svg>
          </div>

          <button
            type="button"
            className="zen-btn zen-btn-seal ut-spin-big-btn"
            disabled={isSpinning || cleanOptions.length < 2}
            onClick={handleSpin}
          >
            <RotateCw size={17} className={isSpinning ? 'cur-spin-icon' : ''} />
            {isSpinning ? 'Đang quay...' : 'QUAY QUYẾT ĐỊNH NGAY!'}
          </button>

          {winner && (
            <div className="ut-wheel-winner-banner">
              <Sparkles size={18} color="#f0c878" />
              <div>
                <span>Chốt kèo luôn:</span>
                <strong>{winner}</strong>
              </div>
            </div>
          )}

          {history.length > 0 && (
            <div className="ut-wheel-history">
              <span className="ut-muted-hint">Lịch sử quay:</span>
              {history.map((h, i) => (
                <span key={i} className="ut-mini-chip">
                  {h}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Right: Options Editor + Coin Flip & Random Number */}
        <div className="ut-col-stack">
          <div className="ut-card">
            <h4 className="ut-section-title">📝 Danh Sách Lựa Chọn (Mỗi dòng 1 phương án)</h4>
            <div className="ut-chip-bar" style={{ marginBottom: 10 }}>
              {QUICK_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className="ut-mini-chip"
                  onClick={() => syncText(p.items)}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <textarea
              className="zen-input"
              rows={7}
              value={rawText}
              onChange={(e) => {
                setRawText(e.target.value);
                const parsed = e.target.value
                  .split('\n')
                  .map((s) => s.trim())
                  .filter(Boolean);
                if (parsed.length >= 2) onChangeOptions(parsed);
              }}
              placeholder="Nhập mỗi lựa chọn trên 1 dòng..."
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 10, flexWrap: 'wrap', gap: 8 }}>
              <label className="ut-check-row">
                <input
                  type="checkbox"
                  checked={removeWinnerNext}
                  onChange={(e) => setRemoveWinnerNext(e.target.checked)}
                />
                <span>Loại bỏ mục vừa trúng ở lượt sau</span>
              </label>
              <button
                type="button"
                className="zen-btn zen-btn-outline"
                onClick={() => {
                  const copy = [...cleanOptions];
                  for (let i = copy.length - 1; i > 0; i--) {
                    const j = Math.floor(Math.random() * (i + 1));
                    [copy[i], copy[j]] = [copy[j], copy[i]];
                  }
                  syncText(copy);
                }}
              >
                <Shuffle size={14} /> Trộn thứ tự
              </button>
            </div>
          </div>

          <div className="ut-card">
            <h4 className="ut-section-title">🪙 Tung Đồng Xu &amp; 🎲 Bốc Số Ngẫu Nhiên</h4>
            <div className="ut-split-2">
              <div className="ut-mini-random-box">
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => {
                    soundEngine.playWoodenFish(0.45);
                    setCoinResult(Math.random() < 0.5 ? '🌕 MẶT NGỬA (Heads)' : '🌑 MẶT SẤP (Tails)');
                  }}
                >
                  🪙 Tung Đồng Xu
                </button>
                {coinResult && <strong style={{ color: '#f0c878', fontSize: 15 }}>{coinResult}</strong>}
              </div>

              <div className="ut-mini-random-box">
                <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                  <input
                    type="number"
                    className="zen-input"
                    value={randMin}
                    onChange={(e) => setRandMin(Number(e.target.value) || 0)}
                    style={{ width: 70 }}
                  />
                  <span style={{ color: '#8f9b95' }}>→</span>
                  <input
                    type="number"
                    className="zen-input"
                    value={randMax}
                    onChange={(e) => setRandMax(Number(e.target.value) || 100)}
                    style={{ width: 78 }}
                  />
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => {
                      soundEngine.playWoodenFish(0.45);
                      const lo = Math.min(randMin, randMax);
                      const hi = Math.max(randMin, randMax);
                      setRandResult(lo + Math.floor(Math.random() * (hi - lo + 1)));
                    }}
                  >
                    <Dices size={14} /> Quay số
                  </button>
                </div>
                {randResult !== null && (
                  <strong style={{ color: '#4bf070', fontSize: 22 }}>{randResult}</strong>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
