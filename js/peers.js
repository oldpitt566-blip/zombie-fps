import * as THREE from "three";

const TEAM_MATS = {
  vest: new THREE.MeshStandardMaterial({ color: 0x26384d, roughness: 0.72 }),
  pants: new THREE.MeshStandardMaterial({ color: 0x1c232d, roughness: 0.85 }),
  helmet: new THREE.MeshStandardMaterial({ color: 0x233040, roughness: 0.5, metalness: 0.45 }),
  visor: new THREE.MeshBasicMaterial({ color: 0x45f3ff }),
  skin: new THREE.MeshStandardMaterial({ color: 0xcfa788, roughness: 0.8 }),
  gun: new THREE.MeshStandardMaterial({ color: 0x1a1f27, roughness: 0.45, metalness: 0.7 }),
  wood: new THREE.MeshStandardMaterial({ color: 0x57341e, roughness: 0.8 }),
  blade: new THREE.MeshStandardMaterial({ color: 0xd8e2ee, roughness: 0.2, metalness: 0.9 }),
  flashCone: new THREE.MeshBasicMaterial({
    color: 0xfff2cc,
    transparent: true,
    opacity: 0.13,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  }),
  muzzleFlash: new THREE.MeshBasicMaterial({
    color: 0xffd27d,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }),
};

function createNameTagSprite(name) {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 76;
  const ctx = canvas.getContext("2d");
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;

  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(1.45, 0.43, 1);

  function redraw(displayName, hp, downed, reviveProgress = 0) {
    ctx.clearRect(0, 0, 256, 76);

    // Pill background
    ctx.fillStyle = downed ? "rgba(120, 25, 10, 0.84)" : "rgba(8, 16, 26, 0.76)";
    ctx.fillRect(14, 6, 228, 60);
    ctx.strokeStyle = downed ? "#ffd166" : "rgba(69, 243, 255, 0.65)";
    ctx.lineWidth = 2;
    ctx.strokeRect(14, 6, 228, 60);

    // Name text
    ctx.font = "bold 22px 'Segoe UI', 'Microsoft JhengHei', sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = downed ? "#ffe082" : "#e6faff";
    ctx.fillText(downed ? `⚠ ${displayName} [E] 救援` : displayName, 128, 34);

    // HP or Revive progress bar
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.fillRect(28, 46, 200, 10);
    if (downed && reviveProgress > 0) {
      ctx.fillStyle = "#3ddc84";
      ctx.fillRect(28, 46, 200 * Math.min(1, reviveProgress), 10);
    } else {
      const pct = Math.max(0, Math.min(1, hp / 100));
      ctx.fillStyle = pct > 0.45 ? "#3ddc84" : "#ff4757";
      ctx.fillRect(28, 46, 200 * pct, 10);
    }
    tex.needsUpdate = true;
  }

  redraw(name, 100, false, 0);
  return { sprite, redraw, tex, mat };
}

function buildRemoteSoldierMesh(name) {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Legs
  const leftLegPivot = new THREE.Group();
  leftLegPivot.position.set(-0.15, 0.84, 0);
  bodyPivot.add(leftLegPivot);
  const lLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.84, 0.22), TEAM_MATS.pants);
  lLeg.position.y = -0.42;
  leftLegPivot.add(lLeg);

  const rightLegPivot = new THREE.Group();
  rightLegPivot.position.set(0.15, 0.84, 0);
  bodyPivot.add(rightLegPivot);
  const rLeg = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.84, 0.22), TEAM_MATS.pants);
  rLeg.position.y = -0.42;
  rightLegPivot.add(rLeg);

  // Tactical Torso
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.72, 0.32), TEAM_MATS.vest);
  torso.position.set(0, 1.2, 0);
  bodyPivot.add(torso);

  // Head + Cyan Tactical Visor Helmet
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.72, 0);
  bodyPivot.add(headGroup);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.32), TEAM_MATS.skin);
  headGroup.add(head);

  const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.22, 0.38), TEAM_MATS.helmet);
  helmet.position.set(0, 0.1, -0.01);
  headGroup.add(helmet);

  // Cyan visor faces -Z (player forward direction!)
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.09, 0.04), TEAM_MATS.visor);
  visor.position.set(0, 0.02, -0.17);
  headGroup.add(visor);

  // Aiming Arms + Weapons + Volumetric Flashlight Beam (faces -Z)
  const aimPivot = new THREE.Group();
  aimPivot.position.set(0, 1.4, 0);
  bodyPivot.add(aimPivot);

  const lArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.48), TEAM_MATS.vest);
  lArm.position.set(-0.28, -0.04, -0.22);
  aimPivot.add(lArm);

  const rArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.48), TEAM_MATS.vest);
  rArm.position.set(0.28, -0.04, -0.22);
  aimPivot.add(rArm);

  // Rifle mesh
  const rifle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.11, 0.68), TEAM_MATS.gun);
  rifle.position.set(0.22, -0.04, -0.48);
  aimPivot.add(rifle);

  // Shotgun mesh
  const shotgun = new THREE.Group();
  shotgun.position.set(0.22, -0.05, -0.46);
  const sgBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.72), TEAM_MATS.gun);
  const sgPump = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.08, 0.22), TEAM_MATS.wood);
  sgPump.position.set(0, -0.02, -0.1);
  shotgun.add(sgBody, sgPump);
  shotgun.visible = false;
  aimPivot.add(shotgun);

  // Knife mesh
  const knife = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.06, 0.34), TEAM_MATS.blade);
  knife.position.set(0.28, -0.04, -0.44);
  knife.visible = false;
  aimPivot.add(knife);

  // Muzzle flash
  const muzzleFlash = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), TEAM_MATS.muzzleFlash);
  muzzleFlash.position.set(0.22, -0.04, -0.88);
  muzzleFlash.visible = false;
  aimPivot.add(muzzleFlash);

  // Lightweight Volumetric Flashlight Beam Cone (zero GPU SpotLight cost!)
  const coneGeo = new THREE.ConeGeometry(1.75, 10.5, 12, 1, true);
  coneGeo.translate(0, -5.25, 0);
  coneGeo.rotateX(Math.PI / 2); // apex at origin, opens along -Z!
  const flashCone = new THREE.Mesh(coneGeo, TEAM_MATS.flashCone);
  flashCone.position.set(0.22, -0.04, -0.58);
  aimPivot.add(flashCone);

  const nameTag = createNameTagSprite(name);
  nameTag.sprite.position.set(0, 2.35, 0);
  root.add(nameTag.sprite);

  return {
    root,
    bodyPivot,
    leftLegPivot,
    rightLegPivot,
    aimPivot,
    weapons: { rifle, shotgun, knife },
    muzzleFlash,
    flashCone,
    nameTag,
  };
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

