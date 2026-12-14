import * as THREE from 'three';
import { MuscleGroupId } from '../types/models';
import { MUSCLE_GROUPS_11 } from '../data/fitnessData';

export interface HumanoidJoints {
  root: THREE.Group;
  pelvis: THREE.Group;
  spine: THREE.Group;
  chest: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  leftWrist: THREE.Group;
  leftHandAnchor: THREE.Object3D;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  rightWrist: THREE.Group;
  rightHandAnchor: THREE.Object3D;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  leftAnkle: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  rightAnkle: THREE.Group;
}

export interface RiggedHuman3DHandle {
  joints: HumanoidJoints;
  muscleMeshes: Record<MuscleGroupId, THREE.Mesh[]>;
  muscleMaterials: Record<MuscleGroupId, THREE.MeshStandardMaterial>;
  allPickableMeshes: THREE.Mesh[];
  resetPose: () => void;
  setMuscleVisual: (
    id: MuscleGroupId,
    colorHex: string,
    emissiveHex: string,
    emissiveIntensity: number,
    opacity?: number,
    scalePulse?: number
  ) => void;
  dispose: () => void;
}

function makeCapsuleLimb(
  radiusTop: number,
  radiusBottom: number,
  length: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, length, 18, 4);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function makeSculptedEllipsoid(
  rx: number,
  ry: number,
  rz: number,
  mat: THREE.Material,
  segs: number = 18
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1, segs, Math.max(12, Math.floor(segs * 0.75)));
  geo.scale(rx, ry, rz);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Builds a sleek, heroic, anatomically-proportioned 3D muscular humanoid rig
 * with all 11 muscle groups individually segmented for raycasting, heatmap coloring,
 * and dynamic contraction pulsing during 3D exercise animations.
 *
 * Coordinate convention:
 *  - Floor at Y = 0, standing height ~ 1.78
 *  - Facing +Z (front), Back = -Z
 *  - Athlete's Left = +X, Athlete's Right = -X
 */
