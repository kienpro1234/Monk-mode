import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, QrCode, Trash2, Upload } from 'lucide-react';
import {
  QrEccLevel,
  VIET_BANKS,
  buildVietQrPayload,
  encodeQrMatrix,
} from '../../services/qrCodeEngine';
import { SmartNumberInput } from './SmartNumberInput';

type QrMode = 'VIETQR' | 'LINK' | 'WIFI' | 'CONTACT';

interface ProcessedImageItem {
  id: string;
  name: string;
  origSize: number;
  origWidth: number;
  origHeight: number;
  outWidth: number;
  outHeight: number;
  outSize: number;
  outUrl: string;
  outMime: string;
  outExt: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const QrImageLabTool: React.FC = () => {
  const [subTab, setSubTab] = useState<'QR' | 'IMAGE'>('QR');

  // QR states
  const [qrMode, setQrMode] = useState<QrMode>('VIETQR');
  const [bankBin, setBankBin] = useState(VIET_BANKS[0].bin);
  const [accountNo, setAccountNo] = useState('');
  const [amountVnd, setAmountVnd] = useState('');
  const [bankDesc, setBankDesc] = useState('');

  const [linkText, setLinkText] = useState('https://');
  const [wifiSsid, setWifiSsid] = useState('');
  const [wifiPass, setWifiPass] = useState('');
  const [wifiSec, setWifiSec] = useState<'WPA' | 'WEP' | 'nopass'>('WPA');
  const [contactName, setContactName] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');

  const [ecc, setEcc] = useState<QrEccLevel>('M');
  const [fgColor, setFgColor] = useState('#0a0d0f');
  const [bgColor, setBgColor] = useState('#ffffff');
  const [qrCopied, setQrCopied] = useState(false);

  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const qrPayload = useMemo(() => {
    if (qrMode === 'VIETQR') {
      if (!accountNo.trim()) return '';
      return buildVietQrPayload({
        bankBin,
        accountNo: accountNo.trim(),
        amountVnd: Number(amountVnd.replace(/\D/g, '')) || 0,
        description: bankDesc.trim(),
      });
    }
    if (qrMode === 'WIFI') {
      if (!wifiSsid.trim()) return '';
      const esc = (s: string) => s.replace(/([\\;,:"])/g, '\\$1');
      return `WIFI:T:${wifiSec};S:${esc(wifiSsid)};P:${esc(wifiPass)};;`;
    }
    if (qrMode === 'CONTACT') {
      if (!contactName.trim() && !contactPhone.trim()) return '';
      return [
        'BEGIN:VCARD',
        'VERSION:3.0',
        `FN:${contactName.trim() || 'Contact'}`,
        contactPhone.trim() ? `TEL:${contactPhone.trim()}` : '',
        contactEmail.trim() ? `EMAIL:${contactEmail.trim()}` : '',
        'END:VCARD',
      ]
        .filter(Boolean)
        .join('\n');
    }
    return linkText.trim();
  }, [qrMode, bankBin, accountNo, amountVnd, bankDesc, linkText, wifiSsid, wifiPass, wifiSec, contactName, contactPhone, contactEmail]);

  const qrResult = useMemo(() => {
    if (!qrPayload) return { matrix: null, error: null };
    try {
      return { matrix: encodeQrMatrix(qrPayload, ecc), error: null };
    } catch (e) {
      return { matrix: null, error: e instanceof Error ? e.message : 'Không thể tạo mã QR' };
    }
  }, [qrPayload, ecc]);

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !qrResult.matrix) return;
    const { size, modules } = qrResult.matrix;
    const quiet = 4;
    const total = size + quiet * 2;
    const px = 640;
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, px, px);

    const cell = px / total;
    ctx.fillStyle = fgColor;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        if (modules[y][x]) {
          ctx.fillRect(
            Math.floor((x + quiet) * cell),
            Math.floor((y + quiet) * cell),
            Math.ceil(cell),
            Math.ceil(cell)
          );
        }
      }
    }
  }, [qrResult.matrix, fgColor, bgColor]);

  const handleDownloadQr = () => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !qrResult.matrix) return;
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = qrMode === 'VIETQR' ? `VietQR-${accountNo || 'bank'}.png` : `QR-${Date.now()}.png`;
    a.click();
  };

  const handleCopyQrPng = async () => {
    const canvas = qrCanvasRef.current;
    if (!canvas || !qrResult.matrix) return;
    try {
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
      if (blob && navigator.clipboard && 'ClipboardItem' in window) {
        const ClipboardItemCtor = (window as unknown as { ClipboardItem: new (items: Record<string, Blob>) => ClipboardItem }).ClipboardItem;
        await navigator.clipboard.write([new ClipboardItemCtor({ 'image/png': blob })]);
        setQrCopied(true);
        window.setTimeout(() => setQrCopied(false), 1500);
      }
    } catch {
      handleDownloadQr();
    }
  };

  // IMAGE LAB STATES (100% Offline Canvas compression / format conversion / resize)
  const [targetMime, setTargetMime] = useState<'image/webp' | 'image/jpeg' | 'image/png'>('image/webp');
  const [quality, setQuality] = useState(82);
  const [maxDimension, setMaxDimension] = useState(1920);
  const [sourceFiles, setSourceFiles] = useState<Array<{ id: string; file: File }>>([]);
  const [processedItems, setProcessedItems] = useState<ProcessedImageItem[]>([]);
  const [isProcessingImg, setIsProcessingImg] = useState(false);

  const reprocessAll = async (
    files: Array<{ id: string; file: File }>,
    mime: 'image/webp' | 'image/jpeg' | 'image/png',
    qual: number,
    maxDim: number
  ) => {
    if (files.length === 0) {
      setProcessedItems([]);
      return;
    }
    setIsProcessingImg(true);
    const ext = mime === 'image/webp' ? 'webp' : mime === 'image/jpeg' ? 'jpg' : 'png';
    const nextItems: ProcessedImageItem[] = [];

    for (const entry of files) {
      try {
        const imgUrl = URL.createObjectURL(entry.file);
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
          const el = new Image();
          el.onload = () => resolve(el);
          el.onerror = reject;
          el.src = imgUrl;
        });
        URL.revokeObjectURL(imgUrl);

        let outW = img.naturalWidth;
        let outH = img.naturalHeight;
        if (maxDim > 0 && Math.max(outW, outH) > maxDim) {
          const ratio = maxDim / Math.max(outW, outH);
          outW = Math.max(1, Math.round(outW * ratio));
          outH = Math.max(1, Math.round(outH * ratio));
        }

        const canvas = document.createElement('canvas');
        canvas.width = outW;
        canvas.height = outH;
        const ctx = canvas.getContext('2d');
        if (!ctx) continue;
        if (mime === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, outW, outH);
        }
        ctx.drawImage(img, 0, 0, outW, outH);

        const blob = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, mime, mime === 'image/png' ? undefined : qual / 100)
        );
        if (!blob) continue;

        nextItems.push({
          id: entry.id,
          name: entry.file.name.replace(/\.[^.]+$/, '') + `.${ext}`,
          origSize: entry.file.size,
          origWidth: img.naturalWidth,
          origHeight: img.naturalHeight,
          outWidth: outW,
          outHeight: outH,
          outSize: blob.size,
          outUrl: URL.createObjectURL(blob),
          outMime: mime,
          outExt: ext,
        });
      } catch {
        // skip invalid image
      }
    }

    setProcessedItems((prev) => {
      prev.forEach((p) => URL.revokeObjectURL(p.outUrl));
      return nextItems;
    });
    setIsProcessingImg(false);
  };

  useEffect(() => {
    void reprocessAll(sourceFiles, targetMime, quality, maxDimension);
  }, [sourceFiles, targetMime, quality, maxDimension]);

  const addImageFiles = (list: FileList | File[]) => {
    const valid = Array.from(list).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) return;
    setSourceFiles((prev) => [
      ...prev,
      ...valid.map((file, idx) => ({ id: `img-${Date.now()}-${idx}`, file })),
    ]);
  };

  // Paste image support on IMAGE tab
  useEffect(() => {
    if (subTab !== 'IMAGE') return;
    const onPaste = (e: ClipboardEvent) => {
      const files: File[] = [];
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const f = items[i].getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length > 0) addImageFiles(files);
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [subTab]);

  return (
    <div className="ut-panel-root">
      <div className="ut-subtabs">
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'QR' ? 'is-active' : ''}`}
          onClick={() => setSubTab('QR')}
        >
          <QrCode size={15} /> Tạo Mã QR &amp; VietQR Chuyển Khoản
        </button>
        <button
          type="button"
          className={`ut-subtab-btn ${subTab === 'IMAGE' ? 'is-active' : ''}`}
          onClick={() => setSubTab('IMAGE')}
        >
          <ImageIcon size={15} /> Nén, Đổi Đuôi &amp; Resize Ảnh Offline
        </button>
      </div>

      {subTab === 'QR' ? (
        <div className="ut-split-2">
          <div className="ut-card">
            <div className="ut-chip-bar" style={{ marginBottom: 14 }}>
              {(
                [
                  ['VIETQR', '🏦 VietQR Ngân Hàng'],
                  ['LINK', '🌐 Link / Văn bản'],
                  ['WIFI', '📶 Wi-Fi Tự Kết Nối'],
                  ['CONTACT', '📞 Danh Thiếp'],
                ] as Array<[QrMode, string]>
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  className={`ut-cat-chip ${qrMode === m ? 'is-active' : ''}`}
                  onClick={() => setQrMode(m)}
                >
                  {label}
                </button>
              ))}
            </div>

            {qrMode === 'VIETQR' && (
              <div className="ut-col-stack">
                <div>
                  <label className="zen-label">🏦 Chọn Ngân Hàng Việt Nam (NAPAS 247)</label>
                  <select
                    className="zen-input"
                    value={bankBin}
                    onChange={(e) => setBankBin(e.target.value)}
                  >
                    {VIET_BANKS.map((b) => (
                      <option key={b.bin} value={b.bin}>
                        {b.code} — {b.name} (BIN: {b.bin})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="zen-label">🔢 Số Tài Khoản Ngân Hàng</label>
                  <input
                    type="text"
                    className="zen-input"
                    placeholder="VD: 19036888888888"
                    value={accountNo}
                    onChange={(e) => setAccountNo(e.target.value)}
                  />
                </div>
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">💵 Số tiền (VNĐ — để 0 nếu người gửi tự nhập)</label>
                    <SmartNumberInput
                      value={Number(amountVnd.replace(/\D/g, '')) || 0}
                      onChange={(n) => setAmountVnd(n > 0 ? String(Math.round(n)) : '')}
                      min={0}
                      formatThousands
                      showZeroShortcuts
                      placeholder="VD: 250,000"
                    />
                  </div>
                  <div>
                    <label className="zen-label">📝 Nội dung chuyển khoản (không dấu)</label>
                    <input
                      type="text"
                      className="zen-input"
                      placeholder="VD: Tien com trua"
                      value={bankDesc}
                      onChange={(e) => setBankDesc(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            {qrMode === 'LINK' && (
              <div>
                <label className="zen-label">🌐 Nhập URL hoặc văn bản bất kỳ (Hỗ trợ UTF-8 tiếng Việt / Trung)</label>
                <textarea
                  className="zen-input"
                  rows={5}
                  value={linkText}
                  onChange={(e) => setLinkText(e.target.value)}
                  placeholder="https://..."
                />
              </div>
            )}

            {qrMode === 'WIFI' && (
              <div className="ut-col-stack">
                <div>
                  <label className="zen-label">📶 Tên mạng Wi-Fi (SSID)</label>
                  <input
                    type="text"
                    className="zen-input"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="VD: Home_WiFi_5G"
                  />
                </div>
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">🔑 Mật khẩu Wi-Fi</label>
                    <input
                      type="text"
                      className="zen-input"
                      value={wifiPass}
                      onChange={(e) => setWifiPass(e.target.value)}
                      placeholder="Nhập mật khẩu..."
                    />
                  </div>
                  <div>
                    <label className="zen-label">Chuẩn bảo mật</label>
                    <select
                      className="zen-input"
                      value={wifiSec}
                      onChange={(e) => setWifiSec(e.target.value as 'WPA' | 'WEP' | 'nopass')}
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">Không mật khẩu</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {qrMode === 'CONTACT' && (
              <div className="ut-col-stack">
                <div>
                  <label className="zen-label">👤 Họ và tên</label>
                  <input
                    type="text"
                    className="zen-input"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                  />
                </div>
                <div className="ut-grid-2">
                  <div>
                    <label className="zen-label">📱 Số điện thoại</label>
                    <input
                      type="tel"
                      className="zen-input"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="zen-label">📧 Email</label>
                    <input
                      type="email"
                      className="zen-input"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                    />
                  </div>
                </div>
              </div>
            )}

            <div className="ut-grid-3" style={{ marginTop: 14 }}>
              <div>
                <label className="zen-label">Màu mã QR</label>
                <input
                  type="color"
                  className="zen-input"
                  style={{ height: 38, padding: 3 }}
                  value={fgColor}
                  onChange={(e) => setFgColor(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Màu nền</label>
                <input
                  type="color"
                  className="zen-input"
                  style={{ height: 38, padding: 3 }}
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                />
              </div>
              <div>
                <label className="zen-label">Độ sửa lỗi</label>
                <select
                  className="zen-input"
                  value={ecc}
                  onChange={(e) => setEcc(e.target.value as QrEccLevel)}
                >
                  <option value="L">L (7%)</option>
                  <option value="M">M (15% — Chuẩn)</option>
                  <option value="Q">Q (25%)</option>
                  <option value="H">H (30% — Siêu bền)</option>
                </select>
              </div>
            </div>
          </div>

          <div className="ut-card ut-qr-preview-card">
            <h4 className="ut-section-title" style={{ textAlign: 'center' }}>
              {qrMode === 'VIETQR'
                ? `🏦 Mã VietQR — ${VIET_BANKS.find((b) => b.bin === bankBin)?.name || ''}`
                : '📱 Xem Trước Mã QR (100% Offline)'}
            </h4>

            {qrResult.error ? (
              <div className="ut-muted-hint" style={{ color: '#ff8a80', padding: 24 }}>
                ⚠️ {qrResult.error}
              </div>
            ) : !qrResult.matrix ? (
              <div className="ut-qr-empty">
                <QrCode size={48} opacity={0.35} />
                <p>Nhập thông tin ở bên trái để tạo mã QR tức thì.</p>
              </div>
            ) : (
              <>
                <div className="ut-qr-canvas-frame">
                  <canvas ref={qrCanvasRef} className="ut-qr-canvas" />
                </div>
                {qrMode === 'VIETQR' && accountNo.trim() && (
                  <div className="ut-muted-hint" style={{ textAlign: 'center' }}>
                    STK: <strong style={{ color: '#fff' }}>{accountNo}</strong>
                    {Number(amountVnd) > 0 && (
                      <>
                        {' '}• <strong style={{ color: '#4bf070' }}>{Number(amountVnd).toLocaleString('vi-VN')} ₫</strong>
                      </>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginTop: 10 }}>
                  <button type="button" className="zen-btn zen-btn-seal" onClick={handleDownloadQr}>
                    <Download size={15} /> Tải PNG sắc nét
                  </button>
                  <button type="button" className="zen-btn zen-btn-outline" onClick={() => void handleCopyQrPng()}>
                    {qrCopied ? <Check size={15} color="#4bf070" /> : <Copy size={15} />}{' '}
                    {qrCopied ? 'Đã copy ảnh!' : 'Copy ảnh QR'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="ut-card">
          <div className="ut-grid-3" style={{ marginBottom: 14 }}>
            <div>
              <label className="zen-label">Định dạng đầu ra</label>
              <select
                className="zen-input"
                value={targetMime}
                onChange={(e) => setTargetMime(e.target.value as 'image/webp' | 'image/jpeg' | 'image/png')}
              >
                <option value="image/webp">WebP (Nhẹ nhất — Khuyên dùng)</option>
                <option value="image/jpeg">JPEG / JPG (Tương thích mọi nơi)</option>
                <option value="image/png">PNG (Không mất nét / Giữ nền trong suốt)</option>
              </select>
            </div>
            <div>
              <label className="zen-label">
                Chất lượng nén: {targetMime === 'image/png' ? 'Không nén lossy' : `${quality}%`}
              </label>
              <input
                type="range"
                min={15}
                max={100}
                disabled={targetMime === 'image/png'}
                value={quality}
                onChange={(e) => setQuality(Number(e.target.value))}
                className="ut-range-slider"
                style={{ marginTop: 10 }}
              />
            </div>
            <div>
              <label className="zen-label">Giới hạn cạnh lớn nhất (Resize)</label>
              <select
                className="zen-input"
                value={maxDimension}
                onChange={(e) => setMaxDimension(Number(e.target.value))}
              >
                <option value={0}>Giữ nguyên kích thước gốc</option>
                <option value={2560}>Tối đa 2560px (2K)</option>
                <option value={1920}>Tối đa 1920px (Full HD)</option>
                <option value={1280}>Tối đa 1280px (HD / Web)</option>
                <option value={800}>Tối đa 800px (Thumbnail / Gửi nhanh)</option>
              </select>
            </div>
          </div>

          <label
            className="ut-dropzone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (e.dataTransfer.files) addImageFiles(e.dataTransfer.files);
            }}
          >
            <Upload size={26} color="#4bf070" />
            <strong>Kéo thả ảnh vào đây, bấm chọn nhiều ảnh hoặc dán bằng Ctrl + V</strong>
            <span>Xử lý 100% cục bộ trên máy tính — Không tải ảnh riêng tư lên bất kỳ máy chủ nào!</span>
            <input
              type="file"
              accept="image/*"
              multiple
              style={{ display: 'none' }}
              onChange={(e) => {
                if (e.target.files) addImageFiles(e.target.files);
                e.target.value = '';
              }}
            />
          </label>

          {processedItems.length > 0 && (
            <div className="ut-col-stack" style={{ marginTop: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ color: '#fff', fontSize: 14 }}>
                  {isProcessingImg
                    ? '⏳ Đang nén ảnh...'
                    : `✅ Đã xử lý ${processedItems.length} ảnh`}
                </strong>
                <button
                  type="button"
                  className="zen-btn zen-btn-outline"
                  onClick={() => setSourceFiles([])}
                >
                  <Trash2 size={14} /> Xóa danh sách
                </button>
              </div>

              <div className="ut-img-list">
                {processedItems.map((it) => {
                  const savedPct = it.origSize > 0 ? ((1 - it.outSize / it.origSize) * 100) : 0;
                  return (
                    <div key={it.id} className="ut-img-row">
                      <img src={it.outUrl} alt={it.name} className="ut-img-thumb" />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ color: '#fff', display: 'block', fontSize: 13.5 }}>
                          {it.name}
                        </strong>
                        <span className="ut-muted-hint">
                          {it.origWidth}×{it.origHeight} → {it.outWidth}×{it.outHeight} •{' '}
                          {formatBytes(it.origSize)} →{' '}
                          <strong style={{ color: '#4bf070' }}>{formatBytes(it.outSize)}</strong>{' '}
                          ({savedPct >= 0 ? `giảm ${savedPct.toFixed(0)}%` : `tăng ${Math.abs(savedPct).toFixed(0)}%`})
                        </span>
                      </div>
                      <a href={it.outUrl} download={it.name} className="zen-btn zen-btn-seal">
                        <Download size={14} /> Tải về
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
