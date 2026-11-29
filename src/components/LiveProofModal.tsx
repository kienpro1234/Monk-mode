import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardPaste,
  Image as ImageIcon,
  Monitor,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ProofAnalysisResult } from '../types/models';
import {
  compressImagePreservingAspect,
  drawImageCoverPreserveAspect,
  inspectImageProof,
  stampProofPhoto,
} from '../utils/proofOfWork';
import { desktopBridge, ScreenSourceItem } from '../services/desktopBridge';
import { AutoGrowTextarea } from './AutoGrowTextarea';
import { soundEngine } from '../utils/soundEngine';

export interface ConfirmedProofBatchItem {
  dataUrl: string;
  analysis: ProofAnalysisResult;
  caption: string;
}

interface QueuedProofDraft {
  id: string;
  rawUrl: string;
  stampedUrl: string;
  analysis: ProofAnalysisResult;
  caption: string;
  width: number;
  height: number;
  label?: string;
}

interface LiveProofModalProps {
  isOpen: boolean;
  taskTitle: string;
  initialCaption?: string;
  markCompleteAfterProof?: boolean;
  onConfirmProofBatch: (items: ConfirmedProofBatchItem[]) => void;
  onCancel: () => void;
}

export const LiveProofModal: React.FC<LiveProofModalProps> = ({
  isOpen,
  taskTitle,
  initialCaption = '',
  markCompleteAfterProof = false,
  onConfirmProofBatch,
  onCancel,
}) => {
  const [captureMode, setCaptureMode] = useState<'UPLOAD' | 'SCREEN' | 'WEBCAM'>('UPLOAD');
  const [screenSources, setScreenSources] = useState<ScreenSourceItem[]>([]);
  const [loadingScreen, setLoadingScreen] = useState(false);
  const [webcamError, setWebcamError] = useState<string | null>(null);

  // Multi-image batch queue
  const [queue, setQueue] = useState<QueuedProofDraft[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [useWatermarkSeal, setUseWatermarkSeal] = useState(true);
  const [processingCount, setProcessingCount] = useState(0);
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const defaultCaptionRef = useRef(initialCaption || `Hoàn thành: ${taskTitle}`);
  defaultCaptionRef.current = initialCaption || `Hoàn thành: ${taskTitle}`;

  const stopWebcam = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  const loadScreenCaptures = async () => {
    setLoadingScreen(true);
    const sources = await desktopBridge.getScreenCaptureSources();
    setScreenSources(sources);
    setLoadingScreen(false);
  };

  const startWebcam = async () => {
    setWebcamError(null);
    stopWebcam();
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setWebcamError(
        'Máy tính hiện không gắn Webcam rời hoặc quyền Camera đang đóng. Bạn có thể chuyển sang tab "Tải Nhiều Ảnh / Kéo Thả / Ctrl+V" hoặc "Chụp Màn Hình".'
      );
    }
  };

  useEffect(() => {
    if (!isOpen) {
      stopWebcam();
      return;
    }
    setQueue([]);
    setSelectedId(null);
    setProcessingCount(0);
    setCaptureMode('UPLOAD');

    return () => {
      stopWebcam();
    };
  }, [isOpen, initialCaption, taskTitle]);

  useEffect(() => {
    if (!isOpen) return;
    if (captureMode === 'SCREEN') {
      stopWebcam();
      void loadScreenCaptures();
    } else if (captureMode === 'WEBCAM') {
      void startWebcam();
    } else {
      stopWebcam();
    }
  }, [isOpen, captureMode]);

  const appendCapturedDataUrl = useCallback(
    async (
      input: string | Blob,
      source: 'UPLOAD' | 'CLIPBOARD' | 'WEBCAM' | 'SCREEN',
      label?: string
    ) => {
      setProcessingCount((c) => c + 1);
      try {
        const compressed = await compressImagePreservingAspect(input, {
          maxLongEdge: 1600,
          quality: 0.9,
        });
        const res = await inspectImageProof(compressed.dataUrl, source);
        const stamped = await stampProofPhoto(compressed.dataUrl, taskTitle, res);
        const newItem: QueuedProofDraft = {
          id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          rawUrl: compressed.dataUrl,
          stampedUrl: stamped,
          analysis: { ...res, isValid: true },
          caption: defaultCaptionRef.current,
          width: compressed.width,
          height: compressed.height,
          label,
        };
        setQueue((prev) => [...prev, newItem]);
        setSelectedId(newItem.id);
        soundEngine.playWoodblockStampSound();
      } finally {
        setProcessingCount((c) => Math.max(0, c - 1));
      }
    },
    [taskTitle]
  );

  const ingestFileList = useCallback(
    async (files: File[], source: 'UPLOAD' | 'CLIPBOARD' = 'UPLOAD') => {
      const imageFiles = files.filter((f) => f && f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;
      for (const file of imageFiles) {
        await appendCapturedDataUrl(file, source, file.name);
      }
    },
    [appendCapturedDataUrl]
  );

  // Support Ctrl+V (Clipboard Paste) repeatedly to build a multi-image batch!
  useEffect(() => {
    if (!isOpen) return;
    const handleWindowPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const blob = items[i].getAsFile();
          if (blob) pastedFiles.push(blob);
        }
      }
      if (pastedFiles.length > 0) {
        e.preventDefault();
        void ingestFileList(pastedFiles, 'CLIPBOARD');
      }
    };
    window.addEventListener('paste', handleWindowPaste);
    return () => window.removeEventListener('paste', handleWindowPaste);
  }, [isOpen, ingestFileList]);

  if (!isOpen) return null;

  const selectedIdx = Math.max(
    0,
    queue.findIndex((q) => q.id === selectedId)
  );
  const activeItem = queue[selectedIdx] || queue[0] || null;
  const activePreviewUrl = activeItem
    ? useWatermarkSeal
      ? activeItem.stampedUrl
      : activeItem.rawUrl
    : null;

  const handleCaptureWebcamFrame = async () => {
    if (videoRef.current && streamRef.current) {
      const video = videoRef.current;
      const vw = video.videoWidth || 1280;
      const vh = video.videoHeight || 720;
      const canvas = document.createElement('canvas');
      canvas.width = vw;
      canvas.height = vh;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, vw, vh);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        await appendCapturedDataUrl(dataUrl, 'WEBCAM', 'Webcam');
        return;
      }
    }
    await handleGenerateSampleProof('WEBCAM');
  };

  const handleGenerateSampleProof = async (sourceType: 'UPLOAD' | 'WEBCAM' | 'SCREEN') => {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const ctx = canvas.getContext('2d')!;
    const img = new Image();
    img.src = './assets/shanshui-monk-temple.jpg';
    await new Promise<void>((r) => {
      img.onload = () => {
        drawImageCoverPreserveAspect(ctx, img, 960, 540);
        r();
      };
      img.onerror = () => r();
    });
    ctx.fillStyle = 'rgba(18, 19, 20, 0.86)';
    ctx.fillRect(40, 40, 880, 380);
    ctx.strokeStyle = '#3E8A72';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, 880, 380);
    ctx.fillStyle = '#F6F4EE';
    ctx.font = 'bold 22px "Noto Serif", serif';
    ctx.fillText(`MINH CHỨNG NỖ LỰC: ${taskTitle.split('\n')[0].slice(0, 44)}`, 70, 95);
    ctx.font = '15px "JetBrains Mono", monospace';
    ctx.fillStyle = '#B8B4A9';
    ctx.fillText(`Thời điểm ghi nhận: ${new Date().toLocaleString('vi-VN')}`, 70, 135);
    ctx.fillText(`Trạng thái: Đã hoàn thành nhiệm vụ & lưu vào Tàng Kinh Các`, 70, 170);
    for (let i = 0; i < 8; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(246, 244, 238, 0.7)' : 'rgba(62, 138, 114, 0.65)';
      ctx.fillRect(70, 205 + i * 22, 260 + ((i * 97) % 450), 9);
    }
    await appendCapturedDataUrl(canvas.toDataURL('image/jpeg', 0.9), sourceType, 'Ảnh mẫu');
  };

  const handleRemoveQueueItem = (id: string) => {
    setQueue((prev) => {
      const next = prev.filter((item) => item.id !== id);
      if (selectedId === id) {
        setSelectedId(next[0]?.id || null);
      }
      return next;
    });
  };

  const handleMoveQueueItem = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    setQueue((prev) => {
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const tmp = copy[index];
      copy[index] = copy[target];
      copy[target] = tmp;
      return copy;
    });
  };

  const handleUpdateActiveCaption = (nextCaption: string) => {
    if (!activeItem) return;
    setQueue((prev) =>
      prev.map((q) => (q.id === activeItem.id ? { ...q, caption: nextCaption } : q))
    );
  };

  const handleApplyCaptionToAll = () => {
    if (!activeItem) return;
    const shared = activeItem.caption;
    setQueue((prev) => prev.map((q) => ({ ...q, caption: shared })));
    soundEngine.playWoodenFish(0.6);
  };

  return (
    <div className="zen-modal-backdrop" style={{ zIndex: 1100 }}>
      <div className="zen-modal-card pow-modal-card pow-multi-modal-card">
        <div className="pow-modal-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
          <div>
            <span className="zen-tag-red">
              BẰNG CHỨNG NỖ LỰC (LIVE PoW) &bull; HỖ TRỢ TẢI NHIỀU ẢNH &bull; GIỮ NGUYÊN TỈ LỆ GỐC
            </span>
            <h2 style={{ marginTop: 6 }}>Đính Kèm Ảnh Minh Chứng: {taskTitle.split('\n')[0]}</h2>
            <p className="zen-muted-text" style={{ marginBottom: 0 }}>
              Chọn <strong>nhiều ảnh cùng lúc</strong>, kéo thả hàng loạt, hoặc bấm{' '}
              <strong>Ctrl + V nhiều lần</strong> để nối tiếp từng ảnh vào danh sách. Mọi ảnh dọc /
              vuông / ngang đều giữ nguyên <strong>100% tỉ lệ gốc</strong>, không méo mó!
            </p>
          </div>
          <button type="button" className="zen-btn zen-btn-ghost" onClick={onCancel} title="Đóng">
            <X size={18} />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="pow-mode-tabs" style={{ gridTemplateColumns: '1.35fr 1fr 1fr' }}>
          <button
            type="button"
            className={`pow-tab-btn ${captureMode === 'UPLOAD' ? 'active' : ''}`}
            onClick={() => setCaptureMode('UPLOAD')}
          >
            <Upload size={17} />
            <span>1. Chọn Nhiều Ảnh / Kéo Thả / Ctrl+V</span>
          </button>
          <button
            type="button"
            className={`pow-tab-btn ${captureMode === 'SCREEN' ? 'active' : ''}`}
            onClick={() => setCaptureMode('SCREEN')}
          >
            <Monitor size={17} />
            <span>2. Chụp Màn Hình Desktop</span>
          </button>
          <button
            type="button"
            className={`pow-tab-btn ${captureMode === 'WEBCAM' ? 'active' : ''}`}
            onClick={() => setCaptureMode('WEBCAM')}
          >
            <Camera size={17} />
            <span>3. Chụp Qua Webcam</span>
          </button>
        </div>

        {/* Capture / Upload Area */}
        <div className="pow-capture-body">
          {captureMode === 'UPLOAD' && (
            <div
              className={`pow-upload-dropzone ${isDraggingOver ? 'dragging' : ''} ${
                queue.length > 0 ? 'is-compact-zone' : ''
              }`}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDraggingOver(true);
              }}
              onDragLeave={() => setIsDraggingOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setIsDraggingOver(false);
                const files = Array.from(e.dataTransfer.files || []);
                if (files.length > 0) void ingestFileList(files, 'UPLOAD');
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                style={{ display: 'none' }}
                onChange={(e) => {
                  const files = Array.from(e.target.files || []);
                  if (files.length > 0) void ingestFileList(files, 'UPLOAD');
                  e.target.value = '';
                }}
              />
              <div className="pow-dropzone-inner">
                {queue.length === 0 && (
                  <div className="pow-dropzone-icon">
                    <ImageIcon size={32} color="#A8D8C6" />
                  </div>
                )}
                <h3>
                  {queue.length > 0
                    ? `Đã có ${queue.length} ảnh — Bấm hoặc kéo thả để thêm nhiều ảnh nữa`
                    : 'Bấm Để Chọn Nhiều Ảnh Hoặc Kéo Thả Hàng Loạt Vào Đây'}
                </h3>
                <p>
                  Hỗ trợ <strong>JPG, PNG, WEBP</strong> (chọn 1 lúc nhiều ảnh) &bull; Hoặc dùng{' '}
                  <code>Win + Shift + S</code> rồi nhấn <code>Ctrl + V</code> liên tiếp!
                </p>
                <div style={{ display: 'flex', gap: 10, marginTop: 8, justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    style={{ padding: '7px 14px', fontSize: 12.5 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      fileInputRef.current?.click();
                    }}
                  >
                    <Plus size={14} />
                    <span>{queue.length > 0 ? 'Thêm Ảnh Từ Máy Tính' : 'Chọn Nhiều File Ảnh Từ Máy'}</span>
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    style={{ padding: '7px 12px', fontSize: 12.5 }}
                    onClick={(e) => {
                      e.stopPropagation();
                      void handleGenerateSampleProof('UPLOAD');
                    }}
                  >
                    <Sparkles size={14} />
                    <span>Tạo Ảnh Mẫu Nhanh</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {captureMode === 'SCREEN' && (
            <div className="pow-screen-picker">
              <div className="pow-screen-toolbar">
                <span>Chụp màn hình desktop (có thể bấm nhiều lần để thêm nhiều ảnh vào bộ PoW):</span>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="zen-btn zen-btn-outline"
                    onClick={() => void loadScreenCaptures()}
                  >
                    <RefreshCw size={14} />
                    <span>Làm mới</span>
                  </button>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => {
                      if (screenSources.length > 0) {
                        void appendCapturedDataUrl(screenSources[0].dataUrl, 'SCREEN', screenSources[0].name);
                      } else {
                        void handleGenerateSampleProof('SCREEN');
                      }
                    }}
                  >
                    <Camera size={15} />
                    <span>+ Chụp Màn Hình Vào Bộ Ảnh</span>
                  </button>
                </div>
              </div>

              {loadingScreen ? (
                <div className="pow-placeholder">Đang thu thập hình ảnh màn hình...</div>
              ) : screenSources.length > 0 ? (
                <div className="pow-sources-grid">
                  {screenSources.map((src) => (
                    <div
                      key={src.id}
                      className="pow-source-card"
                      onClick={() => void appendCapturedDataUrl(src.dataUrl, 'SCREEN', src.name)}
                    >
                      <img src={src.dataUrl} alt={src.name} />
                      <div className="pow-source-name">{src.name} (+ Thêm vào bộ ảnh)</div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="pow-placeholder">
                  <p>
                    Bấm nút <strong>"+ Chụp Màn Hình Vào Bộ Ảnh"</strong> phía trên hoặc chuyển sang tab{' '}
                    <strong>"Chọn Nhiều Ảnh / Ctrl+V"</strong>.
                  </p>
                </div>
              )}
            </div>
          )}

          {captureMode === 'WEBCAM' && (
            <div className="pow-webcam-box">
              {webcamError ? (
                <div
                  className="zen-alert-box alert-warning"
                  style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 10 }}
                >
                  <span>{webcamError}</span>
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    onClick={() => setCaptureMode('UPLOAD')}
                  >
                    <Upload size={16} />
                    <span>Chuyển Sang Tải Nhiều Ảnh Từ Máy Tính</span>
                  </button>
                </div>
              ) : (
                <div className="pow-video-wrapper">
                  <video ref={videoRef} autoPlay playsInline muted className="pow-video-preview" />
                  <button
                    type="button"
                    className="zen-btn zen-btn-seal"
                    style={{ marginTop: 12 }}
                    onClick={() => void handleCaptureWebcamFrame()}
                  >
                    <Camera size={16} />
                    <span>+ Chụp Thêm Ảnh Qua Camera</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {processingCount > 0 && (
            <div className="pow-placeholder">
              Đang xử lý giữ nguyên tỉ lệ gốc &amp; đóng dấu thời gian ({processingCount} ảnh)...
            </div>
          )}

          {/* MULTI-IMAGE QUEUE FILMSTRIP + ACTIVE PREVIEW */}
          {queue.length > 0 && activeItem && activePreviewUrl && (
            <div className="pow-batch-panel">
              {/* Filmstrip bar when >= 1 photos */}
              <div className="pow-batch-strip-head">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                  <CheckCircle2 size={18} color="#4CAF50" />
                  <strong style={{ color: '#81c784', fontSize: 13.5 }}>
                    Đã sẵn sàng {queue.length} ảnh bằng chứng (giữ nguyên 100% tỉ lệ gốc)
                  </strong>
                </div>

                <label
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 12,
                    cursor: 'pointer',
                    color: '#F6F4EE',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={useWatermarkSeal}
                    onChange={(e) => setUseWatermarkSeal(e.target.checked)}
                  />
                  Gắn chân dấu mộc &amp; giờ dưới đáy ảnh (không đè che ảnh)
                </label>
              </div>

              <div className="pow-batch-filmstrip">
                {queue.map((item, idx) => {
                  const thumbSrc = useWatermarkSeal ? item.stampedUrl : item.rawUrl;
                  const isActive = item.id === activeItem.id;
                  return (
                    <div
                      key={item.id}
                      className={`pow-filmstrip-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => setSelectedId(item.id)}
                    >
                      <div className="pow-filmstrip-img-box">
                        <img src={thumbSrc} alt={`Ảnh ${idx + 1}`} />
                        <span className="pow-filmstrip-badge">#{idx + 1}</span>
                        <button
                          type="button"
                          className="pow-filmstrip-del"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveQueueItem(item.id);
                          }}
                          title="Xóa ảnh này khỏi danh sách tải lên"
                        >
                          <X size={11} />
                        </button>
                      </div>
                      {queue.length > 1 && (
                        <div className="pow-filmstrip-order" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveQueueItem(idx, -1)}
                            title="Đưa sang trái"
                          >
                            <ArrowLeft size={10} />
                          </button>
                          <button
                            type="button"
                            disabled={idx === queue.length - 1}
                            onClick={() => handleMoveQueueItem(idx, 1)}
                            title="Đưa sang phải"
                          >
                            <ArrowRight size={10} />
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}

                <button
                  type="button"
                  className="pow-filmstrip-add-btn"
                  onClick={() => {
                    setCaptureMode('UPLOAD');
                    window.setTimeout(() => fileInputRef.current?.click(), 30);
                  }}
                  title="Chọn thêm ảnh từ máy tính"
                >
                  <Plus size={18} />
                  <span>Thêm ảnh</span>
                </button>
              </div>

              {/* Active Photo Preview & Caption Editor */}
              <div className="pow-analysis-panel valid" style={{ marginTop: 10 }}>
                <div className="pow-analysis-info">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="zen-tag-jade">
                      ĐANG XEM ẢNH #{selectedIdx + 1} / {queue.length}
                      {activeItem.width > 0 && activeItem.height > 0
                        ? ` • ${activeItem.width}×${activeItem.height}px`
                        : ''}
                    </span>
                    <button
                      type="button"
                      className="zen-btn zen-btn-ghost"
                      style={{ padding: '3px 8px', fontSize: 11.5, color: '#ff8a80' }}
                      onClick={() => handleRemoveQueueItem(activeItem.id)}
                    >
                      <Trash2 size={12} /> Xóa ảnh này
                    </button>
                  </div>

                  <div style={{ marginTop: 8 }}>
                    <label style={{ fontSize: 12, color: '#B8B4A9', display: 'block', marginBottom: 4 }}>
                      Chú thích cho ảnh #{selectedIdx + 1} (Enter xuống dòng):
                    </label>
                    <AutoGrowTextarea
                      minRows={1}
                      maxRows={4}
                      style={{ width: '100%' }}
                      placeholder="VD: Đã giải xong đề đọc hiểu HSK6 trang 42..."
                      value={activeItem.caption}
                      onChange={(e) => handleUpdateActiveCaption(e.target.value)}
                    />
                    {queue.length > 1 && (
                      <button
                        type="button"
                        className="pomo-preset-btn"
                        style={{ marginTop: 6 }}
                        onClick={handleApplyCaptionToAll}
                      >
                        Áp dụng chú thích này cho cả {queue.length} ảnh
                      </button>
                    )}
                  </div>

                  <div className="pow-metrics-row" style={{ marginTop: 8 }}>
                    <span>
                      Nguồn: <strong>{activeItem.analysis.source}</strong> &bull; Ghi nhận:{' '}
                      <strong>{new Date(activeItem.analysis.capturedAt).toLocaleString('vi-VN')}</strong>
                    </span>
                  </div>
                </div>

                <div className="pow-stamped-preview">
                  <img src={activePreviewUrl} alt={`Proof #${selectedIdx + 1}`} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="pomodoro-actions-row">
          <span
            style={{
              fontSize: 12,
              color: '#B8B4A9',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <ClipboardPaste size={14} /> Mẹo: Nhấn <strong>Ctrl + V</strong> nhiều lần để dán liên
            tiếp nhiều ảnh
          </span>

          <div style={{ flex: 1 }} />

          <button type="button" className="zen-btn zen-btn-ghost" onClick={onCancel}>
            Hủy
          </button>

          <button
            type="button"
            className="zen-btn zen-btn-seal"
            disabled={queue.length === 0 || processingCount > 0}
            onClick={() => {
              if (queue.length === 0) return;
              const payload: ConfirmedProofBatchItem[] = queue.map((item) => ({
                dataUrl: useWatermarkSeal ? item.stampedUrl : item.rawUrl,
                analysis: { ...item.analysis, isValid: true },
                caption: item.caption.trim() || taskTitle,
              }));
              onConfirmProofBatch(payload);
            }}
          >
            <ShieldCheck size={16} />
            <span>
              {queue.length > 1
                ? markCompleteAfterProof
                  ? `Lưu ${queue.length} Ảnh Bằng Chứng & Hoàn Thành`
                  : `Lưu Toàn Bộ ${queue.length} Ảnh Bằng Chứng`
                : markCompleteAfterProof
                ? 'Lưu Ảnh Bằng Chứng & Xác Nhận Hoàn Thành'
                : 'Lưu Ảnh Bằng Chứng'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
};
