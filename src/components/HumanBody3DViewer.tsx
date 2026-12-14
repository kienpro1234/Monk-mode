import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Loader2, RotateCcw, RotateCw } from 'lucide-react';
import { MuscleGroupId } from '../types/models';
import { MUSCLE_GROUPS_11, MUSCLE_GROUP_MAP } from '../data/fitnessData';
import { MusclePeriodStat, MuscleVolumeStatus } from '../services/fitnessEngine';
import { BodyMapDisplayMode } from './MuscleBodyMapSvg';
import {
  buildRealisticAnatomyStudio,
  formatAnatomicalSubMuscleLabel,
  instantiateRealAnatomy3D,
  loadRealAnatomyTemplate,
  RealAnatomy3DInstance,
} from '../three/RealAnatomy3DEngine';

interface HumanBody3DViewerProps {
  selectedMuscle: MuscleGroupId;
  onSelectMuscle?: (id: MuscleGroupId) => void;
  displayMode: BodyMapDisplayMode;
  stats: Record<MuscleGroupId, MusclePeriodStat>;
  compactHologram?: boolean;
  height?: number;
}

function getHeatmapColors(status: MuscleVolumeStatus): {
  color: string;
  emissive: string;
  intensity: number;
} {
  switch (status) {
    case 'OPTIMAL':
      return { color: '#10B981', emissive: '#34D399', intensity: 0.42 };
    case 'BUILDING':
      return { color: '#38BDF8', emissive: '#7DD3FC', intensity: 0.34 };
    case 'LOW':
      return { color: '#F59E0B', emissive: '#FBBF24', intensity: 0.3 };
    case 'NEGLECTED':
    default:
      return { color: '#7F1D1D', emissive: '#EF4444', intensity: 0.28 };
  }
}

function getStatusLabelVi(status: MuscleVolumeStatus): string {
  switch (status) {
    case 'OPTIMAL':
      return '🔥 Tối ưu tăng cơ';
    case 'BUILDING':
      return '⚡ Đang vào nhịp';
    case 'LOW':
      return '⏳ Chưa đủ ngưỡng';
    case 'NEGLECTED':
    default:
      return '⚠️ Bị bỏ quên (0 hiệp)';
  }
}

function getIdealAzimuthForMuscle(id: MuscleGroupId): number {
  switch (id) {
    case 'back':
    case 'glutes':
    case 'hamstrings':
    case 'calves':
      return Math.PI - 0.22; // Crisp rear-3/4 angle
    case 'triceps':
      return Math.PI * 0.72; // Rear-side angle showcasing 3 heads of triceps
    case 'shoulders':
      return 0.62;
    case 'biceps':
    case 'forearms':
      return 0.42;
    default:
      return 0.16; // Front-3/4 angle for chest, abs, quads
  }
}

