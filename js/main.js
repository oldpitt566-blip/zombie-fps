import * as THREE from "three";
import { buildWorld } from "./world.js";
import { SoundEngine } from "./audio.js";
import { PlayerController } from "./player.js";
import { WeaponSystem } from "./weapon.js";
import { ZombieManager } from "./zombies.js";
import { HudController } from "./hud.js";

const canvas = document.getElementById("game-canvas");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: "high-performance",
});
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = false;
renderer.shadowMap.type = THREE.BasicShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.08, 110);

const audio = new SoundEngine();
const world = buildWorld(scene);
const player = new PlayerController(camera, scene);
const weapon = new WeaponSystem(camera, scene, audio);
const zombies = new ZombieManager(scene, world, audio);
const hud = new HudController();

// Graphics Quality presets (Low / Medium / High)
const qualityButtons = document.querySelectorAll(".q-btn");
function applyQuality(level) {
  const prevShadow = renderer.shadowMap.enabled;
  const dpr = window.devicePixelRatio || 1;
  if (level === "low") {
    renderer.setPixelRatio(Math.min(dpr, 0.78));
    renderer.shadowMap.enabled = false;
    player.flashlight.castShadow = false;
  } else if (level === "high") {
    renderer.setPixelRatio(Math.min(dpr, 1.35));
    renderer.shadowMap.enabled = true;
    player.flashlight.castShadow = true;
  } else {
    level = "medium";
    renderer.setPixelRatio(Math.min(dpr, 1.0));
    renderer.shadowMap.enabled = false;
    player.flashlight.castShadow = false;
  }
  if (prevShadow !== renderer.shadowMap.enabled) {
    scene.traverse((obj) => {
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => (m.needsUpdate = true));
        else obj.material.needsUpdate = true;
      }
    });
  }
  renderer.setSize(window.innerWidth, window.innerHeight);
  try {
    localStorage.setItem("dead_sector_quality", level);
  } catch (_) {}
  qualityButtons.forEach((btn) => btn.classList.toggle("active", btn.dataset.quality === level));
}

qualityButtons.forEach((btn) => {
  btn.addEventListener("click", () => applyQuality(btn.dataset.quality));
});

let savedQuality = "medium";
try {
  savedQuality = localStorage.getItem("dead_sector_quality") || "medium";
} catch (_) {}
applyQuality(savedQuality);

const fpsCounterEl = document.getElementById("fps-counter");
let fpsFrames = 0;
let fpsAccum = 0;

let state = "menu"; // "menu" | "playing" | "paused" | "gameover"
let hasStartedOnce = false;
let score = 0;
let kills = 0;
let headshots = 0;

function startNewMatch() {
  score = 0;
  kills = 0;
  headshots = 0;
  player.reset();
  weapon.reset();
  zombies.reset();
  hasStartedOnce = true;

  zombies.startWave(1, (w) => {
    hud.showBanner(`WAVE ${w}`);
    hud.pushFeed(`第 ${w} 波喪屍逼近中！`);
  });
}

function lockPointerAndPlay() {
  audio.init();
  if (!hasStartedOnce || state === "gameover") {
    startNewMatch();
  }
  canvas.requestPointerLock();
}

hud.startBtn.addEventListener("click", lockPointerAndPlay);
hud.restartBtn.addEventListener("click", () => {
  hasStartedOnce = false;
  lockPointerAndPlay();
});

document.addEventListener("pointerlockchange", () => {
  const locked = document.pointerLockElement === canvas;
  if (locked) {
    state = "playing";
    hud.showPlaying();
  } else if (state === "playing") {
    state = "paused";
    weapon.isTriggerHeld = false;
    weapon.isAiming = false;
    resetMovementKeys();
    hud.showMenu(true);
  }
});

function resetMovementKeys() {
  player.keys.forward = false;
  player.keys.backward = false;
  player.keys.left = false;
  player.keys.right = false;
  player.keys.sprint = false;
  player.keys.jump = false;
}

