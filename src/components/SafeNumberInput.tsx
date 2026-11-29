import React, { useEffect, useRef, useState } from 'react';

interface SafeNumberInputProps {
  value: number;
  onChange: (nextVal: number) => void;
  min?: number;
  max?: number;
  fallback?: number;
  className?: string;
  style?: React.CSSProperties;
  placeholder?: string;
  ariaLabel?: string;
  autoFocus?: boolean;
}

/**
 * Ô nhập số nguyên an toàn:
 * - Cho phép xóa trắng (Backspace) để gõ số mới mà không bị kẹt số "0".
 * - Không kẹp giá trị sớm giữa lúc đang gõ (VD: gõ "10" khi min=5 sẽ không biến phím "1" thành "5").
 * - Tự động chuẩn hóa vào khoảng [min, max] khi rời ô (blur) hoặc nhấn Enter.
 */
export const SafeNumberInput: React.FC<SafeNumberInputProps> = ({
  value,
  onChange,
  min = 0,
  max = 99999,
  fallback,
  className = 'zen-input',
  style,
  placeholder,
  ariaLabel,
  autoFocus,
}) => {
  const [text, setText] = useState<string>(() =>
    Number.isFinite(value) ? String(Math.round(value)) : ''
  );
  const textRef = useRef(text);
  const focusedRef = useRef(false);

  useEffect(() => {
    if (focusedRef.current) return;
    const nextStr = Number.isFinite(value) ? String(Math.round(value)) : '';
    textRef.current = nextStr;
    setText(nextStr);
  }, [value]);

  const commitNormalized = () => {
    const raw = textRef.current.trim();
    const defaultVal = fallback !== undefined ? fallback : Math.max(min, Math.round(value || min));
    const parsed = raw === '' ? defaultVal : Number(raw);
    const clamped = Math.max(
      min,
      Math.min(max, Math.round(Number.isFinite(parsed) ? parsed : defaultVal))
    );
    const nextStr = String(clamped);
    textRef.current = nextStr;
    setText(nextStr);
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  return (
    <input
      type="text"
      inputMode="numeric"
      aria-label={ariaLabel}
      className={className}
      style={style}
      placeholder={placeholder}
      autoFocus={autoFocus}
      value={text}
      onFocus={(e) => {
        focusedRef.current = true;
        e.currentTarget.select();
      }}
      onBlur={() => {
        focusedRef.current = false;
        commitNormalized();
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          commitNormalized();
        }
      }}
      onChange={(e) => {
        const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 6);
        textRef.current = clean;
        setText(clean);
        if (clean !== '') {
          const parsed = Number(clean);
          if (Number.isFinite(parsed) && parsed >= min && parsed <= max) {
            onChange(parsed);
          }
        }
      }}
    />
  );
};
