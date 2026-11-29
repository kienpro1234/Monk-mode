import React, { useEffect, useRef, useState } from 'react';

export interface SmartNumberInputProps {
  value: number;
  onChange: (next: number) => void;
  /** Shows live comma thousand separators (e.g. 12,000,000) */
  formatThousands?: boolean;
  /** Shows inline quick buttons: 000 (x1,000) & 000000 (x1,000,000) + readable VN suffix hint */
  showZeroShortcuts?: boolean;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  min?: number;
  max?: number;
  placeholder?: string;
  className?: string;
  style?: React.CSSProperties;
  suffix?: string;
}

/** Formats raw numeric string (e.g. "12000000.5") with comma thousands ("12,000,000.5"), stripping leading zeros */
export function formatNumericStringWithCommas(
  raw: string,
  options: { formatThousands?: boolean; allowDecimal?: boolean; allowNegative?: boolean } = {}
): string {
  const { formatThousands = true, allowDecimal = false, allowNegative = false } = options;
  if (!raw) return '';

  let s = raw.replace(/,/g, '').replace(/\s+/g, '');
  let neg = '';
  if (allowNegative && s.startsWith('-')) {
    neg = '-';
    s = s.slice(1);
  }
  s = s.replace(/-/g, '');

  let intPart = s;
  let decPart = '';
  let hasDot = false;

  if (allowDecimal) {
    const dotIdx = s.indexOf('.');
    if (dotIdx !== -1) {
      hasDot = true;
      intPart = s.slice(0, dotIdx).replace(/\D/g, '');
      decPart = s.slice(dotIdx + 1).replace(/\D/g, '');
    } else {
      intPart = s.replace(/\D/g, '');
    }
  } else {
    intPart = s.replace(/\D/g, '');
  }

  // Strip redundant leading zeros (keep single "0" when followed by decimal or alone)
  if (intPart.length > 1) {
    intPart = intPart.replace(/^0+/, '') || '0';
  } else if (intPart === '' && hasDot) {
    intPart = '0';
  }

  const formattedInt =
    formatThousands && intPart ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',') : intPart;

  if (hasDot) return `${neg}${formattedInt}.${decPart}`;
  if (!formattedInt && neg) return '-';
  return `${neg}${formattedInt}`;
}

export function formatVietnameseMoneyHint(val: number): string | null {
  const abs = Math.abs(val);
  if (!Number.isFinite(abs) || abs < 1_000_000) return null;
  const sign = val < 0 ? '−' : '';
  if (abs >= 1_000_000_000) {
    const ty = abs / 1_000_000_000;
    return `${sign}${Number(ty.toFixed(3)).toString().replace('.', ',')} tỷ đồng`;
  }
  const tr = abs / 1_000_000;
  return `${sign}${Number(tr.toFixed(3)).toString().replace('.', ',')} triệu đồng`;
}

/**
 * VIP Smart Numeric & Money Input:
 * - Zero leading-zero bugs (never produces "07" or "003000000"!)
 * - Real-time thousand separators ("12,000,000") with accurate cursor preservation
 * - Built-in 1-click "000" (+3 zeros) and "000000" (+6 zeros) quick buttons for rapid money entry
 * - Live readable Vietnamese unit hint ("= 12 triệu đồng") for large amounts
 */