export const HumanBody3DViewer: React.FC<HumanBody3DViewerProps> = ({
  selectedMuscle,
  onSelectMuscle,
  displayMode,
  stats,
  compactHologram = false,
  height = 485,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [hoveredInfo, setHoveredInfo] = useState<{
    muscleId: MuscleGroupId;
    subLabel: string;
  } | null>(null);
  const [autoSpin, setAutoSpin] = useState<boolean>(compactHologram);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const selectedRef = useRef<MuscleGroupId>(selectedMuscle);
  const hoveredMuscleRef = useRef<MuscleGroupId | null>(null);
  const displayModeRef = useRef<BodyMapDisplayMode>(displayMode);
  const statsRef = useRef(stats);
  const autoSpinRef = useRef(autoSpin);
  const onSelectRef = useRef(onSelectMuscle);

  selectedRef.current = selectedMuscle;
  displayModeRef.current = displayMode;
  statsRef.current = stats;
  autoSpinRef.current = autoSpin;
  onSelectRef.current = onSelectMuscle;

  const orbitRef = useRef({
    azimuth: compactHologram ? 0.45 : getIdealAzimuthForMuscle(selectedMuscle),
    targetAzimuth: compactHologram ? 0.45 : getIdealAzimuthForMuscle(selectedMuscle),
    elevation: compactHologram ? 0.1 : 0.08,
    targetElevation: compactHologram ? 0.1 : 0.08,
    distance: compactHologram ? 3.05 : 2.98,
    targetDistance: compactHologram ? 3.05 : 2.98,
    dragging: false,
    movedDist: 0,
    lastX: 0,
    lastY: 0,
  });

  // Auto-orbit camera smoothly to face Front or Back whenever selectedMuscle changes
  useEffect(() => {
    if (compactHologram || autoSpinRef.current) return;
    const desired = getIdealAzimuthForMuscle(selectedMuscle);
    const cur = orbitRef.current.targetAzimuth;
    let delta = ((desired - cur + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (delta < -Math.PI) delta += Math.PI * 2;
    orbitRef.current.targetAzimuth = cur + delta;
  }, [selectedMuscle, compactHologram]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let cancelled = false;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setLoadError('Trình duyệt/GPU không hỗ trợ WebGL 3D.');
      setLoading(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    const initW = Math.max(120, container.clientWidth);
    const initH = Math.max(120, container.clientHeight);
    renderer.setSize(initW, initH);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, initW / initH, 0.08, 30);
    const studio = buildRealisticAnatomyStudio(scene, renderer);

    let human: RealAnatomy3DInstance | null = null;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let lastHoverRaycastAt = 0;

    const pickMuscleAt = (
      clientX: number,
      clientY: number
    ): { muscleId: MuscleGroupId; subLabel: string } | null => {
      if (!human) return null;
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(human.allPickableMeshes, false);
      if (hits.length > 0) {
        const obj = hits[0].object;
        const mid = obj.userData?.muscleId as MuscleGroupId | undefined;
        if (mid) {
          const rawName = String(obj.userData?.sourceName || '');
          return {
            muscleId: mid,
            subLabel: rawName ? formatAnatomicalSubMuscleLabel(rawName) : MUSCLE_GROUP_MAP[mid].nameVi,
          };
        }
      }
      return null;
    };

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';

    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.movedDist = 0;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (orbitRef.current.dragging) {
        const dx = e.clientX - orbitRef.current.lastX;
        const dy = e.clientY - orbitRef.current.lastY;
        orbitRef.current.lastX = e.clientX;
        orbitRef.current.lastY = e.clientY;
        orbitRef.current.movedDist += Math.hypot(dx, dy);
        orbitRef.current.targetAzimuth -= dx * 0.0085;
        orbitRef.current.targetElevation = Math.max(
          -0.25,
          Math.min(0.82, orbitRef.current.targetElevation + dy * 0.0065)
        );
        if (autoSpinRef.current && orbitRef.current.movedDist > 8 && !compactHologram) {
          setAutoSpin(false);
        }
      } else if (!compactHologram) {
        const now = performance.now();
        if (now - lastHoverRaycastAt < 50) return;
        lastHoverRaycastAt = now;
        const hit = pickMuscleAt(e.clientX, e.clientY);
        const nextMid = hit ? hit.muscleId : null;
        hoveredMuscleRef.current = nextMid;
        setHoveredInfo(hit);
        dom.style.cursor = hit ? 'pointer' : 'grab';
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      orbitRef.current.dragging = false;
      dom.style.cursor = hoveredMuscleRef.current ? 'pointer' : 'grab';
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      if (!compactHologram && orbitRef.current.movedDist < 6) {
        const hit = pickMuscleAt(e.clientX, e.clientY);
        if (hit && onSelectRef.current) {
          onSelectRef.current(hit.muscleId);
        }
      }
    };

    const onPointerLeave = () => {
      hoveredMuscleRef.current = null;
      setHoveredInfo(null);
    };

    const onWheel = (e: WheelEvent) => {
      if (compactHologram) return;
      e.preventDefault();
      orbitRef.current.targetDistance = Math.max(
        1.15,
        Math.min(3.9, orbitRef.current.targetDistance + e.deltaY * 0.0018)
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('pointerleave', onPointerLeave);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(120, container.clientWidth);
      const h = Math.max(120, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    // Load cached Z-Anatomy real human model
    loadRealAnatomyTemplate()
      .then((template) => {
        if (cancelled) return;
        human = instantiateRealAnatomy3D(template, false);
        scene.add(human.joints.root);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          `Không nạp được mô hình người thật 3D (${err?.message || 'lỗi tải tệp'}). Hãy mở app bằng Chay-App-Len-Nui.bat hoặc chuyển sang 2D.`
        );
        setLoading(false);
      });

    let animId = 0;
    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3(0, 0.91, 0);

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());
      const elapsed = clock.elapsedTime;

      if (human) {
        const mode = displayModeRef.current;
        const selId = selectedRef.current;
        const hovId = hoveredMuscleRef.current;
        const curStats = statsRef.current;
        const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.8);

        if (mode === 'HEATMAP') {
          for (let i = 0; i < MUSCLE_GROUPS_11.length; i++) {
            const spec = MUSCLE_GROUPS_11[i];
            const st = curStats[spec.id];
            const hm = getHeatmapColors(st.status);
            const isSel = !compactHologram && spec.id === selId;
            const isHov = !compactHologram && spec.id === hovId;
            const alertBoost = st.status === 'NEGLECTED' ? pulse * 0.22 : 0;
            human.setMuscleVisual(
              spec.id,
              hm.color,
              hm.emissive,
              isSel ? hm.intensity + 0.35 + pulse * 0.18 : isHov ? hm.intensity + 0.22 : hm.intensity + alertBoost,
              1
            );
          }
        } else {
          human.setRealisticMuscleHighlight(
            compactHologram ? null : selId,
            compactHologram ? null : hovId,
            pulse
          );
        }
      }

      if (autoSpinRef.current && !orbitRef.current.dragging) {
        orbitRef.current.targetAzimuth += dt * (compactHologram ? 0.58 : 0.44);
      }

      const damp = 1 - Math.exp(-8.5 * dt);
      orbitRef.current.azimuth += (orbitRef.current.targetAzimuth - orbitRef.current.azimuth) * damp;
      orbitRef.current.elevation +=
        (orbitRef.current.targetElevation - orbitRef.current.elevation) * damp;
      orbitRef.current.distance +=
        (orbitRef.current.targetDistance - orbitRef.current.distance) * damp;

      const r = orbitRef.current.distance;
      const elev = orbitRef.current.elevation;
      const az = orbitRef.current.azimuth;
      camera.position.set(
        r * Math.cos(elev) * Math.sin(az),
        lookTarget.y + r * Math.sin(elev),
        r * Math.cos(elev) * Math.cos(az)
      );
      camera.lookAt(lookTarget);

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animId);
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('pointermove', onPointerMove);
      dom.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('pointerleave', onPointerLeave);
      dom.removeEventListener('wheel', onWheel);
      if (human) human.dispose();
      studio.dispose();
      renderer.dispose();
    };
  }, [compactHologram]);

  const setCameraPreset = (azimuth: number, elevation: number = 0.08, distance: number = 2.98) => {
    setAutoSpin(false);
    orbitRef.current.targetAzimuth = azimuth;
    orbitRef.current.targetElevation = elevation;
    orbitRef.current.targetDistance = distance;
  };

  if (loadError) {
    return <div className="fit-3d-fallback-box">⚠️ {loadError}</div>;
  }

  const activeFocusId = hoveredInfo?.muscleId || selectedMuscle;
  const activeSpec = MUSCLE_GROUP_MAP[activeFocusId];
  const activeStat = stats[activeFocusId];

  if (compactHologram) {
    return (
      <div className="fit-3d-hologram-mini" style={{ height }}>
        <div ref={mountRef} className="fit-3d-canvas-host" />
        {loading && (
          <div className="fit-3d-loading-overlay is-mini">
            <Loader2 size={18} className="fit-spin" />
          </div>
        )}
        <div className="fit-3d-hologram-tag">3D REAL ANATOMY</div>
      </div>
    );
  }

  return (
    <div className="fit-3d-viewer-shell">
      {/* Live Hover / Focus HUD Strip (Shows exact anatomical sub-muscle when hovered!) */}
      <div className="fit-bodymap-hud-bar">
        <div className="fit-bodymap-hud-left">
          <span
            className="fit-bodymap-hud-dot"
            style={{
              backgroundColor:
                displayMode === 'HEATMAP'
                  ? getHeatmapColors(activeStat.status).color
                  : activeSpec.color,
              boxShadow: `0 0 10px ${activeSpec.colorGlow}`,
            }}
          />
          <div>
            <strong>
              #{activeSpec.order} {activeSpec.nameVi}
            </strong>
            {hoveredInfo ? (
              <span className="fit-bodymap-submuscle"> • 🔬 {hoveredInfo.subLabel}</span>
            ) : (
              <span className="fit-bodymap-hud-en"> • {activeSpec.nameEn}</span>
            )}
          </div>
        </div>
        <div className="fit-bodymap-hud-right">
          <span className="fit-bodymap-hud-stat">
            {activeStat.effectiveSets} / {activeStat.targetWeeklySets} hiệp/tuần
          </span>
          <span className={`fit-bodymap-status-chip is-${activeStat.status.toLowerCase()}`}>
            {getStatusLabelVi(activeStat.status)}
          </span>
        </div>
      </div>

      {/* 3D Interactive Real Human Anatomy Stage */}
      <div className="fit-3d-stage" style={{ height }}>
        <div ref={mountRef} className="fit-3d-canvas-host" />

        {loading && (
          <div className="fit-3d-loading-overlay">
            <Loader2 size={26} className="fit-spin" color="#38BDF8" />
            <strong>Đang nạp mô hình giải phẫu cơ bắp người thật 3D...</strong>
            <span>126 khối cơ Z-Anatomy + vân thớ cơ 2048px (chỉ nạp 1 lần duy nhất)</span>
          </div>
        )}

        {/* Top-left Real Anatomy Badge */}
        <div className="fit-3d-overlay-badge">
          <span>🧬 GIẢI PHẪU NGƯỜI THẬT 3D (Z-ANATOMY • 126 KHỐI CƠ) • KÉO XOAY 360°</span>
        </div>

        {/* Bottom Camera Controls */}
        <div className="fit-3d-controls-bar">
          <button
            type="button"
            className="fit-3d-cam-btn"
            onClick={() => setCameraPreset(0.12, 0.08)}
            title="Nhìn Mặt Trước"
          >
            <Eye size={12} /> Trước
          </button>
          <button
            type="button"
            className="fit-3d-cam-btn"
            onClick={() => setCameraPreset(Math.PI / 2, 0.08)}
            title="Nhìn Mặt Ngang"
          >
            Ngang
          </button>
          <button
            type="button"
            className="fit-3d-cam-btn"
            onClick={() => setCameraPreset(Math.PI - 0.12, 0.08)}
            title="Nhìn Mặt Sau"
          >
            Sau
          </button>
          <button
            type="button"
            className={`fit-3d-cam-btn ${autoSpin ? 'is-active' : ''}`}
            onClick={() => setAutoSpin((v) => !v)}
            title="Tự động xoay 360 độ"
          >
            <RotateCw size={12} /> {autoSpin ? 'Đang xoay 360°' : 'Xoay 360°'}
          </button>
          <button
            type="button"
            className="fit-3d-cam-btn"
            onClick={() => setCameraPreset(getIdealAzimuthForMuscle(selectedMuscle), 0.08, 2.98)}
            title="Đưa camera về đúng góc của nhóm cơ đang chọn"
          >
            <RotateCcw size={12} />
          </button>
        </div>
      </div>

      {/* Legend + Z-Anatomy CC BY-SA 4.0 Attribution */}
      {displayMode === 'HEATMAP' ? (
        <div className="fit-heatmap-legend">
          <span className="fit-hm-leg-item">
            <i style={{ background: '#7F1D1D', borderColor: '#EF4444' }} /> 0 hiệp (Bỏ quên!)
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#F59E0B', borderColor: '#FDE68A' }} /> &lt;45% mục tiêu
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#38BDF8', borderColor: '#BAE6FD' }} /> 45–84% mục tiêu
          </span>
          <span className="fit-hm-leg-item">
            <i style={{ background: '#10B981', borderColor: '#6EE7B7' }} /> ≥85% Tối ưu 🔥
          </span>
        </div>
      ) : (
        <div className="fit-heatmap-legend">
          <span>
            💡 Rê chuột để soi tên từng bó cơ thật (126 khối cơ), cuộn để zoom sát thớ cơ • Nguồn giải phẫu: Z-Anatomy &amp; BodyParts3D (CC BY-SA 4.0).
          </span>
        </div>
      )}
    </div>
  );
};
