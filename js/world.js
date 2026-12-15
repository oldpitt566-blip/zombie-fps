import * as THREE from "three";

export const ARENA_HALF = 34;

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

  // Perimeter walls
  const wallH = 5.5;
  const wallT = 1.6;
  const span = ARENA_HALF * 2 + wallT;
  addBox(0, wallH / 2, -ARENA_HALF, span, wallH, wallT, wallMat, true);
  addBox(0, wallH / 2, ARENA_HALF, span, wallH, wallT, wallMat, true);
  addBox(-ARENA_HALF, wallH / 2, 0, wallT, wallH, span, wallMat, true);
  addBox(ARENA_HALF, wallH / 2, 0, wallT, wallH, span, wallMat, true);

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
  function addDrumCluster(x, z, withTipped = true) {
    const d1 = new THREE.Mesh(drumGeo, drumBlueMat);
    d1.position.set(x, 0.48, z);
    scene.add(d1);
    shootableMeshes.push(d1);

    const d2 = new THREE.Mesh(drumGeo, drumRustMat);
    d2.position.set(x + 0.72, 0.48, z + 0.28);
    scene.add(d2);
    shootableMeshes.push(d2);

    if (withTipped) {
      const d3 = new THREE.Mesh(drumGeo, drumRustMat);
      d3.rotation.z = Math.PI / 2;
      d3.rotation.y = 0.6;
      d3.position.set(x - 0.55, 0.34, z + 0.65);
      scene.add(d3);
    }

    obstacles.push({ minX: x - 0.6, maxX: x + 1.1, minZ: z - 0.45, maxZ: z + 0.85, maxY: 1.0 });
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

  fuelBarrelCoords.forEach(([bx, bz], idx) => {
    const id = idx + 1;
    const mesh = new THREE.Mesh(drumGeo, [fuelBarrelMat, fuelCapMat, fuelCapMat]);
    mesh.position.set(bx, 0.52, bz);
    mesh.scale.set(1.12, 1.08, 1.12);
    scene.add(mesh);

    // Small warning spark puff mesh (shown when damaged once!)
    const warnFlame = new THREE.Mesh(
      new THREE.ConeGeometry(0.14, 0.36, 5),
      new THREE.MeshBasicMaterial({
        color: 0xff9d2e,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    warnFlame.position.set(0, 0.62, 0);
    warnFlame.visible = false;
    mesh.add(warnFlame);

    const barrel = {
      id,
      mesh,
      warnFlame,
      position: new THREE.Vector3(bx, 0.52, bz),
      hp: 40,
      maxHp: 40,
      alive: true,
    };
    mesh.userData = { barrel };
    shootableMeshes.push(mesh);
    explosiveBarrels.push(barrel);
    explosiveBarrelsById.set(id, barrel);
  });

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

  function detonateBarrel(barrel, onExplodeCallback) {
    if (!barrel || !barrel.alive) return false;
    barrel.alive = false;
    barrel.hp = 0;
    barrel.mesh.visible = false;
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
      b.mesh.visible = true;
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

    let flameY = 2.65;
    if (isBrazier) {
      const barrel = new THREE.Mesh(barrelGeo, ironMat);
      barrel.position.y = 0.575;
      group.add(barrel);
      shootableMeshes.push(barrel);

      const coals = new THREE.Mesh(barrelCoalGeo, coalMat);
      coals.position.y = 1.14;
      group.add(coals);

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

      const coals = new THREE.Mesh(standCoalGeo, coalMat);
      coals.position.y = 2.58;
      group.add(coals);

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
  ];

  function update(dt, elapsed) {
    // Animate beacons
    for (const item of flickeringLights) {
      if (item.beacon) {
        const pulse = 0.45 + 0.55 * Math.sin(elapsed * 3.4 + item.phase);
        item.bulb.scale.setScalar(0.85 + 0.25 * pulse);
        item.pool.material.opacity = 0.4 + 0.55 * pulse;
      }
    }

    // Flicker the 5 strategic warm lights
    for (const sl of strategicLights) {
      const f = 0.9 + 0.07 * Math.sin(elapsed * 11 + sl.phase) + 0.03 * Math.sin(elapsed * 19 + sl.phase);
      sl.light.intensity = sl.baseIntensity * f;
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

    // Gentle dust drift
    const posAttr = dustParticles.geometry.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + dt * 0.14;
      if (y > 8.5) y = 0.4;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
  }

  return {
    obstacles,
    shootableMeshes,
    spawnPoints,
    explosiveBarrels,
    damageBarrel,
    detonateBarrelById,
    respawnBarrels,
    update,
  };
}

export function resolveCircleObstacles(pos, radius, obstacles) {
  const limit = ARENA_HALF - 1.1 - radius;
  if (pos.x < -limit) pos.x = -limit;
  if (pos.x > limit) pos.x = limit;
  if (pos.z < -limit) pos.z = -limit;
  if (pos.z > limit) pos.z = limit;

  for (let i = 0; i < obstacles.length; i++) {
    const b = obstacles[i];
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
