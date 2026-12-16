// Lightweight Edge-Hugging Multi-Touch Overlay for Offline / Mobile Direct Play
window.WizBat = window.WizBat || {};

(function () {
  class TouchControls {
    constructor() {
      this.enabled = false;
      this.forced = null; // null = auto-detect, true/false = manual toggle
      this._lastInputWasTouch = null; // tracks live input modality (touch vs mouse/keyboard)
      this.overlay = null;
      this.moveTouchId = null;
      this.moveOrigin = { x: 0, y: 0 };
      this.aimTouchId = null;
      this.aimOrigin = { x: 0, y: 0 };
      this.aimDragged = false;
      this.lastTickAt = 0;

      if (typeof document !== 'undefined') {
        window.addEventListener('DOMContentLoaded', () => this.init());
      }
    }

    isTouchCapable() {
      if (this.forced !== null) return this.forced;
      if (this._lastInputWasTouch === false) return false;
      if (this._lastInputWasTouch === true) return true;
      // Only auto-enable on touch-primary devices (phones/tablets), NOT Windows touchscreen laptops with a mouse!
      const coarse = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      const fine = !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches);
      return coarse && !fine;
    }

    isAllowedPointer(e) {
      if (!e) return false;
      // Only accept mouse clicks on touch controls when user manually toggled Touch UI ON for desktop testing
      if (e.pointerType === 'mouse' && this.forced !== true) return false;
      return true;
    }

    toggle() {
      this.forced = !this.isTouchCapable();
      this.syncState();
      return this.forced;
    }

    init() {
      const app = document.getElementById('app');
      if (!app) return;

      const wrap = document.createElement('div');
      wrap.id = 'touch-overlay';
      wrap.className = 'touch-overlay hidden';
      wrap.innerHTML = `
        <div id="tc-move-zone" class="tc-zone tc-left">
          <div class="tc-hint">MOVE / DIVE<br><small>Flick ▲ Jump</small></div>
          <div id="tc-move-ring" class="tc-ring"><div id="tc-move-dot" class="tc-dot"></div></div>
        </div>
        <div id="tc-aim-zone" class="tc-zone tc-right">
          <div class="tc-hint">HOLD = FIRE<br><small>Drag = Aim</small></div>
        </div>
        <div class="tc-buttons-left">
          <button type="button" id="tc-shield" class="tc-btn tc-cyan">SHIELD</button>
          <button type="button" id="tc-jump" class="tc-btn tc-green">FLAP</button>
        </div>
        <div class="tc-buttons-right">
          <button type="button" id="tc-dash" class="tc-btn tc-purple">DASH</button>
          <button type="button" id="tc-swap" class="tc-btn tc-gold">SWAP</button>
          <button type="button" id="tc-mode" class="tc-btn tc-blue">▶ 1x</button>
        </div>
      `;
      app.appendChild(wrap);
      this.overlay = wrap;

      this.moveZone = document.getElementById('tc-move-zone');
      this.moveRing = document.getElementById('tc-move-ring');
      this.moveDot = document.getElementById('tc-move-dot');
      this.aimZone = document.getElementById('tc-aim-zone');
      this.modeBtn = document.getElementById('tc-mode');

      this.bindZones();
      this.bindButtons();
      this.bindModalityListeners();
      this.pollLoop();
    }

    bindModalityListeners() {
      const switchToDesktop = () => {
        if (this.forced === true) return;
        if (this._lastInputWasTouch !== false) {
          this._lastInputWasTouch = false;
          this.moveTouchId = null;
          this.aimTouchId = null;
          this._jumpBtnHeld = false;
          if (this.moveRing) this.moveRing.style.display = 'none';
          this.syncState();
        }
      };
      window.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch') {
          if (this.forced !== false && this._lastInputWasTouch !== true) {
            this._lastInputWasTouch = true;
            this.syncState();
          }
        } else if (e.pointerType === 'mouse') {
          switchToDesktop();
        }
      }, true);
      window.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'mouse') switchToDesktop();
      }, { passive: true });
      window.addEventListener('keydown', () => switchToDesktop(), { passive: true });
    }

    bindZones() {
      const inp = () => window.WizBat.input;
      const isAppRotated = () => {
        const appEl = document.getElementById('app');
        return !!(appEl && appEl.classList.contains('rotated'));
      };
      const toLocalPt = (e) => (isAppRotated()
        ? { x: e.clientY, y: (window.innerWidth || 0) - e.clientX }
        : { x: e.clientX, y: e.clientY });

      this.moveZone.addEventListener('pointerdown', (e) => {
        if (!this.isAllowedPointer(e)) return;
        if (this.moveTouchId !== null) return;
        e.preventDefault();
        this.moveTouchId = e.pointerId;
        try { this.moveZone.setPointerCapture(e.pointerId); } catch (_) {}
        const pt = toLocalPt(e);
        this.moveOrigin = pt;
        this.moveRing.style.display = 'block';
        this.moveRing.style.left = pt.x + 'px';
        this.moveRing.style.top = pt.y + 'px';
        this.moveDot.style.transform = 'translate(-50%, -50%)';
      });

      this.moveZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.moveTouchId || !inp()) return;
        e.preventDefault();
        const maxR = 46;
        const pt = toLocalPt(e);
        const dx = pt.x - this.moveOrigin.x;
        const dy = pt.y - this.moveOrigin.y;
        const dist = Math.hypot(dx, dy) || 1;
        const clamped = Math.min(maxR, dist);
        const nx = (dx / dist) * (clamped / maxR);
        const ny = (dy / dist) * (clamped / maxR);
        this.moveDot.style.transform = `translate(calc(-50% + ${(nx * maxR).toFixed(1)}px), calc(-50% + ${(ny * maxR).toFixed(1)}px))`;

        const mx = Math.abs(nx) < 0.14 ? 0 : nx;
        const my = Math.abs(ny) < 0.22 ? 0 : ny;
        const flickUp = ny < -0.62;
        if (flickUp && !this._flickJumped) {
          this._flickJumped = true;
          inp().triggerTouchEdge('jumpPressed');
        } else if (ny > -0.35) {
          this._flickJumped = false;
        }
        inp().setTouchHeld({ moveX: mx, moveY: my, jumpHeld: flickUp || this._jumpBtnHeld });
      });

      const endMove = (e) => {
        if (e.pointerId !== this.moveTouchId) return;
        this.moveTouchId = null;
        this._flickJumped = false;
        this.moveRing.style.display = 'none';
        if (inp()) inp().setTouchHeld({ moveX: 0, moveY: 0, jumpHeld: !!this._jumpBtnHeld });
      };
      this.moveZone.addEventListener('pointerup', endMove);
      this.moveZone.addEventListener('pointercancel', endMove);

      this.aimZone.addEventListener('pointerdown', (e) => {
        if (!this.isAllowedPointer(e)) return;
        if (this.aimTouchId !== null) return;
        e.preventDefault();
        this.aimTouchId = e.pointerId;
        try { this.aimZone.setPointerCapture(e.pointerId); } catch (_) {}
        this.aimOrigin = toLocalPt(e);
        this.aimDragged = false;
        if (inp()) {
          inp().setTouchHeld({ shootHeld: true, autoAim: true });
          inp().triggerTouchEdge('shootPressed');
        }
      });

      this.aimZone.addEventListener('pointermove', (e) => {
        if (e.pointerId !== this.aimTouchId || !inp()) return;
        e.preventDefault();
        const pt = toLocalPt(e);
        const dx = pt.x - this.aimOrigin.x;
        const dy = pt.y - this.aimOrigin.y;
        if (Math.hypot(dx, dy) > 12) {
          this.aimDragged = true;
          inp().setTouchHeld({ aimAngle: Math.atan2(dy, dx), autoAim: false });
        }
      });

      const endAim = (e) => {
        if (e.pointerId !== this.aimTouchId) return;
        this.aimTouchId = null;
        if (inp()) {
          inp().setTouchHeld({ shootHeld: false, autoAim: false, aimAngle: null });
          inp().triggerTouchEdge('shootReleased');
        }
      };
      this.aimZone.addEventListener('pointerup', endAim);
      this.aimZone.addEventListener('pointercancel', endAim);
    }

    bindButtons() {
      const inp = () => window.WizBat.input;
      const tap = (id, edge) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.addEventListener('pointerdown', (e) => {
          if (!this.isAllowedPointer(e)) return;
          e.preventDefault();
          e.stopPropagation();
          if (inp()) inp().triggerTouchEdge(edge);
        });
      };

      const jumpBtn = document.getElementById('tc-jump');
      if (jumpBtn) {
        jumpBtn.addEventListener('pointerdown', (e) => {
          if (!this.isAllowedPointer(e)) return;
          e.preventDefault();
          e.stopPropagation();
          this._jumpBtnHeld = true;
          if (inp()) {
            inp().setTouchHeld({ jumpHeld: true });
            inp().triggerTouchEdge('jumpPressed');
          }
        });
        const endJ = () => {
          this._jumpBtnHeld = false;
          if (inp()) inp().setTouchHeld({ jumpHeld: false });
        };
        jumpBtn.addEventListener('pointerup', endJ);
        jumpBtn.addEventListener('pointercancel', endJ);
      }

      tap('tc-shield', 'parryPressed');
      tap('tc-dash', 'dashPressed');
      tap('tc-swap', 'swapPressed');
      tap('tc-mode', 'toggleVolleyPressed');
    }

    syncState() {
      const g = window.WizBat.game;
      const active = !!(g && g.state === 'PLAYING' && this.isTouchCapable());
      if (this._lastActive !== active) {
        this._lastActive = active;
        if (this.overlay) {
          this.overlay.classList.toggle('hidden', !active);
        }
        if (window.WizBat.input && window.WizBat.input.setTouchActive) {
          window.WizBat.input.setTouchActive(active);
        }
      }
      if (active && g && g.players && g.players[0] && g.players[0].mainWand && this.modeBtn) {
        const isV = g.players[0].mainWand.fireMode === 'volley';
        const txt = isV ? '✦ ALL' : '▶ 1x';
        if (this._lastModeText !== txt) {
          this._lastModeText = txt;
          this.modeBtn.textContent = txt;
        }
      }
    }

    pollLoop() {
      const now = performance.now();
      if (now - this.lastTickAt > 120) {
        this.lastTickAt = now;
        this.syncState();
      }
      requestAnimationFrame(() => this.pollLoop());
    }
  }

  window.WizBat.touchControls = new TouchControls();
})();
