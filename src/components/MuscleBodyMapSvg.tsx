import React, { useState } from 'react';
import { MuscleGroupId } from '../types/models';
import { MUSCLE_GROUP_MAP } from '../data/fitnessData';
import { MusclePeriodStat, MuscleVolumeStatus } from '../services/fitnessEngine';

export type BodyMapDisplayMode = 'ANATOMY' | 'HEATMAP';

interface MuscleBodyMapSvgProps {
  selectedMuscle: MuscleGroupId;
  onSelectMuscle: (id: MuscleGroupId) => void;
  displayMode: BodyMapDisplayMode;
  stats: Record<MuscleGroupId, MusclePeriodStat>;
}

function getHeatmapColor(status: MuscleVolumeStatus): { fill: string; stroke: string; glow: string } {
  switch (status) {
    case 'OPTIMAL':
      return { fill: '#10B981', stroke: '#6EE7B7', glow: 'rgba(16, 185, 129, 0.55)' };
    case 'BUILDING':
      return { fill: '#38BDF8', stroke: '#BAE6FD', glow: 'rgba(56, 189, 248, 0.50)' };
    case 'LOW':
      return { fill: '#F59E0B', stroke: '#FDE68A', glow: 'rgba(245, 158, 11, 0.50)' };
    case 'NEGLECTED':
    default:
      return { fill: '#4C1D24', stroke: '#F87171', glow: 'rgba(248, 113, 113, 0.45)' };
  }
}

function getStatusLabelVi(status: MuscleVolumeStatus): string {
  switch (status) {
    case 'OPTIMAL':
      return '🔥 Tối ưu tăng cơ';
    case 'BUILDING':
      return '⚡ Đang vào nhịp';
    case 'LOW':
      return '⏳ Chưa đủ ngưỡng';
    case 'NEGLECTED':
    default:
      return '⚠️ Bị bỏ quên (0 hiệp)';
  }
}

