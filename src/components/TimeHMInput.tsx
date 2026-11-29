import React, { useEffect, useRef, useState } from 'react';

interface TimeHMInputProps {
  value: string;
  onChange: (nextHHMM: string) => void;
  allow24h?: boolean;
  compact?: boolean;
  ariaLabel?: string;
}

function splitHHMM(raw: string, allow24h: boolean): { hh: string; mm: string } {
  const trimmed = String(raw || '').trim();
  if (allow24h && trimmed === '24:00') {
    return { hh: '24', mm: '00' };
  }
  const m = /^(\d{1,2}):(\d{1,2})$/.exec(trimmed);
  if (!m) return { hh: '00', mm: '00' };
  const rawH = Number(m[1]);
  const rawM = Number(m[2]);
  if (allow24h && rawH >= 24) {
    return { hh: '24', mm: '00' };
  }
  const safeH = Math.max(0, Math.min(23, Number.isFinite(rawH) ? rawH : 0));
  const safeM = Math.max(0, Math.min(59, Number.isFinite(rawM) ? rawM : 0));
  return {
    hh: String(safeH).padStart(2, '0'),
    mm: String(safeM).padStart(2, '0'),
  };
}

function formatNormalizedTime(rawH: string, rawM: string, allow24h: boolean): {
  hh: string;
  mm: string;
  formatted: string;
} {
  const parsedH = rawH === '' ? 0 : Number(rawH) || 0;
  const parsedM = rawM === '' ? 0 : Number(rawM) || 0;
  if (allow24h && parsedH >= 24) {
    return { hh: '24', mm: '00', formatted: '24:00' };
  }
  const safeH = Math.max(0, Math.min(23, Math.floor(parsedH)));
  const safeM = Math.max(0, Math.min(59, Math.floor(parsedM)));
  const hh = String(safeH).padStart(2, '0');
  const mm = String(safeM).padStart(2, '0');
  return { hh, mm, formatted: `${hh}:${mm}` };
}

