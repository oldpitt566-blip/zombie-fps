import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import * as SkeletonUtils from "three/addons/utils/SkeletonUtils.js";
import { resolveCircleObstacles } from "./world.js?v=14";

// Preload the 5 custom procedural GLB zombie models + Donut Boss GLB (shared geometry & PBR textures for 60 FPS!)
const CUSTOM_ZOMBIE_GLBS = {
  z01: { path: "./glb/zombie_01.glb?v=7", scene: null, clips: [], rawHeight: 1.82, yOffset: 0, listeners: [] },
  z02: { path: "./glb/zombie_02.glb?v=7", scene: null, clips: [], rawHeight: 1.67, yOffset: 0, listeners: [] },
  z03: { path: "./glb/zombie_03.glb?v=7", scene: null, clips: [], rawHeight: 1.67, yOffset: 0, listeners: [] },
  z04: { path: "./glb/zombie_04.glb?v=7", scene: null, clips: [], rawHeight: 1.77, yOffset: 0, listeners: [] },
  z05: { path: "./glb/zombie_05.glb?v=7", scene: null, clips: [], rawHeight: 1.69, yOffset: 0, listeners: [] },
  boss01: { path: "./glb/boss01.glb?v=7", scene: null, clips: [], rawHeight: 1.76, yOffset: 0, listeners: [] },
};

// Map every wave monster type in the game to one of the custom GLB zombies
const TYPE_TO_CUSTOM_GLB = {
  walker:  { assetKey: "z04", height: 1.88, animSpeed: 1.05 }, // 西裝公事包上班族喪屍
  camo:    { assetKey: "z01", height: 1.92, animSpeed: 1.12 }, // 迷彩軍人喪屍
  hazmat:  { assetKey: "z01", height: 1.98, animSpeed: 1.00 }, // 戰術軍官喪屍
  brute:   { assetKey: "z01", height: 2.38, animSpeed: 0.85 }, // 巨型重裝軍屍
  runner:  { assetKey: "z02", height: 1.76, animSpeed: 1.55 }, // 泳裝高速女喪屍
  crawler: { assetKey: "z02", height: 1.74, animSpeed: 1.35 }, // 泳裝爬行女喪屍
  dropper: { assetKey: "z03", height: 1.76, animSpeed: 1.30 }, // 水手服空降女喪屍
  spiker:  { assetKey: "z03", height: 1.82, animSpeed: 1.38 }, // 水手服尖嘯女喪屍
  bloater: { assetKey: "z05", height: 2.02, animSpeed: 0.88 }, // 大肚腸道酒鬼爆裂屍
  boss:    { assetKey: "boss01", height: 2.68, animSpeed: 0.78 }, // 甜甜圈暴食巨屍 BOSS
};

function preloadCustomZombieGlbs() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  for (const [key, cfg] of Object.entries(CUSTOM_ZOMBIE_GLBS)) {
    loader.load(
      cfg.path,
      (gltf) => {
        gltf.scene.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(gltf.scene);
        const size = new THREE.Vector3();
        box.getSize(size);

        cfg.scene = gltf.scene;
        cfg.clips = gltf.animations || [];
        cfg.rawHeight = Math.max(0.1, size.y);
        cfg.yOffset = -box.min.y;
        console.log(`[DEAD SECTOR] Loaded custom GLB (${key}): ${cfg.path}, clips=${cfg.clips.length}`);

        for (const fn of cfg.listeners) fn(cfg);
        cfg.listeners.length = 0;
      },
      undefined,
      (err) => console.warn(`[DEAD SECTOR] Failed to load ${cfg.path}:`, err)
    );
  }
}

preloadCustomZombieGlbs();

// Preload realistic PolyHaven GLB rat model (shared geometry/textures for 60 FPS!)
let ratModelPrototype = null;
let ratHeadOffsetZ = 0.42;
let ratHeadOffsetY = 0.24;
const ratLoadListeners = [];

function preloadRatModel() {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    "./glb/street-rat-polyhaven.glb",
    (gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);

      // Inspect bounds & vertex distribution to auto-scale and ensure HEAD faces +Z!
      const rawBox = new THREE.Box3().setFromObject(root);
      const rawSize = new THREE.Vector3();
      const rawCenter = new THREE.Vector3();
      rawBox.getSize(rawSize);
      rawBox.getCenter(rawCenter);

      // Determine longest horizontal axis (length of rat nose-to-tail)
      const longAxisIsX = rawSize.x > rawSize.z;
      let sumAxis = 0;
      let vertCount = 0;
      const vTmp = new THREE.Vector3();

      root.traverse((obj) => {
        if (obj.isMesh && obj.geometry && obj.geometry.attributes.position) {
          const pos = obj.geometry.attributes.position;
          const step = Math.max(1, Math.floor(pos.count / 500));
          for (let i = 0; i < pos.count; i += step) {
            vTmp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            sumAxis += longAxisIsX ? vTmp.x : vTmp.z;
            vertCount++;
          }
        }
      });

      const wrapper = new THREE.Group();
      wrapper.add(root);

      // Center horizontally & align longest axis to Z with denser end (HEAD) facing +Z
      root.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);

      const avgAxis = vertCount > 0 ? sumAxis / vertCount : 0;
      const midAxis = longAxisIsX ? rawCenter.x : rawCenter.z;
      const headOnNegative = avgAxis < midAxis;

      if (longAxisIsX) {
        wrapper.rotation.y = headOnNegative ? Math.PI / 2 : -Math.PI / 2;
      } else if (headOnNegative) {
        wrapper.rotation.y = Math.PI;
      }

      // Normalize total nose-to-tail length to 0.62m (realistic large sewer rat, clearly visible & shootable!)
      const maxHoriz = Math.max(0.001, Math.max(rawSize.x, rawSize.z));
      const scaleFactor = 0.62 / maxHoriz;

      const normalized = new THREE.Group();
      normalized.add(wrapper);
      normalized.scale.setScalar(scaleFactor);
      normalized.updateMatrixWorld(true);

      const finalBox = new THREE.Box3().setFromObject(normalized);
      normalized.position.y -= finalBox.min.y;
      const finalSize = new THREE.Vector3();
      finalBox.getSize(finalSize);
      ratHeadOffsetZ = finalBox.max.z * 0.65;
      ratHeadOffsetY = Math.max(0.18, finalSize.y * 0.58);

      ratModelPrototype = normalized;
      console.log("[DEAD SECTOR] Loaded street-rat-polyhaven.glb", finalSize);
      for (const fn of ratLoadListeners) fn(normalized);
      ratLoadListeners.length = 0;
    },
    undefined,
    (err) => {
      console.warn("[DEAD SECTOR] Failed to load street-rat-polyhaven.glb:", err);
    }
  );
}

preloadRatModel();

const ZOMBIE_TYPES = {
  walker: {
    label: "西裝上班族屍",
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
    label: "泳裝獵手女屍",
    hp: 75,
    limbHp: 24,
    speed: 4.65,
    damage: 11,
    attackRange: 1.48,
    attackCooldown: 0.76,
    score: 145,
    radius: 0.38,
    hpBarY: 2.08,
    bloodColor: 0xb00f1c,
    limbMatKey: "runnerSkin",
    legMatKey: "runnerSkin",
  },
  bloater: {
    label: "大肚酒鬼爆裂屍",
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
    label: "巨型重裝軍屍",
    hp: 280,
    limbHp: 68,
    speed: 1.88,
    damage: 26,
    attackRange: 1.95,
    attackCooldown: 1.35,
    score: 270,
    radius: 0.68,
    hpBarY: 2.75,
    bloodColor: 0x7c0810,
    limbMatKey: "bruteArmor",
    legMatKey: "brutePants",
  },
  crawler: {
    label: "爬行女屍",
    hp: 72,
    limbHp: 22,
    speed: 2.95,
    damage: 12,
    attackRange: 1.45,
    attackCooldown: 0.9,
    score: 125,
    radius: 0.42,
    hpBarY: 1.25,
    bloodColor: 0x990b15,
    limbMatKey: "crawlerSkin",
    legMatKey: "crawlerSkin",
    inherentCrawler: true,
  },
  camo: {
    label: "迷彩軍人屍",
    hp: 95,
    limbHp: 26,
    speed: 3.05,
    damage: 16,
    attackRange: 1.55,
    attackCooldown: 0.95,
    score: 165,
    radius: 0.44,
    hpBarY: 2.25,
    bloodColor: 0x5c0c12,
    limbMatKey: "camoConcrete",
    legMatKey: "camoAsphalt",
  },
  dropper: {
    label: "水手服空降屍",
    hp: 88,
    limbHp: 24,
    speed: 3.75,
    damage: 17,
    attackRange: 1.58,
    attackCooldown: 0.86,
    score: 185,
    radius: 0.43,
    hpBarY: 2.12,
    bloodColor: 0x8f0d1c,
    limbMatKey: "dropperCoat",
    legMatKey: "dropperPants",
    skyDrop: true,
  },
  spiker: {
    label: "水手服尖嘯屍",
    hp: 110,
    limbHp: 30,
    speed: 3.4,
    damage: 18,
    attackRange: 1.7,
    attackCooldown: 0.92,
    score: 205,
    radius: 0.42,
    hpBarY: 2.18,
    bloodColor: 0x7d1022,
    limbMatKey: "spikerSkin",
    legMatKey: "spikerSkin",
    zigzag: true,
  },
  hazmat: {
    label: "戰術軍官屍",
    hp: 160,
    limbHp: 42,
    speed: 2.25,
    damage: 16,
    attackRange: 1.6,
    attackCooldown: 1.08,
    score: 215,
    radius: 0.48,
    hpBarY: 2.32,
    bloodColor: 0x990b15,
    limbMatKey: "hazmatSuit",
    legMatKey: "hazmatSuit",
    highDropRate: true,
  },
  rat: {
    label: "變異巨鼠",
    hp: 58,
    limbHp: 999,
    speed: 5.15,
    damage: 10,
    attackRange: 1.42,
    attackCooldown: 0.72,
    score: 135,
    radius: 0.44,
    hpBarY: 0.92,
    bloodColor: 0x990b15,
    limbMatKey: "camoAsphalt",
    legMatKey: "camoAsphalt",
    isQuadruped: true,
  },
  boss: {
    label: "甜甜圈暴食巨屍 BOSS",
    hp: 1350,
    limbHp: 9999,
    speed: 2.38,
    damage: 28,
    attackRange: 2.55,
    attackCooldown: 1.25,
    score: 1500,
    radius: 0.95,
    hpBarY: 3.18,
    bloodColor: 0x990b15,
    limbMatKey: "bruteArmor",
    legMatKey: "brutePants",
    isBoss: true,
    highDropRate: true,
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

  // 5 new zombie species shared materials
  crawlerSkin: new THREE.MeshStandardMaterial({ color: 0x677063, roughness: 0.85 }),
  crawlerShirt: new THREE.MeshStandardMaterial({ color: 0x3b2626, roughness: 0.92 }),
  crawlerEye: new THREE.MeshBasicMaterial({ color: 0xdfff6b }),

  camoAsphalt: new THREE.MeshStandardMaterial({ color: 0x22262d, roughness: 0.94 }),
  camoConcrete: new THREE.MeshStandardMaterial({ color: 0x343a42, roughness: 0.9 }),
  camoEye: new THREE.MeshBasicMaterial({ color: 0x545d6b }),

  dropperSkin: new THREE.MeshStandardMaterial({ color: 0x4b5669, roughness: 0.8 }),
  dropperCoat: new THREE.MeshStandardMaterial({ color: 0x1f2838, roughness: 0.88 }),
  dropperPants: new THREE.MeshStandardMaterial({ color: 0x171c26, roughness: 0.9 }),
  dropperEye: new THREE.MeshBasicMaterial({ color: 0x6ce5ff }),

  spikerSkin: new THREE.MeshStandardMaterial({ color: 0x453b4a, roughness: 0.82 }),
  spikerEye: new THREE.MeshBasicMaterial({ color: 0xc56bff }),

  hazmatSuit: new THREE.MeshStandardMaterial({ color: 0xa68928, roughness: 0.62 }),
  hazmatDark: new THREE.MeshStandardMaterial({ color: 0x20242b, roughness: 0.55, metalness: 0.35 }),
  hazmatVisor: new THREE.MeshStandardMaterial({ color: 0x121820, roughness: 0.2, metalness: 0.8 }),
  hazmatTank: new THREE.MeshBasicMaterial({ color: 0x44ff88 }),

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
  invisibleHitbox: new THREE.MeshBasicMaterial({ visible: false }),
};

/**
 * Paint a genuinely grotesque, high-detail rotting zombie face CanvasTexture (256x256):
 * mottled corpse skin, necrotic veins, deep hollow black eye sockets with pinprick eyes,
 * exposed skull nose cavity, torn lipless bloody mouth with crooked rotting teeth, and cheek rot!
 */
function createRottingFaceTexture(variant = "rotten") {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const palettes = {
    rotten: {
      base: "#5b6656",
      bruise: "rgba(38, 22, 34, 0.52)",
      rot: "rgba(28, 38, 24, 0.65)",
      blood: "#6e060c",
      brightBlood: "#a80d17",
      eyeGlow: "#b8ff5c",
      vein: "rgba(32, 16, 26, 0.55)",
      teeth: "#cfc599",
    },
    feral: {
      base: "#634342",
      bruise: "rgba(75, 10, 14, 0.58)",
      rot: "rgba(42, 8, 12, 0.72)",
      blood: "#78050b",
      brightBlood: "#bf111d",
      eyeGlow: "#ff2a3e",
      vein: "rgba(95, 10, 15, 0.65)",
      teeth: "#dbd2b0",
    },
    bloater: {
      base: "#48593f",
      bruise: "rgba(58, 30, 62, 0.55)",
      rot: "rgba(32, 74, 28, 0.68)",
      blood: "#2aa833",
      brightBlood: "#62f556",
      eyeGlow: "#d9ff66",
      vein: "rgba(25, 95, 30, 0.6)",
      teeth: "#9eb372",
    },
    ashen: {
      base: "#333840",
      bruise: "rgba(18, 20, 26, 0.65)",
      rot: "rgba(14, 16, 20, 0.72)",
      blood: "#52070c",
      brightBlood: "#870b14",
      eyeGlow: "#7f8c9e",
      vein: "rgba(16, 18, 22, 0.7)",
      teeth: "#b5b0a0",
    },
    frost: {
      base: "#465266",
      bruise: "rgba(24, 28, 48, 0.58)",
      rot: "rgba(18, 26, 38, 0.68)",
      blood: "#630712",
      brightBlood: "#9e0e1e",
      eyeGlow: "#75ecff",
      vein: "rgba(20, 35, 58, 0.65)",
      teeth: "#c8d0d8",
    },
    spiker: {
      base: "#45394a",
      bruise: "rgba(32, 14, 42, 0.62)",
      rot: "rgba(22, 10, 28, 0.72)",
      blood: "#6b0816",
      brightBlood: "#a81026",
      eyeGlow: "#d17dff",
      vein: "rgba(45, 12, 52, 0.68)",
      teeth: "#ded7c2",
    },
    hazmatVisor: {
      base: "#171f26",
      bruise: "rgba(10, 14, 18, 0.7)",
      rot: "rgba(45, 55, 42, 0.45)",
      blood: "#78060d",
      brightBlood: "#b80d18",
      eyeGlow: "#d4ff70",
      vein: "rgba(255,255,255,0.28)",
      teeth: "#c4bb95",
    },
  };
  const pal = palettes[variant] || palettes.rotten;

  // Base dead skin
  ctx.fillStyle = pal.base;
  ctx.fillRect(0, 0, 256, 256);

  // Special cracked blood-smeared gas-mask visor for Hazmat
  if (variant === "hazmatVisor") {
    // Faint rotting face visible behind dark visor glass
    ctx.fillStyle = "rgba(74, 88, 68, 0.48)";
    ctx.beginPath();
    ctx.ellipse(128, 128, 92, 98, 0, 0, Math.PI * 2);
    ctx.fill();

    // Sunken dark eyes peering through glass
    ctx.fillStyle = "#080b0d";
    ctx.beginPath();
    ctx.ellipse(82, 108, 26, 22, -0.1, 0, Math.PI * 2);
    ctx.ellipse(174, 106, 24, 24, 0.12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.eyeGlow;
    ctx.beginPath();
    ctx.arc(82, 108, 6, 0, Math.PI * 2);
    ctx.arc(174, 106, 5, 0, Math.PI * 2);
    ctx.fill();

    // Shattered glass cracks
    ctx.strokeStyle = "rgba(210, 235, 245, 0.72)";
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + 0.2;
      ctx.beginPath();
      ctx.moveTo(164, 96);
      ctx.lineTo(164 + Math.cos(a) * 110, 96 + Math.sin(a) * 110);
      ctx.stroke();
    }

    // Dried blood smear splashed across visor
    ctx.fillStyle = "rgba(135, 8, 15, 0.72)";
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(40 + Math.random() * 170, 50 + Math.random() * 150, 6 + Math.random() * 18, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  // Mottled decomposing skin blotches & bruises
  for (let i = 0; i < 42; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 12 + Math.random() * 34;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? pal.bruise : pal.rot);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dark necrotic veins crawling across forehead & cheeks
  ctx.strokeStyle = pal.vein;
  ctx.lineWidth = 2;
  for (let v = 0; v < 12; v++) {
    let vx = Math.random() * 256;
    let vy = Math.random() * 180;
    ctx.beginPath();
    ctx.moveTo(vx, vy);
    for (let s = 0; s < 5; s++) {
      vx += (Math.random() - 0.5) * 34;
      vy += (Math.random() - 0.3) * 28;
      ctx.lineTo(vx, vy);
    }
    ctx.stroke();
  }

  // Heavy furrowed brow shadows & gaunt cheekbone hollows
  ctx.fillStyle = "rgba(10, 8, 12, 0.55)";
  ctx.beginPath();
  ctx.ellipse(42, 152, 26, 40, 0.25, 0, Math.PI * 2);
  ctx.ellipse(214, 152, 26, 40, -0.25, 0, Math.PI * 2);
  ctx.fill();

  // Deep hollow blackened eye sockets (asymmetric & terrifying!)
  const sockets = [
    { x: 78, y: 98, rx: 32, ry: 26, rot: -0.16, pr: 5.5 },
    { x: 178, y: 94, rx: 30, ry: 28, rot: 0.14, pr: 4.5 },
  ];
  if (variant === "bloater") {
    sockets.push({ x: 128, y: 62, rx: 20, ry: 16, rot: 0, pr: 4.5 });
  }
  for (const sk of sockets) {
    // Bruised outer socket halo
    const halo = ctx.createRadialGradient(sk.x, sk.y, 10, sk.x, sk.y, sk.rx + 18);
    halo.addColorStop(0, "rgba(18, 6, 10, 0.96)");
    halo.addColorStop(0.6, "rgba(42, 12, 18, 0.65)");
    halo.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(sk.x, sk.y, sk.rx + 18, 0, Math.PI * 2);
    ctx.fill();

    // Pitch-black sunken socket
    ctx.fillStyle = "#070406";
    ctx.beginPath();
    ctx.ellipse(sk.x, sk.y, sk.rx, sk.ry, sk.rot, 0, Math.PI * 2);
    ctx.fill();

    // Unsettling tiny bloodshot milky eye + pinprick iris buried inside the dark socket
    ctx.fillStyle = "rgba(120, 20, 24, 0.6)";
    ctx.beginPath();
    ctx.arc(sk.x, sk.y + 1, sk.pr + 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = pal.eyeGlow;
    ctx.beginPath();
    ctx.arc(sk.x, sk.y + 1, sk.pr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Torn rotting nasal cavity (dark exposed skull nose slit!)
  ctx.fillStyle = "#0e0608";
  ctx.beginPath();
  ctx.moveTo(128, 114);
  ctx.lineTo(114, 146);
  ctx.lineTo(125, 142);
  ctx.lineTo(128, 149);
  ctx.lineTo(131, 142);
  ctx.lineTo(142, 146);
  ctx.closePath();
  ctx.fill();

  // Open rotting cheek wound exposing raw flesh & jawbone on right cheek
  ctx.fillStyle = pal.blood;
  ctx.beginPath();
  ctx.ellipse(196, 166, 28, 18, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1c0204";
  ctx.beginPath();
  ctx.ellipse(196, 166, 18, 10, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pal.teeth;
  ctx.fillRect(184, 162, 22, 6);

  // Grotesque wide torn lipless mouth & screaming/grinning black jaw cavern
  const mouthW = variant === "feral" ? 136 : 118;
  const mouthH = variant === "feral" ? 56 : 46;
  const mouthY = 194;

  // Torn crimson gum & bloody lip shreds
  ctx.fillStyle = pal.blood;
  ctx.beginPath();
  ctx.ellipse(128, mouthY, mouthW * 0.58, mouthH * 0.65, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pitch-black open mouth interior
  ctx.fillStyle = "#090102";
  ctx.beginPath();
  ctx.ellipse(128, mouthY, mouthW * 0.48, mouthH * 0.48, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crooked, jagged decaying teeth (upper & lower rows with creepy missing gaps!)
  for (let i = 0; i < 9; i++) {
    if (i === 2 || i === 6) continue; // missing broken teeth!
    const tx = 128 - mouthW * 0.4 + i * (mouthW * 0.1);
    const tW = 8 + (i % 2) * 2;
    const tH = 14 + (i % 3) * 4;
    // Upper tooth
    ctx.fillStyle = pal.teeth;
    ctx.fillRect(tx, mouthY - mouthH * 0.44, tW, tH);
    ctx.fillStyle = pal.blood;
    ctx.fillRect(tx, mouthY - mouthH * 0.46, tW, 4);

    // Lower jagged tooth
    if (i !== 4) {
      const bH = 12 + ((i + 1) % 3) * 4;
      ctx.fillStyle = pal.teeth;
      ctx.fillRect(tx + 2, mouthY + mouthH * 0.44 - bH, tW - 1, bH);
      ctx.fillStyle = pal.blood;
      ctx.fillRect(tx + 2, mouthY + mouthH * 0.41, tW - 1, 4);
    }
  }

  // Dripping dried & fresh crimson blood / toxic bile running down chin & from eyes
  ctx.fillStyle = pal.brightBlood;
  for (let d = 0; d < 8; d++) {
    const dx = 72 + d * 16 + (Math.random() - 0.5) * 6;
    const dh = 16 + Math.random() * 44;
    ctx.fillRect(dx, mouthY + 12, 4 + Math.random() * 3, dh);
  }
  // Blood tears dripping from one eye socket
  ctx.fillStyle = pal.blood;
  ctx.fillRect(74, 118, 5, 36);
  ctx.fillRect(84, 120, 3, 24);

  // Toxic oozing pustules for Bloater face
  if (variant === "bloater") {
    ctx.fillStyle = "#72ff66";
    for (const [bx, by, br] of [[44, 72, 13], [212, 114, 16], [56, 158, 11], [156, 48, 10]]) {
      ctx.beginPath();
      ctx.arc(bx, by, br, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const FACE_MATS = {
  rotten: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("rotten"), roughness: 0.75 }),
  feral: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("feral"), roughness: 0.68 }),
  bloater: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("bloater"), roughness: 0.62 }),
  ashen: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("ashen"), roughness: 0.88 }),
  frost: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("frost"), roughness: 0.72 }),
  spiker: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("spiker"), roughness: 0.74 }),
  hazmatVisor: new THREE.MeshStandardMaterial({ map: createRottingFaceTexture("hazmatVisor"), roughness: 0.32, metalness: 0.45 }),
};

/**
 * Create a BoxGeometry head whose +Z front face displays the horrifying rotting zombie face texture!
 */
function createRottingHeadMesh(w, h, d, faceKey, sideMat, reg) {
  const faceMat = FACE_MATS[faceKey] || FACE_MATS.rotten;
  // BoxGeometry material order: [+X, -X, +Y, -Y, +Z (FRONT), -Z]
  const mats = [sideMat, sideMat, sideMat, sideMat, faceMat, sideMat];
  return reg(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats), "head");
}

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

  const cranium = createRottingHeadMesh(0.36, 0.4, 0.36, "rotten", SHARED_MATS.walkerSkin, reg);
  headGroup.add(cranium);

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

  const head = createRottingHeadMesh(0.32, 0.38, 0.34, "feral", SHARED_MATS.runnerSkin, reg);
  headGroup.add(head);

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

  const head = createRottingHeadMesh(0.44, 0.42, 0.42, "bloater", SHARED_MATS.bloaterSkin, reg);
  headGroup.add(head);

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

  const head = createRottingHeadMesh(0.44, 0.44, 0.44, "feral", SHARED_MATS.bruteSkin, reg);
  headGroup.add(head);

  const helmet = reg(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.2, 0.48), SHARED_MATS.bruteArmor), "head");
  helmet.position.set(0, 0.16, -0.02);
  headGroup.add(helmet);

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

