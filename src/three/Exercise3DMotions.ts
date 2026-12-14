import * as THREE from 'three';
import { FitnessExercise } from '../types/models';
import { HumanoidJoints } from './RiggedHuman3D';

export type RepPhaseId = 'CONCENTRIC' | 'PEAK' | 'ECCENTRIC' | 'STRETCH' | 'ISOMETRIC';

export interface RepPhaseState {
  t: number; // 0 = start/stretched, 1 = peak contraction
  phaseId: RepPhaseId;
  phaseLabelVi: string;
  breathShort: string;
}

export interface ExerciseCameraPreset {
  azimuth: number; // radians around Y (0 = front +Z, PI/2 = left side +X, PI = back -Z)
  elevation: number; // radians above horizon
  distance: number;
  targetY: number;
}

export interface Exercise3DRuntime {
  cameraPreset: ExerciseCameraPreset;
  update: (cycleProgress01: number, elapsedSec: number) => RepPhaseState;
  dispose: () => void;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const u = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return u * u * (3 - 2 * u);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Natural athletic tempo curve:
 *  0.00 - 0.34: Concentric drive (co cơ đẩy/kéo lên)
 *  0.34 - 0.48: Peak isometric squeeze (siết đỉnh)
 *  0.48 - 0.88: Controlled slow eccentric (hạ chậm có kiểm soát)
 *  0.88 - 1.00: Bottom deep stretch pause (giãn sâu đáy)
 */
export function evaluateAthleticTempo(cycle01: number): RepPhaseState {
  const p = ((cycle01 % 1) + 1) % 1;
  if (p < 0.34) {
    return {
      t: smoothstep(0, 0.34, p),
      phaseId: 'CONCENTRIC',
      phaseLabelVi: '🔥 CO CƠ (Phát lực)',
      breathShort: 'Thở ra khi phát lực',
    };
  }
  if (p < 0.48) {
    return {
      t: 1,
      phaseId: 'PEAK',
      phaseLabelVi: '✨ SIẾT ĐỈNH (Giữ 1s)',
      breathShort: 'Siết căng cơ mục tiêu',
    };
  }
  if (p < 0.88) {
    return {
      t: 1 - smoothstep(0.48, 0.88, p),
      phaseId: 'ECCENTRIC',
      phaseLabelVi: '⬇️ HẠ CHẬM (Kiểm soát)',
      breathShort: 'Hít vào chậm rãi',
    };
  }
  return {
    t: 0,
    phaseId: 'STRETCH',
    phaseLabelVi: '🎯 GIÃN SÂU ĐÁY',
    breathShort: 'Giữ căng, không thả đà',
  };
}

/* ============================================================================
   3D GYM PROP BUILDERS (100% Procedural Three.js — Zero External Assets)
   ============================================================================ */
interface PropTrack {
  root: THREE.Group;
  dispose: () => void;
}

function createPropCollector() {
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];

  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xdbe4ef,
    roughness: 0.22,
    metalness: 0.86,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.65,
  });
  const plateRingMat = new THREE.MeshStandardMaterial({
    color: 0xff9f43,
    emissive: 0xff9f43,
    emissiveIntensity: 0.25,
    roughness: 0.35,
    metalness: 0.4,
  });
  const padMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.72,
    metalness: 0.12,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.42,
    metalness: 0.7,
  });
  const cableMat = new THREE.MeshBasicMaterial({
    color: 0x94a3b8,
  });
  mats.push(chromeMat, ironMat, plateRingMat, padMat, frameMat, cableMat);

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const makeBox = (w: number, h: number, d: number, mat: THREE.Material) =>
    new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), mat);

  const makeCyl = (rt: number, rb: number, len: number, mat: THREE.Material, segs = 16) =>
    new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(rt, rb, len, segs)), mat);

  const buildDumbbell = (scale = 1): THREE.Group => {
    const g = new THREE.Group();
    const handle = makeCyl(0.014 * scale, 0.014 * scale, 0.16 * scale, chromeMat, 12);
    handle.rotation.z = Math.PI / 2;
    g.add(handle);
    for (const side of [-1, 1]) {
      const hex = makeCyl(0.056 * scale, 0.056 * scale, 0.052 * scale, ironMat, 6);
      hex.rotation.z = Math.PI / 2;
      hex.position.x = side * 0.095 * scale;
      g.add(hex);
      const ring = makeCyl(0.06 * scale, 0.06 * scale, 0.012 * scale, plateRingMat, 6);
      ring.rotation.z = Math.PI / 2;
      ring.position.x = side * 0.095 * scale;
      g.add(ring);
    }
    return g;
  };

  const buildBarbell = (barLen = 1.48, plateRadius = 0.17): THREE.Group => {
    const g = new THREE.Group();
    const bar = makeCyl(0.015, 0.015, barLen, chromeMat, 14);
    bar.rotation.z = Math.PI / 2;
    g.add(bar);
    for (const side of [-1, 1]) {
      const p1 = makeCyl(plateRadius, plateRadius, 0.042, ironMat, 22);
      p1.rotation.z = Math.PI / 2;
      p1.position.x = side * (barLen * 0.36);
      g.add(p1);
      const p2 = makeCyl(plateRadius * 0.82, plateRadius * 0.82, 0.032, ironMat, 20);
      p2.rotation.z = Math.PI / 2;
      p2.position.x = side * (barLen * 0.415);
      g.add(p2);
      const collar = makeCyl(plateRadius * 1.03, plateRadius * 1.03, 0.008, plateRingMat, 22);
      collar.rotation.z = Math.PI / 2;
      collar.position.x = side * (barLen * 0.36);
      g.add(collar);
    }
    return g;
  };

  const buildBench = (mode: 'FLAT' | 'INCLINE' | 'UPRIGHT' | 'CROSS_LOW'): THREE.Group => {
    const g = new THREE.Group();
    if (mode === 'CROSS_LOW') {
      // Bench positioned horizontally behind back for Hip Thrust
      const pad = makeBox(0.92, 0.12, 0.34, padMat);
      pad.position.set(0, 0.4, -0.44);
      g.add(pad);
      for (const sx of [-0.36, 0.36]) {
        const leg = makeBox(0.06, 0.36, 0.28, frameMat);
        leg.position.set(sx, 0.18, -0.44);
        g.add(leg);
      }
      return g;
    }

    const baseRail = makeBox(0.08, 0.06, 1.05, frameMat);
    baseRail.position.set(0, 0.04, -0.15);
    g.add(baseRail);

    const legFront = makeBox(0.32, 0.4, 0.06, frameMat);
    legFront.position.set(0, 0.21, 0.3);
    g.add(legFront);
    const legBack = makeBox(0.32, 0.4, 0.06, frameMat);
    legBack.position.set(0, 0.21, -0.58);
    g.add(legBack);

    if (mode === 'FLAT') {
      const pad = makeBox(0.32, 0.08, 1.15, padMat);
      pad.position.set(0, 0.43, -0.14);
      g.add(pad);
    } else if (mode === 'INCLINE') {
      const seat = makeBox(0.32, 0.08, 0.36, padMat);
      seat.position.set(0, 0.43, 0.22);
      g.add(seat);
      const back = makeBox(0.32, 0.08, 0.78, padMat);
      back.position.set(0, 0.64, -0.26);
      back.rotation.x = 0.56; // ~32° incline
      g.add(back);
    } else if (mode === 'UPRIGHT') {
      const seat = makeBox(0.34, 0.08, 0.42, padMat);
      seat.position.set(0, 0.45, 0.04);
      g.add(seat);
      const back = makeBox(0.32, 0.68, 0.08, padMat);
      back.position.set(0, 0.78, -0.18);
      g.add(back);
    }
    return g;
  };

  const buildPullUpRig = (): THREE.Group => {
    const g = new THREE.Group();
    for (const sx of [-0.58, 0.58]) {
      const post = makeBox(0.06, 2.28, 0.06, frameMat);
      post.position.set(sx, 1.14, 0);
      g.add(post);
      const foot = makeBox(0.08, 0.05, 0.68, frameMat);
      foot.position.set(sx, 0.025, 0);
      g.add(foot);
    }
    const bar = makeCyl(0.018, 0.018, 1.24, chromeMat, 14);
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, 2.24, 0);
    g.add(bar);
    return g;
  };

  const buildDipBars = (): THREE.Group => {
    const g = new THREE.Group();
    for (const sx of [-0.32, 0.32]) {
      const post = makeBox(0.055, 1.24, 0.055, frameMat);
      post.position.set(sx, 0.62, -0.15);
      g.add(post);
      const handle = makeCyl(0.02, 0.02, 0.62, chromeMat, 12);
      handle.rotation.x = Math.PI / 2;
      handle.position.set(sx, 1.22, 0.08);
      g.add(handle);
      const foot = makeBox(0.08, 0.05, 0.72, frameMat);
      foot.position.set(sx, 0.025, 0);
      g.add(foot);
    }
    return g;
  };

  const buildCableTower = (zPos: number, pulleyY: number): THREE.Group => {
    const g = new THREE.Group();
    const tower = makeBox(0.38, 2.18, 0.28, frameMat);
    tower.position.set(0, 1.09, zPos);
    g.add(tower);
    const stack = makeBox(0.28, 0.72, 0.22, ironMat);
    stack.position.set(0, 0.56, zPos + (zPos > 0 ? -0.04 : 0.04));
    g.add(stack);
    const pulley = makeCyl(0.055, 0.055, 0.035, plateRingMat, 16);
    pulley.rotation.z = Math.PI / 2;
    pulley.position.set(0, pulleyY, zPos + (zPos > 0 ? -0.18 : 0.18));
    g.add(pulley);
    return g;
  };

  const buildDynamicCable = (): { mesh: THREE.Mesh; connect: (a: THREE.Vector3, b: THREE.Vector3) => void } => {
    const mesh = makeCyl(0.006, 0.006, 1, cableMat, 6);
    const dir = new THREE.Vector3();
    const mid = new THREE.Vector3();
    const up = new THREE.Vector3(0, 1, 0);
    const connect = (a: THREE.Vector3, b: THREE.Vector3) => {
      dir.subVectors(b, a);
      const dist = Math.max(0.02, dir.length());
      mid.addVectors(a, b).multiplyScalar(0.5);
      mesh.position.copy(mid);
      mesh.scale.set(1, dist, 1);
      mesh.quaternion.setFromUnitVectors(up, dir.normalize());
    };
    return { mesh, connect };
  };

  const buildCalfBlock = (): THREE.Group => {
    const g = new THREE.Group();
    const blk = makeBox(0.46, 0.09, 0.2, ironMat);
    blk.position.set(0, 0.045, 0.08);
    g.add(blk);
    const topStrip = makeBox(0.47, 0.014, 0.21, plateRingMat);
    topStrip.position.set(0, 0.092, 0.08);
    g.add(topStrip);
    return g;
  };

  const buildFloorMat = (): THREE.Group => {
    const g = new THREE.Group();
    const mat = makeBox(0.84, 0.02, 1.85, padMat);
    mat.position.set(0, 0.01, 0.1);
    g.add(mat);
    const rim = makeBox(0.86, 0.008, 1.87, plateRingMat);
    rim.position.set(0, 0.004, 0.1);
    g.add(rim);
    return g;
  };

  const dispose = () => {
    for (const g of geos) g.dispose();
    for (const m of mats) m.dispose();
  };

  return {
    chromeMat,
    ironMat,
    plateRingMat,
    padMat,
    frameMat,
    makeBox,
    makeCyl,
    buildDumbbell,
    buildBarbell,
    buildBench,
    buildPullUpRig,
    buildDipBars,
    buildCableTower,
    buildDynamicCable,
    buildCalfBlock,
    buildFloorMat,
    dispose,
  };
}