// Mouse look & shooting
document.addEventListener("mousemove", (e) => {
  if (state !== "playing") return;
  const sens = weapon.isAiming ? 0.00135 : 0.0021;
  player.onMouseMove(e.movementX, e.movementY, sens);
  weapon.addMouseSway(e.movementX, e.movementY);
});

window.addEventListener("mousedown", (e) => {
  if (state !== "playing") return;
  if (e.button === 0) {
    weapon.isTriggerHeld = true;
    weapon.tryFire(player, zombies, world.shootableMeshes, handleShotHit);
  } else if (e.button === 2) {
    weapon.isAiming = true;
  }
});

window.addEventListener("mouseup", (e) => {
  if (e.button === 0) weapon.isTriggerHeld = false;
  if (e.button === 2) weapon.isAiming = false;
});

window.addEventListener("contextmenu", (e) => e.preventDefault());

const WEAPON_ORDER = ["rifle", "shotgun", "knife"];
window.addEventListener("wheel", (e) => {
  if (state !== "playing") return;
  const idx = WEAPON_ORDER.indexOf(weapon.currentId);
  const delta = e.deltaY >= 0 ? 1 : -1;
  const next = WEAPON_ORDER[(idx + delta + WEAPON_ORDER.length) % WEAPON_ORDER.length];
  weapon.switchWeapon(next);
});

// Keyboard controls
window.addEventListener("keydown", (e) => {
  if (state !== "playing") return;
  switch (e.code) {
    case "KeyW":
      player.keys.forward = true;
      break;
    case "KeyS":
      player.keys.backward = true;
      break;
    case "KeyA":
      player.keys.left = true;
      break;
    case "KeyD":
      player.keys.right = true;
      break;
    case "ShiftLeft":
    case "ShiftRight":
      player.keys.sprint = true;
      break;
    case "Space":
      player.keys.jump = true;
      break;
    case "KeyR":
      weapon.startReload();
      break;
    case "Digit1":
      weapon.switchWeapon("rifle");
      break;
    case "Digit2":
      weapon.switchWeapon("shotgun");
      break;
    case "Digit3":
      weapon.switchWeapon("knife");
      break;
    case "KeyQ":
    case "KeyV":
      weapon.tryKick(player, zombies, handleKickHit);
      break;
    case "KeyF":
      player.toggleFlashlight();
      audio.playEmptyClick();
      break;
  }
});

window.addEventListener("keyup", (e) => {
  switch (e.code) {
    case "KeyW":
      player.keys.forward = false;
      break;
    case "KeyS":
      player.keys.backward = false;
      break;
    case "KeyA":
      player.keys.left = false;
      break;
    case "KeyD":
      player.keys.right = false;
      break;
    case "ShiftLeft":
    case "ShiftRight":
      player.keys.sprint = false;
      break;
    case "Space":
      player.keys.jump = false;
      break;
  }
});

window.addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

function handleKickHit(kickedList) {
  hud.flashHitmarker(false);
  let knockedCount = 0;
  for (const item of kickedList) {
    const z = item.zombie;
    const pos = z.position.clone();
    pos.y = 1.25;
    hud.spawnDamageNumber(pos, camera, 16, false);

    if (item.killed) {
      kills += 1;
      score += z.score;
      hud.pushFeed(`飛踢終結 ${z.label} (+${z.score})`, "pickup");
    } else {
      knockedCount += 1;
    }

    if (item.splashKills && item.splashKills.length > 0) {
      for (const sk of item.splashKills) {
        kills += 1;
        score += sk.score;
        hud.pushFeed(`毒液連鎖擊殺 ${sk.label} (+${sk.score})`, "blast");
      }
    }
  }
  if (knockedCount > 0) {
    hud.pushFeed(knockedCount > 1 ? `飛踢擊倒 ${knockedCount} 隻喪屍！` : "飛踢擊倒喪屍！", "pickup");
  }
}

