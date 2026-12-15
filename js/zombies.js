import * as THREE from "three";
import { resolveCircleObstacles } from "./world.js";

const ZOMBIE_TYPES = {
  walker: {
    label: "行屍",
    hp: 90,
    speed: 2.55,
    damage: 14,
    attackRange: 1.55,
    attackCooldown: 1.05,
    score: 100,
    scale: 1.0,
    radius: 0.45,
    skinColor: 0x5c6e58,
    shirtColor: 0x3b3532,
    pantsColor: 0x23272e,
    eyeColor: 0x9bff4f,
  },
  runner: {
    label: "疾跑者",
    hp: 65,
    speed: 4.55,
    damage: 11,
    attackRange: 1.45,
    attackCooldown: 0.78,
    score: 140,
    scale: 0.92,
    radius: 0.4,
    skinColor: 0x6b5b59,
    shirtColor: 0x521d20,
    pantsColor: 0x1c1c21,
    eyeColor: 0xff3b4e,
  },
  brute: {
    label: "重甲巨屍",
    hp: 250,
    speed: 1.85,
    damage: 26,
    attackRange: 1.9,
    attackCooldown: 1.35,
    score: 260,
    scale: 1.32,
    radius: 0.65,
    skinColor: 0x4b5652,
    shirtColor: 0x262c36,
    pantsColor: 0x181b20,
    eyeColor: 0xffa726,
  },
};

function createZombieModel(typeCfg, zombieRef) {
  const root = new THREE.Group();
  const s = typeCfg.scale;

  const skinMat = new THREE.MeshStandardMaterial({ color: typeCfg.skinColor, roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: typeCfg.shirtColor, roughness: 0.9 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: typeCfg.pantsColor, roughness: 0.9 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: typeCfg.eyeColor });

  // Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.3), shirtMat);
  torso.position.set(0, 1.16, 0);
  torso.castShadow = true;
  torso.userData = { zombie: zombieRef, part: "body" };
  root.add(torso);

  // Head + glowing eyes
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0.04);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.38, 0.36), skinMat);
  head.castShadow = true;
  head.userData = { zombie: zombieRef, part: "head" };
  headGroup.add(head);

  const leftEye = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.045, 0.04), eyeMat);
  leftEye.position.set(-0.085, 0.03, 0.175);
  headGroup.add(leftEye);

  const rightEye = leftEye.clone();
  rightEye.position.x = 0.085;
  headGroup.add(rightEye);

  root.add(headGroup);

  // Arms reaching forward
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.37, 1.42, 0);
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), skinMat);
  leftArm.position.set(0, -0.26, 0.24);
  leftArm.rotation.x = -1.25;
  leftArm.castShadow = true;
  leftArm.userData = { zombie: zombieRef, part: "body" };
  leftArmPivot.add(leftArm);
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.37, 1.42, 0);
  const rightArm = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.16), skinMat);
  rightArm.position.set(0, -0.26, 0.24);
  rightArm.rotation.x = -1.25;
  rightArm.castShadow = true;
  rightArm.userData = { zombie: zombieRef, part: "body" };
  rightArmPivot.add(rightArm);
  root.add(rightArmPivot);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.8, 0);
  const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), pantsMat);
  leftLeg.position.set(0, -0.4, 0);
  leftLeg.castShadow = true;
  leftLeg.userData = { zombie: zombieRef, part: "body" };
  leftLegPivot.add(leftLeg);
  root.add(leftLegPivot);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.8, 0);
  const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.8, 0.22), pantsMat);
  rightLeg.position.set(0, -0.4, 0);
  rightLeg.castShadow = true;
  rightLeg.userData = { zombie: zombieRef, part: "body" };
  rightLegPivot.add(rightLeg);
  root.add(rightLegPivot);

  root.scale.setScalar(s);

  return {
    root,
    hitMeshes: [head, torso, leftArm, rightArm, leftLeg, rightLeg],
    materials: [skinMat, shirtMat, pantsMat],
    parts: { headGroup, leftArmPivot, rightArmPivot, leftLegPivot, rightLegPivot },
  };
}

function createPickupMesh(kind) {
  const group = new THREE.Group();
  const isMed = kind === "medkit";
  const color = isMed ? 0x3ddc84 : 0xf5b942;

  const box = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.34, 0.36),
    new THREE.MeshStandardMaterial({
      color: isMed ? 0xdff7ea : 0x453c27,
      emissive: color,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    })
  );
  group.add(box);

  // Cross or stripe emblem
  const stripeMat = new THREE.MeshBasicMaterial({ color });
  const bar1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.38), stripeMat);
  group.add(bar1);
  if (isMed) {
    const bar2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.38), stripeMat);
    group.add(bar2);
  }

  const light = new THREE.PointLight(color, 3.2, 5.5, 1.8);
  light.position.y = 0.25;
  group.add(light);

  return group;
}

