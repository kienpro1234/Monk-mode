import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';

export interface ZenModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  kicker?: string;
  icon?: React.ReactNode;
  headerRight?: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  children: React.ReactNode;
}

export const ZenModal: React.FC<ZenModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  kicker,
  icon,
  headerRight,
  footer,
  size = 'md',
  children,
}) => {
  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const content = (
    <div
      className="zmod-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className={`zmod-dialog is-${size}`}>
        <div className="zmod-header">
          <div className="zmod-header-main">
            {icon && <div className="zmod-header-icon">{icon}</div>}
            <div style={{ minWidth: 0 }}>
              {kicker && <span className="zmod-kicker">{kicker}</span>}
              <h3 className="zmod-title">{title}</h3>
              {subtitle && <p className="zmod-subtitle">{subtitle}</p>}
            </div>
          </div>

          <div className="zmod-header-right">
            {headerRight}
            <button
              type="button"
              className="zmod-close-btn"
              onClick={onClose}
              title="Đóng cửa sổ (Esc)"
              aria-label="Đóng"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        <div className="zmod-body">{children}</div>

        {footer && <div className="zmod-footer">{footer}</div>}
      </div>
    </div>
  );

  return createPortal(content, document.body);
};
