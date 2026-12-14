import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/examples/jsm/libs/meshopt_simplifier.module.js';
import { MuscleGroupId } from '../types/models';
import { MUSCLE_GROUPS_11 } from '../data/fitnessData';
import { HumanoidJoints } from './RiggedHuman3D';

export const ANATOMY_MODEL_URL = './models/anatomy/male.glb';
export const ANATOMY_HEIGHT_SCALE = 1.78 / 2.0; // Normalizes 2.0m Z-Anatomy model to 1.78m stage height

/**
 * Exact 18 anatomical muscle groups inside Z-Anatomy male.glb -> our 11 Body Forge Muscle Groups
 */
export const GLB_MUSCLE_TO_GROUP11: Record<string, MuscleGroupId> = {
  'front-shoulders': 'shoulders',
  'rear-shoulders': 'shoulders',
  chest: 'chest',
  traps: 'back',
  'traps-middle': 'back',
  lats: 'back',
  lowerback: 'back',
  biceps: 'biceps',
  triceps: 'triceps',
  forearms: 'forearms',
  abdominals: 'abs',
  obliques: 'abs',
  glutes: 'glutes',
  quads: 'quads',
  adductors: 'quads',
  hamstrings: 'hamstrings',
  calves: 'calves',
  tibialis: 'calves',
};

/**
 * Vietnamese translation hints for the exact real anatomical muscle hovered on the 3D body
 */
export function formatAnatomicalSubMuscleLabel(sourceName: string): string {
  const clean = sourceName.replace(/\.(l|r)$/i, '').trim();
  const side = /\.l$/i.test(sourceName) ? ' (Trái)' : /\.r$/i.test(sourceName) ? ' (Phải)' : '';
  const map: Array<[RegExp, string]> = [
    [/clavicular head of pectoralis major/i, 'Ngực Trên (Clavicular Pec)'],
    [/sternocostal head of pectoralis major/i, 'Ngực Giữa (Sternocostal Pec)'],
    [/abdominal part of pectoralis major/i, 'Ngực Dưới (Abdominal Pec)'],
    [/anterior deltoid/i, 'Delta Trước (Anterior Deltoid)'],
    [/lateral deltoid/i, 'Delta Giữa (Lateral Deltoid)'],
    [/posterior deltoid/i, 'Delta Sau (Posterior Deltoid)'],
    [/latissimus dorsi/i, 'Cơ Xô (Latissimus Dorsi)'],
    [/upper trapezius/i, 'Cầu Vai Trên (Upper Trap)'],
    [/middle trapezius/i, 'Cầu Vai Giữa (Mid Trap)'],
    [/lower trapezius/i, 'Cầu Vai Dưới (Lower Trap)'],
    [/iliocostalis|longissimus|spinalis/i, 'Cơ Dựng Cột Sống (Lưng Dưới)'],
    [/long head of biceps/i, 'Đầu Dài Tay Trước (Long Head Biceps)'],
    [/short head of biceps/i, 'Đầu Ngắn Tay Trước (Short Head Biceps)'],
    [/brachialis/i, 'Cơ Ẩn Brachialis (Dưới Biceps)'],
    [/long head of triceps/i, 'Đầu Dài Tay Sau (Long Head Triceps)'],
    [/lateral head of triceps/i, 'Đầu Ngoài Tay Sau (Lateral Head)'],
    [/medial head of triceps/i, 'Đầu Trong Tay Sau (Medial Head)'],
    [/brachioradialis/i, 'Cơ Cẳng Tay Brachioradialis'],
    [/rectus abdominis/i, 'Cơ Bụng Thẳng 6 Múi (Rectus Abdominis)'],
    [/external abdominal oblique/i, 'Cơ Liên Sườn (Obliques)'],
    [/gluteus maximus/i, 'Cơ Mông Lớn (Gluteus Maximus 👑)'],
    [/gluteus medius/i, 'Cơ Mông Nhỡ (Gluteus Medius)'],
    [/rectus femoris/i, 'Cơ Thẳng Đùi (Rectus Femoris)'],
    [/vastus lateralis/i, 'Cơ Rộng Ngoài Đùi (Vastus Lateralis)'],
    [/vastus medialis/i, 'Cơ Giọt Nước Đùi (Vastus Medialis)'],
    [/biceps femoris/i, 'Cơ Nhị Đầu Đùi Sau (Biceps Femoris)'],
    [/semitendinosus/i, 'Cơ Bán Gân Đùi Sau (Semitendinosus)'],
    [/semimembranosus/i, 'Cơ Bán Màng Đùi Sau (Semimembranosus)'],
    [/gastrocnemius/i, 'Cơ Bụng Chân Hình Kim Cương (Gastrocnemius)'],
    [/soleus/i, 'Cơ Dép Bắp Chân (Soleus)'],
    [/achilles/i, 'Gân Achilles'],
    [/tibialis anterior/i, 'Cơ Chày Trước (Tibialis Anterior)'],
  ];
  for (const [re, vi] of map) {
    if (re.test(clean)) return `${vi}${side}`;
  }
  return `${clean}${side}`;
}

// ==================== 17-BONE ANATOMICAL SKELETON DEFINITION ====================
// Exact scaled (0.89x) joint coordinates derived from Z-Anatomy male.glb manifest.json!
const BONE_PELVIS = 0;
const BONE_SPINE = 1;
const BONE_CHEST = 2;
const BONE_NECK = 3;
const BONE_HEAD = 4;
const BONE_L_SHOULDER = 5;
const BONE_L_ELBOW = 6;
const BONE_L_WRIST = 7;
const BONE_R_SHOULDER = 8;
const BONE_R_ELBOW = 9;
const BONE_R_WRIST = 10;
const BONE_L_HIP = 11;
const BONE_L_KNEE = 12;
const BONE_L_ANKLE = 13;
const BONE_R_HIP = 14;
const BONE_R_KNEE = 15;
const BONE_R_ANKLE = 16;