export class ZombieManager {
  constructor(scene, world, audio) {
    this.scene = scene;
    this.world = world;
    this.audio = audio;

    this.zombies = [];
    this.pickups = [];

    this.wave = 1;
    this.toSpawn = 0;
    this.spawnTimer = 0;
    this.waveCooldown = 0;
    this.groanTimer = 2.5;
  }

  reset() {
    for (const z of this.zombies) this.scene.remove(z.mesh);
    for (const p of this.pickups) this.scene.remove(p.mesh);
    this.zombies.length = 0;
    this.pickups.length = 0;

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
    for (const z of this.zombies) {
      if (z.alive) alive++;
    }
    return alive;
  }

  getHitMeshes() {
    const list = [];
    for (const z of this.zombies) {
      if (z.alive) {
        for (const m of z.hitMeshes) list.push(m);
      }
    }
    return list;
  }

  _pickTypeForWave() {
    const r = Math.random();
    if (this.wave >= 3 && r < Math.min(0.24, 0.08 + this.wave * 0.03)) return "brute";
    if (this.wave >= 2 && r < Math.min(0.55, 0.25 + this.wave * 0.05)) return "runner";
    return "walker";
  }

  _spawnOne(playerPos) {
    // Pick a spawn point sufficiently far from player
    const candidates = this.world.spawnPoints.filter(
      (pt) => pt.distanceToSquared(playerPos) > 16 * 16
    );
    const pool = candidates.length > 0 ? candidates : this.world.spawnPoints;
    const base = pool[Math.floor(Math.random() * pool.length)];

    const typeKey = this._pickTypeForWave();
    const cfg = ZOMBIE_TYPES[typeKey];

    const hpScale = 1 + (this.wave - 1) * 0.1;
    const speedScale = 1 + Math.min(0.35, (this.wave - 1) * 0.04);

    const zombie = {
      type: typeKey,
      label: cfg.label,
      hp: Math.round(cfg.hp * hpScale),
      maxHp: Math.round(cfg.hp * hpScale),
      speed: cfg.speed * speedScale * (0.92 + Math.random() * 0.16),
      damage: cfg.damage,
      attackRange: cfg.attackRange,
      attackCooldown: cfg.attackCooldown,
      attackTimer: 0.4,
      score: cfg.score,
      radius: cfg.radius,
      alive: true,
      deathTimer: 0,
      hitFlash: 0,
      animTime: Math.random() * Math.PI * 2,
      knockback: new THREE.Vector3(),
      position: new THREE.Vector3(
        base.x + (Math.random() - 0.5) * 3.5,
        0,
        base.z + (Math.random() - 0.5) * 3.5
      ),
      mesh: null,
      hitMeshes: [],
      materials: [],
      parts: null,
    };

    const built = createZombieModel(cfg, zombie);
    zombie.mesh = built.root;
    zombie.hitMeshes = built.hitMeshes;
    zombie.materials = built.materials;
    zombie.parts = built.parts;
    zombie.mesh.position.copy(zombie.position);

    this.scene.add(zombie.mesh);
    this.zombies.push(zombie);
  }

