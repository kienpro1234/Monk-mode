import React from 'react';
import { TarotCardData, TarotSuit } from '../../services/tarotTypes';

interface SuitTheme {
  bgTop: string;
  bgMid: string;
  bgBot: string;
  gold: string;
  accent: string;
  glow: string;
}

const SUIT_THEMES: Record<TarotSuit, SuitTheme> = {
  MAJOR: {
    bgTop: '#241446',
    bgMid: '#150d2b',
    bgBot: '#090714',
    gold: '#f3cf7a',
    accent: '#d49bff',
    glow: 'rgba(243, 207, 122, 0.35)',
  },
  WANDS: {
    bgTop: '#3b1610',
    bgMid: '#210d0c',
    bgBot: '#0e0708',
    gold: '#f5c26b',
    accent: '#ff8a5b',
    glow: 'rgba(255, 138, 91, 0.35)',
  },
  CUPS: {
    bgTop: '#0d293e',
    bgMid: '#0b1929',
    bgBot: '#060c16',
    gold: '#ebd18a',
    accent: '#5ce1f2',
    glow: 'rgba(92, 225, 242, 0.34)',
  },
  SWORDS: {
    bgTop: '#1d2736',
    bgMid: '#121923',
    bgBot: '#090c12',
    gold: '#e8d7a5',
    accent: '#b8d4f0',
    glow: 'rgba(184, 212, 240, 0.32)',
  },
  PENTACLES: {
    bgTop: '#0f2d1f',
    bgMid: '#0a1c15',
    bgBot: '#060f0b',
    gold: '#f2cf78',
    accent: '#6cf0a0',
    glow: 'rgba(108, 240, 160, 0.34)',
  },
};

/** Ornate Celestial Gold-on-Indigo Tarot Card Back SVG */
export const TarotCardBackArt: React.FC<{ className?: string }> = React.memo(({ className = '' }) => (
  <svg
    viewBox="0 0 200 330"
    className={`tarot-svg-art ${className}`}
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="tb-bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#1e123b" />
        <stop offset="50%" stopColor="#110b26" />
        <stop offset="100%" stopColor="#090717" />
      </linearGradient>
      <radialGradient id="tb-glow" cx="50%" cy="50%" r="45%">
        <stop offset="0%" stopColor="#f3cf7a" stopOpacity="0.28" />
        <stop offset="100%" stopColor="#f3cf7a" stopOpacity="0" />
      </radialGradient>
    </defs>

    <rect x="0" y="0" width="200" height="330" rx="14" fill="url(#tb-bg)" />
    <rect x="8" y="8" width="184" height="314" rx="10" fill="none" stroke="#f0c878" strokeWidth="1.5" strokeOpacity="0.85" />
    <rect x="14" y="14" width="172" height="302" rx="7" fill="none" stroke="#f0c878" strokeWidth="0.7" strokeOpacity="0.45" strokeDasharray="3 3" />

    {/* Sacred Geometry Background */}
    <circle cx="100" cy="165" r="78" fill="url(#tb-glow)" />
    <circle cx="100" cy="165" r="64" fill="none" stroke="#f0c878" strokeWidth="0.9" strokeOpacity="0.45" />
    <circle cx="100" cy="165" r="52" fill="none" stroke="#ce93d8" strokeWidth="0.7" strokeOpacity="0.4" strokeDasharray="2 4" />

    {/* Diamond Frame */}
    <polygon
      points="100,40 165,165 100,290 35,165"
      fill="none"
      stroke="#f0c878"
      strokeWidth="0.9"
      strokeOpacity="0.5"
    />
    <polygon
      points="100,66 146,165 100,264 54,165"
      fill="none"
      stroke="#f0c878"
      strokeWidth="0.6"
      strokeOpacity="0.32"
    />

    {/* Top & Bottom Crescent Moons */}
    <path d="M92 52 A12 12 0 1 0 108 52 A9 9 0 1 1 92 52 Z" fill="#f3cf7a" fillOpacity="0.9" />
    <path d="M92 278 A12 12 0 1 1 108 278 A9 9 0 1 0 92 278 Z" fill="#f3cf7a" fillOpacity="0.9" />

    {/* Central 8-Point Mystical Starburst */}
    <g transform="translate(100, 165)" stroke="#f3cf7a" fill="#f3cf7a">
      <polygon points="0,-38 6,-8 36,0 6,8 0,38 -6,8 -36,0 -6,-8" fillOpacity="0.92" strokeWidth="0.6" />
      <polygon
        points="0,-24 4,-4 24,0 4,4 0,24 -4,4 -24,0 -4,-4"
        transform="rotate(45)"
        fill="#ce93d8"
        fillOpacity="0.78"
        stroke="none"
      />
      <circle cx="0" cy="0" r="6" fill="#140c2b" stroke="#f3cf7a" strokeWidth="1.4" />
      <circle cx="0" cy="0" r="2.2" fill="#f3cf7a" />
    </g>

    {/* Corner Celestial Stars */}
    {[
      [27, 27],
      [173, 27],
      [27, 303],
      [173, 303],
    ].map(([cx, cy], i) => (
      <g key={i} transform={`translate(${cx}, ${cy})`}>
        <path d="M0,-7 L1.8,-1.8 L7,0 L1.8,1.8 L0,7 L-1.8,1.8 L-7,0 L-1.8,-1.8 Z" fill="#f0c878" fillOpacity="0.85" />
      </g>
    ))}

    {/* Starfield Dust */}
    {[
      [42, 78], [158, 78], [46, 252], [154, 252],
      [28, 125], [172, 125], [28, 205], [172, 205],
      [70, 96], [130, 96], [70, 234], [130, 234],
    ].map(([cx, cy], idx) => (
      <circle key={idx} cx={cx} cy={cy} r={idx % 3 === 0 ? 1.5 : 1} fill="#f8e5b0" fillOpacity="0.72" />
    ))}
  </svg>
));

