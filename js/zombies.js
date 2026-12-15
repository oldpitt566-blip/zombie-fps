import * as THREE from "three";
import { resolveCircleObstacles } from "./world.js";

const ZOMBIE_TYPES = {
  walker: {
    label: "行屍",
    hp: 100,
    limbHp: 28,
    speed: 2.55,
    damage: 14,
    attackRange: 1.55,
    attackCooldown: 1.05,
    score: 100,
    radius: 0.45,
    hpBarY: 2.25,
    bloodColor: 0x990b15,
    limbMatKey: "walkerCoat",
    legMatKey: "walkerPants",
  },
  runner: {
    label: "瘦長獵手",
    hp: 75,
    limbHp: 24,
    speed: 4.65,
    damage: 11,
    attackRange: 1.48,
    attackCooldown: 0.76,
    score: 145,
    radius: 0.38,
    hpBarY: 1.98,
    bloodColor: 0xb00f1c,
    limbMatKey: "runnerSkin",
    legMatKey: "runnerSkin",
  },
  bloater: {
    label: "膨脹毒囊屍",
    hp: 125,
    limbHp: 38,
    speed: 1.95,
    damage: 20,
    attackRange: 1.85,
    attackCooldown: 1.25,
    score: 190,
    radius: 0.62,
    hpBarY: 2.38,
    bloodColor: 0x4be34b,
    limbMatKey: "bloaterSkin",
    legMatKey: "bloaterPants",
    explosive: true,
  },
  brute: {
    label: "重甲巨屍",
    hp: 280,
    limbHp: 68,
    speed: 1.88,
    damage: 26,
    attackRange: 1.95,
    attackCooldown: 1.35,
    score: 270,
    radius: 0.68,
    hpBarY: 2.85,
    bloodColor: 0x7c0810,
    limbMatKey: "bruteArmor",
    legMatKey: "brutePants",
  },
};

const LIMB_LABELS = {
  leftArm: "左臂",
  rightArm: "右臂",
  leftLeg: "左腿",
  rightLeg: "右腿",
};

