const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8766;
const ROOT_DIR = path.resolve(__dirname);
const CRASH_LOG_FILE = path.join(ROOT_DIR, 'crash.log');

function appendCrashLog(source, message, stack = '', meta = '') {
  try {
    const line = `[${new Date().toISOString()}] [${source}] ${String(message || '').replace(/\r?\n/g, ' ')}` +
      (meta ? ` | ${String(meta).replace(/\r?\n/g, ' ')}` : '') +
      (stack ? `\n  ${String(stack).replace(/\r?\n/g, '\n  ')}` : '') + '\n';
    fs.appendFile(CRASH_LOG_FILE, line, () => {});
  } catch (_) {}
}

process.on('uncaughtException', (err) => {
  appendCrashLog('server.uncaughtException', err && err.message ? err.message : err, err && err.stack);
  console.error('[CRASH]', err);
});
process.on('unhandledRejection', (reason) => {
  appendCrashLog('server.unhandledRejection', reason && reason.message ? reason.message : reason, reason && reason.stack);
  console.error('[REJECTION]', reason);
});
const MAX_PHONES = 16;
const MAX_WS_PAYLOAD_PHONE = 4096;
const MAX_WS_PAYLOAD_HOST = 131072;
const MAX_WS_BUFFER = 262144;
const MAX_MSGS_PER_SEC = 240;
const PHONE_FRAME_BACKPRESSURE_BYTES = 12288;

const PUBLIC_FILES = new Set(['index.html', 'phone.html', 'style.css', 'phone.css', 'manifest.json']);
const ALLOWED_PHONE_ACTIONS = new Set([
  'start_match', 'rematch', 'to_lobby', 'cycle_slot', 'cycle_build', 'cycle_hat', 'emote',
  'forge_expand', 'forge_pick', 'forge_skip', 'forge_reroll', 'forge_slot', 'forge_trait',
  'forge_toggle_mode', 'forge_autobest', 'forge_ready', 'forge_launch_all', 'forge_chat'
]);

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.json': 'application/json'
};

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'no-referrer',
  'Cross-Origin-Resource-Policy': 'same-origin',
  'Content-Security-Policy': "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:; img-src 'self' data:"
};

function isLoopbackAddress(addr) {
  if (!addr) return false;
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1';
}

function sanitizePlayerName(raw, fallback = 'Wizard') {
  if (typeof raw !== 'string') return fallback;
  let clean = raw
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
    .trim();
  const injectionPattern = /(<[^>]*>|javascript:|on\w+\s*=|--|\/\*|\*\/|\$\{|;\s*(?:drop|delete|insert|update|select|union|alter|exec|shutdown)\b|\b(?:union\s+select|or\s+['"]?\d+['"]?\s*=\s*['"]?\d+|drop\s+table)\b)/i;
  if (injectionPattern.test(clean)) {
    return fallback;
  }
  clean = clean.replace(/[^a-zA-Z0-9 _.\-!]/g, '').replace(/\s+/g, ' ').trim();
  if (!clean) return fallback;
  return clean.slice(0, 12);
}

function sanitizeInputState(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const clamp = (v, min, max) => {
    const n = Number(v);
    return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : 0;
  };
  const out = {
    moveX: clamp(raw.moveX, -1, 1),
    moveY: clamp(raw.moveY, -1, 1),
    aimAngle: Number.isFinite(Number(raw.aimAngle)) ? Number(raw.aimAngle) : null,
    autoAim: !!raw.autoAim,
    aimAssist: !!raw.aimAssist,
    jumpHeld: !!raw.jumpHeld,
    shootHeld: !!raw.shootHeld
  };
  const edgeKeys = [
    'jumpPressed', 'shootPressed', 'shootReleased',
    'swapPressed', 'dashPressed', 'parryPressed', 'toggleVolleyPressed',
    'menuLeft', 'menuRight', 'menuUp', 'menuDown',
    'menuConfirm', 'menuAlt', 'menuRemove', 'menuAutoBest'
  ];
  for (const k of edgeKeys) {
    if (raw[k]) out[k] = true;
  }
  return out;
}

function sanitizePhoneCmd(raw) {
  if (!raw || typeof raw !== 'object' || typeof raw.action !== 'string') return null;
  if (!ALLOWED_PHONE_ACTIONS.has(raw.action)) return null;
  const cmd = { action: raw.action };
  if (Number.isInteger(raw.slotIdx) && raw.slotIdx >= 0 && raw.slotIdx <= 3) cmd.slotIdx = raw.slotIdx;
  if (raw.bucket === 'attack' || raw.bucket === 'mod') cmd.bucket = raw.bucket;
  if (Number.isInteger(raw.idx) && raw.idx >= 0 && raw.idx <= 8) cmd.idx = raw.idx;
  if (typeof raw.spellId === 'string' && /^[a-z0-9_]{1,32}$/.test(raw.spellId)) cmd.spellId = raw.spellId;
  if (typeof raw.traitId === 'string' && /^[a-z0-9_]{1,32}$/.test(raw.traitId)) cmd.traitId = raw.traitId;
  if (raw.stat === 'hp' || raw.stat === 'mana') cmd.stat = raw.stat;
  if (typeof raw.text === 'string') {
    const cleanTxt = raw.text.replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '').trim().slice(0, 80);
    if (cleanTxt) cmd.text = cleanTxt;
  }
  return cmd;
}

