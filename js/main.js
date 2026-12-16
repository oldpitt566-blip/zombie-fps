import * as THREE from "three";
import { buildWorld } from "./world.js?v=5";
import { SoundEngine } from "./audio.js";
import { PlayerController } from "./player.js?v=5";
import { WeaponSystem } from "./weapon.js";
import { ZombieManager } from "./zombies.js?v=6";
import { HudController } from "./hud.js";
import { NetworkManager, sanitizeRoomCode } from "./net.js";
import { RemotePlayerManager } from "./peers.js";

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
const remotePlayers = new RemotePlayerManager(scene, audio);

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

// Co-op Lobby UI Elements
const nameInput = document.getElementById("player-name-input");
const hostRoomBtn = document.getElementById("host-room-btn");
const roomCodeInput = document.getElementById("room-code-input");
const joinRoomBtn = document.getElementById("join-room-btn");
const coopActionsEl = document.getElementById("coop-actions");
const lobbyPanelEl = document.getElementById("lobby-panel");
const lobbyCodeEl = document.getElementById("lobby-code");
const lobbyPlayersEl = document.getElementById("lobby-players");
const lobbyStartBtn = document.getElementById("lobby-start-btn");
const copyInviteBtn = document.getElementById("copy-invite-btn");
const leaveRoomBtn = document.getElementById("leave-room-btn");
const coopStatusEl = document.getElementById("coop-status");

// Load/save nickname
let savedName = "";
try {
  savedName = localStorage.getItem("dead_sector_name") || "";
} catch (_) {}
if (!savedName) savedName = `戰士-${Math.floor(100 + Math.random() * 899)}`;
nameInput.value = savedName;
nameInput.addEventListener("change", () => {
  const clean = nameInput.value.trim().slice(0, 12) || savedName;
  nameInput.value = clean;
  try {
    localStorage.setItem("dead_sector_name", clean);
  } catch (_) {}
});

// Pre-fill room code if opened via ?room=XXXX invite link
const urlRoom = sanitizeRoomCode(new URLSearchParams(window.location.search).get("room"));
if (urlRoom) {
  roomCodeInput.value = urlRoom;
}

let state = "menu"; // "menu" | "playing" | "paused" | "gameover"
let hasStartedOnce = false;
let score = 0;
let kills = 0;
let headshots = 0;
let localReviveProgress = 0;
let holdingReviveKey = false;
let latestSquadList = [];

let pSyncTimer = 0;
let zSyncTimer = 0;
let squadHudTimer = 0;

function setCoopStatus(text, isError = false) {
  coopStatusEl.textContent = text || "";
  coopStatusEl.classList.toggle("error", !!isError);
}

function renderLobby(info) {
  if (!info || !info.code) {
    coopActionsEl.classList.remove("hidden");
    lobbyPanelEl.classList.add("hidden");
    hud.startBtn.classList.remove("hidden");
    return;
  }

  coopActionsEl.classList.add("hidden");
  lobbyPanelEl.classList.remove("hidden");
  lobbyCodeEl.textContent = info.code;

  lobbyPlayersEl.innerHTML = (info.players || [])
    .map(
      (p) =>
        `<span class="lobby-pill${p.isHost ? " host" : ""}">${p.isHost ? "★ " : ""}${hud._esc(p.name)}</span>`
    )
    .join("");

  if (info.role === "host") {
    lobbyStartBtn.disabled = false;
    lobbyStartBtn.textContent = info.started ? "返回合作戰場" : `開始合作戰局 (${info.players.length}/4)`;
  } else {
    lobbyStartBtn.disabled = !info.started;
    lobbyStartBtn.textContent = info.started ? "進入合作戰場" : "等待房主開始戰局...";
  }

  if (state === "menu") {
    hud.startBtn.classList.add("hidden");
  }
}

// Host helper: collect full player array for syncing & scoreboard
function buildHostPlayersPayload() {
  const arr = [
    {
      id: net.localId,
      name: net.localName,
      seat: 0,
      x: Number(player.position.x.toFixed(2)),
      y: Number(player.position.y.toFixed(2)),
      z: Number(player.position.z.toFixed(2)),
      yaw: Number(player.yaw.toFixed(3)),
      pitch: Number(player.pitch.toFixed(3)),
      weapon: weapon.currentId,
      flash: player.flashlightOn,
      hp: Math.round(player.hp),
      downed: player.downed,
      reviveProgress: Number(localReviveProgress.toFixed(2)),
      score,
      kills,
      headshots,
    },
  ];
  for (const c of net.clients.values()) {
    arr.push({
      id: c.id,
      name: c.name,
      seat: c.seat,
      x: Number((c.state.x || 0).toFixed(2)),
      y: Number((c.state.y || 1.72).toFixed(2)),
      z: Number((c.state.z || 0).toFixed(2)),
      yaw: Number((c.state.yaw || 0).toFixed(3)),
      pitch: Number((c.state.pitch || 0).toFixed(3)),
      weapon: c.state.weapon || "rifle",
      flash: c.state.flash !== false,
      hp: Math.round(c.state.hp ?? 100),
      downed: !!c.state.downed,
      reviveProgress: Number((c.state.reviveProgress || 0).toFixed(2)),
      score: c.state.score || 0,
      kills: c.state.kills || 0,
      headshots: c.state.headshots || 0,
    });
  }
  return arr;
}