export function createRiggedHuman3D(): RiggedHuman3DHandle {
  const root = new THREE.Group();
  root.name = 'BodyForgeHumanRoot';

  const ownedGeometries: THREE.BufferGeometry[] = [];
  const ownedMaterials: THREE.Material[] = [];

  const trackMesh = (m: THREE.Mesh, muscleId?: MuscleGroupId): THREE.Mesh => {
    ownedGeometries.push(m.geometry);
    if (muscleId) {
      m.userData.muscleId = muscleId;
      muscleMeshes[muscleId].push(m);
      allPickableMeshes.push(m);
    }
    return m;
  };

  // Base cyber-athletic graphite body materials (makes colored muscles pop like the video!)
  const bodyCoreMat = new THREE.MeshStandardMaterial({
    color: 0x3b4759,
    roughness: 0.52,
    metalness: 0.18,
  });
  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x263040,
    roughness: 0.45,
    metalness: 0.25,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x0e131c,
    roughness: 0.72,
    metalness: 0.08,
  });
  const shortsMat = new THREE.MeshStandardMaterial({
    color: 0x15803d,
    roughness: 0.65,
    metalness: 0.08,
    transparent: true,
    opacity: 0.72,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.55,
    metalness: 0.2,
  });
  const shoeAccentMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.4,
    metalness: 0.25,
  });
  ownedMaterials.push(bodyCoreMat, jointMat, hairMat, shortsMat, shoeMat, shoeAccentMat);

  // Per-muscle materials for all 11 muscle groups
  const muscleMeshes: Record<MuscleGroupId, THREE.Mesh[]> = {} as Record<MuscleGroupId, THREE.Mesh[]>;
  const muscleMaterials: Record<MuscleGroupId, THREE.MeshStandardMaterial> = {} as Record<
    MuscleGroupId,
    THREE.MeshStandardMaterial
  >;
  const allPickableMeshes: THREE.Mesh[] = [];

  for (const spec of MUSCLE_GROUPS_11) {
    muscleMeshes[spec.id] = [];
    const mat = new THREE.MeshStandardMaterial({
      color: new THREE.Color(spec.color),
      emissive: new THREE.Color(spec.color),
      emissiveIntensity: 0.18,
      roughness: 0.36,
      metalness: 0.16,
      transparent: true,
      opacity: 0.94,
    });
    muscleMaterials[spec.id] = mat;
    ownedMaterials.push(mat);
  }

  // ==================== PELVIS & HIPS ROOT ====================
  const pelvis = new THREE.Group();
  pelvis.position.set(0, 0.93, 0);
  root.add(pelvis);

  const pelvisCore = trackMesh(makeSculptedEllipsoid(0.155, 0.095, 0.105, bodyCoreMat));
  pelvis.add(pelvisCore);

  // Athletic Green Shorts waist + legs (subtle tribute to video, leaves glutes & quads crisp)
  const shortsWaist = trackMesh(makeCapsuleLimb(0.162, 0.165, 0.13, shortsMat));
  shortsWaist.position.set(0, -0.02, 0.005);
  pelvis.add(shortsWaist);

  // #8 GLUTES — 👑 Biggest muscle in the body! Sculpted posterior pair + upper medius
  for (const side of [-1, 1]) {
    const gluteMax = trackMesh(
      makeSculptedEllipsoid(0.088, 0.102, 0.082, muscleMaterials.glutes, 20),
      'glutes'
    );
    gluteMax.position.set(side * 0.076, -0.032, -0.078);
    gluteMax.rotation.x = 0.14;
    pelvis.add(gluteMax);

    const gluteMed = trackMesh(
      makeSculptedEllipsoid(0.055, 0.062, 0.058, muscleMaterials.glutes, 14),
      'glutes'
    );
    gluteMed.position.set(side * 0.125, 0.02, -0.042);
    pelvis.add(gluteMed);
  }

  // ==================== SPINE & CORE ====================
  const spine = new THREE.Group();
  spine.position.set(0, 0.08, 0);
  pelvis.add(spine);

  const waistCore = trackMesh(makeCapsuleLimb(0.145, 0.138, 0.25, bodyCoreMat));
  waistCore.position.set(0, 0.12, -0.005);
  spine.add(waistCore);

  // #7 ABS & CORE — Sculpted 6-pack blocks + Obliques
  const abRows = [
    { y: 0.215, ry: 0.033, rx: 0.036, z: 0.106 },
    { y: 0.148, ry: 0.032, rx: 0.035, z: 0.109 },
    { y: 0.075, ry: 0.042, rx: 0.031, z: 0.102 },
  ];
  for (const row of abRows) {
    for (const side of [-1, 1]) {
      const abBlock = trackMesh(
        makeSculptedEllipsoid(row.rx, row.ry, 0.028, muscleMaterials.abs, 14),
        'abs'
      );
      abBlock.position.set(side * 0.04, row.y, row.z);
      spine.add(abBlock);
    }
  }
  // Obliques sides
  for (const side of [-1, 1]) {
    const oblique = trackMesh(
      makeSculptedEllipsoid(0.04, 0.115, 0.068, muscleMaterials.abs, 14),
      'abs'
    );
    oblique.position.set(side * 0.126, 0.135, 0.032);
    oblique.rotation.z = side * -0.14;
    spine.add(oblique);
  }

  // #3 BACK (Lower Back Erector Spinae columns)
  for (const side of [-1, 1]) {
    const erector = trackMesh(
      makeSculptedEllipsoid(0.042, 0.115, 0.04, muscleMaterials.back, 14),
      'back'
    );
    erector.position.set(side * 0.052, 0.125, -0.092);
    spine.add(erector);
  }

  // ==================== CHEST & UPPER TORSO ====================
  const chest = new THREE.Group();
  chest.position.set(0, 0.25, 0);
  spine.add(chest);

  const ribcage = trackMesh(makeSculptedEllipsoid(0.185, 0.175, 0.122, bodyCoreMat, 22));
  ribcage.position.set(0, 0.135, -0.005);
  chest.add(ribcage);

  // #2 CHEST — Sculpted Pectoralis Major (Upper + Main Sternal plates)
  for (const side of [-1, 1]) {
    const pecMain = trackMesh(
      makeSculptedEllipsoid(0.095, 0.075, 0.052, muscleMaterials.chest, 20),
      'chest'
    );
    pecMain.position.set(side * 0.092, 0.135, 0.102);
    pecMain.rotation.y = side * -0.22;
    pecMain.rotation.z = side * -0.08;
    chest.add(pecMain);

    const pecUpper = trackMesh(
      makeSculptedEllipsoid(0.082, 0.038, 0.036, muscleMaterials.chest, 14),
      'chest'
    );
    pecUpper.position.set(side * 0.082, 0.195, 0.085);
    pecUpper.rotation.y = side * -0.2;
    pecUpper.rotation.z = side * 0.16;
    chest.add(pecUpper);
  }

  // #3 BACK — Traps (Upper & Mid), Rhomboids, and wide V-Taper Lats Wings!
  for (const side of [-1, 1]) {
    // Upper Trap slope from neck to shoulder
    const trapUpper = trackMesh(
      makeSculptedEllipsoid(0.082, 0.058, 0.055, muscleMaterials.back, 16),
      'back'
    );
    trapUpper.position.set(side * 0.085, 0.248, -0.045);
    trapUpper.rotation.z = side * -0.52;
    chest.add(trapUpper);

    // Mid-Back Rhomboid / Mid-Trap thickness
    const midBack = trackMesh(
      makeSculptedEllipsoid(0.072, 0.092, 0.048, muscleMaterials.back, 16),
      'back'
    );
    midBack.position.set(side * 0.074, 0.155, -0.106);
    midBack.rotation.y = side * 0.22;
    chest.add(midBack);

    // Wide V-Shape Lat Wing sweeping under armpit
    const latWing = trackMesh(
      makeSculptedEllipsoid(0.068, 0.132, 0.064, muscleMaterials.back, 18),
      'back'
    );
    latWing.position.set(side * 0.158, 0.065, -0.056);
    latWing.rotation.z = side * 0.24;
    latWing.rotation.y = side * 0.35;
    chest.add(latWing);
  }

  // ==================== NECK & HEAD ====================
  const neck = new THREE.Group();
  neck.position.set(0, 0.265, 0.005);
  chest.add(neck);

  const neckMesh = trackMesh(makeCapsuleLimb(0.055, 0.062, 0.1, bodyCoreMat));
  neckMesh.position.set(0, 0.045, 0);
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.set(0, 0.11, 0.01);
  neck.add(head);

  const cranium = trackMesh(makeSculptedEllipsoid(0.086, 0.108, 0.096, bodyCoreMat, 20));
  cranium.position.set(0, 0.065, 0);
  head.add(cranium);

  // Sleek sculpted dark anime-inspired hair cap
  const hairCrown = trackMesh(makeSculptedEllipsoid(0.092, 0.076, 0.102, hairMat, 18));
  hairCrown.position.set(0, 0.102, -0.012);
  head.add(hairCrown);

  // Subtle visor / brow line to clearly indicate front face direction in 3D
  const browBar = trackMesh(makeSculptedEllipsoid(0.055, 0.012, 0.018, jointMat, 12));
  browBar.position.set(0, 0.075, 0.088);
  head.add(browBar);

  // ==================== ARMS (LEFT = +1, RIGHT = -1) ====================
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.235, 0.21, -0.005);
    chest.add(shoulder);

    // #1 SHOULDERS — 3-Head Sculpted Deltoid (Front, Side, Rear)
    const sideDelt = trackMesh(
      makeSculptedEllipsoid(0.064, 0.076, 0.064, muscleMaterials.shoulders, 18),
      'shoulders'
    );
    sideDelt.position.set(side * 0.022, -0.015, 0);
    shoulder.add(sideDelt);

    const frontDelt = trackMesh(
      makeSculptedEllipsoid(0.048, 0.062, 0.048, muscleMaterials.shoulders, 14),
      'shoulders'
    );
    frontDelt.position.set(side * 0.005, -0.018, 0.044);
    shoulder.add(frontDelt);

    const rearDelt = trackMesh(
      makeSculptedEllipsoid(0.048, 0.062, 0.048, muscleMaterials.shoulders, 14),
      'shoulders'
    );
    rearDelt.position.set(side * 0.005, -0.018, -0.046);
    shoulder.add(rearDelt);

    // Upper Arm Core
    const upperArmCore = trackMesh(makeCapsuleLimb(0.046, 0.04, 0.28, bodyCoreMat));
    upperArmCore.position.set(side * 0.012, -0.145, 0);
    shoulder.add(upperArmCore);

    // #4 BICEPS (Front belly + Brachialis outer-lower swell)
    const bicepBelly = trackMesh(
      makeSculptedEllipsoid(0.042, 0.095, 0.045, muscleMaterials.biceps, 16),
      'biceps'
    );
    bicepBelly.position.set(side * 0.012, -0.155, 0.032);
    shoulder.add(bicepBelly);

    const brachialis = trackMesh(
      makeSculptedEllipsoid(0.032, 0.055, 0.034, muscleMaterials.biceps, 12),
      'biceps'
    );
    brachialis.position.set(side * 0.038, -0.205, 0.016);
    shoulder.add(brachialis);

    // #5 TRICEPS (Horseshoe Lateral + Massive Long Head on back of upper arm)
    const tricepLong = trackMesh(
      makeSculptedEllipsoid(0.042, 0.098, 0.048, muscleMaterials.triceps, 16),
      'triceps'
    );
    tricepLong.position.set(side * -0.004, -0.15, -0.034);
    shoulder.add(tricepLong);

    const tricepLat = trackMesh(
      makeSculptedEllipsoid(0.036, 0.075, 0.04, muscleMaterials.triceps, 14),
      'triceps'
    );
    tricepLat.position.set(side * 0.034, -0.145, -0.025);
    shoulder.add(tricepLat);

    // ELBOW JOINT
    const elbow = new THREE.Group();
    elbow.position.set(side * 0.012, -0.285, 0);
    shoulder.add(elbow);

    const elbowCap = trackMesh(makeSculptedEllipsoid(0.038, 0.038, 0.038, jointMat, 12));
    elbow.add(elbowCap);

    // Forearm Core
    const forearmCore = trackMesh(makeCapsuleLimb(0.038, 0.027, 0.25, bodyCoreMat));
    forearmCore.position.set(0, -0.13, 0);
    elbow.add(forearmCore);

    // #6 FOREARMS (Inner Flexors & Outer Extensors/Brachioradialis)
    const forearmFlex = trackMesh(
      makeSculptedEllipsoid(0.036, 0.095, 0.036, muscleMaterials.forearms, 14),
      'forearms'
    );
    forearmFlex.position.set(side * -0.008, -0.095, 0.016);
    elbow.add(forearmFlex);

    const forearmExt = trackMesh(
      makeSculptedEllipsoid(0.038, 0.095, 0.036, muscleMaterials.forearms, 14),
      'forearms'
    );
    forearmExt.position.set(side * 0.014, -0.09, -0.014);
    elbow.add(forearmExt);

    // WRIST & HAND GRIP
    const wrist = new THREE.Group();
    wrist.position.set(0, -0.258, 0);
    elbow.add(wrist);

    const handFist = trackMesh(makeSculptedEllipsoid(0.032, 0.048, 0.036, bodyCoreMat, 12));
    handFist.position.set(0, -0.038, 0.005);
    wrist.add(handFist);

    const handAnchor = new THREE.Object3D();
    handAnchor.position.set(0, -0.048, 0.015);
    wrist.add(handAnchor);

    return { shoulder, elbow, wrist, handAnchor };
  };

  const leftArm = buildArm(1);
  const rightArm = buildArm(-1);

  // ==================== LEGS (LEFT = +1, RIGHT = -1) ====================
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.105, -0.045, 0);
    pelvis.add(hip);

    // Thigh Core
    const thighCore = trackMesh(makeCapsuleLimb(0.072, 0.056, 0.43, bodyCoreMat));
    thighCore.position.set(0, -0.215, 0);
    hip.add(thighCore);

    // Shorts leg cuff
    const shortsLeg = trackMesh(makeCapsuleLimb(0.09, 0.088, 0.18, shortsMat));
    shortsLeg.position.set(0, -0.075, 0.004);
    hip.add(shortsLeg);

    // #9 QUADS — 4-Head Front Thigh (Rectus Femoris + Outer Vastus Lateralis + Teardrop VMO)
    const quadMain = trackMesh(
      makeSculptedEllipsoid(0.068, 0.175, 0.064, muscleMaterials.quads, 18),
      'quads'
    );
    quadMain.position.set(side * 0.008, -0.22, 0.044);
    hip.add(quadMain);

    const quadSweep = trackMesh(
      makeSculptedEllipsoid(0.046, 0.145, 0.052, muscleMaterials.quads, 14),
      'quads'
    );
    quadSweep.position.set(side * 0.048, -0.225, 0.018);
    hip.add(quadSweep);

    const quadVmo = trackMesh(
      makeSculptedEllipsoid(0.036, 0.068, 0.042, muscleMaterials.quads, 12),
      'quads'
    );
    quadVmo.position.set(side * -0.032, -0.34, 0.034);
    hip.add(quadVmo);

    // #10 HAMSTRINGS — Posterior Thigh Belly
    const hamMain = trackMesh(
      makeSculptedEllipsoid(0.064, 0.168, 0.058, muscleMaterials.hamstrings, 18),
      'hamstrings'
    );
    hamMain.position.set(0, -0.225, -0.044);
    hip.add(hamMain);

    // KNEE JOINT
    const knee = new THREE.Group();
    knee.position.set(0, -0.435, 0);
    hip.add(knee);

    const kneeCap = trackMesh(makeSculptedEllipsoid(0.052, 0.05, 0.054, jointMat, 14));
    knee.add(kneeCap);

    // Shin Core
    const shinCore = trackMesh(makeCapsuleLimb(0.048, 0.034, 0.4, bodyCoreMat));
    shinCore.position.set(0, -0.205, 0);
    knee.add(shinCore);

    // #11 CALVES — Diamond Gastrocnemius Twin Heads + Lower Soleus
    const gastroMed = trackMesh(
      makeSculptedEllipsoid(0.042, 0.095, 0.048, muscleMaterials.calves, 14),
      'calves'
    );
    gastroMed.position.set(side * -0.018, -0.145, -0.038);
    knee.add(gastroMed);

    const gastroLat = trackMesh(
      makeSculptedEllipsoid(0.038, 0.088, 0.046, muscleMaterials.calves, 14),
      'calves'
    );
    gastroLat.position.set(side * 0.022, -0.135, -0.036);
    knee.add(gastroLat);

    const soleus = trackMesh(
      makeSculptedEllipsoid(0.042, 0.105, 0.038, muscleMaterials.calves, 14),
      'calves'
    );
    soleus.position.set(0, -0.255, -0.026);
    knee.add(soleus);

    // ANKLE & ATHLETIC FOOT
    const ankle = new THREE.Group();
    ankle.position.set(0, -0.405, 0);
    knee.add(ankle);

    const foot = trackMesh(makeSculptedEllipsoid(0.048, 0.032, 0.112, shoeMat, 14));
    foot.position.set(0, -0.015, 0.045);
    ankle.add(foot);

    const sole = trackMesh(makeSculptedEllipsoid(0.05, 0.012, 0.115, shoeAccentMat, 12));
    sole.position.set(0, -0.036, 0.045);
    ankle.add(sole);

    return { hip, knee, ankle };
  };

  const leftLeg = buildLeg(1);
  const rightLeg = buildLeg(-1);

  const joints: HumanoidJoints = {
    root,
    pelvis,
    spine,
    chest,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    leftWrist: leftArm.wrist,
    leftHandAnchor: leftArm.handAnchor,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    rightWrist: rightArm.wrist,
    rightHandAnchor: rightArm.handAnchor,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    leftAnkle: leftLeg.ankle,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    rightAnkle: rightLeg.ankle,
  };

  const resetPose = () => {
    root.position.set(0, 0, 0);
    root.rotation.set(0, 0, 0);
    pelvis.position.set(0, 0.93, 0);
    pelvis.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);

    // Natural heroic athletic standing posture
    joints.leftShoulder.rotation.set(0, 0, 0.1);
    joints.rightShoulder.rotation.set(0, 0, -0.1);
    joints.leftElbow.rotation.set(-0.08, 0, 0);
    joints.rightElbow.rotation.set(-0.08, 0, 0);
    joints.leftWrist.rotation.set(0, 0, 0);
    joints.rightWrist.rotation.set(0, 0, 0);

    joints.leftHip.rotation.set(0, 0, 0.03);
    joints.rightHip.rotation.set(0, 0, -0.03);
    joints.leftKnee.rotation.set(0.04, 0, 0);
    joints.rightKnee.rotation.set(0.04, 0, 0);
    joints.leftAnkle.rotation.set(0, 0, 0);
    joints.rightAnkle.rotation.set(0, 0, 0);
  };

  resetPose();

  const setMuscleVisual = (
    id: MuscleGroupId,
    colorHex: string,
    emissiveHex: string,
    emissiveIntensity: number,
    opacity: number = 0.94,
    scalePulse: number = 1
  ) => {
    const mat = muscleMaterials[id];
    if (!mat) return;
    mat.color.set(colorHex);
    mat.emissive.set(emissiveHex);
    mat.emissiveIntensity = emissiveIntensity;
    mat.opacity = opacity;
    const meshes = muscleMeshes[id];
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].scale.setScalar(scalePulse);
    }
  };

  const dispose = () => {
    for (const g of ownedGeometries) g.dispose();
    for (const m of ownedMaterials) m.dispose();
  };

  return {
    joints,
    muscleMeshes,
    muscleMaterials,
    allPickableMeshes,
    resetPose,
    setMuscleVisual,
    dispose,
  };
}

