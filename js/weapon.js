import * as THREE from "three";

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
  },
};

function buildRifleMesh() {
  const group = new THREE.Group();
  const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1b2028, roughness: 0.45, metalness: 0.72 });
  const gunMetal = new THREE.MeshStandardMaterial({ color: 0x2c3440, roughness: 0.5, metalness: 0.65 });
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x12151a, roughness: 0.9 });
  const redDotMat = new THREE.MeshBasicMaterial({ color: 0xff3b4e });

  // Upper & lower receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.095, 0.36), gunMetal);
  group.add(receiver);

  // Handguard + rail
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.072, 0.28), darkMetal);
  guard.position.set(0, 0.008, -0.28);
  group.add(guard);

  // Barrel + muzzle brake
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.24, 10), darkMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.012, -0.48);
  group.add(barrel);

  const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.019, 0.06, 10), gunMetal);
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, 0.012, -0.61);
  group.add(muzzle);

  // Magazine
  const mag = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.16, 0.085), darkMetal);
  mag.position.set(0, -0.11, -0.04);
  mag.rotation.x = 0.16;
  group.add(mag);

  // Pistol grip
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

  // Receiver
  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.095, 0.3), steelMat);
  group.add(receiver);

  // Heavy top barrel + under-barrel tube
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.54, 12), steelMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.024, -0.38);
  group.add(barrel);

  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 10), darkMat);
  tube.rotation.x = Math.PI / 2;
  tube.position.set(0, -0.015, -0.33);
  group.add(tube);

  // Pump forend
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.068, 0.2), woodMat);
  pump.position.set(0, -0.018, -0.3);
  group.add(pump);

  // Stock
  const stock = new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.1, 0.24), woodMat);
  stock.position.set(0, -0.03, 0.22);
  stock.rotation.x = 0.12;
  group.add(stock);

  // Front bead sight
  const bead = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x54ff9f })
  );
  bead.position.set(0, 0.052, -0.62);
  group.add(bead);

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
    };

    this.currentId = "rifle";
    this.fireCooldown = 0;
    this.isTriggerHeld = false;
    this.isAiming = false;

    this.reloading = false;
    this.reloadTimer = 0;

    // Viewmodel container attached to camera
    this.holder = new THREE.Group();
    this.camera.add(this.holder);

    this.meshes = {
      rifle: buildRifleMesh(),
      shotgun: buildShotgunMesh(),
    };
    this.holder.add(this.meshes.rifle);
    this.holder.add(this.meshes.shotgun);

    // Muzzle flash mesh & dynamic light
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffd27d,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    this.muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.075, 0), flashMat);
    this.muzzleFlash.position.set(0, 0.02, -0.68);
    this.muzzleFlash.visible = false;
    this.holder.add(this.muzzleFlash);

    this.muzzleLight = new THREE.PointLight(0xffb44c, 0, 14, 1.8);
    this.muzzleLight.position.set(0, 0.02, -0.68);
    this.holder.add(this.muzzleLight);
    this.muzzleTimer = 0;

    // Procedural animation values
    this.kickZ = 0;
    this.kickRotX = 0;
    this.swayX = 0;
    this.swayY = 0;

    // Active tracers and impact particles
    this.tracers = [];
    this.particles = [];
    this.particleGeo = new THREE.BoxGeometry(0.055, 0.055, 0.055);
    this.raycaster = new THREE.Raycaster();
    this.raycaster.far = 90;

    this.switchWeapon("rifle", true);
  }

  get config() {
    return WEAPON_CONFIGS[this.currentId];
  }

  get ammo() {
    return this.state[this.currentId];
  }

  reset() {
    this.state.rifle.mag = WEAPON_CONFIGS.rifle.magSize;
    this.state.rifle.reserve = WEAPON_CONFIGS.rifle.startReserve;
    this.state.shotgun.mag = WEAPON_CONFIGS.shotgun.magSize;
    this.state.shotgun.reserve = WEAPON_CONFIGS.shotgun.startReserve;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0;
    this.isTriggerHeld = false;
    this.isAiming = false;
    this.switchWeapon("rifle", true);

    // Clear old tracers/particles
    for (const t of this.tracers) this.scene.remove(t.line);
    for (const p of this.particles) this.scene.remove(p.mesh);
    this.tracers.length = 0;
    this.particles.length = 0;
  }

  switchWeapon(id, silent = false) {
    if (!WEAPON_CONFIGS[id] || (id === this.currentId && !silent)) return;
    this.currentId = id;
    this.reloading = false;
    this.reloadTimer = 0;
    this.fireCooldown = 0.22;
    this.meshes.rifle.visible = id === "rifle";
    this.meshes.shotgun.visible = id === "shotgun";
    this.holder.position.copy(this.config.hipPos);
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

  startReload() {
    if (this.reloading) return;
    const cfg = this.config;
    const st = this.ammo;
    if (st.mag >= cfg.magSize || st.reserve <= 0) return;

    this.reloading = true;
    this.reloadTimer = cfg.reloadTime;
    this.audio.playReload("start");
  }

  tryFire(player, zombieManager, worldMeshes, onHitCallback) {
    if (this.reloading || this.fireCooldown > 0) return false;

    const cfg = this.config;
    const st = this.ammo;

    if (st.mag <= 0) {
      this.fireCooldown = 0.25;
      this.audio.playEmptyClick();
      if (st.reserve > 0) this.startReload();
      return false;
    }

    st.mag -= 1;
    this.fireCooldown = cfg.fireRate;
    this.audio.playShot(cfg.id);

    // Visual recoil & muzzle flash
    this.kickZ = cfg.id === "shotgun" ? 0.14 : 0.065;
    this.kickRotX = cfg.id === "shotgun" ? 0.24 : 0.095;
    this.muzzleTimer = 0.055;
    this.muzzleFlash.visible = true;
    this.muzzleFlash.rotation.z = Math.random() * Math.PI;
    this.muzzleFlash.scale.setScalar(cfg.id === "shotgun" ? 1.5 : 1.0);
    this.muzzleLight.intensity = cfg.id === "shotgun" ? 26 : 16;

    player.addRecoil(cfg.recoilPitch, cfg.recoilYaw);

    // Compute world muzzle origin for tracer lines
    const muzzleWorld = new THREE.Vector3(0, 0.02, -0.68);
    this.holder.localToWorld(muzzleWorld);

    const spreadBase = this.isAiming ? cfg.spreadAds : cfg.spreadHip;
    const spread = spreadBase * (1 + player.moveSpeedRatio * 0.55);

    const zombieHitMeshes = zombieManager.getHitMeshes();
    const allTargets = [...zombieHitMeshes, ...worldMeshes];

    let anyHit = false;
    let anyHeadshot = false;

    for (let p = 0; p < cfg.pellets; p++) {
      const ndcX = (Math.random() - 0.5) * spread * 2;
      const ndcY = (Math.random() - 0.5) * spread * 2;

      this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
      const hits = this.raycaster.intersectObjects(allTargets, false);

      let endPoint;
      if (hits.length > 0) {
        const hit = hits[0];
        endPoint = hit.point;
        const zInfo = hit.object.userData;

        if (zInfo && zInfo.zombie) {
          const isHead = zInfo.part === "head";
          const dmg = cfg.damage * (isHead ? cfg.headshotMult : 1);
          const dir = this.raycaster.ray.direction.clone();
          const result = zombieManager.damageZombie(zInfo.zombie, dmg, isHead, dir);
          this._spawnParticles(hit.point, isHead ? 0xff2233 : 0x99111b, isHead ? 10 : 6);
          anyHit = true;
          if (isHead) anyHeadshot = true;
          if (onHitCallback) onHitCallback({ isHeadshot: isHead, killed: result.killed, zombie: zInfo.zombie });
        } else {
          // Hit wall/crate/ground -> sparks
          this._spawnParticles(hit.point, 0xffcc66, 4);
        }
      } else {
        endPoint = this.raycaster.ray.origin
          .clone()
          .addScaledVector(this.raycaster.ray.direction, 55);
      }

      this._spawnTracer(muzzleWorld, endPoint, cfg.id === "shotgun");
    }

    if (anyHit) {
      this.audio.playHit(anyHeadshot);
    }

    if (st.mag === 0 && st.reserve > 0) {
      this.startReload();
    }

    return true;
  }

  _spawnTracer(start, end, isPellet) {
    const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
    const mat = new THREE.LineBasicMaterial({
      color: isPellet ? 0xffb347 : 0xffe29a,
      transparent: true,
      opacity: 0.65,
    });
    const line = new THREE.Line(geo, mat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.055, maxLife: 0.055 });
  }

  _spawnParticles(point, colorHex, count) {
    for (let i = 0; i < count; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: colorHex });
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(point);
      this.scene.add(mesh);

      const vel = new THREE.Vector3(
        (Math.random() - 0.5) * 4.5,
        1.2 + Math.random() * 3.5,
        (Math.random() - 0.5) * 4.5
      );
      this.particles.push({ mesh, vel, life: 0.32 + Math.random() * 0.18 });
    }
  }

  update(dt, player, zombieManager, worldMeshes, onHitCallback) {
    this.fireCooldown = Math.max(0, this.fireCooldown - dt);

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

    // Smooth ADS FOV zoom
    const targetFov = this.isAiming && !this.reloading ? 56 : 75;
    this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, Math.min(1, 14 * dt));
    this.camera.updateProjectionMatrix();

    // Smooth viewmodel positioning + bob + sway + reload tilt
    const basePos = this.isAiming && !this.reloading ? this.config.adsPos : this.config.hipPos;
    const bobScale = this.isAiming ? 0.25 : 1.0;
    const bobX = Math.cos(player.bobTimer * 0.5) * 0.012 * player.moveSpeedRatio * bobScale;
    const bobY = Math.abs(Math.sin(player.bobTimer * 0.5)) * -0.014 * player.moveSpeedRatio * bobScale;

    this.kickZ = THREE.MathUtils.lerp(this.kickZ, 0, Math.min(1, 16 * dt));
    this.kickRotX = THREE.MathUtils.lerp(this.kickRotX, 0, Math.min(1, 15 * dt));
    this.swayX = THREE.MathUtils.lerp(this.swayX, 0, Math.min(1, 10 * dt));
    this.swayY = THREE.MathUtils.lerp(this.swayY, 0, Math.min(1, 10 * dt));

    const reloadDip = this.reloading ? -0.11 : 0;
    const targetX = basePos.x + bobX + this.swayX;
    const targetY = basePos.y + bobY + this.swayY + reloadDip;
    const targetZ = basePos.z + this.kickZ;

    this.holder.position.x = THREE.MathUtils.lerp(this.holder.position.x, targetX, Math.min(1, 16 * dt));
    this.holder.position.y = THREE.MathUtils.lerp(this.holder.position.y, targetY, Math.min(1, 16 * dt));
    this.holder.position.z = THREE.MathUtils.lerp(this.holder.position.z, targetZ, Math.min(1, 22 * dt));

    const targetRotX = this.kickRotX + (this.reloading ? -0.45 : 0);
    const targetRotZ = this.reloading ? 0.38 : 0;
    this.holder.rotation.x = THREE.MathUtils.lerp(this.holder.rotation.x, targetRotX, Math.min(1, 16 * dt));
    this.holder.rotation.z = THREE.MathUtils.lerp(this.holder.rotation.z, targetRotZ, Math.min(1, 12 * dt));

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
        t.line.material.opacity = (t.life / t.maxLife) * 0.65;
      }
    }

    // Update impact particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        p.mesh.material.dispose();
        this.particles.splice(i, 1);
      } else {
        p.vel.y -= 12 * dt;
        p.mesh.position.addScaledVector(p.vel, dt);
        p.mesh.scale.setScalar(Math.max(0.1, p.life * 2.2));
      }
    }
  }

  getReloadProgress() {
    if (!this.reloading) return 0;
    return 1 - Math.max(0, this.reloadTimer / this.config.reloadTime);
  }
}