/**
 * 5. CRAWLER: Permanently low ground-crawling zombie with torn dragging lower legs & long pulling arms!
 */
function buildCrawlerModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = 0.08;
  bodyPivot.rotation.x = 1.24;
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.78, 0);
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.28), SHARED_MATS.crawlerShirt), "body");
  chest.position.set(0, 0.34, 0);
  torsoPivot.add(chest);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.12);
  headGroup.rotation.x = -0.98; // Tilts head clearly upward so its rotting face stares straight at you!
  torsoPivot.add(headGroup);

  const head = createRottingHeadMesh(0.38, 0.38, 0.38, "rotten", SHARED_MATS.crawlerSkin, reg);
  headGroup.add(head);

  // Long muscular pulling arms reaching ahead
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.32, 0.54, 0.04);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.66, 6), SHARED_MATS.crawlerSkin), "leftArm");
  lArm.position.set(0, -0.26, 0.24);
  lArm.rotation.x = -1.15;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.crawlerSkin, null, reg, "leftArm", 1.1, true);
  lHand.handGroup.position.set(0, -0.44, 0.56);
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.32, 0.54, 0.04);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.66, 6), SHARED_MATS.crawlerSkin), "rightArm");
  rArm.position.set(0, -0.26, 0.24);
  rArm.rotation.x = -1.15;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.crawlerSkin, null, reg, "rightArm", 1.1, true);
  rHand.handGroup.position.set(0, -0.44, 0.56);
  rightArmPivot.add(rHand.handGroup);

  // Short tattered dragging leg stubs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.78, 0);
  bodyPivot.add(leftLegPivot);
  const lStub = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.36, 5), SHARED_MATS.stumpBlood), "leftLeg");
  lStub.position.y = -0.18;
  leftLegPivot.add(lStub);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.78, 0);
  bodyPivot.add(rightLegPivot);
  const rStub = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.05, 0.32, 5), SHARED_MATS.stumpBlood), "rightLeg");
  rStub.position.y = -0.16;
  rightLegPivot.add(rStub);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.62, 0.05), headR: 0.095,
    leftArmPos: new THREE.Vector3(-0.3, 0.54, 0.04), rightArmPos: new THREE.Vector3(0.3, 0.54, 0.04), armR: 0.075,
    leftLegPos: new THREE.Vector3(-0.14, 0.76, 0), rightLegPos: new THREE.Vector3(0.14, 0.76, 0), legR: 0.08,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot,
      leftFingers: lHand.fingersPivot, rightFingers: rHand.fingersPivot,
    },
  };
}

/**
 * 6. CAMO (Concrete Stalker): Blended dark asphalt/concrete silhouette with jagged rubble shoulders & dim slate eyes!
 */
function buildCamoModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.84, 0);
  torsoPivot.rotation.x = 0.28;
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.DodecahedronGeometry(0.34, 0), SHARED_MATS.camoConcrete), "body");
  chest.scale.set(0.95, 1.15, 0.7);
  chest.position.set(0, 0.38, 0);
  torsoPivot.add(chest);

  // Rubble-like jagged camouflage crust on shoulders
  const rockL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), SHARED_MATS.camoAsphalt);
  rockL.position.set(-0.3, 0.62, -0.05);
  torsoPivot.add(rockL);
  const rockR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.15, 0), SHARED_MATS.camoConcrete);
  rockR.position.set(0.28, 0.58, -0.06);
  torsoPivot.add(rockR);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.82, 0.06);
  torsoPivot.add(headGroup);

  const head = createRottingHeadMesh(0.35, 0.38, 0.35, "ashen", SHARED_MATS.camoAsphalt, reg);
  headGroup.add(head);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.32, 0.56, 0.02);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.64, 6), SHARED_MATS.camoConcrete), "leftArm");
  lArm.position.set(0, -0.22, 0.24);
  lArm.rotation.x = -1.15;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.camoAsphalt, null, reg, "leftArm", 1.0, false);
  lHand.handGroup.position.set(0, -0.35, 0.55);
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.32, 0.56, 0.02);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.052, 0.64, 6), SHARED_MATS.camoConcrete), "rightArm");
  rArm.position.set(0, -0.22, 0.24);
  rArm.rotation.x = -1.15;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.camoAsphalt, null, reg, "rightArm", 1.0, false);
  rHand.handGroup.position.set(0, -0.35, 0.55);
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.84, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.84, 6), SHARED_MATS.camoAsphalt), "leftLeg");
  lLeg.position.y = -0.42;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.84, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.072, 0.84, 6), SHARED_MATS.camoAsphalt), "rightLeg");
  rLeg.position.y = -0.42;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.68, 0.04), headR: 0.1,
    leftArmPos: new THREE.Vector3(-0.3, 0.56, 0.02), rightArmPos: new THREE.Vector3(0.3, 0.56, 0.02), armR: 0.075,
    leftLegPos: new THREE.Vector3(-0.15, 0.82, 0), rightLegPos: new THREE.Vector3(0.15, 0.82, 0), legR: 0.09,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot,
      leftFingers: lHand.fingersPivot, rightFingers: rHand.fingersPivot,
    },
  };
}

/**
 * 7. DROPPER (Sky Ambush Leaper): Plummets from the night sky with shredded wing-like coat & icy blue eyes!
 */
function buildDropperModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.86, 0);
  torsoPivot.rotation.x = 0.34;
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.66, 6), SHARED_MATS.dropperCoat), "body");
  chest.position.set(0, 0.34, 0);
  torsoPivot.add(chest);

  // Shredded cape/wing strips fluttering behind
  const wingL = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.55, 0.04), SHARED_MATS.dropperCoat);
  wingL.position.set(-0.32, 0.42, -0.18);
  wingL.rotation.set(0.2, -0.45, 0.3);
  torsoPivot.add(wingL);
  const wingR = wingL.clone();
  wingR.position.x = 0.32;
  wingR.rotation.set(0.2, 0.45, -0.3);
  torsoPivot.add(wingR);

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.78, 0.09);
  torsoPivot.add(headGroup);

  const head = createRottingHeadMesh(0.34, 0.38, 0.34, "frost", SHARED_MATS.dropperSkin, reg);
  headGroup.add(head);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.3, 0.58, 0.04);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.68, 6), SHARED_MATS.dropperSkin), "leftArm");
  lArm.position.set(-0.04, -0.26, 0.22);
  lArm.rotation.x = -0.95;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.dropperSkin, SHARED_MATS.runnerClaw, reg, "leftArm", 1.05, true);
  lHand.handGroup.position.set(-0.05, -0.46, 0.5);
  lHand.handGroup.rotation.x = 0.35;
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.3, 0.58, 0.04);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.68, 6), SHARED_MATS.dropperSkin), "rightArm");
  rArm.position.set(0.04, -0.26, 0.22);
  rArm.rotation.x = -0.95;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.dropperSkin, SHARED_MATS.runnerClaw, reg, "rightArm", 1.05, true);
  rHand.handGroup.position.set(0.05, -0.46, 0.5);
  rHand.handGroup.rotation.x = 0.35;
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 0.86, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.86, 6), SHARED_MATS.dropperPants), "leftLeg");
  lLeg.position.y = -0.43;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 0.86, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.06, 0.86, 6), SHARED_MATS.dropperPants), "rightLeg");
  rLeg.position.y = -0.43;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.66, 0.06), headR: 0.095,
    leftArmPos: new THREE.Vector3(-0.28, 0.58, 0.04), rightArmPos: new THREE.Vector3(0.28, 0.58, 0.04), armR: 0.07,
    leftLegPos: new THREE.Vector3(-0.14, 0.84, 0), rightLegPos: new THREE.Vector3(0.14, 0.84, 0), legR: 0.08,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot,
      leftFingers: lHand.fingersPivot, rightFingers: rHand.fingersPivot,
    },
  };
}

/**
 * 8. SPIKER (Tall Bone-Spiked Freak): Elongated ~2.25m gaunt silhouette covered in protruding pale bone spikes!
 */
function buildSpikerModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 1.08, 0);
  bodyPivot.add(torsoPivot);

  const chest = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.86, 6), SHARED_MATS.spikerSkin), "body");
  chest.position.set(0, 0.44, 0);
  torsoPivot.add(chest);

  // Crown of jagged bone spikes jutting out from shoulders & chest
  const spikeCoords = [
    [-0.28, 0.82, 0, 0.2, 0.7],
    [0.28, 0.82, 0, 0.2, -0.7],
    [-0.22, 0.6, -0.16, -0.9, 0.4],
    [0.22, 0.6, -0.16, -0.9, -0.4],
    [0, 0.72, -0.2, -1.1, 0],
    [0, 0.46, 0.16, 1.1, 0],
  ];
  for (const [sx, sy, sz, rx, rz] of spikeCoords) {
    const sp = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.34, 4), SHARED_MATS.bone);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, 0, rz);
    torsoPivot.add(sp);
  }

  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.02, 0.05);
  torsoPivot.add(headGroup);

  const head = createRottingHeadMesh(0.3, 0.42, 0.32, "spiker", SHARED_MATS.spikerSkin, reg);
  headGroup.add(head);

  const horn = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.28, 4), SHARED_MATS.bone);
  horn.position.set(0, 0.3, -0.02);
  headGroup.add(horn);

  // Very long spindly spiked arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.26, 0.76, 0.02);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.86, 5), SHARED_MATS.spikerSkin), "leftArm");
  lArm.position.set(0, -0.34, 0.26);
  lArm.rotation.x = -0.88;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.spikerSkin, SHARED_MATS.bone, reg, "leftArm", 1.15, true);
  lHand.handGroup.position.set(0, -0.6, 0.58);
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.26, 0.76, 0.02);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.86, 5), SHARED_MATS.spikerSkin), "rightArm");
  rArm.position.set(0, -0.34, 0.26);
  rArm.rotation.x = -0.88;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.spikerSkin, SHARED_MATS.bone, reg, "rightArm", 1.15, true);
  rHand.handGroup.position.set(0, -0.6, 0.58);
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.14, 1.08, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 1.08, 5), SHARED_MATS.spikerSkin), "leftLeg");
  lLeg.position.y = -0.54;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.14, 1.08, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.048, 1.08, 5), SHARED_MATS.spikerSkin), "rightLeg");
  rLeg.position.y = -0.54;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.88, 0.04), headR: 0.09,
    leftArmPos: new THREE.Vector3(-0.24, 0.76, 0.02), rightArmPos: new THREE.Vector3(0.24, 0.76, 0.02), armR: 0.065,
    leftLegPos: new THREE.Vector3(-0.14, 1.06, 0), rightLegPos: new THREE.Vector3(0.14, 1.06, 0), legR: 0.075,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot,
      leftFingers: lHand.fingersPivot, rightFingers: rHand.fingersPivot,
    },
  };
}

/**
 * 9. HAZMAT (Infected Quarantine Worker): Weathered yellow hazmat suit, gas-mask hood & glowing bio tank!
 */
function buildHazmatModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.86, 0);
  torsoPivot.rotation.x = 0.14;
  bodyPivot.add(torsoPivot);

  const suit = reg(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.7, 0.34), SHARED_MATS.hazmatSuit), "body");
  suit.position.set(0, 0.38, 0);
  torsoPivot.add(suit);

  // Oxygen/Bio backpack tank on back
  const pack = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 7), SHARED_MATS.hazmatDark);
  pack.position.set(-0.1, 0.42, -0.25);
  torsoPivot.add(pack);
  const pack2 = pack.clone();
  pack2.position.x = 0.1;
  torsoPivot.add(pack2);
  const tankGlow = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.08, 0.06), SHARED_MATS.hazmatTank);
  tankGlow.position.set(0, 0.52, -0.34);
  torsoPivot.add(tankGlow);

  // Hooded gas-mask head
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.88, 0.04);
  torsoPivot.add(headGroup);

  const hood = reg(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.4, 0.38), SHARED_MATS.hazmatSuit), "head");
  headGroup.add(hood);

  const visor = reg(new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.24, 0.06), [
    SHARED_MATS.hazmatDark,
    SHARED_MATS.hazmatDark,
    SHARED_MATS.hazmatDark,
    SHARED_MATS.hazmatDark,
    FACE_MATS.hazmatVisor,
    SHARED_MATS.hazmatDark,
  ]), "head");
  visor.position.set(0, 0.04, 0.18);
  headGroup.add(visor);

  const maskSnout = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.14, 6), SHARED_MATS.hazmatDark);
  maskSnout.rotation.x = Math.PI / 2;
  maskSnout.position.set(0, -0.1, 0.22);
  headGroup.add(maskSnout);

  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37, 0.6, 0.03);
  torsoPivot.add(leftArmPivot);
  const lArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.62, 6), SHARED_MATS.hazmatSuit), "leftArm");
  lArm.position.set(0, -0.22, 0.22);
  lArm.rotation.x = -1.1;
  leftArmPivot.add(lArm);
  const lHand = buildZombieHand(SHARED_MATS.hazmatDark, SHARED_MATS.hazmatDark, reg, "leftArm", 1.1, false);
  lHand.handGroup.position.set(0, -0.34, 0.52);
  leftArmPivot.add(lHand.handGroup);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37, 0.6, 0.03);
  torsoPivot.add(rightArmPivot);
  const rArm = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.076, 0.62, 6), SHARED_MATS.hazmatSuit), "rightArm");
  rArm.position.set(0, -0.22, 0.22);
  rArm.rotation.x = -1.1;
  rightArmPivot.add(rArm);
  const rHand = buildZombieHand(SHARED_MATS.hazmatDark, SHARED_MATS.hazmatDark, reg, "rightArm", 1.1, false);
  rHand.handGroup.position.set(0, -0.34, 0.52);
  rightArmPivot.add(rHand.handGroup);

  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.16, 0.86, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.86, 6), SHARED_MATS.hazmatSuit), "leftLeg");
  lLeg.position.y = -0.43;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.16, 0.86, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = reg(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.86, 6), SHARED_MATS.hazmatSuit), "rightLeg");
  rLeg.position.y = -0.43;
  rightLegPivot.add(rLeg);

  const stumps = attachStumpsToModel(torsoPivot, bodyPivot, {
    headPos: new THREE.Vector3(0, 0.74, 0.04), headR: 0.115,
    leftArmPos: new THREE.Vector3(-0.34, 0.6, 0.03), rightArmPos: new THREE.Vector3(0.34, 0.6, 0.03), armR: 0.09,
    leftLegPos: new THREE.Vector3(-0.16, 0.84, 0), rightLegPos: new THREE.Vector3(0.16, 0.84, 0), legR: 0.105,
  });

  return {
    root, bodyPivot, hitMeshes, byPart, flashTargets, stumps,
    parts: {
      torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot,
      leftFingers: lHand.fingersPivot, rightFingers: rHand.fingersPivot,
    },
  };
}

/**
 * 10. MUTATED GIANT RAT: Loads the real PolyHaven GLB model (./glb/street-rat-polyhaven.glb)!
 */
function buildRatModel(zombieRef) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const { hitMeshes, byPart, flashTargets, reg } = makePartRegistry(zombieRef);

  const torsoPivot = new THREE.Group();
  bodyPivot.add(torsoPivot);

  const modelSlot = new THREE.Group();
  torsoPivot.add(modelSlot);

  // Invisible headshot hitbox positioned at the rat's head/snout so headshots work!
  const headGroup = new THREE.Group();
  headGroup.position.set(0, ratHeadOffsetY, ratHeadOffsetZ);
  torsoPivot.add(headGroup);

  const headHitbox = new THREE.Mesh(
    new THREE.SphereGeometry(0.22, 6, 5),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  headHitbox.userData = { zombie: zombieRef, part: "head", origMat: headHitbox.material };
  hitMeshes.push(headHitbox);
  byPart.head.push(headHitbox);
  headGroup.add(headHitbox);

  // Fallback compact body mesh if GLB is still downloading on frame 1
  const fallbackMesh = reg(
    new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.85), SHARED_MATS.camoAsphalt),
    "body"
  );
  fallbackMesh.position.set(0, 0.16, 0);
  modelSlot.add(fallbackMesh);

  function mountGlb(proto) {
    modelSlot.remove(fallbackMesh);
    const fbIdx = hitMeshes.indexOf(fallbackMesh);
    if (fbIdx >= 0) hitMeshes.splice(fbIdx, 1);
    const flIdx = flashTargets.indexOf(fallbackMesh);
    if (flIdx >= 0) flashTargets.splice(flIdx, 1);

    const clone = proto.clone(true);
    clone.traverse((child) => {
      if (child.isMesh) {
        reg(child, "body");
      }
    });
    modelSlot.add(clone);
    headGroup.position.set(0, ratHeadOffsetY, ratHeadOffsetZ);
  }

  if (ratModelPrototype) {
    mountGlb(ratModelPrototype);
  } else {
    ratLoadListeners.push(mountGlb);
  }

  // Dummy pivots so shared animation code stays clean and null-safe
  const leftArmPivot = new THREE.Group();
  const rightArmPivot = new THREE.Group();
  const leftLegPivot = new THREE.Group();
  const rightLegPivot = new THREE.Group();
  const headStump = createBloodyStump(0.1, false);
  headStump.position.set(0, ratHeadOffsetY, ratHeadOffsetZ);
  torsoPivot.add(headStump);

  return {
    root,
    bodyPivot,
    hitMeshes,
    byPart,
    flashTargets,
    stumps: { head: headStump, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null },
    parts: { torsoPivot, headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot },
  };
}

