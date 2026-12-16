import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

const WEAPON_CONFIGS = {
  rifle: {
    id: "rifle",
    name: "M4 突擊步槍",
    damage: 30,
    headshotMult: 2.5,
    fireRate: 0.105,
    pellets: 1,
    spreadHip: 0.016,
    spreadAds: 0.003,
    magSize: 30,
    maxReserve: 150,
    startReserve: 120,
    reloadTime: 1.55,
    recoilPitch: 0.024,
    recoilYaw: 0.012,
    auto: true,
    hipPos: new THREE.Vector3(0.24, -0.22, -0.44),
    adsPos: new THREE.Vector3(0.0, -0.145, -0.34),
    laserOrigin: new THREE.Vector3(0.042, 0.014, -0.36),
    ejectOrigin: new THREE.Vector3(0.055, 0.02, -0.02),
  },
  shotgun: {
    id: "shotgun",
    name: "M870 戰術霰彈",
    damage: 22,
    headshotMult: 2.0,
    fireRate: 0.72,
    pellets: 7,
    spreadHip: 0.068,
    spreadAds: 0.036,
    magSize: 6,
    maxReserve: 42,
    startReserve: 30,
    reloadTime: 1.85,
    recoilPitch: 0.075,
    recoilYaw: 0.025,
    auto: false,
    hipPos: new THREE.Vector3(0.26, -0.25, -0.46),
    adsPos: new THREE.Vector3(0.0, -0.175, -0.36),
    laserOrigin: new THREE.Vector3(0.04, -0.01, -0.42),
    ejectOrigin: new THREE.Vector3(0.06, 0.02, -0.04),
  },
  knife: {
    id: "knife",
    name: "古董武士刀",
    isMelee: true,
    damage: 72,
    headshotMult: 2.0,
    fireRate: 0.44,
    range: 3.15,
    magSize: 0,
    maxReserve: 0,
    startReserve: 0,
    reloadTime: 0,
    recoilPitch: 0.022,
    recoilYaw: 0.012,
    auto: false,
    hipPos: new THREE.Vector3(0.3, -0.32, -0.44),
    adsPos: new THREE.Vector3(0.22, -0.26, -0.4),
    laserOrigin: new THREE.Vector3(0, 0, 0),
    ejectOrigin: new THREE.Vector3(0, 0, 0),
  },
};

function createBulletHoleTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");

  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 26);
  grad.addColorStop(0, "rgba(8, 8, 10, 0.96)");
  grad.addColorStop(0.32, "rgba(22, 20, 18, 0.85)");
  grad.addColorStop(0.65, "rgba(55, 50, 45, 0.35)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(32, 32, 26, 0, Math.PI * 2);
  ctx.fill();

  // Tiny radial crack lines
  ctx.strokeStyle = "rgba(15, 15, 18, 0.75)";
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
    ctx.beginPath();
    ctx.moveTo(32, 32);
    ctx.lineTo(32 + Math.cos(a) * 20, 32 + Math.sin(a) * 20);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildRifleMesh() {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.45, metalness: 0.72 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.5, metalness: 0.65 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x12151a, roughness: 0.9 });
  const redDotMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.36), gunMetal);
  group.add(receiver);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.28), darkMetal);
  guard.position.set(0, 0.008, -0.28);
  group.add(guard);

  // Side tactical laser module
  const laserBox = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.095), darkMetal);
  laserBox.position.set(0.042, 0.014, -0.32);
  group.add(laserBox);

  const laserEmitter = new THREE.Mesh(new THREE.SphereGeometry(0.006, 6, 6), redDotMat);
  laserEmitter.position.set(0.042, 0.014, -0.37);
  group.add(laserEmitter);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), darkMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, -0.48);
  group.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.019, 0.06, 10), gunMetal);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.012, -0.61);
  group.add(muzzle);

  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.16, 0.085), darkMetal);
  mag.position.set(0, -0.11, -0.04);
  mag.rotation.x = 0.16;
  group.add(mag);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.12, 0.062), gripMat);
  grip.position.set(0, -0.09, 0.11);
  grip.rotation.x = -0.25;
  group.add(grip);

  // Red-dot holo sight
  const sightBase = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.024, 0.1), darkMetal);
  sightBase.position.set(0, 0.06, 0.02);
  group.add(sightBase);

  const sightLeft = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.046, 0.075), darkMetal);
  sightLeft.position.set(-0.024, 0.09, 0.02);
  group.add(sightLeft);

  const sightRight = sightLeft.clone();
  sightRight.position.x = 0.024;
  group.add(sightRight);

  const sightTop = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.008, 0.075), darkMetal);
  sightTop.position.set(0, 0.112, 0.02);
  group.add(sightTop);

  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0045, 8, 8), redDotMat);
  dot.position.set(0, 0.09, 0.02);
  group.add(dot);

  return group;
}

function buildShotgunMesh() {
  const group = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x242a33, roughness: 0.42, metalness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x4c2d19, roughness: 0.78, metalness: 0.08 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x15181e, roughness: 0.65, metalness: 0.5 });

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.3), steelMat);
  group.add(receiver);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.54, 12), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.024, -0.38);
  group.add(barrel);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), darkMat);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, -0.015, -0.33);
  group.add(tube);

  // Side laser clamp
  const laserBox = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.08), darkMat);
  laserBox.position.set(0.038, -0.01, -0.38);
  group.add(laserBox);

  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.068, 0.2), woodMat);
  pump.position.set(0, -0.018, -0.3);
  group.add(pump);

  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.1, 0.24), woodMat);
  stock.position.set(0, -0.03, 0.22);
  stock.rotation.x = 0.12;
  group.add(stock);

  const bead = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x54ff9f })
  );
  bead.position.set(0, 0.052, -0.62);
  group.add(bead);

  return group;
}