function getLanIPs() {
  const nets = os.networkInterfaces();
  const ips = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        ips.push(net.address);
      }
    }
  }
  return ips;
}

// Connected WebSocket clients: hosts vs phones
const hosts = new Set();
const phones = new Map(); // phoneId -> { id, socket, slotIdx, name }
let nextPhoneNum = 1;

function encodeWsFrame(text, opcode = 0x1) {
  const payload = Buffer.from(text, 'utf8');
  const len = payload.length;
  let header;
  if (len < 126) {
    header = Buffer.alloc(2);
    header[0] = 0x80 | opcode;
    header[1] = len;
  } else if (len < 65536) {
    header = Buffer.alloc(4);
    header[0] = 0x80 | opcode;
    header[1] = 126;
    header.writeUInt16BE(len, 2);
  } else {
    header = Buffer.alloc(10);
    header[0] = 0x80 | opcode;
    header[1] = 127;
    header.writeBigUInt64BE(BigInt(len), 2);
  }
  return Buffer.concat([header, payload]);
}

function sendWs(socket, objOrText) {
  if (!socket || socket.destroyed || !socket.writable) return;
  const text = typeof objOrText === 'string' ? objOrText : JSON.stringify(objOrText);
  try {
    socket.write(encodeWsFrame(text, 0x1));
  } catch (_) {}
}

function broadcastToHosts(obj) {
  const frame = encodeWsFrame(JSON.stringify(obj), 0x1);
  for (const h of hosts) {
    if (!h.destroyed && h.writable) {
      try { h.write(frame); } catch (_) {}
    }
  }
}

function broadcastToPhones(objOrRaw, isDroppable = false) {
  const raw = typeof objOrRaw === 'string' ? objOrRaw : JSON.stringify(objOrRaw);
  const frame = encodeWsFrame(raw, 0x1);
  let removed = false;
  for (const [id, p] of phones.entries()) {
    if (!p.socket || p.socket.destroyed || !p.socket.writable) {
      phones.delete(id);
      removed = true;
      continue;
    }
    // Drop stale video/state frames for a congested phone socket so Wi-Fi never queues multi-second lag!
    if (isDroppable && p.socket.writableLength > PHONE_FRAME_BACKPRESSURE_BYTES) {
      continue;
    }
    try {
      p.socket.write(frame);
    } catch (_) {
      phones.delete(id);
      removed = true;
    }
  }
  if (removed) {
    broadcastToHosts({ type: 'phones_sync', phones: listPhonesSummary() });
  }
}

function listPhonesSummary() {
  return Array.from(phones.values()).map((p) => ({
    id: p.id,
    slotIdx: p.slotIdx,
    name: p.name
  }));
}