/** Renders a single vector Suit Emblem centered at (0,0) with given scale */
function renderSuitGlyph(suit: TarotSuit, scale: number, gold: string, accent: string, key?: React.Key) {
  return (
    <g key={key} transform={`scale(${scale})`}>
      {suit === 'WANDS' && (
        <g>
          {/* Glowing Staff + Flame Tip + Sprouting Leaves */}
          <line x1="0" y1="22" x2="0" y2="-16" stroke={gold} strokeWidth="3.2" strokeLinecap="round" />
          <path d="M0,-26 C6,-18 7,-12 0,-7 C-7,-12 -6,-18 0,-26 Z" fill={accent} />
          <path d="M0,-22 C3,-17 3,-13 0,-10 C-3,-13 -3,-17 0,-22 Z" fill="#fff3c4" />
          <path d="M0,4 C7,0 9,-4 10,-6 C5,-5 2,-1 0,2 Z" fill="#6cf0a0" fillOpacity="0.9" />
          <path d="M0,12 C-7,8 -9,4 -10,2 C-5,3 -2,7 0,10 Z" fill="#6cf0a0" fillOpacity="0.9" />
        </g>
      )}
      {suit === 'CUPS' && (
        <g>
          {/* Sacred Golden Chalice + Shimmering Water Drop */}
          <path
            d="M-13,-14 L13,-14 C13,2 6,8 0,9 C-6,8 -13,2 -13,-14 Z"
            fill={accent}
            fillOpacity="0.28"
            stroke={gold}
            strokeWidth="2.1"
          />
          <line x1="0" y1="9" x2="0" y2="20" stroke={gold} strokeWidth="2.4" />
          <path d="M-10,21 L10,21" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
          <path d="M0,-24 C4,-18 5,-14 0,-12 C-5,-14 -4,-18 0,-24 Z" fill={accent} />
        </g>
      )}
      {suit === 'SWORDS' && (
        <g>
          {/* Celestial Double-Edged Sword */}
          <polygon points="0,-25 3.6,-15 2.4,8 -2.4,8 -3.6,-15" fill={accent} stroke="#ffffff" strokeWidth="0.6" />
          <line x1="0" y1="-23" x2="0" y2="8" stroke="#ffffff" strokeWidth="0.8" strokeOpacity="0.7" />
          <path d="M-13,8 Q0,12 13,8" fill="none" stroke={gold} strokeWidth="2.8" strokeLinecap="round" />
          <line x1="0" y1="9" x2="0" y2="21" stroke={gold} strokeWidth="2.6" />
          <circle cx="0" cy="22" r="3" fill={gold} />
        </g>
      )}
      {suit === 'PENTACLES' && (
        <g>
          {/* Golden Coin Engraved with Sacred Pentagram */}
          <circle cx="0" cy="0" r="17" fill={gold} fillOpacity="0.16" stroke={gold} strokeWidth="2" />
          <circle cx="0" cy="0" r="13.5" fill="none" stroke={accent} strokeWidth="0.7" strokeOpacity="0.65" />
          <polygon
            points="0,-12.5 3.6,-3.5 12,-3.5 5.2,2 7.8,11 0,5.5 -7.8,11 -5.2,2 -12,-3.5 -3.6,-3.5"
            fill="none"
            stroke={gold}
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
        </g>
      )}
    </g>
  );
}