/**
 * Build an animated custom 3D zombie from our 5 procedural GLB assets (zombie_01..zombie_05.glb).
 * Supports real AnimationMixer (walk / attack / idle), anatomical limb raycasting,
 * real headshots, limb dismemberment with bloody stumps, and async hot-swap if spawned on frame 1!
 */
function buildCustomGlbZombieModel(typeKey, zombieRef) {
  const mapCfg = TYPE_TO_CUSTOM_GLB[typeKey] || TYPE_TO_CUSTOM_GLB.walker;
  const asset = CUSTOM_ZOMBIE_GLBS[mapCfg.assetKey] || CUSTOM_ZOMBIE_GLBS.z01;

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const modelSlot = new THREE.Group();
  bodyPivot.add(modelSlot);

  const hitMeshes = [];
  const byPart = { head: [], body: [], leftArm: [], rightArm: [], leftLeg: [], rightLeg: [] };
  const flashTargets = [];
  const dummy = () => new THREE.Group();

  const result = {
    root,
    bodyPivot,
    hitMeshes,
    byPart,
    flashTargets,
    stumps: { head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null },
    mixer: null,
    actions: {},
    bones: { torso: null, head: null, leftArm: null, rightArm: null, leftLeg: null, rightLeg: null },
    isSkinnedGlb: true,
    parts: {
      torsoPivot: dummy(),
      headGroup: dummy(),
      leftArmPivot: dummy(),
      rightArmPivot: dummy(),
      leftLegPivot: dummy(),
      rightLegPivot: dummy(),
    },
  };

  // Temporary invisible proxy hitbox only if GLB is still downloading on frame 1
  const tempProxy = new THREE.Mesh(SHARED_GEOS.stumpSphere, SHARED_MATS.invisibleHitbox);
  tempProxy.position.set(0, mapCfg.height * 0.55, 0);
  tempProxy.scale.set(0.35, mapCfg.height * 0.45, 0.35);
  tempProxy.userData = { zombie: zombieRef, part: "body", origMat: SHARED_MATS.invisibleHitbox, woundParent: bodyPivot };
  modelSlot.add(tempProxy);
  hitMeshes.push(tempProxy);
  byPart.body.push(tempProxy);

  function mountAsset(loadedCfg) {
    if (!loadedCfg || !loadedCfg.scene) return;
    // Clear temporary proxy
    modelSlot.remove(tempProxy);
    hitMeshes.length = 0;
    flashTargets.length = 0;
    for (const k of Object.keys(byPart)) byPart[k].length = 0;

    const scale = mapCfg.height / Math.max(0.1, loadedCfg.rawHeight);
    const clone = loadedCfg.scene.clone(true);
    clone.scale.setScalar(scale);
    clone.position.y = loadedCfg.yOffset * scale;
    modelSlot.add(clone);

    const bones = {
      pelvis: null,
      torso: null,
      neck: null,
      head: null,
      leftArm: null,
      leftForearm: null,
      rightArm: null,
      rightForearm: null,
      leftLeg: null,
      leftShin: null,
      rightLeg: null,
      rightShin: null,
    };
    clone.traverse((obj) => {
      const n = (obj.name || "").toLowerCase();
      if (!bones.pelvis && (n === "pelvis" || n === "pelvismesh")) bones.pelvis = obj;
      else if (!bones.torso && (n === "torso" || n === "torsomesh")) bones.torso = obj;
      else if (!bones.neck && (n === "neck" || n === "neckmesh")) bones.neck = obj;
      else if (!bones.head && (n === "head" || n === "headmesh" || n === "headhelmetmesh")) bones.head = obj;
      else if (!bones.leftArm && (n === "leftupperarm" || n === "leftupperarmmesh")) bones.leftArm = obj;
      else if (!bones.leftForearm && (n === "leftforearm" || n === "leftforearmmesh")) bones.leftForearm = obj;
      else if (!bones.rightArm && (n === "rightupperarm" || n === "rightupperarmmesh")) bones.rightArm = obj;
      else if (!bones.rightForearm && (n === "rightforearm" || n === "rightforearmmesh")) bones.rightForearm = obj;
      else if (!bones.leftLeg && (n === "leftthigh" || n === "leftthighmesh")) bones.leftLeg = obj;
      else if (!bones.leftShin && (n === "leftshin" || n === "leftshinmesh")) bones.leftShin = obj;
      else if (!bones.rightLeg && (n === "rightthigh" || n === "rightthighmesh")) bones.rightLeg = obj;
      else if (!bones.rightShin && (n === "rightshin" || n === "rightshinmesh")) bones.rightShin = obj;
    });

    // Immediately break out of Bind Pose / A-Pose on frame 0 so the model NEVER renders in T-Pose!
    if (bones.torso) bones.torso.rotation.set(0.22, 0, 0.05);
    if (bones.head) bones.head.rotation.set(-0.12, 0, 0.11);
    if (bones.leftArm) bones.leftArm.rotation.set(-0.26, 0.06, -0.42);
    if (bones.rightArm) bones.rightArm.rotation.set(-0.26, -0.06, 0.42);
    if (bones.leftForearm) bones.leftForearm.rotation.set(-0.28, 0, 0);
    if (bones.rightForearm) bones.rightForearm.rotation.set(-0.28, 0, 0);
    if (bones.leftShin) bones.leftShin.rotation.set(0.14, 0, 0);
    if (bones.rightShin) bones.rightShin.rotation.set(0.14, 0, 0);

    // Classify every mesh by walking up its anatomical joint hierarchy
    const classifyPart = (mesh) => {
      let cur = mesh;
      while (cur && cur !== clone) {
        if (cur === bones.head) return { part: "head", woundParent: bones.head };
        if (cur === bones.leftArm) return { part: "leftArm", woundParent: bones.leftArm };
        if (cur === bones.rightArm) return { part: "rightArm", woundParent: bones.rightArm };
        if (cur === bones.leftLeg) return { part: "leftLeg", woundParent: bones.leftLeg };
        if (cur === bones.rightLeg) return { part: "rightLeg", woundParent: bones.rightLeg };
        cur = cur.parent;
      }
      return { part: "body", woundParent: bones.torso || bodyPivot };
    };

    clone.traverse((obj) => {
      if (obj.isMesh) {
        obj.frustumCulled = false;
        obj.castShadow = true;
        obj.receiveShadow = true;
        const { part, woundParent } = classifyPart(obj);
        obj.userData = { zombie: zombieRef, part, origMat: obj.material, woundParent };
        hitMeshes.push(obj);
        flashTargets.push(obj);
        byPart[part].push(obj);
      }
    });

    // Generous invisible head hitbox sphere so fast FPS headshots feel ultra-crisp!
    const invScale = 1 / Math.max(0.001, scale);
    let eyeGlowGroup = null;
    if (bones.head) {
      const headHb = new THREE.Mesh(SHARED_GEOS.stumpSphere, SHARED_MATS.invisibleHitbox);
      headHb.scale.setScalar((zombieRef.isBoss ? 0.28 : 0.18) * invScale);
      headHb.position.set(0, 0.14 * invScale, 0.01 * invScale);
      headHb.userData = { zombie: zombieRef, part: "head", origMat: SHARED_MATS.invisibleHitbox, woundParent: bones.head };
      bones.head.add(headHb);
      hitMeshes.push(headHb);
      byPart.head.push(headHb);

      // Glowing Blood-Moon night eyes attached cleanly to Head bone (toggled during Blackout Night!)
      eyeGlowGroup = new THREE.Group();
      const eyeMat = new THREE.MeshBasicMaterial({
        color: zombieRef.isBoss ? 0xff4da6 : zombieRef.explosive ? 0x6bff4d : 0xff2222,
        fog: false,
      });
      const eyeGeo = new THREE.SphereGeometry(zombieRef.isBoss ? 0.019 : 0.014, 6, 5);
      const eL = new THREE.Mesh(eyeGeo, eyeMat);
      const eR = new THREE.Mesh(eyeGeo, eyeMat);
      const eX = zombieRef.isBoss ? 0.044 : 0.034;
      const eY = zombieRef.isBoss ? 0.150 : 0.146;
      const eZ = zombieRef.isBoss ? 0.118 : 0.095;
      eL.position.set(eX, eY, eZ);
      eR.position.set(-eX, eY, eZ);
      eyeGlowGroup.add(eL, eR);
      eyeGlowGroup.visible = !!zombieRef.blackoutEyes;
      bones.head.add(eyeGlowGroup);
    }

    // Attach bloody stumps cleanly at each real anatomical joint origin (hidden until severed!)
    const isAcid = !!zombieRef.explosive;
    function attachJointStump(joint, fallbackParent, radius, fallbackY = 0) {
      const st = createBloodyStump(radius * invScale, isAcid);
      if (joint && joint.parent) {
        st.position.copy(joint.position);
        joint.parent.add(st);
        return st;
      }
      if (fallbackParent) {
        st.position.set(0, fallbackY * invScale, 0);
        fallbackParent.add(st);
        return st;
      }
      return null;
    }

    const stumps = {
      head: attachJointStump(bones.head, bones.torso || bodyPivot, 0.095, 0.44),
      leftArm: attachJointStump(bones.leftArm, bones.torso || bodyPivot, 0.078, 0.30),
      rightArm: attachJointStump(bones.rightArm, bones.torso || bodyPivot, 0.078, 0.30),
      leftLeg: attachJointStump(bones.leftLeg, bodyPivot, 0.095, 0.85),
      rightLeg: attachJointStump(bones.rightLeg, bodyPivot, 0.095, 0.85),
    };

    // Store exact rest coordinates of Pelvis + per-zombie randomized arm reach personality!
    const armRoll = Math.random();
    let armStyle = "both";
    if (mapCfg.assetKey === "boss01") {
      armStyle = "both";
    } else if (mapCfg.assetKey === "z04") {
      // Businessman with right briefcase: mostly left-arm reach, sometimes both or right briefcase swing
      armStyle = armRoll < 0.55 ? "leftOnly" : armRoll < 0.80 ? "asymmetric" : "both";
    } else if (mapCfg.assetKey === "z05") {
      // Bloater with left beer bottle: mostly right-arm reach, sometimes both or asymmetric
      armStyle = armRoll < 0.55 ? "rightOnly" : armRoll < 0.80 ? "asymmetric" : "both";
    } else {
      // Varied horde: single left arm (28%), single right arm (28%), both arms (28%), asymmetric (16%)
      if (armRoll < 0.28) armStyle = "leftOnly";
      else if (armRoll < 0.56) armStyle = "rightOnly";
      else if (armRoll < 0.84) armStyle = "both";
      else armStyle = "asymmetric";
    }
    const gaitMeta = {
      assetKey: mapCfg.assetKey,
      armStyle,
      asymHighLeft: Math.random() < 0.5,
      dragLeftLeg: Math.random() < 0.35, // Randomly drag either left or right leg while shambling!
      pelvisRestX: bones.pelvis ? bones.pelvis.position.x : 0,
      pelvisRestY: bones.pelvis ? bones.pelvis.position.y : 0.92,
      pelvisRestZ: bones.pelvis ? bones.pelvis.position.z : 0,
      headTiltBias: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.10),
    };

    const parts = {
      torsoPivot: bones.torso || dummy(),
      headGroup: bones.head || bones.torso || dummy(),
      leftArmPivot: bones.leftArm || dummy(),
      rightArmPivot: bones.rightArm || dummy(),
      leftLegPivot: bones.leftLeg || dummy(),
      rightLegPivot: bones.rightLeg || dummy(),
    };

    // Apply onto both result (for sync init) and live zombieRef (if async hot-swapped)
    result.bones = bones;
    result.stumps = stumps;
    result.mixer = null;
    result.actions = {};
    result.parts = parts;
    result.gaitMeta = gaitMeta;
    result.useProceduralGait = true;
    result.eyeGlowGroup = eyeGlowGroup;

    if (zombieRef && zombieRef.mesh === root) {
      zombieRef.bones = bones;
      zombieRef.stumps = stumps;
      zombieRef.mixer = null;
      zombieRef.actions = {};
      zombieRef.parts = parts;
      zombieRef.gaitMeta = gaitMeta;
      zombieRef.useProceduralGait = true;
      zombieRef.eyeGlowGroup = eyeGlowGroup;
    }
  }

  if (asset.scene) {
    mountAsset(asset);
  } else {
    asset.listeners.push(mountAsset);
  }

  return result;
}