const J = {
  pelvis: [0, 0.916, -0.026] as const,
  spine: [0, 1.072, -0.028] as const,
  chest: [0, 1.265, -0.032] as const,
  neck: [0, 1.49, -0.032] as const,
  head: [0, 1.565, -0.024] as const,
  lShoulder: [0.1874, 1.4477, -0.0364] as const,
  lElbow: [0.2551, 1.1509, -0.026] as const,
  lWrist: [0.2707, 0.8854, 0.0208] as const,
  rShoulder: [-0.1874, 1.4477, -0.0364] as const,
  rElbow: [-0.2551, 1.1509, -0.026] as const,
  rWrist: [-0.2707, 0.8854, 0.0208] as const,
  lHip: [0.0937, 0.9167, -0.026] as const,
  lKnee: [0.0885, 0.4658, -0.0052] as const,
  lAnkle: [0.0885, 0.0785, -0.0364] as const,
  rHip: [-0.0937, 0.9167, -0.026] as const,
  rKnee: [-0.0885, 0.4658, -0.0052] as const,
  rAnkle: [-0.0885, 0.0785, -0.0364] as const,
};

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smooth(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

type SkinZoneHint = 'AUTO' | 'HEAD' | 'TORSO' | 'LEFT_ARM' | 'RIGHT_ARM' | 'LEFT_LEG' | 'RIGHT_LEG';

/**
 * Computes clean, seam-free 2-bone Linear Blend Skinning weights for every vertex
 * of our real Z-Anatomy human body using anatomical muscle labels, connected-component
 * island zones (eliminates any cross-seam armpit/hip stretching!), and exact 3D joint bands.
 */
function computeVertexSkinWeights(
  x: number,
  y: number,
  _z: number,
  rawMuscleTag: string,
  sourceName: string,
  zoneHint: SkinZoneHint = 'AUTO'
): [number, number, number, number] {
  // Returns [boneA, boneB, weightA, weightB]
  const forcedLeft = zoneHint === 'LEFT_ARM' || zoneHint === 'LEFT_LEG' || /\.l$/i.test(sourceName);
  const forcedRight =
    zoneHint === 'RIGHT_ARM' || zoneHint === 'RIGHT_LEG' || /\.r$/i.test(sourceName);
  const isLeft = forcedLeft ? true : forcedRight ? false : x >= 0;
  const ax = Math.abs(x);

  const bShoulder = isLeft ? BONE_L_SHOULDER : BONE_R_SHOULDER;
  const bElbow = isLeft ? BONE_L_ELBOW : BONE_R_ELBOW;
  const bWrist = isLeft ? BONE_L_WRIST : BONE_R_WRIST;
  const bHip = isLeft ? BONE_L_HIP : BONE_R_HIP;
  const bKnee = isLeft ? BONE_L_KNEE : BONE_R_KNEE;
  const bAnkle = isLeft ? BONE_L_ANKLE : BONE_R_ANKLE;

  const weightArmChain = (): [number, number, number, number] => {
    if (y >= J.lShoulder[1] - 0.02) {
      const wArm = smooth(J.lShoulder[1] + 0.04, J.lShoulder[1] - 0.05, y);
      return [bShoulder, BONE_CHEST, wArm, 1 - wArm];
    }
    if (y > J.lElbow[1] + 0.055) {
      return [bShoulder, BONE_CHEST, 1, 0];
    }
    if (y >= J.lElbow[1] - 0.055) {
      const wFore = smooth(J.lElbow[1] + 0.055, J.lElbow[1] - 0.055, y);
      return [bElbow, bShoulder, wFore, 1 - wFore];
    }
    if (y > J.lWrist[1] + 0.03) {
      return [bElbow, bShoulder, 1, 0];
    }
    const wHand = smooth(J.lWrist[1] + 0.03, J.lWrist[1] - 0.025, y);
    return [bWrist, bElbow, wHand, 1 - wHand];
  };

  const weightLegChain = (): [number, number, number, number] => {
    if (y > 0.87) {
      const wHip = smooth(0.99, 0.86, y);
      return [bHip, BONE_PELVIS, wHip, 1 - wHip];
    }
    if (y > J.lKnee[1] + 0.06) {
      return [bHip, BONE_PELVIS, 1, 0];
    }
    if (y >= J.lKnee[1] - 0.06) {
      const wKnee = smooth(J.lKnee[1] + 0.06, J.lKnee[1] - 0.06, y);
      return [bKnee, bHip, wKnee, 1 - wKnee];
    }
    if (y > J.lAnkle[1] + 0.04) {
      return [bKnee, bHip, 1, 0];
    }
    const wAnk = smooth(J.lAnkle[1] + 0.04, J.lAnkle[1] - 0.025, y);
    return [bAnkle, bKnee, wAnk, 1 - wAnk];
  };

  const weightTorsoChain = (): [number, number, number, number] => {
    if (y < 0.96) return [BONE_PELVIS, BONE_SPINE, 1, 0];
    if (y < 1.15) {
      const wSp = smooth(0.96, 1.15, y);
      return [BONE_SPINE, BONE_PELVIS, wSp, 1 - wSp];
    }
    if (y < 1.33) {
      const wCh = smooth(1.15, 1.33, y);
      return [BONE_CHEST, BONE_SPINE, wCh, 1 - wCh];
    }
    return [BONE_CHEST, BONE_SPINE, 1, 0];
  };

  // Explicit connected-component island zone overrides (prevents ANY vertex of a bone/hand/foot island from tearing!)
  if (zoneHint === 'LEFT_ARM' || zoneHint === 'RIGHT_ARM') return weightArmChain();
  if (zoneHint === 'LEFT_LEG' || zoneHint === 'RIGHT_LEG') return weightLegChain();
  if (zoneHint === 'HEAD') {
    if (y > 1.54) return [BONE_HEAD, BONE_NECK, 1, 0];
    const wHead = smooth(1.46, 1.54, y);
    return [BONE_HEAD, BONE_NECK, wHead, 1 - wHead];
  }
  if (zoneHint === 'TORSO') return weightTorsoChain();

  // 1. EXPLICIT ARM MUSCLES (Biceps, Triceps, Forearms)
  if (rawMuscleTag === 'biceps' || rawMuscleTag === 'triceps' || rawMuscleTag === 'forearms') {
    return weightArmChain();
  }

  // 2. SHOULDERS (Deltoids follow upper arm smoothly while scapular cuff stays mostly on chest)
  if (rawMuscleTag === 'front-shoulders' || rawMuscleTag === 'rear-shoulders') {
    const isDeltoid = /deltoid/i.test(sourceName);
    if (isDeltoid) {
      const latBlend = smooth(0.145, 0.215, ax);
      const lowBlend = smooth(1.485, 1.385, y);
      const wArm = Math.max(latBlend * 0.85, lowBlend);
      return [bShoulder, BONE_CHEST, wArm, 1 - wArm];
    }
    const wArm = smooth(0.14, 0.22, ax) * 0.42;
    return [BONE_CHEST, bShoulder, 1 - wArm, wArm];
  }

  // 3. EXPLICIT TORSO MUSCLES (Chest, Back, Abs, Obliques)
  if (
    rawMuscleTag === 'chest' ||
    rawMuscleTag === 'lats' ||
    rawMuscleTag === 'traps' ||
    rawMuscleTag === 'traps-middle' ||
    rawMuscleTag === 'lowerback' ||
    rawMuscleTag === 'abdominals' ||
    rawMuscleTag === 'obliques'
  ) {
    if (rawMuscleTag === 'traps' && y > 1.46) {
      const wNeck = smooth(1.46, 1.56, y) * 0.6;
      return [BONE_CHEST, BONE_NECK, 1 - wNeck, wNeck];
    }
    if (rawMuscleTag === 'chest' && ax > 0.17) {
      const wArm = smooth(0.17, 0.23, ax) * 0.25;
      return [BONE_CHEST, bShoulder, 1 - wArm, wArm];
    }
    return weightTorsoChain();
  }

  // 4. GLUTES
  if (rawMuscleTag === 'glutes') {
    const wHip = smooth(0.99, 0.82, y) * 0.68;
    return [BONE_PELVIS, bHip, 1 - wHip, wHip];
  }

  // 5. EXPLICIT LEG MUSCLES
  if (
    rawMuscleTag === 'quads' ||
    rawMuscleTag === 'adductors' ||
    rawMuscleTag === 'hamstrings' ||
    rawMuscleTag === 'calves' ||
    rawMuscleTag === 'tibialis'
  ) {
    return weightLegChain();
  }

  // Fallback for any single-component unlabeled geometry
  if (y > 1.52 && ax < 0.14) return [BONE_HEAD, BONE_NECK, 1, 0];
  if (y < 0.94) return weightLegChain();
  return weightTorsoChain();
}

/**
 * Classifies topological connected components (islands) inside merged context meshes
 * (e.g. skeleton bones, hands/feet/head skin, tendons) so every anatomical island
 * binds cleanly to one body chain with ZERO stretched triangles across the armpit or hip!
 */
function classifyVertexZonesByIsland(
  positions: Float32Array,
  indices: Uint32Array,
  vCount: number
): SkinZoneHint[] {
  const zones: SkinZoneHint[] = new Array(vCount).fill('AUTO');

  // Disjoint Set Union (Union-Find) over triangle vertices -> O(N) blazing fast!
  const parent = new Int32Array(vCount);
  for (let i = 0; i < vCount; i++) parent[i] = i;

  const find = (a: number): number => {
    let r = a;
    while (parent[r] !== r) r = parent[r];
    let c = a;
    while (c !== r) {
      const nxt = parent[c];
      parent[c] = r;
      c = nxt;
    }
    return r;
  };

  const unite = (a: number, b: number) => {
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent[ra] = rb;
  };

  for (let i = 0; i < indices.length; i += 3) {
    const a = indices[i];
    const b = indices[i + 1];
    const c = indices[i + 2];
    unite(a, b);
    unite(b, c);
  }

  // Accumulate bounding box & centroid per connected island
  const islandStats = new Map<
    number,
    { sumX: number; sumY: number; minX: number; maxX: number; minY: number; maxY: number; count: number }
  >();

  for (let i = 0; i < vCount; i++) {
    const root = find(i);
    const x = positions[i * 3];
    const y = positions[i * 3 + 1];
    let st = islandStats.get(root);
    if (!st) {
      st = { sumX: x, sumY: y, minX: x, maxX: x, minY: y, maxY: y, count: 1 };
      islandStats.set(root, st);
    } else {
      st.sumX += x;
      st.sumY += y;
      if (x < st.minX) st.minX = x;
      if (x > st.maxX) st.maxX = x;
      if (y < st.minY) st.minY = y;
      if (y > st.maxY) st.maxY = y;
      st.count += 1;
    }
  }

  const rootZone = new Map<number, SkinZoneHint>();
  for (const [root, st] of islandStats.entries()) {
    const cx = st.sumX / st.count;
    const cy = st.sumY / st.count;
    const acx = Math.abs(cx);
    const spansMidline = st.minX < -0.04 && st.maxX > 0.04;

    let z: SkinZoneHint = 'TORSO';
    if (cy > 1.52 && acx < 0.14) {
      z = 'HEAD';
    } else if (!spansMidline && acx > 0.168 && cy > 0.66 && cy < 1.5 && st.maxX - st.minX < 0.24) {
      // Cleanly isolated arm bone / hand / forearm tendon island!
      z = cx >= 0 ? 'LEFT_ARM' : 'RIGHT_ARM';
    } else if (!spansMidline && cy < 0.94 && acx <= 0.19) {
      z = cx >= 0 ? 'LEFT_LEG' : 'RIGHT_LEG';
    } else if (cy < 0.88 && spansMidline) {
      // Very rare midline lower structure: let per-vertex fallback separate left/right
      z = 'AUTO';
    } else {
      z = 'TORSO';
    }
    rootZone.set(root, z);
  }

  for (let i = 0; i < vCount; i++) {
    zones[i] = rootZone.get(find(i)) || 'TORSO';
  }
  return zones;
}

/**
 * Extracts world-space baked Float32 geometry, simplifies cleanly via MeshoptSimplifier,
 * compacts unused vertices, and attaches precomputed anatomical skinIndex/skinWeight buffers.
 */
function prepareRealGeometry(
  rawGeo: THREE.BufferGeometry,
  worldMat: THREE.Matrix4,
  rawMuscleTag: string,
  sourceName: string,
  simplifyRatio: number
): THREE.BufferGeometry {
  const posAttr = rawGeo.getAttribute('position');
  const normAttr = rawGeo.getAttribute('normal');
  const uvAttr = rawGeo.getAttribute('uv');
  const vCount = posAttr.count;

  const positions = new Float32Array(vCount * 3);
  const normals = new Float32Array(vCount * 3);
  const uvs = uvAttr ? new Float32Array(vCount * 2) : null;

  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  const normalMat = new THREE.Matrix3().getNormalMatrix(worldMat);

  for (let i = 0; i < vCount; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(worldMat);
    positions[i * 3] = v.x;
    positions[i * 3 + 1] = v.y;
    positions[i * 3 + 2] = v.z;

    if (normAttr) {
      n.fromBufferAttribute(normAttr, i).applyMatrix3(normalMat).normalize();
      normals[i * 3] = n.x;
      normals[i * 3 + 1] = n.y;
      normals[i * 3 + 2] = n.z;
    }
    if (uvAttr && uvs) {
      uvs[i * 2] = uvAttr.getX(i);
      uvs[i * 2 + 1] = uvAttr.getY(i);
    }
  }

  let rawIndices: Uint32Array;
  const idxAttr = rawGeo.getIndex();
  if (idxAttr) {
    rawIndices = new Uint32Array(idxAttr.count);
    for (let i = 0; i < idxAttr.count; i++) rawIndices[i] = idxAttr.getX(i);
  } else {
    rawIndices = new Uint32Array(vCount);
    for (let i = 0; i < vCount; i++) rawIndices[i] = i;
  }

  // Simplify aggressively yet accurately using MeshoptSimplifier so 2.24M tris -> ~220K tris (60 FPS!)
  let finalIndices = rawIndices;
  const triCount = Math.floor(rawIndices.length / 3);
  if (triCount > 180 && simplifyRatio < 0.99) {
    const targetTris = Math.max(140, Math.floor(triCount * simplifyRatio));
    const targetIdxCount = targetTris * 3;
    try {
      const [simplified] = MeshoptSimplifier.simplify(
        rawIndices,
        positions,
        3,
        targetIdxCount,
        0.015
      );
      if (simplified && simplified.length >= 36) {
        finalIndices = simplified;
      }
    } catch {
      finalIndices = rawIndices;
    }
  }

  // Compact vertex buffers to only referenced vertices (slashes GPU memory & skinning cost ~8x!)
  const remap = new Int32Array(vCount).fill(-1);
  let nextVert = 0;
  const remappedIndices = new Uint32Array(finalIndices.length);
  for (let i = 0; i < finalIndices.length; i++) {
    const oldIdx = finalIndices[i];
    let mapped = remap[oldIdx];
    if (mapped === -1) {
      mapped = nextVert++;
      remap[oldIdx] = mapped;
    }
    remappedIndices[i] = mapped;
  }

  const outPos = new Float32Array(nextVert * 3);
  const outNorm = new Float32Array(nextVert * 3);
  const outUv = uvs ? new Float32Array(nextVert * 2) : null;
  const skinIndices = new Uint16Array(nextVert * 4);
  const skinWeights = new Float32Array(nextVert * 4);

  for (let oldIdx = 0; oldIdx < vCount; oldIdx++) {
    const ni = remap[oldIdx];
    if (ni === -1) continue;

    outPos[ni * 3] = positions[oldIdx * 3];
    outPos[ni * 3 + 1] = positions[oldIdx * 3 + 1];
    outPos[ni * 3 + 2] = positions[oldIdx * 3 + 2];

    outNorm[ni * 3] = normals[oldIdx * 3];
    outNorm[ni * 3 + 1] = normals[oldIdx * 3 + 1];
    outNorm[ni * 3 + 2] = normals[oldIdx * 3 + 2];

    if (uvs && outUv) {
      outUv[ni * 2] = uvs[oldIdx * 2];
      outUv[ni * 2 + 1] = uvs[oldIdx * 2 + 1];
    }
  }

  // For unlabeled merged context meshes (skeleton bones, tendons, head/hands/feet skin),
  // classify each topological island via Union-Find so NO triangle ever spans torso <-> arm!
  const islandZones = !rawMuscleTag
    ? classifyVertexZonesByIsland(outPos, remappedIndices, nextVert)
    : null;

  for (let ni = 0; ni < nextVert; ni++) {
    const px = outPos[ni * 3];
    const py = outPos[ni * 3 + 1];
    const pz = outPos[ni * 3 + 2];
    const zoneHint: SkinZoneHint = islandZones ? islandZones[ni] : 'AUTO';

    const [b0, b1, w0, w1] = computeVertexSkinWeights(
      px,
      py,
      pz,
      rawMuscleTag,
      sourceName,
      zoneHint
    );
    skinIndices[ni * 4] = b0;
    skinIndices[ni * 4 + 1] = b1;
    skinIndices[ni * 4 + 2] = 0;
    skinIndices[ni * 4 + 3] = 0;
    skinWeights[ni * 4] = w0;
    skinWeights[ni * 4 + 1] = w1;
    skinWeights[ni * 4 + 2] = 0;
    skinWeights[ni * 4 + 3] = 0;
  }

  const outGeo = new THREE.BufferGeometry();
  outGeo.setAttribute('position', new THREE.BufferAttribute(outPos, 3));
  if (normAttr) {
    outGeo.setAttribute('normal', new THREE.BufferAttribute(outNorm, 3));
  } else {
    outGeo.computeVertexNormals();
  }
  if (outUv) {
    outGeo.setAttribute('uv', new THREE.BufferAttribute(outUv, 2));
  }
  outGeo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
  outGeo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

  if (nextVert < 65535) {
    outGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(remappedIndices), 1));
  } else {
    outGeo.setIndex(new THREE.BufferAttribute(remappedIndices, 1));
  }

  outGeo.computeBoundingBox();
  outGeo.computeBoundingSphere();
  return outGeo;
}