/** Pip positions (x, y) inside the artwork center box x:[34..166], y:[62..226] */
const PIP_LAYOUTS: Record<number, Array<[number, number]>> = {
  1: [[100, 144]],
  2: [[100, 102], [100, 186]],
  3: [[100, 96], [68, 178], [132, 178]],
  4: [[68, 106], [132, 106], [68, 182], [132, 182]],
  5: [[66, 100], [134, 100], [100, 144], [66, 188], [134, 188]],
  6: [[68, 96], [132, 96], [68, 144], [132, 144], [68, 192], [132, 192]],
  7: [[66, 94], [134, 94], [100, 122], [66, 152], [134, 152], [66, 194], [134, 194]],
  8: [[66, 90], [134, 90], [66, 126], [134, 126], [66, 162], [134, 162], [66, 198], [134, 198]],
  9: [[62, 92], [138, 92], [62, 130], [138, 130], [100, 146], [62, 168], [138, 168], [62, 202], [138, 202]],
  10: [[62, 88], [138, 88], [100, 108], [62, 132], [138, 132], [62, 162], [138, 162], [100, 182], [62, 204], [138, 204]],
};

/** Renders bespoke symbolic centerpiece artwork for each of the 22 Major Arcana */
function renderMajorCenterpiece(num: number, gold: string, accent: string) {
  switch (num) {
    case 0: // The Fool — Cliff, Radiant Sun & Wild Rose Star
      return (
        <g>
          <circle cx="140" cy="96" r="14" fill={gold} fillOpacity="0.9" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="140" y1="96" x2={140 + Math.cos((a * Math.PI) / 180) * 24} y2={96 + Math.sin((a * Math.PI) / 180) * 24} stroke={gold} strokeWidth="1.2" />
          ))}
          <path d="M40 208 L92 156 L112 172 L124 208 Z" fill={accent} fillOpacity="0.22" stroke={gold} strokeWidth="1.5" />
          <path d="M84 128 L100 100 L116 128 L100 144 Z" fill="none" stroke={gold} strokeWidth="1.6" />
          <circle cx="100" cy="122" r="5" fill="#fff4d1" />
        </g>
      );
    case 1: // The Magician — Infinity Lemniscate + Wand & 4 Elemental Dots
      return (
        <g>
          <path d="M72 96 C72 82, 95 82, 100 96 C105 110, 128 110, 128 96 C128 82, 105 82, 100 96 C95 110, 72 110, 72 96 Z" fill="none" stroke={gold} strokeWidth="2.4" />
          <line x1="100" y1="118" x2="100" y2="188" stroke={gold} strokeWidth="3" strokeLinecap="round" />
          <polygon points="100,110 105,122 95,122" fill="#fff3c4" />
          <circle cx="62" cy="154" r="9" fill="none" stroke="#ff8a5b" strokeWidth="1.6" />
          <circle cx="138" cy="154" r="9" fill="none" stroke="#5ce1f2" strokeWidth="1.6" />
          <polygon points="62,190 70,202 54,202" fill="none" stroke="#b8d4f0" strokeWidth="1.5" />
          <rect x="131" y="188" width="14" height="14" fill="none" stroke="#6cf0a0" strokeWidth="1.5" />
        </g>
      );
    case 2: // The High Priestess — Twin Pillars B & J + Triple Moon
      return (
        <g>
          <rect x="52" y="92" width="18" height="114" rx="2" fill="#0d0a1a" stroke={gold} strokeWidth="1.4" />
          <rect x="130" y="92" width="18" height="114" rx="2" fill={gold} fillOpacity="0.2" stroke={gold} strokeWidth="1.4" />
          <text x="61" y="154" textAnchor="middle" fill={gold} fontSize="13" fontWeight="700">B</text>
          <text x="139" y="154" textAnchor="middle" fill={gold} fontSize="13" fontWeight="700">J</text>
          <circle cx="100" cy="134" r="15" fill={accent} fillOpacity="0.3" stroke={gold} strokeWidth="1.8" />
          <path d="M84 188 A20 20 0 0 0 116 188 A15 15 0 0 1 84 188 Z" fill={gold} />
        </g>
      );
    case 3: // The Empress — Venus Emblem & 12-Star Crown
      return (
        <g>
          <circle cx="100" cy="134" r="24" fill={accent} fillOpacity="0.18" stroke={gold} strokeWidth="2.4" />
          <line x1="100" y1="158" x2="100" y2="198" stroke={gold} strokeWidth="2.4" />
          <line x1="84" y1="180" x2="116" y2="180" stroke={gold} strokeWidth="2.4" />
          {[-38, -20, 0, 20, 38].map((dx, i) => (
            <circle key={i} cx={100 + dx} cy={92 + Math.abs(dx) * 0.25} r="2.6" fill={gold} />
          ))}
        </g>
      );
    case 4: // The Emperor — Ankh Scepter & Imperial Crown
      return (
        <g>
          <path d="M64 114 L74 90 L90 106 L100 84 L110 106 L126 90 L136 114 Z" fill={gold} fillOpacity="0.24" stroke={gold} strokeWidth="1.8" />
          <ellipse cx="100" cy="142" rx="13" ry="17" fill="none" stroke={gold} strokeWidth="2.4" />
          <line x1="100" y1="159" x2="100" y2="202" stroke={gold} strokeWidth="2.6" />
          <line x1="82" y1="173" x2="118" y2="173" stroke={gold} strokeWidth="2.6" />
        </g>
      );
    case 5: // The Hierophant — Crossed Sacred Keys & Triple Halo
      return (
        <g>
          <circle cx="100" cy="108" r="14" fill="none" stroke={gold} strokeWidth="1.8" />
          <circle cx="100" cy="108" r="22" fill="none" stroke={accent} strokeWidth="1" strokeDasharray="3 3" />
          <line x1="70" y1="138" x2="130" y2="196" stroke={gold} strokeWidth="2.6" strokeLinecap="round" />
          <line x1="130" y1="138" x2="70" y2="196" stroke={accent} strokeWidth="2.6" strokeLinecap="round" />
          <circle cx="70" cy="138" r="7" fill="none" stroke={gold} strokeWidth="2" />
          <circle cx="130" cy="138" r="7" fill="none" stroke={accent} strokeWidth="2" />
        </g>
      );
    case 6: // The Lovers — Twin Intertwined Rings under Sun
      return (
        <g>
          <circle cx="100" cy="98" r="15" fill={gold} fillOpacity="0.88" />
          <circle cx="82" cy="158" r="24" fill="none" stroke={gold} strokeWidth="2.2" />
          <circle cx="118" cy="158" r="24" fill="none" stroke={accent} strokeWidth="2.2" />
          <path d="M100 144 C106 136 116 144 100 162 C84 144 94 136 100 144 Z" fill="#ff8a80" fillOpacity="0.85" />
        </g>
      );
    case 7: // The Chariot — Starry Canopy, Shield & Winged Wheel
      return (
        <g>
          <path d="M56 104 L100 84 L144 104" fill="none" stroke={gold} strokeWidth="2" />
          <path d="M72 114 L128 114 L124 160 L100 184 L76 160 Z" fill={accent} fillOpacity="0.2" stroke={gold} strokeWidth="2" />
          <circle cx="100" cy="144" r="12" fill="none" stroke={gold} strokeWidth="1.8" />
          <path d="M62 194 Q100 176 138 194" fill="none" stroke={accent} strokeWidth="2" />
        </g>
      );
    case 8: // Strength — Infinity & Radiant Lion Crest
      return (
        <g>
          <path d="M76 96 C76 85, 96 85, 100 96 C104 107, 124 107, 124 96 C124 85, 104 85, 100 96 C96 107, 76 107, 76 96 Z" fill="none" stroke={gold} strokeWidth="2.2" />
          <circle cx="100" cy="156" r="34" fill={gold} fillOpacity="0.14" stroke={gold} strokeWidth="2" strokeDasharray="6 3" />
          <circle cx="100" cy="156" r="22" fill="none" stroke={accent} strokeWidth="2" />
          <polygon points="100,138 114,166 86,166" fill={gold} fillOpacity="0.7" />
        </g>
      );
    case 9: // The Hermit — Mountain Peak & 6-Point Star Lantern
      return (
        <g>
          <polygon points="42,208 100,144 158,208" fill={accent} fillOpacity="0.18" stroke={gold} strokeWidth="1.5" />
          <polygon points="100,90 120,126 80,126" fill="none" stroke={gold} strokeWidth="1.8" />
          <polygon points="100,136 120,100 80,100" fill="none" stroke={gold} strokeWidth="1.8" />
          <circle cx="100" cy="113" r="6" fill="#fff5cc" />
        </g>
      );
    case 10: // Wheel of Fortune — 8-Spoke Alchemical Wheel
      return (
        <g>
          <circle cx="100" cy="146" r="44" fill={gold} fillOpacity="0.1" stroke={gold} strokeWidth="2.4" />
          <circle cx="100" cy="146" r="28" fill="none" stroke={accent} strokeWidth="1.5" />
          <circle cx="100" cy="146" r="9" fill={gold} />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <line key={a} x1="100" y1="146" x2={100 + Math.cos((a * Math.PI) / 180) * 44} y2={146 + Math.sin((a * Math.PI) / 180) * 44} stroke={gold} strokeWidth="1.5" />
          ))}
        </g>
      );
    case 11: // Justice — Upright Sword & Balanced Golden Scales
      return (
        <g>
          <line x1="100" y1="84" x2="100" y2="202" stroke={gold} strokeWidth="2.8" />
          <line x1="60" y1="126" x2="140" y2="126" stroke={gold} strokeWidth="2.2" />
          <path d="M60 126 L48 164 L72 164 Z" fill="none" stroke={accent} strokeWidth="1.4" />
          <path d="M140 126 L128 164 L152 164 Z" fill="none" stroke={accent} strokeWidth="1.4" />
          <path d="M46 164 A14 8 0 0 0 74 164 Z" fill={gold} fillOpacity="0.7" />
          <path d="M126 164 A14 8 0 0 0 154 164 Z" fill={gold} fillOpacity="0.7" />
        </g>
      );
    case 12: // The Hanged Man — T-Tree & Inverted Halo
      return (
        <g>
          <line x1="56" y1="96" x2="144" y2="96" stroke={gold} strokeWidth="3.2" strokeLinecap="round" />
          <line x1="100" y1="96" x2="100" y2="164" stroke={gold} strokeWidth="2.2" />
          <circle cx="100" cy="180" r="18" fill={gold} fillOpacity="0.22" stroke={gold} strokeWidth="2" strokeDasharray="4 2" />
          <circle cx="100" cy="180" r="8" fill="#fff4d1" />
        </g>
      );
    case 13: // Death — Mystic 5-Petal White Rose & Rising Dawn Sun
      return (
        <g>
          <path d="M46 196 Q100 162 154 196" fill={gold} fillOpacity="0.28" stroke={gold} strokeWidth="1.8" />
          {[0, 72, 144, 216, 288].map((a) => (
            <circle key={a} cx={100 + Math.cos((a * Math.PI) / 180) * 18} cy={130 + Math.sin((a * Math.PI) / 180) * 18} r="13" fill="none" stroke="#f5f0ff" strokeWidth="1.7" />
          ))}
          <circle cx="100" cy="130" r="8" fill={gold} />
        </g>
      );
    case 14: // Temperance — Twin Alchemy Chalices & Flowing Light Stream
      return (
        <g>
          <path d="M62 104 L84 104 L78 124 L68 124 Z" fill={gold} fillOpacity="0.3" stroke={gold} strokeWidth="1.8" />
          <path d="M116 170 L138 170 L132 190 L122 190 Z" fill={gold} fillOpacity="0.3" stroke={gold} strokeWidth="1.8" />
          <path d="M74 124 C82 152, 118 142, 126 170" fill="none" stroke="#5ce1f2" strokeWidth="3" />
          <path d="M74 124 C96 138, 104 156, 126 170" fill="none" stroke={gold} strokeWidth="1.5" strokeDasharray="3 3" />
        </g>
      );
    case 15: // The Devil — Inverted Pentagram & Open Chain Links
      return (
        <g>
          <circle cx="100" cy="138" r="34" fill="none" stroke={accent} strokeWidth="1.6" />
          <polygon
            points="100,170 80,114 126,148 74,148 120,114"
            fill="none"
            stroke="#ff8a80"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <ellipse cx="76" cy="190" rx="12" ry="6" fill="none" stroke={gold} strokeWidth="2" />
          <ellipse cx="124" cy="190" rx="12" ry="6" fill="none" stroke={gold} strokeWidth="2" />
        </g>
      );
    case 16: // The Tower — Spire Struck by Golden Lightning Bolt
      return (
        <g>
          <rect x="82" y="122" width="36" height="82" fill={accent} fillOpacity="0.16" stroke={gold} strokeWidth="1.8" />
          <path d="M78 118 L86 104 L100 114 L114 104 L122 118 Z" fill={gold} fillOpacity="0.7" />
          <polyline points="146,84 114,116 128,120 88,162" fill="none" stroke="#ffe57f" strokeWidth="3.4" strokeLinejoin="round" strokeLinecap="round" />
        </g>
      );
    case 17: // The Star — Large 8-Point Guiding Star + 7 Smaller Stars
      return (
        <g>
          <polygon points="100,98 107,134 142,142 107,150 100,186 93,150 58,142 93,134" fill={gold} />
          <polygon points="100,112 104,136 128,142 104,148 100,172 96,148 72,142 96,136" transform="rotate(45 100 142)" fill="#fff5cc" fillOpacity="0.8" />
          {[[60, 98], [140, 98], [52, 142], [148, 142], [66, 186], [134, 186], [100, 200]].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="3.4" fill={accent} />
          ))}
        </g>
      );
    case 18: // The Moon — Full/Crescent Moon, Twin Towers & Winding Path
      return (
        <g>
          <circle cx="100" cy="112" r="24" fill={gold} fillOpacity="0.22" stroke={gold} strokeWidth="2" />
          <path d="M95 92 A20 20 0 1 0 95 132 A15 15 0 1 1 95 92 Z" fill={gold} />
          <rect x="48" y="150" width="20" height="52" fill="none" stroke={accent} strokeWidth="1.6" />
          <rect x="132" y="150" width="20" height="52" fill="none" stroke={accent} strokeWidth="1.6" />
          <path d="M100 206 C86 188, 114 172, 100 152" fill="none" stroke="#5ce1f2" strokeWidth="2.4" />
        </g>
      );
    case 19: // The Sun — Radiant 16-Ray Golden Sun
      return (
        <g>
          <circle cx="100" cy="144" r="26" fill={gold} />
          <circle cx="100" cy="144" r="34" fill="none" stroke={gold} strokeWidth="1.2" strokeOpacity="0.6" />
          {Array.from({ length: 16 }).map((_, i) => {
            const a = (i * 22.5 * Math.PI) / 180;
            const len = i % 2 === 0 ? 52 : 41;
            return (
              <line
                key={i}
                x1={100 + Math.cos(a) * 30}
                y1={144 + Math.sin(a) * 30}
                x2={100 + Math.cos(a) * len}
                y2={144 + Math.sin(a) * len}
                stroke={i % 2 === 0 ? gold : '#ff8a65'}
                strokeWidth={i % 2 === 0 ? 2.4 : 1.5}
                strokeLinecap="round"
              />
            );
          })}
        </g>
      );
    case 20: // Judgement — Celestial Wings & Awakening Rays
      return (
        <g>
          <path d="M100 144 C76 110, 48 112, 46 136 C64 134, 76 146, 84 162" fill={gold} fillOpacity="0.22" stroke={gold} strokeWidth="1.8" />
          <path d="M100 144 C124 110, 152 112, 154 136 C136 134, 124 146, 116 162" fill={gold} fillOpacity="0.22" stroke={gold} strokeWidth="1.8" />
          <line x1="100" y1="90" x2="100" y2="196" stroke={gold} strokeWidth="2.4" />
          <line x1="80" y1="126" x2="120" y2="126" stroke={gold} strokeWidth="2.4" />
          <circle cx="100" cy="144" r="8" fill="#fff5cc" />
        </g>
      );
    case 21: // The World — Cosmic Laurel Wreath & 4 Corner Stars
    default:
      return (
        <g>
          <ellipse cx="100" cy="144" rx="34" ry="52" fill={accent} fillOpacity="0.14" stroke="#6cf0a0" strokeWidth="3.2" strokeDasharray="8 4" />
          <ellipse cx="100" cy="144" rx="26" ry="44" fill="none" stroke={gold} strokeWidth="1.5" />
          <circle cx="100" cy="144" r="10" fill={gold} />
          {[[56, 98], [144, 98], [56, 190], [144, 190]].map(([x, y], i) => (
            <polygon key={i} points={`${x},${y - 7} ${x + 5},${y} ${x},${y + 7} ${x - 5},${y}`} fill={gold} />
          ))}
        </g>
      );
  }
}

