// Main Game Loop, Physics, Skill Combat, Shot-Clashing & Rounds Mode for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  const WORLD_W = window.WizBat.WORLD_W;
  const WORLD_H = window.WizBat.WORLD_H;

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeName(raw, fallback = 'Wizard') {
    if (typeof raw !== 'string') return fallback;
    let clean = raw
      .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\ufeff]/g, '')
      .trim();
    const bad = /(<[^>]*>|javascript:|on\w+\s*=|--|\/\*|\*\/|\$\{|;\s*(?:drop|delete|insert|update|select|union|alter|exec|shutdown)\b|\b(?:union\s+select|or\s+['"]?\d+['"]?\s*=\s*['"]?\d+|drop\s+table)\b)/i;
    if (bad.test(clean)) return fallback;
    clean = clean.replace(/[^a-zA-Z0-9 _.\-!]/g, '').replace(/\s+/g, ' ').trim();
    return clean ? clean.slice(0, 12) : fallback;
  }

  window.WizBat.escapeHtml = escapeHtml;
  window.WizBat.sanitizeName = sanitizeName;

  class Game {
    constructor() {
      this.canvas = document.getElementById('game-canvas');
      window.WizBat.input.bindCanvas(this.canvas);
      this.renderer = new window.WizBat.Renderer(this.canvas);
      this.isMobile = !!(this.renderer && this.renderer.isMobile);
      this._lastHudAt = 0;
      this._lastSbMetricsAt = 0;
      this._sbWandSig = '';
      this._sbWandSim = null;

      // Game State: 'LOBBY' | 'FORGE' | 'PLAYING' | 'ROUND_END' | 'MATCH_END'
      this.state = 'LOBBY';
      this.elapsed = 0;
      this.shake = 0;
      this.hitstop = 0;

      // Dynamic Couch Camera
      this.camera = {
        x: WORLD_W * 0.5,
        y: WORLD_H * 0.5,
        zoom: 1.0
      };

      // Lobby config for 4 slots with distinct Build Archetypes & saved last Fire Mode
      let savedFireModes = ['single', 'single', 'single', 'single'];
      try {
        const raw = localStorage.getItem('wizbat_fire_modes');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            savedFireModes = [0, 1, 2, 3].map((i) => (parsed[i] === 'volley' ? 'volley' : 'single'));
          }
        }
      } catch (_) {}
      this.lobbySlots = [
        { name: 'Cobalt Bat', mode: 'kb1', archetype: 'snipe', hatStyle: 'pointy', preferredFireMode: savedFireModes[0] },
        { name: 'Crimson Bat', mode: 'kb2', archetype: 'boom', hatStyle: 'horned', preferredFireMode: savedFireModes[1] },
        { name: 'Emerald Bat', mode: 'bot', archetype: 'def', hatStyle: 'witch', preferredFireMode: savedFireModes[2] },
        { name: 'Solar Bat', mode: 'bot', archetype: 'melee', hatStyle: 'crown', preferredFireMode: savedFireModes[3] }
      ];

      // Match settings
      this.settings = {
        matchMode: 'lms',     // 'lms' | 'duel' | 'dm'
        roundTime: 45,
        roundsToWin: 5,
        chaosWands: 'normal', // 'normal' | 'mayhem' | 'off'
        selfDamage: 'noita',  // 'noita' | 'safe'
        botDifficulty: 'normal' // 'easy' | 'normal' | 'hard'
      };

      // Active match state
      this.players = [];
      this.roundNumber = 0;
      this.arena = window.WizBat.ARENAS[0];
      this.platforms = [];
      this.roundTimer = 45;
      this.roundStartCountdown = 0;
      this.suddenDeath = false;
      this.stormRadius = 1900;
      this.stormTick = 0;
      this.roundEndTimer = 0;
      this.wandDropTimer = 8;

      // World objects
      this.projectiles = [];
      this.decoys = [];
      this.acidClouds = [];
      this.lightningBolts = [];
      this.particles = [];
      this.explosions = [];
      this.embers = [];
      this.props = [];
      this.groundWands = [];
      this.wandTelegraphs = [];
      this.floatingTexts = [];
      this.killFeed = [];
      this.forgeChat = [];

      // UI refs
      this.ui = {
        hud: document.getElementById('hud'),
        hudLeft: document.getElementById('hud-players-left'),
        hudRight: document.getElementById('hud-players-right'),
        hudRound: document.getElementById('hud-round-label'),
        hudTimer: document.getElementById('hud-timer'),
        hudArena: document.getElementById('hud-arena-name'),
        hudBanner: document.getElementById('hud-banner'),
        killFeed: document.getElementById('kill-feed'),
        lobby: document.getElementById('screen-lobby'),
        lobbySlots: document.getElementById('lobby-slots'),
        victory: document.getElementById('screen-victory'),
        victoryWinner: document.getElementById('victory-winner-name'),
        victoryStandings: document.getElementById('victory-standings'),
        helpModal: document.getElementById('modal-help'),
        btnMute: document.getElementById('btn-mute'),
        btnHelp: document.getElementById('btn-help'),
        btnCloseHelp: document.getElementById('btn-close-help'),
        btnMenu: document.getElementById('btn-menu'),
        padCountBadge: document.getElementById('lobby-pad-count'),
        phoneUrlText: document.getElementById('phone-join-url'),
        phoneBadges: document.getElementById('phone-badges'),
        sandboxPanel: document.getElementById('sandbox-panel'),
        sbMetrics: document.getElementById('sb-metrics')
      };

      this.sandbox = {
        dummyMode: 'stand', // 'stand' | 'fight'
        botArchetype: 'melee',
        infiniteMana: false,
        totalDamage: 0,
        lastHit: 0,
        shotsFired: 0,
        recentHits: []
      };

      this.connectedPhones = [];
      this.hostSocket = null;
      this.lastHudSync = 0;
      this.lastFrameSync = 0;
      this.lastPadCount = -1;
      this.phoneJoinUrl = '';

      this.bindUI();
      this.renderLobbySlots();
      this.initDemoBackdrop();
      this.initPhoneServerLink();

      this.lastFrame = performance.now();
      requestAnimationFrame((t) => this.loop(t));
    }

    initDemoBackdrop() {
      this.arena = window.WizBat.ARENAS[0];
      this.resetArenaGeometry();
    }

    bindUI() {
      document.getElementById('btn-start-match').addEventListener('click', () => {
        window.WizBat.sound.playPickup();
        this.startMatch();
      });

      document.getElementById('btn-quick-bot').addEventListener('click', () => {
        this.lobbySlots[0].mode = 'kb1';
        this.lobbySlots[1].mode = 'bot';
        this.lobbySlots[2].mode = 'bot';
        this.lobbySlots[3].mode = 'bot';
        this.reapplyConnectedPhones();
        this.renderLobbySlots();
        window.WizBat.sound.playPickup();
        this.startMatch();
      });

      document.getElementById('btn-quick-2p').addEventListener('click', () => {
        this.lobbySlots[0].mode = 'kb1';
        this.lobbySlots[1].mode = 'kb2';
        this.lobbySlots[2].mode = 'bot';
        this.lobbySlots[3].mode = 'bot';
        this.reapplyConnectedPhones();
        this.renderLobbySlots();
        window.WizBat.sound.playPickup();
        this.startMatch();
      });

      const sbBtn = document.getElementById('btn-sandbox');
      if (sbBtn) {
        sbBtn.addEventListener('click', () => {
          window.WizBat.sound.playPickup();
          this.startSandbox();
        });
      }
      this.initSandboxControls();

      document.getElementById('btn-rematch').addEventListener('click', () => {
        window.WizBat.sound.playPickup();
        this.startMatch();
      });

      document.getElementById('btn-back-lobby').addEventListener('click', () => {
        this.returnToLobby();
      });

      this.ui.btnMenu.addEventListener('click', () => {
        this.returnToLobby();
      });

      const touchToggle = document.getElementById('btn-touch-toggle');
      if (touchToggle) {
        touchToggle.addEventListener('click', () => {
          if (window.WizBat.touchControls) {
            const on = window.WizBat.touchControls.toggle();
            touchToggle.classList.toggle('active', on);
          }
        });
      }

      // Mobile Phone Solo top-bar controls: ↻ TURN, FULL, and 😈 Emote
      const mobileRotateBtn = document.getElementById('btn-mobile-rotate');
      const mobileFsBtn = document.getElementById('btn-mobile-fs');
      const mobileEmoteBtn = document.getElementById('btn-mobile-emote');
      const appRoot = document.getElementById('app');
      const gameCanvas = document.getElementById('game-canvas');
      if (mobileRotateBtn && appRoot && gameCanvas) {
        const setSoloRotated = (rot) => {
          appRoot.classList.toggle('rotated', rot);
          gameCanvas.classList.toggle('rotated', rot);
          mobileRotateBtn.textContent = rot ? '↺ TURN' : '↻ TURN';
          if (this.renderer) this.renderer.resize();
        };
        mobileRotateBtn.addEventListener('click', () => {
          setSoloRotated(!appRoot.classList.contains('rotated'));
        });
        window.addEventListener('resize', () => {
          if (window.innerWidth > window.innerHeight && appRoot.classList.contains('rotated')) {
            setSoloRotated(false);
          }
        });
      }
      if (mobileFsBtn) {
        const reqFs = () => {
          const el = document.documentElement;
          const fn = el.requestFullscreen || el.webkitRequestFullscreen;
          if (fn) { try { fn.call(el); } catch (_) {} }
        };
        mobileFsBtn.addEventListener('click', () => {
          if (document.fullscreenElement) {
            try { document.exitFullscreen(); } catch (_) {}
          } else {
            reqFs();
          }
        });
        document.addEventListener('fullscreenchange', () => {
          mobileFsBtn.textContent = document.fullscreenElement ? 'EXIT' : 'FULL';
          if (this.renderer) this.renderer.resize();
        });
        if (window.__WIZBAT_PHONE_SOLO__) {
          const autoFsOnce = () => {
            if (!document.fullscreenElement) reqFs();
            window.removeEventListener('pointerdown', autoFsOnce);
          };
          window.addEventListener('pointerdown', autoFsOnce, { passive: true });
        }
      }
      if (mobileEmoteBtn) {
        const emotes = ['😈', '🔥', '💀', '👑', '⚡', '🦇'];
        let emoteIdx = 0;
        mobileEmoteBtn.addEventListener('click', () => {
          const p1 = this.players && this.players.find((p) => p.alive && !p.isBot);
          if (p1) {
            p1.emote = emotes[emoteIdx % emotes.length];
            p1.emoteTimer = 2.0;
            emoteIdx++;
            if (window.WizBat.sound && window.WizBat.sound.playCraftClick) {
              window.WizBat.sound.playCraftClick();
            }
          }
        });
      }

      this.ui.btnMute.addEventListener('click', () => {
        const muted = window.WizBat.sound.toggleMute();
        this.ui.btnMute.textContent = muted ? '🔇' : '🔊';
      });

      this.ui.btnHelp.addEventListener('click', () => {
        this.ui.helpModal.classList.remove('hidden');
        this.renderEncyclopediaIfNeeded();
      });

      this.ui.btnCloseHelp.addEventListener('click', () => {
        this.ui.helpModal.classList.add('hidden');
      });

      const tabGuide = document.getElementById('btn-help-tab-guide');
      const tabEncyc = document.getElementById('btn-help-tab-encyc');
      const bodyGuide = document.getElementById('help-body-guide');
      const bodyEncyc = document.getElementById('help-body-encyc');
      if (tabGuide && tabEncyc && bodyGuide && bodyEncyc) {
        tabGuide.addEventListener('click', () => {
          bodyGuide.classList.remove('hidden');
          bodyGuide.style.display = '';
          bodyEncyc.classList.add('hidden');
          bodyEncyc.style.display = 'none';
          tabGuide.classList.add('accent');
          tabEncyc.classList.remove('accent');
        });
        tabEncyc.addEventListener('click', () => {
          this.renderEncyclopediaIfNeeded();
          bodyGuide.classList.add('hidden');
          bodyGuide.style.display = 'none';
          bodyEncyc.classList.remove('hidden');
          bodyEncyc.style.display = 'flex';
          tabEncyc.classList.add('accent');
          tabGuide.classList.remove('accent');
        });
      }

      const copyBtn = document.getElementById('btn-copy-phone-url');
      if (copyBtn) {
        copyBtn.addEventListener('click', () => {
          const url = this.phoneJoinUrl || (location.origin + '/phone.html');
          if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(url).catch(() => {});
          }
          copyBtn.textContent = 'COPIED!';
          setTimeout(() => { copyBtn.textContent = 'COPY LINK'; }, 1400);
        });
      }

      const openBigQR = () => {
        if (!this.phoneJoinUrl || !window.WizBat.renderQRToCanvas) return;
        let modal = document.getElementById('qr-zoom-modal');
        if (!modal) {
          modal = document.createElement('div');
          modal.id = 'qr-zoom-modal';
          modal.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(6,4,16,0.9);display:flex;align-items:center;justify-content:center;cursor:pointer;';
          modal.innerHTML = `
            <div style="background:#0f172a;border:2px solid #a855f7;border-radius:18px;padding:22px 26px;display:flex;flex-direction:column;align-items:center;gap:14px;max-width:92vw;">
              <div style="font-size:17px;font-weight:900;color:#fde047;letter-spacing:0.6px;">📱 SCAN TO JOIN WIZ-BAT</div>
              <canvas id="qr-zoom-canvas" width="360" height="360" style="width:min(360px,78vw);height:min(360px,78vw);image-rendering:pixelated;border-radius:12px;background:#fff;padding:10px;"></canvas>
              <code id="qr-zoom-url" style="font-size:12.5px;color:#7dd3fc;word-break:break-all;text-align:center;"></code>
              <div style="font-size:11px;color:#94a3b8;">Click anywhere to close</div>
            </div>
          `;
          modal.addEventListener('click', () => { modal.style.display = 'none'; });
          document.body.appendChild(modal);
        }
        const zc = document.getElementById('qr-zoom-canvas');
        const zu = document.getElementById('qr-zoom-url');
        if (zc) window.WizBat.renderQRToCanvas(zc, this.phoneJoinUrl, 360);
        if (zu) zu.textContent = this.phoneJoinUrl;
        modal.style.display = 'flex';
      };
      const qrCanvas = document.getElementById('phone-qr-canvas');
      if (qrCanvas) {
        qrCanvas.addEventListener('click', openBigQR);
      }
      const bigQrBtn = document.getElementById('btn-big-qr');
      if (bigQrBtn) bigQrBtn.addEventListener('click', openBigQR);

      // Unified device detection: show clean mobile landing screen automatically on touch-primary phones
      const mobileBanner = document.getElementById('mobile-join-banner');
      const roomInput = document.getElementById('phone-room-code-input');
      const joinRoomBtn = document.getElementById('btn-join-room-code');
      const mobileSoloBtn = document.getElementById('btn-mobile-quick-solo');
      const staySoloBtn = document.getElementById('btn-stay-solo');
      if (mobileBanner && !window.__WIZBAT_OFFLINE__) {
        const detectPhone = () => {
          if (window.__WIZBAT_IS_PHONE__) return true;
          const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
          if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
          const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
          const fine = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
          const touchPts = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
          const narrowPhone = Math.min(window.innerWidth || 1280, window.innerHeight || 720) <= 680;
          return (coarse && !fine) || (touchPts && narrowPhone) || (window.innerWidth <= 680);
        };
        const applyMobileLanding = () => {
          if (document.documentElement.classList.contains('force-desktop')) return;
          if (detectPhone()) {
            document.documentElement.classList.add('is-mobile-device');
            mobileBanner.classList.remove('hidden');
            mobileBanner.style.display = 'flex';
            document.body.classList.add('mobile-landing');
          } else {
            document.documentElement.classList.remove('is-mobile-device');
            mobileBanner.style.display = 'none';
            document.body.classList.remove('mobile-landing');
          }
        };
        applyMobileLanding();
        window.addEventListener('resize', applyMobileLanding);
        const goJoin = () => {
          const code = roomInput ? roomInput.value.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8) : '';
          location.href = code ? `?room=${encodeURIComponent(code)}` : '?join=1';
        };
        if (joinRoomBtn) joinRoomBtn.addEventListener('click', goJoin);
        if (roomInput) {
          roomInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') { e.preventDefault(); goJoin(); }
          });
        }
        if (mobileSoloBtn) {
          mobileSoloBtn.addEventListener('click', () => {
            this.lobbySlots[0].mode = 'kb1';
            this.lobbySlots[1].mode = 'bot';
            this.lobbySlots[2].mode = 'bot';
            this.lobbySlots[3].mode = 'bot';
            if (window.WizBat.touchControls) {
              window.WizBat.touchControls.forced = true;
              window.WizBat.touchControls.syncState();
            }
            this.startMatch();
          });
        }
        if (window.__WIZBAT_PHONE_SOLO__) {
          setTimeout(() => {
            this.lobbySlots[0].mode = 'kb1';
            this.lobbySlots[1].mode = 'bot';
            this.lobbySlots[2].mode = 'bot';
            this.lobbySlots[3].mode = 'bot';
            if (window.WizBat.touchControls) {
              window.WizBat.touchControls.forced = true;
              window.WizBat.touchControls.syncState();
            }
            this.startMatch();
          }, 0);
        }
        if (staySoloBtn) {
          staySoloBtn.addEventListener('click', () => {
            document.documentElement.classList.add('force-desktop');
            document.body.classList.remove('mobile-landing');
            mobileBanner.style.display = 'none';
          });
        }
      }

      const openPhoneBtn = document.getElementById('btn-open-phone');
      if (openPhoneBtn) {
        openPhoneBtn.addEventListener('click', () => {
          window.open(this.phoneJoinUrl || 'phone.html', '_blank', 'width=840,height=440');
        });
      }
      const chatInput = document.getElementById('forge-chat-input');
      const chatSend = document.getElementById('forge-chat-send');
      const sendHostChat = (txt) => {
        const clean = String(txt || '').trim();
        if (!clean) return;
        const p1 = (this.players && this.players.find((p) => !p.isBot && !p.controlScheme.startsWith('phone:'))) || (this.players && this.players[0]);
        this.addForgeChat(p1 ? p1.name : 'Host', p1 ? p1.color : '#38bdf8', clean);
      };
      if (chatSend && chatInput) {
        chatSend.addEventListener('click', () => {
          sendHostChat(chatInput.value);
          chatInput.value = '';
        });
        chatInput.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            sendHostChat(chatInput.value);
            chatInput.value = '';
          }
        });
      }
      document.querySelectorAll('.forge-quick-chat').forEach((btn) => {
        btn.addEventListener('click', () => sendHostChat(btn.dataset.msg || ''));
      });
      const dlBtn = document.getElementById('btn-download-game');
      if (dlBtn) {
        dlBtn.addEventListener('click', (e) => {
          if (this._isStaticP2P && window.WizBat.downloadPortableFromStatic) {
            e.preventDefault();
            window.WizBat.downloadPortableFromStatic();
          }
        });
      }

      window.addEventListener('keydown', (e) => {
        if (e.code === 'Backquote' && !e.repeat) {
          const muted = window.WizBat.sound.toggleMute();
          this.ui.btnMute.textContent = muted ? '🔇' : '🔊';
        }
        if (e.code === 'Escape') {
          this.ui.helpModal.classList.add('hidden');
        }
      });
    }

    getModeLabel(mode) {
      if (mode === 'kb1') return '⌨ Keyboard 1 (WASD)';
      if (mode === 'kb2') return '⌨ Keyboard 2 (Arrows)';
      if (mode === 'bot') return '🤖 AI Wizard Bot';
      if (mode === 'off') return '— Empty Slot —';
      if (mode.startsWith('pad')) return `🎮 Controller ${parseInt(mode.slice(3), 10) + 1}`;
      if (mode.startsWith('phone:')) {
        const id = mode.slice(6);
        const ph = this.connectedPhones.find((p) => p.id === id);
        return ph ? `📱 ${ph.name}` : '📱 Phone Pad';
      }
      return mode;
    }

    cycleSlotMode(idx) {
      const phoneModes = this.connectedPhones.map((p) => 'phone:' + p.id);
      const order = ['kb1', 'kb2', 'pad0', 'pad1', 'pad2', 'pad3', ...phoneModes, 'bot', 'off'];
      const cur = order.indexOf(this.lobbySlots[idx].mode);
      let next = order[(cur + 1) % order.length];
      for (let guard = 0; guard < order.length; guard++) {
        const taken =
          next !== 'bot' &&
          next !== 'off' &&
          this.lobbySlots.some((s, i) => i !== idx && s.mode === next);
        if (!taken) break;
        next = order[(order.indexOf(next) + 1) % order.length];
      }
      this.lobbySlots[idx].mode = next;
      if (next.startsWith('phone:')) {
        this.sendHostWS({ type: 'assign_slot', phoneId: next.slice(6), slotIdx: idx });
      }
      window.WizBat.sound.playCraftClick();
      this.renderLobbySlots();
      this.renderPhoneBadges();
    }

    cycleSlotArchetype(idx) {
      const kits = window.WizBat.STARTER_KITS;
      const cur = kits.findIndex((k) => k.id === this.lobbySlots[idx].archetype);
      const next = kits[(cur + 1) % kits.length];
      this.lobbySlots[idx].archetype = next.id;
      window.WizBat.sound.playCraftClick();
      this.renderLobbySlots();
    }

    renderLobbySlots() {
      const container = this.ui.lobbySlots;
      container.innerHTML = '';
      const palettes = window.WizBat.PLAYER_PALETTES;
      const kits = window.WizBat.STARTER_KITS;

      this.lobbySlots.forEach((slot, idx) => {
        const pal = palettes[idx];
        const kit = kits.find((k) => k.id === slot.archetype) || kits[idx % kits.length];
        const card = document.createElement('div');
        card.className = 'slot-card ' + (slot.mode === 'off' ? 'off' : 'active');
        card.style.setProperty('--p-color', pal.color);

        const emoji =
          slot.mode === 'off'
            ? '➕'
            : slot.mode === 'bot'
            ? '🤖'
            : slot.mode.startsWith('phone:')
            ? '📱'
            : slot.mode.startsWith('pad')
            ? '🎮'
            : '🦇';
        const kitInfo = window.WizBat.getStarterKitInfo ? window.WizBat.getStarterKitInfo(kit.id) : null;
        const tr = kitInfo && kitInfo.trait;
        const kitMetaHtml = kitInfo
          ? `<div class="slot-kit-meta">
               ${tr ? `<div class="slot-kit-trait" style="color:${tr.color}" title="${escapeHtml(tr.desc)}">${tr.icon} ${escapeHtml(tr.name)}</div>` : ''}
               <div class="slot-kit-stats">${kitInfo.hp} HP • ${kitInfo.manaMax} MP (${kitInfo.manaRegen}/s) • ${kitInfo.spdPct}% SPD</div>
             </div>`
          : '';
        const hatIcons = { pointy: '🧙 Wizard', crown: '👑 Crown', witch: '🎩 Witch', horned: '😈 Horned', halo: '😇 Halo' };
        const hatLabel = hatIcons[slot.hatStyle || 'pointy'] || '🧙 Wizard';
        card.innerHTML = `
          <div class="slot-avatar">${emoji}</div>
          <div class="slot-name">${escapeHtml(slot.name)}</div>
          <button class="slot-mode-btn">${escapeHtml(this.getModeLabel(slot.mode))}</button>
          <button class="slot-kit-btn" title="${tr ? escapeHtml(tr.name + ': ' + tr.desc) : 'Click to switch starter build'}" style="border-color:${kit.color}66;color:${kit.color}">
            ${kit.icon} Build: <strong>${escapeHtml(kit.title)}</strong>
          </button>
          <button class="slot-hat-btn mini-btn" style="width:100%;margin-top:3px;font-size:10.5px;">${hatLabel}</button>
          ${kitMetaHtml}
        `;
        card.querySelector('.slot-mode-btn').addEventListener('click', () => this.cycleSlotMode(idx));
        card.querySelector('.slot-kit-btn').addEventListener('click', () => this.cycleSlotArchetype(idx));
        card.querySelector('.slot-hat-btn').addEventListener('click', () => this.cycleSlotHat(idx));
        container.appendChild(card);
      });
    }

    cycleSlotHat(idx) {
      const order = ['pointy', 'crown', 'witch', 'horned', 'halo'];
      const slot = this.lobbySlots[idx];
      if (!slot) return;
      const cur = order.indexOf(slot.hatStyle || 'pointy');
      slot.hatStyle = order[(cur + 1) % order.length];
      window.WizBat.sound.playCraftClick();
      this.renderLobbySlots();
    }

    triggerEmote(player, emoji = null) {
      if (!player) return;
      const emotes = ['😈', '⚡', '👑', '💀'];
      player._emoteIdx = ((player._emoteIdx || 0) + 1) % emotes.length;
      player.emoteText = emoji || emotes[player._emoteIdx];
      player.emoteTimer = 1.9;
      window.WizBat.sound.playCraftClick();
    }

    readSettings() {
      this.settings.matchMode = document.getElementById('opt-match-mode').value || 'lms';
      this.settings.roundTime = parseInt(document.getElementById('opt-round-time').value, 10) || 45;
      this.settings.roundsToWin = parseInt(document.getElementById('opt-rounds-to-win').value, 10) || 5;
      this.settings.chaosWands = document.getElementById('opt-chaos-wands').value || 'normal';
      this.settings.selfDamage = document.getElementById('opt-friendly-fire').value || 'noita';
      const arenaEl = document.getElementById('opt-arena-order');
      this.settings.arenaOrder = arenaEl ? arenaEl.value || 'shuffled' : 'shuffled';
      const botDiffEl = document.getElementById('opt-bot-difficulty');
      this.settings.botDifficulty = botDiffEl ? botDiffEl.value || 'normal' : 'normal';
      const mutEl = document.getElementById('opt-mutators');
      this.settings.mutators = mutEl ? mutEl.value || 'off' : 'off';
    }

    returnToLobby() {
      if (window.__WIZBAT_PHONE_SOLO__) {
        location.href = './?join=1';
        return;
      }
      this.state = 'LOBBY';
      window.WizBat.forge.close();
      this.ui.victory.classList.add('hidden');
      this.ui.hud.classList.add('hidden');
      if (this.ui.sandboxPanel) this.ui.sandboxPanel.classList.add('hidden');
      this.ui.btnMenu.classList.add('hidden');
      this.ui.lobby.classList.remove('hidden');
      this.camera = { x: WORLD_W * 0.5, y: WORLD_H * 0.5, zoom: 1.0 };
      this.renderLobbySlots();
    }

    startSandbox() {
      const modeSel = document.getElementById('opt-match-mode');
      if (modeSel) modeSel.value = 'sandbox';
      if (this.lobbySlots[0].mode === 'off' || this.lobbySlots[0].mode === 'bot') {
        this.lobbySlots[0].mode = 'kb1';
      }
      this.lobbySlots[0].archetype = 'spam';
      this.lobbySlots[1].mode = 'bot';
      this.lobbySlots[1].archetype = (this.sandbox && this.sandbox.botArchetype) || 'melee';
      this.lobbySlots[2].mode = 'off';
      this.lobbySlots[3].mode = 'off';
      this.renderLobbySlots();
      this.startMatch();
    }

    startMatch() {
      this.readSettings();
      const isSandbox = this.settings.matchMode === 'sandbox';
      const activeSlots = this.lobbySlots
        .map((s, idx) => ({ ...s, idx }))
        .filter((s) => s.mode !== 'off');

      if (activeSlots.length < 2) {
        this.lobbySlots[1].mode = 'bot';
        this.renderLobbySlots();
        return this.startMatch();
      }

      const isTeam = this.settings.matchMode === 'team2v2';
      const isBoss = this.settings.matchMode === 'boss';

      if (isBoss) {
        const heroes = activeSlots.filter((s) => s.mode !== 'bot');
        const heroList = heroes.length > 0 ? heroes : [activeSlots[0]];
        this.players = heroList.map((s) => {
          const pl = new window.WizBat.BatWizard(s.idx, { name: s.name, scheme: s.mode, archetype: s.archetype, hatStyle: s.hatStyle || 'pointy', team: 'heroes' });
          if (pl.mainWand && s.mode !== 'bot') {
            pl.mainWand.fireMode = s.preferredFireMode === 'volley' ? 'volley' : 'single';
          }
          return pl;
        });
        const boss = new window.WizBat.BatWizard(3, { name: 'Arch-Lich Boss', scheme: 'bot', archetype: 'boom', hatStyle: 'crown', team: 'boss', isBoss: true });
        boss.radius = 22;
        boss.color = '#f43f5e';
        boss.maxHp = 320;
        boss.hp = 320;
        this.players.push(boss);
      } else {
        this.players = activeSlots.map((s, orderIdx) => {
          const team = isTeam ? (orderIdx < 2 ? 'blue' : 'red') : null;
          const displayName = isTeam ? `${team === 'blue' ? '🔵' : '🔴'} ${s.name}` : s.name;
          const pl = new window.WizBat.BatWizard(s.idx, { name: displayName, scheme: s.mode, archetype: s.archetype, hatStyle: s.hatStyle || 'pointy', team });
          if (pl.mainWand && s.mode !== 'bot') {
            pl.mainWand.fireMode = s.preferredFireMode === 'volley' ? 'volley' : 'single';
          }
          return pl;
        });
      }

      this.roundNumber = 0;
      this.arenaQueue = [];
      this.lastArenaId = null;
      this.ui.lobby.classList.add('hidden');
      this.ui.victory.classList.add('hidden');
      this.ui.btnMenu.classList.remove('hidden');

      if (isSandbox) {
        this.resetSandboxMetrics();
        this.startNextRound();
        this.applySandboxPreset('ideal_spam');
        return;
      }

      this.openForge('OPENING DRAFT — FORGE YOUR WAND & PICK A TRAIT!');
    }

    openForge(summaryText) {
      this.state = 'FORGE';
      this.ui.hud.classList.add('hidden');
      window.WizBat.forge.open(this.players, this.roundNumber, summaryText, () => {
        this.startNextRound();
      });
    }

    savePlayerFireMode(p) {
      if (!p || p.isBot || !p.mainWand) return;
      const fm = p.mainWand.fireMode === 'volley' ? 'volley' : 'single';
      if (this.lobbySlots && this.lobbySlots[p.id]) {
        this.lobbySlots[p.id].preferredFireMode = fm;
      }
      try {
        const arr = (this.lobbySlots || []).map((s) => (s.preferredFireMode === 'volley' ? 'volley' : 'single'));
        localStorage.setItem('wizbat_fire_modes', JSON.stringify(arr));
      } catch (_) {}
    }

    resetArenaGeometry() {
      this.platforms = (this.arena.platforms || []).map((p) => ({
        ...p,
        baseX: p.x,
        baseY: p.y,
        dx: 0,
        dy: 0,
        maxHp: p.hp || 60,
        hp: p.hp || 60,
        broken: false
      }));
      this.props = (this.arena.props || []).map(
        (pr) => new window.WizBat.ArenaProp(pr.x, pr.y, pr.kind)
      );
    }

    pickNextArena() {
      const arenas = window.WizBat.ARENAS;
      const mode = (this.settings && this.settings.arenaOrder) || 'shuffled';
      const fixed = arenas.find((a) => a.id === mode);
      if (fixed) return fixed;
      if (mode === 'sequential') {
        return arenas[(this.roundNumber - 1) % arenas.length];
      }
      if (!this.arenaQueue || this.arenaQueue.length === 0) {
        this.arenaQueue = arenas.slice();
        for (let i = this.arenaQueue.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          const tmp = this.arenaQueue[i];
          this.arenaQueue[i] = this.arenaQueue[j];
          this.arenaQueue[j] = tmp;
        }
        // Avoid repeating the previous round's arena back-to-back across deck reshuffles
        if (this.lastArenaId && this.arenaQueue.length > 1 && this.arenaQueue[0].id === this.lastArenaId) {
          const swapIdx = 1 + Math.floor(Math.random() * (this.arenaQueue.length - 1));
          const tmp = this.arenaQueue[0];
          this.arenaQueue[0] = this.arenaQueue[swapIdx];
          this.arenaQueue[swapIdx] = tmp;
        }
      }
      const next = this.arenaQueue.shift();
      this.lastArenaId = next ? next.id : null;
      return next || arenas[0];
    }

    startNextRound() {
      const isSandbox = this.settings.matchMode === 'sandbox';
      this.roundNumber++;
      this.arena = this.pickNextArena();
      this.roundTimer = this.settings.roundTime;
      this.roundStartCountdown = isSandbox ? 0 : 2.6;
      this.suddenDeath = false;
      this.stormRadius = 1850;
      this.stormTick = 0;
      this.arenaEvent = null;
      this.arenaEventTriggered = false;
      this.slowMoTimer = 0;
      this.slowMoFocus = null;
      this.wandDropTimer = this.settings.chaosWands === 'mayhem' ? 4.5 : 8.5;

      this.projectiles = [];
      this.decoys = [];
      this.acidClouds = [];
      this.lightningBolts = [];
      this.particles = [];
      this.explosions = [];
      this.embers = [];
      this.groundWands = [];
      this.wandTelegraphs = [];
      this.floatingTexts = [];
      this.killFeed = [];
      this.forgeChat = [];
      this.ui.killFeed.innerHTML = '';

      this.resetArenaGeometry();

      const livesPerRound =
        isSandbox || this.settings.matchMode === 'dm' ? Infinity : this.settings.matchMode === 'duel' ? 2 : 1;

      this.players.forEach((p, i) => {
        const sp = this.arena.spawns[i % this.arena.spawns.length];
        if (p.isBoss) {
          p.maxHp = 260 + this.roundNumber * 85;
          p.mainWand.manaMax = 140 + this.roundNumber * 25;
          p.mainWand.manaRegen = 42 + this.roundNumber * 6;
        }
        p.resetForRound(sp, p.isBoss ? 1 : livesPerRound);
      });

      // Optional Round Chaos Mutators
      this.activeMutator = null;
      if (!isSandbox && this.settings.mutators === 'on') {
        const muts = [
          { id: 'low_grav', label: '🪶 LOW GRAVITY' },
          { id: 'glass_cannon', label: '⚡ GLASS CANNON (1.6x DMG)' },
          { id: 'turbo_dash', label: '💨 TURBO DASH (2x FASTER)' },
          { id: 'super_mana', label: '✦ OVERFLOWING MANA (2x REGEN)' }
        ];
        this.activeMutator = muts[Math.floor(Math.random() * muts.length)];
      }

      const focusBat = this.players.find((p) => !p.isBot && p.alive) || this.players[0];
      this.roundStartDuration = 2.6;
      this.introFocusId = focusBat ? focusBat.id : 0;
      if (!isSandbox && focusBat) {
        const initZoom = 2.65;
        const hw = (WORLD_W * 0.5) / initZoom;
        const hh = (WORLD_H * 0.5) / initZoom;
        this.camera = {
          x: Math.max(hw, Math.min(WORLD_W - hw, focusBat.x)),
          y: Math.max(hh, Math.min(WORLD_H - hh, focusBat.y)),
          zoom: initZoom
        };
      } else {
        this.camera = { x: WORLD_W * 0.5, y: WORLD_H * 0.5, zoom: 1.0 };
      }

      if (this.settings.chaosWands === 'mayhem') {
        this.scheduleGroundWandDrop();
      }

      this.state = 'PLAYING';
      this.ui.hud.classList.remove('hidden');
      if (this.ui.sandboxPanel) {
        this.ui.sandboxPanel.classList.toggle('hidden', !isSandbox);
      }
      const modeTag =
        isSandbox
          ? 'SANDBOX TEST LAB'
          : this.settings.matchMode === 'lms'
          ? '1-LIFE ROUNDS'
          : this.settings.matchMode === 'duel'
          ? '2-LIFE DUEL'
          : 'DEATHMATCH';
      this.ui.hudRound.textContent = isSandbox
        ? `🧪 SANDBOX  •  FREE PLAYTEST`
        : `ROUND ${this.roundNumber}  •  ${modeTag} (${this.settings.roundsToWin} 👑)`;
      this.ui.hudArena.textContent = this.arena.name;
      if (isSandbox) {
        this.showBanner('🧪 SANDBOX READY — TEST YOUR BUILD!', 1.2);
        window.WizBat.sound.playRoundStart();
        this.updateSandboxPanel();
      } else {
        this.showBanner(
          this.activeMutator
            ? `ROUND ${this.roundNumber} • ${this.activeMutator.label}`
            : `ROUND ${this.roundNumber} — FIND YOUR BAT!`,
          2.4
        );
        window.WizBat.sound.playCraftClick();
      }
      this.updateHUD(true);
    }

    showBanner(text, duration = 1.6) {
      this.ui.hudBanner.textContent = text;
      this.ui.hudBanner.classList.remove('hidden');
      clearTimeout(this._bannerTimeout);
      if (duration > 0) {
        this._bannerTimeout = setTimeout(() => {
          this.ui.hudBanner.classList.add('hidden');
        }, duration * 1000);
      }
    }

    addKillFeed(html) {
      const div = document.createElement('div');
      div.className = 'kill-item';
      div.innerHTML = html;
      this.ui.killFeed.prepend(div);
      while (this.ui.killFeed.children.length > 5) {
        this.ui.killFeed.removeChild(this.ui.killFeed.lastChild);
      }
      setTimeout(() => {
        if (div.parentNode) div.parentNode.removeChild(div);
      }, 4500);
    }

    addFloatingText(x, y, text, color = '#ffffff', size = 14) {
      this.floatingTexts.push({
        x,
        y,
        vy: -52,
        text,
        color,
        size,
        life: 0.95
      });
    }

    pushParticle(pt) {
      const maxPts = this.isMobile ? 55 : 140;
      if (this.particles.length >= maxPts) {
        // O(1) overwrite oldest slot via random/rotating index instead of O(N) shift()
        this._ptCursor = ((this._ptCursor || 0) + 1) % maxPts;
        this.particles[this._ptCursor] = pt;
        return;
      }
      this.particles.push(pt);
    }

    spawnParticles(x, y, color, count = 10, speed = 220, size = 4) {
      const scaled = this.isMobile ? Math.max(2, Math.round(count * 0.5)) : count;
      const cap = Math.min(scaled, this.isMobile ? 8 : 16);
      for (let i = 0; i < cap; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = speed * (0.3 + Math.random() * 0.9);
        const life = 0.22 + Math.random() * 0.4;
        this.pushParticle({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color,
          size: size * (0.6 + Math.random() * 0.8),
          life,
          maxLife: life
        });
      }
    }

    scheduleGroundWandDrop() {
      if (this.settings.chaosWands === 'off') return;
      const spots = this.arena.wandSpots || [];
      if (spots.length === 0) return;

      const free = spots.filter(
        (sp) =>
          !this.groundWands.some((gw) => Math.hypot(gw.x - sp.x, gw.y - sp.y) < 55) &&
          !this.wandTelegraphs.some((wt) => Math.hypot(wt.x - sp.x, wt.y - sp.y) < 55)
      );
      if (free.length === 0) return;
      const spot = free[Math.floor(Math.random() * free.length)];
      const wand = window.WizBat.createRandomChaosWand(this.roundNumber || 1);
      this.wandTelegraphs.push({
        x: spot.x,
        y: spot.y,
        wand,
        timer: 1.4,
        maxTimer: 1.4
      });
      this.addFloatingText(spot.x, spot.y - 36, '▼ INCOMING WAND!', '#fde047', 13);
    }

    loop(now) {
      try {
        const rawDt = (now - this.lastFrame) / 1000;
        this.lastFrame = now;
        const dt = Math.min(0.033, Math.max(0.001, rawDt));
        this.elapsed += dt;

        if (this.state === 'LOBBY') {
          this.pollLobbyGamepads();
          this.updateMovingPlatforms();
        } else if (this.state === 'FORGE') {
          window.WizBat.forge.update(dt);
        } else if (this.state === 'PLAYING') {
          this.updatePlaying(dt);
        } else if (this.state === 'ROUND_END') {
          let effDt = dt * 0.4;
          if (this.slowMoTimer > 0) {
            this.slowMoTimer = Math.max(0, this.slowMoTimer - dt);
            effDt = dt * 0.25;
            if (this.slowMoFocus) {
              const sm = Math.min(1, dt * 6);
              this.camera.x += (this.slowMoFocus.x - this.camera.x) * sm;
              this.camera.y += (this.slowMoFocus.y - this.camera.y) * sm;
              this.camera.zoom += (1.75 - this.camera.zoom) * sm;
            }
          }
          this.updateEffects(effDt);
          this.roundEndTimer -= dt;
          if (this.roundEndTimer <= 0) {
            this.advanceAfterRound();
          }
        } else if (this.state === 'MATCH_END') {
          this.matchEndElapsed = (this.matchEndElapsed || 0) + dt;
          if (this.matchEndElapsed > 0.8) {
            for (const p of this.players) {
              if (p.controlScheme === 'bot' || p.controlScheme === 'off') continue;
              const inp = window.WizBat.input.readPlayerInput(p.controlScheme, null, false);
              if (inp.menuConfirm) {
                window.WizBat.sound.playPickup();
                this.startMatch();
                break;
              }
              if (inp.menuAlt) {
                this.returnToLobby();
                break;
              }
            }
          }
        }
        if (this.state !== 'MATCH_END') this.matchEndElapsed = 0;

        this.renderer.render(this);
        if (window.WizBat.sound && window.WizBat.sound.updateMusic) {
          window.WizBat.sound.updateMusic(this);
        }
        this.broadcastPhoneFrame(now);
        this.broadcastPhoneHud(now);
        window.WizBat.input.endFrame();
      } catch (err) {
        if (window.WizBat && window.WizBat.crashLog) {
          window.WizBat.crashLog.record('game.loop', err);
        }
      }
      requestAnimationFrame((t) => this.loop(t));
    }

    initPhoneServerLink() {
      if (window.__WIZBAT_OFFLINE__) {
        if (this.ui.phoneUrlText) {
          this.ui.phoneUrlText.textContent = 'Offline Portable Mode — Play Solo vs AI Bots or Sandbox!';
        }
        ['btn-copy-phone-url', 'btn-open-phone', 'btn-download-game', 'phone-badges'].forEach((id) => {
          const el = document.getElementById(id);
          if (el) el.style.display = 'none';
        });
        return;
      }

      if (!window.location || !window.location.protocol.startsWith('http')) {
        if (this.ui.phoneUrlText) {
          this.ui.phoneUrlText.textContent = 'Run "node server.js" & open http://localhost:8766 for Phone Join';
        }
        return;
      }

      const wireHostSocket = (ws) => {
        this.hostSocket = ws;

        ws.onopen = () => {
          this.sendHostWS({ type: 'register_host' });
        };

        ws.onmessage = (ev) => {
          let msg = null;
          try { msg = JSON.parse(ev.data); } catch (_) { return; }
          if (!msg || !msg.type) return;

          if (msg.type === 'phones_sync') {
            this.connectedPhones = Array.isArray(msg.phones) ? msg.phones : [];
            const validIds = new Set(this.connectedPhones.map((p) => 'phone:' + p.id));
            this.lobbySlots.forEach((s, idx) => {
              if (s.mode.startsWith('phone:') && !validIds.has(s.mode)) {
                this.syncSlotMode(idx, 'bot');
              }
            });
            for (const ph of this.connectedPhones) {
              const hasSlot = this.lobbySlots.some((s) => s.mode === 'phone:' + ph.id);
              if (!hasSlot) {
                this.assignPhoneToSlot(ph.id, ph.slotIdx, ph.name, true);
              }
            }
            this.renderLobbySlots();
            this.renderPhoneBadges();
          } else if (msg.type === 'phone_joined') {
            if (Array.isArray(msg.phones)) this.connectedPhones = msg.phones;
            const phone = msg.phone;
            if (phone) {
              this.assignPhoneToSlot(phone.id, phone.slotIdx, phone.name, true);
              window.WizBat.sound.playPickup();
            }
          } else if (msg.type === 'phone_left') {
            if (Array.isArray(msg.phones)) this.connectedPhones = msg.phones;
            const mode = 'phone:' + msg.phoneId;
            window.WizBat.input.removePhone(msg.phoneId);
            this.lobbySlots.forEach((s, idx) => {
              if (s.mode === mode) this.syncSlotMode(idx, 'bot');
            });
            this.renderLobbySlots();
            this.renderPhoneBadges();
          } else if (msg.type === 'phone_select_slot') {
            this.assignPhoneToSlot(msg.phoneId, msg.slotIdx, msg.name, false);
            window.WizBat.sound.playCraftClick();
            this.broadcastPhoneHud(performance.now(), true);
          } else if (msg.type === 'phone_input') {
            window.WizBat.input.setPhoneInput(msg.phoneId, msg.state);
          } else if (msg.type === 'phone_cmd') {
            this.handlePhoneCommand(msg.phoneId, msg.slotIdx, msg.cmd);
          }
        };

        ws.onclose = () => {
          if (this.hostSocket === ws) this.hostSocket = null;
          if (!this._isStaticP2P) setTimeout(connectLocalWS, 2000);
        };

        ws.onerror = () => {
          try { ws.close(); } catch (_) {}
        };
      };

      const connectLocalWS = () => {
        const proto = location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(proto + '//' + location.host + '/ws');
        wireHostSocket(ws);
      };

      const startStaticP2PHost = () => {
        this._isStaticP2P = true;
        if (!window.WizBat.PeerHostBridge) return;
        if (this.ui.phoneUrlText) {
          this.ui.phoneUrlText.textContent = 'Creating online P2P room...';
        }
        const bridge = new window.WizBat.PeerHostBridge(null, (roomCode) => {
          const basePath = location.pathname.endsWith('.html')
            ? location.pathname.replace(/[^/]+$/, '')
            : location.pathname.endsWith('/')
            ? location.pathname
            : location.pathname + '/';
          const joinUrl = `${location.origin}${basePath}?room=${roomCode}`;
          this.phoneJoinUrl = joinUrl;
          if (this.ui.phoneUrlText) {
            this.ui.phoneUrlText.textContent = `Room ${roomCode} • ${joinUrl}`;
          }
          const qrCanvas = document.getElementById('phone-qr-canvas');
          if (qrCanvas && window.WizBat.renderQRToCanvas) {
            qrCanvas.style.display = 'block';
            window.WizBat.renderQRToCanvas(qrCanvas, joinUrl, 200);
          }
        });
        wireHostSocket(bridge);
      };

      fetch('/api/host-info')
        .then((r) => (r.ok ? r.json() : null))
        .then((info) => {
          if (!info) {
            startStaticP2PHost();
            return;
          }
          this._isStaticP2P = false;
          const bestUrl = (info.urls && info.urls[0]) || info.localUrl || (location.origin + '/phone.html');
          this.phoneJoinUrl = bestUrl;
          if (this.ui.phoneUrlText) {
            this.ui.phoneUrlText.textContent = bestUrl;
          }
          const qrCanvas = document.getElementById('phone-qr-canvas');
          if (qrCanvas && window.WizBat.renderQRToCanvas && bestUrl) {
            qrCanvas.style.display = 'block';
            window.WizBat.renderQRToCanvas(qrCanvas, bestUrl, 200);
          }
          if (Array.isArray(info.phones)) {
            this.connectedPhones = info.phones;
            this.renderPhoneBadges();
          }
          connectLocalWS();
        })
        .catch(() => {
          startStaticP2PHost();
        });
    }

    sendHostWS(obj) {
      if (this.hostSocket && this.hostSocket.readyState === WebSocket.OPEN) {
        this.hostSocket.send(JSON.stringify(obj));
      }
    }

    syncSlotMode(slotIdx, mode) {
      if (slotIdx < 0 || slotIdx >= this.lobbySlots.length) return;
      this.lobbySlots[slotIdx].mode = mode;
      const pl = this.players.find((p) => p.id === slotIdx);
      if (pl) {
        pl.controlScheme = mode;
        pl.isBot = mode === 'bot';
      }
      if (this.state === 'FORGE' && window.WizBat.forge && Array.isArray(window.WizBat.forge.states)) {
        const st = window.WizBat.forge.states.find((s) => s.player && s.player.id === slotIdx);
        if (st) {
          if (mode === 'bot') {
            window.WizBat.forge.autoDraftForPlayer(st);
            st.phase = 'ready';
          } else if (st.phase === 'ready' && !st.pickedSpellId) {
            st.phase = st.expanded ? 'pick' : 'expand';
          }
          window.WizBat.forge.render();
        }
      }
    }

    reapplyConnectedPhones() {
      for (const ph of this.connectedPhones) {
        this.assignPhoneToSlot(ph.id, ph.slotIdx, ph.name, true);
      }
    }

    assignPhoneToSlot(phoneId, requestedSlotIdx, name, preferFreeOnly) {
      const mode = 'phone:' + phoneId;
      const safeName = name ? sanitizeName(name, 'Phone') : null;
      const existing = this.connectedPhones.find((p) => p.id === phoneId);
      if (existing && safeName) existing.name = safeName;

      // Check if already occupying a slot
      const currentIdx = this.lobbySlots.findIndex((s) => s.mode === mode);
      let targetIdx =
        typeof requestedSlotIdx === 'number' && requestedSlotIdx >= 0 && requestedSlotIdx <= 3
          ? requestedSlotIdx
          : -1;

      if (targetIdx >= 0 && preferFreeOnly) {
        const curMode = this.lobbySlots[targetIdx].mode;
        const blockedByOtherHuman =
          curMode !== mode &&
          (curMode.startsWith('phone:') || curMode.startsWith('pad') || curMode === 'kb1');
        if (blockedByOtherHuman) {
          targetIdx = -1;
        }
      }

      if (targetIdx < 0) {
        if (currentIdx >= 0) {
          targetIdx = currentIdx;
        } else {
          targetIdx = this.lobbySlots.findIndex((s) => s.mode === 'off' || s.mode === 'bot');
          if (targetIdx < 0) targetIdx = this.lobbySlots.findIndex((s) => !s.mode.startsWith('phone:'));
          if (targetIdx < 0) targetIdx = 3;
        }
      }

      this.lobbySlots.forEach((s, i) => {
        if (i !== targetIdx && s.mode === mode) this.syncSlotMode(i, 'bot');
      });
      this.syncSlotMode(targetIdx, mode);

      if (existing) existing.slotIdx = targetIdx;
      this.sendHostWS({ type: 'assign_slot', phoneId, slotIdx: targetIdx });
      this.renderLobbySlots();
      this.renderPhoneBadges();
    }

    renderPhoneBadges() {
      if (!this.ui.phoneBadges) return;
      if (this.connectedPhones.length === 0) {
        this.ui.phoneBadges.innerHTML = '<span class="couch-empty">No phones joined yet</span>';
        return;
      }
      this.ui.phoneBadges.innerHTML = this.connectedPhones
        .map((ph) => {
          const slotIdx = this.lobbySlots.findIndex((s) => s.mode === 'phone:' + ph.id);
          const tag = slotIdx >= 0 ? `P${slotIdx + 1}` : 'Wait';
          return `<span class="phone-badge">📱 ${tag}: ${escapeHtml(ph.name || 'Phone')}</span>`;
        })
        .join('');
    }

    getForgeHintForPlayer(playerIdx) {
      if (this.state !== 'FORGE' || !window.WizBat.forge || !Array.isArray(window.WizBat.forge.states)) {
        return '';
      }
      const st = window.WizBat.forge.states.find((s) => s.player && s.player.id === playerIdx);
      if (!st) return '';
      if (st.phase === 'expand') return '1. +ATTACK SLOT or +MOD SLOT';
      if (st.phase === 'pick') return `2. PICK ${st.expandChoice === 'mod' ? 'MOD' : 'ATTACK'}`;
      if (st.phase === 'slot') return 'CHOOSE SLOT TO REPLACE';
      if (st.phase === 'trait') return '3. PICK BAT TRAIT';
      if (st.phase === 'arrange') return 'READY OR TUNE';
      return 'READY! Waiting for others...';
    }

    handlePhoneCommand(phoneId, slotIdx, cmd) {
      if (!cmd || !cmd.action) return;
      const act = cmd.action;

      if (act === 'start_match' && this.state === 'LOBBY') {
        this.reapplyConnectedPhones();
        this.startMatch();
        this.broadcastPhoneHud(performance.now(), true);
        return;
      }
      if (act === 'rematch' && this.state === 'MATCH_END') {
        this.reapplyConnectedPhones();
        this.startMatch();
        this.broadcastPhoneHud(performance.now(), true);
        return;
      }
      if (act === 'to_lobby' && this.state === 'MATCH_END') {
        this.returnToLobby();
        this.broadcastPhoneHud(performance.now(), true);
        return;
      }
      if (act === 'cycle_slot' && this.state === 'LOBBY') {
        const idx = typeof cmd.slotIdx === 'number' ? cmd.slotIdx : -1;
        if (idx >= 0 && idx < this.lobbySlots.length && !this.lobbySlots[idx].mode.startsWith('phone:')) {
          this.lobbySlots[idx].mode = this.lobbySlots[idx].mode === 'bot' ? 'off' : 'bot';
          window.WizBat.sound.playCraftClick();
          this.renderLobbySlots();
          this.broadcastPhoneHud(performance.now(), true);
        }
        return;
      }
      if (act === 'cycle_build' && this.state === 'LOBBY') {
        const idx = typeof cmd.slotIdx === 'number' ? cmd.slotIdx : slotIdx;
        if (idx >= 0 && idx < this.lobbySlots.length) {
          this.cycleSlotArchetype(idx);
          this.broadcastPhoneHud(performance.now(), true);
        }
        return;
      }
      if (act === 'cycle_hat' && this.state === 'LOBBY') {
        const idx = typeof cmd.slotIdx === 'number' ? cmd.slotIdx : slotIdx;
        if (idx >= 0 && idx < this.lobbySlots.length) {
          this.cycleSlotHat(idx);
          this.broadcastPhoneHud(performance.now(), true);
        }
        return;
      }
      if (act === 'emote') {
        const pl = this.players.find((p) => p.id === slotIdx);
        if (pl) this.triggerEmote(pl);
        return;
      }
      if (act === 'forge_chat' && typeof cmd.text === 'string') {
        const pl = this.players.find((p) => p.id === slotIdx);
        const slot = this.lobbySlots[slotIdx];
        const sender = pl ? pl.name : (slot ? slot.name : `P${slotIdx + 1}`);
        const col = pl ? pl.color : (window.WizBat.PLAYER_PALETTES[slotIdx] ? window.WizBat.PLAYER_PALETTES[slotIdx].color : '#38bdf8');
        this.addForgeChat(sender, col, cmd.text);
        return;
      }

      if (this.state === 'FORGE' && window.WizBat.forge && window.WizBat.forge.active) {
        const forge = window.WizBat.forge;
        const st = forge.states.find((s) => s.player && s.player.id === slotIdx);
        if (!st) return;

        if (act === 'forge_launch_all') {
          // Vote-to-Ready: only ready up THIS player (round launches when ALL humans are ready)
          if (st.phase !== 'ready') {
            forge.autoDraftForPlayer(st);
            st.phase = 'ready';
            window.WizBat.sound.playPickup();
          }
          forge.render();
          forge.updateLaunchButtonLabel();
          this.broadcastPhoneHud(performance.now(), true);
          return;
        }

        if (act === 'forge_expand' && (cmd.bucket === 'attack' || cmd.bucket === 'mod')) {
          forge.chooseExpand(st, cmd.bucket);
          window.WizBat.sound.playPickup();
        } else if (act === 'forge_pick' && cmd.spellId && window.WizBat.SPELLS[cmd.spellId]) {
          forge.chooseDraftCard(st, cmd.spellId);
          window.WizBat.sound.playPickup();
        } else if (act === 'forge_skip' && (cmd.stat === 'hp' || cmd.stat === 'mana')) {
          forge.chooseSkipStat(st, cmd.stat);
          window.WizBat.sound.playPickup();
        } else if (act === 'forge_reroll') {
          forge.rerollDraft(st);
        } else if (act === 'forge_slot' && typeof cmd.idx === 'number') {
          const wand = st.player.mainWand;
          const b = st.holdingFromBench ? st.holdingFromBench.targetBucket : (st.expandChoice || 'attack');
          const arr = forge.getBucketArray(wand, b);
          const safeIdx = Math.max(0, Math.min(arr.length - 1, cmd.idx));
          if (st.holdingFromBench) {
            forge.placeSpellInBucket(st, b, safeIdx, st.holdingFromBench.spellId);
            st.holdingFromBench = null;
            st.phase = 'arrange';
          } else if (st.pickedSpellId) {
            forge.placeSpellInBucket(st, b, safeIdx, st.pickedSpellId);
            st.phase = st.pickedTraitId ? 'ready' : 'trait';
          }
          window.WizBat.sound.playPickup();
        } else if (act === 'forge_trait' && cmd.traitId && window.WizBat.TRAITS[cmd.traitId]) {
          if (!st.pickedTraitId) {
            st.pickedTraitId = cmd.traitId;
            st.player.addTrait(cmd.traitId);
            st.phase = 'ready';
            window.WizBat.sound.playPickup();
          }
        } else if (act === 'forge_toggle_mode') {
          forge.toggleFireMode(st);
        } else if (act === 'forge_autobest') {
          forge.autoBestForPlayer(st, true);
          window.WizBat.sound.playPickup();
        } else if (act === 'forge_ready') {
          if (st.phase === 'ready') {
            st.phase = 'arrange';
          } else {
            forge.autoDraftForPlayer(st);
            st.phase = 'ready';
          }
          window.WizBat.sound.playPickup();
        }
        forge.render();
        this.broadcastPhoneHud(performance.now(), true);
      }
    }

    broadcastPhoneFrame(now) {
      if (!this.hostSocket || this.hostSocket.readyState !== WebSocket.OPEN) return;
      if (this.connectedPhones.length === 0) return;
      if (this.state !== 'PLAYING' && this.state !== 'ROUND_END') return;
      if (now - this.lastFrameSync < 33) return;
      // Backpressure guard: skip frame if socket send buffer is backed up on Wi-Fi
      if (this.hostSocket.bufferedAmount > 32768) return;
      this.lastFrameSync = now;

      const arenas = window.WizBat.ARENAS;
      const arenaIdx = Math.max(0, arenas.indexOf(this.arena));
      const broken = [];
      const mov = [];
      for (let i = 0; i < this.platforms.length; i++) {
        const pl = this.platforms[i];
        if (pl.broken) broken.push(i);
        if (pl.moving) mov.push([i, Math.round(pl.x), Math.round(pl.y)]);
      }
      const deadProps = [];
      for (let i = 0; i < this.props.length; i++) {
        if (!this.props[i].alive) deadProps.push(i);
      }

      this.sendHostWS({
        type: 'frame_sync',
        seq: (this._frameSeq = (this._frameSeq || 0) + 1),
        a: arenaIdx,
        t: +this.elapsed.toFixed(2),
        rt: Math.max(0, Math.ceil(this.roundTimer)),
        cd: +Math.max(0, this.roundStartCountdown || 0).toFixed(2),
        rn: this.roundNumber,
        sd: this.suddenDeath ? Math.round(this.stormRadius) : 0,
        brk: broken,
        mov,
        dp: deadProps,
        p: this.players.map((p) => {
          const w = p.activeWand;
          const canFire = window.WizBat.wandEngine.canFireWand(w);
          return {
            id: p.id,
            n: p.name,
            c: p.color,
            x: Math.round(p.x),
            y: Math.round(p.y),
            vx: Math.round(p.vx),
            vy: Math.round(p.vy),
            aim: +p.aimAngle.toFixed(2),
            f: p.facing,
            wp: +p.wingPhase.toFixed(2),
            ht: +p.hatTilt.toFixed(2),
            hs: p.hatStyle || 'pointy',
            em: p.emoteTimer > 0 ? p.emoteText : '',
            hp: Math.ceil(p.hp),
            mhp: Math.ceil(p.maxHp),
            al: p.alive ? 1 : 0,
            bot: p.isBot ? 1 : 0,
            lv: isFinite(p.lives) ? p.lives : 99,
            par: +(p.parryTimer || 0).toFixed(2),
            pcd: +(p.parryCooldown || 0).toFixed(2),
            pmd: +(p.parryMaxCooldown || 3.4).toFixed(2),
            shm: p.mods && p.mods.shieldReflect ? 'reflect' : p.mods && p.mods.shieldParry ? 'parry' : p.mods && p.mods.shieldManaAbsorb > 0 ? 'mana' : 'block',
            da: p.dashTimer > 0 ? (p.mods && p.mods.dashBlock ? 'block' : p.mods && p.mods.dashIframe ? 'iframe' : p.mods && p.mods.dashDamage > 0 ? 'dmg' : 'std') : '',
            ddx: +p.dashDirX.toFixed(2),
            ddy: +p.dashDirY.toFixed(2),
            chg: p.isCharging ? +p.chargeTime.toFixed(2) : 0,
            gl: p.mods && p.mods.canGlide ? 1 : 0,
            ch: p.activeSlot === 'chaos' ? 1 : 0,
            wc: w ? w.color || p.color : p.color,
            rdy: canFire && w.rechargeTimer <= 0 && w.castTimer <= 0 ? 1 : 0,
            mr: w ? +(w.isChaos ? (w.charges / (w.maxCharges || 1)) : (w.mana / w.manaMax)).toFixed(2) : 1
          };
        }),
        pr: this.projectiles.map((pr) => {
          const o = {
            x: Math.round(pr.x),
            y: Math.round(pr.y),
            vx: Math.round(pr.vx),
            vy: Math.round(pr.vy),
            r: +pr.radius.toFixed(1),
            c: pr.color,
            sid: pr.spell ? pr.spell.id : 'spark_bolt'
          };
          if (pr.angle) o.ang = +pr.angle.toFixed(2);
          if (pr.parried) o.pa = 1;
          if (pr.blackHole) o.bh = 1;
          if (pr.shieldWall) o.sw = 1;
          if (pr.proximityMine) { o.pm = 1; o.age = +pr.age.toFixed(2); }
          if (pr.swapPlaces) o.sp = 1;
          if (pr.gravityPulse) o.gp = 1;
          if (pr.shrinkHex) o.sx = 1;
          if (pr.meleeCleave || pr.meleeShape) {
            o.mc = pr.meleeCleave ? 1 : 0;
            if (pr.meleeShape) o.ms = pr.meleeShape;
            o.sd = pr.swingDir || 1;
            o.sa = pr.startAngle !== undefined ? +pr.startAngle.toFixed(2) : 0;
            o.ba = pr.bladeAngle !== undefined ? +pr.bladeAngle.toFixed(2) : 0;
            o.br = Math.round(pr.bladeReach || pr.curReach || 0);
            o.cr = Math.round(pr.curReach || pr.meleeReach || 0);
            o.ax = pr.anchorX !== undefined ? Math.round(pr.anchorX) : o.x;
            o.ay = pr.anchorY !== undefined ? Math.round(pr.anchorY) : o.y;
            o.age = +pr.age.toFixed(2);
            o.ml = +pr.maxLife.toFixed(2);
          }
          if (pr.trail && pr.trail.length > 1) {
            o.tr = pr.trail.slice(-3).map((pt) => [Math.round(pt.x), Math.round(pt.y)]);
          }
          return o;
        }),
        ex: this.explosions.map((e) => [Math.round(e.x), Math.round(e.y), Math.round(e.radius), e.color, +e.life.toFixed(2), +e.maxLife.toFixed(2)]),
        lb: this.lightningBolts.map((b) => [Math.round(b.x1), Math.round(b.y1), Math.round(b.x2), Math.round(b.y2), +b.life.toFixed(2), +b.maxLife.toFixed(2)]),
        ac: this.acidClouds.map((c) => [Math.round(c.x), Math.round(c.y), Math.round(c.radius), c.color, +c.life.toFixed(2)]),
        em: this.embers.slice(-24).map((e) => [Math.round(e.x), Math.round(e.y), +e.radius.toFixed(1), +e.life.toFixed(2)]),
        gw: this.groundWands.map((g) => [Math.round(g.x), Math.round(g.y), g.wand.color, g.wand.name, g.wand.charges || g.wand.maxCharges || 3]),
        wt: this.wandTelegraphs.map((w) => [Math.round(w.x), Math.round(w.y), w.wand.color, +w.timer.toFixed(2)]),
        dc: this.decoys.map((d) => [Math.round(d.x), Math.round(d.y), d.facing, d.color, +d.phase.toFixed(2)])
      });
    }

    broadcastPhoneHud(now, force = false) {
      if (!this.hostSocket || this.hostSocket.readyState !== WebSocket.OPEN) return;
      if (this.connectedPhones.length === 0) return;
      if (!force && now - this.lastHudSync < 90) return;
      this.lastHudSync = now;

      let mappedState = this.state;
      if (mappedState === 'ROUND_END') mappedState = 'PLAYING';
      if (mappedState === 'MATCH_END') mappedState = 'VICTORY';

      const kits = window.WizBat.STARTER_KITS || [];
      const lobbyPayload =
        this.state === 'LOBBY'
          ? this.lobbySlots.map((s, idx) => {
              const kit = kits.find((k) => k.id === s.archetype) || kits[idx % kits.length] || {};
              const info = window.WizBat.getStarterKitInfo ? window.WizBat.getStarterKitInfo(kit.id || idx) : null;
              return {
                idx,
                name: s.name,
                mode: s.mode,
                modeLabel: this.getModeLabel(s.mode),
                archetype: s.archetype,
                buildTitle: kit.title || 'Spark',
                buildIcon: kit.icon || '⚡',
                buildColor: kit.color || '#38bdf8',
                hatStyle: s.hatStyle || 'pointy',
                starterTrait: info && info.trait ? `${info.trait.icon} ${info.trait.name}` : '',
                starterStats: info ? `${info.hp}HP • ${info.manaMax}MP` : ''
              };
            })
          : null;

      let forgeBySlot = null;
      if (this.state === 'FORGE' && window.WizBat.forge && window.WizBat.forge.active) {
        const SPELLS = window.WizBat.SPELLS;
        const TRAITS = window.WizBat.TRAITS;
        const getRarity = window.WizBat.getSpellRarity || (() => 'common');
        forgeBySlot = {};
        for (const st of window.WizBat.forge.states) {
          const pl = st.player;
          if (!pl) continue;
          const w = pl.mainWand;
          const mapSlot = (id) => {
            const sp = id && SPELLS[id];
            return sp ? { id: sp.id, short: sp.short, icon: sp.icon, color: sp.color, rarity: getRarity(sp) } : null;
          };
          const sim = window.WizBat.wandEngine.analyzeWand(w);
          const votes = window.WizBat.forge.getReadyVoteCounts ? window.WizBat.forge.getReadyVoteCounts() : { readyHumans: 0, totalHumans: 1 };
          forgeBySlot[pl.id] = {
            phase: st.phase,
            timer: Math.max(0, Math.ceil(window.WizBat.forge.timer)),
            readyVotes: { ready: votes.readyHumans, total: votes.totalHumans },
            rerollsLeft: st.rerollsLeft || 0,
            isUnderdog: !!st.isUnderdog,
            synergies: window.WizBat.forge.detectWandSynergies ? window.WizBat.forge.detectWandSynergies(w) : [],
            expandChoice: st.expandChoice,
            atkLen: (w.attackSlots || []).length,
            modLen: (w.modSlots || []).length,
            fireMode: w.fireMode || 'single',
            attackSlots: (w.attackSlots || []).map(mapSlot),
            modSlots: (w.modSlots || []).map(mapSlot),
            choices: (st.choices || []).map((cid) => {
              const sp = SPELLS[cid];
              return sp
                ? {
                    id: sp.id,
                    name: sp.name,
                    icon: sp.icon,
                    color: sp.color,
                    mana: sp.mana,
                    rarity: getRarity(sp),
                    desc: sp.desc
                  }
                : null;
            }).filter(Boolean),
            skipBonus: window.WizBat.forge.getSkipBoostPreview(pl),
            traitChoices: (st.traitChoices || []).map((tid) => {
              const tr = TRAITS[tid];
              return tr ? { id: tr.id, name: tr.name, icon: tr.icon, color: tr.color, tag: tr.tag, desc: tr.desc } : null;
            }).filter(Boolean),
            summary: sim ? sim.summary : ''
          };
        }
      }

      const victoryPayload =
        this.state === 'MATCH_END'
          ? {
              winnerName: this.ui.victoryWinner ? this.ui.victoryWinner.textContent : 'MATCH OVER',
              winnerColor: this.ui.victoryWinner ? this.ui.victoryWinner.style.color : '#fbbf24',
              awards: this.computeMatchAwards(),
              standings: this.players
                .slice()
                .sort((a, b) => b.roundWins - a.roundWins || b.totalKills - a.totalKills)
                .map((p) => ({ name: p.name, color: p.color, roundWins: p.roundWins, totalKills: p.totalKills, isBot: p.isBot }))
            }
          : null;

      const playersPayload =
        this.state === 'LOBBY'
          ? this.lobbySlots.map((s, idx) => ({
              slotIdx: idx,
              name: s.name,
              hp: 100,
              maxHp: 100,
              mana: 100,
              maxMana: 100,
              shieldCd: 0,
              activeWandName: 'Ready in Lobby',
              chargeSpell: false,
              forgeHint: 'Set builds & hit START MATCH'
            }))
          : this.players.map((p) => ({
              slotIdx: p.id,
              name: p.name,
              color: p.color,
              alive: p.alive,
              hp: p.hp,
              maxHp: p.maxHp,
              mana: p.mainWand ? p.mainWand.mana : 0,
              maxMana: p.mainWand ? p.mainWand.manaMax : 100,
              shieldCd: p.parryCooldown || 0,
              activeWandName: p.activeSlot === 'chaos' && p.chaosWand ? `${p.chaosWand.name} (${p.chaosWand.charges}/${p.chaosWand.maxCharges})` : 'Main Wand',
              fireMode: p.mainWand ? (p.mainWand.fireMode || 'single') : 'single',
              attackCount:
                p.mainWand && Array.isArray(p.mainWand.attackSlots)
                  ? p.mainWand.attackSlots.filter(Boolean).length
                  : 1,
              chargeSpell: p.activeWand ? window.WizBat.wandEngine.nextBlockIsCharge(p.activeWand) : false,
              forgeHint: this.getForgeHintForPlayer(p.id),
              evt: (() => { const e = p._pendingPhoneEvt || null; p._pendingPhoneEvt = null; return e; })()
            }));

      this.sendHostWS({
        type: 'hud_sync',
        gameState: mappedState,
        round: this.roundNumber,
        arenaName: this.arena ? this.arena.name : '',
        lobbySlots: lobbyPayload,
        forgeBySlot,
        forgeChat: (this.forgeChat || []).slice(-12),
        victory: victoryPayload,
        players: playersPayload
      });
    }

    pollLobbyGamepads() {
      const pads = window.WizBat.input.getConnectedGamepads();
      if (this.ui.padCountBadge && pads.length !== this.lastPadCount) {
        this.lastPadCount = pads.length;
        this.ui.padCountBadge.textContent =
          pads.length > 0
            ? `🎮 Controllers Connected: ${pads.length} (Press A/Start to Join, B to Leave)`
            : '🎮 Controllers: 0 detected (plug in & press A/Start)';
      }

      for (const pad of pads) {
        const scheme = 'pad' + pad.index;
        const pressedA = pad.buttons[0] && pad.buttons[0].pressed;
        const pressedStart = pad.buttons[9] && pad.buttons[9].pressed;
        const pressedB = pad.buttons[1] && pad.buttons[1].pressed;
        const pressedBack = pad.buttons[8] && pad.buttons[8].pressed;
        if (pressedA || pressedStart) {
          const already = this.lobbySlots.some((s) => s.mode === scheme);
          if (!already) {
            const target = this.lobbySlots.find((s) => s.mode === 'off' || s.mode === 'bot');
            if (target) {
              target.mode = scheme;
              window.WizBat.sound.playPickup();
              this.renderLobbySlots();
            }
          }
        } else if (pressedB || pressedBack) {
          const slot = this.lobbySlots.find((s) => s.mode === scheme);
          if (slot) {
            slot.mode = 'bot';
            window.WizBat.sound.playCraftClick();
            this.renderLobbySlots();
          }
        }
      }
    }

    updateMovingPlatforms() {
      for (const plat of this.platforms) {
        if (!plat.moving || plat.broken) {
          plat.dx = 0;
          plat.dy = 0;
          continue;
        }
        const prevX = plat.x;
        const prevY = plat.y;
        const m = plat.moving;
        const offset = Math.sin(this.elapsed * m.speed + (m.phase || 0)) * m.range;
        if (m.axis === 'x') plat.x = plat.baseX + offset;
        else plat.y = plat.baseY + offset;
        plat.dx = plat.x - prevX;
        plat.dy = plat.y - prevY;
      }
    }

    updateCamera(dt) {
      const alive = this.players.filter((p) => p.alive);
      if (alive.length === 0) return;

      let targetZoom = 1.0;
      let targetX = WORLD_W * 0.5;
      let targetY = WORLD_H * 0.5;

      const isPhoneFollow = !!(this.isMobile || window.__WIZBAT_IS_PHONE__);
      const localHuman = isPhoneFollow ? (alive.find((p) => !p.isBot) || alive[0]) : null;

      if (isPhoneFollow && localHuman) {
        // Personal smooth follow-cam for phones: keeps your bat large & readable,
        // gently pulling back as enemies get closer.
        let nearestDist = 900;
        for (const p of alive) {
          if (p.id === localHuman.id) continue;
          const d = Math.hypot(p.x - localHuman.x, p.y - localHuman.y);
          if (d < nearestDist) nearestDist = d;
        }
        const closeFactor = Math.max(0, Math.min(1, (nearestDist - 180) / 560));
        targetZoom = 1.48 + closeFactor * 0.44;
        targetX = localHuman.x + (localHuman.vx || 0) * 0.14;
        targetY = localHuman.y + (localHuman.vy || 0) * 0.08 - 18;
      } else {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const p of alive) {
          minX = Math.min(minX, p.x);
          maxX = Math.max(maxX, p.x);
          minY = Math.min(minY, p.y);
          maxY = Math.max(maxY, p.y);
        }

        const padX = 420;
        const padY = 270;
        const spanX = Math.max(920, maxX - minX + padX * 2);
        const spanY = Math.max(540, maxY - minY + padY * 2);

        targetZoom = Math.max(1.0, Math.min(1.85, Math.min(WORLD_W / spanX, WORLD_H / spanY)));
        targetX = (minX + maxX) * 0.5;
        targetY = (minY + maxY) * 0.5;
      }

      const halfViewW = (WORLD_W * 0.5) / targetZoom;
      const halfViewH = (WORLD_H * 0.5) / targetZoom;
      targetX = Math.max(halfViewW, Math.min(WORLD_W - halfViewW, targetX));
      targetY = Math.max(halfViewH, Math.min(WORLD_H - halfViewH, targetY));

      // Cinematic Round-Start Intro: start zoomed in tightly on the player's bat and smoothly pull back to the play screen!
      if (this.roundStartCountdown > 0) {
        const focusBat = alive.find((p) => p.id === this.introFocusId) || alive.find((p) => !p.isBot) || alive[0];
        const totalDur = this.roundStartDuration || 2.6;
        const elapsedIntro = Math.max(0, totalDur - this.roundStartCountdown);
        // Hold tightly on bat for 0.45s, then smoothly ease-out back to full arena view
        const rawU = Math.max(0, Math.min(1, (elapsedIntro - 0.45) / Math.max(0.5, totalDur - 0.55)));
        const ease = 1 - Math.pow(1 - rawU, 2.4);
        const startZoom = 2.65;
        const curZoom = startZoom + (targetZoom - startZoom) * ease;
        let cx = focusBat.x + (targetX - focusBat.x) * ease;
        let cy = focusBat.y + (targetY - focusBat.y) * ease;
        const hw = (WORLD_W * 0.5) / curZoom;
        const hh = (WORLD_H * 0.5) / curZoom;
        cx = Math.max(hw, Math.min(WORLD_W - hw, cx));
        cy = Math.max(hh, Math.min(WORLD_H - hh, cy));
        this.camera.x = cx;
        this.camera.y = cy;
        this.camera.zoom = curZoom;
        return;
      }

      const smooth = Math.min(1, dt * 4.5);
      this.camera.x += (targetX - this.camera.x) * smooth;
      this.camera.y += (targetY - this.camera.y) * smooth;
      this.camera.zoom += (targetZoom - this.camera.zoom) * smooth;
    }

    updatePlaying(dt) {
      if (this.hitstop > 0) {
        this.hitstop -= dt;
        this.shake = Math.max(0, this.shake - dt * 28);
        return;
      }

      this.shake = Math.max(0, this.shake - dt * 32);
      this.updateMovingPlatforms();

      // Round start countdown freeze so every player can spot their bat before action begins
      if (this.roundStartCountdown > 0) {
        const prevSec = Math.ceil(this.roundStartCountdown);
        this.roundStartCountdown = Math.max(0, this.roundStartCountdown - dt);
        const nextSec = Math.ceil(this.roundStartCountdown);
        if (nextSec !== prevSec && nextSec > 0) {
          window.WizBat.sound.playCraftClick();
        }
        const allowMouseP1 = true;
        for (const p of this.players) {
          p.wingPhase += dt * 5;
          if (!p.isBot && p.alive) {
            const inp = window.WizBat.input.readPlayerInput(p.controlScheme, p, allowMouseP1);
            if (inp.aimAngle !== null && inp.aimAngle !== undefined) {
              p.aimAngle = inp.aimAngle;
              if (Math.cos(p.aimAngle) > 0.1) p.facing = 1;
              else if (Math.cos(p.aimAngle) < -0.1) p.facing = -1;
            }
          }
        }
        this.updateEffects(dt);
        this.updateCamera(dt);
        this.updateHUD();
        if (this.roundStartCountdown <= 0) {
          this.showBanner('FIGHT!', 0.9);
          window.WizBat.sound.playRoundStart();
        }
        return;
      }

      const isSandbox = this.settings.matchMode === 'sandbox';
      if (isSandbox && this.sandbox && this.sandbox.infiniteMana && this.players[0] && this.players[0].mainWand) {
        this.players[0].mainWand.mana = this.players[0].mainWand.manaMax;
      }

      // Round clock & Mid-Round Arena Event!
      if (!isSandbox && !this.suddenDeath) {
        this.roundTimer -= dt;
        if (!this.arenaEventTriggered && this.roundTimer <= 20 && this.settings.roundTime >= 30) {
          this.arenaEventTriggered = true;
          const roll = Math.random();
          if (roll < 0.34) {
            this.arenaEvent = { kind: 'mana_surge', timer: 9.0, label: '⚡ ARENA EVENT: 2x MANA SURGE!' };
            this.showBanner('⚡ ARENA EVENT: 2x MANA SURGE! (9s)', 2.0);
          } else if (roll < 0.67) {
            this.arenaEvent = { kind: 'low_grav', timer: 9.0, label: '🌬️ ARENA EVENT: ARCANE UPDRAFT!' };
            this.showBanner('🌬️ ARENA EVENT: ARCANE UPDRAFT! (9s)', 2.0);
          } else {
            this.arenaEvent = { kind: 'gilded_drop', timer: 4.0, label: '★ ARENA EVENT: GILDED WAND DROP!' };
            this.showBanner('★ ARENA EVENT: DOUBLE CHAOS WANDS!', 2.0);
            this.scheduleGroundWandDrop();
            this.scheduleGroundWandDrop();
          }
          window.WizBat.sound.playRoundStart();
        }
        if (this.roundTimer <= 0) {
          this.roundTimer = 0;
          this.evaluateRoundTimeout();
        }
      } else if (!isSandbox && this.settings.matchMode !== 'dm') {
        // Sudden Death Storm closes inward on Elimination rounds!
        this.stormRadius = Math.max(190, this.stormRadius - 72 * dt);
        this.stormTick -= dt;
        if (this.stormTick <= 0) {
          this.stormTick = 0.45;
          for (const pl of this.players) {
            if (!pl.alive) continue;
            if (Math.hypot(pl.x - WORLD_W * 0.5, pl.y - WORLD_H * 0.5) > this.stormRadius) {
              this.damagePlayer(pl, 14, null, 'Arcane Storm');
            }
          }
        }
      }

      // Contested Chaos Wand Sky-Drops
      if (this.settings.chaosWands !== 'off') {
        this.wandDropTimer -= dt;
        if (this.wandDropTimer <= 0) {
          this.scheduleGroundWandDrop();
          this.wandDropTimer = this.settings.chaosWands === 'mayhem' ? 6.5 : 11.5;
        }
      }

      for (let i = this.wandTelegraphs.length - 1; i >= 0; i--) {
        const wt = this.wandTelegraphs[i];
        wt.timer -= dt;
        if (wt.timer <= 0) {
          this.groundWands.push(new window.WizBat.GroundWand(wt.x, wt.y, wt.wand));
          this.spawnParticles(wt.x, wt.y, '#fbbf24', 24, 260, 4.5);
          this.addFloatingText(wt.x, wt.y - 26, '★ ' + wt.wand.name, '#fde047', 14);
          window.WizBat.sound.playPickup();
          this.wandTelegraphs.splice(i, 1);
        }
      }

      if (this.activeMutator) {
        if (this.activeMutator.id === 'low_grav') {
          for (const pl of this.players) {
            if (pl.alive && !pl.onGround) pl.vy -= 220 * dt;
          }
        } else if (this.activeMutator.id === 'super_mana') {
          for (const pl of this.players) {
            if (pl.alive && pl.mainWand) {
              pl.mainWand.mana = Math.min(pl.mainWand.manaMax, pl.mainWand.mana + pl.mainWand.manaRegen * dt);
            }
          }
        } else if (this.activeMutator.id === 'turbo_dash') {
          for (const pl of this.players) {
            if (pl.alive && pl.dashCooldown > 0) pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);
          }
        }
      }

      if (this.arenaEvent && this.arenaEvent.timer > 0) {
        this.arenaEvent.timer -= dt;
        if (this.arenaEvent.kind === 'mana_surge') {
          for (const pl of this.players) {
            if (pl.alive && pl.mainWand) {
              pl.mainWand.mana = Math.min(pl.mainWand.manaMax, pl.mainWand.mana + pl.mainWand.manaRegen * dt);
            }
          }
        } else if (this.arenaEvent.kind === 'low_grav') {
          for (const pl of this.players) {
            if (pl.alive && !pl.onGround) {
              pl.vy -= 260 * dt;
            }
          }
        }
        if (this.arenaEvent.timer <= 0) this.arenaEvent = null;
      }

      if (this.activeMutator) {
        if (this.activeMutator.id === 'low_grav') {
          for (const pl of this.players) {
            if (pl.alive && !pl.onGround) pl.vy -= 220 * dt;
          }
        } else if (this.activeMutator.id === 'super_mana') {
          for (const pl of this.players) {
            if (pl.alive && pl.mainWand) {
              pl.mainWand.mana = Math.min(pl.mainWand.manaMax, pl.mainWand.mana + pl.mainWand.manaRegen * dt);
            }
          }
        } else if (this.activeMutator.id === 'turbo_dash') {
          for (const pl of this.players) {
            if (pl.alive && pl.dashCooldown > 0) pl.dashCooldown = Math.max(0, pl.dashCooldown - dt);
          }
        }
      }

      if (this.arenaEvent && this.arenaEvent.timer > 0) {
        this.arenaEvent.timer -= dt;
        if (this.arenaEvent.kind === 'mana_surge') {
          for (const pl of this.players) {
            if (pl.alive && pl.mainWand) {
              pl.mainWand.mana = Math.min(pl.mainWand.manaMax, pl.mainWand.mana + pl.mainWand.manaRegen * dt);
            }
          }
        } else if (this.arenaEvent.kind === 'low_grav') {
          for (const pl of this.players) {
            if (pl.alive && !pl.onGround) {
              pl.vy -= 260 * dt;
            }
          }
        }
        if (this.arenaEvent.timer <= 0) this.arenaEvent = null;
      }

      const allowMouseP1 = true;

      for (const p of this.players) {
        if (p.emoteTimer > 0) p.emoteTimer = Math.max(0, p.emoteTimer - dt);
        this.updatePlayer(p, dt, allowMouseP1);
      }
      // Desktop P1 quick emotes on keys 1-4
      const p1 = this.players.find((pl) => pl.controlScheme === 'kb1');
      if (p1) {
        if (window.WizBat.input.wasKeyPressed('Digit1')) this.triggerEmote(p1, '😈');
        else if (window.WizBat.input.wasKeyPressed('Digit2')) this.triggerEmote(p1, '⚡');
        else if (window.WizBat.input.wasKeyPressed('Digit3')) this.triggerEmote(p1, '👑');
        else if (window.WizBat.input.wasKeyPressed('Digit4')) this.triggerEmote(p1, '💀');
      }

      this.updateProjectiles(dt);
      this.updateDecoys(dt);
      this.updateAcidClouds(dt);
      this.resolveProjectileClashes();
      this.updateEmbers(dt);
      this.updateGroundWands(dt);
      this.updateProps(dt);
      this.updateEffects(dt);
      this.updateCamera(dt);
      this.updateHUD();
    }

    firePlayerWand(p, chargeFactor) {
      const wand = p.activeWand;
      const muzzleX = p.x + Math.cos(p.aimAngle) * 28;
      const muzzleY = p.y + Math.sin(p.aimAngle) * 28;
      const block = window.WizBat.wandEngine.tryFireWand(
        wand,
        p,
        muzzleX,
        muzzleY,
        p.aimAngle,
        (entry, ox, oy, ang, cf) => this.spawnCompiledProjectile(p, entry, ox, oy, ang, cf),
        { chargeFactor }
      );

      if (!block) return null;

      if (p.stats) p.stats.shotsFired++;
      if (block && this.settings.matchMode === 'sandbox' && p.id === 0 && this.sandbox) {
        this.sandbox.shotsFired++;
      }

      if (block.recoil !== 0) {
        const rm = (p.mods.recoilMult || 1) * (1 + chargeFactor * 0.35);
        p.vx -= Math.cos(p.aimAngle) * block.recoil * rm;
        p.vy -= Math.sin(p.aimAngle) * block.recoil * 0.85 * rm;
      }
      for (const s of block.playedSounds) {
        window.WizBat.sound.playShoot(s);
      }
      if (chargeFactor >= 0.7 || block.recoil >= 140) {
        this.shake = Math.max(this.shake, 5.5);
      }

      if (wand.isChaos && wand.charges <= 0) {
        this.addFloatingText(p.x, p.y - 30, 'Chaos Wand Spent!', '#fbbf24', 12);
        this.spawnParticles(p.x, p.y, '#fbbf24', 14, 180, 3.5);
        p.chaosWand = null;
        p.activeSlot = 'main';
      }
      return block;
    }

    resolveAutoAimAngle(p, moveX, moveY, manualAngle = null) {
      const hasManual = manualAngle !== null && manualAngle !== undefined;
      const hasDir = !hasManual && (Math.abs(moveX) > 0.22 || Math.abs(moveY) > 0.22);
      const refAngle = hasManual
        ? manualAngle
        : hasDir
        ? Math.round(Math.atan2(moveY, moveX) / (Math.PI / 4)) * (Math.PI / 4)
        : p.facing === 1
        ? 0
        : Math.PI;

      const blockedFn = window.WizBat.isSegmentBlocked;
      const minCos = hasManual ? 0.72 : hasDir ? 0.15 : -1;
      const maxRange = hasManual ? 720 : 680;
      let bestTarget = null;
      let bestScore = Infinity;

      for (const other of this.players) {
        if (!other.alive || other.id === p.id) continue;
        const dx = other.x - p.x;
        const dy = other.y - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > maxRange) continue;
        if (blockedFn && blockedFn(p.x, p.y, other.x, other.y, this.platforms)) continue;

        const angTo = Math.atan2(dy, dx);
        const align = Math.cos(angTo - refAngle);
        if (align < minCos) continue;

        const score = hasManual ? dist * (1.28 - align * 0.45) : dist - align * 170;
        if (score < bestScore) {
          bestScore = score;
          bestTarget = angTo;
        }
      }

      return bestTarget !== null ? bestTarget : refAngle;
    }

    updatePlayer(p, dt, allowMouseP1) {
      for (let i = p.afterimages.length - 1; i >= 0; i--) {
        p.afterimages[i].alpha -= dt * 5;
        if (p.afterimages[i].alpha <= 0) p.afterimages.splice(i, 1);
      }

      if (!p.alive) {
        if (p.lives > 0) {
          p.respawnTimer -= dt;
          if (p.respawnTimer <= 0) {
            const bestSpawn = this.pickSafestSpawn();
            p.spawnAt(bestSpawn.x, bestSpawn.y);
            this.spawnParticles(p.x, p.y, p.color, 18, 220, 4);
          }
        }
        return;
      }

      if (p.invulnTimer > 0) p.invulnTimer -= dt;
      if (p.hurtFlash > 0) p.hurtFlash -= dt;
      if (p.stunTimer > 0) p.stunTimer -= dt;
      if (p.dashCooldown > 0) p.dashCooldown -= dt;
      if (p.dropThroughTimer > 0) p.dropThroughTimer -= dt;
      if (p.parryTimer > 0) p.parryTimer -= dt;
      if (p.parryCooldown > 0) p.parryCooldown -= dt;
      if (p.parryImmuneTimer > 0) p.parryImmuneTimer -= dt;
      if (p.portalCooldown > 0) p.portalCooldown -= dt;
      if (p.slamGraceTimer > 0) p.slamGraceTimer -= dt;
      if (p.shrinkTimer > 0) {
        p.shrinkTimer = Math.max(0, p.shrinkTimer - dt);
        p.radius = p.shrinkTimer > 0 ? 10 : 16;
      } else {
        p.radius = 16;
      }
      if (p.zeroGTimer > 0) p.zeroGTimer = Math.max(0, p.zeroGTimer - dt);
      if (p.chillTimer > 0) p.chillTimer = Math.max(0, p.chillTimer - dt);

      // Elemental Burn DoT
      if (p.burnTimer > 0) {
        p.burnTimer = Math.max(0, p.burnTimer - dt);
        p.burnTick -= dt;
        if (Math.random() < 0.35) {
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * 18,
            y: p.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 30,
            vy: -65 - Math.random() * 45,
            color: '#f97316',
            size: 3.2,
            life: 0.3,
            maxLife: 0.3
          });
        }
        if (p.burnTick <= 0) {
          p.burnTick = 0.48;
          this.damagePlayer(p, 4, p.burnAttackerId, 'Burn');
        }
      }

      // Elemental Poison DoT
      if (p.poisonTimer > 0) {
        p.poisonTimer = Math.max(0, p.poisonTimer - dt);
        p.poisonTick -= dt;
        if (Math.random() < 0.25) {
          this.pushParticle({
            x: p.x + (Math.random() - 0.5) * 18,
            y: p.y + (Math.random() - 0.5) * 18,
            vx: (Math.random() - 0.5) * 20,
            vy: -35 - Math.random() * 25,
            color: '#84cc16',
            size: 3,
            life: 0.35,
            maxLife: 0.35
          });
        }
        if (p.poisonTick <= 0) {
          p.poisonTick = 0.55;
          this.damagePlayer(p, 3, p.poisonAttackerId, 'Poison');
        }
      }

      window.WizBat.wandEngine.updateWand(p.mainWand, dt);
      if (p.chaosWand) {
        window.WizBat.wandEngine.updateWand(p.chaosWand, dt);
      }

      const inp =
        p.isBot && this.settings.matchMode === 'sandbox' && this.sandbox && this.sandbox.dummyMode === 'stand'
          ? { moveX: 0, moveY: 0, aimAngle: null, jumpHeld: false, jumpPressed: false, shootHeld: false, shootPressed: false, shootReleased: false, dashPressed: false, parryPressed: false, swapPressed: false }
          : p.isBot
          ? p.computeBotInput(this, dt)
          : window.WizBat.input.readPlayerInput(p.controlScheme, p, allowMouseP1);

      if (inp.moveX > 0.15) p.facing = 1;
      else if (inp.moveX < -0.15) p.facing = -1;

      if (inp.autoAim) {
        p.aimAngle = this.resolveAutoAimAngle(p, inp.moveX, inp.moveY, null);
        if (Math.cos(p.aimAngle) > 0.1) p.facing = 1;
        else if (Math.cos(p.aimAngle) < -0.1) p.facing = -1;
      } else if (inp.aimAngle !== null && inp.aimAngle !== undefined) {
        p.aimAngle = inp.aimAssist
          ? this.resolveAutoAimAngle(p, inp.moveX, inp.moveY, inp.aimAngle)
          : inp.aimAngle;
        if (Math.cos(p.aimAngle) > 0.1) p.facing = 1;
        else if (Math.cos(p.aimAngle) < -0.1) p.facing = -1;
      } else {
        if (Math.abs(inp.moveX) > 0.1 || Math.abs(inp.moveY) > 0.1) {
          p.aimAngle = Math.atan2(inp.moveY, inp.moveX);
        } else {
          p.aimAngle = p.facing === 1 ? 0 : Math.PI;
        }
      }

      // Arcane Parry / Shield Ward (3.4s base cooldown prevents spamming; power-ups reduce CD!)
      if (inp.parryPressed && p.parryCooldown <= 0 && p.stunTimer <= 0) {
        p.isCharging = false;
        p.chargeTime = 0;
        p.parryTimer = 0.28 + (p.mods.parryWindowBonus || 0);
        const cd = 3.4 * (p.mods.parryCooldownMult || 1);
        p.parryMaxCooldown = cd;
        p.parryCooldown = cd;
        window.WizBat.sound.playWard();
        this.spawnParticles(p.x, p.y, '#fde047', 10, 140, 3);
      }

      // Swap wand or pick up nearby ground wand
      if (inp.swapPressed) {
        const picked = this.tryPickupGroundWand(p);
        if (!picked) {
          p.swapWand();
        }
      }

      // Single-press Fire Mode Toggle (Single cycle vs Simultaneous Volley)
      if (inp.toggleVolleyPressed && p.mainWand && p.mainWand.isBucketWand) {
        p.mainWand.fireMode = p.mainWand.fireMode === 'volley' ? 'single' : 'volley';
        p.mainWand.castIndex = 0;
        this.savePlayerFireMode(p);
        window.WizBat.sound.playCraftClick();
        const isVolley = p.mainWand.fireMode === 'volley';
        this.addFloatingText(
          p.x,
          p.y - 34,
          isVolley ? '✦ VOLLEY MODE' : '▶ SINGLE MODE',
          isVolley ? '#fde047' : '#38bdf8',
          13
        );
        this.updateHUD();
        this.broadcastPhoneHud(performance.now());
      }

      // Bat-Dash! Always dashes in the direction the wand is facing
      if (inp.dashPressed && p.dashCooldown <= 0 && p.stunTimer <= 0) {
        p.isCharging = false;
        p.chargeTime = 0;
        const dashDur = 0.14 * (p.mods.dashDurationMult || 1);
        p.dashTimer = dashDur;
        p.dashCooldown = 1.75 * (p.mods.dashCooldownMult || 1);
        p.dashHitIds.clear();
        if (p.mods.dashIframe) {
          p.invulnTimer = Math.max(p.invulnTimer, dashDur + 0.08);
        }
        p.dashDirX = Math.cos(p.aimAngle);
        p.dashDirY = Math.sin(p.aimAngle);
        window.WizBat.sound.playDash();
        const dashCol = p.mods.dashIframe ? '#c084fc' : p.mods.dashBlock ? '#22d3ee' : p.mods.dashDamage > 0 ? '#fb7185' : p.color;
        this.spawnParticles(p.x, p.y, dashCol, 10, 170, 3.5);
      }

      // Movement, Higher Jump (clears 2nd level cleanly), Wall-Jump & Hold-to-Glide Physics
      if (p.dashTimer > 0) {
        p.dashTimer -= dt;
        const dashSpd = 540 * (p.mods.dashSpeedMult || 1);
        p.vx = p.dashDirX * dashSpd;
        p.vy = p.dashDirY * dashSpd;
        p.afterimages.push({ x: p.x, y: p.y, alpha: 0.9 });

        if (p.mods.dashDamage > 0) {
          const dKb = p.mods.dashKnockbackBonus || 1;
          for (const other of this.players) {
            if (!other.alive || other.id === p.id || p.dashHitIds.has(other.id)) continue;
            if (Math.hypot(other.x - p.x, other.y - p.y) < p.radius + other.radius + 10) {
              p.dashHitIds.add(other.id);
              other.vx += p.dashDirX * 400 * dKb;
              other.vy += p.dashDirY * 300 * dKb - 105;
              other.slamGraceTimer = 0.55;
              if (p.mods.dashStun > 0) {
                other.stunTimer = Math.max(other.stunTimer, p.mods.dashStun);
              }
              this.spawnParticles(other.x, other.y, '#fb7185', 14, 240, 3.8);
              this.damagePlayer(other, p.mods.dashDamage, p.id, 'Dash Slam');
            }
          }
        }
      } else {
        const chargeSlow = p.isCharging ? 0.78 : 1;
        const chillSlow = p.chillTimer > 0 ? 0.62 : 1;
        const maxSpeed = 295 * (p.mods.moveSpeedMult || 1) * chargeSlow * chillSlow;
        const accel = p.onGround ? 2600 : 1950;
        if (p.stunTimer <= 0) {
          if (Math.abs(inp.moveX) > 0.1) {
            p.vx += inp.moveX * accel * dt;
            if (Math.abs(p.vx) > maxSpeed && Math.sign(p.vx) === Math.sign(inp.moveX)) {
              p.vx += (inp.moveX * maxSpeed - p.vx) * Math.min(1, dt * 7);
            }
          } else {
            const drag = p.onGround ? 15 : 5.0;
            p.vx -= p.vx * Math.min(1, drag * dt);
          }

          if (inp.moveY > 0.65 && p.onGround) {
            p.dropThroughTimer = 0.24;
            p.onGround = false;
            p.y += 4;
          }

          if (inp.jumpPressed && !(inp.moveY > 0.65 && p.onGround)) {
            if (p.onGround) {
              p.vy = -745;
              p.onGround = false;
              p.flapsLeft = p.maxFlaps;
              window.WizBat.sound.playFlap();
              this.spawnParticles(p.x, p.y + 12, '#cbd5e1', 5, 90, 2.5);
            } else if (p.onWall !== 0) {
              // Crisp Wall-Jump!
              p.vx = -p.onWall * 385;
              p.vy = -685;
              p.facing = -p.onWall;
              p.flapsLeft = Math.max(1, p.flapsLeft);
              window.WizBat.sound.playFlap();
              this.spawnParticles(p.x + p.onWall * 14, p.y, '#cbd5e1', 8, 150, 3);
            } else if (p.flapsLeft > 0) {
              // Responsive Double-Jump flap
              p.vy = -565;
              p.flapsLeft--;
              p.wingPhase = 0;
              window.WizBat.sound.playFlap();
              this.spawnParticles(p.x, p.y + 8, p.color, 6, 95, 2.5);
            }
          }
        }

        let inUpdraft = false;
        for (const ud of this.arena.updrafts || []) {
          if (p.x > ud.x && p.x < ud.x + ud.w && p.y > ud.y && p.y < ud.y + ud.h) {
            p.vy -= ud.force * dt;
            if (p.vy < -430) p.vy = -430;
            p.flapsLeft = p.maxFlaps;
            inUpdraft = true;
          }
        }

        // Wall-slide + Hold Down to Fast-Dive + Hold Jump to Glide Down!
        const wallSliding = !p.onGround && p.onWall !== 0 && p.vy > 0;
        const canWingGlide = !!p.mods.canGlide;
        const isDiving = !inUpdraft && !p.onGround && inp.moveY > 0.55 && p.stunTimer <= 0;
        if (isDiving) {
          p.dropThroughTimer = Math.max(p.dropThroughTimer, 0.08);
          if (p.vy > 480 && Math.random() < 0.25) {
            this.pushParticle({
              x: p.x + (Math.random() - 0.5) * 14,
              y: p.y - 10,
              vx: (Math.random() - 0.5) * 35,
              vy: -90,
              color: p.color,
              size: 2.3,
              life: 0.16,
              maxLife: 0.16
            });
          }
        }
        const isGlidingDown = !inUpdraft && !isDiving && inp.jumpHeld && p.vy > 0;
        let gravity = isDiving ? 2350 : (isGlidingDown ? (canWingGlide ? 365 : 520) : 1140);
        if (p.zeroGTimer > 0) gravity *= 0.22;
        p.vy += gravity * dt;
        const maxFall = p.zeroGTimer > 0 ? 340 : (isDiving ? 1150 : (wallSliding ? 145 : (isGlidingDown ? (canWingGlide ? 140 : 195) : 780)));
        if (p.vy > maxFall) p.vy = maxFall;
      }

      this.moveAndCollidePlayer(p, dt);

      // Portals
      if (p.portalCooldown <= 0 && this.arena.portals) {
        for (const pt of this.arena.portals) {
          if (Math.hypot(p.x - pt.x, p.y - pt.y) < 34) {
            const dest = this.arena.portals.find((o) => o.id === pt.targetId);
            if (dest) {
              this.spawnParticles(p.x, p.y, pt.color, 14, 180, 3.5);
              p.x = dest.x;
              p.y = dest.y;
              p.portalCooldown = 0.6;
              p.flapsLeft = p.maxFlaps;
              this.spawnParticles(dest.x, dest.y, dest.color, 16, 200, 3.5);
              window.WizBat.sound.playPortal();
              break;
            }
          }
        }
      }

      // Jump pads
      for (const jp of this.arena.jumpPads) {
        if (
          p.x + p.radius > jp.x &&
          p.x - p.radius < jp.x + jp.w &&
          p.y + p.radius >= jp.y - 4 &&
          p.y + p.radius <= jp.y + 18 &&
          p.vy >= -40
        ) {
          p.vy = -jp.power;
          p.onGround = false;
          p.flapsLeft = p.maxFlaps;
          window.WizBat.sound.playJumpPad();
          this.spawnParticles(jp.x + jp.w / 2, jp.y, '#38bdf8', 14, 240, 3.5);
        }
      }

      // Lethal Lava / Acid Hazards (50 dmg — huge environmental kill reward!)
      for (const hz of this.arena.hazards) {
        if (
          p.x + p.radius > hz.x &&
          p.x - p.radius < hz.x + hz.w &&
          p.y + p.radius > hz.y + 4
        ) {
          p.vy = -680;
          p.flapsLeft = p.maxFlaps;
          this.damagePlayer(p, 50, null, hz.kind === 'lava' ? 'Lava' : 'Acid');
          this.spawnParticles(p.x, hz.y, hz.kind === 'lava' ? '#fb923c' : '#84cc16', 18, 280, 4.5);
        }
      }

      if (!p.chaosWand) {
        this.tryPickupGroundWand(p);
      }

      // Single-Shot Power Wands & Crafted Wands use Mana as natural pacing!
      const wand = p.activeWand;

      if (p.stunTimer <= 0) {
        const nextIsCharge = window.WizBat.wandEngine.nextBlockIsCharge(wand);
        if (!nextIsCharge) {
          // Common & melee spells fire immediately on press and auto-repeat cleanly while held!
          p.isCharging = false;
          p.chargeTime = 0;
          if ((inp.shootPressed || inp.shootHeld) && window.WizBat.wandEngine.canFireWand(wand)) {
            this.firePlayerWand(p, 0);
          }
        } else {
          // Heavy / Sniper / Nuke charge spells build Focus Charge & unleash on release
          if (inp.shootPressed && window.WizBat.wandEngine.canFireWand(wand)) {
            p.isCharging = true;
            p.chargeTime = 0;
          }
          if (p.isCharging && inp.shootHeld) {
            p.chargeTime += dt * (p.mods.chargeSpeedMult || 1);
            if (p.chargeTime > 0.18 && Math.random() < 0.45) {
              const mx = p.x + Math.cos(p.aimAngle) * 30;
              const my = p.y + Math.sin(p.aimAngle) * 30;
              this.pushParticle({
                x: mx + (Math.random() - 0.5) * 14,
                y: my + (Math.random() - 0.5) * 14,
                vx: (mx - p.x) * 0.5,
                vy: (my - p.y) * 0.5,
                color: p.chargeTime >= 0.55 ? '#fde047' : p.color,
                size: 2.5,
                life: 0.18,
                maxLife: 0.18
              });
            }
          }
          if (p.isCharging && (inp.shootReleased || !inp.shootHeld)) {
            const cf = p.chargeTime < 0.16 ? 0 : Math.min(1, (p.chargeTime - 0.16) / 0.44);
            p.isCharging = false;
            p.chargeTime = 0;
            this.firePlayerWand(p, cf);
          } else if (!inp.shootHeld) {
            p.isCharging = false;
            p.chargeTime = 0;
          }
        }
      } else {
        p.isCharging = false;
        p.chargeTime = 0;
      }

      p.wingPhase += dt * (p.onGround ? 5 : 17);
      const targetTilt = Math.max(-0.45, Math.min(0.45, -p.vx / 750));
      p.hatTilt += (targetTilt - p.hatTilt) * Math.min(1, dt * 12);
    }

    moveAndCollidePlayer(p, dt) {
      const r = p.radius;
      p.onWall = 0;

      // X axis
      p.x += p.vx * dt;
      for (const plat of this.platforms) {
        if (plat.oneWay || plat.broken) continue;
        if (plat.ramp) {
          // Only block horizontally on the vertical back wall of a ramp when outside the slope side
          const atBackWall =
            plat.ramp === 'rise'
              ? p.vx < 0 && p.x + r > plat.x + plat.w - 6 && p.x - r < plat.x + plat.w && p.y + r > plat.y + 8 && p.y - r < plat.y + plat.h - 3
              : p.vx > 0 && p.x + r > plat.x && p.x - r < plat.x + 6 && p.y + r > plat.y + 8 && p.y - r < plat.y + plat.h - 3;
          if (!atBackWall) continue;
          if (plat.ramp === 'rise') {
            p.x = plat.x + plat.w + r;
            p.onWall = -1;
          } else {
            p.x = plat.x - r;
            p.onWall = 1;
          }
          p.vx = 0;
          continue;
        }
        if (
          p.x + r > plat.x &&
          p.x - r < plat.x + plat.w &&
          p.y + r > plat.y + 3 &&
          p.y - r < plat.y + plat.h - 3
        ) {
          const impactSpeed = Math.abs(p.vx);
          if (plat.bouncy) {
            p.vx = -Math.sign(p.vx || 1) * Math.max(540, impactSpeed * 1.15);
            p.x = p.vx > 0 ? plat.x + plat.w + r + 1 : plat.x - r - 1;
            window.WizBat.sound.playJumpPad();
            this.spawnParticles(p.x, p.y, '#22d3ee', 10, 200, 3.5);
          } else {
            if (p.vx > 0) {
              p.x = plat.x - r;
              p.onWall = 1;
            } else if (p.vx < 0) {
              p.x = plat.x + plat.w + r;
              p.onWall = -1;
            }

            if (p.slamGraceTimer > 0 && impactSpeed > 500) {
              p.slamGraceTimer = 0;
              p.stunTimer = Math.max(p.stunTimer, 0.25);
              p.vx = -p.vx * 0.35;
              this.shake = Math.max(this.shake, 8.5);
              window.WizBat.sound.playWallSlam();
              this.spawnParticles(p.x, p.y, '#cbd5e1', 14, 240, 4);
              const attacker = this.players.find((pl) => pl.id === p.lastAttackerId);
              const slamDmg = 12 + (attacker ? attacker.mods.wallSlamBonus || 0 : 0);
              this.addFloatingText(p.x, p.y - 30, 'WALL SLAM!', '#fb923c', 15);
              this.damagePlayer(p, slamDmg, p.lastAttackerId, 'Wall Slam');
            } else {
              p.vx = 0;
            }
          }
        }
      }

      // Check close wall proximity for smooth wall-jump even after vx zeroed
      if (!p.onGround && p.onWall === 0) {
        for (const plat of this.platforms) {
          if (plat.oneWay || plat.broken || plat.bouncy || plat.ramp) continue;
          if (p.y + r > plat.y + 4 && p.y - r < plat.y + plat.h - 4) {
            if (Math.abs(p.x + r - plat.x) <= 3) { p.onWall = 1; break; }
            if (Math.abs(p.x - r - (plat.x + plat.w)) <= 3) { p.onWall = -1; break; }
          }
        }
      }

      // Y axis + Sloped Ramp surface adhesion
      const prevBottom = p.y + r;
      p.y += p.vy * dt;
      p.onGround = false;

      for (const plat of this.platforms) {
        if (plat.broken) continue;
        if (p.x + r <= plat.x + 2 || p.x - r >= plat.x + plat.w - 2) continue;

        if (plat.ramp) {
          const surfY = window.WizBat.getRampSurfaceY(plat, p.x);
          if (p.vy >= -40 && prevBottom <= surfY + 24 && p.y + r >= surfY - 2 && p.y - r < plat.y + plat.h) {
            p.y = surfY - r;
            p.vy = 0;
            p.onGround = true;
            p.flapsLeft = p.maxFlaps;
          } else if (p.vy < 0 && prevBottom > plat.y + plat.h - 2 && p.y - r < plat.y + plat.h && p.y + r > surfY) {
            p.y = plat.y + plat.h + r;
            p.vy = 0;
          }
        } else if (plat.oneWay) {
          if (
            p.dropThroughTimer <= 0 &&
            p.vy >= 0 &&
            prevBottom <= plat.y + 10 &&
            p.y + r >= plat.y
          ) {
            p.y = plat.y - r;
            p.vy = 0;
            p.onGround = true;
            p.flapsLeft = p.maxFlaps;
            p.x += plat.dx || 0;
            p.y += plat.dy || 0;
          }
        } else {
          if (p.y + r > plat.y && p.y - r < plat.y + plat.h) {
            if (plat.bouncy) {
              const impact = Math.abs(p.vy);
              p.vy = (p.vy > 0 ? -1 : 1) * Math.max(580, impact * 1.12);
              p.y = p.vy < 0 ? plat.y - r - 1 : plat.y + plat.h + r + 1;
              p.flapsLeft = p.maxFlaps;
              window.WizBat.sound.playJumpPad();
              this.spawnParticles(p.x, p.y, '#22d3ee', 10, 200, 3.5);
            } else if (p.vy > 0) {
              p.y = plat.y - r;
              p.vy = 0;
              p.onGround = true;
              p.flapsLeft = p.maxFlaps;
              p.x += plat.dx || 0;
              p.y += plat.dy || 0;
            } else if (p.vy < 0) {
              p.y = plat.y + plat.h + r;
              p.vy = 0;
            }
          }
        }
      }

      const sidePad = this.arena && this.arena.openSides ? 10 : 38;
      const topPad = this.arena && this.arena.openSky ? 14 : 38;
      p.x = Math.max(sidePad + r, Math.min(WORLD_W - sidePad - r, p.x));
      if (p.y < topPad + r) {
        p.y = topPad + r;
        if (p.vy < 0) p.vy = 0;
      }

      // Open-bottom Abyssal Void ring-out / upward recovery burst!
      if (this.arena && this.arena.openBottom) {
        if (p.y + r >= WORLD_H - 6) {
          p.vy = -1040;
          p.flapsLeft = p.maxFlaps;
          p.y = WORLD_H - r - 14;
          this.spawnParticles(p.x, WORLD_H - 18, '#a855f7', 16, 300, 4.5);
          this.damagePlayer(p, 42, p.lastAttackerId, 'Abyss Void');
        }
      } else {
        p.y = Math.min(WORLD_H - r, p.y);
      }
    }

    damageDestructibleWall(plat, amount) {
      if (!plat.destructible || plat.broken) return;
      plat.hp -= amount;
      this.spawnParticles(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, '#94a3b8', 6, 140, 3);
      if (plat.hp <= 0) {
        plat.broken = true;
        this.shake = Math.max(this.shake, 7);
        window.WizBat.sound.playWallSlam();
        this.spawnParticles(plat.x + plat.w * 0.5, plat.y + plat.h * 0.5, '#cbd5e1', 24, 280, 5);
      }
    }

    tryPickupGroundWand(p) {
      for (let i = 0; i < this.groundWands.length; i++) {
        const gw = this.groundWands[i];
        if (Math.hypot(gw.x - p.x, gw.y - p.y) < 46) {
          p.equipChaosWand(gw.wand);
          this.groundWands.splice(i, 1);
          window.WizBat.sound.playPickup();
          this.spawnParticles(p.x, p.y, '#fbbf24', 18, 220, 4);
          this.addFloatingText(p.x, p.y - 34, '★ ' + gw.wand.name + '!', '#fde047', 14);
          return true;
        }
      }
      return false;
    }

    spawnCompiledProjectile(owner, entry, x, y, angle, chargeFactor = 0) {
      if (entry.spell && entry.spell.spawnDecoy) {
        this.decoys.push({
          ownerId: owner.id,
          color: owner.color,
          palette: owner.palette,
          x,
          y,
          vx: Math.cos(angle) * 210,
          vy: Math.sin(angle) * 160 - 60,
          radius: 15,
          hp: 24,
          life: 6.5,
          facing: Math.cos(angle) >= 0 ? 1 : -1,
          phase: Math.random() * Math.PI * 2
        });
        this.spawnParticles(x, y, '#67e8f9', 10, 140, 3);
        window.WizBat.sound.playPortal();
        return null;
      }

      if (this.projectiles.length >= 85) {
        this.projectiles.shift();
      }
      const isChaosShot = owner && owner.activeWand && owner.activeWand.isChaos;
      const chaosMult = isChaosShot && owner.activeWand.chaosDmgMult ? owner.activeWand.chaosDmgMult : 1;
      const proj = new window.WizBat.Projectile({
        ownerId: owner.id,
        ownerColor: owner.color,
        ownerMods: owner.mods,
        ownerShrunk: owner.shrinkTimer > 0,
        spell: entry.spell,
        mods: entry.mods,
        damageScale: (entry.damageScale || 1) * chaosMult,
        payload: entry.payload,
        triggerType: entry.triggerType || null,
        x,
        y,
        angle,
        chargeFactor
      });
      if (proj.meleeShape && window.WizBat.updateMeleePose) {
        window.WizBat.updateMeleePose(proj, owner.x, owner.y, 1, this.platforms);
      }
      this.projectiles.push(proj);
      return proj;
    }

    updateDecoys(dt) {
      for (let i = this.decoys.length - 1; i >= 0; i--) {
        const dc = this.decoys[i];
        dc.life -= dt;
        dc.phase += dt * 10;
        dc.x += dc.vx * dt;
        dc.y += (dc.vy + Math.sin(dc.phase) * 38) * dt;
        dc.vx *= Math.max(0, 1 - dt * 1.4);
        dc.vy *= Math.max(0, 1 - dt * 2.2);

        // Bounce softly off solid walls
        for (const plat of this.platforms) {
          if (plat.oneWay || plat.broken) continue;
          if (dc.x + dc.radius > plat.x && dc.x - dc.radius < plat.x + plat.w &&
              dc.y + dc.radius > plat.y && dc.y - dc.radius < plat.y + plat.h) {
            dc.vx = -dc.vx;
            dc.vy = -dc.vy;
            dc.x += dc.vx * dt * 2;
            dc.y += dc.vy * dt * 2;
            break;
          }
        }

        // Check enemy projectiles hitting the decoy!
        let popped = dc.life <= 0;
        for (let j = this.projectiles.length - 1; j >= 0; j--) {
          const pr = this.projectiles[j];
          if (pr.ownerId === dc.ownerId || pr.blackHole) continue;
          if (Math.hypot(pr.x - dc.x, pr.y - dc.y) < dc.radius + pr.radius + 8) {
            dc.hp -= pr.damage;
            this.spawnParticles(dc.x, dc.y, '#67e8f9', 8, 160, 3);
            if (!pr.pierceLeft) this.projectiles.splice(j, 1);
            if (dc.hp <= 0) {
              popped = true;
              this.spawnExplosion(dc.x, dc.y, 72, 22, dc.ownerId, '#67e8f9', 'Mirage Decoy');
              break;
            }
          }
        }

        if (popped) {
          this.spawnParticles(dc.x, dc.y, '#67e8f9', 14, 180, 3.5);
          this.decoys.splice(i, 1);
        }
      }
    }

    triggerPayload(proj, baseAngle, spawnX, spawnY) {
      if (proj.triggered || !proj.payload || proj.payload.length === 0) return;
      proj.triggered = true;
      const owner = this.players.find((pl) => pl.id === proj.ownerId);
      if (!owner) return;

      const sx = spawnX !== undefined ? spawnX : proj.x;
      const sy = spawnY !== undefined ? spawnY : proj.y;
      this.spawnParticles(sx, sy, '#fbbf24', 10, 180, 3);
      for (const entry of proj.payload) {
        const spreadRad = ((Math.random() - 0.5) * 2 * (entry.spreadDeg || 8) * Math.PI) / 180;
        const ang = baseAngle + (entry.angleOffset || 0) + spreadRad;
        const child = this.spawnCompiledProjectile(owner, entry, sx, sy, ang, proj.chargeFactor * 0.5);
        if (child && proj.immuneIds && proj.immuneIds.size > 0) {
          child.immuneIds = new Set(proj.immuneIds);
        }
        if (entry.spell.sound) window.WizBat.sound.playShoot(entry.spell.sound);
      }
    }

    // Skill-based Shot-Clashing + Melee Cleave + Barrier Orb Ward!
    resolveProjectileClashes() {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const a = this.projectiles[i];
        if (a.dead || a.blackHole || a.spell.id === 'chainsaw') continue;
        for (let j = i - 1; j >= 0; j--) {
          const b = this.projectiles[j];
          if (b.dead || b.blackHole || b.spell.id === 'chainsaw' || a.ownerId === b.ownerId) continue;

          const clashHit = a.meleeShape
            ? window.WizBat.doesMeleeHitCircle(a, b.x, b.y, b.radius + 6, this.platforms)
            : b.meleeShape
            ? window.WizBat.doesMeleeHitCircle(b, a.x, a.y, a.radius + 6, this.platforms)
            : Math.hypot(a.x - b.x, a.y - b.y) < a.radius + b.radius + 4;

          if (clashHit) {
            const cx = a.meleeShape ? b.x : b.meleeShape ? a.x : (a.x + b.x) * 0.5;
            const cy = a.meleeShape ? b.y : b.meleeShape ? a.y : (a.y + b.y) * 0.5;
            this.spawnParticles(cx, cy, '#fde047', 10, 200, 3.2);
            window.WizBat.sound.playCraftClick();

            // Barrier Orb absorbs incoming shots!
            if (a.shieldWall && !b.shieldWall) {
              b.dead = true;
              a.shieldHp--;
              if (a.shieldHp <= 0) a.dead = true;
              continue;
            }
            if (b.shieldWall && !a.shieldWall) {
              a.dead = true;
              b.shieldHp--;
              if (b.shieldHp <= 0) b.dead = true;
              continue;
            }

            // Melee Cleave cuts right through enemy projectiles!
            if (a.meleeCleave && !b.meleeCleave) {
              b.dead = true;
              continue;
            }
            if (b.meleeCleave && !a.meleeCleave) {
              a.dead = true;
              continue;
            }

            const heavyA = a.damage >= 28 || a.chargeFactor >= 0.7 || a.pierceLeft > 0;
            const heavyB = b.damage >= 28 || b.chargeFactor >= 0.7 || b.pierceLeft > 0;

            if (heavyA && !heavyB) {
              b.dead = true;
              a.damage = Math.max(6, Math.round(a.damage * 0.8));
            } else if (heavyB && !heavyA) {
              a.dead = true;
              b.damage = Math.max(6, Math.round(b.damage * 0.8));
            } else {
              a.dead = true;
              b.dead = true;
            }
            if (a.dead) break;
          }
        }
      }
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        if (this.projectiles[i].dead) this.projectiles.splice(i, 1);
      }
    }

    updateProjectiles(dt) {
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        pr.life -= dt;
        if (pr.portalCooldown > 0) pr.portalCooldown -= dt;

        for (const [k, v] of pr.hitCooldowns.entries()) {
          if (v - dt <= 0) pr.hitCooldowns.delete(k);
          else pr.hitCooldowns.set(k, v - dt);
        }

        if (pr.homing > 0 && pr.age > 0.04) {
          let target = null;
          let best = 560;
          for (const pl of this.players) {
            if (!pl.alive || pl.id === pr.ownerId) continue;
            const d = Math.hypot(pl.x - pr.x, pl.y - pr.y);
            if (d < best) { best = d; target = pl; }
          }
          if (target) {
            const desired = Math.atan2(target.y - pr.y, target.x - pr.x);
            const spd = Math.hypot(pr.vx, pr.vy) || pr.baseSpeed;
            const cur = Math.atan2(pr.vy, pr.vx);
            let diff = desired - cur;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            const maxTurn = (pr.homing / 110) * dt;
            const nextAng = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
            pr.vx = Math.cos(nextAng) * spd;
            pr.vy = Math.sin(nextAng) * spd;
          }
        }

        if (pr.boomerang && pr.age > 0.42) {
          const owner = this.players.find((pl) => pl.id === pr.ownerId);
          if (owner && owner.alive) {
            const dx = owner.x - pr.x;
            const dy = owner.y - pr.y;
            const d = Math.hypot(dx, dy) || 1;
            pr.vx += (dx / d) * 1450 * dt;
            pr.vy += (dy / d) * 1450 * dt;
          }
        }

        if (pr.spiral) {
          const spd = Math.hypot(pr.vx, pr.vy) || 300;
          const nx = -pr.vy / spd;
          const ny = pr.vx / spd;
          const wave = Math.sin(pr.age * 24) * 520;
          pr.vx += nx * wave * dt;
          pr.vy += ny * wave * dt;
        }

        if (pr.blackHole) {
          pr.bhTickTimer -= dt;
          for (const pl of this.players) {
            if (!pl.alive) continue;
            const dx = pr.x - pl.x;
            const dy = pr.y - pl.y;
            const d = Math.hypot(dx, dy);
            if (d > 8 && d < 280) {
              const pull = (1 - d / 280) * 1420;
              pl.vx += (dx / d) * pull * dt;
              pl.vy += (dy / d) * pull * dt;
              if (d < 46 && pr.bhTickTimer <= 0) {
                if (pl.id !== pr.ownerId || this.settings.selfDamage === 'noita') {
                  this.damagePlayer(pl, pr.damage, pr.ownerId, 'Black Hole');
                }
              }
            }
          }
          for (const other of this.projectiles) {
            if (other === pr || other.blackHole) continue;
            const dx = pr.x - other.x;
            const dy = pr.y - other.y;
            const d = Math.hypot(dx, dy);
            if (d > 10 && d < 240) {
              const pull = (1 - d / 240) * 1850;
              other.vx += (dx / d) * pull * dt;
              other.vy += (dy / d) * pull * dt;
            }
          }
          if (pr.bhTickTimer <= 0) pr.bhTickTimer = 0.25;
        }

        if (pr.fireTrail) {
          pr.fireTrailTimer -= dt;
          if (pr.fireTrailTimer <= 0) {
            pr.fireTrailTimer = 0.085;
            if (this.embers.length >= 28) this.embers.shift();
            this.embers.push({
              x: pr.x,
              y: pr.y,
              ownerId: pr.ownerId,
              radius: 7,
              life: 1.05,
              tick: 0
            });
          }
        }

        const prevX = pr.x;
        const prevY = pr.y;

        if (pr.meleeShape) {
          const owner = this.players.find((pl) => pl.id === pr.ownerId);
          if (!owner || !owner.alive) {
            pr.life = 0;
          } else {
            window.WizBat.updateMeleePose(pr, owner.x, owner.y, 1, this.platforms);
            if (pr.wallHitPlat) {
              const wallKey = 'wall_' + pr.wallHitPlat.x + '_' + pr.wallHitPlat.y;
              if (!pr.hitCooldowns.has(wallKey)) {
                pr.hitCooldowns.set(wallKey, 0.35);
                if (pr.wallHitPlat.destructible) {
                  this.damageDestructibleWall(pr.wallHitPlat, pr.damage);
                }
                const wx = pr.anchorX + Math.cos(pr.bladeAngle) * pr.bladeReach;
                const wy = pr.anchorY + Math.sin(pr.bladeAngle) * pr.bladeReach;
                this.spawnParticles(wx, wy, '#e2e8f0', 5, 130, 2.5);
              }
            }
          }
        } else {
          pr.vy += pr.gravity * dt;
          // Proximity Mines slow down and anchor in mid-air after 0.32s!
          if (pr.proximityMine) {
            if (pr.age > 0.32) {
              pr.vx *= Math.max(0, 1 - dt * 9);
              pr.vy *= Math.max(0, 1 - dt * 9);
              pr.vy -= pr.gravity * dt; // Hover in place once armed!
            }
          }
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
        }

        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 8) pr.trail.shift();

        if (pr.portalCooldown <= 0 && this.arena.portals) {
          for (const pt of this.arena.portals) {
            if (Math.hypot(pr.x - pt.x, pr.y - pt.y) < 30 + pr.radius) {
              const dest = this.arena.portals.find((o) => o.id === pt.targetId);
              if (dest) {
                this.spawnParticles(pr.x, pr.y, pt.color, 8, 140, 2.5);
                pr.x = dest.x;
                pr.y = dest.y;
                pr.trail = [{ x: pr.x, y: pr.y }];
                pr.portalCooldown = 0.35;
                this.spawnParticles(dest.x, dest.y, dest.color, 8, 140, 2.5);
                window.WizBat.sound.playPortal();
                break;
              }
            }
          }
        }

        let hitWall = false;
        if (pr.rampBounceCd > 0) pr.rampBounceCd -= dt;
        if (!pr.blackHole && !pr.meleeShape) {
          if (pr.x < -70 || pr.x > WORLD_W + 70 || pr.y < -90 || pr.y > WORLD_H + 70) {
            pr.dead = true;
            this.projectiles.splice(i, 1);
            continue;
          }
          for (const plat of this.platforms) {
            if (plat.oneWay || plat.broken) continue;
            if (plat.ramp && pr.rampBounceCd > 0) continue;
            const collided = plat.ramp
              ? window.WizBat.pointInsidePlatform(plat, pr.x, pr.y, pr.radius)
              : pr.x + pr.radius > plat.x &&
                pr.x - pr.radius < plat.x + plat.w &&
                pr.y + pr.radius > plat.y &&
                pr.y - pr.radius < plat.y + plat.h;
            if (collided) {
              if (plat.destructible) {
                this.damageDestructibleWall(plat, pr.damage);
              }

              const fromLeft = prevX + pr.radius <= plat.x + 5;
              const fromRight = prevX - pr.radius >= plat.x + plat.w - 5;
              const fromTop = prevY + pr.radius <= plat.y + 5;
              const fromBot = prevY - pr.radius >= plat.y + plat.h - 5;

              if (plat.bouncy || pr.bouncesLeft > 0) {
                if (!plat.bouncy) pr.bouncesLeft--;
                const mult = plat.bouncy ? 1.15 : pr.spell.bounceSpeedMult || 0.94;
                if (plat.ramp) {
                  // Handle flat vertical/bottom edges of a ramp separately from the sloped face
                  if (fromBot) {
                    pr.vy = Math.abs(pr.vy) * mult;
                    pr.y = plat.y + plat.h + pr.radius + 3;
                  } else if (fromLeft && plat.ramp === 'fall') {
                    pr.vx = -Math.abs(pr.vx) * mult;
                    pr.x = plat.x - pr.radius - 3;
                  } else if (fromRight && plat.ramp === 'rise') {
                    pr.vx = Math.abs(pr.vx) * mult;
                    pr.x = plat.x + plat.w + pr.radius + 3;
                  } else {
                    // Diagonal reflection along ramp slope normal & push cleanly outside ramp
                    const len = Math.hypot(plat.w, plat.h) || 1;
                    const nx = (plat.ramp === 'rise' ? -plat.h : plat.h) / len;
                    const ny = -plat.w / len;
                    const dot = pr.vx * nx + pr.vy * ny;
                    if (dot < 0) {
                      pr.vx = (pr.vx - 2 * dot * nx) * mult;
                      pr.vy = (pr.vy - 2 * dot * ny) * mult;
                    } else {
                      pr.vy = -Math.abs(pr.vy) * mult;
                    }
                    const surfY = window.WizBat.getRampSurfaceY(plat, Math.max(plat.x, Math.min(plat.x + plat.w, pr.x)));
                    pr.x = prevX + nx * 4;
                    pr.y = Math.min(prevY, surfY - pr.radius - 5);
                  }
                  pr.rampBounceCd = 0.045;
                } else if (fromLeft || fromRight) {
                  pr.vx = -pr.vx * mult;
                  pr.x = fromLeft ? plat.x - pr.radius - 1 : plat.x + plat.w + pr.radius + 1;
                } else if (fromTop || fromBot) {
                  pr.vy = -pr.vy * mult;
                  pr.y = fromTop ? plat.y - pr.radius - 1 : plat.y + plat.h + pr.radius + 1;
                } else {
                  pr.vx = -pr.vx * mult;
                  pr.vy = -pr.vy * mult;
                }
                this.spawnParticles(pr.x, pr.y, plat.bouncy ? '#22d3ee' : pr.color, 5, 130, 2.5);
                hitWall = false;
              } else {
                hitWall = true;
              }
              break;
            }
          }
        }

        if (!hitWall && !pr.dead) {
          for (const prop of this.props) {
            if (!prop.alive) continue;
            const propKey = 'prop_' + prop.x + '_' + prop.y;
            if (pr.meleeShape && pr.hitCooldowns.has(propKey)) continue;
            const propHit = pr.meleeShape
              ? window.WizBat.doesMeleeHitCircle(pr, prop.x, prop.y, prop.w * 0.5 + 4, this.platforms)
              : Math.abs(pr.x - prop.x) < prop.w / 2 + pr.radius &&
                Math.abs(pr.y - prop.y) < prop.h / 2 + pr.radius;
            if (propHit) {
              this.damageProp(prop, pr.damage, pr.ownerId);
              if (pr.meleeShape) {
                pr.hitCooldowns.set(propKey, 0.3);
              } else if (pr.pierceLeft > 0) {
                pr.pierceLeft--;
              } else {
                hitWall = true;
              }
              break;
            }
          }
        }

        let hitPlayer = false;
        let blockedByShield = false;
        let directHitId = null;
        if (!pr.dead && !pr.blackHole) {
          for (const pl of this.players) {
            if (!pl.alive) continue;
            if (pr.immuneIds && pr.immuneIds.has(pl.id)) continue;

            // I-Frame Dash phases cleanly through enemy projectiles & strikes
            if (pl.id !== pr.ownerId && pl.dashTimer > 0 && pl.invulnTimer > 0 && pl.mods && pl.mods.dashIframe) {
              continue;
            }

            // ARCANE SHIELD or BLOCK DASH: Block (default), Reflective Shield, Mana-Absorbing Shield, or Parry Shield!
            const shieldActive = pl.parryTimer > 0;
            const blockDashActive = !shieldActive && pl.dashTimer > 0 && pl.mods && pl.mods.dashBlock;
            if (pl.id !== pr.ownerId && (shieldActive || blockDashActive) && !pr.hitCooldowns.has(pl.id)) {
              const parryHit = pr.meleeShape
                ? window.WizBat.doesMeleeHitCircle(pr, pl.x, pl.y, pl.radius + 18, this.platforms)
                : Math.hypot(pl.x - pr.x, pl.y - pr.y) < pl.radius + pr.radius + 24;
              if (parryHit) {
                if (pl.stats) pl.stats.parries++;
                pl._pendingPhoneEvt = 'parry';
                const hasReflect = shieldActive && !!(pl.mods && pl.mods.shieldReflect);
                const hasParry = shieldActive && !!(pl.mods && pl.mods.shieldParry);
                const absorbRatio = shieldActive && pl.mods && pl.mods.shieldManaAbsorb ? pl.mods.shieldManaAbsorb : 0;

                if (absorbRatio > 0 && pl.activeWand && !pl.activeWand.isChaos) {
                  const rawPower = Math.max(pr.damage || 10, pr.explosionDamage || 0);
                  const mpGain = Math.max(6, Math.min(24, Math.round(rawPower * absorbRatio)));
                  pl.activeWand.mana = Math.min(pl.activeWand.manaMax, pl.activeWand.mana + mpGain);
                  this.addFloatingText(pl.x, pl.y - 54, `+${mpGain} MP`, '#38bdf8', 13);
                }

                if (pr.meleeShape) {
                  pr.hitCooldowns.set(pl.id, hasParry ? 0.55 : 0.35);
                  if (hasParry) {
                    if (!pr.immuneIds) pr.immuneIds = new Set();
                    pr.immuneIds.add(pl.id);
                    pl.parryImmuneTimer = Math.max(pl.parryImmuneTimer, 0.32);
                  }
                  const attacker = this.players.find((o) => o.id === pr.ownerId);
                  if (attacker) {
                    attacker.vx -= Math.cos(pr.angle) * (hasParry ? 340 : 280);
                    attacker.vy -= hasParry ? 125 : 95;
                  }
                  this.spawnParticles(pr.x, pr.y, hasParry ? '#4ade80' : '#38bdf8', 14, 240, 3.5);
                  this.addFloatingText(pl.x, pl.y - 36, hasParry ? '⛨ PARRY!' : '🛡 BLOCK!', hasParry ? '#4ade80' : '#38bdf8', 16);
                } else if (hasReflect) {
                  const spd = Math.hypot(pr.vx, pr.vy) * (pl.mods.parryDamageMult > 1.5 ? 1.65 : 1.45);
                  const reflectAngle = pl.aimAngle;
                  pr.vx = Math.cos(reflectAngle) * spd;
                  pr.vy = Math.sin(reflectAngle) * spd;
                  pr.ownerId = pl.id;
                  pr.ownerColor = pl.color;
                  pr.damage = Math.round(pr.damage * (pl.mods.parryDamageMult || 1.45));
                  pr.color = '#fde047';
                  pr.parried = true;
                  pr.life = Math.max(pr.life, 1.5);
                  pr.hitCooldowns.clear();
                  if (hasParry) {
                    if (!pr.immuneIds) pr.immuneIds = new Set();
                    pr.immuneIds.add(pl.id);
                    pl.parryImmuneTimer = Math.max(pl.parryImmuneTimer, 0.28);
                  }
                  this.spawnParticles(pr.x, pr.y, '#fde047', 18, 280, 4);
                  this.addFloatingText(pl.x, pl.y - 36, '↩ REFLECT!', '#fde047', 17);
                } else if (hasParry) {
                  const awayAngle = Math.atan2(pr.y - pl.y, pr.x - pl.x) + (Math.random() - 0.5) * 0.28;
                  const spd = Math.max(260, Math.hypot(pr.vx, pr.vy) * 1.2);
                  pr.vx = Math.cos(awayAngle) * spd;
                  pr.vy = Math.sin(awayAngle) * spd;
                  pr.color = '#4ade80';
                  pr.parried = true;
                  pr.life = Math.max(pr.life, 1.15);
                  pr.hitCooldowns.set(pl.id, 0.55);
                  if (!pr.immuneIds) pr.immuneIds = new Set();
                  pr.immuneIds.add(pl.id);
                  pl.parryImmuneTimer = Math.max(pl.parryImmuneTimer, 0.28);
                  this.spawnParticles(pr.x, pr.y, '#4ade80', 18, 280, 4);
                  this.addFloatingText(pl.x, pl.y - 36, '⛨ PARRY!', '#4ade80', 17);
                } else {
                  blockedByShield = true;
                  this.spawnParticles(pr.x, pr.y, absorbRatio > 0 ? '#a855f7' : '#38bdf8', 14, 220, 3.4);
                  this.addFloatingText(pl.x, pl.y - 36, '🛡 BLOCK!', '#38bdf8', 15);
                }

                if (shieldActive) {
                  const refundCap = (hasReflect || hasParry ? 1.35 : 1.75) * (pl.mods.parryCooldownMult || 1);
                  pl.parryCooldown = Math.min(pl.parryCooldown, refundCap);
                  if (pl.mods.parryHeal > 0) {
                    pl.hp = Math.min(pl.maxHp, pl.hp + pl.mods.parryHeal);
                    this.addFloatingText(pl.x, pl.y - 52, `+${pl.mods.parryHeal} HP`, '#4ade80', 12);
                  }
                }

                this.hitstop = Math.max(this.hitstop, hasReflect || hasParry ? 0.055 : 0.03);
                this.shake = Math.max(this.shake, hasReflect || hasParry ? 7.0 : 4.0);
                window.WizBat.sound.playParry();
                if (blockedByShield) break;
                continue;
              }
            }

            if (pl.id === pr.ownerId) {
              const allowSelf = this.settings.selfDamage === 'noita' && pr.boomerang && pr.age > 0.35;
              if (!allowSelf) continue;
            }
            if (pr.hitCooldowns.has(pl.id)) continue;

            const dist = Math.hypot(pl.x - pr.x, pl.y - pr.y);
            const triggerDist = (pr.proximityMine && pr.age > 0.35) ? 46 : pl.radius + pr.radius;
            const playerHit = pr.meleeShape
              ? window.WizBat.doesMeleeHitCircle(pr, pl.x, pl.y, pl.radius, this.platforms)
              : dist < triggerDist;
            if (playerHit) {
              hitPlayer = true;
              directHitId = pl.id;
              pr.hitCooldowns.set(pl.id, pr.meleeShape ? 0.32 : 0.22);

              const travelDist = Math.hypot(pr.x - pr.originX, pr.y - pr.originY);
              const isSkillCrit =
                pr.parried ||
                pr.chargeFactor >= 0.7 ||
                (pr.homing <= 0 && (!pl.onGround || travelDist > 340) && pr.spell.id !== 'chainsaw');

              let finalDmg = pr.damage;
              if (isSkillCrit) {
                finalDmg = Math.round(finalDmg * (1.18 + (pr.critBonus || 0)));
              }

              const mag = Math.hypot(pr.vx, pr.vy) || 1;
              const shrinkKb = pl.shrinkTimer > 0 ? 1.35 : 1;
              const kb = (175 + finalDmg * 6.8) * pr.knockbackMult * shrinkKb;
              if (pr.yankPull) {
                pl.vx -= (pr.vx / mag) * Math.min(480, kb * 0.9);
                pl.vy -= 140;
                this.addFloatingText(pl.x, pl.y - 28, 'YANK!', '#e11d48', 12);
              } else {
                pl.vx += (pr.vx / mag) * kb;
                pl.vy += (pr.vy / mag) * kb - 80;
              }
              pl.slamGraceTimer = 0.55;
              if (pr.stun > 0) pl.stunTimer = Math.max(pl.stunTimer, pr.stun);
              this.applyStatusEffects(pl, pr, pr.ownerId);

              // Chain Lightning jumps to nearby enemy bats!
              if (pr.chainLightning > 0) {
                this.triggerChainLightning(pl, pr.ownerId, pr.chainLightning);
              }

              // WEIRD SPELL: Soul Switch (Swap Places!)
              if (pr.swapPlaces) {
                const owner = this.players.find((o) => o.id === pr.ownerId);
                if (owner && owner.alive && owner.id !== pl.id) {
                  const ox = owner.x, oy = owner.y, ovx = owner.vx, ovy = owner.vy;
                  owner.x = pl.x; owner.y = pl.y; owner.vx = pl.vx * 0.5; owner.vy = pl.vy * 0.5;
                  pl.x = ox; pl.y = oy; pl.vx = ovx * 0.5; pl.vy = ovy * 0.5;
                  owner.flapsLeft = owner.maxFlaps;
                  this.spawnParticles(owner.x, owner.y, '#e879f9', 18, 220, 4);
                  this.spawnParticles(pl.x, pl.y, '#e879f9', 18, 220, 4);
                  this.addFloatingText(owner.x, owner.y - 34, '⇄ SOUL SWITCH!', '#e879f9', 15);
                  window.WizBat.sound.playPortal();
                }
              }

              // WEIRD SPELL: Shrink Hex!
              if (pr.shrinkHex) {
                pl.shrinkTimer = 4.5;
                this.addFloatingText(pl.x, pl.y - 30, '▾ SHRUNK!', '#c084fc', 14);
                this.spawnParticles(pl.x, pl.y, '#c084fc', 16, 180, 3.5);
              }

              this.damagePlayer(pl, finalDmg, pr.ownerId, pr.parried ? 'Parried ' + pr.spell.name : pr.spell.name, isSkillCrit);

              if (pr.triggerType === 'hit') {
                this.triggerPayload(pr, Math.atan2(pr.vy, pr.vx));
              }

              if (pr.meleeShape) {
                hitPlayer = false;
              } else {
                if (pr.pierceLeft > 0) {
                  pr.pierceLeft--;
                  hitPlayer = false;
                }
                break;
              }
            }
          }
        }

        if (blockedByShield) {
          this.projectiles.splice(i, 1);
          continue;
        }

        const expired = pr.life <= 0;
        if (hitWall || hitPlayer || expired) {
          if (pr.teleport && (hitWall || hitPlayer || expired)) {
            const owner = this.players.find((pl) => pl.id === pr.ownerId);
            if (owner && owner.alive) {
              this.spawnParticles(owner.x, owner.y, '#c084fc', 12, 160, 3);
              owner.x = Math.max(52, Math.min(WORLD_W - 52, prevX));
              owner.y = Math.max(52, Math.min(WORLD_H - 70, prevY));
              owner.vy = Math.min(owner.vy, -120);
              this.spawnParticles(owner.x, owner.y, '#e879f9', 16, 200, 3.5);
              window.WizBat.sound.playShoot('teleport');
            }
          }

          if (pr.triggerType === 'hit' && (hitWall || hitPlayer)) {
            const bounceAngle = hitWall ? Math.atan2(-pr.vy, -pr.vx) : Math.atan2(pr.vy, pr.vx);
            this.triggerPayload(pr, bounceAngle, hitWall ? prevX : pr.x, hitWall ? prevY : pr.y);
          } else if (pr.triggerType === 'timer' && (expired || hitWall || hitPlayer)) {
            this.triggerPayload(pr, Math.atan2(pr.vy, pr.vx), hitWall ? prevX : pr.x, hitWall ? prevY : pr.y);
          }

          if (pr.gravityPulse && (hitWall || hitPlayer || expired)) {
            this.triggerGravityPulse(pr.x, pr.y, pr.immuneIds);
          }

          if (pr.spawnCloud && (hitWall || hitPlayer || expired)) {
            const cfg =
              pr.spawnCloud === 'storm'
                ? { radius: 106, life: 4.8, color: '#fde047' }
                : pr.spawnCloud === 'frost'
                ? { radius: 110, life: 5.0, color: '#67e8f9' }
                : pr.spawnCloud === 'fire'
                ? { radius: 100, life: 4.5, color: '#f97316' }
                : { radius: 96, life: 4.8, color: '#84cc16' };
            this.acidClouds.push({
              x: pr.x,
              y: pr.y,
              kind: pr.spawnCloud,
              radius: cfg.radius,
              color: cfg.color,
              ownerId: pr.ownerId,
              life: cfg.life,
              maxLife: cfg.life,
              tick: 0.15
            });
            this.spawnParticles(pr.x, pr.y, cfg.color, 18, 190, 4);
          }

          if (pr.meteorShower > 0 && (hitWall || hitPlayer || expired)) {
            const owner = this.players.find((pl) => pl.id === pr.ownerId);
            if (owner) {
              for (let m = 0; m < pr.meteorShower; m++) {
                const mx = Math.max(70, Math.min(WORLD_W - 70, pr.x + (m - 1) * 95 + (Math.random() - 0.5) * 40));
                const my = Math.max(60, pr.y - 380 - m * 65);
                const meteorSpell = {
                  id: 'fireball_aoe',
                  name: 'Meteor',
                  color: '#fb7185',
                  damage: 18,
                  speed: 440,
                  radius: 10,
                  life: 1.5,
                  gravity: 160,
                  bounces: 0,
                  explosionRadius: 88,
                  explosionDamage: 26,
                  statusBurn: 3.0,
                  selfHurt: true
                };
                const emptyMods = {
                  damageAdd: 0, speedMult: 1, homingAdd: 0, pierceAdd: 0, bounceAdd: 0,
                  lifeMult: 1, explosionRadiusAdd: 0, explosionDamageAdd: 0,
                  knockbackMult: 1.1, radiusAdd: 0, radiusMult: 1, critMultAdd: 0,
                  spiral: false, fireTrail: false, statusBurn: 3.0, statusChill: 0, statusPoison: 0, splitAdd: 0
                };
                this.spawnCompiledProjectile(owner, { spell: meteorSpell, mods: emptyMods }, mx, my, Math.PI * 0.5 + (Math.random() - 0.5) * 0.14);
              }
            }
          }

          if (pr.explosionRadius > 0 && (hitWall || hitPlayer || expired)) {
            this.spawnExplosion(
              pr.x,
              pr.y,
              pr.explosionRadius,
              pr.explosionDamage || 22,
              pr.ownerId,
              pr.color,
              pr.spell.name,
              {
                statusBurn: pr.statusBurn,
                statusChill: pr.statusChill,
                statusPoison: pr.statusPoison,
                immuneIds: pr.immuneIds,
                directHitPlayerId: directHitId
              }
            );
          }

          if (pr.splitCount > 0 && !pr.hasSplit && (hitWall || hitPlayer || (pr.splitExplode && expired))) {
            pr.hasSplit = true;
            const splitN = pr.splitCount;
            pr.splitCount = 0;
            const owner = this.players.find((pl) => pl.id === pr.ownerId);
            if (owner) {
              const miniSpell = {
                id: pr.splitExplode ? 'mini_bomb' : 'mini_split',
                name: pr.spell.name,
                color: pr.color,
                damage: Math.max(7, Math.round(pr.damage * 0.45)),
                speed: pr.splitExplode ? 310 : 460,
                radius: pr.splitExplode ? 6 : 4.5,
                life: pr.splitExplode ? 0.65 : 0.78,
                gravity: pr.splitExplode ? 380 : 260,
                bounces: 2,
                explosionRadius: pr.splitExplode ? 54 : 0,
                explosionDamage: pr.splitExplode ? 18 : 0,
                selfHurt: pr.splitExplode
              };
              const emptyMods = {
                damageAdd: 0, speedMult: 1, homingAdd: 0, pierceAdd: 0, bounceAdd: 0,
                lifeMult: 1, explosionRadiusAdd: 0, explosionDamageAdd: 0,
                knockbackMult: 0.7, radiusAdd: 0, radiusMult: 1, critMultAdd: 0,
                spiral: false, fireTrail: false, splitAdd: 0
              };
              for (let s = 0; s < splitN; s++) {
                const ang = (s / splitN) * Math.PI * 2 + Math.random() * 0.5;
                const child = this.spawnCompiledProjectile(owner, { spell: miniSpell, mods: emptyMods }, prevX, prevY, ang);
                if (child && pr.immuneIds && pr.immuneIds.size > 0) {
                  child.immuneIds = new Set(pr.immuneIds);
                }
              }
            }
          }

          pr.dead = true;
          this.spawnParticles(pr.x, pr.y, pr.color, 6, 150, 2.8);
          this.projectiles.splice(i, 1);
        }
      }
    }

    triggerGravityPulse(x, y, immuneIds = null) {
      const rad = 128;
      this.explosions.push({ x, y, radius: rad, color: '#a78bfa', life: 0.36, maxLife: 0.36 });
      this.shake = Math.max(this.shake, 7);
      this.spawnParticles(x, y, '#a78bfa', 22, 300, 4);
      window.WizBat.sound.playPortal();

      for (const pl of this.players) {
        if (!pl.alive) continue;
        if (
          pl.parryImmuneTimer > 0 ||
          (pl.invulnTimer > 0 && pl.dashTimer > 0) ||
          (immuneIds && immuneIds.has(pl.id))
        ) {
          continue;
        }
        const dx = pl.x - x;
        const dy = pl.y - y;
        const d = Math.hypot(dx, dy);
        if (d < rad + pl.radius) {
          const mag = d || 1;
          pl.vx += (dx / mag) * 440;
          pl.vy = -520;
          pl.zeroGTimer = 1.8;
          pl.slamGraceTimer = 0.55;
          this.addFloatingText(pl.x, pl.y - 30, '◓ ZERO-G!', '#a78bfa', 13);
        }
      }
      for (const other of this.projectiles) {
        const dx = other.x - x;
        const dy = other.y - y;
        const d = Math.hypot(dx, dy);
        if (d > 4 && d < rad) {
          const mag = d || 1;
          other.vx += (dx / mag) * 380;
          other.vy += (dy / mag) * 380 - 220;
        }
      }
    }

    applyStatusEffects(pl, source, attackerId) {
      if (!pl || !pl.alive || !source) return;
      if (source.statusBurn > 0) {
        pl.burnTimer = Math.max(pl.burnTimer, source.statusBurn);
        pl.burnAttackerId = attackerId;
        this.addFloatingText(pl.x, pl.y - 34, '🔥 BURN!', '#f97316', 12);
      }
      if (source.statusChill > 0) {
        pl.chillTimer = Math.max(pl.chillTimer, source.statusChill);
        this.addFloatingText(pl.x, pl.y - 34, '❄ CHILLED!', '#67e8f9', 12);
      }
      if (source.statusPoison > 0) {
        pl.poisonTimer = Math.max(pl.poisonTimer, source.statusPoison);
        pl.poisonAttackerId = attackerId;
        this.addFloatingText(pl.x, pl.y - 34, '☣ POISON!', '#84cc16', 12);
      }
    }

    triggerChainLightning(sourcePlayer, attackerId, chainsLeft) {
      const hitSet = new Set([sourcePlayer.id, attackerId]);
      let cur = sourcePlayer;
      for (let c = 0; c < chainsLeft; c++) {
        let next = null;
        let best = 200;
        for (const cand of this.players) {
          if (!cand.alive || hitSet.has(cand.id)) continue;
          const d = Math.hypot(cand.x - cur.x, cand.y - cur.y);
          if (d < best) { best = d; next = cand; }
        }
        if (!next) break;
        hitSet.add(next.id);
        if (this.lightningBolts.length >= 12) this.lightningBolts.shift();
        this.lightningBolts.push({ x1: cur.x, y1: cur.y, x2: next.x, y2: next.y, life: 0.22, maxLife: 0.22 });
        next.stunTimer = Math.max(next.stunTimer, 0.22);
        this.damagePlayer(next, 14, attackerId, 'Chain Lightning');
        window.WizBat.sound.playShoot('lightning');
        cur = next;
      }
    }

    updateAcidClouds(dt) {
      for (let i = this.acidClouds.length - 1; i >= 0; i--) {
        const ac = this.acidClouds[i];
        ac.life -= dt;
        ac.tick -= dt;
        if (ac.kind === 'fire') ac.y -= 10 * dt;
        if (ac.tick <= 0) {
          ac.tick = ac.kind === 'storm' ? 0.85 : 0.45;
          for (const pl of this.players) {
            if (!pl.alive) continue;
            if (pl.id === ac.ownerId && this.settings.selfDamage === 'safe') continue;
            const inCloud =
              ac.kind === 'storm'
                ? Math.abs(pl.x - ac.x) < ac.radius && pl.y >= ac.y - 35 && pl.y <= ac.y + ac.radius + 75
                : Math.hypot(pl.x - ac.x, pl.y - ac.y) < ac.radius + pl.radius;
            if (!inCloud) continue;

            if (ac.kind === 'storm') {
              this.lightningBolts.push({ x1: ac.x + (Math.random() - 0.5) * 30, y1: ac.y, x2: pl.x, y2: pl.y, life: 0.2, maxLife: 0.2 });
              pl.stunTimer = Math.max(pl.stunTimer, 0.16);
              this.damagePlayer(pl, 11, ac.ownerId, 'Thunder Cloud');
              window.WizBat.sound.playShoot('lightning');
            } else if (ac.kind === 'frost') {
              pl.chillTimer = Math.max(pl.chillTimer, 2.8);
              this.damagePlayer(pl, 4, ac.ownerId, 'Blizzard Mist');
            } else if (ac.kind === 'fire') {
              pl.burnTimer = Math.max(pl.burnTimer, 2.6);
              pl.burnAttackerId = ac.ownerId;
              this.damagePlayer(pl, 6, ac.ownerId, 'Inferno Cloud');
            } else {
              pl.poisonTimer = Math.max(pl.poisonTimer, 2.5);
              pl.poisonAttackerId = ac.ownerId;
              this.damagePlayer(pl, 5, ac.ownerId, 'Venom Cloud');
            }
          }
        }
        if (ac.life <= 0) this.acidClouds.splice(i, 1);
      }
    }

    spawnExplosion(x, y, radius, damage, ownerId, color = '#fb923c', causeName = 'Blast', statusMeta = null) {
      if (this.explosions.length >= 14) this.explosions.shift();
      this.explosions.push({ x, y, radius, color, life: 0.32, maxLife: 0.32 });
      this.shake = Math.max(this.shake, radius > 80 ? 12 : 7.5);
      this.spawnParticles(x, y, color, radius > 80 ? 24 : 14, 350, 4.5);
      window.WizBat.sound.playExplosion(radius > 80);

      for (const pl of this.players) {
        if (!pl.alive) continue;
        if (
          pl.parryImmuneTimer > 0 ||
          (pl.invulnTimer > 0 && pl.dashTimer > 0) ||
          (statusMeta && statusMeta.immuneIds && statusMeta.immuneIds.has(pl.id))
        ) {
          continue;
        }
        const dx = pl.x - x;
        const dy = pl.y - y;
        const dist = Math.hypot(dx, dy);
        if (dist < radius + pl.radius) {
          const falloff = 1 - Math.max(0, dist - 14) / (radius + pl.radius);
          const kb = (290 + radius * 3.9) * Math.max(0.35, falloff);
          const mag = dist || 1;
          pl.vx += (dx / mag) * kb;
          pl.vy += (dy / mag) * kb - 135;
          pl.slamGraceTimer = 0.6;

          if (pl.id === ownerId && this.settings.selfDamage === 'safe') continue;
          if (statusMeta && pl.id !== ownerId) {
            this.applyStatusEffects(pl, statusMeta, ownerId);
          }
          const selfMult = pl.id === ownerId ? 0.6 * (pl.mods.selfDamageMult || 1) : 1;
          const directMult = statusMeta && statusMeta.directHitPlayerId === pl.id ? 0.55 : 1;
          this.damagePlayer(pl, Math.round(damage * Math.max(0.35, falloff) * selfMult * directMult), ownerId, causeName);
        }
      }

      for (const plat of this.platforms) {
        if (!plat.destructible || plat.broken) continue;
        const cx = plat.x + plat.w * 0.5;
        const cy = plat.y + plat.h * 0.5;
        if (Math.hypot(cx - x, cy - y) < radius + Math.max(plat.w, plat.h) * 0.55) {
          this.damageDestructibleWall(plat, damage * 1.4);
        }
      }

      for (const prop of this.props) {
        if (!prop.alive) continue;
        if (Math.hypot(prop.x - x, prop.y - y) < radius + 24) {
          this.damageProp(prop, damage, ownerId);
        }
      }
    }

    damageProp(prop, amount, attackerId) {
      if (!prop.alive) return;
      prop.hp -= amount;
      this.spawnParticles(prop.x, prop.y, prop.kind === 'barrel' ? '#fb923c' : '#b45309', 5, 130, 3);
      if (prop.hp <= 0) {
        prop.alive = false;
        prop.respawnTimer = 14;
        if (prop.kind === 'barrel') {
          this.spawnExplosion(prop.x, prop.y, 120, 34, attackerId, '#f97316', 'Alchemy Barrel');
        } else {
          this.spawnParticles(prop.x, prop.y, '#d97706', 14, 210, 4);
          const attacker = this.players.find((pl) => pl.id === attackerId);
          if (attacker && attacker.alive) {
            attacker.hp = Math.min(attacker.maxHp, attacker.hp + 22);
            attacker.mainWand.mana = attacker.mainWand.manaMax;
            attacker.mainWand.burnoutTimer = 0;
            this.addFloatingText(attacker.x, attacker.y - 24, '+22 HP', '#4ade80', 13);
          }
        }
      }
    }

    damagePlayer(victim, amount, attackerId, cause = 'Spell', isCrit = false) {
      if (!victim.alive || victim.invulnTimer > 0) return;
      if (attackerId !== null && attackerId !== undefined && attackerId !== victim.id) {
        const atkTeamPl = this.players.find((pl) => pl.id === attackerId);
        if (atkTeamPl && atkTeamPl.team && victim.team && atkTeamPl.team === victim.team) {
          return; // No friendly fire between teammates in 2v2 / Boss Raid
        }
      }
      const mutDmg = this.activeMutator && this.activeMutator.id === 'glass_cannon' ? 1.6 : 1;
      const dmg = Math.max(1, Math.round(amount * mutDmg));
      victim.hp -= dmg;
      victim.hurtFlash = 0.14;
      victim._pendingPhoneEvt = 'hit';

      if (victim.mods && victim.mods.manaOnHit > 0) {
        victim.mainWand.mana = Math.min(victim.mainWand.manaMax, victim.mainWand.mana + victim.mods.manaOnHit);
      }

      if (attackerId !== null && attackerId !== undefined && attackerId !== victim.id) {
        victim.lastAttackerId = attackerId;
        victim.lastAttackTime = this.elapsed;

        if (this.settings.matchMode === 'sandbox' && attackerId === 0 && this.sandbox) {
          this.sandbox.totalDamage += dmg;
          this.sandbox.lastHit = dmg;
          this.sandbox.recentHits.push({ t: this.elapsed, dmg });
        }

        const attacker = this.players.find((pl) => pl.id === attackerId);
        if (attacker) {
          if (attacker.stats) {
            attacker.stats.shotsHit++;
            attacker.stats.dmgDealt += dmg;
            if (isCrit) attacker.stats.crits++;
          }
          if (isCrit) attacker._pendingPhoneEvt = 'crit';
        }
        if (attacker && attacker.alive && attacker.mods.lifesteal > 0) {
          const healMult = attacker.poisonTimer > 0 ? 0.5 : 1;
          const heal = Math.max(1, Math.round(dmg * attacker.mods.lifesteal * healMult));
          attacker.hp = Math.min(attacker.maxHp, attacker.hp + heal);
          this.addFloatingText(attacker.x, attacker.y - 28, `+${heal}`, '#4ade80', 11);
        }
      }

      if (isCrit) {
        this.addFloatingText(victim.x, victim.y - 28, `CRIT -${dmg}!`, '#fde047', 17);
        window.WizBat.sound.playCrit();
      } else {
        this.addFloatingText(
          victim.x + (Math.random() - 0.5) * 16,
          victim.y - 22,
          `-${dmg}`,
          dmg >= 26 ? '#fbbf24' : '#ffffff',
          dmg >= 26 ? 16 : 13
        );
        window.WizBat.sound.playHit();
      }

      if (victim.hp <= 0) {
        this.killPlayer(victim, attackerId, cause);
      }
    }

    killPlayer(victim, attackerId, cause) {
      victim.alive = false;
      victim.hp = 0;
      victim.roundDeaths++;
      if (isFinite(victim.lives)) {
        victim.lives = Math.max(0, victim.lives - 1);
      }
      victim.respawnTimer = this.settings.matchMode === 'sandbox' ? 0.45 : 2.0;

      let killerId = attackerId;
      if (
        (killerId === null || killerId === undefined || killerId === victim.id) &&
        victim.lastAttackerId !== null &&
        this.elapsed - victim.lastAttackTime < 4.5
      ) {
        killerId = victim.lastAttackerId;
      }

      const killer = this.players.find((p) => p.id === killerId);
      if (killer && killer.id !== victim.id) {
        killer.roundKills++;
        killer.totalKills++;
        killer._pendingPhoneEvt = 'kill';
        this.addKillFeed(
          `<span style="color:${killer.color}">${escapeHtml(killer.name)}</span> ⚡ ${escapeHtml(cause)} ➔ <span style="color:${victim.color}">${escapeHtml(victim.name)}</span>`
        );
      } else {
        if (victim.stats) victim.stats.selfKills++;
        this.addKillFeed(
          `<span style="color:${victim.color}">${escapeHtml(victim.name)}</span> eliminated (${escapeHtml(cause)}) 💀`
        );
      }

      this.spawnParticles(victim.x, victim.y, victim.color, 30, 350, 5);
      this.spawnParticles(victim.x, victim.y, '#fbbf24', 14, 240, 3.5);
      this.shake = Math.max(this.shake, 11);
      this.hitstop = 0.06;
      window.WizBat.sound.playKill();

      // Check Last-Bat-Standing / Team 2v2 / Boss Raid win condition!
      if (this.settings.matchMode === 'team2v2' || this.settings.matchMode === 'boss') {
        const contenders = this.players.filter((p) => p.lives > 0);
        const teamsAlive = new Set(contenders.map((p) => p.team || p.id));
        if (teamsAlive.size <= 1) {
          this.slowMoTimer = 0.55;
          this.slowMoFocus = { x: victim.x, y: victim.y };
          const winTeam = contenders[0] ? contenders[0].team : null;
          if (winTeam) {
            for (const mate of this.players) {
              if (mate.team === winTeam && mate !== contenders[0]) mate.roundWins++;
            }
          }
          this.finishRound(contenders[0] || killer || this.players[0]);
          return;
        }
      } else if (this.settings.matchMode !== 'dm' && this.settings.matchMode !== 'sandbox') {
        const contenders = this.players.filter((p) => p.lives > 0);
        if (contenders.length <= 1) {
          this.slowMoTimer = 0.55;
          this.slowMoFocus = { x: victim.x, y: victim.y };
          this.finishRound(contenders[0] || killer || this.players[0]);
          return;
        }
      } else if (this.suddenDeath) {
        this.slowMoTimer = 0.55;
        this.slowMoFocus = { x: victim.x, y: victim.y };
        this.finishRound();
      }
    }

    pickSafestSpawn() {
      const spawns = this.arena.spawns;
      let best = spawns[0];
      let bestScore = -1;
      for (const sp of spawns) {
        let minEnemy = 9999;
        for (const p of this.players) {
          if (!p.alive) continue;
          minEnemy = Math.min(minEnemy, Math.hypot(p.x - sp.x, p.y - sp.y));
        }
        if (minEnemy > bestScore) {
          bestScore = minEnemy;
          best = sp;
        }
      }
      return best;
    }

    updateEmbers(dt) {
      for (let i = this.embers.length - 1; i >= 0; i--) {
        const em = this.embers[i];
        em.life -= dt;
        em.tick -= dt;
        if (em.tick <= 0) {
          em.tick = 0.25;
          for (const pl of this.players) {
            if (!pl.alive || pl.id === em.ownerId) continue;
            if (Math.hypot(pl.x - em.x, pl.y - em.y) < pl.radius + em.radius + 4) {
              pl.burnTimer = Math.max(pl.burnTimer, 1.8);
              pl.burnAttackerId = em.ownerId;
              this.damagePlayer(pl, 7, em.ownerId, 'Fire Trail');
            }
          }
        }
        if (em.life <= 0) {
          this.embers[i] = this.embers[this.embers.length - 1];
          this.embers.pop();
        }
      }
    }

    updateGroundWands(dt) {
      for (let i = this.groundWands.length - 1; i >= 0; i--) {
        this.groundWands[i].life -= dt;
        if (this.groundWands[i].life <= 0) this.groundWands.splice(i, 1);
      }
    }

    updateProps(dt) {
      for (const pr of this.props) {
        if (!pr.alive) {
          pr.respawnTimer -= dt;
          if (pr.respawnTimer <= 0) {
            pr.alive = true;
            pr.hp = pr.maxHp;
            this.spawnParticles(pr.x, pr.y, '#fbbf24', 8, 120, 2.5);
          }
        }
      }
    }

    updateEffects(dt) {
      for (let i = this.explosions.length - 1; i >= 0; i--) {
        this.explosions[i].life -= dt;
        if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
      }
      for (let i = this.lightningBolts.length - 1; i >= 0; i--) {
        this.lightningBolts[i].life -= dt;
        if (this.lightningBolts[i].life <= 0) this.lightningBolts.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vy += 320 * dt;
        if (pt.life <= 0) {
          this.particles[i] = this.particles[this.particles.length - 1];
          this.particles.pop();
        }
      }
      for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
        const ft = this.floatingTexts[i];
        ft.life -= dt;
        ft.y += ft.vy * dt;
        if (ft.life <= 0) this.floatingTexts.splice(i, 1);
      }
    }

    evaluateRoundTimeout() {
      if (this.settings.matchMode !== 'dm') {
        this.suddenDeath = true;
        this.showBanner('⚡ SUDDEN DEATH — CLOSING STORM! ⚡', 2.2);
        window.WizBat.sound.playRoundStart();
        return;
      }

      const sorted = this.players.slice().sort((a, b) => b.roundKills - a.roundKills);
      if (sorted.length >= 2 && sorted[0].roundKills === sorted[1].roundKills) {
        this.suddenDeath = true;
        this.showBanner('⚡ SUDDEN DEATH — NEXT KILL WINS! ⚡', 2.4);
        window.WizBat.sound.playRoundStart();
      } else {
        this.finishRound();
      }
    }

    finishRound(forcedWinner = null) {
      let winner = forcedWinner;
      if (!winner) {
        const sorted = this.players
          .slice()
          .sort((a, b) => b.lives - a.lives || b.roundKills - a.roundKills || a.roundDeaths - b.roundDeaths);
        winner = sorted[0];
      }
      winner.roundWins++;

      this.roundWinner = winner;
      this.state = 'ROUND_END';
      this.roundEndTimer = 2.4;
      this.showBanner(`👑 ${winner.name.toUpperCase()} WINS ROUND ${this.roundNumber}!`, 2.3);
      window.WizBat.sound.playVictory();
      this.updateHUD(true);
    }

    advanceAfterRound() {
      const champ = this.players.find((p) => p.roundWins >= this.settings.roundsToWin);
      if (champ) {
        this.showVictory(champ);
      } else {
        this.openForge(`${this.roundWinner.name.toUpperCase()} TOOK THE ROUND!`);
      }
    }

    computeMatchAwards() {
      const awards = [];
      const list = this.players || [];
      if (list.length === 0) return awards;
      const bestBy = (fn, minVal = 1) => {
        let best = null;
        let val = minVal - 0.001;
        for (const p of list) {
          const v = fn(p);
          if (v > val) { val = v; best = p; }
        }
        return best ? { p: best, val } : null;
      };
      const heavy = bestBy((p) => (p.stats && p.stats.dmgDealt) || 0, 20);
      if (heavy) awards.push({ icon: '🔥', title: 'Heavy Hitter', name: heavy.p.name, color: heavy.p.color, stat: `${heavy.val} DMG` });
      const sharp = bestBy((p) => (p.stats && p.stats.shotsFired >= 4 ? Math.round((p.stats.shotsHit / p.stats.shotsFired) * 100) : 0), 25);
      if (sharp) awards.push({ icon: '🎯', title: 'Sharpshooter', name: sharp.p.name, color: sharp.p.color, stat: `${sharp.val}% Acc` });
      const parry = bestBy((p) => (p.stats && p.stats.parries) || 0, 1);
      if (parry) awards.push({ icon: '🛡', title: 'Parry God', name: parry.p.name, color: parry.p.color, stat: `${parry.val} Blocks` });
      const spam = bestBy((p) => (p.stats && p.stats.shotsFired) || 0, 8);
      if (spam) awards.push({ icon: '⚡', title: 'Trigger Happy', name: spam.p.name, color: spam.p.color, stat: `${spam.val} Shots` });
      const boom = bestBy((p) => (p.stats && p.stats.selfKills) || 0, 1);
      if (boom) awards.push({ icon: '💥', title: 'Self-Destruct King', name: boom.p.name, color: boom.p.color, stat: `${boom.val} Self-KOs` });
      return awards.slice(0, 4);
    }

    showVictory(champ) {
      this.state = 'MATCH_END';
      this.ui.hud.classList.add('hidden');
      this.ui.victoryWinner.textContent = `${champ.name.toUpperCase()} WINS THE MATCH!`;
      this.ui.victoryWinner.style.color = champ.color;

      const standings = this.players
        .slice()
        .sort((a, b) => b.roundWins - a.roundWins || b.totalKills - a.totalKills);
      const awards = this.computeMatchAwards();
      const awardsHtml = awards.length
        ? `<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px;">` +
          awards
            .map(
              (a) =>
                `<div style="padding:6px 10px;border-radius:10px;border:1px solid ${a.color}88;background:rgba(15,23,42,0.85);font-size:11.5px;font-weight:800;color:#f8fafc;">${a.icon} <span style="color:${a.color}">${escapeHtml(a.name)}</span> — ${a.title} <span style="color:#94a3b8">(${a.stat})</span></div>`
            )
            .join('') +
          `</div>`
        : '';

      this.ui.victoryStandings.innerHTML =
        standings
          .map(
            (p, i) => `
          <div class="standing-row" style="--p-color:${p.color}">
            <span>#${i + 1} ${escapeHtml(p.name)} ${p.isBot ? '(BOT)' : ''}</span>
            <span>${'👑'.repeat(p.roundWins) || '—'} &nbsp;•&nbsp; ${p.totalKills} Total Kills</span>
          </div>
        `
          )
          .join('') + awardsHtml;

      this.ui.victory.classList.remove('hidden');
      window.WizBat.sound.playVictory();
    }

    updateHUD(force = false) {
      const now = performance.now();
      if (!force && this.state === 'PLAYING' && now - this._lastHudAt < 100) {
        return;
      }
      this._lastHudAt = now;

      if (this.settings.matchMode === 'sandbox') {
        this.ui.hudTimer.textContent = 'SANDBOX';
        this.ui.hudTimer.classList.remove('urgent');
        this.updateSandboxMetrics(force);
      } else if (this.roundStartCountdown > 0) {
        this.ui.hudTimer.textContent = `READY ${Math.ceil(this.roundStartCountdown)}`;
        this.ui.hudTimer.classList.add('urgent');
      } else if (this.suddenDeath) {
        this.ui.hudTimer.textContent = 'STORM';
        this.ui.hudTimer.classList.add('urgent');
      } else {
        const secs = Math.max(0, Math.ceil(this.roundTimer));
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        this.ui.hudTimer.textContent = `${m}:${s.toString().padStart(2, '0')}`;
        this.ui.hudTimer.classList.toggle('urgent', secs <= 10);
      }

      const half = Math.ceil(this.players.length / 2);
      this.renderHudGroup(this.ui.hudLeft, this.players.slice(0, half));
      this.renderHudGroup(this.ui.hudRight, this.players.slice(half));
    }

    initSandboxControls() {
      const panel = this.ui.sandboxPanel;
      if (!panel) return;
      const SPELLS = window.WizBat.SPELLS || {};
      const TRAITS = window.WizBat.TRAITS || {};

      const atkSel = document.getElementById('sb-add-atk');
      const modSel = document.getElementById('sb-add-mod');
      const trSel = document.getElementById('sb-add-trait');
      if (atkSel && atkSel.options.length === 0) {
        Object.values(SPELLS).filter((s) => window.WizBat.isAttackSpell(s)).forEach((s) => {
          const o = document.createElement('option');
          o.value = s.id;
          o.textContent = `${s.name} (${s.mana}MP)`;
          atkSel.appendChild(o);
        });
      }
      if (modSel && modSel.options.length === 0) {
        Object.values(SPELLS).filter((s) => !window.WizBat.isAttackSpell(s)).forEach((s) => {
          const o = document.createElement('option');
          o.value = s.id;
          o.textContent = `${s.name} (${s.mana}MP)`;
          modSel.appendChild(o);
        });
      }
      if (trSel && trSel.options.length === 0) {
        Object.values(TRAITS).forEach((t) => {
          const o = document.createElement('option');
          o.value = t.id;
          o.textContent = `${t.name} (${t.tag})`;
          trSel.appendChild(o);
        });
      }

      const bind = (id, fn) => {
        const el = document.getElementById(id);
        if (el) el.addEventListener('click', fn);
      };
      bind('sb-btn-collapse', () => panel.classList.toggle('collapsed'));
      bind('sb-preset-ideal-spam', () => this.applySandboxPreset('ideal_spam'));
      bind('sb-preset-spam', () => this.applySandboxPreset('spam'));
      bind('sb-preset-melee', () => this.applySandboxPreset('melee'));
      bind('sb-preset-snipe', () => this.applySandboxPreset('snipe'));
      bind('sb-preset-def', () => this.applySandboxPreset('def'));
      bind('sb-preset-boom', () => this.applySandboxPreset('boom'));
      bind('sb-btn-reset', () => {
        this.resetSandboxMetrics();
        this.updateSandboxMetrics();
      });
      bind('sb-btn-mode', () => {
        const p = this.players[0];
        if (!p || !p.mainWand) return;
        p.mainWand.fireMode = p.mainWand.fireMode === 'volley' ? 'single' : 'volley';
        p.mainWand.castIndex = 0;
        this.savePlayerFireMode(p);
        this.updateSandboxPanel();
      });
      bind('sb-btn-inf-mana', () => {
        this.sandbox.infiniteMana = !this.sandbox.infiniteMana;
        this.updateSandboxPanel();
      });
      bind('sb-btn-bot-ai', () => {
        this.sandbox.dummyMode = this.sandbox.dummyMode === 'stand' ? 'fight' : 'stand';
        this.updateSandboxPanel();
      });
      bind('sb-btn-heal', () => {
        for (const pl of this.players) {
          if (!pl.alive && this.arena && this.arena.spawns) {
            const sp = this.arena.spawns[pl.id % this.arena.spawns.length];
            pl.spawnAt(sp.x, sp.y);
          }
          pl.hp = pl.maxHp;
          if (pl.mainWand) pl.mainWand.mana = pl.mainWand.manaMax;
        }
      });
      bind('sb-btn-export', () => {
        const p = this.players[0];
        const codeInput = document.getElementById('sb-wand-code');
        if (!p || !p.mainWand || !codeInput) return;
        const w = p.mainWand;
        const code = `WB1:${w.fireMode === 'volley' ? 'volley' : 'single'}:${(w.attackSlots || []).filter(Boolean).join(',')}|${(w.modSlots || []).filter(Boolean).join(',')}|${(p.traits || []).join(',')}`;
        codeInput.value = code;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        this.addFloatingText(p.x, p.y - 30, '💾 WAND CODE COPIED!', '#38bdf8', 13);
      });
      bind('sb-btn-import', () => {
        const p = this.players[0];
        const codeInput = document.getElementById('sb-wand-code');
        if (!p || !p.mainWand || !codeInput) return;
        const raw = (codeInput.value || '').trim();
        if (!raw.startsWith('WB1:')) return;
        const body = raw.slice(4);
        const colon = body.indexOf(':');
        if (colon < 0) return;
        const mode = body.slice(0, colon) === 'volley' ? 'volley' : 'single';
        const parts = body.slice(colon + 1).split('|');
        const atks = (parts[0] || '').split(',').filter((id) => SPELLS[id] && window.WizBat.isAttackSpell(SPELLS[id])).slice(0, 4);
        const mods = (parts[1] || '').split(',').filter((id) => SPELLS[id] && !window.WizBat.isAttackSpell(SPELLS[id])).slice(0, 5);
        const traits = (parts[2] || '').split(',').filter((id) => TRAITS[id]).slice(0, 8);
        if (atks.length > 0) {
          p.mainWand.attackSlots = atks;
          p.mainWand.modSlots = mods;
          p.mainWand.slots = [...atks, ...mods];
          p.mainWand.fireMode = mode;
          p.mainWand.castIndex = 0;
          for (const tid of traits) {
            if (!p.traits.includes(tid)) p.addTrait(tid);
          }
          p.mainWand.mana = p.mainWand.manaMax;
          this.updateSandboxPanel();
          this.updateHUD(true);
          this.addFloatingText(p.x, p.y - 30, '📥 WAND LOADED!', '#4ade80', 13);
        }
      });
      bind('sb-btn-add-atk', () => {
        const p = this.players[0];
        if (!p || !p.mainWand || !atkSel) return;
        const w = p.mainWand;
        if (w.attackSlots.length < 4) w.attackSlots.push(atkSel.value);
        else w.attackSlots[w.attackSlots.length - 1] = atkSel.value;
        w.slots = [...w.attackSlots, ...w.modSlots];
        this.updateSandboxPanel();
      });
      bind('sb-btn-add-mod', () => {
        const p = this.players[0];
        if (!p || !p.mainWand || !modSel) return;
        const w = p.mainWand;
        if (w.modSlots.length < 5) w.modSlots.push(modSel.value);
        else w.modSlots[w.modSlots.length - 1] = modSel.value;
        w.slots = [...w.attackSlots, ...w.modSlots];
        this.updateSandboxPanel();
      });
      bind('sb-btn-add-trait', () => {
        const p = this.players[0];
        if (!p || !trSel) return;
        p.addTrait(trSel.value);
        this.updateSandboxPanel();
      });
      bind('sb-btn-forge', () => {
        this.state = 'FORGE';
        this.ui.hud.classList.add('hidden');
        window.WizBat.forge.open(this.players, Math.max(1, this.roundNumber), 'SANDBOX WAND WORKBENCH', () => {
          this.state = 'PLAYING';
          this.ui.hud.classList.remove('hidden');
          this.updateSandboxPanel();
          this.updateHUD();
        });
      });

      const arenaSel = document.getElementById('sb-arena-sel');
      if (arenaSel) {
        arenaSel.addEventListener('change', () => {
          const next = (window.WizBat.ARENAS || []).find((a) => a.id === arenaSel.value);
          if (!next) return;
          this.arena = next;
          this.resetArenaGeometry();
          this.projectiles = [];
          this.players.forEach((pl, i) => {
            const sp = this.arena.spawns[i % this.arena.spawns.length];
            pl.spawnAt(sp.x, sp.y);
            pl.invulnTimer = 0;
          });
          this.ui.hudArena.textContent = this.arena.name;
          this.updateSandboxPanel();
        });
      }

      const botClsSel = document.getElementById('sb-bot-class');
      if (botClsSel) {
        botClsSel.addEventListener('change', () => {
          this.sandbox.botArchetype = botClsSel.value;
          const oldBot = this.players[1];
          if (oldBot && oldBot.isBot) {
            const freshBot = new window.WizBat.BatWizard(oldBot.id, {
              name: oldBot.name,
              scheme: 'bot',
              archetype: botClsSel.value
            });
            freshBot.lives = Infinity;
            freshBot.x = oldBot.x;
            freshBot.y = oldBot.y;
            freshBot.invulnTimer = 0;
            this.players[1] = freshBot;
          }
          this.updateSandboxPanel();
        });
      }
    }

    resetSandboxMetrics() {
      this.sandbox.totalDamage = 0;
      this.sandbox.lastHit = 0;
      this.sandbox.shotsFired = 0;
      this.sandbox.recentHits = [];
    }

    updateSandboxMetrics(force = false) {
      if (!this.ui.sbMetrics || !this.sandbox) return;
      const now = performance.now();
      if (!force && now - this._lastSbMetricsAt < 200) return;
      this._lastSbMetricsAt = now;

      const cutoff = this.elapsed - 5.0;
      this.sandbox.recentHits = this.sandbox.recentHits.filter((h) => h.t >= cutoff);
      const sum5s = this.sandbox.recentHits.reduce((acc, h) => acc + h.dmg, 0);
      const dps5s = Math.round(sum5s / 5);
      const p1 = this.players[0];
      const w = p1 && p1.mainWand;
      const sig = w ? `${w.fireMode}|${(w.attackSlots || []).join(',')}|${(w.modSlots || []).join(',')}` : '';
      if (sig !== this._sbWandSig) {
        this._sbWandSig = sig;
        this._sbWandSim = w ? window.WizBat.wandEngine.analyzeWand(w) : null;
      }
      const sim = this._sbWandSim;
      const cycTxt = sim ? `${(sim.cycleTime || 0).toFixed(2)}s / ${sim.cycleMana}MP` : '';
      this.ui.sbMetrics.textContent = `Dmg: ${this.sandbox.totalDamage} • 5s DPS: ${dps5s}/s • Last: ${this.sandbox.lastHit} • Shots: ${this.sandbox.shotsFired}${cycTxt ? ' • ' + cycTxt : ''}`;
    }

    updateSandboxPanel() {
      if (this.settings.matchMode !== 'sandbox') return;
      const p1 = this.players[0];
      const modeBtn = document.getElementById('sb-btn-mode');
      const infBtn = document.getElementById('sb-btn-inf-mana');
      const botBtn = document.getElementById('sb-btn-bot-ai');
      const arenaSel = document.getElementById('sb-arena-sel');
      if (modeBtn && p1 && p1.mainWand) {
        modeBtn.textContent = p1.mainWand.fireMode === 'volley' ? '✦ VOLLEY' : '▶ SINGLE';
      }
      if (infBtn) {
        infBtn.textContent = `∞ Mana: ${this.sandbox.infiniteMana ? 'ON' : 'OFF'}`;
        infBtn.classList.toggle('active', this.sandbox.infiniteMana);
      }
      if (botBtn) {
        botBtn.textContent = this.sandbox.dummyMode === 'fight' ? '⚔ Dummy: Fight' : '🎯 Dummy: Stand';
        botBtn.classList.toggle('active', this.sandbox.dummyMode === 'fight');
      }
      if (arenaSel && this.arena) {
        arenaSel.value = this.arena.id;
      }
      this.updateSandboxMetrics();
    }

    applySandboxPreset(presetId) {
      const pOld = this.players[0];
      if (!pOld) return;
      const isIdeal = presetId === 'ideal_spam';
      const arch = isIdeal ? 'spam' : presetId;
      const fresh = new window.WizBat.BatWizard(pOld.id, {
        name: pOld.name,
        scheme: pOld.controlScheme,
        archetype: arch
      });
      fresh.lives = Infinity;
      fresh.x = pOld.x;
      fresh.y = pOld.y;
      fresh.invulnTimer = 0;

      if (isIdeal) {
        fresh.mainWand.attackSlots = ['spark_bolt'];
        fresh.mainWand.modSlots = ['reduce_recharge', 'mod_rapid_loop', 'speed_up'];
        fresh.mainWand.slots = [...fresh.mainWand.attackSlots, ...fresh.mainWand.modSlots];
        fresh.mainWand.fireMode = 'single';
        fresh.addTrait('quick_hands');
        fresh.addTrait('echo_cast');
        fresh.addTrait('long_dash');
        fresh.mainWand.mana = fresh.mainWand.manaMax;
      }

      this.players[0] = fresh;
      this.resetSandboxMetrics();
      this.updateSandboxPanel();
      this.updateHUD(true);
    }

    addForgeChat(senderName, color, rawText) {
      const clean = String(rawText || '').replace(/[\u0000-\u001f\u007f-\u009f<>]/g, '').trim().slice(0, 80);
      if (!clean) return;
      this.forgeChat = this.forgeChat || [];
      this.forgeChat.push({
        name: String(senderName || 'Wizard').slice(0, 16),
        color: color || '#38bdf8',
        text: clean,
        t: Date.now()
      });
      if (this.forgeChat.length > 18) this.forgeChat.splice(0, this.forgeChat.length - 18);
      this.renderForgeChat();
      this.broadcastPhoneHud(performance.now(), true);
      window.WizBat.sound.playCraftClick();
    }

    renderForgeChat() {
      const el = document.getElementById('forge-chat-log');
      if (!el) return;
      if (!this.forgeChat || this.forgeChat.length === 0) {
        el.innerHTML = '<span style="color:#64748b">💬 Forge Chat — talk strats or trash-talk while building!</span>';
        return;
      }
      el.innerHTML = this.forgeChat
        .slice(-10)
        .map((m) => `<div><strong style="color:${m.color}">${escapeHtml(m.name)}:</strong> ${escapeHtml(m.text)}</div>`)
        .join('');
      el.scrollTop = el.scrollHeight;
    }

    renderEncyclopediaIfNeeded() {
      const container = document.getElementById('help-body-encyc');
      if (!container || container.dataset.loaded) return;
      container.dataset.loaded = '1';
      const SPELLS = window.WizBat.SPELLS || {};
      const TRAITS = window.WizBat.TRAITS || {};
      const atks = Object.values(SPELLS).filter((s) => window.WizBat.isAttackSpell(s));
      const mods = Object.values(SPELLS).filter((s) => !window.WizBat.isAttackSpell(s));
      const traits = Object.values(TRAITS);
      const card = (icon, name, color, meta, desc) =>
        `<div style="padding:6px 8px;border-radius:8px;border:1px solid ${color}55;background:rgba(15,23,42,0.8);font-size:11px;">` +
        `<div style="font-weight:800;color:${color}">${icon} ${escapeHtml(name)} <span style="color:#94a3b8;font-weight:600">(${escapeHtml(meta)})</span></div>` +
        `<div style="color:#cbd5e1;font-size:10px;margin-top:2px">${escapeHtml(desc || '')}</div></div>`;
      container.innerHTML =
        `<h3 style="margin:0;color:#f472b6">⚔ Attack Spells (${atks.length})</h3>` +
        `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;">${atks.map((s) => card(s.icon, s.name, s.color || '#38bdf8', `${s.mana} MP • ${s.damage || 0} DMG`, s.desc)).join('')}</div>` +
        `<h3 style="margin:6px 0 0;color:#38bdf8">✦ Shared Modifiers &amp; Multicasts (${mods.length})</h3>` +
        `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;">${mods.map((s) => card(s.icon, s.name, s.color || '#c084fc', `${s.mana >= 0 ? s.mana : '+' + Math.abs(s.mana)} MP`, s.desc)).join('')}</div>` +
        `<h3 style="margin:6px 0 0;color:#fde047">🦇 Bat Traits (${traits.length})</h3>` +
        `<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:6px;">${traits.map((t) => card(t.icon, t.name, t.color || '#fbbf24', t.tag || 'TRAIT', t.desc)).join('')}</div>`;
    }

    renderHudGroup(container, list) {
      const TRAITS = window.WizBat.TRAITS;
      const html = list
        .map((p) => {
          const wand = p.activeWand;
          const hpPct = Math.max(0, Math.min(100, (p.hp / p.maxHp) * 100));
          const manaPct = wand.isChaos
            ? Math.max(0, Math.min(100, (wand.charges / (wand.maxCharges || 16)) * 100))
            : Math.max(0, Math.min(100, (wand.mana / wand.manaMax) * 100));
          const crowns = '👑'.repeat(p.roundWins);
          const atkCount = Array.isArray(wand.attackSlots) ? wand.attackSlots.filter(Boolean).length : 0;
          const modCount = Array.isArray(wand.modSlots) ? wand.modSlots.filter(Boolean).length : 0;
          const modeTag =
            !wand.isChaos && wand.isBucketWand
              ? wand.fireMode === 'volley'
                ? '<span class="hud-mode-tag volley">✦ VOLLEY</span>'
                : '<span class="hud-mode-tag single">▶ SINGLE</span>'
              : '';
          const wandSummary = !p.alive && p.lives <= 0
            ? '💀 ELIMINATED'
            : wand.isChaos
            ? `★ ${wand.name} (${wand.charges}/${wand.maxCharges || wand.charges} SHOTS)`
            : wand.isBucketWand
            ? `✦ ${atkCount}A+${modCount}M • ${Math.floor(wand.mana)}/${wand.manaMax} MP`
            : `✦ ${wand.slots.filter(Boolean).length}-Slot • ${Math.floor(wand.mana)}/${wand.manaMax} MP`;
          const wandText = `<span class="hud-wand-txt">${wandSummary}</span>${modeTag}`;

          const traitIcons = p.traits
            .slice(-4)
            .map((tid) => {
              const tr = TRAITS[tid];
              return tr ? `<span style="color:${tr.color}" title="${tr.name}">${tr.icon}</span>` : '';
            })
            .join(' ');

          const lifeHearts = isFinite(p.lives) ? '♥'.repeat(p.lives) : `${p.roundKills} ⚔`;

          return `
            <div class="hud-player-card" style="--p-color:${p.color};opacity:${p.lives <= 0 && !p.alive ? 0.55 : 1}">
              <div class="hud-p-top">
                <span class="hud-p-name">${p.isBot ? '🤖' : '🦇'} ${escapeHtml(p.name)}</span>
                <span class="hud-p-score">${lifeHearts}</span>
              </div>
              <div class="hud-bar-row">
                <div class="hud-bar"><div class="hud-bar-fill hud-bar-hp" style="width:${hpPct}%"></div></div>
                <div class="hud-bar"><div class="hud-bar-fill hud-bar-mana" style="width:${manaPct}%"></div></div>
              </div>
              <div class="hud-p-top" style="margin-bottom:0">
                <span class="hud-wand-line ${wand.isChaos ? 'chaos' : ''}">${wandText}</span>
                <span class="hud-p-crowns">${traitIcons} ${crowns}</span>
              </div>
            </div>
          `;
        })
        .join('');
      if (container._lastHtml !== html) {
        container._lastHtml = html;
        container.innerHTML = html;
      }
    }
  }

  window.WizBat.enterPhoneMode = function () {
    const oldCss = document.getElementById('main-stylesheet');
    const phoneCss = document.createElement('link');
    phoneCss.rel = 'stylesheet';
    phoneCss.href = 'phone.css?v=8';
    document.head.appendChild(phoneCss);
    if (oldCss) oldCss.disabled = true;

    const loadClient = () => {
      document.body.className = 'live-play';
      document.body.innerHTML = window.WizBat.PHONE_HTML;
      if (window.WizBat.initPhoneClient) {
        window.WizBat.initPhoneClient();
      }
      if (window.WizBat.crashLog && window.WizBat.crashLog.initUI) {
        window.WizBat.crashLog.initUI();
      }
    };

    if (window.WizBat.initPhoneClient && window.WizBat.PHONE_HTML) {
      loadClient();
      return;
    }
    const s = document.createElement('script');
    s.src = 'src/phoneClient.js?v=8';
    s.onload = loadClient;
    s.onerror = () => {
      document.body.innerHTML = '<div style="color:#fda4af;padding:24px;font-family:system-ui">Failed to load Phone Mode (src/phoneClient.js). Please refresh.</div>';
    };
    document.body.appendChild(s);
  };

  window.addEventListener('DOMContentLoaded', () => {
    if (window.__WIZBAT_PHONE_MODE__ && !window.__WIZBAT_OFFLINE__) {
      window.WizBat.enterPhoneMode();
    } else {
      window.WizBat.game = new Game();
    }
  });
})();