function hostReviveTarget(targetId, reviverName) {
  if (targetId === net.localId) {
    player.revive(60);
    localReviveProgress = 0;
    audio.playPickup();
    hud.flashPickup();
    hud.pushFeed(`${reviverName} 成功救起你！`, "pickup");
  } else {
    for (const c of net.clients.values()) {
      if (c.id === targetId) {
        c.state.downed = false;
        c.state.hp = 60;
        c.state.reviveProgress = 0;
        hud.pushFeed(`${reviverName} 成功救起 ${c.name}！`, "pickup");
        break;
      }
    }
  }
  net.broadcast({ t: "revived", targetId, byName: reviverName, hp: 60 });
}

function hostCheckSquadWipe() {
  if (!net.isHost || state === "gameover") return;
  if (!player.downed) return;
  for (const c of net.clients.values()) {
    if (!c.state.downed) return;
  }
  // All players downed -> Squad Wipe!
  const scoreboard = buildHostPlayersPayload();
  net.broadcast({ t: "gameOver", wave: zombies.wave, scoreboard });
  triggerGameOver(scoreboard);
}

// Initialize PeerJS NetworkManager
const net = new NetworkManager({
  onStatus: (text, isErr) => setCoopStatus(text, isErr),

  onLobbyUpdate: (info) => renderLobby(info),

  onPeerJoin: (entry) => {
    hud.pushFeed(`${entry.name} 加入了房間`, "pickup");
  },

  onPeerLeave: (entry) => {
    remotePlayers.remove(entry.id);
    hud.pushFeed(`${entry.name} 離開了房間`);
    if (net.matchStarted) hostCheckSquadWipe();
  },

  onLateJoin: (entry) => {
    const playersPayload = buildHostPlayersPayload();
    entry.conn.send({
      t: "start",
      wave: zombies.wave,
      players: playersPayload,
      pickups: zombies.exportPickups(),
      crates: world.exportSupplyCrates(),
      zSnapshot: zombies.exportSnapshot(),
    });
  },

  onClientZombieHit: (entry, msg) => {
    if (!net.isHost || state === "gameover") return;
    const res = zombies.applyHostClientHit(msg);
    if (!res) return;

    if (res.severedPart) {
      entry.state.score += 35;
      const text = `${entry.name} 轟斷了 ${res.zombie.label} 的${res.severedPart}！`;
      hud.pushFeed(text, "headshot");
      net.broadcast({ t: "feed", text, kind: "headshot" });
    }
    if (res.killed) {
      const isHead = res.part === "head";
      const bonus = isHead ? Math.round(res.zombie.score * 0.5) : 0;
      entry.state.kills += 1;
      entry.state.score += res.zombie.score + bonus;
      if (isHead) entry.state.headshots += 1;
      const text = res.headExploded
        ? `${entry.name} 爆頭碎裂 ${res.zombie.label}`
        : `${entry.name} 擊殺 ${res.zombie.label}`;
      hud.pushFeed(text, isHead ? "headshot" : "normal");
      net.broadcast({ t: "feed", text, kind: isHead ? "headshot" : "normal" });
    }
    if (res.splashKills && res.splashKills.length > 0) {
      for (const sk of res.splashKills) {
        entry.state.kills += 1;
        entry.state.score += sk.score;
      }
      const text = `${entry.name} 引爆毒囊連鎖擊殺 ${res.splashKills.length} 隻喪屍！`;
      hud.pushFeed(text, "blast");
      net.broadcast({ t: "feed", text, kind: "blast" });
    }
  },

  onClientKick: (entry, msg) => {
    if (!net.isHost || state === "gameover") return;
    const origin = new THREE.Vector3(msg.origin?.[0] || 0, msg.origin?.[1] || 1.7, msg.origin?.[2] || 0);
    const fwd = new THREE.Vector3(msg.fwd?.[0] || 0, 0, msg.fwd?.[2] || -1);
    const kicked = zombies.kickZombiesInCone(origin, fwd, 2.9, 0.48);
    if (kicked.length > 0) {
      for (const item of kicked) {
        if (item.killed) {
          entry.state.kills += 1;
          entry.state.score += item.zombie.score;
        }
      }
      const text = `${entry.name} 飛踢擊倒了 ${kicked.length} 隻喪屍！`;
      hud.pushFeed(text, "pickup");
      net.broadcast({ t: "feed", text, kind: "pickup" });
    }
  },

  onClientReviveTick: (entry, msg) => {
    if (!net.isHost || !msg || !msg.targetId) return;
    const dtStep = Math.min(0.15, Math.max(0.01, Number(msg.dt) || 0.05));
    const rate = dtStep / 2.5;
    if (msg.targetId === net.localId && player.downed) {
      localReviveProgress = Math.min(1, localReviveProgress + rate);
      if (localReviveProgress >= 1) hostReviveTarget(net.localId, entry.name);
    } else {
      for (const c of net.clients.values()) {
        if (c.id === msg.targetId && c.state.downed) {
          c.state.reviveProgress = Math.min(1, (c.state.reviveProgress || 0) + rate);
          if (c.state.reviveProgress >= 1) hostReviveTarget(c.id, entry.name);
          break;
        }
      }
    }
  },

  onClientPickupReq: (entry, pId) => {
    if (!net.isHost) return;
    const removed = zombies.removePickupById(pId);
    if (!removed) return;
    net.broadcast({ t: "pickup", kind: "grant", id: pId, pType: removed.kind, byId: entry.id });
    net.broadcast({ t: "zEvent", kind: "pickupTake", id: pId });
  },

  onClientBarrelHit: (entry, barrelId, dmg) => {
    if (!net.isHost || state === "gameover") return;
    const b = world.explosiveBarrels.find((item) => item.id === barrelId);
    if (!b || !b.alive) return;
    world.damageBarrel(b, Math.min(80, Math.max(5, Number(dmg) || 25)), (explodedBarrel) => {
      handleBarrelExplode(explodedBarrel, entry);
    });
  },

  onClientCrateHit: (entry, crateId, dmg) => {
    if (!net.isHost || state === "gameover") return;
    const c = world.supplyCrates.find((item) => item.id === crateId);
    if (!c || !c.alive) return;
    world.damageSupplyCrate(c, Math.min(90, Math.max(5, Number(dmg) || 30)), (brokenCrate) => {
      handleCrateBreak(brokenCrate);
    });
  },

  onClientPropHit: (entry, propId, dmg) => {
    if (!net.isHost || state === "gameover") return;
    const p = world.destructibleProps.find((item) => item.id === propId);
    if (!p || !p.alive) return;
    world.damageDestructibleProp(p, Math.min(90, Math.max(5, Number(dmg) || 30)), (brokenProp) => {
      handlePropBreak(brokenProp);
    });
  },

  // Client-side callbacks
  onMatchStart: (msg) => {
    audio.init();
    score = 0;
    kills = 0;
    headshots = 0;
    localReviveProgress = 0;
    weapon.isClientMode = true;
    player.reset(net.localSeat);
    weapon.reset();
    zombies.reset();
    world.respawnBarrels();
    world.respawnDestructibleProps();
    zombies.wave = msg.wave || 1;
    if (msg.zSnapshot) zombies.applySnapshot(msg.zSnapshot);
    if (msg.pickups) {
      for (const p of msg.pickups) zombies.spawnPickup(p.id, p.pType, p.x, p.z);
    }
    if (msg.crates) {
      world.syncSupplyCrates(msg.crates);
    }
    if (msg.players) {
      latestSquadList = msg.players;
      remotePlayers.syncPlayers(msg.players, net.localId);
    }
    hasStartedOnce = true;
    renderLobby({ code: net.roomCode, role: "client", players: net.roster, started: true });
    hud.showBanner(`WAVE ${zombies.wave}`);
    hud.pushFeed(`合作戰局開始！第 ${zombies.wave} 波來襲！`, "pickup");
    setCoopStatus("房主已開始戰局！請點擊下方「進入合作戰場」鎖定滑鼠開始遊戲。", false);
    state = "paused";
    hud.showMenu(true, true);
  },

  onPlayerSync: (playersList) => {
    latestSquadList = playersList;
    remotePlayers.syncPlayers(playersList, net.localId);
    const me = playersList.find((p) => p.id === net.localId);
    if (me) {
      score = me.score || score;
      kills = me.kills || kills;
      headshots = me.headshots || headshots;
      localReviveProgress = me.reviveProgress || 0;
    }
  },

  onZombieSync: (msg) => {
    if (net.isClient) zombies.applySnapshot(msg);
  },

  onZombieEvent: (msg) => {
    if (!net.isClient) return;
    if (msg.kind === "barrelBoom") {
      world.detonateBarrelById(msg.barrelId, (b) => {
        audio.playExplosion(true);
        const d = Math.hypot(player.position.x - b.position.x, player.position.z - b.position.z);
        if (d < 16) player.addDamageShake(Math.max(0.04, (1 - d / 16) * 0.2));
      });
      return;
    }
    if (msg.kind === "barrelRespawn") {
      world.respawnBarrels();
      world.respawnDestructibleProps();
      return;
    }
    if (msg.kind === "crateBreak") {
      world.breakSupplyCrateById(msg.crateId, () => {
        audio.playWoodBreak("wood");
      });
      return;
    }
    if (msg.kind === "propBreak") {
      world.breakDestructiblePropById(msg.propId, (p) => {
        audio.playWoodBreak(p.kind);
      });
      return;
    }
    if (msg.kind === "crateSpawn") {
      world.spawnSupplyCrate(msg.id, msg.x, msg.z, msg.ry || 0);
      return;
    }
    zombies.applyRemoteEvent(msg);
  },

  onPlayerFx: (msg) => {
    remotePlayers.playFx(msg.fromId, msg.kind, msg.weapon, msg.end, player);
  },

  onPlayerDamage: (msg) => {
    if (msg.targetId !== net.localId || player.downed) return;
    audio.playPlayerHurt();
    hud.flashDamage();
    const dead = player.takeDamage(msg.dmg);
    if (dead) {
      player.setDowned(true);
      weapon.isTriggerHeld = false;
      weapon.isAiming = false;
      hud.pushFeed("你已倒地！等待隊友按 [E] 救援！", "headshot");
    }
  },

  onPlayerRevived: (msg) => {
    if (msg.targetId === net.localId) {
      player.revive(msg.hp || 60);
      localReviveProgress = 0;
      audio.playPickup();
      hud.flashPickup();
      hud.pushFeed(`${msg.byName || "隊友"} 成功救起你！`, "pickup");
    } else {
      hud.pushFeed(`${msg.byName || "隊友"} 救起了隊友！`, "pickup");
    }
  },

  onWaveEvent: (msg) => {
    if (msg.kind === "clear") {
      hud.showBanner(`WAVE ${msg.wave} CLEARED!`, 2.0);
      hud.pushFeed(`第 ${msg.wave} 波清除！全員獎勵 +${msg.bonus} 分`, "pickup");
      if (player.downed) {
        player.revive(75);
        hud.flashPickup();
        hud.pushFeed("波次結束，你已自動復活！", "pickup");
      }
    } else if (msg.kind === "start") {
      zombies.wave = msg.wave;
      audio.playWaveHorn();
      hud.showBanner(`WAVE ${msg.wave}`, 2.4);
      hud.pushFeed(`第 ${msg.wave} 波喪屍來襲！`);
    }
  },

  onPickupEvent: (msg) => {
    if (msg.kind === "grant" && msg.byId === net.localId) {
      if (msg.pType === "medkit") {
        player.heal(30);
        hud.pushFeed("醫療包 +30 HP", "pickup");
      } else {
        weapon.addAmmo(30, 8);
        hud.pushFeed("彈藥補給 +30 步槍 / +8 霰彈", "pickup");
      }
      audio.playPickup();
      hud.flashPickup();
    }
  },

  onRemoteFeed: (msg) => {
    hud.pushFeed(msg.text, msg.kind || "normal");
  },

  onGameOver: (msg) => {
    triggerGameOver(msg.scoreboard || latestSquadList);
  },

  onDisconnect: () => {
    weapon.isClientMode = false;
    remotePlayers.clear();
    latestSquadList = [];
    renderLobby(null);
    hud.updateSquadPanel([]);
    hud.setDownedBanner(false);
    hud.updateRevivePrompt(null, 0);
    if (state === "playing" || state === "paused" || state === "gameover") {
      state = "menu";
      hasStartedOnce = false;
      if (document.pointerLockElement === canvas) document.exitPointerLock();
      hud.showMenu(false, false);
    }
  },
});