function buildKnifeMesh() {
  const group = new THREE.Group();

  // Fallback placeholder blade until antique-katana-01-polyhaven.glb finishes loading
  const fallback = new THREE.Group();
  const handleMat = new THREE.MeshStandardMaterial({ color: 0x1a1e24, roughness: 0.85 });
  const guardMat = new THREE.MeshStandardMaterial({ color: 0xb89640, roughness: 0.4, metalness: 0.8 });
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xd6dfe8, roughness: 0.2, metalness: 0.92 });
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.24, 8), handleMat);
  handle.position.y = -0.1;
  fallback.add(handle);
  const tsuba = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.014, 10), guardMat);
  tsuba.position.y = 0.03;
  fallback.add(tsuba);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.68, 0.034), bladeMat);
  blade.position.y = 0.38;
  fallback.add(blade);
  group.add(fallback);

  // Load real PolyHaven Antique Katana GLB and auto-orient grip at -Y, blade rising along +Y!
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  loader.load(
    "./glb/antique-katana-01-polyhaven.glb",
    (gltf) => {
      const root = gltf.scene;
      root.updateMatrixWorld(true);

      const box = new THREE.Box3().setFromObject(root);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);

      // Measure radial width in lower half vs upper half along Y to detect where the wider tsuba/hilt sits!
      let lowWidthSum = 0;
      let lowCount = 0;
      let highWidthSum = 0;
      let highCount = 0;
      const vTmp = new THREE.Vector3();

      root.traverse((obj) => {
        if (obj.isMesh && obj.geometry && obj.geometry.attributes.position) {
          const pos = obj.geometry.attributes.position;
          const step = Math.max(1, Math.floor(pos.count / 600));
          for (let i = 0; i < pos.count; i += step) {
            vTmp.fromBufferAttribute(pos, i).applyMatrix4(obj.matrixWorld);
            const radial = Math.hypot(vTmp.x - center.x, vTmp.z - center.z);
            if (vTmp.y < center.y) {
              lowWidthSum += radial;
              lowCount++;
            } else {
              highWidthSum += radial;
              highCount++;
            }
          }
        }
      });

      const lowAvg = lowCount > 0 ? lowWidthSum / lowCount : 1;
      const highAvg = highCount > 0 ? highWidthSum / highCount : 0;
      const hiltAtBottom = highAvg > lowAvg;

      const wrap = new THREE.Group();
      wrap.add(root);
      // Center katana and orient grip/tsuba at -Y (bottom hand) with blade rising along +Y!
      root.position.set(-center.x, -center.y, -center.z);
      if (!hiltAtBottom) {
        wrap.rotation.z = Math.PI;
      }

      // Scale katana to ~0.95m first-person sword length
      const scale = 0.95 / Math.max(0.001, size.y);
      const holder = new THREE.Group();
      holder.add(wrap);
      holder.scale.setScalar(scale);
      // Shift upward so handle sits in bottom-right hand, tsuba guard is visible, & gleaming blade rises into view
      holder.position.set(0, 0.28, 0);
      holder.rotation.y = -Math.PI / 2;

      group.remove(fallback);
      group.add(holder);
      console.log("[DEAD SECTOR] Loaded antique-katana-01-polyhaven.glb");
    },
    undefined,
    (err) => console.warn("[DEAD SECTOR] Failed to load antique-katana-01-polyhaven.glb:", err)
  );

  // Classic first-person samurai ready stance (tilted forward-left)
  group.rotation.set(-0.42, 0.22, 0.22);
  return group;
}

function buildBootMesh() {
  const group = new THREE.Group();
  const pantMat = new THREE.MeshStandardMaterial({ color: 0x252b34, roughness: 0.9 });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x16181c, roughness: 0.65, metalness: 0.15 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0x0d0e11, roughness: 0.95 });

  // Lower leg / tactical trouser cuff
  const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.068, 0.42, 8), pantMat);
  shin.position.set(0, -0.12, 0.16);
  shin.rotation.x = 1.25;
  group.add(shin);

  // Combat boot ankle & toe box
  const ankle = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.15, 0.16), bootMat);
  ankle.position.set(0, -0.02, -0.02);
  group.add(ankle);

  const toe = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.1, 0.2), bootMat);
  toe.position.set(0, -0.04, -0.15);
  group.add(toe);

  // Thick treaded boot sole facing forward during front-kick!
  const sole = new THREE.Mesh(new THREE.BoxGeometry(0.142, 0.036, 0.34), soleMat);
  sole.position.set(0, -0.095, -0.09);
  group.add(sole);

  group.visible = false;
  return group;
}

function buildMuzzleFlashGroup() {
  const group = new THREE.Group();
  const coreMat = new THREE.MeshBasicMaterial({
    color: 0xfff3cc,
    transparent: true,
    opacity: 0.96,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffa63b,
    transparent: true,
    opacity: 0.85,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), coreMat);
  group.add(core);

  // Crossed muzzle star blades
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.065), flameMat);
    blade.rotation.z = (i * Math.PI) / 3;
    group.add(blade);
  }

  const forwardCone = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 7), flameMat);
  forwardCone.rotation.x = -Math.PI / 2;
  forwardCone.position.z = -0.11;
  group.add(forwardCone);

  return group;
}

