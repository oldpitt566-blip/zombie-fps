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