// Wire ZombieManager authoritative net event broadcast (Host only)
zombies.onNetEvent = (evt) => {
  if (net.isHost) {
    net.broadcast({ t: "zEvent", ...evt });
  }
};

// Wire WeaponSystem multiplayer hooks
weapon.onLocalAction = (act) => {
  if (net.isHost) {
    net.broadcast({ t: "pFx", fromId: net.localId, ...act });
  } else if (net.isClient) {
    net.sendToHost({ t: "pFx", ...act });
  }
};

weapon.onClientHit = (hitPayload) => {
  if (net.isClient) net.sendToHost({ t: "zHit", ...hitPayload });
};

weapon.onClientKick = (kickPayload) => {
  if (net.isClient) net.sendToHost({ t: "kick", ...kickPayload });
};

function handleBarrelExplode(barrel, creditClientEntry = null) {
  audio.playExplosion(true);
  const d = Math.hypot(player.position.x - barrel.position.x, player.position.z - barrel.position.z);
  if (d < 16) {
    player.addDamageShake(Math.max(0.05, (1 - d / 16) * 0.22));
  }

  if (net.isHost) {
    net.broadcast({ t: "zEvent", kind: "barrelBoom", barrelId: barrel.id });
  }

  const { killedZombies } = zombies.explodeAtPosition(barrel.position, 7.4, 320);

  // Fuel barrel explosions also shatter nearby wooden supply crates & destructible props!
  for (const crate of [...world.supplyCrates]) {
    if (crate.alive && crate.position.distanceTo(barrel.position) < 6.8) {
      world.damageSupplyCrate(crate, 999, (brokenCrate) => handleCrateBreak(brokenCrate));
    }
  }
  for (const prop of world.destructibleProps) {
    if (prop.alive && prop.position.distanceTo(barrel.position) < 7.0) {
      world.damageDestructibleProp(prop, 999, (brokenProp) => handlePropBreak(brokenProp));
    }
  }
  if (killedZombies.length > 0) {
    let totalPts = 0;
    for (const z of killedZombies) totalPts += z.score + 25;

    if (creditClientEntry) {
      creditClientEntry.state.kills += killedZombies.length;
      creditClientEntry.state.score += totalPts;
      const text = `🔥 ${creditClientEntry.name} 引爆汽油桶！炸死 ${killedZombies.length} 隻喪屍！`;
      hud.pushFeed(text, "blast");
      if (net.isHost) net.broadcast({ t: "feed", text, kind: "blast" });
    } else {
      kills += killedZombies.length;
      score += totalPts;
      const text = `🔥 引爆汽油桶！炸死 ${killedZombies.length} 隻喪屍 (+${totalPts})`;
      hud.pushFeed(text, "blast");
      if (net.isHost) net.broadcast({ t: "feed", text: `🔥 ${net.localName} 引爆汽油桶！炸死 ${killedZombies.length} 隻喪屍！`, kind: "blast" });
    }
  } else {
    hud.pushFeed("🔥 汽油桶爆炸！", "blast");
  }
}

