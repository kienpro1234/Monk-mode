import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef } from 'react';

export interface AutoGrowTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  minRows?: number;
  maxRows?: number;
  onCtrlEnter?: () => void;
}

export const AutoGrowTextarea = forwardRef<HTMLTextAreaElement, AutoGrowTextareaProps>(
  (
    {
      minRows = 1,
      maxRows = 8,
      onCtrlEnter,
      className = '',
      value,
      onKeyDown,
      style,
      rows,
      ...rest
    },
    ref
  ) => {
    const innerRef = useRef<HTMLTextAreaElement | null>(null);
    useImperativeHandle(ref, () => innerRef.current as HTMLTextAreaElement);

    const resize = useCallback(() => {
      if (typeof window === 'undefined') return;
      const el = innerRef.current;
      if (!el) return;
      el.style.height = 'auto';
      const maxHeightPx = Math.max(40, maxRows * 22 + 18);
      const nextHeight = Math.min(el.scrollHeight, maxHeightPx);
      if (nextHeight > 0) {
        el.style.height = `${nextHeight}px`;
      }
      el.style.overflowY = el.scrollHeight > maxHeightPx ? 'auto' : 'hidden';
    }, [maxRows]);

    useEffect(() => {
      resize();
    }, [value, resize]);

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        if (onCtrlEnter) {
          onCtrlEnter();
        } else {
          e.currentTarget.form?.requestSubmit();
        }
        return;
      }
      if (onKeyDown) {
        onKeyDown(e);
      }
    };

    return (
      <textarea
        ref={innerRef}
        rows={rows ?? minRows}
        value={value}
        className={`zen-input zen-autogrow-textarea ${className}`.trim()}
        onKeyDown={handleKeyDown}
        style={style}
        {...rest}
      />
    );
  }
);

AutoGrowTextarea.displayName = 'AutoGrowTextarea';
