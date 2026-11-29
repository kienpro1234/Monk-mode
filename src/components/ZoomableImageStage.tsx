import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Maximize2, RotateCw, ZoomIn, ZoomOut } from 'lucide-react';

interface ZoomableImageStageProps {
  src: string;
  alt: string;
  stageHeight?: string;
}

const MIN_SCALE = 1;
const MAX_SCALE = 5;

export const ZoomableImageStage: React.FC<ZoomableImageStageProps> = ({
  src,
  alt,
  stageHeight = '66vh',
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [rotation, setRotation] = useState<number>(0);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const dragStartRef = useRef<{
    clientX: number;
    clientY: number;
    panX: number;
    panY: number;
  } | null>(null);

  const clampScale = (next: number) =>
    Math.max(MIN_SCALE, Math.min(MAX_SCALE, Math.round(next * 100) / 100));

  const resetView = useCallback(() => {
    setScale(1);
    setPan({ x: 0, y: 0 });
    setRotation(0);
  }, []);

  // Reset zoom/pan/rotation cleanly whenever user switches to another image
  useEffect(() => {
    resetView();
  }, [src, resetView]);

  const applyScaleAtPoint = useCallback(
    (nextScaleRaw: number, clientX?: number, clientY?: number) => {
      const nextScale = clampScale(nextScaleRaw);
      if (nextScale <= 1) {
        setScale(1);
        setPan({ x: 0, y: 0 });
        return;
      }

      setScale((prevScale) => {
        if (
          clientX !== undefined &&
          clientY !== undefined &&
          stageRef.current &&
          prevScale > 0
        ) {
          const rect = stageRef.current.getBoundingClientRect();
          const cx = clientX - (rect.left + rect.width / 2);
          const cy = clientY - (rect.top + rect.height / 2);
          const ratio = nextScale / prevScale;
          setPan((prevPan) => ({
            x: cx - (cx - prevPan.x) * ratio,
            y: cy - (cy - prevPan.y) * ratio,
          }));
        }
        return nextScale;
      });
    },
    []
  );

  // Non-passive wheel listener so wheel zoom never scrolls the page behind
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.18 : 1 / 1.18;
      setScale((prev) => {
        const next = clampScale(prev * factor);
        if (next <= 1) {
          setPan({ x: 0, y: 0 });
          return 1;
        }
        const rect = el.getBoundingClientRect();
        const cx = e.clientX - (rect.left + rect.width / 2);
        const cy = e.clientY - (rect.top + rect.height / 2);
        const ratio = next / prev;
        setPan((prevPan) => ({
          x: cx - (cx - prevPan.x) * ratio,
          y: cy - (cy - prevPan.y) * ratio,
        }));
        return next;
      });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Global drag-to-pan listeners while dragging
  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => {
      const d = dragStartRef.current;
      if (!d) return;
      setPan({
        x: d.panX + (e.clientX - d.clientX),
        y: d.panY + (e.clientY - d.clientY),
      });
    };
    const onUp = () => {
      dragStartRef.current = null;
      setIsDragging(false);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
  }, [isDragging]);

  // Keyboard zoom shortcuts (+, -, 0, R)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        setScale((prev) => clampScale(prev + 0.35));
      } else if (e.key === '-') {
        e.preventDefault();
        setScale((prev) => {
          const next = clampScale(prev - 0.35);
          if (next <= 1) setPan({ x: 0, y: 0 });
          return next;
        });
      } else if (e.key === '0') {
        e.preventDefault();
        resetView();
      } else if (e.key === 'r' || e.key === 'R') {
        e.preventDefault();
        setRotation((r) => (r + 90) % 360);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [resetView]);

  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0 || scale <= 1) return;
    e.preventDefault();
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    setIsDragging(true);
  };

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (scale > 1.05) {
      setScale(1);
      setPan({ x: 0, y: 0 });
    } else {
      applyScaleAtPoint(2.25, e.clientX, e.clientY);
    }
  };

  const pct = Math.round(scale * 100);

  return (
    <div className="zoomable-stage-wrapper">
      <div className="zoomable-toolbar">
        <div className="zoomable-toolbar-group">
          <button
            type="button"
            className="zoomable-tool-btn"
            disabled={scale <= MIN_SCALE}
            onClick={() => applyScaleAtPoint(scale - 0.35)}
            title="Thu nhỏ (Phím - hoặc cuộn chuột xuống)"
          >
            <ZoomOut size={14} />
          </button>

          <button
            type="button"
            className="zoomable-pct-btn"
            onClick={resetView}
            title="Bấm để đặt lại vừa khung 100% (Phím 0)"
          >
            {pct}%
          </button>

          <button
            type="button"
            className="zoomable-tool-btn"
            disabled={scale >= MAX_SCALE}
            onClick={() => applyScaleAtPoint(scale + 0.35)}
            title="Phóng to (Phím + hoặc cuộn chuột lên)"
          >
            <ZoomIn size={14} />
          </button>

          <span className="zoomable-sep" />

          {[1, 2, 3].map((preset) => (
            <button
              key={preset}
              type="button"
              className={`zoomable-preset-btn ${Math.abs(scale - preset) < 0.12 ? 'active' : ''}`}
              onClick={() => applyScaleAtPoint(preset)}
            >
              {preset * 100}%
            </button>
          ))}
        </div>

        <div className="zoomable-toolbar-group">
          <button
            type="button"
            className="zoomable-tool-btn"
            onClick={() => setRotation((r) => (r + 90) % 360)}
            title="Xoay ảnh 90° (Phím R)"
          >
            <RotateCw size={14} />
            <span>Xoay</span>
          </button>

          <button
            type="button"
            className="zoomable-tool-btn"
            onClick={resetView}
            disabled={scale === 1 && rotation === 0 && pan.x === 0 && pan.y === 0}
            title="Đặt lại vừa khung (Phím 0)"
          >
            <Maximize2 size={13} />
            <span>Vừa khung</span>
          </button>
        </div>
      </div>

      <div
        ref={stageRef}
        className={`zoomable-viewport ${scale > 1 ? 'is-zoomed' : ''} ${
          isDragging ? 'is-dragging' : ''
        }`}
        style={{ height: stageHeight }}
        onMouseDown={handleMouseDown}
        onDoubleClick={handleDoubleClick}
        title={
          scale > 1
            ? 'Kéo chuột để di chuyển vùng xem • Cuộn chuột để phóng/thu • Nhấp đúp để về 100%'
            : 'Cuộn chuột hoặc nhấp đúp lên ảnh để phóng to xem chi tiết'
        }
      >
        <img
          src={src}
          alt={alt}
          draggable={false}
          className="zoomable-img"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${scale}) rotate(${rotation}deg)`,
            transition: isDragging ? 'none' : 'transform 0.14s ease-out',
          }}
        />
      </div>

      <div className="zoomable-hint-bar">
        <span>
          🖱️ Cuộn chuột để phóng to/thu nhỏ (tới 500%) &bull; Nhấp đúp để phóng nhanh 225% &bull;{' '}
          {scale > 1 ? 'Giữ chuột kéo để soi mọi góc ảnh' : 'Phím tắt: + / − / 0 / R xoay ảnh'}
        </span>
      </div>
    </div>
  );
};