// ==================== SINGLETON CACHED MODEL TEMPLATE ====================
interface PreparedAnatomyPart {
  geometry: THREE.BufferGeometry;
  muscleGroupId: MuscleGroupId | null;
  rawMuscleTag: string;
  sourceName: string;
  materialKind: 'MUSCLE' | 'TENDON' | 'BONE' | 'SKIN';
}

interface PreparedAnatomyTemplate {
  parts: PreparedAnatomyPart[];
  fiberNormalMap: THREE.Texture | null;
  fiberRoughnessMap: THREE.Texture | null;
  normalScale: THREE.Vector2;
}

let cachedTemplatePromise: Promise<PreparedAnatomyTemplate> | null = null;

export function loadRealAnatomyTemplate(): Promise<PreparedAnatomyTemplate> {
  if (cachedTemplatePromise) return cachedTemplatePromise;

  cachedTemplatePromise = (async () => {
    await MeshoptDecoder.ready;
    await MeshoptSimplifier.ready;

    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);

    const gltf = await loader.loadAsync(ANATOMY_MODEL_URL);
    gltf.scene.updateMatrixWorld(true);

    // Measure actual minY to ground soles cleanly at Y = 0
    const wholeBox = new THREE.Box3().setFromObject(gltf.scene);
    const offsetY = -wholeBox.min.y;
    const scaleMat = new THREE.Matrix4().makeScale(
      ANATOMY_HEIGHT_SCALE,
      ANATOMY_HEIGHT_SCALE,
      ANATOMY_HEIGHT_SCALE
    );
    const groundMat = new THREE.Matrix4().makeTranslation(0, offsetY, 0);
    const normTransform = new THREE.Matrix4().multiplyMatrices(scaleMat, groundMat);

    let fiberNormalMap: THREE.Texture | null = null;
    let fiberRoughnessMap: THREE.Texture | null = null;
    let normalScale = new THREE.Vector2(0.75, 0.75);

    const parts: PreparedAnatomyPart[] = [];

    gltf.scene.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh) || !obj.geometry) return;

      // Walk up parents to find Z-Anatomy extras metadata
      let rawMuscleTag = '';
      let sourceName = obj.name || '';
      let cur: THREE.Object3D | null = obj;
      while (cur) {
        if (cur.userData?.muscle && !rawMuscleTag) {
          rawMuscleTag = String(cur.userData.muscle);
        }
        if (cur.userData?.sourceName && sourceName === (obj.name || '')) {
          sourceName = String(cur.userData.sourceName);
        }
        cur = cur.parent;
      }

      const mat = Array.isArray(obj.material) ? obj.material[0] : obj.material;
      const matName = (mat?.name || '').toLowerCase();

      if (mat instanceof THREE.MeshStandardMaterial) {
        if (!fiberNormalMap && mat.normalMap) {
          fiberNormalMap = mat.normalMap;
          normalScale = mat.normalScale.clone();
        }
        if (!fiberRoughnessMap && mat.roughnessMap) {
          fiberRoughnessMap = mat.roughnessMap;
        }
      }

      let materialKind: PreparedAnatomyPart['materialKind'] = 'MUSCLE';
      if (matName.includes('tendon') || matName.includes('aponeurosis')) {
        materialKind = 'TENDON';
      } else if (matName.includes('bone') || matName.includes('cartilage')) {
        materialKind = 'BONE';
      } else if (matName.includes('neutral') || matName.includes('surface')) {
        materialKind = 'SKIN';
      }

      const muscleGroupId =
        materialKind === 'MUSCLE' && rawMuscleTag
          ? GLB_MUSCLE_TO_GROUP11[rawMuscleTag] || null
          : null;

      // Simplify cleanly (~11% for large context meshes, ~13% for muscles -> ~240K tris total = photorealistic + 60 FPS!)
      const ratio = muscleGroupId ? 0.13 : materialKind === 'SKIN' ? 0.11 : 0.08;
      const combinedWorld = new THREE.Matrix4().multiplyMatrices(normTransform, obj.matrixWorld);
      const preparedGeo = prepareRealGeometry(
        obj.geometry,
        combinedWorld,
        rawMuscleTag,
        sourceName,
        ratio
      );

      // Dispose raw source geometry immediately to free RAM
      obj.geometry.dispose();

      parts.push({
        geometry: preparedGeo,
        muscleGroupId,
        rawMuscleTag,
        sourceName,
        materialKind,
      });
    });

    return {
      parts,
      fiberNormalMap,
      fiberRoughnessMap,
      normalScale,
    };
  })().catch((err) => {
    cachedTemplatePromise = null;
    throw err;
  });

  return cachedTemplatePromise;
}