export class RemotePlayerManager {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;
    this.peers = new Map(); // id -> remote peer record
    this.tracers = [];
  }

  clear() {
    for (const p of this.peers.values()) {
      this.scene.remove(p.model.root);
      p.model.nameTag.tex.dispose();
      p.model.nameTag.mat.dispose();
    }
    this.peers.clear();
    for (const t of this.tracers) {
      this.scene.remove(t.line);
      t.line.geometry.dispose();
      t.line.material.dispose();
    }
    this.tracers.length = 0;
  }

  remove(id) {
    const p = this.peers.get(id);
    if (!p) return;
    this.scene.remove(p.model.root);
    p.model.nameTag.tex.dispose();
    p.model.nameTag.mat.dispose();
    this.peers.delete(id);
  }

  syncPlayers(playersArray, localId) {
    const activeIds = new Set();
    for (const info of playersArray) {
      if (info.id === localId) continue;
      activeIds.add(info.id);

      let p = this.peers.get(info.id);
      if (!p) {
        const model = buildRemoteSoldierMesh(info.name || "隊友");
        model.root.position.set(info.x || 0, 0, info.z || 0);
        this.scene.add(model.root);
        p = {
          id: info.id,
          name: info.name || "隊友",
          model,
          pos: new THREE.Vector3(info.x || 0, 0, info.z || 0),
          targetPos: new THREE.Vector3(info.x || 0, 0, info.z || 0),
          yaw: info.yaw || 0,
          targetYaw: info.yaw || 0,
          pitch: info.pitch || 0,
          targetPitch: info.pitch || 0,
          weapon: info.weapon || "rifle",
          flash: info.flash !== false,
          hp: info.hp ?? 100,
          downed: !!info.downed,
          reviveProgress: info.reviveProgress || 0,
          score: info.score || 0,
          kills: info.kills || 0,
          animTime: 0,
          muzzleTimer: 0,
          slashTimer: 0,
          lastTagKey: "",
        };
        this.peers.set(info.id, p);
      }

      p.name = info.name || p.name;
      p.targetPos.set(info.x || 0, Math.max(0, (info.y || 1.72) - 1.72), info.z || 0);
      p.targetYaw = info.yaw || 0;
      p.targetPitch = info.pitch || 0;
      p.weapon = info.weapon || "rifle";
      p.flash = info.flash !== false;
      p.hp = info.hp ?? p.hp;
      p.downed = !!info.downed;
      p.reviveProgress = info.reviveProgress || 0;
      p.score = info.score || 0;
      p.kills = info.kills || 0;

      // Update visible weapon & flashlight cone
      p.model.weapons.rifle.visible = p.weapon === "rifle";
      p.model.weapons.shotgun.visible = p.weapon === "shotgun";
      p.model.weapons.knife.visible = p.weapon === "knife";
      p.model.flashCone.visible = p.flash && !p.downed;

      // Redraw nametag canvas only when HP/downed/revive/name changes
      const tagKey = `${p.name}|${Math.round(p.hp)}|${p.downed ? 1 : 0}|${Math.round(p.reviveProgress * 20)}`;
      if (tagKey !== p.lastTagKey) {
        p.lastTagKey = tagKey;
        p.model.nameTag.redraw(p.name, p.hp, p.downed, p.reviveProgress);
      }
    }

    // Remove disconnected peers
    for (const id of Array.from(this.peers.keys())) {
      if (!activeIds.has(id)) this.remove(id);
    }
  }

  playFx(fromId, kind, weaponId, endArr, listenerPlayer = null) {
    const p = this.peers.get(fromId);
    if (!p) return;

    let dist = 6;
    let pan = 0;
    if (listenerPlayer) {
      const dx = p.pos.x - listenerPlayer.position.x;
      const dz = p.pos.z - listenerPlayer.position.z;
      dist = Math.hypot(dx, dz);
      if (dist > 0.2) {
        pan = Math.max(
          -0.9,
          Math.min(0.9, (dx * Math.cos(listenerPlayer.yaw) - dz * Math.sin(listenerPlayer.yaw)) / dist)
        );
      }
    }

    if (kind === "shot") {
      p.muzzleTimer = 0.07;
      p.model.muzzleFlash.visible = true;
      p.model.muzzleFlash.rotation.z = Math.random() * Math.PI;
      if (this.audio) this.audio.playShot(weaponId === "shotgun" ? "shotgun" : "rifle", dist, pan);

      if (endArr && endArr.length === 3) {
        const start = new THREE.Vector3();
        p.model.muzzleFlash.getWorldPosition(start);
        const end = new THREE.Vector3(endArr[0], endArr[1], endArr[2]);
        const geo = new THREE.BufferGeometry().setFromPoints([start, end]);
        const mat = new THREE.LineBasicMaterial({
          color: 0x7ef2ff,
          transparent: true,
          opacity: 0.72,
        });
        const line = new THREE.Line(geo, mat);
        this.scene.add(line);
        this.tracers.push({ line, life: 0.07, maxLife: 0.07 });
      }
    } else if (kind === "slash") {
      p.slashTimer = 0.24;
      if (this.audio) this.audio.playKnifeSlash(false);
    } else if (kind === "kick") {
      if (this.audio) this.audio.playKick(false);
    }
  }

  getList() {
    return Array.from(this.peers.values());
  }

  findNearestDowned(pos, maxDist = 2.7) {
    let best = null;
    let bestD2 = maxDist * maxDist;
    for (const p of this.peers.values()) {
      if (!p.downed) continue;
      const dx = p.pos.x - pos.x;
      const dz = p.pos.z - pos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 <= bestD2) {
        bestD2 = d2;
        best = p;
      }
    }
    return best;
  }

  update(dt) {
    const smooth = Math.min(1, 14 * dt);
    for (const p of this.peers.values()) {
      const prevX = p.pos.x;
      const prevZ = p.pos.z;

      p.pos.lerp(p.targetPos, smooth);
      p.yaw = lerpAngle(p.yaw, p.targetYaw, smooth);
      p.pitch = THREE.MathUtils.lerp(p.pitch, p.targetPitch, smooth);

      p.model.root.position.set(p.pos.x, p.pos.y, p.pos.z);
      p.model.root.rotation.y = p.yaw;

      // Downed kneeling/collapsed pose vs standing
      if (p.downed) {
        p.model.bodyPivot.position.y = THREE.MathUtils.lerp(p.model.bodyPivot.position.y, -0.78, Math.min(1, 10 * dt));
        p.model.bodyPivot.rotation.x = THREE.MathUtils.lerp(p.model.bodyPivot.rotation.x, -0.55, Math.min(1, 10 * dt));
        p.model.nameTag.sprite.position.y = 1.55;
      } else {
        p.model.bodyPivot.position.y = THREE.MathUtils.lerp(p.model.bodyPivot.position.y, 0, Math.min(1, 10 * dt));
        p.model.bodyPivot.rotation.x = THREE.MathUtils.lerp(p.model.bodyPivot.rotation.x, 0, Math.min(1, 10 * dt));
        p.model.nameTag.sprite.position.y = 2.35;
      }

      // Aim pitch + knife slash swing
      let slashRot = 0;
      if (p.slashTimer > 0) {
        p.slashTimer -= dt;
        slashRot = Math.sin((1 - Math.max(0, p.slashTimer / 0.24)) * Math.PI) * 0.9;
      }
      p.model.aimPivot.rotation.x = p.pitch - slashRot;

      // Leg stride animation based on interpolated speed
      const speed = Math.hypot(p.pos.x - prevX, p.pos.z - prevZ) / Math.max(0.001, dt);
      if (speed > 0.35 && !p.downed) {
        p.animTime += dt * Math.min(14, speed * 2.1);
        const swing = Math.sin(p.animTime) * 0.65;
        p.model.leftLegPivot.rotation.x = swing;
        p.model.rightLegPivot.rotation.x = -swing;
      } else {
        p.model.leftLegPivot.rotation.x = THREE.MathUtils.lerp(p.model.leftLegPivot.rotation.x, 0, Math.min(1, 10 * dt));
        p.model.rightLegPivot.rotation.x = THREE.MathUtils.lerp(p.model.rightLegPivot.rotation.x, 0, Math.min(1, 10 * dt));
      }

      // Muzzle flash timer
      if (p.muzzleTimer > 0) {
        p.muzzleTimer -= dt;
        if (p.muzzleTimer <= 0) p.model.muzzleFlash.visible = false;
      }
    }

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
  }
}
