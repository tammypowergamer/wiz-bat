// Unified Phone Remote Client (mounted dynamically by index.html when in Phone Join mode)
window.WizBat = window.WizBat || {};
window.WizBat.PHONE_HTML = "  <canvas id=\"phone-canvas\"></canvas>\n  <div class=\"app\">\n    <header class=\"topbar\">\n      <div class=\"brand\">\n        <span id=\"slot-pill\" class=\"slot-pill\">P?</span>\n        <div class=\"status-wrap\">\n          <div id=\"player-name\" class=\"player-name\">Connecting...</div>\n          <div class=\"conn-line\">\n            <span id=\"conn-dot\" class=\"dot wait\"></span>\n            <span id=\"conn-text\">Linking</span>\n          </div>\n        </div>\n      </div>\n\n      <div class=\"bars-mini\">\n        <div class=\"bar-col\">\n          <div class=\"bar-labels\"><span>HP</span><span id=\"hp-val\">--</span></div>\n          <div class=\"bar-track\"><div id=\"hp-bar\" class=\"bar-fill hp\" style=\"width:100%\"></div></div>\n        </div>\n        <div class=\"bar-col\">\n          <div class=\"bar-labels\"><span>MANA</span><span id=\"mana-val\">--</span></div>\n          <div class=\"bar-track\"><div id=\"mana-bar\" class=\"bar-fill mana\" style=\"width:100%\"></div></div>\n        </div>\n      </div>\n\n      <span id=\"live-round-pill\" class=\"live-round-pill\">\n        <span id=\"live-round-txt\">R1</span>\n        <span id=\"live-opp-pips\"></span>\n      </span>\n\n      <div class=\"top-actions\">\n        <button id=\"btn-rotate\" class=\"icon-btn accent\" title=\"Turn / Rotate Screen\">↻ TURN</button>\n        <button id=\"btn-mode\" class=\"icon-btn\" title=\"Switch Slot / Setup\">SLOTS</button>\n        <button id=\"btn-emote-phone\" class=\"icon-btn\" title=\"Pop Bat Emote\">😈</button>\n        <button id=\"btn-live-view\" class=\"icon-btn accent\" title=\"Toggle Live Arena View on Phone vs Blind Pad\">VIEW: LIVE</button>\n        <button id=\"btn-net-rec\" class=\"icon-btn\" title=\"Lag & Packet Loss Recorder\">📊</button>\n        <button id=\"btn-fs\" class=\"icon-btn\" title=\"Fullscreen\">FULL</button>\n      </div>\n    </header>\n\n    <main class=\"stage\">\n      <!-- Lobby / Slot & Match Builder -->\n      <section id=\"view-lobby\" class=\"view lobby-view active\">\n        <div class=\"lobby-title\">WIZ-BAT MOBILE PLAY</div>\n        <div id=\"lobby-sub\" class=\"lobby-sub\">Join a slot, pick your Starter Build, and tap <strong>▶ START MATCH</strong> — play directly on your phone screen!</div>\n        <div class=\"name-row\" id=\"room-code-row\" style=\"display:none;\">\n          <input id=\"input-room-code\" class=\"name-input\" type=\"text\" maxlength=\"6\" placeholder=\"ROOM CODE (e.g. DB8V)\" style=\"text-transform:uppercase;letter-spacing:2px;font-weight:900;text-align:center;border-color:#38bdf8;\" />\n          <button id=\"btn-join-room\" class=\"icon-btn accent\">JOIN</button>\n        </div>\n        <div class=\"name-row\">\n          <input id=\"input-name\" class=\"name-input\" type=\"text\" maxlength=\"12\" placeholder=\"Phone Name\" />\n          <button id=\"btn-save-name\" class=\"icon-btn\">SET</button>\n        </div>\n        <div class=\"slot-grid\" id=\"slot-grid\">\n          <button class=\"slot-btn\" data-slot=\"0\">P1<span>Cobalt</span></button>\n          <button class=\"slot-btn\" data-slot=\"1\">P2<span>Crimson</span></button>\n          <button class=\"slot-btn\" data-slot=\"2\">P3<span>Solar</span></button>\n          <button class=\"slot-btn\" data-slot=\"3\">P4<span>Emerald</span></button>\n        </div>\n        <div id=\"lobby-roster\" class=\"roster-grid\"></div>\n        <div class=\"lobby-cta-row\">\n          <button id=\"btn-phone-start-match\" class=\"start-match-btn\">▶ START LIVE MATCH</button>\n          <button id=\"btn-to-pad\" class=\"ready-btn\">HIDE SETUP</button>\n          <a id=\"btn-phone-download\" href=\"/download\" download=\"WIZ-BAT-Offline.html\" class=\"icon-btn\" style=\"text-decoration:none;border-color:#38bdf8;color:#7dd3fc;display:inline-flex;align-items:center;justify-content:center;padding:8px 12px;font-weight:800\">⬇ DOWNLOAD OFFLINE GAME</a>\n          <a id=\"btn-switch-solo\" href=\"?solo=1\" class=\"icon-btn\" style=\"text-decoration:none;border-color:#4ade80;color:#86efac;display:inline-flex;align-items:center;justify-content:center;padding:8px 12px;font-weight:800\">🎮 PLAY SOLO VS BOTS</a>\n        </div>\n      </section>\n\n      <!-- Combat Touch Pad (Float-Only Dual-Zone) -->\n      <section id=\"view-combat\" class=\"view combat-view\" data-pad=\"float\">\n        <!-- LEFT HALF: FLOATING MOVE PAD -->\n        <div class=\"pad-half half-float-move\">\n          <div class=\"shoulder-row\">\n            <button id=\"float-shield\" class=\"bumper-btn bumper-shield\">LB · SHIELD <small class=\"shield-sub-lbl\">Ready</small></button>\n          </div>\n          <div id=\"float-move-pad\" class=\"float-surface\">\n            <div class=\"zone-title\">TOUCH ANYWHERE TO MOVE</div>\n            <div class=\"zone-sub\">Slide ◀ ▶ (Auto-Centers) • Flick ▲ Jump • ▼ Drop</div>\n            <div id=\"float-move-ring\" class=\"float-ring\">\n              <div id=\"float-move-dot\" class=\"float-dot\"></div>\n            </div>\n            <button id=\"btn-float-jump\" class=\"corner-jump-btn\">FLAP<small>Hold=Glide</small></button>\n          </div>\n        </div>\n\n        <!-- LEFT HALF: CRISP TACTILE ARCADE MOVE -->\n        <div class=\"pad-half half-arc-move\">\n          <div class=\"shoulder-row\">\n            <button id=\"arc-shield\" class=\"bumper-btn bumper-shield\">LB · SHIELD <small class=\"shield-sub-lbl\">Ready</small></button>\n          </div>\n          <div class=\"arc-left-body\">\n            <div class=\"arc-rocker-row\">\n              <div id=\"arc-lr-rocker\" class=\"lr-rocker\">\n                <div id=\"arc-left-cell\" class=\"lr-half\">◀<small>LEFT</small></div>\n                <div id=\"arc-right-cell\" class=\"lr-half\">▶<small>RIGHT</small></div>\n              </div>\n              <button id=\"arc-btn-jump\" class=\"arc-jump-btn\">FLAP<small>Hold=Glide</small></button>\n            </div>\n            <div class=\"arc-bottom-row\">\n              <button id=\"arc-btn-up\" class=\"arc-sub-btn\">▲ AIM UP</button>\n              <button id=\"arc-btn-drop\" class=\"arc-sub-btn\">▼ DROP</button>\n            </div>\n          </div>\n        </div>\n\n        <!-- RIGHT HALF: FLOATING AIM / AUTO-AIM PAD -->\n        <div class=\"pad-half half-float-aim\">\n          <div class=\"shoulder-row\">\n            <button id=\"float-firemode\" class=\"bumper-btn bumper-mode mode-single\">▶ SINGLE</button>\n            <button id=\"float-dash\" class=\"bumper-btn bumper-dash\">DASH</button>\n            <button id=\"float-swap\" class=\"bumper-btn bumper-swap\">SWAP <small class=\"wand-sub-lbl\">Main</small></button>\n          </div>\n          <div id=\"float-aim-pad\" class=\"float-surface aim-surface\">\n            <div id=\"float-aim-title\" class=\"zone-title\">TAP / HOLD = FIRE</div>\n            <div id=\"float-aim-sub\" class=\"zone-sub\">Auto-Aim on Tap • Drag = Manual Aim</div>\n            <div id=\"float-aim-ring\" class=\"float-ring aim\">\n              <div id=\"float-aim-guide\" class=\"float-guide\"></div>\n              <div id=\"float-aim-dot\" class=\"float-dot\"></div>\n            </div>\n          </div>\n        </div>\n\n        <!-- RIGHT HALF: 8-WAY ARCADE BUTTONS -->\n        <div class=\"pad-half half-arc-aim\">\n          <div class=\"shoulder-row\">\n            <button id=\"arc-firemode\" class=\"bumper-btn bumper-mode mode-single\">▶ SINGLE</button>\n            <button id=\"arc-swap\" class=\"bumper-btn bumper-swap\">SWAP <small class=\"wand-sub-lbl\">Main</small></button>\n          </div>\n          <div class=\"arc-right-body\">\n            <button id=\"arc-btn-fire\" class=\"arc-action-btn arc-cast\">\n              <span id=\"arc-cast-label\">CAST</span>\n              <small id=\"arc-cast-sub\">8-Way + Auto-Aim</small>\n            </button>\n            <button id=\"arc-btn-dash\" class=\"arc-action-btn arc-dash\">DASH<small>Wand Dir</small></button>\n            <button id=\"arc-btn-parry\" class=\"arc-action-btn arc-parry\">SHIELD<small class=\"shield-sub-lbl\">Ready</small></button>\n          </div>\n        </div>\n      </section>\n\n      <!-- Forge / Victory Sheet -->\n      <section id=\"view-forge\" class=\"view forge-view\">\n        <div class=\"forge-banner\">\n          <span id=\"forge-title\" style=\"font-weight:800;font-size:14px;\">WAND FORGE</span>\n          <span id=\"forge-hint\" class=\"forge-hint\">Pick +1 Slot → Card → Trait</span>\n        </div>\n        <canvas id=\"pf-fire-preview\" width=\"480\" height=\"72\" style=\"display:none;flex-shrink:0;width:100%;max-width:540px;height:72px;border-radius:10px;border:1px solid rgba(168,85,247,0.42);background:#090617;margin:0 auto;touch-action:none;\"></canvas>\n        <div id=\"forge-interactive\" class=\"forge-interactive\"></div>\n        <div id=\"pf-chat-bar\" style=\"flex-shrink:0;display:flex;flex-direction:column;gap:4px;background:rgba(9,12,24,0.85);border:1px solid rgba(148,163,184,0.28);border-radius:10px;padding:5px 7px;\">\n          <div id=\"pf-chat-log\" style=\"max-height:34px;overflow-y:auto;font-size:10.5px;line-height:1.3;color:#cbd5e1;\">\n            <span style=\"color:#64748b\">💬 Forge Chat...</span>\n          </div>\n          <div style=\"display:flex;gap:5px;align-items:center;\">\n            <input id=\"pf-chat-input\" type=\"text\" maxlength=\"80\" placeholder=\"Chat in Forge...\" style=\"flex:1;min-width:0;background:#070a14;border:1px solid rgba(148,163,184,0.35);border-radius:7px;color:#f8fafc;padding:4px 7px;font-size:11px;outline:none;\" />\n            <button id=\"pf-chat-send\" type=\"button\" class=\"icon-btn accent\" style=\"padding:4px 9px;font-size:10.5px;\">SEND</button>\n          </div>\n        </div>\n        <div id=\"forge-fallback-grid\" class=\"forge-grid\">\n          <div class=\"dpad\">\n            <div class=\"dpad-empty\"></div>\n            <button class=\"dpad-btn\" data-menu=\"menuUp\">▲</button>\n            <div class=\"dpad-empty\"></div>\n            <button class=\"dpad-btn\" data-menu=\"menuLeft\">◀</button>\n            <div class=\"dpad-empty\"></div>\n            <button class=\"dpad-btn\" data-menu=\"menuRight\">▶</button>\n            <div class=\"dpad-empty\"></div>\n            <button class=\"dpad-btn\" data-menu=\"menuDown\">▼</button>\n            <div class=\"dpad-empty\"></div>\n          </div>\n\n          <div class=\"forge-actions\">\n            <button class=\"forge-btn autobest\" data-menu=\"menuAutoBest\">⚡ AUTO BEST WAND</button>\n            <button id=\"forge-firemode\" class=\"forge-btn firemode mode-single\">MODE: ▶ SINGLE</button>\n            <button class=\"forge-btn confirm\" data-menu=\"menuConfirm\">PICK / PLACE / READY</button>\n            <button class=\"forge-btn alt\" data-menu=\"menuAlt\">EDIT WAND / BACK</button>\n            <button class=\"forge-btn remove\" data-menu=\"menuRemove\">REMOVE PIECE</button>\n          </div>\n        </div>\n      </section>\n    </main>\n  </div>\n";
window.WizBat.initPhoneClient = function () {
    (() => {
      const STORAGE_NAME = 'wizbat_phone_name';
      const STORAGE_SLOT = 'wizbat_phone_slot';
      const STORAGE_PAD_MODE = 'wizbat_phone_pad_mode_v3';
      const STORAGE_LIVE_VIEW = 'wizbat_phone_live_view_v1';
      const SLOT_COLORS = ['#38bdf8', '#fb7185', '#fbbf24', '#4ade80'];

      const AUTO_CHARGE_FIRE_MS = 1150;
      const FULL_CHARGE_MS = 600;
      const REARM_DELAY_MS = 220;

      const els = {
        app: document.querySelector('.app'),
        slotPill: document.getElementById('slot-pill'),
        playerName: document.getElementById('player-name'),
        connDot: document.getElementById('conn-dot'),
        connText: document.getElementById('conn-text'),
        hpVal: document.getElementById('hp-val'),
        hpBar: document.getElementById('hp-bar'),
        manaVal: document.getElementById('mana-val'),
        manaBar: document.getElementById('mana-bar'),
        shieldLabels: Array.from(document.querySelectorAll('.shield-sub-lbl')),
        wandLabels: Array.from(document.querySelectorAll('.wand-sub-lbl')),
        btnLiveView: document.getElementById('btn-live-view'),
        btnPadMode: document.getElementById('btn-pad-mode'),
        btnMode: document.getElementById('btn-mode'),
        btnRotate: document.getElementById('btn-rotate'),
        btnFs: document.getElementById('btn-fs'),
        phoneCanvas: document.getElementById('phone-canvas'),
        liveRoundTxt: document.getElementById('live-round-txt'),
        liveOppPips: document.getElementById('live-opp-pips'),
        lobbyRoster: document.getElementById('lobby-roster'),
        btnStartMatch: document.getElementById('btn-phone-start-match'),
        forgeInteractive: document.getElementById('forge-interactive'),
        forgeFallbackGrid: document.getElementById('forge-fallback-grid'),
        viewLobby: document.getElementById('view-lobby'),
        viewCombat: document.getElementById('view-combat'),
        viewForge: document.getElementById('view-forge'),
        inputName: document.getElementById('input-name'),
        btnSaveName: document.getElementById('btn-save-name'),
        btnToPad: document.getElementById('btn-to-pad'),
        slotBtns: Array.from(document.querySelectorAll('.slot-btn')),
        // Floating mode els
        floatMovePad: document.getElementById('float-move-pad'),
        floatMoveRing: document.getElementById('float-move-ring'),
        floatMoveDot: document.getElementById('float-move-dot'),
        floatAimPad: document.getElementById('float-aim-pad'),
        floatAimRing: document.getElementById('float-aim-ring'),
        floatAimDot: document.getElementById('float-aim-dot'),
        floatAimGuide: document.getElementById('float-aim-guide'),
        floatAimTitle: document.getElementById('float-aim-title'),
        floatAimSub: document.getElementById('float-aim-sub'),
        btnFloatJump: document.getElementById('btn-float-jump'),
        floatShield: document.getElementById('float-shield'),
        floatDash: document.getElementById('float-dash'),
        floatSwap: document.getElementById('float-swap'),
        floatFireMode: document.getElementById('float-firemode'),
        // Arcade 8-way mode els
        arcRocker: document.getElementById('arc-lr-rocker'),
        arcLeftCell: document.getElementById('arc-left-cell'),
        arcRightCell: document.getElementById('arc-right-cell'),
        arcJump: document.getElementById('arc-btn-jump'),
        arcUp: document.getElementById('arc-btn-up'),
        arcDrop: document.getElementById('arc-btn-drop'),
        arcFire: document.getElementById('arc-btn-fire'),
        arcCastLabel: document.getElementById('arc-cast-label'),
        arcCastSub: document.getElementById('arc-cast-sub'),
        arcDash: document.getElementById('arc-btn-dash'),
        arcParry: document.getElementById('arc-btn-parry'),
        arcShield: document.getElementById('arc-shield'),
        arcSwap: document.getElementById('arc-swap'),
        arcFireMode: document.getElementById('arc-firemode'),
        forgeFireMode: document.getElementById('forge-firemode'),
        forgeTitle: document.getElementById('forge-title'),
        forgeHint: document.getElementById('forge-hint'),
      };

      function escHtml(s) {
        return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
      }

      function sanitizeLocalName(raw, fallback = 'Phone') {
        if (typeof raw !== 'string') return fallback;
        let clean = raw.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\ufeff]/g, '').trim();
        if (/(<[^>]*>|javascript:|on\w+\s*=|--|\/\*|\*\/|\$\{|;\s*(?:drop|delete|insert|update|select|union|alter|exec)\b|\b(?:union\s+select|or\s+['"]?\d+['"]?\s*=\s*['"]?\d+|drop\s+table)\b)/i.test(clean)) {
          return fallback;
        }
        clean = clean.replace(/[^a-zA-Z0-9 _.\-!]/g, '').replace(/\s+/g, ' ').trim();
        return clean ? clean.slice(0, 12) : fallback;
      }

      let ws = null;
      let phoneId = null;
      let assignedSlot = parseInt(localStorage.getItem(STORAGE_SLOT) || '-1', 10);
      let phoneName = localStorage.getItem(STORAGE_NAME) || 'Phone';
      let padStyle = localStorage.getItem(STORAGE_PAD_MODE) || 'float'; // 'float' | 'hybrid' | 'arcade'
      let liveViewEnabled = localStorage.getItem(STORAGE_LIVE_VIEW) !== '0';
      let nextIsChargeSpell = false;
      let currentFireMode = 'single';
      let currentAttackCount = 1;
      let hostState = 'LOBBY';
      let forceSetupView = false;
      let reconnectTimer = null;
      let manualRotateOverride = null;
      let isRotated = false;

      els.inputName.value = phoneName;

      const input = {
        moveX: 0,
        moveY: 0,
        aimAngle: 0,
        autoAim: true,
        aimAssist: true,
        jumpHeld: false,
        shootHeld: false,
      };
      const pendingEdges = {};
      let lastAnalogSend = 0;

      function applyPadStyle() {
        padStyle = 'float';
        if (els.viewCombat) els.viewCombat.setAttribute('data-pad', 'float');
      }

      // Live Lag, FPS & Packet Loss Recorder (auto-buffers last 60s of combat!)
      const perfRec = {
        recording: true,
        samples: [],
        maxSamples: 90,
        secStart: performance.now(),
        rafFrames: 0,
        renderSumMs: 0,
        renderMaxMs: 0,
        applySumMs: 0,
        rxCount: 0,
        rxBytes: 0,
        lastSeq: 0,
        seqExpected: 0,
        seqReceived: 0,
        lastRxAt: 0,
        maxGapMs: 0,
        modal: null,
        onFrameRx(msg, byteLen, applyMs) {
          const now = performance.now();
          this.rxCount++;
          this.rxBytes += byteLen || 0;
          this.applySumMs += applyMs || 0;
          if (this.lastRxAt > 0) {
            const gap = now - this.lastRxAt;
            if (gap > this.maxGapMs) this.maxGapMs = gap;
          }
          this.lastRxAt = now;
          if (typeof msg.seq === 'number' && msg.seq > 0) {
            if (this.lastSeq > 0 && msg.seq > this.lastSeq) {
              const delta = msg.seq - this.lastSeq;
              if (delta < 120) {
                this.seqExpected += delta;
                this.seqReceived += 1;
              }
            } else if (this.lastSeq === 0) {
              this.seqExpected += 1;
              this.seqReceived += 1;
            }
            if (msg.seq > this.lastSeq) this.lastSeq = msg.seq;
          }
        },
        onRaf(renderMs) {
          const now = performance.now();
          this.rafFrames++;
          this.renderSumMs += renderMs || 0;
          if (renderMs > this.renderMaxMs) this.renderMaxMs = renderMs;
          const elapsed = now - this.secStart;
          if (elapsed >= 1000) {
            const sec = elapsed / 1000;
            const fps = Math.round(this.rafFrames / sec);
            const avgRender = this.rafFrames > 0 ? +(this.renderSumMs / this.rafFrames).toFixed(1) : 0;
            const maxRender = +this.renderMaxMs.toFixed(1);
            const avgApply = this.rxCount > 0 ? +(this.applySumMs / this.rxCount).toFixed(1) : 0;
            const rxHz = +(this.rxCount / sec).toFixed(1);
            const kbps = +((this.rxBytes / 1024) / sec).toFixed(1);
            const lossPct = this.seqExpected > 0
              ? +Math.max(0, Math.min(100, (1 - this.seqReceived / this.seqExpected) * 100)).toFixed(1)
              : 0;
            const sample = {
              t: new Date().toTimeString().slice(0, 8),
              state: hostState,
              transport: p2pRoomCode ? 'P2P' : 'LAN',
              fps,
              avgRender,
              maxRender,
              avgApply,
              rxHz,
              lossPct,
              maxGapMs: Math.round(this.maxGapMs),
              kbps,
              pingMs: lastPingMs || 0,
              projs: phoneWorld.projectiles ? phoneWorld.projectiles.length : 0
            };
            if (this.recording && (hostState === 'PLAYING' || this.rxCount > 0)) {
              this.samples.push(sample);
              if (this.samples.length > this.maxSamples) this.samples.shift();
            }
            this.lastSample = sample;
            this.secStart = now;
            this.rafFrames = 0;
            this.renderSumMs = 0;
            this.renderMaxMs = 0;
            this.applySumMs = 0;
            this.rxCount = 0;
            this.rxBytes = 0;
            this.seqExpected = 0;
            this.seqReceived = 0;
            this.maxGapMs = 0;
            if (this.modal && this.modal.style.display === 'flex') this.renderModal();
          }
        },
        diagnose() {
          const list = this.samples.slice(-15);
          if (list.length === 0) return 'Play a few seconds of a match to collect samples.';
          const avgFps = list.reduce((a, s) => a + s.fps, 0) / list.length;
          const avgRen = list.reduce((a, s) => a + s.avgRender, 0) / list.length;
          const avgLoss = list.reduce((a, s) => a + s.lossPct, 0) / list.length;
          const maxGap = Math.max(...list.map((s) => s.maxGapMs));
          const avgPing = list.reduce((a, s) => a + s.pingMs, 0) / list.length;
          const reasons = [];
          if (avgFps < 40 || avgRen > 15) reasons.push(`GPU/Canvas slow (${avgFps.toFixed(0)} FPS, ${avgRen.toFixed(1)}ms render)`);
          if (avgLoss > 5 || maxGap > 180) reasons.push(`Network packet loss/stalls (${avgLoss.toFixed(1)}% loss, ${maxGap}ms max gap)`);
          if (avgPing > 90) reasons.push(`High RTT ping (${avgPing.toFixed(0)}ms)`);
          return reasons.length ? 'LIKELY CAUSE: ' + reasons.join(' + ') : `LOOKING SMOOTH (${avgFps.toFixed(0)} FPS, ${avgPing.toFixed(0)}ms ping, ${avgLoss.toFixed(1)}% loss)`;
        },
        formatReport() {
          const head = [
            `WIZ-BAT Lag & Packet Report (${new Date().toISOString()})`,
            `Transport: ${p2pRoomCode ? 'P2P WebRTC (Room ' + p2pRoomCode + ')' : 'LAN WebSocket'} | Screen: ${window.innerWidth}x${window.innerHeight} | DPR: ${window.devicePixelRatio || 1}`,
            `Diagnosis: ${this.diagnose()}`,
            `Time     | FPS | Ren(avg/max) | Apply | RxHz | Loss% | MaxGap | KB/s | Ping | Projs`
          ];
          const rows = this.samples.map((s) =>
            `${s.t} | ${String(s.fps).padStart(3)} | ${String(s.avgRender).padStart(4)}/${String(s.maxRender).padEnd(4)}ms | ${String(s.avgApply).padStart(4)}m | ${String(s.rxHz).padStart(4)} | ${String(s.lossPct).padStart(4)}% | ${String(s.maxGapMs).padStart(4)}ms | ${String(s.kbps).padStart(4)} | ${String(s.pingMs).padStart(3)}m | ${s.projs}`
          );
          return head.concat(rows).join('\n');
        },
        open() {
          if (!this.modal) {
            const m = document.createElement('div');
            m.id = 'net-rec-modal';
            m.style.cssText = 'display:none;position:fixed;inset:0;z-index:9995;background:rgba(6,4,16,0.9);align-items:center;justify-content:center;padding:12px;';
            m.innerHTML = `
              <div style="width:min(740px,96vw);max-height:88vh;background:#0f172a;border:1.5px solid #38bdf8;border-radius:14px;padding:12px;display:flex;flex-direction:column;gap:8px;color:#f8fafc;font-family:system-ui,sans-serif;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                  <strong style="font-size:13px;color:#7dd3fc;">📊 Lag &amp; Packet Loss Recorder</strong>
                  <div style="display:flex;gap:5px;flex-wrap:wrap;">
                    <button type="button" id="nr-toggle" class="icon-btn accent">⏺ Recording</button>
                    <button type="button" id="nr-copy" class="icon-btn" style="border-color:#38bdf8;color:#e0f2fe">📋 Copy Report</button>
                    <button type="button" id="nr-dl" class="icon-btn" style="border-color:#4ade80;color:#dcfce7">⬇ .txt</button>
                    <button type="button" id="nr-clear" class="icon-btn" style="border-color:#f59e0b;color:#fef3c7">🗑 Clear</button>
                    <button type="button" id="nr-close" class="icon-btn">✕</button>
                  </div>
                </div>
                <div id="nr-diag" style="font-size:11.5px;font-weight:800;color:#fde047;background:#020617;padding:6px 8px;border-radius:8px;border:1px solid #1e293b;"></div>
                <pre id="nr-body" style="flex:1;overflow:auto;margin:0;padding:8px;border-radius:8px;background:#020617;border:1px solid #1e293b;font-size:10.5px;line-height:1.4;white-space:pre;color:#e2e8f0;max-height:58vh;"></pre>
              </div>
            `;
            document.body.appendChild(m);
            this.modal = m;
            m.querySelector('#nr-close').addEventListener('click', () => { m.style.display = 'none'; });
            m.querySelector('#nr-toggle').addEventListener('click', () => {
              this.recording = !this.recording;
              this.renderModal();
            });
            m.querySelector('#nr-clear').addEventListener('click', () => {
              this.samples = [];
              this.renderModal();
            });
            m.querySelector('#nr-copy').addEventListener('click', () => {
              if (navigator.clipboard && navigator.clipboard.writeText) {
                navigator.clipboard.writeText(this.formatReport()).catch(() => {});
              }
            });
            m.querySelector('#nr-dl').addEventListener('click', () => {
              const blob = new Blob([this.formatReport()], { type: 'text/plain;charset=utf-8' });
              const u = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = u;
              a.download = `wizbat-perf-${Date.now()}.txt`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(u), 1000);
            });
          }
          this.modal.style.display = 'flex';
          this.renderModal();
        },
        renderModal() {
          if (!this.modal) return;
          const tog = this.modal.querySelector('#nr-toggle');
          const diag = this.modal.querySelector('#nr-diag');
          const body = this.modal.querySelector('#nr-body');
          if (tog) tog.textContent = this.recording ? '⏹ Pause Rec' : '⏺ Resume Rec';
          if (diag) diag.textContent = this.diagnose();
          if (body) body.textContent = this.formatReport();
        }
      };

      function applyLiveView() {
        document.body.classList.toggle('live-play', !!liveViewEnabled);
        if (els.btnLiveView) {
          els.btnLiveView.textContent = liveViewEnabled ? 'VIEW: LIVE' : 'VIEW: PAD';
          els.btnLiveView.classList.toggle('accent', !!liveViewEnabled);
        }
        if (phoneRenderer) phoneRenderer.resize();
      }

      function sendCmd(action, extra) {
        sendJSON({ type: 'phone_cmd', cmd: Object.assign({ action }, extra || {}) });
      }

      // Live Arena Client State & Renderer
      const phoneRenderer = window.WizBat && window.WizBat.Renderer ? new window.WizBat.Renderer(els.phoneCanvas) : null;
      const phoneWorld = {
        state: 'LOBBY',
        arenaIdx: -1,
        arena: (window.WizBat && window.WizBat.ARENAS && window.WizBat.ARENAS[0]) || null,
        platforms: [],
        props: [],
        players: [],
        projectiles: [],
        explosions: [],
        lightningBolts: [],
        acidClouds: [],
        embers: [],
        groundWands: [],
        wandTelegraphs: [],
        decoys: [],
        particles: [],
        floatingTexts: [],
        elapsed: 0,
        roundNumber: 1,
        roundTimer: 45,
        roundStartCountdown: 0,
        suddenDeath: false,
        stormRadius: 1900,
        settings: { matchMode: 'lms' },
        shake: 0,
        camera: { x: 1350, y: 760, zoom: 1.45 }
      };
      let lastFrameReceivedAt = 0;
      let lastRenderAt = performance.now();
      let lastRosterSig = '';
      let lastForgeSig = '';
      let lastVictorySig = '';

      function cloneArenaGeometry(arena) {
        phoneWorld.arena = arena;
        phoneWorld.platforms = (arena.platforms || []).map((p) => Object.assign({}, p, { broken: false }));
        phoneWorld.props = (arena.props || []).map((pr) => Object.assign({}, pr, { w: pr.kind === 'barrel' ? 30 : 34, h: pr.kind === 'barrel' ? 38 : 34, hp: 30, maxHp: 30, alive: true }));
      }
      if (phoneWorld.arena) cloneArenaGeometry(phoneWorld.arena);

      function applyFrameSync(msg) {
        lastFrameReceivedAt = performance.now();
        const arenas = window.WizBat.ARENAS || [];
        const targetArena = arenas[msg.a] || arenas[0];
        if (targetArena && msg.a !== phoneWorld.arenaIdx) {
          phoneWorld.arenaIdx = msg.a;
          cloneArenaGeometry(targetArena);
        }
        phoneWorld.state = 'PLAYING';
        phoneWorld.elapsed = msg.t || 0;
        phoneWorld.roundNumber = msg.rn || phoneWorld.roundNumber || 1;
        phoneWorld.roundTimer = msg.rt || 0;
        phoneWorld.roundStartCountdown = msg.cd || 0;
        phoneWorld.suddenDeath = (msg.sd || 0) > 0;
        if (msg.sd > 0) phoneWorld.stormRadius = msg.sd;

        const brkSet = new Set(msg.brk || []);
        for (let i = 0; i < phoneWorld.platforms.length; i++) {
          phoneWorld.platforms[i].broken = brkSet.has(i);
        }
        for (const m of msg.mov || []) {
          const pl = phoneWorld.platforms[m[0]];
          if (pl) { pl.x = m[1]; pl.y = m[2]; }
        }
        const deadSet = new Set(msg.dp || []);
        for (let i = 0; i < phoneWorld.props.length; i++) {
          phoneWorld.props[i].alive = !deadSet.has(i);
        }

        const palettes = window.WizBat.PLAYER_PALETTES || [];
        const SPELLS = window.WizBat.SPELLS || {};
        const prevById = new Map();
        for (const oldPl of phoneWorld.players || []) {
          prevById.set(oldPl.id, oldPl);
        }
        phoneWorld.players = (msg.p || []).map((pl) => {
          const prev = prevById.get(pl.id);
          const snap = !prev || !prev.alive || !pl.al || Math.hypot(pl.x - prev.x, pl.y - prev.y) > 180;
          return {
            id: pl.id,
            name: pl.n,
            color: pl.c,
            palette: palettes[pl.id % palettes.length] || { tag: 'P' + (pl.id + 1), hat: pl.c, dark: '#1e1b4b' },
            x: snap ? pl.x : prev.x,
            y: snap ? pl.y : prev.y,
            tx: pl.x,
            ty: pl.y,
            vx: pl.vx || 0,
            vy: pl.vy || 0,
            aimAngle: pl.aim || 0,
            facing: pl.f || 1,
            wingPhase: pl.wp || 0,
            hatTilt: pl.ht || 0,
            hatStyle: pl.hs || 'pointy',
            emoteText: pl.em || '',
            emoteTimer: pl.em ? 1 : 0,
            hp: pl.hp,
            maxHp: pl.mhp,
            alive: !!pl.al,
            isBot: !!pl.bot,
            lives: pl.lv,
            parryTimer: pl.par || 0,
            parryCooldown: pl.pcd || 0,
            parryMaxCooldown: pl.pmd || 3.4,
            shieldMode: pl.shm || 'block',
            dashAura: pl.da || '',
            dashDirX: pl.ddx || 1,
            dashDirY: pl.ddy || 0,
            isCharging: (pl.chg || 0) > 0,
            chargeTime: pl.chg || 0,
            activeSlot: pl.ch ? 'chaos' : 'main',
            mods: { canGlide: !!pl.gl },
            afterimages: [],
            activeWand: {
              color: pl.wc || pl.c,
              isChaos: !!pl.ch,
              mana: pl.mr,
              manaMax: 1,
              charges: pl.mr,
              maxCharges: 1,
              rechargeTimer: pl.rdy ? 0 : 0.1,
              castTimer: pl.rdy ? 0 : 0.1
            }
          };
        });

        phoneWorld.projectiles = (msg.pr || []).map((pr) => ({
          x: pr.x, y: pr.y, vx: pr.vx, vy: pr.vy, radius: pr.r, color: pr.c,
          spell: SPELLS[pr.sid] || { id: pr.sid },
          angle: pr.ang, parried: !!pr.pa, blackHole: !!pr.bh, shieldWall: !!pr.sw,
          proximityMine: !!pr.pm, swapPlaces: !!pr.sp, gravityPulse: !!pr.gp, shrinkHex: !!pr.sx,
          meleeCleave: !!pr.mc, meleeShape: pr.ms, swingDir: pr.sd, startAngle: pr.sa, bladeAngle: pr.ba,
          bladeReach: pr.br, curReach: pr.cr, anchorX: pr.ax, anchorY: pr.ay,
          age: pr.age, maxLife: pr.ml,
          trail: (pr.tr || []).map((t) => ({ x: t[0], y: t[1] }))
        }));

        phoneWorld.explosions = (msg.ex || []).map((e) => ({ x: e[0], y: e[1], radius: e[2], color: e[3], life: e[4], maxLife: e[5] }));
        phoneWorld.lightningBolts = (msg.lb || []).map((b) => ({ x1: b[0], y1: b[1], x2: b[2], y2: b[3], life: b[4], maxLife: b[5] }));
        phoneWorld.acidClouds = (msg.ac || []).map((c) => ({ x: c[0], y: c[1], radius: c[2], color: c[3], life: c[4] }));
        phoneWorld.embers = (msg.em || []).map((e) => ({ x: e[0], y: e[1], radius: e[2], life: e[3] }));
        phoneWorld.groundWands = (msg.gw || []).map((g) => ({ x: g[0], y: g[1], bobPhase: (g[0] || 0) * 0.04, wand: { color: g[2], name: g[3], charges: g[4] || 3, maxCharges: g[4] || 3 } }));
        phoneWorld.wandTelegraphs = (msg.wt || []).map((w) => ({ x: w[0], y: w[1], wand: { color: w[2] }, timer: w[3], maxTimer: 1.6 }));
        phoneWorld.decoys = (msg.dc || []).map((d) => ({ x: d[0], y: d[1], facing: d[2], color: d[3], phase: d[4] }));
      }

      let spectateIdx = 0;
      const spectateBtn = document.createElement('button');
      spectateBtn.id = 'btn-spectate-cycle';
      spectateBtn.type = 'button';
      spectateBtn.style.cssText = 'display:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);z-index:40;padding:6px 14px;border-radius:999px;border:1.5px solid #38bdf8;background:rgba(10,14,30,0.88);color:#e0f2fe;font-size:11.5px;font-weight:900;cursor:pointer;';
      spectateBtn.addEventListener('click', () => { spectateIdx++; });
      document.body.appendChild(spectateBtn);

      function updatePhoneCamera(dt) {
        const W = window.WizBat.WORLD_W || 2700;
        const H = window.WizBat.WORLD_H || 1520;
        const alive = phoneWorld.players.filter((p) => p.alive);
        if (alive.length === 0) {
          spectateBtn.style.display = 'none';
          return;
        }
        const myBat = alive.find((p) => p.id === assignedSlot);
        const me = myBat || alive[spectateIdx % alive.length];
        if (!myBat && hostState === 'PLAYING' && liveViewEnabled) {
          spectateBtn.style.display = 'inline-block';
          const lbl = `👁 SPECTATING: ${me.name || ('P' + (me.id + 1))}${alive.length > 1 ? ' (Tap to Switch)' : ''}`;
          if (spectateBtn._last !== lbl) { spectateBtn._last = lbl; spectateBtn.textContent = lbl; }
        } else if (spectateBtn.style.display !== 'none') {
          spectateBtn.style.display = 'none';
        }

        let nearest = null;
        let minDist = Infinity;
        for (const other of alive) {
          if (other.id === me.id) continue;
          const d = Math.hypot(other.x - me.x, other.y - me.y);
          if (d < minDist) { minDist = d; nearest = other; }
        }

        // Smooth dynamic zoom: 1.58x close solo -> eases out cleanly to 1.24x as opponents approach!
        // During Round Start Countdown, start tightly zoomed in on your bat (2.55x) and smoothly pull back!
        const closeness = minDist < 920 ? Math.max(0, 1 - minDist / 920) : 0;
        let desiredZoom = 1.58 - closeness * 0.34;
        let tx = me.x + Math.cos(me.aimAngle || 0) * 55;
        let ty = me.y + Math.sin(me.aimAngle || 0) * 32;
        if (nearest && minDist < 850) {
          const bias = 0.22 * (1 - minDist / 850);
          tx += (nearest.x - me.x) * bias;
          ty += (nearest.y - me.y) * bias;
        }

        if (phoneWorld.roundStartCountdown > 0 && myBat) {
          const totalDur = 2.6;
          const elapsedIntro = Math.max(0, totalDur - phoneWorld.roundStartCountdown);
          const rawU = Math.max(0, Math.min(1, (elapsedIntro - 0.4) / Math.max(0.5, totalDur - 0.5)));
          const ease = 1 - Math.pow(1 - rawU, 2.4);
          const startZoom = 2.55;
          const curZoom = startZoom + (desiredZoom - startZoom) * ease;
          let cx = myBat.x + (tx - myBat.x) * ease;
          let cy = myBat.y + (ty - myBat.y) * ease;
          const halfW = (W * 0.5) / curZoom;
          const halfH = (H * 0.5) / curZoom;
          phoneWorld.camera.zoom = curZoom;
          phoneWorld.camera.x = Math.max(halfW, Math.min(W - halfW, cx));
          phoneWorld.camera.y = Math.max(halfH, Math.min(H - halfH, cy));
          return;
        }

        const camSmooth = 1 - Math.exp(-5.8 * dt);
        const zoomSmooth = 1 - Math.exp(-1.75 * dt);
        phoneWorld.camera.zoom += (desiredZoom - phoneWorld.camera.zoom) * zoomSmooth;

        const halfW = (W * 0.5) / phoneWorld.camera.zoom;
        const halfH = (H * 0.5) / phoneWorld.camera.zoom;
        tx = Math.max(halfW, Math.min(W - halfW, tx));
        ty = Math.max(halfH, Math.min(H - halfH, ty));
        phoneWorld.camera.x += (tx - phoneWorld.camera.x) * camSmooth;
        phoneWorld.camera.y += (ty - phoneWorld.camera.y) * camSmooth;
      }

      function drawRadarArrows(ctx) {
        if (!phoneRenderer || phoneWorld.players.length === 0) return;
        const W = window.WizBat.WORLD_W || 2700;
        const H = window.WizBat.WORLD_H || 1520;
        const cw = els.phoneCanvas.width;
        const ch = els.phoneCanvas.height;
        const cam = phoneWorld.camera;
        const totalScale = Math.min(cw / W, ch / H) * cam.zoom;
        const padX = 36;
        const padY = 48;
        const cx = cw * 0.5;
        const cy = ch * 0.5;

        const drawMarker = (wx, wy, col, label) => {
          const sx = (wx - cam.x) * totalScale + cx;
          const sy = (wy - cam.y) * totalScale + cy;
          if (sx >= padX && sx <= cw - padX && sy >= padY && sy <= ch - padY) return;
          const dx = sx - cx;
          const dy = sy - cy;
          const maxRx = Math.max(20, cx - padX);
          const maxRy = Math.max(20, cy - padY);
          const scale = Math.min(
            Math.abs(dx) > 0.01 ? maxRx / Math.abs(dx) : Infinity,
            Math.abs(dy) > 0.01 ? maxRy / Math.abs(dy) : Infinity
          );
          const ax = cx + dx * scale;
          const ay = cy + dy * scale;
          const ang = Math.atan2(dy, dx);

          ctx.save();
          ctx.translate(ax, ay);
          ctx.rotate(ang);
          ctx.fillStyle = col;
          ctx.strokeStyle = '#0f172a';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-9, -9);
          ctx.lineTo(-5, 0);
          ctx.lineTo(-9, 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          if (label) {
            ctx.rotate(-ang);
            ctx.font = '800 10px system-ui, sans-serif';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#f8fafc';
            ctx.fillText(label, 0, -14);
          }
          ctx.restore();
        };

        for (const pl of phoneWorld.players) {
          if (!pl.alive || pl.id === assignedSlot) continue;
          drawMarker(pl.x, pl.y, pl.color || '#f43f5e', pl.isBot ? 'BOT' : 'P' + (pl.id + 1));
        }
        for (const gw of phoneWorld.groundWands) {
          drawMarker(gw.x, gw.y, '#fbbf24', '★');
        }
      }

      // Live In-Combat Aim & Fire Preview Sightline on Phone
      function drawPhoneAimPreview(ctx) {
        if (!phoneWorld.players || !phoneWorld.players.length) return;
        const me = phoneWorld.players.find((p) => p.id === assignedSlot && p.alive);
        if (!me) return;
        const cw = phoneRenderer.canvas.width;
        const ch = phoneRenderer.canvas.height;
        const W = window.WizBat.WORLD_W || 2700;
        const H = window.WizBat.WORLD_H || 1520;
        const cam = phoneWorld.camera;
        const totalScale = Math.min(cw / W, ch / H) * cam.zoom;
        const sx = (me.x - cam.x) * totalScale + cw * 0.5;
        const sy = (me.y - cam.y) * totalScale + ch * 0.5;
        const ang = (typeof input.aimAngle === 'number' && !input.autoAim) ? input.aimAngle : (me.aimAngle || 0);
        const active = !!(input.shootHeld || (typeof input.aimAngle === 'number' && !input.autoAim));
        const len = (active ? 175 : 95) * totalScale;
        const startR = 26 * totalScale;
        const x1 = sx + Math.cos(ang) * startR;
        const y1 = sy + Math.sin(ang) * startR;
        const x2 = sx + Math.cos(ang) * (startR + len);
        const y2 = sy + Math.sin(ang) * (startR + len);

        ctx.save();
        ctx.strokeStyle = active ? (me.color || '#38bdf8') : 'rgba(226, 232, 240, 0.35)';
        ctx.globalAlpha = active ? 0.85 : 0.45;
        ctx.lineWidth = active ? 2.2 : 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Crosshair target dot at end of preview line
        ctx.beginPath();
        ctx.arc(x2, y2, active ? 6 : 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = active ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(x2, y2, active ? 2.2 : 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Live Wand Test Range Mini-Chamber for Phone (matches desktop Forge preview!)
      const pfPreview = {
        sig: '',
        wand: null,
        projs: [],
        explosions: [],
        dummyFlash: 0,
        lastDmg: 0,
        aimAngle: 0,
        aimBound: false,
        bindAim(canvas) {
          if (this.aimBound || !canvas) return;
          this.aimBound = true;
          const setAimFromEvent = (e) => {
            const rect = canvas.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const px = ((e.clientX - rect.left) / rect.width) * canvas.width;
            const py = ((e.clientY - rect.top) / rect.height) * canvas.height;
            const ang = Math.atan2(py - canvas.height * 0.52, px - 36);
            this.aimAngle = Math.max(-0.85, Math.min(0.85, ang));
          };
          canvas.addEventListener('pointerdown', (e) => { e.preventDefault(); setAimFromEvent(e); });
          canvas.addEventListener('pointermove', (e) => { if (e.buttons > 0 || e.pointerType === 'touch') setAimFromEvent(e); });
        },
        sync(forgeData) {
          if (!forgeData) return;
          const atk = (forgeData.attackSlots || []).map((s) => (s ? s.id : null)).filter(Boolean);
          const mod = (forgeData.modSlots || []).map((s) => (s ? s.id : null)).filter(Boolean);
          const fm = forgeData.fireMode === 'volley' ? 'volley' : 'single';
          const sig = fm + '|' + atk.join(',') + '|' + mod.join(',');
          if (sig === this.sig && this.wand) return;
          this.sig = sig;
          this.wand = {
            name: 'Preview',
            isBucketWand: true,
            attackSlots: atk,
            modSlots: mod,
            slots: [...atk, ...mod],
            fireMode: fm,
            castIndex: 0,
            manaMax: 140,
            mana: 140,
            manaRegen: 85,
            castDelay: 0.14,
            rechargeTime: 0.42,
            castTimer: 0,
            rechargeTimer: 0,
            burnoutTimer: 0
          };
          this.projs = [];
          this.explosions = [];
        },
        stepAndDraw(dt) {
          const canvas = document.getElementById('pf-fire-preview');
          if (!canvas || canvas.style.display === 'none' || !this.wand || !window.WizBat.wandEngine) return;
          this.bindAim(canvas);
          const ctx = canvas.getContext('2d');
          const cw = canvas.width;
          const ch = canvas.height;
          const batX = 36;
          const batY = ch * 0.52;
          const block = { x: cw * 0.48 - 14, y: ch - 22, w: 28, h: 22 };
          const dummyX = cw - 42;
          const dummyY = ch * 0.52;

          window.WizBat.wandEngine.updateWand(this.wand, dt);
          if (this.wand.mana < this.wand.manaMax * 0.35) this.wand.mana = this.wand.manaMax;
          const fakeOwner = { id: 0, x: batX, y: batY, mods: { manaCostMult: 1, dmgMult: 1, projSpeedMult: 1, castDelayMult: 1, rechargeMult: 1 } };
          const muzX = batX + Math.cos(this.aimAngle) * 16;
          const muzY = batY + Math.sin(this.aimAngle) * 16;
          window.WizBat.wandEngine.tryFireWand(this.wand, fakeOwner, muzX, muzY, this.aimAngle, (entry, ox, oy, ang) => {
            const sp = (entry && entry.spell) || {};
            const m = (entry && entry.mods) || {};
            const baseSpd = (sp.speed || 460) * (m.speedMult || 1);
            const spd = Math.max(150, Math.min(540, baseSpd * 0.48));
            const baseDmg = ((sp.damage || 12) + (m.damageAdd || 0)) * (m.damageScale || 1) * 0.62;
            const rad = Math.max(2.5, Math.min(8, (sp.radius || 5) * (m.radiusMult || 1) * 0.65));
            this.projs.push({
              x: ox,
              y: oy,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              grav: (sp.gravity || 0) * 0.32,
              r: rad,
              col: sp.color || '#38bdf8',
              dmg: Math.max(1, Math.round(baseDmg)),
              boom: (sp.explosionRadius || 0) + (m.explosionRadiusAdd || 0),
              bounces: (sp.bounces || 0) + (m.bounceAdd || 0),
              life: Math.min(1.3, sp.lifetime || 0.95),
              trail: []
            });
          });
          if (this.projs.length > 36) this.projs.splice(0, this.projs.length - 36);
          this.dummyFlash = Math.max(0, this.dummyFlash - dt * 5);

          // Background + subtle range grid
          ctx.fillStyle = '#090617';
          ctx.fillRect(0, 0, cw, ch);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.08)';
          ctx.lineWidth = 1;
          for (let gx = 32; gx < cw; gx += 32) {
            ctx.beginPath();
            ctx.moveTo(gx, 0);
            ctx.lineTo(gx, ch);
            ctx.stroke();
          }

          // Middle stone cover block
          ctx.fillStyle = '#2d2246';
          ctx.fillRect(block.x, block.y, block.w, block.h);
          ctx.fillStyle = '#6d55a6';
          ctx.fillRect(block.x, block.y, block.w, 3);

          // Wizard Bat on left + hat + articulated wand
          const col = SLOT_COLORS[assignedSlot] || '#38bdf8';
          ctx.strokeStyle = col;
          ctx.lineWidth = 2.2;
          ctx.fillStyle = '#141028';
          ctx.beginPath();
          ctx.arc(batX, batY, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          // Wizard hat
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(batX - 8, batY - 7);
          ctx.lineTo(batX, batY - 20);
          ctx.lineTo(batX + 8, batY - 7);
          ctx.closePath();
          ctx.fill();
          // Wand
          ctx.strokeStyle = '#e2e8f0';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.moveTo(batX + Math.cos(this.aimAngle) * 7, batY + Math.sin(this.aimAngle) * 7);
          ctx.lineTo(muzX, muzY);
          ctx.stroke();

          // Bullseye target dummy on right
          ctx.fillStyle = this.dummyFlash > 0 ? '#fde047' : '#a855f7';
          ctx.beginPath();
          ctx.arc(dummyX, dummyY, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#1e1b4b';
          ctx.beginPath();
          ctx.arc(dummyX, dummyY, 9, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = this.dummyFlash > 0 ? '#ffffff' : '#fb7185';
          ctx.beginPath();
          ctx.arc(dummyX, dummyY, 4.5, 0, Math.PI * 2);
          ctx.fill();

          // Update & draw projectiles + trails
          for (let i = this.projs.length - 1; i >= 0; i--) {
            const p = this.projs[i];
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 5) p.trail.shift();
            p.vy += p.grav * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;

            // Floor/ceiling/block bounce
            if (p.y > ch - p.r) {
              if (p.bounces > 0) { p.y = ch - p.r; p.vy = -Math.abs(p.vy) * 0.78; p.bounces--; }
              else p.life = 0;
            }
            if (p.x + p.r > block.x && p.x - p.r < block.x + block.w && p.y + p.r > block.y) {
              if (p.bounces > 0) { p.vy = -Math.abs(p.vy) * 0.8; p.bounces--; }
              else p.life = 0;
            }

            const hitDummy = Math.hypot(p.x - dummyX, p.y - dummyY) < p.r + 13;
            if (hitDummy || p.life <= 0 || p.x > cw || p.x < 0 || p.y < 0) {
              if (hitDummy) {
                this.dummyFlash = 1;
                this.lastDmg = p.dmg;
              }
              if (p.boom > 0) {
                this.explosions.push({ x: p.x, y: p.y, r: Math.min(26, p.boom * 0.25), col: p.col, life: 0.22 });
              }
              this.projs.splice(i, 1);
              continue;
            }

            if (p.trail.length > 1) {
              ctx.strokeStyle = p.col + '66';
              ctx.lineWidth = Math.max(1.5, p.r * 0.9);
              ctx.beginPath();
              ctx.moveTo(p.trail[0].x, p.trail[0].y);
              for (let k = 1; k < p.trail.length; k++) ctx.lineTo(p.trail[k].x, p.trail[k].y);
              ctx.stroke();
            }
            ctx.fillStyle = p.col;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r * 0.45, 0, Math.PI * 2);
            ctx.fill();
          }

          // Explosions
          for (let i = this.explosions.length - 1; i >= 0; i--) {
            const ex = this.explosions[i];
            ex.life -= dt;
            if (ex.life <= 0) { this.explosions.splice(i, 1); continue; }
            const a = ex.life / 0.22;
            ctx.globalAlpha = a * 0.7;
            ctx.fillStyle = ex.col;
            ctx.beginPath();
            ctx.arc(ex.x, ex.y, ex.r * (1.3 - a * 0.5), 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = 1;
          }

          ctx.font = '800 9px system-ui, sans-serif';
          ctx.fillStyle = 'rgba(203, 213, 225, 0.75)';
          ctx.fillText('LIVE WAND TEST RANGE (tap to aim)', 8, 12);
          if (this.lastDmg > 0) {
            ctx.fillStyle = '#fde047';
            ctx.textAlign = 'right';
            ctx.fillText(`-${this.lastDmg} DMG`, cw - 8, 12);
            ctx.textAlign = 'left';
          }
        }
      };

      function liveRenderLoop(now) {
        try {
          const dt = Math.min(0.05, Math.max(0.001, (now - lastRenderAt) / 1000));
          lastRenderAt = now;
          if (liveViewEnabled && phoneRenderer && phoneWorld.arena) {
            // Smooth snapshot interpolation + short velocity extrapolation (eliminates Wi-Fi jitter!)
            if (hostState === 'PLAYING') {
              const age = Math.min(0.055, Math.max(0, (now - lastFrameReceivedAt) / 1000));
              const blend = Math.min(1, dt * 20);
              for (const pl of phoneWorld.players) {
                if (!pl.alive) continue;
                const localBoostX = (pl.id === assignedSlot && Math.abs(input.moveX) > 0.1) ? input.moveX * 240 * age * 0.45 : 0;
                const predX = (pl.tx !== undefined ? pl.tx : pl.x) + pl.vx * age * 0.55 + localBoostX;
                const predY = (pl.ty !== undefined ? pl.ty : pl.y) + pl.vy * age * 0.55;
                pl.x += (predX - pl.x) * blend;
                pl.y += (predY - pl.y) * blend;
              }
              for (const pr of phoneWorld.projectiles) {
                pr.x += pr.vx * dt * 0.65;
                pr.y += pr.vy * dt * 0.65;
              }
            }
            updatePhoneCamera(dt);
            const tRen0 = performance.now();
            phoneRenderer.render(phoneWorld);
            if (hostState === 'PLAYING') {
              drawPhoneAimPreview(phoneRenderer.ctx);
              drawRadarArrows(phoneRenderer.ctx);
            }
            perfRec.onRaf(performance.now() - tRen0);
          } else {
            perfRec.onRaf(0);
          }
          if (hostState === 'FORGE') {
            pfPreview.stepAndDraw(dt);
          }
        } catch (err) {
          if (window.WizBat && window.WizBat.crashLog) {
            window.WizBat.crashLog.record('phone.liveRenderLoop', err);
          }
        }
        requestAnimationFrame(liveRenderLoop);
      }

      function renderPhoneRoster(slots) {
        if (!Array.isArray(slots) || !els.lobbyRoster) return;
        const sig = JSON.stringify(slots);
        if (sig === lastRosterSig) return;
        lastRosterSig = sig;
        els.lobbyRoster.innerHTML = slots.map((s) => {
          const isPhone = s.mode && s.mode.startsWith('phone:');
          const modeTxt = isPhone ? '📱 YOU/PH' : s.mode === 'bot' ? '🤖 BOT' : s.mode === 'off' ? '➕ OFF' : '⌨ PC';
          const hatIcons = { pointy: '🧙', crown: '👑', witch: '🎩', horned: '😈', halo: '😇' };
          return `
            <div class="roster-card" style="border-color:${SLOT_COLORS[s.idx]}66">
              <strong style="color:${SLOT_COLORS[s.idx]}">P${s.idx + 1} ${hatIcons[s.hatStyle || 'pointy'] || '🧙'}</strong>
              <button class="roster-mini-btn" data-roster-slot="${s.idx}">${modeTxt}</button>
              <button class="roster-mini-btn" data-roster-build="${s.idx}" style="color:${s.buildColor};border-color:${s.buildColor}66">${s.buildIcon} ${s.buildTitle}${s.starterStats ? ' (' + s.starterStats + ')' : ''}</button>
              <button class="roster-mini-btn" data-roster-hat="${s.idx}" style="color:#fde68a">Hat: ${s.hatStyle || 'pointy'}</button>
              ${s.starterTrait ? `<span style="font-size:10px;color:#cbd5e1;font-weight:700">${escHtml(s.starterTrait)}</span>` : ''}
            </div>
          `;
        }).join('');
        els.lobbyRoster.querySelectorAll('[data-roster-slot]').forEach((b) => {
          b.addEventListener('click', () => sendCmd('cycle_slot', { slotIdx: parseInt(b.dataset.rosterSlot, 10) }));
        });
        els.lobbyRoster.querySelectorAll('[data-roster-build]').forEach((b) => {
          b.addEventListener('click', () => sendCmd('cycle_build', { slotIdx: parseInt(b.dataset.rosterBuild, 10) }));
        });
        els.lobbyRoster.querySelectorAll('[data-roster-hat]').forEach((b) => {
          b.addEventListener('click', () => sendCmd('cycle_hat', { slotIdx: parseInt(b.dataset.rosterHat, 10) }));
        });
      }

      function renderPhoneForgeOrVictory(msg) {
        const forgeData = msg.forgeBySlot && msg.forgeBySlot[assignedSlot];
        const previewCanvas = document.getElementById('pf-fire-preview');
        if (hostState === 'VICTORY' && msg.victory) {
          if (previewCanvas) previewCanvas.style.display = 'none';
          els.forgeInteractive.style.display = 'flex';
          els.forgeFallbackGrid.style.display = 'none';
          const vsig = JSON.stringify(msg.victory);
          if (vsig === lastVictorySig) return;
          lastVictorySig = vsig;
          els.forgeHint.textContent = msg.victory.winnerName;
          const awardsHtml = Array.isArray(msg.victory.awards) && msg.victory.awards.length
            ? `<div style="display:flex;flex-wrap:wrap;gap:5px;justify-content:center;margin:4px 0">` +
              msg.victory.awards.map((a) => `<span style="padding:3px 7px;border-radius:8px;border:1px solid ${a.color}88;background:rgba(15,23,42,0.9);font-size:10px;font-weight:800;color:#f8fafc">${a.icon} <span style="color:${a.color}">${escHtml(a.name)}</span>: ${a.title} (${a.stat})</span>`).join('') +
              `</div>`
            : '';
          els.forgeInteractive.innerHTML = `
            <div class="victory-standings-phone">
              ${(msg.victory.standings || []).map((r, i) => `
                <div class="v-row" style="border-left-color:${r.color}">
                  <span>#${i + 1} ${escHtml(r.name)}</span>
                  <span>${'👑'.repeat(r.roundWins) || '—'} • ${r.totalKills} Kills</span>
                </div>
              `).join('')}
            </div>
            ${awardsHtml}
            <div class="lobby-cta-row">
              <button id="pf-rematch" class="start-match-btn">🔄 REMATCH (NEW WANDS)</button>
              <button id="pf-tolobby" class="ready-btn">🏠 LOBBY</button>
            </div>
          `;
          document.getElementById('pf-rematch').addEventListener('click', () => sendCmd('rematch'));
          document.getElementById('pf-tolobby').addEventListener('click', () => sendCmd('to_lobby'));
          return;
        }
        lastVictorySig = '';

        if (!forgeData) {
          if (previewCanvas) previewCanvas.style.display = 'none';
          els.forgeInteractive.style.display = 'none';
          els.forgeFallbackGrid.style.display = 'flex';
          return;
        }
        if (previewCanvas) previewCanvas.style.display = 'block';
        els.forgeInteractive.style.display = 'flex';
        els.forgeFallbackGrid.style.display = 'none';
        pfPreview.sync(forgeData);

        // Update timer in place without rebuilding the Forge DOM every second!
        const timerEl = document.getElementById('pf-timer-txt');
        if (timerEl) timerEl.textContent = `⏱ ${forgeData.timer}s`;
        const fsig = JSON.stringify(Object.assign({}, forgeData, { timer: 0 }));
        if (fsig === lastForgeSig) return;
        lastForgeSig = fsig;

        const isVolley = forgeData.fireMode === 'volley';
        let bodyHtml = '';
        if (forgeData.phase === 'expand') {
          bodyHtml = `
            <div class="forge-cards-row two-col">
              <button class="pf-card" data-pf-expand="attack" style="border-top:3px solid #f472b6">
                <div class="pf-card-ico">⚔</div>
                <div class="pf-card-name">${forgeData.atkLen < 4 ? '+1 ATTACK SLOT' : 'UPGRADE ATTACK'} (${forgeData.atkLen}/4)</div>
                <div class="pf-card-desc">Add an Attack/Combo spell</div>
              </button>
              <button class="pf-card" data-pf-expand="mod" style="border-top:3px solid #38bdf8">
                <div class="pf-card-ico">✦</div>
                <div class="pf-card-name">${forgeData.modLen < 5 ? '+1 SHARED MOD' : 'UPGRADE MOD'} (${forgeData.modLen}/5)</div>
                <div class="pf-card-desc">Buffs EVERY Attack automatically</div>
              </button>
            </div>
          `;
        } else if (forgeData.phase === 'pick') {
          const sk = forgeData.skipBonus || { hpGain: 16, manaGain: 14, regenGain: 3 };
          const rrLeft = forgeData.rerollsLeft || 0;
          bodyHtml = `
            <div class="forge-cards-row">
              ${(forgeData.choices || []).map((c) => `
                <button class="pf-card rarity-${c.rarity}" data-pf-pick="${c.id}">
                  <div class="pf-card-ico" style="color:${c.color}">${c.icon}</div>
                  <div class="pf-card-name">${c.name}</div>
                  <div class="pf-card-meta">${c.rarity !== 'common' ? c.rarity.toUpperCase() + ' • ' : ''}${c.mana < 0 ? '+' + Math.abs(c.mana) : c.mana} MP</div>
                  <div class="pf-card-desc">${c.desc}</div>
                </button>
              `).join('')}
            </div>
            <div class="forge-cards-row" style="grid-template-columns:${rrLeft > 0 ? '1fr 1fr auto' : '1fr 1fr'};margin-top:4px">
              <button class="pf-card" data-pf-skip="hp" style="border-style:dashed;border-color:#4ade80;padding:5px 6px">
                <div class="pf-card-name" style="color:#86efac">⏭ SKIP → +${sk.hpGain} MAX HP</div>
              </button>
              <button class="pf-card" data-pf-skip="mana" style="border-style:dashed;border-color:#38bdf8;padding:5px 6px">
                <div class="pf-card-name" style="color:#7dd3fc">⏭ SKIP → +${sk.manaGain} MP (+${sk.regenGain}/s)</div>
              </button>
              ${rrLeft > 0 ? `<button id="pf-reroll-btn" class="pf-card" style="border-color:#c084fc;padding:5px 10px;background:rgba(88,28,135,0.45)"><div class="pf-card-name" style="color:#e9d5ff">🎲 REROLL (${rrLeft})</div></button>` : ''}
            </div>
          `;
        } else if (forgeData.phase === 'slot') {
          const isAtk = forgeData.expandChoice !== 'mod';
          const list = isAtk ? forgeData.attackSlots : forgeData.modSlots;
          bodyHtml = `
            <div style="font-size:12px;font-weight:800;text-align:center;color:#fde047">Bucket Full — Tap a ${isAtk ? '⚔ Attack' : '✦ Shared Mod'} slot below to replace:</div>
            <div class="pf-tray-strip" style="justify-content:center">
              ${list.map((s, idx) => `<button class="pf-slot-pill ${isAtk ? 'atk' : 'mod'}" data-pf-slot="${idx}">${isAtk ? 'A' : 'M'}${idx + 1}: ${s ? s.icon + ' ' + s.short : 'Empty'}</button>`).join('')}
            </div>
          `;
        } else if (forgeData.phase === 'trait') {
          bodyHtml = `
            <div class="forge-cards-row">
              ${(forgeData.traitChoices || []).map((tr) => `
                <button class="pf-card" data-pf-trait="${tr.id}" style="border-top:3px solid ${tr.color}">
                  <div class="pf-card-ico" style="color:${tr.color}">${tr.icon}</div>
                  <div class="pf-card-name">${tr.name}</div>
                  <div class="pf-card-meta" style="color:${tr.color}">${tr.tag}</div>
                  <div class="pf-card-desc">${tr.desc}</div>
                </button>
              `).join('')}
            </div>
          `;
        } else {
          const rv = forgeData.readyVotes || { ready: forgeData.phase === 'ready' ? 1 : 0, total: 1 };
          const isReady = forgeData.phase === 'ready';
          bodyHtml = `
            <div style="text-align:center;padding:6px;font-size:12.5px;font-weight:800;color:${isReady ? '#4ade80' : '#fde047'}">
              ${isReady
                ? `✓ VOTED READY (${rv.ready}/${rv.total}) — Waiting for all players...`
                : `BUILD READY — Vote Ready (${rv.ready}/${rv.total} Ready)`}
            </div>
            <div class="lobby-cta-row">
              <button id="pf-ready-btn" class="${isReady ? 'ready-btn' : 'start-match-btn'}">${isReady ? '✎ UN-READY / EDIT' : `✓ VOTE READY (${rv.ready}/${rv.total})`}</button>
            </div>
          `;
        }

        const atkHtml = (forgeData.attackSlots || []).map((s, i) => `<span class="pf-slot-pill atk">A${i + 1}: ${s ? s.icon + s.short : '+'}</span>`).join('');
        const modHtml = (forgeData.modSlots || []).map((s, i) => `<span class="pf-slot-pill mod">M${i + 1}: ${s ? s.icon + s.short : '+'}</span>`).join('');
        const synHtml = (forgeData.synergies || []).map((sy) => `<span class="pf-slot-pill" style="border-color:${sy.color};color:${sy.color}">${sy.label}</span>`).join('');

        els.forgeInteractive.innerHTML = `
          <div class="forge-top-strip">
            <span id="pf-timer-txt" style="font-size:12px;font-weight:900;color:#fde047">⏱ ${forgeData.timer}s${forgeData.isUnderdog ? ' • ★ UNDERDOG' : ''}</span>
            <button id="pf-mode-btn" class="bumper-btn bumper-mode ${isVolley ? 'mode-volley' : 'mode-single'}" style="flex:0 0 auto;padding:4px 10px">${isVolley ? '✦ VOLLEY' : '▶ SINGLE'}</button>
            <button id="pf-auto-btn" class="icon-btn" style="border-color:#f59e0b;color:#fde68a">⚡ AUTO BEST</button>
          </div>
          ${bodyHtml}
          <div class="pf-tray-strip">
            <strong style="color:#f9a8d4">⚔</strong> ${atkHtml}
            <strong style="color:#7dd3fc;margin-left:6px">✦</strong> ${modHtml}
            ${synHtml}
            <span style="color:#94a3b8;margin-left:auto">${forgeData.summary || ''}</span>
          </div>
        `;

        const rrBtn = document.getElementById('pf-reroll-btn');
        if (rrBtn) rrBtn.addEventListener('click', () => sendCmd('forge_reroll'));

        document.getElementById('pf-mode-btn').addEventListener('click', () => sendCmd('forge_toggle_mode'));
        document.getElementById('pf-auto-btn').addEventListener('click', () => sendCmd('forge_autobest'));
        els.forgeInteractive.querySelectorAll('[data-pf-expand]').forEach((b) =>
          b.addEventListener('click', () => sendCmd('forge_expand', { bucket: b.dataset.pfExpand }))
        );
        els.forgeInteractive.querySelectorAll('[data-pf-pick]').forEach((b) =>
          b.addEventListener('click', () => sendCmd('forge_pick', { spellId: b.dataset.pfPick }))
        );
        els.forgeInteractive.querySelectorAll('[data-pf-skip]').forEach((b) =>
          b.addEventListener('click', () => sendCmd('forge_skip', { stat: b.dataset.pfSkip }))
        );
        els.forgeInteractive.querySelectorAll('[data-pf-slot]').forEach((b) =>
          b.addEventListener('click', () => sendCmd('forge_slot', { idx: parseInt(b.dataset.pfSlot, 10) }))
        );
        els.forgeInteractive.querySelectorAll('[data-pf-trait]').forEach((b) =>
          b.addEventListener('click', () => sendCmd('forge_trait', { traitId: b.dataset.pfTrait }))
        );
        const rBtn = document.getElementById('pf-ready-btn');
        if (rBtn) rBtn.addEventListener('click', () => sendCmd('forge_ready'));
        const lBtn = document.getElementById('pf-launch-all');
        if (lBtn) lBtn.addEventListener('click', () => sendCmd('forge_launch_all'));
      }

      function applyRotationState() {
        els.app.classList.toggle('rotated', isRotated);
        if (els.phoneCanvas) els.phoneCanvas.classList.toggle('rotated', isRotated);
        els.btnRotate.textContent = isRotated ? '↺ TURN' : '↻ TURN';
        if (phoneRenderer) phoneRenderer.resize();
      }

      function updateRotation() {
        const portrait = window.innerHeight > window.innerWidth * 1.05;
        const touchDevice = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || (navigator.maxTouchPoints > 0);
        if (!portrait) {
          isRotated = false;
        } else if (manualRotateOverride !== null) {
          isRotated = manualRotateOverride;
        } else {
          isRotated = touchDevice;
        }
        applyRotationState();
      }

      window.addEventListener('resize', () => {
        updateRotation();
      });
      document.addEventListener('fullscreenchange', () => {
        updateRotation();
        if (els.btnFs) els.btnFs.textContent = document.fullscreenElement ? 'EXIT' : 'FULL';
      });
      updateRotation();
      applyPadStyle();
      applyLiveView();
      requestAnimationFrame(liveRenderLoop);

      function setView(viewName) {
        els.viewLobby.classList.toggle('active', viewName === 'lobby');
        els.viewCombat.classList.toggle('active', viewName === 'combat');
        els.viewForge.classList.toggle('active', viewName === 'forge');
      }

      function updateViewFromGameState() {
        if (forceSetupView || assignedSlot < 0) {
          setView('lobby');
          return;
        }
        if (hostState === 'PLAYING') {
          setView('combat');
        } else if (hostState === 'FORGE' || hostState === 'VICTORY') {
          els.forgeTitle.textContent = hostState === 'VICTORY' ? 'MATCH COMPLETE' : 'WAND FORGE REMOTE';
          setView('forge');
        } else {
          setView('lobby');
        }
      }

      function updateSlotUI() {
        els.slotBtns.forEach((b) => {
          const idx = parseInt(b.dataset.slot, 10);
          b.classList.toggle('selected', idx === assignedSlot);
        });
        if (assignedSlot >= 0 && assignedSlot <= 3) {
          const col = SLOT_COLORS[assignedSlot];
          els.slotPill.textContent = 'P' + (assignedSlot + 1);
          els.slotPill.style.borderColor = col;
          els.slotPill.style.background = col + '33';
        } else {
          els.slotPill.textContent = 'P?';
          els.slotPill.style.borderColor = '#a855f7';
          els.slotPill.style.background = 'rgba(168, 85, 247, 0.25)';
        }
      }

      function sendJSON(obj) {
        if (ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify(obj));
        }
      }

      let lastSentAnalogSig = '';
      let pingInterval = null;
      let lastPingMs = null;

      function flushInput(force) {
        const now = performance.now();
        const hasEdges = Object.keys(pendingEdges).length > 0;
        if (!force && !hasEdges && now - lastAnalogSend < 32) return;
        // Never let queued analog spam block critical button edges on congested Wi-Fi
        if (!hasEdges && !force && ws && ws.bufferedAmount > 4096) return;
        const mx = +input.moveX.toFixed(2);
        const my = +input.moveY.toFixed(2);
        const ang = +input.aimAngle.toFixed(3);
        const sig = `${mx}|${my}|${ang}|${input.autoAim ? 1 : 0}|${input.aimAssist ? 1 : 0}|${input.jumpHeld ? 1 : 0}|${input.shootHeld ? 1 : 0}`;
        if (!force && !hasEdges && sig === lastSentAnalogSig) return;
        lastSentAnalogSig = sig;
        lastAnalogSend = now;
        const payload = {
          moveX: mx,
          moveY: my,
          aimAngle: ang,
          autoAim: !!input.autoAim,
          aimAssist: !!input.aimAssist,
          jumpHeld: input.jumpHeld,
          shootHeld: input.shootHeld,
        };
        for (const k of Object.keys(pendingEdges)) {
          if (pendingEdges[k]) payload[k] = true;
          delete pendingEdges[k];
        }
        sendJSON({ type: 'input', state: payload });
      }

      function triggerEdge(edgeName) {
        pendingEdges[edgeName] = true;
        flushInput(true);
        if (navigator.vibrate) {
          try { navigator.vibrate(12); } catch (_) {}
        }
      }

      const urlParams = new URLSearchParams(location.search || '');
      let p2pRoomCode = (urlParams.get('room') || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
      const isStaticHost = !!(p2pRoomCode || location.hostname.endsWith('.github.io'));

      const roomCodeRow = document.getElementById('room-code-row');
      const inputRoomCode = document.getElementById('input-room-code');
      const btnJoinRoom = document.getElementById('btn-join-room');
      if (roomCodeRow && (isStaticHost || !p2pRoomCode)) {
        roomCodeRow.style.display = 'flex';
        if (inputRoomCode && p2pRoomCode) inputRoomCode.value = p2pRoomCode;
      }
      const applyRoomCode = () => {
        if (!inputRoomCode) return;
        const code = inputRoomCode.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        if (!code) return;
        p2pRoomCode = code;
        inputRoomCode.value = code;
        try {
          const u = new URL(location.href);
          u.searchParams.set('room', code);
          history.replaceState(null, '', u.toString());
        } catch (_) {}
        if (ws) {
          try { ws.onclose = null; ws.close(); } catch (_) {}
          ws = null;
        }
        connectWS();
      };
      if (btnJoinRoom) btnJoinRoom.addEventListener('click', applyRoomCode);
      if (inputRoomCode) {
        inputRoomCode.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); applyRoomCode(); }
        });
      }

      const phoneDlBtn = document.getElementById('btn-phone-download');
      if (phoneDlBtn) {
        phoneDlBtn.addEventListener('click', (e) => {
          if (isStaticHost && window.WizBat.downloadPortableFromStatic) {
            e.preventDefault();
            window.WizBat.downloadPortableFromStatic();
          }
        });
      }

      function connectWS() {
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        els.connDot.className = 'dot wait';
        if (isStaticHost && !p2pRoomCode) {
          els.connText.textContent = 'Enter Room Code';
          if (els.playerName) els.playerName.textContent = 'Enter Host Room Code';
          return;
        }
        els.connText.textContent = p2pRoomCode ? `Room ${p2pRoomCode}...` : 'Connecting';

        if (p2pRoomCode && window.WizBat.PeerPhoneSocket) {
          ws = new window.WizBat.PeerPhoneSocket(p2pRoomCode, (st) => {
            if (els.connText) els.connText.textContent = st;
          });
        } else {
          const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
          const url = proto + '//' + location.host + '/ws';
          ws = new WebSocket(url);
        }

        ws.onopen = () => {
          els.connDot.className = 'dot ok';
          els.connText.textContent = 'Connected';
          const reg = { type: 'register_phone', name: phoneName };
          if (assignedSlot >= 0 && assignedSlot <= 3) reg.slotIdx = assignedSlot;
          sendJSON(reg);
          if (pingInterval) clearInterval(pingInterval);
          pingInterval = setInterval(() => {
            if (ws && ws.readyState === WebSocket.OPEN) {
              sendJSON({ type: 'ping_req', t: Date.now() });
            }
          }, 2000);
        };

        ws.onmessage = (ev) => {
          let msg = null;
          try { msg = JSON.parse(ev.data); } catch (_) { return; }
          if (!msg || !msg.type) return;

          if (msg.type === 'ping_res' && typeof msg.t === 'number') {
            lastPingMs = Math.max(1, Math.min(999, Date.now() - msg.t));
            els.connText.textContent = `${lastPingMs}ms`;
            els.connDot.className = lastPingMs > 120 ? 'dot wait' : 'dot ok';
            return;
          }
          if (msg.type === 'welcome_phone') {
            phoneId = msg.phoneId;
            els.playerName.textContent = msg.name || phoneName;
          } else if (msg.type === 'slot_assigned') {
            if (typeof msg.slotIdx === 'number') {
              assignedSlot = msg.slotIdx;
              localStorage.setItem(STORAGE_SLOT, String(assignedSlot));
              updateSlotUI();
              updateViewFromGameState();
            }
          } else if (msg.type === 'frame_sync') {
            if (liveViewEnabled) {
              const tApp0 = performance.now();
              applyFrameSync(msg);
              perfRec.onFrameRx(msg, ev.data ? ev.data.length : 0, performance.now() - tApp0);
            }
          } else if (msg.type === 'hud_sync') {
            hostState = msg.gameState || 'LOBBY';
            if (msg.lobbySlots) renderPhoneRoster(msg.lobbySlots);
            if (els.liveRoundTxt) {
              const roundTxt = (hostState === 'PLAYING' && phoneWorld.roundStartCountdown > 0)
                ? `R${msg.round || 1} • READY ${Math.ceil(phoneWorld.roundStartCountdown)}`
                : (hostState === 'PLAYING' ? `R${msg.round || 1} • ${phoneWorld.roundTimer || 0}s` : hostState);
              if (els.liveRoundTxt._last !== roundTxt) {
                els.liveRoundTxt._last = roundTxt;
                els.liveRoundTxt.textContent = roundTxt;
              }
            }
            if (els.liveOppPips && Array.isArray(msg.players)) {
              const pipsHtml = msg.players
                .filter((p) => p.slotIdx !== assignedSlot)
                .map((p) => `<span class="opp-pip" style="background:${p.alive === false ? '#475569' : (p.color || '#f43f5e')}"></span>`)
                .join('');
              if (els.liveOppPips._last !== pipsHtml) {
                els.liveOppPips._last = pipsHtml;
                els.liveOppPips.innerHTML = pipsHtml;
              }
            }
            const me = Array.isArray(msg.players)
              ? msg.players.find((p) => p.slotIdx === assignedSlot)
              : null;
            if (me) {
              const pName = me.name || phoneName;
              if (els.playerName._last !== pName) {
                els.playerName._last = pName;
                els.playerName.textContent = pName;
              }
              const hpPct = (me.maxHp > 0 ? Math.max(0, Math.min(100, (me.hp / me.maxHp) * 100)) : 0).toFixed(0) + '%';
              const manaPct = (me.maxMana > 0 ? Math.max(0, Math.min(100, (me.mana / me.maxMana) * 100)) : 0).toFixed(0) + '%';
              if (els.hpBar._last !== hpPct) { els.hpBar._last = hpPct; els.hpBar.style.width = hpPct; }
              if (els.manaBar._last !== manaPct) { els.manaBar._last = manaPct; els.manaBar.style.width = manaPct; }
              const hpTxt = Math.ceil(me.hp) + '/' + Math.ceil(me.maxHp);
              const manaTxt = Math.floor(me.mana) + '/' + Math.floor(me.maxMana);
              if (els.hpVal._last !== hpTxt) { els.hpVal._last = hpTxt; els.hpVal.textContent = hpTxt; }
              if (els.manaVal._last !== manaTxt) { els.manaVal._last = manaTxt; els.manaVal.textContent = manaTxt; }
              const shTxt = me.shieldCd > 0 ? me.shieldCd.toFixed(1) + 's' : 'Ready';
              const wdTxt = me.activeWandName || 'Main';
              if (els.shieldLabels._last !== shTxt) {
                els.shieldLabels._last = shTxt;
                els.shieldLabels.forEach((el) => { el.textContent = shTxt; });
              }
              if (els.wandLabels._last !== wdTxt) {
                els.wandLabels._last = wdTxt;
                els.wandLabels.forEach((el) => { el.textContent = wdTxt; });
              }
              nextIsChargeSpell = !!me.chargeSpell;
              currentFireMode = me.fireMode === 'volley' ? 'volley' : 'single';
              currentAttackCount = typeof me.attackCount === 'number' ? me.attackCount : 1;
              syncFireModeButtons();
              if (!input.shootHeld) {
                els.floatAimTitle.textContent = nextIsChargeSpell ? 'HOLD = CHARGE SHOT' : 'TAP / HOLD = FIRE';
                els.floatAimSub.textContent = nextIsChargeSpell
                  ? 'Release or hold 1.1s • Drag = Aim'
                  : 'Auto-Aim on Tap • Drag = Manual Aim';
                els.arcCastSub.textContent = nextIsChargeSpell ? 'Hold = Charge' : '8-Way Auto-Aim';
              }
              if (me.evt && navigator.vibrate) {
                try {
                  if (me.evt === 'kill') navigator.vibrate([20, 30, 48]);
                  else if (me.evt === 'crit') navigator.vibrate([16, 20, 34]);
                  else if (me.evt === 'parry') navigator.vibrate([12, 18, 12]);
                  else if (me.evt === 'hit') navigator.vibrate(24);
                } catch (_) {}
              }
              if (me.forgeHint) els.forgeHint.textContent = me.forgeHint;
              else if (hostState === 'VICTORY') els.forgeHint.textContent = 'Select Rematch or Lobby';
            }
            if (hostState === 'FORGE' || hostState === 'VICTORY') {
              renderPhoneForgeOrVictory(msg);
              if (Array.isArray(msg.forgeChat)) renderPhoneForgeChat(msg.forgeChat);
            } else {
              lastForgeSig = '';
            }
            updateViewFromGameState();
          }
        };

        ws.onclose = () => {
          els.connDot.className = 'dot';
          els.connText.textContent = 'Reconnecting';
          reconnectTimer = setTimeout(connectWS, 1400);
        };

        ws.onerror = () => {
          try { ws.close(); } catch (_) {}
        };
      }

      // Lobby & top bar controls
      els.slotBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.dataset.slot, 10);
          assignedSlot = idx;
          localStorage.setItem(STORAGE_SLOT, String(idx));
          updateSlotUI();
          sendJSON({ type: 'select_slot', slotIdx: idx, name: phoneName });
        });
      });

      els.btnSaveName.addEventListener('click', () => {
        const val = sanitizeLocalName(els.inputName.value || '', 'Phone');
        els.inputName.value = val;
        phoneName = val;
        localStorage.setItem(STORAGE_NAME, phoneName);
        els.playerName.textContent = phoneName;
        sendJSON({ type: 'register_phone', name: phoneName, slotIdx: assignedSlot >= 0 ? assignedSlot : undefined });
      });

      els.btnToPad.addEventListener('click', () => {
        forceSetupView = false;
        if (assignedSlot < 0) {
          assignedSlot = 0;
          updateSlotUI();
          sendJSON({ type: 'select_slot', slotIdx: 0, name: phoneName });
        }
        updateViewFromGameState();
      });

      els.btnStartMatch.addEventListener('click', () => {
        forceSetupView = false;
        if (assignedSlot < 0) {
          assignedSlot = 0;
          localStorage.setItem(STORAGE_SLOT, '0');
          updateSlotUI();
          sendJSON({ type: 'select_slot', slotIdx: 0, name: phoneName });
        }
        sendCmd('start_match');
      });

      const pfChatInput = document.getElementById('pf-chat-input');
      const pfChatSend = document.getElementById('pf-chat-send');
      const pfChatLog = document.getElementById('pf-chat-log');
      let lastChatSig = '';
      function sendPhoneForgeChat() {
        if (!pfChatInput) return;
        const txt = (pfChatInput.value || '').trim().slice(0, 80);
        if (!txt) return;
        sendCmd('forge_chat', { text: txt });
        pfChatInput.value = '';
      }
      if (pfChatSend) pfChatSend.addEventListener('click', sendPhoneForgeChat);
      if (pfChatInput) {
        pfChatInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') { e.preventDefault(); sendPhoneForgeChat(); }
        });
      }
      function renderPhoneForgeChat(list) {
        if (!pfChatLog || !Array.isArray(list)) return;
        const sig = JSON.stringify(list);
        if (sig === lastChatSig) return;
        lastChatSig = sig;
        if (list.length === 0) {
          pfChatLog.innerHTML = '<span style="color:#64748b">💬 Forge Chat...</span>';
          return;
        }
        pfChatLog.innerHTML = list
          .slice(-6)
          .map((m) => `<div><strong style="color:${m.color || '#38bdf8'}">${escHtml(m.name)}:</strong> ${escHtml(m.text)}</div>`)
          .join('');
        pfChatLog.scrollTop = pfChatLog.scrollHeight;
      }

      const emotePhoneBtn = document.getElementById('btn-emote-phone');
      if (emotePhoneBtn) emotePhoneBtn.addEventListener('click', () => sendCmd('emote'));
      els.btnLiveView.addEventListener('click', () => {
        liveViewEnabled = !liveViewEnabled;
        localStorage.setItem(STORAGE_LIVE_VIEW, liveViewEnabled ? '1' : '0');
        applyLiveView();
      });

      const netRecBtn = document.getElementById('btn-net-rec');
      if (netRecBtn) netRecBtn.addEventListener('click', () => perfRec.open());

      els.btnMode.addEventListener('click', () => {
        forceSetupView = !forceSetupView;
        updateViewFromGameState();
      });

      els.btnRotate.addEventListener('click', () => {
        if (!document.fullscreenElement) {
          enterFullscreenLandscape();
        }
        const portrait = window.innerHeight > window.innerWidth * 1.05;
        if (!portrait && screen.orientation && screen.orientation.lock) {
          const next = (screen.orientation.type || '').includes('secondary') ? 'landscape-primary' : 'landscape-secondary';
          screen.orientation.lock(next).catch(() => {});
          return;
        }
        manualRotateOverride = !isRotated;
        isRotated = manualRotateOverride;
        applyRotationState();
      });

      async function enterFullscreenLandscape() {
        try {
          if (!document.fullscreenElement) {
            const el = document.documentElement;
            const req = el.requestFullscreen || el.webkitRequestFullscreen;
            if (req) await req.call(el);
          }
          if (screen.orientation && screen.orientation.lock) {
            await screen.orientation.lock('landscape').catch(() => {});
          }
        } catch (_) {}
        updateRotation();
      }

      // Default to Fullscreen automatically on first touch/tap!
      let autoFsDone = false;
      const tryAutoFs = () => {
        if (autoFsDone) return;
        autoFsDone = true;
        enterFullscreenLandscape();
      };
      window.addEventListener('pointerdown', tryAutoFs, { once: true, passive: true });

      els.btnFs.addEventListener('click', async () => {
        try {
          if (!document.fullscreenElement) {
            await enterFullscreenLandscape();
          } else {
            await document.exitFullscreen();
          }
        } catch (_) {}
      });

      // Helper: convert client screen coordinates into controller-local offset
      function toLocalPos(container, e) {
        const rect = container.getBoundingClientRect();
        const sx = e.clientX - rect.left;
        const sy = e.clientY - rect.top;
        if (!isRotated) {
          return { x: sx, y: sy, w: rect.width, h: rect.height };
        }
        // When container is rotated +90deg clockwise, top->right, right->bottom
        return { x: sy, y: rect.width - sx, w: rect.height, h: rect.width };
      }

      // Shared Charge + Auto-Fire State
      let floatAimActive = false;
      let arcFireActive = false;
      let chargeStartedAt = 0;
      let rearmTimer = null;
      let jumpBtnHeld = false;
      let floatJumpHeld = false;

      function syncJumpHeld() {
        input.jumpHeld = jumpBtnHeld || floatJumpHeld;
      }

      function beginChargeHold(isAutoMode) {
        if (rearmTimer) {
          clearTimeout(rearmTimer);
          rearmTimer = null;
        }
        input.autoAim = isAutoMode;
        if (!input.shootHeld) {
          input.shootHeld = true;
          chargeStartedAt = nextIsChargeSpell ? performance.now() : 0;
          pendingEdges.shootPressed = true;
          els.floatAimPad.classList.add('charging');
          els.floatAimPad.classList.remove('charge-max');
          els.arcFire.classList.add('charging');
          els.arcFire.classList.remove('charge-max');
          if (nextIsChargeSpell) {
            els.floatAimTitle.textContent = isAutoMode ? 'CHARGING (AUTO)' : 'CHARGING AIM';
            els.arcCastLabel.textContent = 'CHARGING';
          } else {
            els.floatAimTitle.textContent = isAutoMode ? 'AUTO-FIRING' : 'AIMING & FIRING';
            els.arcCastLabel.textContent = 'FIRING';
          }
          flushInput(true);
        }
      }

      function releaseChargeHold(isAutoRelease) {
        els.floatAimPad.classList.remove('charging', 'charge-max');
        els.floatAimRing.classList.remove('max');
        els.arcFire.classList.remove('charging', 'charge-max');
        if (input.shootHeld) {
          const wasCharge = nextIsChargeSpell && chargeStartedAt > 0;
          input.shootHeld = false;
          chargeStartedAt = 0;
          pendingEdges.shootReleased = true;
          flushInput(true);
          if (wasCharge) {
            if (navigator.vibrate) { try { navigator.vibrate(isAutoRelease ? 18 : 10); } catch (_) {} }
            els.floatAimTitle.textContent = isAutoRelease ? 'AUTO-FIRED!' : 'FIRED!';
            els.arcCastLabel.textContent = isAutoRelease ? 'AUTO!' : 'FIRED!';
            setTimeout(() => {
              if (!input.shootHeld) {
                els.floatAimTitle.textContent = nextIsChargeSpell ? 'HOLD = CHARGE SHOT' : 'TAP / HOLD = FIRE';
                els.arcCastLabel.textContent = 'CAST';
              }
            }, 240);
          } else {
            els.floatAimTitle.textContent = nextIsChargeSpell ? 'HOLD = CHARGE SHOT' : 'TAP / HOLD = FIRE';
            els.arcCastLabel.textContent = 'CAST';
          }
        } else {
          els.floatAimTitle.textContent = nextIsChargeSpell ? 'HOLD = CHARGE SHOT' : 'TAP / HOLD = FIRE';
          els.arcCastLabel.textContent = 'CAST';
        }
      }

      setInterval(() => {
        if (!input.shootHeld || !nextIsChargeSpell || !chargeStartedAt) return;
        const heldMs = performance.now() - chargeStartedAt;
        if (heldMs >= AUTO_CHARGE_FIRE_MS) {
          releaseChargeHold(true);
          if (floatAimActive || arcFireActive) {
            rearmTimer = setTimeout(() => {
              rearmTimer = null;
              if (floatAimActive || arcFireActive) {
                beginChargeHold(arcFireActive || !els.floatAimRing.classList.contains('manual'));
              }
            }, REARM_DELAY_MS);
          }
        } else if (heldMs >= FULL_CHARGE_MS) {
          els.floatAimPad.classList.add('charge-max');
          els.floatAimRing.classList.add('max');
          els.arcFire.classList.add('charge-max');
          els.floatAimTitle.textContent = 'MAX CHARGE!';
          els.arcCastLabel.textContent = 'MAX!';
        }
      }, 45);

      // ========== MODE 1: FULL-HALF FLOATING MOVE PAD (DYNAMIC FOLLOW ORIGIN) ==========
      (() => {
        let activeId = null;
        let ox = 0;
        let oy = 0;

        els.floatMovePad.addEventListener('pointerdown', (e) => {
          if (e.target === els.btnFloatJump || els.btnFloatJump.contains(e.target)) return;
          e.preventDefault();
          activeId = e.pointerId;
          els.floatMovePad.setPointerCapture(e.pointerId);
          const pos = toLocalPos(els.floatMovePad, e);
          ox = pos.x;
          oy = pos.y;
          els.floatMoveRing.style.left = ox + 'px';
          els.floatMoveRing.style.top = oy + 'px';
          els.floatMoveDot.style.transform = 'translate(0px, 0px)';
          els.floatMoveRing.classList.add('visible');
        });

        els.floatMovePad.addEventListener('pointermove', (e) => {
          if (e.pointerId !== activeId) return;
          e.preventDefault();
          const pos = toLocalPos(els.floatMovePad, e);
          // Dynamic origin follow: keep anchor within 32px so reversing Left<->Right is instant!
          const followX = 32;
          const followY = 36;
          if (pos.x - ox > followX) ox = pos.x - followX;
          else if (ox - pos.x > followX) ox = pos.x + followX;
          if (pos.y - oy > followY) oy = pos.y - followY;
          else if (oy - pos.y > followY) oy = pos.y + followY;
          els.floatMoveRing.style.left = ox + 'px';
          els.floatMoveRing.style.top = oy + 'px';

          const dx = pos.x - ox;
          const dy = pos.y - oy;
          const maxVisual = 42;
          const dist = Math.hypot(dx, dy);
          const vx = dist > maxVisual ? (dx / dist) * maxVisual : dx;
          const vy = dist > maxVisual ? (dy / dist) * maxVisual : dy;
          els.floatMoveDot.style.transform = `translate(${vx}px, ${vy}px)`;

          // Snappy 6px deadzone -> crisp full speed by 18px!
          input.moveX = Math.abs(dx) < 6 ? 0 : Math.sign(dx) * Math.min(1, (Math.abs(dx) - 4) / 14);
          input.moveY = dy > 22 ? 1 : dy < -20 ? -1 : 0;

          let jumpedNow = false;
          if (!floatJumpHeld && dy < -24) {
            floatJumpHeld = true;
            els.floatMovePad.classList.add('jump-active');
            pendingEdges.jumpPressed = true;
            jumpedNow = true;
            if (navigator.vibrate) { try { navigator.vibrate(10); } catch (_) {} }
          } else if (floatJumpHeld && dy > -12) {
            floatJumpHeld = false;
            els.floatMovePad.classList.remove('jump-active');
          }
          syncJumpHeld();
          flushInput(jumpedNow);
        });

        function endMove(e) {
          if (e.pointerId !== activeId) return;
          activeId = null;
          els.floatMoveRing.classList.remove('visible');
          els.floatMovePad.classList.remove('jump-active');
          input.moveX = 0;
          input.moveY = 0;
          floatJumpHeld = false;
          syncJumpHeld();
          flushInput(true);
        }
        els.floatMovePad.addEventListener('pointerup', endMove);
        els.floatMovePad.addEventListener('pointercancel', endMove);
      })();

      // ========== MODE 1: FULL-HALF FLOATING AIM / AUTO-AIM PAD ==========
      (() => {
        let activeId = null;
        let ox = 0;
        let oy = 0;

        els.floatAimPad.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          activeId = e.pointerId;
          els.floatAimPad.setPointerCapture(e.pointerId);
          const pos = toLocalPos(els.floatAimPad, e);
          ox = pos.x;
          oy = pos.y;
          els.floatAimRing.style.left = ox + 'px';
          els.floatAimRing.style.top = oy + 'px';
          els.floatAimDot.style.transform = 'translate(0px, 0px)';
          els.floatAimRing.classList.add('visible');
          els.floatAimRing.classList.remove('manual');
          floatAimActive = true;
          beginChargeHold(true); // Start in Auto-Aim until dragged past threshold!
        });

        els.floatAimPad.addEventListener('pointermove', (e) => {
          if (e.pointerId !== activeId) return;
          e.preventDefault();
          const pos = toLocalPos(els.floatAimPad, e);
          const dx = pos.x - ox;
          const dy = pos.y - oy;
          const dist = Math.hypot(dx, dy);
          const maxVisual = 46;
          const vx = dist > maxVisual ? (dx / dist) * maxVisual : dx;
          const vy = dist > maxVisual ? (dy / dist) * maxVisual : dy;
          els.floatAimDot.style.transform = `translate(${vx}px, ${vy}px)`;

          if (dist >= 18) {
            input.autoAim = false;
            input.aimAssist = true;
            input.aimAngle = Math.atan2(dy, dx);
            els.floatAimRing.classList.add('manual');
            els.floatAimGuide.style.transform = `rotate(${input.aimAngle}rad)`;
            if (!els.floatAimPad.classList.contains('charge-max')) {
              els.floatAimTitle.textContent = 'ASSISTED AIM';
            }
          } else {
            input.autoAim = true;
            input.aimAssist = true;
            els.floatAimRing.classList.remove('manual');
          }
          flushInput(false);
        });

        function endAim(e) {
          if (e.pointerId !== activeId) return;
          activeId = null;
          floatAimActive = false;
          els.floatAimRing.classList.remove('visible', 'manual');
          if (rearmTimer) {
            clearTimeout(rearmTimer);
            rearmTimer = null;
          }
          releaseChargeHold(false);
        }
        els.floatAimPad.addEventListener('pointerup', endAim);
        els.floatAimPad.addEventListener('pointercancel', endAim);
      })();

      // ========== MODE 2: 8-WAY ARCADE SLIDING ROCKER & BUTTONS ==========
      (() => {
        let activeId = null;
        let rockerDir = 0;

        function updateRocker(e) {
          const pos = toLocalPos(els.arcRocker, e);
          const nextDir = pos.x < pos.w * 0.5 ? -1 : 1;
          rockerDir = nextDir;
          els.arcLeftCell.classList.toggle('active', nextDir === -1);
          els.arcRightCell.classList.toggle('active', nextDir === 1);
          input.moveX = nextDir;
          if (!floatAimActive) input.autoAim = true;
          flushInput(true);
        }

        els.arcRocker.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          activeId = e.pointerId;
          els.arcRocker.setPointerCapture(e.pointerId);
          updateRocker(e);
        });
        els.arcRocker.addEventListener('pointermove', (e) => {
          if (e.pointerId !== activeId) return;
          e.preventDefault();
          updateRocker(e);
        });
        function endRocker(e) {
          if (e.pointerId !== activeId) return;
          activeId = null;
          rockerDir = 0;
          els.arcLeftCell.classList.remove('active');
          els.arcRightCell.classList.remove('active');
          input.moveX = 0;
          flushInput(true);
        }
        els.arcRocker.addEventListener('pointerup', endRocker);
        els.arcRocker.addEventListener('pointercancel', endRocker);
      })();

      // Shared button binder
      function bindHoldButton(btn, onDown, onUp) {
        let activeId = null;
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();
          activeId = e.pointerId;
          btn.setPointerCapture(e.pointerId);
          btn.classList.add('active');
          onDown();
        });
        const release = (e) => {
          if (e.pointerId !== activeId) return;
          activeId = null;
          btn.classList.remove('active');
          if (onUp) onUp();
        };
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointercancel', release);
      }

      // Jump buttons (both modes)
      [els.btnFloatJump, els.arcJump].forEach((btn) => {
        bindHoldButton(
          btn,
          () => {
            jumpBtnHeld = true;
            syncJumpHeld();
            triggerEdge('jumpPressed');
          },
          () => {
            jumpBtnHeld = false;
            syncJumpHeld();
            flushInput(true);
          }
        );
      });

      // Up / Drop aim buttons (Arcade 8-way)
      bindHoldButton(
        els.arcUp,
        () => {
          input.moveY = -1;
          if (!floatAimActive) input.autoAim = true;
          flushInput(true);
        },
        () => {
          if (input.moveY < 0) input.moveY = 0;
          flushInput(true);
        }
      );

      bindHoldButton(
        els.arcDrop,
        () => {
          input.moveY = 1;
          if (!floatAimActive) input.autoAim = true;
          flushInput(true);
        },
        () => {
          if (input.moveY > 0) input.moveY = 0;
          flushInput(true);
        }
      );

      // Arcade Cast button (8-way Auto-Aim + Auto-Charge)
      bindHoldButton(
        els.arcFire,
        () => {
          arcFireActive = true;
          beginChargeHold(true);
        },
        () => {
          arcFireActive = false;
          if (rearmTimer) {
            clearTimeout(rearmTimer);
            rearmTimer = null;
          }
          if (!floatAimActive) releaseChargeHold(false);
        }
      );

      // Dash, Shield/Parry, Swap & Single-Press Single/Volley Toggle
      function syncFireModeButtons() {
        const isVolley = currentFireMode === 'volley';
        const combatLbl = isVolley ? '✦ VOLLEY' : '▶ SINGLE';
        const forgeLbl = `MODE: ${combatLbl}${currentAttackCount < 2 ? ' (1 Atk)' : ''}`;
        [els.floatFireMode, els.arcFireMode, els.forgeFireMode].forEach((btn) => {
          if (!btn) return;
          btn.classList.toggle('mode-volley', isVolley);
          btn.classList.toggle('mode-single', !isVolley);
          btn.textContent = btn === els.forgeFireMode ? forgeLbl : combatLbl;
        });
      }

      [els.floatFireMode, els.arcFireMode, els.forgeFireMode].forEach((btn) => {
        if (!btn) return;
        bindHoldButton(btn, () => {
          currentFireMode = currentFireMode === 'volley' ? 'single' : 'volley';
          syncFireModeButtons();
          triggerEdge('toggleVolleyPressed');
        });
      });
      syncFireModeButtons();

      [els.floatDash, els.arcDash].forEach((b) => bindHoldButton(b, () => triggerEdge('dashPressed')));
      [els.floatShield, els.arcShield, els.arcParry].forEach((b) => bindHoldButton(b, () => triggerEdge('parryPressed')));
      [els.floatSwap, els.arcSwap].forEach((b) => bindHoldButton(b, () => triggerEdge('swapPressed')));

      // Forge / Menu remote buttons
      document.querySelectorAll('[data-menu]').forEach((btn) => {
        btn.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          triggerEdge(btn.dataset.menu);
        });
      });

      // Keep analog heartbeat alive while held
      setInterval(() => {
        if (input.moveX !== 0 || input.moveY !== 0 || input.jumpHeld || input.shootHeld) {
          flushInput(true);
        }
      }, 65);

      updateSlotUI();
      connectWS();
    })();
};
