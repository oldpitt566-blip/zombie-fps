import * as THREE from "three";

export const ARENA_HALF = 34;

function createAsphaltTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = "#181b20";
  ctx.fillRect(0, 0, 512, 512);

  // Subtle asphalt grain
  for (let i = 0; i < 16000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 18 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 1},${v + 3})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Cracks & grime patches
  for (let i = 0; i < 18; i++) {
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

  // Faint road markings / expansion joints
  ctx.strokeStyle = "rgba(45, 52, 60, 0.45)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 510, 510);

  ctx.strokeStyle = "rgba(15, 17, 20, 0.7)";
  ctx.lineWidth = 1.5;
  for (let c = 0; c < 6; c++) {
    ctx.beginPath();
    let cx = Math.random() * 512;
    let cy = Math.random() * 512;
    ctx.moveTo(cx, cy);
    for (let s = 0; s < 7; s++) {
      cx += (Math.random() - 0.5) * 70;
      cy += (Math.random() - 0.5) * 70;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }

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

  for (let i = 0; i < 6000; i++) {
    const v = 45 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }

  // Horizontal concrete slab lines
  ctx.fillStyle = "rgba(18, 20, 24, 0.55)";
  ctx.fillRect(0, 84, 256, 3);
  ctx.fillRect(0, 170, 256, 3);

  // Grime streaks dripping from top
  for (let i = 0; i < 20; i++) {
    const x = Math.random() * 256;
    const h = 40 + Math.random() * 140;
    const grad = ctx.createLinearGradient(x, 0, x, h);
    grad.addColorStop(0, "rgba(12, 14, 16, 0.48)");
    grad.addColorStop(1, "rgba(12, 14, 16, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(x, 0, 6 + Math.random() * 10, h);
  }

  // Warning stripe near bottom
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

  // Corrugated vertical ribs
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.fillRect(x, 0, 5, 256);
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(x + 5, 0, 3, 256);
  }

  // Rust blotches
  for (let i = 0; i < 28; i++) {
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

  // Stencil band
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

  // Wood planks
  for (let y = 0; y < 256; y += 32) {
    ctx.fillStyle = y % 64 === 0 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.04)";
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fillRect(0, y + 30, 256, 2);
  }

  // Frame border & diagonal brace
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

export function buildWorld(scene) {
  scene.background = new THREE.Color(0x05070b);
  scene.fog = new THREE.FogExp2(0x06090f, 0.044);

  const obstacles = []; // { minX, maxX, minZ, maxZ, maxY }
  const shootableMeshes = [];
  const flickeringLights = [];

  // Lighting: eerie moonlight + dark ambient so flashlight dominates
  const hemi = new THREE.HemisphereLight(0x3a4c6e, 0x0d1016, 0.42);
  scene.add(hemi);

  const moon = new THREE.DirectionalLight(0x7d99c7, 0.45);
  moon.position.set(22, 38, -18);
  moon.castShadow = true;
  moon.shadow.mapSize.set(1024, 1024);
  moon.shadow.camera.near = 5;
  moon.shadow.camera.far = 95;
  const d = 38;
  moon.shadow.camera.left = -d;
  moon.shadow.camera.right = d;
  moon.shadow.camera.top = d;
  moon.shadow.camera.bottom = -d;
  scene.add(moon);

  // Subtle moon disk in the night sky
  const moonDisk = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xb9cce8, fog: false })
  );
  moonDisk.position.set(55, 65, -52);
  scene.add(moonDisk);

  // Ground
  const groundTex = createAsphaltTexture();
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: 0.92,
    metalness: 0.08,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(ARENA_HALF * 2 + 8, ARENA_HALF * 2 + 8), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);
  shootableMeshes.push(ground);

  // Shared materials
  const concreteTex = createConcreteTexture();
  const wallMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    roughness: 0.88,
    metalness: 0.1,
  });
  const pillarMat = new THREE.MeshStandardMaterial({
    map: concreteTex,
    color: 0x8e97a3,
    roughness: 0.85,
  });
  const containerRedMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#5c2622", "#3a1614"),
    roughness: 0.72,
    metalness: 0.35,
  });
  const containerBlueMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#233b4d", "#142430"),
    roughness: 0.72,
    metalness: 0.35,
  });
  const containerGreenMat = new THREE.MeshStandardMaterial({
    map: createContainerTexture("#2b3f2b", "#1c2b1c"),
    roughness: 0.74,
    metalness: 0.3,
  });
  const crateMat = new THREE.MeshStandardMaterial({
    map: createCrateTexture(),
    roughness: 0.86,
  });

  function addBox(x, y, z, w, h, dSize, mat, registerCollider = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, dSize), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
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

  // Industrial yard layout: shipping containers, concrete bunkers & cover crates
  // Leave a clean starting zone around (0, 0)
  addBox(-13, 1.7, -11, 7.6, 3.4, 3.0, containerRedMat);
  addBox(14, 1.7, -13, 3.0, 3.4, 7.8, containerBlueMat);
  addBox(-15, 1.7, 13, 3.0, 3.4, 7.6, containerGreenMat);
  addBox(13, 1.7, 12, 7.8, 3.4, 3.0, containerRedMat);

  // Mid-ring concrete tactical barricades (chest-high + full pillars)
  addBox(0, 0.75, -10, 5.2, 1.5, 1.0, pillarMat);
  addBox(0, 0.75, 10, 5.2, 1.5, 1.0, pillarMat);
  addBox(-10, 0.75, 0, 1.0, 1.5, 5.2, pillarMat);
  addBox(10, 0.75, 0, 1.0, 1.5, 5.2, pillarMat);

  // Corner concrete pillars
  const pillarCoords = [
    [-22, -22],
    [22, -22],
    [-22, 22],
    [22, 22],
    [0, -23],
    [0, 23],
    [-24, 0],
    [24, 0],
  ];
  for (const [px, pz] of pillarCoords) {
    addBox(px, 2.5, pz, 2.2, 5.0, 2.2, pillarMat);
  }

  // Stacked supply crates for tactical cover
  addBox(-6.5, 0.7, -6.5, 1.4, 1.4, 1.4, crateMat);
  addBox(-5.0, 0.55, -6.8, 1.1, 1.1, 1.1, crateMat);
  addBox(6.8, 0.7, 6.2, 1.4, 1.4, 1.4, crateMat);
  addBox(6.6, 1.9, 6.2, 1.0, 1.0, 1.0, crateMat);
  addBox(7.2, 0.7, -6.8, 1.5, 1.4, 1.5, crateMat);
  addBox(-7.4, 0.7, 7.2, 1.5, 1.4, 1.5, crateMat);

  // Outer cover clusters
  addBox(-18, 0.7, -4, 1.6, 1.4, 2.8, crateMat);
  addBox(19, 0.7, 4, 1.6, 1.4, 2.8, crateMat);

  // Flickering industrial streetlamps / emergency beacons
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x262b33, roughness: 0.6, metalness: 0.7 });
  const lampConfigs = [
    { x: -16, z: -16, color: 0xff8c42, intensity: 14, distance: 18, flicker: true },
    { x: 16, z: 16, color: 0xff8c42, intensity: 13, distance: 18, flicker: true },
    { x: 16, z: -16, color: 0xff2b3a, intensity: 11, distance: 15, flicker: true, beacon: true },
    { x: -16, z: 16, color: 0xff2b3a, intensity: 11, distance: 15, flicker: true, beacon: true },
  ];

  for (const cfg of lampConfigs) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 5.4, 8), poleMat);
    pole.position.set(cfg.x, 2.7, cfg.z);
    scene.add(pole);

    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 10, 10),
      new THREE.MeshBasicMaterial({ color: cfg.color })
    );
    bulb.position.set(cfg.x, 5.45, cfg.z);
    scene.add(bulb);

    const light = new THREE.PointLight(cfg.color, cfg.intensity, cfg.distance, 1.7);
    light.position.set(cfg.x, 5.2, cfg.z);
    scene.add(light);

    flickeringLights.push({
      light,
      bulb,
      baseIntensity: cfg.intensity,
      beacon: !!cfg.beacon,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // Atmospheric floating ash / fog particles
  const particleCount = 340;
  const positions = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    positions[i * 3] = (Math.random() - 0.5) * ARENA_HALF * 1.9;
    positions[i * 3 + 1] = 0.4 + Math.random() * 8.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * ARENA_HALF * 1.9;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0x9aaec7,
    size: 0.08,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const dustParticles = new THREE.Points(pGeo, pMat);
  scene.add(dustParticles);

  // Spawn points around the outer perimeter (away from player spawn)
  const spawnPoints = [
    new THREE.Vector3(-28, 0, -28),
    new THREE.Vector3(28, 0, -28),
    new THREE.Vector3(-28, 0, 28),
    new THREE.Vector3(28, 0, 28),
    new THREE.Vector3(0, 0, -29),
    new THREE.Vector3(0, 0, 29),
    new THREE.Vector3(-29, 0, 0),
    new THREE.Vector3(29, 0, 0),
    new THREE.Vector3(-28, 0, -14),
    new THREE.Vector3(28, 0, 14),
    new THREE.Vector3(-14, 0, 28),
    new THREE.Vector3(14, 0, -28),
  ];

  function update(dt, elapsed) {
    // Flicker lamps & rotate/pulse beacons
    for (const item of flickeringLights) {
      if (item.beacon) {
        const pulse = 0.45 + 0.55 * Math.sin(elapsed * 3.4 + item.phase);
        item.light.intensity = item.baseIntensity * pulse;
        item.bulb.scale.setScalar(0.85 + 0.25 * pulse);
      } else {
        const noise =
          Math.sin(elapsed * 19 + item.phase) *
          Math.sin(elapsed * 7.3 + item.phase * 1.7);
        const drop = noise > 0.78 ? 0.18 : 1.0;
        item.light.intensity = item.baseIntensity * drop * (0.92 + 0.08 * Math.sin(elapsed * 4 + item.phase));
      }
    }

    // Drift dust particles gently
    const posAttr = dustParticles.geometry.attributes.position;
    for (let i = 0; i < particleCount; i++) {
      let y = posAttr.getY(i) + dt * 0.14;
      let x = posAttr.getX(i) + Math.sin(elapsed * 0.4 + i) * dt * 0.08;
      if (y > 9) y = 0.4;
      posAttr.setXY(i, x, y);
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

/**
 * Push a circle (x, z, radius) out of all AABB obstacles and keep it inside the arena.
 */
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
        // Inside box center fallback: push out along nearest edge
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
