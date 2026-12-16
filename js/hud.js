export class HudController {
  constructor() {
    this.hudEl = document.getElementById("hud");
    this.menuOverlay = document.getElementById("menu-overlay");
    this.menuSubtitle = document.getElementById("menu-subtitle");
    this.startBtn = document.getElementById("start-btn");
    this.gameoverOverlay = document.getElementById("gameover-overlay");
    this.restartBtn = document.getElementById("restart-btn");

    this.waveEl = document.getElementById("wave-value");
    this.zombiesLeftEl = document.getElementById("zombies-left");
    this.scoreEl = document.getElementById("score-value");
    this.waveBanner = document.getElementById("wave-banner");
    this.killFeed = document.getElementById("kill-feed");
    this.damageNumbers = document.getElementById("damage-numbers");
    this.squadPanel = document.getElementById("squad-panel");
    this.revivePrompt = document.getElementById("revive-prompt");
    this.reviveText = document.getElementById("revive-text");
    this.reviveBar = document.getElementById("revive-bar");
    this.downedBanner = document.getElementById("downed-banner");
    this.squadScoreboard = document.getElementById("squad-scoreboard");
    this.gameoverEyebrow = document.getElementById("gameover-eyebrow");
    this.gameoverTitle = document.getElementById("gameover-title");
    this.returnMenuBtn = document.getElementById("return-menu-btn");

    this.bossHpWrap = document.getElementById("boss-hp-wrap");
    this.bossNameEl = document.getElementById("boss-name");
    this.bossHpNumEl = document.getElementById("boss-hp-num");
    this.bossHpFillEl = document.getElementById("boss-hp-fill");

    this.bloodMoonBadge = document.getElementById("blood-moon-badge");
    this.superBuffBadge = document.getElementById("super-buff-badge");
    this.superBuffText = document.getElementById("super-buff-text");
    this.superBuffBar = document.getElementById("super-buff-bar");
    this.extractionHud = document.getElementById("extraction-hud");
    this.extractionObjText = document.getElementById("extraction-obj-text");
    this.girlHpWrap = document.getElementById("girl-hp-wrap");
    this.girlDistTag = document.getElementById("girl-dist-tag");
    this.girlHpNum = document.getElementById("girl-hp-num");
    this.girlHpFill = document.getElementById("girl-hp-fill");
    this.activePerksBar = document.getElementById("active-perks-bar");

    this.perkOverlay = document.getElementById("perk-overlay");
    this.perkTitle = document.getElementById("perk-title");
    this.perkCards = document.getElementById("perk-cards");

    this.crosshair = document.getElementById("crosshair");
    this.hitmarker = document.getElementById("hitmarker");
    this.headshotBadge = document.getElementById("headshot-badge");
    this.reloadIndicator = document.getElementById("reload-indicator");
    this.reloadBar = document.getElementById("reload-bar");

    this.hpBar = document.getElementById("hp-bar");
    this.hpText = document.getElementById("hp-text");
    this.staminaBar = document.getElementById("stamina-bar");
    this.flashlightStatus = document.getElementById("flashlight-status");

    this.slot1 = document.getElementById("slot-1");
    this.slot2 = document.getElementById("slot-2");
    this.slot3 = document.getElementById("slot-3");
    this.slot4 = document.getElementById("slot-4");
    this.slot5 = document.getElementById("slot-5");
    this.slot6 = document.getElementById("slot-6");
    this.ammoMag = document.getElementById("ammo-mag");
    this.ammoReserve = document.getElementById("ammo-reserve");

    this.damageOverlay = document.getElementById("damage-overlay");
    this.lowHpOverlay = document.getElementById("low-hp-overlay");
    this.pickupFlash = document.getElementById("pickup-flash");

    this.finalWave = document.getElementById("final-wave");
    this.finalKills = document.getElementById("final-kills");
    this.finalHeadshots = document.getElementById("final-headshots");
    this.finalScore = document.getElementById("final-score");

    this.radarCanvas = document.getElementById("radar-canvas");
    this.radarCtx = this.radarCanvas.getContext("2d");

    this.hitmarkerTimer = 0;
    this.headshotTimer = 0;
    this.damageFlashTimer = 0;
    this.pickupFlashTimer = 0;
    this.bannerTimer = 0;
  }

  showPlaying() {
    this.hudEl.classList.remove("hidden");
    this.menuOverlay.classList.add("hidden");
    this.gameoverOverlay.classList.add("hidden");
    if (this.perkOverlay) this.perkOverlay.classList.add("hidden");
  }

  showPerkDraft(title, choices, onSelect) {
    if (!this.perkOverlay || !this.perkCards) return;
    this.perkTitle.textContent = title || "選擇一項戰術強化";
    this.perkCards.innerHTML = "";
    choices.forEach((perk, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "perk-card";
      btn.innerHTML = `
        <span class="perk-hotkey">[${idx + 1}]</span>
        <span class="perk-lvl">${perk.level > 0 ? `Lv.${perk.level} → ${perk.level + 1}` : "NEW"}</span>
        <div class="perk-icon">${perk.icon}</div>
        <div class="perk-name">${this._esc(perk.name)}</div>
        <div class="perk-desc">${this._esc(perk.desc)}</div>
      `;
      btn.addEventListener("click", () => onSelect(perk));
      this.perkCards.appendChild(btn);
    });
    this.perkOverlay.classList.remove("hidden");
  }

  hidePerkDraft() {
    if (this.perkOverlay) this.perkOverlay.classList.add("hidden");
  }

  updateBossBar(boss) {
    if (!this.bossHpWrap) return;
    if (!boss) {
      this.bossHpWrap.classList.add("hidden");
      return;
    }
    this.bossHpWrap.classList.remove("hidden");
    this.bossNameEl.textContent = `🍩 ${boss.name}`;
    this.bossHpNumEl.textContent = `${boss.hp} / ${boss.maxHp}`;
    const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
    this.bossHpFillEl.style.width = `${pct.toFixed(1)}%`;
  }

  setBloodMoonBadge(active) {
    if (this.bloodMoonBadge) this.bloodMoonBadge.classList.toggle("hidden", !active);
  }

  updateSuperBuff(buff) {
    if (!this.superBuffBadge) return;
    if (!buff || buff.timer <= 0) {
      this.superBuffBadge.classList.add("hidden");
      return;
    }
    this.superBuffBadge.classList.remove("hidden");
    this.superBuffText.textContent = `⚡ ${buff.label} · ${buff.timer.toFixed(1)}s`;
    const pct = Math.max(0, Math.min(100, (buff.timer / Math.max(0.1, buff.maxTimer)) * 100));
    this.superBuffBar.style.width = `${pct.toFixed(1)}%`;
  }

  setExtractionObjective(text) {
    if (!this.extractionHud) return;
    if (!text) {
      this.extractionHud.classList.add("hidden");
      return;
    }
    this.extractionHud.classList.remove("hidden");
    this.extractionObjText.textContent = text;
  }

  updateRescueGirlBar(girl, playerPos = null) {
    if (!this.girlHpWrap) return;
    if (!girl || !girl.found) {
      this.girlHpWrap.classList.add("hidden");
      return;
    }
    this.girlHpWrap.classList.remove("hidden");
    const hp = Math.max(0, Math.round(girl.hp));
    const maxHp = Math.max(1, Math.round(girl.maxHp));
    this.girlHpNum.textContent = `${hp} / ${maxHp}`;
    this.girlHpFill.style.width = `${Math.max(0, Math.min(100, (hp / maxHp) * 100)).toFixed(1)}%`;

    if (playerPos && this.girlDistTag) {
      const dist = Math.hypot(playerPos.x - girl.position.x, playerPos.z - girl.position.z);
      const tooFar = dist > 8.5;
      this.girlDistTag.classList.toggle("warn", tooFar);
      this.girlDistTag.textContent = tooFar
        ? `⚠️ 走太快了！落後 ${dist.toFixed(1)}m`
        : `跟隨中 · ${dist.toFixed(1)}m`;
    }
  }

  updateActivePerks(perkChips) {
    if (!this.activePerksBar) return;
    if (!perkChips || perkChips.length === 0) {
      this.activePerksBar.innerHTML = "";
      return;
    }
    this.activePerksBar.innerHTML = perkChips
      .map((c) => `<span class="perk-chip">${c.icon} ${this._esc(c.name)} Lv.${c.level}</span>`)
      .join("");
  }

  updateActionPrompt(label, progress) {
    if (!this.revivePrompt) return;
    if (!label) {
      this.revivePrompt.classList.add("hidden");
      return;
    }
    this.revivePrompt.classList.remove("hidden");
    this.reviveText.textContent = label;
    this.reviveBar.style.width = `${Math.round(Math.min(1, Math.max(0, progress)) * 100)}%`;
  }

  showMenu(isPaused = false, isMultiplayer = false) {
    this.menuOverlay.classList.remove("hidden");
    this.gameoverOverlay.classList.add("hidden");
    this.startBtn.textContent = isPaused ? "繼續生存" : "單人進入封鎖區";
    this.startBtn.classList.toggle("hidden", isMultiplayer && !isPaused);
    this.menuSubtitle.textContent = isPaused
      ? "遊戲已暫停（多人模式中戰場仍持續進行）。點擊下方按鈕回到戰場。"
      : "支援單人與 2～4 人 P2P 合作生存。與隊友並肩守住火把防線，斷肢、爆頭、飛踢擊退喪屍潮！";
  }

  showGameOver(stats, scoreboard = null, isClient = false, isVictory = false, customTitle = null) {
    this.hudEl.classList.add("hidden");
    this.menuOverlay.classList.add("hidden");
    if (this.perkOverlay) this.perkOverlay.classList.add("hidden");
    this.gameoverOverlay.classList.remove("hidden");
    this.finalWave.textContent = String(stats.wave);
    this.finalKills.textContent = String(stats.kills);
    this.finalHeadshots.textContent = String(stats.headshots);
    this.finalScore.textContent = String(stats.score);

    if (this.gameoverEyebrow) {
      this.gameoverEyebrow.textContent = isVictory ? "MISSION COMPLETE" : "SIGNAL LOST";
      this.gameoverEyebrow.className = isVictory ? "eyebrow victory" : "eyebrow danger";
    }

    if (scoreboard && scoreboard.length > 1) {
      this.gameoverTitle.textContent = customTitle || (isVictory ? "🚁 全隊成功撤離！" : "全隊陣亡");
      this.squadScoreboard.classList.remove("hidden");
      const sorted = [...scoreboard].sort((a, b) => (b.score || 0) - (a.score || 0));
      this.squadScoreboard.innerHTML = sorted
        .map(
          (p, idx) =>
            `<div class="sb-row"><span>#${idx + 1} ${this._esc(p.name)}</span><span>擊殺 ${p.kills || 0} · 爆頭 ${p.headshots || 0} · <strong>${p.score || 0} 分</strong></span></div>`
        )
        .join("");
      this.returnMenuBtn.classList.remove("hidden");
      if (isClient) {
        this.restartBtn.textContent = "等待房主重新部署...";
        this.restartBtn.disabled = true;
      } else {
        this.restartBtn.textContent = "全隊重新部署";
        this.restartBtn.disabled = false;
      }
    } else {
      this.gameoverTitle.textContent = customTitle || (isVictory ? "🚁 成功撤離封鎖區！" : "你陣亡了");
      this.squadScoreboard.classList.add("hidden");
      this.returnMenuBtn.classList.remove("hidden");
      this.restartBtn.textContent = isVictory ? "再來一局" : "重新部署";
      this.restartBtn.disabled = false;
    }
  }

  _esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  updateSquadPanel(players) {
    if (!this.squadPanel) return;
    if (!players || players.length <= 1) {
      this.squadPanel.classList.add("hidden");
      return;
    }
    this.squadPanel.classList.remove("hidden");
    this.squadPanel.innerHTML = players
      .map((p) => {
        const hp = Math.max(0, Math.round(p.hp || 0));
        const downedCls = p.downed ? " downed" : "";
        const statusText = p.downed ? "⚠ 倒地" : `${hp} HP`;
        return `<div class="squad-row${downedCls}">
          <div class="squad-top"><span>${this._esc(p.name)}</span><span>${statusText}</span></div>
          <div class="squad-hp-track"><div class="squad-hp-fill" style="width:${p.downed ? 100 : hp}%"></div></div>
        </div>`;
      })
      .join("");
  }

  updateRevivePrompt(targetName, progress) {
    if (!this.revivePrompt) return;
    if (!targetName) {
      this.revivePrompt.classList.add("hidden");
      return;
    }
    this.revivePrompt.classList.remove("hidden");
    this.reviveText.textContent =
      progress > 0 ? `正在救援 ${targetName}...` : `長按 [E] 救援 ${targetName}`;
    this.reviveBar.style.width = `${Math.round(Math.min(1, progress) * 100)}%`;
  }

  setDownedBanner(visible) {
    if (!this.downedBanner) return;
    this.downedBanner.classList.toggle("hidden", !visible);
  }

  flashHitmarker(isHeadshot) {
    this.hitmarkerTimer = isHeadshot ? 0.2 : 0.11;
    this.hitmarker.classList.remove("hidden");
    this.hitmarker.classList.toggle("crit", isHeadshot);
    if (isHeadshot) {
      this.headshotTimer = 0.45;
      this.headshotBadge.classList.remove("hidden");
    }
  }

  flashDamage() {
    this.damageFlashTimer = 0.28;
    this.damageOverlay.style.opacity = "0.9";
  }

  flashPickup() {
    this.pickupFlashTimer = 0.25;
    this.pickupFlash.style.opacity = "0.85";
  }

  showBanner(text, duration = 2.2) {
    this.waveBanner.textContent = text;
    this.waveBanner.classList.remove("hidden");
    this.bannerTimer = duration;
  }

  pushFeed(text, kind = "normal") {
    const el = document.createElement("div");
    el.className = `feed-item${kind !== "normal" ? " " + kind : ""}`;
    el.textContent = text;
    this.killFeed.appendChild(el);
    while (this.killFeed.children.length > 5) {
      this.killFeed.removeChild(this.killFeed.firstChild);
    }
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 3200);
  }

  spawnDamageNumber(worldPos, camera, amount, isHeadshot = false) {
    if (!this.damageNumbers || !worldPos) return;
    const projected = worldPos.clone().project(camera);
    if (projected.z > 1) return; // behind camera

    const x = (projected.x * 0.5 + 0.5) * window.innerWidth + (Math.random() - 0.5) * 20;
    const y = (-projected.y * 0.5 + 0.5) * window.innerHeight - 10;

    const el = document.createElement("div");
    el.className = isHeadshot ? "dmg-pop crit" : "dmg-pop";
    el.textContent = isHeadshot ? `${amount}!` : `${amount}`;
    el.style.left = `${x.toFixed(0)}px`;
    el.style.top = `${y.toFixed(0)}px`;
    this.damageNumbers.appendChild(el);

    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
    }, 660);
  }

  update(dt, elapsed, player, weapon, zombieManager, score, remotePeers = []) {
    // Top stats
    this.waveEl.textContent = String(zombieManager.wave);
    this.zombiesLeftEl.textContent = String(zombieManager.getAliveCount());
    this.scoreEl.textContent = String(score);

    // Vitals
    const hpPct = Math.max(0, Math.min(100, (player.hp / player.maxHp) * 100));
    this.hpBar.style.width = `${hpPct}%`;
    this.hpText.textContent = String(Math.ceil(player.hp));
    this.staminaBar.style.width = `${Math.max(0, Math.min(100, player.stamina))}%`;

    this.flashlightStatus.textContent = player.flashlightOn ? "🔦 ON [F/T]" : "🔦 OFF [F/T]";
    this.flashlightStatus.classList.toggle("on", player.flashlightOn);

    // Low HP pulsing vignette
    if (player.hp <= 30 && player.hp > 0) {
      const pulse = 0.35 + 0.35 * Math.sin(elapsed * 6.5);
      this.lowHpOverlay.style.opacity = String(pulse);
    } else {
      this.lowHpOverlay.style.opacity = "0";
    }

    // 6-Slot Weapon Bar (starting Pistol + Katana; Rifle/Shotgun/Bat/Chicken unlock via [F] pickup!)
    const slotPairs = [
      [this.slot1, "pistol"],
      [this.slot2, "knife"],
      [this.slot3, "rifle"],
      [this.slot4, "shotgun"],
      [this.slot5, "bat"],
      [this.slot6, "chicken"],
    ];
    for (const [el, id] of slotPairs) {
      if (!el) continue;
      el.classList.toggle("active", weapon.currentId === id);
      el.classList.toggle("locked", !(weapon.unlocked && weapon.unlocked.has(id)));
    }

    if (weapon.config.isEggLauncher) {
      this.ammoMag.textContent = "🥚";
      this.ammoReserve.textContent = "生蛋無限";
      this.ammoMag.classList.remove("low");
    } else if (weapon.config.isMelee) {
      this.ammoMag.textContent = "∞";
      this.ammoReserve.textContent = weapon.config.neckInstantKill ? "砍脖子秒殺" : "重擊擊飛";
      this.ammoMag.classList.remove("low");
    } else {
      this.ammoMag.textContent = String(weapon.ammo.mag);
      this.ammoReserve.textContent = String(weapon.ammo.reserve);
      this.ammoMag.classList.toggle("low", weapon.ammo.mag <= Math.ceil(weapon.config.magSize * 0.25));
    }

    // Reload bar
    if (weapon.reloading) {
      this.reloadIndicator.classList.remove("hidden");
      this.reloadBar.style.width = `${Math.round(weapon.getReloadProgress() * 100)}%`;
    } else {
      this.reloadIndicator.classList.add("hidden");
    }

    // Dynamic crosshair spread
    const baseSpread = weapon.currentId === "shotgun" ? 16 : weapon.config.isMelee ? 4 : 7;
    const spreadPx =
      weapon.isAiming && !weapon.config.isMelee
        ? Math.max(3, baseSpread * 0.45)
        : baseSpread + player.moveSpeedRatio * 8 + weapon.kickZ * 90;
    this.crosshair.style.setProperty("--spread", `${spreadPx.toFixed(1)}px`);
    this.crosshair.style.opacity = weapon.isAiming ? "0.55" : "0.95";

    // Timers
    if (this.hitmarkerTimer > 0) {
      this.hitmarkerTimer -= dt;
      if (this.hitmarkerTimer <= 0) this.hitmarker.classList.add("hidden");
    }
    if (this.headshotTimer > 0) {
      this.headshotTimer -= dt;
      if (this.headshotTimer <= 0) this.headshotBadge.classList.add("hidden");
    }
    if (this.damageFlashTimer > 0) {
      this.damageFlashTimer -= dt;
      this.damageOverlay.style.opacity = String(Math.max(0, this.damageFlashTimer * 3));
    }
    if (this.pickupFlashTimer > 0) {
      this.pickupFlashTimer -= dt;
      this.pickupFlash.style.opacity = String(Math.max(0, this.pickupFlashTimer * 3));
    }
    if (this.bannerTimer > 0) {
      this.bannerTimer -= dt;
      if (this.bannerTimer <= 0) this.waveBanner.classList.add("hidden");
    }

    this._drawRadar(elapsed, player, zombieManager, remotePeers, zombieManager.world);
  }

  _drawRadar(elapsed, player, zombieManager, remotePeers = [], world = null) {
    const ctx = this.radarCtx;
    const w = this.radarCanvas.width;
    const h = this.radarCanvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const maxR = cx - 6;
    const range = 26; // meters

    ctx.clearRect(0, 0, w, h);

    // Range rings
    ctx.strokeStyle = "rgba(80, 220, 145, 0.22)";
    ctx.lineWidth = 1;
    for (const frac of [0.33, 0.66, 1]) {
      ctx.beginPath();
      ctx.arc(cx, cy, maxR * frac, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Crosshair lines & FOV cone
    ctx.beginPath();
    ctx.moveTo(cx, 4);
    ctx.lineTo(cx, h - 4);
    ctx.moveTo(4, cy);
    ctx.lineTo(w - 4, cy);
    ctx.stroke();

    ctx.fillStyle = "rgba(80, 235, 150, 0.1)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, maxR, -Math.PI / 2 - 0.55, -Math.PI / 2 + 0.55);
    ctx.closePath();
    ctx.fill();

    // Sweeping radar line
    const sweep = (elapsed * 2.2) % (Math.PI * 2);
    ctx.strokeStyle = "rgba(100, 255, 170, 0.35)";
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(sweep) * maxR, cy + Math.sin(sweep) * maxR);
    ctx.stroke();

    // Rotate world coordinates relative to player yaw so UP is player forward
    const cosY = Math.cos(player.yaw);
    const sinY = Math.sin(player.yaw);

    // Draw Ground Weapons (cyan/gold diamonds) & Roaming Chickens (bright orange dots!)
    if (world && world.groundWeapons) {
      for (const gw of world.groundWeapons) {
        if (!gw.alive) continue;
        const dx = gw.position.x - player.position.x;
        const dz = gw.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        if (Math.hypot(rx, rz) > range) continue;
        const px = cx + (rx / range) * maxR;
        const py = cy + (rz / range) * maxR;
        ctx.fillStyle = gw.kind === "rifle" ? "#45f3ff" : gw.kind === "shotgun" ? "#ff9f2e" : "#ffe066";
        ctx.beginPath();
        ctx.moveTo(px, py - 4);
        ctx.lineTo(px + 4, py);
        ctx.lineTo(px, py + 4);
        ctx.lineTo(px - 4, py);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (world && world.roamingChickens) {
      for (const chk of world.roamingChickens) {
        if (!chk.alive) continue;
        const dx = chk.position.x - player.position.x;
        const dz = chk.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        if (Math.hypot(rx, rz) > range) continue;
        const px = cx + (rx / range) * maxR;
        const py = cy + (rz / range) * maxR;
        ctx.fillStyle = "#ffae34";
        ctx.beginPath();
        ctx.arc(px, py, 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Draw pickups (green/amber)
    for (const p of zombieManager.pickups) {
      const dx = p.position.x - player.position.x;
      const dz = p.position.z - player.position.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const dist = Math.hypot(rx, rz);
      if (dist > range) continue;
      const px = cx + (rx / range) * maxR;
      const py = cy + (rz / range) * maxR;
      ctx.fillStyle = p.kind === "medkit" ? "#3ddc84" : "#f5b942";
      ctx.fillRect(px - 2.5, py - 2.5, 5, 5);
    }

    // Draw Military Supply Airdrops (flashing gold beacon!)
    if (world && world.airdrops) {
      for (const drop of world.airdrops) {
        const dx = drop.position.x - player.position.x;
        const dz = drop.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        const dist = Math.hypot(rx, rz);
        const clamped = Math.min(dist, range - 1);
        const sc = dist > 0.001 ? clamped / dist : 1;
        const px = cx + ((rx * sc) / range) * maxR;
        const py = cy + ((rz * sc) / range) * maxR;
        ctx.fillStyle = Math.sin(elapsed * 9) > 0 ? "#ffd166" : "#ff4b5c";
        ctx.fillRect(px - 4, py - 4, 8, 8);
      }
    }

    // Draw Extraction Generators & Active Helipad LZ (clamped so player always sees direction!)
    if (world && world.generators) {
      for (const gen of world.generators) {
        const dx = gen.position.x - player.position.x;
        const dz = gen.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        const dist = Math.hypot(rx, rz);
        const clamped = Math.min(dist, range - 1.2);
        const sc = dist > 0.001 ? clamped / dist : 1;
        const px = cx + ((rx * sc) / range) * maxR;
        const py = cy + ((rz * sc) / range) * maxR;
        ctx.fillStyle = gen.active ? "#3ddc84" : Math.sin(elapsed * 7) > 0 ? "#ff3b52" : "#ff9f1c";
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const extZone = world && world.getExtractionZone ? world.getExtractionZone() : null;
    if (extZone && extZone.active) {
      const dx = extZone.position.x - player.position.x;
      const dz = extZone.position.z - player.position.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const dist = Math.hypot(rx, rz);
      const clamped = Math.min(dist, range - 1.5);
      const sc = dist > 0.001 ? clamped / dist : 1;
      const px = cx + ((rx * sc) / range) * maxR;
      const py = cy + ((rz * sc) / range) * maxR;
      ctx.strokeStyle = "#3ddc84";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(px, py, 7 + Math.sin(elapsed * 6) * 1.5, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Draw Rescue Mode: Red-Dress Little Girl & Random Perimeter Escape Door!
    const rescueState = world && world.getRescueState ? world.getRescueState() : null;
    if (rescueState) {
      const { girl, escapeDoor } = rescueState;
      if (girl && girl.alive) {
        const dx = girl.position.x - player.position.x;
        const dz = girl.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        const dist = Math.hypot(rx, rz);
        // Before found: show subtle pink signal within 22m; Once found: always clamp on radar!
        if (girl.found || dist <= 22) {
          const clamped = Math.min(dist, range - 1.3);
          const sc = dist > 0.001 ? clamped / dist : 1;
          const px = cx + ((rx * sc) / range) * maxR;
          const py = cy + ((rz * sc) / range) * maxR;
          ctx.fillStyle = girl.found ? "#ff5c8a" : Math.sin(elapsed * 6) > 0 ? "#ff5c8a" : "#ffffff";
          ctx.beginPath();
          ctx.arc(px, py, 5.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
      if (escapeDoor && escapeDoor.unlocked) {
        const dx = escapeDoor.position.x - player.position.x;
        const dz = escapeDoor.position.z - player.position.z;
        const rx = dx * cosY - dz * sinY;
        const rz = dx * sinY + dz * cosY;
        const dist = Math.hypot(rx, rz);
        const clamped = Math.min(dist, range - 1.5);
        const sc = dist > 0.001 ? clamped / dist : 1;
        const px = cx + ((rx * sc) / range) * maxR;
        const py = cy + ((rz * sc) / range) * maxR;
        ctx.fillStyle = "#3ddc84";
        ctx.fillRect(px - 5, py - 5, 10, 10);
        ctx.strokeStyle = "#eafff3";
        ctx.lineWidth = 1.5;
        ctx.strokeRect(px - 5, py - 5, 10, 10);
      }
    }

    // Draw zombies (Boss = large hot-pink pulsing marker!)
    for (const z of zombieManager.zombies) {
      if (!z.alive) continue;
      const dx = z.position.x - player.position.x;
      const dz = z.position.z - player.position.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const dist = Math.hypot(rx, rz);
      if (dist > range && !z.isBoss) continue;

      const clamped = z.isBoss ? Math.min(dist, range - 1.2) : dist;
      const sc = dist > 0.001 ? clamped / dist : 1;
      const px = cx + ((rx * sc) / range) * maxR;
      const py = cy + ((rz * sc) / range) * maxR;
      ctx.fillStyle = z.isBoss
        ? "#ff4da6"
        : z.type === "brute"
          ? "#ff9f1c"
          : z.type === "bloater"
            ? "#62f556"
            : "#ff4252";
      ctx.beginPath();
      ctx.arc(px, py, z.isBoss ? 6.0 : z.type === "brute" ? 4.4 : z.type === "bloater" ? 3.8 : 3.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Draw remote teammates (bright cyan dots, pulsing yellow if downed!)
    for (const peer of remotePeers) {
      const dx = peer.pos.x - player.position.x;
      const dz = peer.pos.z - player.position.z;
      const rx = dx * cosY - dz * sinY;
      const rz = dx * sinY + dz * cosY;
      const dist = Math.hypot(rx, rz);
      const clampedDist = Math.min(dist, range - 1);
      const scale = dist > 0.001 ? clampedDist / dist : 1;
      const px = cx + ((rx * scale) / range) * maxR;
      const py = cy + ((rz * scale) / range) * maxR;

      ctx.fillStyle = peer.downed
        ? Math.sin(elapsed * 10) > 0
          ? "#ffd166"
          : "#ff4757"
        : "#45f3ff";
      ctx.beginPath();
      ctx.arc(px, py, 4.0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Center player triangle
    ctx.fillStyle = "#eafff3";
    ctx.beginPath();
    ctx.moveTo(cx, cy - 5);
    ctx.lineTo(cx - 4, cy + 4);
    ctx.lineTo(cx + 4, cy + 4);
    ctx.closePath();
    ctx.fill();
  }
}
