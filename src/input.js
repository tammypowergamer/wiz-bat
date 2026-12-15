// Unified Keyboard + Gamepad Couch Input Manager for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  class InputManager {
    constructor() {
      this.keys = new Set();
      this.prevKeys = new Set();
      this.justPressedKeys = new Set();
      this.mouse = {
        x: 1000,
        y: 560,
        screenX: 0,
        screenY: 0,
        down: false,
        justPressed: false,
        justReleased: false,
        rightDown: false,
        rightPressed: false,
        active: false,
        keyboardOnly: false,
        lastMoveAt: 0
      };
      this.prevPads = new Map();
      this.phones = new Map();
      this.touchOverride = {
        active: false,
        moveX: 0,
        moveY: 0,
        aimAngle: null,
        autoAim: false,
        jumpHeld: false,
        shootHeld: false,
        edges: {}
      };
      this.canvasRect = null;
      this.worldTransform = { ox: 0, oy: 0, scale: 1, camX: 1000, camY: 562, cw: 1280, ch: 720 };

      window.addEventListener('keydown', (e) => {
        const tag = e.target && e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(e.code)) {
          e.preventDefault();
        }
        if (!this.keys.has(e.code)) {
          this.justPressedKeys.add(e.code);
        }
        this.keys.add(e.code);
      });

      window.addEventListener('keyup', (e) => {
        this.keys.delete(e.code);
      });

      window.addEventListener('blur', () => {
        this.keys.clear();
        this.justPressedKeys.clear();
        this.mouse.down = false;
      });
    }

    syncMousePos(e) {
      if (!this.canvas || !e || typeof e.clientX !== 'number') return;
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.mouse.screenX = (e.clientX - rect.left) * (this.canvas.width / rect.width);
      this.mouse.screenY = (e.clientY - rect.top) * (this.canvas.height / rect.height);
      this.updateMouseWorld();
    }

    bindCanvas(canvas) {
      this.canvas = canvas;
      canvas.addEventListener('contextmenu', (e) => e.preventDefault());
      const isUiTarget = (el) => {
        if (!el || !el.closest) return false;
        return !!el.closest('button, select, input, textarea, a, label, #sandbox-panel, .overlay-screen, #top-controls, .tc-btn, #crash-log-modal');
      };
      window.addEventListener('mousemove', (e) => {
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
        this.syncMousePos(e);
        this.mouse.active = true;
        this.mouse.keyboardOnly = false;
        this.mouse.lastMoveAt = performance.now();
      });
      window.addEventListener('mousedown', (e) => {
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
        if (isUiTarget(e.target)) return;
        this.syncMousePos(e);
        if (e.button === 0) {
          this.mouse.down = true;
          this.mouse.justPressed = true;
          this.mouse.active = true;
          this.mouse.keyboardOnly = false;
          this.mouse.lastMoveAt = performance.now();
        } else if (e.button === 2) {
          this.mouse.rightDown = true;
          this.mouse.rightPressed = true;
          this.mouse.active = true;
          this.mouse.keyboardOnly = false;
          this.mouse.lastMoveAt = performance.now();
        }
      });
      window.addEventListener('mouseup', (e) => {
        if (e.sourceCapabilities && e.sourceCapabilities.firesTouchEvents) return;
        this.syncMousePos(e);
        if (e.button === 0) {
          if (this.mouse.down) {
            this.mouse.justReleased = true;
            this.mouse.lastMoveAt = performance.now();
          }
          this.mouse.down = false;
        }
        if (e.button === 2) this.mouse.rightDown = false;
      });
    }

    updateMouseWorld() {
      const t = this.worldTransform;
      this.mouse.x = (this.mouse.screenX - t.cw * 0.5) / t.scale + t.camX;
      this.mouse.y = (this.mouse.screenY - t.ch * 0.5) / t.scale + t.camY;
    }

    setWorldTransform(cw, ch, camX, camY, scale) {
      this.worldTransform.cw = cw;
      this.worldTransform.ch = ch;
      this.worldTransform.camX = camX;
      this.worldTransform.camY = camY;
      this.worldTransform.scale = scale;
      this.updateMouseWorld();
    }

    isKeyDown(code) {
      return this.keys.has(code);
    }

    wasKeyPressed(code) {
      return this.justPressedKeys.has(code) || (this.keys.has(code) && !this.prevKeys.has(code));
    }

    getConnectedGamepads() {
      const raw = navigator.getGamepads ? navigator.getGamepads() : [];
      const list = [];
      for (let i = 0; i < raw.length; i++) {
        if (raw[i] && raw[i].connected) list.push(raw[i]);
      }
      return list;
    }

    readPlayerInput(scheme, playerEntity, allowMouseP1) {
      const state = {
        moveX: 0,
        moveY: 0,
        jumpHeld: false,
        jumpPressed: false,
        shootHeld: false,
        shootPressed: false,
        shootReleased: false,
        swapPressed: false,
        dashPressed: false,
        parryPressed: false,
        toggleVolleyPressed: false,
        aimAngle: null,
        autoAim: false,
        aimAssist: false,
        // Menu navigation edges
        menuLeft: false,
        menuRight: false,
        menuUp: false,
        menuDown: false,
        menuConfirm: false,
        menuAlt: false,
        menuRemove: false,
        menuAutoBest: false
      };

      if (scheme === 'kb1') {
        const left = this.isKeyDown('KeyA');
        const right = this.isKeyDown('KeyD');
        const up = this.isKeyDown('KeyW');
        const down = this.isKeyDown('KeyS');
        state.moveX = (right ? 1 : 0) - (left ? 1 : 0);
        state.moveY = (down ? 1 : 0) - (up ? 1 : 0);

        state.jumpHeld = up || this.isKeyDown('Space');
        state.jumpPressed = this.wasKeyPressed('KeyW') || this.wasKeyPressed('Space');

        const kbShoot = this.isKeyDown('KeyF') || this.isKeyDown('ControlLeft');
        const kbShootPress = this.wasKeyPressed('KeyF') || this.wasKeyPressed('ControlLeft');
        const kbShootRel =
          (!this.isKeyDown('KeyF') && this.prevKeys.has('KeyF')) ||
          (!this.isKeyDown('ControlLeft') && this.prevKeys.has('ControlLeft'));
        if (kbShootPress && !this.mouse.down && (performance.now() - this.mouse.lastMoveAt > 1200)) {
          this.mouse.keyboardOnly = true;
        }
        const useMouse = allowMouseP1 && this.mouse.active && !this.mouse.keyboardOnly;

        state.shootHeld = kbShoot || (useMouse && this.mouse.down);
        state.shootPressed = kbShootPress || (useMouse && this.mouse.justPressed);
        state.shootReleased = kbShootRel || (useMouse && this.mouse.justReleased);
        state.swapPressed = this.wasKeyPressed('KeyG') || this.wasKeyPressed('KeyQ');
        state.dashPressed = this.wasKeyPressed('KeyE') || this.wasKeyPressed('ShiftLeft');
        state.parryPressed = this.wasKeyPressed('KeyC') || this.wasKeyPressed('KeyV') || (useMouse && this.mouse.rightPressed);
        state.toggleVolleyPressed = this.wasKeyPressed('Tab') || this.wasKeyPressed('KeyX');

        if (useMouse && playerEntity) {
          this.updateMouseWorld();
          const dx = this.mouse.x - playerEntity.x;
          const dy = this.mouse.y - playerEntity.y;
          if (dx * dx + dy * dy >= 144) {
            state.aimAngle = Math.atan2(dy, dx);
          } else if (typeof playerEntity.aimAngle === 'number') {
            state.aimAngle = playerEntity.aimAngle;
          }
        }

        state.menuLeft = this.wasKeyPressed('KeyA');
        state.menuRight = this.wasKeyPressed('KeyD');
        state.menuUp = this.wasKeyPressed('KeyW');
        state.menuDown = this.wasKeyPressed('KeyS');
        state.menuConfirm = this.wasKeyPressed('KeyF') || this.wasKeyPressed('Space');
        state.menuAlt = this.wasKeyPressed('KeyG') || this.wasKeyPressed('KeyQ') || this.wasKeyPressed('ShiftLeft');
        state.menuRemove = this.wasKeyPressed('KeyE') || this.wasKeyPressed('Backspace') || this.wasKeyPressed('Delete');
        state.menuAutoBest = this.wasKeyPressed('KeyR') || this.wasKeyPressed('KeyC');

        if (this.touchOverride && this.touchOverride.active) {
          const to = this.touchOverride;
          if (Math.abs(to.moveX) > 0.05) state.moveX = to.moveX;
          if (Math.abs(to.moveY) > 0.05) state.moveY = to.moveY;
          if (to.jumpHeld) state.jumpHeld = true;
          if (to.shootHeld) state.shootHeld = true;
          if (to.autoAim) state.autoAim = true;
          else if (typeof to.aimAngle === 'number' && !Number.isNaN(to.aimAngle)) {
            state.aimAngle = to.aimAngle;
          }
          for (const k of Object.keys(to.edges)) {
            if (to.edges[k]) state[k] = true;
          }
        }
      } else if (scheme === 'kb2') {
        const left = this.isKeyDown('ArrowLeft');
        const right = this.isKeyDown('ArrowRight');
        const up = this.isKeyDown('ArrowUp');
        const down = this.isKeyDown('ArrowDown');
        state.moveX = (right ? 1 : 0) - (left ? 1 : 0);
        state.moveY = (down ? 1 : 0) - (up ? 1 : 0);

        state.jumpHeld = up;
        state.jumpPressed = this.wasKeyPressed('ArrowUp');
        state.shootHeld =
          this.isKeyDown('KeyK') ||
          this.isKeyDown('Slash') ||
          this.isKeyDown('Numpad0') ||
          this.isKeyDown('ControlRight') ||
          this.isKeyDown('Enter');
        state.shootPressed =
          this.wasKeyPressed('KeyK') ||
          this.wasKeyPressed('Slash') ||
          this.wasKeyPressed('Numpad0') ||
          this.wasKeyPressed('ControlRight') ||
          this.wasKeyPressed('Enter');
        state.shootReleased =
          (!this.isKeyDown('KeyK') && this.prevKeys.has('KeyK')) ||
          (!this.isKeyDown('Slash') && this.prevKeys.has('Slash')) ||
          (!this.isKeyDown('Numpad0') && this.prevKeys.has('Numpad0')) ||
          (!this.isKeyDown('ControlRight') && this.prevKeys.has('ControlRight')) ||
          (!this.isKeyDown('Enter') && this.prevKeys.has('Enter'));
        state.swapPressed =
          this.wasKeyPressed('KeyL') ||
          this.wasKeyPressed('Period') ||
          this.wasKeyPressed('Numpad1');
        state.dashPressed =
          this.wasKeyPressed('KeyJ') ||
          this.wasKeyPressed('ShiftRight') ||
          this.wasKeyPressed('Numpad2');
        state.parryPressed =
          this.wasKeyPressed('KeyM') ||
          this.wasKeyPressed('AltRight') ||
          this.wasKeyPressed('Numpad3') ||
          this.wasKeyPressed('Quote');
        state.toggleVolleyPressed = this.wasKeyPressed('Backslash') || this.wasKeyPressed('KeyB');

        state.menuLeft = this.wasKeyPressed('ArrowLeft');
        state.menuRight = this.wasKeyPressed('ArrowRight');
        state.menuUp = this.wasKeyPressed('ArrowUp');
        state.menuDown = this.wasKeyPressed('ArrowDown');
        state.menuConfirm = state.shootPressed;
        state.menuAlt = state.swapPressed || this.wasKeyPressed('ShiftRight');
        state.menuRemove = this.wasKeyPressed('KeyJ') || this.wasKeyPressed('Backspace') || this.wasKeyPressed('Delete');
        state.menuAutoBest = this.wasKeyPressed('KeyM') || this.wasKeyPressed('KeyO');
      } else if (scheme && scheme.startsWith('pad')) {
        const padIdx = parseInt(scheme.slice(3), 10);
        const pads = navigator.getGamepads ? navigator.getGamepads() : [];
        const pad = pads[padIdx];
        if (pad && pad.connected) {
          const prev = this.prevPads.get(padIdx) || { buttons: [], lx: 0, ly: 0 };
          const btn = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed);
          const was = (i) => !!(prev.buttons[i]);
          const pressed = (i) => btn(i) && !was(i);

          let lx = pad.axes[0] || 0;
          let ly = pad.axes[1] || 0;
          if (Math.abs(lx) < 0.22) lx = 0;
          if (Math.abs(ly) < 0.22) ly = 0;

          if (btn(14)) lx = -1;
          if (btn(15)) lx = 1;
          if (btn(12)) ly = -1;
          if (btn(13)) ly = 1;

          state.moveX = lx;
          state.moveY = ly;

          // Right stick 360 aim
          const rx = pad.axes[2] || 0;
          const ry = pad.axes[3] || 0;
          if (Math.hypot(rx, ry) > 0.28) {
            state.aimAngle = Math.atan2(ry, rx);
          }

          state.jumpHeld = btn(0);
          state.jumpPressed = pressed(0);
          state.shootHeld = btn(7) || btn(5) || btn(2);
          state.shootPressed = pressed(7) || pressed(5) || pressed(2);
          state.shootReleased = (was(7) && !btn(7)) || (was(5) && !btn(5)) || (was(2) && !btn(2));
          state.swapPressed = pressed(3);
          state.dashPressed = pressed(1);
          state.parryPressed = pressed(4) || pressed(6);
          state.toggleVolleyPressed = pressed(12); // D-Pad Up single-press toggles Single vs Volley

          state.menuLeft = (lx < -0.55 && prev.lx >= -0.55) || pressed(14);
          state.menuRight = (lx > 0.55 && prev.lx <= 0.55) || pressed(15);
          state.menuUp = (ly < -0.55 && prev.ly >= -0.55) || pressed(12);
          state.menuDown = (ly > 0.55 && prev.ly <= 0.55) || pressed(13);
          state.menuConfirm = pressed(0) || pressed(2) || pressed(9);
          state.menuAlt = pressed(3);
          state.menuRemove = pressed(1);
          state.menuAutoBest = pressed(4) || pressed(8);
        }
      } else if (scheme && scheme.startsWith('phone:')) {
        const phoneId = scheme.slice(6);
        const rec = this.phones.get(phoneId);
        if (rec) {
          const h = rec.held;
          const e = rec.edges;
          state.moveX = h.moveX;
          state.moveY = h.moveY;
          if (typeof h.aimAngle === 'number' && !Number.isNaN(h.aimAngle)) {
            state.aimAngle = h.aimAngle;
          }
          state.autoAim = !!h.autoAim;
          state.aimAssist = !!h.aimAssist;
          state.jumpHeld = !!h.jumpHeld;
          state.shootHeld = !!h.shootHeld;
          state.jumpPressed = !!e.jumpPressed;
          state.shootPressed = !!e.shootPressed;
          state.shootReleased = !!e.shootReleased;
          state.swapPressed = !!e.swapPressed;
          state.dashPressed = !!e.dashPressed;
          state.parryPressed = !!e.parryPressed;
          state.toggleVolleyPressed = !!e.toggleVolleyPressed;
          state.menuLeft = !!e.menuLeft;
          state.menuRight = !!e.menuRight;
          state.menuUp = !!e.menuUp;
          state.menuDown = !!e.menuDown;
          state.menuConfirm = !!e.menuConfirm;
          state.menuAlt = !!e.menuAlt;
          state.menuRemove = !!e.menuRemove;
          state.menuAutoBest = !!e.menuAutoBest;
        }
      }

      return state;
    }

    setPhoneInput(phoneId, payload) {
      if (!phoneId || !payload) return;
      let rec = this.phones.get(phoneId);
      if (!rec) {
        rec = {
          held: { moveX: 0, moveY: 0, aimAngle: null, autoAim: false, aimAssist: false, jumpHeld: false, shootHeld: false },
          edges: {}
        };
        this.phones.set(phoneId, rec);
      }
      if (typeof payload.moveX === 'number') rec.held.moveX = Math.max(-1, Math.min(1, payload.moveX));
      if (typeof payload.moveY === 'number') rec.held.moveY = Math.max(-1, Math.min(1, payload.moveY));
      if (typeof payload.aimAngle === 'number') rec.held.aimAngle = payload.aimAngle;
      if (typeof payload.autoAim === 'boolean') rec.held.autoAim = payload.autoAim;
      if (typeof payload.aimAssist === 'boolean') rec.held.aimAssist = payload.aimAssist;
      if (typeof payload.jumpHeld === 'boolean') rec.held.jumpHeld = payload.jumpHeld;
      if (typeof payload.shootHeld === 'boolean') rec.held.shootHeld = payload.shootHeld;

      const edgeKeys = [
        'jumpPressed', 'shootPressed', 'shootReleased',
        'swapPressed', 'dashPressed', 'parryPressed', 'toggleVolleyPressed',
        'menuLeft', 'menuRight', 'menuUp', 'menuDown',
        'menuConfirm', 'menuAlt', 'menuRemove', 'menuAutoBest'
      ];
      for (const k of edgeKeys) {
        if (payload[k]) rec.edges[k] = true;
      }
    }

    removePhone(phoneId) {
      this.phones.delete(phoneId);
    }

    setTouchActive(flag) {
      this.touchOverride.active = !!flag;
      if (!flag) {
        this.touchOverride.moveX = 0;
        this.touchOverride.moveY = 0;
        this.touchOverride.aimAngle = null;
        this.touchOverride.jumpHeld = false;
        this.touchOverride.shootHeld = false;
        this.touchOverride.autoAim = false;
        this.touchOverride.edges = {};
      }
    }

    setTouchHeld(patch) {
      if (!patch) return;
      if (typeof patch.moveX === 'number') this.touchOverride.moveX = Math.max(-1, Math.min(1, patch.moveX));
      if (typeof patch.moveY === 'number') this.touchOverride.moveY = Math.max(-1, Math.min(1, patch.moveY));
      if (patch.aimAngle === null || typeof patch.aimAngle === 'number') this.touchOverride.aimAngle = patch.aimAngle;
      if (typeof patch.autoAim === 'boolean') this.touchOverride.autoAim = patch.autoAim;
      if (typeof patch.jumpHeld === 'boolean') this.touchOverride.jumpHeld = patch.jumpHeld;
      if (typeof patch.shootHeld === 'boolean') this.touchOverride.shootHeld = patch.shootHeld;
    }

    triggerTouchEdge(edgeName) {
      if (edgeName) this.touchOverride.edges[edgeName] = true;
    }

    endFrame() {
      this.prevKeys = new Set(this.keys);
      this.justPressedKeys.clear();
      this.mouse.justPressed = false;
      this.mouse.justReleased = false;
      this.mouse.rightPressed = false;
      this.touchOverride.edges = {};
      for (const rec of this.phones.values()) {
        rec.edges = {};
      }
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      for (let i = 0; i < pads.length; i++) {
        const p = pads[i];
        if (p && p.connected) {
          this.prevPads.set(i, {
            buttons: p.buttons.map((b) => b.pressed),
            lx: p.axes[0] || 0,
            ly: p.axes[1] || 0
          });
        }
      }
    }
  }

  window.WizBat.input = new InputManager();
})();
