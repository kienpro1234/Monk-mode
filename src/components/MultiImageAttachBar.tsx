import React, { useRef, useState } from 'react';
import { Image as ImageIcon, Plus, X } from 'lucide-react';
import { ZoomedPhotoItem, ZoomedPhotoPayload } from '../types/models';
import { desktopBridge, resolveProofImageUrl } from '../services/desktopBridge';
import { compressImagePreservingAspect } from '../utils/proofOfWork';

interface MultiImageAttachBarProps {
  imageUris: string[];
  onChange: (nextUris: string[]) => void;
  uploadPrefix?: string;
  label?: string;
  compact?: boolean;
  onZoomPhoto?: (payload: ZoomedPhotoPayload) => void;
  zoomTitle?: string;
}

export const MultiImageAttachBar: React.FC<MultiImageAttachBarProps> = ({
  imageUris,
  onChange,
  uploadPrefix = 'img',
  label = 'Đính kèm nhiều ảnh',
  compact = false,
  onZoomPhoto,
  zoomTitle = 'Ảnh đính kèm',
}) => {
  const [uploadingCount, setUploadingCount] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const latestUrisRef = useRef<string[]>(imageUris);
  latestUrisRef.current = imageUris;

  const ingestFiles = async (files: File[]) => {
    const imgFiles = files.filter((f) => f && f.type.startsWith('image/'));
    if (imgFiles.length === 0) return;
    setUploadingCount((c) => c + imgFiles.length);
    const uploaded: string[] = [];
    try {
      for (const file of imgFiles) {
        try {
          const { dataUrl } = await compressImagePreservingAspect(file, {
            maxLongEdge: 1600,
            quality: 0.88,
          });
          const storedUri = await desktopBridge.uploadProofImage(dataUrl, uploadPrefix);
          if (storedUri) uploaded.push(storedUri);
        } catch {
          // Skip broken image
        }
      }
      if (uploaded.length > 0) {
        const merged = [...latestUrisRef.current, ...uploaded];
        latestUrisRef.current = merged;
        onChange(merged);
      }
    } finally {
      setUploadingCount((c) => Math.max(0, c - imgFiles.length));
    }
  };

  const handleOpenZoom = (idx: number) => {
    if (!onZoomPhoto) return;
    const galleryItems: ZoomedPhotoItem[] = imageUris.map((u, i) => ({
      id: `${uploadPrefix}-${i}`,
      uri: resolveProofImageUrl(u),
      title: zoomTitle,
      caption: `Ảnh ${i + 1}/${imageUris.length}`,
      dateStr: new Date().toLocaleDateString('vi-VN'),
    }));
    const chosen = galleryItems[idx];
    if (!chosen) return;
    onZoomPhoto({
      uri: chosen.uri,
      title: chosen.title,
      caption: chosen.caption,
      dateStr: chosen.dateStr,
      items: galleryItems,
      activeIndex: idx,
    });
  };

  return (
    <div
      className={`multi-img-attach-bar ${compact ? 'is-compact' : ''} ${
        isDragging ? 'is-dragging' : ''
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        const list = Array.from(e.dataTransfer.files || []);
        void ingestFiles(list);
      }}
      onPaste={(e) => {
        const items = e.clipboardData?.items;
        if (!items) return;
        const pasted: File[] = [];
        for (let i = 0; i < items.length; i++) {
          if (items[i].type.startsWith('image/')) {
            const blob = items[i].getAsFile();
            if (blob) pasted.push(blob);
          }
        }
        if (pasted.length > 0) {
          e.preventDefault();
          void ingestFiles(pasted);
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        multiple
        style={{ display: 'none' }}
        onChange={(e) => {
          const list = Array.from(e.target.files || []);
          void ingestFiles(list);
          e.target.value = '';
        }}
      />

      <div className="multi-img-attach-header">
        <button
          type="button"
          className="zen-btn zen-btn-outline"
          style={{ padding: compact ? '4px 9px' : '5px 11px', fontSize: 12 }}
          onClick={() => fileInputRef.current?.click()}
          disabled={uploadingCount > 0}
        >
          <ImageIcon size={13} />
          <Plus size={12} />
          <span>
            {uploadingCount > 0
              ? `Đang xử lý ${uploadingCount} ảnh...`
              : `${label}${imageUris.length > 0 ? ` (${imageUris.length} ảnh)` : ''}`}
          </span>
        </button>
        <span style={{ fontSize: 11.5, color: '#9e9a8e' }}>
          Chọn nhiều ảnh, kéo thả hoặc dán Ctrl+V (giữ nguyên 100% tỉ lệ gốc)
        </span>
      </div>

      {imageUris.length > 0 && (
        <div className="multi-img-thumbs-grid">
          {imageUris.map((uri, idx) => {
            const resolved = resolveProofImageUrl(uri);
            return (
              <div key={`${uri}-${idx}`} className="multi-img-thumb-box">
                <img
                  src={resolved}
                  alt={`Ảnh đính kèm ${idx + 1}`}
                  onClick={() => handleOpenZoom(idx)}
                  style={{ cursor: onZoomPhoto ? 'pointer' : 'default' }}
                />
                <button
                  type="button"
                  className="multi-img-remove-btn"
                  onClick={() => onChange(imageUris.filter((_, i) => i !== idx))}
                  title="Gỡ ảnh này"
                >
                  <X size={11} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
