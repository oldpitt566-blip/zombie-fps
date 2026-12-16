import * as THREE from "three";
import { buildWorld } from "./world.js?v=14";
import { SoundEngine } from "./audio.js?v=9";
import { PlayerController } from "./player.js?v=14";
import { WeaponSystem } from "./weapon.js?v=12";
import { ZombieManager } from "./zombies.js?v=14";
import { HudController } from "./hud.js?v=9";
import { NetworkManager, sanitizeRoomCode } from "./net.js?v=9";
import { RemotePlayerManager } from "./peers.js?v=9";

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

// Mode selector (Survival vs Extraction vs Rescue)
let gameMode = "survival";
const modeButtons = document.querySelectorAll(".m-btn");
modeButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const m = btn.dataset.mode;
    gameMode = m === "extraction" ? "extraction" : m === "rescue" ? "rescue" : "survival";
    modeButtons.forEach((b) => b.classList.toggle("active", b.dataset.mode === gameMode));
  });
});

// Roguelite Perk Catalog (Post-Wave 3-Choice Cards)
const PERK_CATALOG = [
  {
    id: "incendiary",
    icon: "🔥",
    name: "燃燒霰彈",
    desc: "霰彈槍附加烈焰燃燒效果，命中喪屍造成持續燒傷並照亮黑夜！",
  },
  {
    id: "pierce",
    icon: "⚡",
    name: "穿甲步槍彈",
    desc: "步槍子彈可額外貫穿 +2 隻喪屍，一發橫掃整排屍潮！",
  },
  {
    id: "headshotHeal",
    icon: "🩸",
    name: "爆頭吸血",
    desc: "每次爆頭擊殺喪屍立即回復 +14 HP（每層疊加）！",
  },
  {
    id: "killRefill",
    icon: "🔄",
    name: "擊殺自動回彈",
    desc: "擊殺喪屍自動補充彈匣與備彈，火力永不斷線！",
  },
  {
    id: "shockwaveKick",
    icon: "🥾",
    name: "飛踢衝擊波",
    desc: "飛踢附帶擴散衝擊波與超強擊飛，將喪屍踹去撞汽油桶可直接引爆！",
  },
  {
    id: "armorVest",
    icon: "🛡️",
    name: "重裝防彈衣",
    desc: "最大生命值 +30 HP，並立刻回復大量生命值！",
  },
  {
    id: "reloadSpeed",
    icon: "⚙️",
    name: "極速換彈＋彈藥箱",
    desc: "換彈速度 +28%，並立即補充 +60 步槍與 +14 霰彈備彈！",
  },
  {
    id: "katanaFury",
    icon: "⚔️",
    name: "武士刀狂斬",
    desc: "武士刀近戰傷害 +35%、揮砍攻速 +20%，近身割草更爽快！",
  },
];

let armorPerkLevel = 0;
let activePerkChoices = null;
let onPerkDraftComplete = null;
let airdropTimer = 26;
let isBloodMoonActive = false;

// Extraction & Rescue Mode runtime state
let extractionPhase = "none"; // "none" | "generators" | "holdout" | "extract"
let extractionTimer = 60;
let extractionSpawnTick = 0;
let extractionBossSpawned = false;
let rescueSpawnTick = 0;
let girlHurtFeedCooldown = 0;

function refreshPerkChips() {
  const chips = [];
  for (const p of PERK_CATALOG) {
    const lvl = p.id === "armorVest" ? armorPerkLevel : weapon.perks[p.id] || 0;
    if (lvl > 0) chips.push({ icon: p.icon, name: p.name, level: lvl });
  }
  hud.updateActivePerks(chips);
}

function selectPerkChoice(perk) {
  if (!perk || state !== "perkDraft") return;
  if (perk.id === "armorVest") {
    armorPerkLevel += 1;
    player.boostMaxHp(30);
  } else {
    weapon.applyPerk(perk.id);
  }
  audio.playPickup();
  hud.flashPickup();
  hud.pushFeed(`✨ 裝備強化卡：${perk.icon} ${perk.name}`, "pickup");
  refreshPerkChips();
  hud.hidePerkDraft();

  const cb = onPerkDraftComplete;
  activePerkChoices = null;
  onPerkDraftComplete = null;
  state = "playing";
  if (cb) cb();
  canvas.requestPointerLock();
}