/** Renders Royal Court Crest (Page=11, Knight=12, Queen=13, King=14) with Suit Emblem */
function renderCourtCenterpiece(card: TarotCardData, theme: SuitTheme) {
  const rankLabel =
    card.number === 11
      ? 'PAGE'
      : card.number === 12
      ? 'KNIGHT'
      : card.number === 13
      ? 'QUEEN'
      : 'KING';

  return (
    <g>
      {/* Decorative Halo */}
      <circle cx="100" cy="146" r="46" fill={theme.gold} fillOpacity="0.09" stroke={theme.gold} strokeWidth="1.2" strokeDasharray="4 3" />

      {/* Royal Crown / Crest at Top */}
      {card.number === 14 && (
        <path
          d="M72 104 L78 82 L90 96 L100 76 L110 96 L122 82 L128 104 Z"
          fill={theme.gold}
          fillOpacity="0.85"
          stroke="#fff4d1"
          strokeWidth="1"
        />
      )}
      {card.number === 13 && (
        <path
          d="M76 104 C82 86, 92 84, 100 78 C108 84, 118 86, 124 104 Z"
          fill={theme.accent}
          fillOpacity="0.45"
          stroke={theme.gold}
          strokeWidth="1.8"
        />
      )}
      {card.number === 12 && (
        <polygon
          points="100,78 122,98 100,108 78,98"
          fill={theme.accent}
          fillOpacity="0.45"
          stroke={theme.gold}
          strokeWidth="1.8"
        />
      )}
      {card.number === 11 && (
        <path
          d="M90 104 C92 86, 106 80, 114 78 C110 92, 104 98, 100 104 Z"
          fill={theme.gold}
          fillOpacity="0.85"
        />
      )}

      {/* Large Centered Suit Emblem */}
      <g transform="translate(100, 152)">
        {renderSuitGlyph(card.suit, 1.55, theme.gold, theme.accent)}
      </g>

      <text
        x="100"
        y="208"
        textAnchor="middle"
        fill={theme.gold}
        fontSize="10"
        fontWeight="700"
        letterSpacing="2.4"
        opacity="0.85"
      >
        {rankLabel}
      </text>
    </g>
  );
}