function handleShotHit({
  zombie,
  totalDamage,
  isHeadshot,
  killed,
  headExploded,
  severedParts,
  splashKills,
  hitPoint,
}) {
  hud.flashHitmarker(isHeadshot);
  hud.spawnDamageNumber(hitPoint, camera, totalDamage, isHeadshot);

  if (severedParts && severedParts.length > 0) {
    for (const partLabel of severedParts) {
      score += 35;
      hud.pushFeed(`轟斷 ${zombie.label} 的${partLabel}！(+35)`, "headshot");
    }
  }

  if (killed) {
    kills += 1;
    const bonus = isHeadshot ? Math.round(zombie.score * 0.5) : 0;
    score += zombie.score + bonus;
    if (headExploded) {
      headshots += 1;
      hud.pushFeed(`爆頭碎裂 ${zombie.label} (+${zombie.score + bonus})`, "headshot");
    } else if (isHeadshot) {
      headshots += 1;
      hud.pushFeed(`爆頭擊殺 ${zombie.label} (+${zombie.score + bonus})`, "headshot");
    } else if (zombie.explosive) {
      hud.pushFeed(`引爆 ${zombie.label}！(+${zombie.score})`, "blast");
    } else {
      hud.pushFeed(`擊殺 ${zombie.label} (+${zombie.score})`);
    }
  }

  if (splashKills && splashKills.length > 0) {
    for (const sk of splashKills) {
      kills += 1;
      score += sk.score;
      hud.pushFeed(`毒液連鎖擊殺 ${sk.label} (+${sk.score})`, "blast");
    }
  }
}

function triggerGameOver() {
  state = "gameover";
  weapon.isTriggerHeld = false;
  weapon.isAiming = false;
  resetMovementKeys();
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  hud.showGameOver({
    wave: zombies.wave,
    kills,
    headshots,
    score,
  });
}

// Main game loop
const clock = new THREE.Clock();
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  elapsed += dt;

  fpsFrames += 1;
  fpsAccum += dt;
  if (fpsAccum >= 0.5) {
    if (fpsCounterEl) fpsCounterEl.textContent = `${Math.round(fpsFrames / fpsAccum)} FPS`;
    fpsFrames = 0;
    fpsAccum = 0;
  }

  world.update(dt, elapsed);

  if (state === "playing") {
    weapon.holder.visible = true;
    player.update(dt, world.obstacles, weapon.isAiming);
    weapon.update(dt, player, zombies, world.shootableMeshes, handleShotHit);
    zombies.update(dt, elapsed, player, weapon, camera, {
      onPlayerHit: (dmg) => {
        audio.playPlayerHurt();
        hud.flashDamage();
        const dead = player.takeDamage(dmg);
        if (dead) triggerGameOver();
      },
      onPickup: (label) => {
        hud.flashPickup();
        hud.pushFeed(label, "pickup");
      },
      onWaveClear: (clearedWave) => {
        const waveBonus = clearedWave * 150;
        score += waveBonus;
        hud.showBanner(`WAVE ${clearedWave} CLEARED!`, 2.0);
        hud.pushFeed(`第 ${clearedWave} 波清除！獎勵 +${waveBonus} 分`, "pickup");
      },
      onWaveBanner: (nextWave) => {
        hud.showBanner(`WAVE ${nextWave}`, 2.4);
        hud.pushFeed(`第 ${nextWave} 波喪屍來襲！`);
      },
    });
    hud.update(dt, elapsed, player, weapon, zombies, score);
  } else if (state === "menu") {
    weapon.holder.visible = false;
    weapon.setLaserVisible(false);
    // Atmospheric slow orbit camera behind title overlay
    camera.position.set(Math.sin(elapsed * 0.14) * 14, 5.2, Math.cos(elapsed * 0.14) * 14);
    camera.lookAt(0, 1.4, 0);
  } else {
    weapon.setLaserVisible(false);
  }

  renderer.render(scene, camera);
}

animate();