function openPerkDraft(title, onComplete) {
  state = "perkDraft";
  zombies.pauseWaveAdvance = true;
  weapon.isTriggerHeld = false;
  weapon.isAiming = false;
  holdingReviveKey = false;
  resetMovementKeys();

  const pool = [...PERK_CATALOG];
  const picked = [];
  for (let i = 0; i < 3 && pool.length > 0; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const item = pool.splice(idx, 1)[0];
    picked.push({
      ...item,
      level: item.id === "armorVest" ? armorPerkLevel : weapon.perks[item.id] || 0,
    });
  }
  activePerkChoices = picked;
  onPerkDraftComplete = onComplete;
  hud.showPerkDraft(title, picked, selectPerkChoice);
  if (document.pointerLockElement === canvas) {
    document.exitPointerLock();
  }
}

function setBloodMoonState(active) {
  isBloodMoonActive = !!active;
  world.setBloodMoon(isBloodMoonActive);
  zombies.setBlackoutMode(isBloodMoonActive);
  hud.setBloodMoonBadge(isBloodMoonActive);
  if (isBloodMoonActive) {
    if (!player.flashlightOn) player.toggleFlashlight();
    hud.showBanner("🌑 血月停電夜降臨！", 3.0);
    hud.pushFeed("🌑 火把全數熄滅！依靠手電筒與黑暗中發光的喪屍雙眼求生！", "headshot");
  }
}

function resetRunEventsAndMode() {
  armorPerkLevel = 0;
  activePerkChoices = null;
  onPerkDraftComplete = null;
  airdropTimer = 24;
  extractionPhase = "none";
  extractionTimer = 60;
  extractionSpawnTick = 0;
  extractionBossSpawned = false;
  rescueSpawnTick = 0;
  girlHurtFeedCooldown = 0;
  setBloodMoonState(false);
  world.clearAirdrops();
  world.clearExtraction();
  world.clearRescueMission();
  world.resetGroundWeapons();
  world.resetChickens(4);
  hud.hidePerkDraft();
  hud.updateBossBar(null);
  hud.updateSuperBuff(null);
  hud.setExtractionObjective(null);
  hud.updateRescueGirlBar(null);
  refreshPerkChips();

  if (gameMode === "extraction") {
    extractionPhase = "generators";
    world.setupExtraction();
    zombies.pauseWaveAdvance = true;
    hud.setExtractionObjective("⚡ 前往 3 個角落長按 [E] 啟動發電機 (0 / 3)");
  } else if (gameMode === "rescue") {
    world.setupRescueMission();
    zombies.pauseWaveAdvance = true;
    hud.setExtractionObjective("👧 在封鎖區中尋找「紅衣小女孩」並護送她到四周的逃離之門！");
  }
}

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
  resetRunEventsAndMode();
  world.respawnBarrels();
  world.respawnDestructibleProps();
  world.resetSupplyCrates(7);
  hasStartedOnce = true;
  net.matchStarted = true;

  const squadCount = 1 + net.clients.size;
  if (gameMode === "extraction") {
    zombies.wave = 1;
    zombies.toSpawn = 8;
    zombies.spawnTimer = 1.0;
    hud.showBanner("🚁 撤離行動開始", 2.8);
    hud.pushFeed("撤離模式：前往 3 個角落長按 [E] 啟動發電機！", "pickup");
  } else if (gameMode === "rescue") {
    zombies.wave = 1;
    zombies.toSpawn = 9;
    zombies.spawnTimer = 0.9;
    hud.showBanner("👧 救援任務：尋找紅衣小女孩", 3.0);
    hud.pushFeed("救援模式：找到紅衣小女孩並護送她前往四周的【逃離之門】！", "pickup");
  } else {
    zombies.startWave(
      1,
      (w) => {
        hud.showBanner(`WAVE ${w}`);
        hud.pushFeed(`合作生存開始！第 ${w} 波來襲！`, "pickup");
      },
      squadCount
    );
  }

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
  resetRunEventsAndMode();
  world.respawnBarrels();
  world.respawnDestructibleProps();
  world.resetSupplyCrates(7);
  hasStartedOnce = true;

  if (gameMode === "extraction") {
    zombies.wave = 1;
    zombies.toSpawn = 8;
    zombies.spawnTimer = 1.0;
    hud.showBanner("🚁 撤離行動開始", 2.8);
    hud.pushFeed("撤離模式：前往場地 3 個角落長按 [E] 啟動發電機！", "pickup");
  } else if (gameMode === "rescue") {
    zombies.wave = 1;
    zombies.toSpawn = 9;
    zombies.spawnTimer = 0.9;
    hud.showBanner("👧 救援任務：尋找紅衣小女孩", 3.0);
    hud.pushFeed("救援模式：找到場地中的紅衣小女孩，帶她前往四周的【逃離之門】！", "pickup");
  } else {
    zombies.startWave(1, (w) => {
      hud.showBanner(`WAVE ${w}`);
      hud.pushFeed(`第 ${w} 波喪屍逼近中！`);
    });
  }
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
    if (state !== "perkDraft") {
      state = "playing";
      hud.showPlaying();
    }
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