export const TimeHMInput: React.FC<TimeHMInputProps> = ({
  value,
  onChange,
  allow24h = false,
  compact = false,
  ariaLabel = 'Chọn giờ',
}) => {
  const init = splitHHMM(value, allow24h);
  const [hourText, setHourText] = useState<string>(init.hh);
  const [minText, setMinText] = useState<string>(init.mm);

  const hourTextRef = useRef(hourText);
  const minTextRef = useRef(minText);
  const focusedRef = useRef<'h' | 'm' | null>(null);
  const hourInputRef = useRef<HTMLInputElement | null>(null);
  const minInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (focusedRef.current !== null) return;
    const next = splitHHMM(value, allow24h);
    hourTextRef.current = next.hh;
    minTextRef.current = next.mm;
    setHourText(next.hh);
    setMinText(next.mm);
  }, [value, allow24h]);

  const commitIfChanged = (rawH: string, rawM: string, syncInputText: boolean) => {
    const res = formatNormalizedTime(rawH, rawM, allow24h);
    if (syncInputText) {
      hourTextRef.current = res.hh;
      minTextRef.current = res.mm;
      setHourText(res.hh);
      setMinText(res.mm);
    }
    if (res.formatted !== value) {
      onChange(res.formatted);
    }
  };

  const handleHourChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value;
    // Support pasting "10:30" or "1030" directly into the hour box
    const pastedColon = /^(\d{1,2})\s*[:hH]\s*(\d{1,2})$/.exec(raw.trim());
    if (pastedColon) {
      commitIfChanged(pastedColon[1], pastedColon[2], true);
      return;
    }
    const clean = raw.replace(/[^\d]/g, '').slice(0, 2);
    hourTextRef.current = clean;
    setHourText(clean);

    // Only auto-commit once BOTH hour digits are entered so typing "1" of "10" never clamps mid-keystroke!
    if (clean.length === 2) {
      const hNum = Number(clean);
      if (allow24h && hNum >= 24) {
        commitIfChanged('24', '00', true);
        return;
      }
      const safeH = String(Math.max(0, Math.min(23, hNum))).padStart(2, '0');
      hourTextRef.current = safeH;
      setHourText(safeH);
      const curM = minTextRef.current === '' ? '00' : minTextRef.current;
      commitIfChanged(safeH, curM, false);
      // Smoothly move focus to minutes box after typing 2 hour digits
      window.setTimeout(() => {
        if (minInputRef.current) {
          minInputRef.current.focus();
          minInputRef.current.select();
        }
      }, 0);
    }
  };

  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const clean = e.target.value.replace(/[^\d]/g, '').slice(0, 2);
    minTextRef.current = clean;
    setMinText(clean);

    if (clean.length === 2) {
      const mNum = Math.max(0, Math.min(59, Number(clean)));
      const safeM = String(mNum).padStart(2, '0');
      minTextRef.current = safeM;
      setMinText(safeM);
      const curH = hourTextRef.current === '' ? '00' : hourTextRef.current;
      commitIfChanged(curH, safeM, false);
    }
  };

  const nudgeHour = (delta: number) => {
    const maxH = allow24h ? 24 : 23;
    const curH = Number(hourTextRef.current) || 0;
    let nextH = curH + delta;
    if (nextH > maxH) nextH = 0;
    if (nextH < 0) nextH = maxH;
    const nextM = nextH === 24 ? '00' : minTextRef.current || '00';
    commitIfChanged(String(nextH), nextM, true);
  };

  const nudgeMin = (delta: number) => {
    const curH = Number(hourTextRef.current) || 0;
    const curM = Number(minTextRef.current) || 0;
    if (allow24h && curH === 24) {
      commitIfChanged('23', delta < 0 ? '55' : '00', true);
      return;
    }
    let nextM = curM + delta;
    let nextH = curH;
    if (nextM >= 60) {
      nextM -= 60;
      nextH = (nextH + 1) % 24;
    } else if (nextM < 0) {
      nextM += 60;
      nextH = (nextH + 23) % 24;
    }
    commitIfChanged(String(nextH), String(nextM), true);
  };

  return (
    <div
      className={`time-hm-24-wrap ${compact ? 'is-compact' : ''}`}
      role="group"
      aria-label={ariaLabel}
    >
      <input
        ref={hourInputRef}
        type="text"
        inputMode="numeric"
        aria-label={`${ariaLabel} (giờ)`}
        className="zen-input time-hm-box"
        value={hourText}
        placeholder="HH"
        onFocus={(e) => {
          focusedRef.current = 'h';
          e.currentTarget.select();
        }}
        onBlur={() => {
          focusedRef.current = null;
          commitIfChanged(hourTextRef.current, minTextRef.current, true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            nudgeHour(1);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            nudgeHour(-1);
          } else if (e.key === ':' || e.key === 'ArrowRight') {
            if (e.key === ':' || e.currentTarget.selectionStart === hourText.length) {
              e.preventDefault();
              minInputRef.current?.focus();
              minInputRef.current?.select();
            }
          } else if (e.key === 'Enter') {
            e.preventDefault();
            commitIfChanged(hourTextRef.current, minTextRef.current, true);
            e.currentTarget.blur();
          }
        }}
        onChange={handleHourChange}
      />
      <span className="time-hm-colon">:</span>
      <input
        ref={minInputRef}
        type="text"
        inputMode="numeric"
        aria-label={`${ariaLabel} (phút)`}
        className="zen-input time-hm-box"
        value={minText}
        placeholder="MM"
        onFocus={(e) => {
          focusedRef.current = 'm';
          e.currentTarget.select();
        }}
        onBlur={() => {
          focusedRef.current = null;
          commitIfChanged(hourTextRef.current, minTextRef.current, true);
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowUp') {
            e.preventDefault();
            nudgeMin(5);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            nudgeMin(-5);
          } else if (
            e.key === 'ArrowLeft' &&
            e.currentTarget.selectionStart === 0 &&
            e.currentTarget.selectionEnd === 0
          ) {
            e.preventDefault();
            hourInputRef.current?.focus();
            hourInputRef.current?.select();
          } else if (e.key === 'Backspace' && minText === '') {
            e.preventDefault();
            hourInputRef.current?.focus();
            hourInputRef.current?.select();
          } else if (e.key === 'Enter') {
            e.preventDefault();
            commitIfChanged(hourTextRef.current, minTextRef.current, true);
            e.currentTarget.blur();
          }
        }}
        onChange={handleMinChange}
      />
    </div>
  );
};