function handleWsMessage(client, rawText) {
  let msg;
  try {
    msg = JSON.parse(rawText);
  } catch (_) {
    return;
  }

  if (msg.type === 'register_host') {
    if (!client.isLocalHost) {
      return;
    }
    client.role = 'host';
    hosts.add(client.socket);
    sendWs(client.socket, {
      type: 'phones_sync',
      phones: listPhonesSummary()
    });
    return;
  }

  if (msg.type === 'register_phone') {
    if (!client.phoneId && phones.size >= MAX_PHONES) {
      try { client.socket.end(); } catch (_) {}
      return;
    }
    client.role = 'phone';
    const rawDesired = msg.slotIdx;
    const desiredSlot = Number.isInteger(rawDesired) && rawDesired >= 0 && rawDesired <= 3 ? rawDesired : -1;
    if (client.phoneId && phones.has(client.phoneId)) {
      const existing = phones.get(client.phoneId);
      existing.name = sanitizePlayerName(msg.name, existing.name);
      if (desiredSlot >= 0) existing.slotIdx = desiredSlot;
      sendWs(client.socket, { type: 'welcome_phone', phoneId: existing.id, name: existing.name });
      broadcastToHosts({ type: 'phone_select_slot', phoneId: existing.id, slotIdx: existing.slotIdx, name: existing.name });
      return;
    }
    const id = 'p' + nextPhoneNum++;
    const safeName = sanitizePlayerName(msg.name, `Phone ${id.slice(1)}`);
    const phoneInfo = {
      id,
      socket: client.socket,
      slotIdx: desiredSlot,
      name: safeName
    };
    client.phoneId = id;
    phones.set(id, phoneInfo);
    sendWs(client.socket, { type: 'welcome_phone', phoneId: id, name: phoneInfo.name });
    broadcastToHosts({ type: 'phone_joined', phone: { id, slotIdx: desiredSlot, name: phoneInfo.name }, phones: listPhonesSummary() });
    return;
  }

  if (client.role === 'phone' && client.phoneId) {
    const p = phones.get(client.phoneId);
    if (!p) return;
    if (msg.type === 'ping_req') {
      sendWs(client.socket, { type: 'ping_res', t: msg.t });
      return;
    }
    if (msg.type === 'select_slot') {
      if (!Number.isInteger(msg.slotIdx) || msg.slotIdx < 0 || msg.slotIdx > 3) return;
      p.slotIdx = msg.slotIdx;
      if (typeof msg.name === 'string') p.name = sanitizePlayerName(msg.name, p.name);
      broadcastToHosts({ type: 'phone_select_slot', phoneId: p.id, slotIdx: msg.slotIdx, name: p.name });
    } else if (msg.type === 'input') {
      const cleanInput = sanitizeInputState(msg.state);
      if (cleanInput) broadcastToHosts({ type: 'phone_input', phoneId: p.id, state: cleanInput });
    } else if (msg.type === 'phone_cmd') {
      const cleanCmd = sanitizePhoneCmd(msg.cmd);
      if (cleanCmd) broadcastToHosts({ type: 'phone_cmd', phoneId: p.id, slotIdx: p.slotIdx, cmd: cleanCmd });
    }
    return;
  }

  if (client.role === 'host') {
    if (msg.type === 'frame_sync') {
      broadcastToPhones(rawText, true);
    } else if (msg.type === 'hud_sync') {
      broadcastToPhones(rawText, false);
    } else if (msg.type === 'assign_slot') {
      const p = phones.get(msg.phoneId);
      if (p && Number.isInteger(msg.slotIdx) && msg.slotIdx >= -1 && msg.slotIdx <= 3) {
        p.slotIdx = msg.slotIdx;
        sendWs(p.socket, { type: 'slot_assigned', slotIdx: msg.slotIdx });
      }
    }
  }
}

