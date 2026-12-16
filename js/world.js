import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const ARENA_HALF = 34;
export const OFFICE_Z_MIN = -84;

function normalizeGlbToHeight(sceneRoot, targetHeight) {
  sceneRoot.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(sceneRoot);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const wrapper = new THREE.Group();
  wrapper.add(sceneRoot);
  sceneRoot.position.set(-rawCenter.x, -rawBox.min.y, -rawCenter.z);

  const scale = targetHeight / Math.max(0.001, rawSize.y);
  const normalized = new THREE.Group();
  normalized.add(wrapper);
  normalized.scale.setScalar(scale);
  normalized.updateMatrixWorld(true);
  return normalized;
}

function createAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#181b20";
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 12000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 18 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  for (let i = 0; i < 16; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 18 + Math.random() * 52;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, "rgba(8, 10, 12, 0.55)");
    grad.addColorStop(1, "rgba(8, 10, 12, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.strokeStyle = "rgba(45, 52, 60, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createConcreteTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#3a3f47";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 4500; i++) {
    const v = 45 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  ctx.fillStyle = "rgba(18, 20, 24, 0.55)";
  ctx.fillRect(0, 84, 256, 3);
  ctx.fillRect(0, 170, 256, 3);

  ctx.fillStyle = "#a37b1d";
  ctx.fillRect(0, 224, 256, 20);
  ctx.fillStyle = "#16181c";
  for (let x = -32; x < 288; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 244);
    ctx.lineTo(x + 16, 244);
    ctx.lineTo(x + 28, 224);
    ctx.lineTo(x + 12, 224);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createContainerTexture(baseHex, accentHex) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x + 5, 0, 3, 256);
  }

  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const r = 8 + Math.random() * 26;
    const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
    grad.addColorStop(0, "rgba(88, 36, 16, 0.55)");
    grad.addColorStop(1, "rgba(88, 36, 16, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = accentHex;
  ctx.fillRect(0, 18, 256, 12);
  ctx.fillRect(0, 226, 256, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCrateTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#52412f";
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, y + 30, 256, 2);
  }

  ctx.strokeStyle = "#33271b";
  ctx.lineWidth = 18;
  ctx.strokeRect(9, 9, 238, 238);
  ctx.beginPath();
  ctx.moveTo(16, 16);
  ctx.lineTo(240, 240);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlowPoolTexture(innerColor, midColor) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 62);
  grad.addColorStop(0, innerColor);
  grad.addColorStop(0.42, midColor);
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFuelBarrelTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  // Danger red painted metal drum
  ctx.fillStyle = "#b81d18";
  ctx.fillRect(0, 0, 256, 256);

  // Grime & metallic rib bands
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  ctx.fillRect(0, 0, 256, 18);
  ctx.fillRect(0, 74, 256, 10);
  ctx.fillRect(0, 172, 256, 10);
  ctx.fillRect(0, 238, 256, 18);

  // Bright yellow hazard warning stripe in center
  ctx.fillStyle = "#f2b824";
  ctx.fillRect(0, 96, 256, 62);

  // Black warning chevron stripes along borders of yellow band
  ctx.fillStyle = "#181818";
  for (let x = -16; x < 272; x += 24) {
    ctx.fillRect(x, 96, 12, 8);
    ctx.fillRect(x + 12, 150, 12, 8);
  }

  // Bold explosive diamond / flame icon repeated around cylinder
  for (const cx of [64, 192]) {
    ctx.fillStyle = "#161616";
    ctx.beginPath();
    ctx.moveTo(cx, 107);
    ctx.lineTo(cx + 20, 127);
    ctx.lineTo(cx, 147);
    ctx.lineTo(cx - 20, 127);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "#ff4e1a";
    ctx.beginPath();
    ctx.moveTo(cx, 114);
    ctx.quadraticCurveTo(cx + 11, 127, cx, 140);
    ctx.quadraticCurveTo(cx - 11, 127, cx, 114);
    ctx.fill();
  }

  // Scratches & rust specks
  ctx.fillStyle = "rgba(35, 14, 10, 0.35)";
  for (let i = 0; i < 65; i++) {
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 4 + Math.random() * 10, 2 + Math.random() * 6);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createScorchMarkTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, "rgba(8, 7, 7, 0.94)");
  grad.addColorStop(0.55, "rgba(22, 16, 12, 0.72)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x06080d);
  scene.fog = new THREE.FogExp2(0x070a10, 0.04);

  const obstacles = [];
  const shootableMeshes = [];
  const flickeringLights = [];
  const torches = [];

  // Keep total real-time lights strictly small (Hemi + Moon + 5 strategic PointLights) for high FPS!
  const hemi = new THREE.HemisphereLight(0x52678f, 0x1b171c, 0.62);
  scene.add(hemi);

  // Moon light without expensive real-time shadow pass (flashlight provides dynamic shadow when High quality)
  const moon = new THREE.DirectionalLight(0x88a4d4, 0.5);
  moon.position.set(22, 38, -18);
  scene.add(moon);

  const moonDisk = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xb9cce8, fog: false })
  );
  moonDisk.position.set(55, 65, -52);
  scene.add(moonDisk);

  // Ground
  const groundTex = createAsphaltTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.92,
    metalness: 0.06,
  });
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(ARENA_HALF * 2 + 8, ARENA_HALF * 2 + 8),
    groundMat
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  shootableMeshes.push(ground);

  // Shared obstacle materials
  const concreteTex = createConcreteTexture();
  const wallMat = new THREE.MeshStandardMaterial({ map: concreteTex, roughness: 0.88, metalness: 0.08 });
  const pillarMat = new THREE.MeshStandardMaterial({ map: concreteTex, color: 0x8e97a3, roughness: 0.85 });
  const containerRedMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#5c2622", "#3a1614"),
    roughness: 0.72,
    metalness: 0.3,
  });
  const containerBlueMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#233b4d", "#142430"),
    roughness: 0.72,
    metalness: 0.3,
  });
  const containerGreenMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#2b3f2b", "#1c2b1c"),
    roughness: 0.74,
    metalness: 0.28,
  });
  const crateMat = new THREE.MeshStandardMaterial({ map: createCrateTexture(), roughness: 0.86 });

  function addBox(x, y, z, w, h, dSize, mat, registerCollider = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, dSize), mat);
    mesh.position.set(x, y, z);
    mesh.receiveShadow = true;
    scene.add(mesh);
    shootableMeshes.push(mesh);

    if (registerCollider) {
      obstacles.push({
        minX: x - w / 2,
        maxX: x + w / 2,
        minZ: z - dSize / 2,
        maxZ: z + dSize / 2,
        maxY: y + h / 2,
      });
    }
    return mesh;
  }

  // Perimeter walls (North wall at z = -34 opens via 3 wide doorways into the Super-Large Abandoned Office Wing!)
  const wallH = 5.5;
  const wallT = 1.6;
  const span = ARENA_HALF * 2 + wallT;
  // Split North wall at z = -34 into 4 piers -> 3 wide open entrances (X=-18, X=0 main lobby, X=+18)!
  addBox(-28.5, wallH / 2, -ARENA_HALF, 11.0, wallH, wallT, wallMat, true);
  addBox(-9.5,  wallH / 2, -ARENA_HALF, 10.0, wallH, wallT, wallMat, true);
  addBox(9.5,   wallH / 2, -ARENA_HALF, 10.0, wallH, wallT, wallMat, true);
  addBox(28.5,  wallH / 2, -ARENA_HALF, 11.0, wallH, wallT, wallMat, true);
  // Overhead lintel beams across the 3 office entrances
  addBox(-18, 4.75, -ARENA_HALF, 9.0, 1.5, wallT, wallMat, false);
  addBox(0,   4.75, -ARENA_HALF, 10.0, 1.5, wallT, wallMat, false);
  addBox(18,  4.75, -ARENA_HALF, 9.0, 1.5, wallT, wallMat, false);

  addBox(0, wallH / 2, ARENA_HALF, span, wallH, wallT, wallMat, true);
  addBox(-ARENA_HALF, wallH / 2, 0, wallT, wallH, span, wallMat, true);
  addBox(ARENA_HALF, wallH / 2, 0, wallT, wallH, span, wallMat, true);

  // =========================================================================
  // SUPER-LARGE ABANDONED CORPORATE OFFICE COMPLEX (Z = -34 .. -84, 68m x 50m!)
  // Features: 4 Glass-Wall Conference Rooms, 16 Cubicle Workstations, Reception,
  // Photocopiers, Filing Cabinets, Whiteboards & TONS of Office Desks/Chairs/Stationery!
  // =========================================================================
  function createOfficeFloorTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    // Worn stained corporate grey-teal carpet tiles
    ctx.fillStyle = "#2b3038";
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 64) {
      for (let x = 0; x < 512; x += 64) {
        const alt = ((x / 64) + (y / 64)) % 2 === 0;
        ctx.fillStyle = alt ? "#2d333c" : "#262b33";
        ctx.fillRect(x, y, 63, 63);
        ctx.strokeStyle = "rgba(12, 15, 19, 0.55)";
        ctx.strokeRect(x + 0.5, y + 0.5, 63, 63);
      }
    }
    // Dirt scuffs & abandoned water stains
    for (let i = 0; i < 36; i++) {
      const gx = Math.random() * 512;
      const gy = Math.random() * 512;
      const r = 14 + Math.random() * 44;
      const g = ctx.createRadialGradient(gx, gy, 2, gx, gy, r);
      g.addColorStop(0, "rgba(18, 16, 14, 0.45)");
      g.addColorStop(1, "rgba(18, 16, 14, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(gx, gy, r, 0, Math.PI * 2);
      ctx.fill();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(16, 12);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createOfficeSignTexture(title, subtitle, bgHex = "#101824", fgHex = "#6ee7ff") {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = fgHex;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.fillStyle = fgHex;
    ctx.font = "900 32px 'Segoe UI', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(title, 256, 48);
    ctx.fillStyle = "#d8e4f0";
    ctx.font = "700 22px 'Segoe UI', 'Microsoft JhengHei', sans-serif";
    ctx.fillText(subtitle, 256, 94);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createWhiteboardTexture(roomLabel) {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#e6e8e2";
    ctx.fillRect(0, 0, 512, 256);
    // Marker scribbles: charts, arrows & urgent evacuation notes!
    ctx.strokeStyle = "#224488";
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 34, 150, 88);
    ctx.beginPath();
    ctx.moveTo(40, 108); ctx.lineTo(75, 84); ctx.lineTo(115, 92); ctx.lineTo(158, 52);
    ctx.stroke();
    ctx.fillStyle = "#1f2a38";
    ctx.font = "bold 24px 'Microsoft JhengHei', sans-serif";
    ctx.fillText(roomLabel, 200, 58);
    ctx.fillStyle = "#a81818";
    ctx.font = "900 32px 'Microsoft JhengHei', sans-serif";
    ctx.fillText("緊急撤離!! EVACUATE", 196, 118);
    ctx.strokeStyle = "#9c1414";
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(210, 145); ctx.lineTo(440, 215);
    ctx.moveTo(440, 145); ctx.lineTo(210, 215);
    ctx.stroke();
    ctx.fillStyle = "rgba(40, 34, 28, 0.14)";
    ctx.fillRect(0, 0, 512, 256);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const officeFloorMat = new THREE.MeshStandardMaterial({
    map: createOfficeFloorTexture(),
    roughness: 0.92,
    metalness: 0.04,
  });
  const officeFloor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, 50), officeFloorMat);
  officeFloor.rotation.x = -Math.PI / 2;
  officeFloor.position.set(0, 0.012, -59);
  officeFloor.receiveShadow = true;
  scene.add(officeFloor);
  shootableMeshes.push(officeFloor);

  const officeDrywallMat = new THREE.MeshStandardMaterial({ color: 0x767c82, roughness: 0.88, metalness: 0.05 });
  const officeTrimMat = new THREE.MeshStandardMaterial({ color: 0x2a3038, roughness: 0.6, metalness: 0.55 });
  const officeCeilingMat = new THREE.MeshStandardMaterial({ color: 0x3b4048, roughness: 0.92, side: THREE.DoubleSide });
  const officeGlassMat = new THREE.MeshStandardMaterial({
    color: 0x7aa4b8,
    transparent: true,
    opacity: 0.28,
    roughness: 0.16,
    metalness: 0.35,
  });
  const cubicleFabricMat = new THREE.MeshStandardMaterial({ color: 0x455866, roughness: 0.94 });
  const cubicleFabric2Mat = new THREE.MeshStandardMaterial({ color: 0x565a5e, roughness: 0.94 });
  const officeDeskTopMat = new THREE.MeshStandardMaterial({ color: 0x8a6d4b, roughness: 0.72 });
  const boardTableMat = new THREE.MeshStandardMaterial({ color: 0x3e2418, roughness: 0.45, metalness: 0.1 });
  const cabinetMat = new THREE.MeshStandardMaterial({ color: 0x5c646c, roughness: 0.58, metalness: 0.45 });
  const printerMat = new THREE.MeshStandardMaterial({ color: 0xc2c6cc, roughness: 0.65, metalness: 0.15 });
  const swivelMat = new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.8 });
  const monitorFrameMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.45, metalness: 0.5 });
  const screenGlowMat = new THREE.MeshBasicMaterial({ color: 0x3a92b8 });
  const screenDeadMat = new THREE.MeshStandardMaterial({ color: 0x10161c, roughness: 0.2, metalness: 0.6 });
  const sheetWhiteMat = new THREE.MeshStandardMaterial({ color: 0xd8d5c8, roughness: 0.95 });
  const stickyYellowMat = new THREE.MeshStandardMaterial({ color: 0xf4d35e, roughness: 0.85 });
  const binderRedMat = new THREE.MeshStandardMaterial({ color: 0x9e2a2b, roughness: 0.78 });
  const binderBlueMat = new THREE.MeshStandardMaterial({ color: 0x274c77, roughness: 0.78 });
  const binderGreenMat = new THREE.MeshStandardMaterial({ color: 0x2f6b48, roughness: 0.78 });
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xd9cbb8, roughness: 0.35 });
  const penRedMat = new THREE.MeshStandardMaterial({ color: 0xd62828, roughness: 0.4 });
  const penBlueMat = new THREE.MeshStandardMaterial({ color: 0x2a6fdb, roughness: 0.4 });
  const waterJugMat = new THREE.MeshStandardMaterial({ color: 0x5ec6e8, transparent: true, opacity: 0.65, roughness: 0.15 });
  const plantLeafMat = new THREE.MeshStandardMaterial({ color: 0x3a522e, roughness: 0.88 });
  const plantPotMat = new THREE.MeshStandardMaterial({ color: 0x6b3e26, roughness: 0.86 });

  // Office Exterior Perimeter Walls (West, East, Back North wall at Z = -84) + Suspended Ceiling!
  const officeDepth = 50;
  const officeCenterZ = -59;
  addBox(-ARENA_HALF, wallH / 2, officeCenterZ, wallT, wallH, officeDepth + wallT, wallMat, true);
  addBox(ARENA_HALF,  wallH / 2, officeCenterZ, wallT, wallH, officeDepth + wallT, wallMat, true);
  addBox(0, wallH / 2, OFFICE_Z_MIN, span, wallH, wallT, wallMat, true);

  const officeCeiling = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2, officeDepth), officeCeilingMat);
  officeCeiling.rotation.x = Math.PI / 2;
  officeCeiling.position.set(0, 4.75, officeCenterZ);
  scene.add(officeCeiling);

  // Main Office Entrance Neon Sign facing the Yard at Z = -33.1!
  const hqSign = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 1.75),
    new THREE.MeshBasicMaterial({
      map: createOfficeSignTexture("CORP HQ · 廢棄超大型辦公室", "CONFERENCE ROOMS · CUBICLES · SECTOR B"),
      fog: false,
    })
  );
  hqSign.position.set(0, 4.65, -ARENA_HALF + 0.86);
  scene.add(hqSign);

  // Flickering Office Fluorescent Ceiling Panels (visual strips + only 2 real PointLights for 60 FPS!)
  const officeFluorescents = [];
  const fluorGeo = new THREE.BoxGeometry(2.8, 0.08, 0.52);
  const fluorCoords = [
    [-22, -46], [0, -44], [22, -46],
    [-22, -60], [-8, -56], [8, -56], [22, -60],
    [-22, -74], [-6, -72], [6, -72], [22, -74],
  ];
  for (const [fx, fz] of fluorCoords) {
    const fMat = new THREE.MeshBasicMaterial({ color: 0xc8ebff });
    const panel = new THREE.Mesh(fluorGeo, fMat);
    const dangling = Math.random() < 0.38;
    panel.position.set(fx, dangling ? 4.35 : 4.68, fz);
    if (dangling) {
      panel.rotation.z = (Math.random() < 0.5 ? -1 : 1) * (0.18 + Math.random() * 0.24);
      panel.rotation.x = (Math.random() - 0.5) * 0.22;
    }
    scene.add(panel);
    officeFluorescents.push({
      mesh: panel,
      mat: fMat,
      flicker: dangling || Math.random() < 0.5,
      phase: Math.random() * Math.PI * 2,
    });
  }

  const officePointLights = [
    { x: -12, y: 4.1, z: -56, color: 0xc2e6ff, intensity: 48, distance: 34 },
    { x: 12,  y: 4.1, z: -70, color: 0xc2e6ff, intensity: 48, distance: 34 },
  ].map((cfg) => {
    const l = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.35);
    l.position.set(cfg.x, cfg.y, cfg.z);
    scene.add(l);
    return { light: l, baseIntensity: cfg.intensity, phase: Math.random() * Math.PI * 2 };
  });

  // Shared office furniture & stationery geometries (zero redundant allocations!)
  const oDeskTopGeo = new THREE.BoxGeometry(1.65, 0.07, 0.85);
  const oDeskLegGeo = new THREE.BoxGeometry(0.06, 0.74, 0.78);
  const oDrawerGeo = new THREE.BoxGeometry(0.42, 0.68, 0.72);
  const oMonScreenGeo = new THREE.BoxGeometry(0.56, 0.34, 0.035);
  const oMonStandGeo = new THREE.BoxGeometry(0.07, 0.16, 0.06);
  const oMonBaseGeo = new THREE.BoxGeometry(0.22, 0.02, 0.16);
  const oKeybGeo = new THREE.BoxGeometry(0.42, 0.022, 0.15);
  const oMouseGeo = new THREE.BoxGeometry(0.065, 0.024, 0.105);
  const oStackGeo = new THREE.BoxGeometry(0.22, 0.07, 0.30);
  const oSheetGeo = new THREE.BoxGeometry(0.22, 0.008, 0.30);
  const oBinderGeo = new THREE.BoxGeometry(0.06, 0.28, 0.24);
  const oCupGeo = new THREE.CylinderGeometry(0.038, 0.034, 0.095, 8);
  const oPenGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.15, 5);
  const oStaplerGeo = new THREE.BoxGeometry(0.14, 0.045, 0.04);
  const oStickyGeo = new THREE.BoxGeometry(0.085, 0.018, 0.085);
  const oLampBaseGeo = new THREE.CylinderGeometry(0.07, 0.08, 0.025, 8);
  const oLampArmGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.32, 6);
  const oLampHeadGeo = new THREE.ConeGeometry(0.085, 0.12, 8);
  const oPhoneGeo = new THREE.BoxGeometry(0.18, 0.065, 0.20);
  const oSwivelBaseGeo = new THREE.CylinderGeometry(0.26, 0.28, 0.05, 6);
  const oSwivelPostGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.42, 6);
  const oSwivelSeatGeo = new THREE.BoxGeometry(0.48, 0.08, 0.48);
  const oSwivelBackGeo = new THREE.BoxGeometry(0.46, 0.52, 0.07);
  const oCabinetGeo = new THREE.BoxGeometry(0.56, 1.38, 0.64);
  const oPrinterGeo = new THREE.BoxGeometry(0.95, 1.05, 0.78);
  const oCoolerBaseGeo = new THREE.BoxGeometry(0.42, 0.98, 0.42);
  const oCoolerJugGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.44, 10);

  function addOfficeSwivelChair(x, z, rotY = 0, tipped = false) {
    const g = new THREE.Group();
    g.position.set(x, tipped ? 0.28 : 0, z);
    g.rotation.y = rotY;
    if (tipped) {
      g.rotation.x = Math.PI / 2 - 0.14;
      g.rotation.z = 0.28;
    }
    const base = new THREE.Mesh(oSwivelBaseGeo, officeTrimMat);
    base.position.y = 0.04;
    const post = new THREE.Mesh(oSwivelPostGeo, officeTrimMat);
    post.position.y = 0.25;
    const seat = new THREE.Mesh(oSwivelSeatGeo, swivelMat);
    seat.position.y = 0.47;
    const back = new THREE.Mesh(oSwivelBackGeo, swivelMat);
    back.position.set(0, 0.76, -0.22);
    g.add(base, post, seat, back);
    scene.add(g);
  }

  function addStationeryClutter(parent, yTop, seedIdx = 0) {
    // 1) Widescreen Monitor + Stand (often knocked sideways or lying face-down!)
    const monX = -0.05 + ((seedIdx % 3) - 1) * 0.16;
    const monToppled = seedIdx % 3 === 1;
    const screen = new THREE.Mesh(oMonScreenGeo, monitorFrameMat);
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(0.51, 0.29),
      seedIdx % 4 === 0 ? screenGlowMat : screenDeadMat
    );
    if (monToppled) {
      screen.position.set(monX, yTop + 0.04, -0.14);
      screen.rotation.set(Math.PI / 2 - 0.12, (seedIdx % 5 - 2) * 0.35, 0.15);
      panel.visible = false;
    } else {
      const mYaw = ((seedIdx * 37) % 10 - 5) * 0.08;
      screen.position.set(monX, yTop + 0.30, -0.22);
      screen.rotation.y = mYaw;
      panel.position.set(monX, yTop + 0.30, -0.201);
      panel.rotation.y = mYaw;
      const stand = new THREE.Mesh(oMonStandGeo, monitorFrameMat);
      stand.position.set(monX, yTop + 0.09, -0.24);
      const base = new THREE.Mesh(oMonBaseGeo, monitorFrameMat);
      base.position.set(monX, yTop + 0.012, -0.22);
      parent.add(stand, base);
    }
    parent.add(screen, panel);

    // 2) Crooked Keyboard & Knocked-askew Mouse
    const kb = new THREE.Mesh(oKeybGeo, monitorFrameMat);
    kb.position.set(monX + ((seedIdx % 3) - 1) * 0.08, yTop + 0.015, 0.08);
    kb.rotation.y = ((seedIdx % 7) - 3) * 0.18;
    const ms = new THREE.Mesh(oMouseGeo, monitorFrameMat);
    ms.position.set(monX + 0.32, yTop + 0.015, 0.12 + ((seedIdx % 3) - 1) * 0.08);
    ms.rotation.y = ((seedIdx % 5) - 2) * 0.4;
    parent.add(kb, ms);

    // 3) Messy Paper Stacks + Scattered Sticky Notes + Crooked Stapler
    const stack = new THREE.Mesh(oStackGeo, sheetWhiteMat);
    stack.position.set(-0.52, yTop + 0.036, 0.04);
    stack.rotation.y = 0.45 * (seedIdx % 5);
    const looseDeskSheet = new THREE.Mesh(oSheetGeo, sheetWhiteMat);
    looseDeskSheet.position.set(-0.22, yTop + 0.006, 0.22);
    looseDeskSheet.rotation.y = 0.72 * seedIdx;
    const sticky = new THREE.Mesh(oStickyGeo, stickyYellowMat);
    sticky.position.set(-0.42, yTop + 0.01, 0.28);
    sticky.rotation.y = -0.65;
    const stapler = new THREE.Mesh(oStaplerGeo, binderRedMat);
    stapler.position.set(-0.28, yTop + 0.024, 0.18);
    stapler.rotation.set(seedIdx % 2 === 0 ? 0 : 0.9, 0.85 * seedIdx, 0);
    parent.add(stack, looseDeskSheet, sticky, stapler);

    // 4) Tipped Pen Cup with Spilled Red/Blue Pens + Overturned Coffee Mug!
    const cupTipped = seedIdx % 2 === 1;
    const penCup = new THREE.Mesh(oCupGeo, officeTrimMat);
    penCup.position.set(0.46, yTop + (cupTipped ? 0.036 : 0.048), -0.16);
    if (cupTipped) {
      penCup.rotation.z = Math.PI / 2;
      penCup.rotation.y = seedIdx * 0.7;
    }
    const p1 = new THREE.Mesh(oPenGeo, penRedMat);
    p1.position.set(0.36, yTop + (cupTipped ? 0.01 : 0.095), -0.05);
    p1.rotation.set(cupTipped ? Math.PI / 2 : 0, seedIdx * 0.9, cupTipped ? 0.4 : 0.25);
    const p2 = new THREE.Mesh(oPenGeo, penBlueMat);
    p2.position.set(0.52, yTop + (cupTipped ? 0.01 : 0.095), -0.08);
    p2.rotation.set(cupTipped ? Math.PI / 2 : 0, -seedIdx * 0.6, cupTipped ? -0.3 : -0.22);
    const mug = new THREE.Mesh(oCupGeo, mugMat);
    mug.position.set(0.56, yTop + (seedIdx % 3 === 0 ? 0.036 : 0.048), 0.16);
    if (seedIdx % 3 === 0) {
      mug.rotation.x = Math.PI / 2;
      mug.rotation.z = 0.6;
    }
    parent.add(penCup, p1, p2, mug);

    // 5) Toppled / Crooked Colorful File Binders + Tilted Desk Lamp / Phone!
    const binderMats = [binderRedMat, binderBlueMat, binderGreenMat];
    for (let bi = 0; bi < 3; bi++) {
      const b = new THREE.Mesh(oBinderGeo, binderMats[(seedIdx + bi) % 3]);
      if ((seedIdx + bi) % 2 === 0) {
        b.rotation.set(Math.PI / 2, (seedIdx + bi) * 0.45, 0);
        b.position.set(-0.62 + bi * 0.14, yTop + 0.035, -0.24 + bi * 0.05);
      } else {
        b.position.set(-0.68 + bi * 0.08, yTop + 0.14, -0.26);
        b.rotation.z = 0.24 * (bi - 1);
      }
      parent.add(b);
    }
    if (seedIdx % 2 === 0) {
      const lBase = new THREE.Mesh(oLampBaseGeo, officeTrimMat);
      lBase.position.set(0.64, yTop + 0.015, -0.22);
      const lArm = new THREE.Mesh(oLampArmGeo, officeTrimMat);
      lArm.position.set(0.62, yTop + 0.15, -0.20);
      lArm.rotation.z = 0.55;
      const lHead = new THREE.Mesh(oLampHeadGeo, binderBlueMat);
      lHead.position.set(0.52, yTop + 0.26, -0.18);
      lHead.rotation.z = 1.05;
      parent.add(lBase, lArm, lHead);
    } else {
      const phone = new THREE.Mesh(oPhoneGeo, monitorFrameMat);
      phone.position.set(0.62, yTop + 0.035, -0.16);
      phone.rotation.y = -0.75;
      parent.add(phone);
    }
  }

  function addOfficeDeskWorkstation(x, z, rotY = 0, seedIdx = 0) {
    // Shoved slightly out of alignment so the office never looks neat or sterile!
    const jitterRot = (((seedIdx * 17) % 11) - 5) * 0.032;
    const jx = (((seedIdx * 13) % 7) - 3) * 0.04;
    const jz = (((seedIdx * 19) % 7) - 3) * 0.04;
    const g = new THREE.Group();
    g.position.set(x + jx, 0, z + jz);
    g.rotation.y = rotY + jitterRot;

    const top = new THREE.Mesh(oDeskTopGeo, officeDeskTopMat);
    top.position.y = 0.76;
    const legL = new THREE.Mesh(oDeskLegGeo, officeTrimMat);
    legL.position.set(-0.78, 0.37, 0);
    const drawer = new THREE.Mesh(oDrawerGeo, cabinetMat);
    drawer.position.set(0.58, 0.35, 0);
    g.add(top, legL, drawer);
    shootableMeshes.push(top);

    addStationeryClutter(g, 0.795, seedIdx);
    scene.add(g);

    const rot90 = Math.abs(Math.sin(rotY)) > 0.7;
    const hx = rot90 ? 0.48 : 0.86;
    const hz = rot90 ? 0.86 : 0.48;
    obstacles.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 0.86 });

    // ~65% of swivel chairs knocked over or shoved wildly out into aisles!
    const fwdX = Math.sin(rotY);
    const fwdZ = Math.cos(rotY);
    const pushOut = 0.92 + ((seedIdx % 4) * 0.22);
    addOfficeSwivelChair(
      x + fwdX * pushOut + ((seedIdx % 5) - 2) * 0.24,
      z + fwdZ * pushOut + ((seedIdx % 3) - 1) * 0.16,
      rotY + Math.PI + ((seedIdx * 23) % 9 - 4) * 0.42,
      seedIdx % 3 !== 0
    );
  }

  function addOfficeGlassWall(x, z, length, alongZ = false, height = 3.6) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    if (alongZ) g.rotation.y = Math.PI / 2;

    const base = new THREE.Mesh(new THREE.BoxGeometry(length, 1.05, 0.22), officeDrywallMat);
    base.position.y = 0.525;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(length - 0.1, height - 1.35, 0.06), officeGlassMat);
    glass.position.y = 1.05 + (height - 1.35) / 2;
    const header = new THREE.Mesh(new THREE.BoxGeometry(length, 0.3, 0.24), officeTrimMat);
    header.position.y = height - 0.15;
    g.add(base, glass, header);
    shootableMeshes.push(base, header);

    const nPosts = Math.max(2, Math.round(length / 2.6) + 1);
    for (let i = 0; i < nPosts; i++) {
      const px = -length / 2 + (i / (nPosts - 1)) * length;
      const mul = new THREE.Mesh(new THREE.BoxGeometry(0.10, height, 0.24), officeTrimMat);
      mul.position.set(px, height / 2, 0);
      g.add(mul);
    }
    scene.add(g);

    const hx = alongZ ? 0.16 : length / 2;
    const hz = alongZ ? length / 2 : 0.16;
    obstacles.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: height });
  }

  function addCubiclePartition(x, z, length, alongZ = false, altColor = false) {
    const mat = altColor ? cubicleFabric2Mat : cubicleFabricMat;
    const w = alongZ ? 0.12 : length;
    const d = alongZ ? length : 0.12;
    const panel = new THREE.Mesh(new THREE.BoxGeometry(w, 1.42, d), mat);
    panel.position.set(x, 0.71, z);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.05, d + 0.02), officeTrimMat);
    cap.position.set(x, 1.44, z);
    scene.add(panel, cap);
    shootableMeshes.push(panel);
    obstacles.push({
      minX: x - w / 2 - 0.04,
      maxX: x + w / 2 + 0.04,
      minZ: z - d / 2 - 0.04,
      maxZ: z + d / 2 + 0.04,
      maxY: 1.46,
    });
  }

  function addConferenceRoom(cx, cz, roomW, roomD, label, doorSide = "east") {
    const halfW = roomW / 2;
    const halfD = roomD / 2;
    const doorW = 3.2;

    const segS = (roomW - doorW) / 2;
    if (segS > 0.6) {
      addOfficeGlassWall(cx - halfW + segS / 2, cz + halfD, segS, false);
      addOfficeGlassWall(cx + halfW - segS / 2, cz + halfD, segS, false);
    }
    const innerX = doorSide === "east" ? cx + halfW : cx - halfW;
    const segSide = (roomD - doorW) / 2;
    if (segSide > 0.6) {
      addOfficeGlassWall(innerX, cz - halfD + segSide / 2, segSide, true);
      addOfficeGlassWall(innerX, cz + halfD - segSide / 2, segSide, true);
    }

    const tW = Math.min(6.4, roomW - 5.2);
    const tD = 2.1;
    const tableGroup = new THREE.Group();
    tableGroup.position.set(cx, 0, cz);
    const tTop = new THREE.Mesh(new THREE.BoxGeometry(tW, 0.10, tD), boardTableMat);
    tTop.position.y = 0.78;
    const pedL = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.74, 1.15), officeTrimMat);
    pedL.position.set(-tW * 0.30, 0.37, 0);
    const pedR = pedL.clone();
    pedR.position.x = tW * 0.30;
    tableGroup.add(tTop, pedL, pedR);
    shootableMeshes.push(tTop);

    const phone = new THREE.Mesh(oPhoneGeo, monitorFrameMat);
    phone.position.set(0, 0.86, 0);
    tableGroup.add(phone);
    for (let s = -1; s <= 1; s++) {
      const st = new THREE.Mesh(oStackGeo, sheetWhiteMat);
      st.position.set(s * (tW * 0.28), 0.865, s % 2 === 0 ? 0.42 : -0.42);
      st.rotation.y = s * 0.3;
      const mg = new THREE.Mesh(oCupGeo, mugMat);
      mg.position.set(s * (tW * 0.24) + 0.32, 0.88, s % 2 === 0 ? -0.45 : 0.45);
      const bnd = new THREE.Mesh(oBinderGeo, s === 0 ? binderRedMat : binderBlueMat);
      bnd.rotation.x = Math.PI / 2;
      bnd.position.set(s * (tW * 0.32) - 0.25, 0.86, 0.12);
      tableGroup.add(st, mg, bnd);
    }
    scene.add(tableGroup);
    obstacles.push({
      minX: cx - tW / 2,
      maxX: cx + tW / 2,
      minZ: cz - tD / 2,
      maxZ: cz + tD / 2,
      maxY: 0.86,
    });

    const seatsPerSide = Math.max(3, Math.floor(tW / 1.35));
    for (let i = 0; i < seatsPerSide; i++) {
      const sx = cx - tW / 2 + 0.75 + (i / Math.max(1, seatsPerSide - 1)) * (tW - 1.5);
      addOfficeSwivelChair(sx + (i % 3 - 1) * 0.28, cz - tD / 2 - 0.72 - (i % 2) * 0.35, (i % 5 - 2) * 0.55, i % 2 === 1);
      addOfficeSwivelChair(sx + (i % 2 - 0.5) * 0.32, cz + tD / 2 + 0.78 + ((i + 1) % 2) * 0.3, Math.PI + (i % 4 - 1.5) * 0.5, i % 3 !== 0);
    }

    // Crooked hanging whiteboard (knocked askew during panic evacuation!)
    const wb = new THREE.Mesh(
      new THREE.PlaneGeometry(3.6, 1.75),
      new THREE.MeshStandardMaterial({ map: createWhiteboardTexture(label), roughness: 0.4 })
    );
    const wbX = doorSide === "east" ? -ARENA_HALF + 0.92 : ARENA_HALF - 0.92;
    wb.position.set(wbX, 2.02, cz);
    wb.rotation.y = doorSide === "east" ? Math.PI / 2 : -Math.PI / 2;
    wb.rotation.z = doorSide === "east" ? 0.065 : -0.075;
    scene.add(wb);
  }

  // 1) 4 LARGE GLASS CONFERENCE ROOMS ON WEST & EAST WINGS OF THE OFFICE!
  addConferenceRoom(-24.5, -74.5, 16.5, 14.0, "董事會議室 A", "east");
  addConferenceRoom(24.5,  -74.5, 16.5, 14.0, "簡報會議室 B", "west");
  addConferenceRoom(-24.5, -51.5, 15.5, 13.0, "專案會議室 C", "east");
  addConferenceRoom(24.5,  -51.5, 15.5, 13.0, "主管會議室 D", "west");

  // 2) 4 OPEN-PLAN CUBICLE FARM CLUSTERS IN CENTER (4 x 4 = 16 FULL WORKSTATIONS!)
  const cubicleClusters = [
    { x: -7.5, z: -47.5 },
    { x:  7.5, z: -47.5 },
    { x: -7.5, z: -61.5 },
    { x:  7.5, z: -61.5 },
  ];
  let deskSeed = 1;
  for (const cl of cubicleClusters) {
    addCubiclePartition(cl.x, cl.z, 4.2, false, false);
    addCubiclePartition(cl.x, cl.z, 3.4, true, true);
    addOfficeDeskWorkstation(cl.x - 1.15, cl.z - 0.62, Math.PI, deskSeed++);
    addOfficeDeskWorkstation(cl.x + 1.15, cl.z - 0.62, Math.PI, deskSeed++);
    addOfficeDeskWorkstation(cl.x - 1.15, cl.z + 0.62, 0, deskSeed++);
    addOfficeDeskWorkstation(cl.x + 1.15, cl.z + 0.62, 0, deskSeed++);
  }

  // Extra Rear Row of 4 Executive Desks along Back North Wall (Z = -79.5)
  for (let i = 0; i < 4; i++) {
    addOfficeDeskWorkstation(-9.0 + i * 6.0, -79.5, 0, deskSeed++);
  }

  // 3) OFFICE RECEPTION COUNTER (right inside the central lobby entrance at Z = -39.2!)
  const recDesk = new THREE.Group();
  recDesk.position.set(0, 0, -39.2);
  const recFront = new THREE.Mesh(new THREE.BoxGeometry(5.2, 1.12, 0.95), boardTableMat);
  recFront.position.y = 0.56;
  const recTop = new THREE.Mesh(new THREE.BoxGeometry(5.35, 0.08, 1.05), officeDeskTopMat);
  recTop.position.y = 1.14;
  recDesk.add(recFront, recTop);
  shootableMeshes.push(recFront, recTop);
  addStationeryClutter(recDesk, 1.18, 8);
  scene.add(recDesk);
  obstacles.push({ minX: -2.65, maxX: 2.65, minZ: -39.7, maxZ: -38.7, maxY: 1.18 });
  addOfficeSwivelChair(0, -40.3, 0, false);

  // 4) STEEL FILING CABINETS (SEVERAL TOPPLED ON THEIR SIDES!), PHOTOCOPIERS, WATER COOLERS & CHAOTIC MESS!
  const cabinetSpots = [
    [-14.5, -37.2, false], [-13.8, -37.2, true], [13.8, -37.2, false], [14.5, -37.2, true],
    [-14.5, -75.0, true],  [-14.5, -74.2, false], [14.5, -75.0, false], [14.5, -74.2, true],
    [-2.4, -82.4, false],  [-1.7, -82.4, true],  [1.7, -82.4, false],  [2.4, -82.4, false],
  ];
  for (let ci = 0; ci < cabinetSpots.length; ci++) {
    const [cx, cz, toppled] = cabinetSpots[ci];
    const cab = new THREE.Mesh(oCabinetGeo, cabinetMat);
    if (toppled) {
      cab.position.set(cx + (ci % 2 === 0 ? 0.35 : -0.35), 0.30, cz + 0.55);
      cab.rotation.set(Math.PI / 2, (ci % 5 - 2) * 0.32, 0);
      scene.add(cab);
      shootableMeshes.push(cab);
      // Burst of spilled binders & paper piles pouring out of toppled filing cabinet!
      for (let sp = 0; sp < 6; sp++) {
        const sh = new THREE.Mesh(oSheetGeo, sp % 3 === 0 ? stickyYellowMat : sheetWhiteMat);
        sh.position.set(cx + (Math.random() - 0.5) * 2.4, 0.02, cz + 0.9 + Math.random() * 1.4);
        sh.rotation.y = Math.random() * Math.PI * 2;
        scene.add(sh);
      }
      obstacles.push({ minX: cx - 0.55, maxX: cx + 0.55, minZ: cz - 0.2, maxZ: cz + 1.2, maxY: 0.62 });
    } else {
      cab.position.set(cx, 0.69, cz);
      cab.rotation.y = ((ci % 3) - 1) * 0.08;
      scene.add(cab);
      shootableMeshes.push(cab);
      obstacles.push({ minX: cx - 0.3, maxX: cx + 0.3, minZ: cz - 0.34, maxZ: cz + 0.34, maxY: 1.4 });
    }
  }

  for (const [px, pz] of [[-14.4, -55.0], [14.4, -55.0]]) {
    const pr = new THREE.Mesh(oPrinterGeo, printerMat);
    pr.position.set(px, 0.525, pz);
    pr.rotation.y = px < 0 ? 0.14 : -0.18;
    const lid = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 0.72), officeTrimMat);
    lid.position.set(px, 1.15, pz - 0.14);
    lid.rotation.x = -0.38; // Copier lid left flung open!
    scene.add(pr, lid);
    shootableMeshes.push(pr);
    obstacles.push({ minX: px - 0.5, maxX: px + 0.5, minZ: pz - 0.42, maxZ: pz + 0.42, maxY: 1.15 });
  }
  for (const [wx, wz] of [[-14.4, -42.0], [14.4, -42.0]]) {
    const wb = new THREE.Mesh(oCoolerBaseGeo, printerMat);
    wb.position.set(wx, 0.49, wz);
    wb.rotation.y = 0.25;
    const jug = new THREE.Mesh(oCoolerJugGeo, waterJugMat);
    if (wx < 0) {
      // Knocked water jug rolling on the floor!
      jug.position.set(wx + 0.85, 0.17, wz + 0.55);
      jug.rotation.set(Math.PI / 2, 0.6, 0.4);
    } else {
      jug.position.set(wx, 1.20, wz);
    }
    scene.add(wb, jug);
    obstacles.push({ minX: wx - 0.24, maxX: wx + 0.24, minZ: wz - 0.24, maxZ: wz + 0.24, maxY: 1.4 });
  }

  // Knocked-over potted plants + spilled dirt + overturned office trash bins + archive boxes!
  const trashGeo = new THREE.CylinderGeometry(0.18, 0.14, 0.36, 8);
  const archiveBoxGeo = new THREE.BoxGeometry(0.46, 0.32, 0.36);
  const archiveBoxMat = new THREE.MeshStandardMaterial({ color: 0x9b825e, roughness: 0.92 });
  const ceilingTileGeo = new THREE.BoxGeometry(0.88, 0.03, 0.88);
  const dirtMat = new THREE.MeshStandardMaterial({ color: 0x261a12, roughness: 0.96 });

  const plantCoords = [[-4.8, -36.5, true], [4.8, -36.5, false], [-15.2, -66.0, true], [15.2, -66.0, false]];
  for (const [px, pz, tipped] of plantCoords) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.18, 0.42, 8), plantPotMat);
    const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), plantLeafMat);
    if (tipped) {
      pot.position.set(px, 0.20, pz);
      pot.rotation.set(Math.PI / 2, 0.5, 0.3);
      bush.position.set(px + 0.48, 0.22, pz + 0.22);
      const dirt = new THREE.Mesh(new THREE.CircleGeometry(0.55, 8), dirtMat);
      dirt.rotation.x = -Math.PI / 2;
      dirt.position.set(px + 0.35, 0.022, pz + 0.18);
      scene.add(dirt);
    } else {
      pot.position.set(px, 0.21, pz);
      bush.position.set(px, 0.68, pz);
    }
    scene.add(pot, bush);
  }

  // 2 Overturned panic-barricade desks lying on their sides in side corridors!
  for (const [bx, bz, ry] of [[-1.5, -54.5, 0.42], [2.2, -68.5, -0.58]]) {
    const bd = new THREE.Mesh(oDeskTopGeo, officeDeskTopMat);
    bd.position.set(bx, 0.42, bz);
    bd.rotation.set(Math.PI / 2 - 0.15, ry, 0.08);
    scene.add(bd);
    shootableMeshes.push(bd);
  }

  // Scattered overturned trash bins, spilled archive banker boxes & fallen ceiling tiles across the floor!
  const messyBoxSpots = [
    [-11.2, -41.5], [11.5, -42.2], [-3.8, -45.0], [4.5, -52.5],
    [-12.0, -58.0], [11.2, -65.5], [-4.2, -73.0], [5.8, -75.5],
    [-21.0, -60.5], [21.5, -60.0], [-18.5, -46.0], [19.2, -70.5],
  ];
  messyBoxSpots.forEach(([mx, mz], idx) => {
    const ab = new THREE.Mesh(archiveBoxGeo, archiveBoxMat);
    ab.position.set(mx, 0.16, mz);
    ab.rotation.set(idx % 3 === 0 ? 0.35 : 0, idx * 1.1, idx % 2 === 0 ? 0.25 : 0);
    scene.add(ab);

    const tr = new THREE.Mesh(trashGeo, officeTrimMat);
    tr.position.set(mx + 0.65, 0.16, mz - 0.45);
    tr.rotation.set(Math.PI / 2, idx * 0.9, 0.3);
    scene.add(tr);

    if (idx % 2 === 0) {
      const tile = new THREE.Mesh(ceilingTileGeo, officeCeilingMat);
      tile.position.set(mx - 0.7, 0.03, mz + 0.8);
      tile.rotation.set(0.05, idx * 0.7, 0.04);
      scene.add(tile);
    }
  });

  // MASSIVE CHAOTIC FLOOR CLUTTER: 185+ loose A4 sheets, yellow sticky notes, fallen binders, dropped pens & staplers!
  const floorBinderMats = [binderRedMat, binderBlueMat, binderGreenMat];
  for (let i = 0; i < 165; i++) {
    const sx = (Math.random() - 0.5) * 62;
    const sz = -35.2 - Math.random() * 47.0;
    const sh = new THREE.Mesh(oSheetGeo, i % 5 === 0 ? stickyYellowMat : sheetWhiteMat);
    sh.position.set(sx, 0.018 + (i % 3) * 0.004, sz);
    sh.rotation.set((Math.random() - 0.5) * 0.12, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.12);
    scene.add(sh);
  }
  for (let i = 0; i < 36; i++) {
    const bx = (Math.random() - 0.5) * 58;
    const bz = -36 - Math.random() * 45;
    const b = new THREE.Mesh(oBinderGeo, floorBinderMats[i % 3]);
    b.position.set(bx, 0.035, bz);
    b.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0);
    scene.add(b);
  }
  for (let i = 0; i < 28; i++) {
    const px = (Math.random() - 0.5) * 56;
    const pz = -36 - Math.random() * 44;
    if (i % 3 === 0) {
      const st = new THREE.Mesh(oStaplerGeo, binderRedMat);
      st.position.set(px, 0.024, pz);
      st.rotation.y = Math.random() * Math.PI * 2;
      scene.add(st);
    } else {
      const pen = new THREE.Mesh(oPenGeo, i % 2 === 0 ? penRedMat : penBlueMat);
      pen.position.set(px, 0.015, pz);
      pen.rotation.set(Math.PI / 2, Math.random() * Math.PI * 2, 0);
      scene.add(pen);
    }
  }

  // Containers & tactical barricades
  addBox(-13, 1.7, -11, 7.6, 3.4, 3.0, containerRedMat);
  addBox(14, 1.7, -13, 3.0, 3.4, 7.8, containerBlueMat);
  addBox(-15, 1.7, 13, 3.0, 3.4, 7.6, containerGreenMat);
  addBox(13, 1.7, 12, 7.8, 3.4, 3.0, containerRedMat);

  addBox(0, 0.75, -10, 5.2, 1.5, 1.0, pillarMat);
  addBox(0, 0.75, 10, 5.2, 1.5, 1.0, pillarMat);
  addBox(-10, 0.75, 0, 1.0, 1.5, 5.2, pillarMat);
  addBox(10, 0.75, 0, 1.0, 1.5, 5.2, pillarMat);

  const pillarCoords = [
    [-22, -22], [22, -22], [-22, 22], [22, 22],
    [0, -23], [0, 23], [-24, 0], [24, 0],
  ];
  for (const [px, pz] of pillarCoords) {
    addBox(px, 2.5, pz, 2.2, 5.0, 2.2, pillarMat);
  }

  addBox(-6.5, 0.7, -6.5, 1.4, 1.4, 1.4, crateMat);
  addBox(-5.0, 0.55, -6.8, 1.1, 1.1, 1.1, crateMat);
  addBox(6.8, 0.7, 6.2, 1.4, 1.4, 1.4, crateMat);
  addBox(6.6, 1.9, 6.2, 1.0, 1.0, 1.0, crateMat);
  addBox(7.2, 0.7, -6.8, 1.5, 1.4, 1.5, crateMat);
  addBox(-7.4, 0.7, 7.2, 1.5, 1.4, 1.5, crateMat);
  addBox(-18, 0.7, -4, 1.6, 1.4, 2.8, crateMat);
  addBox(19, 0.7, 4, 1.6, 1.4, 2.8, crateMat);

  // =========================================================================
  // RICH QUARANTINE YARD PROPS: Guardrails, Tables, Chairs, Wrecked Cars, Clutter
  // (All using shared geometries & materials for minimal draw overhead!)
  // =========================================================================
  const railYellowMat = new THREE.MeshStandardMaterial({ color: 0xb38a24, roughness: 0.65, metalness: 0.35 });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.55, metalness: 0.72 });
  const woodDeskMat = new THREE.MeshStandardMaterial({ color: 0x4f3926, roughness: 0.84 });
  const chairMat = new THREE.MeshStandardMaterial({ color: 0x3b4450, roughness: 0.72, metalness: 0.35 });
  const drumBlueMat = new THREE.MeshStandardMaterial({ color: 0x24455c, roughness: 0.65, metalness: 0.45 });
  const drumRustMat = new THREE.MeshStandardMaterial({ color: 0x5e2c1e, roughness: 0.78, metalness: 0.35 });
  const sandbagMat = new THREE.MeshStandardMaterial({ color: 0x6b624d, roughness: 0.95 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xd9551e, roughness: 0.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x15171b, roughness: 0.95 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1a2733, roughness: 0.25, metalness: 0.6 });
  const carBodyMat = new THREE.MeshStandardMaterial({ color: 0x3a423d, roughness: 0.74, metalness: 0.35 });
  const carBody2Mat = new THREE.MeshStandardMaterial({ color: 0x4c2d28, roughness: 0.76, metalness: 0.32 });

  const railPostGeo = new THREE.CylinderGeometry(0.045, 0.05, 1.05, 6);
  const railBarGeo = new THREE.BoxGeometry(1, 0.08, 0.08);
  const drumGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.96, 8);
  const coneGeo = new THREE.ConeGeometry(0.18, 0.52, 6);
  const pipeGeo = new THREE.CylinderGeometry(0.42, 0.42, 2.8, 8);
  const sandbagGeo = new THREE.BoxGeometry(0.75, 0.3, 0.42);
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.26, 8);

  // 1. Guardrails / Safety Railings (you can shoot over them!)
  function addGuardrail(x, z, length, alongZ = false, yellow = true) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    if (alongZ) group.rotation.y = Math.PI / 2;

    const barMat = yellow ? railYellowMat : darkMetalMat;
    const postCount = Math.max(2, Math.round(length / 1.8) + 1);
    for (let i = 0; i < postCount; i++) {
      const px = -length / 2 + (i / (postCount - 1)) * length;
      const post = new THREE.Mesh(railPostGeo, darkMetalMat);
      post.position.set(px, 0.525, 0);
      group.add(post);
    }

    const topBar = new THREE.Mesh(railBarGeo, barMat);
    topBar.scale.x = length;
    topBar.position.set(0, 0.96, 0);
    group.add(topBar);
    shootableMeshes.push(topBar);

    const midBar = new THREE.Mesh(railBarGeo, darkMetalMat);
    midBar.scale.x = length;
    midBar.position.set(0, 0.52, 0);
    group.add(midBar);

    scene.add(group);
    const hx = alongZ ? 0.18 : length / 2;
    const hz = alongZ ? length / 2 : 0.18;
    obstacles.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 1.05 });
  }

  // Place railings framing checkpoint walkways & container edges
  addGuardrail(-6.5, -10, 4.2, false, true);
  addGuardrail(6.5, -10, 4.2, false, true);
  addGuardrail(-6.5, 10, 4.2, false, true);
  addGuardrail(6.5, 10, 4.2, false, true);
  addGuardrail(-10, -6.5, 4.0, true, false);
  addGuardrail(-10, 6.5, 4.0, true, false);
  addGuardrail(10, -6.5, 4.0, true, false);
  addGuardrail(10, 6.5, 4.0, true, false);
  addGuardrail(-20, -14, 5.2, false, true);
  addGuardrail(20, 14, 5.2, false, true);

  // 2. Field Tables & Cluttered Desks (with radios, crates, papers on top)
  const tableTopGeo = new THREE.BoxGeometry(1.9, 0.09, 0.95);
  const tableLegGeo = new THREE.BoxGeometry(0.08, 0.78, 0.08);
  const monitorGeo = new THREE.BoxGeometry(0.42, 0.34, 0.28);
  const paperGeo = new THREE.BoxGeometry(0.28, 0.02, 0.36);
  const paperMat = new THREE.MeshStandardMaterial({ color: 0xb8b3a2, roughness: 0.95 });

  function addTable(x, z, rotY = 0, withRadio = true) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    const top = new THREE.Mesh(tableTopGeo, woodDeskMat);
    top.position.y = 0.8;
    group.add(top);
    shootableMeshes.push(top);

    const legCoords = [[-0.84, -0.38], [0.84, -0.38], [-0.84, 0.38], [0.84, 0.38]];
    for (const [lx, lz] of legCoords) {
      const leg = new THREE.Mesh(tableLegGeo, darkMetalMat);
      leg.position.set(lx, 0.39, lz);
      group.add(leg);
    }

    if (withRadio) {
      const radio = new THREE.Mesh(monitorGeo, darkMetalMat);
      radio.position.set(-0.42, 1.01, -0.1);
      radio.rotation.y = 0.22;
      group.add(radio);

      const led = new THREE.Mesh(
        new THREE.BoxGeometry(0.06, 0.04, 0.02),
        new THREE.MeshBasicMaterial({ color: 0x3ddc84 })
      );
      led.position.set(-0.34, 1.0, 0.05);
      group.add(led);
    }

    const paper1 = new THREE.Mesh(paperGeo, paperMat);
    paper1.position.set(0.32, 0.855, 0.08);
    paper1.rotation.y = 0.35;
    group.add(paper1);

    scene.add(group);
    const rad = 0.82;
    obstacles.push({ minX: x - rad, maxX: x + rad, minZ: z - rad, maxZ: z + rad, maxY: 0.9 });
  }

  addTable(-6.8, -1.8, 0.15, true);
  addTable(6.8, 2.0, -0.22, true);
  addTable(-1.8, -15.5, 1.48, true);
  addTable(2.2, 15.8, -1.5, false);
  addTable(-16.5, -6.5, 0.4, false);
  addTable(16.8, 6.2, -0.5, true);

  // 3. Chairs (upright & knocked over on the ground!)
  const seatGeo = new THREE.BoxGeometry(0.46, 0.06, 0.46);
  const backGeo = new THREE.BoxGeometry(0.46, 0.5, 0.06);
  const cLegGeo = new THREE.BoxGeometry(0.045, 0.46, 0.045);

  function addChair(x, z, rotY = 0, tipped = false) {
    const group = new THREE.Group();
    group.position.set(x, tipped ? 0.24 : 0, z);
    group.rotation.y = rotY;
    if (tipped) {
      group.rotation.x = Math.PI / 2 - 0.12;
      group.rotation.z = 0.25;
    }

    const seat = new THREE.Mesh(seatGeo, chairMat);
    seat.position.y = 0.46;
    group.add(seat);

    const back = new THREE.Mesh(backGeo, chairMat);
    back.position.set(0, 0.72, -0.2);
    group.add(back);

    for (const [lx, lz] of [[-0.19, -0.19], [0.19, -0.19], [-0.19, 0.19], [0.19, 0.19]]) {
      const leg = new THREE.Mesh(cLegGeo, darkMetalMat);
      leg.position.set(lx, 0.23, lz);
      group.add(leg);
    }

    scene.add(group);
  }

  // Scatter upright & knocked-over chairs near tables & barricades (walkable clutter!)
  addChair(-6.6, -0.7, 3.0, false);
  addChair(-7.8, -2.1, 1.2, true);
  addChair(6.6, 0.9, 0.2, true);
  addChair(7.6, 2.5, 2.4, false);
  addChair(-0.7, -15.2, -1.2, false);
  addChair(-2.5, -16.4, 0.8, true);
  addChair(1.4, 15.6, 1.8, true);
  addChair(-15.8, -5.6, 0.5, false);
  addChair(16.0, 5.2, 2.1, true);
  addChair(-3.2, 8.3, 0.7, true);
  addChair(3.4, -8.4, -0.6, true);

  // 4. Abandoned Wrecked Utility Trucks (iconic quarantine cover!)
  function addWreckedTruck(x, z, rotY, bodyMat) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;

    // Lower chassis & hood
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.6), bodyMat);
    chassis.position.set(0, 0.72, 0);
    group.add(chassis);
    shootableMeshes.push(chassis);

    // Cab roof
    const cab = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.82, 1.95), bodyMat);
    cab.position.set(0, 1.52, -0.35);
    group.add(cab);
    shootableMeshes.push(cab);

    // Dark windshield & rear window
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 2.02), glassMat);
    wind.position.set(0, 1.5, -0.35);
    group.add(wind);

    // Pickup truck cargo bed side rails
    const bedL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.45, 1.9), darkMetalMat);
    bedL.position.set(-0.96, 1.32, 1.3);
    group.add(bedL);
    const bedR = bedL.clone();
    bedR.position.x = 0.96;
    group.add(bedR);

    // 4 wheels
    for (const [wx, wz] of [[-1.04, -1.42], [1.04, -1.42], [-1.04, 1.38], [1.04, 1.38]]) {
      const wheel = new THREE.Mesh(tireGeo, tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.36, wz);
      group.add(wheel);
    }

    // Broken dim hazard headlights
    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffd580 });
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), hlMat);
    hl.position.set(-0.68, 0.78, -2.31);
    group.add(hl);

    scene.add(group);
    const isEastWest = Math.abs(Math.sin(rotY)) > 0.7;
    const hx = isEastWest ? 2.3 : 1.15;
    const hz = isEastWest ? 1.15 : 2.3;
    obstacles.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 1.95 });
  }

  addWreckedTruck(-18.5, 4.5, 0.18, carBodyMat);
  addWreckedTruck(18.5, -4.8, Math.PI - 0.15, carBody2Mat);
  addWreckedTruck(5.5, -20.5, Math.PI / 2 + 0.1, carBodyMat);

  // 5. Oil Drum Clusters, Sandbags, Concrete Pipes & Traffic Cones
  const decorativeDrumSlots = [];
  function addDrumCluster(x, z, withTipped = true) {
    const s1 = new THREE.Group();
    s1.position.set(x, 0, z);
    const d1 = new THREE.Mesh(drumGeo, drumBlueMat);
    d1.position.y = 0.48;
    s1.add(d1);
    scene.add(s1);
    shootableMeshes.push(d1);
    decorativeDrumSlots.push({ group: s1, placeholder: d1, tipped: false });

    const s2 = new THREE.Group();
    s2.position.set(x + 0.76, 0, z + 0.3);
    s2.rotation.y = 1.4;
    const d2 = new THREE.Mesh(drumGeo, drumRustMat);
    d2.position.y = 0.48;
    s2.add(d2);
    scene.add(s2);
    shootableMeshes.push(d2);
    decorativeDrumSlots.push({ group: s2, placeholder: d2, tipped: false });

    if (withTipped) {
      const s3 = new THREE.Group();
      s3.position.set(x - 0.58, 0.36, z + 0.68);
      s3.rotation.set(0, 0.6, Math.PI / 2);
      const d3 = new THREE.Mesh(drumGeo, drumRustMat);
      s3.add(d3);
      scene.add(s3);
      decorativeDrumSlots.push({ group: s3, placeholder: d3, tipped: true });
    }

    obstacles.push({ minX: x - 0.6, maxX: x + 1.15, minZ: z - 0.45, maxZ: z + 0.85, maxY: 1.0 });
  }

  addDrumCluster(-9.2, 13.5, true);
  addDrumCluster(9.0, -14.2, true);
  addDrumCluster(-20.5, -18.0, false);
  addDrumCluster(21.0, 17.5, true);

  // Sandbag defensive mini-walls
  function addSandbagWall(x, z, alongZ = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    if (alongZ) group.rotation.y = Math.PI / 2;
    for (let row = 0; row < 3; row++) {
      const count = 4 - (row === 2 ? 1 : 0);
      for (let i = 0; i < count; i++) {
        const bag = new THREE.Mesh(sandbagGeo, sandbagMat);
        bag.position.set((i - (count - 1) / 2) * 0.72, 0.15 + row * 0.27, (row % 2) * 0.06);
        group.add(bag);
        shootableMeshes.push(bag);
      }
    }
    scene.add(group);
    const hx = alongZ ? 0.32 : 1.5;
    const hz = alongZ ? 1.5 : 0.32;
    obstacles.push({ minX: x - hx, maxX: x + hx, minZ: z - hz, maxZ: z + hz, maxY: 0.9 });
  }

  addSandbagWall(-4.5, -16.8, false);
  addSandbagWall(4.8, 16.8, false);
  addSandbagWall(-16.5, -0.5, true);
  addSandbagWall(16.5, 0.5, true);

  // Stacked Concrete Drainage Pipes
  function addPipeStack(x, z, rotY = 0) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    for (const [px, py] of [[-0.45, 0.42], [0.45, 0.42], [0, 1.15]]) {
      const pipe = new THREE.Mesh(pipeGeo, pillarMat);
      pipe.rotation.x = Math.PI / 2;
      pipe.position.set(px, py, 0);
      group.add(pipe);
      shootableMeshes.push(pipe);
    }
    scene.add(group);
    obstacles.push({ minX: x - 1.1, maxX: x + 1.1, minZ: z - 1.45, maxZ: z + 1.45, maxY: 1.55 });
  }

  addPipeStack(-8.5, 20.5, 0.12);
  addPipeStack(11.5, -21.0, -0.15);

  // Scattered Traffic Cones & Spare Tires (non-blocking visual clutter)
  const coneCoords = [
    [-2.8, -9.0], [2.9, -9.1], [-2.8, 9.0], [3.0, 9.1],
    [-9.1, -3.0], [9.1, 3.0], [-14.2, -13.0], [14.5, 13.5],
  ];
  for (const [cx, cz] of coneCoords) {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(cx, 0.26, cz);
    scene.add(cone);
  }

  for (const [tx, tz] of [[-5.6, 5.4], [5.8, -5.2], [-12.5, 7.2], [12.8, -7.5]]) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(tx, 0.13, tz);
    scene.add(tire);
  }

  // =========================================================================
  // 6. SHOOTABLE EXPLOSIVE RED FUEL BARRELS (Chain-reaction fiery blasts!)
  // =========================================================================
  const fuelBarrelMat = new THREE.MeshStandardMaterial({
    map: createFuelBarrelTexture(),
    emissive: 0x3b0906,
    emissiveIntensity: 0.35,
    roughness: 0.48,
    metalness: 0.42,
  });
  const fuelCapMat = new THREE.MeshStandardMaterial({ color: 0x7a1612, roughness: 0.55, metalness: 0.5 });
  const scorchMat = new THREE.MeshBasicMaterial({
    map: createScorchMarkTexture(),
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const barrelFireGeo = new THREE.SphereGeometry(0.85, 10, 8);
  const barrelRingGeo = new THREE.RingGeometry(0.4, 0.95, 18);
  const barrelDebrisGeo = new THREE.BoxGeometry(0.14, 0.1, 0.16);
  const barrelDebrisMat = new THREE.MeshBasicMaterial({ color: 0xff7b24 });
  const scorchGeo = new THREE.PlaneGeometry(5.6, 5.6);

  // Single permanent fiery blast light (intensity 0 when idle -> ZERO shader recompilation!)
  const barrelBlastLight = new THREE.PointLight(0xff7722, 0, 26, 1.4);
  barrelBlastLight.position.set(0, -20, 0);
  scene.add(barrelBlastLight);

  const explosiveBarrels = [];
  const explosiveBarrelsById = new Map();
  const barrelExplosions = [];
  const barrelDebris = [];
  const scorchMarks = [];
  const pendingChainBlasts = [];

  const fuelBarrelCoords = [
    [-7.8, -11.5],
    [7.8, -11.5],
    [-7.8, 11.5],
    [7.8, 11.5],
    [-12.2, -3.5],
    [12.2, 3.5],
    [-3.2, -18.5],
    [3.5, 18.5],
    [-19.5, -10.5],
    [19.5, 10.5],
  ];

  const hazardBandGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.16, 12, 1, true);
  const hazardBandMat = new THREE.MeshBasicMaterial({
    color: 0xf5b942,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });

  fuelBarrelCoords.forEach(([bx, bz], idx) => {
    const id = idx + 1;
    const group = new THREE.Group();
    group.position.set(bx, 0, bz);
    scene.add(group);

    // Fallback cylinder until barrel-01-polyhaven.glb finishes loading
    const placeholder = new THREE.Mesh(drumGeo, [fuelBarrelMat, fuelCapMat, fuelCapMat]);
    placeholder.position.y = 0.52;
    placeholder.scale.set(1.12, 1.08, 1.12);
    group.add(placeholder);

    // Subtle glowing yellow danger ring around middle so explosive barrels stand out in dark fog
    const hazardRing = new THREE.Mesh(hazardBandGeo, hazardBandMat);
    hazardRing.position.y = 0.52;
    hazardRing.visible = false; // Enabled once realistic GLB barrel mounts
    group.add(hazardRing);

    // Small warning spark puff mesh (shown when damaged once!)
    const warnFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.38, 5),
      new THREE.MeshBasicMaterial({
        color: 0xff9d2e,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    warnFlame.position.set(0, 1.16, 0);
    warnFlame.visible = false;
    group.add(warnFlame);

    const barrel = {
      id,
      mesh: group,
      placeholder,
      hazardRing,
      hitMeshes: [placeholder],
      warnFlame,
      position: new THREE.Vector3(bx, 0.52, bz),
      hp: 40,
      maxHp: 40,
      alive: true,
    };
    placeholder.userData = { barrel };
    shootableMeshes.push(placeholder);
    explosiveBarrels.push(barrel);
    explosiveBarrelsById.set(id, barrel);
  });

  // =========================================================================
  // 7. LOAD REAL POLYHAVEN GLB PROPS: barrel-01-polyhaven.glb & television-01-polyhaven.glb
  // =========================================================================
  const propLoader = new GLTFLoader();
  propLoader.setMeshoptDecoder(MeshoptDecoder);

  // A) Load Realistic Fuel Barrel GLB -> mount on explosive barrels (red tinted) & decorative clusters!
  propLoader.load(
    "./glb/barrel-01-polyhaven.glb",
    (gltf) => {
      const naturalProto = normalizeGlbToHeight(gltf.scene, 1.04);

      // Build a shared crimson-tinted danger material clone for explosive barrels
      const dangerProto = naturalProto.clone(true);
      const dangerMatCache = new Map();
      dangerProto.traverse((child) => {
        if (child.isMesh && child.material) {
          const srcMat = child.material;
          let dMat = dangerMatCache.get(srcMat);
          if (!dMat) {
            dMat = srcMat.clone();
            if (dMat.color) dMat.color.setHex(0xe84838);
            if (dMat.emissive) {
              dMat.emissive.setHex(0x4a0a06);
              dMat.emissiveIntensity = 0.4;
            }
            dangerMatCache.set(srcMat, dMat);
          }
          child.material = dMat;
        }
      });

      // Upgrade all 10 shootable explosive fuel barrels
      for (const barrel of explosiveBarrels) {
        barrel.mesh.remove(barrel.placeholder);
        const oldIdx = shootableMeshes.indexOf(barrel.placeholder);
        if (oldIdx >= 0) shootableMeshes.splice(oldIdx, 1);

        const clone = dangerProto.clone(true);
        barrel.hitMeshes = [];
        clone.traverse((child) => {
          if (child.isMesh) {
            child.userData = { barrel };
            child.visible = barrel.alive;
            barrel.hitMeshes.push(child);
            shootableMeshes.push(child);
          }
        });
        barrel.mesh.add(clone);
        barrel.hazardRing.visible = barrel.alive;
      }

      // Upgrade decorative oil drum clusters with natural PolyHaven barrel!
      for (const slot of decorativeDrumSlots) {
        slot.group.remove(slot.placeholder);
        const oldIdx = shootableMeshes.indexOf(slot.placeholder);
        if (oldIdx >= 0) shootableMeshes.splice(oldIdx, 1);

        const clone = naturalProto.clone(true);
        if (slot.tipped) clone.position.y = -0.52;
        clone.traverse((child) => {
          if (child.isMesh) shootableMeshes.push(child);
        });
        slot.group.add(clone);
      }
      console.log("[DEAD SECTOR] Loaded barrel-01-polyhaven.glb");
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load barrel-01-polyhaven.glb:", err)
  );

  // B) Load Realistic Retro CRT Television GLB -> place on tables, crates & ground with eerie flicker glow!
  const tvFlickers = [];
  const tvGlowMat = new THREE.MeshBasicMaterial({
    color: 0x7ceeff,
    transparent: true,
    opacity: 0.22,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const tvGlowGeo = new THREE.PlaneGeometry(0.95, 0.95);

  const tvPlacements = [
    { x: -6.4, y: 0.845, z: -1.65, rotY: 1.15 },
    { x: 6.4, y: 0.845, z: 1.85, rotY: -1.95 },
    { x: -1.7, y: 0.845, z: -15.2, rotY: 0.2 },
    { x: 2.1, y: 0.845, z: 15.5, rotY: 3.05 },
    { x: -16.2, y: 0.845, z: -6.3, rotY: 0.9 },
    { x: 16.5, y: 0.845, z: 6.0, rotY: -2.2 },
    { x: -6.5, y: 1.4, z: -6.5, rotY: 0.78 }, // perched on central supply crate!
    { x: 5.1, y: 0.0, z: 8.6, rotY: -2.4, tiltZ: 0.22 }, // abandoned on the ground near barricade!
  ];

  propLoader.load(
    "./glb/television-01-polyhaven.glb",
    (gltf) => {
      const tvProto = normalizeGlbToHeight(gltf.scene, 0.56);

      for (const cfg of tvPlacements) {
        const holder = new THREE.Group();
        holder.position.set(cfg.x, cfg.y, cfg.z);
        holder.rotation.y = cfg.rotY;
        if (cfg.tiltZ) holder.rotation.z = cfg.tiltZ;

        const clone = tvProto.clone(true);
        clone.traverse((child) => {
          if (child.isMesh) shootableMeshes.push(child);
        });
        holder.add(clone);

        // Subtle ghostly cyan CRT static floor/table glow (zero PointLight cost!)
        const glow = new THREE.Mesh(tvGlowGeo, tvGlowMat.clone());
        glow.rotation.x = -Math.PI / 2;
        glow.position.set(0, 0.02, 0.28);
        holder.add(glow);
        tvFlickers.push({ glow, phase: Math.random() * Math.PI * 2 });

        scene.add(holder);
      }
      console.log("[DEAD SECTOR] Loaded television-01-polyhaven.glb");
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load television-01-polyhaven.glb:", err)
  );

  // C) Load Retro Boombox Radios (boombox-polyhaven.glb) around tables, fire barrels & trucks!
  const boomboxPlacements = [
    { x: -7.1, y: 0.845, z: -2.0, rotY: 0.45 },
    { x: 7.1, y: 0.845, z: 2.2, rotY: -2.5 },
    { x: 6.8, y: 1.4, z: 6.2, rotY: -0.9 }, // on supply crate
    { x: -4.8, y: 0.0, z: 3.1, rotY: 0.7 }, // beside central fire barrel
    { x: 1.8, y: 0.845, z: 15.9, rotY: 2.8 },
    { x: -16.8, y: 0.845, z: -6.6, rotY: 1.1 },
  ];

  propLoader.load(
    "./glb/boombox-polyhaven.glb",
    (gltf) => {
      const bbProto = normalizeGlbToHeight(gltf.scene, 0.4);
      for (const cfg of boomboxPlacements) {
        const holder = new THREE.Group();
        holder.position.set(cfg.x, cfg.y, cfg.z);
        holder.rotation.y = cfg.rotY;
        const clone = bbProto.clone(true);
        clone.traverse((child) => {
          if (child.isMesh) shootableMeshes.push(child);
        });
        holder.add(clone);
        scene.add(holder);
      }
      console.log("[DEAD SECTOR] Loaded boombox-polyhaven.glb");
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load boombox-polyhaven.glb:", err)
  );

  // D) Dynamic Breakable Wooden Supply Crates (wooden-crate-01-polyhaven.glb)
  // Randomly appear on the ground -> smash with gun or katana for Medkits & Ammo!
  let supplyCrateProto = null;
  const supplyCrates = [];
  const supplyCratesById = new Map();
  const woodSplinters = [];
  const crateRespawnQueue = [];
  let nextCrateId = 1;

  const crateFallbackGeo = new THREE.BoxGeometry(0.95, 0.56, 0.62);
  const crateGlowRingGeo = new THREE.RingGeometry(0.55, 0.78, 12);
  const crateGlowRingMat = new THREE.MeshBasicMaterial({
    color: 0xffcf6b,
    transparent: true,
    opacity: 0.25,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const splinterGeo = new THREE.BoxGeometry(0.28, 0.045, 0.09);
  const splinterMat = new THREE.MeshStandardMaterial({ color: 0x6b4d2e, roughness: 0.88 });

  function mountCrateGlb(crate, proto) {
    if (crate.placeholder) {
      crate.mesh.remove(crate.placeholder);
      const oldIdx = shootableMeshes.indexOf(crate.placeholder);
      if (oldIdx >= 0) shootableMeshes.splice(oldIdx, 1);
      crate.placeholder = null;
    }
    const clone = proto.clone(true);
    crate.hitMeshes = [];
    clone.traverse((child) => {
      if (child.isMesh) {
        child.userData = { supplyCrate: crate };
        child.visible = crate.alive;
        crate.hitMeshes.push(child);
        shootableMeshes.push(child);
      }
    });
    crate.mesh.add(clone);
  }

  propLoader.load(
    "./glb/wooden-crate-01-polyhaven.glb",
    (gltf) => {
      supplyCrateProto = normalizeGlbToHeight(gltf.scene, 0.62);
      for (const c of supplyCrates) {
        if (c.alive) mountCrateGlb(c, supplyCrateProto);
      }
      console.log("[DEAD SECTOR] Loaded wooden-crate-01-polyhaven.glb");
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load wooden-crate-01-polyhaven.glb:", err)
  );

  function pickFreeCrateSpot() {
    for (let attempt = 0; attempt < 25; attempt++) {
      const x = (Math.random() - 0.5) * 44;
      const z = (Math.random() - 0.5) * 44;
      if (Math.hypot(x, z) < 5.5) continue; // Keep center spawn square clear
      const p = new THREE.Vector3(x, 0, z);
      const origX = p.x;
      const origZ = p.z;
      resolveCircleObstacles(p, 1.15, obstacles);
      if (Math.hypot(p.x - origX, p.z - origZ) > 0.1) continue;
      // Avoid crowding existing crates
      const tooClose = supplyCrates.some((c) => c.alive && c.position.distanceTo(p) < 4.5);
      if (!tooClose) return p;
    }
    return new THREE.Vector3((Math.random() - 0.5) * 28, 0, (Math.random() - 0.5) * 28);
  }

  function spawnSupplyCrate(id, x, z, rotY = Math.random() * Math.PI * 2) {
    if (supplyCratesById.has(id)) return supplyCratesById.get(id);
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotY;
    scene.add(group);

    // Faint warm ground highlight ring so lootable wooden crates are easy to spot in dark corners!
    const ring = new THREE.Mesh(crateGlowRingGeo, crateGlowRingMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.018;
    group.add(ring);

    const crate = {
      id,
      mesh: group,
      placeholder: null,
      hitMeshes: [],
      position: new THREE.Vector3(x, 0.3, z),
      rotY,
      hp: 45,
      maxHp: 45,
      alive: true,
    };

    if (supplyCrateProto) {
      mountCrateGlb(crate, supplyCrateProto);
    } else {
      const ph = new THREE.Mesh(crateFallbackGeo, crateMat);
      ph.position.y = 0.28;
      ph.userData = { supplyCrate: crate };
      group.add(ph);
      crate.placeholder = ph;
      crate.hitMeshes.push(ph);
      shootableMeshes.push(ph);
    }

    supplyCrates.push(crate);
    supplyCratesById.set(id, crate);
    return crate;
  }

  function spawnRandomSupplyCrate() {
    const pos = pickFreeCrateSpot();
    const id = nextCrateId++;
    return spawnSupplyCrate(id, Number(pos.x.toFixed(2)), Number(pos.z.toFixed(2)), Number((Math.random() * Math.PI * 2).toFixed(2)));
  }

  function spawnWoodSplinters(pos, matList = null, count = 12) {
    const mats = matList && matList.length > 0 ? matList : [splinterMat];
    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(splinterGeo, mats[i % mats.length]);
      m.position.set(pos.x, 0.35 + Math.random() * 0.32, pos.z);
      m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
      scene.add(m);
      woodSplinters.push({
        mesh: m,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 7.8,
          2.6 + Math.random() * 4.8,
          (Math.random() - 0.5) * 7.8
        ),
        spin: new THREE.Vector3(
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16,
          (Math.random() - 0.5) * 16
        ),
        life: 1.6 + Math.random() * 0.8,
      });
    }
    while (woodSplinters.length > 72) {
      const old = woodSplinters.shift();
      scene.remove(old.mesh);
    }
  }

  function breakSupplyCrate(crate, onBreakCallback, queueRespawn = true) {
    if (!crate || !crate.alive) return false;
    crate.alive = false;
    crate.hp = 0;
    for (const hm of crate.hitMeshes) {
      hm.visible = false;
      const idx = shootableMeshes.indexOf(hm);
      if (idx >= 0) shootableMeshes.splice(idx, 1);
    }
    scene.remove(crate.mesh);
    supplyCratesById.delete(crate.id);
    const cIdx = supplyCrates.indexOf(crate);
    if (cIdx >= 0) supplyCrates.splice(cIdx, 1);

    spawnWoodSplinters(crate.position);
    if (queueRespawn) {
      crateRespawnQueue.push(11 + Math.random() * 6);
    }
    if (onBreakCallback) onBreakCallback(crate);
    return true;
  }

  function damageSupplyCrate(crate, dmg, onBreakCallback) {
    if (!crate || !crate.alive) return false;
    crate.hp -= dmg;
    if (crate.hp <= 0) {
      return breakSupplyCrate(crate, onBreakCallback, true);
    }
    // Quick rattle jolt when shot/slashed
    crate.mesh.rotation.z = (Math.random() - 0.5) * 0.14;
    setTimeout(() => {
      if (crate.alive) crate.mesh.rotation.z = 0;
    }, 80);
    return false;
  }

  function breakSupplyCrateById(id, onBreakCallback) {
    const c = supplyCratesById.get(id);
    if (c) return breakSupplyCrate(c, onBreakCallback, false);
    return false;
  }

  function clearSupplyCrates() {
    crateRespawnQueue.length = 0;
    for (const c of supplyCrates) {
      for (const hm of c.hitMeshes) {
        const idx = shootableMeshes.indexOf(hm);
        if (idx >= 0) shootableMeshes.splice(idx, 1);
      }
      scene.remove(c.mesh);
    }
    supplyCrates.length = 0;
    supplyCratesById.clear();
  }

  function resetSupplyCrates(count = 7) {
    clearSupplyCrates();
    nextCrateId = 1;
    const spawned = [];
    for (let i = 0; i < count; i++) {
      spawned.push(spawnRandomSupplyCrate());
    }
    return spawned;
  }

  function exportSupplyCrates() {
    return supplyCrates
      .filter((c) => c.alive)
      .map((c) => ({
        id: c.id,
        x: Number(c.position.x.toFixed(2)),
        z: Number(c.position.z.toFixed(2)),
        ry: Number(c.rotY.toFixed(2)),
      }));
  }

  function syncSupplyCrates(list) {
    clearSupplyCrates();
    for (const item of list || []) {
      spawnSupplyCrate(item.id, item.x, item.z, item.ry || 0);
    }
  }

  // E) Destructible PolyHaven Props: Cardboard Boxes, Modern Armchairs & Oak Wine Barrels!
  // All shootable, slashable, and blastable by fuel barrel explosions!
  const PROP_TYPES = {
    cardboard: {
      path: "./glb/cardboard-box-01-polyhaven.glb",
      height: 0.58,
      hp: 24,
      radius: 0.36,
      label: "紙箱",
      sparkColor: 0xb89265,
      debrisMats: [
        new THREE.MeshStandardMaterial({ color: 0xa68358, roughness: 0.92 }),
        new THREE.MeshStandardMaterial({ color: 0x7d603d, roughness: 0.95 }),
      ],
      debrisCount: 10,
      lootChance: 0.22,
      fallbackGeo: new THREE.BoxGeometry(0.56, 0.56, 0.56),
    },
    chair: {
      path: "./glb/modern-arm-chair-01-polyhaven.glb",
      height: 0.94,
      hp: 45,
      radius: 0.46,
      label: "扶手椅",
      sparkColor: 0x8a7e75,
      debrisMats: [
        new THREE.MeshStandardMaterial({ color: 0x4b4852, roughness: 0.9 }),
        new THREE.MeshStandardMaterial({ color: 0x6b4d2e, roughness: 0.86 }),
      ],
      debrisCount: 12,
      lootChance: 0.18,
      fallbackGeo: new THREE.BoxGeometry(0.76, 0.88, 0.74),
    },
    wineBarrel: {
      path: "./glb/wine-barrel-01-polyhaven.glb",
      height: 0.96,
      hp: 55,
      radius: 0.44,
      label: "橡木桶",
      sparkColor: 0x7a4e2d,
      debrisMats: [
        new THREE.MeshStandardMaterial({ color: 0x5c3c22, roughness: 0.88 }),
        new THREE.MeshStandardMaterial({ color: 0x262930, roughness: 0.55, metalness: 0.65 }),
        new THREE.MeshStandardMaterial({ color: 0x6e1020, roughness: 0.4 }),
      ],
      debrisCount: 14,
      lootChance: 0.28,
      fallbackGeo: new THREE.CylinderGeometry(0.36, 0.34, 0.94, 8),
    },
  };

  const destructibleProps = [];
  const destructiblePropsById = new Map();

  const destructiblePlacements = [
    // Cardboard boxes (9)
    { kind: "cardboard", x: -5.4, z: -2.9, rotY: 0.35 },
    { kind: "cardboard", x: 5.5, z: 3.0, rotY: -0.6 },
    { kind: "cardboard", x: -2.4, z: -14.2, rotY: 0.85 },
    { kind: "cardboard", x: 3.1, z: 14.3, rotY: 2.1 },
    { kind: "cardboard", x: -11.4, z: -5.4, rotY: 0.2 },
    { kind: "cardboard", x: 11.2, z: 5.6, rotY: -1.1 },
    { kind: "cardboard", x: -15.0, z: -8.2, rotY: 1.4 },
    { kind: "cardboard", x: 15.2, z: 8.1, rotY: -0.4 },
    { kind: "cardboard", x: -7.2, z: 8.6, rotY: 0.7 },

    // Modern armchairs (7)
    { kind: "chair", x: -8.2, z: -3.2, rotY: 0.75 },
    { kind: "chair", x: 8.3, z: 3.3, rotY: -2.35 },
    { kind: "chair", x: -3.4, z: -15.8, rotY: 0.25 },
    { kind: "chair", x: 3.6, z: 16.0, rotY: 2.95 },
    { kind: "chair", x: -14.8, z: -5.2, rotY: 1.15 },
    { kind: "chair", x: 14.8, z: 5.0, rotY: -1.95 },
    { kind: "chair", x: 5.4, z: -8.8, rotY: -0.65 },

    // Oak wine barrels (8)
    { kind: "wineBarrel", x: -8.8, z: 4.4, rotY: 0.4 },
    { kind: "wineBarrel", x: 8.8, z: -4.4, rotY: 1.2 },
    { kind: "wineBarrel", x: -9.8, z: -9.6, rotY: 0.9 },
    { kind: "wineBarrel", x: 9.8, z: 9.6, rotY: 2.4 },
    { kind: "wineBarrel", x: -13.2, z: 10.6, rotY: 0.1 },
    { kind: "wineBarrel", x: 13.2, z: -10.6, rotY: 1.8 },
    { kind: "wineBarrel", x: -5.8, z: -19.2, rotY: 0.5 },
    { kind: "wineBarrel", x: 5.8, z: 19.2, rotY: 2.7 },
  ];

  destructiblePlacements.forEach((pCfg, idx) => {
    const id = idx + 1;
    const tCfg = PROP_TYPES[pCfg.kind];
    const group = new THREE.Group();
    group.position.set(pCfg.x, 0, pCfg.z);
    group.rotation.y = pCfg.rotY || 0;
    scene.add(group);

    const ph = new THREE.Mesh(tCfg.fallbackGeo, tCfg.debrisMats[0]);
    ph.position.y = tCfg.height * 0.5;
    group.add(ph);

    const obs = {
      minX: pCfg.x - tCfg.radius,
      maxX: pCfg.x + tCfg.radius,
      minZ: pCfg.z - tCfg.radius,
      maxZ: pCfg.z + tCfg.radius,
      maxY: tCfg.height,
    };
    obstacles.push(obs);

    const prop = {
      id,
      kind: pCfg.kind,
      label: tCfg.label,
      sparkColor: tCfg.sparkColor,
      lootChance: tCfg.lootChance,
      mesh: group,
      placeholder: ph,
      hitMeshes: [ph],
      obstacle: obs,
      position: new THREE.Vector3(pCfg.x, tCfg.height * 0.5, pCfg.z),
      hp: tCfg.hp,
      maxHp: tCfg.hp,
      alive: true,
    };

    ph.userData = { destructibleProp: prop };
    shootableMeshes.push(ph);
    destructibleProps.push(prop);
    destructiblePropsById.set(id, prop);
  });

  // Load all 3 PolyHaven destructible GLB models & swap onto placed props
  for (const [kindKey, tCfg] of Object.entries(PROP_TYPES)) {
    propLoader.load(
      tCfg.path,
      (gltf) => {
        const proto = normalizeGlbToHeight(gltf.scene, tCfg.height);
        for (const prop of destructibleProps) {
          if (prop.kind !== kindKey) continue;
          if (prop.placeholder) {
            prop.mesh.remove(prop.placeholder);
            const oldIdx = shootableMeshes.indexOf(prop.placeholder);
            if (oldIdx >= 0) shootableMeshes.splice(oldIdx, 1);
            prop.placeholder = null;
          }
          const clone = proto.clone(true);
          prop.hitMeshes = [];
          clone.traverse((child) => {
            if (child.isMesh) {
              child.userData = { destructibleProp: prop };
              child.visible = prop.alive;
              prop.hitMeshes.push(child);
              shootableMeshes.push(child);
            }
          });
          prop.mesh.add(clone);
        }
        console.log(`[DEAD SECTOR] Loaded ${tCfg.path}`);
      },
      undefined,
      (err) => console.warn(`[DEAD SECTOR] Failed to load ${tCfg.path}:`, err)
    );
  }

  function setDestructibleVisibility(prop, visible) {
    prop.mesh.visible = visible;
    for (let i = 0; i < prop.hitMeshes.length; i++) {
      prop.hitMeshes[i].visible = visible;
    }
  }

  function breakDestructibleProp(prop, onBreakCallback) {
    if (!prop || !prop.alive) return false;
    prop.alive = false;
    prop.hp = 0;
    setDestructibleVisibility(prop, false);

    const oi = obstacles.indexOf(prop.obstacle);
    if (oi >= 0) obstacles.splice(oi, 1);

    const tCfg = PROP_TYPES[prop.kind];
    spawnWoodSplinters(prop.position, tCfg ? tCfg.debrisMats : null, tCfg ? tCfg.debrisCount : 12);

    if (onBreakCallback) onBreakCallback(prop);
    return true;
  }

  function damageDestructibleProp(prop, dmg, onBreakCallback) {
    if (!prop || !prop.alive) return false;
    prop.hp -= dmg;
    if (prop.hp <= 0) {
      return breakDestructibleProp(prop, onBreakCallback);
    }
    // Tactile rattle jolt on hit
    prop.mesh.rotation.z = (Math.random() - 0.5) * 0.16;
    setTimeout(() => {
      if (prop.alive) prop.mesh.rotation.z = 0;
    }, 80);
    return false;
  }

  function breakDestructiblePropById(id, onBreakCallback) {
    const prop = destructiblePropsById.get(id);
    if (prop) return breakDestructibleProp(prop, onBreakCallback);
    return false;
  }

  function respawnDestructibleProps() {
    for (const prop of destructibleProps) {
      prop.alive = true;
      prop.hp = prop.maxHp;
      prop.mesh.rotation.z = 0;
      setDestructibleVisibility(prop, true);
      if (obstacles.indexOf(prop.obstacle) < 0) {
        obstacles.push(prop.obstacle);
      }
    }
  }

  function spawnBarrelExplosionVfx(pos) {
    // Multi-layer fireball (blazing orange outer + white-hot core + expanding ground shockwave ring)
    const fireMat = new THREE.MeshBasicMaterial({
      color: 0xff6214,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const fireball = new THREE.Mesh(barrelFireGeo, fireMat);
    fireball.position.set(pos.x, 1.0, pos.z);
    scene.add(fireball);

    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xfff5c0,
      transparent: true,
      opacity: 0.96,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(barrelFireGeo, coreMat);
    core.scale.setScalar(0.55);
    core.position.set(pos.x, 1.0, pos.z);
    scene.add(core);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(barrelRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.08, pos.z);
    scene.add(ring);

    barrelExplosions.push({ fireball, core, ring, life: 0.56, maxLife: 0.56 });

    // Flash permanent fiery light
    barrelBlastLight.position.set(pos.x, 2.2, pos.z);
    barrelBlastLight.intensity = 95;

    // Flying fiery shrapnel debris
    for (let i = 0; i < 14; i++) {
      const dm = new THREE.Mesh(barrelDebrisGeo, barrelDebrisMat);
      dm.position.set(pos.x, 0.8, pos.z);
      scene.add(dm);
      barrelDebris.push({
        mesh: dm,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 14,
          4.5 + Math.random() * 8.5,
          (Math.random() - 0.5) * 14
        ),
        spin: new THREE.Vector3(Math.random() * 14, Math.random() * 14, Math.random() * 14),
        life: 0.9 + Math.random() * 0.5,
      });
    }

    // Persistent scorch crater decal on asphalt
    const scorch = new THREE.Mesh(scorchGeo, scorchMat);
    scorch.rotation.x = -Math.PI / 2;
    scorch.rotation.z = Math.random() * Math.PI * 2;
    scorch.position.set(pos.x, 0.018, pos.z);
    scene.add(scorch);
    scorchMarks.push(scorch);
    if (scorchMarks.length > 16) {
      const old = scorchMarks.shift();
      scene.remove(old);
    }
  }

  function setBarrelVisibility(barrel, visible) {
    barrel.mesh.visible = visible;
    if (barrel.hazardRing && barrel.hitMeshes[0] !== barrel.placeholder) {
      barrel.hazardRing.visible = visible;
    }
    for (let i = 0; i < barrel.hitMeshes.length; i++) {
      barrel.hitMeshes[i].visible = visible;
    }
  }

  function detonateBarrel(barrel, onExplodeCallback) {
    if (!barrel || !barrel.alive) return false;
    barrel.alive = false;
    barrel.hp = 0;
    setBarrelVisibility(barrel, false);
    barrel.warnFlame.visible = false;

    spawnBarrelExplosionVfx(barrel.position);

    if (onExplodeCallback) {
      onExplodeCallback(barrel);
    }

    // Queue chain reactions for any nearby living fuel barrels!
    for (const other of explosiveBarrels) {
      if (other !== barrel && other.alive) {
        const d = other.position.distanceTo(barrel.position);
        if (d < 7.2) {
          pendingChainBlasts.push({ barrel: other, timer: 0.14 + d * 0.015, cb: onExplodeCallback });
        }
      }
    }
    return true;
  }

  function damageBarrel(barrel, dmg, onExplodeCallback) {
    if (!barrel || !barrel.alive) return false;
    barrel.hp -= dmg;
    if (barrel.hp <= 0) {
      return detonateBarrel(barrel, onExplodeCallback);
    }
    // Show burning leak warning flame on damaged barrel!
    barrel.warnFlame.visible = true;
    return false;
  }

  function detonateBarrelById(id, onExplodeCallback) {
    const b = explosiveBarrelsById.get(id);
    if (b) return detonateBarrel(b, onExplodeCallback);
    return false;
  }

  function respawnBarrels() {
    pendingChainBlasts.length = 0;
    for (const b of explosiveBarrels) {
      b.alive = true;
      b.hp = b.maxHp;
      setBarrelVisibility(b, true);
      b.warnFlame.visible = false;
    }
  }

  // Corner beacons (visual bulbs + cheap ground glow pool; no extra PointLight needed!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.6, metalness: 0.7 });
  const warmPoolTex = createGlowPoolTexture("rgba(255, 175, 70, 0.42)", "rgba(255, 110, 30, 0.16)");
  const redPoolTex = createGlowPoolTexture("rgba(255, 55, 70, 0.38)", "rgba(200, 20, 35, 0.14)");
  const poolGeo = new THREE.PlaneGeometry(1, 1);

  const lampConfigs = [
    { x: -16, z: -16, color: 0xff8c42, beacon: false },
    { x: 16, z: 16, color: 0xff8c42, beacon: false },
    { x: 16, z: -16, color: 0xff2b3a, beacon: true },
    { x: -16, z: 16, color: 0xff2b3a, beacon: true },
  ];

  for (const cfg of lampConfigs) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 6), poleMat);
    pole.position.set(cfg.x, 2.7, cfg.z);
    scene.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 8),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    bulb.position.set(cfg.x, 5.45, cfg.z);
    scene.add(bulb);

    const pool = new THREE.Mesh(
      poolGeo,
      new THREE.MeshBasicMaterial({
        map: cfg.beacon ? redPoolTex : warmPoolTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.set(cfg.x, 0.02, cfg.z);
    pool.scale.set(11, 11, 1);
    scene.add(pool);

    flickeringLights.push({
      bulb,
      pool,
      beacon: cfg.beacon,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Torches & Fire Braziers: Shared geometries/materials + only 5 real PointLights total!
  // All 12 torches get animated 3D flames + additive warm ground light pools + combined Points embers!
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x202329, roughness: 0.55, metalness: 0.72 });
  const woodPostMat = new THREE.MeshStandardMaterial({ color: 0x3f2b1c, roughness: 0.88 });
  const coalMat = new THREE.MeshBasicMaterial({ color: 0xff6224 });
  const flameOuterMat = new THREE.MeshBasicMaterial({
    color: 0xff5e1a,
    transparent: true,
    opacity: 0.88,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameMidMat = new THREE.MeshBasicMaterial({
    color: 0xffa726,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff3b0,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const warmGroundMat = new THREE.MeshBasicMaterial({
    map: warmPoolTex,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Shared geometries for torches
  const barrelGeo = new THREE.CylinderGeometry(0.46, 0.42, 1.15, 8);
  const barrelCoalGeo = new THREE.CylinderGeometry(0.4, 0.36, 0.16, 8);
  const standBaseGeo = new THREE.CylinderGeometry(0.24, 0.34, 0.22, 6);
  const standPostGeo = new THREE.CylinderGeometry(0.08, 0.11, 2.35, 6);
  const standCupGeo = new THREE.CylinderGeometry(0.26, 0.14, 0.32, 6);
  const standCoalGeo = new THREE.SphereGeometry(0.18, 6, 5);
  const flameOuterGeo = new THREE.ConeGeometry(0.26, 0.78, 6);
  const flameMidGeo = new THREE.ConeGeometry(0.18, 0.56, 6);
  const flameCoreGeo = new THREE.ConeGeometry(0.1, 0.34, 5);

  const emberOrigins = [];

  function addTorch(x, z, isBrazier = false) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    let coalsMesh = null;
    let flameY = 2.65;
    if (isBrazier) {
      const barrel = new THREE.Mesh(barrelGeo, ironMat);
      barrel.position.y = 0.575;
      group.add(barrel);
      shootableMeshes.push(barrel);

      coalsMesh = new THREE.Mesh(barrelCoalGeo, coalMat);
      coalsMesh.position.y = 1.14;
      group.add(coalsMesh);

      flameY = 1.32;
      obstacles.push({ minX: x - 0.5, maxX: x + 0.5, minZ: z - 0.5, maxZ: z + 0.5, maxY: 1.2 });
    } else {
      const base = new THREE.Mesh(standBaseGeo, ironMat);
      base.position.y = 0.11;
      group.add(base);

      const post = new THREE.Mesh(standPostGeo, woodPostMat);
      post.position.y = 1.25;
      group.add(post);

      const cup = new THREE.Mesh(standCupGeo, ironMat);
      cup.position.y = 2.45;
      group.add(cup);

      coalsMesh = new THREE.Mesh(standCoalGeo, coalMat);
      coalsMesh.position.y = 2.58;
      group.add(coalsMesh);

      obstacles.push({ minX: x - 0.3, maxX: x + 0.3, minZ: z - 0.3, maxZ: z + 0.3, maxY: 2.6 });
    }

    const flameScale = isBrazier ? 1.45 : 1.05;
    const flameGroup = new THREE.Group();
    flameGroup.position.y = flameY;
    flameGroup.scale.setScalar(flameScale);

    const outer = new THREE.Mesh(flameOuterGeo, flameOuterMat);
    outer.position.y = 0.28;
    flameGroup.add(outer);

    const mid = new THREE.Mesh(flameMidGeo, flameMidMat);
    mid.position.y = 0.22;
    flameGroup.add(mid);

    const core = new THREE.Mesh(flameCoreGeo, flameCoreMat);
    core.position.y = 0.15;
    flameGroup.add(core);
    group.add(flameGroup);

    // Zero-cost glowing warm floor pool around every torch
    const floorGlow = new THREE.Mesh(poolGeo, warmGroundMat);
    floorGlow.rotation.x = -Math.PI / 2;
    floorGlow.position.y = 0.022;
    const glowSize = isBrazier ? 9.5 : 8.0;
    floorGlow.scale.set(glowSize, glowSize, 1);
    group.add(floorGlow);

    scene.add(group);
    emberOrigins.push({ x, y: flameY + 0.2, z });

    torches.push({
      flameGroup,
      floorGlow,
      coals: coalsMesh,
      baseScale: flameScale,
      outer,
      mid,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // 4 blazing fire barrels forming a bright central square
  addTorch(-4.2, -4.2, true);
  addTorch(4.2, -4.2, true);
  addTorch(-4.2, 4.2, true);
  addTorch(4.2, 4.2, true);

  // 8 standing torches lighting key lanes
  const torchPositions = [
    [0, -13.5], [0, 13.5], [-13.5, 0], [13.5, 0],
    [-10.5, -15.5], [10.5, 15.5], [17.5, -10.5], [-17.8, 10.5],
  ];
  for (const [tx, tz] of torchPositions) {
    addTorch(tx, tz, false);
  }

  // Only 5 real PointLights illuminate the whole torchlit arena (fast GPU shader!)
  const strategicLights = [
    { x: 0, y: 3.4, z: 0, color: 0xffa447, intensity: 72, distance: 26 },
    { x: 0, y: 3.5, z: -14.5, color: 0xff9438, intensity: 46, distance: 24 },
    { x: 0, y: 3.5, z: 14.5, color: 0xff9438, intensity: 46, distance: 24 },
    { x: -14.5, y: 3.5, z: 0, color: 0xff9438, intensity: 46, distance: 24 },
    { x: 14.5, y: 3.5, z: 0, color: 0xff9438, intensity: 46, distance: 24 },
  ].map((cfg) => {
    const l = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.45);
    l.position.set(cfg.x, cfg.y, cfg.z);
    scene.add(l);
    return { light: l, baseIntensity: cfg.intensity, phase: Math.random() * Math.PI * 2 };
  });

  // Single batched THREE.Points for ALL torch embers (1 draw call instead of 60!)
  const embersPerTorch = 4;
  const totalEmbers = emberOrigins.length * embersPerTorch;
  const emberPos = new Float32Array(totalEmbers * 3);
  const emberMeta = [];
  for (let i = 0; i < emberOrigins.length; i++) {
    const o = emberOrigins[i];
    for (let k = 0; k < embersPerTorch; k++) {
      const idx = i * embersPerTorch + k;
      const startH = Math.random() * 2.2;
      emberPos[idx * 3] = o.x;
      emberPos[idx * 3 + 1] = o.y + startH;
      emberPos[idx * 3 + 2] = o.z;
      emberMeta.push({
        ox: o.x,
        oy: o.y,
        oz: o.z,
        speed: 0.75 + Math.random() * 0.85,
        phase: Math.random() * Math.PI * 2,
        maxH: 2.3 + Math.random() * 1.2,
      });
    }
  }
  const emberGeo = new THREE.BufferGeometry();
  emberGeo.setAttribute("position", new THREE.BufferAttribute(emberPos, 3));
  const emberPoints = new THREE.Points(
    emberGeo,
    new THREE.PointsMaterial({
      color: 0xffbb55,
      size: 0.11,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  scene.add(emberPoints);

  // Atmospheric dust particles (reduced to 160 for fast vertex processing)
  const particleCount = 160;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * ARENA_HALF * 1.9;
    positions[i * 3 + 1] = 0.4 + Math.random() * 8.0;
    positions[i * 3 + 2] = (Math.random() - 0.5) * ARENA_HALF * 1.9;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dustParticles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: 0x9aaec7,
      size: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
    })
  );
  scene.add(dustParticles);

  const spawnPoints = [
    new THREE.Vector3(-28, 0, -28), new THREE.Vector3(28, 0, -28),
    new THREE.Vector3(-28, 0, 28), new THREE.Vector3(28, 0, 28),
    new THREE.Vector3(0, 0, -29), new THREE.Vector3(0, 0, 29),
    new THREE.Vector3(-29, 0, 0), new THREE.Vector3(29, 0, 0),
    new THREE.Vector3(-28, 0, -14), new THREE.Vector3(28, 0, 14),
    new THREE.Vector3(-14, 0, 28), new THREE.Vector3(14, 0, -28),
    // Abandoned Super-Large Office Wing spawn points (conference rooms & cubicle aisles!)
    new THREE.Vector3(0, 0, -54), new THREE.Vector3(0, 0, -72),
    new THREE.Vector3(-18, 0, -40), new THREE.Vector3(18, 0, -40),
    new THREE.Vector3(-24, 0, -62), new THREE.Vector3(24, 0, -62),
    new THREE.Vector3(-15, 0, -78), new THREE.Vector3(15, 0, -78),
  ];

  // ============================================================================
  // F) BLOOD MOON BLACKOUT NIGHT, MILITARY AIRDROPS & EXTRACTION MODE PROPS
  // ============================================================================
  let isBloodMoon = false;

  function setBloodMoon(active) {
    isBloodMoon = !!active;
    if (isBloodMoon) {
      scene.background.setHex(0x0a0103);
      scene.fog.color.setHex(0x140205);
      scene.fog.density = 0.068;
      hemi.color.setHex(0x551218);
      hemi.groundColor.setHex(0x0c0406);
      hemi.intensity = 0.18;
      moon.color.setHex(0xa81620);
      moon.intensity = 0.24;
      moonDisk.material.color.setHex(0xff222b);
      moonDisk.scale.setScalar(1.75);
      emberPoints.visible = false;
      for (const t of torches) {
        t.flameGroup.visible = false;
        if (t.floorGlow) t.floorGlow.visible = false;
        if (t.coals) t.coals.visible = false;
      }
      for (const sl of strategicLights) sl.light.intensity = 0;
      for (const ol of officePointLights) ol.light.intensity = 0;
      for (const fl of officeFluorescents) fl.mesh.visible = false;
      for (const item of flickeringLights) {
        item.bulb.visible = false;
        item.pool.visible = false;
      }
    } else {
      scene.background.setHex(0x06080d);
      scene.fog.color.setHex(0x070a10);
      scene.fog.density = 0.04;
      hemi.color.setHex(0x52678f);
      hemi.groundColor.setHex(0x1b171c);
      hemi.intensity = 0.62;
      moon.color.setHex(0x88a4d4);
      moon.intensity = 0.5;
      moonDisk.material.color.setHex(0xb9cce8);
      moonDisk.scale.setScalar(1.0);
      emberPoints.visible = true;
      for (const t of torches) {
        t.flameGroup.visible = true;
        if (t.floorGlow) t.floorGlow.visible = true;
        if (t.coals) t.coals.visible = true;
      }
      for (const fl of officeFluorescents) fl.mesh.visible = true;
      for (const item of flickeringLights) {
        item.bulb.visible = true;
        item.pool.visible = true;
      }
    }
  }

  // Military Supply Airdrops (Parachute crate + crimson smoke flare column -> 15s super buff!)
  const airdrops = [];
  let nextAirdropId = 1;
  const airdropCrateGeo = new THREE.BoxGeometry(1.15, 0.85, 0.95);
  const airdropCrateMat = new THREE.MeshStandardMaterial({ color: 0x3b4d32, roughness: 0.65, metalness: 0.25 });
  const airdropBandMat = new THREE.MeshStandardMaterial({ color: 0xf5b942, roughness: 0.4, metalness: 0.5 });
  const airdropChuteGeo = new THREE.SphereGeometry(1.9, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const airdropChuteMat = new THREE.MeshStandardMaterial({ color: 0xd9d2c0, roughness: 0.9, side: THREE.DoubleSide });
  const airdropBeamGeo = new THREE.CylinderGeometry(0.18, 0.52, 22, 10, 1, true);
  const airdropRingGeo = new THREE.RingGeometry(1.05, 1.48, 20);

  const AIRDROP_BUFFS = [
    { kind: "infinite_ammo", label: "無限子彈超載 (15秒)", color: 0xffd166 },
    { kind: "plasma_pierce", label: "高能電漿貫穿彈 (15秒)", color: 0x45f3ff },
    { kind: "flame_burst", label: "烈焰噴射焚燒 (15秒)", color: 0xff6b2b },
  ];

  function spawnAirdrop(forcedKind = null) {
    const spot = pickFreeCrateSpot();
    const buff = forcedKind
      ? AIRDROP_BUFFS.find((b) => b.kind === forcedKind) || AIRDROP_BUFFS[0]
      : AIRDROP_BUFFS[Math.floor(Math.random() * AIRDROP_BUFFS.length)];

    const group = new THREE.Group();
    group.position.set(spot.x, 24, spot.z);

    const crate = new THREE.Mesh(airdropCrateGeo, airdropCrateMat);
    crate.position.y = 0.44;
    group.add(crate);

    const band = new THREE.Mesh(new THREE.BoxGeometry(1.19, 0.16, 0.99), airdropBandMat);
    band.position.y = 0.44;
    group.add(band);

    const chute = new THREE.Group();
    const canopy = new THREE.Mesh(airdropChuteGeo, airdropChuteMat);
    canopy.position.y = 2.6;
    chute.add(canopy);
    group.add(chute);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xff3b52,
      transparent: true,
      opacity: 0.34,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(airdropBeamGeo, beamMat);
    beam.position.set(spot.x, 11, spot.z);
    scene.add(beam);

    const ringMat = new THREE.MeshBasicMaterial({
      color: buff.color,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(airdropRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(spot.x, 0.05, spot.z);
    scene.add(ring);

    scene.add(group);
    const drop = {
      id: nextAirdropId++,
      buff,
      group,
      chute,
      beam,
      ring,
      position: new THREE.Vector3(spot.x, 24, spot.z),
      landed: false,
      life: 48,
      phase: Math.random() * Math.PI * 2,
    };
    airdrops.push(drop);
    return drop;
  }

  function removeAirdrop(drop) {
    const idx = airdrops.indexOf(drop);
    if (idx >= 0) airdrops.splice(idx, 1);
    scene.remove(drop.group);
    scene.remove(drop.beam);
    scene.remove(drop.ring);
    drop.beam.material.dispose();
    drop.ring.material.dispose();
  }

  function clearAirdrops() {
    while (airdrops.length > 0) removeAirdrop(airdrops[0]);
  }

  // Extraction Mode Props: 3 Field Generators + Signal Flare + Green Helipad LZ!
  const generators = [];
  const signalFlares = [];
  let extractionZone = null;

  const genBodyGeo = new THREE.BoxGeometry(1.55, 1.15, 0.95);
  const genBodyMat = new THREE.MeshStandardMaterial({ color: 0xc9961e, roughness: 0.6, metalness: 0.35 });
  const genDarkMat = new THREE.MeshStandardMaterial({ color: 0x22262e, roughness: 0.55, metalness: 0.7 });
  const genWheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.14, 10);
  const genBeamGeo = new THREE.CylinderGeometry(0.14, 0.36, 18, 8, 1, true);

  function clearExtraction() {
    for (const g of generators) {
      scene.remove(g.group);
      g.beam.material.dispose();
      g.lamp.material.dispose();
    }
    generators.length = 0;
    for (const fl of signalFlares) {
      scene.remove(fl.mesh);
      fl.mesh.material.dispose();
    }
    signalFlares.length = 0;
    if (extractionZone) {
      scene.remove(extractionZone.group);
      extractionZone.ring.material.dispose();
      extractionZone.beam.material.dispose();
      extractionZone = null;
    }
  }

  function setupExtraction() {
    clearExtraction();
    const spots = [
      { label: "A 區發電機", x: -21.5, z: -20.5 },
      { label: "B 區發電機", x: 21.5, z: -20.5 },
      { label: "C 區發電機", x: 0.0, z: 22.5 },
    ];
    spots.forEach((cfg, idx) => {
      const group = new THREE.Group();
      group.position.set(cfg.x, 0, cfg.z);

      const body = new THREE.Mesh(genBodyGeo, genBodyMat);
      body.position.y = 0.62;
      group.add(body);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.18, 1.06), genDarkMat);
      frame.position.y = 0.09;
      group.add(frame);

      const wheel = new THREE.Mesh(genWheelGeo, genDarkMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(0.45, 0.72, 0.52);
      group.add(wheel);

      const lampMat = new THREE.MeshBasicMaterial({ color: 0xff2b38, fog: false });
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 8), lampMat);
      lamp.position.set(0, 1.42, 0);
      group.add(lamp);

      const beamMat = new THREE.MeshBasicMaterial({
        color: 0xff2b38,
        transparent: true,
        opacity: 0.28,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const beam = new THREE.Mesh(genBeamGeo, beamMat);
      beam.position.y = 9.0;
      group.add(beam);

      scene.add(group);
      generators.push({
        id: idx + 1,
        label: cfg.label,
        position: new THREE.Vector3(cfg.x, 0, cfg.z),
        group,
        wheel,
        lamp,
        beam,
        progress: 0,
        active: false,
      });
    });

    // Helipad Extraction LZ at center [0, 0] (hidden until 60s holdout ends!)
    const lzGroup = new THREE.Group();
    lzGroup.position.set(0, 0, 0);
    lzGroup.visible = false;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x3ddc84,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(2.8, 3.8, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    lzGroup.add(ring);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x3ddc84,
      transparent: true,
      opacity: 0.24,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 26, 20, 1, true), beamMat);
    beam.position.y = 13;
    lzGroup.add(beam);

    scene.add(lzGroup);
    extractionZone = {
      group: lzGroup,
      ring,
      beam,
      position: new THREE.Vector3(0, 0, 0),
      radius: 3.85,
      active: false,
    };
  }

  function setGeneratorActive(gen) {
    if (!gen || gen.active) return;
    gen.active = true;
    gen.progress = 1;
    gen.lamp.material.color.setHex(0x3ddc84);
    gen.beam.material.color.setHex(0x3ddc84);
    gen.beam.material.opacity = 0.16;
  }

  function launchSignalFlare(origin) {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xff3b52,
      fog: false,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mat);
    mesh.position.set(origin.x, 1.5, origin.z);
    scene.add(mesh);
    signalFlares.push({ mesh, vy: 18.5, life: 6.5 });
  }

  function setExtractionZoneActive(active) {
    if (!extractionZone) return;
    extractionZone.active = !!active;
    extractionZone.group.visible = !!active;
  }

  // ============================================================================
  // G) RESCUE MODE: RED-DRESS LITTLE GIRL (girl.glb) + RANDOM PERIMETER EXIT DOOR
  // ============================================================================
  let girlGlbProto = null;
  let girlRawHeight = 1.37;
  let girlYOffset = 0;
  const girlLoadListeners = [];

  propLoader.load(
    "./glb/girl.glb?v=8",
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      girlGlbProto = gltf.scene;
      girlRawHeight = Math.max(0.1, size.y);
      girlYOffset = -box.min.y;
      console.log("[DEAD SECTOR] Loaded girl.glb (Red-Dress Little Girl)");
      for (const fn of girlLoadListeners) fn();
      girlLoadListeners.length = 0;
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load girl.glb:", err)
  );

  function createExitSignTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#081c12";
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = "#3ddc84";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = "#5cffaa";
    ctx.font = "900 54px 'Segoe UI', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("EXIT · 逃離之門", 256, 66);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  const exitSignTex = createExitSignTexture();
  let rescueGirl = null;
  let escapeDoor = null;

  function pickGirlSpawnSpot() {
    // 50% chance to hide inside the eerie Abandoned Super-Large Office Wing!
    const inOffice = Math.random() < 0.5;
    for (let attempt = 0; attempt < 45; attempt++) {
      const x = (Math.random() - 0.5) * 52;
      const z = inOffice ? (-38 - Math.random() * 41) : ((Math.random() - 0.5) * 52);
      const centerDist = Math.hypot(x, z);
      if (centerDist < 14.5) continue;
      const p = new THREE.Vector3(x, 0, z);
      const ox = p.x;
      const oz = p.z;
      resolveCircleObstacles(p, 1.35, obstacles);
      if (Math.hypot(p.x - ox, p.z - oz) < 0.08) return p;
    }
    return new THREE.Vector3(0, 0, -54);
  }

  function pickPerimeterDoorSpot(girlPos) {
    // 4 outer perimeter walls: 0=Office North Back Wall(Z=-82.8), 1=Yard South(+Z), 2=West(-X), 3=East(+X)
    const wallOffset = ARENA_HALF - 1.15;
    let best = null;
    let bestDist = -1;
    for (let attempt = 0; attempt < 28; attempt++) {
      const side = Math.floor(Math.random() * 4);
      const along = (Math.random() - 0.5) * 44;
      let x = 0;
      let z = 0;
      let rotY = 0;
      let inX = 0;
      let inZ = 0;
      if (side === 0) {
        x = along; z = OFFICE_Z_MIN + 1.15; rotY = 0; inZ = 2.1;
      } else if (side === 1) {
        x = along; z = wallOffset; rotY = Math.PI; inZ = -2.1;
      } else if (side === 2) {
        x = -wallOffset; z = along; rotY = Math.PI / 2; inX = 2.1;
      } else {
        x = wallOffset; z = along; rotY = -Math.PI / 2; inX = -2.1;
      }
      // Make sure the standing pad right in front of the door is obstacle-free!
      const pad = new THREE.Vector3(x + inX, 0, z + inZ);
      const ox = pad.x;
      const oz = pad.z;
      resolveCircleObstacles(pad, 1.5, obstacles);
      if (Math.hypot(pad.x - ox, pad.z - oz) > 0.25) continue;
      const dGirl = girlPos ? Math.hypot(x - girlPos.x, z - girlPos.z) : 30;
      if (dGirl > bestDist) {
        bestDist = dGirl;
        best = { x, z, rotY, triggerPos: new THREE.Vector3(x + inX * 0.75, 0, z + inZ * 0.75) };
        if (dGirl >= 28) break;
      }
    }
    return best || { x: 0, z: -wallOffset, rotY: 0, triggerPos: new THREE.Vector3(0, 0, -wallOffset + 1.6) };
  }

  function clearRescueMission() {
    if (rescueGirl) {
      scene.remove(rescueGirl.group);
      if (rescueGirl.ring) rescueGirl.ring.material.dispose();
      if (rescueGirl.beam) rescueGirl.beam.material.dispose();
      rescueGirl = null;
    }
    if (escapeDoor) {
      scene.remove(escapeDoor.group);
      if (escapeDoor.portalMat) escapeDoor.portalMat.dispose();
      if (escapeDoor.beamMat) escapeDoor.beamMat.dispose();
      if (escapeDoor.ringMat) escapeDoor.ringMat.dispose();
      escapeDoor = null;
    }
  }

  function _mountGirlGlb(girlObj) {
    if (!girlGlbProto || !girlObj) return;
    if (girlObj.placeholder) {
      girlObj.modelSlot.remove(girlObj.placeholder);
      girlObj.placeholder = null;
    }
    const clone = girlGlbProto.clone(true);
    const targetH = 1.34;
    const sc = targetH / Math.max(0.1, girlRawHeight);
    clone.scale.setScalar(sc);
    clone.position.y = girlYOffset * sc;
    girlObj.modelSlot.add(clone);

    const bones = {
      pelvis: null, torso: null, neck: null, head: null,
      leftArm: null, leftForearm: null, rightArm: null, rightForearm: null,
      leftLeg: null, leftShin: null, rightLeg: null, rightShin: null,
    };
    const origMats = [];
    clone.traverse((obj) => {
      const n = (obj.name || "").toLowerCase();
      if (!bones.pelvis && n === "pelvis") bones.pelvis = obj;
      else if (!bones.torso && n === "torso") bones.torso = obj;
      else if (!bones.neck && n === "neck") bones.neck = obj;
      else if (!bones.head && n === "head") bones.head = obj;
      else if (!bones.leftArm && n === "leftupperarm") bones.leftArm = obj;
      else if (!bones.leftForearm && n === "leftforearm") bones.leftForearm = obj;
      else if (!bones.rightArm && n === "rightupperarm") bones.rightArm = obj;
      else if (!bones.rightForearm && n === "rightforearm") bones.rightForearm = obj;
      else if (!bones.leftLeg && n === "leftthigh") bones.leftLeg = obj;
      else if (!bones.leftShin && n === "leftshin") bones.leftShin = obj;
      else if (!bones.rightLeg && n === "rightthigh") bones.rightLeg = obj;
      else if (!bones.rightShin && n === "rightshin") bones.rightShin = obj;
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        origMats.push({ mesh: obj, mat: obj.material });
      }
    });
    // Immediate natural standing pose (break A-pose on frame 0!)
    if (bones.leftArm) bones.leftArm.rotation.set(-0.08, 0, -0.45);
    if (bones.rightArm) bones.rightArm.rotation.set(-0.08, 0, 0.45);
    if (bones.leftForearm) bones.leftForearm.rotation.set(-0.18, 0, 0);
    if (bones.rightForearm) bones.rightForearm.rotation.set(-0.18, 0, 0);

    girlObj.bones = bones;
    girlObj.pelvisRestY = bones.pelvis ? bones.pelvis.position.y : 0.68;
    girlObj.origMats = origMats;
  }

  function setupRescueMission() {
    clearRescueMission();
    const girlSpot = pickGirlSpawnSpot();
    const doorCfg = pickPerimeterDoorSpot(girlSpot);

    // 1) Build Red-Dress Little Girl entity
    const gGroup = new THREE.Group();
    gGroup.position.copy(girlSpot);

    const bodyPivot = new THREE.Group();
    gGroup.add(bodyPivot);

    const modelSlot = new THREE.Group();
    bodyPivot.add(modelSlot);

    // Simple fallback silhouette until girl.glb mounts (1 frame)
    const ph = new THREE.Mesh(
      new THREE.ConeGeometry(0.32, 1.15, 8),
      new THREE.MeshStandardMaterial({ color: 0xcc1828, roughness: 0.7 })
    );
    ph.position.y = 0.58;
    modelSlot.add(ph);

    const gRingMat = new THREE.MeshBasicMaterial({
      color: 0xff385c,
      transparent: true,
      opacity: 0.68,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const gRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 20), gRingMat);
    gRing.rotation.x = -Math.PI / 2;
    gRing.position.y = 0.04;
    gGroup.add(gRing);

    const gBeamMat = new THREE.MeshBasicMaterial({
      color: 0xff4268,
      transparent: true,
      opacity: 0.22,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const gBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.28, 12, 8, 1, true), gBeamMat);
    gBeam.position.y = 6.0;
    gGroup.add(gBeam);

    scene.add(gGroup);

    rescueGirl = {
      group: gGroup,
      bodyPivot,
      modelSlot,
      placeholder: ph,
      ring: gRing,
      beam: gBeam,
      position: girlSpot.clone(),
      radius: 0.36,
      speed: 2.38, // Deliberately slower than player so player must slow down & protect her!
      hp: 120,
      maxHp: 120,
      alive: true,
      found: false,
      hurtFlash: 0,
      hurtMat: new THREE.MeshBasicMaterial({ color: 0xff2233 }),
      flashing: false,
      walkPhase: 0,
      moveBlend: 0,
      stuckTimer: 0,
      steerSign: 1,
      bones: null,
      pelvisRestY: 0.68,
      origMats: [],
    };

    if (girlGlbProto) {
      _mountGirlGlb(rescueGirl);
    } else {
      const targetRef = rescueGirl;
      girlLoadListeners.push(() => {
        if (rescueGirl === targetRef) _mountGirlGlb(targetRef);
      });
    }

    // 2) Build Random Perimeter Escape Door (glowing steel exit gate on perimeter wall!)
    const dGroup = new THREE.Group();
    dGroup.position.set(doorCfg.x, 0, doorCfg.z);
    dGroup.rotation.y = doorCfg.rotY;

    const frameMat = new THREE.MeshStandardMaterial({ color: 0x262c35, roughness: 0.55, metalness: 0.72 });
    const leftPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.45, 0.45), frameMat);
    leftPost.position.set(-1.55, 1.72, 0);
    const rightPost = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.45, 0.45), frameMat);
    rightPost.position.set(1.55, 1.72, 0);
    const topLintel = new THREE.Mesh(new THREE.BoxGeometry(3.45, 0.42, 0.52), frameMat);
    topLintel.position.set(0, 3.48, 0);
    dGroup.add(leftPost, rightPost, topLintel);

    // Illuminated EXIT sign above the door
    const signMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 0.68),
      new THREE.MeshBasicMaterial({ map: exitSignTex, fog: false })
    );
    signMesh.position.set(0, 3.92, 0.28);
    dGroup.add(signMesh);

    // Door portal surface (amber locked before girl is found -> glowing emerald open after!)
    const portalMat = new THREE.MeshBasicMaterial({
      color: 0xffaa2b,
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 3.25), portalMat);
    portal.position.set(0, 1.65, 0.08);
    dGroup.add(portal);

    // Vertical beacon column & ground pad
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0xffaa2b,
      transparent: true,
      opacity: 0.14,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 1.25, 22, 12, 1, true), beamMat);
    dBeam.position.set(0, 11, 1.2);
    dGroup.add(dBeam);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffaa2b,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dRing = new THREE.Mesh(new THREE.RingGeometry(1.5, 2.2, 24), ringMat);
    dRing.rotation.x = -Math.PI / 2;
    dRing.position.set(0, 0.06, 1.5);
    dGroup.add(dRing);

    scene.add(dGroup);

    escapeDoor = {
      group: dGroup,
      position: doorCfg.triggerPos.clone(),
      wallPos: new THREE.Vector3(doorCfg.x, 0, doorCfg.z),
      portalMat,
      beamMat,
      ringMat,
      ring: dRing,
      unlocked: false,
      radius: 3.1,
    };

    return { girl: rescueGirl, escapeDoor };
  }

  function setRescueGirlFound() {
    if (!rescueGirl || rescueGirl.found) return;
    rescueGirl.found = true;
    // Switch girl's beacon off (keep small soft cyan-white ring so player can easily track her!)
    rescueGirl.beam.visible = false;
    rescueGirl.ring.material.color.setHex(0x45f3ff);
    rescueGirl.ring.material.opacity = 0.55;
    if (escapeDoor) {
      escapeDoor.unlocked = true;
      escapeDoor.portalMat.color.setHex(0x3ddc84);
      escapeDoor.portalMat.opacity = 0.78;
      escapeDoor.beamMat.color.setHex(0x3ddc84);
      escapeDoor.beamMat.opacity = 0.32;
      escapeDoor.ringMat.color.setHex(0x3ddc84);
      escapeDoor.ringMat.opacity = 0.82;
    }
  }

  function _setGirlFlash(active) {
    if (!rescueGirl || rescueGirl.flashing === active) return;
    rescueGirl.flashing = active;
    for (let i = 0; i < rescueGirl.origMats.length; i++) {
      const entry = rescueGirl.origMats[i];
      entry.mesh.material = active ? rescueGirl.hurtMat : entry.mat;
    }
  }

  function damageRescueGirl(amount) {
    if (!rescueGirl || !rescueGirl.alive) return { dead: false, hp: 0, maxHp: 120 };
    rescueGirl.hp = Math.max(0, rescueGirl.hp - amount);
    rescueGirl.hurtFlash = 0.22;
    _setGirlFlash(true);
    if (rescueGirl.hp <= 0) {
      rescueGirl.alive = false;
      _setGirlFlash(false);
      return { dead: true, hp: 0, maxHp: rescueGirl.maxHp };
    }
    return { dead: false, hp: rescueGirl.hp, maxHp: rescueGirl.maxHp };
  }

  function updateRescue(dt, elapsed, playerPos) {
    if (escapeDoor) {
      escapeDoor.ring.rotation.z += dt * (escapeDoor.unlocked ? 1.8 : 0.6);
      if (escapeDoor.unlocked) {
        escapeDoor.beamMat.opacity = 0.22 + 0.14 * Math.sin(elapsed * 4.5);
        escapeDoor.portalMat.opacity = 0.62 + 0.18 * Math.sin(elapsed * 6.0);
      }
    }

    if (!rescueGirl) return;
    const g = rescueGirl;

    if (g.hurtFlash > 0) {
      g.hurtFlash -= dt;
      if (g.hurtFlash <= 0) _setGirlFlash(false);
    }

    if (!g.alive) {
      g.bodyPivot.rotation.x = THREE.MathUtils.lerp(g.bodyPivot.rotation.x, -Math.PI / 2, Math.min(1, 8 * dt));
      g.bodyPivot.position.y = THREE.MathUtils.lerp(g.bodyPivot.position.y, 0.14, Math.min(1, 8 * dt));
      return;
    }

    let moving = false;
    if (g.found && playerPos) {
      // Follow player (or steer straight into Escape Door once close to it!)
      let targetX = playerPos.x;
      let targetZ = playerPos.z;
      let stopDist = 2.05;
      if (escapeDoor && escapeDoor.unlocked) {
        const dDoor = Math.hypot(escapeDoor.position.x - g.position.x, escapeDoor.position.z - g.position.z);
        if (dDoor < 7.5) {
          targetX = escapeDoor.position.x;
          targetZ = escapeDoor.position.z;
          stopDist = 0.5;
        }
      }

      const dx = targetX - g.position.x;
      const dz = targetZ - g.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > stopDist) {
        moving = true;
        let dirX = dx / dist;
        let dirZ = dz / dist;

        // Gentle side-steer if blocked by a crate or obstacle
        if (g.stuckTimer > 0.22) {
          const sx = -dirZ * g.steerSign;
          const sz = dirX * g.steerSign;
          dirX = dirX * 0.45 + sx * 0.88;
          dirZ = dirZ * 0.45 + sz * 0.88;
          const len = Math.hypot(dirX, dirZ) || 1;
          dirX /= len;
          dirZ /= len;
        }

        const prevX = g.position.x;
        const prevZ = g.position.z;
        g.position.x += dirX * g.speed * dt;
        g.position.z += dirZ * g.speed * dt;
        resolveCircleObstacles(g.position, g.radius, obstacles);

        const moved = Math.hypot(g.position.x - prevX, g.position.z - prevZ);
        if (moved < g.speed * dt * 0.35) {
          g.stuckTimer += dt;
          if (g.stuckTimer > 1.2) {
            g.steerSign *= -1;
            g.stuckTimer = 0.25;
          }
        } else {
          g.stuckTimer = Math.max(0, g.stuckTimer - dt * 2);
        }

        const targetYaw = Math.atan2(dx, dz);
        let diff = ((targetYaw - g.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        g.group.rotation.y += diff * Math.min(1, 8 * dt);
      } else {
        // Face player attentively while waiting
        const targetYaw = Math.atan2(dx, dz);
        let diff = ((targetYaw - g.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        g.group.rotation.y += diff * Math.min(1, 5 * dt);
      }
      g.group.position.set(g.position.x, 0, g.position.z);
    } else if (playerPos) {
      // Waiting to be found: turn slowly toward player when nearby & pulse red locator beam
      g.beam.material.opacity = 0.14 + 0.14 * Math.sin(elapsed * 3.5);
      const dx = playerPos.x - g.position.x;
      const dz = playerPos.z - g.position.z;
      if (dx * dx + dz * dz < 18 * 18) {
        const targetYaw = Math.atan2(dx, dz);
        let diff = ((targetYaw - g.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (diff < -Math.PI) diff += Math.PI * 2;
        g.group.rotation.y += diff * Math.min(1, 3.5 * dt);
      }
    }

    // Procedural animation on the 13-node girl.glb skeleton!
    g.moveBlend = THREE.MathUtils.lerp(g.moveBlend, moving ? 1 : 0, Math.min(1, 9 * dt));
    if (moving) g.walkPhase += dt * 7.8;

    const b = g.bones;
    if (b && b.pelvis) {
      const m = g.moveBlend;
      const s = Math.sin(g.walkPhase);
      const c = Math.cos(g.walkPhase);
      const tremble = Math.sin(elapsed * 14) * 0.015 * (1 - m * 0.5);

      b.pelvis.position.set(
        s * 0.018 * m,
        g.pelvisRestY + Math.abs(c) * 0.025 * m,
        0
      );
      b.pelvis.rotation.set(0, c * 0.12 * m, s * 0.05 * m);

      if (b.torso) {
        b.torso.rotation.set(0.08 * m + Math.sin(elapsed * 3.2) * 0.03, -c * 0.14 * m, tremble);
      }
      if (b.head) {
        // Nervous looking around when scared/waiting, steady ahead when following
        const lookYaw = (1 - m) * Math.sin(elapsed * 1.9) * 0.35;
        b.head.rotation.set(-0.04 + Math.sin(elapsed * 2.6) * 0.04, lookYaw, tremble * 1.4);
      }
      if (b.leftLeg) b.leftLeg.rotation.set(-s * 0.52 * m, 0, 0);
      if (b.leftShin) b.leftShin.rotation.set(Math.max(0, c) * 0.62 * m + 0.06, 0, 0);
      if (b.rightLeg) b.rightLeg.rotation.set(s * 0.52 * m, 0, 0);
      if (b.rightShin) b.rightShin.rotation.set(Math.max(0, -c) * 0.62 * m + 0.06, 0, 0);

      // Waiting: periodically raise right hand waving for help; Walking: gentle child arm swing!
      const waveHelp = !g.found ? Math.max(0, Math.sin(elapsed * 2.2)) : 0;
      if (b.leftArm) b.leftArm.rotation.set(-0.06 + s * 0.38 * m, 0, -0.46);
      if (b.leftForearm) b.leftForearm.rotation.set(-0.22 - Math.max(0, s) * 0.2 * m, 0, 0);
      if (b.rightArm) {
        const rPitch = waveHelp > 0.2 ? THREE.MathUtils.lerp(-0.06, -2.35, waveHelp) : -0.06 - s * 0.38 * m;
        const rRoll = waveHelp > 0.2 ? 0.32 + Math.sin(elapsed * 11) * 0.22 * waveHelp : 0.46;
        b.rightArm.rotation.set(rPitch, 0, rRoll);
      }
      if (b.rightForearm) {
        b.rightForearm.rotation.set(waveHelp > 0.2 ? -0.35 : -0.22 - Math.max(0, -s) * 0.2 * m, 0, 0);
      }
    }
  }

  // ============================================================================
  // H) GROUND WEAPON PICKUPS (步槍 / 散彈槍 / 球棒) & ROAMING LIVE CHICKENS (chicken.glb)
  // ============================================================================
  let chickenGlbProto = null;
  let chickenRawHeight = 0.62;
  let chickenYOffset = 0;
  const chickenLoadListeners = [];

  propLoader.load(
    "./glb/chicken.glb?v=9",
    (gltf) => {
      gltf.scene.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(gltf.scene);
      const size = new THREE.Vector3();
      box.getSize(size);
      chickenGlbProto = gltf.scene;
      chickenRawHeight = Math.max(0.1, size.y);
      chickenYOffset = -box.min.y;
      console.log("[DEAD SECTOR] Loaded chicken.glb (Battle Rooster)");
      for (const fn of chickenLoadListeners) fn();
      chickenLoadListeners.length = 0;
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load chicken.glb:", err)
  );

  const groundWeapons = [];
  const roamingChickens = [];
  let nextGroundWeaponId = 1;
  let nextChickenId = 1;

  const gwRingGeo = new THREE.RingGeometry(0.45, 0.72, 18);
  const gwDarkMetal = new THREE.MeshStandardMaterial({ color: 0x1e242c, roughness: 0.45, metalness: 0.75 });
  const gwWoodMat = new THREE.MeshStandardMaterial({ color: 0x9b6b3a, roughness: 0.72 });
  const gwTapeMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1d, roughness: 0.92 });
  const gwAccentMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.4 });

  function buildGroundWeaponProp(kind) {
    const g = new THREE.Group();
    if (kind === "rifle") {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.56), gwDarkMetal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.36, 8), gwDarkMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.z = -0.44;
      const mag = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.18, 0.09), gwTapeMat);
      mag.position.set(0, -0.12, -0.05);
      mag.rotation.x = 0.2;
      g.add(body, barrel, mag);
    } else if (kind === "shotgun") {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.48), gwDarkMetal);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.46, 8), gwDarkMetal);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.02, -0.44);
      const pump = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.24), gwWoodMat);
      pump.position.set(0, -0.02, -0.36);
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.28), gwWoodMat);
      stock.position.set(0, -0.03, 0.32);
      g.add(body, barrel, pump, stock);
    } else {
      // Baseball bat
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 10), gwTapeMat);
      handle.position.y = -0.26;
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.023, 0.62, 12), gwWoodMat);
      shaft.position.y = 0.18;
      const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.041, 0.07, 12), gwAccentMat);
      stripe.position.y = 0.34;
      g.add(handle, shaft, stripe);
      g.rotation.z = 0.72;
    }
    g.position.y = 0.46;
    return g;
  }

  function clearGroundWeapons() {
    for (const gw of groundWeapons) {
      scene.remove(gw.group);
      gw.ring.material.dispose();
    }
    groundWeapons.length = 0;
  }

  function spawnGroundWeapon(kind, x, z) {
    const labels = { rifle: "M4 突擊步槍", shotgun: "M870 戰術霰彈槍", bat: "暴力球棒" };
    const colors = { rifle: 0x45f3ff, shotgun: 0xff9f2e, bat: 0xffe066 };
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const prop = buildGroundWeaponProp(kind);
    group.add(prop);

    const ringMat = new THREE.MeshBasicMaterial({
      color: colors[kind] || 0x45f3ff,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(gwRingGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.04;
    group.add(ring);

    scene.add(group);
    const item = {
      id: nextGroundWeaponId++,
      kind,
      label: labels[kind] || kind,
      group,
      prop,
      ring,
      position: new THREE.Vector3(x, 0, z),
      phase: Math.random() * Math.PI * 2,
      alive: true,
    };
    groundWeapons.push(item);
    return item;
  }

  function resetGroundWeapons() {
    clearGroundWeapons();
    const specs = ["rifle", "shotgun", "bat", "rifle", "shotgun", "bat"];
    // Ensure at least one of each spawns relatively close (7-16m) and another further out!
    specs.forEach((kind, idx) => {
      let spot = null;
      const minD = idx < 3 ? 6.5 : 15;
      const maxD = idx < 3 ? 15.5 : 26;
      for (let attempt = 0; attempt < 30; attempt++) {
        const ang = Math.random() * Math.PI * 2;
        const r = minD + Math.random() * (maxD - minD);
        const p = new THREE.Vector3(Math.cos(ang) * r, 0, Math.sin(ang) * r);
        const ox = p.x;
        const oz = p.z;
        resolveCircleObstacles(p, 1.0, obstacles);
        if (Math.hypot(p.x - ox, p.z - oz) > 0.12) continue;
        const crowd = groundWeapons.some((gw) => gw.position.distanceTo(p) < 4.5);
        if (!crowd) {
          spot = p;
          break;
        }
      }
      if (!spot) spot = pickFreeCrateSpot();
      spawnGroundWeapon(kind, spot.x, spot.z);
    });
    // Also place bonus weapons inside the Abandoned Office Wing (lobby & conference corridors)!
    spawnGroundWeapon("rifle", 0, -54.5);
    spawnGroundWeapon("shotgun", -15.5, -63.0);
    spawnGroundWeapon("bat", 15.5, -63.0);
  }

  function removeGroundWeapon(item) {
    if (!item || !item.alive) return;
    item.alive = false;
    scene.remove(item.group);
    item.ring.material.dispose();
    const idx = groundWeapons.indexOf(item);
    if (idx >= 0) groundWeapons.splice(idx, 1);
  }

  function clearChickens() {
    for (const c of roamingChickens) {
      scene.remove(c.group);
      if (c.ring) c.ring.material.dispose();
    }
    roamingChickens.length = 0;
  }

  function _mountChickenGlb(chk) {
    if (!chickenGlbProto || !chk) return;
    if (chk.placeholder) {
      chk.modelSlot.remove(chk.placeholder);
      chk.placeholder = null;
    }
    const clone = chickenGlbProto.clone(true);
    const sc = 0.68 / Math.max(0.1, chickenRawHeight);
    clone.scale.setScalar(sc);
    clone.position.y = chickenYOffset * sc;
    chk.modelSlot.add(clone);

    const bones = { body: null, head: null, leftWing: null, rightWing: null, leftLeg: null, rightLeg: null };
    clone.traverse((obj) => {
      const n = (obj.name || "").toLowerCase();
      if (!bones.body && n === "body") bones.body = obj;
      else if (!bones.head && n === "head") bones.head = obj;
      else if (!bones.leftWing && n === "leftwing") bones.leftWing = obj;
      else if (!bones.rightWing && n === "rightwing") bones.rightWing = obj;
      else if (!bones.leftLeg && n === "leftleg") bones.leftLeg = obj;
      else if (!bones.rightLeg && n === "rightleg") bones.rightLeg = obj;
      if (obj.isMesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
      }
    });
    chk.bones = bones;
  }

  function spawnRoamingChicken(x = null, z = null) {
    let spot = x != null && z != null ? new THREE.Vector3(x, 0, z) : pickFreeCrateSpot();
    const group = new THREE.Group();
    group.position.copy(spot);

    const modelSlot = new THREE.Group();
    group.add(modelSlot);

    const ph = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0xe66824, roughness: 0.7 })
    );
    ph.position.y = 0.3;
    modelSlot.add(ph);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffae34,
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.48, 16), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.03;
    group.add(ring);

    scene.add(group);
    const chk = {
      id: nextChickenId++,
      group,
      modelSlot,
      placeholder: ph,
      ring,
      position: spot.clone(),
      target: new THREE.Vector3((Math.random() - 0.5) * 38, 0, (Math.random() - 0.5) * 38),
      speed: 2.1 + Math.random() * 0.9,
      pauseTimer: Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      bones: null,
      alive: true,
    };

    if (chickenGlbProto) {
      _mountChickenGlb(chk);
    } else {
      chickenLoadListeners.push(() => {
        if (chk.alive) _mountChickenGlb(chk);
      });
    }
    roamingChickens.push(chk);
    return chk;
  }

  function resetChickens(count = 4) {
    clearChickens();
    // Place 1 chicken fairly close (~8-12m) so players can spot and grab it right away!
    for (let i = 0; i < count; i++) {
      if (i === 0) {
        const ang = Math.random() * Math.PI * 2;
        const p = new THREE.Vector3(Math.cos(ang) * 9.5, 0, Math.sin(ang) * 9.5);
        resolveCircleObstacles(p, 0.8, obstacles);
        spawnRoamingChicken(p.x, p.z);
      } else {
        spawnRoamingChicken();
      }
    }
    // Plus 2 extra chickens roaming right inside the Abandoned Office Wing!
    spawnRoamingChicken(0, -44);
    spawnRoamingChicken(-12, -70);
  }

  function grabRoamingChicken(chk) {
    if (!chk || !chk.alive) return false;
    chk.alive = false;
    scene.remove(chk.group);
    if (chk.ring) chk.ring.material.dispose();
    const idx = roamingChickens.indexOf(chk);
    if (idx >= 0) roamingChickens.splice(idx, 1);
    return true;
  }

  function findNearestGroundInteractable(playerPos, maxDist = 2.75) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < groundWeapons.length; i++) {
      const gw = groundWeapons[i];
      if (!gw.alive) continue;
      const d = Math.hypot(playerPos.x - gw.position.x, playerPos.z - gw.position.z);
      if (d < bestD) {
        bestD = d;
        best = { type: "weapon", item: gw, label: `按 [F] 撿起 ${gw.label}` };
      }
    }
    for (let i = 0; i < roamingChickens.length; i++) {
      const c = roamingChickens[i];
      if (!c.alive) continue;
      const d = Math.hypot(playerPos.x - c.position.x, playerPos.z - c.position.z);
      if (d < bestD + 0.2) {
        bestD = d;
        best = { type: "chicken", item: c, label: "按 [F] 抓起 🐔 戰鬥雞（生蛋攻擊！）" };
      }
    }
    return best;
  }

  function updateGroundWeaponsAndChickens(dt, elapsed) {
    for (let i = 0; i < groundWeapons.length; i++) {
      const gw = groundWeapons[i];
      if (!gw.alive) continue;
      gw.prop.rotation.y += dt * 1.45;
      gw.prop.position.y = 0.48 + Math.sin(elapsed * 2.8 + gw.phase) * 0.08;
      gw.ring.scale.setScalar(1 + Math.sin(elapsed * 3.6 + gw.phase) * 0.1);
    }

    for (let i = 0; i < roamingChickens.length; i++) {
      const c = roamingChickens[i];
      if (!c.alive) continue;

      if (c.pauseTimer > 0) {
        c.pauseTimer -= dt;
        // Cute pecking animation while paused!
        if (c.bones && c.bones.head) {
          c.bones.head.rotation.x = 0.35 + Math.abs(Math.sin(elapsed * 9 + c.phase)) * 0.55;
        }
        continue;
      }

      const dx = c.target.x - c.position.x;
      const dz = c.target.z - c.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.8) {
        c.pauseTimer = 0.8 + Math.random() * 1.6;
        c.target.set((Math.random() - 0.5) * 44, 0, (Math.random() - 0.5) * 44);
        continue;
      }

      const prevX = c.position.x;
      const prevZ = c.position.z;
      c.position.x += (dx / dist) * c.speed * dt;
      c.position.z += (dz / dist) * c.speed * dt;
      resolveCircleObstacles(c.position, 0.35, obstacles);
      if (Math.hypot(c.position.x - prevX, c.position.z - prevZ) < c.speed * dt * 0.25) {
        c.target.set((Math.random() - 0.5) * 42, 0, (Math.random() - 0.5) * 42);
      }

      c.group.position.set(c.position.x, 0, c.position.z);
      const targetYaw = Math.atan2(dx, dz);
      let diff = ((targetYaw - c.group.rotation.y + Math.PI) % (Math.PI * 2)) - Math.PI;
      if (diff < -Math.PI) diff += Math.PI * 2;
      c.group.rotation.y += diff * Math.min(1, 9 * dt);

      c.phase += dt * c.speed * 5.2;
      const s = Math.sin(c.phase);
      c.modelSlot.position.y = Math.abs(s) * 0.055;
      c.modelSlot.rotation.z = s * 0.09;
      if (c.bones) {
        if (c.bones.head) c.bones.head.rotation.x = Math.sin(c.phase * 2) * 0.22;
        if (c.bones.leftLeg) c.bones.leftLeg.rotation.x = s * 0.55;
        if (c.bones.rightLeg) c.bones.rightLeg.rotation.x = -s * 0.55;
        if (c.bones.leftWing) c.bones.leftWing.rotation.z = -0.08 - Math.abs(s) * 0.22;
        if (c.bones.rightWing) c.bones.rightWing.rotation.z = 0.08 + Math.abs(s) * 0.22;
      }
    }
  }

  function update(dt, elapsed) {
    // Animate beacons
    for (const item of flickeringLights) {
      if (item.beacon) {
        const pulse = 0.45 + 0.55 * Math.sin(elapsed * 3.4 + item.phase);
        item.bulb.scale.setScalar(0.85 + 0.25 * pulse);
        item.pool.material.opacity = 0.4 + 0.55 * pulse;
      }
    }

    // Flicker the 5 strategic warm lights & office fluorescent lights (kept OFF during Blood Moon Blackout!)
    if (!isBloodMoon) {
      for (const sl of strategicLights) {
        const f = 0.9 + 0.07 * Math.sin(elapsed * 11 + sl.phase) + 0.03 * Math.sin(elapsed * 19 + sl.phase);
        sl.light.intensity = sl.baseIntensity * f;
      }
      for (const ol of officePointLights) {
        const buzz = Math.sin(elapsed * 23 + ol.phase) * Math.sin(elapsed * 7.3 + ol.phase) > 0.86 ? 0.35 : 1.0;
        ol.light.intensity = ol.baseIntensity * buzz;
      }
      for (const fl of officeFluorescents) {
        if (fl.flicker) {
          const on = Math.sin(elapsed * 19 + fl.phase) * Math.cos(elapsed * 6.7 + fl.phase) > -0.55;
          fl.mat.color.setHex(on ? 0xc8ebff : 0x26323a);
        }
      }
    }

    // Animate 3D torch flames
    for (const t of torches) {
      const w1 = Math.sin(elapsed * 11.5 + t.phase);
      const w2 = Math.sin(elapsed * 18.7 + t.phase * 2.1);
      t.flameGroup.scale.set(
        t.baseScale * (0.93 + 0.08 * w2),
        t.baseScale * (0.92 + 0.16 * (0.5 + 0.5 * w1)),
        t.baseScale * (0.93 - 0.08 * w1)
      );
      t.flameGroup.rotation.y = elapsed * 2.2 + t.phase;
      t.outer.rotation.z = w1 * 0.11;
      t.mid.rotation.x = w2 * 0.09;
    }

    // Update batched ember Points
    const eAttr = emberPoints.geometry.attributes.position;
    for (let i = 0; i < totalEmbers; i++) {
      const m = emberMeta[i];
      let y = eAttr.getY(i) + m.speed * dt;
      let h = y - m.oy;
      if (h > m.maxH) {
        y = m.oy;
        h = 0;
      }
      eAttr.setXYZ(
        i,
        m.ox + Math.sin(elapsed * 3.2 + m.phase + h) * 0.26,
        y,
        m.oz + Math.cos(elapsed * 2.7 + m.phase + h) * 0.26
      );
    }
    eAttr.needsUpdate = true;

    // Process delayed chain-reaction fuel barrel explosions
    for (let i = pendingChainBlasts.length - 1; i >= 0; i--) {
      const item = pendingChainBlasts[i];
      item.timer -= dt;
      if (item.timer <= 0) {
        pendingChainBlasts.splice(i, 1);
        detonateBarrel(item.barrel, item.cb);
      }
    }

    // Animate damaged barrel warning flames
    for (let i = 0; i < explosiveBarrels.length; i++) {
      const b = explosiveBarrels[i];
      if (b.alive && b.warnFlame.visible) {
        b.warnFlame.scale.set(
          0.9 + Math.sin(elapsed * 26 + i) * 0.2,
          0.9 + Math.cos(elapsed * 32 + i) * 0.35,
          0.9 + Math.sin(elapsed * 26 + i) * 0.2
        );
      }
    }

    // Update fiery fuel barrel explosion VFX
    if (barrelBlastLight.intensity > 0) {
      barrelBlastLight.intensity = Math.max(0, barrelBlastLight.intensity - 170 * dt);
    }
    for (let i = barrelExplosions.length - 1; i >= 0; i--) {
      const ex = barrelExplosions[i];
      ex.life -= dt;
      if (ex.life <= 0) {
        scene.remove(ex.fireball);
        scene.remove(ex.core);
        scene.remove(ex.ring);
        ex.fireball.material.dispose();
        ex.core.material.dispose();
        ex.ring.material.dispose();
        barrelExplosions.splice(i, 1);
      } else {
        const t = 1 - ex.life / ex.maxLife;
        ex.fireball.scale.setScalar(1 + t * 5.8);
        ex.fireball.position.y = 1.0 + t * 1.4;
        ex.fireball.material.opacity = Math.max(0, (1 - t) * 0.92);

        ex.core.scale.setScalar(0.55 + t * 3.0);
        ex.core.position.y = 1.0 + t * 0.8;
        ex.core.material.opacity = Math.max(0, (1 - t * 1.5) * 0.96);

        ex.ring.scale.setScalar(1 + t * 8.2);
        ex.ring.material.opacity = Math.max(0, (1 - t * 1.3) * 0.85);
      }
    }

    for (let i = barrelDebris.length - 1; i >= 0; i--) {
      const d = barrelDebris[i];
      d.life -= dt;
      if (d.life <= 0) {
        scene.remove(d.mesh);
        barrelDebris.splice(i, 1);
      } else {
        d.vel.y -= 18 * dt;
        d.mesh.position.addScaledVector(d.vel, dt);
        d.mesh.rotation.x += d.spin.x * dt;
        d.mesh.rotation.y += d.spin.y * dt;
        if (d.mesh.position.y < 0.06) {
          d.mesh.position.y = 0.06;
          d.vel.y *= -0.35;
          d.vel.x *= 0.6;
          d.vel.z *= 0.6;
        }
      }
    }

    // Flicker ghostly CRT static glow around PolyHaven TVs
    for (let i = 0; i < tvFlickers.length; i++) {
      const tv = tvFlickers[i];
      const f = 0.12 + 0.14 * Math.abs(Math.sin(elapsed * 16 + tv.phase) * Math.cos(elapsed * 5.3 + tv.phase));
      tv.glow.material.opacity = f;
    }

    // Update flying wood splinters from shattered supply crates
    for (let i = woodSplinters.length - 1; i >= 0; i--) {
      const sp = woodSplinters[i];
      sp.life -= dt;
      if (sp.life <= 0) {
        scene.remove(sp.mesh);
        woodSplinters.splice(i, 1);
      } else {
        sp.vel.y -= 15 * dt;
        sp.mesh.position.addScaledVector(sp.vel, dt);
        sp.mesh.rotation.x += sp.spin.x * dt;
        sp.mesh.rotation.y += sp.spin.y * dt;
        sp.mesh.rotation.z += sp.spin.z * dt;
        if (sp.mesh.position.y < 0.04) {
          sp.mesh.position.y = 0.04;
          sp.vel.y *= -0.3;
          sp.vel.x *= 0.55;
          sp.vel.z *= 0.55;
          sp.spin.multiplyScalar(0.4);
        }
      }
    }

    // Update descending Military Supply Airdrops
    for (let i = airdrops.length - 1; i >= 0; i--) {
      const d = airdrops[i];
      if (!d.landed) {
        d.position.y -= 4.4 * dt;
        d.group.rotation.z = Math.sin(elapsed * 2.4 + d.phase) * 0.14;
        if (d.position.y <= 0) {
          d.position.y = 0;
          d.landed = true;
          d.group.rotation.z = 0;
          d.chute.visible = false;
        }
        d.group.position.copy(d.position);
      } else {
        d.life -= dt;
        d.group.rotation.y += dt * 0.55;
        if (d.life <= 0) {
          removeAirdrop(d);
          continue;
        }
      }
      d.beam.material.opacity = 0.22 + 0.16 * Math.sin(elapsed * 5 + d.phase);
      const rScale = 1 + 0.14 * Math.sin(elapsed * 4 + d.phase);
      d.ring.scale.setScalar(rScale);
    }

    // Animate Extraction Generators, Signal Flares & Helipad LZ
    for (let i = 0; i < generators.length; i++) {
      const g = generators[i];
      if (g.active) {
        g.wheel.rotation.y += dt * 11;
      } else {
        const blink = 0.5 + 0.5 * Math.sin(elapsed * 5 + i);
        g.beam.material.opacity = 0.18 + 0.22 * blink;
      }
    }
    for (let i = signalFlares.length - 1; i >= 0; i--) {
      const fl = signalFlares[i];
      fl.life -= dt;
      fl.vy = Math.max(0.8, fl.vy - 4.2 * dt);
      fl.mesh.position.y += fl.vy * dt;
      const sc = 1 + Math.sin(elapsed * 24) * 0.3;
      fl.mesh.scale.setScalar(sc);
      if (fl.life <= 0) {
        scene.remove(fl.mesh);
        fl.mesh.material.dispose();
        signalFlares.splice(i, 1);
      }
    }
    if (extractionZone && extractionZone.active) {
      extractionZone.ring.rotation.z += dt * 1.4;
      extractionZone.beam.material.opacity = 0.16 + 0.12 * Math.sin(elapsed * 4);
    }

    updateGroundWeaponsAndChickens(dt, elapsed);

    // Gentle dust drift
    const posAttr = dustParticles.geometry.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + dt * 0.14;
      if (y > 8.5) y = 0.4;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  function tickCrateRespawns(dt, onSpawnCallback) {
    for (let i = crateRespawnQueue.length - 1; i >= 0; i--) {
      crateRespawnQueue[i] -= dt;
      if (crateRespawnQueue[i] <= 0) {
        crateRespawnQueue.splice(i, 1);
        const created = spawnRandomSupplyCrate();
        if (onSpawnCallback) onSpawnCallback(created);
      }
    }
  }

  return {
    obstacles,
    shootableMeshes,
    spawnPoints,
    explosiveBarrels,
    supplyCrates,
    destructibleProps,
    airdrops,
    generators,
    groundWeapons,
    roamingChickens,
    getExtractionZone: () => extractionZone,
    getRescueState: () => ({ girl: rescueGirl, escapeDoor }),
    setupRescueMission,
    clearRescueMission,
    setRescueGirlFound,
    damageRescueGirl,
    updateRescue,
    resetGroundWeapons,
    removeGroundWeapon,
    resetChickens,
    spawnRoamingChicken,
    grabRoamingChicken,
    findNearestGroundInteractable,
    damageBarrel,
    detonateBarrel,
    detonateBarrelById,
    respawnBarrels,
    setBloodMoon,
    spawnAirdrop,
    removeAirdrop,
    clearAirdrops,
    setupExtraction,
    clearExtraction,
    setGeneratorActive,
    launchSignalFlare,
    setExtractionZoneActive,
    spawnSupplyCrate,
    damageSupplyCrate,
    breakSupplyCrateById,
    resetSupplyCrates,
    exportSupplyCrates,
    syncSupplyCrates,
    tickCrateRespawns,
    damageDestructibleProp,
    breakDestructiblePropById,
    respawnDestructibleProps,
    update,
  };
}

