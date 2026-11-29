import React, { useEffect, useRef } from 'react';

interface ShanshuiCanvasBgProps {
  isMonkModeOn: boolean;
  isLockScreenView?: boolean;
  reduceMotion?: boolean;
  streakDays?: number;
  isFocusing?: boolean;
  isOvertimeFlow?: boolean;
  hasRecentViolation?: boolean;
  isSurvivalDayToday?: boolean;
}

/**
 * Living Shanshui Canvas Atmosphere:
 * - Streak 0–2: Dày sương mù ở chân núi
 * - Streak 3–6: Sương loãng dần, ánh ngọc nhẹ nhàng
 * - Streak >= 7: Hào quang bình minh vàng ấm tỏa sau đỉnh núi
 * - Focusing / Overtime Flow: Tập trung tối dịu viền (vignette) hoặc hào quang vàng Flow
 * - Recent violation: Mưa mực phù du nghiêng nhẹ
 */
export const ShanshuiCanvasBg: React.FC<ShanshuiCanvasBgProps> = React.memo(({
  isMonkModeOn,
  isLockScreenView = false,
  reduceMotion = false,
  streakDays = 0,
  isFocusing = false,
  isOvertimeFlow = false,
  hasRecentViolation = false,
  isSurvivalDayToday = false,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    if (reduceMotion) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      return;
    }

    // Render mist/halo at 0.5x internal scale (CSS stretches cleanly to 100vw×100vh) -> 75% less GPU fill work with identical soft shanshui look!
    const SCALE = 0.5;
    let animId: number | null = null;
    let width = Math.max(320, Math.round(window.innerWidth * SCALE));
    let height = Math.max(200, Math.round(window.innerHeight * SCALE));
    canvas.width = width;
    canvas.height = height;

    // Pre-render ONE soft radial mist sprite onto a 128x128 offscreen canvas instead of creating 15 giant CanvasRadialGradients every frame!
    const mistColor = isFocusing
      ? '168, 216, 198'
      : streakDays >= 7
      ? '242, 232, 208'
      : isMonkModeOn
      ? '246, 244, 238'
      : '225, 220, 210';
    const mistSprite = document.createElement('canvas');
    mistSprite.width = 128;
    mistSprite.height = 128;
    const msCtx = mistSprite.getContext('2d');
    if (msCtx) {
      const mGrad = msCtx.createRadialGradient(64, 64, 4, 64, 64, 64);
      mGrad.addColorStop(0, `rgba(${mistColor}, 1)`);
      mGrad.addColorStop(1, `rgba(${mistColor}, 0)`);
      msCtx.fillStyle = mGrad;
      msCtx.fillRect(0, 0, 128, 128);
    }

    // Pre-render static full-screen atmosphere (sun halo / survival tint / focus vignette) once per resize instead of every frame!
    const staticLayer = document.createElement('canvas');
    const buildStaticLayer = () => {
      staticLayer.width = width;
      staticLayer.height = height;
      const sCtx = staticLayer.getContext('2d');
      if (!sCtx) return;
      sCtx.clearRect(0, 0, width, height);

      if (streakDays >= 7 || isOvertimeFlow) {
        const haloAlpha = isOvertimeFlow ? 0.12 : Math.min(0.14, 0.05 + streakDays * 0.003);
        const sunGrad = sCtx.createRadialGradient(
          width * 0.72,
          height * 0.18,
          5,
          width * 0.72,
          height * 0.18,
          Math.max(width, height) * 0.5
        );
        sunGrad.addColorStop(0, `rgba(240, 200, 120, ${haloAlpha})`);
        sunGrad.addColorStop(0.5, `rgba(212, 102, 74, ${haloAlpha * 0.35})`);
        sunGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sCtx.fillStyle = sunGrad;
        sCtx.fillRect(0, 0, width, height);
      } else if (isSurvivalDayToday) {
        const shieldGrad = sCtx.createRadialGradient(
          width * 0.5,
          height * 0.25,
          10,
          width * 0.5,
          height * 0.25,
          Math.max(width, height) * 0.55
        );
        shieldGrad.addColorStop(0, 'rgba(255, 183, 77, 0.07)');
        shieldGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        sCtx.fillStyle = shieldGrad;
        sCtx.fillRect(0, 0, width, height);
      }

      if (isFocusing) {
        const vig = sCtx.createRadialGradient(
          width * 0.5,
          height * 0.45,
          Math.min(width, height) * 0.25,
          width * 0.5,
          height * 0.45,
          Math.max(width, height) * 0.72
        );
        vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
        vig.addColorStop(1, 'rgba(5, 7, 8, 0.55)');
        sCtx.fillStyle = vig;
        sCtx.fillRect(0, 0, width, height);
      }
    };
    buildStaticLayer();

    let resizeTimer: number | null = null;
    const handleResize = () => {
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(() => {
        resizeTimer = null;
        if (!canvas) return;
        width = canvas.width = Math.max(320, Math.round(window.innerWidth * SCALE));
        height = canvas.height = Math.max(200, Math.round(window.innerHeight * SCALE));
        buildStaticLayer();
      }, 140);
    };
    window.addEventListener('resize', handleResize);

    const mistCount = streakDays >= 14 ? 7 : streakDays >= 7 ? 9 : 11;
    const speedFactor = (isFocusing ? 0.45 : 1) * SCALE * 1.4;

    const mistLayers = Array.from({ length: mistCount }, (_, i) => ({
      x: Math.random() * width,
      y: height * (streakDays >= 7 ? 0.25 + (i / mistCount) * 0.65 : 0.14 + (i / mistCount) * 0.78),
      radiusX: (250 + Math.random() * 320) * SCALE,
      radiusY: (46 + Math.random() * 70) * SCALE,
      speed: (0.16 + Math.random() * 0.32) * (i % 2 === 0 ? 1 : -0.7) * speedFactor,
      alpha:
        (streakDays >= 7 ? 0.03 : 0.048 + (streakDays === 0 ? 0.015 : 0)) + Math.random() * 0.045,
    }));

    const motes = Array.from({ length: streakDays >= 7 ? 32 : 24 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: (1 + Math.random() * 2.1) * SCALE,
      vx: (0.12 + Math.random() * 0.35) * speedFactor,
      vy: (streakDays >= 7 ? -0.18 : -0.08 + Math.random() * 0.25) * speedFactor,
      alpha: 0.14 + Math.random() * 0.3,
      gold: streakDays >= 7 && idx % 3 === 0,
    }));

    const rainDrops = hasRecentViolation
      ? Array.from({ length: 18 }, () => ({
          x: Math.random() * width,
          y: Math.random() * height,
          len: (14 + Math.random() * 18) * SCALE,
          vy: (2.2 + Math.random() * 1.8) * SCALE * 1.4,
        }))
      : [];

    const moteBaseRgb = isMonkModeOn || isFocusing ? '246, 244, 238' : '180, 205, 195';
    const moteAlphaScale = isMonkModeOn || isFocusing ? 1 : 0.65;

    let windowFocused = typeof document !== 'undefined' ? document.hasFocus() : true;
    let lastFrameMs = 0;

    const drawSingleFrame = () => {
      ctx.clearRect(0, 0, width, height);

      // Blit pre-rendered static ambient halo / vignette in 1 GPU call
      ctx.globalAlpha = 1;
      ctx.drawImage(staticLayer, 0, 0);

      // Drifting mountain mist (sprite blit instead of per-frame createRadialGradient)
      for (let i = 0; i < mistLayers.length; i++) {
        const mist = mistLayers[i];
        mist.x += mist.speed;
        if (mist.x - mist.radiusX > width) mist.x = -mist.radiusX;
        if (mist.x + mist.radiusX < 0) mist.x = width + mist.radiusX;

        ctx.globalAlpha = mist.alpha;
        ctx.drawImage(
          mistSprite,
          mist.x - mist.radiusX,
          mist.y - mist.radiusY,
          mist.radiusX * 2,
          mist.radiusY * 2
        );
      }

      ctx.globalAlpha = 1;

      // Ink / Gold drifting motes
      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        m.x += m.vx;
        m.y += m.vy;
        if (m.x > width) m.x = 0;
        if (m.y > height) m.y = 0;
        if (m.y < 0) m.y = height;

        ctx.beginPath();
        ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
        ctx.fillStyle = m.gold
          ? `rgba(240, 200, 120, ${m.alpha})`
          : `rgba(${moteBaseRgb}, ${m.alpha * moteAlphaScale})`;
        ctx.fill();
      }

      // Subtle dark ink rain streaks when recent violations exist
      if (rainDrops.length > 0 && !isFocusing) {
        ctx.strokeStyle = 'rgba(180, 200, 210, 0.08)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < rainDrops.length; i++) {
          const drop = rainDrops[i];
          drop.y += drop.vy;
          drop.x -= drop.vy * 0.18;
          if (drop.y > height) {
            drop.y = -drop.len;
            drop.x = Math.random() * width;
          }
          ctx.moveTo(drop.x, drop.y);
          ctx.lineTo(drop.x - 2, drop.y + drop.len);
        }
        ctx.stroke();
      }
    };

    const render = (ts: number = 0) => {
      if (document.hidden || !windowFocused) {
        animId = null;
        return;
      }
      // ~20 FPS (50ms) is silky smooth for slow ambient mist while using <20% GPU vs 60fps
      if (ts - lastFrameMs >= 50) {
        lastFrameMs = ts;
        drawSingleFrame();
      }
      animId = requestAnimationFrame(render);
    };

    const startLoop = () => {
      if (!document.hidden && windowFocused && animId === null) {
        lastFrameMs = 0;
        animId = requestAnimationFrame(render);
      }
    };
    const stopLoop = () => {
      if (animId !== null) {
        cancelAnimationFrame(animId);
        animId = null;
      }
    };

    const handleVisibilityChange = () => {
      if (!document.hidden) startLoop();
      else stopLoop();
    };
    const handleFocus = () => {
      windowFocused = true;
      startLoop();
    };
    const handleBlur = () => {
      windowFocused = false;
      stopLoop();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('blur', handleBlur);

    // Draw initial frame immediately so unfocused startup still looks identical
    drawSingleFrame();
    startLoop();

    return () => {
      stopLoop();
      if (resizeTimer !== null) window.clearTimeout(resizeTimer);
      window.removeEventListener('resize', handleResize);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('blur', handleBlur);
    };
  }, [
    isMonkModeOn,
    isLockScreenView,
    reduceMotion,
    streakDays,
    isFocusing,
    isOvertimeFlow,
    hasRecentViolation,
    isSurvivalDayToday,
  ]);

  const bgImage = isLockScreenView
    ? './assets/shanshui-mountains.jpg'
    : './assets/shanshui-monk-temple.jpg';

  const imgOpacity = isFocusing
    ? 0.12
    : isLockScreenView
    ? 0.38
    : streakDays >= 7
    ? 0.24
    : isMonkModeOn
    ? 0.22
    : 0.18;

  const imgFilter = isFocusing
    ? 'contrast(1.1) brightness(0.8)'
    : streakDays >= 7
    ? 'sepia(0.18) brightness(1.06)'
    : isMonkModeOn
    ? 'contrast(1.08) grayscale(0.15)'
    : 'sepia(0.12)';

  return (
    <div className="shanshui-bg-container" aria-hidden="true">
      <div
        className="shanshui-bg-artwork"
        style={{
          backgroundImage: `url('${bgImage}')`,
          opacity: imgOpacity,
          filter: imgFilter,
        }}
      />
      <canvas ref={canvasRef} className="shanshui-mist-canvas" />
    </div>
  );
});