function attachWsHandlers(socket) {
  if (socket.setNoDelay) socket.setNoDelay(true);
  if (socket.setKeepAlive) socket.setKeepAlive(true, 4000);
  const client = {
    socket,
    role: null,
    phoneId: null,
    alive: true,
    isLocalHost: isLoopbackAddress(socket.remoteAddress),
    msgCount: 0,
    rateWindowStart: Date.now()
  };
  let buffer = Buffer.alloc(0);

  const cleanup = () => {
    clearInterval(pingTimer);
    hosts.delete(socket);
    if (client.phoneId && phones.has(client.phoneId)) {
      const id = client.phoneId;
      phones.delete(id);
      broadcastToHosts({ type: 'phone_left', phoneId: id, phones: listPhonesSummary() });
    }
  };

  const pingTimer = setInterval(() => {
    if (socket.destroyed || !socket.writable) {
      cleanup();
      return;
    }
    if (!client.alive) {
      try { socket.destroy(); } catch (_) {}
      cleanup();
      return;
    }
    client.alive = false;
    try { socket.write(encodeWsFrame('hb', 0x9)); } catch (_) { cleanup(); }
  }, 6000);

  socket.on('data', (chunk) => {
    client.alive = true;
    if (buffer.length + chunk.length > MAX_WS_BUFFER) {
      try { socket.destroy(); } catch (_) {}
      cleanup();
      return;
    }
    buffer = Buffer.concat([buffer, chunk]);
    while (buffer.length >= 2) {
      const b0 = buffer[0];
      const b1 = buffer[1];
      const opcode = b0 & 0x0f;
      const masked = (b1 & 0x80) !== 0;
      let payloadLen = b1 & 0x7f;
      let offset = 2;

      if (payloadLen === 126) {
        if (buffer.length < 4) return;
        payloadLen = buffer.readUInt16BE(2);
        offset = 4;
      } else if (payloadLen === 127) {
        if (buffer.length < 10) return;
        payloadLen = Number(buffer.readBigUInt64BE(2));
        offset = 10;
      }

      const maxAllowed = client.role === 'host' ? MAX_WS_PAYLOAD_HOST : MAX_WS_PAYLOAD_PHONE;
      if (!Number.isFinite(payloadLen) || payloadLen > maxAllowed) {
        try { socket.destroy(); } catch (_) {}
        cleanup();
        return;
      }

      const maskBytes = masked ? 4 : 0;
      if (buffer.length < offset + maskBytes + payloadLen) return;

      let maskKey = null;
      if (masked) {
        maskKey = buffer.subarray(offset, offset + 4);
        offset += 4;
      }

      const payload = Buffer.from(buffer.subarray(offset, offset + payloadLen));
      buffer = buffer.subarray(offset + payloadLen);

      if (masked && maskKey) {
        for (let i = 0; i < payload.length; i++) {
          payload[i] ^= maskKey[i & 3];
        }
      }

      if (opcode === 0x8) {
        socket.end();
        cleanup();
        return;
      } else if (opcode === 0x9) {
        // Ping -> Pong
        try { socket.write(encodeWsFrame(payload.toString('utf8'), 0xA)); } catch (_) {}
      } else if (opcode === 0xA) {
        client.alive = true;
      } else if (opcode === 0x1) {
        const now = Date.now();
        if (now - client.rateWindowStart > 1000) {
          client.rateWindowStart = now;
          client.msgCount = 0;
        }
        client.msgCount++;
        if (client.role !== 'host' && client.msgCount > MAX_MSGS_PER_SEC) {
          // Drop excess frames gracefully on momentary bursts instead of killing the phone connection
          if (client.msgCount > MAX_MSGS_PER_SEC * 2) {
            try { socket.destroy(); } catch (_) {}
            cleanup();
            return;
          }
          continue;
        }
        handleWsMessage(client, payload.toString('utf8'));
      }
    }
  });

  socket.on('end', cleanup);
  socket.on('close', cleanup);
  socket.on('error', cleanup);
}

function buildPortableHtml() {
  const indexHtml = fs.readFileSync(path.join(ROOT_DIR, 'index.html'), 'utf8');
  const styleCss = fs.readFileSync(path.join(ROOT_DIR, 'style.css'), 'utf8')
    .replace(/<\/style>/gi, '<\\/style>');

  let out = indexHtml.replace(
    '<meta name="viewport" content="width=device-width, initial-scale=1.0" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover" />'
  );
  out = out.replace(
    '<link rel="stylesheet" href="style.css" />',
    `<style>\n${styleCss}\n</style>\n<script>window.__WIZBAT_OFFLINE__ = true;</script>`
  );
  out = out.replace(/<script src="(src\/[a-zA-Z0-9_-]+\.js)"><\/script>/g, (_, relPath) => {
    const full = path.resolve(ROOT_DIR, relPath);
    if (!full.startsWith(ROOT_DIR + path.sep)) return '';
    const js = fs.readFileSync(full, 'utf8').replace(/<\/script>/gi, '<\\/script>');
    return `<script>\n${js}\n</script>`;
  });
  return out;
}