export class WeaponSystem {
  constructor(camera, scene, audio) {
    this.camera = camera;
    this.scene = scene;
    this.audio = audio;

    this.state = {
      rifle: {
        mag: WEAPON_CONFIGS.rifle.magSize,
        reserve: WEAPON_CONFIGS.rifle.startReserve,
      },
      shotgun: {
        mag: WEAPON_CONFIGS.shotgun.magSize,
        reserve: WEAPON_CONFIGS.shotgun.startReserve,
      },
      knife: {
        mag: 0,
        reserve: 0,
      },
    };

    this.currentId = "rifle";
    this.fireCooldown = 0;
    this.isTriggerHeld = false;
    this.isAiming = false;

    this.reloading = false;
    this.reloadTimer = 0;

    // Knife slash & Boot kick animation state
    this.slashTimer = 0;
    this.slashDir = 1;
    this.kickCooldown = 0;
    this.kickAnimTimer = 0;

    // Viewmodel container attached to camera
    this.holder = new THREE.Group();
    this.camera.add(this.holder);

    this.meshes = {
      rifle: buildRifleMesh(),
      shotgun: buildShotgunMesh(),
      knife: buildKnifeMesh(),
    };
    this.holder.add(this.meshes.rifle);
    this.holder.add(this.meshes.shotgun);
    this.holder.add(this.meshes.knife);

    // Translucent steel slash arc flash in front of camera
    const slashArcGeo = new THREE.RingGeometry(0.24, 0.31, 14, 1, -0.95, 1.9);
    const slashArcMat = new THREE.MeshBasicMaterial({
      color: 0xe6f2ff,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.slashArc = new THREE.Mesh(slashArcGeo, slashArcMat);
    this.slashArc.position.set(0, -0.02, -0.52);
    this.slashArc.visible = false;
    this.camera.add(this.slashArc);

    // 3D Tactical Boot for [Q] Kick attached to camera
    this.bootMesh = buildBootMesh();
    this.bootMesh.position.set(-0.18, -0.58, -0.2);
    this.camera.add(this.bootMesh);

    // Layered star muzzle flash + dynamic light
    this.muzzleFlash = buildMuzzleFlashGroup();
    this.muzzleFlash.position.set(0, 0.02, -0.68);
    this.muzzleFlash.visible = false;
    this.holder.add(this.muzzleFlash);

    this.muzzleLight = new THREE.PointLight(0xffb44c, 0, 16, 1.7);
    this.muzzleLight.position.set(0, 0.02, -0.68);
    this.holder.add(this.muzzleLight);
    this.muzzleTimer = 0;

    // Tactical Red Laser Sight (world-space beam + impact dot)
    const laserPositions = new Float32Array(6);
    const laserGeo = new THREE.BufferGeometry();
    laserGeo.setAttribute("position", new THREE.BufferAttribute(laserPositions, 3));
    const laserMat = new THREE.LineBasicMaterial({
      color: 0xff2438,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.laserLine = new THREE.Line(laserGeo, laserMat);
    this.laserLine.frustumCulled = false;
    this.scene.add(this.laserLine);

    this.laserDot = new THREE.Mesh(
      new THREE.SphereGeometry(0.032, 8, 8),
      new THREE.MeshBasicMaterial({
        color: 0xff2b3e,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    this.laserDot.visible = false;
    this.scene.add(this.laserDot);

    // Procedural animation values
    this.kickZ = 0;
    this.kickRotX = 0;
    this.swayX = 0;
    this.swayY = 0;

    // Shared geometries & textures for VFX pools
    this.tracers = [];
    this.particles = [];
    this.shells = [];
    this.smokePuffs = [];
    this.bulletHoles = [];

    this.particleGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    this.smokeGeo = new THREE.SphereGeometry(0.06, 6, 5);
    this.rifleShellGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.042, 6);
    this.shotgunShellGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.058, 6);
    this.brassMat = new THREE.MeshStandardMaterial({ color: 0xe2b857, roughness: 0.3, metalness: 0.85 });
    this.shotgunShellMat = new THREE.MeshStandardMaterial({ color: 0xc92a2a, roughness: 0.5, metalness: 0.2 });
    this.bulletHoleMat = new THREE.MeshBasicMaterial({
      map: createBulletHoleTexture(),
      transparent: true,
      opacity: 0.88,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    this.bulletHoleGeo = new THREE.PlaneGeometry(0.16, 0.16);
    this.particleMats = new Map();

    this._laserTargets = [];
    this._laserFrame = 0;
    this._laserEndCache = new THREE.Vector3(0, 1.5, -10);
    this._laserHasHit = false;
    this._laserHitZombie = false;

    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 90;

    // Multiplayer & world interaction hooks
    this.isClientMode = false;
    this.onLocalAction = null;
    this.onClientHit = null;
    this.onClientKick = null;
    this.onBarrelHit = null;
    this.onCrateHit = null;
    this.onPropHit = null;

    // Roguelite Perks & Military Airdrop 15s Super Buff
    this.perks = {
      incendiary: 0,
      pierce: 0,
      headshotHeal: 0,
      killRefill: 0,
      shockwaveKick: 0,
      reloadSpeed: 0,
      katanaFury: 0,
    };
    this.superBuff = null;

    this.switchWeapon("rifle", true);
  }

  get config() {
    return WEAPON_CONFIGS[this.currentId];
  }

  get ammo() {
    return this.state[this.currentId];
  }

  setLaserVisible(visible) {
    this.laserLine.visible = visible;
    if (!visible) this.laserDot.visible = false;
  }

  reset() {
    this.state.rifle.mag = WEAPON_CONFIGS.rifle.magSize;
    this.state.rifle.reserve = WEAPON_CONFIGS.rifle.startReserve;
    this.state.shotgun.mag = WEAPON_CONFIGS.shotgun.magSize;
    this.state.shotgun.reserve = WEAPON_CONFIGS.shotgun.startReserve;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.slashTimer = 0;
    this.kickCooldown = 0;
    this.kickAnimTimer = 0;
    this.bootMesh.visible = false;
    this.slashArc.visible = false;
    this.isTriggerHeld = false;
    this.isAiming = false;
    this.perks = {
      incendiary: 0,
      pierce: 0,
      headshotHeal: 0,
      killRefill: 0,
      shockwaveKick: 0,
      reloadSpeed: 0,
      katanaFury: 0,
    };
    this.superBuff = null;
    this.switchWeapon("rifle", true);

    for (const t of this.tracers) {
      this.scene.remove(t.line);
      t.line.geometry.dispose();
      t.line.material.dispose();
    }
    for (const p of this.particles) this.scene.remove(p.mesh);
    for (const s of this.shells) this.scene.remove(s.mesh);
    for (const sm of this.smokePuffs) {
      this.scene.remove(sm.mesh);
      sm.mesh.material.dispose();
    }
    for (const h of this.bulletHoles) this.scene.remove(h.mesh);
    this.tracers.length = 0;
    this.particles.length = 0;
    this.shells.length = 0;
    this.smokePuffs.length = 0;
    this.bulletHoles.length = 0;
  }

  switchWeapon(id, silent = false) {
    if (!WEAPON_CONFIGS[id] || (id === this.currentId && !silent)) return;
    this.currentId = id;
    this.reloading = false;
    this.reloadTimer = 0;
    this.slashTimer = 0;
    this.fireCooldown = 0.2;
    this.meshes.rifle.visible = id === "rifle";
    this.meshes.shotgun.visible = id === "shotgun";
    this.meshes.knife.visible = id === "knife";
    this.holder.position.copy(this.config.hipPos);
    if (id === "knife") this.setLaserVisible(false);
    if (!silent) this.audio.playReload("start");
  }

  addAmmo(rifleAmount = 30, shotgunAmount = 6) {
    this.state.rifle.reserve = Math.min(
      WEAPON_CONFIGS.rifle.maxReserve,
      this.state.rifle.reserve + rifleAmount
    );
    this.state.shotgun.reserve = Math.min(
      WEAPON_CONFIGS.shotgun.maxReserve,
      this.state.shotgun.reserve + shotgunAmount
    );
  }

  addMouseSway(dx, dy) {
    this.swayX = THREE.MathUtils.clamp(this.swayX - dx * 0.00018, -0.045, 0.045);
    this.swayY = THREE.MathUtils.clamp(this.swayY + dy * 0.00018, -0.035, 0.035);
  }

  activateSuperBuff(kind, label, duration = 15) {
    this.superBuff = { kind, label, timer: duration, maxTimer: duration };
    if (kind === "infinite_ammo") {
      this.state.rifle.mag = WEAPON_CONFIGS.rifle.magSize;
      this.state.shotgun.mag = WEAPON_CONFIGS.shotgun.magSize;
      this.reloading = false;
      this.reloadTimer = 0;
    }
  }

  applyPerk(perkId) {
    if (perkId in this.perks) {
      this.perks[perkId] += 1;
    }
    if (perkId === "reloadSpeed") {
      this.addAmmo(60, 14);
    }
  }

  refillAmmoOnKill() {
    if (!this.perks.killRefill || this.config.isMelee) return;
    const cfg = this.config;
    const st = this.ammo;
    const addMag = this.currentId === "shotgun" ? this.perks.killRefill : this.perks.killRefill * 4;
    st.mag = Math.min(cfg.magSize, st.mag + addMag);
    st.reserve = Math.min(cfg.maxReserve, st.reserve + addMag);
  }

  startReload() {
    if (this.reloading || this.config.isMelee) return;
    const cfg = this.config;
    const st = this.ammo;
    if (st.mag >= cfg.magSize || st.reserve <= 0) return;

    this.reloading = true;
    const speedMul = 1 + this.perks.reloadSpeed * 0.28;
    this.reloadTimer = cfg.reloadTime / speedMul;
    this.audio.playReload("start");
  }

  tryKick(player, zombieManager, onKickCallback) {
    if (this.kickCooldown > 0 || player.downed) return false;
    this.kickCooldown = 0.72;
    this.kickAnimTimer = 0.36;
    this.bootMesh.visible = true;

    player.addRecoil(0.045, 0.01);

    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(this.camera.quaternion);
    if (this.onLocalAction) {
      this.onLocalAction({ kind: "kick", weapon: this.currentId });
    }

    if (this.isClientMode) {
      this.audio.playKick(true);
      if (this.onClientKick) {
        this.onClientKick({
          origin: [
            Number(player.position.x.toFixed(2)),
            Number(player.position.y.toFixed(2)),
            Number(player.position.z.toFixed(2)),
          ],
          fwd: [
            Number(forward.x.toFixed(3)),
            Number(forward.y.toFixed(3)),
            Number(forward.z.toFixed(3)),
          ],
        });
      }
      return true;
    }

    const kicked = zombieManager.kickZombiesInCone(
      player.position,
      forward,
      2.9,
      0.48,
      this.perks.shockwaveKick || 0
    );

    this.audio.playKick(kicked.length > 0);
    if (kicked.length > 0) {
      player.addDamageShake(0.045);
      if (onKickCallback) onKickCallback(kicked);
    }
    return true;
  }

  _tryKnifeSlash(player, zombieManager, worldMeshes, onHitCallback) {
    const cfg = this.config;
    const furyLvl = this.perks.katanaFury || 0;
    this.fireCooldown = cfg.fireRate / (1 + furyLvl * 0.2);
    this.slashTimer = 0.26;
    this.slashDir *= -1;

    this.slashArc.visible = true;
    this.slashArc.rotation.z = this.slashDir > 0 ? -0.45 : Math.PI + 0.45;
    this.slashArc.material.opacity = 0.72;

    player.addRecoil(cfg.recoilPitch, cfg.recoilYaw);
    this.camera.updateMatrixWorld(true);
    if (this.onLocalAction) {
      this.onLocalAction({ kind: "slash", weapon: "knife" });
    }

    // Cast 5 fan rays across the diagonal blade arc so slashing feels wide & crisp
    const zMeshes = zombieManager.getHitMeshes();
    const prevFar = this.raycaster.far;
    this.raycaster.far = cfg.range;

    const offsets = [
      [0, 0],
      [-0.14 * this.slashDir, 0.08],
      [0.14 * this.slashDir, -0.08],
      [-0.24 * this.slashDir, 0.14],
      [0.24 * this.slashDir, -0.14],
    ];

    const hitZombies = new Set();
    let anyFleshHit = false;
    let anyHeadshot = false;
    let sparkSpawned = false;

    for (const [ox, oy] of offsets) {
      this.raycaster.setFromCamera(new THREE.Vector2(ox, oy), this.camera);
      const zHits = this.raycaster.intersectObjects(zMeshes, false);

      if (zHits.length > 0) {
        const hit = zHits[0];
        const zInfo = hit.object.userData;
        if (zInfo && zInfo.ambientRat && zInfo.ambientRat.alive) {
          zombieManager.killAmbientRat(zInfo.ambientRat, this.raycaster.ray.direction);
          this._spawnParticles(hit.point, 0x990b15, 7, 0.9);
          anyFleshHit = true;
        } else if (zInfo && zInfo.zombie && !hitZombies.has(zInfo.zombie)) {
          hitZombies.add(zInfo.zombie);
          const z = zInfo.zombie;
          const part = zInfo.part || "body";
          const isHead = part === "head";
          const dmg = Math.round(cfg.damage * (1 + (this.perks.katanaFury || 0) * 0.35) * (isHead ? cfg.headshotMult : 1));
          const dir = this.raycaster.ray.direction.clone();

          if (this.isClientMode) {
            if (this.onClientHit) {
              this.onClientHit({
                zId: z.id,
                dmg,
                part,
                isSlash: true,
                dir: [dir.x, dir.y, dir.z],
                pt: [hit.point.x, hit.point.y, hit.point.z],
                normal: hit.face ? [hit.face.normal.x, hit.face.normal.y, hit.face.normal.z] : [0, 0, 1],
              });
            }
            const splashColor = isHead ? 0xff1e34 : z.bloodColor || 0x99111b;
            this._spawnParticles(hit.point, splashColor, isHead ? 16 : 10, 1.2);
            anyFleshHit = true;
            if (isHead) anyHeadshot = true;
            if (onHitCallback) {
              onHitCallback({
                zombie: z,
                totalDamage: dmg,
                isHeadshot: isHead,
                killed: false,
                headExploded: false,
                severedParts: [],
                splashKills: [],
                hitPoint: hit.point.clone(),
                clientPredicted: true,
              });
            }
          } else {
            const result = zombieManager.damageZombie(
              z,
              dmg,
              part,
              dir,
              { object: hit.object, point: hit.point, face: hit.face },
              false,
              true
            );
            if (this.superBuff && this.superBuff.kind === "flame_burst" && z.alive) {
              zombieManager.igniteZombie(z, 4.5, 28);
            }

            const splashColor = isHead ? 0xff1e34 : z.bloodColor || 0x99111b;
            this._spawnParticles(hit.point, splashColor, isHead ? 18 : 11, 1.2);
            anyFleshHit = true;
            if (isHead) anyHeadshot = true;

            if (onHitCallback) {
              onHitCallback({
                zombie: z,
                totalDamage: result.appliedDamage != null ? result.appliedDamage : dmg,
                isHeadshot: isHead,
                killed: result.killed,
                headExploded: result.headExploded,
                severedParts: result.severedPart ? [result.severedPart] : [],
                splashKills: result.splashKills || [],
                hitPoint: hit.point.clone(),
              });
            }
          }
        }
      } else if (!sparkSpawned && ox === 0 && oy === 0) {
        const wHits = this.raycaster.intersectObjects(worldMeshes, false);
        const wHit = wHits.find((h) => h.object.visible !== false);
        if (wHit) {
          const ud = wHit.object.userData;
          if (ud && ud.supplyCrate && ud.supplyCrate.alive) {
            this._spawnParticles(wHit.point, 0x9c7444, 10, 1.15);
            if (this.onCrateHit) this.onCrateHit(ud.supplyCrate, cfg.damage, wHit.point.clone());
          } else if (ud && ud.destructibleProp && ud.destructibleProp.alive) {
            this._spawnParticles(wHit.point, ud.destructibleProp.sparkColor || 0x9c7444, 10, 1.15);
            if (this.onPropHit) this.onPropHit(ud.destructibleProp, cfg.damage, wHit.point.clone());
          } else if (ud && ud.barrel && ud.barrel.alive) {
            this._spawnParticles(wHit.point, 0xff9f2e, 10, 1.25);
            if (this.onBarrelHit) this.onBarrelHit(ud.barrel, cfg.damage, wHit.point.clone());
          } else {
            this._spawnParticles(wHit.point, 0xffd680, 6, 0.9);
          }
          sparkSpawned = true;
        }
      }
    }

    this.raycaster.far = prevFar;
    this.audio.playKnifeSlash(anyFleshHit);
    if (anyFleshHit) this.audio.playHit(anyHeadshot);
    return true;
  }

  tryFire(player, zombieManager, worldMeshes, onHitCallback) {
    if (this.reloading || this.fireCooldown > 0 || player.downed) return false;

    const cfg = this.config;
    if (cfg.isMelee) {
      return this._tryKnifeSlash(player, zombieManager, worldMeshes, onHitCallback);
    }

    const st = this.ammo;
    const isInfinite = this.superBuff && this.superBuff.kind === "infinite_ammo";
    const isPlasma = this.superBuff && this.superBuff.kind === "plasma_pierce";
    const isFlame = this.superBuff && this.superBuff.kind === "flame_burst";

    if (!isInfinite && st.mag <= 0) {
      this.fireCooldown = 0.25;
      this.audio.playEmptyClick();
      if (st.reserve > 0) this.startReload();
      return false;
    }

    if (!isInfinite) st.mag -= 1;
    this.fireCooldown = cfg.fireRate * (isInfinite ? 0.72 : 1.0);
    this.audio.playShot(cfg.id);

    // Visual recoil & muzzle flash
    this.kickZ = cfg.id === "shotgun" ? 0.14 : 0.065;
    this.kickRotX = cfg.id === "shotgun" ? 0.24 : 0.095;
    this.muzzleTimer = 0.06;
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI * 2;
    this.muzzleFlash.scale.setScalar(cfg.id === "shotgun" ? 1.55 : 1.0);
    this.muzzleLight.intensity = cfg.id === "shotgun" ? 30 : 18;

    player.addRecoil(cfg.recoilPitch, cfg.recoilYaw);

    // Compute world muzzle origin & eject port (sync camera matrix first so there is zero frame lag)
    this.camera.updateMatrixWorld(true);
    const muzzleWorld = new THREE.Vector3(0, 0.02, -0.68);
    this.holder.localToWorld(muzzleWorld);

    this._spawnShellCasing(cfg.id);
    this._spawnMuzzleSmoke(muzzleWorld, cfg.id === "shotgun" ? 3 : 1);

    const spreadBase = this.isAiming ? cfg.spreadAds : cfg.spreadHip;
    const spread = spreadBase * (1 + player.moveSpeedRatio * 0.55);

    const zombieHitMeshes = zombieManager.getHitMeshes();
    const allTargets = [...zombieHitMeshes, ...worldMeshes];

    let anyHit = false;
    let anyHeadshot = false;
    let firstTracerEnd = null;

    // Aggregate per-zombie damage for shotgun pellets so floating numbers are crisp
    const hitSummary = new Map();

    for (let p = 0; p < cfg.pellets; p++) {
      const ndcX = (Math.random() - 0.5) * spread * 2;
      const ndcY = (Math.random() - 0.5) * spread * 2;

      this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
      const hits = this.raycaster.intersectObjects(allTargets, false);

      const maxPierce =
        (cfg.id === "rifle" ? 1 + (this.perks.pierce || 0) * 2 : 1) + (isPlasma ? 4 : 0);
      const shouldBurn = (cfg.id === "shotgun" && (this.perks.incendiary || 0) > 0) || isFlame;
      const dmgMult = isPlasma ? 1.48 : isFlame ? 1.22 : 1.0;
      const hitZombiesThisRay = new Set();
      let endPoint = null;
      let zombiesPierced = 0;

      for (let hi = 0; hi < hits.length; hi++) {
        const hit = hits[hi];
        if (hit.object.visible === false) continue;
        const zInfo = hit.object.userData;

        if (zInfo && zInfo.ambientRat && zInfo.ambientRat.alive) {
          zombieManager.killAmbientRat(zInfo.ambientRat, this.raycaster.ray.direction);
          this._spawnParticles(hit.point, 0x990b15, 7, 0.9);
          endPoint = hit.point;
          break;
        } else if (zInfo && zInfo.barrel && zInfo.barrel.alive) {
          this._spawnParticles(hit.point, 0xff9f2e, 10, 1.3);
          anyHit = true;
          if (this.onBarrelHit) {
            this.onBarrelHit(zInfo.barrel, Math.round(cfg.damage * dmgMult), hit.point.clone());
          }
          endPoint = hit.point;
          break;
        } else if (zInfo && zInfo.supplyCrate && zInfo.supplyCrate.alive) {
          this._spawnParticles(hit.point, 0x9c7444, 9, 1.1);
          anyHit = true;
          if (this.onCrateHit) {
            this.onCrateHit(zInfo.supplyCrate, Math.round(cfg.damage * dmgMult), hit.point.clone());
          }
          endPoint = hit.point;
          break;
        } else if (zInfo && zInfo.destructibleProp && zInfo.destructibleProp.alive) {
          this._spawnParticles(hit.point, zInfo.destructibleProp.sparkColor || 0x9c7444, 9, 1.1);
          anyHit = true;
          if (this.onPropHit) {
            this.onPropHit(zInfo.destructibleProp, Math.round(cfg.damage * dmgMult), hit.point.clone());
          }
          endPoint = hit.point;
          break;
        } else if (zInfo && zInfo.zombie) {
          const z = zInfo.zombie;
          if (hitZombiesThisRay.has(z) || !z.alive) continue;
          hitZombiesThisRay.add(z);
          zombiesPierced += 1;
          endPoint = hit.point;

          const part = zInfo.part || "body";
          const isHead = part === "head";
          const dmg = Math.round(cfg.damage * dmgMult * (isHead ? cfg.headshotMult : 1));
          const dir = this.raycaster.ray.direction.clone();

          let result = { killed: false, headExploded: false, severedPart: null, splashKills: [] };
          if (this.isClientMode) {
            if (this.onClientHit) {
              this.onClientHit({
                zId: z.id,
                dmg,
                part,
                isSlash: false,
                dir: [dir.x, dir.y, dir.z],
                pt: [hit.point.x, hit.point.y, hit.point.z],
                normal: hit.face ? [hit.face.normal.x, hit.face.normal.y, hit.face.normal.z] : [0, 0, 1],
              });
            }
          } else {
            result = zombieManager.damageZombie(z, dmg, part, dir, {
              object: hit.object,
              point: hit.point,
              face: hit.face,
            });
            if (shouldBurn && z.alive) {
              const incLvl = this.perks.incendiary || 0;
              zombieManager.igniteZombie(z, isFlame ? 5.0 : 3.8 + incLvl * 1.1, isFlame ? 32 : 16 + incLvl * 11);
            }
          }

          const splashColor = shouldBurn ? 0xff7b22 : isPlasma ? 0x45f3ff : isHead ? 0xff1e34 : z.bloodColor || 0x99111b;
          this._spawnParticles(hit.point, splashColor, isHead ? 18 : 8, isHead ? 1.45 : 1.0);

          anyHit = true;
          if (isHead) anyHeadshot = true;

          const shownDmg = result.appliedDamage != null ? result.appliedDamage : dmg;
          const prev = hitSummary.get(z) || {
            zombie: z,
            totalDamage: 0,
            isHeadshot: false,
            killed: false,
            headExploded: false,
            severedParts: [],
            splashKills: [],
            hitPoint: hit.point.clone(),
            clientPredicted: this.isClientMode,
          };
          prev.totalDamage += shownDmg;
          prev.isHeadshot = prev.isHeadshot || isHead;
          prev.killed = prev.killed || result.killed;
          prev.headExploded = prev.headExploded || result.headExploded;
          if (result.severedPart) prev.severedParts.push(result.severedPart);
          if (result.splashKills && result.splashKills.length > 0) {
            prev.splashKills.push(...result.splashKills);
          }
          hitSummary.set(z, prev);

          if (zombiesPierced >= maxPierce) break;
        } else {
          this._spawnParticles(hit.point, isPlasma ? 0x45f3ff : 0xffcc55, 6, 1.1);
          this._spawnBulletHole(hit);
          endPoint = hit.point;
          break;
        }
      }

      if (!endPoint) {
        endPoint = this.raycaster.ray.origin
          .clone()
          .addScaledVector(this.raycaster.ray.direction, 55);
      }

      if (!firstTracerEnd) firstTracerEnd = endPoint;
      const tracerColor = isPlasma ? 0x45f3ff : shouldBurn ? 0xff621a : isInfinite ? 0xffef6b : null;
      this._spawnTracer(muzzleWorld, endPoint, cfg.id === "shotgun", tracerColor);
    }

    if (this.onLocalAction && firstTracerEnd) {
      this.onLocalAction({
        kind: "shot",
        weapon: cfg.id,
        end: [
          Number(firstTracerEnd.x.toFixed(2)),
          Number(firstTracerEnd.y.toFixed(2)),
          Number(firstTracerEnd.z.toFixed(2)),
        ],
      });
    }

    if (onHitCallback) {
      for (const entry of hitSummary.values()) {
        onHitCallback(entry);
      }
    }

    if (anyHit) {
      this.audio.playHit(anyHeadshot);
    }

    if (st.mag === 0 && st.reserve > 0) {
      this.startReload();
    }

    return true;
  }

  _spawnShellCasing(weaponId) {
    const isShotgun = weaponId === "shotgun";
    const mesh = new THREE.Mesh(
      isShotgun ? this.shotgunShellGeo : this.rifleShellGeo,
      isShotgun ? this.shotgunShellMat : this.brassMat
    );

    const origin = this.config.ejectOrigin.clone();
    this.holder.localToWorld(origin);
    mesh.position.copy(origin);
    mesh.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    this.scene.add(mesh);

    // Eject to camera's right + slightly up & back
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(this.camera.quaternion);
    const up = new THREE.Vector3(0, 1, 0).applyQuaternion(this.camera.quaternion);
    const vel = right
      .multiplyScalar(1.8 + Math.random() * 1.1)
      .addScaledVector(up, 1.3 + Math.random() * 0.7);

    this.shells.push({
      mesh,
      vel,
      spin: new THREE.Vector3(
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18,
        (Math.random() - 0.5) * 18
      ),
      life: 2.8,
      bounced: false,
    });

    if (this.shells.length > 20) {
      const old = this.shells.shift();
      this.scene.remove(old.mesh);
    }
  }

  _spawnMuzzleSmoke(origin, count = 1) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xbec7d4,
        transparent: true,
        opacity: 0.34,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(this.smokeGeo, mat);
      mesh.position.copy(origin);
      mesh.position.x += (Math.random() - 0.5) * 0.05;
      mesh.position.y += (Math.random() - 0.5) * 0.05;
      this.scene.add(mesh);

      this.smokePuffs.push({
        mesh,
        vel: new THREE.Vector3(
          (Math.random() - 0.5) * 0.35,
          0.65 + Math.random() * 0.45,
          (Math.random() - 0.5) * 0.35
        ),
        life: 0.48 + Math.random() * 0.22,
        maxLife: 0.7,
      });
    }
  }

  _spawnBulletHole(hit) {
    if (!hit.face) return;
    const normal = hit.face.normal.clone().transformDirection(hit.object.matrixWorld).normalize();
    const mesh = new THREE.Mesh(this.bulletHoleGeo, this.bulletHoleMat);
    mesh.position.copy(hit.point).addScaledVector(normal, 0.012);
    mesh.lookAt(hit.point.clone().add(normal));
    mesh.rotateZ(Math.random() * Math.PI * 2);
    this.scene.add(mesh);

    this.bulletHoles.push({ mesh, life: 18 });
    if (this.bulletHoles.length > 28) {
      const old = this.bulletHoles.shift();
      this.scene.remove(old.mesh);
    }
  }

  _spawnTracer(start, end, isPellet, colorOverride = null) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({
      color: colorOverride != null ? colorOverride : isPellet ? 0xffb347 : 0xffe29a,
      transparent: true,
      opacity: colorOverride != null ? 0.92 : 0.72,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.065, maxLife: 0.065 });
  }

  _getParticleMat(colorHex) {
    let mat = this.particleMats.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: colorHex });
      this.particleMats.set(colorHex, mat);
    }
    return mat;
  }

  _spawnParticles(point, colorHex, count, speedScale = 1.0) {
    const mat = this._getParticleMat(colorHex);
    for (let i = 0; i < count; i++) {
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(point);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 5.2 * speedScale,
        (1.2 + Math.random() * 3.8) * speedScale,
        (Math.random() - 0.5) * 5.2 * speedScale
      );
      this.particles.push({ mesh, vel, life: 0.34 + Math.random() * 0.22 });
    }
    while (this.particles.length > 60) {
      const old = this.particles.shift();
      this.scene.remove(old.mesh);
    }
  }