function handleCrateBreak(crate) {
  audio.playWoodBreak("wood");
  const loot = zombies.spawnLootAt(crate.position);
  hud.pushFeed(
    loot === "medkit" ? "📦 打爆木箱！掉落醫療包！" : "📦 打爆木箱！掉落彈藥箱！",
    "pickup"
  );
  if (net.isHost) {
    net.broadcast({ t: "zEvent", kind: "crateBreak", crateId: crate.id });
  }
}

function handlePropBreak(prop) {
  audio.playWoodBreak(prop.kind);
  if (Math.random() < (prop.lootChance || 0.2)) {
    const loot = zombies.spawnLootAt(prop.position);
    hud.pushFeed(
      `💥 打爆${prop.label}！意外找到${loot === "medkit" ? "醫療包" : "彈藥"}！`,
      "pickup"
    );
  }
  if (net.isHost) {
    net.broadcast({ t: "zEvent", kind: "propBreak", propId: prop.id });
  }
}

weapon.onBarrelHit = (barrel, dmg, hitPoint) => {
  hud.flashHitmarker(false);
  if (net.isClient) {
    net.sendToHost({ t: "barrelHit", barrelId: barrel.id, dmg });
  } else {
    world.damageBarrel(barrel, dmg, (explodedBarrel) => handleBarrelExplode(explodedBarrel, null));
  }
};

