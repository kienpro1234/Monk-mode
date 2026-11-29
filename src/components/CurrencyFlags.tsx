import React, { useState } from 'react';
import { CURRENCY_MAP } from '../services/currencyEngine';

interface CurrencyFlagProps {
  code: string;
  size?: number;
}

const FALLBACK_COLORS = [
  '#1b5e20',
  '#0d47a1',
  '#4a148c',
  '#b71c1c',
  '#006064',
  '#e65100',
  '#263238',
  '#1a237e',
];

function hashCodeColor(str: string): string {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0;
  return FALLBACK_COLORS[Math.abs(h) % FALLBACK_COLORS.length];
}

/**
 * Crisp circular inline SVG flags for top world currencies + Crypto/Metals (100% offline-ready on Windows!),
 * with circular FlagCDN fallback + clean badge fallback for the remaining 50+ currencies.
 */
export const CurrencyFlag: React.FC<CurrencyFlagProps> = ({ code, size = 38 }) => {
  const upper = code.toUpperCase();
  const meta = CURRENCY_MAP[upper];
  const cc = meta?.countryCode || upper.slice(0, 2).toLowerCase();
  const [imgErr, setImgErr] = useState(false);

  const svgProps = {
    width: size,
    height: size,
    viewBox: '0 0 40 40',
    className: 'cur-flag-svg',
    style: { width: size, height: size, borderRadius: '50%', flexShrink: 0, display: 'block' },
  };

  // Hand-crafted circular inline SVGs for the major currencies (100% crisp & works offline)
  switch (upper) {
    case 'VND':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#da251d" />
          <polygon
            fill="#ffde00"
            points="20,9 22.8,17.2 31.4,17.2 24.4,22.2 27.1,30.4 20,25.4 12.9,30.4 15.6,22.2 8.6,17.2 17.2,17.2"
          />
        </svg>
      );

    case 'USD':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-us-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-us-${size})`}>
            <rect width="40" height="40" fill="#ffffff" />
            {[0, 6.2, 12.4, 18.6, 24.8, 31, 37.2].map((y, idx) => (
              <rect key={idx} x="0" y={y} width="40" height="3.1" fill="#c62828" />
            ))}
            <rect x="0" y="0" width="21" height="21.7" fill="#1a3b8c" />
            {[4, 9.5, 15].map((y) =>
              [3.5, 8.5, 13.5, 18].map((x) => (
                <circle key={`${x}-${y}`} cx={x} cy={y} r="1.05" fill="#ffffff" />
              ))
            )}
            {[6.8, 12.2, 17.8].map((y) =>
              [6, 11, 16].map((x) => (
                <circle key={`b-${x}-${y}`} cx={x} cy={y} r="1.05" fill="#ffffff" />
              ))
            )}
          </g>
        </svg>
      );

    case 'CNY':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#de2910" />
          <polygon
            fill="#ffde00"
            points="12,10 13.6,14.6 18.4,14.6 14.5,17.4 16,22 12,19.1 8,22 9.5,17.4 5.6,14.6 10.4,14.6"
          />
          <circle cx="21" cy="10.5" r="1.45" fill="#ffde00" />
          <circle cx="23.5" cy="14" r="1.45" fill="#ffde00" />
          <circle cx="23.5" cy="18.5" r="1.45" fill="#ffde00" />
          <circle cx="21" cy="22" r="1.45" fill="#ffde00" />
        </svg>
      );

    case 'EUR':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#003399" />
          {Array.from({ length: 12 }).map((_, idx) => {
            const ang = (idx * 30 * Math.PI) / 180;
            const cx = 20 + Math.cos(ang) * 12.2;
            const cy = 20 + Math.sin(ang) * 12.2;
            return <circle key={idx} cx={cx} cy={cy} r="1.6" fill="#ffcc00" />;
          })}
        </svg>
      );

    case 'GBP':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-gb-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-gb-${size})`}>
            <rect width="40" height="40" fill="#012169" />
            <path d="M0,0 L40,40 M40,0 L0,40" stroke="#ffffff" strokeWidth="7" />
            <path d="M0,0 L40,40 M40,0 L0,40" stroke="#c8102e" strokeWidth="3.2" />
            <path d="M20,0 V40 M0,20 H40" stroke="#ffffff" strokeWidth="10" />
            <path d="M20,0 V40 M0,20 H40" stroke="#c8102e" strokeWidth="5.8" />
          </g>
        </svg>
      );

    case 'JPY':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#f7f7f7" />
          <circle cx="20" cy="20" r="9.5" fill="#bc002d" />
        </svg>
      );

    case 'KRW':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#ffffff" />
          <path d="M11.5,20 A8.5,8.5 0 0,1 28.5,20 A4.25,4.25 0 0,1 20,20 A4.25,4.25 0 0,0 11.5,20 Z" fill="#cd2e3a" />
          <path d="M28.5,20 A8.5,8.5 0 0,1 11.5,20 A4.25,4.25 0 0,1 20,20 A4.25,4.25 0 0,0 28.5,20 Z" fill="#0047a0" />
          <g stroke="#111" strokeWidth="1.6">
            <line x1="8" y1="11" x2="12" y2="7" />
            <line x1="10" y1="13" x2="14" y2="9" />
            <line x1="28" y1="7" x2="32" y2="11" />
            <line x1="26" y1="9" x2="30" y2="13" />
            <line x1="8" y1="29" x2="12" y2="33" />
            <line x1="28" y1="33" x2="32" y2="29" />
          </g>
        </svg>
      );

    case 'CAD':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-ca-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-ca-${size})`}>
            <rect width="40" height="40" fill="#ffffff" />
            <rect x="0" y="0" width="10" height="40" fill="#d80621" />
            <rect x="30" y="0" width="10" height="40" fill="#d80621" />
            <path
              fill="#d80621"
              d="M20,10 L21.8,14.8 L25.5,13.6 L24.2,17.8 L28,18.2 L25.2,21.5 L26.2,24 L21.2,23.2 L21,28.5 H19 L18.8,23.2 L13.8,24 L14.8,21.5 L12,18.2 L15.8,17.8 L14.5,13.6 L18.2,14.8 Z"
            />
          </g>
        </svg>
      );

    case 'AUD':
    case 'NZD':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-au-${upper}-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-au-${upper}-${size})`}>
            <rect width="40" height="40" fill="#012169" />
            <rect x="0" y="0" width="21" height="19" fill="#012169" />
            <path d="M0,0 L21,19 M21,0 L0,19" stroke="#ffffff" strokeWidth="3.2" />
            <path d="M0,0 L21,19 M21,0 L0,19" stroke="#c8102e" strokeWidth="1.5" />
            <path d="M10.5,0 V19 M0,9.5 H21" stroke="#ffffff" strokeWidth="5" />
            <path d="M10.5,0 V19 M0,9.5 H21" stroke="#c8102e" strokeWidth="2.8" />
            <circle cx="11" cy="29" r="3.1" fill={upper === 'NZD' ? '#c8102e' : '#ffffff'} />
            <circle cx="30" cy="12" r="2.1" fill={upper === 'NZD' ? '#c8102e' : '#ffffff'} />
            <circle cx="34" cy="20" r="1.8" fill={upper === 'NZD' ? '#c8102e' : '#ffffff'} />
            <circle cx="29" cy="29" r="2.1" fill={upper === 'NZD' ? '#c8102e' : '#ffffff'} />
            <circle cx="25" cy="21" r="1.6" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'CHF':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#d52b1e" />
          <rect x="16.5" y="9" width="7" height="22" rx="1" fill="#ffffff" />
          <rect x="9" y="16.5" width="22" height="7" rx="1" fill="#ffffff" />
        </svg>
      );

    case 'INR':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-in-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-in-${size})`}>
            <rect x="0" y="0" width="40" height="13.5" fill="#ff9933" />
            <rect x="0" y="13.5" width="40" height="13" fill="#ffffff" />
            <rect x="0" y="26.5" width="40" height="13.5" fill="#138808" />
            <circle cx="20" cy="20" r="4.6" fill="none" stroke="#000080" strokeWidth="1.4" />
            <circle cx="20" cy="20" r="1.4" fill="#000080" />
          </g>
        </svg>
      );

    case 'SGD':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-sg-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-sg-${size})`}>
            <rect x="0" y="0" width="40" height="20" fill="#ef3340" />
            <rect x="0" y="20" width="40" height="20" fill="#ffffff" />
            <circle cx="14" cy="11" r="5.2" fill="#ffffff" />
            <circle cx="16" cy="11" r="4.6" fill="#ef3340" />
            <circle cx="19" cy="8.5" r="1" fill="#ffffff" />
            <circle cx="21.5" cy="10.2" r="1" fill="#ffffff" />
            <circle cx="20.5" cy="13" r="1" fill="#ffffff" />
            <circle cx="17.5" cy="13" r="1" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'THB':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-th-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-th-${size})`}>
            <rect x="0" y="0" width="40" height="6.8" fill="#a51931" />
            <rect x="0" y="6.8" width="40" height="6.2" fill="#f4f5f8" />
            <rect x="0" y="13" width="40" height="14" fill="#2d2a4a" />
            <rect x="0" y="27" width="40" height="6.2" fill="#f4f5f8" />
            <rect x="0" y="33.2" width="40" height="6.8" fill="#a51931" />
          </g>
        </svg>
      );

    case 'TWD':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-tw-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-tw-${size})`}>
            <rect width="40" height="40" fill="#fe0000" />
            <rect x="0" y="0" width="21" height="21" fill="#000095" />
            <circle cx="11" cy="11" r="4.6" fill="#ffffff" />
            <circle cx="11" cy="11" r="3.4" fill="#000095" />
            <circle cx="11" cy="11" r="2.6" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'HKD':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#de2910" />
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="20"
              cy="12.5"
              rx="3.2"
              ry="6"
              fill="#ffffff"
              transform={`rotate(${deg} 20 20)`}
            />
          ))}
          <circle cx="20" cy="20" r="2.4" fill="#de2910" />
        </svg>
      );

    case 'RUB':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-ru-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-ru-${size})`}>
            <rect x="0" y="0" width="40" height="13.5" fill="#ffffff" />
            <rect x="0" y="13.5" width="40" height="13" fill="#0039a6" />
            <rect x="0" y="26.5" width="40" height="13.5" fill="#d52b1e" />
          </g>
        </svg>
      );

    case 'IDR':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-id-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-id-${size})`}>
            <rect x="0" y="0" width="40" height="20" fill="#ce1126" />
            <rect x="0" y="20" width="40" height="20" fill="#ffffff" />
          </g>
        </svg>
      );

    case 'MYR':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-my-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-my-${size})`}>
            <rect width="40" height="40" fill="#ffffff" />
            {[0, 6.2, 12.4, 18.6, 24.8, 31, 37.2].map((y, idx) => (
              <rect key={idx} x="0" y={y} width="40" height="3.1" fill="#cc0001" />
            ))}
            <rect x="0" y="0" width="21" height="21" fill="#010066" />
            <circle cx="10.5" cy="11" r="5" fill="#ffcc00" />
            <circle cx="12.3" cy="11" r="4.2" fill="#010066" />
            <circle cx="15.5" cy="11" r="2.2" fill="#ffcc00" />
          </g>
        </svg>
      );

    case 'PHP':
      return (
        <svg {...svgProps}>
          <defs>
            <clipPath id={`fl-ph-${size}`}>
              <circle cx="20" cy="20" r="20" />
            </clipPath>
          </defs>
          <g clipPath={`url(#fl-ph-${size})`}>
            <rect x="0" y="0" width="40" height="20" fill="#0038a8" />
            <rect x="0" y="20" width="40" height="20" fill="#ce1126" />
            <polygon points="0,0 21,20 0,40" fill="#ffffff" />
            <circle cx="7.5" cy="20" r="3.4" fill="#fcd116" />
          </g>
        </svg>
      );

    case 'BTC':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#f7931a" />
          <text x="20" y="26.5" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="800" fontFamily="sans-serif">
            ₿
          </text>
        </svg>
      );

    case 'ETH':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#627eea" />
          <polygon points="20,7 12.5,20.2 20,24.6 27.5,20.2" fill="#ffffff" opacity="0.95" />
          <polygon points="20,26.8 12.5,22.4 20,33 27.5,22.4" fill="#dbe3ff" />
        </svg>
      );

    case 'USDT':
      return (
        <svg {...svgProps}>
          <circle cx="20" cy="20" r="20" fill="#26a17b" />
          <text x="20" y="26.5" textAnchor="middle" fill="#ffffff" fontSize="20" fontWeight="800" fontFamily="sans-serif">
            ₮
          </text>
        </svg>
      );

    case 'XAU':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id={`fl-xau-${size}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#ffe57f" />
              <stop offset="100%" stopColor="#c78a12" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="20" fill={`url(#fl-xau-${size})`} />
          <text x="20" y="24.5" textAnchor="middle" fill="#2a1b00" fontSize="13.5" fontWeight="900" fontFamily="sans-serif">
            Au
          </text>
        </svg>
      );

    case 'XAG':
      return (
        <svg {...svgProps}>
          <defs>
            <linearGradient id={`fl-xag-${size}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#eceff1" />
              <stop offset="100%" stopColor="#78909c" />
            </linearGradient>
          </defs>
          <circle cx="20" cy="20" r="20" fill={`url(#fl-xag-${size})`} />
          <text x="20" y="24.5" textAnchor="middle" fill="#182228" fontSize="13.5" fontWeight="900" fontFamily="sans-serif">
            Ag
          </text>
        </svg>
      );

    default:
      if (!imgErr && cc.length === 2) {
        return (
          <img
            src={`https://flagcdn.com/w80/${cc}.png`}
            alt={upper}
            className="cur-flag-img"
            style={{
              width: size,
              height: size,
              borderRadius: '50%',
              objectFit: 'cover',
              flexShrink: 0,
              display: 'block',
            }}
            onError={() => setImgErr(true)}
          />
        );
      }
      return (
        <span
          className="cur-flag-fallback"
          style={{
            width: size,
            height: size,
            borderRadius: '50%',
            background: hashCodeColor(upper),
            color: '#fff',
            fontSize: Math.max(10, Math.round(size * 0.34)),
            fontWeight: 800,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
            letterSpacing: '0.02em',
          }}
        >
          {upper.slice(0, 3)}
        </span>
      );
  }
};