/** Complete Illustrated Front Artwork SVG for Any of the 78 Tarot Cards */
export const TarotCardFrontArt: React.FC<{
  card: TarotCardData;
  reversed?: boolean;
  compact?: boolean;
  className?: string;
}> = React.memo(({ card, reversed = false, compact = false, className = '' }) => {
  const theme = SUIT_THEMES[card.suit];
  const gradId = `tf-bg-${card.id}`;
  const glowId = `tf-gl-${card.id}`;

  const renderBodyArt = () => {
    if (card.arcana === 'MAJOR') {
      return renderMajorCenterpiece(card.number, theme.gold, theme.accent);
    }
    if (card.number >= 11) {
      return renderCourtCenterpiece(card, theme);
    }
    const pts = PIP_LAYOUTS[card.number] || PIP_LAYOUTS[1];
    const scale =
      card.number === 1 ? 1.85 : card.number <= 3 ? 1.0 : card.number <= 6 ? 0.78 : 0.64;

    return (
      <g>
        {card.number === 1 && (
          <circle cx="100" cy="144" r="46" fill={theme.gold} fillOpacity="0.1" stroke={theme.gold} strokeWidth="1.2" strokeDasharray="3 4" />
        )}
        {pts.map(([x, y], idx) => (
          <g key={idx} transform={`translate(${x}, ${y})`}>
            {renderSuitGlyph(card.suit, scale, theme.gold, theme.accent)}
          </g>
        ))}
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 200 330"
      className={`tarot-svg-art ${className}`}
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label={`${card.nameEn} (${reversed ? 'Ngược' : 'Xuôi'})`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0.4" y2="1">
          <stop offset="0%" stopColor={theme.bgTop} />
          <stop offset="55%" stopColor={theme.bgMid} />
          <stop offset="100%" stopColor={theme.bgBot} />
        </linearGradient>
        <radialGradient id={glowId} cx="50%" cy="44%" r="48%">
          <stop offset="0%" stopColor={theme.accent} stopOpacity="0.22" />
          <stop offset="100%" stopColor={theme.accent} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Card Base & Ornate Double Frame */}
      <rect x="0" y="0" width="200" height="330" rx="14" fill={`url(#${gradId})`} />
      <rect x="7" y="7" width="186" height="316" rx="10" fill="none" stroke={theme.gold} strokeWidth="1.6" strokeOpacity="0.88" />
      <rect x="13" y="13" width="174" height="304" rx="7" fill="none" stroke={theme.gold} strokeWidth="0.6" strokeOpacity="0.4" />

      {/* Artwork Layer (Rotates 180° when Reversed!) */}
      <g transform={reversed ? 'rotate(180 100 144)' : undefined}>
        {/* Celestial Arch Halo */}
        <path
          d="M28 232 L28 96 A72 68 0 0 1 172 96 L172 232 Z"
          fill={`url(#${glowId})`}
          stroke={theme.gold}
          strokeWidth="0.9"
          strokeOpacity="0.45"
        />

        {/* Subtle Star Dust */}
        <circle cx="42" cy="70" r="1.4" fill={theme.gold} fillOpacity="0.7" />
        <circle cx="158" cy="70" r="1.4" fill={theme.gold} fillOpacity="0.7" />
        <circle cx="38" cy="214" r="1.2" fill={theme.accent} fillOpacity="0.6" />
        <circle cx="162" cy="214" r="1.2" fill={theme.accent} fillOpacity="0.6" />

        {renderBodyArt()}
      </g>

      {/* Top Numeral / Suit Rank Crest */}
      <g>
        <rect x="74" y="17" width="52" height="22" rx="11" fill="#0b0916" fillOpacity="0.86" stroke={theme.gold} strokeWidth="1" />
        <text
          x="100"
          y="32"
          textAnchor="middle"
          fill={theme.gold}
          fontSize="12"
          fontWeight="800"
          fontFamily="Georgia, serif"
          letterSpacing="1"
        >
          {card.roman}
        </text>
      </g>

      {/* Reversed Corner Pill */}
      {reversed && (
        <g>
          <rect x="138" y="19" width="44" height="18" rx="9" fill="rgba(255, 82, 82, 0.25)" stroke="#ff8a80" strokeWidth="0.9" />
          <text x="160" y="31" textAnchor="middle" fill="#ffcdd2" fontSize="8.5" fontWeight="800">
            ↻ NGƯỢC
          </text>
        </g>
      )}

      {/* Bottom Engraved Title Plaque */}
      <g>
        <rect
          x="18"
          y="252"
          width="164"
          height="58"
          rx="8"
          fill="#0a0814"
          fillOpacity="0.9"
          stroke={theme.gold}
          strokeWidth="1"
          strokeOpacity="0.65"
        />
        <text
          x="100"
          y={compact ? '284' : '276'}
          textAnchor="middle"
          fill={theme.gold}
          fontSize={card.nameEn.length > 18 ? '10.5' : '12'}
          fontWeight="800"
          fontFamily="Georgia, serif"
          letterSpacing="0.8"
        >
          {card.nameEn.toUpperCase()}
        </text>
        {!compact && (
          <text
            x="100"
            y="296"
            textAnchor="middle"
            fill="#d8dce6"
            fontSize="9.8"
            fontWeight="600"
          >
            {card.nameVi.split('—')[0].trim()}
          </text>
        )}
      </g>
    </svg>
  );
});