weapon.onCrateHit = (crate, dmg) => {
  hud.flashHitmarker(false);
  if (net.isClient) {
    net.sendToHost({ t: "crateHit", crateId: crate.id, dmg });
  } else {
    world.damageSupplyCrate(crate, dmg, (brokenCrate) => handleCrateBreak(brokenCrate));
  }
};

weapon.onPropHit = (prop, dmg) => {
  hud.flashHitmarker(false);
  if (net.isClient) {
    net.sendToHost({ t: "propHit", propId: prop.id, dmg });
  } else {
    world.damageDestructibleProp(prop, dmg, (brokenProp) => handlePropBreak(brokenProp));
  }
};

// Lobby Button Handlers
hostRoomBtn.addEventListener("click", () => {
  audio.init();
  net.createRoom(nameInput.value);
});

joinRoomBtn.addEventListener("click", () => {
  audio.init();
  net.joinRoom(roomCodeInput.value, nameInput.value);
});

copyInviteBtn.addEventListener("click", async () => {
  if (!net.roomCode) return;
  const inviteUrl = `${window.location.origin}${window.location.pathname}?room=${net.roomCode}`;
  try {
    await navigator.clipboard.writeText(inviteUrl);
    setCoopStatus(`已複製邀請連結！直接傳給朋友打開即可加入（房號 ${net.roomCode}）`, false);
  } catch (_) {
    setCoopStatus(`請手動分享此房號：${net.roomCode}`, false);
  }
});

