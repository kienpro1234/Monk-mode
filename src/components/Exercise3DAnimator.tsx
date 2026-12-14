import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Eye, Loader2, Pause, Play, RotateCcw, Wind } from 'lucide-react';
import { FitnessExercise } from '../types/models';
import { MUSCLE_GROUP_MAP } from '../data/fitnessData';
import {
  buildRealisticAnatomyStudio,
  instantiateRealAnatomy3D,
  loadRealAnatomyTemplate,
  RealAnatomy3DInstance,
} from '../three/RealAnatomy3DEngine';
import {
  createExercise3DRuntime,
  Exercise3DRuntime,
  RepPhaseState,
} from '../three/Exercise3DMotions';

interface Exercise3DAnimatorProps {
  exercise: FitnessExercise;
  height?: number;
  compact?: boolean;
}

export const Exercise3DAnimator: React.FC<Exercise3DAnimatorProps> = ({
  exercise,
  height = 330,
  compact = false,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(true);
  const [speed, setSpeed] = useState<0.5 | 1 | 1.5>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [phaseHud, setPhaseHud] = useState<RepPhaseState>({
    t: 0,
    phaseId: 'CONCENTRIC',
    phaseLabelVi: '🔥 CO CƠ (Phát lực)',
    breathShort: 'Thở ra khi phát lực',
  });

  const isPlayingRef = useRef(isPlaying);
  const speedRef = useRef(speed);
  const exerciseRef = useRef(exercise);
  const lastPhaseIdRef = useRef<string>('');

  isPlayingRef.current = isPlaying;
  speedRef.current = speed;
  exerciseRef.current = exercise;

  const orbitRef = useRef({
    azimuth: 0.9,
    targetAzimuth: 0.9,
    elevation: 0.2,
    targetElevation: 0.2,
    distance: 2.7,
    targetDistance: 2.7,
    targetY: 0.9,
    currentTargetY: 0.9,
    dragging: false,
    lastX: 0,
    lastY: 0,
  });

  const sceneContextRef = useRef<{
    scene: THREE.Scene;
    human: RealAnatomy3DInstance;
    runtime: Exercise3DRuntime | null;
  } | null>(null);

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
      setLoadError('Không khởi tạo được WebGL 3D trên thiết bị này.');
      setLoading(false);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const initW = Math.max(160, container.clientWidth);
    const initH = Math.max(160, container.clientHeight);
    renderer.setSize(initW, initH);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, initW / initH, 0.08, 30);
    const studio = buildRealisticAnatomyStudio(scene, renderer);

    // Pointer orbit controls
    const dom = renderer.domElement;
    dom.style.cursor = 'grab';

    const onPointerDown = (e: PointerEvent) => {
      orbitRef.current.dragging = true;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      dom.style.cursor = 'grabbing';
      dom.setPointerCapture(e.pointerId);
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      const dx = e.clientX - orbitRef.current.lastX;
      const dy = e.clientY - orbitRef.current.lastY;
      orbitRef.current.lastX = e.clientX;
      orbitRef.current.lastY = e.clientY;
      orbitRef.current.targetAzimuth -= dx * 0.0085;
      orbitRef.current.targetElevation = Math.max(
        -0.15,
        Math.min(0.95, orbitRef.current.targetElevation + dy * 0.0065)
      );
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!orbitRef.current.dragging) return;
      orbitRef.current.dragging = false;
      dom.style.cursor = 'grab';
      try {
        dom.releasePointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      orbitRef.current.targetDistance = Math.max(
        1.45,
        Math.min(4.2, orbitRef.current.targetDistance + e.deltaY * 0.0018)
      );
    };

    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('pointermove', onPointerMove);
    dom.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    const resizeObs = new ResizeObserver(() => {
      const w = Math.max(160, container.clientWidth);
      const h = Math.max(160, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObs.observe(container);

    // Load cached Z-Anatomy real human model & spawn SkinnedMesh skeleton!
    loadRealAnatomyTemplate()
      .then((template) => {
        if (cancelled) return;
        const human = instantiateRealAnatomy3D(template, true);
        scene.add(human.joints.root);

        const runtime = createExercise3DRuntime(
          exerciseRef.current,
          human.joints,
          human.resetPose,
          scene
        );

        orbitRef.current.azimuth = runtime.cameraPreset.azimuth;
        orbitRef.current.targetAzimuth = runtime.cameraPreset.azimuth;
        orbitRef.current.elevation = runtime.cameraPreset.elevation;
        orbitRef.current.targetElevation = runtime.cameraPreset.elevation;
        orbitRef.current.distance = runtime.cameraPreset.distance;
        orbitRef.current.targetDistance = runtime.cameraPreset.distance;
        orbitRef.current.targetY = runtime.cameraPreset.targetY;
        orbitRef.current.currentTargetY = runtime.cameraPreset.targetY;

        sceneContextRef.current = { scene, human, runtime };
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(`Không nạp được mô hình người thật 3D (${err?.message || 'lỗi tải'}).`);
        setLoading(false);
      });

    let animId = 0;
    let cycleAccum = 0;
    let totalElapsed = 0;
    const clock = new THREE.Clock();
    const lookTarget = new THREE.Vector3(0, 0.9, 0);

    const animate = () => {
      animId = window.requestAnimationFrame(animate);
      const dt = Math.min(0.05, clock.getDelta());

      if (isPlayingRef.current) {
        cycleAccum = (cycleAccum + (dt * speedRef.current) / 3.2) % 1;
        totalElapsed += dt * speedRef.current;
      }

      const ctx = sceneContextRef.current;
      if (ctx?.runtime) {
        const rep = ctx.runtime.update(cycleAccum, totalElapsed);
        if (rep.phaseId !== lastPhaseIdRef.current) {
          lastPhaseIdRef.current = rep.phaseId;
          setPhaseHud(rep);
        }

        const ex = exerciseRef.current;
        ctx.human.setExerciseMuscleGlow(ex.primaryMuscle, ex.secondaryMuscles || [], rep.t);
      }

      const damp = 1 - Math.exp(-8 * dt);
      orbitRef.current.azimuth += (orbitRef.current.targetAzimuth - orbitRef.current.azimuth) * damp;
      orbitRef.current.elevation +=
        (orbitRef.current.targetElevation - orbitRef.current.elevation) * damp;
      orbitRef.current.distance +=
        (orbitRef.current.targetDistance - orbitRef.current.distance) * damp;
      orbitRef.current.currentTargetY +=
        (orbitRef.current.targetY - orbitRef.current.currentTargetY) * damp;

      const r = orbitRef.current.distance;
      const elev = orbitRef.current.elevation;
      const az = orbitRef.current.azimuth;
      lookTarget.set(0, orbitRef.current.currentTargetY, 0);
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
      dom.removeEventListener('wheel', onWheel);
      if (sceneContextRef.current) {
        sceneContextRef.current.runtime?.dispose();
        sceneContextRef.current.human.dispose();
        sceneContextRef.current = null;
      }
      studio.dispose();
      renderer.dispose();
    };
  }, []);

  // Swap props & kinematic animation seamlessly whenever exercise changes
  useEffect(() => {
    const ctx = sceneContextRef.current;
    if (!ctx) return;
    ctx.runtime?.dispose();
    ctx.human.resetPose();
    const nextRuntime = createExercise3DRuntime(
      exercise,
      ctx.human.joints,
      ctx.human.resetPose,
      ctx.scene
    );
    ctx.runtime = nextRuntime;
    orbitRef.current.targetAzimuth = nextRuntime.cameraPreset.azimuth;
    orbitRef.current.targetElevation = nextRuntime.cameraPreset.elevation;
    orbitRef.current.targetDistance = nextRuntime.cameraPreset.distance;
    orbitRef.current.targetY = nextRuntime.cameraPreset.targetY;
    lastPhaseIdRef.current = '';
  }, [exercise]);

  const resetCameraToIdeal = () => {
    const preset = sceneContextRef.current?.runtime?.cameraPreset;
    if (!preset) return;
    orbitRef.current.targetAzimuth = preset.azimuth;
    orbitRef.current.targetElevation = preset.elevation;
    orbitRef.current.targetDistance = preset.distance;
    orbitRef.current.targetY = preset.targetY;
  };

  if (loadError) {
    return <div className="fit-3d-fallback-box">⚠️ {loadError}</div>;
  }

  const primarySpec = MUSCLE_GROUP_MAP[exercise.primaryMuscle];

  return (
    <div className={`fit-ex3d-shell ${compact ? 'is-compact' : ''}`}>
      <div className="fit-ex3d-stage" style={{ height }}>
        <div ref={mountRef} className="fit-3d-canvas-host" />

        {loading && (
          <div className="fit-3d-loading-overlay">
            <Loader2 size={22} className="fit-spin" color="#38BDF8" />
            <strong>Đang chuẩn bị mô hình cơ bắp người thật 3D...</strong>
          </div>
        )}

        {/* Top Left: Live Rep Phase & Breathing HUD */}
        <div className="fit-ex3d-hud-top">
          <span className={`fit-ex3d-phase-pill is-${phaseHud.phaseId.toLowerCase()}`}>
            {phaseHud.phaseLabelVi}
          </span>
          {!compact && (
            <span className="fit-ex3d-breath-pill">
              <Wind size={11} /> {phaseHud.breathShort}
            </span>
          )}
        </div>

        {/* Top Right: Active Glowing Muscle Legend */}
        <div className="fit-ex3d-muscle-legend">
          <span
            className="fit-ex3d-leg-chip is-primary"
            style={{ borderColor: primarySpec.color, color: primarySpec.color }}
          >
            <i style={{ background: primarySpec.color }} /> Chính: {primarySpec.nameVi.split(' (')[0]}
          </span>
          {exercise.secondaryMuscles.slice(0, 2).map((mid) => {
            const s = MUSCLE_GROUP_MAP[mid];
            if (!s) return null;
            return (
              <span key={mid} className="fit-ex3d-leg-chip">
                <i style={{ background: s.color }} /> Phụ: {s.nameVi.split(' (')[0]}
              </span>
            );
          })}
        </div>

        {/* Bottom Interactive Controls */}
        <div className="fit-ex3d-controls">
          <div className="fit-ex3d-ctrl-group">
            <button
              type="button"
              className={`fit-3d-cam-btn ${isPlaying ? 'is-active' : ''}`}
              onClick={() => setIsPlaying((p) => !p)}
              title={isPlaying ? 'Tạm dừng hoạt họa 3D' : 'Phát hoạt họa 3D'}
            >
              {isPlaying ? <Pause size={12} /> : <Play size={12} />}
              {isPlaying ? 'Tạm dừng' : 'Phát'}
            </button>

            {([0.5, 1, 1.5] as const).map((sp) => (
              <button
                key={sp}
                type="button"
                className={`fit-3d-cam-btn ${speed === sp ? 'is-active' : ''}`}
                onClick={() => setSpeed(sp)}
                title={`Tốc độ ${sp}x`}
              >
                {sp}×
              </button>
            ))}
          </div>

          <div className="fit-ex3d-ctrl-group">
            <button
              type="button"
              className="fit-3d-cam-btn"
              onClick={resetCameraToIdeal}
              title="Góc camera đẹp nhất cho bài này"
            >
              <RotateCcw size={11} /> Góc chuẩn
            </button>
            <button
              type="button"
              className="fit-3d-cam-btn"
              onClick={() => {
                orbitRef.current.targetAzimuth = 0.15;
                orbitRef.current.targetElevation = 0.16;
              }}
            >
              <Eye size={11} /> Trước
            </button>
            <button
              type="button"
              className="fit-3d-cam-btn"
              onClick={() => {
                orbitRef.current.targetAzimuth = Math.PI / 2;
                orbitRef.current.targetElevation = 0.16;
              }}
            >
              Ngang
            </button>
            <button
              type="button"
              className="fit-3d-cam-btn"
              onClick={() => {
                orbitRef.current.targetAzimuth = Math.PI - 0.15;
                orbitRef.current.targetElevation = 0.16;
              }}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
