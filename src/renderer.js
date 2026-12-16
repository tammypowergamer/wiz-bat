// Rich Arcane Gothic Canvas Renderer with Dynamic Camera & Varied Terrain for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  class Renderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: false }) || canvas.getContext('2d');
      this.isMobile = this.detectMobile();
      this._arenaCache = null;
      this._glowCache = new Map();
      this._viewBounds = { minX: -200, maxX: 2900, minY: -200, maxY: 1720 };
      const sw = window.WizBat.WORLD_W || 2700;
      const sh = window.WizBat.WORLD_H || 1520;
      this.stars = [];
      const starCount = this.isMobile ? 28 : 72;
      for (let i = 0; i < starCount; i++) {
        this.stars.push({
          x: Math.random() * sw,
          y: Math.random() * (sh * 0.85),
          r: 1.0 + Math.random() * 2.0,
          phase: Math.random() * Math.PI * 2,
          speed: 0.7 + Math.random() * 1.7
        });
      }
      this.resize();
      window.addEventListener('resize', () => this.resize());
    }

    detectMobile() {
      if (typeof window !== 'undefined' && window.__WIZBAT_IS_PHONE__) return true;
      const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
      if (/Android|iPhone|iPad|iPod|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(ua)) return true;
      const coarse = !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
      const fine = !!(typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(pointer: fine)').matches);
      const touchPts = typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0;
      const smallScreen = typeof window !== 'undefined' && Math.min(window.innerWidth || 1280, window.innerHeight || 720) <= 680;
      return (coarse && !fine) || (smallScreen && touchPts);
    }

    resize() {
      this.isMobile = this.detectMobile();
      const rotated = !!(this.canvas && this.canvas.classList.contains('rotated'));
      const rawW = Math.max(1, window.innerWidth || 960);
      const rawH = Math.max(1, window.innerHeight || 540);
      const vw = rotated ? rawH : rawW;
      const vh = rotated ? rawW : rawH;
      // Cap mobile backing resolution to <=960px wide at 1x DPR for smooth 60fps fill-rate
      const scale = this.isMobile
        ? Math.min(1, 960 / Math.max(vw, vh))
        : Math.min(window.devicePixelRatio || 1, 1.5);
      this.canvas.width = Math.max(1, Math.floor(vw * scale));
      this.canvas.height = Math.max(1, Math.floor(vh * scale));
    }

    isInView(x, y, pad = 60) {
      const b = this._viewBounds;
      return x + pad >= b.minX && x - pad <= b.maxX && y + pad >= b.minY && y - pad <= b.maxY;
    }

    getGlowSprite(color) {
      const key = color || '#ffffff';
      let spr = this._glowCache.get(key);
      if (spr) return spr;
      if (this._glowCache.size > 48) this._glowCache.clear();
      const size = 64;
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const gctx = c.getContext('2d');
      const half = size * 0.5;
      const grad = gctx.createRadialGradient(half, half, 2, half, half, half);
      grad.addColorStop(0, key);
      grad.addColorStop(0.45, key + (key.length === 7 ? '66' : ''));
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
      this._glowCache.set(key, c);
      return c;
    }

    getArenaBackdrop(arena, platforms) {
      const id = arena && arena.id ? arena.id : 'default';
      if (this._arenaCache && this._arenaCache.id === id) {
        return this._arenaCache.canvas;
      }
      const W = window.WizBat.WORLD_W || 2700;
      const H = window.WizBat.WORLD_H || 1520;
      const scale = this.isMobile ? 0.5 : 0.67;
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(W * scale));
      c.height = Math.max(1, Math.round(H * scale));
      const bctx = c.getContext('2d', { alpha: false }) || c.getContext('2d');
      bctx.save();
      bctx.scale(scale, scale);

      // 1. Sky gradient
      const grad = bctx.createLinearGradient(0, 0, 0, H);
      grad.addColorStop(0, arena.theme.skyTop);
      grad.addColorStop(1, arena.theme.skyBot);
      bctx.fillStyle = grad;
      bctx.fillRect(0, 0, W, H);

      // 2. Grand arcane moon glow
      const moonGrad = bctx.createRadialGradient(W * 0.5, 290, 20, W * 0.5, 290, 480);
      moonGrad.addColorStop(0, arena.theme.accent + '2c');
      moonGrad.addColorStop(0.5, arena.theme.accent + '0f');
      moonGrad.addColorStop(1, 'rgba(0,0,0,0)');
      bctx.fillStyle = moonGrad;
      bctx.fillRect(0, 0, W, H);

      // 3. Cathedral colonnade arches
      bctx.fillStyle = 'rgba(7, 4, 16, 0.34)';
      bctx.strokeStyle = 'rgba(7, 4, 16, 0.36)';
      bctx.lineWidth = 28;
      for (let i = 0; i < 6; i++) {
        const ax = 150 + i * 340;
        bctx.fillRect(ax - 22, 180, 44, 945);
        bctx.beginPath();
        bctx.arc(ax + 170, 220, 148, Math.PI, 0);
        bctx.stroke();
      }

      // 4. Open-bottom Abyssal Void mist
      if (arena.openBottom) {
        const voidGrad = bctx.createLinearGradient(0, H - 95, 0, H);
        voidGrad.addColorStop(0, 'rgba(88, 28, 135, 0)');
        voidGrad.addColorStop(0.55, 'rgba(126, 34, 206, 0.28)');
        voidGrad.addColorStop(1, 'rgba(168, 85, 247, 0.58)');
        bctx.fillStyle = voidGrad;
        bctx.fillRect(0, H - 95, W, 95);
      }

      // 5. Static torch glow halos & sconces
      for (const tc of arena.torches || []) {
        const rad = 140;
        const g = bctx.createRadialGradient(tc.x, tc.y, 4, tc.x, tc.y, rad);
        g.addColorStop(0, 'rgba(251, 191, 36, 0.24)');
        g.addColorStop(0.5, 'rgba(249, 115, 22, 0.08)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        bctx.fillStyle = g;
        bctx.beginPath();
        bctx.arc(tc.x, tc.y, rad, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillStyle = '#475569';
        bctx.fillRect(tc.x - 4, tc.y + 4, 8, 18);
      }

      // 6. All static platforms (solid stone, ramps, one-way ledges) baked once!
      const plats = platforms || arena.platforms || [];
      for (const p of plats) {
        if (p.moving || p.destructible || p.bouncy) continue;
        this.drawStaticPlatform(bctx, p, arena);
      }

      bctx.restore();
      this._arenaCache = { id, canvas: c };
      return c;
    }

    drawStaticPlatform(ctx, p, arena) {
      if (p.oneWay) {
        ctx.fillStyle = '#3b2b58';
        ctx.fillRect(p.x, p.y, p.w, p.h);
        ctx.fillStyle = arena.theme.accent;
        ctx.fillRect(p.x, p.y, p.w, 4);
        ctx.fillStyle = 'rgba(255,255,255,0.2)';
        for (let bx = p.x + 12; bx < p.x + p.w - 12; bx += 26) {
          ctx.fillRect(bx, p.y + 9, 12, 3);
        }
      } else if (p.ramp) {
        const isRise = p.ramp === 'rise';
        const xL = p.x;
        const xR = p.x + p.w;
        const yT = p.y;
        const yB = p.y + p.h;
        ctx.fillStyle = arena.theme.stone;
        ctx.beginPath();
        if (isRise) {
          ctx.moveTo(xL, yB);
          ctx.lineTo(xR, yT);
          ctx.lineTo(xR, yB);
        } else {
          ctx.moveTo(xL, yT);
          ctx.lineTo(xR, yB);
          ctx.lineTo(xL, yB);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,0.38)';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = arena.theme.stoneTop;
        ctx.lineWidth = 5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isRise) {
          ctx.moveTo(xL, yB);
          ctx.lineTo(xR, yT);
        } else {
          ctx.moveTo(xL, yT);
          ctx.lineTo(xR, yB);
        }
        ctx.stroke();
      } else {
        ctx.fillStyle = arena.theme.stone;
        ctx.fillRect(p.x, p.y, p.w, p.h);
        if (p.w >= 70 && p.h >= 40) {
          ctx.strokeStyle = 'rgba(0,0,0,0.22)';
          ctx.lineWidth = 1;
          const stepY = 26;
          for (let by = p.y + stepY; by < p.y + p.h; by += stepY) {
            ctx.beginPath();
            ctx.moveTo(p.x, by);
            ctx.lineTo(p.x + p.w, by);
            ctx.stroke();
          }
        }
        ctx.strokeStyle = 'rgba(0,0,0,0.34)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(p.x + 0.5, p.y + 0.5, p.w - 1, p.h - 1);
        if (p.y > 0) {
          ctx.fillStyle = arena.theme.stoneTop;
          ctx.fillRect(p.x, p.y, p.w, Math.min(7, p.h));
        }
      }
    }

    render(game) {
      const ctx = this.ctx;
      const W = window.WizBat.WORLD_W;
      const H = window.WizBat.WORLD_H;
      const cw = this.canvas.width;
      const ch = this.canvas.height;

      ctx.fillStyle = '#07050f';
      ctx.fillRect(0, 0, cw, ch);

      const baseScale = Math.min(cw / W, ch / H);
      const cam = game.camera || { x: W * 0.5, y: H * 0.5, zoom: 1 };
      const totalScale = baseScale * cam.zoom;

      // Compute visible world bounds for fast viewport culling
      const halfVisW = (cw * 0.5) / totalScale;
      const halfVisH = (ch * 0.5) / totalScale;
      this._viewBounds.minX = cam.x - halfVisW;
      this._viewBounds.maxX = cam.x + halfVisW;
      this._viewBounds.minY = cam.y - halfVisH;
      this._viewBounds.maxY = cam.y + halfVisH;

      if (window.WizBat.input && window.WizBat.input.setWorldTransform) {
        window.WizBat.input.setWorldTransform(cw, ch, cam.x, cam.y, totalScale);
      }

      ctx.save();
      // Viewport clip matching aspect ratio
      const viewW = W * baseScale;
      const viewH = H * baseScale;
      const vx = (cw - viewW) * 0.5;
      const vy = (ch - viewH) * 0.5;
      ctx.beginPath();
      ctx.rect(vx, vy, viewW, viewH);
      ctx.clip();

      // Dynamic camera transform
      ctx.translate(cw * 0.5, ch * 0.5);
      ctx.scale(totalScale, totalScale);
      ctx.translate(-cam.x, -cam.y);

      if (game.shake > 0.2) {
        const sx = (Math.random() - 0.5) * game.shake * 2.4;
        const sy = (Math.random() - 0.5) * game.shake * 2.4;
        ctx.translate(sx, sy);
      }

      const arena = game.arena;
      this.drawBackground(ctx, arena, game.elapsed, game.platforms || arena.platforms);
      this.drawUpdrafts(ctx, arena, game.elapsed);
      this.drawTorches(ctx, arena, game.elapsed);
      this.drawWandPedestals(ctx, arena, game.elapsed);
      this.drawPortals(ctx, arena, game.elapsed);
      this.drawHazards(ctx, arena, game.elapsed);
      this.drawPlatforms(ctx, game.platforms || arena.platforms, arena, game.elapsed);
      this.drawJumpPads(ctx, arena, game.elapsed);
      this.drawProps(ctx, game.props);
      this.drawWandTelegraphs(ctx, game.wandTelegraphs, game.elapsed);
      this.drawGroundWands(ctx, game.groundWands, game.elapsed);
      this.drawAcidClouds(ctx, game.acidClouds, game.elapsed);
      this.drawFireEmbers(ctx, game.embers);
      this.drawDecoys(ctx, game.decoys, game.elapsed);
      this.drawPlayers(ctx, game.players, game.elapsed);
      if (game.roundStartCountdown > 0) {
        this.drawCountdownLocators(ctx, game.players, game.elapsed, game.roundStartCountdown);
      }
      this.drawProjectiles(ctx, game.projectiles, game.elapsed);
      this.drawLightningBolts(ctx, game.lightningBolts);
      this.drawExplosions(ctx, game.explosions);
      this.drawParticles(ctx, game.particles);
      this.drawFloatingTexts(ctx, game.floatingTexts);
      this.drawMouseReticle(ctx, game);

      if (game.suddenDeath) {
        if (game.settings && game.settings.matchMode !== 'dm' && game.stormRadius) {
          ctx.save();
          ctx.beginPath();
          ctx.rect(0, 0, W, H);
          ctx.arc(W * 0.5, H * 0.5, game.stormRadius, 0, Math.PI * 2, true);
          ctx.fillStyle = 'rgba(244, 63, 94, 0.24)';
          ctx.fill();
          ctx.strokeStyle = '#fb7185';
          ctx.lineWidth = 4;
          ctx.setLineDash([14, 10]);
          ctx.beginPath();
          ctx.arc(W * 0.5, H * 0.5, game.stormRadius, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        } else {
          const pulse = 0.12 + 0.08 * Math.sin(game.elapsed * 8);
          const vig = ctx.createRadialGradient(W / 2, H / 2, 420, W / 2, H / 2, 1150);
          vig.addColorStop(0, 'rgba(0,0,0,0)');
          vig.addColorStop(1, `rgba(244, 63, 94, ${pulse})`);
          ctx.fillStyle = vig;
          ctx.fillRect(0, 0, W, H);
        }
      }

      ctx.restore();

      if (this.isMobile && game.camera && game.camera.zoom > 1.12 && !game.isPhoneClient && game.state === 'PLAYING') {
        this.drawRadarArrows(ctx, game, cw, ch, baseScale);
      }

      if (game.roundStartCountdown > 0) {
        this.drawStartCountdownOverlay(ctx, cw, ch, game.roundStartCountdown, game.roundNumber || 1);
      }
    }

    drawRadarArrows(ctx, game, cw, ch, baseScale) {
      const players = game.players || [];
      if (players.length === 0) return;
      const focus = players.find((p) => p.alive && !p.isBot) || players.find((p) => p.alive);
      if (!focus) return;
      const cam = game.camera;
      const totalScale = baseScale * cam.zoom;
      const padX = 28;
      const padY = 44;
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
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(-8, -8);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 8);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        if (label) {
          ctx.rotate(-ang);
          ctx.font = '800 9.5px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillStyle = '#f8fafc';
          ctx.fillText(label, 0, -12);
        }
        ctx.restore();
      };

      for (const pl of players) {
        if (!pl.alive || pl.id === focus.id) continue;
        drawMarker(pl.x, pl.y, pl.color || '#f43f5e', pl.isBot ? 'BOT' : 'P' + (pl.id + 1));
      }
      const groundWands = game.groundWands || [];
      for (const gw of groundWands) {
        drawMarker(gw.x, gw.y, '#fbbf24', '★');
      }
    }

    drawCountdownLocators(ctx, players, t, countdown) {
      const pulse = (t * 2.4) % 1;
      for (const p of players) {
        if (!p.alive) continue;
        ctx.save();
        // Expanding locator beacon ring in player color
        ctx.globalAlpha = Math.max(0.15, (1 - pulse) * 0.85);
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 26 + pulse * 52, 0, Math.PI * 2);
        ctx.stroke();

        // Crisp inner halo + vertical spotlight arrow above bat
        ctx.globalAlpha = 0.92;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 27, 0, Math.PI * 2);
        ctx.stroke();

        const bob = Math.sin(t * 9) * 5;
        const ay = p.y - 56 + bob;
        ctx.fillStyle = p.color;
        ctx.strokeStyle = '#090414';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(p.x, ay + 14);
        ctx.lineTo(p.x - 10, ay);
        ctx.lineTo(p.x + 10, ay);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    drawStartCountdownOverlay(ctx, cw, ch, countdown, roundNumber) {
      const num = Math.max(1, Math.ceil(countdown));
      const frac = countdown - Math.floor(countdown);
      const scale = 1 + frac * 0.16;
      ctx.save();
      ctx.translate(cw * 0.5, ch * 0.44);
      ctx.scale(scale, scale);

      ctx.fillStyle = 'rgba(9, 4, 20, 0.72)';
      ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(-125, -72, 250, 144, 22);
      ctx.fill();
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '800 13px Segoe UI, sans-serif';
      ctx.fillStyle = '#fde68a';
      ctx.fillText(`ROUND ${roundNumber} • FIND YOUR BAT`, 0, -44);

      ctx.font = '900 68px Segoe UI, sans-serif';
      ctx.fillStyle = num === 1 ? '#4ade80' : '#fde047';
      ctx.fillText(String(num), 0, 14);
      ctx.restore();
    }

    drawBackground(ctx, arena, t, platforms) {
      const W = window.WizBat.WORLD_W;
      const H = window.WizBat.WORLD_H;
      const bg = this.getArenaBackdrop(arena, platforms);
      ctx.drawImage(bg, 0, 0, W, H);

      // Lightweight drifting arcane motes / stars (fillRect + globalAlpha avoids per-star arc & string GC)
      ctx.fillStyle = '#ebe1ff';
      for (const s of this.stars) {
        const sy = 980 - ((t * 11 * s.speed + s.y) % 980);
        if (!this.isInView(s.x, sy, 12)) continue;
        ctx.globalAlpha = 0.22 + 0.36 * (0.5 + 0.5 * Math.sin(t * s.speed + s.phase));
        const d = s.r * 1.9;
        ctx.fillRect(s.x - s.r, sy - s.r, d, d);
      }
      ctx.globalAlpha = 1;
    }

    drawUpdrafts(ctx, arena, t) {
      for (const ud of arena.updrafts || []) {
        if (ud.x + ud.w < this._viewBounds.minX || ud.x > this._viewBounds.maxX) continue;
        ctx.fillStyle = 'rgba(56, 189, 248, 0.09)';
        ctx.fillRect(ud.x, ud.y, ud.w, ud.h);

        // Rising wind ribbons
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.34)';
        ctx.lineWidth = 2;
        const ribbonCount = this.isMobile ? 2 : 4;
        for (let i = 0; i < ribbonCount; i++) {
          const rx = ud.x + (ud.w / (ribbonCount + 1)) * (i + 1);
          const prog = ((t * 180 + i * 95) % ud.h);
          const ry = ud.y + ud.h - prog;
          ctx.beginPath();
          ctx.moveTo(rx + Math.sin(t * 6 + i) * 6, ry);
          ctx.lineTo(rx - Math.sin(t * 6 + i) * 6, Math.max(ud.y, ry - 48));
          ctx.stroke();
        }
      }
    }

    drawPortals(ctx, arena, t) {
      for (const pt of arena.portals || []) {
        if (!this.isInView(pt.x, pt.y, 56)) continue;
        ctx.save();
        ctx.translate(pt.x, pt.y);

        // Cached outer glow sprite (zero per-frame gradient allocation)
        const spr = this.getGlowSprite(pt.color);
        ctx.globalAlpha = 0.72;
        ctx.drawImage(spr, -44, -44, 88, 88);
        ctx.globalAlpha = 1;

        // Rotating arcane rune ring
        ctx.rotate(t * 2.4);
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 3;
        ctx.setLineDash([10, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, 26, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Inner vortex
        ctx.rotate(-t * 5);
        ctx.fillStyle = '#090617';
        ctx.beginPath();
        ctx.arc(0, 0, 17, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffffaa';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawTorches(ctx, arena, t) {
      if (!arena.torches) return;
      for (const tc of arena.torches) {
        if (!this.isInView(tc.x, tc.y, 32)) continue;
        // Static sconce + 140px radial glow halo are pre-baked in getArenaBackdrop; only animate flame!
        const flicker = 0.88 + 0.14 * Math.sin(t * 15 + tc.x);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.ellipse(tc.x, tc.y, 5.5 * flicker, 10 * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.ellipse(tc.x, tc.y + 1, 2.8, 5.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    drawWandPedestals(ctx, arena, t) {
      for (const sp of arena.wandSpots) {
        const pulse = 0.35 + 0.25 * Math.sin(t * 3 + sp.x);
        ctx.save();
        ctx.strokeStyle = `rgba(251, 191, 36, ${pulse})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(sp.x, sp.y + 30, 26, 6, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawPlatforms(ctx, platforms, arena, t) {
      // Only draw dynamic platforms per-frame; static stone/ramps/one-way ledges are baked in getArenaBackdrop!
      for (const p of platforms) {
        if (p.broken) continue;
        if (!p.bouncy && !p.destructible && !p.moving) continue;

        if (p.bouncy) {
          // Glowing cyan ricochet crystal block!
          const pulse = 0.78 + 0.22 * Math.sin(t * 5 + p.x);
          ctx.save();
          ctx.fillStyle = '#0e7490';
          ctx.strokeStyle = `rgba(103, 232, 249, ${pulse})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.roundRect(p.x, p.y, p.w, p.h, 8);
          ctx.fill();
          ctx.stroke();
          // Diamond inner facet
          ctx.strokeStyle = 'rgba(255,255,255,0.5)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(p.x + p.w / 2, p.y + 6);
          ctx.lineTo(p.x + p.w - 6, p.y + p.h / 2);
          ctx.lineTo(p.x + p.w / 2, p.y + p.h - 6);
          ctx.lineTo(p.x + 6, p.y + p.h / 2);
          ctx.closePath();
          ctx.stroke();
          ctx.restore();
        } else if (p.destructible) {
          // Cracked crumbling stone wall!
          ctx.fillStyle = '#475569';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.strokeStyle = '#94a3b8';
          ctx.lineWidth = 2;
          ctx.strokeRect(p.x + 1, p.y + 1, p.w - 2, p.h - 2);

          // Draw cracks intensifying as HP drops
          const dmgRatio = 1 - Math.max(0, (p.hp || 0) / (p.maxHp || 60));
          ctx.strokeStyle = dmgRatio > 0.45 ? '#fb923c' : '#0f172a';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(p.x + p.w * 0.2, p.y + p.h * 0.25);
          ctx.lineTo(p.x + p.w * 0.7, p.y + p.h * 0.5);
          ctx.lineTo(p.x + p.w * 0.35, p.y + p.h * 0.8);
          if (dmgRatio > 0.3) {
            ctx.moveTo(p.x + p.w * 0.8, p.y + p.h * 0.2);
            ctx.lineTo(p.x + p.w * 0.4, p.y + p.h * 0.55);
          }
          ctx.stroke();
        } else if (p.moving) {
          // Iron clockwork lift
          ctx.fillStyle = '#44403c';
          ctx.fillRect(p.x, p.y, p.w, p.h);
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(p.x, p.y, p.w, 5);
          ctx.fillStyle = '#78716c';
          for (let rx = p.x + 14; rx < p.x + p.w - 10; rx += 28) {
            ctx.beginPath();
            ctx.arc(rx, p.y + p.h * 0.62, 3, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }

    drawJumpPads(ctx, arena, t) {
      for (const jp of arena.jumpPads) {
        const glow = 0.65 + 0.35 * Math.sin(t * 6 + jp.x);
        ctx.save();
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(jp.x, jp.y + 6, jp.w, 10);
        ctx.fillStyle = `rgba(56, 189, 248, ${glow})`;
        ctx.beginPath();
        ctx.roundRect(jp.x + 4, jp.y, jp.w - 8, 9, 4);
        ctx.fill();

        const lift = (t * 32) % 16;
        ctx.strokeStyle = `rgba(186, 230, 253, ${1 - lift / 16})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(jp.x + jp.w / 2 - 11, jp.y - 4 - lift);
        ctx.lineTo(jp.x + jp.w / 2, jp.y - 13 - lift);
        ctx.lineTo(jp.x + jp.w / 2 + 11, jp.y - 4 - lift);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawHazards(ctx, arena, t) {
      for (const hz of arena.hazards) {
        const isLava = hz.kind === 'lava';
        const c1 = isLava ? '#f97316' : '#84cc16';
        const c2 = isLava ? '#b91c1c' : '#15803d';

        const g = ctx.createLinearGradient(0, hz.y - 34, 0, hz.y + hz.h);
        g.addColorStop(0, isLava ? 'rgba(249,115,22,0)' : 'rgba(132,204,22,0)');
        g.addColorStop(0.5, isLava ? 'rgba(249,115,22,0.38)' : 'rgba(132,204,22,0.38)');
        g.addColorStop(1, c2);
        ctx.fillStyle = g;
        ctx.fillRect(hz.x, hz.y - 34, hz.w, hz.h + 34);

        ctx.fillStyle = c2;
        ctx.fillRect(hz.x, hz.y + 5, hz.w, hz.h);
        ctx.fillStyle = c1;
        ctx.beginPath();
        ctx.moveTo(hz.x, hz.y + 12);
        for (let wx = 0; wx <= hz.w; wx += 16) {
          const wy = hz.y + Math.sin(t * 5 + wx * 0.06) * 4;
          ctx.lineTo(hz.x + wx, wy);
        }
        ctx.lineTo(hz.x + hz.w, hz.y + 14);
        ctx.closePath();
        ctx.fill();
      }
    }

    drawProps(ctx, props) {
      for (const pr of props) {
        if (!pr.alive) continue;
        const x = pr.x - pr.w / 2;
        const y = pr.y - pr.h / 2;
        if (pr.kind === 'barrel') {
          ctx.fillStyle = '#991b1b';
          ctx.beginPath();
          ctx.roundRect(x, y, pr.w, pr.h, 5);
          ctx.fill();
          ctx.fillStyle = '#475569';
          ctx.fillRect(x, y + 6, pr.w, 4);
          ctx.fillRect(x, y + pr.h - 10, pr.w, 4);
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath();
          ctx.arc(pr.x, pr.y, 5, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(x, y, pr.w, pr.h);
          ctx.strokeStyle = '#b45309';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, pr.w - 2, pr.h - 2);
          ctx.beginPath();
          ctx.moveTo(x + 3, y + 3);
          ctx.lineTo(x + pr.w - 3, y + pr.h - 3);
          ctx.moveTo(x + pr.w - 3, y + 3);
          ctx.lineTo(x + 3, y + pr.h - 3);
          ctx.stroke();
        }
      }
    }

    drawWandTelegraphs(ctx, telegraphs, t) {
      if (!telegraphs || telegraphs.length === 0) return;
      for (const wt of telegraphs) {
        const prog = Math.min(1, 1 - Math.max(0, (wt.timer || 0) / Math.max(0.1, wt.maxTimer || 1.6)));
        const beamW = 42 * (1 - prog * 0.55);
        ctx.save();
        const grad = ctx.createLinearGradient(0, 0, 0, wt.y + 30);
        grad.addColorStop(0, 'rgba(251, 191, 36, 0.05)');
        grad.addColorStop(1, `rgba(251, 191, 36, ${0.22 + prog * 0.35})`);
        ctx.fillStyle = grad;
        ctx.fillRect(wt.x - beamW * 0.5, 0, beamW, wt.y + 24);

        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.ellipse(wt.x, wt.y + 28, 30 * (1 - prog * 0.4), 7, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawGroundWands(ctx, groundWands, t) {
      for (const gw of groundWands) {
        const bob = Math.sin(t * 4.2 + (gw.bobPhase || 0)) * 7;
        const x = gw.x;
        const y = gw.y + bob;
        if (!this.isInView(x, y, 60)) continue;

        ctx.save();
        const spr = this.getGlowSprite(gw.wand.color);
        ctx.globalAlpha = 0.55;
        ctx.drawImage(spr, x - 42, y - 42, 84, 84);
        ctx.globalAlpha = 1;

        ctx.translate(x, y);
        ctx.rotate(-0.55 + Math.sin(t * 3 + gw.bobPhase) * 0.14);
        ctx.strokeStyle = '#fde68a';
        ctx.lineWidth = 4.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-16, 0);
        ctx.lineTo(16, 0);
        ctx.stroke();

        ctx.fillStyle = gw.wand.color;
        ctx.globalAlpha = 0.28;
        ctx.beginPath();
        ctx.arc(17, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(17, 0, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.font = 'bold 13px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        const shots = gw.wand.charges || gw.wand.maxCharges || 3;
        const lbl = `★ ${gw.wand.name} (${shots} SHOTS)`;
        ctx.fillStyle = '#000';
        ctx.fillText(lbl, x + 1, y - 25);
        ctx.fillStyle = '#fef08a';
        ctx.fillText(lbl, x, y - 26);
        ctx.restore();
      }
    }

    drawAcidClouds(ctx, clouds, t) {
      if (!clouds || clouds.length === 0) return;
      for (const ac of clouds) {
        if (!this.isInView(ac.x, ac.y, ac.radius + 16)) continue;
        const a = Math.min(1, ac.life / 1.0) * 0.42;
        const pulse = 0.94 + 0.06 * Math.sin(t * 5 + ac.x);
        const rad = ac.radius * pulse;
        const col = ac.color || '#84cc16';
        ctx.save();
        const spr = this.getGlowSprite(col);
        ctx.globalAlpha = a;
        ctx.drawImage(spr, ac.x - rad, ac.y - rad, rad * 2, rad * 2);
        ctx.strokeStyle = col;
        ctx.globalAlpha = Math.min(0.65, a * 1.3);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(ac.x, ac.y, rad, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
    }

    drawLightningBolts(ctx, bolts) {
      if (!bolts || bolts.length === 0) return;
      ctx.save();
      ctx.lineCap = 'round';
      for (const b of bolts) {
        const a = Math.max(0, b.life / b.maxLife);
        const mx = (b.x1 + b.x2) * 0.5 + (Math.random() - 0.5) * 28;
        const my = (b.y1 + b.y2) * 0.5 + (Math.random() - 0.5) * 28;
        ctx.strokeStyle = `rgba(253, 224, 71, ${a * 0.35})`;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(b.x1, b.y1);
        ctx.lineTo(mx, my);
        ctx.lineTo(b.x2, b.y2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(254, 249, 195, ${a})`;
        ctx.lineWidth = 3;
        ctx.stroke();
      }
      ctx.restore();
    }

    drawFireEmbers(ctx, embers) {
      if (!embers || embers.length === 0) return;
      ctx.save();
      if (!this.isMobile) ctx.globalCompositeOperation = 'lighter';
      for (const em of embers) {
        if (!this.isInView(em.x, em.y, em.radius + 10)) continue;
        const a = Math.min(1, em.life / 0.8);
        ctx.globalAlpha = a * 0.9;
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    drawDecoys(ctx, decoys, t) {
      if (!decoys || decoys.length === 0) return;
      for (const dc of decoys) {
        ctx.save();
        ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 14 + dc.phase);
        const x = dc.x;
        const y = dc.y;
        ctx.strokeStyle = '#67e8f9';
        ctx.fillStyle = dc.palette ? dc.palette.dark : '#0c4a6e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(x, y, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Holographic wings
        const flap = Math.sin(dc.phase) * 0.7;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(x + side * 8, y);
          ctx.scale(side * 0.9, 0.9);
          ctx.rotate(-0.3 + flap * 0.6);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(14, -14, 24, -3);
          ctx.quadraticCurveTo(14, 6, 4, 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
        ctx.font = 'bold 9px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#67e8f9';
        ctx.fillText('MIRAGE', x, y - 20);
        ctx.restore();
      }
    }

    drawPlayers(ctx, players, t) {
      for (const p of players) {
        for (const ai of p.afterimages) {
          ctx.save();
          ctx.globalAlpha = ai.alpha * 0.45;
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(ai.x, ai.y, 15, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        if (!p.alive) continue;

        ctx.save();
        if (p.invulnTimer > 0 && Math.floor(t * 18) % 2 === 0) {
          ctx.globalAlpha = 0.55;
        }

        const x = p.x;
        const y = p.y;
        const flap = Math.sin(p.wingPhase) * (p.onGround ? 0.25 : 0.95);

        // Zero-G purple float ring
        if (p.zeroGTimer > 0) {
          ctx.save();
          ctx.strokeStyle = '#a78bfa';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.ellipse(x, y + 14, 18, 5, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Shrink Hex scaling around bat center!
        if (p.shrinkTimer > 0) {
          ctx.translate(x, y);
          ctx.scale(0.62, 0.62);
          ctx.translate(-x, -y);
        }

        // Elemental Status Auras (Frost / Poison / Burn)
        if (p.chillTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(103, 232, 249, 0.75)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(x, y, 20, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
        if (p.poisonTimer > 0) {
          ctx.save();
          ctx.strokeStyle = 'rgba(132, 204, 22, 0.75)';
          ctx.lineWidth = 2;
          ctx.setLineDash([4, 4]);
          ctx.beginPath();
          ctx.arc(x, y, 23, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        // Arcane Shield Aura (Block = cyan, Reflective = gold, Parry = emerald, Mana = violet)
        if (p.parryTimer > 0) {
          const shMode = p.shieldMode || (p.mods && (p.mods.shieldReflect ? 'reflect' : p.mods.shieldParry ? 'parry' : p.mods.shieldManaAbsorb > 0 ? 'mana' : 'block')) || 'block';
          const shCol = shMode === 'reflect' ? '#fde047' : shMode === 'parry' ? '#4ade80' : shMode === 'mana' ? '#c084fc' : '#38bdf8';
          const shFill = shMode === 'reflect' ? 'rgba(253, 224, 71, 0.22)' : shMode === 'parry' ? 'rgba(74, 222, 128, 0.22)' : shMode === 'mana' ? 'rgba(192, 132, 252, 0.22)' : 'rgba(56, 189, 248, 0.22)';
          const shGlow = shMode === 'reflect' ? 'rgba(253, 224, 71, 0.35)' : shMode === 'parry' ? 'rgba(74, 222, 128, 0.35)' : shMode === 'mana' ? 'rgba(192, 132, 252, 0.35)' : 'rgba(56, 189, 248, 0.35)';
          ctx.save();
          ctx.strokeStyle = shGlow;
          ctx.lineWidth = 8;
          ctx.beginPath();
          ctx.arc(x, y, 33, 0, Math.PI * 2);
          ctx.stroke();

          ctx.strokeStyle = shCol;
          ctx.fillStyle = shFill;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(x, y, 33, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Dash Trait Aura (Block Dash = forward cyan buckler, I-Frame = violet phase, Damage = crimson)
        if (p.dashTimer > 0 || p.dashAura) {
          const dMode = p.dashAura || (p.mods && (p.mods.dashBlock ? 'block' : p.mods.dashIframe ? 'iframe' : p.mods.dashDamage > 0 ? 'dmg' : 'std'));
          const dAng = Math.atan2(p.dashDirY || 0, p.dashDirX || p.facing || 1);
          ctx.save();
          if (dMode === 'block') {
            ctx.strokeStyle = '#22d3ee';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.arc(x, y, 29, dAng - 1.05, dAng + 1.05);
            ctx.stroke();
          } else if (dMode === 'iframe') {
            ctx.strokeStyle = '#c084fc';
            ctx.lineWidth = 3;
            ctx.setLineDash([5, 4]);
            ctx.beginPath();
            ctx.arc(x, y, 25, 0, Math.PI * 2);
            ctx.stroke();
          } else if (dMode === 'dmg') {
            ctx.strokeStyle = '#fb7185';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(x, y, 27, dAng - 0.85, dAng + 0.85);
            ctx.stroke();
          }
          ctx.restore();
        }

        // Bat Wings (compact by default; expansive glowing wings with Bat Wings flight trait!)
        const wingScale = p.mods && p.mods.canGlide ? 1.25 : 0.72;
        ctx.fillStyle = p.mods && p.mods.canGlide ? p.palette.hat : p.palette.dark;
        ctx.strokeStyle = p.mods && p.mods.canGlide ? '#fde047' : p.color;
        ctx.lineWidth = p.mods && p.mods.canGlide ? 2.1 : 1.6;
        for (const side of [-1, 1]) {
          ctx.save();
          ctx.translate(x + side * 8, y - 1);
          ctx.scale(side * wingScale, wingScale);
          ctx.rotate(-0.35 + flap * 0.72);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(15, -15, 26, -4);
          ctx.quadraticCurveTo(19, 4, 15, 9);
          ctx.quadraticCurveTo(9, 4, 5, 10);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }

        // Bat Body
        ctx.fillStyle = p.hurtFlash > 0 ? '#ffffff' : '#1e1633';
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(x, y, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Pointed Bat Ears
        ctx.fillStyle = '#1e1633';
        ctx.beginPath();
        ctx.moveTo(x - 10, y - 9);
        ctx.lineTo(x - 15, y - 21);
        ctx.lineTo(x - 4, y - 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x + 10, y - 9);
        ctx.lineTo(x + 15, y - 21);
        ctx.lineTo(x + 4, y - 12);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Custom Wizard Hat Style (pointy | crown | witch | horned | halo)
        ctx.save();
        ctx.translate(x, y - 10);
        ctx.rotate(p.hatTilt);
        const hs = p.hatStyle || 'pointy';
        if (hs === 'crown') {
          ctx.fillStyle = '#fbbf24';
          ctx.strokeStyle = '#92400e';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(-12, 2);
          ctx.lineTo(-14, -14);
          ctx.lineTo(-5, -6);
          ctx.lineTo(0, -17);
          ctx.lineTo(5, -6);
          ctx.lineTo(14, -14);
          ctx.lineTo(12, 2);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = p.color || '#38bdf8';
          ctx.beginPath();
          ctx.arc(0, -5, 2.6, 0, Math.PI * 2);
          ctx.fill();
        } else if (hs === 'halo') {
          ctx.strokeStyle = '#fde047';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.ellipse(0, -13, 13, 4.2, 0, 0, Math.PI * 2);
          ctx.stroke();
        } else if (hs === 'horned') {
          ctx.fillStyle = '#f43f5e';
          ctx.strokeStyle = '#4c0519';
          ctx.lineWidth = 1.6;
          for (const dir of [-1, 1]) {
            ctx.beginPath();
            ctx.moveTo(dir * 5, 0);
            ctx.quadraticCurveTo(dir * 16, -6, dir * 13, -19);
            ctx.quadraticCurveTo(dir * 9, -8, dir * 11, 0);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();
          }
        } else if (hs === 'witch') {
          ctx.fillStyle = '#1e1b4b';
          ctx.strokeStyle = p.color || '#c084fc';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.ellipse(0, 1, 22, 5.2, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-12, 0);
          ctx.quadraticCurveTo(p.facing * 4, -22, p.facing * -9, -31);
          ctx.lineTo(12, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = p.color || '#c084fc';
          ctx.fillRect(-10, -3.5, 20, 3);
        } else {
          ctx.fillStyle = p.palette.hat;
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.ellipse(0, 1, 18, 4.8, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(-11, 0);
          ctx.quadraticCurveTo(-2, -17, p.facing * -5, -25);
          ctx.lineTo(11, 0);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#fbbf24';
          ctx.fillRect(-9, -3.5, 18, 3);
        }
        ctx.restore();

        // Floating Bat Emote Bubble
        if (p.emoteText && (p.emoteTimer === undefined || p.emoteTimer > 0)) {
          ctx.save();
          const bob = Math.sin(t * 10) * 3;
          ctx.font = '20px Segoe UI Emoji, Apple Color Emoji, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(p.emoteText, x, y - 50 + bob);
          ctx.restore();
        }

        // Glowing Eyes
        const eyeOffX = Math.cos(p.aimAngle) * 3.5;
        const eyeOffY = Math.sin(p.aimAngle) * 2.2;
        ctx.fillStyle = p.activeSlot === 'chaos' ? '#fde047' : p.color;
        ctx.beginPath();
        ctx.arc(x - 4 + eyeOffX, y - 1 + eyeOffY, 2.7, 0, Math.PI * 2);
        ctx.arc(x + 4 + eyeOffX, y - 1 + eyeOffY, 2.7, 0, Math.PI * 2);
        ctx.fill();

        // Articulated Wand
        const wand = p.activeWand;
        const wx1 = x + Math.cos(p.aimAngle) * 10;
        const wy1 = y + Math.sin(p.aimAngle) * 10;
        const wx2 = x + Math.cos(p.aimAngle) * 30;
        const wy2 = y + Math.sin(p.aimAngle) * 30;
        ctx.strokeStyle = wand.burnoutTimer > 0 ? '#64748b' : wand.isChaos ? '#fbbf24' : '#cbd5e1';
        ctx.lineWidth = wand.isChaos ? 4.5 : 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(wx1, wy1);
        ctx.lineTo(wx2, wy2);
        ctx.stroke();

        const canAfford = p._wandReady !== undefined
          ? p._wandReady
          : (wand.isChaos ? wand.charges > 0 : (wand.burnoutTimer <= 0 && wand.mana >= 4));
        const readyGlow = wand.rechargeTimer <= 0 && wand.castTimer <= 0 && canAfford;
        const tipCol = wand.isChaos ? wand.color : (readyGlow ? p.color : '#64748b');
        if (readyGlow) {
          ctx.fillStyle = tipCol;
          ctx.globalAlpha = 0.28;
          ctx.beginPath();
          ctx.arc(wx2, wy2, 8.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        ctx.fillStyle = tipCol;
        ctx.beginPath();
        ctx.arc(wx2, wy2, readyGlow ? 4.5 : 2.6, 0, Math.PI * 2);
        ctx.fill();

        // Focus Charge Sightline & Golden Charge Ring!
        if (p.isCharging && p.chargeTime > 0.08) {
          const cf = Math.min(1, Math.max(0, (p.chargeTime - 0.14) / 0.44));
          const sightLen = 110 + cf * 240;
          ctx.save();
          ctx.strokeStyle = cf >= 0.75 ? 'rgba(253, 224, 71, 0.85)' : p.color + 'aa';
          ctx.lineWidth = 1.5 + cf * 1.5;
          ctx.setLineDash([8, 6]);
          ctx.beginPath();
          ctx.moveTo(wx2, wy2);
          ctx.lineTo(wx2 + Math.cos(p.aimAngle) * sightLen, wy2 + Math.sin(p.aimAngle) * sightLen);
          ctx.stroke();
          ctx.setLineDash([]);

          ctx.strokeStyle = cf >= 0.75 ? '#fde047' : '#ffffffcc';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.arc(wx2, wy2, 6 + cf * 6, -Math.PI * 0.5, -Math.PI * 0.5 + Math.PI * 2 * Math.max(0.15, cf));
          ctx.stroke();
          ctx.restore();
        } else {
          // Aim Reticle Dot
          const rx = x + Math.cos(p.aimAngle) * 56;
          const ry = y + Math.sin(p.aimAngle) * 56;
          ctx.fillStyle = p.color + 'cc';
          ctx.beginPath();
          ctx.arc(rx, ry, 2.8, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();

        // Overhead compact HUD
        const barW = 42;
        const bx = x - barW / 2;
        const by = y - 48;

        ctx.font = 'bold 11px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = p.color;
        const label = p.isBot ? `BOT ${p.id + 1}` : p.palette.tag;
        ctx.fillText(label, x, by - 5);

        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(bx, by, barW, 4.5);
        ctx.fillStyle = p.hp > p.maxHp * 0.35 ? '#4ade80' : '#f43f5e';
        ctx.fillRect(bx, by, barW * Math.max(0, p.hp / p.maxHp), 4.5);

        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(bx, by + 5.5, barW, 3.5);
        ctx.fillStyle = wand.isChaos ? '#fbbf24' : '#38bdf8';
        const manaRatio = wand.isChaos ? wand.charges / (wand.maxCharges || 1) : wand.mana / wand.manaMax;
        ctx.fillRect(bx, by + 5.5, barW * Math.max(0, Math.min(1, manaRatio)), 3.5);

        // Shield / Parry cooldown indicator pip
        ctx.fillStyle = 'rgba(0,0,0,0.68)';
        ctx.fillRect(bx, by + 10, barW, 2.5);
        const shieldReady = p.parryCooldown <= 0;
        const shieldRatio = shieldReady ? 1 : 1 - Math.min(1, p.parryCooldown / (p.parryMaxCooldown || 3.4));
        ctx.fillStyle = shieldReady ? '#fde047' : 'rgba(253, 224, 71, 0.35)';
        ctx.fillRect(bx, by + 10, barW * Math.max(0, shieldRatio), 2.5);
      }
    }

    drawProjectiles(ctx, projectiles, t) {
      if (!projectiles || projectiles.length === 0) return;
      for (const pr of projectiles) {
        const pad = (pr.curReach || pr.meleeReach || pr.radius || 24) + 64;
        if (!this.isInView(pr.x, pr.y, pad)) continue;
        ctx.save();

        if (pr.trail && pr.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pr.trail[0].x, pr.trail[0].y);
          for (let i = 1; i < pr.trail.length; i++) {
            ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
          }
          ctx.strokeStyle = pr.color + '66';
          ctx.lineWidth = Math.max(2, pr.radius * 0.9);
          ctx.lineCap = 'round';
          ctx.stroke();
        }

        ctx.translate(pr.x, pr.y);
        if (!pr.meleeShape && !pr.blackHole) {
          ctx.fillStyle = pr.color;
          ctx.globalAlpha = pr.parried ? 0.38 : 0.22;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 1.65, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }

        if (pr.spell.id === 'sawblade') {
          ctx.rotate(t * 24);
          ctx.fillStyle = pr.parried ? '#fde047' : '#e2e8f0';
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const teeth = 8;
          for (let i = 0; i < teeth * 2; i++) {
            const r = i % 2 === 0 ? pr.radius + 3 : pr.radius - 2;
            const a = (i * Math.PI) / teeth;
            if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
            else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (pr.blackHole) {
          const pulse = 1 + 0.14 * Math.sin(t * 14);
          ctx.strokeStyle = '#c084fc';
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 1.45 * pulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.fillStyle = '#090414';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.spell.id === 'laser_lance' || pr.spell.id === 'lightning_arc') {
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.rotate(ang);
          const len = Math.max(26, pr.radius * 4.5);
          ctx.fillStyle = pr.color;
          ctx.fillRect(-len * 0.55, -pr.radius * 0.52, len, pr.radius * 1.04);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-len * 0.42, -pr.radius * 0.22, len * 0.78, pr.radius * 0.44);
        } else if (pr.spell.id === 'chainsaw' || pr.meleeCleave || pr.meleeShape) {
          if (pr.meleeShape && window.WizBat.drawMeleeWeapon) {
            const ax = pr.anchorX !== undefined ? pr.anchorX : pr.x;
            const ay = pr.anchorY !== undefined ? pr.anchorY : pr.y;
            ctx.translate(ax - pr.x, ay - pr.y);
            window.WizBat.drawMeleeWeapon(ctx, pr, t);
          } else {
            const ang = Math.atan2(pr.vy, pr.vx);
            ctx.rotate(ang);
            ctx.globalCompositeOperation = 'lighter';
            ctx.strokeStyle = pr.color;
            ctx.lineWidth = pr.meleeCleave ? 6 : 4;
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius, -1.25, 1.25);
            ctx.stroke();
          }
        } else if (pr.shieldWall) {
          ctx.strokeStyle = '#4ade80';
          ctx.fillStyle = 'rgba(74, 222, 128, 0.22)';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pr.proximityMine) {
          const armed = pr.age > 0.35;
          const blink = armed ? (0.4 + 0.6 * Math.abs(Math.sin(t * 7))) : 0.4;
          if (armed) {
            ctx.strokeStyle = `rgba(244, 63, 94, ${blink * 0.65})`;
            ctx.lineWidth = 1.5;
            ctx.setLineDash([4, 4]);
            ctx.beginPath();
            ctx.arc(0, 0, 44, 0, Math.PI * 2);
            ctx.stroke();
            ctx.setLineDash([]);
          }
          ctx.fillStyle = '#1e1633';
          ctx.strokeStyle = armed ? '#f43f5e' : '#94a3b8';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = armed ? '#fde047' : '#64748b';
          ctx.beginPath();
          ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (pr.spell.id === 'dynamite' || pr.spell.id === 'cluster_bomb' || pr.spell.id === 'nuke_orb') {
          if (pr.spell.id === 'nuke_orb') {
            const pulse = 1 + 0.14 * Math.sin(t * 16);
            ctx.fillStyle = '#facc15';
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius * pulse, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#14532d';
            ctx.beginPath();
            ctx.arc(0, 0, pr.radius * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.rotate(t * 14);
            ctx.fillStyle = pr.spell.id === 'cluster_bomb' ? '#ef4444' : '#ea580c';
            ctx.strokeStyle = '#fde047';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.roundRect(-pr.radius * 0.9, -pr.radius * 0.45, pr.radius * 1.8, pr.radius * 0.9, 3);
            ctx.fill();
            ctx.stroke();
          }
        } else if (pr.swapPlaces) {
          ctx.rotate(t * 10);
          ctx.strokeStyle = '#e879f9';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 1.4);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.55, Math.PI, Math.PI * 2.4);
          ctx.stroke();
        } else if (pr.gravityPulse) {
          ctx.strokeStyle = '#a78bfa';
          ctx.fillStyle = 'rgba(167, 139, 250, 0.28)';
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else if (pr.shrinkHex) {
          const ang = Math.atan2(pr.vy, pr.vx);
          ctx.rotate(ang);
          ctx.fillStyle = '#c084fc';
          ctx.beginPath();
          ctx.moveTo(pr.radius * 1.3, 0);
          ctx.lineTo(-pr.radius, -pr.radius * 0.75);
          ctx.lineTo(-pr.radius, pr.radius * 0.75);
          ctx.closePath();
          ctx.fill();
        } else {
          ctx.fillStyle = pr.color;
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(0, 0, pr.radius * 0.48, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }
    }

    drawExplosions(ctx, explosions) {
      if (!explosions || explosions.length === 0) return;
      ctx.save();
      if (!this.isMobile) ctx.globalCompositeOperation = 'lighter';
      for (const ex of explosions) {
        const p = 1 - ex.life / ex.maxLife;
        const r = ex.radius * (0.35 + 0.75 * p);
        if (!this.isInView(ex.x, ex.y, r + 16)) continue;
        const alpha = Math.max(0, 1 - p);

        const spr = this.getGlowSprite(ex.color || '#f97316');
        ctx.globalAlpha = alpha * 0.85;
        ctx.drawImage(spr, ex.x - r, ex.y - r, r * 2, r * 2);

        ctx.globalAlpha = alpha * 0.65;
        ctx.fillStyle = '#fffad2';
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r * 0.36, 0, Math.PI * 2);
        ctx.fill();

        ctx.globalAlpha = alpha * 0.7;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1, 3 * alpha);
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, r * 0.96, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    drawParticles(ctx, particles) {
      if (!particles || particles.length === 0) return;
      ctx.save();
      const fastRect = this.isMobile;
      for (const pt of particles) {
        if (!this.isInView(pt.x, pt.y, 16)) continue;
        const a = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = pt.color;
        const rad = pt.size * a + 0.6;
        if (fastRect) {
          const d = rad * 2;
          ctx.fillRect(pt.x - rad, pt.y - rad, d, d);
        } else {
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }

    drawFloatingTexts(ctx, texts) {
      ctx.save();
      ctx.textAlign = 'center';
      for (const ft of texts) {
        const a = Math.min(1, ft.life / 0.35);
        ctx.globalAlpha = a;
        ctx.font = `900 ${ft.size || 15}px Segoe UI, sans-serif`;
        ctx.fillStyle = '#000';
        ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
      }
      ctx.restore();
    }

    drawMouseReticle(ctx, game) {
      if (game.state !== 'PLAYING' || !game.players) return;
      const inp = window.WizBat.input;
      if (!inp) return;
      const p1 = game.players.find((p) => p.alive && !p.isBot && p.controlScheme === 'kb1');
      if (!p1) return;

      // Offline / Touch Mode: draw crisp Aim & Fire Preview Sightline ahead of P1
      if (inp.touchOverride && inp.touchOverride.active) {
        const active = !!(inp.touchOverride.shootHeld || typeof inp.touchOverride.aimAngle === 'number');
        const ang = typeof p1.aimAngle === 'number' ? p1.aimAngle : 0;
        const len = active ? 185 : 105;
        const x1 = p1.x + Math.cos(ang) * 28;
        const y1 = p1.y + Math.sin(ang) * 28;
        const x2 = p1.x + Math.cos(ang) * (28 + len);
        const y2 = p1.y + Math.sin(ang) * (28 + len);
        ctx.save();
        ctx.strokeStyle = active ? (p1.color || '#38bdf8') : 'rgba(226, 232, 240, 0.4)';
        ctx.globalAlpha = active ? 0.85 : 0.45;
        ctx.lineWidth = active ? 2.4 : 1.6;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(x2, y2, active ? 7 : 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = active ? '#fde047' : '#ffffff';
        ctx.beginPath();
        ctx.arc(x2, y2, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        return;
      }

      if (!inp.mouse || !inp.mouse.active || inp.mouse.keyboardOnly) return;

      const mx = inp.mouse.x;
      const my = inp.mouse.y;
      ctx.save();
      ctx.translate(mx, my);
      ctx.strokeStyle = inp.mouse.down ? '#fde047' : p1.color || '#38bdf8';
      ctx.globalAlpha = 0.85;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.moveTo(-15, 0); ctx.lineTo(-6, 0);
      ctx.moveTo(6, 0); ctx.lineTo(15, 0);
      ctx.moveTo(0, -15); ctx.lineTo(0, -6);
      ctx.moveTo(0, 6); ctx.lineTo(0, 15);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  window.WizBat.drawMeleeWeapon = function drawMeleeWeapon(ctx, pr, t) {
    const reach = pr.curReach || pr.meleeReach || 112;
    const bladeReach = pr.bladeReach !== undefined ? pr.bladeReach : reach;
    const prog = Math.min(1, pr.age / Math.max(0.01, pr.maxLife));
    const fade = prog < 0.75 ? 1 : Math.max(0.15, (1 - prog) / 0.25);

    ctx.save();
    ctx.globalAlpha *= fade;
    ctx.globalCompositeOperation = 'lighter';

    if (pr.meleeShape === 'sword' || pr.meleeShape === 'hammer') {
      const startAng = pr.startAngle !== undefined ? pr.startAngle : pr.angle - 1.1;
      const bladeAng = pr.bladeAngle !== undefined ? pr.bladeAngle : pr.angle;
      const ccw = pr.swingDir < 0;
      const arcR = Math.max(24, Math.min(reach, bladeReach + 8));

      // Swept top-to-down slash ribbon
      ctx.fillStyle = pr.meleeShape === 'sword' ? 'rgba(253, 164, 175, 0.28)' : 'rgba(251, 146, 60, 0.28)';
      ctx.beginPath();
      ctx.arc(0, 0, arcR, startAng, bladeAng, ccw);
      ctx.arc(0, 0, arcR * 0.45, bladeAng, startAng, !ccw);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = pr.color || '#fda4af';
      ctx.lineWidth = pr.meleeShape === 'sword' ? 4.5 : 5.5;
      ctx.beginPath();
      ctx.arc(0, 0, arcR * 0.96, startAng, bladeAng, ccw);
      ctx.stroke();

      ctx.rotate(bladeAng);
      const bLen = Math.max(20, bladeReach);
      if (pr.meleeShape === 'sword') {
        // Crossguard + long gleaming sword blade
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(16, -9);
        ctx.lineTo(16, 9);
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = pr.color || '#fda4af';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(16, -4);
        ctx.lineTo(bLen - 10, -2.5);
        ctx.lineTo(bLen + 4, 0);
        ctx.lineTo(bLen - 10, 2.5);
        ctx.lineTo(16, 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        // Hammer handle & oversized head
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.moveTo(12, 0);
        ctx.lineTo(Math.max(18, bLen - 16), 0);
        ctx.stroke();
        ctx.fillStyle = '#fb923c';
        ctx.fillRect(Math.max(16, bLen - 18), -15, 16, 30);
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 2;
        ctx.strokeRect(Math.max(16, bLen - 18), -15, 16, 30);
      }
    } else if (pr.meleeShape === 'trident') {
      ctx.rotate(pr.angle);
      // Forward thrust motion streaks
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.45)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(18, -13); ctx.lineTo(reach - 10, -11);
      ctx.moveTo(18, 13); ctx.lineTo(reach - 10, 11);
      ctx.stroke();

      // Long shaft + three-pronged trident head extending forward
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(reach, 0);
      ctx.moveTo(reach - 18, -11);
      ctx.lineTo(reach - 18, 11);
      ctx.moveTo(reach - 18, -11);
      ctx.lineTo(reach - 3, -9);
      ctx.moveTo(reach - 18, 11);
      ctx.lineTo(reach - 3, 9);
      ctx.stroke();

      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(reach + 4, 0);
      ctx.stroke();
    } else if (pr.meleeShape === 'whip') {
      ctx.rotate(pr.angle);
      const wave = Math.sin(t * 42) * 14;
      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.quadraticCurveTo(reach * 0.5, wave, reach, 0);
      ctx.stroke();

      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(reach, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  };

  window.WizBat.Renderer = Renderer;
})();