leaveRoomBtn.addEventListener("click", () => {
  net.disconnect(false);
  setCoopStatus("已離開房間。", false);
});

function startHostCoopMatch() {
  audio.init();
  score = 0;
  kills = 0;
  headshots = 0;
  localReviveProgress = 0;
  weapon.isClientMode = false;

  for (const c of net.clients.values()) {
    c.state.hp = 100;
    c.state.downed = false;
    c.state.reviveProgress = 0;
    c.state.score = 0;
    c.state.kills = 0;
    c.state.headshots = 0;
  }

  player.reset(0);
  weapon.reset();
  zombies.reset();
  world.respawnBarrels();
  world.respawnDestructibleProps();
  world.resetSupplyCrates(7);
  hasStartedOnce = true;
  net.matchStarted = true;

  const squadCount = 1 + net.clients.size;
  zombies.startWave(
    1,
    (w) => {
      hud.showBanner(`WAVE ${w}`);
      hud.pushFeed(`合作生存開始！第 ${w} 波來襲！`, "pickup");
    },
    squadCount
  );

  const playersPayload = buildHostPlayersPayload();
  net.broadcast({
    t: "start",
    wave: 1,
    players: playersPayload,
    pickups: [],
    crates: world.exportSupplyCrates(),
  });
  renderLobby({ code: net.roomCode, role: "host", players: net.roster, started: true });
  canvas.requestPointerLock();
}

lobbyStartBtn.addEventListener("click", () => {
  if (net.isHost) {
    if (!net.matchStarted || state === "gameover") {
      startHostCoopMatch();
    } else {
      canvas.requestPointerLock();
    }
  } else if (net.isClient && net.matchStarted) {
    canvas.requestPointerLock();
  }
});

function startSoloMatch() {
  score = 0;
  kills = 0;
  headshots = 0;
  localReviveProgress = 0;
  weapon.isClientMode = false;
  remotePlayers.clear();
  latestSquadList = [];
  hud.updateSquadPanel([]);
  player.reset(0);
  weapon.reset();
  zombies.reset();
  world.respawnBarrels();
  world.respawnDestructibleProps();
  world.resetSupplyCrates(7);
  hasStartedOnce = true;

  zombies.startWave(1, (w) => {
    hud.showBanner(`WAVE ${w}`);
    hud.pushFeed(`第 ${w} 波喪屍逼近中！`);
  });
}

function lockPointerAndPlay() {
  audio.init();
  if (net.isMultiplayer) {
    if (net.isHost && (!net.matchStarted || state === "gameover")) {
      startHostCoopMatch();
      return;
    }
    canvas.requestPointerLock();
    return;
  }
  if (!hasStartedOnce || state === "gameover") {
    startSoloMatch();
  }
  canvas.requestPointerLock();
}

hud.startBtn.addEventListener("click", lockPointerAndPlay);
hud.restartBtn.addEventListener("click", () => {
  if (net.isHost) {
    startHostCoopMatch();
  } else if (!net.isMultiplayer) {
    hasStartedOnce = false;
    lockPointerAndPlay();
  }
});