const server = http.createServer((req, res) => {
  const reqPath = (req.url || '/').split('?')[0];

  // Client/Phone Crash Log ingestion endpoint (POST /api/crash-log)
  if (req.method === 'POST' && reqPath === '/api/crash-log') {
    let body = '';
    let tooBig = false;
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 8192) {
        tooBig = true;
        req.destroy();
      }
    });
    req.on('end', () => {
      if (tooBig) return;
      try {
        const data = JSON.parse(body || '{}');
        const ip = req.socket && req.socket.remoteAddress ? req.socket.remoteAddress : 'unknown';
        const ctx = data.ctx && typeof data.ctx === 'object'
          ? `ip=${ip} state=${data.ctx.state || ''} arena=${data.ctx.arena || ''} view=${data.ctx.viewport || ''} page=${data.ctx.page || ''}`
          : `ip=${ip}`;
        appendCrashLog(String(data.source || 'client').slice(0, 40), String(data.message || 'Unknown').slice(0, 400), String(data.stack || '').slice(0, 1200), ctx);
      } catch (_) {}
      res.writeHead(204, SECURITY_HEADERS);
      res.end();
    });
    return;
  }

  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8' }, SECURITY_HEADERS));
    return res.end('Method Not Allowed');
  }

  let urlPath = '/';
  try {
    urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  } catch (_) {
    res.writeHead(400, SECURITY_HEADERS);
    return res.end('Bad Request');
  }

  if (urlPath.includes('\0') || urlPath.includes('\\') || urlPath.includes('..')) {
    res.writeHead(403, SECURITY_HEADERS);
    return res.end('Forbidden');
  }

  if (urlPath === '/download' || urlPath === '/download/') {
    try {
      const bundle = buildPortableHtml();
      res.writeHead(
        200,
        Object.assign(
          {
            'Content-Type': 'text/html; charset=utf-8',
            'Content-Disposition': 'attachment; filename="WIZ-BAT-Offline.html"',
            'Cache-Control': 'no-cache'
          },
          SECURITY_HEADERS
        )
      );
      return res.end(req.method === 'HEAD' ? undefined : bundle);
    } catch (_) {
      res.writeHead(500, SECURITY_HEADERS);
      return res.end('Failed to build offline download');
    }
  }

  if (urlPath === '/api/crash-log') {
    if (!isLoopbackAddress(req.socket && req.socket.remoteAddress)) {
      res.writeHead(403, SECURITY_HEADERS);
      return res.end('Forbidden');
    }
    fs.readFile(CRASH_LOG_FILE, 'utf8', (err, data) => {
      res.writeHead(200, Object.assign({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-cache' }, SECURITY_HEADERS));
      res.end(err ? 'No crashes logged yet.\n' : data.slice(-16384));
    });
    return;
  }

  if (urlPath === '/api/host-info') {
    const ips = getLanIPs();
    const urls = ips.map((ip) => `http://${ip}:${PORT}/?join=1`);
    res.writeHead(200, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-cache' }, SECURITY_HEADERS));
    return res.end(JSON.stringify({
      port: PORT,
      ips,
      urls,
      localUrl: `http://localhost:${PORT}/?join=1`,
      phones: listPhonesSummary()
    }));
  }

  let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  if (rel === 'join' || rel === 'join/') rel = 'phone.html';

  const isAllowedPublic = PUBLIC_FILES.has(rel) || /^src\/[a-zA-Z0-9_-]+\.js$/.test(rel);
  if (!isAllowedPublic) {
    res.writeHead(403, SECURITY_HEADERS);
    return res.end('Forbidden');
  }

  const full = path.resolve(ROOT_DIR, rel);
  if (!full.startsWith(ROOT_DIR + path.sep)) {
    res.writeHead(403, SECURITY_HEADERS);
    return res.end('Forbidden');
  }

  fs.readFile(full, (err, data) => {
    if (err) {
      res.writeHead(404, SECURITY_HEADERS);
      return res.end('Not Found');
    }
    const ext = path.extname(full);
    res.writeHead(200, Object.assign({ 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-store, no-cache, must-revalidate' }, SECURITY_HEADERS));
    res.end(req.method === 'HEAD' ? undefined : data);
  });
});

server.on('upgrade', (req, socket) => {
  const wsPath = (req.url || '').split('?')[0];
  const key = req.headers['sec-websocket-key'];
  if (!key || wsPath !== '/ws') {
    socket.destroy();
    return;
  }
  const accept = crypto
    .createHash('sha1')
    .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
    .digest('base64');

  socket.write(
    'HTTP/1.1 101 Switching Protocols\r\n' +
    'Upgrade: websocket\r\n' +
    'Connection: Upgrade\r\n' +
    `Sec-WebSocket-Accept: ${accept}\r\n\r\n`
  );
  attachWsHandlers(socket);
});

server.listen(PORT, '0.0.0.0', () => {
  const ips = getLanIPs();
  console.log(`WIZ-BAT Host running at http://localhost:${PORT}/`);
  if (ips.length) {
    for (const ip of ips) {
      console.log(`Friends / Phone Join URL: http://${ip}:${PORT}/join  (or /phone.html)`);
      console.log(`Download to Phone URL:    http://${ip}:${PORT}/download`);
    }
  }
  console.log('Tip: For internet play outside local Wi-Fi, run: cloudflared tunnel --url http://localhost:' + PORT);
});
