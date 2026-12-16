// Zero-Server Peer-to-Peer WebRTC Transport (PeerJS) for GitHub Pages / Static Hosting
// Drops in behind the exact same WebSocket message protocol used by server.js!
window.WizBat = window.WizBat || {};

(function () {
  const PEERJS_CDN = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
  const ROOM_PREFIX = 'wizbat-room-';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const PEER_CONFIG = {
    debug: 0,
    config: {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
      ]
    }
  };

  function loadPeerJS() {
    if (window.Peer) return Promise.resolve(window.Peer);
    if (window._wizbatPeerPromise) return window._wizbatPeerPromise;
    window._wizbatPeerPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = PEERJS_CDN;
      s.async = true;
      s.onload = () => (window.Peer ? resolve(window.Peer) : reject(new Error('PeerJS failed to load')));
      s.onerror = () => reject(new Error('Could not load PeerJS CDN'));
      document.head.appendChild(s);
    });
    return window._wizbatPeerPromise;
  }

  function makeRoomCode() {
    let out = '';
    for (let i = 0; i < 4; i++) {
      out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return out;
  }

  function sanitizeName(raw, fallback) {
    if (typeof raw !== 'string') return fallback;
    const clean = raw.replace(/[^a-zA-Z0-9 _.\-!]/g, '').trim().slice(0, 12);
    return clean || fallback;
  }

  // Host-side WebSocket-compatible bridge backed by PeerJS DataChannels
  class PeerHostBridge {
    constructor(roomCode, onReady) {
      this.roomCode = (roomCode || makeRoomCode()).toUpperCase();
      this.readyState = 0; // 0=CONNECTING, 1=OPEN, 3=CLOSED
      this.bufferedAmount = 0;
      this.onopen = null;
      this.onmessage = null;
      this.onclose = null;
      this.phones = new Map();
      this.nextPhoneNum = 1;
      this.peer = null;
      this._onReady = onReady;
      this.init();
    }

    init() {
      loadPeerJS()
        .then((Peer) => {
          const peer = new Peer(ROOM_PREFIX + this.roomCode, PEER_CONFIG);
          this.peer = peer;
          peer.on('open', () => {
            this.readyState = 1;
            if (this._onReady) this._onReady(this.roomCode);
            if (this.onopen) this.onopen();
          });
          peer.on('connection', (conn) => this.attachPhoneConn(conn));
          peer.on('disconnected', () => {
            try { peer.reconnect(); } catch (_) {}
          });
          peer.on('error', (err) => {
            if (err && err.type === 'unavailable-id') {
              this.roomCode = makeRoomCode();
              try { peer.destroy(); } catch (_) {}
              this.init();
              return;
            }
            if (window.WizBat && window.WizBat.crashLog) {
              window.WizBat.crashLog.record('p2p.host', err);
            }
          });
        })
        .catch((err) => {
          if (window.WizBat && window.WizBat.crashLog) {
            window.WizBat.crashLog.record('p2p.load', err);
          }
        });
    }

    emitToHost(obj) {
      if (this.onmessage) {
        this.onmessage({ data: JSON.stringify(obj) });
      }
    }

    listPhones() {
      return Array.from(this.phones.values()).map((p) => ({
        id: p.id,
        slotIdx: p.slotIdx,
        name: p.name
      }));
    }

    attachPhoneConn(conn) {
      let phoneId = null;
      const pendingOut = [];
      const flushOut = () => {
        if (!conn || !conn.open) return;
        while (pendingOut.length > 0) {
          const item = pendingOut.shift();
          try { conn.send(item); } catch (_) {}
        }
      };
      const sendToPhone = (obj) => {
        const str = typeof obj === 'string' ? obj : JSON.stringify(obj);
        if (conn && conn.open) {
          try { conn.send(str); } catch (_) {}
        } else if (pendingOut.length < 20) {
          pendingOut.push(str);
        }
      };

      conn.on('open', flushOut);

      conn.on('data', (raw) => {
        let msg = null;
        try { msg = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (_) { return; }
        if (!msg || !msg.type) return;

        if (msg.type === 'ping_req') {
          sendToPhone({ type: 'ping_res', t: msg.t });
          return;
        }
        if (msg.type === 'register_phone') {
          const desired = Number.isInteger(msg.slotIdx) && msg.slotIdx >= 0 && msg.slotIdx <= 3 ? msg.slotIdx : -1;
          if (phoneId && this.phones.has(phoneId)) {
            const ex = this.phones.get(phoneId);
            ex.name = sanitizeName(msg.name, ex.name);
            if (desired >= 0) ex.slotIdx = desired;
            sendToPhone({ type: 'welcome_phone', phoneId: ex.id, name: ex.name });
            this.emitToHost({ type: 'phone_select_slot', phoneId: ex.id, slotIdx: ex.slotIdx, name: ex.name });
            return;
          }
          phoneId = 'p' + this.nextPhoneNum++;
          const info = {
            id: phoneId,
            conn,
            sendToPhone,
            slotIdx: desired,
            name: sanitizeName(msg.name, `Phone ${phoneId.slice(1)}`)
          };
          this.phones.set(phoneId, info);
          sendToPhone({ type: 'welcome_phone', phoneId, name: info.name });
          this.emitToHost({
            type: 'phone_joined',
            phone: { id: phoneId, slotIdx: desired, name: info.name },
            phones: this.listPhones()
          });
          return;
        }

        if (!phoneId || !this.phones.has(phoneId)) return;
        const p = this.phones.get(phoneId);
        if (msg.type === 'select_slot' && Number.isInteger(msg.slotIdx) && msg.slotIdx >= 0 && msg.slotIdx <= 3) {
          p.slotIdx = msg.slotIdx;
          if (typeof msg.name === 'string') p.name = sanitizeName(msg.name, p.name);
          this.emitToHost({ type: 'phone_select_slot', phoneId: p.id, slotIdx: msg.slotIdx, name: p.name });
        } else if (msg.type === 'input' && msg.state && typeof msg.state === 'object') {
          this.emitToHost({ type: 'phone_input', phoneId: p.id, state: msg.state });
        } else if (msg.type === 'phone_cmd' && msg.cmd && typeof msg.cmd === 'object') {
          this.emitToHost({ type: 'phone_cmd', phoneId: p.id, slotIdx: p.slotIdx, cmd: msg.cmd });
        }
      });

      const onDrop = () => {
        if (phoneId && this.phones.has(phoneId)) {
          this.phones.delete(phoneId);
          this.emitToHost({ type: 'phone_left', phoneId, phones: this.listPhones() });
        }
      };
      conn.on('close', onDrop);
      conn.on('error', onDrop);
    }

    send(rawText) {
      if (this.readyState !== 1) return;
      let msg = null;
      try { msg = JSON.parse(rawText); } catch (_) { return; }
      if (!msg || !msg.type) return;

      if (msg.type === 'register_host') {
        this.emitToHost({ type: 'phones_sync', phones: this.listPhones() });
        return;
      }
      if (msg.type === 'assign_slot') {
        const p = this.phones.get(msg.phoneId);
        if (p) {
          p.slotIdx = msg.slotIdx;
          p.sendToPhone({ type: 'slot_assigned', slotIdx: msg.slotIdx });
        }
        return;
      }
      if (msg.type === 'frame_sync' || msg.type === 'hud_sync') {
        const isFrame = msg.type === 'frame_sync';
        for (const p of this.phones.values()) {
          if (!p.conn || !p.conn.open) continue;
          const dc = p.conn.dataChannel;
          if (isFrame && dc && dc.bufferedAmount > 12288) continue;
          try { p.conn.send(rawText); } catch (_) {}
        }
      }
    }

    close() {
      this.readyState = 3;
      if (this.peer) {
        try { this.peer.destroy(); } catch (_) {}
      }
    }
  }

  // Phone-side WebSocket-compatible socket backed by a PeerJS DataChannel
  class PeerPhoneSocket {
    constructor(roomCode, onStatus) {
      this.roomCode = String(roomCode || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      this.readyState = 0;
      this.onopen = null;
      this.onmessage = null;
      this.onclose = null;
      this._onStatus = onStatus || null;
      this.peer = null;
      this.conn = null;
      this._watchdog = null;
      this.init();
    }

    get bufferedAmount() {
      return this.conn && this.conn.dataChannel ? (this.conn.dataChannel.bufferedAmount || 0) : 0;
    }

    setStatus(txt) {
      if (this._onStatus) {
        try { this._onStatus(txt); } catch (_) {}
      }
    }

    failAndClose(reason) {
      if (this._watchdog) { clearTimeout(this._watchdog); this._watchdog = null; }
      if (reason && window.WizBat && window.WizBat.crashLog) {
        window.WizBat.crashLog.record('p2p.phone', reason);
      }
      if (this.readyState !== 3) {
        this.readyState = 3;
        if (this.conn) try { this.conn.close(); } catch (_) {}
        if (this.peer) try { this.peer.destroy(); } catch (_) {}
        if (this.onclose) this.onclose();
      }
    }

    init() {
      if (!this.roomCode) {
        setTimeout(() => this.failAndClose(), 100);
        return;
      }
      this.setStatus(`P2P ${this.roomCode}...`);
      // Watchdog: if ICE/signaling hangs for 10s, retry cleanly instead of sticking forever
      this._watchdog = setTimeout(() => {
        if (this.readyState === 0) {
          this.setStatus('P2P Retry...');
          this.failAndClose('P2P connect timeout for room ' + this.roomCode);
        }
      }, 10000);

      loadPeerJS()
        .then((Peer) => {
          const peer = new Peer(PEER_CONFIG);
          this.peer = peer;
          peer.on('open', () => {
            this.setStatus(`Linking ${this.roomCode}...`);
            const conn = peer.connect(ROOM_PREFIX + this.roomCode, { serialization: 'json', reliable: true });
            this.conn = conn;
            conn.on('open', () => {
              if (this._watchdog) { clearTimeout(this._watchdog); this._watchdog = null; }
              this.readyState = 1;
              if (this.onopen) this.onopen();
            });
            conn.on('data', (raw) => {
              const str = typeof raw === 'string' ? raw : JSON.stringify(raw);
              if (this.onmessage) this.onmessage({ data: str });
            });
            conn.on('close', () => this.failAndClose());
            conn.on('error', (err) => this.failAndClose(err));
          });
          peer.on('error', (err) => {
            this.failAndClose(err);
          });
        })
        .catch((err) => {
          this.failAndClose(err);
        });
    }

    send(rawText) {
      if (this.readyState === 1 && this.conn && this.conn.open) {
        try { this.conn.send(rawText); } catch (_) {}
      }
    }

    close() {
      this.failAndClose();
    }
  }

  // Client-side Offline HTML bundler for GitHub Pages (when /download server endpoint isn't present)
  async function downloadPortableFromStatic() {
    const htmlRes = await fetch('index.html', { cache: 'no-store' });
    let html = await htmlRes.text();
    const cssRes = await fetch('style.css', { cache: 'no-store' });
    const css = await cssRes.text();
    html = html.replace(/<link\b[^>]*href="style\.css(?:\?[^"]*)?"[^>]*>/i, `<style>\n${css}\n</style>`);
    html = html.replace(/<link\s+rel="manifest"[^>]*>/i, '');
    html = html.replace(/<\/head>/i, `<script>window.__WIZBAT_OFFLINE__ = true;<\/script>\n</head>`);
    const matches = [...html.matchAll(/<script\s+src="(src\/[a-zA-Z0-9_-]+\.js)(?:\?[^"]*)?"\s*><\/script>/gi)];
    for (const m of matches) {
      const jsRes = await fetch(m[1], { cache: 'no-store' });
      const js = (await jsRes.text()).replace(/<\/script>/gi, '<\\/script>');
      html = html.replace(m[0], `<script>\n${js}\n</script>`);
    }
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'WIZ-BAT-Offline.html';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  window.WizBat.PeerHostBridge = PeerHostBridge;
  window.WizBat.PeerPhoneSocket = PeerPhoneSocket;
  window.WizBat.downloadPortableFromStatic = downloadPortableFromStatic;
})();