function createZombieModel(typeKey, zombieRef) {
  if (typeKey === "rat") {
    return buildRatModel(zombieRef);
  }
  return buildCustomGlbZombieModel(typeKey, zombieRef);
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
    this.ambientRats = [];
    this.ratRespawnTimers = [];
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

    this.zombiesById = new Map();
    this.pickupsById = new Map();
    this.nextZombieId = 1;
    this.nextPickupId = 1;
    this.onNetEvent = null;

    this.wave = 1;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.waveCooldown = 0;
    this.groanTimer = 2.5;
    this.whisperTimer = 1.2;

    // Boss, Blackout, Burning & Shockwave state
    this.blackoutMode = false;
    this.pauseWaveAdvance = false;
    this.pendingBossSpawn = false;
    this.hordeScale = 1.0;
    this.bossProjectiles = [];
    this.bossShockwaves = [];
    this.kickShockwaves = [];

    // Shared geometries/materials for Boss Donuts, Shockwaves & Fire Burn
    this.donutDoughGeo = new THREE.TorusGeometry(0.32, 0.125, 10, 20);
    this.donutIcingGeo = new THREE.TorusGeometry(0.32, 0.118, 8, 18);
    this.donutDoughMat = new THREE.MeshStandardMaterial({ color: 0xc98a42, roughness: 0.72 });
    this.donutIcingMat = new THREE.MeshStandardMaterial({
      color: 0xff69b4,
      emissive: 0x6a113c,
      emissiveIntensity: 0.45,
      roughness: 0.25,
    });
    this.donutSprinkleGeo = new THREE.BoxGeometry(0.055, 0.024, 0.024);
    this.donutSprinkleMats = [
      new THREE.MeshBasicMaterial({ color: 0xffe033 }),
      new THREE.MeshBasicMaterial({ color: 0x33e6ff }),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
      new THREE.MeshBasicMaterial({ color: 0xff3b4d }),
    ];
    this.shockwaveRingGeo = new THREE.RingGeometry(0.76, 1.0, 28);
    this.burnFlameGeo = new THREE.ConeGeometry(0.32, 0.95, 6);
    this.burnFlameMat = new THREE.MeshBasicMaterial({
      color: 0xff6e1a,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.eggYolkGeo = new THREE.SphereGeometry(0.068, 10, 8);
    this.eggWhiteGeo = new THREE.SphereGeometry(0.092, 10, 8);
    this.eggYolkMat = new THREE.MeshStandardMaterial({
      color: 0xffc814,
      emissive: 0x6b4500,
      emissiveIntensity: 0.35,
      roughness: 0.16,
      metalness: 0.02,
    });
    this.eggWhiteMat = new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      transparent: true,
      opacity: 0.82,
      roughness: 0.15,
    });
  }

  reset() {
    for (const z of this.zombies) this.scene.remove(z.mesh);
    for (const r of this.ambientRats) this.scene.remove(r.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    for (const d of this.groundDecals) this.scene.remove(d.mesh);
    for (const b of this.explosionBursts) {
      this.scene.remove(b.mesh);
      b.mesh.material.dispose();
    }
    for (const g of this.goreDebris) this.scene.remove(g.mesh);
    for (const bd of this.bloodDrops) this.scene.remove(bd.mesh);
    for (const dp of this.bossProjectiles) this.scene.remove(dp.mesh);
    for (const sw of this.bossShockwaves) {
      this.scene.remove(sw.mesh);
      sw.mesh.material.dispose();
    }
    for (const kw of this.kickShockwaves) {
      this.scene.remove(kw.mesh);
      kw.mesh.material.dispose();
    }

    this.zombies.length = 0;
    this.ambientRats.length = 0;
    this.ratRespawnTimers.length = 0;
    this.pickups.length = 0;
    this.zombiesById.clear();
    this.pickupsById.clear();
    this.nextZombieId = 1;
    this.nextPickupId = 1;
    this.groundDecals.length = 0;
    this.explosionBursts.length = 0;
    this.goreDebris.length = 0;
    this.bloodDrops.length = 0;
    this.bossProjectiles.length = 0;
    this.bossShockwaves.length = 0;
    this.kickShockwaves.length = 0;
    this.explosionLight.intensity = 0;

    this.wave = 1;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.waveCooldown = 0;
    this.groanTimer = 2.0;
    this.whisperTimer = 1.0;
    this.blackoutMode = false;
    this.pauseWaveAdvance = false;
    this.pendingBossSpawn = false;
    this.hordeScale = 1.0;

    // Populate the yard with 14 harmless scurrying street rats!
    for (let i = 0; i < 14; i++) {
      this._spawnAmbientRat();
    }
  }

  setBlackoutMode(active) {
    this.blackoutMode = !!active;
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      z.blackoutEyes = this.blackoutMode;
      if (z.eyeGlowGroup) z.eyeGlowGroup.visible = this.blackoutMode;
    }
  }

  getActiveBoss() {
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.alive && z.isBoss) {
        return { id: z.id, name: z.label, hp: Math.max(0, Math.round(z.hp)), maxHp: z.maxHp, position: z.position };
      }
    }
    return null;
  }

  igniteZombie(zombie, duration = 4.2, dps = 18) {
    if (!zombie || !zombie.alive) return;
    zombie.burnTimer = Math.max(zombie.burnTimer || 0, duration);
    zombie.burnDps = Math.max(zombie.burnDps || 0, dps);
    if (!zombie.burnMesh && zombie.bodyPivot) {
      const flame = new THREE.Mesh(this.burnFlameGeo, this.burnFlameMat);
      flame.position.set(0, zombie.isBoss ? 1.55 : 1.05, 0.05);
      if (zombie.isBoss) flame.scale.setScalar(1.65);
      zombie.bodyPivot.add(flame);
      zombie.burnMesh = flame;
    }
    if (zombie.burnMesh) zombie.burnMesh.visible = true;
  }

  applyEggFaceBlind(zombie, duration = 5.0) {
    if (!zombie || !zombie.alive || zombie.severed.head) return false;
    zombie.eggBlindTimer = duration;
    const headParent = (zombie.bones && zombie.bones.head) || (zombie.parts && zombie.parts.headGroup);
    if (headParent && !zombie.eggBlindMesh) {
      const splat = new THREE.Group();
      const s = zombie.isBoss ? 1.45 : 1.0;

      // Squashed glossy egg white spread across the zombie's face/eyes
      const whiteBlob = new THREE.Mesh(this.eggWhiteGeo, this.eggWhiteMat);
      whiteBlob.scale.set(1.18 * s, 1.35 * s, 0.32 * s);
      splat.add(whiteBlob);

      // Plump bright yellow egg yolk stuck right over the eyes + dripping yolk drop!
      const yolk = new THREE.Mesh(this.eggYolkGeo, this.eggYolkMat);
      yolk.scale.set(0.95 * s, 0.92 * s, 0.55 * s);
      yolk.position.set(0.008 * s, 0.012 * s, 0.018 * s);
      splat.add(yolk);

      const drip1 = new THREE.Mesh(this.eggYolkGeo, this.eggYolkMat);
      drip1.scale.set(0.32 * s, 0.85 * s, 0.28 * s);
      drip1.position.set(-0.025 * s, -0.055 * s, 0.012 * s);
      splat.add(drip1);

      const drip2 = new THREE.Mesh(this.eggYolkGeo, this.eggYolkMat);
      drip2.scale.set(0.26 * s, 0.65 * s, 0.24 * s);
      drip2.position.set(0.032 * s, -0.048 * s, 0.012 * s);
      splat.add(drip2);

      // Position directly on the front face/eye area (+Z) of the Head bone
      splat.position.set(0, zombie.isBoss ? 0.145 : 0.135, zombie.isBoss ? 0.132 : 0.105);
      headParent.add(splat);
      zombie.eggBlindMesh = splat;
    }
    if (zombie.eggBlindMesh) zombie.eggBlindMesh.visible = true;
    return true;
  }

  spawnBossNow(playerPos, playerCount = 1) {
    const candidates = this.world.spawnPoints.filter(
      (pt) => pt.distanceToSquared(playerPos) > 15 * 15
    );
    const pool = candidates.length > 0 ? candidates : this.world.spawnPoints;
    const base = pool[Math.floor(Math.random() * pool.length)];
    const id = this.nextZombieId++;
    const bossHp = Math.round((1350 + this.wave * 260) * (1 + Math.max(0, playerCount - 1) * 0.45));
    return this._createZombieEntity("boss", id, base.x, base.z, bossHp, bossHp, 0);
  }

  boostHordeMultiplier(mult = 1.5) {
    const prev = this.hordeScale || 1.0;
    this.hordeScale = Math.max(prev, mult);
    let aliveNow = 0;
    for (let i = 0; i < this.zombies.length; i++) if (this.zombies[i].alive) aliveNow++;
    const extraBurst = Math.max(6, Math.round((aliveNow + this.toSpawn) * (this.hordeScale - 1)));
    this.toSpawn = Math.round(this.toSpawn * this.hordeScale) + extraBurst;
    this.spawnTimer = Math.min(this.spawnTimer, 0.25);
  }

  startWave(waveNum, onWaveBanner, playerCount = 1, customCount = null) {
    this.wave = waveNum;
    const baseCount = customCount != null ? customCount : 6 + waveNum * 4;
    this.toSpawn = Math.round(baseCount * (1 + Math.max(0, playerCount - 1) * 0.45) * (this.hordeScale || 1.0));
    this.spawnTimer = 0.6;
    this.waveCooldown = 0;
    this.pendingBossSpawn = waveNum % 3 === 0;
    this.audio.playWaveHorn();
    if (onWaveBanner) onWaveBanner(waveNum, this.pendingBossSpawn);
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
    for (let i = 0; i < this.ambientRats.length; i++) {
      const r = this.ambientRats[i];
      if (r.alive) {
        for (let j = 0; j < r.hitMeshes.length; j++) {
          this._hitMeshesCache.push(r.hitMeshes[j]);
        }
      }
    }
    return this._hitMeshesCache;
  }

  _spawnAmbientRat(nearEdge = false) {
    let sx, sz;
    if (nearEdge) {
      const base = this.world.spawnPoints[Math.floor(Math.random() * this.world.spawnPoints.length)];
      sx = base.x + (Math.random() - 0.5) * 4;
      sz = base.z + (Math.random() - 0.5) * 4;
    } else {
      sx = (Math.random() - 0.5) * 46;
      sz = (Math.random() - 0.5) * 46;
    }

    const pos = new THREE.Vector3(sx, 0, sz);
    resolveCircleObstacles(pos, 0.25, this.world.obstacles);

    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);
    root.position.copy(pos);

    const rat = {
      mesh: root,
      bodyPivot,
      hitMeshes: [],
      position: pos,
      target: new THREE.Vector3((Math.random() - 0.5) * 44, 0, (Math.random() - 0.5) * 44),
      speed: 2.6 + Math.random() * 1.9,
      pauseTimer: Math.random() * 1.2,
      animTime: Math.random() * Math.PI * 2,
      squeakCooldown: 1 + Math.random() * 4,
      alive: true,
      deathTimer: 0,
      vel: new THREE.Vector3(),
    };

    const fallback = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.14, 0.42),
      SHARED_MATS.camoAsphalt
    );
    fallback.position.y = 0.08;
    fallback.userData = { ambientRat: rat };
    bodyPivot.add(fallback);
    rat.hitMeshes.push(fallback);

    const mountGlb = (proto) => {
      bodyPivot.remove(fallback);
      rat.hitMeshes.length = 0;
      const clone = proto.clone(true);
      clone.traverse((child) => {
        if (child.isMesh) {
          child.userData = { ambientRat: rat };
          rat.hitMeshes.push(child);
        }
      });
      bodyPivot.add(clone);
    };

    if (ratModelPrototype) {
      mountGlb(ratModelPrototype);
    } else {
      ratLoadListeners.push(mountGlb);
    }

    this.scene.add(root);
    this.ambientRats.push(rat);
    return rat;
  }

  killAmbientRat(rat, hitDir) {
    if (!rat || !rat.alive) return false;
    rat.alive = false;
    rat.deathTimer = 4.5;

    const dir = hitDir ? hitDir.clone().normalize() : new THREE.Vector3(Math.random() - 0.5, 0, Math.random() - 0.5).normalize();
    rat.vel.set(dir.x * 3.8, 2.4 + Math.random() * 1.4, dir.z * 3.8);

    this._emitBloodSpray(
      new THREE.Vector3(rat.position.x, 0.14, rat.position.z),
      false,
      6,
      2.2,
      2.0
    );
    this._spawnGroundDecal(rat.position.x, rat.position.z, false, 0.52);
    if (this.audio.playRatSqueak) this.audio.playRatSqueak(0.65, 0);

    // Queue a replacement ambient rat to scurry in later
    this.ratRespawnTimers.push(6 + Math.random() * 6);
    return true;
  }

  _updateAmbientRats(dt, elapsed, player) {
    // Respawn killed ambient rats from edges of the yard
    for (let i = this.ratRespawnTimers.length - 1; i >= 0; i--) {
      this.ratRespawnTimers[i] -= dt;
      if (this.ratRespawnTimers[i] <= 0) {
        this.ratRespawnTimers.splice(i, 1);
        this._spawnAmbientRat(true);
      }
    }

    const px = player.position.x;
    const pz = player.position.z;

    for (let i = this.ambientRats.length - 1; i >= 0; i--) {
      const r = this.ambientRats[i];

      if (!r.alive) {
        r.deathTimer -= dt;
        if (r.mesh.position.y > 0.08 || r.vel.y > 0) {
          r.vel.y -= 14 * dt;
          r.position.x += r.vel.x * dt;
          r.position.z += r.vel.z * dt;
          r.mesh.position.y = Math.max(0.08, r.mesh.position.y + r.vel.y * dt);
          resolveCircleObstacles(r.position, 0.22, this.world.obstacles);
          r.mesh.position.x = r.position.x;
          r.mesh.position.z = r.position.z;
          r.bodyPivot.rotation.z = THREE.MathUtils.lerp(r.bodyPivot.rotation.z, Math.PI, Math.min(1, 10 * dt));
        } else {
          r.bodyPivot.rotation.z = Math.PI;
        }
        if (r.deathTimer <= 0) {
          this.scene.remove(r.mesh);
          this.ambientRats.splice(i, 1);
        }
        continue;
      }

      r.squeakCooldown -= dt;

      // Check if player is close -> scatter/flee away from player!
      const pdx = r.position.x - px;
      const pdz = r.position.z - pz;
      const pDist = Math.hypot(pdx, pdz);
      let fleeing = false;

      if (pDist < 4.2 && pDist > 0.01) {
        fleeing = true;
        r.pauseTimer = 0;
        const fx = pdx / pDist;
        const fz = pdz / pDist;
        r.target.set(
          Math.max(-28, Math.min(28, r.position.x + fx * 9 + (Math.random() - 0.5) * 3)),
          0,
          Math.max(-28, Math.min(28, r.position.z + fz * 9 + (Math.random() - 0.5) * 3))
        );
        if (r.squeakCooldown <= 0) {
          const pan = Math.max(-0.9, Math.min(0.9, (pdx * Math.cos(player.yaw) - pdz * Math.sin(player.yaw)) / pDist));
          if (this.audio.playRatSqueak) this.audio.playRatSqueak(Math.max(0.2, 1 - pDist / 6), pan);
          r.squeakCooldown = 2.5 + Math.random() * 3.5;
        }
      }

      if (r.pauseTimer > 0) {
        r.pauseTimer -= dt;
        // Cute nervous sniffing twitch while paused
        r.bodyPivot.position.y = 0;
        r.bodyPivot.rotation.z = Math.sin(elapsed * 18 + r.animTime) * 0.04;
        continue;
      }

      const dx = r.target.x - r.position.x;
      const dz = r.target.z - r.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist < 0.7) {
        // Reached waypoint -> brief sniff pause & pick new random spot in yard
        r.pauseTimer = 0.35 + Math.random() * 1.4;
        r.target.set((Math.random() - 0.5) * 48, 0, (Math.random() - 0.5) * 48);
        continue;
      }

      const spd = fleeing ? r.speed * 1.65 : r.speed;
      const prevX = r.position.x;
      const prevZ = r.position.z;
      r.position.x += (dx / dist) * spd * dt;
      r.position.z += (dz / dist) * spd * dt;
      resolveCircleObstacles(r.position, 0.24, this.world.obstacles);

      // If blocked by an obstacle, immediately pick a new target
      if (Math.hypot(r.position.x - prevX, r.position.z - prevZ) < spd * dt * 0.25) {
        r.target.set((Math.random() - 0.5) * 48, 0, (Math.random() - 0.5) * 48);
      }

      r.mesh.position.set(r.position.x, 0, r.position.z);
      const targetYaw = Math.atan2(dx, dz);
      let diff = ((targetYaw - r.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      r.mesh.rotation.y += diff * Math.min(1, 12 * dt);

      // Scurrying hop & wiggle animation
      r.animTime += dt * spd * 4.5;
      r.bodyPivot.position.y = Math.abs(Math.sin(r.animTime)) * 0.045;
      r.bodyPivot.rotation.z = Math.sin(r.animTime) * 0.12;
      r.bodyPivot.rotation.x = Math.cos(r.animTime) * 0.06;
    }
  }

  _pickTypeForWave() {
    const r = Math.random();
    if (this.wave === 1) {
      // Balanced Wave 1 showcase so all 5 custom GLB zombies appear right away!
      if (r < 0.22) return "walker";   // zombie_04 (西裝上班族)
      if (r < 0.42) return "camo";     // zombie_01 (迷彩軍人)
      if (r < 0.54) return "runner";   // zombie_02 (泳裝女喪屍)
      if (r < 0.62) return "crawler";  // zombie_02 (爬行女喪屍)
      if (r < 0.72) return "dropper";  // zombie_03 (水手服空降女喪屍)
      if (r < 0.82) return "spiker";   // zombie_03 (水手服尖嘯女喪屍)
      return "bloater";                // zombie_05 (大肚酒鬼爆裂屍)
    }
    if (this.wave === 2) {
      if (r < 0.16) return "walker";
      if (r < 0.30) return "camo";
      if (r < 0.40) return "hazmat";
      if (r < 0.54) return "runner";
      if (r < 0.62) return "crawler";
      if (r < 0.72) return "dropper";
      if (r < 0.84) return "spiker";
      return "bloater";
    }
    if (r < 0.11) return "brute";
    if (r < 0.23) return "spiker";
    if (r < 0.34) return "dropper";
    if (r < 0.46) return "camo";
    if (r < 0.55) return "crawler";
    if (r < 0.66) return "hazmat";
    if (r < 0.79) return "bloater";
    if (r < 0.90) return "runner";
    return "walker";
  }

  _createZombieEntity(typeKey, id, spawnX, spawnZ, hpOverride = null, maxHpOverride = null, spawnY = 0) {
    const cfg = ZOMBIE_TYPES[typeKey] || ZOMBIE_TYPES.walker;
    const hpScale = 1 + (this.wave - 1) * 0.1;
    const speedScale = 1 + Math.min(0.35, (this.wave - 1) * 0.04);
    const baseLimbHp = Math.round(cfg.limbHp * (1 + (this.wave - 1) * 0.06));
    const maxHp = maxHpOverride || Math.round(cfg.hp * hpScale);

    // Wide randomized per-zombie movement speed tier (slow shamblers ~0.55x up to fast rushers ~1.68x!)
    const spdRoll = Math.random();
    let speedVariance;
    if (spdRoll < 0.26) {
      speedVariance = 0.52 + Math.random() * 0.22;      // Slow heavy shambler
    } else if (spdRoll < 0.64) {
      speedVariance = 0.82 + Math.random() * 0.28;      // Medium pace walker
    } else if (spdRoll < 0.87) {
      speedVariance = 1.16 + Math.random() * 0.26;      // Brisk hunter
    } else {
      speedVariance = 1.44 + Math.random() * 0.26;      // Fast frantic rusher
    }
    const finalSpeed = cfg.isBoss
      ? Math.min(3.4, cfg.speed * (1 + Math.min(0.28, (this.wave - 1) * 0.03)))
      : Math.min(6.4, Math.max(1.05, cfg.speed * speedScale * speedVariance));

    const zombie = {
      id,
      type: typeKey,
      label: cfg.label,
      bloodColor: cfg.bloodColor,
      limbMatKey: cfg.limbMatKey,
      legMatKey: cfg.legMatKey,
      explosive: !!cfg.explosive,
      isBoss: !!cfg.isBoss,
      blackoutEyes: !!this.blackoutMode,
      inherentCrawler: !!cfg.inherentCrawler,
      isQuadruped: !!cfg.isQuadruped,
      zigzag: !!cfg.zigzag,
      highDropRate: !!cfg.highDropRate,
      hp: hpOverride != null ? hpOverride : maxHp,
      maxHp,
      baseSpeed: finalSpeed,
      speed: finalSpeed,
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
      kickedBarrelTimer: 0,
      burnTimer: 0,
      burnDps: 0,
      burnTickAccum: 0,
      burnMesh: null,
      eggBlindTimer: 0,
      eggBlindMesh: null,
      donutCooldown: cfg.isBoss ? 2.8 : 999,
      donutThrowAnim: 0,
      slamCooldown: cfg.isBoss ? 6.5 : 999,
      slamAnim: 0,
      chargeCooldown: cfg.isBoss ? 9.0 : 999,
      chargeTimer: 0,
      fallingFromSky: spawnY > 0.5,
      fallVelY: 0,
      landRecoverTimer: 0,
      grabAnim: 0,
      animTime: Math.random() * Math.PI * 2,
      knockback: new THREE.Vector3(),
      position: new THREE.Vector3(spawnX, spawnY, spawnZ),
      targetPos: new THREE.Vector3(spawnX, spawnY, spawnZ),
      targetRotY: 0,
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
    zombie.mixer = built.mixer || null;
    zombie.actions = built.actions || null;
    zombie.bones = built.bones || null;
    zombie.isSkinnedGlb = !!built.isSkinnedGlb;
    zombie.useProceduralGait = !!built.useProceduralGait;
    zombie.gaitMeta = built.gaitMeta || null;
    zombie.eyeGlowGroup = built.eyeGlowGroup || null;
    if (zombie.eyeGlowGroup) zombie.eyeGlowGroup.visible = this.blackoutMode;
    if (zombie.isBoss) {
      // Menacing pink-crimson boss ground aura ring
      const aura = new THREE.Mesh(
        this.shockwaveRingGeo,
        new THREE.MeshBasicMaterial({
          color: 0xff3b9a,
          transparent: true,
          opacity: 0.55,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      aura.rotation.x = -Math.PI / 2;
      aura.position.y = 0.04;
      aura.scale.setScalar(1.35);
      zombie.mesh.add(aura);
      zombie.bossAura = aura;
    }
    zombie.stepPhase = Math.random() * Math.PI * 2;
    zombie.moveBlend = 0.5;
    zombie.stepDistFrame = 0;
    zombie.aiState = "walk";        // "idle" | "walk" | "chase" | "attack"
    zombie.chaseBlend = 0;          // 0 = idle/walk, 1 = full aggressive zombie chase
    zombie.alerted = false;         // set true immediately if shot or within alert radius
    zombie.idlePauseTimer = Math.random() < 0.32 ? 1.0 + Math.random() * 1.6 : 0; // Some spawn twitching in Idle!
    zombie.patrolWalkTimer = 2.5 + Math.random() * 3.5;
    zombie.attackAnim = 0;          // 0.65 -> 0 feral lunge bite & slash timer
    zombie.attackSlashDir = Math.random() < 0.5 ? 1 : -1;
    zombie.twitchTimer = 0.6 + Math.random() * 1.6;
    zombie.twitchDuration = 0;
    zombie.twitchYaw = 0;
    zombie.twitchRoll = 0;
    zombie.shoulderTwitch = 0;
    zombie.playedDieAnim = false;

    const hpBar = createHpBar(cfg.hpBarY);
    zombie.hpBar = hpBar;
    zombie.mesh.add(hpBar.group);

    zombie.mesh.position.copy(zombie.position);
    this.scene.add(zombie.mesh);
    this.zombies.push(zombie);
    this.zombiesById.set(id, zombie);
    return zombie;
  }

  _spawnOne(playerPos) {
    const typeKey = this._pickTypeForWave();
    const cfg = ZOMBIE_TYPES[typeKey];
    const id = this.nextZombieId++;

    // Sky-Dropper spawns 18-23m UP IN THE SKY near the player & plummets down!
    if (cfg && cfg.skyDrop) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 5.5 + Math.random() * 7.5;
      const sx = Math.max(-28, Math.min(28, playerPos.x + Math.cos(angle) * dist));
      const sz = Math.max(-28, Math.min(28, playerPos.z + Math.sin(angle) * dist));
      const dropPos = new THREE.Vector3(sx, 0, sz);
      resolveCircleObstacles(dropPos, cfg.radius + 0.3, this.world.obstacles);
      return this._createZombieEntity(typeKey, id, dropPos.x, dropPos.z, null, null, 18 + Math.random() * 5);
    }

    const candidates = this.world.spawnPoints.filter(
      (pt) => pt.distanceToSquared(playerPos) > 16 * 16
    );
    const pool = candidates.length > 0 ? candidates : this.world.spawnPoints;
    const base = pool[Math.floor(Math.random() * pool.length)];

    return this._createZombieEntity(
      typeKey,
      id,
      base.x + (Math.random() - 0.5) * 3.5,
      base.z + (Math.random() - 0.5) * 3.5,
      null,
      null,
      0
    );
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

    // For SkinnedMesh GLBs, parent wounds to the animated bone so wounds move with the animation!
    const parentObj = (hitObj.userData && hitObj.userData.woundParent) || hitObj;
    parentObj.updateMatrixWorld(true);
    const localPoint = parentObj.worldToLocal(hitPoint.clone());
    const localNormal = hitFace ? hitFace.normal.clone().normalize() : new THREE.Vector3(0, 0, 1);

    const worldScale = new THREE.Vector3();
    parentObj.getWorldScale(worldScale);
    const invParentScale = 1 / Math.max(0.05, worldScale.x);

    const isLimb = part === "leftArm" || part === "rightArm" || part === "leftLeg" || part === "rightLeg";
    let wound;
    if (isSlash) {
      wound = new THREE.Mesh(
        this.slashWoundGeo,
        zombie.explosive ? this.slashAcidMat : this.slashBloodMat
      );
      const scale = (isLimb ? 0.55 : part === "head" ? 0.68 : 1.05) * invParentScale;
      wound.scale.set(scale, scale, 1);
    } else {
      wound = new THREE.Mesh(
        this.woundGeo,
        zombie.explosive ? this.woundAcidMat : this.woundBloodMat
      );
      const baseScale = isLimb ? 0.56 : part === "head" ? 0.72 : 1.05;
      const scale = baseScale * (0.85 + Math.random() * 0.35) * invParentScale;
      wound.scale.set(scale, scale, 1);
    }

    wound.position.copy(localPoint).addScaledVector(localNormal, 0.014 * invParentScale);
    wound.lookAt(localPoint.clone().add(localNormal));
    wound.rotateZ(isSlash ? (Math.random() < 0.5 ? 0.48 : -0.48) : (Math.random() - 0.5) * 0.6);

    parentObj.add(wound);
    zombie.woundCount += 1;
  }

  kickZombiesInCone(origin, forwardDir, range = 2.85, cosHalfAngle = 0.52, shockwaveLevel = 0) {
    const kicked = [];
    const flatFwd = new THREE.Vector3(forwardDir.x, 0, forwardDir.z);
    if (flatFwd.lengthSq() < 1e-4) flatFwd.set(0, 0, -1);
    flatFwd.normalize();

    const effRange = range + shockwaveLevel * 0.95;
    const effCos = Math.max(-0.2, cosHalfAngle - shockwaveLevel * 0.18);
    const kickDmg = 16 + shockwaveLevel * 14;

    if (shockwaveLevel > 0) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x45f3ff,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(this.shockwaveRingGeo, mat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(origin.x + flatFwd.x * 1.1, 0.14, origin.z + flatFwd.z * 1.1);
      ring.scale.setScalar(0.5);
      this.scene.add(ring);
      this.kickShockwaves.push({ mesh: ring, life: 0.34, maxLife: 0.34, maxScale: 2.2 + shockwaveLevel * 1.15 });
    }

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (!z.alive) continue;
      const dx = z.position.x - origin.x;
      const dz = z.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > effRange + z.radius || dist < 0.01) continue;

      const dot = (dx * flatFwd.x + dz * flatFwd.z) / dist;
      if (dot < effCos) continue;

      const pushDir = new THREE.Vector3(dx / dist, 0, dz / dist);
      const basePower = z.isBoss ? 3.2 : z.type === "brute" ? 5.6 : 9.2;
      const power = basePower + shockwaveLevel * (z.isBoss ? 1.4 : 4.2);
      z.knockback.copy(pushDir).multiplyScalar(power);
      z.kickedBarrelTimer = 0.95;
      z.hitFlash = 0.12;
      this._setZombieFlash(z, true);

      const isCrawler = z.inherentCrawler || (z.severed.leftLeg && z.severed.rightLeg);
      if (!isCrawler && !z.fallingFromSky && !z.isBoss) {
        z.knockdownState = "falling";
        z.knockdownTimer = z.type === "brute" ? 0.25 : 0.34;
        if (this.onNetEvent) {
          this.onNetEvent({ kind: "kick", zId: z.id });
        }
      }

      const dmgRes = this.damageZombie(z, kickDmg, "body", pushDir, null, false, false);
      kicked.push({ zombie: z, killed: dmgRes.killed, splashKills: dmgRes.splashKills || [] });
    }

    // Kicking also punts any ambient street rats right in front of you (no score!)
    for (let i = 0; i < this.ambientRats.length; i++) {
      const r = this.ambientRats[i];
      if (!r.alive) continue;
      const dx = r.position.x - origin.x;
      const dz = r.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > range || dist < 0.01) continue;
      if ((dx * flatFwd.x + dz * flatFwd.z) / dist >= cosHalfAngle) {
        this.killAmbientRat(r, new THREE.Vector3(dx / dist, 0, dz / dist));
      }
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
    if (pivot) {
      if (zombie.isSkinnedGlb) pivot.scale.set(0.001, 0.001, 0.001);
      else pivot.visible = false;
    }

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

    if (this.onNetEvent) {
      this.onNetEvent({
        kind: "sever",
        zId: zombie.id,
        part,
        dir: [Number(hitDir.x.toFixed(2)), 0, Number(hitDir.z.toFixed(2))],
      });
    }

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
      if (zombie.isSkinnedGlb) {
        if (zombie.bones && zombie.bones.head) {
          zombie.bones.head.scale.set(0.001, 0.001, 0.001);
        }
        for (const hm of zombie.byPart.head || []) {
          hm.visible = false;
        }
      } else {
        zombie.parts.headGroup.visible = false;
      }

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
    if (this.onNetEvent) {
      this.onNetEvent({ kind: "headPop", zId: zombie.id });
    }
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
    if (this.onNetEvent) {
      this.onNetEvent({
        kind: "explode",
        zId: sourceZombie.id,
        x: Number(pos.x.toFixed(2)),
        z: Number(pos.z.toFixed(2)),
      });
    }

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

  /**
   * Massive Fuel Barrel Explosion: blasts & violently dismembers all zombies inside blast radius!
   */
  explodeAtPosition(origin, blastRadius = 7.4, maxDamage = 320) {
    const killedZombies = [];
    let hitCount = 0;

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (!z.alive) continue;
      const dx = z.position.x - origin.x;
      const dz = z.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist > blastRadius) continue;

      hitCount += 1;
      const falloff = 1 - dist / blastRadius;
      const dmg = Math.round(maxDamage * (0.38 + 0.62 * falloff));
      const pushDir = dist > 0.05 ? new THREE.Vector3(dx / dist, 0, dz / dist) : new THREE.Vector3(1, 0, 0);

      // Strong fiery blast launch
      z.knockback.addScaledVector(pushDir, 7.5 + falloff * 6.5);

      // Randomly blow off a limb or head in close-range explosions!
      const blastParts = ["leftArm", "rightArm", "leftLeg", "rightLeg", "head"];
      const hitPart = falloff > 0.35 ? blastParts[Math.floor(Math.random() * blastParts.length)] : "body";

      const res = this.damageZombie(z, dmg, hitPart, pushDir, null, false, false);
      if (res.killed) {
        killedZombies.push(z);
      } else if (!z.inherentCrawler && !z.fallingFromSky) {
        // Survivors get blown flat onto the ground!
        z.knockdownState = "falling";
        z.knockdownTimer = 0.28;
      }
      if (res.splashKills && res.splashKills.length > 0) {
        killedZombies.push(...res.splashKills);
      }
    }

    // Fuel barrel blast also wipes out any nearby ambient rats (no score!)
    for (let i = 0; i < this.ambientRats.length; i++) {
      const r = this.ambientRats[i];
      if (!r.alive) continue;
      const dx = r.position.x - origin.x;
      const dz = r.position.z - origin.z;
      const dist = Math.hypot(dx, dz);
      if (dist <= blastRadius) {
        this.killAmbientRat(r, dist > 0.05 ? new THREE.Vector3(dx / dist, 0, dz / dist) : new THREE.Vector3(1, 0, 0));
      }
    }

    return { killedZombies, hitCount };
  }

  damageZombie(zombie, amount, part, hitDir, hitInfo = null, fromBlast = false, isSlash = false) {
    if (!zombie.alive) return { killed: false, splashKills: [], severedPart: null, headExploded: false };

    const isHeadshot = part === "head";
    const isLimb = part === "leftArm" || part === "rightArm" || part === "leftLeg" || part === "rightLeg";

    if (hitInfo && hitInfo.object && hitInfo.point) {
      this._attachBodyWound(zombie, hitInfo.object, hitInfo.point, hitInfo.face, part, isSlash);
      if (this.onNetEvent) {
        this.onNetEvent({
          kind: "wound",
          zId: zombie.id,
          part,
          isSlash,
          pt: [
            Number(hitInfo.point.x.toFixed(2)),
            Number(hitInfo.point.y.toFixed(2)),
            Number(hitInfo.point.z.toFixed(2)),
          ],
        });
      }
    }

    // Boss weakpoint mechanic: HEAD takes massive bonus crit (2.1x!), body/limbs have thick fat armor (0.55x)
    let appliedDamage = amount;
    if (zombie.isBoss) {
      appliedDamage = isHeadshot ? Math.round(amount * 2.1) : Math.max(2, Math.round(amount * 0.55));
    }

    zombie.hp -= appliedDamage;
    zombie.alerted = true;
    zombie.hitFlash = 0.1;
    this._setZombieFlash(zombie, true);
    zombie.flinch = zombie.isBoss ? (isHeadshot ? 0.22 : 0.06) : isHeadshot ? 0.44 : 0.24;
    if (hitDir) {
      zombie.knockback.addScaledVector(hitDir, zombie.isBoss ? 0.45 : isHeadshot ? 2.8 : 1.5);
    }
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
      (zombie.inherentCrawler && zombie.severed.leftArm && zombie.severed.rightArm) ||
      (zombie.severed.leftArm &&
        zombie.severed.rightArm &&
        zombie.severed.leftLeg &&
        zombie.severed.rightLeg);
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
      this._maybeSpawnPickup(zombie.position, zombie.highDropRate ? 0.72 : 0.34);

      if (zombie.burnMesh) zombie.burnMesh.visible = false;
      if (zombie.eggBlindMesh) zombie.eggBlindMesh.visible = false;
      if (zombie.bossAura) zombie.bossAura.visible = false;
      if (zombie.isBoss) {
        // Boss drops guaranteed medkit + ammo shower on death!
        this.spawnLootAt(zombie.position.clone().add(new THREE.Vector3(-0.9, 0, 0)), "medkit");
        this.spawnLootAt(zombie.position.clone().add(new THREE.Vector3(0.9, 0, 0)), "ammo");
      }

      let splashKills = [];
      if (zombie.explosive && !fromBlast) {
        splashKills = this._triggerBloaterExplosion(zombie);
      }
      return { killed: true, splashKills, severedPart, headExploded, appliedDamage };
    }

    return { killed: false, splashKills: [], severedPart, headExploded, appliedDamage };
  }

  _maybeSpawnPickup(pos, dropChance = 0.34) {
    const roll = Math.random();
    if (roll > dropChance) return;
    const kind = roll < dropChance * 0.42 ? "medkit" : "ammo";
    this.spawnLootAt(pos, kind);
  }

  spawnLootAt(pos, kind = null) {
    const chosen = kind || (Math.random() < 0.45 ? "medkit" : "ammo");
    const id = this.nextPickupId++;
    this.spawnPickup(id, chosen, pos.x, pos.z);
    if (this.onNetEvent) {
      this.onNetEvent({
        kind: "pickupSpawn",
        id,
        pType: chosen,
        x: Number(pos.x.toFixed(2)),
        z: Number(pos.z.toFixed(2)),
      });
    }
    return chosen;
  }

  spawnPickup(id, kind, x, z) {
    if (this.pickupsById.has(id)) return;
    const mesh = createPickupMesh(kind);
    mesh.position.set(x, 0.45, z);
    this.scene.add(mesh);
    const p = {
      id,
      kind,
      mesh,
      position: new THREE.Vector3(x, 0.45, z),
      life: 26,
      phase: Math.random() * Math.PI * 2,
    };
    this.pickups.push(p);
    this.pickupsById.set(id, p);
  }

  removePickupById(id) {
    const p = this.pickupsById.get(id);
    if (!p) return null;
    this.pickupsById.delete(id);
    const idx = this.pickups.indexOf(p);
    if (idx >= 0) this.pickups.splice(idx, 1);
    this.scene.remove(p.mesh);
    return p;
  }

  exportPickups() {
    return this.pickups.map((p) => ({
      id: p.id,
      pType: p.kind,
      x: Number(p.position.x.toFixed(2)),
      z: Number(p.position.z.toFixed(2)),
    }));
  }

  exportSnapshot() {
    const list = [];
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (!z.alive) continue;
      const sev =
        (z.severed.head ? 1 : 0) |
        (z.severed.leftArm ? 2 : 0) |
        (z.severed.rightArm ? 4 : 0) |
        (z.severed.leftLeg ? 8 : 0) |
        (z.severed.rightLeg ? 16 : 0);
      const kdCode =
        z.knockdownState === "falling"
          ? 1
          : z.knockdownState === "down"
            ? 2
            : z.knockdownState === "gettingUp"
              ? 3
              : 0;
      list.push({
        id: z.id,
        t: z.type,
        x: Number(z.position.x.toFixed(2)),
        y: Number(z.position.y.toFixed(2)),
        z: Number(z.position.z.toFixed(2)),
        ry: Number(z.mesh.rotation.y.toFixed(2)),
        hp: Math.max(0, Math.round(z.hp)),
        mhp: z.maxHp,
        kd: kdCode,
        sev,
      });
    }
    return {
      wave: this.wave,
      toSpawn: this.toSpawn,
      zombies: list,
    };
  }

  applyHostClientHit(msg) {
    const z = this.zombiesById.get(msg.zId);
    if (!z || !z.alive) return null;
    const part = msg.part || "body";
    const partMeshes = z.byPart[part] && z.byPart[part].length > 0 ? z.byPart[part] : z.byPart.body;
    const hitObj = partMeshes && partMeshes[0] ? partMeshes[0] : z.hitMeshes[0];
    const dir = new THREE.Vector3(msg.dir?.[0] || 0, msg.dir?.[1] || 0, msg.dir?.[2] || -1).normalize();
    const hitPoint = msg.pt ? new THREE.Vector3(msg.pt[0], msg.pt[1], msg.pt[2]) : z.position.clone().setY(1.2);
    const face = msg.normal ? { normal: new THREE.Vector3(msg.normal[0], msg.normal[1], msg.normal[2]) } : null;

    const res = this.damageZombie(
      z,
      Math.min(180, Math.max(1, Number(msg.dmg) || 20)),
      part,
      dir,
      hitObj ? { object: hitObj, point: hitPoint, face } : null,
      false,
      !!msg.isSlash
    );
    return { zombie: z, part, hitPoint, ...res };
  }

  applySnapshot(msg) {
    if (!msg) return;
    this.wave = msg.wave || this.wave;
    this.toSpawn = msg.toSpawn ?? this.toSpawn;
    const seenIds = new Set();

    for (const item of msg.zombies || []) {
      seenIds.add(item.id);
      let z = this.zombiesById.get(item.id);
      if (!z) {
        z = this._createZombieEntity(item.t, item.id, item.x, item.z, item.hp, item.mhp, item.y || 0);
      }
      z.targetPos.set(item.x, item.y || 0, item.z);
      z.targetRotY = item.ry;
      z.hp = item.hp;
      z.maxHp = item.mhp || z.maxHp;

      if (z.hp < z.maxHp && z.hp > 0) {
        z.hpBar.group.visible = true;
        const ratio = Math.max(0, z.hp / z.maxHp);
        z.hpBar.fill.scale.x = Math.max(0.001, ratio);
        z.hpBar.fill.material = ratio > 0.5 ? SHARED_MATS.hpHigh : SHARED_MATS.hpLow;
      }

      const kdStates = ["none", "falling", "down", "gettingUp"];
      z.knockdownState = kdStates[item.kd || 0] || "none";

      // Sync severed limbs bitmask (in case an instant event was missed on late join)
      const sev = item.sev || 0;
      if ((sev & 1) && !z.severed.head) {
        z.severed.head = true;
        if (z.isSkinnedGlb) {
          if (z.bones && z.bones.head) z.bones.head.scale.set(0.001, 0.001, 0.001);
          for (const hm of z.byPart.head || []) hm.visible = false;
        } else if (z.parts.headGroup) {
          z.parts.headGroup.visible = false;
        }
        if (z.stumps.head) z.stumps.head.visible = true;
        const headRem = new Set(z.byPart.head || []);
        z.hitMeshes = z.hitMeshes.filter((m) => !headRem.has(m));
      }
      const flags = [
        ["leftArm", 2],
        ["rightArm", 4],
        ["leftLeg", 8],
        ["rightLeg", 16],
      ];
      for (const [partName, bit] of flags) {
        if ((sev & bit) && !z.severed[partName]) {
          z.severed[partName] = true;
          const pivotMap = {
            leftArm: z.parts.leftArmPivot,
            rightArm: z.parts.rightArmPivot,
            leftLeg: z.parts.leftLegPivot,
            rightLeg: z.parts.rightLegPivot,
          };
          if (pivotMap[partName]) {
            if (z.isSkinnedGlb) pivotMap[partName].scale.set(0.001, 0.001, 0.001);
            else pivotMap[partName].visible = false;
          }
          if (z.stumps[partName]) z.stumps[partName].visible = true;
          const rem = new Set(z.byPart[partName] || []);
          z.hitMeshes = z.hitMeshes.filter((m) => !rem.has(m));
        }
      }
    }

    // Any living mirrored zombie not in Host snapshot has died!
    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (z.alive && !seenIds.has(z.id)) {
        z.alive = false;
        z.deathTimer = 1.6;
        z.hpBar.group.visible = false;
        this._setZombieFlash(z, false);
        this._spawnGroundDecal(z.position.x, z.position.z, z.explosive, 1.45);
      }
    }
  }

  applyRemoteEvent(evt) {
    if (!evt) return;
    if (evt.kind === "pickupSpawn") {
      this.spawnPickup(evt.id, evt.pType, evt.x, evt.z);
      return;
    }
    if (evt.kind === "pickupTake") {
      this.removePickupById(evt.id);
      return;
    }
    if (evt.kind === "explode") {
      const pos = new THREE.Vector3(evt.x, 1.05, evt.z);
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
      this.explosionLight.position.copy(pos);
      this.explosionLight.intensity = 28;
      this.explosionBursts.push({ mesh, life: 0.4, maxLife: 0.4 });
      this._spawnGroundDecal(pos.x, pos.z, true, 2.9);
      this._spawnGoreChunks(pos, true, 7, false);
      if (this.audio.playExplosion) this.audio.playExplosion();
      return;
    }

    const z = this.zombiesById.get(evt.zId);
    if (!z) return;

    if (evt.kind === "wound") {
      z.hitFlash = 0.1;
      z.flinch = 0.25;
      this._setZombieFlash(z, true);
      const part = evt.part || "body";
      const list = z.byPart[part] && z.byPart[part].length > 0 ? z.byPart[part] : z.byPart.body;
      const obj = list && list[0] ? list[0] : null;
      if (obj && evt.pt) {
        this._attachBodyWound(
          z,
          obj,
          new THREE.Vector3(evt.pt[0], evt.pt[1], evt.pt[2]),
          null,
          part,
          !!evt.isSlash
        );
      }
    } else if (evt.kind === "sever") {
      const dir = new THREE.Vector3(evt.dir?.[0] || 0, 0, evt.dir?.[2] || 1);
      this._severLimb(z, evt.part, dir);
    } else if (evt.kind === "headPop") {
      this._explodeHead(z);
    } else if (evt.kind === "kick") {
      z.knockdownState = "falling";
      z.hitFlash = 0.12;
      this._setZombieFlash(z, true);
    }
  }

  _enforceSeveredBones(z) {
    if (!z.isSkinnedGlb || !z.bones) return;
    if (z.severed.head && z.bones.head) z.bones.head.scale.set(0.001, 0.001, 0.001);
    if (z.severed.leftArm && z.bones.leftArm) z.bones.leftArm.scale.set(0.001, 0.001, 0.001);
    if (z.severed.rightArm && z.bones.rightArm) z.bones.rightArm.scale.set(0.001, 0.001, 0.001);
    if (z.severed.leftLeg && z.bones.leftLeg) z.bones.leftLeg.scale.set(0.001, 0.001, 0.001);
    if (z.severed.rightLeg && z.bones.rightLeg) z.bones.rightLeg.scale.set(0.001, 0.001, 0.001);
  }

  _computeStepLegPose(phase, strideFwd, strideBack, kneeLift, dragScale = 1.0) {
    // Normalize phase to [0, 2*PI): [0, PI) = planted stance pushing ground back; [PI, 2*PI) = lifted knee swing stepping forward!
    const TWO_PI = Math.PI * 2;
    let p = phase % TWO_PI;
    if (p < 0) p += TWO_PI;

    const fwd = strideFwd * dragScale;
    const back = strideBack * dragScale;
    const lift = kneeLift * dragScale;

    if (p < Math.PI) {
      // STANCE PHASE: foot planted firmly, leg sweeps steadily backward as body moves forward over it
      const s = p / Math.PI; // 0 = heel strike in front, 0.5 = mid-stance under hip, 1 = toe-off behind
      const thighX = -fwd + (fwd + back) * s;
      let kneeX;
      if (s < 0.24) {
        // Weight-acceptance cushion right after heel strike
        kneeX = THREE.MathUtils.lerp(0.08, 0.24, s / 0.24);
      } else if (s < 0.72) {
        // Straightening over planted foot at mid-stance
        kneeX = THREE.MathUtils.lerp(0.24, 0.10, (s - 0.24) / 0.48);
      } else {
        // Pre-swing push-off bend before lifting heel
        kneeX = THREE.MathUtils.lerp(0.10, 0.42 * dragScale, (s - 0.72) / 0.28);
      }
      return { thighX, kneeX, planted: true, stanceFrac: s };
    } else {
      // SWING PHASE: knee bends sharply & lifts foot clearly off ground, swings forward, extends to plant next step!
      const u = (p - Math.PI) / Math.PI; // 0 = toe-off, 0.4 = high knee pass, 1 = heel strike
      const ease = u * u * (3 - 2 * u);
      const reachOvershoot = Math.sin(u * Math.PI) * 0.12 * fwd;
      const thighX = back - (fwd + back) * ease - reachOvershoot;

      let kneeX;
      if (u < 0.38) {
        // Rapid knee bend lifting boot/foot up off ground
        const k = u / 0.38;
        kneeX = THREE.MathUtils.lerp(0.42 * dragScale, lift, Math.sin(k * Math.PI * 0.5));
      } else {
        // Smooth shin extension forward right before heel-strike
        const k = (u - 0.38) / 0.62;
        const kSmooth = k * k * (3 - 2 * k);
        kneeX = THREE.MathUtils.lerp(lift, 0.08, kSmooth);
      }
      return { thighX, kneeX, planted: false, stanceFrac: 0 };
    }
  }

  _animateCustomGlbGait(z, dt, elapsed, dist) {
    const b = z.bones;
    const meta = z.gaitMeta || {
      assetKey: "z01",
      armStyle: "both",
      asymHighLeft: true,
      dragLeftLeg: false,
      pelvisRestX: 0,
      pelvisRestY: 0.92,
      pelvisRestZ: 0,
      headTiltBias: 0.14,
    };
    if (!b || !b.pelvis) return;

    const lostLeftLeg = z.severed.leftLeg;
    const lostRightLeg = z.severed.rightLeg;
    const isCrawler = z.inherentCrawler || (lostLeftLeg && lostRightLeg);
    const isOneLegged = !isCrawler && (lostLeftLeg || lostRightLeg);

    // =========================================================================
    // 4-STATE ZOMBIE ANIMATION STATE MACHINE: IDLE | WALK | CHASE | ATTACK
    // =========================================================================
    const alertRange = z.type === "runner" || z.type === "spiker" ? 16.5 : 13.5;
    const loseRange = alertRange + 4.5;

    if (z.attackAnim > 0) {
      z.attackAnim = Math.max(0, z.attackAnim - dt);
    }

    if (z.alerted || dist <= alertRange) {
      z.idlePauseTimer = 0;
      z.aiState = z.attackAnim > 0 ? "attack" : "chase";
    } else if (dist > loseRange || z.aiState !== "chase") {
      // Distant un-alerted patrol: alternate between limping WALK and creepy twitching IDLE!
      if ((z.idlePauseTimer || 0) > 0) {
        z.idlePauseTimer -= dt;
        z.aiState = "idle";
        if (z.idlePauseTimer <= 0) {
          z.patrolWalkTimer = 3.2 + Math.random() * 3.8;
        }
      } else {
        z.patrolWalkTimer = (z.patrolWalkTimer ?? 4.0) - dt;
        z.aiState = "walk";
        if (z.patrolWalkTimer <= 0) {
          z.idlePauseTimer = 1.4 + Math.random() * 1.8;
        }
      }
    }

    const isChasingOrAttack = z.aiState === "chase" || z.aiState === "attack";
    z.chaseBlend = THREE.MathUtils.lerp(z.chaseBlend || 0, isChasingOrAttack ? 1.0 : 0.0, Math.min(1, 5.2 * dt));
    const chase = z.chaseBlend;

    // --- Creepy Erratic Twitch Generator (strongest during IDLE, also twitches in WALK/CHASE) ---
    z.twitchTimer = (z.twitchTimer ?? 1.2) - dt;
    if (z.twitchTimer <= 0) {
      const freqScale = z.aiState === "idle" ? 0.55 : isChasingOrAttack ? 0.80 : 1.15;
      z.twitchTimer = (0.55 + Math.random() * 1.45) * freqScale;
      z.twitchDuration = 0.14 + Math.random() * 0.16;
      z.twitchYaw = (Math.random() - 0.5) * 0.62;
      z.twitchRoll = (Math.random() - 0.5) * 0.52;
      z.shoulderTwitch = (Math.random() - 0.5) * 0.24;
    }
    let twitchFactor = 0;
    if ((z.twitchDuration || 0) > 0) {
      z.twitchDuration -= dt;
      twitchFactor = Math.sin(Math.max(0, z.twitchDuration) * 26);
    }

    // --- Biomechanical Gait Parameters: WALK (heavy drag-leg sway) -> CHASE (leaning forward run!) ---
    const isSprint = (z.type === "runner" || z.type === "spiker" || z.speed > 3.6) && chase > 0.35;
    const isHeavy = z.type === "bloater" || z.type === "brute";
    const strideLen = THREE.MathUtils.lerp(1.24, isSprint ? 1.88 : isHeavy ? 1.38 : 1.54, chase);
    const strideFwd = THREE.MathUtils.lerp(0.60, isSprint ? 0.84 : isHeavy ? 0.56 : 0.68, chase);
    const strideBack = THREE.MathUtils.lerp(0.42, isSprint ? 0.62 : isHeavy ? 0.42 : 0.50, chase);
    const kneeLift = THREE.MathUtils.lerp(0.94, isSprint ? 1.38 : isHeavy ? 0.92 : 1.14, chase);
    const bobAmp = THREE.MathUtils.lerp(0.068, isSprint ? 0.076 : isHeavy ? 0.078 : 0.062, chase);
    const swayAmp = THREE.MathUtils.lerp(0.095, isSprint ? 0.048 : isHeavy ? 0.098 : 0.065, chase);
    // Hunched back in Idle/Walk (+0.26), aggressively leaning forward in Chase (+0.38..+0.44)!
    const baseHunch = THREE.MathUtils.lerp(0.26, isSprint ? 0.44 : isHeavy ? 0.28 : 0.36, chase);

    // Dragging-one-leg asymmetry during Walk (good leg = 1.0, dragged leg = 0.42 stiff trailing drag!)
    const dragFactor = THREE.MathUtils.lerp(0.42, isSprint ? 0.96 : 0.82, chase);
    const leftDrag = meta.dragLeftLeg ? dragFactor : 1.0;
    const rightDrag = meta.dragLeftLeg ? 1.0 : dragFactor;

    // 1) Sync step cycle to actual ground movement (0 when in IDLE pause -> clean creepy twitching Idle!)
    const stepDist = z.stepDistFrame || 0;
    const instSpeed = dt > 1e-4 ? stepDist / dt : 0;
    const inIdlePause = z.aiState === "idle";
    const tryingToMove = !inIdlePause && dist > z.attackRange - 0.15;
    const effectiveSpeed = inIdlePause
      ? 0
      : tryingToMove
        ? Math.max(instSpeed, z.speed * (chase > 0.5 ? 0.45 : 0.30))
        : instSpeed;
    const targetMoveBlend = inIdlePause ? 0 : THREE.MathUtils.clamp(effectiveSpeed / 0.80, 0, 1);
    z.moveBlend = THREE.MathUtils.lerp(z.moveBlend || 0, targetMoveBlend, Math.min(1, 9.5 * dt));

    if (isCrawler) {
      z.stepPhase += ((effectiveSpeed * dt) / 0.82) * Math.PI * 2 + (inIdlePause ? 0 : dt * 0.45);
    } else if (effectiveSpeed > 0.04) {
      z.stepPhase += ((effectiveSpeed * dt) / strideLen) * Math.PI * 2;
    }

    const p = z.stepPhase;
    // Strong asymmetric limp warp while walking ("step... drag-step..."), smoother rapid run while chasing!
    const limpWarp = THREE.MathUtils.lerp(0.28, isSprint ? 0.04 : 0.12, chase);
    const pWarped = p + limpWarp * Math.sin(p);
    const blend = z.moveBlend;
    const idleW = 1 - blend;
    const breathe = Math.sin(elapsed * 2.5 + z.animTime);
    const idleSway = Math.sin(elapsed * 1.45 + z.animTime * 1.3);

    // --- Feral 3-Phase ATTACK Envelope (Wind-up -> Lunge Bite & Diagonal Slash -> Recovery) ---
    const ATK_DUR = 0.65;
    let atkLungeZ = 0;
    let atkTorsoPitch = 0;
    let atkTorsoYaw = 0;
    let atkHeadBitePitch = 0;
    let atkHeadBiteYaw = 0;
    let atkArmPitch = 0;
    let atkArmSwipeY = 0;
    let atkElbowBend = 0;
    const sDir = z.attackSlashDir || 1;

    if (z.attackAnim > 0) {
      const t = 1 - z.attackAnim / ATK_DUR; // 0 -> 1
      if (t < 0.28) {
        // Phase 1: Wind-up (pull back, cock claws high, rear head back for bite!)
        const u = Math.sin((t / 0.28) * Math.PI * 0.5);
        atkLungeZ = -0.07 * u;
        atkTorsoPitch = -0.16 * u;
        atkTorsoYaw = -0.28 * sDir * u;
        atkHeadBitePitch = -0.34 * u;
        atkArmPitch = -0.88 * u; // raises arms high overhead/cocked
        atkArmSwipeY = -0.26 * sDir * u;
        atkElbowBend = -0.45 * u;
      } else if (t < 0.64) {
        // Phase 2: FERAL LUNGE BITE & DIAGONAL SLASH!
        const u = (t - 0.28) / 0.36;
        const strike = Math.sin(u * Math.PI * 0.5);
        const snap = Math.sin(u * Math.PI);
        atkLungeZ = THREE.MathUtils.lerp(-0.07, 0.28, strike);
        atkTorsoPitch = THREE.MathUtils.lerp(-0.16, 0.42, strike);
        atkTorsoYaw = THREE.MathUtils.lerp(-0.28, 0.36, strike) * sDir;
        // Head lunges forward and snaps downward in a vicious feral bite!
        atkHeadBitePitch = THREE.MathUtils.lerp(-0.34, 0.42, strike) + Math.sin(u * Math.PI * 3) * 0.10;
        atkHeadBiteYaw = Math.sin(u * Math.PI * 2) * 0.18 * sDir;
        // Claws slash violently downward & diagonally across target!
        atkArmPitch = THREE.MathUtils.lerp(-0.88, 0.82, strike);
        atkArmSwipeY = THREE.MathUtils.lerp(-0.26, 0.46, strike) * sDir;
        atkElbowBend = THREE.MathUtils.lerp(-0.45, 0.15, snap);
      } else {
        // Phase 3: Smooth recovery back to Chase stance
        const u = (t - 0.64) / 0.36;
        const ease = 1 - u * u * (3 - 2 * u);
        atkLungeZ = 0.28 * ease;
        atkTorsoPitch = 0.42 * ease;
        atkTorsoYaw = 0.36 * sDir * ease;
        atkHeadBitePitch = 0.42 * ease;
        atkArmPitch = 0.82 * ease;
        atkArmSwipeY = 0.46 * sDir * ease;
      }
    }

    // 2) Sky-dropper flailing while falling from the night sky
    if (z.fallingFromSky || z.position.y > 0.4) {
      const flail = Math.sin(elapsed * 20 + z.animTime);
      z.bodyPivot.rotation.x = 0.26;
      z.bodyPivot.rotation.z = flail * 0.10;
      if (b.leftArm) b.leftArm.rotation.set(-2.05 + flail * 0.35, 0, -0.20);
      if (b.rightArm) b.rightArm.rotation.set(-2.05 - flail * 0.35, 0, 0.20);
      if (b.leftForearm) b.leftForearm.rotation.set(-0.55, 0, 0);
      if (b.rightForearm) b.rightForearm.rotation.set(-0.55, 0, 0);
      if (b.leftLeg) b.leftLeg.rotation.set(-0.35 + flail * 0.25, 0, 0);
      if (b.rightLeg) b.rightLeg.rotation.set(0.25 - flail * 0.25, 0, 0);
      if (b.leftShin) b.leftShin.rotation.set(0.85, 0, 0);
      if (b.rightShin) b.rightShin.rotation.set(0.65, 0, 0);
      this._enforceSeveredBones(z);
      return;
    }

    // 3) Crawling pose (inherent crawler OR both legs blown off!) — alternating arm pull crawl + bite lunge!
    if (isCrawler) {
      const pull = Math.sin(p);
      z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.24, Math.min(1, 9 * dt));
      z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, 1.26 - z.flinch * 0.35, Math.min(1, 9 * dt));
      z.bodyPivot.rotation.z = pull * 0.18 * Math.max(0.25, blend);

      b.pelvis.position.set(meta.pelvisRestX, meta.pelvisRestY, meta.pelvisRestZ + atkLungeZ * 0.6);
      b.pelvis.rotation.set(0, pull * 0.14 * blend, 0);
      if (b.torso) b.torso.rotation.set(-0.18 + atkTorsoPitch * 0.4, -pull * 0.20 * blend + atkTorsoYaw * 0.5, pull * 0.12 * blend);
      if (b.head) {
        b.head.rotation.set(
          -0.85 + atkHeadBitePitch * 0.8,
          -pull * 0.14 + z.twitchYaw * twitchFactor,
          meta.headTiltBias + z.twitchRoll * twitchFactor
        );
      }
      if (b.leftArm) b.leftArm.rotation.set(-1.38 + pull * 0.75 * Math.max(0.25, blend) + atkArmPitch * 0.7, atkArmSwipeY * 0.5, -0.36);
      if (b.rightArm) b.rightArm.rotation.set(-1.38 - pull * 0.75 * Math.max(0.25, blend) + atkArmPitch * 0.7, atkArmSwipeY * 0.5, 0.36);
      if (b.leftForearm) b.leftForearm.rotation.set(-0.45 - Math.max(0, pull) * 0.35, 0, 0);
      if (b.rightForearm) b.rightForearm.rotation.set(-0.45 - Math.max(0, -pull) * 0.35, 0, 0);
      if (b.leftLeg) b.leftLeg.rotation.set(0.18 + pull * 0.15, 0, 0);
      if (b.rightLeg) b.rightLeg.rotation.set(0.18 - pull * 0.15, 0, 0);
      if (b.leftShin) b.leftShin.rotation.set(0.32, 0, 0);
      if (b.rightShin) b.rightShin.rotation.set(0.32, 0, 0);
      this._enforceSeveredBones(z);
      return;
    }

    // 4) Upright 4-State Motion: IDLE (hunched twitching) | WALK (drag-leg sway) | CHASE (leaning run) | ATTACK (bite & slash)
    const leftLeg = this._computeStepLegPose(pWarped, strideFwd, strideBack, kneeLift, leftDrag);
    const rightLeg = this._computeStepLegPose(pWarped + Math.PI, strideFwd, strideBack, kneeLift, rightDrag);

    // Extra stiff drag posture on the limping leg during WALK (drags slightly behind with straighter knee!)
    const walkOnly = (1 - chase) * blend;
    const dragBackOffset = 0.22 * walkOnly;
    const lThighFinal = leftLeg.thighX * blend + (meta.dragLeftLeg ? dragBackOffset : 0) - 0.08 * idleW;
    const rThighFinal = rightLeg.thighX * blend + (!meta.dragLeftLeg ? dragBackOffset : 0) + 0.06 * idleW;
    const lKneeFinal = THREE.MathUtils.lerp(0.18, leftLeg.kneeX, blend) * (meta.dragLeftLeg ? THREE.MathUtils.lerp(1.0, 0.55, walkOnly) : 1.0);
    const rKneeFinal = THREE.MathUtils.lerp(0.16, rightLeg.kneeX, blend) * (!meta.dragLeftLeg ? THREE.MathUtils.lerp(1.0, 0.55, walkOnly) : 1.0);

    // Asymmetric limp drop & pronounced side-to-side sway!
    const stepDrop = (1 - Math.cos(pWarped * 2 - 0.55)) * 0.5;
    const dragSign = meta.dragLeftLeg ? -1 : 1;
    const limpDip = Math.max(0, Math.sin(pWarped * dragSign)) * (1 - chase * 0.55) * 0.062;
    const weightShiftX = Math.sin(pWarped) * swayAmp * blend + idleSway * 0.024 * idleW;
    const pelvisYaw = Math.cos(pWarped) * (isSprint ? 0.22 : 0.18) * blend;
    const pelvisRoll = Math.sin(pWarped) * THREE.MathUtils.lerp(0.13, isHeavy ? 0.12 : 0.08, chase) * blend +
                       idleSway * 0.035 * idleW;

    const limpDropY = isOneLegged ? -0.14 + Math.abs(Math.sin(pWarped)) * 0.12 : 0;
    const limpTiltZ = lostLeftLeg ? -0.28 : lostRightLeg ? 0.28 : 0;

    z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0, Math.min(1, 10 * dt));
    z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, -z.flinch * 0.9, Math.min(1, 14 * dt));
    z.bodyPivot.rotation.z = THREE.MathUtils.lerp(z.bodyPivot.rotation.z, limpTiltZ, Math.min(1, 10 * dt));

    b.pelvis.position.set(
      meta.pelvisRestX + weightShiftX,
      meta.pelvisRestY - (stepDrop * bobAmp + limpDip) * blend + breathe * 0.014 * idleW + limpDropY,
      meta.pelvisRestZ + atkLungeZ
    );
    b.pelvis.rotation.set(0, pelvisYaw, pelvisRoll);

    if (b.leftLeg) b.leftLeg.rotation.set(lThighFinal, 0, -pelvisRoll * 0.45);
    if (b.leftShin) b.leftShin.rotation.set(lKneeFinal, 0, 0);
    if (b.rightLeg) b.rightLeg.rotation.set(rThighFinal, 0, -pelvisRoll * 0.45);
    if (b.rightShin) b.rightShin.rotation.set(rKneeFinal, 0, 0);

    // Hunched spine (Idle/Walk) -> Deep aggressive forward lean (Chase) -> Violent lunge twist (Attack)
    if (b.torso) {
      const torsoPitch = baseHunch + stepDrop * 0.075 * blend + breathe * 0.045 + atkTorsoPitch - z.flinch * 0.35;
      const torsoYaw = -pelvisYaw * 1.2 + idleSway * 0.07 * idleW + z.shoulderTwitch * twitchFactor + atkTorsoYaw;
      const torsoRoll = -Math.sin(pWarped) * THREE.MathUtils.lerp(0.17, isHeavy ? 0.14 : 0.095, chase) * blend +
                        idleSway * 0.055 * idleW + z.shoulderTwitch * 0.6 * twitchFactor;
      b.torso.rotation.set(torsoPitch, torsoYaw, torsoRoll);
    }

    // Creepy erratic head twitches (Idle/Walk) -> Locked feral glare (Chase) -> Vicious Bite snap (Attack)
    if (b.head) {
      const microJitter = Math.sin(elapsed * 6.2 + z.id * 2.3) * (idleW * 0.055 + 0.025);
      const headPitch = -baseHunch * 0.60 + Math.sin(pWarped * 2 - 1.0) * 0.06 * blend + breathe * 0.045 + microJitter + atkHeadBitePitch;
      const headYaw = Math.sin(pWarped - 0.6) * 0.13 * blend + Math.sin(elapsed * 1.8 + z.id) * 0.11 * idleW +
                      z.twitchYaw * twitchFactor + atkHeadBiteYaw;
      const headRoll = meta.headTiltBias + Math.sin(pWarped - 0.5) * 0.11 * blend + z.twitchRoll * twitchFactor;
      b.head.rotation.set(headPitch, headYaw, headRoll);
    }

    // --- 4-State Arms & Elbows: IDLE (hanging straight down) -> WALK (limp swing) -> CHASE (reaching forward) -> ATTACK (feral slash!) ---
    const armCounter = Math.cos(pWarped) * blend;
    const grabWaveL = Math.sin(elapsed * 6.0 + z.animTime) * 0.14 * chase;
    const grabWaveR = Math.sin(elapsed * 6.0 + z.animTime + 1.8) * 0.14 * chase;
    const hasBriefcaseRight = meta.assetKey === "z04";
    const hasBottleLeft = meta.assetKey === "z05";
    const armStyle = meta.armStyle || "both";

    // Left Arm
    if (b.leftArm) {
      // Idle: hangs limply straight down (-0.05); Walk: loose drooped sway (-0.18); Chase: reaches forward!
      const idleL = -0.05 + breathe * 0.035 + z.shoulderTwitch * 0.4 * twitchFactor;
      const walkL = -0.18 - armCounter * 0.36;
      const calmL = THREE.MathUtils.lerp(idleL, walkL, blend);

      let chaseL;
      if (isSprint && armStyle === "both") {
        chaseL = -0.85 - armCounter * 0.72;
      } else if (armStyle === "rightOnly") {
        chaseL = (hasBottleLeft ? -0.32 : -0.16) - armCounter * 0.44;
      } else if (armStyle === "asymmetric") {
        chaseL = (meta.asymHighLeft ? -1.46 : -0.76) - armCounter * 0.24 + grabWaveL;
      } else if (hasBottleLeft) {
        chaseL = -0.96 - armCounter * 0.32 + grabWaveL;
      } else {
        chaseL = -1.34 - armCounter * 0.24 + grabWaveL;
      }
      const lAtkWeight = armStyle === "rightOnly" ? 0.45 : 1.0;
      const lPitch = THREE.MathUtils.lerp(calmL, chaseL, chase) + atkArmPitch * lAtkWeight;
      const lYaw = (armStyle === "rightOnly" ? 0 : 0.08 * chase) + atkArmSwipeY * lAtkWeight;
      // Idle hangs tightly down (-0.46), Chase reaches cleanly forward (-0.34)
      const lRoll = THREE.MathUtils.lerp(-0.46, armStyle === "rightOnly" ? -0.44 : -0.34, chase);
      b.leftArm.rotation.set(lPitch, lYaw, lRoll);
    }
    if (b.leftForearm) {
      const idleEL = -0.16 + breathe * 0.03;
      const walkEL = -0.24 - Math.max(0, -armCounter) * 0.16;
      const calmEL = THREE.MathUtils.lerp(idleEL, walkEL, blend);
      const chaseEL =
        armStyle === "rightOnly"
          ? -0.22 - Math.max(0, -armCounter) * 0.18
          : isSprint && armStyle === "both"
            ? -0.90 + armCounter * 0.22
            : -0.44 - grabWaveL * 0.5;
      b.leftForearm.rotation.set(THREE.MathUtils.lerp(calmEL, chaseEL, chase) + atkElbowBend, 0, 0);
    }

    // Right Arm
    if (b.rightArm) {
      const idleR = (hasBriefcaseRight ? -0.04 : -0.05) - breathe * 0.035 - z.shoulderTwitch * 0.4 * twitchFactor;
      const walkR = (hasBriefcaseRight ? -0.10 : -0.18) + armCounter * 0.36;
      const calmR = THREE.MathUtils.lerp(idleR, walkR, blend);

      let chaseR;
      if (isSprint && armStyle === "both") {
        chaseR = -0.85 + armCounter * 0.72;
      } else if (armStyle === "leftOnly") {
        chaseR = (hasBriefcaseRight ? -0.16 : -0.16) + armCounter * 0.44;
      } else if (armStyle === "asymmetric") {
        chaseR = (!meta.asymHighLeft ? -1.46 : -0.76) + armCounter * 0.24 + grabWaveR;
      } else if (hasBriefcaseRight) {
        chaseR = -0.68 + armCounter * 0.38 + grabWaveR;
      } else {
        chaseR = -1.34 + armCounter * 0.24 + grabWaveR;
      }
      const rAtkWeight = armStyle === "leftOnly" ? (hasBriefcaseRight ? 0.95 : 0.45) : 1.0;
      const rPitch = THREE.MathUtils.lerp(calmR, chaseR, chase) + atkArmPitch * rAtkWeight;
      const rYaw = (armStyle === "leftOnly" ? 0 : -0.08 * chase) - atkArmSwipeY * rAtkWeight;
      const rRoll = THREE.MathUtils.lerp(0.46, armStyle === "leftOnly" ? 0.44 : 0.34, chase);
      b.rightArm.rotation.set(rPitch, rYaw, rRoll);
    }
    if (b.rightForearm) {
      const idleER = hasBriefcaseRight ? -0.10 : -0.16 - breathe * 0.03;
      const walkER = hasBriefcaseRight ? -0.16 : -0.24 - Math.max(0, armCounter) * 0.16;
      const calmER = THREE.MathUtils.lerp(idleER, walkER, blend);
      const chaseER =
        armStyle === "leftOnly"
          ? (hasBriefcaseRight ? -0.20 : -0.22 - Math.max(0, armCounter) * 0.18)
          : isSprint && armStyle === "both"
            ? -0.90 - armCounter * 0.22
            : hasBriefcaseRight
              ? -0.32
              : -0.44 - grabWaveR * 0.5;
      b.rightForearm.rotation.set(THREE.MathUtils.lerp(calmER, chaseER, chase) + atkElbowBend, 0, 0);
    }

    // Boss special arm pose overrides (giant donut throw windup / overhead ground slam!)
    if (z.isBoss) {
      if (z.donutThrowAnim > 0) {
        z.donutThrowAnim = Math.max(0, z.donutThrowAnim - dt * 1.9);
        const t = 1 - z.donutThrowAnim;
        const throwPitch = t < 0.45 ? THREE.MathUtils.lerp(-0.4, -2.55, t / 0.45) : THREE.MathUtils.lerp(-2.55, -0.35, (t - 0.45) / 0.55);
        if (b.rightArm) b.rightArm.rotation.set(throwPitch, -0.18, 0.25);
        if (b.rightForearm) b.rightForearm.rotation.set(-0.35, 0, 0);
        if (b.torso) b.torso.rotation.y += (t < 0.45 ? -0.35 : 0.42) * Math.sin(t * Math.PI);
      } else if (z.slamAnim > 0) {
        z.slamAnim = Math.max(0, z.slamAnim - dt * 1.45);
        const t = 1 - z.slamAnim;
        const slamPitch = t < 0.5 ? THREE.MathUtils.lerp(-0.4, -2.65, t / 0.5) : THREE.MathUtils.lerp(-2.65, -0.15, (t - 0.5) / 0.5);
        if (b.leftArm) b.leftArm.rotation.set(slamPitch, 0.15, -0.2);
        if (b.rightArm) b.rightArm.rotation.set(slamPitch, -0.15, 0.2);
        if (b.torso) b.torso.rotation.x += (t < 0.5 ? -0.22 : 0.45) * Math.sin(t * Math.PI);
      }
    }

    this._enforceSeveredBones(z);
  }

  _animateZombieLimbs(z, dt, elapsed, dist) {
    if (z.useProceduralGait && z.bones && z.bones.pelvis) {
      this._animateCustomGlbGait(z, dt, elapsed, dist);
      return;
    }

    if (z.isSkinnedGlb && z.mixer) {
      const lostLeftLeg = z.severed.leftLeg;
      const lostRightLeg = z.severed.rightLeg;
      const isCrawler = z.inherentCrawler || (lostLeftLeg && lostRightLeg);

      if (z.actions && z.actions.move) {
        const atkRunning = !!(z.actions.attack && z.actions.attack.isRunning());
        const targetMoveWeight = atkRunning ? 0.18 : 1.0;
        const curW = z.actions.move.getEffectiveWeight();
        z.actions.move.setEffectiveWeight(THREE.MathUtils.lerp(curW, targetMoveWeight, Math.min(1, 14 * dt)));
      }

      z.mixer.update(z.fallingFromSky ? dt * 1.65 : dt);
      this._enforceSeveredBones(z);

      if (z.fallingFromSky || z.position.y > 0.4) {
        z.bodyPivot.rotation.x = 0.25;
        return;
      }

      if (isCrawler) {
        z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.24, Math.min(1, 8 * dt));
        z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, 1.24 - z.flinch * 0.4, Math.min(1, 8 * dt));
      } else {
        const limpTilt = lostLeftLeg ? -0.24 : lostRightLeg ? 0.24 : 0;
        z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0, Math.min(1, 10 * dt));
        z.bodyPivot.rotation.x = -z.flinch;
        z.bodyPivot.rotation.z = limpTilt;
      }
      return;
    }

    if (z.isQuadruped) {
      // Fast frantic rodent scurrying + leaping bite lunge!
      z.animTime += dt * z.speed * 3.8;
      const scurry = Math.sin(z.animTime);
      const hop = Math.abs(Math.cos(z.animTime)) * 0.085;
      const lungeJump = z.grabAnim > 0 ? Math.sin(z.grabAnim * Math.PI) * 0.42 : 0;
      z.bodyPivot.position.y = hop + lungeJump;
      z.bodyPivot.rotation.z = scurry * 0.15;
      z.bodyPivot.rotation.x = scurry * 0.08 - z.flinch * 0.65 - lungeJump * 0.5;
      return;
    }

    const lostLeftLeg = z.severed.leftLeg;
    const lostRightLeg = z.severed.rightLeg;
    const isCrawler = z.inherentCrawler || (lostLeftLeg && lostRightLeg);
    const isHopping = !z.inherentCrawler && (lostLeftLeg || lostRightLeg) && !isCrawler;

    z.animTime += dt * z.speed * (isCrawler ? 4.4 : z.type === "runner" ? 3.2 : 2.6);
    const swing = Math.sin(z.animTime);

    if (z.fallingFromSky || z.position.y > 0.4) {
      // Flailing limbs while plunging from the night sky!
      z.bodyPivot.rotation.x = 0.25;
      z.parts.leftArmPivot.rotation.x = -1.6 + Math.sin(elapsed * 22) * 0.4;
      z.parts.rightArmPivot.rotation.x = -1.6 - Math.sin(elapsed * 22) * 0.4;
      z.parts.leftLegPivot.rotation.x = 0.55;
      z.parts.rightLegPivot.rotation.x = -0.35;
      return;
    }

    if (isCrawler) {
      // Keep crawling body clearly ABOVE the asphalt (y ~ 0.28-0.58m), never buried underground!
      z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.08, Math.min(1, 8 * dt));
      z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, 1.24 - z.flinch * 0.4, Math.min(1, 8 * dt));
      z.bodyPivot.rotation.z = swing * 0.16;
      z.parts.leftArmPivot.rotation.x = -0.45 + swing * 0.68;
      z.parts.rightArmPivot.rotation.x = -0.45 - swing * 0.68;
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
  }

  _updateProximityWhispers(dt, player) {
    this.whisperTimer -= dt;
    if (this.whisperTimer > 0) return;

    const px = player.position.x;
    const pz = player.position.z;
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);

    const maxHearDist = 11.5;
    const nearby = [];

    for (let i = 0; i < this.zombies.length; i++) {
      const z = this.zombies[i];
      if (!z.alive) continue;
      const dx = z.position.x - px;
      const dz = z.position.z - pz;
      const dist = Math.hypot(dx, dz);
      if (dist <= maxHearDist) {
        nearby.push({ z, dx, dz, dist });
      }
    }

    if (nearby.length === 0) {
      this.whisperTimer = 0.6;
      return;
    }

    nearby.sort((a, b) => a.dist - b.dist);
    const pick = nearby.length > 1 && Math.random() < 0.35 ? nearby[1] : nearby[0];
    const dist = Math.max(0.4, pick.dist);
    const proximity = Math.pow(Math.max(0, 1 - dist / maxHearDist), 1.25);
    const pan = Math.max(-0.92, Math.min(0.92, (pick.dx * rightX + pick.dz * rightZ) / dist));

    if (pick.z.isQuadruped && this.audio.playRatSqueak) {
      this.audio.playRatSqueak(proximity, pan);
    } else {
      this.audio.playZombieWhisper(proximity, pan, pick.z.type);
    }

    // Whisper more frequently as zombies close in right around you!
    const closest = nearby[0].dist;
    const baseDelay = closest < 4.5 ? 0.85 : closest < 7.5 ? 1.35 : 2.1;
    this.whisperTimer = baseDelay + Math.random() * 0.9;
  }

  _updateSharedVfx(dt) {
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

    for (let i = this.groundDecals.length - 1; i >= 0; i--) {
      const d = this.groundDecals[i];
      d.life -= dt;
      if (d.life <= 0) {
        this.scene.remove(d.mesh);
        this.groundDecals.splice(i, 1);
      }
    }
  }

  updateClientMirror(dt, elapsed, player, camera, callbacks) {
    const smooth = Math.min(1, 13 * dt);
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
        if (z.isSkinnedGlb && z.mixer && z.actions && z.actions.die) {
          if (!z.playedDieAnim) {
            z.playedDieAnim = true;
            if (z.actions.move) z.actions.move.fadeOut(0.12);
            if (z.actions.attack) z.actions.attack.stop();
            z.actions.die.reset().fadeIn(0.1).play();
          }
          z.mixer.update(dt);
          this._enforceSeveredBones(z);
        } else if (z.isQuadruped) {
          z.bodyPivot.rotation.z = THREE.MathUtils.lerp(z.bodyPivot.rotation.z, Math.PI, Math.min(1, 9 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.24, Math.min(1, 8 * dt));
        } else {
          if (z.isSkinnedGlb && !z.playedDieAnim) {
            z.playedDieAnim = true;
            if (z.actions && z.actions.move) z.actions.move.stop();
            if (z.actions && z.actions.attack) z.actions.attack.stop();
          }
          const fallTarget =
            z.inherentCrawler || (z.severed.leftLeg && z.severed.rightLeg) ? Math.PI / 2 : -Math.PI / 2;
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, fallTarget, Math.min(1, 8.5 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.14, Math.min(1, 8.5 * dt));
        }
        z.mesh.position.y = Math.max(-0.35, z.mesh.position.y - 0.16 * dt);
        if (z.deathTimer <= 0) {
          this.scene.remove(z.mesh);
          this.zombiesById.delete(z.id);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        if (z.hitFlash <= 0) this._setZombieFlash(z, false);
      }

      // Incendiary Burning DoT (from Shotgun Incendiary Perk or Flame Overdrive!)
      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        z.burnTickAccum += dt;
        if (z.burnMesh) {
          const fScale = (z.isBoss ? 1.65 : 1.0) * (0.85 + Math.sin(elapsed * 26 + z.id) * 0.22);
          z.burnMesh.scale.set(fScale, fScale * (0.9 + Math.cos(elapsed * 32 + z.id) * 0.25), fScale);
          z.burnMesh.rotation.y += dt * 6;
        }
        if (z.burnTickAccum >= 0.35) {
          z.burnTickAccum = 0;
          const bDmg = Math.max(4, Math.round(z.burnDps * 0.35));
          const bRes = this.damageZombie(z, bDmg, "body", new THREE.Vector3(0, 0, 0), null, false, false);
          if (bRes.killed && callbacks && callbacks.onBurnKill) {
            callbacks.onBurnKill(z, bRes.splashKills || []);
          }
          if (!z.alive) continue;
        }
        if (z.burnTimer <= 0 && z.burnMesh) {
          z.burnMesh.visible = false;
        }
      }

      if (z.kickedBarrelTimer > 0) {
        z.kickedBarrelTimer = Math.max(0, z.kickedBarrelTimer - dt);
        this._checkKickedBarrelCollision(z, callbacks);
      }
      z.flinch = Math.max(0, z.flinch - 2.4 * dt);

      const prevMX = z.position.x;
      const prevMZ = z.position.z;
      z.position.lerp(z.targetPos, smooth);
      z.stepDistFrame = Math.hypot(z.position.x - prevMX, z.position.z - prevMZ);
      z.mesh.position.set(z.position.x, z.position.y, z.position.z);
      let diff = ((z.targetRotY - z.mesh.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      z.mesh.rotation.y += diff * smooth;

      if (z.hpBar.group.visible) {
        z.mesh.updateMatrixWorld();
        z.hpBar.group.lookAt(camera.position);
      }

      if (z.knockdownState !== "none") {
        const targetRot = z.knockdownState === "gettingUp" ? -0.5 : -Math.PI / 2;
        z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, targetRot, Math.min(1, 10 * dt));
        z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.18, Math.min(1, 10 * dt));
        if (z.isSkinnedGlb && z.mixer) {
          z.mixer.update(dt * 0.45);
          this._enforceSeveredBones(z);
        } else {
          const twitch = Math.sin(elapsed * 14 + z.animTime);
          z.parts.leftArmPivot.rotation.x = -0.7 + twitch * 0.22;
          z.parts.rightArmPivot.rotation.x = -0.7 - twitch * 0.22;
        }
        continue;
      }

      const dist = Math.hypot(px - z.position.x, pz - z.position.z);
      this._animateZombieLimbs(z, dt, elapsed, dist);
    }

    this._updateSharedVfx(dt);
    this._updateProximityWhispers(dt, player);
    this._updateAmbientRats(dt, elapsed, player);

    // Spin mirrored pickups & request pickup from Host when client walks close
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = 0.42 + Math.sin(elapsed * 3.2 + p.phase) * 0.1;

      if (!player.downed) {
        const dx = px - p.position.x;
        const dz = pz - p.position.z;
        if (dx * dx + dz * dz < 1.55 * 1.55 && !p.requested) {
          p.requested = true;
          if (callbacks.onClientPickupRequest) callbacks.onClientPickupRequest(p.id);
        }
      }
    }
  }

  _spawnDonutProjectile(boss, targetPos) {
    const group = new THREE.Group();
    const dough = new THREE.Mesh(this.donutDoughGeo, this.donutDoughMat);
    const icing = new THREE.Mesh(this.donutIcingGeo, this.donutIcingMat);
    icing.position.z = 0.04;
    group.add(dough, icing);

    for (let s = 0; s < 10; s++) {
      const ang = (s / 10) * Math.PI * 2;
      const sp = new THREE.Mesh(
        this.donutSprinkleGeo,
        this.donutSprinkleMats[s % this.donutSprinkleMats.length]
      );
      sp.position.set(Math.cos(ang) * 0.31, Math.sin(ang) * 0.31, 0.14);
      sp.rotation.z = ang + 0.6;
      group.add(sp);
    }

    const startPos = new THREE.Vector3(boss.position.x, 2.05, boss.position.z);
    if (boss.bones && boss.bones.rightForearm) {
      boss.bones.rightForearm.getWorldPosition(startPos);
    }
    group.position.copy(startPos);
    this.scene.add(group);

    const dx = targetPos.x - startPos.x;
    const dz = targetPos.z - startPos.z;
    const horizDist = Math.max(1.5, Math.hypot(dx, dz));
    const speed = 15.8;
    const flightTime = horizDist / speed;
    const targetY = 1.25;
    const gravity = 10.5;
    const vy = (targetY - startPos.y + 0.5 * gravity * flightTime * flightTime) / Math.max(0.25, flightTime);

    this.bossProjectiles.push({
      mesh: group,
      pos: startPos.clone(),
      vel: new THREE.Vector3((dx / horizDist) * speed, Math.min(10, Math.max(-2, vy)), (dz / horizDist) * speed),
      gravity,
      life: 3.4,
      damage: 22,
    });
  }

  _spawnBossShockwave(origin) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff4b2b,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(this.shockwaveRingGeo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(origin.x, 0.1, origin.z);
    ring.scale.setScalar(0.8);
    this.scene.add(ring);

    this.bossShockwaves.push({
      mesh: ring,
      origin: new THREE.Vector3(origin.x, 0, origin.z),
      radius: 0.8,
      maxRadius: 9.2,
      speed: 10.5,
      hitLocal: false,
      damage: 24,
    });
  }

  _updateBossCombatEffects(dt, player, callbacks) {
    // 1) Update Boss spinning pink-frosted donut projectiles
    for (let i = this.bossProjectiles.length - 1; i >= 0; i--) {
      const p = this.bossProjectiles[i];
      p.life -= dt;
      p.vel.y -= p.gravity * dt;
      p.pos.addScaledVector(p.vel, dt);
      p.mesh.position.copy(p.pos);
      p.mesh.rotation.x += dt * 9.5;
      p.mesh.rotation.y += dt * 7.2;

      let impacted = false;
      if (!player.downed) {
        const dx = p.pos.x - player.position.x;
        const dy = p.pos.y - (player.position.y + 1.15);
        const dz = p.pos.z - player.position.z;
        if (dx * dx + dy * dy + dz * dz < 1.18 * 1.18) {
          impacted = true;
          if (callbacks && callbacks.onPlayerHit) callbacks.onPlayerHit(p.damage, "甜甜圈重擊！");
          player.addDamageShake(0.11);
          const push = new THREE.Vector3(p.vel.x, 0, p.vel.z).normalize();
          player.position.addScaledVector(push, 0.55);
          resolveCircleObstacles(player.position, player.radius, this.world.obstacles);
        }
      }

      if (!impacted && p.pos.y <= 0.25) {
        impacted = true;
      }

      if (impacted || p.life <= 0) {
        // Pink frosting & dough splatter particles
        this._emitBloodSpray(p.pos, false, 8, 3.0, 3.2);
        this.scene.remove(p.mesh);
        this.bossProjectiles.splice(i, 1);
      }
    }

    // 2) Update Boss ground-slam expanding shockwave rings (players can JUMP over them!)
    for (let i = this.bossShockwaves.length - 1; i >= 0; i--) {
      const sw = this.bossShockwaves[i];
      sw.radius += sw.speed * dt;
      sw.mesh.scale.setScalar(sw.radius);
      const t = sw.radius / sw.maxRadius;
      sw.mesh.material.opacity = Math.max(0, (1 - t) * 0.9);

      if (!sw.hitLocal && !player.downed) {
        const d = Math.hypot(player.position.x - sw.origin.x, player.position.z - sw.origin.z);
        // Hit if the ring wave passes through player AND player isn't jumping above it!
        if (Math.abs(d - sw.radius) < 1.05 && player.position.y < 0.58) {
          sw.hitLocal = true;
          if (callbacks && callbacks.onPlayerHit) callbacks.onPlayerHit(sw.damage, "震地衝擊波！");
          player.addDamageShake(0.14);
          player.velocityY = Math.max(player.velocityY, 4.4);
        }
      }

      if (sw.radius >= sw.maxRadius) {
        this.scene.remove(sw.mesh);
        sw.mesh.material.dispose();
        this.bossShockwaves.splice(i, 1);
      }
    }

    // 3) Update Player Shockwave Kick rings
    for (let i = this.kickShockwaves.length - 1; i >= 0; i--) {
      const kw = this.kickShockwaves[i];
      kw.life -= dt;
      const t = 1 - Math.max(0, kw.life / kw.maxLife);
      kw.mesh.scale.setScalar(0.5 + t * kw.maxScale);
      kw.mesh.material.opacity = Math.max(0, (1 - t) * 0.85);
      if (kw.life <= 0) {
        this.scene.remove(kw.mesh);
        kw.mesh.material.dispose();
        this.kickShockwaves.splice(i, 1);
      }
    }
  }

  _checkKickedBarrelCollision(z, callbacks) {
    if (!z.kickedBarrelTimer || z.kickedBarrelTimer <= 0) return;
    if (!this.world || !this.world.explosiveBarrels) return;
    const barrels = this.world.explosiveBarrels;
    for (let bi = 0; bi < barrels.length; bi++) {
      const b = barrels[bi];
      if (!b.alive) continue;
      const d = Math.hypot(z.position.x - b.position.x, z.position.z - b.position.z);
      if (d < 1.25 + z.radius) {
        z.kickedBarrelTimer = 0;
        if (callbacks && callbacks.onKickedZombieHitBarrel) {
          callbacks.onKickedZombieHitBarrel(b, z);
        }
        return;
      }
    }
  }

  update(dt, elapsed, player, weapon, camera, callbacks, extraTargets = [], playerCount = 1) {
    // Spawn Boss on every 3rd wave!
    if (this.pendingBossSpawn && this.spawnTimer <= 0.15) {
      this.pendingBossSpawn = false;
      const boss = this.spawnBossNow(player.position, playerCount);
      if (callbacks && callbacks.onBossSpawn) callbacks.onBossSpawn(boss);
    }

    // Spawn cadence (scaled cleanly by hordeScale, e.g. 1.5x during Rescue Mode!)
    if (this.toSpawn > 0) {
      const hs = this.hordeScale || 1.0;
      const maxConcurrent = Math.min(34, Math.round((9 + this.wave * 2 + (playerCount - 1) * 2) * hs));
      let currentAlive = 0;
      for (let i = 0; i < this.zombies.length; i++) if (this.zombies[i].alive) currentAlive++;
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && currentAlive < maxConcurrent) {
        this._spawnOne(player.position);
        this.toSpawn -= 1;
        this.spawnTimer = Math.max(0.22, (1.2 - this.wave * 0.08) / hs);
      }
    } else if (!this.pauseWaveAdvance) {
      const anyAlive = this.zombies.some((z) => z.alive);
      if (!anyAlive) {
        if (this.waveCooldown <= 0) {
          this.waveCooldown = 4.2;
          if (callbacks.onWaveClear) callbacks.onWaveClear(this.wave);
        } else {
          this.waveCooldown -= dt;
          if (this.waveCooldown <= 0) {
            this.startWave(this.wave + 1, callbacks.onWaveBanner, playerCount);
          }
        }
      }
    }

    this.groanTimer -= dt;
    if (this.groanTimer <= 0 && this.zombies.some((z) => z.alive)) {
      // Pan groan from a random living zombie
      const living = this.zombies.filter((z) => z.alive);
      const chosen = living[Math.floor(Math.random() * living.length)];
      if (chosen) {
        const dx = chosen.position.x - player.position.x;
        const dz = chosen.position.z - player.position.z;
        const d = Math.max(1, Math.hypot(dx, dz));
        const pan = Math.max(-0.9, Math.min(0.9, (dx * Math.cos(player.yaw) - dz * Math.sin(player.yaw)) / d));
        const prox = Math.max(0.25, 1 - d / 26);
        this.audio.playZombieGroan(pan, prox);
      }
      this.groanTimer = 3.2 + Math.random() * 3.8;
    }

    this._updateProximityWhispers(dt, player);

    // Build list of all living player targets (local Host + living remote teammates)
    const targets = [];
    if (!player.downed) {
      targets.push({ id: "local", x: player.position.x, z: player.position.z, isLocal: true });
    }
    for (let t = 0; t < extraTargets.length; t++) {
      const et = extraTargets[t];
      if (!et.downed) targets.push({ id: et.id, x: et.x, z: et.z, isLocal: false, isGirl: !!et.isGirl });
    }
    if (targets.length === 0) {
      targets.push({ id: "local", x: player.position.x, z: player.position.z, isLocal: true });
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
        if (z.isSkinnedGlb && z.mixer && z.actions && z.actions.die) {
          if (!z.playedDieAnim) {
            z.playedDieAnim = true;
            if (z.actions.move) z.actions.move.fadeOut(0.12);
            if (z.actions.attack) z.actions.attack.stop();
            z.actions.die.reset().fadeIn(0.1).play();
          }
          z.mixer.update(dt);
          this._enforceSeveredBones(z);
        } else if (z.isQuadruped) {
          z.bodyPivot.rotation.z = THREE.MathUtils.lerp(z.bodyPivot.rotation.z, Math.PI, Math.min(1, 9 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.24, Math.min(1, 8 * dt));
        } else {
          if (z.isSkinnedGlb && !z.playedDieAnim) {
            z.playedDieAnim = true;
            if (z.actions && z.actions.move) z.actions.move.stop();
            if (z.actions && z.actions.attack) z.actions.attack.stop();
          }
          const fallTarget =
            z.inherentCrawler || (z.severed.leftLeg && z.severed.rightLeg) ? Math.PI / 2 : -Math.PI / 2;
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, fallTarget, Math.min(1, 8.5 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.14, Math.min(1, 8.5 * dt));
        }
        z.mesh.position.y = Math.max(-0.35, z.mesh.position.y - 0.16 * dt);
        if (z.deathTimer <= 0) {
          this.scene.remove(z.mesh);
          this.zombiesById.delete(z.id);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        if (z.hitFlash <= 0) this._setZombieFlash(z, false);
      }

      // Incendiary Burning DoT (from Shotgun Incendiary Perk or Flame Overdrive!)
      if (z.burnTimer > 0) {
        z.burnTimer -= dt;
        z.burnTickAccum += dt;
        if (z.burnMesh) {
          const fScale = (z.isBoss ? 1.65 : 1.0) * (0.85 + Math.sin(elapsed * 26 + z.id) * 0.22);
          z.burnMesh.scale.set(fScale, fScale * (0.9 + Math.cos(elapsed * 32 + z.id) * 0.25), fScale);
          z.burnMesh.rotation.y += dt * 6;
        }
        if (z.burnTickAccum >= 0.35) {
          z.burnTickAccum = 0;
          const bDmg = Math.max(4, Math.round(z.burnDps * 0.35));
          const bRes = this.damageZombie(z, bDmg, "body", new THREE.Vector3(0, 0, 0), null, false, false);
          if (bRes.killed && callbacks && callbacks.onBurnKill) {
            callbacks.onBurnKill(z, bRes.splashKills || []);
          }
          if (!z.alive) continue;
        }
        if (z.burnTimer <= 0 && z.burnMesh) {
          z.burnMesh.visible = false;
        }
      }

      if (z.kickedBarrelTimer > 0) {
        z.kickedBarrelTimer = Math.max(0, z.kickedBarrelTimer - dt);
        this._checkKickedBarrelCollision(z, callbacks);
      }

      z.flinch = Math.max(0, z.flinch - 2.4 * dt);
      z.grabAnim = Math.max(0, z.grabAnim - 2.8 * dt);

      // Handle Sky-Dropper plummeting from the dark sky & slamming onto the ground!
      if (z.fallingFromSky) {
        z.fallVelY -= 28 * dt;
        z.position.y += z.fallVelY * dt;
        if (z.position.y <= 0) {
          z.position.y = 0;
          z.fallVelY = 0;
          z.fallingFromSky = false;
          z.landRecoverTimer = 0.38;
          // Play heavy stereo landing thud!
          const ldx = z.position.x - px;
          const ldz = z.position.z - pz;
          const ld = Math.max(1, Math.hypot(ldx, ldz));
          const pan = Math.max(-0.9, Math.min(0.9, (ldx * Math.cos(player.yaw) - ldz * Math.sin(player.yaw)) / ld));
          const prox = Math.max(0.25, 1 - ld / 22);
          if (this.audio.playDropLanding) this.audio.playDropLanding(pan, prox);
        }
        z.mesh.position.copy(z.position);
        z.mesh.rotation.y = Math.atan2(px - z.position.x, pz - z.position.z);
        this._animateZombieLimbs(z, dt, elapsed, 8);
        continue;
      }

      if (z.landRecoverTimer > 0) {
        z.landRecoverTimer -= dt;
        z.bodyPivot.position.y = -0.32 * (z.landRecoverTimer / 0.38);
        z.bodyPivot.rotation.x = 0.45 * (z.landRecoverTimer / 0.38);
        z.mesh.position.set(z.position.x, 0, z.position.z);
        continue;
      }

      if (z.knockdownState !== "none") {
        z.knockdownTimer -= dt;
        z.position.x += z.knockback.x * dt;
        z.position.z += z.knockback.z * dt;
        z.knockback.multiplyScalar(Math.max(0, 1 - 6.5 * dt));
        resolveCircleObstacles(z.position, z.radius, this.world.obstacles);
        this._checkKickedBarrelCollision(z, callbacks);
        z.mesh.position.set(z.position.x, 0, z.position.z);

        if (z.hpBar.group.visible) {
          z.mesh.updateMatrixWorld();
          z.hpBar.group.lookAt(camera.position);
        }

        if (z.isSkinnedGlb && z.mixer) {
          z.mixer.update(dt * 0.45);
          this._enforceSeveredBones(z);
        }

        if (z.knockdownState === "falling") {
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(z.bodyPivot.rotation.x, -Math.PI / 2, Math.min(1, 13 * dt));
          z.bodyPivot.position.y = THREE.MathUtils.lerp(z.bodyPivot.position.y, 0.18, Math.min(1, 10 * dt));
          if (!z.isSkinnedGlb || z.useProceduralGait) {
            z.parts.leftArmPivot.rotation.x = -0.9;
            z.parts.rightArmPivot.rotation.x = -0.9;
          }
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "down";
            z.knockdownTimer = z.type === "brute" ? 0.7 : 1.15;
          }
        } else if (z.knockdownState === "down") {
          z.bodyPivot.rotation.x = -Math.PI / 2;
          z.bodyPivot.position.y = 0.18;
          if (!z.isSkinnedGlb || z.useProceduralGait) {
            const twitch = Math.sin(elapsed * 14 + z.animTime);
            z.parts.leftArmPivot.rotation.x = -0.7 + twitch * 0.25;
            z.parts.rightArmPivot.rotation.x = -0.7 - twitch * 0.25;
            z.parts.leftLegPivot.rotation.x = twitch * 0.22;
            z.parts.rightLegPivot.rotation.x = -twitch * 0.22;
          }
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "gettingUp";
            z.knockdownTimer = 0.85;
          }
        } else if (z.knockdownState === "gettingUp") {
          const progress = 1 - Math.max(0, z.knockdownTimer / 0.85);
          z.bodyPivot.rotation.x = THREE.MathUtils.lerp(-Math.PI / 2, 0, progress);
          z.bodyPivot.position.y = THREE.MathUtils.lerp(0.18, 0, progress);
          if (!z.isSkinnedGlb || z.useProceduralGait) {
            z.parts.leftArmPivot.rotation.x = -1.1 * (1 - progress);
            z.parts.rightArmPivot.rotation.x = -1.1 * (1 - progress);
          }
          if (z.knockdownTimer <= 0) {
            z.knockdownState = "none";
            z.bodyPivot.rotation.x = 0;
            z.bodyPivot.position.y = 0;
          }
        }
        continue;
      }

      // Egg-Yolk Face Blind state: stand in place spinning dizzily & flailing arms wildly for 5 seconds!
      if (z.eggBlindTimer > 0) {
        z.eggBlindTimer = Math.max(0, z.eggBlindTimer - dt);
        if (z.eggBlindTimer <= 0) {
          if (z.eggBlindMesh) z.eggBlindMesh.visible = false;
        } else {
          z.position.x += z.knockback.x * dt;
          z.position.z += z.knockback.z * dt;
          z.knockback.multiplyScalar(Math.max(0, 1 - 10 * dt));
          resolveCircleObstacles(z.position, z.radius, this.world.obstacles);
          z.mesh.position.set(z.position.x, 0, z.position.z);

          // Dizzy erratic turning in place
          const spinRate = Math.sin(elapsed * 2.8 + z.id * 1.7) * 2.6 + Math.cos(elapsed * 5.1 + z.id) * 1.2;
          z.mesh.rotation.y += spinRate * dt;

          if (z.hpBar.group.visible) {
            z.mesh.updateMatrixWorld();
            z.hpBar.group.lookAt(camera.position);
          }

          // Frantic arm-flailing & dizzy head-shaking animation on 13-node skeleton!
          const b = z.bones;
          const t = elapsed * 13.5 + z.id * 2.1;
          if (b && b.pelvis) {
            const meta = z.gaitMeta || { pelvisRestX: 0, pelvisRestY: 0.92, pelvisRestZ: 0 };
            b.pelvis.position.set(
              meta.pelvisRestX + Math.sin(t * 0.45) * 0.055,
              meta.pelvisRestY - Math.abs(Math.sin(t * 0.5)) * 0.035,
              meta.pelvisRestZ
            );
            b.pelvis.rotation.set(0, Math.sin(t * 0.5) * 0.22, Math.cos(t * 0.45) * 0.14);
            if (b.torso) {
              b.torso.rotation.set(0.18 + Math.sin(t * 0.6) * 0.16, Math.sin(t * 0.7) * 0.32, Math.sin(t * 0.45) * 0.22);
            }
            if (b.head) {
              b.head.rotation.set(-0.22 + Math.sin(t * 1.1) * 0.24, Math.sin(t * 1.45) * 0.58, Math.cos(t * 1.2) * 0.34);
            }
            // Both arms flailing wildly in front of face trying to wipe yolk off!
            if (b.leftArm) {
              b.leftArm.rotation.set(-1.55 + Math.sin(t) * 0.65, 0.35 + Math.cos(t * 1.1) * 0.48, -0.35 + Math.sin(t * 0.8) * 0.28);
            }
            if (b.leftForearm) {
              b.leftForearm.rotation.set(-0.95 + Math.cos(t * 1.3) * 0.48, 0, 0);
            }
            if (b.rightArm) {
              b.rightArm.rotation.set(-1.55 - Math.sin(t * 1.05) * 0.65, -0.35 - Math.cos(t * 1.15) * 0.48, 0.35 - Math.sin(t * 0.85) * 0.28);
            }
            if (b.rightForearm) {
              b.rightForearm.rotation.set(-0.95 - Math.cos(t * 1.25) * 0.48, 0, 0);
            }
            if (b.leftLeg) b.leftLeg.rotation.set(Math.sin(t * 0.45) * 0.14, 0, 0);
            if (b.rightLeg) b.rightLeg.rotation.set(-Math.sin(t * 0.45) * 0.14, 0, 0);
            if (b.leftShin) b.leftShin.rotation.set(0.18, 0, 0);
            if (b.rightShin) b.rightShin.rotation.set(0.18, 0, 0);
            this._enforceSeveredBones(z);
          } else if (z.parts) {
            if (z.parts.leftArmPivot) z.parts.leftArmPivot.rotation.x = -1.6 + Math.sin(t) * 0.65;
            if (z.parts.rightArmPivot) z.parts.rightArmPivot.rotation.x = -1.6 - Math.sin(t) * 0.65;
          }
          continue;
        }
      }

      // Pick nearest living player
      let nearest = targets[0];
      let bestDistSq = Infinity;
      for (let t = 0; t < targets.length; t++) {
        const cand = targets[t];
        const ddx = cand.x - z.position.x;
        const ddz = cand.z - z.position.z;
        const d2 = ddx * ddx + ddz * ddz;
        if (d2 < bestDistSq) {
          bestDistSq = d2;
          nearest = cand;
        }
      }

      let dirX = nearest.x - z.position.x;
      let dirZ = nearest.z - z.position.z;
      const dist = Math.sqrt(bestDistSq);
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

      const prevUX = z.position.x;
      const prevUZ = z.position.z;
      // 4-State movement speed: IDLE = paused twitching (0x), WALK = slow drag-leg shamble (0.56x), CHASE = full run (1.0x)!
      const isIdlePaused = z.useProceduralGait && z.aiState === "idle" && !z.isBoss;
      const bossChargeBoost = z.isBoss && z.chargeTimer > 0 ? 2.05 : 1.0;
      const stateSpeedMul = !z.useProceduralGait
        ? 1.0
        : isIdlePaused
          ? 0.0
          : THREE.MathUtils.lerp(0.56, 1.0, z.chaseBlend || 0) * bossChargeBoost;
      if (dist > z.attackRange - 0.15 && stateSpeedMul > 0.01) {
        let moveX = dirX * z.speed * stateSpeedMul;
        let moveZ = dirZ * z.speed * stateSpeedMul;
        // Spiker weaves laterally as it charges
        if (z.zigzag && dist > 2.2) {
          const weave = Math.sin(elapsed * 5.2 + z.id * 1.7) * 1.9 * stateSpeedMul;
          moveX += -dirZ * weave;
          moveZ += dirX * weave;
        }
        z.position.x += (moveX + sepX + z.knockback.x) * dt;
        z.position.z += (moveZ + sepZ + z.knockback.z) * dt;
      } else {
        z.position.x += (sepX * 0.4 + z.knockback.x) * dt;
        z.position.z += (sepZ * 0.4 + z.knockback.z) * dt;
      }

      z.knockback.multiplyScalar(Math.max(0, 1 - 10 * dt));
      resolveCircleObstacles(z.position, z.radius, this.world.obstacles);
      z.stepDistFrame = Math.hypot(z.position.x - prevUX, z.position.z - prevUZ);

      z.mesh.position.set(z.position.x, 0, z.position.z);
      z.mesh.rotation.y = Math.atan2(nearest.x - z.position.x, nearest.z - z.position.z);

      if (z.hpBar.group.visible) {
        z.mesh.updateMatrixWorld();
        z.hpBar.group.lookAt(camera.position);
      }

      this._animateZombieLimbs(z, dt, elapsed, dist);

      // Donut Boss special abilities: Giant Spinning Donut Throw + Ground-Slam Shockwave + Feral Charge!
      if (z.isBoss) {
        if (z.bossAura) {
          const ap = 1.25 + Math.sin(elapsed * 4.5) * 0.15;
          z.bossAura.scale.setScalar(ap);
        }
        if (z.chargeTimer > 0) z.chargeTimer = Math.max(0, z.chargeTimer - dt);
        z.donutCooldown -= dt;
        z.slamCooldown -= dt;
        z.chargeCooldown -= dt;

        // 1) Throw Giant Pink-Frosted Donut at player (mid-long range)
        if (z.donutCooldown <= 0 && dist > 3.6 && dist < 26) {
          z.donutCooldown = 3.2 + Math.random() * 1.4;
          z.donutThrowAnim = 1.0;
          this._spawnDonutProjectile(z, nearest);
          if (callbacks && callbacks.onBossAction) callbacks.onBossAction("donut", z);
        }
        // 2) Ground-Slam Shockwave (close-mid range — jump to dodge!)
        else if (z.slamCooldown <= 0 && dist < 8.8) {
          z.slamCooldown = 6.8 + Math.random() * 2.2;
          z.slamAnim = 1.0;
          this._spawnBossShockwave(z.position);
          if (this.audio.playExplosion) this.audio.playExplosion();
          if (callbacks && callbacks.onBossAction) callbacks.onBossAction("slam", z);
        }
        // 3) Feral Rush Charge!
        else if (z.chargeCooldown <= 0 && dist > 6.5 && dist < 22) {
          z.chargeCooldown = 9.5 + Math.random() * 3.0;
          z.chargeTimer = 2.2;
          if (callbacks && callbacks.onBossAction) callbacks.onBossAction("charge", z);
        }
      }

      z.attackTimer -= dt;
      if (dist <= z.attackRange && z.attackTimer <= 0) {
        z.attackTimer = z.attackCooldown;
        z.grabAnim = 0.85;
        z.attackAnim = 0.65;
        z.attackSlashDir = -(z.attackSlashDir || 1);
        z.aiState = "attack";
        if (z.isSkinnedGlb && z.actions && z.actions.attack) {
          z.actions.attack.reset().setEffectiveWeight(1).fadeIn(0.06).play();
        } else {
          z.parts.leftArmPivot.rotation.x = -0.95;
          z.parts.rightArmPivot.rotation.x = -0.95;
        }
        if (nearest.isLocal) {
          if (!player.downed && callbacks.onPlayerHit) callbacks.onPlayerHit(z.damage);
        } else if (nearest.isGirl) {
          if (callbacks.onGirlHit) callbacks.onGirlHit(z.damage, z);
        } else if (callbacks.onRemotePlayerHit) {
          callbacks.onRemotePlayerHit(nearest.id, z.damage);
        }
      }
    }

    this._updateSharedVfx(dt);
    this._updateBossCombatEffects(dt, player, callbacks);
    this._updateAmbientRats(dt, elapsed, player);

    // Pickups (local Host pickup check + lifetime decay)
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = 0.42 + Math.sin(elapsed * 3.2 + p.phase) * 0.1;

      if (!player.downed) {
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
          const takenId = p.id;
          this.removePickupById(takenId);
          if (this.onNetEvent) this.onNetEvent({ kind: "pickupTake", id: takenId });
          continue;
        }
      }

      if (p.life <= 0) {
        const expiredId = p.id;
        this.removePickupById(expiredId);
        if (this.onNetEvent) this.onNetEvent({ kind: "pickupTake", id: expiredId });
      }
    }
  }
}