export const MuscleBodyMapSvg: React.FC<MuscleBodyMapSvgProps> = ({
  selectedMuscle,
  onSelectMuscle,
  displayMode,
  stats,
}) => {
  const [hoveredMuscle, setHoveredMuscle] = useState<MuscleGroupId | null>(null);

  const activeFocusId = hoveredMuscle || selectedMuscle;
  const activeSpec = MUSCLE_GROUP_MAP[activeFocusId];
  const activeStat = stats[activeFocusId];

  const getMuscleVisual = (id: MuscleGroupId) => {
    const spec = MUSCLE_GROUP_MAP[id];
    const stat = stats[id];
    const isSelected = selectedMuscle === id;
    const isHovered = hoveredMuscle === id;
    const isHighlighted = isSelected || isHovered;

    if (displayMode === 'HEATMAP') {
      const hm = getHeatmapColor(stat.status);
      return {
        fill: hm.fill,
        fillOpacity: isHighlighted ? 0.94 : stat.status === 'NEGLECTED' ? 0.55 : 0.72,
        stroke: isSelected ? '#FFFFFF' : hm.stroke,
        strokeWidth: isSelected ? 2.2 : isHovered ? 1.8 : 1.1,
        filter: isHighlighted ? `drop-shadow(0 0 8px ${hm.glow})` : undefined,
        cursor: 'pointer' as const,
      };
    }

    return {
      fill: spec.color,
      fillOpacity: isSelected ? 0.92 : isHovered ? 0.8 : 0.36,
      stroke: isSelected ? '#FFFFFF' : spec.color,
      strokeWidth: isSelected ? 2.2 : isHovered ? 1.6 : 0.9,
      filter: isHighlighted ? `drop-shadow(0 0 8px ${spec.colorGlow})` : undefined,
      cursor: 'pointer' as const,
    };
  };

  const muscleEvents = (id: MuscleGroupId) => ({
    onClick: () => onSelectMuscle(id),
    onMouseEnter: () => setHoveredMuscle(id),
    onMouseLeave: () => setHoveredMuscle((prev) => (prev === id ? null : prev)),
    role: 'button' as const,
    tabIndex: 0,
    'aria-label': `Chọn nhóm cơ ${MUSCLE_GROUP_MAP[id].nameVi}`,
    onKeyDown: (e: React.KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        onSelectMuscle(id);
      }
    },
  });

  const renderGridBg = (prefix: string) => (
    <>
      <defs>
        <radialGradient id={`${prefix}-aura`} cx="50%" cy="35%" r="60%">
          <stop offset="0%" stopColor="rgba(56, 189, 248, 0.14)" />
          <stop offset="100%" stopColor="rgba(10, 14, 22, 0)" />
        </radialGradient>
        <linearGradient id={`${prefix}-body-base`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#273142" />
          <stop offset="50%" stopColor="#1E2633" />
          <stop offset="100%" stopColor="#161C26" />
        </linearGradient>
        <linearGradient id={`${prefix}-shorts`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#166534" />
          <stop offset="100%" stopColor="#14532D" />
        </linearGradient>
      </defs>
      <rect x="0" y="0" width="240" height="460" fill={`url(#${prefix}-aura)`} />
      {[65, 118, 175, 232, 295, 365, 425].map((y) => (
        <line
          key={y}
          x1="12"
          y1={y}
          x2="228"
          y2={y}
          stroke="rgba(148, 163, 184, 0.11)"
          strokeWidth="1"
          strokeDasharray="3 4"
        />
      ))}
    </>
  );

  return (
    <div className="fit-bodymap-wrapper">
      {/* Live Hover / Focus HUD Strip */}
      <div className="fit-bodymap-hud-bar">
        <div className="fit-bodymap-hud-left">
          <span
            className="fit-bodymap-hud-dot"
            style={{
              backgroundColor:
                displayMode === 'HEATMAP'
                  ? getHeatmapColor(activeStat.status).fill
                  : activeSpec.color,
              boxShadow: `0 0 10px ${activeSpec.colorGlow}`,
            }}
          />
          <strong>
            #{activeSpec.order} {activeSpec.nameVi}
          </strong>
          <span className="fit-bodymap-hud-en">{activeSpec.nameEn}</span>
        </div>
        <div className="fit-bodymap-hud-right">
          <span className="fit-bodymap-hud-stat">
            {activeStat.effectiveSets} / {activeStat.targetWeeklySets} hiệp/tuần
          </span>
          <span className={`fit-bodymap-status-chip is-${activeStat.status.toLowerCase()}`}>
            {getStatusLabelVi(activeStat.status)}
          </span>
        </div>
      </div>

      {/* Dual Front + Back Silhouettes */}
      <div className="fit-bodymap-grid">
        {/* ==================== FRONT VIEW ==================== */}
        <div className="fit-bodymap-card">
          <div className="fit-bodymap-card-label">MẶT TRƯỚC • FRONT VIEW</div>
          <svg
            viewBox="0 0 240 460"
            className="fit-bodymap-svg"
            role="img"
            aria-label="Bản đồ giải phẫu mặt trước cơ thể"
          >
            {renderGridBg('front')}

            {/* Athletic Base Silhouette — Front */}
            <g className="fit-silhouette-base">
              {/* Head & Hair */}
              <ellipse cx="120" cy="40" rx="18" ry="22" fill="url(#front-body-base)" stroke="#64748B" strokeWidth="1.4" />
              <path
                d="M101,34 C102,16 112,12 120,12 C130,12 139,17 139,34 C135,27 128,25 120,25 C112,25 105,27 101,34 Z"
                fill="#0F172A"
                stroke="#475569"
                strokeWidth="1"
              />
              {/* Neck & Traps Silhouette */}
              <path
                d="M111,60 L111,72 L86,82 L75,88 L165,88 L154,82 L129,72 L129,60 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              {/* Torso */}
              <path
                d="M78,88 L162,88 L158,155 L149,215 L91,215 L82,155 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              {/* Left & Right Arms Base */}
              <path
                d="M78,88 C62,92 55,112 52,140 L44,190 L36,232 C34,242 44,247 50,238 L61,196 L72,152 L80,122 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              <path
                d="M162,88 C178,92 185,112 188,140 L196,190 L204,232 C206,242 196,247 190,238 L179,196 L168,152 L160,122 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              {/* Legs Base */}
              <path
                d="M91,215 L118,215 L116,326 L112,424 L94,434 L84,432 L92,418 L86,332 L82,256 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              <path
                d="M122,215 L149,215 L158,256 L154,332 L148,418 L156,432 L146,434 L128,424 L124,326 Z"
                fill="url(#front-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              {/* Athletic Green Shorts (tribute to the video!) */}
              <path
                d="M89,208 L151,208 L158,256 L124,258 L120,234 L116,258 L82,256 Z"
                fill="url(#front-shorts)"
                stroke="#22C55E"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
              <line x1="89" y1="215" x2="151" y2="215" stroke="#4ADE80" strokeOpacity="0.35" strokeWidth="1.2" />
            </g>

            {/* #1 SHOULDERS — Front/Side Delts */}
            <g className="fit-muscle-region" style={getMuscleVisual('shoulders')} {...muscleEvents('shoulders')}>
              <path d="M84,82 C66,84 56,98 56,118 C64,124 75,121 82,110 C84,100 86,90 84,82 Z" />
              <path d="M156,82 C174,84 184,98 184,118 C176,124 165,121 158,110 C156,100 154,90 156,82 Z" />
            </g>

            {/* #2 CHEST — Pectoralis Major */}
            <g className="fit-muscle-region" style={getMuscleVisual('chest')} {...muscleEvents('chest')}>
              <path d="M119,92 L86,90 C82,102 82,122 89,134 C99,140 112,139 119,132 Z" />
              <path d="M121,92 L154,90 C158,102 158,122 151,134 C141,140 128,139 121,132 Z" />
            </g>

            {/* #4 BICEPS — Front Upper Arm */}
            <g className="fit-muscle-region" style={getMuscleVisual('biceps')} {...muscleEvents('biceps')}>
              <path d="M58,122 C52,134 51,154 57,168 C65,168 72,156 75,140 C77,128 73,120 58,122 Z" />
              <path d="M182,122 C188,134 189,154 183,168 C175,168 168,156 165,140 C163,128 167,120 182,122 Z" />
            </g>

            {/* #6 FOREARMS — Front Flexors & Brachioradialis */}
            <g className="fit-muscle-region" style={getMuscleVisual('forearms')} {...muscleEvents('forearms')}>
              <path d="M55,171 C46,184 42,204 41,223 C45,226 51,224 54,218 C60,202 64,185 65,171 Z" />
              <path d="M185,171 C194,184 198,204 199,223 C195,226 189,224 186,218 C180,202 176,185 175,171 Z" />
            </g>

            {/* #7 ABS & CORE — Rectus Abdominis (6-pack) + Obliques */}
            <g className="fit-muscle-region" style={getMuscleVisual('abs')} {...muscleEvents('abs')}>
              {/* 6-pack blocks */}
              <rect x="103" y="140" width="15" height="16" rx="4" />
              <rect x="122" y="140" width="15" height="16" rx="4" />
              <rect x="104" y="159" width="14" height="16" rx="4" />
              <rect x="122" y="159" width="14" height="16" rx="4" />
              <rect x="105" y="178" width="13" height="24" rx="5" />
              <rect x="122" y="178" width="13" height="24" rx="5" />
              {/* Obliques sides */}
              <path d="M89,144 C94,146 99,150 100,164 L101,196 L93,204 C88,186 86,164 89,144 Z" opacity="0.82" />
              <path d="M151,144 C146,146 141,150 140,164 L139,196 L147,204 C152,186 154,164 151,144 Z" opacity="0.82" />
            </g>

            {/* #9 QUADS — Front Thighs */}
            <g className="fit-muscle-region" style={getMuscleVisual('quads')} {...muscleEvents('quads')}>
              <path d="M85,259 L115,260 C118,284 117,310 111,330 C103,334 94,330 89,318 C83,298 81,276 85,259 Z" />
              <path d="M155,259 L125,260 C122,284 123,310 129,330 C137,334 146,330 151,318 C157,298 159,276 155,259 Z" />
            </g>

            {/* #11 CALVES — Front Inner/Outer Sweep */}
            <g className="fit-muscle-region" style={getMuscleVisual('calves')} {...muscleEvents('calves')}>
              <path d="M88,348 C83,364 85,388 92,408 L108,408 C113,388 114,364 109,348 C102,354 94,354 88,348 Z" />
              <path d="M152,348 C157,364 155,388 148,408 L132,408 C127,388 126,364 131,348 C138,354 146,354 152,348 Z" />
            </g>
          </svg>
        </div>

        {/* ==================== BACK VIEW ==================== */}
        <div className="fit-bodymap-card">
          <div className="fit-bodymap-card-label">MẶT SAU • BACK VIEW</div>
          <svg
            viewBox="0 0 240 460"
            className="fit-bodymap-svg"
            role="img"
            aria-label="Bản đồ giải phẫu mặt sau cơ thể"
          >
            {renderGridBg('back')}

            {/* Athletic Base Silhouette — Back */}
            <g className="fit-silhouette-base">
              {/* Head Back */}
              <ellipse cx="120" cy="40" rx="18" ry="22" fill="#0F172A" stroke="#64748B" strokeWidth="1.4" />
              {/* Neck */}
              <path
                d="M109,58 L131,58 L134,74 L106,74 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              {/* Torso Back */}
              <path
                d="M78,86 L162,86 L158,155 L149,215 L91,215 L82,155 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              {/* Arms Back */}
              <path
                d="M78,86 C62,92 55,112 52,140 L44,190 L36,232 C34,242 44,247 50,238 L61,196 L72,152 L80,122 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              <path
                d="M162,86 C178,92 185,112 188,140 L196,190 L204,232 C206,242 196,247 190,238 L179,196 L168,152 L160,122 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.2"
              />
              {/* Legs Back */}
              <path
                d="M91,215 L118,215 L116,326 L112,424 L94,434 L84,432 L92,418 L86,332 L82,256 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              <path
                d="M122,215 L149,215 L158,256 L154,332 L148,418 L156,432 L146,434 L128,424 L124,326 Z"
                fill="url(#back-body-base)"
                stroke="#64748B"
                strokeWidth="1.3"
              />
              {/* Athletic Green Shorts Outline (Translucent on back so #8 Glutes shine right through!) */}
              <path
                d="M88,208 L152,208 L158,258 L124,260 L120,242 L116,260 L82,258 Z"
                fill="rgba(22, 101, 52, 0.34)"
                stroke="#22C55E"
                strokeOpacity="0.45"
                strokeWidth="1.2"
              />
            </g>

            {/* #1 SHOULDERS — Rear Delts */}
            <g className="fit-muscle-region" style={getMuscleVisual('shoulders')} {...muscleEvents('shoulders')}>
              <path d="M84,82 C66,85 57,99 57,118 C67,122 77,118 84,106 C86,96 87,89 84,82 Z" />
              <path d="M156,82 C174,85 183,99 183,118 C173,122 163,118 156,106 C154,96 153,89 156,82 Z" />
            </g>

            {/* #3 BACK — Traps + Rhomboids + Lats (V-Wings) + Lower Back */}
            <g className="fit-muscle-region" style={getMuscleVisual('back')} {...muscleEvents('back')}>
              {/* Traps & Mid-Back Diamond */}
              <path d="M120,66 L104,76 L86,86 L97,114 L120,152 L143,114 L154,86 L136,76 Z" />
              {/* Left & Right Lats Wings */}
              <path d="M84,106 C80,128 84,158 95,180 L114,166 L100,118 Z" />
              <path d="M156,106 C160,128 156,158 145,180 L126,166 L140,118 Z" />
              {/* Lower Back Erectors */}
              <path d="M100,174 L118,158 L118,204 L96,204 Z" opacity="0.88" />
              <path d="M140,174 L122,158 L122,204 L144,204 Z" opacity="0.88" />
            </g>

            {/* #5 TRICEPS — Horseshoe Back of Upper Arms */}
            <g className="fit-muscle-region" style={getMuscleVisual('triceps')} {...muscleEvents('triceps')}>
              <path d="M58,120 C51,134 50,155 56,170 C64,172 73,158 76,139 C78,125 71,117 58,120 Z" />
              <path d="M182,120 C189,134 190,155 184,170 C176,172 167,158 164,139 C162,125 169,117 182,120 Z" />
            </g>

            {/* #6 FOREARMS — Back Extensors */}
            <g className="fit-muscle-region" style={getMuscleVisual('forearms')} {...muscleEvents('forearms')}>
              <path d="M55,173 C46,186 42,205 41,224 C45,227 51,224 54,218 C60,203 64,186 65,173 Z" />
              <path d="M185,173 C194,186 198,205 199,224 C195,227 189,224 186,218 C180,203 176,186 175,173 Z" />
            </g>

            {/* #8 GLUTES — 👑 Biggest Muscle in the Body! */}
            <g className="fit-muscle-region" style={getMuscleVisual('glutes')} {...muscleEvents('glutes')}>
              <path d="M91,208 C100,205 112,207 119,215 L119,254 C106,258 90,253 84,239 C82,226 85,214 91,208 Z" />
              <path d="M149,208 C140,205 128,207 121,215 L121,254 C134,258 150,253 156,239 C158,226 155,214 149,208 Z" />
            </g>

            {/* #10 HAMSTRINGS — Back of Thighs */}
            <g className="fit-muscle-region" style={getMuscleVisual('hamstrings')} {...muscleEvents('hamstrings')}>
              <path d="M85,259 C96,262 108,262 117,258 L115,328 C106,333 96,331 90,322 C83,302 82,278 85,259 Z" />
              <path d="M155,259 C144,262 132,262 123,258 L125,328 C134,333 144,331 150,322 C157,302 158,278 155,259 Z" />
            </g>

            {/* #11 CALVES — Diamond Gastrocnemius + Lower Soleus */}
            <g className="fit-muscle-region" style={getMuscleVisual('calves')} {...muscleEvents('calves')}>
              {/* Diamond Gastrocnemius */}
              <path d="M99,340 L113,360 L107,390 L98,408 L90,390 L85,360 Z" />
              <path d="M141,340 L127,360 L133,390 L142,408 L150,390 L155,360 Z" />
            </g>
          </svg>
        </div>
      </div>

      {/* Heatmap Legend when in Heatmap mode */}
      {displayMode === 'HEATMAP' ? (
        <div className="fit-heatmap-legend">
          <span className="fit-hm-leg-item">
            <i style={{ background: '#4C1D24', borderColor: '#F87171' }} /> 0 hiệp (Bỏ quên!)
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#F59E0B', borderColor: '#FDE68A' }} /> &lt;45% mục tiêu
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#38BDF8', borderColor: '#BAE6FD' }} /> 45–84% mục tiêu
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#10B981', borderColor: '#6EE7B7' }} /> ≥85% Tối ưu 🔥
          </span>
        </div>
      ) : (
        <div className="fit-heatmap-legend">
          <span>💡 Bấm trực tiếp vào bất kỳ vùng cơ nào trên cơ thể (Mặt Trước hoặc Mặt Sau) để xem giải phẫu &amp; bài tập chuẩn.</span>
        </div>
      )}
    </div>
  );
};