  damageZombie(zombie, amount, isHeadshot, hitDir) {
    if (!zombie.alive) return { killed: false };

    zombie.hp -= amount;
    zombie.hitFlash = 0.12;
    zombie.knockback.addScaledVector(hitDir, isHeadshot ? 2.4 : 1.35);
    zombie.knockback.y = 0;

    if (zombie.hp <= 0) {
      zombie.alive = false;
      zombie.deathTimer = 1.6;
      this._maybeSpawnPickup(zombie.position);
      return { killed: true };
    }
    return { killed: false };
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

  update(dt, elapsed, player, weapon, callbacks) {
    // Spawn cadence
    if (this.toSpawn > 0) {
      const maxConcurrent = Math.min(28, 10 + this.wave * 3);
      const currentAlive = this.zombies.reduce((acc, z) => acc + (z.alive ? 1 : 0), 0);
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && currentAlive < maxConcurrent) {
        this._spawnOne(player.position);
        this.toSpawn -= 1;
        this.spawnTimer = Math.max(0.32, 1.25 - this.wave * 0.08);
      }
    } else {
      // Check if wave cleared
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

    // Periodic zombie ambient groans
    this.groanTimer -= dt;
    if (this.groanTimer <= 0 && this.zombies.some((z) => z.alive)) {
      this.audio.playZombieGroan();
      this.groanTimer = 2.6 + Math.random() * 3.4;
    }

    const playerFlat = new THREE.Vector3(player.position.x, 0, player.position.z);

    // Update each zombie
    for (let i = this.zombies.length - 1; i >= 0; i--) {
      const z = this.zombies[i];

      if (!z.alive) {
        z.deathTimer -= dt;
        // Fall backward into the ground
        z.mesh.rotation.x = THREE.MathUtils.lerp(z.mesh.rotation.x, -Math.PI / 2, Math.min(1, 8 * dt));
        z.mesh.position.y = Math.max(-0.35, z.mesh.position.y - 0.18 * dt);
        if (z.deathTimer <= 0) {
          this.scene.remove(z.mesh);
          this.zombies.splice(i, 1);
        }
        continue;
      }

      // Hit flash decay
      if (z.hitFlash > 0) {
        z.hitFlash -= dt;
        const em = z.hitFlash > 0 ? 0x661111 : 0x000000;
        for (const m of z.materials) m.emissive.setHex(em);
      }

      // Direction toward player
      const toPlayer = new THREE.Vector3().subVectors(playerFlat, z.position);
      const dist = toPlayer.length();
      if (dist > 0.001) toPlayer.divideScalar(dist);

      // Separation force so zombies fan out instead of stacking
      const sep = new THREE.Vector3();
      for (let j = 0; j < this.zombies.length; j++) {
        if (i === j) continue;
        const other = this.zombies[j];
        if (!other.alive) continue;
        const dx = z.position.x - other.position.x;
        const dz = z.position.z - other.position.z;
        const minDist = z.radius + other.radius + 0.25;
        const dSq = dx * dx + dz * dz;
        if (dSq > 1e-5 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const force = (minDist - d) / minDist;
          sep.x += (dx / d) * force * 2.4;
          sep.z += (dz / d) * force * 2.4;
        }
      }

      // Move toward player if outside attack range
      if (dist > z.attackRange - 0.15) {
        z.position.x += (toPlayer.x * z.speed + sep.x + z.knockback.x) * dt;
        z.position.z += (toPlayer.z * z.speed + sep.z + z.knockback.z) * dt;
      } else {
        z.position.x += (sep.x * 0.4 + z.knockback.x) * dt;
        z.position.z += (sep.z * 0.4 + z.knockback.z) * dt;
      }

      z.knockback.multiplyScalar(Math.max(0, 1 - 10 * dt));
      resolveCircleObstacles(z.position, z.radius, this.world.obstacles);

      // Update mesh transform & limb animation
      z.mesh.position.set(z.position.x, 0, z.position.z);
      const targetAngle = Math.atan2(playerFlat.x - z.position.x, playerFlat.z - z.position.z);
      z.mesh.rotation.y = targetAngle;

      z.animTime += dt * z.speed * 2.7;
      const swing = Math.sin(z.animTime);
      z.parts.leftLegPivot.rotation.x = swing * 0.58;
      z.parts.rightLegPivot.rotation.x = -swing * 0.58;
      z.parts.leftArmPivot.rotation.x = Math.sin(z.animTime * 0.5) * 0.16;
      z.parts.rightArmPivot.rotation.x = -Math.sin(z.animTime * 0.5) * 0.16;
      z.parts.headGroup.rotation.z = Math.sin(z.animTime * 0.7) * 0.1;

      // Melee attack
      z.attackTimer -= dt;
      if (dist <= z.attackRange && z.attackTimer <= 0) {
        z.attackTimer = z.attackCooldown;
        z.parts.leftArmPivot.rotation.x = -0.6;
        z.parts.rightArmPivot.rotation.x = -0.6;
        if (callbacks.onPlayerHit) callbacks.onPlayerHit(z.damage);
      }
    }

    // Update pickups
    for (let i = this.pickups.length - 1; i >= 0; i--) {
      const p = this.pickups[i];
      p.life -= dt;
      p.mesh.rotation.y += dt * 1.8;
      p.mesh.position.y = 0.42 + Math.sin(elapsed * 3.2 + p.phase) * 0.1;

      const dx = player.position.x - p.position.x;
      const dz = player.position.z - p.position.z;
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