// Shared material library (eliminates hundreds of duplicate WebGL materials & shader switches!)
const SHARED_MATS = {
  walkerSkin: new THREE.MeshStandardMaterial({ color: 0x5d705a, roughness: 0.86 }),
  walkerCoat: new THREE.MeshStandardMaterial({ color: 0x38322f, roughness: 0.92 }),
  walkerPants: new THREE.MeshStandardMaterial({ color: 0x20252d, roughness: 0.92 }),
  walkerEye: new THREE.MeshBasicMaterial({ color: 0x9bff4f }),

  runnerSkin: new THREE.MeshStandardMaterial({ color: 0x6b4f4e, roughness: 0.78 }),
  runnerFlesh: new THREE.MeshStandardMaterial({ color: 0x4f171b, roughness: 0.85 }),
  runnerClaw: new THREE.MeshStandardMaterial({ color: 0x1a1517, roughness: 0.45, metalness: 0.3 }),
  runnerEye: new THREE.MeshBasicMaterial({ color: 0xff2a44 }),

  bloaterSkin: new THREE.MeshStandardMaterial({ color: 0x4b5c42, roughness: 0.72 }),
  bloaterSac: new THREE.MeshStandardMaterial({
    color: 0x62f556,
    emissive: 0x33e03f,
    emissiveIntensity: 0.85,
    roughness: 0.3,
  }),
  bloaterPants: new THREE.MeshStandardMaterial({ color: 0x252b22, roughness: 0.9 }),
  bloaterEye: new THREE.MeshBasicMaterial({ color: 0xbaff59 }),
  bloaterHalo: new THREE.MeshBasicMaterial({
    color: 0x4eff5e,
    transparent: true,
    opacity: 0.16,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),

  bruteSkin: new THREE.MeshStandardMaterial({ color: 0x444f4c, roughness: 0.82 }),
  bruteArmor: new THREE.MeshStandardMaterial({ color: 0x262c36, roughness: 0.46, metalness: 0.7 }),
  bruteRust: new THREE.MeshStandardMaterial({ color: 0x5c2e1f, roughness: 0.75, metalness: 0.4 }),
  brutePants: new THREE.MeshStandardMaterial({ color: 0x191d24, roughness: 0.9 }),
  bruteEye: new THREE.MeshBasicMaterial({ color: 0xffa726 }),

  bone: new THREE.MeshStandardMaterial({ color: 0xddd4bc, roughness: 0.65 }),
  stumpBlood: new THREE.MeshStandardMaterial({
    color: 0x8f0812,
    emissive: 0x3b0307,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  }),
  stumpAcid: new THREE.MeshStandardMaterial({
    color: 0x2cd43a,
    emissive: 0x1e8f27,
    emissiveIntensity: 0.45,
    roughness: 0.3,
  }),
  hitFlashBlood: new THREE.MeshStandardMaterial({
    color: 0xaa2828,
    emissive: 0x771010,
    emissiveIntensity: 0.8,
    roughness: 0.6,
  }),
  hitFlashAcid: new THREE.MeshStandardMaterial({
    color: 0x8eff88,
    emissive: 0x4be34b,
    emissiveIntensity: 0.9,
    roughness: 0.4,
  }),

  bloodDrop: new THREE.MeshBasicMaterial({ color: 0xb00c18 }),
  acidDrop: new THREE.MeshBasicMaterial({ color: 0x4be34b }),
  hpBg: new THREE.MeshBasicMaterial({ color: 0x0b0d12, transparent: true, opacity: 0.78, side: THREE.DoubleSide }),
  hpHigh: new THREE.MeshBasicMaterial({ color: 0xf5b942, side: THREE.DoubleSide }),
  hpLow: new THREE.MeshBasicMaterial({ color: 0xff3b4e, side: THREE.DoubleSide }),

  medBox: new THREE.MeshStandardMaterial({ color: 0xdff7ea, emissive: 0x3ddc84, emissiveIntensity: 0.45, roughness: 0.45 }),
  ammoBox: new THREE.MeshStandardMaterial({ color: 0x453c27, emissive: 0xf5b942, emissiveIntensity: 0.45, roughness: 0.45 }),
  medStripe: new THREE.MeshBasicMaterial({ color: 0x3ddc84 }),
  ammoStripe: new THREE.MeshBasicMaterial({ color: 0xf5b942 }),
  medGlow: new THREE.MeshBasicMaterial({ color: 0x3ddc84, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }),
  ammoGlow: new THREE.MeshBasicMaterial({ color: 0xf5b942, transparent: true, opacity: 0.32, blending: THREE.AdditiveBlending, depthWrite: false }),
};

const SHARED_GEOS = {
  hpBg: new THREE.PlaneGeometry(0.82, 0.1),
  hpFill: (() => {
    const g = new THREE.PlaneGeometry(0.76, 0.06);
    g.translate(0.38, 0, 0);
    return g;
  })(),
  stumpSphere: new THREE.SphereGeometry(1, 6, 5),
  stumpBone: new THREE.CylinderGeometry(0.34, 0.38, 1.35, 5),
  pickupBox: new THREE.BoxGeometry(0.46, 0.34, 0.36),
  pickupBar1: new THREE.BoxGeometry(0.24, 0.06, 0.38),
  pickupBar2: new THREE.BoxGeometry(0.06, 0.22, 0.38),
  pickupRing: new THREE.RingGeometry(0.28, 0.58, 12),
  explosionSphere: new THREE.SphereGeometry(0.6, 10, 8),
  palmBox: new THREE.BoxGeometry(1, 1, 1),
  fingerBox: new THREE.BoxGeometry(1, 1, 1),
};

function createBloodSplatterTexture(hexColor = "#6e090f") {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");

  ctx.clearRect(0, 0, 128, 128);
  ctx.fillStyle = hexColor;
  ctx.beginPath();
  ctx.arc(64, 64, 24, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 14; i++) {
    const angle = Math.random() * Math.PI * 2;
    const dist = 12 + Math.random() * 34;
    ctx.beginPath();
    ctx.arc(64 + Math.cos(angle) * dist, 64 + Math.sin(angle) * dist, 4 + Math.random() * 11, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createWoundTexture(isAcid = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 96;
  canvas.height = 96;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 96, 96);

  const outer = ctx.createRadialGradient(48, 44, 6, 48, 48, 40);
  outer.addColorStop(0, isAcid ? "rgba(25, 130, 35, 0.96)" : "rgba(130, 6, 12, 0.96)");
  outer.addColorStop(0.5, isAcid ? "rgba(65, 225, 70, 0.85)" : "rgba(165, 14, 22, 0.82)");
  outer.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(48, 46, 40, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isAcid ? "rgba(55, 210, 65, 0.85)" : "rgba(120, 8, 14, 0.9)";
  for (let i = 0; i < 4; i++) {
    const dx = 34 + i * 9 + (Math.random() - 0.5) * 4;
    const len = 18 + Math.random() * 22;
    ctx.fillRect(dx, 46, 4.5, len);
  }

  ctx.fillStyle = isAcid ? "#0e2b11" : "#220205";
  ctx.beginPath();
  ctx.arc(48, 44, 12, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = isAcid ? "#8dff8a" : "#ff1f33";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(48, 44, 13, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSlashWoundTexture(isAcid = false) {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, 160, 64);

  ctx.save();
  ctx.translate(80, 32);
  ctx.rotate(-0.14);

  const glowGrad = ctx.createLinearGradient(-72, 0, 72, 0);
  const midColor = isAcid ? "rgba(55, 220, 65, 0.9)" : "rgba(175, 10, 20, 0.92)";
  const edgeColor = isAcid ? "rgba(35, 150, 45, 0)" : "rgba(110, 5, 12, 0)";
  glowGrad.addColorStop(0, edgeColor);
  glowGrad.addColorStop(0.2, midColor);
  glowGrad.addColorStop(0.5, midColor);
  glowGrad.addColorStop(0.8, midColor);
  glowGrad.addColorStop(1, edgeColor);

  ctx.fillStyle = glowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 0, 70, 14, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isAcid ? "rgba(50, 205, 60, 0.85)" : "rgba(135, 8, 16, 0.88)";
  for (let x = -46; x <= 46; x += 15) {
    const h = 10 + Math.random() * 18;
    ctx.fillRect(x, 4, 3.5, h);
  }

  ctx.fillStyle = isAcid ? "#0c2b10" : "#1f0104";
  ctx.beginPath();
  ctx.moveTo(-66, 0);
  ctx.quadraticCurveTo(0, -10, 66, 0);
  ctx.quadraticCurveTo(0, 10, -66, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = isAcid ? "#8eff8a" : "#ff2035";
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.restore();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Build a 3D zombie hand (palm + thumb + 4 articulated fingers that curl & grasp!)
 */
function buildZombieHand(skinMat, clawMat, reg, part, scale = 1.0, longClaws = false) {
  const handGroup = new THREE.Group();

  const palm = reg(new THREE.Mesh(SHARED_GEOS.palmBox, skinMat), part);
  palm.scale.set(0.11 * scale, 0.045 * scale, 0.12 * scale);
  handGroup.add(palm);

  const thumb = new THREE.Mesh(SHARED_GEOS.fingerBox, clawMat || skinMat);
  const sideSign = part === "leftArm" ? 1 : -1;
  thumb.scale.set(0.024 * scale, 0.024 * scale, 0.08 * scale);
  thumb.position.set(sideSign * 0.062 * scale, -0.01 * scale, 0.03 * scale);
  thumb.rotation.y = sideSign * 0.65;
  handGroup.add(thumb);

  const fingersPivot = new THREE.Group();
  fingersPivot.position.set(0, 0, 0.055 * scale);
  handGroup.add(fingersPivot);

  const fLen = (longClaws ? 0.17 : 0.105) * scale;
  const fThick = (longClaws ? 0.02 : 0.022) * scale;
  const xs = [-0.04, -0.014, 0.014, 0.04];

  for (let i = 0; i < 4; i++) {
    const f = new THREE.Mesh(SHARED_GEOS.fingerBox, clawMat || skinMat);
    const lenMult = i === 1 || i === 2 ? 1.12 : 0.92;
    f.scale.set(fThick, fThick, fLen * lenMult);
    f.position.set(xs[i] * scale, -0.012 * scale, fLen * lenMult * 0.45);
    f.rotation.x = 0.25;
    fingersPivot.add(f);
  }

  return { handGroup, fingersPivot };
}

function createBloodyStump(radius = 0.08, isAcid = false) {
  const group = new THREE.Group();
  const flesh = new THREE.Mesh(SHARED_GEOS.stumpSphere, isAcid ? SHARED_MATS.stumpAcid : SHARED_MATS.stumpBlood);
  flesh.scale.set(radius * 1.05, radius * 0.72, radius * 1.05);
  group.add(flesh);

  const bone = new THREE.Mesh(SHARED_GEOS.stumpBone, SHARED_MATS.bone);
  bone.scale.setScalar(radius);
  bone.position.y = radius * 0.45;
  group.add(bone);

  group.visible = false;
  return group;
}

function createHpBar(yPos) {
  const group = new THREE.Group();
  group.position.set(0, yPos, 0);
  group.visible = false;

  const bg = new THREE.Mesh(SHARED_GEOS.hpBg, SHARED_MATS.hpBg);
  group.add(bg);

  const fill = new THREE.Mesh(SHARED_GEOS.hpFill, SHARED_MATS.hpHigh);
  fill.position.set(-0.38, 0, 0.004);
  group.add(fill);

  return { group, fill };
}

function attachStumpsToModel(torsoPivot, bodyPivot, coords, isAcid = false) {
  const headStump = createBloodyStump(coords.headR, isAcid);
  headStump.position.copy(coords.headPos);
  torsoPivot.add(headStump);

  const leftArmStump = createBloodyStump(coords.armR, isAcid);
  leftArmStump.position.copy(coords.leftArmPos);
  leftArmStump.rotation.z = Math.PI / 2;
  torsoPivot.add(leftArmStump);

  const rightArmStump = createBloodyStump(coords.armR, isAcid);
  rightArmStump.position.copy(coords.rightArmPos);
  rightArmStump.rotation.z = -Math.PI / 2;
  torsoPivot.add(rightArmStump);

  const leftLegStump = createBloodyStump(coords.legR, isAcid);
  leftLegStump.position.copy(coords.leftLegPos);
  leftLegStump.rotation.x = Math.PI;
  bodyPivot.add(leftLegStump);

  const rightLegStump = createBloodyStump(coords.legR, isAcid);
  rightLegStump.position.copy(coords.rightLegPos);
  rightLegStump.rotation.x = Math.PI;
  bodyPivot.add(rightLegStump);

  return {
    head: headStump,
    leftArm: leftArmStump,
    rightArm: rightArmStump,
    leftLeg: leftLegStump,
    rightLeg: rightLegStump,
  };
}

function makePartRegistry(zombieRef) {
  const hitMeshes = [];
  const byPart = { head: [], body: [], leftArm: [], rightArm: [], leftLeg: [], rightLeg: [] };
  const flashTargets = [];
  const reg = (mesh, part) => {
    mesh.userData = { zombie: zombieRef, part, origMat: mesh.material };
    hitMeshes.push(mesh);
    flashTargets.push(mesh);
    if (byPart[part]) byPart[part].push(mesh);
    return mesh;
  };
  return { hitMeshes, byPart, flashTargets, reg };
}

function buildWalkerModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.85, 0);
  torsoPivot.rotation.x = 0.22;
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.62, 0.28), SHARED_MATS.walkerCoat), "body");
  chest.position.set(0, 0.36, 0);
  torsoPivot.add(chest);

  const ribPatch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.04), SHARED_MATS.bone);
  ribPatch.position.set(0.05, 0.34, 0.14);
  torsoPivot.add(ribPatch);

  const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.05), SHARED_MATS.walkerCoat);
  flapL.position.set(-0.16, 0.0, -0.14);
  flapL.rotation.x = -0.18;
  torsoPivot.add(flapL);

  const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.05), SHARED_MATS.walkerCoat);
  flapR.position.set(0.16, 0.02, -0.14);
  flapR.rotation.x = -0.1;
  torsoPivot.add(flapR);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.08);
  headGroup.rotation.z = 0.14;
  torsoPivot.add(headGroup);

  const cranium = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.22, 0), SHARED_MATS.walkerSkin), "head");
  cranium.scale.set(0.92, 1.05, 0.96);
  headGroup.add(cranium);

  const jaw = reg(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.16), SHARED_MATS.walkerSkin), "head");
  jaw.position.set(0, -0.16, 0.06);
  headGroup.add(jaw);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.03), SHARED_MATS.walkerEye);
  eyeL.position.set(-0.075, 0.03, 0.18);
  headGroup.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.075;
  headGroup.add(eyeR);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.34, 0.58, 0.04);
  torsoPivot.add(leftArmPivot);
  const lUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.36, 6), SHARED_MATS.walkerCoat), "leftArm");
  lUpper.position.set(0, -0.14, 0.14);
  lUpper.rotation.x = -1.0;
  leftArmPivot.add(lUpper);
  const lFore = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.34, 6), SHARED_MATS.walkerSkin), "leftArm");
  lFore.position.set(0, -0.24, 0.42);
  lFore.rotation.x = -1.45;
  leftArmPivot.add(lFore);
  const lHand = buildZombieHand(SHARED_MATS.walkerSkin, null, reg, "leftArm", 1.0, false);
  lHand.handGroup.position.set(0, -0.25, 0.6);
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.34, 0.54, 0.04);
  torsoPivot.add(rightArmPivot);
  const rUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.062, 0.36, 6), SHARED_MATS.walkerCoat), "rightArm");
  rUpper.position.set(0, -0.18, 0.12);
  rUpper.rotation.x = -0.82;
  rightArmPivot.add(rUpper);
  const rFore = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.34, 6), SHARED_MATS.walkerSkin), "rightArm");
  rFore.position.set(0, -0.34, 0.36);
  rFore.rotation.x = -1.2;
  rightArmPivot.add(rFore);
  const rHand = buildZombieHand(SHARED_MATS.walkerSkin, null, reg, "rightArm", 1.0, false);
  rHand.handGroup.position.set(0, -0.39, 0.54);
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.84, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.84, 6), SHARED_MATS.walkerPants), "leftLeg");
  lLeg.position.y = -0.42;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.84, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.078, 0.84, 6), SHARED_MATS.walkerPants), "rightLeg");
  rLeg.position.y = -0.42;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.68, 0.04), headR: 0.1,
    leftArmPos: new THREE.Vector3(-0.31, 0.56, 0.02), rightArmPos: new THREE.Vector3(0.31, 0.54, 0.02), armR: 0.08,
    leftLegPos: new THREE.Vector3(-0.15, 0.82, 0), rightLegPos: new THREE.Vector3(0.15, 0.82, 0), legR: 0.095,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      leftFingers: lHand.fingersPivot,
      rightFingers: rHand.fingersPivot,
    },
  };
}

function buildRunnerModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.82, 0);
  torsoPivot.rotation.x = 0.56;
  bodyPivot.add(torsoPivot);

  const torso = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.13, 0.68, 6), SHARED_MATS.runnerFlesh), "body");
  torso.position.set(0, 0.34, 0);
  torsoPivot.add(torso);

  for (let i = 0; i < 4; i++) {
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.16, 4), SHARED_MATS.runnerSkin);
    spike.position.set(0, 0.16 + i * 0.14, -0.17);
    spike.rotation.x = -1.25;
    torsoPivot.add(spike);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.76, 0.12);
  headGroup.rotation.x = -0.35;
  torsoPivot.add(headGroup);

  const head = reg(new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.38, 6), SHARED_MATS.runnerSkin), "head");
  head.rotation.x = Math.PI * 0.42;
  headGroup.add(head);

  const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.03, 0.03), SHARED_MATS.runnerEye);
  eyeL.position.set(-0.065, 0.04, 0.13);
  eyeL.rotation.z = -0.25;
  headGroup.add(eyeL);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.065;
  eyeR.rotation.z = 0.25;
  headGroup.add(eyeR);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.24, 0.58, 0.04);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.64, 5), SHARED_MATS.runnerSkin), "leftArm");
  lArm.position.set(-0.03, -0.26, 0.2);
  lArm.rotation.x = -0.7;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.runnerSkin, SHARED_MATS.runnerClaw, reg, "leftArm", 0.95, true);
  lHand.handGroup.position.set(-0.04, -0.49, 0.41);
  lHand.handGroup.rotation.x = 0.5;
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.24, 0.58, 0.04);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.64, 5), SHARED_MATS.runnerSkin), "rightArm");
  rArm.position.set(0.03, -0.26, 0.2);
  rArm.rotation.x = -0.7;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.runnerSkin, SHARED_MATS.runnerClaw, reg, "rightArm", 0.95, true);
  rHand.handGroup.position.set(0.04, -0.49, 0.41);
  rHand.handGroup.rotation.x = 0.5;
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.13, 0.82, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.84, 5), SHARED_MATS.runnerSkin), "leftLeg");
  lLeg.position.y = -0.42;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.13, 0.82, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.056, 0.84, 5), SHARED_MATS.runnerSkin), "rightLeg");
  rLeg.position.y = -0.42;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.68, 0.06), headR: 0.09,
    leftArmPos: new THREE.Vector3(-0.22, 0.58, 0.03), rightArmPos: new THREE.Vector3(0.22, 0.58, 0.03), armR: 0.068,
    leftLegPos: new THREE.Vector3(-0.13, 0.8, 0), rightLegPos: new THREE.Vector3(0.13, 0.8, 0), legR: 0.078,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      leftFingers: lHand.fingersPivot,
      rightFingers: rHand.fingersPivot,
    },
  };
}

function buildBloaterModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.72, 0);
  bodyPivot.add(torsoPivot);

  const belly = reg(new THREE.Mesh(new THREE.SphereGeometry(0.56, 9, 8), SHARED_MATS.bloaterSkin), "body");
  belly.scale.set(1.05, 1.08, 1.0);
  belly.position.set(0, 0.48, 0.08);
  torsoPivot.add(belly);

  const sacCoords = [
    [0.24, 0.52, 0.44, 0.2],
    [-0.22, 0.36, 0.42, 0.17],
    [0.02, 0.72, 0.46, 0.16],
    [-0.36, 0.66, -0.18, 0.22],
    [0.34, 0.42, -0.26, 0.19],
  ];
  const sacs = [];
  for (const [sx, sy, sz, sr] of sacCoords) {
    const sac = reg(new THREE.Mesh(new THREE.SphereGeometry(sr, 7, 6), SHARED_MATS.bloaterSac), "body");
    sac.position.set(sx, sy, sz);
    torsoPivot.add(sac);
    sacs.push(sac);
  }

  // Zero-light-cost glowing toxic aura halo (replaces dynamic PointLight to eliminate shader stutters!)
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.86, 8, 6), SHARED_MATS.bloaterHalo);
  halo.position.set(0, 0.54, 0.08);
  torsoPivot.add(halo);

  const headGroup = new THREE.Group();
  headGroup.position.set(0.06, 1.18, 0.12);
  torsoPivot.add(headGroup);

  const head = reg(new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), SHARED_MATS.bloaterSkin), "head");
  head.scale.set(1.12, 0.94, 1.0);
  headGroup.add(head);

  const eyeOffsets = [[-0.08, 0.04, 0.2], [0.08, 0.02, 0.2], [0.0, 0.12, 0.19]];
  for (const [ex, ey, ez] of eyeOffsets) {
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.03), SHARED_MATS.bloaterEye);
    eye.position.set(ex, ey, ez);
    headGroup.add(eye);
  }

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.52, 0.72, 0.04);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.48, 6), SHARED_MATS.bloaterSkin), "leftArm");
  lArm.position.set(-0.04, -0.18, 0.16);
  lArm.rotation.x = -0.8;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.bloaterSkin, SHARED_MATS.bloaterSac, reg, "leftArm", 1.15, false);
  lHand.handGroup.position.set(-0.05, -0.36, 0.34);
  lHand.handGroup.rotation.x = 0.35;
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.52, 0.72, 0.04);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.08, 0.48, 6), SHARED_MATS.bloaterSkin), "rightArm");
  rArm.position.set(0.04, -0.18, 0.16);
  rArm.rotation.x = -0.8;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.bloaterSkin, SHARED_MATS.bloaterSac, reg, "rightArm", 1.15, false);
  rHand.handGroup.position.set(0.05, -0.36, 0.34);
  rHand.handGroup.rotation.x = 0.35;
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.22, 0.72, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.72, 6), SHARED_MATS.bloaterPants), "leftLeg");
  lLeg.position.y = -0.36;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.22, 0.72, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.72, 6), SHARED_MATS.bloaterPants), "rightLeg");
  rLeg.position.y = -0.36;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(
    torsoPivot,
    bodyPivot,
    {
      headPos: new THREE.Vector3(0.05, 1.0, 0.1), headR: 0.13,
      leftArmPos: new THREE.Vector3(-0.48, 0.72, 0.04), rightArmPos: new THREE.Vector3(0.48, 0.72, 0.04), armR: 0.095,
      leftLegPos: new THREE.Vector3(-0.22, 0.7, 0), rightLegPos: new THREE.Vector3(0.22, 0.7, 0), legR: 0.125,
    },
    true
  );

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      sacs,
      leftFingers: lHand.fingersPivot,
      rightFingers: rHand.fingersPivot,
    },
  };
}

function buildBruteModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.02, 0);
  torsoPivot.rotation.x = 0.12;
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.38, 1.05, 7), SHARED_MATS.bruteArmor), "body");
  chest.scale.set(1.18, 1, 0.72);
  chest.position.set(0, 0.56, 0);
  torsoPivot.add(chest);

  const pauldronL = reg(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.48), SHARED_MATS.bruteArmor), "body");
  pauldronL.position.set(-0.62, 0.96, 0);
  pauldronL.rotation.z = 0.25;
  torsoPivot.add(pauldronL);

  const pauldronR = reg(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.48), SHARED_MATS.bruteRust), "body");
  pauldronR.position.set(0.62, 0.96, 0);
  pauldronR.rotation.z = -0.25;
  torsoPivot.add(pauldronR);

  const rebar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.65, 5), SHARED_MATS.bruteRust);
  rebar.position.set(0.7, 1.24, -0.08);
  rebar.rotation.z = -0.45;
  torsoPivot.add(rebar);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.24, 0.14);
  torsoPivot.add(headGroup);

  const head = reg(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), SHARED_MATS.bruteSkin), "head");
  headGroup.add(head);

  const helmet = reg(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, 0.46), SHARED_MATS.bruteArmor), "head");
  helmet.position.set(0, 0.14, -0.02);
  headGroup.add(helmet);

  const visorGlowL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.04), SHARED_MATS.bruteEye);
  visorGlowL.position.set(-0.1, 0.02, 0.21);
  headGroup.add(visorGlowL);
  const visorGlowR = visorGlowL.clone();
  visorGlowR.position.x = 0.1;
  headGroup.add(visorGlowR);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.68, 0.86, 0.04);
  torsoPivot.add(leftArmPivot);
  const lUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 6), SHARED_MATS.bruteSkin), "leftArm");
  lUpper.position.set(0, -0.24, 0.08);
  lUpper.rotation.x = -0.35;
  leftArmPivot.add(lUpper);
  const lFist = reg(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.3), SHARED_MATS.bruteArmor), "leftArm");
  lFist.position.set(0, -0.62, 0.24);
  lFist.rotation.x = -0.45;
  leftArmPivot.add(lFist);
  const lHand = buildZombieHand(SHARED_MATS.bruteSkin, SHARED_MATS.bruteArmor, reg, "leftArm", 1.75, false);
  lHand.handGroup.position.set(0, -0.86, 0.36);
  lHand.handGroup.rotation.x = 0.75;
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.68, 0.86, 0.04);
  torsoPivot.add(rightArmPivot);
  const rUpper = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.56, 6), SHARED_MATS.bruteSkin), "rightArm");
  rUpper.position.set(0, -0.24, 0.08);
  rUpper.rotation.x = -0.35;
  rightArmPivot.add(rUpper);
  const rFist = reg(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.46, 0.3), SHARED_MATS.bruteArmor), "rightArm");
  rFist.position.set(0, -0.62, 0.24);
  rFist.rotation.x = -0.45;
  rightArmPivot.add(rFist);
  const rHand = buildZombieHand(SHARED_MATS.bruteSkin, SHARED_MATS.bruteArmor, reg, "rightArm", 1.75, false);
  rHand.handGroup.position.set(0, -0.86, 0.36);
  rHand.handGroup.rotation.x = 0.75;
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.24, 1.02, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.02, 0.32), SHARED_MATS.brutePants), "leftLeg");
  lLeg.position.y = -0.51;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.24, 1.02, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.02, 0.32), SHARED_MATS.brutePants), "rightLeg");
  rLeg.position.y = -0.51;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 1.08, 0.1), headR: 0.16,
    leftArmPos: new THREE.Vector3(-0.62, 0.84, 0.04), rightArmPos: new THREE.Vector3(0.62, 0.84, 0.04), armR: 0.14,
    leftLegPos: new THREE.Vector3(-0.24, 1.0, 0), rightLegPos: new THREE.Vector3(0.24, 1.0, 0), legR: 0.15,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot,
      headGroup,
      leftArmPivot,
      rightArmPivot,
      leftLegPivot,
      rightLegPivot,
      leftFingers: lHand.fingersPivot,
      rightFingers: rHand.fingersPivot,
    },
  };
}

function createZombieModel(typeKey, zombieRef) {
  switch (typeKey) {
    case "runner":
      return buildRunnerModel(zombieRef);
    case "bloater":
      return buildBloaterModel(zombieRef);
    case "brute":
      return buildBruteModel(zombieRef);
    case "walker":
    default:
      return buildWalkerModel(zombieRef);
  }
}

function createPickupMesh(kind) {
  const group = new THREE.Group();
  const isMed = kind === "medkit";

  const box = new THREE.Mesh(SHARED_GEOS.pickupBox, isMed ? SHARED_MATS.medBox : SHARED_MATS.ammoBox);
  group.add(box);

  const stripeMat = isMed ? SHARED_MATS.medStripe : SHARED_MATS.ammoStripe;
  group.add(new THREE.Mesh(SHARED_GEOS.pickupBar1, stripeMat));
  if (isMed) group.add(new THREE.Mesh(SHARED_GEOS.pickupBar2, stripeMat));

  // Glowing floor halo ring instead of expensive dynamic PointLight
  const halo = new THREE.Mesh(SHARED_GEOS.pickupRing, isMed ? SHARED_MATS.medGlow : SHARED_MATS.ammoGlow);
  halo.rotation.x = -Math.PI / 2;
  halo.position.y = -0.38;
  group.add(halo);

  return group;
}

export class ZombieManager {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.zombies = [];
    this.pickups = [];
    this.groundDecals = [];
    this.explosionBursts = [];
    this.goreDebris = [];
    this.bloodDrops = [];

