const ROOM_PREFIX = "deadsector-";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function generateRoomCode(len = 4) {
  let out = "";
  for (let i = 0; i < len; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

export function sanitizeRoomCode(raw) {
  return String(raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);
}

export class NetworkManager {
  constructor(callbacks = {}) {
    this.cb = callbacks;
    this.role = "solo"; // "solo" | "host" | "client"
    this.peer = null;
    this.roomCode = "";
    this.localId = "p0";
    this.localSeat = 0;
    this.localName = "Survivor";
    this.matchStarted = false;

    // Host-side state: connId -> { conn, id, name, seat, state }
    this.clients = new Map();
    this.nextClientNum = 1;

    // Client-side state
    this.hostConn = null;
    this.connectTimer = null;

    // Roster list: [{ id, name, seat, isHost }]
    this.roster = [];
  }

  get isMultiplayer() {
    return this.role === "host" || this.role === "client";
  }

  get isHost() {
    return this.role === "host";
  }

  get isClient() {
    return this.role === "client";
  }

  _emitStatus(text, isError = false) {
    if (this.cb.onStatus) this.cb.onStatus(text, isError);
  }

  _buildHostRoster() {
    const list = [{ id: this.localId, name: this.localName, seat: 0, isHost: true }];
    for (const c of this.clients.values()) {
      list.push({ id: c.id, name: c.name, seat: c.seat, isHost: false });
    }
    list.sort((a, b) => a.seat - b.seat);
    this.roster = list;
    return list;
  }

  _pickFreeSeat() {
    const used = new Set([0]);
    for (const c of this.clients.values()) used.add(c.seat);
    for (let s = 1; s <= 3; s++) {
      if (!used.has(s)) return s;
    }
    return -1;
  }

  createRoom(playerName) {
    this.disconnect(true);
    if (typeof window.Peer === "undefined") {
      this._emitStatus("PeerJS 載入失敗，請確認網路連線後重試。", true);
      return;
    }

    this.localName = (playerName || "Host").trim().slice(0, 14) || "Host";
    this.role = "host";
    this.localId = "p0";
    this.localSeat = 0;
    this.matchStarted = false;
    this.roomCode = generateRoomCode(4);
    this._emitStatus("正在建立房間...", false);

    const peerId = ROOM_PREFIX + this.roomCode;
    const peer = new window.Peer(peerId, { debug: 1 });
    this.peer = peer;

    peer.on("open", () => {
      this._buildHostRoster();
      this._emitStatus(`房間已建立！房號：${this.roomCode}`, false);
      if (this.cb.onLobbyUpdate) {
        this.cb.onLobbyUpdate({
          code: this.roomCode,
          role: "host",
          players: this.roster,
          started: this.matchStarted,
        });
      }
    });

    peer.on("connection", (conn) => {
      this._handleIncomingClient(conn);
    });

    peer.on("error", (err) => {
      if (err && err.type === "unavailable-id") {
        // Rare room code collision -> retry with new code
        this.createRoom(this.localName);
        return;
      }
      this._emitStatus(`連線錯誤：${err ? err.type || err.message : "未知錯誤"}`, true);
    });
  }

  _handleIncomingClient(conn) {
    const seat = this._pickFreeSeat();
    if (seat === -1) {
      conn.on("open", () => {
        conn.send({ t: "full" });
        setTimeout(() => conn.close(), 150);
      });
      return;
    }

    const assignedId = `p${this.nextClientNum++}`;
    const entry = {
      conn,
      id: assignedId,
      name: `隊友 ${seat}`,
      seat,
      state: {
        x: 0,
        y: 1.72,
        z: 0,
        yaw: 0,
        pitch: 0,
        weapon: "rifle",
        flash: true,
        hp: 100,
        downed: false,
        reviveProgress: 0,
        score: 0,
        kills: 0,
        headshots: 0,
      },
    };
    this.clients.set(conn.peer, entry);

    conn.on("data", (msg) => {
      if (!msg || typeof msg !== "object") return;
      this._handleHostReceive(entry, msg);
    });

    conn.on("close", () => {
      const removed = this.clients.get(conn.peer);
      if (!removed) return;
      this.clients.delete(conn.peer);
      this._buildHostRoster();
      this.broadcast({
        t: "lobby",
        code: this.roomCode,
        players: this.roster,
        started: this.matchStarted,
      });
      if (this.cb.onPeerLeave) this.cb.onPeerLeave(removed);
      if (this.cb.onLobbyUpdate) {
        this.cb.onLobbyUpdate({
          code: this.roomCode,
          role: "host",
          players: this.roster,
          started: this.matchStarted,
        });
      }
    });
  }

  _handleHostReceive(entry, msg) {
    switch (msg.t) {
      case "join": {
        entry.name = String(msg.name || entry.name).trim().slice(0, 14) || entry.name;
        this._buildHostRoster();
        entry.conn.send({
          t: "welcome",
          yourId: entry.id,
          seat: entry.seat,
          code: this.roomCode,
          players: this.roster,
          started: this.matchStarted,
        });
        this.broadcast({
          t: "lobby",
          code: this.roomCode,
          players: this.roster,
          started: this.matchStarted,
        });
        if (this.cb.onPeerJoin) this.cb.onPeerJoin(entry);
        if (this.cb.onLobbyUpdate) {
          this.cb.onLobbyUpdate({
            code: this.roomCode,
            role: "host",
            players: this.roster,
            started: this.matchStarted,
          });
        }
        // If match is already in progress, drop late joiner directly in
        if (this.matchStarted && this.cb.onLateJoin) {
          this.cb.onLateJoin(entry);
        }
        break;
      }
      case "pState": {
        Object.assign(entry.state, {
          x: msg.x,
          y: msg.y,
          z: msg.z,
          yaw: msg.yaw,
          pitch: msg.pitch,
          weapon: msg.weapon,
          flash: !!msg.flash,
          hp: msg.hp,
          downed: !!msg.downed,
        });
        break;
      }
      case "zHit":
        if (this.cb.onClientZombieHit) this.cb.onClientZombieHit(entry, msg);
        break;
      case "kick":
        if (this.cb.onClientKick) this.cb.onClientKick(entry, msg);
        break;
      case "pFx":
        // Relay visual effect to all other clients + render on Host
        this.broadcastExcept(entry.conn.peer, {
          t: "pFx",
          fromId: entry.id,
          kind: msg.kind,
          weapon: msg.weapon,
          end: msg.end,
        });
        if (this.cb.onPlayerFx) {
          this.cb.onPlayerFx({
            fromId: entry.id,
            kind: msg.kind,
            weapon: msg.weapon,
            end: msg.end,
          });
        }
        break;
      case "reviveTick":
        if (this.cb.onClientReviveTick) this.cb.onClientReviveTick(entry, msg);
        break;
      case "pickupReq":
        if (this.cb.onClientPickupReq) this.cb.onClientPickupReq(entry, msg.pId);
        break;
      case "barrelHit":
        if (this.cb.onClientBarrelHit) this.cb.onClientBarrelHit(entry, msg.barrelId, msg.dmg);
        break;
      case "crateHit":
        if (this.cb.onClientCrateHit) this.cb.onClientCrateHit(entry, msg.crateId, msg.dmg);
        break;
      case "propHit":
        if (this.cb.onClientPropHit) this.cb.onClientPropHit(entry, msg.propId, msg.dmg);
        break;
    }
  }

  joinRoom(rawCode, playerName) {
    const code = sanitizeRoomCode(rawCode);
    if (code.length < 3) {
      this._emitStatus("請輸入正確的房間代碼。", true);
      return;
    }
    this.disconnect(true);
    if (typeof window.Peer === "undefined") {
      this._emitStatus("PeerJS 載入失敗，請確認網路連線後重試。", true);
      return;
    }

    this.localName = (playerName || "Survivor").trim().slice(0, 14) || "Survivor";
    this.role = "client";
    this.roomCode = code;
    this.matchStarted = false;
    this._emitStatus(`正在連線至房間 ${code}...`, false);

    const peer = new window.Peer({ debug: 1 });
    this.peer = peer;

    this.connectTimer = setTimeout(() => {
      if (this.role === "client" && (!this.hostConn || !this.hostConn.open)) {
        this._emitStatus("連線逾時：找不到房間，或雙方的防火牆阻擋了 P2P 連線。", true);
        this.disconnect(true);
      }
    }, 10000);

    peer.on("open", () => {
      const conn = peer.connect(ROOM_PREFIX + code, { reliable: true });
      this.hostConn = conn;

      conn.on("open", () => {
        clearTimeout(this.connectTimer);
        conn.send({ t: "join", name: this.localName });
      });

      conn.on("data", (msg) => {
        if (!msg || typeof msg !== "object") return;
        this._handleClientReceive(msg);
      });

      conn.on("close", () => {
        clearTimeout(this.connectTimer);
        if (this.role === "client") {
          this._emitStatus("與房主的連線已中斷。", true);
          this.disconnect(false);
        }
      });

      conn.on("error", () => {
        clearTimeout(this.connectTimer);
        this._emitStatus("無法連線至房主，請確認房號是否正確。", true);
        this.disconnect(true);
      });
    });

    peer.on("error", (err) => {
      clearTimeout(this.connectTimer);
      const msg =
        err && err.type === "peer-unavailable"
          ? `找不到房間 ${code}，請確認房主已建立房間。`
          : `連線錯誤：${err ? err.type || err.message : "未知錯誤"}`;
      this._emitStatus(msg, true);
      this.disconnect(true);
    });
  }

  _handleClientReceive(msg) {
    switch (msg.t) {
      case "full":
        this._emitStatus("該房間已滿（最多 4 人）。", true);
        this.disconnect(true);
        break;
      case "welcome":
        this.localId = msg.yourId;
        this.localSeat = msg.seat;
        this.roomCode = msg.code;
        this.roster = msg.players || [];
        this.matchStarted = !!msg.started;
        this._emitStatus(`已加入房間 ${this.roomCode}！等待房主開始...`, false);
        if (this.cb.onLobbyUpdate) {
          this.cb.onLobbyUpdate({
            code: this.roomCode,
            role: "client",
            players: this.roster,
            started: this.matchStarted,
          });
        }
        break;
      case "lobby":
        this.roster = msg.players || [];
        this.matchStarted = !!msg.started;
        if (this.cb.onLobbyUpdate) {
          this.cb.onLobbyUpdate({
            code: this.roomCode,
            role: "client",
            players: this.roster,
            started: this.matchStarted,
          });
        }
        break;
      case "start":
        this.matchStarted = true;
        if (this.cb.onMatchStart) this.cb.onMatchStart(msg);
        break;
      case "pSync":
        if (this.cb.onPlayerSync) this.cb.onPlayerSync(msg.players || []);
        break;
      case "zSync":
        if (this.cb.onZombieSync) this.cb.onZombieSync(msg);
        break;
      case "zEvent":
        if (this.cb.onZombieEvent) this.cb.onZombieEvent(msg);
        break;
      case "pFx":
        if (this.cb.onPlayerFx) this.cb.onPlayerFx(msg);
        break;
      case "pDmg":
        if (this.cb.onPlayerDamage) this.cb.onPlayerDamage(msg);
        break;
      case "revived":
        if (this.cb.onPlayerRevived) this.cb.onPlayerRevived(msg);
        break;
      case "wave":
        if (this.cb.onWaveEvent) this.cb.onWaveEvent(msg);
        break;
      case "pickup":
        if (this.cb.onPickupEvent) this.cb.onPickupEvent(msg);
        break;
      case "feed":
        if (this.cb.onRemoteFeed) this.cb.onRemoteFeed(msg);
        break;
      case "gameOver":
        if (this.cb.onGameOver) this.cb.onGameOver(msg);
        break;
    }
  }

  broadcast(payload) {
    if (this.role !== "host") return;
    for (const c of this.clients.values()) {
      if (c.conn && c.conn.open) c.conn.send(payload);
    }
  }

  broadcastExcept(skipPeerId, payload) {
    if (this.role !== "host") return;
    for (const [peerId, c] of this.clients.entries()) {
      if (peerId !== skipPeerId && c.conn && c.conn.open) c.conn.send(payload);
    }
  }

  sendToPlayerId(playerId, payload) {
    if (this.role !== "host") return;
    for (const c of this.clients.values()) {
      if (c.id === playerId && c.conn && c.conn.open) {
        c.conn.send(payload);
        return;
      }
    }
  }

  sendToHost(payload) {
    if (this.role !== "client") return;
    if (this.hostConn && this.hostConn.open) {
      this.hostConn.send(payload);
    }
  }

  disconnect(silent = false) {
    clearTimeout(this.connectTimer);
    if (this.hostConn) {
      try {
        this.hostConn.close();
      } catch (_) {}
      this.hostConn = null;
    }
    for (const c of this.clients.values()) {
      try {
        c.conn.close();
      } catch (_) {}
    }
    this.clients.clear();
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch (_) {}
      this.peer = null;
    }
    const wasMulti = this.role !== "solo";
    this.role = "solo";
    this.roomCode = "";
    this.localId = "p0";
    this.localSeat = 0;
    this.matchStarted = false;
    this.roster = [];
    if (!silent && wasMulti && this.cb.onDisconnect) {
      this.cb.onDisconnect();
    }
  }
}