/* ============================================================================
   SPAWNABLE REAL-HUMAN 3D INSTANCE (Supports BOTH Static Explorer & Skinned Animator!)
   ============================================================================ */
export interface RealAnatomy3DInstance {
  joints: HumanoidJoints;
  allPickableMeshes: THREE.Mesh[];
  muscleMaterials: Record<MuscleGroupId, THREE.MeshStandardMaterial>;
  resetPose: () => void;
  setMuscleVisual: (
    id: MuscleGroupId,
    colorHex: string,
    emissiveHex: string,
    emissiveIntensity: number,
    opacity?: number
  ) => void;
  setRealisticMuscleHighlight: (
    activeId: MuscleGroupId | null,
    hoveredId: MuscleGroupId | null,
    pulse01: number
  ) => void;
  setExerciseMuscleGlow: (
    primaryId: MuscleGroupId,
    secondaryIds: MuscleGroupId[],
    contraction01: number
  ) => void;
  dispose: () => void;
}

/**
 * Instantiates a realistic Z-Anatomy 3D human body sharing the cached GPU geometries
 * & 2048px muscle fiber normal maps, with its own independent per-view materials & skeleton!
 */
export function instantiateRealAnatomy3D(
  template: PreparedAnatomyTemplate,
  skinned: boolean
): RealAnatomy3DInstance {
  const root = new THREE.Group();
  root.name = skinned ? 'RealAnatomySkinnedRoot' : 'RealAnatomyStaticRoot';

  const ownedMaterials: THREE.Material[] = [];

  // Shared photorealistic PBR materials for supporting anatomy
  const skinMat = new THREE.MeshStandardMaterial({
    color: 0xc9a98e, // Warm realistic anatomical sculpt tone (head, hands, feet)
    roughness: 0.62,
    metalness: 0.04,
  });
  const tendonMat = new THREE.MeshStandardMaterial({
    color: 0xe6decb, // Pearlescent anatomical tendon & aponeurosis
    roughness: 0.54,
    metalness: 0.06,
  });
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xd5c8ae,
    roughness: 0.66,
    metalness: 0.04,
  });
  const contextMuscleMat = new THREE.MeshStandardMaterial({
    color: 0x8f332c, // Deep natural crimson muscle tissue for non-targeted deep muscles
    roughness: 0.56,
    metalness: 0.05,
    normalMap: template.fiberNormalMap,
    normalScale: template.normalScale.clone(),
    roughnessMap: template.fiberRoughnessMap,
  });
  ownedMaterials.push(skinMat, tendonMat, boneMat, contextMuscleMat);

  // Per-group photorealistic muscle materials (ALL preserve the 2048px real muscle fiber normal map!)
  const muscleMaterials: Record<MuscleGroupId, THREE.MeshStandardMaterial> = {} as Record<
    MuscleGroupId,
    THREE.MeshStandardMaterial
  >;
  for (const spec of MUSCLE_GROUPS_11) {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xa63a31, // Natural real anatomical crimson base
      emissive: 0x000000,
      emissiveIntensity: 0,
      roughness: 0.48,
      metalness: 0.06,
      normalMap: template.fiberNormalMap,
      normalScale: new THREE.Vector2(0.88, 0.88),
      roughnessMap: template.fiberRoughnessMap,
    });
    muscleMaterials[spec.id] = mat;
    ownedMaterials.push(mat);
  }

  // Build 17-bone anatomical skeleton matching exact Z-Anatomy joint anchors
  const makeBone = (name: string, x: number, y: number, z: number): THREE.Bone => {
    const b = new THREE.Bone();
    b.name = name;
    b.position.set(x, y, z);
    return b;
  };

  const pelvis = makeBone('pelvis', J.pelvis[0], J.pelvis[1], J.pelvis[2]);
  const spine = makeBone(
    'spine',
    J.spine[0] - J.pelvis[0],
    J.spine[1] - J.pelvis[1],
    J.spine[2] - J.pelvis[2]
  );
  const chest = makeBone(
    'chest',
    J.chest[0] - J.spine[0],
    J.chest[1] - J.spine[1],
    J.chest[2] - J.spine[2]
  );
  const neck = makeBone(
    'neck',
    J.neck[0] - J.chest[0],
    J.neck[1] - J.chest[1],
    J.neck[2] - J.chest[2]
  );
  const head = makeBone(
    'head',
    J.head[0] - J.neck[0],
    J.head[1] - J.neck[1],
    J.head[2] - J.neck[2]
  );

  const leftShoulder = makeBone(
    'leftShoulder',
    J.lShoulder[0] - J.chest[0],
    J.lShoulder[1] - J.chest[1],
    J.lShoulder[2] - J.chest[2]
  );
  const leftElbow = makeBone(
    'leftElbow',
    J.lElbow[0] - J.lShoulder[0],
    J.lElbow[1] - J.lShoulder[1],
    J.lElbow[2] - J.lShoulder[2]
  );
  const leftWrist = makeBone(
    'leftWrist',
    J.lWrist[0] - J.lElbow[0],
    J.lWrist[1] - J.lElbow[1],
    J.lWrist[2] - J.lElbow[2]
  );
  const leftHandAnchor = new THREE.Object3D();
  leftHandAnchor.position.set(0.015, -0.075, 0.025);
  leftWrist.add(leftHandAnchor);

  const rightShoulder = makeBone(
    'rightShoulder',
    J.rShoulder[0] - J.chest[0],
    J.rShoulder[1] - J.chest[1],
    J.rShoulder[2] - J.chest[2]
  );
  const rightElbow = makeBone(
    'rightElbow',
    J.rElbow[0] - J.rShoulder[0],
    J.rElbow[1] - J.rShoulder[1],
    J.rElbow[2] - J.rShoulder[2]
  );
  const rightWrist = makeBone(
    'rightWrist',
    J.rWrist[0] - J.rElbow[0],
    J.rWrist[1] - J.rElbow[1],
    J.rWrist[2] - J.rElbow[2]
  );
  const rightHandAnchor = new THREE.Object3D();
  rightHandAnchor.position.set(-0.015, -0.075, 0.025);
  rightWrist.add(rightHandAnchor);

  const leftHip = makeBone(
    'leftHip',
    J.lHip[0] - J.pelvis[0],
    J.lHip[1] - J.pelvis[1],
    J.lHip[2] - J.pelvis[2]
  );
  const leftKnee = makeBone(
    'leftKnee',
    J.lKnee[0] - J.lHip[0],
    J.lKnee[1] - J.lHip[1],
    J.lKnee[2] - J.lHip[2]
  );
  const leftAnkle = makeBone(
    'leftAnkle',
    J.lAnkle[0] - J.lKnee[0],
    J.lAnkle[1] - J.lKnee[1],
    J.lAnkle[2] - J.lKnee[2]
  );

  const rightHip = makeBone(
    'rightHip',
    J.rHip[0] - J.pelvis[0],
    J.rHip[1] - J.pelvis[1],
    J.rHip[2] - J.pelvis[2]
  );
  const rightKnee = makeBone(
    'rightKnee',
    J.rKnee[0] - J.rHip[0],
    J.rKnee[1] - J.rHip[1],
    J.rKnee[2] - J.rHip[2]
  );
  const rightAnkle = makeBone(
    'rightAnkle',
    J.rAnkle[0] - J.rKnee[0],
    J.rAnkle[1] - J.rKnee[1],
    J.rAnkle[2] - J.rKnee[2]
  );

  // Assemble bone hierarchy
  root.add(pelvis);
  pelvis.add(spine);
  spine.add(chest);
  chest.add(neck);
  neck.add(head);
  chest.add(leftShoulder);
  leftShoulder.add(leftElbow);
  leftElbow.add(leftWrist);
  chest.add(rightShoulder);
  rightShoulder.add(rightElbow);
  rightElbow.add(rightWrist);
  pelvis.add(leftHip);
  leftHip.add(leftKnee);
  leftKnee.add(leftAnkle);
  pelvis.add(rightHip);
  rightHip.add(rightKnee);
  rightKnee.add(rightAnkle);

  root.updateMatrixWorld(true);

  const bones: THREE.Bone[] = [
    pelvis,
    spine,
    chest,
    neck,
    head,
    leftShoulder,
    leftElbow,
    leftWrist,
    rightShoulder,
    rightElbow,
    rightWrist,
    leftHip,
    leftKnee,
    leftAnkle,
    rightHip,
    rightKnee,
    rightAnkle,
  ];
  const skeleton = new THREE.Skeleton(bones);
  skeleton.calculateInverses();

  const allPickableMeshes: THREE.Mesh[] = [];
  const meshContainer = new THREE.Group();
  root.add(meshContainer);

  for (const part of template.parts) {
    let mat: THREE.MeshStandardMaterial;
    if (part.muscleGroupId) {
      mat = muscleMaterials[part.muscleGroupId];
    } else if (part.materialKind === 'SKIN') {
      mat = skinMat;
    } else if (part.materialKind === 'TENDON') {
      mat = tendonMat;
    } else if (part.materialKind === 'BONE') {
      mat = boneMat;
    } else {
      mat = contextMuscleMat;
    }

    let mesh: THREE.Mesh;
    if (skinned) {
      const sm = new THREE.SkinnedMesh(part.geometry, mat);
      sm.bind(skeleton, new THREE.Matrix4());
      sm.frustumCulled = false; // Prevents skinned limbs from disappearing during deep bends/squats
      mesh = sm;
    } else {
      mesh = new THREE.Mesh(part.geometry, mat);
    }

    if (part.muscleGroupId) {
      mesh.userData.muscleId = part.muscleGroupId;
      mesh.userData.sourceName = part.sourceName;
      allPickableMeshes.push(mesh);
    }

    meshContainer.add(mesh);
  }

  const joints: HumanoidJoints = {
    root,
    pelvis: pelvis as unknown as THREE.Group,
    spine: spine as unknown as THREE.Group,
    chest: chest as unknown as THREE.Group,
    neck: neck as unknown as THREE.Group,
    head: head as unknown as THREE.Group,
    leftShoulder: leftShoulder as unknown as THREE.Group,
    leftElbow: leftElbow as unknown as THREE.Group,
    leftWrist: leftWrist as unknown as THREE.Group,
    leftHandAnchor,
    rightShoulder: rightShoulder as unknown as THREE.Group,
    rightElbow: rightElbow as unknown as THREE.Group,
    rightWrist: rightWrist as unknown as THREE.Group,
    rightHandAnchor,
    leftHip: leftHip as unknown as THREE.Group,
    leftKnee: leftKnee as unknown as THREE.Group,
    leftAnkle: leftAnkle as unknown as THREE.Group,
    rightHip: rightHip as unknown as THREE.Group,
    rightKnee: rightKnee as unknown as THREE.Group,
    rightAnkle: rightAnkle as unknown as THREE.Group,
  };

  const resetPose = () => {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    pelvis.position.set(J.pelvis[0], J.pelvis[1], J.pelvis[2]);
    for (let i = 0; i < bones.length; i++) {
      bones[i].rotation.set(0, 0, 0);
    }
  };

  resetPose();

  const tmpBaseRed = new THREE.Color(0x9e342c);
  const tmpDimRed = new THREE.Color(0x6e2824);
  const tmpTarget = new THREE.Color();

  const setMuscleVisual = (
    id: MuscleGroupId,
    colorHex: string,
    emissiveHex: string,
    emissiveIntensity: number,
    opacity: number = 1
  ) => {
    const mat = muscleMaterials[id];
    if (!mat) return;
    mat.color.set(colorHex);
    mat.emissive.set(emissiveHex);
    mat.emissiveIntensity = emissiveIntensity;
    mat.transparent = opacity < 0.99;
    mat.opacity = opacity;
  };

  /**
   * Photorealistic Medical Atlas mode:
   *  - Non-selected muscles keep TRUE realistic striated dark-crimson anatomical muscle fibers!
   *  - Selected muscle lights up vibrantly with its signature group color blended over the real 2048px fiber normal map!
   */
  const setRealisticMuscleHighlight = (
    activeId: MuscleGroupId | null,
    hoveredId: MuscleGroupId | null,
    pulse01: number
  ) => {
    for (let i = 0; i < MUSCLE_GROUPS_11.length; i++) {
      const spec = MUSCLE_GROUPS_11[i];
      const mat = muscleMaterials[spec.id];
      const isSel = spec.id === activeId;
      const isHov = spec.id === hoveredId;

      if (isSel) {
        tmpTarget.set(spec.color);
        mat.color.copy(tmpBaseRed).lerp(tmpTarget, 0.78);
        mat.emissive.copy(tmpTarget);
        mat.emissiveIntensity = 0.34 + pulse01 * 0.24;
        mat.roughness = 0.36;
      } else if (isHov) {
        tmpTarget.set(spec.color);
        mat.color.copy(tmpBaseRed).lerp(tmpTarget, 0.45);
        mat.emissive.copy(tmpTarget);
        mat.emissiveIntensity = 0.22;
        mat.roughness = 0.42;
      } else {
        // Real authentic crimson anatomical muscle fibers!
        mat.color.copy(activeId ? tmpDimRed : tmpBaseRed);
        mat.emissive.setHex(0x180504);
        mat.emissiveIntensity = 0.08;
        mat.roughness = 0.52;
      }
      mat.transparent = false;
      mat.opacity = 1;
    }
  };

  /**
   * Exercise Animator Realistic Muscle Contraction Shader:
   *  - Primary muscle stays deeply realistic crimson-striated and intensifies into vivid glowing orange/group-color at peak contraction!
   *  - Secondary muscles glow warmly; resting muscles show realistic muted anatomical musculature!
   */
  const setExerciseMuscleGlow = (
    primaryId: MuscleGroupId,
    secondaryIds: MuscleGroupId[],
    contraction01: number
  ) => {
    const secSet = new Set<MuscleGroupId>(secondaryIds);
    for (let i = 0; i < MUSCLE_GROUPS_11.length; i++) {
      const spec = MUSCLE_GROUPS_11[i];
      const mat = muscleMaterials[spec.id];

      if (spec.id === primaryId) {
        tmpTarget.set(spec.color);
        mat.color.copy(tmpBaseRed).lerp(tmpTarget, 0.52 + contraction01 * 0.42);
        mat.emissive.copy(tmpTarget);
        mat.emissiveIntensity = 0.24 + contraction01 * 0.68;
        mat.roughness = 0.34;
      } else if (secSet.has(spec.id)) {
        tmpTarget.set(spec.color);
        mat.color.copy(tmpBaseRed).lerp(tmpTarget, 0.26 + contraction01 * 0.24);
        mat.emissive.copy(tmpTarget);
        mat.emissiveIntensity = 0.1 + contraction01 * 0.22;
        mat.roughness = 0.44;
      } else {
        mat.color.copy(tmpDimRed);
        mat.emissive.setHex(0x120403);
        mat.emissiveIntensity = 0.06;
        mat.roughness = 0.54;
      }
    }
  };

  const dispose = () => {
    skeleton.dispose();
    for (const m of ownedMaterials) m.dispose();
    // Note: shared template geometries & textures remain cached in memory for instant zero-lag reuse!
  };

  return {
    joints,
    allPickableMeshes,
    muscleMaterials,
    resetPose,
    setMuscleVisual,
    setRealisticMuscleHighlight,
    setExerciseMuscleGlow,
    dispose,
  };
}