export const SmartNumberInput: React.FC<SmartNumberInputProps> = ({
  value,
  onChange,
  formatThousands = true,
  showZeroShortcuts = false,
  allowDecimal = false,
  allowNegative = false,
  min,
  max,
  placeholder = '0',
  className = 'zen-input',
  style,
  suffix,
}) => {
  const toDisplay = (v: number): string => {
    if (!Number.isFinite(v)) return '';
    return formatNumericStringWithCommas(String(v), {
      formatThousands,
      allowDecimal,
      allowNegative,
    });
  };

  const [text, setText] = useState<string>(() => toDisplay(value));
  const [isFocused, setIsFocused] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Sync external programmatic value changes (e.g. preset buttons) when not mid-edit with trailing dot/empty
  useEffect(() => {
    const parsedCur = Number(text.replace(/,/g, ''));
    if (isFocused) {
      if (text === '' && value === 0) return;
      if (text === '-' && value === 0) return;
      if (text.endsWith('.') && parsedCur === value) return;
      if (Number.isFinite(parsedCur) && parsedCur === value) return;
    }
    setText(toDisplay(value));
  }, [value]);

  const clampValue = (n: number): number => {
    let out = n;
    if (typeof min === 'number' && out < min) out = min;
    if (typeof max === 'number' && out > max) out = max;
    return out;
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const el = e.target;
    const raw = el.value;
    const caret = el.selectionStart ?? raw.length;

    // Count meaningful numeric chars before cursor so caret stays right where the user is typing!
    const charsBeforeCaret = raw.slice(0, caret).replace(/,/g, '').length;

    const formatted = formatNumericStringWithCommas(raw, {
      formatThousands,
      allowDecimal,
      allowNegative,
    });
    setText(formatted);

    // Restore cursor after commas shift
    window.requestAnimationFrame(() => {
      const targetEl = inputRef.current;
      if (!targetEl || document.activeElement !== targetEl) return;
      let seen = 0;
      let nextPos = formatted.length;
      for (let i = 0; i < formatted.length; i++) {
        if (formatted[i] !== ',') seen++;
        if (seen >= charsBeforeCaret) {
          nextPos = i + 1;
          break;
        }
      }
      if (charsBeforeCaret === 0) nextPos = 0;
      targetEl.setSelectionRange(nextPos, nextPos);
    });

    const cleanNumStr = formatted.replace(/,/g, '');
    if (cleanNumStr === '' || cleanNumStr === '-' || cleanNumStr === '.') {
      onChange(0);
      return;
    }
    const parsed = Number(cleanNumStr);
    if (Number.isFinite(parsed)) {
      onChange(parsed);
    }
  };

  const handleBlur = () => {
    setIsFocused(false);
    const cleanNumStr = text.replace(/,/g, '');
    const parsed = Number(cleanNumStr);
    const finalVal = Number.isFinite(parsed) && cleanNumStr !== '' ? clampValue(parsed) : clampValue(0);
    if (finalVal !== value) onChange(finalVal);
    setText(toDisplay(finalVal));
  };

  const handleMultiplyZeros = (factor: number) => {
    const cleanNumStr = text.replace(/,/g, '');
    const parsed = Number(cleanNumStr);
    const base = Number.isFinite(parsed) && parsed !== 0 ? parsed : 1;
    const hardCap = typeof max === 'number' ? Math.min(max, 999_999_999_999_999) : 999_999_999_999_999;
    const rawNext = Math.round(base * factor * 1e6) / 1e6;
    if (!Number.isFinite(rawNext) || Math.abs(rawNext) > hardCap) {
      inputRef.current?.focus();
      return;
    }
    const next = clampValue(rawNext);
    onChange(next);
    setText(toDisplay(next));
    inputRef.current?.focus();
  };

  const vnHint = showZeroShortcuts ? formatVietnameseMoneyHint(value) : null;

  return (
    <div className="sn-input-root" style={style}>
      <div className="sn-input-row">
        <input
          ref={inputRef}
          type="text"
          inputMode={allowDecimal ? 'decimal' : 'numeric'}
          className={`${className} sn-input-field`}
          value={text}
          onFocus={() => setIsFocused(true)}
          onBlur={handleBlur}
          onChange={handleChange}
          placeholder={placeholder}
          spellCheck={false}
          autoComplete="off"
        />

        {suffix && <span className="sn-input-suffix">{suffix}</span>}

        {showZeroShortcuts && (
          <div className="sn-zero-btns">
            <button
              type="button"
              className="sn-zero-btn"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleMultiplyZeros(1_000)}
              title="Thêm 3 số 0 (× 1,000 — Nghìn)"
            >
              000
            </button>
            <button
              type="button"
              className="sn-zero-btn is-mil"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleMultiplyZeros(1_000_000)}
              title="Thêm 6 số 0 (× 1,000,000 — Triệu)"
            >
              000000
            </button>
          </div>
        )}
      </div>

      {vnHint && <span className="sn-vn-hint">≈ {vnHint}</span>}
    </div>
  );
};