const WEAPON_ORDER = ["pistol", "knife", "rifle", "shotgun", "bat", "chicken"];
window.addEventListener("wheel", (e) => {
  if (state !== "playing" || player.downed) return;
  const avail = WEAPON_ORDER.filter((id) => weapon.unlocked.has(id));
  if (avail.length <= 1) return;
  const idx = Math.max(0, avail.indexOf(weapon.currentId));
  const delta = e.deltaY >= 0 ? 1 : -1;
  const next = avail[(idx + delta + avail.length) % avail.length];
  weapon.switchWeapon(next);
});

function tryPickupNearbyGroundItem() {
  if (player.downed) return false;
  const near = world.findNearestGroundInteractable(player.position, 2.9);
  if (!near) return false;

  if (near.type === "weapon") {
    const gw = near.item;
    const isNew = weapon.unlockWeapon(gw.kind, true);
    world.removeGroundWeapon(gw);
    audio.playPickup();
    hud.flashPickup();
    hud.pushFeed(
      isNew ? `🔫 撿起武器：${gw.label}！` : `🔫 撿起 ${gw.label}（補充大量彈藥）`,
      "pickup"
    );
    return true;
  }

  if (near.type === "chicken") {
    const chk = near.item;
    world.grabRoamingChicken(chk);
    weapon.unlockWeapon("chicken", true);
    if (audio.playChickenCluck) audio.playChickenCluck();
    else audio.playPickup();
    hud.flashPickup();
    hud.showBanner("🐔 抓到戰鬥雞！左鍵生蛋攻擊！", 2.4);
    hud.pushFeed("🐔 抓起戰鬥雞！按左鍵狂生爆蛋砸喪屍！", "pickup");
    // Spawn a replacement roaming chicken elsewhere later
    setTimeout(() => {
      if (world.roamingChickens.length < 3) world.spawnRoamingChicken();
    }, 18000);
    return true;
  }
  return false;
}

