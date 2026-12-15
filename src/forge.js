// Simultaneous Between-Round Couch Wand Forge with Live Mini Test-Arena & Bat Traits for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  const ARENA_W = 520;
  const ARENA_H = 108;

  class MiniTestArena {
    constructor(player) {
      this.player = player;
      this.canvas = null;
      this.ctx = null;
      this.simWand = null;
      this.simMods = null;
      this.signature = '';
      this.projectiles = [];
      this.explosions = [];
      this.particles = [];
      this.embers = [];
      this.dummy = { x: 432, y: 58, r: 15, flash: 0, hpText: '', totalDmg: 0, dmgWindow: 0 };
      this.bat = { x: 54, y: 58, aimAngle: -0.04, recoilX: 0, recoilY: 0 };
      this.aimTarget = null;
      this.elapsed = 0;
      this.firePause = 0.2;
      // Small mid-room cover ledge & floor/ceiling so bounces, homing & arcs shine!
      this.walls = [
        { x: 0, y: 0, w: ARENA_W, h: 10 },
        { x: 0, y: ARENA_H - 10, w: ARENA_W, h: 10 },
        { x: 0, y: 0, w: 10, h: ARENA_H },
        { x: ARENA_W - 10, y: 0, w: 10, h: ARENA_H },
        { x: 245, y: 74, w: 36, h: 24 }
      ];
    }

    bindCanvas(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      canvas.addEventListener('mousemove', (e) => {
        const rect = canvas.getBoundingClientRect();
        const mx = ((e.clientX - rect.left) / rect.width) * ARENA_W;
        const my = ((e.clientY - rect.top) / rect.height) * ARENA_H;
        this.aimTarget = { x: mx, y: my };
      });
      canvas.addEventListener('mouseleave', () => {
        this.aimTarget = null;
      });
    }

    syncWand(previewSpec, previewTraitId) {
      const atk = (previewSpec.attackSlots || []).slice();
      const mod = (previewSpec.modSlots || []).slice();
      const fm = previewSpec.fireMode || 'single';
      const sig = fm + '|' + atk.join(',') + '|' + mod.join(',') + '|' + (previewTraitId || '') + '|' + this.player.traits.join(',');
      if (sig === this.signature && this.simWand) return;
      this.signature = sig;

      const base = this.player.mainWand;
      this.simWand = {
        name: 'Sim',
        isChaos: false,
        isBucketWand: true,
        fireMode: fm,
        charges: Infinity,
        manaMax: base.manaMax,
        mana: base.manaMax,
        manaRegen: base.manaRegen * 1.4,
        castDelay: base.castDelay,
        rechargeTime: base.rechargeTime,
        spread: base.spread,
        attackSlots: atk,
        modSlots: mod,
        slots: [...mod, ...atk],
        castIndex: 0,
        castTimer: 0,
        rechargeTimer: 0,
        burnoutTimer: 0
      };

      // Clone player mods & preview hovered trait effect live!
      const mods = Object.assign({}, this.player.mods);
      if (previewTraitId && window.WizBat.TRAITS[previewTraitId]) {
        const fakePlayer = {
          maxHp: this.player.maxHp,
          hp: this.player.hp,
          maxFlaps: this.player.maxFlaps,
          mainWand: this.simWand,
          mods
        };
        window.WizBat.TRAITS[previewTraitId].apply(fakePlayer);
      }
      this.simMods = mods;

      // Reset projectiles cleanly so player sees fresh cast immediately
      this.projectiles = [];
      this.explosions = [];
      this.particles = [];
      this.embers = [];
      this.dummy.totalDmg = 0;
      this.firePause = 0.08;
    }

    spawnProj(entry, x, y, ang) {
      const p = new window.WizBat.Projectile({
        ownerId: this.player.id,
        ownerColor: this.player.color,
        ownerMods: this.simMods,
        spell: entry.spell,
        mods: entry.mods,
        payload: entry.payload,
        triggerType: entry.triggerType || null,
        x,
        y,
        angle: ang
      });
      // Scale speed slightly for readable mini-chamber preview
      p.vx *= 0.62;
      p.vy *= 0.62;
      p.baseSpeed *= 0.62;
      p.gravity *= 0.52;
      p.radius = Math.min(20, p.radius * 0.82);
      if (p.explosionRadius > 0) p.explosionRadius *= 0.55;
      this.projectiles.push(p);
    }

    spawnParticles(x, y, color, count = 6) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const spd = 40 + Math.random() * 110;
        this.particles.push({
          x, y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color,
          size: 2.5,
          life: 0.28,
          maxLife: 0.28
        });
      }
    }

    update(dt) {
      if (!this.simWand || !this.ctx) return;
      this.elapsed += dt;

      if (this.dummy.flash > 0) this.dummy.flash = Math.max(0, this.dummy.flash - dt);
      this.bat.recoilX *= Math.max(0, 1 - dt * 10);
      this.bat.recoilY *= Math.max(0, 1 - dt * 10);

      // Gentle breathing hover or cursor aim
      if (this.aimTarget) {
        this.bat.aimAngle = Math.atan2(this.aimTarget.y - this.bat.y, this.aimTarget.x - this.bat.x);
      } else {
        this.bat.aimAngle = Math.sin(this.elapsed * 1.4) * 0.12 - 0.04;
      }

      window.WizBat.wandEngine.updateWand(this.simWand, dt);

      if (this.firePause > 0) {
        this.firePause -= dt;
      } else {
        const mx = this.bat.x + this.bat.recoilX + Math.cos(this.bat.aimAngle) * 18;
        const my = this.bat.y + this.bat.recoilY + Math.sin(this.bat.aimAngle) * 18;
        const block = window.WizBat.wandEngine.tryFireWand(
          this.simWand,
          { id: this.player.id, mods: this.simMods },
          mx,
          my,
          this.bat.aimAngle,
          (entry, ox, oy, ang) => this.spawnProj(entry, ox, oy, ang),
          { noBurnout: true }
        );
        if (block && block.recoil > 0) {
          this.bat.recoilX = Math.max(-14, this.bat.recoilX - Math.cos(this.bat.aimAngle) * Math.min(12, block.recoil * 0.05));
          this.bat.recoilY = Math.max(-8, Math.min(8, this.bat.recoilY - Math.sin(this.bat.aimAngle) * Math.min(8, block.recoil * 0.05)));
        }
      }

      // Update mini projectiles
      for (let i = this.projectiles.length - 1; i >= 0; i--) {
        const pr = this.projectiles[i];
        pr.age += dt;
        pr.life -= dt;

        // Homing toward dummy
        if (pr.homing > 0 && pr.age > 0.04) {
          const desired = Math.atan2(this.dummy.y - pr.y, this.dummy.x - pr.x);
          const spd = Math.hypot(pr.vx, pr.vy) || pr.baseSpeed;
          const cur = Math.atan2(pr.vy, pr.vx);
          let diff = desired - cur;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          const maxTurn = (pr.homing / 95) * dt;
          const next = cur + Math.max(-maxTurn, Math.min(maxTurn, diff));
          pr.vx = Math.cos(next) * spd;
          pr.vy = Math.sin(next) * spd;
        }

        // Boomerang back to bat
        if (pr.boomerang && pr.age > 0.4) {
          const dx = this.bat.x - pr.x;
          const dy = this.bat.y - pr.y;
          const d = Math.hypot(dx, dy) || 1;
          pr.vx += (dx / d) * 900 * dt;
          pr.vy += (dy / d) * 900 * dt;
        }

        // Spiral
        if (pr.spiral) {
          const spd = Math.hypot(pr.vx, pr.vy) || 200;
          const nx = -pr.vy / spd;
          const ny = pr.vx / spd;
          const wave = Math.sin(pr.age * 24) * 340;
          pr.vx += nx * wave * dt;
          pr.vy += ny * wave * dt;
        }

        // Fire trail
        if (pr.fireTrail) {
          pr.fireTrailTimer -= dt;
          if (pr.fireTrailTimer <= 0) {
            pr.fireTrailTimer = 0.07;
            this.embers.push({ x: pr.x, y: pr.y, life: 0.65, r: 4.5 });
          }
        }

        // Black hole pulls other shots
        if (pr.blackHole) {
          for (const other of this.projectiles) {
            if (other === pr || other.blackHole) continue;
            const dx = pr.x - other.x;
            const dy = pr.y - other.y;
            const d = Math.hypot(dx, dy);
            if (d > 6 && d < 120) {
              other.vx += (dx / d) * 1200 * dt;
              other.vy += (dy / d) * 1200 * dt;
            }
          }
        }

        const prevX = pr.x;
        const prevY = pr.y;

        if (pr.meleeShape && window.WizBat.updateMeleePose) {
          window.WizBat.updateMeleePose(pr, this.bat.x, this.bat.y, 0.62, this.walls);
        } else {
          pr.vy += pr.gravity * dt;
          pr.x += pr.vx * dt;
          pr.y += pr.vy * dt;
        }

        pr.trail.push({ x: pr.x, y: pr.y });
        if (pr.trail.length > 7) pr.trail.shift();

        // Wall hits
        let hit = false;
        if (!pr.blackHole && !pr.meleeShape) {
          for (const w of this.walls) {
            if (
              pr.x + pr.radius > w.x &&
              pr.x - pr.radius < w.x + w.w &&
              pr.y + pr.radius > w.y &&
              pr.y - pr.radius < w.y + w.h
            ) {
              if (pr.bouncesLeft > 0) {
                pr.bouncesLeft--;
                const fromLR = prevX + pr.radius <= w.x + 4 || prevX - pr.radius >= w.x + w.w - 4;
                if (fromLR) pr.vx = -pr.vx;
                else pr.vy = -pr.vy;
                pr.x = prevX;
                pr.y = prevY;
                this.spawnParticles(pr.x, pr.y, pr.color, 3);
              } else {
                hit = true;
              }
              break;
            }
          }
        }

        // Dummy hit!
        const distDummy = Math.hypot(pr.x - this.dummy.x, pr.y - this.dummy.y);
        if (!hit && distDummy < this.dummy.r + pr.radius) {
          this.dummy.flash = 0.14;
          this.dummy.totalDmg += pr.damage;
          this.dummy.hpText = `-${pr.damage}`;
          this.spawnParticles(pr.x, pr.y, pr.color, 5);
          if (pr.pierceLeft > 0) {
            pr.pierceLeft--;
          } else if (!pr.blackHole) {
            hit = true;
          }
        }

        const expired = pr.life <= 0;
        if (hit || expired) {
          if (pr.payload && pr.payload.length > 0 && !pr.triggered) {
            pr.triggered = true;
            const angBase = hit ? Math.atan2(-pr.vy, -pr.vx) : Math.atan2(pr.vy, pr.vx);
            for (const entry of pr.payload) {
              const spRad = ((Math.random() - 0.5) * 2 * (entry.spreadDeg || 8) * Math.PI) / 180;
              this.spawnProj(entry, prevX, prevY, angBase + (entry.angleOffset || 0) + spRad);
            }
          }
          if (pr.spawnCloud) {
            this.explosions.push({ x: pr.x, y: pr.y, r: 44, color: pr.color, life: 0.7, maxLife: 0.7 });
          }
          if (pr.explosionRadius > 0) {
            this.explosions.push({ x: pr.x, y: pr.y, r: pr.explosionRadius, color: pr.color, life: 0.25, maxLife: 0.25 });
            if (Math.hypot(pr.x - this.dummy.x, pr.y - this.dummy.y) < pr.explosionRadius + this.dummy.r) {
              this.dummy.flash = 0.16;
            }
          }
          if (pr.splitCount > 0 && (hit || (pr.splitExplode && expired))) {
            const mini = {
              id: pr.splitExplode ? 'mini_bomb' : 'mini',
              color: pr.color,
              damage: 6,
              speed: pr.splitExplode ? 280 : 420,
              radius: pr.splitExplode ? 5 : 3.5,
              life: 0.65,
              gravity: 240,
              bounces: 2,
              explosionRadius: pr.splitExplode ? 40 : 0,
              explosionDamage: pr.splitExplode ? 14 : 0
            };
            for (let s = 0; s < pr.splitCount; s++) {
              this.spawnProj({ spell: mini, mods: {} }, prevX, prevY, (s / pr.splitCount) * Math.PI * 2);
            }
          }
          this.projectiles.splice(i, 1);
        }
      }

      for (let i = this.explosions.length - 1; i >= 0; i--) {
        this.explosions[i].life -= dt;
        if (this.explosions[i].life <= 0) this.explosions.splice(i, 1);
      }
      for (let i = this.embers.length - 1; i >= 0; i--) {
        this.embers[i].life -= dt;
        if (this.embers[i].life <= 0) this.embers.splice(i, 1);
      }
      for (let i = this.particles.length - 1; i >= 0; i--) {
        const pt = this.particles[i];
        pt.life -= dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        if (pt.life <= 0) this.particles.splice(i, 1);
      }

      this.draw();
    }

    draw() {
      const ctx = this.ctx;
      ctx.fillStyle = '#0c081a';
      ctx.fillRect(0, 0, ARENA_W, ARENA_H);

      // Subtle test-chamber grid
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.08)';
      ctx.lineWidth = 1;
      for (let gx = 20; gx < ARENA_W; gx += 32) {
        ctx.beginPath(); ctx.moveTo(gx, 10); ctx.lineTo(gx, ARENA_H - 10); ctx.stroke();
      }

      // Walls & test obstacle
      ctx.fillStyle = '#291f44';
      for (const w of this.walls) {
        ctx.fillRect(w.x, w.y, w.w, w.h);
      }
      ctx.fillStyle = '#5b468c';
      ctx.fillRect(245, 74, 36, 4);

      // Label
      ctx.font = 'bold 9.5px Segoe UI, sans-serif';
      ctx.fillStyle = 'rgba(196, 181, 253, 0.55)';
      ctx.textAlign = 'left';
      ctx.fillText('LIVE WAND TEST RANGE (hover to aim)', 16, 22);

      // Target Dummy
      const d = this.dummy;
      ctx.save();
      ctx.fillStyle = d.flash > 0 ? '#ffffff' : '#31254f';
      ctx.strokeStyle = d.flash > 0 ? '#fde047' : '#a78bfa';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Bullseye
      ctx.strokeStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
      if (d.hpText && d.flash > 0) {
        ctx.font = '900 12px Segoe UI, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#fde047';
        ctx.fillText(d.hpText, d.x, d.y - 20);
      }
      ctx.restore();

      // Mini Wizard Bat on left
      const bx = this.bat.x + this.bat.recoilX;
      const by = this.bat.y + this.bat.recoilY + Math.sin(this.elapsed * 5) * 3;
      ctx.save();
      ctx.fillStyle = '#1e1633';
      ctx.strokeStyle = this.player.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(bx, by, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Little wizard hat
      ctx.fillStyle = this.player.palette.hat;
      ctx.beginPath();
      ctx.moveTo(bx - 9, by - 7);
      ctx.lineTo(bx, by - 21);
      ctx.lineTo(bx + 9, by - 7);
      ctx.closePath();
      ctx.fill();
      // Wand
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(bx + Math.cos(this.bat.aimAngle) * 7, by + Math.sin(this.bat.aimAngle) * 7);
      ctx.lineTo(bx + Math.cos(this.bat.aimAngle) * 20, by + Math.sin(this.bat.aimAngle) * 20);
      ctx.stroke();
      ctx.restore();

      // Embers
      for (const em of this.embers) {
        ctx.fillStyle = `rgba(251, 146, 60, ${em.life})`;
        ctx.beginPath();
        ctx.arc(em.x, em.y, em.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Projectiles
      for (const pr of this.projectiles) {
        if (pr.meleeShape && window.WizBat.drawMeleeWeapon) {
          ctx.save();
          ctx.translate(pr.anchorX !== undefined ? pr.anchorX : pr.x, pr.anchorY !== undefined ? pr.anchorY : pr.y);
          ctx.shadowColor = pr.color;
          ctx.shadowBlur = 10;
          window.WizBat.drawMeleeWeapon(ctx, pr, this.elapsed);
          ctx.restore();
          continue;
        }
        if (pr.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(pr.trail[0].x, pr.trail[0].y);
          for (let i = 1; i < pr.trail.length; i++) ctx.lineTo(pr.trail[i].x, pr.trail[i].y);
          ctx.strokeStyle = pr.color + '66';
          ctx.lineWidth = Math.max(1.8, pr.radius * 0.85);
          ctx.stroke();
        }
        ctx.fillStyle = pr.blackHole ? '#a855f7' : pr.color;
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.blackHole ? '#090414' : '#ffffff';
        ctx.beginPath();
        ctx.arc(pr.x, pr.y, pr.radius * 0.45, 0, Math.PI * 2);
        ctx.fill();
      }

      // Explosions
      for (const ex of this.explosions) {
        const p = 1 - ex.life / ex.maxLife;
        ctx.save();
        ctx.globalAlpha = Math.max(0, 1 - p);
        ctx.fillStyle = ex.color;
        ctx.beginPath();
        ctx.arc(ex.x, ex.y, ex.r * (0.4 + 0.6 * p), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Particles
      for (const pt of this.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
  }

  class WandForge {
    constructor() {
      this.active = false;
      this.timer = 30;
      this.states = [];
      this.onComplete = null;
      this.gridEl = document.getElementById('forge-grid');
      this.timerEl = document.getElementById('forge-timer');
      this.summaryEl = document.getElementById('forge-round-summary');
      this.screenEl = document.getElementById('screen-forge');
      this.launchBtn = document.getElementById('btn-forge-ready-all');
      this.autoAllBtn = document.getElementById('btn-forge-auto-all');

      this.launchBtn.addEventListener('click', () => {
        if (!this.active) return;
        const votes = this.getReadyVoteCounts();
        if (votes.allReady || votes.totalHumans <= 1) {
          this.finish();
          return;
        }
        // Vote-to-Ready: ready up local (non-phone) human players only; wait for remote phones!
        let changed = false;
        for (const st of this.states) {
          const isPhone = st.player && st.player.controlScheme && st.player.controlScheme.startsWith('phone:');
          if (!st.player.isBot && !isPhone && st.phase !== 'ready') {
            this.autoDraftForPlayer(st);
            st.phase = 'ready';
            changed = true;
          }
        }
        if (changed) {
          window.WizBat.sound.playPickup();
          this.render();
        }
        if (this.getReadyVoteCounts().allReady) {
          this.finish();
        }
      });

      if (this.autoAllBtn) {
        this.autoAllBtn.addEventListener('click', () => {
          if (!this.active) return;
          const votes = this.getReadyVoteCounts();
          const hasRemotePhones = this.states.some((st) => st.player && st.player.controlScheme && st.player.controlScheme.startsWith('phone:'));
          for (const st of this.states) {
            const isPhone = st.player && st.player.controlScheme && st.player.controlScheme.startsWith('phone:');
            if (hasRemotePhones && isPhone) continue; // Don't overwrite remote phone players' builds!
            this.autoBestForPlayer(st, true);
          }
          window.WizBat.sound.playPickup();
          this.render();
          if (this.getReadyVoteCounts().allReady || votes.totalHumans <= 1) {
            this.finish();
          }
        });
      }
    }

    getReadyVoteCounts() {
      const humans = (this.states || []).filter((s) => s.player && !s.player.isBot);
      const readyHumans = humans.filter((s) => s.phase === 'ready').length;
      const totalHumans = humans.length;
      return {
        readyHumans,
        totalHumans,
        allReady: totalHumans === 0 ? true : readyHumans >= totalHumans
      };
    }

    updateLaunchButtonLabel() {
      if (!this.launchBtn) return;
      const v = this.getReadyVoteCounts();
      if (v.totalHumans <= 1 || v.allReady) {
        this.launchBtn.textContent = v.totalHumans > 1 ? `🚀 ALL READY (${v.readyHumans}/${v.totalHumans}) — LAUNCH!` : '🚀 LAUNCH ROUND NOW';
      } else {
        this.launchBtn.textContent = `✓ VOTE READY (${v.readyHumans}/${v.totalHumans} Ready)`;
      }
      if (this.autoAllBtn) {
        const hasRemotePhones = (this.states || []).some((st) => st.player && st.player.controlScheme && st.player.controlScheme.startsWith('phone:'));
        this.autoAllBtn.textContent = hasRemotePhones ? '⚡ AUTO-BEST HOST & READY' : '⚡ AUTO-BEST ALL & LAUNCH';
      }
    }

    close() {
      this.active = false;
      this.screenEl.classList.add('hidden');
    }

    open(players, roundNumber, winnerText, onComplete) {
      this.active = true;
      this.timer = 35;
      this.onComplete = onComplete;
      this.summaryEl.textContent =
        roundNumber === 0
          ? winnerText
          : `ROUND ${roundNumber} COMPLETE — ${winnerText}`;

      const maxCrowns = players.reduce((m, pl) => Math.max(m, pl.roundWins || 0), 0);
      this.states = players.map((p) => {
        const wand = p.mainWand;
        this.ensureBucketWand(wand);
        if (roundNumber > 0) {
          wand.manaMax += 12;
          wand.manaRegen += 3;
          wand.mana = wand.manaMax;
        }
        this.syncLegacySlots(wand);

        const traitChoices = window.WizBat.rollTraitChoices(p);
        const miniArena = new MiniTestArena(p);

        const atkFull = wand.attackSlots.length >= 4 && !wand.attackSlots.includes(null);
        const modFull = wand.modSlots.length >= 5 && !wand.modSlots.includes(null);
        const isUnderdog = roundNumber > 0 && maxCrowns > 0 && (p.roundWins || 0) < maxCrowns;

        const st = {
          player: p,
          roundNumber: roundNumber || 1,
          isUnderdog,
          rerollsLeft: isUnderdog ? 2 : 1,
          phase: 'expand', // 'expand' | 'pick' | 'slot' | 'trait' | 'arrange' | 'ready'
          expandChoice: null, // 'attack' | 'mod'
          expandCursor: atkFull && !modFull ? 1 : 0, // 0 = +1 Attack, 1 = +1 Shared Mod
          expanded: false,
          choices: [],
          traitChoices,
          draftCursor: 0,
          traitCursor: 0,
          pickedSpellId: null,
          pickedTraitId: null,
          addedEmptySlot: false,
          skippedDraft: null, // 'hp' | 'mana' | null
          skipStatLabel: '',
          focusBucket: 'attack', // 'attack' | 'mod' | 'bench'
          slotCursor: 0,
          swapAnchor: null, // { bucket, idx }
          benchCursor: 0,
          holdingFromBench: null, // { spellId, targetBucket }
          hoverRemoveSlot: null, // { bucket, idx }
          clickedInspectId: null,
          miniArena
        };

        if (p.isBot) {
          this.autoBestForPlayer(st, true);
        }
        return st;
      });

      this.screenEl.classList.remove('hidden');
      this.render();
    }

    ensureBucketWand(wand) {
      wand.isBucketWand = true;
      if (!wand.fireMode) wand.fireMode = 'single';
      if (!Array.isArray(wand.attackSlots)) {
        wand.attackSlots = [];
        wand.modSlots = [];
        const SPELLS = window.WizBat.SPELLS;
        for (const id of (wand.slots || [])) {
          if (!id || !SPELLS[id]) continue;
          if (window.WizBat.isAttackSpell(SPELLS[id])) {
            if (wand.attackSlots.length < 4) wand.attackSlots.push(id);
          } else {
            if (wand.modSlots.length < 5) wand.modSlots.push(id);
          }
        }
        if (wand.attackSlots.length === 0) wand.attackSlots.push('spark_bolt');
        if (wand.modSlots.length === 0) wand.modSlots.push(null);
      }
      if (!Array.isArray(wand.modSlots)) wand.modSlots = [null];
    }

    syncLegacySlots(wand) {
      wand.slots = [...(wand.attackSlots || []), ...(wand.modSlots || [])];
    }

    getBucketMax(bucket) {
      return bucket === 'attack' ? 4 : 5;
    }

    getBucketArray(wand, bucket) {
      return bucket === 'attack' ? wand.attackSlots : wand.modSlots;
    }

    toggleFireMode(st) {
      const wand = st.player.mainWand;
      wand.fireMode = wand.fireMode === 'volley' ? 'single' : 'volley';
      wand.castIndex = 0;
      if (window.WizBat.game && window.WizBat.game.savePlayerFireMode) {
        window.WizBat.game.savePlayerFireMode(st.player);
      }
      window.WizBat.sound.playCraftClick();
    }

    chooseExpand(st, bucket) {
      const wand = st.player.mainWand;
      this.ensureBucketWand(wand);
      st.expandChoice = bucket;
      st.expanded = true;
      st.focusBucket = bucket;
      const arr = this.getBucketArray(wand, bucket);
      const maxCap = this.getBucketMax(bucket);
      st.addedEmptySlot = false;
      if (arr.length < maxCap) {
        arr.push(null);
        st.addedEmptySlot = true;
      }
      this.syncLegacySlots(wand);
      const effRound = (st.roundNumber || 1) + (st.isUnderdog ? 2 : 0);
      st.choices = window.WizBat.rollBucketDraftChoices(bucket, st.player, effRound);
      st.draftCursor = 0;
      st.pickedSpellId = null;
      st.skippedDraft = null;
      st.skipStatLabel = '';
      st.clickedInspectId = null;
      st.phase = 'pick';
    }

    rerollDraft(st) {
      if (!st || st.phase !== 'pick' || (st.rerollsLeft || 0) <= 0) return false;
      st.rerollsLeft--;
      const bucket = st.expandChoice || 'attack';
      const effRound = (st.roundNumber || 1) + (st.isUnderdog ? 2 : 0);
      st.choices = window.WizBat.rollBucketDraftChoices(bucket, st.player, effRound);
      st.draftCursor = 0;
      st.clickedInspectId = null;
      window.WizBat.sound.playCraftClick();
      return true;
    }

    detectWandSynergies(wand) {
      if (!wand) return [];
      const SPELLS = window.WizBat.SPELLS || {};
      const ids = [...(wand.attackSlots || []), ...(wand.modSlots || [])].filter(Boolean);
      const list = ids.map((id) => SPELLS[id]).filter(Boolean);
      const has = (fn) => list.some(fn);
      const syn = [];
      if (has((s) => s.homingAdd > 0) && has((s) => s.pierceAdd > 0 || s.pierce > 0)) {
        syn.push({ label: '⚡ HOMING DRILL', color: '#38bdf8' });
      }
      if ((wand.fireMode === 'volley' || has((s) => s.multicast >= 2 || s.splitAdd > 0)) && has((s) => s.explosionRadius > 0 || s.explosionRadiusAdd > 0)) {
        syn.push({ label: '💥 CLUSTER BARRAGE', color: '#fb923c' });
      }
      if (has((s) => s.triggerType || s.comboPayload || s.infusedTrigger) && has((s) => s.id === 'sawblade' || s.explosionRadius > 0 || s.id === 'lightning_arc')) {
        syn.push({ label: '🔮 TRIGGER NUKE', color: '#fde047' });
      }
      if (has((s) => s.blackHole || s.gravityPulse) && has((s) => s.explosionRadius > 0 || s.spawnCloud || s.damage >= 18)) {
        syn.push({ label: '🌪 GRAVITY TRAP', color: '#c084fc' });
      }
      if (has((s) => s.meleeShape || s.meleeCleave) && has((s) => s.id === 'mod_rapid_loop' || s.id === 'reduce_recharge' || s.damageAdd > 0)) {
        syn.push({ label: '⚔ BLADE STORM', color: '#f472b6' });
      }
      if (has((s) => s.id === 'mod_rapid_loop' || s.id === 'reduce_recharge') && has((s) => s.id === 'spark_bolt' || s.id === 'bouncing_burst')) {
        syn.push({ label: '⚡ GATLING LOOP', color: '#67e8f9' });
      }
      const statusTypes = new Set();
      for (const s of list) {
        if (s.statusBurn > 0 || s.fireTrail) statusTypes.add('fire');
        if (s.statusChill > 0) statusTypes.add('ice');
        if (s.statusPoison > 0 || s.spawnCloud === 'acid') statusTypes.add('poison');
      }
      if (statusTypes.size >= 2) {
        syn.push({ label: '🔥 ELEMENTAL NOVA', color: '#4ade80' });
      }
      return syn.slice(0, 2);
    }

    getSkipBoostPreview(player) {
      const wand = player.mainWand || { manaMax: 50, manaRegen: 20 };
      const curHp = Math.max(55, player.maxHp || 100);
      const curMp = Math.max(35, wand.manaMax || 50);
      const curRegen = Math.max(12, wand.manaRegen || 20);
      // Inverse scaling: lower HP/Mana gets noticeably bigger boost, higher gets diminishing return
      const hpGain = Math.max(6, Math.min(28, Math.round(18 * (100 / curHp))));
      const manaGain = Math.max(5, Math.min(22, Math.round(14 * (60 / curMp))));
      const regenGain = Math.max(1, Math.min(5, Math.round(3 * (22 / curRegen))));
      return { hpGain, manaGain, regenGain };
    }

    chooseSkipStat(st, stat) {
      if (st.skippedDraft || (st.phase !== 'pick' && st.phase !== 'expand')) return;
      const p = st.player;
      const wand = p.mainWand;
      this.ensureBucketWand(wand);

      // Revert an empty slot added in step 1 so Skip cleanly trades the slot/card for stats
      if (st.addedEmptySlot && st.expandChoice) {
        const arr = this.getBucketArray(wand, st.expandChoice);
        if (arr.length > 0 && arr[arr.length - 1] === null) {
          arr.pop();
        }
        st.addedEmptySlot = false;
      }

      const bonus = this.getSkipBoostPreview(p);
      if (stat === 'hp') {
        p.maxHp += bonus.hpGain;
        p.hp = p.maxHp;
        st.skipStatLabel = `+${bonus.hpGain} Max HP`;
      } else {
        wand.manaMax += bonus.manaGain;
        wand.mana = wand.manaMax;
        wand.manaRegen += bonus.regenGain;
        st.skipStatLabel = `+${bonus.manaGain} MP / +${bonus.regenGain}/s`;
      }

      this.syncLegacySlots(wand);
      st.skippedDraft = stat;
      st.pickedSpellId = stat === 'hp' ? 'skip_hp' : 'skip_mana';
      st.clickedInspectId = null;
      st.phase = st.pickedTraitId ? 'ready' : 'trait';
    }

    chooseDraftCard(st, spellId) {
      const SPELLS = window.WizBat.SPELLS;
      const wand = st.player.mainWand;
      const bucket =
        st.expandChoice ||
        (spellId && SPELLS[spellId] && window.WizBat.isAttackSpell(SPELLS[spellId]) ? 'attack' : 'mod');
      const arr = this.getBucketArray(wand, bucket);
      st.pickedSpellId = spellId;

      const emptyIdx = arr.findIndex((s) => s === null);
      if (emptyIdx !== -1) {
        arr[emptyIdx] = spellId;
        wand.castIndex = 0;
        this.syncLegacySlots(wand);
        st.focusBucket = bucket;
        st.slotCursor = emptyIdx;
        st.phase = st.pickedTraitId ? 'ready' : 'trait';
      } else {
        // Bucket already at max slots — let player choose which slot to replace (displaced goes to Bench)
        st.focusBucket = bucket;
        st.slotCursor = 0;
        st.phase = 'slot';
      }
    }

    scoreProjectileEntry(entry, buildId, depth = 0) {
      if (!entry || !entry.spell || depth > 4) return 0;
      const sp = entry.spell;
      const mods = entry.mods || {};
      const dmg = (sp.damage || 8) + (mods.damageAdd || 0);
      const blast = ((sp.explosionDamage || 0) + (mods.explosionDamageAdd || 0)) * 0.85;
      const count = sp.count || 1;
      let val = (dmg + blast) * Math.min(2.2, 1 + (count - 1) * 0.45);
      if (sp.homing || mods.homingAdd) val += 9;
      if (sp.pierce || mods.pierceAdd) val += 4;
      if (sp.meleeCleave) val += 5;
      if (sp.statusBurn || mods.statusBurn || sp.statusChill || mods.statusChill || sp.statusPoison || mods.statusPoison) {
        val += 5;
      }
      if (sp.shieldWall) val += 6;
      if (sp.blackHole || sp.meteorShower) val += 14;
      if (entry.infusedTrigger) val += 11;
      if (sp.comboPayload) val += 10;
      if (buildId && sp.builds && sp.builds.includes(buildId)) val += 7;
      if (entry.payload && entry.payload.length > 0) {
        let pSum = 0;
        for (const sub of entry.payload) {
          pSum += this.scoreProjectileEntry(sub, buildId, depth + 1);
        }
        val += pSum * 1.15 + 7;
      }
      return val;
    }

    scoreBucketBuild(attackSlots, modSlots, fireMode, baseWand, buildId) {
      const sim = window.WizBat.wandEngine.analyzeWand(
        Object.assign({}, baseWand, {
          isBucketWand: true,
          fireMode,
          attackSlots,
          modSlots
        })
      );
      if (!sim || !sim.casts || sim.casts.length === 0) return -9999;

      let totalProj = 0;
      let cyclePower = 0;
      let manaPenalty = 0;

      for (const cast of sim.casts) {
        if (!cast.projectiles || cast.projectiles.length === 0) continue;
        let castPower = 0;
        for (const p of cast.projectiles) {
          totalProj++;
          castPower += this.scoreProjectileEntry(p, buildId);
        }
        cyclePower += castPower;
        if (fireMode === 'volley' && cast.projectiles.length > 1) {
          cyclePower += 6; // slight burst synergy value when affordable
        }
        if (cast.manaCost > baseWand.manaMax * 0.92) {
          manaPenalty += (cast.manaCost - baseWand.manaMax * 0.92) * 1.9;
        } else if (cast.manaCost < 0) {
          cyclePower += Math.min(18, -cast.manaCost * 0.55);
        }
      }

      if (totalProj === 0) return -9999;
      const cycleMana = Math.max(0, sim.cycleMana || 0);
      const sustainable = Math.max(12, baseWand.manaRegen * Math.max(0.25, sim.cycleTime || 0.45) * 1.65);
      if (cycleMana > sustainable) {
        manaPenalty += (cycleMana - sustainable) * 0.8;
      }
      const dps = cyclePower / Math.max(0.22, sim.cycleTime || 0.5);
      return dps * 0.72 + (cyclePower / Math.max(1, sim.casts.length)) * 0.45 - manaPenalty;
    }

    evaluateBucketPlacement(arr, maxLen, spellId, otherArr, isAttack, baseWand, buildId, forcedFireMode = null) {
      // Try appending/inserting into empty slot first, or replacing each slot if full
      const candidates = [];
      const emptyIdx = arr.findIndex((s) => s === null);
      if (emptyIdx !== -1) {
        const next = arr.slice();
        next[emptyIdx] = spellId;
        candidates.push({ arr: next, replaced: null });
      } else if (arr.length < maxLen) {
        candidates.push({ arr: [...arr, spellId], replaced: null });
      } else {
        for (let i = 0; i < arr.length; i++) {
          const next = arr.slice();
          const replaced = next[i];
          next[i] = spellId;
          candidates.push({ arr: next, replaced });
        }
      }

      const modesToTry = forcedFireMode ? [forcedFireMode] : ['single', 'volley'];
      let best = { score: -Infinity, arr: arr.slice(), fireMode: forcedFireMode || 'single', replaced: null };
      for (const c of candidates) {
        const atk = isAttack ? c.arr : otherArr;
        const mod = isAttack ? otherArr : c.arr;
        for (const fm of modesToTry) {
          const sc = this.scoreBucketBuild(atk, mod, fm, baseWand, buildId);
          if (sc > best.score) {
            best = { score: sc, arr: c.arr, fireMode: fm, replaced: c.replaced };
          }
        }
      }
      return best;
    }

    pickBestTrait(st, buildId) {
      const TRAITS = window.WizBat.TRAITS;
      let bestId = st.traitChoices[0];
      let bestScore = -Infinity;
      for (const tid of st.traitChoices) {
        const tr = TRAITS[tid];
        if (!tr) continue;
        let sc = 10;
        if (buildId && tr.builds && tr.builds.includes(buildId)) sc += 18;
        if (tid === 'mana_well' || tid === 'vitality' || tid === 'homing_soul' || tid === 'vampirism') sc += 8;
        if (sc > bestScore) {
          bestScore = sc;
          bestId = tid;
        }
      }
      return bestId;
    }

    autoBestForPlayer(st, lockReady = true) {
      const wand = st.player.mainWand;
      this.ensureBucketWand(wand);
      const isBot = !!st.player.isBot;
      // Preserve human player's chosen fireMode across drafts/lock-in instead of defaulting back to volley
      const keepFireMode = isBot ? null : (wand.fireMode === 'volley' ? 'volley' : 'single');
      const buildId = window.WizBat.inferPlayerBuild ? window.WizBat.inferPlayerBuild(st.player) : st.player.archetype;

      if (st.holdingFromBench) {
        this.pushToBench(st.player, st.holdingFromBench.spellId);
        st.holdingFromBench = null;
      }

      if (!st.expanded) {
        // Evaluate BOTH +1 Attack Slot and +1 Shared Mod with real rolled cards!
        const atkChoices = window.WizBat.rollBucketDraftChoices('attack', st.player, st.roundNumber || 1);
        const modChoices = window.WizBat.rollBucketDraftChoices('mod', st.player, st.roundNumber || 1);
        const simAtkArr = wand.attackSlots.length < 4 ? [...wand.attackSlots, null] : wand.attackSlots.slice();
        const simModArr = wand.modSlots.length < 5 ? [...wand.modSlots, null] : wand.modSlots.slice();

        let bestBucket = 'attack';
        let bestCard = atkChoices[0];
        let bestEval = { score: -Infinity, arr: simAtkArr, fireMode: keepFireMode || 'single', replaced: null };

        for (const cid of atkChoices) {
          const ev = this.evaluateBucketPlacement(simAtkArr, 4, cid, wand.modSlots, true, wand, buildId, keepFireMode);
          if (ev.score > bestEval.score) {
            bestEval = ev;
            bestBucket = 'attack';
            bestCard = cid;
          }
        }
        for (const cid of modChoices) {
          const ev = this.evaluateBucketPlacement(simModArr, 5, cid, wand.attackSlots, false, wand, buildId, keepFireMode);
          if (ev.score > bestEval.score) {
            bestEval = ev;
            bestBucket = 'mod';
            bestCard = cid;
          }
        }

        st.expandChoice = bestBucket;
        st.expanded = true;
        st.choices = bestBucket === 'attack' ? atkChoices : modChoices;
        st.pickedSpellId = bestCard;
        if (bestBucket === 'attack') {
          wand.attackSlots = bestEval.arr;
        } else {
          wand.modSlots = bestEval.arr;
        }
        if (bestEval.replaced) this.pushToBench(st.player, bestEval.replaced);
        wand.fireMode = isBot ? bestEval.fireMode : keepFireMode;
      } else if (!st.pickedSpellId && st.choices.length > 0) {
        const bucket = st.expandChoice || 'attack';
        const isAtk = bucket === 'attack';
        const targetArr = isAtk ? wand.attackSlots : wand.modSlots;
        const otherArr = isAtk ? wand.modSlots : wand.attackSlots;
        let bestCard = st.choices[0];
        let bestEval = { score: -Infinity, arr: targetArr, fireMode: keepFireMode || (wand.fireMode || 'single'), replaced: null };
        for (const cid of st.choices) {
          const ev = this.evaluateBucketPlacement(targetArr, this.getBucketMax(bucket), cid, otherArr, isAtk, wand, buildId, keepFireMode);
          if (ev.score > bestEval.score) {
            bestEval = ev;
            bestCard = cid;
          }
        }
        st.pickedSpellId = bestCard;
        if (isAtk) wand.attackSlots = bestEval.arr;
        else wand.modSlots = bestEval.arr;
        if (bestEval.replaced) this.pushToBench(st.player, bestEval.replaced);
        wand.fireMode = isBot ? bestEval.fireMode : keepFireMode;
      } else if (st.phase === 'slot' && st.pickedSpellId && !st.skippedDraft) {
        const SPELLS = window.WizBat.SPELLS;
        const isAtk = window.WizBat.isAttackSpell(SPELLS[st.pickedSpellId]);
        const ev = this.evaluateBucketPlacement(
          isAtk ? wand.attackSlots : wand.modSlots,
          isAtk ? 4 : 5,
          st.pickedSpellId,
          isAtk ? wand.modSlots : wand.attackSlots,
          isAtk,
          wand,
          buildId,
          keepFireMode
        );
        if (isAtk) wand.attackSlots = ev.arr;
        else wand.modSlots = ev.arr;
        if (ev.replaced) this.pushToBench(st.player, ev.replaced);
        wand.fireMode = isBot ? ev.fireMode : keepFireMode;
      } else if (isBot) {
        // Bots may re-evaluate optimal Single vs Volley on existing deck
        const sScore = this.scoreBucketBuild(wand.attackSlots, wand.modSlots, 'single', wand, buildId);
        const vScore = this.scoreBucketBuild(wand.attackSlots, wand.modSlots, 'volley', wand, buildId);
        wand.fireMode = vScore > sScore ? 'volley' : 'single';
      } else {
        wand.fireMode = keepFireMode;
      }

      if (!st.pickedTraitId && st.traitChoices.length > 0) {
        const bestTrait = this.pickBestTrait(st, buildId);
        st.pickedTraitId = bestTrait;
        st.player.addTrait(bestTrait);
      }

      wand.castIndex = 0;
      this.syncLegacySlots(wand);
      st.swapAnchor = null;
      st.hoverRemoveSlot = null;
      st.phase = lockReady ? 'ready' : 'arrange';
    }

    autoDraftForPlayer(st) {
      this.autoBestForPlayer(st, false);
    }

    pushToBench(player, spellId) {
      if (!spellId) return;
      player.spareSpells.push(spellId);
      if (player.spareSpells.length > 6) {
        player.spareSpells.shift();
      }
    }

    removeBucketSlot(st, bucket, idx) {
      const wand = st.player.mainWand;
      const arr = this.getBucketArray(wand, bucket);
      const removed = arr[idx];
      if (!removed) return false;
      // Keep at least 1 active attack spell on wand if there are no bench attacks, so player isn't unarmed!
      if (bucket === 'attack') {
        const filledCount = arr.filter((s) => s !== null).length;
        if (filledCount <= 1) return false;
      }
      arr[idx] = null;
      this.pushToBench(st.player, removed);
      this.syncLegacySlots(wand);
      if (st.swapAnchor && st.swapAnchor.bucket === bucket && st.swapAnchor.idx === idx) {
        st.swapAnchor = null;
      }
      st.hoverRemoveSlot = null;
      window.WizBat.sound.playCraftClick();
      return true;
    }

    placeSpellInBucket(st, bucket, idx, spellId) {
      const wand = st.player.mainWand;
      const arr = this.getBucketArray(wand, bucket);
      const existing = arr[idx];
      arr[idx] = spellId;
      if (existing) {
        this.pushToBench(st.player, existing);
      }
      wand.castIndex = 0;
      this.syncLegacySlots(wand);
    }

    getPreviewSpecAndTrait(st) {
      const wand = st.player.mainWand;
      const attackSlots = wand.attackSlots.slice();
      const modSlots = wand.modSlots.slice();
      let previewTrait = null;

      if (st.hoverRemoveSlot) {
        const target = st.hoverRemoveSlot.bucket === 'attack' ? attackSlots : modSlots;
        if (target[st.hoverRemoveSlot.idx]) target[st.hoverRemoveSlot.idx] = null;
      } else if (st.holdingFromBench) {
        const b = st.holdingFromBench.targetBucket;
        const target = b === 'attack' ? attackSlots : modSlots;
        if (target.length > 0) target[Math.min(st.slotCursor, target.length - 1)] = st.holdingFromBench.spellId;
      } else if (st.phase === 'pick' && st.choices.length > 0) {
        const hoverId = st.draftCursor < st.choices.length ? st.choices[st.draftCursor] : null;
        if (hoverId) {
          const b = st.expandChoice || 'attack';
          const target = b === 'attack' ? attackSlots : modSlots;
          const empty = target.findIndex((s) => s === null);
          if (target.length > 0) target[empty !== -1 ? empty : target.length - 1] = hoverId;
        }
      } else if (st.phase === 'slot' && st.pickedSpellId && !st.skippedDraft) {
        const b = st.expandChoice || 'attack';
        const target = b === 'attack' ? attackSlots : modSlots;
        if (target.length > 0) target[Math.min(st.slotCursor, target.length - 1)] = st.pickedSpellId;
      } else if (st.phase === 'trait') {
        previewTrait = st.traitChoices[st.traitCursor];
      }

      return {
        wandSpec: {
          isBucketWand: true,
          fireMode: wand.fireMode || 'single',
          attackSlots,
          modSlots
        },
        previewTrait
      };
    }

    update(dt) {
      if (!this.active) return;

      this.timer -= dt;
      this.timerEl.textContent = Math.max(0, Math.ceil(this.timer)).toString();

      let dirty = false;
      const input = window.WizBat.input;

      for (const st of this.states) {
        const prev = this.getPreviewSpecAndTrait(st);
        st.miniArena.syncWand(prev.wandSpec, prev.previewTrait);
        st.miniArena.update(dt);

        if (st.player.isBot) continue;
        const inp = input.readPlayerInput(st.player.controlScheme, null, false);
        const wand = st.player.mainWand;

        if (inp.toggleVolleyPressed) {
          this.toggleFireMode(st);
          dirty = true;
        }

        if (inp.menuAutoBest) {
          this.autoBestForPlayer(st, true);
          window.WizBat.sound.playPickup();
          dirty = true;
          continue;
        }

        if (st.phase === 'expand') {
          if (inp.menuLeft || inp.menuRight || inp.menuUp || inp.menuDown) {
            st.expandCursor = st.expandCursor === 0 ? 1 : 0;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuConfirm) {
            this.chooseExpand(st, st.expandCursor === 0 ? 'attack' : 'mod');
            window.WizBat.sound.playPickup();
            dirty = true;
          }
        } else if (st.phase === 'pick') {
          const pickCount = st.choices.length + 2; // 0..2 = cards, 3 = Skip +HP, 4 = Skip +Mana
          if (inp.menuLeft) {
            st.draftCursor = (st.draftCursor + pickCount - 1) % pickCount;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuRight) {
            st.draftCursor = (st.draftCursor + 1) % pickCount;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuDown && st.draftCursor < st.choices.length) {
            st.draftCursor = st.choices.length;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuUp && st.draftCursor >= st.choices.length) {
            st.draftCursor = 0;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuConfirm) {
            if (st.draftCursor === st.choices.length) {
              this.chooseSkipStat(st, 'hp');
            } else if (st.draftCursor === st.choices.length + 1) {
              this.chooseSkipStat(st, 'mana');
            } else {
              this.chooseDraftCard(st, st.choices[st.draftCursor]);
            }
            window.WizBat.sound.playPickup();
            dirty = true;
          }
        } else if (st.phase === 'slot') {
          const targetBucket = st.holdingFromBench
            ? st.holdingFromBench.targetBucket
            : (st.expandChoice || 'attack');
          const arr = this.getBucketArray(wand, targetBucket);
          if (inp.menuLeft) {
            st.slotCursor = (st.slotCursor + arr.length - 1) % arr.length;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuRight) {
            st.slotCursor = (st.slotCursor + 1) % arr.length;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuAlt) {
            if (st.holdingFromBench) {
              this.pushToBench(st.player, st.holdingFromBench.spellId);
              st.holdingFromBench = null;
              st.phase = st.pickedTraitId ? 'arrange' : 'trait';
            } else {
              st.phase = 'pick';
              st.pickedSpellId = null;
            }
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuConfirm) {
            if (st.holdingFromBench) {
              this.placeSpellInBucket(st, targetBucket, st.slotCursor, st.holdingFromBench.spellId);
              st.holdingFromBench = null;
              st.phase = 'arrange';
            } else {
              this.placeSpellInBucket(st, targetBucket, st.slotCursor, st.pickedSpellId);
              st.phase = st.pickedTraitId ? 'ready' : 'trait';
            }
            window.WizBat.sound.playPickup();
            dirty = true;
          }
        } else if (st.phase === 'trait') {
          if (inp.menuLeft) {
            st.traitCursor = (st.traitCursor + st.traitChoices.length - 1) % st.traitChoices.length;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuRight) {
            st.traitCursor = (st.traitCursor + 1) % st.traitChoices.length;
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuConfirm) {
            st.pickedTraitId = st.traitChoices[st.traitCursor];
            st.player.addTrait(st.pickedTraitId);
            st.phase = 'ready';
            st.swapAnchor = null;
            st.focusBucket = 'attack';
            window.WizBat.sound.playPickup();
            dirty = true;
          }
        } else if (st.phase === 'arrange') {
          const bench = st.player.spareSpells;
          if (inp.menuDown) {
            if (st.focusBucket === 'attack') {
              st.focusBucket = 'mod';
              st.slotCursor = Math.min(st.slotCursor, wand.modSlots.length - 1);
            } else if (st.focusBucket === 'mod' && bench.length > 0) {
              st.focusBucket = 'bench';
              st.benchCursor = Math.min(st.benchCursor, bench.length - 1);
            }
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (inp.menuUp) {
            if (st.focusBucket === 'bench') {
              st.focusBucket = 'mod';
              st.slotCursor = Math.min(st.slotCursor, wand.modSlots.length - 1);
            } else if (st.focusBucket === 'mod') {
              st.focusBucket = 'attack';
              st.slotCursor = Math.min(st.slotCursor, wand.attackSlots.length - 1);
            }
            window.WizBat.sound.playCraftClick();
            dirty = true;
          } else if (st.focusBucket === 'bench' && bench.length > 0) {
            if (inp.menuLeft) {
              st.benchCursor = (st.benchCursor + bench.length - 1) % bench.length;
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuRight) {
              st.benchCursor = (st.benchCursor + 1) % bench.length;
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuRemove) {
              bench.splice(st.benchCursor, 1);
              if (bench.length === 0) st.focusBucket = 'attack';
              else st.benchCursor = Math.min(st.benchCursor, bench.length - 1);
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuConfirm) {
              const spellId = bench.splice(st.benchCursor, 1)[0];
              const sp = window.WizBat.SPELLS[spellId];
              const targetBucket = sp && window.WizBat.isAttackSpell(sp) ? 'attack' : 'mod';
              const arr = this.getBucketArray(wand, targetBucket);
              st.holdingFromBench = { spellId, targetBucket };
              st.focusBucket = targetBucket;
              const emptyIdx = arr.findIndex((s) => s === null);
              st.slotCursor = emptyIdx !== -1 ? emptyIdx : 0;
              st.phase = 'slot';
              window.WizBat.sound.playPickup();
              dirty = true;
            }
          } else {
            const arr = this.getBucketArray(wand, st.focusBucket === 'mod' ? 'mod' : 'attack');
            if (inp.menuLeft) {
              st.slotCursor = (st.slotCursor + arr.length - 1) % arr.length;
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuRight) {
              st.slotCursor = (st.slotCursor + 1) % arr.length;
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuRemove) {
              if (this.removeBucketSlot(st, st.focusBucket === 'mod' ? 'mod' : 'attack', st.slotCursor)) {
                dirty = true;
              }
            } else if (inp.menuAlt) {
              const b = st.focusBucket === 'mod' ? 'mod' : 'attack';
              if (!st.swapAnchor || st.swapAnchor.bucket !== b) {
                st.swapAnchor = { bucket: b, idx: st.slotCursor };
              } else {
                const tmp = arr[st.swapAnchor.idx];
                arr[st.swapAnchor.idx] = arr[st.slotCursor];
                arr[st.slotCursor] = tmp;
                this.syncLegacySlots(wand);
                st.swapAnchor = null;
              }
              window.WizBat.sound.playCraftClick();
              dirty = true;
            } else if (inp.menuConfirm) {
              st.swapAnchor = null;
              st.phase = st.expanded ? (st.pickedSpellId ? (st.pickedTraitId ? 'ready' : 'trait') : 'pick') : 'expand';
              window.WizBat.sound.playPickup();
              dirty = true;
            }
          }
        } else if (st.phase === 'ready') {
          if (inp.menuAlt) {
            st.phase = 'arrange';
            st.focusBucket = 'attack';
            dirty = true;
          }
        }
      }

      if (dirty) {
        this.render();
      }
      this.updateLaunchButtonLabel();

      const allReady = this.states.every((s) => s.phase === 'ready');
      if (allReady || this.timer <= 0) {
        this.finish();
      }
    }

    finish() {
      if (!this.active) return;
      for (const st of this.states) {
        if (st.holdingFromBench) {
          this.pushToBench(st.player, st.holdingFromBench.spellId);
          st.holdingFromBench = null;
        }
        if (st.phase === 'slot' && st.pickedSpellId && !st.skippedDraft) {
          const SPELLS = window.WizBat.SPELLS;
          const bucket =
            st.expandChoice ||
            (SPELLS[st.pickedSpellId] && window.WizBat.isAttackSpell(SPELLS[st.pickedSpellId]) ? 'attack' : 'mod');
          const arr = this.getBucketArray(st.player.mainWand, bucket);
          const emptyIdx = arr.findIndex((s) => s === null);
          this.placeSpellInBucket(st, bucket, emptyIdx !== -1 ? emptyIdx : Math.min(st.slotCursor, arr.length - 1), st.pickedSpellId);
        }
        this.autoDraftForPlayer(st);
        st.phase = 'ready';
      }

      this.active = false;
      this.screenEl.classList.add('hidden');
      if (this.onComplete) this.onComplete();
    }

    getControlHint(st) {
      const scheme = st.player.controlScheme;
      if (st.player.isBot) return 'AI forged 2-bucket wand + trait';
      const keys =
        scheme === 'kb1'
          ? { lr: 'A/D', ok: 'F', alt: 'G', rm: 'E', auto: 'R', mode: 'Tab/X' }
          : scheme === 'kb2'
          ? { lr: '←/→', ok: 'K/Enter', alt: 'L', rm: 'J', auto: 'O', mode: '\\/B' }
          : { lr: 'Stick/D-Pad', ok: 'A/X', alt: 'Y', rm: 'B', auto: 'LB', mode: 'D-Up' };

      if (st.phase === 'expand') return `${keys.lr} choose slot • ${keys.ok} confirm • ${keys.mode} Mode • ${keys.auto} Auto-Best`;
      if (st.phase === 'pick') return `${keys.lr} browse • ${keys.ok} equip • ${keys.mode} Mode • ${keys.auto} Auto-Best`;
      if (st.phase === 'slot') {
        return st.holdingFromBench
          ? `${keys.lr} slot • ${keys.ok} equip • ${keys.alt} cancel`
          : `${keys.lr} replace slot • ${keys.ok} confirm • ${keys.alt} back`;
      }
      if (st.phase === 'trait') return `${keys.lr} browse • ${keys.ok} pick Bat Trait • ${keys.mode} Mode`;
      if (st.phase === 'arrange') {
        if (st.focusBucket === 'bench') {
          return `${keys.lr} bench • ${keys.ok} equip • ${keys.rm} trash • ↑ tray`;
        }
        return `${keys.lr} slot • ↑/↓ row • ${keys.alt} swap • ${keys.rm} bench • ${keys.ok} back`;
      }
      return `READY! (${keys.mode} Single/Volley • ${keys.alt} edit)`;
    }

    renderBucketSlots(st, bucket, arr, prefixChar) {
      const SPELLS = window.WizBat.SPELLS;
      const p = st.player;
      const wand = p.mainWand;
      const row = document.createElement('div');
      row.className = `wand-slots-row bucket-${bucket}`;

      arr.forEach((slotSpellId, sIdx) => {
        const sp = slotSpellId ? SPELLS[slotSpellId] : null;
        const slotEl = document.createElement('div');
        slotEl.className = 'wand-slot' + (sp ? ` cat-${sp.category}` : ' empty');
        const isTargeted =
          (st.phase === 'slot' &&
            ((st.holdingFromBench && st.holdingFromBench.targetBucket === bucket) ||
              (!st.holdingFromBench && st.expandChoice === bucket)) &&
            st.slotCursor === sIdx) ||
          (st.phase === 'arrange' && st.focusBucket === bucket && st.slotCursor === sIdx);
        if (isTargeted) slotEl.classList.add('cursor');
        if (st.swapAnchor && st.swapAnchor.bucket === bucket && st.swapAnchor.idx === sIdx) {
          slotEl.classList.add('swap-selected');
        }

        if (sp) {
          slotEl.innerHTML = `
            <span class="slot-idx">${prefixChar}${sIdx + 1}</span>
            <div class="spell-icon" style="color:${sp.color};font-size:15px">${sp.icon}</div>
            <div class="spell-name" style="font-size:9.5px">${sp.short}</div>
          `;
          const canRemove = !p.isBot && (bucket === 'mod' || arr.filter((s) => s !== null).length > 1);
          if (canRemove) {
            const rmBtn = document.createElement('button');
            rmBtn.type = 'button';
            rmBtn.className = 'slot-remove-btn';
            rmBtn.title = 'Move to Bench';
            rmBtn.textContent = '×';
            rmBtn.addEventListener('mouseenter', () => {
              st.hoverRemoveSlot = { bucket, idx: sIdx };
            });
            rmBtn.addEventListener('mouseleave', () => {
              if (st.hoverRemoveSlot && st.hoverRemoveSlot.bucket === bucket && st.hoverRemoveSlot.idx === sIdx) {
                st.hoverRemoveSlot = null;
              }
            });
            rmBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              this.removeBucketSlot(st, bucket, sIdx);
              this.render();
            });
            slotEl.appendChild(rmBtn);
          }
        } else {
          slotEl.innerHTML = `<span class="slot-idx">${prefixChar}${sIdx + 1}</span><span>+</span>`;
        }

        if (!p.isBot) {
          slotEl.addEventListener('mouseenter', () => {
            if (st.phase === 'slot' && st.focusBucket === bucket && st.slotCursor !== sIdx) {
              st.slotCursor = sIdx;
              this.render();
            }
          });
          slotEl.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            if (this.removeBucketSlot(st, bucket, sIdx)) {
              this.render();
            }
          });
          slotEl.addEventListener('click', () => {
            st.slotCursor = sIdx;
            st.focusBucket = bucket;
            st.clickedInspectId = arr[sIdx] || null;
            if (st.holdingFromBench && st.holdingFromBench.targetBucket === bucket) {
              st.clickedInspectId = st.holdingFromBench.spellId;
              this.placeSpellInBucket(st, bucket, sIdx, st.holdingFromBench.spellId);
              st.holdingFromBench = null;
              st.phase = st.pickedTraitId ? 'arrange' : st.pickedSpellId ? 'trait' : st.expanded ? 'pick' : 'expand';
              window.WizBat.sound.playPickup();
            } else if (st.phase === 'slot' && st.pickedSpellId && (st.expandChoice || bucket) === bucket) {
              st.clickedInspectId = st.pickedSpellId;
              this.placeSpellInBucket(st, bucket, sIdx, st.pickedSpellId);
              st.phase = st.pickedTraitId ? 'ready' : 'trait';
              st.swapAnchor = null;
              window.WizBat.sound.playPickup();
            } else {
              if (!st.swapAnchor || st.swapAnchor.bucket !== bucket) {
                st.swapAnchor = { bucket, idx: sIdx };
              } else {
                const tmp = arr[st.swapAnchor.idx];
                arr[st.swapAnchor.idx] = arr[sIdx];
                arr[sIdx] = tmp;
                this.syncLegacySlots(wand);
                st.clickedInspectId = arr[sIdx] || null;
                st.swapAnchor = null;
              }
              window.WizBat.sound.playCraftClick();
            }
            this.render();
          });
        }
        row.appendChild(slotEl);
      });
      return row;
    }

    render() {
      const SPELLS = window.WizBat.SPELLS;
      const TRAITS = window.WizBat.TRAITS;
      this.gridEl.innerHTML = '';

      this.states.forEach((st) => {
        const p = st.player;
        const wand = p.mainWand;
        this.ensureBucketWand(wand);
        const prev = this.getPreviewSpecAndTrait(st);
        const analysis = window.WizBat.wandEngine.analyzeWand(
          Object.assign({}, wand, prev.wandSpec)
        );

        const panel = document.createElement('div');
        panel.className = 'forge-player-panel' + (st.phase === 'ready' ? ' is-ready' : '');
        panel.style.setProperty('--p-color', p.color);

        const statusText =
          st.phase === 'expand'
            ? '1. GROW WAND'
            : st.phase === 'pick'
            ? `2. PICK ${st.expandChoice === 'mod' ? 'MOD' : 'ATTACK'}`
            : st.phase === 'slot'
            ? 'REPLACE SLOT'
            : st.phase === 'trait'
            ? '3. PICK TRAIT'
            : st.phase === 'arrange'
            ? 'EDIT / READY'
            : '✓ READY';

        const ownedBadges = p.traits
          .map((tid) => {
            const tr = TRAITS[tid];
            return tr ? `<span class="trait-pip" style="color:${tr.color}" title="${tr.name}: ${tr.desc}">${tr.icon}</span>` : '';
          })
          .join('');

        const buildId = window.WizBat.inferPlayerBuild(p);
        const buildMeta = buildId && window.WizBat.BUILD_META[buildId];
        const buildBadge = buildMeta
          ? `<span class="build-tag" style="color:${buildMeta.color};border-color:${buildMeta.color}55">${buildMeta.icon || ''} ${buildMeta.title.toUpperCase()}</span>`
          : '';

        const header = document.createElement('div');
        header.className = 'forge-p-header';
        const safePName = window.WizBat.escapeHtml ? window.WizBat.escapeHtml(p.name) : p.name;
        header.innerHTML = `
          <div class="forge-p-title">${safePName} (${p.isBot ? 'BOT' : p.palette.tag}) <span class="forge-hp-tag">${p.maxHp} HP</span> ${buildBadge} ${ownedBadges}</div>
          <div class="forge-status-badge ${st.phase === 'ready' ? 'ready' : ''}">${statusText}</div>
        `;
        panel.appendChild(header);

        // Live Mini Test Arena
        const canvasWrap = document.createElement('div');
        canvasWrap.className = 'forge-arena-wrap';
        const miniCanvas = document.createElement('canvas');
        miniCanvas.className = 'forge-arena-canvas';
        miniCanvas.width = ARENA_W;
        miniCanvas.height = ARENA_H;
        canvasWrap.appendChild(miniCanvas);
        panel.appendChild(canvasWrap);
        st.miniArena.bindCanvas(miniCanvas);
        st.miniArena.syncWand(prev.wandSpec, prev.previewTrait);
        st.miniArena.draw();

        // Main Interactive Draft Section
        const sectionLabel = document.createElement('div');
        sectionLabel.className = 'forge-section-label';

        if (st.phase === 'expand') {
          sectionLabel.innerHTML = `<span>1. GROW YOUR WAND BUCKET</span><span>Choose Attack or Shared Mod</span>`;
          panel.appendChild(sectionLabel);

          const expandRow = document.createElement('div');
          expandRow.className = 'expand-choices';
          const atkCap = wand.attackSlots.length;
          const modCap = wand.modSlots.length;
          const opts = [
            {
              bucket: 'attack',
              idx: 0,
              title: atkCap < 4 ? '⚔ +1 ATTACK SLOT' : '⚔ UPGRADE ATTACK',
              count: `${atkCap}/4 Slots`,
              sub: 'Adds an Attack/Combo (fires in Single cycle or Volley burst)'
            },
            {
              bucket: 'mod',
              idx: 1,
              title: modCap < 5 ? '✦ +1 SHARED MOD' : '✦ UPGRADE SHARED MOD',
              count: `${modCap}/5 Slots`,
              sub: 'Buffs EVERY Attack automatically — includes Infused Triggers!'
            }
          ];
          opts.forEach((opt) => {
            const card = document.createElement('div');
            card.className = `expand-card bucket-${opt.bucket}` + (st.expandCursor === opt.idx ? ' cursor' : '');
            card.innerHTML = `
              <div class="expand-title">${opt.title}</div>
              <span class="expand-count">${opt.count}</span>
              <div class="expand-sub">${opt.sub}</div>
            `;
            if (!p.isBot) {
              card.addEventListener('mouseenter', () => {
                if (st.expandCursor !== opt.idx) {
                  st.expandCursor = opt.idx;
                  this.render();
                }
              });
              card.addEventListener('click', () => {
                st.expandCursor = opt.idx;
                this.chooseExpand(st, opt.bucket);
                window.WizBat.sound.playPickup();
                this.render();
              });
            }
            expandRow.appendChild(card);
          });
          panel.appendChild(expandRow);
        } else if (st.phase === 'pick' || (st.phase === 'slot' && !st.holdingFromBench)) {
          const isAtkPick = (st.expandChoice || 'attack') === 'attack';
          const underdogTag = st.isUnderdog ? ' • ★ UNDERDOG LUCK' : '';
          sectionLabel.innerHTML =
            st.phase === 'slot'
              ? `<span>BUCKET FULL — CLICK SLOT BELOW TO REPLACE</span><span>Replaced goes to Bench</span>`
              : `<span>2. PICK ${isAtkPick ? '⚔ ATTACK / COMBO' : '✦ SHARED MOD / INFUSED'}${underdogTag}</span><span></span>`;
          if (st.phase === 'pick' && !p.isBot && (st.rerollsLeft || 0) > 0) {
            const rrBtn = document.createElement('button');
            rrBtn.type = 'button';
            rrBtn.className = 'mini-btn';
            rrBtn.style.cssText = 'padding:2px 8px;font-size:10px;border-color:#c084fc;color:#e9d5ff;';
            rrBtn.textContent = `🎲 REROLL (${st.rerollsLeft})`;
            rrBtn.addEventListener('click', () => {
              if (this.rerollDraft(st)) this.render();
            });
            sectionLabel.lastElementChild.appendChild(rrBtn);
          }
          panel.appendChild(sectionLabel);

          const choicesRow = document.createElement('div');
          choicesRow.className = 'draft-choices';
          st.choices.forEach((spellId, cIdx) => {
            const sp = SPELLS[spellId];
            if (!sp) return;
            const card = document.createElement('div');
            const rarity = window.WizBat.getSpellRarity ? window.WizBat.getSpellRarity(sp) : 'common';
            card.className = `spell-card cat-${sp.category} rarity-${rarity}`;
            if (st.phase === 'pick' && st.draftCursor === cIdx) card.classList.add('cursor');
            if (st.pickedSpellId === spellId && st.phase !== 'pick') card.classList.add('picked');

            const costTxt = sp.mana < 0 ? `+${Math.abs(sp.mana)} MP` : `${sp.mana} MP`;
            const badgeText = rarity === 'epic'
              ? 'EPIC'
              : rarity === 'rare'
              ? 'RARE'
              : sp.comboPayload
              ? 'COMBO'
              : sp.infusedTrigger
              ? 'INFUSED'
              : sp.builds && sp.builds[0] && window.WizBat.BUILD_META[sp.builds[0]]
              ? window.WizBat.BUILD_META[sp.builds[0]].label
              : '';
            const tagColor =
              rarity === 'epic'
                ? '#fde047'
                : rarity === 'rare'
                ? '#c084fc'
                : sp.comboPayload || sp.infusedTrigger
                ? '#fde047'
                : sp.builds && sp.builds[0] && window.WizBat.BUILD_META[sp.builds[0]]
                ? window.WizBat.BUILD_META[sp.builds[0]].color
                : '#c4b5fd';
            const tagHtml = badgeText ? `<span class="card-build-pill" style="color:${tagColor}">${badgeText}</span>` : '';
            card.innerHTML = `
              ${tagHtml}
              <div class="spell-icon" style="color:${sp.color}">${sp.icon}</div>
              <div class="spell-name">${sp.name}</div>
              <div class="spell-cost">${costTxt}</div>
            `;
            if (!p.isBot) {
              card.addEventListener('mouseenter', () => {
                if (st.phase === 'pick' && st.draftCursor !== cIdx) {
                  st.draftCursor = cIdx;
                  st.clickedInspectId = null;
                  this.render();
                }
              });
              card.addEventListener('click', () => {
                st.draftCursor = cIdx;
                st.clickedInspectId = spellId;
                this.chooseDraftCard(st, spellId);
                window.WizBat.sound.playPickup();
                this.render();
              });
            }
            choicesRow.appendChild(card);
          });
          panel.appendChild(choicesRow);

          if (st.phase === 'pick' && !p.isBot) {
            const skipBonus = this.getSkipBoostPreview(p);
            const skipRow = document.createElement('div');
            skipRow.className = 'draft-skip-row';
            const skipOpts = [
              {
                stat: 'hp',
                idx: st.choices.length,
                cls: 'skip-hp',
                label: `⏭ SKIP → +${skipBonus.hpGain} MAX HP`
              },
              {
                stat: 'mana',
                idx: st.choices.length + 1,
                cls: 'skip-mana',
                label: `⏭ SKIP → +${skipBonus.manaGain} MP (+${skipBonus.regenGain}/s)`
              }
            ];
            skipOpts.forEach((so) => {
              const btn = document.createElement('button');
              btn.type = 'button';
              btn.className = `skip-boost-btn ${so.cls}` + (st.draftCursor === so.idx ? ' cursor' : '');
              btn.textContent = so.label;
              btn.addEventListener('mouseenter', () => {
                if (st.phase === 'pick' && st.draftCursor !== so.idx) {
                  st.draftCursor = so.idx;
                  st.clickedInspectId = null;
                  this.render();
                }
              });
              btn.addEventListener('click', () => {
                this.chooseSkipStat(st, so.stat);
                window.WizBat.sound.playPickup();
                this.render();
              });
              skipRow.appendChild(btn);
            });
            panel.appendChild(skipRow);
          }
        } else {
          sectionLabel.innerHTML = `<span>${st.pickedTraitId ? 'BAT TRAIT ACQUIRED' : '3. PICK A BAT TRAIT (HP / PERKS)'}</span><span>Stacks every round</span>`;
          panel.appendChild(sectionLabel);

          const traitsRow = document.createElement('div');
          traitsRow.className = 'draft-choices';
          st.traitChoices.forEach((tid, tIdx) => {
            const tr = TRAITS[tid];
            const card = document.createElement('div');
            card.className = 'spell-card trait-card';
            card.style.borderTopColor = tr.color;
            if (st.phase === 'trait' && st.traitCursor === tIdx) card.classList.add('cursor');
            if (st.pickedTraitId === tid) card.classList.add('picked');

            const tbTag = tr.builds && tr.builds[0] && window.WizBat.BUILD_META[tr.builds[0]];
            const tTagHtml = tbTag ? `<span class="card-build-pill" style="color:${tbTag.color}">${tbTag.label}</span>` : '';
            card.innerHTML = `
              ${tTagHtml}
              <div class="spell-icon" style="color:${tr.color}">${tr.icon}</div>
              <div class="spell-name">${tr.name}</div>
              <div class="spell-cost" style="color:${tr.color}">${tr.tag}</div>
            `;
            if (!p.isBot && !st.pickedTraitId) {
              card.addEventListener('mouseenter', () => {
                if (st.phase === 'trait' && st.traitCursor !== tIdx) {
                  st.traitCursor = tIdx;
                  st.clickedInspectId = null;
                  this.render();
                }
              });
              card.addEventListener('click', () => {
                st.traitCursor = tIdx;
                st.pickedTraitId = tid;
                st.clickedInspectId = null;
                p.addTrait(tid);
                st.phase = 'ready';
                window.WizBat.sound.playPickup();
                this.render();
              });
            }
            traitsRow.appendChild(card);
          });
          panel.appendChild(traitsRow);
        }

        // Inspector Description Box
        const descBox = document.createElement('div');
        descBox.className = 'spell-desc-box';
        if (st.phase === 'expand' && !st.clickedInspectId) {
          descBox.innerHTML =
            st.expandCursor === 0
              ? `<strong style="color:#f472b6">⚔ +1 Attack Slot:</strong> Add another spell or pre-built Noita Combo. Fire them one-by-one (<strong>SINGLE</strong>) or all together (<strong>VOLLEY</strong>)!`
              : `<strong style="color:#38bdf8">✦ +1 Shared Mod:</strong> Add a Damage/Homing/Multicast/Infused Trigger Mod that automatically empowers <strong>every</strong> Attack you fire!`;
        } else if (st.phase === 'pick' && !st.clickedInspectId && st.draftCursor >= st.choices.length) {
          const skipBonus = this.getSkipBoostPreview(p);
          if (st.draftCursor === st.choices.length) {
            descBox.innerHTML = `<strong style="color:#4ade80">⏭ Skip Spell/Mod → +${skipBonus.hpGain} Max HP</strong> — Inverse scaling: lower current Max HP grants more HP (range +6 to +28) and leaves your wand clean!`;
          } else {
            descBox.innerHTML = `<strong style="color:#38bdf8">⏭ Skip Spell/Mod → +${skipBonus.manaGain} Max Mana & +${skipBonus.regenGain}/s Regen</strong> — Inverse scaling: lower current Mana grants a bigger boost (+5 to +22 MP)!`;
          }
        } else if (st.phase === 'trait' && !st.clickedInspectId) {
          const tr = TRAITS[st.traitChoices[st.traitCursor]];
          descBox.innerHTML = `<strong style="color:${tr.color}">${tr.name}</strong> (${tr.tag}): ${tr.desc}`;
        } else {
          const inspectId = st.holdingFromBench
            ? st.holdingFromBench.spellId
            : st.clickedInspectId
            ? st.clickedInspectId
            : st.phase === 'pick'
            ? st.choices[st.draftCursor]
            : st.phase === 'slot'
            ? st.pickedSpellId
            : st.focusBucket === 'bench'
            ? p.spareSpells[st.benchCursor]
            : st.focusBucket === 'mod'
            ? wand.modSlots[st.slotCursor]
            : wand.attackSlots[st.slotCursor];
          const inspectSp = inspectId ? SPELLS[inspectId] : null;
          if (inspectSp) {
            const statParts = [];
            statParts.push(window.WizBat.isAttackSpell(inspectSp) ? 'ATTACK' : 'SHARED MOD');
            if (inspectSp.comboPayload) statParts.push('NOITA COMBO');
            if (inspectSp.infusedTrigger) statParts.push('INFUSED TRIGGER');
            if (inspectSp.damage) statParts.push(`${inspectSp.damage} Dmg`);
            statParts.push(inspectSp.mana < 0 ? `+${Math.abs(inspectSp.mana)} MP` : `${inspectSp.mana} MP`);
            if (inspectSp.explosionRadius) statParts.push(`${inspectSp.explosionRadius}px AoE`);
            if (inspectSp.meleeCleave) statParts.push('Melee Cleave');
            if (inspectSp.statusBurn) statParts.push('Burn');
            if (inspectSp.statusChill) statParts.push('Frost Slow');
            if (inspectSp.statusPoison) statParts.push('Poison');
            const statsLine = `<span style="color:#c4b5fd;font-size:10.5px">[${statParts.join(' • ')}]</span>`;
            const prefix = st.holdingFromBench ? 'Equipping from Bench: ' : '';
            descBox.innerHTML = `<strong style="color:${inspectSp.color}">${prefix}${inspectSp.name}</strong> ${statsLine} — ${inspectSp.desc}`;
          } else {
            descBox.innerHTML = `<em>Empty bucket slot — pick a card or move from Bench to fill.</em>`;
          }
        }
        panel.appendChild(descBox);

        // 2-Bucket Header + Single-Press SINGLE/VOLLEY Toggle
        const fireMode = wand.fireMode === 'volley' ? 'volley' : 'single';
        const wandBar = document.createElement('div');
        wandBar.className = 'wand-header-bar';

        const barTitle = document.createElement('span');
        barTitle.className = 'forge-section-label';
        barTitle.style.margin = '0';
        barTitle.innerHTML = `<span>2-BUCKET TRAY</span>`;
        wandBar.appendChild(barTitle);

        const fmBtn = document.createElement('button');
        fmBtn.type = 'button';
        fmBtn.className = `firemode-toggle mode-${fireMode}`;
        fmBtn.title = 'Single-press toggle: SINGLE (alternate attacks) vs VOLLEY (fire all attacks together)';
        fmBtn.innerHTML = `
          <span class="fm-pill single ${fireMode === 'single' ? 'active' : ''}">▶ SINGLE</span>
          <span class="fm-pill volley ${fireMode === 'volley' ? 'active' : ''}">✦ VOLLEY</span>
        `;
        if (!p.isBot) {
          fmBtn.addEventListener('click', () => {
            this.toggleFireMode(st);
            this.render();
          });
        }
        wandBar.appendChild(fmBtn);
        panel.appendChild(wandBar);

        // Bucket 1: Attack Slots
        const atkFilled = wand.attackSlots.filter((s) => s !== null).length;
        const atkHdr = document.createElement('div');
        atkHdr.className = 'bucket-label-tag atk';
        atkHdr.innerHTML = `<span>⚔ ATTACKS (${atkFilled}/${wand.attackSlots.length})</span><span>${
          fireMode === 'volley' ? 'Fires ALL together!' : 'Cycles A1 → A2…'
        }</span>`;
        panel.appendChild(atkHdr);
        panel.appendChild(this.renderBucketSlots(st, 'attack', wand.attackSlots, 'A'));

        // Bucket 2: Shared Mod Tray
        const modFilled = wand.modSlots.filter((s) => s !== null).length;
        const modHdr = document.createElement('div');
        modHdr.className = 'bucket-label-tag mod';
        modHdr.innerHTML = `<span>✦ SHARED MOD TRAY (${modFilled}/${wand.modSlots.length})</span><span>Buffs EVERY Attack automatically</span>`;
        panel.appendChild(modHdr);
        panel.appendChild(this.renderBucketSlots(st, 'mod', wand.modSlots, 'M'));

        // Spare Bench Row
        if (!p.isBot && p.spareSpells.length > 0) {
          const benchRow = document.createElement('div');
          benchRow.className = 'spare-bench-row';
          benchRow.innerHTML = `<span class="bench-label">BENCH (click to equip):</span>`;
          p.spareSpells.forEach((bSpellId, bIdx) => {
            const bsp = SPELLS[bSpellId];
            if (!bsp) return;
            const chip = document.createElement('div');
            chip.className =
              `bench-chip cat-${bsp.category}` +
              (st.phase === 'arrange' && st.focusBucket === 'bench' && st.benchCursor === bIdx ? ' cursor' : '');
            chip.innerHTML = `
              <span style="color:${bsp.color}">${bsp.icon}</span>
              <span>${bsp.short}</span>
            `;
            chip.title = `${bsp.name}: Click to equip into its bucket`;
            chip.addEventListener('click', () => {
              const pulled = p.spareSpells.splice(bIdx, 1)[0];
              if (st.holdingFromBench) {
                this.pushToBench(p, st.holdingFromBench.spellId);
              }
              const targetBucket = window.WizBat.isAttackSpell(bsp) ? 'attack' : 'mod';
              const arr = this.getBucketArray(wand, targetBucket);
              st.holdingFromBench = { spellId: pulled, targetBucket };
              st.focusBucket = targetBucket;
              const emptyIdx = arr.findIndex((s) => s === null);
              st.slotCursor = emptyIdx !== -1 ? emptyIdx : 0;
              st.phase = 'slot';
              window.WizBat.sound.playCraftClick();
              this.render();
            });

            const trash = document.createElement('button');
            trash.type = 'button';
            trash.className = 'bench-trash-btn';
            trash.title = 'Discard spell permanently';
            trash.textContent = '×';
            trash.addEventListener('click', (e) => {
              e.stopPropagation();
              p.spareSpells.splice(bIdx, 1);
              window.WizBat.sound.playCraftClick();
              this.render();
            });
            chip.appendChild(trash);
            benchRow.appendChild(chip);
          });
          panel.appendChild(benchRow);
        }

        // Synergy Callout Badges
        const synergies = this.detectWandSynergies(wand);
        if (synergies.length > 0) {
          const synRow = document.createElement('div');
          synRow.style.cssText = 'display:flex;gap:6px;flex-wrap:wrap;margin:2px 0 4px;';
          for (const sy of synergies) {
            const pill = document.createElement('span');
            pill.style.cssText = `font-size:10px;font-weight:900;padding:2px 8px;border-radius:999px;border:1px solid ${sy.color};color:${sy.color};background:rgba(15,23,42,0.75);letter-spacing:0.4px;`;
            pill.textContent = `SYNERGY: ${sy.label}`;
            synRow.appendChild(pill);
          }
          panel.appendChild(synRow);
        }

        // Cast Flow Preview
        const flow = document.createElement('div');
        flow.className = 'wand-flow-preview';
        const manaWarn = analysis.cycleMana > wand.manaMax ? ' ⚠ HIGH MANA' : '';
        flow.textContent = `${analysis.summary}  •  ${wand.manaMax} MP (${(analysis.cycleTime || 0).toFixed(2)}s)${manaWarn}`;
        panel.appendChild(flow);

        // Footer Controls Hint + Actions
        const actions = document.createElement('div');
        actions.className = 'forge-p-actions';
        actions.innerHTML = `<span class="forge-ctrl-hint">${this.getControlHint(st)}</span>`;

        if (!p.isBot) {
          const autoBtn = document.createElement('button');
          autoBtn.className = 'mini-btn auto-btn';
          autoBtn.textContent = '⚡ AUTO BEST';
          autoBtn.title = 'Automatically grow optimal bucket, pick card, tune Single/Volley & trait';
          autoBtn.addEventListener('click', () => {
            this.autoBestForPlayer(st, true);
            window.WizBat.sound.playPickup();
            this.render();
          });
          actions.appendChild(autoBtn);

          const readyBtn = document.createElement('button');
          readyBtn.className = 'mini-btn' + (st.phase === 'ready' ? ' ready-btn' : '');
          readyBtn.textContent = st.phase === 'ready' ? 'READY ✓' : 'LOCK IN';
          readyBtn.addEventListener('click', () => {
            if (st.holdingFromBench) {
              this.pushToBench(p, st.holdingFromBench.spellId);
              st.holdingFromBench = null;
            }
            if (st.phase === 'slot' && st.pickedSpellId && !st.skippedDraft) {
              const b = st.expandChoice || 'attack';
              const arr = this.getBucketArray(wand, b);
              this.placeSpellInBucket(st, b, Math.min(st.slotCursor, arr.length - 1), st.pickedSpellId);
            }
            if (st.phase === 'ready') {
              st.phase = 'arrange';
            } else {
              this.autoDraftForPlayer(st);
              st.phase = 'ready';
            }
            window.WizBat.sound.playPickup();
            this.render();
          });
          actions.appendChild(readyBtn);
        }

        panel.appendChild(actions);
        this.gridEl.appendChild(panel);
      });
    }
  }

  window.WizBat.forge = new WandForge();
})();