/**
 * Adds clean studio 3-point lighting + subtle cyber-athletic circular pedestal grid
 * matching the dark obsidian + glowing anatomy look from the video.
 */
export function buildFitness3DStudioStage(scene: THREE.Scene): { dispose: () => void } {
  const disposables: Array<{ dispose: () => void }> = [];

  const ambient = new THREE.AmbientLight(0xcbd5e1, 0.72);
  scene.add(ambient);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.55);
  keyLight.position.set(2.4, 4.2, 3.2);
  scene.add(keyLight);

  const rimCool = new THREE.DirectionalLight(0x38bdf8, 0.95);
  rimCool.position.set(-2.6, 2.8, -2.6);
  scene.add(rimCool);

  const rimWarm = new THREE.DirectionalLight(0xff9f43, 0.55);
  rimWarm.position.set(2.2, 1.4, -2.4);
  scene.add(rimWarm);

  // Sleek circular glowing stage floor pedestal
  const floorGeo = new THREE.CircleGeometry(1.45, 48);
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    roughness: 0.72,
    metalness: 0.3,
  });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.005;
  scene.add(floor);
  disposables.push(floorGeo, floorMat);

  // Outer glowing hologram ring
  const ringGeo = new THREE.RingGeometry(1.18, 1.22, 64);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.32,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.002;
  scene.add(ring);
  disposables.push(ringGeo, ringMat);

  const innerRingGeo = new THREE.RingGeometry(0.68, 0.7, 48);
  const innerRingMat = new THREE.MeshBasicMaterial({
    color: 0xff9f43,
    transparent: true,
    opacity: 0.22,
    side: THREE.DoubleSide,
  });
  const innerRing = new THREE.Mesh(innerRingGeo, innerRingMat);
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.003;
  scene.add(innerRing);
  disposables.push(innerRingGeo, innerRingMat);

  const grid = new THREE.GridHelper(3.2, 14, 0x334155, 0x1e293b);
  grid.position.y = -0.002;
  scene.add(grid);
  disposables.push(grid.geometry, grid.material as THREE.Material);

  return {
    dispose: () => {
      for (const d of disposables) {
        if (d && typeof d.dispose === 'function') d.dispose();
      }
    },
  };
}