// Keyboard controls
window.addEventListener("keydown", (e) => {
  if (state === "perkDraft" && activePerkChoices) {
    if (e.code === "Digit1" && activePerkChoices[0]) selectPerkChoice(activePerkChoices[0]);
    else if (e.code === "Digit2" && activePerkChoices[1]) selectPerkChoice(activePerkChoices[1]);
    else if (e.code === "Digit3" && activePerkChoices[2]) selectPerkChoice(activePerkChoices[2]);
    return;
  }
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
      if (!player.downed) weapon.switchWeapon("pistol");
      break;
    case "Digit2":
      if (!player.downed) weapon.switchWeapon("knife");
      break;
    case "Digit3":
      if (!player.downed) weapon.switchWeapon("rifle");
      break;
    case "Digit4":
      if (!player.downed) weapon.switchWeapon("shotgun");
      break;
    case "Digit5":
      if (!player.downed) weapon.switchWeapon("bat");
      break;
    case "Digit6":
      if (!player.downed) weapon.switchWeapon("chicken");
      break;
    case "KeyQ":
    case "KeyV":
      if (!player.downed) weapon.tryKick(player, zombies, handleKickHit);
      break;
    case "KeyF":
      // Smart [F]: Pick up nearby ground weapon / grab roaming chicken first; otherwise toggle flashlight!
      if (!tryPickupNearbyGroundItem()) {
        player.toggleFlashlight();
        audio.playEmptyClick();
      }
      break;
    case "KeyT":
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
  isNeckKill,
  isEggHit,
  isEggBlind,
  killed,
  headExploded,
  severedParts,
  splashKills,
  hitPoint,
  clientPredicted,
}) {
  if (isEggBlind) {
    hud.flashHitmarker(true);
    hud.pushFeed(`🍳 滿臉蛋液致盲！${zombie.label} 暈頭轉向原地胡亂揮手 5 秒！`, "pickup");
    return;
  }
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

    // Roguelite Perk Triggers: Headshot Lifesteal & Kill Ammo Refill!
    if (isHeadshot && weapon.perks.headshotHeal > 0) {
      const healAmt = 14 * weapon.perks.headshotHeal;
      player.heal(healAmt);
      hud.flashPickup();
    }
    if (weapon.perks.killRefill > 0) {
      weapon.refillAmmoOnKill();
    }

    if (zombie.isBoss) {
      hud.showBanner("🍩 擊敗甜甜圈暴食巨屍 BOSS！", 3.2);
      hud.pushFeed(`🏆 終結 ${zombie.label}！(+${zombie.score + bonus})`, "pickup");
    } else if (isNeckKill) {
      headshots += 1;
      hud.pushFeed(`⚔️ 斬首一擊必殺 ${zombie.label}！(+${zombie.score + bonus})`, "headshot");
    } else if (isEggHit) {
      if (isHeadshot) headshots += 1;
      hud.pushFeed(`🍳 雞蛋砸死 ${zombie.label}！(+${zombie.score + bonus})`, "blast");
    } else if (headExploded) {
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

function triggerGameOver(scoreboard = null, isVictory = false, customTitle = null) {
  state = "gameover";
  weapon.isTriggerHeld = false;
  weapon.isAiming = false;
  holdingReviveKey = false;
  resetMovementKeys();
  hud.setDownedBanner(false);
  hud.updateRevivePrompt(null, 0);
  hud.hidePerkDraft();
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
    net.isClient,
    isVictory,
    customTitle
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

    // Co-op Revive OR Extraction Generator interaction (hold [E])
    let promptShown = false;
    if (net.isMultiplayer && isPlaying && !player.downed) {
      const downedFriend = remotePlayers.findNearestDowned(player.position, 2.7);
      if (downedFriend) {
        promptShown = true;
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
      }
    }

    // Extraction Mode: Hold [E] near offline Field Generators -> Signal Flare -> 60s Holdout -> Enter Green LZ!
    if (!promptShown && gameMode === "extraction" && isPlaying && !player.downed && !net.isClient) {
      if (extractionPhase === "generators") {
        let nearGen = null;
        for (const gen of world.generators) {
          if (gen.active) continue;
          const d = Math.hypot(player.position.x - gen.position.x, player.position.z - gen.position.z);
          if (d < 3.1) {
            nearGen = gen;
            break;
          }
        }
        if (nearGen) {
          promptShown = true;
          if (holdingReviveKey) {
            nearGen.progress = Math.min(1, nearGen.progress + dt / 2.8);
            hud.updateActionPrompt(`⚡ 啟動 ${nearGen.label} 中...`, nearGen.progress);
            if (nearGen.progress >= 1) {
              world.setGeneratorActive(nearGen);
              audio.playWaveHorn();
              const onlineCount = world.generators.filter((g) => g.active).length;
              score += 300;
              hud.pushFeed(`⚡ ${nearGen.label} 已啟動！(${onlineCount}/3) +300 分`, "pickup");
              world.spawnAirdrop();
              hud.pushFeed("🪂 軍用空投補給已投放至戰場！", "pickup");

              if (onlineCount >= world.generators.length) {
                extractionPhase = "holdout";
                extractionTimer = 60;
                extractionBossSpawned = false;
                world.launchSignalFlare(player.position);
                hud.showBanner("🚨 信號彈升空！撐過最後 60 秒！", 3.5);
                hud.pushFeed("🚨 撤離直升機抵達倒數 60 秒！巨大屍潮與甜甜圈 Boss 來襲！", "headshot");
                openPerkDraft("⚡ 發電機全數啟動！選擇最終強化卡", () => {
                  zombies.pauseWaveAdvance = true;
                  zombies.wave = 3;
                  zombies.toSpawn = 24;
                  const boss = zombies.spawnBossNow(player.position, 1);
                  if (boss) hud.showBanner("🍩 甜甜圈暴食巨屍 BOSS 擋路！", 3.0);
                  extractionBossSpawned = true;
                });
              } else {
                hud.setExtractionObjective(`⚡ 前往角落長按 [E] 啟動發電機 (${onlineCount} / 3)`);
                openPerkDraft(`⚡ 發電機 (${onlineCount}/3) 啟動！三選一強化卡`, () => {
                  zombies.pauseWaveAdvance = true;
                  zombies.wave = onlineCount + 1;
                  zombies.toSpawn += 10;
                });
              }
            }
          } else {
            hud.updateActionPrompt(`長按 [E] 啟動 ${nearGen.label}`, nearGen.progress);
          }
        }
      }
    }
    if (!promptShown && isPlaying && !player.downed) {
      const nearGround = world.findNearestGroundInteractable(player.position, 2.9);
      if (nearGround) {
        promptShown = true;
        hud.updateActionPrompt(nearGround.label, 0);
      }
    }
    if (!promptShown) {
      hud.updateRevivePrompt(null, 0);
    }

    // Military Supply Airdrops (spawn periodically + collect when walking up to landed crate!)
    if (!net.isClient && isPlaying) {
      airdropTimer -= dt;
      if (airdropTimer <= 0 && world.airdrops.length < 1) {
        airdropTimer = 32 + Math.random() * 14;
        const drop = world.spawnAirdrop();
        hud.pushFeed(`🪂 軍用空投降落中！趕快衝去搶奪：${drop.buff.label}`, "pickup");
      }
      for (let i = world.airdrops.length - 1; i >= 0; i--) {
        const drop = world.airdrops[i];
        if (!drop.landed || player.downed) continue;
        const d = Math.hypot(player.position.x - drop.position.x, player.position.z - drop.position.z);
        if (d < 2.2) {
          weapon.activateSuperBuff(drop.buff.kind, drop.buff.label, 15);
          weapon.addAmmo(45, 10);
          player.heal(25);
          audio.playPickup();
          hud.flashPickup();
          hud.showBanner(`🪂 獲得空投：${drop.buff.label}`, 2.5);
          hud.pushFeed(`⚡ 搶奪軍用空投！啟動 ${drop.buff.label} ＋ 彈藥與醫療補給！`, "pickup");
          world.removeAirdrop(drop);
        }
      }
    }

    // Rescue Mode: Find Red-Dress Little Girl -> 1.5x Zombie Surge -> Escort Slowly to Random Perimeter Escape Door!
    if (gameMode === "rescue" && isPlaying && !net.isClient) {
      world.updateRescue(dt, elapsed, player.position);
      const { girl, escapeDoor } = world.getRescueState();
      if (girlHurtFeedCooldown > 0) girlHurtFeedCooldown = Math.max(0, girlHurtFeedCooldown - dt);

      if (girl && girl.alive) {
        const dPlayerGirl = Math.hypot(player.position.x - girl.position.x, player.position.z - girl.position.z);

        if (!girl.found) {
          // Search phase: steady moderate horde
          rescueSpawnTick -= dt;
          if (rescueSpawnTick <= 0) {
            rescueSpawnTick = 3.6;
            if (zombies.getAliveCount() < 10) zombies.toSpawn += 2;
          }
          if (dPlayerGirl < 2.65 || (dPlayerGirl < 3.8 && holdingReviveKey)) {
            world.setRescueGirlFound();
            // Multiply zombies by 1.5x immediately upon rescuing the girl!
            zombies.boostHordeMultiplier(1.5);
            audio.playWaveHorn();
            score += 500;
            hud.flashPickup();
            hud.showBanner("👧 找到紅衣小女孩！喪屍暴增 1.5 倍！", 3.4);
            hud.pushFeed("🚨 接到紅衣小女孩！喪屍數量暴增 1.5 倍！請放慢腳步保護她前往綠色【逃離之門】！", "headshot");
            hud.setExtractionObjective("🚪 放慢腳步護送紅衣小女孩前往四周的綠色【逃離之門】！（喪屍 x1.5）");
          } else if (!promptShown && dPlayerGirl < 5.0) {
            promptShown = true;
            hud.updateActionPrompt("靠近或按 [E] 接走紅衣小女孩", 0);
          }
        } else {
          // Escort phase: 1.5x zombie count (cap 15 instead of 10, faster spawn rate!)
          rescueSpawnTick -= dt;
          if (rescueSpawnTick <= 0) {
            rescueSpawnTick = 2.4;
            if (zombies.getAliveCount() < 15) zombies.toSpawn += 3;
          }
          // Check if the Red-Dress Little Girl reached the Escape Door!
          if (escapeDoor && escapeDoor.unlocked) {
            const dGirlDoor = Math.hypot(
              girl.position.x - escapeDoor.position.x,
              girl.position.z - escapeDoor.position.z
            );
            if (dGirlDoor < escapeDoor.radius) {
              score += 2500;
              audio.playWaveHorn();
              triggerGameOver(
                net.isHost ? buildHostPlayersPayload() : null,
                true,
                "👧 救援成功！安全護送紅衣小女孩逃離！"
              );
            }
          }
        }
        hud.updateRescueGirlBar(girl, player.position);
      } else {
        hud.updateRescueGirlBar(null);
      }
    }

    // Extraction Mode continuous trickle, 60s Final Holdout countdown, and Helipad Victory check!
    if (gameMode === "extraction" && isPlaying && !net.isClient) {
      if (extractionPhase === "generators") {
        extractionSpawnTick -= dt;
        if (extractionSpawnTick <= 0) {
          extractionSpawnTick = 3.5;
          if (zombies.getAliveCount() < 11) zombies.toSpawn += 3;
        }
      } else if (extractionPhase === "holdout") {
        extractionTimer = Math.max(0, extractionTimer - dt);
        hud.setExtractionObjective(`🚨 信號彈升空！撐過最後屍潮：${Math.ceil(extractionTimer)} 秒`);
        // Trigger Blood Moon Blackout at 30s left for ultimate climax!
        if (extractionTimer <= 30 && !isBloodMoonActive) {
          setBloodMoonState(true);
        }
        extractionSpawnTick -= dt;
        if (extractionSpawnTick <= 0) {
          extractionSpawnTick = 2.6;
          if (zombies.getAliveCount() < 16) zombies.toSpawn += 4;
        }
        if (extractionTimer <= 0) {
          extractionPhase = "extract";
          world.setExtractionZoneActive(true);
          audio.playWaveHorn();
          hud.showBanner("🚁 撤離區開啟！衝入中央綠色區域！", 3.4);
          hud.setExtractionObjective("🚁 撤離點已就緒！立刻進入中央綠色發光區逃出生天！");
        }
      } else if (extractionPhase === "extract") {
        const extZone = world.getExtractionZone();
        if (extZone && extZone.active && !player.downed) {
          const d = Math.hypot(player.position.x - extZone.position.x, player.position.z - extZone.position.z);
          if (d < extZone.radius) {
            score += 2000;
            setBloodMoonState(false);
            triggerGameOver(net.isHost ? buildHostPlayersPayload() : null, true);
          }
        }
      }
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
      // In Rescue Mode after finding the Red-Dress Little Girl, zombies actively hunt & attack her!
      if (gameMode === "rescue") {
        const rs = world.getRescueState();
        if (rs && rs.girl && rs.girl.alive && rs.girl.found) {
          extraTargets.push({
            id: "rescue_girl",
            x: rs.girl.position.x,
            z: rs.girl.position.z,
            downed: false,
            isGirl: true,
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
          onPlayerHit: (dmg, reason = null) => {
            if (player.downed) return;
            audio.playPlayerHurt();
            hud.flashDamage();
            if (reason) hud.pushFeed(`⚠️ ${reason} (-${dmg} HP)`, "headshot");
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
          onBurnKill: (z, splashKills) => {
            kills += 1;
            score += z.score;
            hud.pushFeed(`🔥 烈焰燒死 ${z.label} (+${z.score})`, "blast");
            for (const sk of splashKills || []) {
              kills += 1;
              score += sk.score;
            }
          },
          onKickedZombieHitBarrel: (barrel) => {
            world.detonateBarrel(barrel, (b) => {
              hud.pushFeed("🥾🔥 飛踢喪屍撞爆汽油桶！！", "blast");
              handleBarrelExplode(b, null);
            });
          },
          onBossSpawn: (boss) => {
            audio.playWaveHorn();
            hud.showBanner("🍩 甜甜圈暴食巨屍 BOSS 登場！", 3.4);
            hud.pushFeed(`⚠️ ${boss.label} 降臨！血量超厚，請瞄準【頭部弱點】集中火力！`, "headshot");
          },
          onBossAction: (kind) => {
            if (kind === "donut") hud.pushFeed("🍩 BOSS 投擲巨型粉紅甜甜圈！小心閃避！", "headshot");
            else if (kind === "slam") hud.pushFeed("💥 BOSS 震地衝擊波！快按 [Space] 跳躍躲避！", "blast");
            else if (kind === "charge") hud.pushFeed("⚡ BOSS 暴走衝鋒來襲！", "headshot");
          },
          onGirlHit: (dmg, z) => {
            const res = world.damageRescueGirl(dmg);
            audio.playPlayerHurt();
            if (girlHurtFeedCooldown <= 0) {
              girlHurtFeedCooldown = 1.2;
              hud.pushFeed(`⚠️ 紅衣小女孩被 ${z.label} 攻擊！剩餘 ${Math.round(res.hp)} HP！`, "headshot");
            }
            if (res.dead) {
              hud.showBanner("💀 紅衣小女孩遇害！任務失敗！", 3.0);
              triggerGameOver(
                net.isHost ? buildHostPlayersPayload() : null,
                false,
                "👧 紅衣小女孩遇害！救援任務失敗"
              );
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

            // Survival Mode: Show Post-Wave Roguelite 3-Choice Perk Draft!
            if (gameMode === "survival" && !net.isClient) {
              const nextWaveNum = clearedWave + 1;
              openPerkDraft(`第 ${clearedWave} 波清除！三選一戰術強化卡`, () => {
                zombies.pauseWaveAdvance = false;
                const triggerBloodMoon = nextWaveNum === 2 || (nextWaveNum >= 4 && nextWaveNum % 3 === 1);
                setBloodMoonState(triggerBloodMoon);
                zombies.startWave(
                  nextWaveNum,
                  (w, hasBoss) => {
                    world.respawnBarrels();
                    world.respawnDestructibleProps();
                    hud.showBanner(hasBoss ? `WAVE ${w} · 🍩 BOSS 來襲！` : `WAVE ${w}`, 2.6);
                    hud.pushFeed(
                      hasBoss
                        ? `第 ${w} 波來襲！巨型甜甜圈 BOSS 登場（弱點：頭部）！`
                        : `第 ${w} 波喪屍來襲！（汽油桶已重新補充）`
                    );
                    if (net.isHost) {
                      net.broadcast({ t: "zEvent", kind: "barrelRespawn" });
                      net.broadcast({ t: "wave", kind: "start", wave: w });
                    }
                  },
                  squadCount
                );
              });
            }
          },
          onWaveBanner: (nextWave, hasBoss) => {
            world.respawnBarrels();
            world.respawnDestructibleProps();
            hud.showBanner(hasBoss ? `WAVE ${nextWave} · 🍩 BOSS 來襲！` : `WAVE ${nextWave}`, 2.4);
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

    // Update Boss HP bar & Airdrop Super Buff bar
    hud.updateBossBar(zombies.getActiveBoss());
    hud.updateSuperBuff(weapon.superBuff);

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
    if (window.__previewCam) {
      const pc = window.__previewCam;
      camera.position.set(pc.x, pc.y, pc.z);
      camera.lookAt(pc.tx, pc.ty, pc.tz);
    } else {
      // Atmospheric slow orbit camera behind title overlay
      camera.position.set(Math.sin(elapsed * 0.14) * 14, 5.2, Math.cos(elapsed * 0.14) * 14);
      camera.lookAt(0, 1.4, 0);
    }
  } else {
    weapon.setLaserVisible(false);
  }

  renderer.render(scene, camera);
}

animate();