hud.returnMenuBtn.addEventListener("click", () => {
  net.disconnect(false);
  state = "menu";
  hasStartedOnce = false;
  hud.showMenu(false, false);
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
    holdingReviveKey = false;
    resetMovementKeys();
    hud.showMenu(true, net.isMultiplayer);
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
  if (state !== "playing" || player.downed) return;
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
  if (state !== "playing" || player.downed) return;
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
    case "KeyE":
      holdingReviveKey = true;
      break;
    case "KeyR":
      if (!player.downed) weapon.startReload();
      break;
    case "Digit1":
      if (!player.downed) weapon.switchWeapon("rifle");
      break;
    case "Digit2":
      if (!player.downed) weapon.switchWeapon("shotgun");
      break;
    case "Digit3":
      if (!player.downed) weapon.switchWeapon("knife");
      break;
    case "KeyQ":
    case "KeyV":
      if (!player.downed) weapon.tryKick(player, zombies, handleKickHit);
      break;
    case "KeyF":
      player.toggleFlashlight();
      audio.playEmptyClick();
      break;
    case "KeyM": {
      const bgmOn = audio.toggleBgm();
      hud.pushFeed(bgmOn ? "背景音樂：開啟 [M]" : "背景音樂：靜音 [M]", "pickup");
      break;
    }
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
    case "KeyE":
      holdingReviveKey = false;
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
  clientPredicted,
}) {
  hud.flashHitmarker(isHeadshot);
  hud.spawnDamageNumber(hitPoint, camera, totalDamage, isHeadshot);
  if (clientPredicted) return;

  if (severedParts && severedParts.length > 0) {
    for (const partLabel of severedParts) {
      score += 35;
      const text = `轟斷 ${zombie.label} 的${partLabel}！(+35)`;
      hud.pushFeed(text, "headshot");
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

function triggerGameOver(scoreboard = null) {
  state = "gameover";
  weapon.isTriggerHeld = false;
  weapon.isAiming = false;
  holdingReviveKey = false;
  resetMovementKeys();
  hud.setDownedBanner(false);
  hud.updateRevivePrompt(null, 0);
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
  hud.showGameOver(
    {
      wave: zombies.wave,
      kills,
      headshots,
      score,
    },
    scoreboard,
    net.isClient
  );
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

  // In multiplayer, simulation continues running even when local menu/pause is open so peers stay in sync
  const simulateMatch =
    state === "playing" || (net.isMultiplayer && net.matchStarted && state === "paused");

  if (simulateMatch) {
    const isPlaying = state === "playing";
    weapon.holder.visible = isPlaying && !player.downed;
    if (isPlaying) {
      player.update(dt, world.obstacles, weapon.isAiming);
      weapon.update(dt, player, zombies, world.shootableMeshes, handleShotHit);
    } else {
      weapon.setLaserVisible(false);
    }

    remotePlayers.update(dt);

    // Co-op Revive interaction (hold [E] near downed teammate)
    if (net.isMultiplayer && isPlaying && !player.downed) {
      const downedFriend = remotePlayers.findNearestDowned(player.position, 2.7);
      if (downedFriend) {
        if (holdingReviveKey) {
          if (net.isHost) {
            for (const c of net.clients.values()) {
              if (c.id === downedFriend.id && c.state.downed) {
                c.state.reviveProgress = Math.min(1, (c.state.reviveProgress || 0) + dt / 2.5);
                hud.updateRevivePrompt(downedFriend.name, c.state.reviveProgress);
                if (c.state.reviveProgress >= 1) {
                  hostReviveTarget(c.id, net.localName);
                }
                break;
              }
            }
          } else {
            net.sendToHost({ t: "reviveTick", targetId: downedFriend.id, dt });
            hud.updateRevivePrompt(downedFriend.name, downedFriend.reviveProgress || 0.05);
          }
        } else {
          hud.updateRevivePrompt(downedFriend.name, 0);
        }
      } else {
        hud.updateRevivePrompt(null, 0);
      }
    } else {
      hud.updateRevivePrompt(null, 0);
    }

    hud.setDownedBanner(net.isMultiplayer && player.downed && isPlaying);

    // Zombie & Network Tick
    if (net.isClient) {
      zombies.updateClientMirror(dt, elapsed, player, camera, {
        onClientPickupRequest: (pId) => net.sendToHost({ t: "pickupReq", pId }),
      });

      // Send client player state at 20Hz
      pSyncTimer += dt;
      if (pSyncTimer >= 0.05) {
        pSyncTimer = 0;
        net.sendToHost({
          t: "pState",
          x: Number(player.position.x.toFixed(2)),
          y: Number(player.position.y.toFixed(2)),
          z: Number(player.position.z.toFixed(2)),
          yaw: Number(player.yaw.toFixed(3)),
          pitch: Number(player.pitch.toFixed(3)),
          weapon: weapon.currentId,
          flash: player.flashlightOn,
          hp: Math.round(player.hp),
          downed: player.downed,
        });
      }
    } else {
      // Solo OR Host authoritative simulation
      const extraTargets = [];
      if (net.isHost) {
        for (const c of net.clients.values()) {
          extraTargets.push({
            id: c.id,
            x: c.state.x || 0,
            z: c.state.z || 0,
            downed: !!c.state.downed,
          });
        }
      }
      const squadCount = net.isHost ? 1 + net.clients.size : 1;

      zombies.update(
        dt,
        elapsed,
        player,
        weapon,
        camera,
        {
          onPlayerHit: (dmg) => {
            if (player.downed) return;
            audio.playPlayerHurt();
            hud.flashDamage();
            const dead = player.takeDamage(dmg);
            if (dead) {
              if (net.isHost && net.clients.size > 0) {
                player.setDowned(true);
                weapon.isTriggerHeld = false;
                weapon.isAiming = false;
                hud.pushFeed("你已倒地！等待隊友按 [E] 救援！", "headshot");
                hostCheckSquadWipe();
              } else {
                triggerGameOver();
              }
            }
          },
          onRemotePlayerHit: (targetId, dmg) => {
            if (net.isHost) {
              net.sendToPlayerId(targetId, { t: "pDmg", targetId, dmg });
            }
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
            if (net.isHost) {
              // Auto-revive all downed squadmates & grant bonus to everyone!
              if (player.downed) {
                player.revive(75);
                localReviveProgress = 0;
                hud.pushFeed("波次結束，你已自動復活！", "pickup");
              }
              for (const c of net.clients.values()) {
                c.state.score += waveBonus;
                if (c.state.downed) {
                  c.state.downed = false;
                  c.state.hp = 75;
                  c.state.reviveProgress = 0;
                }
              }
              net.broadcast({ t: "wave", kind: "clear", wave: clearedWave, bonus: waveBonus });
            }
          },
          onWaveBanner: (nextWave) => {
            world.respawnBarrels();
            world.respawnDestructibleProps();
            hud.showBanner(`WAVE ${nextWave}`, 2.4);
            hud.pushFeed(`第 ${nextWave} 波喪屍來襲！（汽油桶已重新補充）`);
            if (net.isHost) {
              net.broadcast({ t: "zEvent", kind: "barrelRespawn" });
              net.broadcast({ t: "wave", kind: "start", wave: nextWave });
            }
          },
        },
        extraTargets,
        squadCount
      );

      // Respawn shattered wooden supply crates dynamically over time!
      world.tickCrateRespawns(dt, (created) => {
        if (net.isHost) {
          net.broadcast({
            t: "zEvent",
            kind: "crateSpawn",
            id: created.id,
            x: Number(created.position.x.toFixed(2)),
            z: Number(created.position.z.toFixed(2)),
            ry: Number(created.rotY.toFixed(2)),
          });
        }
      });

      // Host periodic network broadcasts (20Hz players, 15Hz zombies)
      if (net.isHost) {
        pSyncTimer += dt;
        if (pSyncTimer >= 0.05) {
          pSyncTimer = 0;
          const playersPayload = buildHostPlayersPayload();
          latestSquadList = playersPayload;
          remotePlayers.syncPlayers(playersPayload, net.localId);
          net.broadcast({ t: "pSync", players: playersPayload });
          hostCheckSquadWipe();
        }
        zSyncTimer += dt;
        if (zSyncTimer >= 0.066) {
          zSyncTimer = 0;
          net.broadcast({ t: "zSync", ...zombies.exportSnapshot() });
        }
      }
    }

    // Update Squad HUD panel & dynamic suspense BGM tension (~5Hz)
    squadHudTimer += dt;
    if (squadHudTimer >= 0.2) {
      squadHudTimer = 0;
      if (net.isMultiplayer) {
        hud.updateSquadPanel(latestSquadList);
      } else {
        hud.updateSquadPanel([]);
      }

      // Compute dynamic horror music tension from nearest zombie & player HP
      let nearestDist = 24;
      for (let i = 0; i < zombies.zombies.length; i++) {
        const z = zombies.zombies[i];
        if (!z.alive) continue;
        const d = Math.hypot(z.position.x - player.position.x, z.position.z - player.position.z);
        if (d < nearestDist) nearestDist = d;
      }
      const proxTension = Math.max(0, 1 - nearestDist / 14);
      const hpTension = player.downed ? 1.0 : Math.max(0, (65 - player.hp) / 65);
      audio.setMusicTension(Math.min(1, proxTension * 0.72 + hpTension * 0.55));
    }

    if (isPlaying) {
      hud.update(dt, elapsed, player, weapon, zombies, score, remotePlayers.getList());
    }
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