export function getSupportFloorY(x, z, radius, currentFootY, obstacles, stepMargin = 0.34) {
  let floorY = 0;
  const checkR = radius * 0.85;
  const rSq = checkR * checkR;

  for (let i = 0; i < obstacles.length; i++) {
    const b = obstacles[i];
    if (b.maxY == null || b.maxY <= floorY) continue;
    if (b.maxY > currentFootY + stepMargin) continue;

    const closestX = Math.max(b.minX, Math.min(x, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(z, b.maxZ));
    const dx = x - closestX;
    const dz = z - closestZ;
    if (dx * dx + dz * dz < rSq) {
      floorY = b.maxY;
    }
  }
  return floorY;
}

export function resolveCircleObstacles(pos, radius, obstacles, footY = null, stepClearance = 0.08) {
  const limit = ARENA_HALF - 1.1 - radius;
  const minZLimit = OFFICE_Z_MIN + 1.1 + radius;
  if (pos.x < -limit) pos.x = -limit;
  if (pos.x > limit) pos.x = limit;
  if (pos.z < minZLimit) pos.z = minZLimit;
  if (pos.z > limit) pos.z = limit;

  for (let i = 0; i < obstacles.length; i++) {
    const b = obstacles[i];
    // Allow player to jump/vault cleanly over low obstacles once feet clear (or reach vault clearance of) maxY!
    if (footY !== null && b.maxY != null && footY + stepClearance >= b.maxY) {
      continue;
    }

    const closestX = Math.max(b.minX, Math.min(pos.x, b.maxX));
    const closestZ = Math.max(b.minZ, Math.min(pos.z, b.maxZ));
    const dx = pos.x - closestX;
    const dz = pos.z - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      if (distSq > 1e-6) {
        const dist = Math.sqrt(distSq);
        const push = radius - dist;
        pos.x += (dx / dist) * push;
        pos.z += (dz / dist) * push;
      } else {
        const left = Math.abs(pos.x - b.minX);
        const right = Math.abs(b.maxX - pos.x);
        const top = Math.abs(pos.z - b.minZ);
        const bottom = Math.abs(b.maxZ - pos.z);
        const m = Math.min(left, right, top, bottom);
        if (m === left) pos.x = b.minX - radius;
        else if (m === right) pos.x = b.maxX + radius;
        else if (m === top) pos.z = b.minZ - radius;
        else pos.z = b.maxZ + radius;
      }
    }
  }
}