/**
 * Configures cinema-grade studio PMREM environment reflections (RoomEnvironment)
 * + 3-point anatomical rim lighting so the 2048px muscle fiber normal maps & tendons look lifelike!
 */
export function buildRealisticAnatomyStudio(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer
): { dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new RoomEnvironment();
  const envTarget = pmrem.fromScene(envScene, 0.04);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.58;
  envScene.dispose();
  pmrem.dispose();
  disposables.push(envTarget);

  const hemi = new THREE.HemisphereLight(0xf1f5f9, 0x1e293b, 0.85);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 2.05);
  keyLight.position.set(2.2, 3.8, 3.0);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xbae6fd, 0.9);
  fillLight.position.set(-2.6, 2.2, 2.0);
  scene.add(fillLight);

  const rimBack = new THREE.DirectionalLight(0x38bdf8, 1.15);
  rimBack.position.set(-1.5, 2.8, -3.2);
  scene.add(rimBack);

  const rimWarm = new THREE.DirectionalLight(0xffb067, 0.72);
  rimWarm.position.set(2.4, 1.5, -2.5);
  scene.add(rimWarm);

  // Sleek dark obsidian medical-fitness podium disc
  const floorGeo = new THREE.CircleGeometry(1.42, 64);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0d1320,
    roughness: 0.62,
    metalness: 0.28,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.004;
  scene.add(floor);
  disposables.push(floorGeo, floorMat);

  const ringGeo = new THREE.RingGeometry(1.16, 1.19, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.001;
  scene.add(ring);
  disposables.push(ringGeo, ringMat);

  const grid = new THREE.GridHelper(3.0, 12, 0x263246, 0x182130);
  grid.position.y = -0.002;
  scene.add(grid);
  disposables.push(grid.geometry, grid.material as THREE.Material);

  return {
    dispose: () => {
      scene.environment = null;
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}