  _updateLaserSight(zombieManager, worldMeshes) {
    if (this.reloading || !this.holder.visible || this.config.isMelee) {
      this.setLaserVisible(false);
      return;
    }

    this.laserLine.visible = true;
    const startWorld = this.config.laserOrigin.clone();
    this.holder.localToWorld(startWorld);

    // Raycast every 2nd frame to halve per-frame raycast CPU load
    this._laserFrame = (this._laserFrame + 1) & 1;
    if (this._laserFrame === 0) {
      this.raycaster.setFromCamera(new THREE.Vector2(0, 0), this.camera);
      const zMeshes = zombieManager.getHitMeshes();
      this._laserTargets.length = 0;
      for (let i = 0; i < zMeshes.length; i++) this._laserTargets.push(zMeshes[i]);
      for (let i = 0; i < worldMeshes.length; i++) this._laserTargets.push(worldMeshes[i]);

      const hits = this.raycaster.intersectObjects(this._laserTargets, false);
      const firstVis = hits.find((h) => h.object.visible !== false);
      if (firstVis && firstVis.distance < 46) {
        this._laserEndCache.copy(firstVis.point);
        this._laserHasHit = true;
        this._laserHitZombie = !!(
          firstVis.object.userData &&
          (firstVis.object.userData.zombie ||
            firstVis.object.userData.barrel ||
            firstVis.object.userData.supplyCrate)
        );
      } else {
        this._laserEndCache
          .copy(this.raycaster.ray.origin)
          .addScaledVector(this.raycaster.ray.direction, 42);
        this._laserHasHit = false;
        this._laserHitZombie = false;
      }
    }

    this.laserDot.visible = this._laserHasHit;
    if (this._laserHasHit) {
      this.laserDot.position.copy(this._laserEndCache);
      this.laserDot.scale.setScalar(this._laserHitZombie ? 1.45 : 0.95);
    }

    const posAttr = this.laserLine.geometry.attributes.position;
    posAttr.setXYZ(0, startWorld.x, startWorld.y, startWorld.z);
    posAttr.setXYZ(1, this._laserEndCache.x, this._laserEndCache.y, this._laserEndCache.z);
    posAttr.needsUpdate = true;
  }

