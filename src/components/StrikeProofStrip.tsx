import React from 'react';
import { Plus } from 'lucide-react';
import { DailyStrikeTodoEntity, ZoomedPhotoItem, ZoomedPhotoPayload } from '../types/models';
import { resolveProofImageUrl } from '../services/desktopBridge';

interface StrikeProofStripProps {
  strike: DailyStrikeTodoEntity;
  onZoomPhoto: (payload: ZoomedPhotoPayload) => void;
  onAddMorePhotos?: () => void;
  maxVisible?: number;
}

export function extractStrikePhotoItems(strike: DailyStrikeTodoEntity): ZoomedPhotoItem[] {
  const list: ZoomedPhotoItem[] = [];
  if (strike.proofPhotosList && strike.proofPhotosList.length > 0) {
    for (const p of strike.proofPhotosList) {
      const resolved = resolveProofImageUrl(p.uri);
      if (!resolved) continue;
      list.push({
        id: p.id,
        uri: resolved,
        title: strike.title,
        caption: p.caption || strike.proofPhotoCaption || strike.title,
        dateStr: p.capturedAt
          ? new Date(p.capturedAt).toLocaleString('vi-VN')
          : strike.date,
        strikeId: strike.id,
      });
    }
  } else if (strike.proofPhotoUri) {
    const resolved = resolveProofImageUrl(strike.proofPhotoUri);
    if (resolved) {
      list.push({
        id: `legacy-${strike.id}`,
        uri: resolved,
        title: strike.title,
        caption: strike.proofPhotoCaption || strike.title,
        dateStr: strike.date,
        strikeId: strike.id,
      });
    }
  }
  return list;
}

export const StrikeProofStrip: React.FC<StrikeProofStripProps> = ({
  strike,
  onZoomPhoto,
  onAddMorePhotos,
  maxVisible = 4,
}) => {
  const items = extractStrikePhotoItems(strike);
  if (items.length === 0) return null;

  const visible = items.slice(0, maxVisible);
  const extraCount = Math.max(0, items.length - maxVisible);

  const openAt = (idx: number) => {
    const chosen = items[idx] || items[0];
    onZoomPhoto({
      uri: chosen.uri,
      title: chosen.title,
      caption: chosen.caption,
      dateStr: chosen.dateStr,
      strikeId: chosen.strikeId,
      photoId: chosen.id,
      items,
      activeIndex: idx,
    });
  };

  return (
    <div className="inline-proof-gallery" onClick={(e) => e.stopPropagation()}>
      <div className="inline-proof-thumbs-row">
        {visible.map((item, idx) => (
          <button
            key={item.id || `${idx}`}
            type="button"
            className="inline-proof-thumb-tile"
            onClick={() => openAt(idx)}
            title={`Xem ảnh ${idx + 1}/${items.length}: ${item.caption}`}
          >
            <img src={item.uri} alt={item.caption} />
            {items.length > 1 && <span className="inline-proof-idx-tag">{idx + 1}</span>}
          </button>
        ))}

        {extraCount > 0 && (
          <button
            type="button"
            className="inline-proof-more-tile"
            onClick={() => openAt(maxVisible)}
            title={`Xem thêm ${extraCount} ảnh khác`}
          >
            +{extraCount}
          </button>
        )}

        {onAddMorePhotos && (
          <button
            type="button"
            className="inline-proof-add-tile"
            onClick={onAddMorePhotos}
            title="Tải thêm nhiều ảnh bằng chứng PoW"
          >
            <Plus size={14} />
            <span>Thêm ảnh</span>
          </button>
        )}
      </div>

      <div className="inline-proof-gallery-meta">
        <strong style={{ color: '#A8D8C6' }}>
          📷 {items.length} ảnh bằng chứng PoW đã lưu
        </strong>
        {items[0]?.caption && (
          <span className="inline-proof-caption-snip"> — “{items[0].caption}”</span>
        )}
      </div>
    </div>
  );
};