    // Pre-created shared decal & wound materials (ZERO allocations per shot!)
    this.bloodDecalMat = new THREE.MeshBasicMaterial({
      map: createBloodSplatterTexture("#6d080e"),
      transparent: true,
      opacity: 0.8,
      depthWrite: false,
    });
    this.acidDecalMat = new THREE.MeshBasicMaterial({
      map: createBloodSplatterTexture("#38c93e"),
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    this.woundBloodMat = new THREE.MeshBasicMaterial({
      map: createWoundTexture(false),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    });
    this.woundAcidMat = new THREE.MeshBasicMaterial({
      map: createWoundTexture(true),
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      side: THREE.DoubleSide,
    });
    this.slashBloodMat = new THREE.MeshBasicMaterial({
      map: createSlashWoundTexture(false),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      side: THREE.DoubleSide,
    });
    this.slashAcidMat = new THREE.MeshBasicMaterial({
      map: createSlashWoundTexture(true),
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -5,
      side: THREE.DoubleSide,
    });

    this.decalGeo = new THREE.PlaneGeometry(1, 1);
    this.woundGeo = new THREE.PlaneGeometry(0.26, 0.26);
    this.slashWoundGeo = new THREE.PlaneGeometry(0.56, 0.22);
    this.goreChunkGeo = new THREE.DodecahedronGeometry(0.085, 0);
    this.bloodDropGeo = new THREE.SphereGeometry(0.036, 4, 4);
    this.severedLimbGeo = new THREE.CylinderGeometry(1, 0.82, 1, 6);
    this.severedCapGeo = new THREE.SphereGeometry(1, 5, 4);

    // Single permanent explosion flash light (intensity 0 when idle -> NEVER triggers shader recompile!)
    this.explosionLight = new THREE.PointLight(0x52ff60, 0, 14, 1.6);
    this.explosionLight.position.set(0, -20, 0);
    this.scene.add(this.explosionLight);

    this._tmpVec = new THREE.Vector3();
    this._hitMeshesCache = [];

    this.wave = 1;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.waveCooldown = 0;
    this.groanTimer = 2.5;
  }

  reset() {
    for (const z of this.zombies) this.scene.remove(z.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const d of this.groundDecals) this.scene.remove(d.mesh);
    for (const b of this.explosionBursts) {
      this.scene.remove(b.mesh);
      b.mesh.material.dispose();
    }
    for (const g of this.goreDebris) this.scene.remove(g.mesh);
    for (const bd of this.bloodDrops) this.scene.remove(bd.mesh);

    this.zombies.length = 0;
    this.pickups.length = 0;
    this.groundDecals.length = 0;
    this.explosionBursts.length = 0;
    this.goreDebris.length = 0;
    this.bloodDrops.length = 0;
    this.explosionLight.intensity = 0;

    this.wave = 1;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.waveCooldown = 0;
    this.groanTimer = 2.0;
  }

  startWave(waveNum, onWaveBanner) {
    this.wave = waveNum;
    this.toSpawn = 6 + waveNum * 4;
    this.spawnTimer = 0.6;
    this.waveCooldown = 0;
    this.audio.playWaveHorn();
    if (onWaveBanner) onWaveBanner(waveNum);
  }

  getAliveCount() {
    let alive = this.toSpawn;
    for (let i = 0; i < this.zombies.length; i++) {
      if (this.zombies[i].alive) alive++;
    }
    return alive;
  }

  getHitMeshes() {
    this._hitMeshesCache.length = 0;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.alive) {
        for (let j = 0; j < z.hitMeshes.length; j++) {
          this._hitMeshesCache.push(z.hitMeshes[j]);
        }
      }
    }
    return this._hitMeshesCache;
  }

  _pickTypeForWave() {
    const r = Math.random();
    if (this.wave >= 3 && r < Math.min(0.22, 0.08 + this.wave * 0.025)) return "brute";
    if (this.wave >= 2 && r < Math.min(0.42, 0.24 + this.wave * 0.03)) return "bloater";
    if (this.wave >= 2 && r < Math.min(0.72, 0.52 + this.wave * 0.03)) return "runner";
    if (this.wave === 1) {
      if (r < 0.22) return "runner";
      if (r < 0.34) return "bloater";
    }
    return "walker";
  }

  _spawnOne(playerPos) {
    const candidates = this.world.spawnPoints.filter(
      (pt) => pt.distanceToSquared(playerPos) > 16 * 16
    );
    const pool = candidates.length > 0 ? candidates : this.world.spawnPoints;
    const base = pool[Math.floor(Math.random() * pool.length)];

    const typeKey = this._pickTypeForWave();
    const cfg = ZOMBIE_TYPES[typeKey];

    const hpScale = 1 + (this.wave - 1) * 0.1;
    const speedScale = 1 + Math.min(0.35, (this.wave - 1) * 0.04);
    const baseLimbHp = Math.round(cfg.limbHp * (1 + (this.wave - 1) * 0.06));

    const zombie = {
      type: typeKey,
      label: cfg.label,
      bloodColor: cfg.bloodColor,
      limbMatKey: cfg.limbMatKey,
      legMatKey: cfg.legMatKey,
      explosive: !!cfg.explosive,
      hp: Math.round(cfg.hp * hpScale),
      maxHp: Math.round(cfg.hp * hpScale),
      baseSpeed: cfg.speed * speedScale * (0.92 + Math.random() * 0.16),
      speed: cfg.speed * speedScale * (0.92 + Math.random() * 0.16),
      baseDamage: cfg.damage,
      damage: cfg.damage,
      attackRange: cfg.attackRange,
      attackCooldown: cfg.attackCooldown,
      attackTimer: 0.4,
      score: cfg.score,
      radius: cfg.radius,
      alive: true,
      deathTimer: 0,
      hitFlash: 0,
      flashing: false,
      flinch: 0,
      knockdownState: "none",
      knockdownTimer: 0,
      grabAnim: 0,
      animTime: Math.random() * Math.PI * 2,
      knockback: new THREE.Vector3(),
      position: new THREE.Vector3(
        base.x + (Math.random() - 0.5) * 3.5,
        0,
        base.z + (Math.random() - 0.5) * 3.5
      ),
      limbHp: {
        leftArm: baseLimbHp,
        rightArm: baseLimbHp,
        leftLeg: baseLimbHp,
        rightLeg: baseLimbHp,
      },
      severed: {
        head: false,
        leftArm: false,
        rightArm: false,
        leftLeg: false,
        rightLeg: false,
      },
      bleedEmitters: [],
      woundCount: 0,
      mesh: null,
      bodyPivot: null,
      hpBar: null,
      hitMeshes: [],
      byPart: null,
      flashTargets: [],
      stumps: null,
      parts: null,
    };

    const built = createZombieModel(typeKey, zombie);
    zombie.mesh = built.root;
    zombie.bodyPivot = built.bodyPivot;
    zombie.hitMeshes = built.hitMeshes;
    zombie.byPart = built.byPart;
    zombie.flashTargets = built.flashTargets;
    zombie.stumps = built.stumps;
    zombie.parts = built.parts;

    const hpBar = createHpBar(cfg.hpBarY);
    zombie.hpBar = hpBar;
    zombie.mesh.add(hpBar.group);

    zombie.mesh.position.copy(zombie.position);
    this.scene.add(zombie.mesh);
    this.zombies.push(zombie);
  }

  _setZombieFlash(zombie, active) {
    if (zombie.flashing === active) return;
    zombie.flashing = active;
    const flashMat = zombie.explosive ? SHARED_MATS.hitFlashAcid : SHARED_MATS.hitFlashBlood;
    for (let i = 0; i < zombie.flashTargets.length; i++) {
      const m = zombie.flashTargets[i];
      m.material = active ? flashMat : m.userData.origMat;
    }
  }

  _attachBodyWound(zombie, hitObj, hitPoint, hitFace, part = "body", isSlash = false) {
    if (!hitObj || !hitPoint || zombie.woundCount >= 12) return;

    hitObj.updateMatrixWorld(true);
    const localPoint = hitObj.worldToLocal(hitPoint.clone());
    const localNormal = hitFace ? hitFace.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);

    const isLimb = part === "leftArm" || part === "rightArm" || part === "leftLeg" || part === "rightLeg";
    let wound;
    if (isSlash) {
      wound = new THREE.Mesh(
        this.slashWoundGeo,
        zombie.explosive ? this.slashAcidMat : this.slashBloodMat
      );
      const scale = isLimb ? 0.55 : part === "head" ? 0.68 : 1.05;
      wound.scale.set(scale, scale, 1);
    } else {
      wound = new THREE.Mesh(
        this.woundGeo,
        zombie.explosive ? this.woundAcidMat : this.woundBloodMat
      );
      const baseScale = isLimb ? 0.56 : part === "head" ? 0.72 : 1.05;
      const scale = baseScale * (0.85 + Math.random() * 0.35);
      wound.scale.set(scale, scale, 1);
    }

    wound.position.copy(localPoint).addScaledVector(localNormal, 0.014);
    wound.lookAt(localPoint.clone().add(localNormal));
    wound.rotateZ(isSlash ? (Math.random() < 0.5 ? 0.48 : -0.48) : (Math.random() - 0.5) * 0.6);

    hitObj.add(wound);
    zombie.woundCount += 1;
  }

  kickZombiesInCone(origin, forwardDir, range = 2.85, cosHalfAngle = 0.52) {
    const kicked = [];
    const flatFwd = new THREE.Vector3(forwardDir.x, 0, forwardDir.z);
    if (flatFwd.lengthSq() < 1e-4) flatFwd.set(0, 0, -1);
    flatFwd.normalize();

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (!z.alive) continue;
      const dx = z.position.x - origin.x;
      const dz = z.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range + z.radius || dist < 0.01) continue;

      const dot = (dx * flatFwd.x + dz * flatFwd.z) / dist;
      if (dot < cosHalfAngle) continue;

      const pushDir = new THREE.Vector3(dx / dist, 0, dz / dist);
      const power = z.type === "brute" ? 5.6 : 8.8;
      z.knockback.copy(pushDir).multiplyScalar(power);
      z.hitFlash = 0.12;
      this._setZombieFlash(z, true);

      const isCrawler = z.severed.leftLeg && z.severed.rightLeg;
      if (!isCrawler) {
        z.knockdownState = "falling";
        z.knockdownTimer = z.type === "brute" ? 0.25 : 0.32;
      }

      const dmgRes = this.damageZombie(z, 16, "body", pushDir, null, false, false);
      kicked.push({ zombie: z, killed: dmgRes.killed, splashKills: dmgRes.splashKills || [] });
    }
    return kicked;
  }

  _spawnGoreChunks(origin, isAcid, count, isHead = false) {
    const fleshMat = isAcid ? SHARED_MATS.stumpAcid : SHARED_MATS.stumpBlood;

    for (let i = 0; i < count; i++) {
      const isBone = isHead && i % 3 === 0;
      const mesh = new THREE.Mesh(this.goreChunkGeo, isBone ? SHARED_MATS.bone : fleshMat);
      const s = isHead ? 0.65 + Math.random() * 0.85 : 0.5 + Math.random() * 0.55;
      mesh.scale.set(s * (0.8 + Math.random() * 0.4), s, s * (0.8 + Math.random() * 0.4));
      mesh.position.copy(origin);
      this.scene.add(mesh);

      this.goreDebris.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 6.2,
          2.2 + Math.random() * 4.2,
          (Math.random() - 0.5) * 6.2
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14,
          (Math.random() - 0.5) * 14
        ),
        life: 5.5,
        bounced: false,
        isAcid,
        radius: 0.07 * s,
      });
    }
    this._trimGorePool();
  }

  _spawnSeveredLimb(zombie, part, hitDir) {
    const pivotMap = {
      leftArm: zombie.parts.leftArmPivot,
      rightArm: zombie.parts.rightArmPivot,
      leftLeg: zombie.parts.leftLegPivot,
      rightLeg: zombie.parts.rightLegPivot,
    };
    const pivot = pivotMap[part];
    if (!pivot) return;

    const worldPos = new THREE.Vector3();
    pivot.getWorldPosition(worldPos);

    const isLeg = part === "leftLeg" || part === "rightLeg";
    const limbGroup = new THREE.Group();

    const segMat = SHARED_MATS[isLeg ? zombie.legMatKey : zombie.limbMatKey];
    const bloodEndMat = zombie.explosive ? SHARED_MATS.stumpAcid : SHARED_MATS.stumpBlood;

    const length = zombie.type === "brute" ? (isLeg ? 0.92 : 0.78) : isLeg ? 0.74 : 0.58;
    const rad = zombie.type === "brute" ? 0.14 : isLeg ? 0.088 : 0.064;

    const seg = new THREE.Mesh(this.severedLimbGeo, segMat);
    seg.scale.set(rad, length, rad);
    limbGroup.add(seg);

    const cap = new THREE.Mesh(this.severedCapGeo, bloodEndMat);
    cap.scale.setScalar(rad * 1.05);
    cap.position.y = length * 0.48;
    limbGroup.add(cap);

    limbGroup.position.copy(worldPos);
    limbGroup.position.y = Math.max(0.45, limbGroup.position.y - 0.2);
    this.scene.add(limbGroup);

    const sideSign = part.startsWith("left") ? -1 : 1;
    const vel = hitDir
      .clone()
      .multiplyScalar(2.8)
      .add(new THREE.Vector3(sideSign * (1.2 + Math.random()), 2.4 + Math.random() * 1.8, (Math.random() - 0.5) * 1.8));

    this.goreDebris.push({
      mesh: limbGroup,
      vel,
      spin: new THREE.Vector3(
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12,
        (Math.random() - 0.5) * 12
      ),
      life: 9.0,
      bounced: false,
      isAcid: zombie.explosive,
      radius: rad + 0.04,
      isLimb: true,
    });

    this._trimGorePool();
  }

  _trimGorePool() {
    while (this.goreDebris.length > 32) {
      const old = this.goreDebris.shift();
      this.scene.remove(old.mesh);
    }
  }

  _emitBloodSpray(origin, isAcid, count, upwardBoost = 3.2, spread = 2.4) {
    const mat = isAcid ? SHARED_MATS.acidDrop : SHARED_MATS.bloodDrop;
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.bloodDropGeo, mat);
      mesh.position.copy(origin);
      this.scene.add(mesh);

      this.bloodDrops.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * spread,
          upwardBoost * (0.55 + Math.random() * 0.85),
          (Math.random() - 0.5) * spread
        ),
        life: 0.65 + Math.random() * 0.3,
      });
    }
    while (this.bloodDrops.length > 70) {
      const old = this.bloodDrops.shift();
      this.scene.remove(old.mesh);
    }
  }

  _severLimb(zombie, part, hitDir) {
    if (zombie.severed[part]) return false;
    zombie.severed[part] = true;

    const pivotMap = {
      leftArm: zombie.parts.leftArmPivot,
      rightArm: zombie.parts.rightArmPivot,
      leftLeg: zombie.parts.leftLegPivot,
      rightLeg: zombie.parts.rightLegPivot,
    };
    const pivot = pivotMap[part];
    if (pivot) pivot.visible = false;

    const removedSet = new Set(zombie.byPart[part] || []);
    zombie.hitMeshes = zombie.hitMeshes.filter((m) => !removedSet.has(m));

    const stump = zombie.stumps[part];
    if (stump) {
      stump.visible = true;
      zombie.bleedEmitters.push({
        targetObj: stump,
        timer: 1.8,
        accum: 0,
        upward: 2.0,
        isAcid: zombie.explosive,
      });
      stump.getWorldPosition(this._tmpVec);
      this._emitBloodSpray(this._tmpVec, zombie.explosive, 9, 2.8, 3.0);
      this._spawnGoreChunks(this._tmpVec, zombie.explosive, 3, false);
    }

    this._spawnSeveredLimb(zombie, part, hitDir);
    this._spawnGroundDecal(zombie.position.x, zombie.position.z, zombie.explosive, 1.35);
    this.audio.playDismember(false);

    const lostArms = (zombie.severed.leftArm ? 1 : 0) + (zombie.severed.rightArm ? 1 : 0);
    const lostLegs = (zombie.severed.leftLeg ? 1 : 0) + (zombie.severed.rightLeg ? 1 : 0);

    zombie.damage = Math.max(4, Math.round(zombie.baseDamage * (1 - lostArms * 0.28)));
    if (lostLegs === 1) zombie.speed = zombie.baseSpeed * 0.46;
    else if (lostLegs === 2) zombie.speed = zombie.baseSpeed * 0.34;

    return true;
  }

  _explodeHead(zombie) {
    if (zombie.severed.head) return;
    zombie.severed.head = true;

    if (zombie.parts.headGroup) {
      zombie.parts.headGroup.getWorldPosition(this._tmpVec);
      zombie.parts.headGroup.visible = false;

      this._spawnGoreChunks(this._tmpVec, zombie.explosive, 9, true);
      this._emitBloodSpray(this._tmpVec, zombie.explosive, 16, 4.6, 3.6);
    }

    const headSet = new Set(zombie.byPart.head || []);
    zombie.hitMeshes = zombie.hitMeshes.filter((m) => !headSet.has(m));

    if (zombie.stumps.head) {
      zombie.stumps.head.visible = true;
      zombie.bleedEmitters.push({
        targetObj: zombie.stumps.head,
        timer: 1.4,
        accum: 0,
        upward: 4.0,
        isAcid: zombie.explosive,
      });
    }

    this._spawnGroundDecal(zombie.position.x, zombie.position.z, zombie.explosive, 1.85);
    this.audio.playDismember(true);
  }

  _spawnGroundDecal(x, z, isAcid = false, size = 1.15) {
    const mesh = new THREE.Mesh(this.decalGeo, isAcid ? this.acidDecalMat : this.bloodDecalMat);
    mesh.rotation.x = -Math.PI / 2;
    mesh.rotation.z = Math.random() * Math.PI * 2;
    const s = size * (0.8 + Math.random() * 0.45);
    mesh.scale.set(s, s, 1);
    mesh.position.set(x, 0.014 + (this.groundDecals.length % 10) * 0.0008, z);
    this.scene.add(mesh);

    this.groundDecals.push({ mesh, life: 24 });
    if (this.groundDecals.length > 40) {
      const old = this.groundDecals.shift();
      this.scene.remove(old.mesh);
    }
  }

  _triggerBloaterExplosion(sourceZombie) {
    const pos = sourceZombie.position.clone();
    pos.y = 1.05;

    const mat = new THREE.MeshBasicMaterial({
      color: 0x55ff66,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(SHARED_GEOS.explosionSphere, mat);
    mesh.position.copy(pos);
    this.scene.add(mesh);

    // Reuse single permanent explosion light (zero shader recompilation!)
    this.explosionLight.position.copy(pos);
    this.explosionLight.intensity = 28;

    this.explosionBursts.push({ mesh, life: 0.4, maxLife: 0.4 });
    this._spawnGroundDecal(pos.x, pos.z, true, 2.9);
    this._spawnGoreChunks(pos, true, 7, false);
    if (this.audio.playExplosion) this.audio.playExplosion();

    const blastRadius = 4.6;
    const splashKills = [];
    for (let i = 0; i < this.zombies.length; i++) {
      const other = this.zombies[i];
      if (other === sourceZombie || !other.alive) continue;
      const dx = other.position.x - pos.x;
      const dz = other.position.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < blastRadius) {
        const falloff = 1 - dist / blastRadius;
        const dmg = Math.round(95 * (0.45 + 0.55 * falloff));
        const pushDir = new THREE.Vector3(dx, 0, dz).normalize();
        const res = this.damageZombie(other, dmg, "body", pushDir, null, true);
        if (res.killed) splashKills.push(other);
      }
    }
    return splashKills;
  }

  damageZombie(zombie, amount, part, hitDir, hitInfo = null, fromBlast = false, isSlash = false) {
    if (!zombie.alive) return { killed: false, splashKills: [], severedPart: null, headExploded: false };

    const isHeadshot = part === "head";
    const isLimb = part === "leftArm" || part === "rightArm" || part === "leftLeg" || part === "rightLeg";

    if (hitInfo && hitInfo.object && hitInfo.point) {
      this._attachBodyWound(zombie, hitInfo.object, hitInfo.point, hitInfo.face, part, isSlash);
    }

    zombie.hp -= amount;
    zombie.hitFlash = 0.1;
    this._setZombieFlash(zombie, true);
    zombie.flinch = isHeadshot ? 0.44 : 0.24;
    zombie.knockback.addScaledVector(hitDir, isHeadshot ? 2.8 : 1.5);
    zombie.knockback.y = 0;

    let severedPart = null;
    if (isLimb && !zombie.severed[part]) {
      zombie.limbHp[part] -= amount;
      if (zombie.limbHp[part] <= 0) {
        if (this._severLimb(zombie, part, hitDir)) {
          severedPart = LIMB_LABELS[part] || part;
        }
      }
    }

    const allLimbsGone =
      zombie.severed.leftArm &&
      zombie.severed.rightArm &&
      zombie.severed.leftLeg &&
      zombie.severed.rightLeg;
    if (allLimbsGone && zombie.hp > 0) zombie.hp = 0;

    zombie.hpBar.group.visible = zombie.hp > 0;
    const ratio = Math.max(0, zombie.hp / zombie.maxHp);
    zombie.hpBar.fill.scale.x = Math.max(0.001, ratio);
    zombie.hpBar.fill.material = ratio > 0.5 ? SHARED_MATS.hpHigh : SHARED_MATS.hpLow;

    if (Math.random() < 0.45 || isHeadshot) {
      this._spawnGroundDecal(
        zombie.position.x + (Math.random() - 0.5) * 0.7,
        zombie.position.z + (Math.random() - 0.5) * 0.7,
        zombie.explosive,
        isHeadshot ? 1.15 : 0.8
      );
    }

    let headExploded = false;
    if (zombie.hp <= 0) {
      zombie.alive = false;
      zombie.deathTimer = 1.8;
      zombie.hpBar.group.visible = false;
      this._setZombieFlash(zombie, false);

      if (isHeadshot) {
        this._explodeHead(zombie);
        headExploded = true;
      }

      this._spawnGroundDecal(zombie.position.x, zombie.position.z, zombie.explosive, 1.55);
      this._maybeSpawnPickup(zombie.position);

      let splashKills = [];
      if (zombie.explosive && !fromBlast) {
        splashKills = this._triggerBloaterExplosion(zombie);
      }
      return { killed: true, splashKills, severedPart, headExploded };
    }

    return { killed: false, splashKills: [], severedPart, headExploded };
  }

  _maybeSpawnPickup(pos) {
    const roll = Math.random();
    if (roll > 0.34) return;
    const kind = roll < 0.14 ? "medkit" : "ammo";
    const mesh = createPickupMesh(kind);
    mesh.position.set(pos.x, 0.45, pos.z);
    this.scene.add(mesh);
    this.pickups.push({
      kind,
      mesh,
      position: new THREE.Vector3(pos.x, 0.45, pos.z),
      life: 24,
      phase: Math.random() * Math.PI * 2,
    });
  }

  update(dt, elapsed, player, weapon, camera, callbacks) {
    // Spawn cadence (capped at 20 concurrent zombies for consistently smooth FPS)
    if (this.toSpawn > 0) {
      const maxConcurrent = Math.min(20, 9 + this.wave * 2);
      let currentAlive = 0;
      for (let i = 0; i < this.zombies.length; i++) if (this.zombies[i].alive) currentAlive++;
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && currentAlive < maxConcurrent) {
        this._spawnOne(player.position);
        this.toSpawn -= 1;
        this.spawnTimer = Math.max(0.36, 1.2 - this.wave * 0.08);
      }
    } else {
      const anyAlive = this.zombies.some((z) => z.alive);
      if (!anyAlive) {
        if (this.waveCooldown <= 0) {
          this.waveCooldown = 4.2;
          if (callbacks.onWaveClear) callbacks.onWaveClear(this.wave);
        } else {
          this.waveCooldown -= dt;
          if (this.waveCooldown <= 0) {
            this.startWave(this.wave + 1, callbacks.onWaveBanner);
          }
        }
      }
    }

    this.groanTimer -= dt;
    if (this.groanTimer <= 0 && this.zombies.some((z) => z.alive)) {
      this.audio.playZombieGroan();
      this.groanTimer = 2.6 + Math.random() * 3.4;
    }

    const px = player.position.x;
    const pz = player.position.z;

    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];

      for (let b = z.bleedEmitters.length - 1; b >= 0; b--) {
        const em = z.bleedEmitters[b];
        em.timer -= dt;
        em.accum += dt;
        if (em.accum >= 0.09) {
          em.accum = 0;
          em.targetObj.getWorldPosition(this._tmpVec);
          this._emitBloodSpray(this._tmpVec, em.isAcid, 1, em.upward, 1.7);
        }
        if (em.timer <= 0) z.bleedEmitters.splice(b, 1);
      }

      if (!z.alive) {
        z.deathTimer -= dt;
        const fallTarget = z.severed.leftLeg && z.severed.rightLeg ? Math.PI / 2 : -Math.PI / 2;
        z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, fallTarget, Math.min(1, 8.5 * dt));
        z.mesh.position.y = Math.max(-0.35, z.mesh.position.y - 0.16 * dt);
        if (z.deathTimer <= 0) {
          this.scene.remove(z.mesh);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        if (z.hitFlash <= 0) this._setZombieFlash(z, false);
      }

      z.flinch = Math.max(0, z.flinch - 2.4 * dt);
      z.grabAnim = Math.max(0, z.grabAnim - 2.8 * dt);

      if (z.knockdownState !== "none") {
        z.knockdownTimer -= dt;
        z.position.x += z.knockback.x * dt;
        z.position.z += z.knockback.z * dt;
        z.knockback.multiplyScalar(Math.max(0, 1 - 6.5 * dt));
        resolveCircleObstacles(z.position, z.radius, this.world.obstacles);
        z.mesh.position.set(z.position.x, 0, z.position.z);

        if (z.hpBar.group.visible) {
          z.mesh.updateMatrixWorld();
          z.hpBar.group.lookAt(camera.position);
        }

        if (z.knockdownState === "falling") {
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, -Math.PI / 2, Math.min(1, 13 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.18, Math.min(1, 10 * dt));
          z.parts.leftArmPivot.rotation.x = -0.9;
          z.parts.rightArmPivot.rotation.x = -0.9;
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "down";
            z.knockdownTimer = z.type === "brute" ? 0.7 : 1.15;
          }
        } else if (z.knockdownState === "down") {
          z.bodyPivot.rotation.x = -Math.PI / 2;
          z.bodyPivot.position.y = 0.18;
          const twitch = Math.sin(elapsed * 14 + z.animTime);
          z.parts.leftArmPivot.rotation.x = -0.7 + twitch * 0.25;
          z.parts.rightArmPivot.rotation.x = -0.7 - twitch * 0.25;
          z.parts.leftLegPivot.rotation.x = twitch * 0.22;
          z.parts.rightLegPivot.rotation.x = -twitch * 0.22;
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "gettingUp";
            z.knockdownTimer = 0.85;
          }
        } else if (z.knockdownState === "gettingUp") {
          const progress = 1 - Math.max(0, z.knockdownTimer / 0.85);
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, progress);
          z.bodyPivot.position.y = THREE.MathUtils.lerp(0.18, 0, progress);
          z.parts.leftArmPivot.rotation.x = -1.1 * (1 - progress);
          z.parts.rightArmPivot.rotation.x = -1.1 * (1 - progress);
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "none";
            z.bodyPivot.rotation.x = 0;
            z.bodyPivot.position.y = 0;
          }
        }
        continue;
      }

      let dirX = px - z.position.x;
      let dirZ = pz - z.position.z;
      const dist = Math.hypot(dirX, dirZ);
      if (dist > 0.001) {
        dirX /= dist;
        dirZ /= dist;
      }

      let sepX = 0;
      let sepZ = 0;
      for (let j = 0; j < this.zombies.length; j++) {
        if (i === j) continue;
        const other = this.zombies[j];
        if (!other.alive) continue;
        const dx = z.position.x - other.position.x;
        const dz = z.position.z - other.position.z;
        const minDist = z.radius + other.radius + 0.28;
        const dSq = dx * dx + dz * dz;
        if (dSq > 1e-5 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const force = ((minDist - d) / minDist) * 2.5;
          sepX += (dx / d) * force;
          sepZ += (dz / d) * force;
        }
      }

      if (dist > z.attackRange - 0.15) {
        z.position.x += (dirX * z.speed + sepX + z.knockback.x) * dt;
        z.position.z += (dirZ * z.speed + sepZ + z.knockback.z) * dt;
      } else {
        z.position.x += (sepX * 0.4 + z.knockback.x) * dt;
        z.position.z += (sepZ * 0.4 + z.knockback.z) * dt;
      }

      z.knockback.multiplyScalar(Math.max(0, 1 - 10 * dt));
      resolveCircleObstacles(z.position, z.radius, this.world.obstacles);

      z.mesh.position.set(z.position.x, 0, z.position.z);
      z.mesh.rotation.y = Math.atan2(px - z.position.x, pz - z.position.z);

      if (z.hpBar.group.visible) {
        z.mesh.updateMatrixWorld();
        z.hpBar.group.lookAt(camera.position);
      }

      const lostLeftLeg = z.severed.leftLeg;
      const lostRightLeg = z.severed.rightLeg;
      const isCrawler = lostLeftLeg && lostRightLeg;
      const isHopping = (lostLeftLeg || lostRightLeg) && !isCrawler;

      z.animTime += dt * z.speed * (isCrawler ? 4.4 : z.type === "runner" ? 3.2 : 2.6);
      const swing = Math.sin(z.animTime);

      if (isCrawler) {
        z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, -0.68, Math.min(1, 8 * dt));
        z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, 1.15 - z.flinch * 0.5, Math.min(1, 8 * dt));
        z.bodyPivot.rotation.z = swing * 0.16;
        z.parts.leftArmPivot.rotation.x = -0.6 + swing * 0.7;
        z.parts.rightArmPivot.rotation.x = -0.6 - swing * 0.7;
      } else {
        const targetY = isHopping ? -0.18 + Math.abs(swing) * 0.12 : z.type === "runner" ? Math.abs(Math.cos(z.animTime)) * 0.1 : 0;
        z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, targetY, Math.min(1, 10 * dt));
        z.bodyPivot.rotation.x = -z.flinch;

        const limpTilt = lostLeftLeg ? -0.26 : lostRightLeg ? 0.26 : 0;

        if (z.type === "runner") {
          z.parts.leftLegPivot.rotation.x = swing * 0.85;
          z.parts.rightLegPivot.rotation.x = -swing * 0.85;
          z.parts.leftArmPivot.rotation.x = -swing * 0.65;
          z.parts.rightArmPivot.rotation.x = swing * 0.65;
          z.bodyPivot.rotation.z = limpTilt + swing * 0.05;
        } else if (z.type === "brute") {
          z.parts.leftLegPivot.rotation.x = swing * 0.42;
          z.parts.rightLegPivot.rotation.x = -swing * 0.42;
          z.parts.leftArmPivot.rotation.x = -swing * 0.35;
          z.parts.rightArmPivot.rotation.x = swing * 0.35;
          z.bodyPivot.rotation.z = limpTilt + swing * 0.06;
        } else if (z.type === "bloater") {
          z.parts.leftLegPivot.rotation.x = swing * 0.4;
          z.parts.rightLegPivot.rotation.x = -swing * 0.4;
          z.bodyPivot.rotation.z = limpTilt + swing * 0.1;
          if (z.parts.sacs) {
            const pulse = 1 + 0.14 * Math.sin(elapsed * 5.2 + z.animTime);
            for (let s = 0; s < z.parts.sacs.length; s++) z.parts.sacs[s].scale.setScalar(pulse);
          }
        } else {
          z.parts.leftLegPivot.rotation.x = swing * 0.62;
          z.parts.rightLegPivot.rotation.x = -swing * 0.42;
          z.parts.leftArmPivot.rotation.x = Math.sin(z.animTime * 0.5) * 0.2;
          z.parts.rightArmPivot.rotation.x = -Math.sin(z.animTime * 0.5) * 0.2;
          z.bodyPivot.rotation.z = limpTilt + Math.sin(z.animTime) * 0.08;
        }
      }

      const closeFactor = dist < 4.5 ? 1.0 : 0.45;
      const grabWaveL = Math.sin(elapsed * 6.5 + z.animTime);
      const grabWaveR = Math.sin(elapsed * 6.5 + z.animTime + 1.6);
      const lungeCurl = z.grabAnim > 0 ? 1.15 * Math.sin(z.grabAnim * Math.PI) : 0;
      if (z.parts.leftFingers) {
        z.parts.leftFingers.rotation.x = 0.25 + (0.45 * closeFactor) * (0.5 + 0.5 * grabWaveL) + lungeCurl;
      }
      if (z.parts.rightFingers) {
        z.parts.rightFingers.rotation.x = 0.25 + (0.45 * closeFactor) * (0.5 + 0.5 * grabWaveR) + lungeCurl;
      }

      z.attackTimer -= dt;
      if (dist <= z.attackRange && z.attackTimer <= 0) {
        z.attackTimer = z.attackCooldown;
        z.grabAnim = 0.85;
        z.parts.leftArmPivot.rotation.x = -0.95;
        z.parts.rightArmPivot.rotation.x = -0.95;
        if (callbacks.onPlayerHit) callbacks.onPlayerHit(z.damage);
      }
    }

    // Flying gore & severed limbs
    for (let i = this.goreDebris.length - 1; i >= 0; i--) {
      const g = this.goreDebris[i];
      g.life -= dt;
      if (g.life <= 0) {
        this.scene.remove(g.mesh);
        this.goreDebris.splice(i, 1);
      } else if (!g.bounced || g.vel.lengthSq() > 0.001) {
        g.vel.y -= 14.5 * dt;
        g.mesh.position.addScaledVector(g.vel, dt);
        g.mesh.rotation.x += g.spin.x * dt;
        g.mesh.rotation.y += g.spin.y * dt;
        g.mesh.rotation.z += g.spin.z * dt;

        if (g.mesh.position.y <= g.radius) {
          g.mesh.position.y = g.radius;
          if (!g.bounced) {
            g.vel.y = Math.abs(g.vel.y) * 0.32;
            g.vel.x *= 0.5;
            g.vel.z *= 0.5;
            g.spin.multiplyScalar(0.35);
            g.bounced = true;
            this._spawnGroundDecal(g.mesh.position.x, g.mesh.position.z, g.isAcid, g.isLimb ? 0.95 : 0.45);
          } else {
            g.vel.set(0, 0, 0);
            g.spin.set(0, 0, 0);
          }
        }
      }
    }

    // Blood droplets
    for (let i = this.bloodDrops.length - 1; i >= 0; i--) {
      const bd = this.bloodDrops[i];
      bd.life -= dt;
      if (bd.life <= 0) {
        this.scene.remove(bd.mesh);
        this.bloodDrops.splice(i, 1);
      } else if (bd.vel.y !== 0 || bd.mesh.position.y > 0.03) {
        bd.vel.y -= 14 * dt;
        bd.mesh.position.addScaledVector(bd.vel, dt);
        if (bd.mesh.position.y <= 0.025) {
          bd.mesh.position.y = 0.025;
          bd.vel.set(0, 0, 0);
          bd.mesh.scale.set(1.6, 0.2, 1.6);
        }
      }
    }

    // Bloater explosions + single reusable flash light
    if (this.explosionLight.intensity > 0) {
      this.explosionLight.intensity = Math.max(0, this.explosionLight.intensity - 70 * dt);
    }
    for (let i = this.explosionBursts.length - 1; i >= 0; i--) {
      const b = this.explosionBursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        this.scene.remove(b.mesh);
        b.mesh.material.dispose();
        this.explosionBursts.splice(i, 1);
      } else {
        const t = 1 - b.life / b.maxLife;
        b.mesh.scale.setScalar(1 + t * 6.5);
        b.mesh.material.opacity = (1 - t) * 0.75;
      }
    }

    // Ground decals lifetime
    for (let i = this.groundDecals.length - 1; i >= 0; i--) {
      const d = this.groundDecals[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.groundDecals.splice(i, 1);
      }
    }

    // Pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = 0.42 + Math.sin(elapsed * 3.2 + p.phase) * 0.1;

      const dx = px - p.position.x;
      const dz = pz - p.position.z;
      if (dx * dx + dz * dz < 1.5 * 1.5) {
        if (p.kind === "medkit") {
          player.heal(30);
          if (callbacks.onPickup) callbacks.onPickup("醫療包 +30 HP");
        } else {
          weapon.addAmmo(30, 8);
          if (callbacks.onPickup) callbacks.onPickup("彈藥補給 +30 步槍 / +8 霰彈");
        }
        this.audio.playPickup();
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
        continue;
      }

      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.pickups.splice(i, 1);
      }
    }
  }
}