  update(dt, player, zombieManager, worldMeshes, onHitCallback) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);
    if (this.superBuff) {
      this.superBuff.timer -= dt;
      if (this.superBuff.timer <= 0) {
        this.superBuff = null;
      }
    }
    this.kickCooldown = Math.max(0, this.kickCooldown - dt);

    // Update 3D Boot Kick animation
    if (this.kickAnimTimer > 0) {
      this.kickAnimTimer -= dt;
      const p = 1 - Math.max(0, this.kickAnimTimer / 0.36);
      // Fast snap forward (0 -> 0.4), smooth retract (0.4 -> 1.0)
      const thrust = p < 0.4 ? p / 0.4 : 1 - (p - 0.4) / 0.6;
      this.bootMesh.position.set(
        THREE.MathUtils.lerp(-0.18, 0.02, thrust),
        THREE.MathUtils.lerp(-0.62, -0.2, thrust),
        THREE.MathUtils.lerp(-0.14, -0.68, thrust)
      );
      this.bootMesh.rotation.set(
        THREE.MathUtils.lerp(-0.4, 0.62, thrust),
        0.08 * thrust,
        -0.1 * thrust
      );
      if (this.kickAnimTimer <= 0) {
        this.bootMesh.visible = false;
      }
    }

    // Update knife slash arc flash
    if (this.slashTimer > 0) {
      this.slashTimer -= dt;
      if (this.slashArc.visible) {
        const sp = 1 - Math.max(0, this.slashTimer / 0.26);
        this.slashArc.material.opacity = Math.max(0, (1 - sp * 1.45) * 0.72);
        this.slashArc.scale.setScalar(0.85 + sp * 0.55);
        if (this.slashArc.material.opacity <= 0.01) this.slashArc.visible = false;
      }
    }

    // Reload timer
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        const cfg = this.config;
        const st = this.ammo;
        const needed = cfg.magSize - st.mag;
        const load = Math.min(needed, st.reserve);
        st.mag += load;
        st.reserve -= load;
        this.reloading = false;
        this.audio.playReload("end");
      }
    }

    // Automatic firing while trigger held
    if (this.isTriggerHeld && this.config.auto) {
      this.tryFire(player, zombieManager, worldMeshes, onHitCallback);
    }

    // Smooth ADS FOV zoom (disabled for melee knife)
    const targetFov = this.isAiming && !this.reloading && !this.config.isMelee ? 56 : 75;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, 14 * dt));
    this.camera.updateProjectionMatrix();

    // Smooth viewmodel positioning + bob + sway + reload tilt + knife slash sweep!
    const basePos = this.isAiming && !this.reloading ? this.config.adsPos : this.config.hipPos;
    const bobScale = this.isAiming ? 0.25 : 1.0;
    const bobX = Math.cos(player.bobTimer * 0.5) * 0.012 * player.moveSpeedRatio * bobScale;
    const bobY = Math.abs(Math.sin(player.bobTimer * 0.5)) * -0.014 * player.moveSpeedRatio * bobScale;

    this.kickZ = THREE.MathUtils.lerp(this.kickZ, 0, Math.min(1, 16 * dt));
    this.kickRotX = THREE.MathUtils.lerp(this.kickRotX, 0, Math.min(1, 15 * dt));
    this.swayX = THREE.MathUtils.lerp(this.swayX, 0, Math.min(1, 10 * dt));
    this.swayY = THREE.MathUtils.lerp(this.swayY, 0, Math.min(1, 10 * dt));

    let slashOffX = 0;
    let slashOffY = 0;
    let slashOffZ = 0;
    let slashRotX = 0;
    let slashRotY = 0;
    let slashRotZ = 0;
    if (this.config.isMelee && this.slashTimer > 0) {
      const p = 1 - Math.max(0, this.slashTimer / 0.26);
      const swing = Math.sin(p * Math.PI);
      const sweep = (p * 2 - 1) * this.slashDir;
      slashOffX = -0.22 - sweep * 0.26;
      slashOffY = 0.06 - sweep * 0.08 * this.slashDir;
      slashOffZ = -0.18 * swing;
      slashRotX = -0.65 * swing;
      slashRotY = sweep * 0.9;
      slashRotZ = 0.85 * this.slashDir * swing;
    }

    const reloadDip = this.reloading ? -0.11 : 0;
    const targetX = basePos.x + bobX + this.swayX + slashOffX;
    const targetY = basePos.y + bobY + this.swayY + reloadDip + slashOffY;
    const targetZ = basePos.z + this.kickZ + slashOffZ;

    const lerpRate = this.config.isMelee && this.slashTimer > 0 ? 32 : 16;
    this.holder.position.x = THREE.MathUtils.lerp(this.holder.position.x, targetX, Math.min(1, lerpRate * dt));
    this.holder.position.y = THREE.MathUtils.lerp(this.holder.position.y, targetY, Math.min(1, lerpRate * dt));
    this.holder.position.z = THREE.MathUtils.lerp(this.holder.position.z, targetZ, Math.min(1, 24 * dt));

    const targetRotX = this.kickRotX + (this.reloading ? -0.45 : 0) + slashRotX;
    const targetRotY = slashRotY;
    const targetRotZ = (this.reloading ? 0.38 : 0) + slashRotZ;
    this.holder.rotation.x = THREE.MathUtils.lerp(this.holder.rotation.x, targetRotX, Math.min(1, lerpRate * dt));
    this.holder.rotation.y = THREE.MathUtils.lerp(this.holder.rotation.y, targetRotY, Math.min(1, lerpRate * dt));
    this.holder.rotation.z = THREE.MathUtils.lerp(this.holder.rotation.z, targetRotZ, Math.min(1, lerpRate * dt));

    // Update camera & weapon world matrix before reading laser origin
    this.camera.updateMatrixWorld(true);
    this._updateLaserSight(zombieManager, worldMeshes);

    // Muzzle flash fade
    if (this.muzzleTimer > 0) {
      this.muzzleTimer -= dt;
      if (this.muzzleTimer <= 0) {
        this.muzzleFlash.visible = false;
        this.muzzleLight.intensity = 0;
      }
    }

    // Update tracers
    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        t.line.material.dispose();
        this.tracers.splice(i, 1);
      } else {
        t.line.material.opacity = (t.life / t.maxLife) * 0.72;
      }
    }

    // Update impact particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= 13.5 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        if (p.mesh.position.y < 0.03) {
          p.mesh.position.y = 0.03;
          p.vel.y *= -0.3;
          p.vel.x *= 0.6;
          p.vel.z *= 0.6;
        }
        p.mesh.scale.setScalar(Math.max(0.1, p.life * 2.1));
      }
    }

    // Update ejected shells
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const s = this.shells[i];
      s.life -= dt;
      if (s.life <= 0) {
        this.scene.remove(s.mesh);
        this.shells.splice(i, 1);
      } else {
        s.vel.y -= 14 * dt;
        s.mesh.position.addScaledVector(s.vel, dt);
        s.mesh.rotation.x += s.spin.x * dt;
        s.mesh.rotation.y += s.spin.y * dt;
        s.mesh.rotation.z += s.spin.z * dt;
        if (s.mesh.position.y <= 0.02) {
          s.mesh.position.y = 0.02;
          if (!s.bounced) {
            s.vel.y = Math.abs(s.vel.y) * 0.38;
            s.vel.x *= 0.55;
            s.vel.z *= 0.55;
            s.spin.multiplyScalar(0.4);
            s.bounced = true;
          } else {
            s.vel.set(0, 0, 0);
            s.spin.set(0, 0, 0);
          }
        }
      }
    }

    // Update muzzle smoke puffs
    for (let i = this.smokePuffs.length - 1; i >= 0; i--) {
      const sm = this.smokePuffs[i];
      sm.life -= dt;
      if (sm.life <= 0) {
        this.scene.remove(sm.mesh);
        sm.mesh.material.dispose();
        this.smokePuffs.splice(i, 1);
      } else {
        sm.mesh.position.addScaledVector(sm.vel, dt);
        const progress = 1 - sm.life / sm.maxLife;
        sm.mesh.scale.setScalar(1 + progress * 3.4);
        sm.mesh.material.opacity = Math.max(0, (1 - progress) * 0.34);
      }
    }

    // Remove old bullet holes
    for (let i = this.bulletHoles.length - 1; i >= 0; i--) {
      const h = this.bulletHoles[i];
      h.life -= dt;
      if (h.life <= 0) {
        this.scene.remove(h.mesh);
        this.bulletHoles.splice(i, 1);
      }
    }
  }

  getReloadProgress() {
    if (!this.reloading) return 0;
    return 1 - Math.max(0, this.reloadTimer / this.config.reloadTime);
  }
}
