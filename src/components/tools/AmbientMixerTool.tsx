import React, { useEffect, useState } from 'react';
import { Headphones, Pause, Play, RotateCcw, Timer, Volume2 } from 'lucide-react';
import {
  AMBIENT_CHANNELS,
  AMBIENT_PRESETS,
  AmbientEngineSnapshot,
  ambientAudioEngine,
} from '../../utils/ambientAudioEngine';

function formatCountdown(endsAt: number | null): string | null {
  if (!endsAt) return null;
  const sec = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AmbientMixerTool: React.FC = () => {
  const [snap, setSnap] = useState<AmbientEngineSnapshot>(() => ambientAudioEngine.getSnapshot());

  useEffect(() => {
    return ambientAudioEngine.subscribe(() => {
      setSnap(ambientAudioEngine.getSnapshot());
    });
  }, []);

  const timerLabel = formatCountdown(snap.timerEndsAt);
  const activeCount = Object.values(snap.volumes).filter((v) => v > 0).length;

  return (
    <div className="ut-panel-root">
      {/* Master Console */}
      <div className="ut-card ut-ambient-master">
        <div className="ut-ambient-master-left">
          <button
            type="button"
            className={`ut-ambient-play-btn ${snap.isPlaying ? 'is-playing' : ''}`}
            onClick={() => ambientAudioEngine.togglePlay()}
          >
            {snap.isPlaying ? <Pause size={22} /> : <Play size={22} />}
          </button>
          <div>
            <h3 style={{ margin: 0, fontSize: 18, color: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Headphones size={18} color="#4bf070" />
              Bàn Trộn Âm Thanh Tập Trung (100% Offline)
            </h3>
            <p className="ut-muted-hint" style={{ margin: '3px 0 0' }}>
              {snap.isPlaying
                ? `Đang phát ${activeCount} kênh phối trộn — Nhạc nền vẫn phát mượt khi bạn chuyển sang Monk Pomodoro hay Huáyǔ Hub!`
                : 'Chọn 1 Preset nhanh bên dưới hoặc kéo từng thanh âm thanh để tự pha không gian tập trung riêng.'}
            </p>
          </div>
        </div>

        <div className="ut-ambient-master-right">
          <div className="ut-master-vol-box">
            <Volume2 size={16} color="#9eb4ab" />
            <input
              type="range"
              min={0}
              max={100}
              value={snap.masterVolume}
              onChange={(e) => ambientAudioEngine.setMasterVolume(Number(e.target.value))}
              className="ut-range-slider"
              style={{ width: 120 }}
            />
            <span className="ut-mono-val">{snap.masterVolume}%</span>
          </div>

          <div className="ut-ambient-timer-strip">
            <Timer size={14} color="#f0c878" />
            {timerLabel ? (
              <button
                type="button"
                className="ut-mini-chip is-active"
                onClick={() => ambientAudioEngine.setAutoStopMinutes(null)}
                title="Bấm để hủy hẹn giờ tắt"
              >
                Tắt sau {timerLabel} ✕
              </button>
            ) : (
              [15, 30, 45, 60].map((m) => (
                <button
                  key={m}
                  type="button"
                  className="ut-mini-chip"
                  onClick={() => ambientAudioEngine.setAutoStopMinutes(m)}
                >
                  {m}p
                </button>
              ))
            )}
          </div>

          <button
            type="button"
            className="zen-btn zen-btn-outline"
            onClick={() => ambientAudioEngine.resetAllChannels()}
            title="Tắt toàn bộ các kênh"
          >
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* 1-Click Presets */}
      <div className="ut-card">
        <span className="ut-field-label" style={{ marginBottom: 8, display: 'block' }}>
          ✨ Phối trộn mẫu 1 chạm (Bấm là phát ngay):
        </span>
        <div className="ut-chip-bar">
          {AMBIENT_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              className="ut-cat-chip"
              onClick={() => ambientAudioEngine.applyPreset(p)}
            >
              <span>{p.icon}</span>
              <span>{p.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 8 Channel Faders */}
      <div className="ut-ambient-grid">
        {AMBIENT_CHANNELS.map((ch) => {
          const vol = snap.volumes[ch.id] || 0;
          const active = snap.isPlaying && vol > 0;
          return (
            <div
              key={ch.id}
              className={`ut-ambient-channel ${active ? 'is-active' : ''}`}
              style={active ? { borderColor: `${ch.color}88` } : undefined}
            >
              <div className="ut-ambient-ch-top">
                <button
                  type="button"
                  className="ut-ambient-ch-icon"
                  onClick={() => ambientAudioEngine.setChannelVolume(ch.id, vol > 0 ? 0 : 55)}
                  title={vol > 0 ? 'Bấm để tắt kênh này' : 'Bấm để bật kênh này'}
                >
                  {ch.icon}
                </button>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ color: active ? '#fff' : '#cfd7d3', fontSize: 14.5 }}>
                    {ch.label}
                  </strong>
                  <span style={{ display: 'block', fontSize: 11.5, color: '#86928d' }}>{ch.desc}</span>
                </div>
                <span className="ut-mono-val" style={{ color: active ? ch.color : '#6f7b76' }}>
                  {vol}%
                </span>
              </div>

              <input
                type="range"
                min={0}
                max={100}
                value={vol}
                onChange={(e) => ambientAudioEngine.setChannelVolume(ch.id, Number(e.target.value))}
                className="ut-range-slider"
                style={{ accentColor: ch.color }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
};