/**
 * Helper to snap a world-space Barbell cleanly across the two hands
 */
function snapBarbellToHands(
  barbell: THREE.Group,
  joints: HumanoidJoints,
  offsetY: number = 0,
  offsetZ: number = 0
) {
  joints.root.updateMatrixWorld(true);
  const lp = new THREE.Vector3();
  const rp = new THREE.Vector3();
  joints.leftHandAnchor.getWorldPosition(lp);
  joints.rightHandAnchor.getWorldPosition(rp);
  barbell.position.set((lp.x + rp.x) * 0.5, (lp.y + rp.y) * 0.5 + offsetY, (lp.z + rp.z) * 0.5 + offsetZ);
}

/**
 * Builds the dedicated 3D props + per-frame biomechanical animation controller
 * for any exercise in the library (all 37 built-in + smart auto-matcher for custom exercises).
 */
export function createExercise3DRuntime(
  exercise: FitnessExercise,
  joints: HumanoidJoints,
  resetPose: () => void,
  scene: THREE.Scene
): Exercise3DRuntime {
  const propsGroup = new THREE.Group();
  scene.add(propsGroup);
  const pc = createPropCollector();

  const attachedToHands: Array<{ parent: THREE.Object3D; child: THREE.Object3D }> = [];
  const attachToHand = (anchor: THREE.Object3D, obj: THREE.Object3D) => {
    anchor.add(obj);
    attachedToHands.push({ parent: anchor, child: obj });
  };

  // Resolve motion key (built-in exact ID OR intelligent fallback for custom exercises)
  let motionId = exercise.id;
  const knownIds = new Set([
    'ex-ohp-db', 'ex-lateral-raise', 'ex-cable-lateral-raise', 'ex-reverse-fly', 'ex-face-pull',
    'ex-bench-flat', 'ex-incline-press', 'ex-chest-dips', 'ex-push-up', 'ex-cable-fly',
    'ex-pull-up', 'ex-lat-pulldown', 'ex-db-row', 'ex-seated-cable-row', 'ex-back-extension',
    'ex-regular-curl', 'ex-hammer-curl', 'ex-incline-curl', 'ex-preacher-curl',
    'ex-tricep-pushdown', 'ex-overhead-tricep-ext', 'ex-skull-crusher', 'ex-diamond-pushup',
    'ex-wrist-curl', 'ex-reverse-curl', 'ex-farmers-walk',
    'ex-cable-crunch', 'ex-hanging-leg-raise', 'ex-plank', 'ex-russian-twist',
    'ex-hip-thrust', 'ex-deadlift',
    'ex-squat', 'ex-leg-press', 'ex-lunges', 'ex-leg-extension',
    'ex-leg-curl', 'ex-rdl', 'ex-sliding-ham-curl',
    'ex-standing-calf-raise', 'ex-seated-calf-raise', 'ex-single-leg-calf-raise',
  ]);
  if (!knownIds.has(motionId)) {
    const fallbackByMuscle: Record<string, string> = {
      shoulders: exercise.pattern === 'PULL' ? 'ex-reverse-fly' : 'ex-lateral-raise',
      chest: exercise.equipment === 'BODYWEIGHT' ? 'ex-push-up' : 'ex-incline-press',
      back: exercise.equipment === 'BODYWEIGHT' ? 'ex-pull-up' : 'ex-db-row',
      biceps: 'ex-regular-curl',
      triceps: exercise.equipment === 'BODYWEIGHT' ? 'ex-diamond-pushup' : 'ex-overhead-tricep-ext',
      forearms: 'ex-wrist-curl',
      abs: 'ex-plank',
      glutes: 'ex-hip-thrust',
      quads: 'ex-squat',
      hamstrings: 'ex-rdl',
      calves: 'ex-standing-calf-raise',
    };
    motionId = fallbackByMuscle[exercise.primaryMuscle] || 'ex-squat';
  }

  // Camera default preset
  let cameraPreset: ExerciseCameraPreset = {
    azimuth: 0.68,
    elevation: 0.24,
    distance: 2.85,
    targetY: 0.92,
  };

  // Setup props & update closure per exercise
  let updatePose: (t: number, cycle01: number, elapsedSec: number) => void = () => {};
  let isIsometric = false;

  switch (motionId) {
    // ==================== 1. SHOULDERS ====================
    case 'ex-ohp-db': {
      cameraPreset = { azimuth: 0.55, elevation: 0.22, distance: 2.75, targetY: 1.08 };
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.95));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.95));
      updatePose = (t) => {
        resetPose();
        // Press dumbbells smoothly overhead from shoulder height to straight overhead (calibrated for A-pose bind)
        joints.leftShoulder.rotation.set(-0.22, 0, lerp(1.22, 2.66, t));
        joints.rightShoulder.rotation.set(-0.22, 0, lerp(-1.22, -2.66, t));
        joints.leftElbow.rotation.set(0, 0, lerp(1.42, 0.14, t));
        joints.rightElbow.rotation.set(0, 0, lerp(-1.42, -0.14, t));
        joints.leftKnee.rotation.set(0.06, 0, 0);
        joints.rightKnee.rotation.set(0.06, 0, 0);
      };
      break;
    }

    case 'ex-lateral-raise':
    case 'ex-cable-lateral-raise': {
      cameraPreset = { azimuth: 0.36, elevation: 0.2, distance: 2.85, targetY: 1.05 };
      if (motionId === 'ex-lateral-raise') {
        attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.82));
        attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.82));
        updatePose = (t) => {
          resetPose();
          joints.spine.rotation.x = 0.08;
          joints.leftShoulder.rotation.set(-0.18, 0, lerp(-0.04, 1.32, t));
          joints.rightShoulder.rotation.set(-0.18, 0, lerp(0.04, -1.32, t));
          joints.leftElbow.rotation.set(-0.22, 0, 0);
          joints.rightElbow.rotation.set(-0.22, 0, 0);
        };
      } else {
        const tower = pc.buildCableTower(0, 0.65);
        tower.position.set(-0.85, 0, 0);
        propsGroup.add(tower);
        const cable = pc.buildDynamicCable();
        propsGroup.add(cable.mesh);
        const pulleyPt = new THREE.Vector3(-0.72, 0.65, 0);
        const handPt = new THREE.Vector3();
        updatePose = (t) => {
          resetPose();
          joints.spine.rotation.x = 0.08;
          joints.leftShoulder.rotation.set(-0.14, 0, lerp(-0.04, 1.34, t));
          joints.leftElbow.rotation.set(-0.16, 0, 0);
          joints.rightShoulder.rotation.set(0, 0, -0.16);
          joints.rightElbow.rotation.set(-0.4, 0, 0);
          joints.root.updateMatrixWorld(true);
          joints.leftHandAnchor.getWorldPosition(handPt);
          cable.connect(pulleyPt, handPt);
        };
      }
      break;
    }

    case 'ex-reverse-fly': {
      cameraPreset = { azimuth: 2.35, elevation: 0.28, distance: 2.75, targetY: 0.92 };
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.78));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.78));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.87, -0.05);
        joints.spine.rotation.x = 0.62;
        joints.chest.rotation.x = 0.42;
        joints.leftHip.rotation.x = -0.22;
        joints.rightHip.rotation.x = -0.22;
        joints.leftKnee.rotation.x = 0.32;
        joints.rightKnee.rotation.x = 0.32;
        joints.leftAnkle.rotation.x = -0.1;
        joints.rightAnkle.rotation.x = -0.1;
        // Sweep arms out wide laterally from hanging straight down
        joints.leftShoulder.rotation.set(lerp(-1.05, -0.5, t), 0, lerp(0.08, 1.48, t));
        joints.rightShoulder.rotation.set(lerp(-1.05, -0.5, t), 0, lerp(-0.08, -1.48, t));
        joints.leftElbow.rotation.set(-0.26, 0, 0);
        joints.rightElbow.rotation.set(-0.26, 0, 0);
      };
      break;
    }

    case 'ex-face-pull': {
      cameraPreset = { azimuth: 1.05, elevation: 0.22, distance: 2.85, targetY: 1.08 };
      propsGroup.add(pc.buildCableTower(1.15, 1.54));
      const cableL = pc.buildDynamicCable();
      const cableR = pc.buildDynamicCable();
      propsGroup.add(cableL.mesh, cableR.mesh);
      const pulleyPt = new THREE.Vector3(0, 1.54, 0.96);
      const lp = new THREE.Vector3();
      const rp = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.z = -0.15;
        joints.spine.rotation.x = -0.08;
        joints.leftShoulder.rotation.set(lerp(-1.45, -0.45, t), 0, lerp(0.18, 1.32, t));
        joints.rightShoulder.rotation.set(lerp(-1.45, -0.45, t), 0, lerp(-0.18, -1.32, t));
        joints.leftElbow.rotation.set(lerp(-0.15, -1.45, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.15, -1.45, t), 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftHandAnchor.getWorldPosition(lp);
        joints.rightHandAnchor.getWorldPosition(rp);
        cableL.connect(pulleyPt, lp);
        cableR.connect(pulleyPt, rp);
      };
      break;
    }

    // ==================== 2. CHEST ====================
    case 'ex-bench-flat': {
      cameraPreset = { azimuth: 0.95, elevation: 0.34, distance: 2.7, targetY: 0.65 };
      propsGroup.add(pc.buildBench('FLAT'));
      const barbell = pc.buildBarbell(1.42, 0.16);
      propsGroup.add(barbell);
      updatePose = (t) => {
        resetPose();
        // Lie supine on flat bench: pelvis rotated -PI/2 so torso goes -Z, chest faces UP (+Y)
        joints.pelvis.position.set(0, 0.54, 0.16);
        joints.pelvis.rotation.x = -Math.PI / 2;
        joints.leftHip.rotation.set(0.12, 0, 0.08);
        joints.rightHip.rotation.set(0.12, 0, -0.08);
        joints.leftKnee.rotation.x = 1.45;
        joints.rightKnee.rotation.x = 1.45;
        // Press arms straight UP (which is local +Z -> shoulder.rotation.x = -PI/2)
        joints.leftShoulder.rotation.set(lerp(-0.55, -1.55, t), 0, lerp(0.85, 0.25, t));
        joints.rightShoulder.rotation.set(lerp(-0.55, -1.55, t), 0, lerp(-0.85, -0.25, t));
        joints.leftElbow.rotation.set(lerp(-1.62, -0.14, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-1.62, -0.14, t), 0, 0);
        snapBarbellToHands(barbell, joints, 0.02, 0);
      };
      break;
    }

    case 'ex-incline-press': {
      cameraPreset = { azimuth: 0.88, elevation: 0.26, distance: 2.75, targetY: 0.82 };
      propsGroup.add(pc.buildBench('INCLINE'));
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.92));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.92));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.16);
        joints.pelvis.rotation.x = -0.98; // ~56° back recline matching 32° incline bench
        joints.leftHip.rotation.set(-0.55, 0, 0.08);
        joints.rightHip.rotation.set(-0.55, 0, -0.08);
        joints.leftKnee.rotation.x = 1.45;
        joints.rightKnee.rotation.x = 1.45;
        // Press dumbbells straight vertically upward
        joints.leftShoulder.rotation.set(lerp(-0.85, -2.15, t), 0, lerp(0.9, 0.28, t));
        joints.rightShoulder.rotation.set(lerp(-0.85, -2.15, t), 0, lerp(-0.9, -0.28, t));
        joints.leftElbow.rotation.set(lerp(-1.55, -0.15, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-1.55, -0.15, t), 0, 0);
      };
      break;
    }

    case 'ex-chest-dips': {
      cameraPreset = { azimuth: 0.92, elevation: 0.22, distance: 2.85, targetY: 1.15 };
      propsGroup.add(pc.buildDipBars());
      updatePose = (t) => {
        resetPose();
        // Suspended on dip bars leaning slightly forward for Lower Chest!
        joints.pelvis.position.set(0, lerp(0.98, 1.28, t), 0.04);
        joints.spine.rotation.x = 0.36;
        joints.leftHip.rotation.x = -0.22;
        joints.rightHip.rotation.x = -0.22;
        joints.leftKnee.rotation.x = 1.25;
        joints.rightKnee.rotation.x = 1.25;
        joints.leftShoulder.rotation.set(lerp(0.88, -0.18, t), 0, lerp(0.32, 0.16, t));
        joints.rightShoulder.rotation.set(lerp(0.88, -0.18, t), 0, lerp(-0.32, -0.16, t));
        joints.leftElbow.rotation.set(lerp(-1.55, -0.12, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-1.55, -0.12, t), 0, 0);
      };
      break;
    }

    case 'ex-push-up':
    case 'ex-diamond-pushup': {
      cameraPreset = { azimuth: 1.08, elevation: 0.28, distance: 2.55, targetY: 0.38 };
      propsGroup.add(pc.buildFloorMat());
      const isDiamond = motionId === 'ex-diamond-pushup';
      updatePose = (t) => {
        resetPose();
        // Prone straight plank hinging around toes at Z = -0.75
        const bodyTilt = lerp(1.44, 1.18, t);
        joints.pelvis.position.set(0, lerp(0.24, 0.44, t), -0.05);
        joints.pelvis.rotation.x = bodyTilt;
        joints.head.rotation.x = -0.45;
        joints.leftAnkle.rotation.x = -0.8;
        joints.rightAnkle.rotation.x = -0.8;
        const spread = isDiamond ? 0.08 : 0.46;
        joints.leftShoulder.rotation.set(lerp(-0.42, -1.42, t), 0, lerp(spread, isDiamond ? 0.04 : 0.22, t));
        joints.rightShoulder.rotation.set(lerp(-0.42, -1.42, t), 0, lerp(-spread, isDiamond ? -0.04 : -0.22, t));
        joints.leftElbow.rotation.set(lerp(-1.62, -0.12, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-1.62, -0.12, t), 0, 0);
      };
      break;
    }

    case 'ex-cable-fly': {
      cameraPreset = { azimuth: 0.45, elevation: 0.22, distance: 2.95, targetY: 1.02 };
      const tL = pc.buildCableTower(-0.4, 1.34);
      tL.position.x = 1.08;
      const tR = pc.buildCableTower(-0.4, 1.34);
      tR.position.x = -1.08;
      propsGroup.add(tL, tR);
      const cL = pc.buildDynamicCable();
      const cR = pc.buildDynamicCable();
      propsGroup.add(cL.mesh, cR.mesh);
      const pL = new THREE.Vector3(0.95, 1.34, -0.32);
      const pR = new THREE.Vector3(-0.95, 1.34, -0.32);
      const lp = new THREE.Vector3();
      const rp = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        joints.spine.rotation.x = 0.16;
        joints.leftHip.rotation.x = -0.22;
        joints.leftKnee.rotation.x = 0.25;
        joints.rightHip.rotation.x = 0.25;
        // Hugging arc from wide open to meeting in front of chest
        joints.leftShoulder.rotation.set(lerp(-0.25, -1.48, t), lerp(0, -0.45, t), lerp(1.42, 0.12, t));
        joints.rightShoulder.rotation.set(lerp(-0.25, -1.48, t), lerp(0, 0.45, t), lerp(-1.42, -0.12, t));
        joints.leftElbow.rotation.set(-0.38, 0, 0);
        joints.rightElbow.rotation.set(-0.38, 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftHandAnchor.getWorldPosition(lp);
        joints.rightHandAnchor.getWorldPosition(rp);
        cL.connect(pL, lp);
        cR.connect(pR, rp);
      };
      break;
    }

    // ==================== 3. BACK ====================
    case 'ex-pull-up': {
      cameraPreset = { azimuth: 2.62, elevation: 0.16, distance: 3.15, targetY: 1.35 };
      propsGroup.add(pc.buildPullUpRig());
      updatePose = (t) => {
        resetPose();
        // Hanging from bar at Y = 2.24, pulling body smoothly up so chin clears bar!
        joints.pelvis.position.set(0, lerp(1.06, 1.48, t), 0);
        joints.chest.rotation.x = lerp(0, -0.18, t);
        joints.leftKnee.rotation.x = 0.55;
        joints.rightKnee.rotation.x = 0.55;
        joints.leftShoulder.rotation.set(-0.18, 0, lerp(2.62, 1.04, t));
        joints.rightShoulder.rotation.set(-0.18, 0, lerp(-2.62, -1.04, t));
        joints.leftElbow.rotation.set(lerp(-0.12, -1.78, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.12, -1.78, t), 0, 0);
      };
      break;
    }

    case 'ex-lat-pulldown': {
      cameraPreset = { azimuth: 2.52, elevation: 0.22, distance: 2.95, targetY: 1.05 };
      propsGroup.add(pc.buildBench('FLAT'));
      propsGroup.add(pc.buildCableTower(0.58, 2.08));
      const bar = pc.buildBarbell(1.05, 0.03);
      propsGroup.add(bar);
      const cable = pc.buildDynamicCable();
      propsGroup.add(cable.mesh);
      const pulleyPt = new THREE.Vector3(0, 2.08, 0.36);
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.18);
        joints.spine.rotation.x = -0.14;
        joints.leftHip.rotation.x = -1.52;
        joints.rightHip.rotation.x = -1.52;
        joints.leftKnee.rotation.x = 1.52;
        joints.rightKnee.rotation.x = 1.52;
        joints.leftShoulder.rotation.set(-0.22, 0, lerp(2.55, 0.92, t));
        joints.rightShoulder.rotation.set(-0.22, 0, lerp(-2.55, -0.92, t));
        joints.leftElbow.rotation.set(lerp(-0.15, -1.68, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.15, -1.68, t), 0, 0);
        snapBarbellToHands(bar, joints, 0, 0);
        cable.connect(pulleyPt, bar.position);
      };
      break;
    }

    case 'ex-db-row': {
      cameraPreset = { azimuth: 2.18, elevation: 0.24, distance: 2.75, targetY: 0.88 };
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.95));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.95));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.86, -0.06);
        joints.spine.rotation.x = 0.56;
        joints.chest.rotation.x = 0.38;
        joints.leftHip.rotation.x = -0.28;
        joints.rightHip.rotation.x = -0.28;
        joints.leftKnee.rotation.x = 0.38;
        joints.rightKnee.rotation.x = 0.38;
        joints.leftAnkle.rotation.x = -0.1;
        joints.rightAnkle.rotation.x = -0.1;
        // Row dumbbells toward hips/waist (horizontal pull!)
        joints.leftShoulder.rotation.set(lerp(-0.92, 0.38, t), 0, 0.16);
        joints.rightShoulder.rotation.set(lerp(-0.92, 0.38, t), 0, -0.16);
        joints.leftElbow.rotation.set(lerp(-0.12, -1.62, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.12, -1.62, t), 0, 0);
      };
      break;
    }

    case 'ex-seated-cable-row': {
      cameraPreset = { azimuth: 2.08, elevation: 0.26, distance: 2.9, targetY: 0.8 };
      propsGroup.add(pc.buildBench('FLAT'));
      propsGroup.add(pc.buildCableTower(1.22, 0.78));
      const cable = pc.buildDynamicCable();
      propsGroup.add(cable.mesh);
      const pulleyPt = new THREE.Vector3(0, 0.78, 1.02);
      const midHand = new THREE.Vector3();
      const lp = new THREE.Vector3();
      const rp = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, -0.15);
        joints.spine.rotation.x = lerp(0.18, -0.08, t);
        joints.leftHip.rotation.x = -1.35;
        joints.rightHip.rotation.x = -1.35;
        joints.leftKnee.rotation.x = 0.45;
        joints.rightKnee.rotation.x = 0.45;
        joints.leftShoulder.rotation.set(lerp(-1.42, 0.38, t), 0, 0.14);
        joints.rightShoulder.rotation.set(lerp(-1.42, 0.38, t), 0, -0.14);
        joints.leftElbow.rotation.set(lerp(-0.12, -1.52, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.12, -1.52, t), 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftHandAnchor.getWorldPosition(lp);
        joints.rightHandAnchor.getWorldPosition(rp);
        midHand.addVectors(lp, rp).multiplyScalar(0.5);
        cable.connect(pulleyPt, midHand);
      };
      break;
    }

    case 'ex-back-extension': {
      cameraPreset = { azimuth: 1.25, elevation: 0.24, distance: 2.65, targetY: 0.78 };
      const pad = pc.makeBox(0.42, 0.14, 0.22, pc.padMat);
      pad.position.set(0, 0.78, 0.14);
      const post = pc.makeBox(0.08, 0.78, 0.08, pc.frameMat);
      post.position.set(0, 0.39, 0.12);
      propsGroup.add(pad, post);
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.88, 0);
        joints.pelvis.rotation.x = 0.35;
        joints.spine.rotation.x = lerp(1.18, 0.02, t);
        joints.leftShoulder.rotation.set(-0.75, 0, 0.32);
        joints.rightShoulder.rotation.set(-0.75, 0, -0.32);
        joints.leftElbow.rotation.set(-1.75, 0, 0);
        joints.rightElbow.rotation.set(-1.75, 0, 0);
      };
      break;
    }

    // ==================== 4. BICEPS ====================
    case 'ex-regular-curl':
    case 'ex-hammer-curl': {
      cameraPreset = { azimuth: 0.78, elevation: 0.2, distance: 2.6, targetY: 1.02 };
      const dbL = pc.buildDumbbell(0.88);
      const dbR = pc.buildDumbbell(0.88);
      if (motionId === 'ex-hammer-curl') {
        // Hammer grip: dumbbell vertical (palms facing inward)
        dbL.rotation.y = Math.PI / 2;
        dbR.rotation.y = Math.PI / 2;
      }
      attachToHand(joints.leftHandAnchor, dbL);
      attachToHand(joints.rightHandAnchor, dbR);
      updatePose = (t) => {
        resetPose();
        joints.leftShoulder.rotation.set(lerp(-0.04, -0.18, t), 0, 0.12);
        joints.rightShoulder.rotation.set(lerp(-0.04, -0.18, t), 0, -0.12);
        joints.leftElbow.rotation.set(lerp(-0.12, -2.18, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.12, -2.18, t), 0, 0);
      };
      break;
    }

    case 'ex-incline-curl': {
      cameraPreset = { azimuth: 1.05, elevation: 0.22, distance: 2.65, targetY: 0.85 };
      propsGroup.add(pc.buildBench('INCLINE'));
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.84));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.84));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.14);
        joints.pelvis.rotation.x = -0.68;
        joints.leftHip.rotation.x = -0.85;
        joints.rightHip.rotation.x = -0.85;
        joints.leftKnee.rotation.x = 1.48;
        joints.rightKnee.rotation.x = 1.48;
        // Arms hang straight down behind torso -> huge Long Head Bicep stretch!
        joints.leftShoulder.rotation.set(0.68, 0, 0.16);
        joints.rightShoulder.rotation.set(0.68, 0, -0.16);
        joints.leftElbow.rotation.set(lerp(-0.1, -2.12, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.1, -2.12, t), 0, 0);
      };
      break;
    }

    case 'ex-preacher-curl': {
      cameraPreset = { azimuth: 0.86, elevation: 0.22, distance: 2.5, targetY: 0.88 };
      propsGroup.add(pc.buildBench('UPRIGHT'));
      const pad = pc.makeBox(0.46, 0.24, 0.1, pc.padMat);
      pad.position.set(0, 0.94, 0.36);
      pad.rotation.x = -0.58;
      propsGroup.add(pad);
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.84));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.84));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.02);
        joints.spine.rotation.x = 0.2;
        joints.leftHip.rotation.x = -1.52;
        joints.rightHip.rotation.x = -1.52;
        joints.leftKnee.rotation.x = 1.52;
        joints.rightKnee.rotation.x = 1.52;
        joints.leftShoulder.rotation.set(-0.78, 0, 0.08);
        joints.rightShoulder.rotation.set(-0.78, 0, -0.08);
        joints.leftElbow.rotation.set(lerp(-0.16, -2.05, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.16, -2.05, t), 0, 0);
      };
      break;
    }

    // ==================== 5. TRICEPS ====================
    case 'ex-tricep-pushdown': {
      cameraPreset = { azimuth: 1.18, elevation: 0.2, distance: 2.75, targetY: 1.05 };
      propsGroup.add(pc.buildCableTower(0.88, 1.98));
      const cable = pc.buildDynamicCable();
      propsGroup.add(cable.mesh);
      const pulleyPt = new THREE.Vector3(0, 1.98, 0.68);
      const midHand = new THREE.Vector3();
      const lp = new THREE.Vector3();
      const rp = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        joints.spine.rotation.x = 0.12;
        // Elbows pinned tightly to ribs, extending down to full lockout!
        joints.leftShoulder.rotation.set(-0.12, 0, 0.08);
        joints.rightShoulder.rotation.set(-0.12, 0, -0.08);
        joints.leftElbow.rotation.set(lerp(-2.02, -0.1, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-2.02, -0.1, t), 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftHandAnchor.getWorldPosition(lp);
        joints.rightHandAnchor.getWorldPosition(rp);
        midHand.addVectors(lp, rp).multiplyScalar(0.5);
        cable.connect(pulleyPt, midHand);
      };
      break;
    }

    case 'ex-overhead-tricep-ext': {
      cameraPreset = { azimuth: 1.25, elevation: 0.22, distance: 2.7, targetY: 1.25 };
      const db = pc.buildDumbbell(1.05);
      db.position.set(-0.12, 0, 0);
      attachToHand(joints.leftHandAnchor, db);
      updatePose = (t) => {
        resetPose();
        // Arms straight UP overhead -> stretching Long Head completely behind head!
        joints.leftShoulder.rotation.set(-2.98, 0, 0.14);
        joints.rightShoulder.rotation.set(-2.98, 0, -0.14);
        joints.leftElbow.rotation.set(lerp(-2.15, -0.12, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-2.15, -0.12, t), 0, 0);
      };
      break;
    }

    case 'ex-skull-crusher': {
      cameraPreset = { azimuth: 1.15, elevation: 0.3, distance: 2.65, targetY: 0.68 };
      propsGroup.add(pc.buildBench('FLAT'));
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.84));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.84));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.16);
        joints.pelvis.rotation.x = -Math.PI / 2;
        joints.leftHip.rotation.x = 0.12;
        joints.rightHip.rotation.x = 0.12;
        joints.leftKnee.rotation.x = 1.45;
        joints.rightKnee.rotation.x = 1.45;
        // Upper arms angled slightly back toward head for Long Head stretch
        joints.leftShoulder.rotation.set(-1.78, 0, 0.08);
        joints.rightShoulder.rotation.set(-1.78, 0, -0.08);
        joints.leftElbow.rotation.set(lerp(-1.95, -0.12, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-1.95, -0.12, t), 0, 0);
      };
      break;
    }

    // ==================== 6. FOREARMS ====================
    case 'ex-wrist-curl': {
      cameraPreset = { azimuth: 0.72, elevation: 0.28, distance: 2.25, targetY: 0.72 };
      propsGroup.add(pc.buildBench('FLAT'));
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.75));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.75));
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.04);
        joints.spine.rotation.x = 0.35;
        joints.leftHip.rotation.x = -1.5;
        joints.rightHip.rotation.x = -1.5;
        joints.leftKnee.rotation.x = 1.5;
        joints.rightKnee.rotation.x = 1.5;
        // Forearms resting forward on thighs, wrists curling strongly!
        joints.leftShoulder.rotation.set(-0.55, 0, 0.06);
        joints.rightShoulder.rotation.set(-0.55, 0, -0.06);
        joints.leftElbow.rotation.set(-1.18, 0, 0);
        joints.rightElbow.rotation.set(-1.18, 0, 0);
        joints.leftWrist.rotation.set(lerp(0.62, -0.82, t), 0, 0);
        joints.rightWrist.rotation.set(lerp(0.62, -0.82, t), 0, 0);
      };
      break;
    }

    case 'ex-reverse-curl': {
      cameraPreset = { azimuth: 0.78, elevation: 0.2, distance: 2.65, targetY: 1.02 };
      const barbell = pc.buildBarbell(1.22, 0.11);
      propsGroup.add(barbell);
      updatePose = (t) => {
        resetPose();
        joints.leftShoulder.rotation.set(-0.08, 0, 0.12);
        joints.rightShoulder.rotation.set(-0.08, 0, -0.12);
        joints.leftElbow.rotation.set(lerp(-0.15, -2.02, t), 0, 0);
        joints.rightElbow.rotation.set(lerp(-0.15, -2.02, t), 0, 0);
        snapBarbellToHands(barbell, joints, 0, 0);
      };
      break;
    }

    case 'ex-farmers-walk': {
      cameraPreset = { azimuth: 0.85, elevation: 0.2, distance: 2.85, targetY: 0.94 };
      const dbL = pc.buildDumbbell(1.18);
      const dbR = pc.buildDumbbell(1.18);
      dbL.rotation.y = Math.PI / 2;
      dbR.rotation.y = Math.PI / 2;
      attachToHand(joints.leftHandAnchor, dbL);
      attachToHand(joints.rightHandAnchor, dbR);
      updatePose = (_t, cycle01) => {
        resetPose();
        const stride = Math.sin(cycle01 * Math.PI * 2);
        joints.pelvis.position.y = 0.93 + Math.abs(stride) * 0.035;
        joints.leftHip.rotation.x = stride * 0.42;
        joints.rightHip.rotation.x = -stride * 0.42;
        joints.leftKnee.rotation.x = Math.max(0.05, -stride * 0.45);
        joints.rightKnee.rotation.x = Math.max(0.05, stride * 0.45);
        joints.leftShoulder.rotation.set(-stride * 0.08, 0, 0.16);
        joints.rightShoulder.rotation.set(stride * 0.08, 0, -0.16);
      };
      break;
    }

    // ==================== 7. ABS & CORE ====================
    case 'ex-cable-crunch': {
      cameraPreset = { azimuth: 1.05, elevation: 0.24, distance: 2.55, targetY: 0.72 };
      propsGroup.add(pc.buildFloorMat());
      propsGroup.add(pc.buildCableTower(-0.78, 1.92));
      const cable = pc.buildDynamicCable();
      propsGroup.add(cable.mesh);
      const pulleyPt = new THREE.Vector3(0, 1.92, -0.58);
      const midHand = new THREE.Vector3();
      const lp = new THREE.Vector3();
      const rp = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        // Kneeling crunch curling ribcage toward pelvis!
        joints.pelvis.position.set(0, 0.48, 0.05);
        joints.leftHip.rotation.x = 0.08;
        joints.rightHip.rotation.x = 0.08;
        joints.leftKnee.rotation.x = 1.58;
        joints.rightKnee.rotation.x = 1.58;
        joints.spine.rotation.x = lerp(0.15, 0.78, t);
        joints.chest.rotation.x = lerp(0.08, 0.65, t);
        joints.leftShoulder.rotation.set(-1.75, 0, 0.28);
        joints.rightShoulder.rotation.set(-1.75, 0, -0.28);
        joints.leftElbow.rotation.set(-1.85, 0, 0);
        joints.rightElbow.rotation.set(-1.85, 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftHandAnchor.getWorldPosition(lp);
        joints.rightHandAnchor.getWorldPosition(rp);
        midHand.addVectors(lp, rp).multiplyScalar(0.5);
        cable.connect(pulleyPt, midHand);
      };
      break;
    }

    case 'ex-hanging-leg-raise': {
      cameraPreset = { azimuth: 1.05, elevation: 0.18, distance: 3.1, targetY: 1.22 };
      propsGroup.add(pc.buildPullUpRig());
      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 1.08, 0);
        joints.pelvis.rotation.x = lerp(0, -0.32, t); // pelvic curl at top!
        joints.spine.rotation.x = lerp(0, 0.28, t);
        joints.leftShoulder.rotation.set(-0.08, 0, 2.72);
        joints.rightShoulder.rotation.set(-0.08, 0, -2.72);
        joints.leftHip.rotation.x = lerp(-0.05, -1.78, t);
        joints.rightHip.rotation.x = lerp(-0.05, -1.78, t);
        joints.leftKnee.rotation.x = lerp(0.08, 0.22, t);
        joints.rightKnee.rotation.x = lerp(0.08, 0.22, t);
      };
      break;
    }

    case 'ex-plank': {
      cameraPreset = { azimuth: 1.05, elevation: 0.28, distance: 2.55, targetY: 0.35 };
      propsGroup.add(pc.buildFloorMat());
      isIsometric = true;
      updatePose = (_t, _c, elapsedSec) => {
        resetPose();
        const breath = Math.sin(elapsedSec * 2.2) * 0.012;
        joints.pelvis.position.set(0, 0.36 + breath, -0.05);
        joints.pelvis.rotation.x = 1.44;
        joints.head.rotation.x = -0.32;
        joints.leftAnkle.rotation.x = -0.8;
        joints.rightAnkle.rotation.x = -0.8;
        // Forearms planted solidly on floor
        joints.leftShoulder.rotation.set(-1.42, 0, 0.08);
        joints.rightShoulder.rotation.set(-1.42, 0, -0.08);
        joints.leftElbow.rotation.set(-1.48, 0, 0);
        joints.rightElbow.rotation.set(-1.48, 0, 0);
      };
      break;
    }

    case 'ex-russian-twist': {
      cameraPreset = { azimuth: 0.55, elevation: 0.36, distance: 2.45, targetY: 0.45 };
      propsGroup.add(pc.buildFloorMat());
      const db = pc.buildDumbbell(0.75);
      attachToHand(joints.leftHandAnchor, db);
      updatePose = (_t, cycle01) => {
        resetPose();
        const twist = Math.sin(cycle01 * Math.PI * 2) * 0.72;
        joints.pelvis.position.set(0, 0.14, 0);
        joints.pelvis.rotation.x = -0.78;
        joints.spine.rotation.y = twist;
        joints.chest.rotation.y = twist * 0.55;
        joints.leftHip.rotation.x = -0.92;
        joints.rightHip.rotation.x = -0.92;
        joints.leftKnee.rotation.x = 1.12;
        joints.rightKnee.rotation.x = 1.12;
        joints.leftShoulder.rotation.set(-1.05, -0.35, 0.12);
        joints.rightShoulder.rotation.set(-1.05, 0.35, -0.12);
        joints.leftElbow.rotation.set(-1.15, 0, 0);
        joints.rightElbow.rotation.set(-1.15, 0, 0);
      };
      break;
    }

    // ==================== 8. GLUTES (👑 BIGGEST MUSCLE) ====================
    case 'ex-hip-thrust': {
      cameraPreset = { azimuth: 1.12, elevation: 0.24, distance: 2.65, targetY: 0.48 };
      propsGroup.add(pc.buildBench('CROSS_LOW'));
      const barbell = pc.buildBarbell(1.36, 0.16);
      propsGroup.add(barbell);
      updatePose = (t) => {
        resetPose();
        // Upper back resting on bench behind, hips driving powerfully up into full bridge!
        joints.pelvis.position.set(0, lerp(0.18, 0.49, t), lerp(0.06, 0.14, t));
        joints.pelvis.rotation.x = lerp(-0.88, -1.54, t);
        joints.leftHip.rotation.x = lerp(-0.62, 0.04, t);
        joints.rightHip.rotation.x = lerp(-0.62, 0.04, t);
        joints.leftKnee.rotation.x = lerp(1.58, 1.54, t);
        joints.rightKnee.rotation.x = lerp(1.58, 1.54, t);
        joints.leftShoulder.rotation.set(-0.35, 0, 0.22);
        joints.rightShoulder.rotation.set(-0.35, 0, -0.22);
        joints.leftElbow.rotation.set(-0.9, 0, 0);
        joints.rightElbow.rotation.set(-0.9, 0, 0);
        // Barbell rests directly across hip crease
        barbell.position.set(0, joints.pelvis.position.y + 0.12, joints.pelvis.position.z + 0.04);
      };
      break;
    }

    case 'ex-deadlift': {
      cameraPreset = { azimuth: 1.08, elevation: 0.2, distance: 2.85, targetY: 0.84 };
      const barbell = pc.buildBarbell(1.54, 0.19);
      propsGroup.add(barbell);
      updatePose = (t) => {
        resetPose();
        // Bottom (t=0): barbell near floor (y~0.2), hips hinged, neutral spine; Top (t=1): tall proud lockout!
        joints.pelvis.position.set(0, lerp(0.68, 0.93, t), lerp(-0.14, 0, t));
        joints.spine.rotation.x = lerp(0.74, 0.02, t);
        joints.chest.rotation.x = lerp(0.28, 0, t);
        joints.leftHip.rotation.x = lerp(-1.12, -0.02, t);
        joints.rightHip.rotation.x = lerp(-1.12, -0.02, t);
        joints.leftKnee.rotation.x = lerp(0.95, 0.04, t);
        joints.rightKnee.rotation.x = lerp(0.95, 0.04, t);
        joints.leftAnkle.rotation.x = lerp(-0.22, 0, t);
        joints.rightAnkle.rotation.x = lerp(-0.22, 0, t);
        // Straight arms hanging vertically holding bar
        joints.leftShoulder.rotation.set(lerp(-0.96, -0.06, t), 0, 0.08);
        joints.rightShoulder.rotation.set(lerp(-0.96, -0.06, t), 0, -0.08);
        snapBarbellToHands(barbell, joints, 0, 0);
      };
      break;
    }

    // ==================== 9. QUADS ====================
    case 'ex-squat': {
      cameraPreset = { azimuth: 0.96, elevation: 0.18, distance: 3.05, targetY: 0.84 };
      const barbell = pc.buildBarbell(1.56, 0.18);
      propsGroup.add(barbell);
      const shoulderPt = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        // Deep below-parallel squat! t=0 standing -> t=1 deep below-parallel bottom
        const depth = t;
        joints.pelvis.position.set(0, lerp(0.916, 0.47, depth), lerp(-0.026, -0.15, depth));
        joints.spine.rotation.x = lerp(0.04, 0.48, depth);
        joints.leftHip.rotation.set(lerp(-0.04, -1.85, depth), 0, 0.08);
        joints.rightHip.rotation.set(lerp(-0.04, -1.85, depth), 0, -0.08);
        joints.leftKnee.rotation.x = lerp(0.06, 2.08, depth);
        joints.rightKnee.rotation.x = lerp(0.06, 2.08, depth);
        joints.leftAnkle.rotation.x = lerp(0, -0.34, depth);
        joints.rightAnkle.rotation.x = lerp(0, -0.34, depth);
        // Clean Back Squat barbell grip: elbows tucked back-out, forearms folded UP behind shoulders gripping bar!
        joints.leftShoulder.rotation.set(0.24, 0, 0.92);
        joints.rightShoulder.rotation.set(0.24, 0, -0.92);
        joints.leftElbow.rotation.set(-0.22, 0, 1.92);
        joints.rightElbow.rotation.set(-0.22, 0, -1.92);
        joints.root.updateMatrixWorld(true);
        joints.chest.getWorldPosition(shoulderPt);
        barbell.position.set(0, shoulderPt.y + 0.21, shoulderPt.z - 0.1);
      };
      break;
    }

    case 'ex-leg-press': {
      cameraPreset = { azimuth: 1.18, elevation: 0.24, distance: 2.95, targetY: 0.72 };
      // Reclined 45° back pad + moving weighted sled footplate
      const backPad = pc.makeBox(0.42, 0.09, 0.78, pc.padMat);
      backPad.position.set(0, 0.46, -0.32);
      backPad.rotation.x = 0.65;
      const railL = pc.makeBox(0.05, 0.05, 1.25, pc.frameMat);
      railL.position.set(0.28, 0.85, 0.45);
      railL.rotation.x = -0.68;
      const railR = railL.clone();
      railR.position.x = -0.28;
      propsGroup.add(backPad, railL, railR);

      const sled = new THREE.Group();
      const plate = pc.makeBox(0.56, 0.42, 0.06, pc.ironMat);
      const stripe = pc.makeBox(0.58, 0.04, 0.07, pc.plateRingMat);
      sled.add(plate, stripe);
      sled.rotation.x = -0.68;
      propsGroup.add(sled);

      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.34, -0.05);
        joints.pelvis.rotation.x = -0.95;
        joints.leftShoulder.rotation.set(-0.2, 0, 0.2);
        joints.rightShoulder.rotation.set(-0.2, 0, -0.2);
        // Press legs smoothly along 45° diagonal
        joints.leftHip.rotation.x = lerp(-1.55, -0.78, t);
        joints.rightHip.rotation.x = lerp(-1.55, -0.78, t);
        joints.leftKnee.rotation.x = lerp(1.82, 0.18, t);
        joints.rightKnee.rotation.x = lerp(1.82, 0.18, t);
        sled.position.set(0, lerp(0.68, 1.06, t), lerp(0.42, 0.82, t));
      };
      break;
    }

    case 'ex-lunges': {
      cameraPreset = { azimuth: 1.15, elevation: 0.2, distance: 2.85, targetY: 0.82 };
      attachToHand(joints.leftHandAnchor, pc.buildDumbbell(0.88));
      attachToHand(joints.rightHandAnchor, pc.buildDumbbell(0.88));
      updatePose = (t) => {
        resetPose();
        const depth = t;
        joints.pelvis.position.set(0, lerp(0.9, 0.56, depth), 0);
        joints.spine.rotation.x = lerp(0.06, 0.16, depth);
        // Front leg (left) + Rear leg (right) dropping cleanly toward floor
        joints.leftHip.rotation.x = lerp(-0.35, -1.42, depth);
        joints.leftKnee.rotation.x = lerp(0.38, 1.52, depth);
        joints.leftAnkle.rotation.x = lerp(-0.05, -0.12, depth);
        joints.rightHip.rotation.x = lerp(0.32, 0.22, depth);
        joints.rightKnee.rotation.x = lerp(0.18, 1.48, depth);
        joints.rightAnkle.rotation.x = -0.4;
      };
      break;
    }

    case 'ex-leg-extension': {
      cameraPreset = { azimuth: 1.12, elevation: 0.22, distance: 2.65, targetY: 0.78 };
      propsGroup.add(pc.buildBench('UPRIGHT'));
      const rollerPivot = new THREE.Group();
      rollerPivot.position.set(0, 0.5, 0.44);
      const leverArm = pc.makeBox(0.04, 0.38, 0.04, pc.frameMat);
      leverArm.position.set(0.24, -0.18, 0);
      const roller = pc.makeCyl(0.048, 0.048, 0.46, pc.plateRingMat, 14);
      roller.rotation.z = Math.PI / 2;
      roller.position.set(0, -0.36, 0.04);
      rollerPivot.add(leverArm, roller);
      propsGroup.add(rollerPivot);

      updatePose = (t) => {
        resetPose();
        joints.pelvis.position.set(0, 0.54, 0.04);
        joints.leftHip.rotation.x = -1.54;
        joints.rightHip.rotation.x = -1.54;
        // Extend shins from 90° vertical up to horizontal straight lockout!
        const kneeAng = lerp(1.56, 0.06, t);
        joints.leftKnee.rotation.x = kneeAng;
        joints.rightKnee.rotation.x = kneeAng;
        rollerPivot.rotation.x = -(1.56 - kneeAng);
      };
      break;
    }

    // ==================== 10. HAMSTRINGS ====================
    case 'ex-leg-curl': {
      cameraPreset = { azimuth: 1.22, elevation: 0.26, distance: 2.65, targetY: 0.56 };
      propsGroup.add(pc.buildBench('FLAT'));
      const roller = pc.makeCyl(0.046, 0.046, 0.44, pc.plateRingMat, 14);
      roller.rotation.z = Math.PI / 2;
      propsGroup.add(roller);
      const anklePt = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        // Lying prone on bench facing +Z, legs extending -Z, heels curling UP toward glutes!
        joints.pelvis.position.set(0, 0.54, -0.02);
        joints.pelvis.rotation.x = Math.PI / 2;
        joints.head.rotation.x = -0.35;
        joints.leftShoulder.rotation.set(-1.05, 0, 0.22);
        joints.rightShoulder.rotation.set(-1.05, 0, -0.22);
        joints.leftElbow.rotation.set(-1.2, 0, 0);
        joints.rightElbow.rotation.set(-1.2, 0, 0);
        joints.leftKnee.rotation.x = lerp(0.14, 1.98, t);
        joints.rightKnee.rotation.x = lerp(0.14, 1.98, t);
        joints.root.updateMatrixWorld(true);
        joints.leftAnkle.getWorldPosition(anklePt);
        roller.position.set(0, anklePt.y + 0.04, anklePt.z - 0.03);
      };
      break;
    }

    case 'ex-rdl': {
      cameraPreset = { azimuth: 1.15, elevation: 0.2, distance: 2.8, targetY: 0.88 };
      const barbell = pc.buildBarbell(1.48, 0.17);
      propsGroup.add(barbell);
      updatePose = (t) => {
        resetPose();
        // Hip Hinge (soft fixed knee ~15°, hips push straight back, neutral spine!)
        // t=0: deep stretched hinge bottom -> t=1: glutes/hamstrings snap upright!
        const hinge = 1 - t;
        joints.pelvis.position.set(0, lerp(0.93, 0.84, hinge), lerp(0, -0.18, hinge));
        joints.spine.rotation.x = lerp(0.02, 1.08, hinge);
        joints.chest.rotation.x = lerp(0, 0.22, hinge);
        joints.leftHip.rotation.x = lerp(-0.04, -0.22, hinge);
        joints.rightHip.rotation.x = lerp(-0.04, -0.22, hinge);
        joints.leftKnee.rotation.x = lerp(0.08, 0.24, hinge);
        joints.rightKnee.rotation.x = lerp(0.08, 0.24, hinge);
        // Keep barbell gliding right along shins/thighs
        joints.leftShoulder.rotation.set(lerp(-0.05, -1.24, hinge), 0, 0.08);
        joints.rightShoulder.rotation.set(lerp(-0.05, -1.24, hinge), 0, -0.08);
        snapBarbellToHands(barbell, joints, 0, 0);
      };
      break;
    }

    case 'ex-sliding-ham-curl': {
      cameraPreset = { azimuth: 1.12, elevation: 0.3, distance: 2.55, targetY: 0.35 };
      propsGroup.add(pc.buildFloorMat());
      updatePose = (t) => {
        resetPose();
        // Supine glute bridge sliding heels in from straight legs to tight knee flexion!
        joints.pelvis.position.set(0, lerp(0.22, 0.38, t), 0.05);
        joints.pelvis.rotation.x = lerp(-1.38, -1.52, t);
        joints.leftHip.rotation.x = lerp(-0.18, -0.12, t);
        joints.rightHip.rotation.x = lerp(-0.18, -0.12, t);
        joints.leftKnee.rotation.x = lerp(0.22, 1.62, t);
        joints.rightKnee.rotation.x = lerp(0.22, 1.62, t);
        joints.leftShoulder.rotation.set(0.18, 0, 0.35);
        joints.rightShoulder.rotation.set(0.18, 0, -0.35);
      };
      break;
    }

    // ==================== 11. CALVES ====================
    case 'ex-standing-calf-raise':
    case 'ex-single-leg-calf-raise': {
      cameraPreset = { azimuth: 2.22, elevation: 0.16, distance: 2.65, targetY: 0.72 };
      propsGroup.add(pc.buildCalfBlock());
      const isSingle = motionId === 'ex-single-leg-calf-raise';
      updatePose = (t) => {
        resetPose();
        // Standing STRAIGHT knees on elevated block -> deep heel drop -> high peak plantar flexion!
        joints.pelvis.position.set(0, lerp(0.95, 1.09, t), 0);
        joints.leftAnkle.rotation.x = lerp(-0.28, 0.56, t);
        joints.rightAnkle.rotation.x = isSingle ? 0.2 : lerp(-0.28, 0.56, t);
        if (isSingle) {
          joints.rightKnee.rotation.x = 1.12;
        }
      };
      break;
    }

    case 'ex-seated-calf-raise': {
      cameraPreset = { azimuth: 1.28, elevation: 0.2, distance: 2.45, targetY: 0.65 };
      propsGroup.add(pc.buildBench('FLAT'));
      const blk = pc.buildCalfBlock();
      blk.position.set(0, 0, 0.42);
      propsGroup.add(blk);
      const kneeDbL = pc.buildDumbbell(0.9);
      const kneeDbR = pc.buildDumbbell(0.9);
      propsGroup.add(kneeDbL, kneeDbR);
      const lKneePt = new THREE.Vector3();
      const rKneePt = new THREE.Vector3();
      updatePose = (t) => {
        resetPose();
        // Seated BENT knees 90° with dumbbells resting on top of knees -> Soleus focus!
        joints.pelvis.position.set(0, 0.54, 0.04);
        joints.leftHip.rotation.x = lerp(-1.54, -1.72, t);
        joints.rightHip.rotation.x = lerp(-1.54, -1.72, t);
        joints.leftKnee.rotation.x = lerp(1.56, 1.72, t);
        joints.rightKnee.rotation.x = lerp(1.56, 1.72, t);
        joints.leftAnkle.rotation.x = lerp(-0.26, 0.56, t);
        joints.rightAnkle.rotation.x = lerp(-0.26, 0.56, t);
        joints.leftShoulder.rotation.set(-0.65, 0, 0.08);
        joints.rightShoulder.rotation.set(-0.65, 0, -0.08);
        joints.leftElbow.rotation.set(-0.55, 0, 0);
        joints.rightElbow.rotation.set(-0.55, 0, 0);
        joints.root.updateMatrixWorld(true);
        joints.leftKnee.getWorldPosition(lKneePt);
        joints.rightKnee.getWorldPosition(rKneePt);
        kneeDbL.position.set(lKneePt.x, lKneePt.y + 0.08, lKneePt.z - 0.03);
        kneeDbR.position.set(rKneePt.x, rKneePt.y + 0.08, rKneePt.z - 0.03);
      };
      break;
    }
  }

  return {
    cameraPreset,
    update: (cycleProgress01: number, elapsedSec: number): RepPhaseState => {
      const state: RepPhaseState = isIsometric
        ? {
            t: 0.8 + Math.sin(elapsedSec * 2.2) * 0.18,
            phaseId: 'ISOMETRIC',
            phaseLabelVi: '🛡️ SIẾT TĨNH (Giữ chặt Core)',
            breathShort: 'Hít thở đều, giữ thẳng cột sống',
          }
        : evaluateAthleticTempo(cycleProgress01);

      updatePose(state.t, cycleProgress01, elapsedSec);
      return state;
    },
    dispose: () => {
      for (const item of attachedToHands) {
        item.parent.remove(item.child);
      }
      scene.remove(propsGroup);
      pc.dispose();
    },
  };
}
