// Entities (BatWizard, Projectiles, Props, Pickups, Particles, AI) for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  const PLAYER_PALETTES = [
    { name: 'Cobalt Bat', color: '#38bdf8', hat: '#1d4ed8', dark: '#0c4a6e', tag: 'P1' },
    { name: 'Crimson Bat', color: '#fb7185', hat: '#be123c', dark: '#881337', tag: 'P2' },
    { name: 'Emerald Bat', color: '#4ade80', hat: '#15803d', dark: '#14532d', tag: 'P3' },
    { name: 'Solar Bat', color: '#fbbf24', hat: '#b45309', dark: '#78350f', tag: 'P4' }
  ];

  class BatWizard {
    constructor(idx, config) {
      this.id = idx;
      this.palette = PLAYER_PALETTES[idx % PLAYER_PALETTES.length];
      this.name = config.name || this.palette.name;
      this.color = this.palette.color;
      this.controlScheme = config.scheme; // 'kb1', 'kb2', 'pad0'..'pad3', 'bot'
      this.isBot = config.scheme === 'bot';
      this.archetype = config.archetype || null;

      // Match progression
      this.roundWins = 0;
      this.totalKills = 0;
      this.roundKills = 0;
      this.roundDeaths = 0;
      this.lives = 1;
      this.maxLives = 1;

      // Bat Traits & Global Spell Modifiers!
      this.traits = [];
      this.mods = {
        spellSizeMult: 1,
        blastRadiusMult: 1,
        damageMult: 1,
        speedMult: 1,
        lifesteal: 0,
        critBonus: 0,
        parryDamageMult: 1.45,
        parryCooldownMult: 1,
        parryWindowBonus: 0,
        parryHeal: 0,
        shieldReflect: false,
        shieldManaAbsorb: 0,
        shieldParry: false,
        moveSpeedMult: 1,
        canGlide: false,
        selfDamageMult: 1,
        recoilMult: 1,
        bounceBonus: 0,
        echoChance: 0,
        chargeSpeedMult: 1,
        knockbackBonus: 1,
        wallSlamBonus: 0,
        dashCooldownMult: 1,
        dashDurationMult: 1,
        dashSpeedMult: 1,
        dashIframe: false,
        dashBlock: false,
        dashDamage: 0,
        dashStun: 0,
        dashKnockbackBonus: 1,
        manaOnHit: 0
      };

      // Crafted main wand + spare spell bench + optional whacky chaos wand
      this.mainWand = window.WizBat.createStarterWand(idx, this.archetype);
      this.spareSpells = [];
      this.chaosWand = null;
      this.activeSlot = 'main'; // 'main' | 'chaos'

      // Combat state & Class Base Stats + Signature Starter Trait
      const starterKit = (window.WizBat.STARTER_KITS || []).find((k) => k.id === (this.mainWand && this.mainWand.kitId));
      this.maxHp = (starterKit && starterKit.hp) || 100;
      this.hp = this.maxHp;
      if (starterKit && starterKit.moveSpeedMult) {
        this.mods.moveSpeedMult = starterKit.moveSpeedMult;
      }
      this.starterTrait = starterKit && starterKit.starterTrait ? starterKit.starterTrait : null;
      if (this.starterTrait && window.WizBat.TRAITS && window.WizBat.TRAITS[this.starterTrait]) {
        this.addTrait(this.starterTrait);
        this.mainWand.mana = this.mainWand.manaMax;
      }
      this.alive = true;
      this.respawnTimer = 0;
      this.invulnTimer = 0;
      this.hurtFlash = 0;
      this.stunTimer = 0;
      this.shrinkTimer = 0;
      this.zeroGTimer = 0;
      this.burnTimer = 0;
      this.burnTick = 0;
      this.burnAttackerId = null;
      this.chillTimer = 0;
      this.poisonTimer = 0;
      this.poisonTick = 0;
      this.poisonAttackerId = null;

      // Focus Charge Aim
      this.isCharging = false;
      this.chargeTime = 0;

      // Arcane Shield / Deflect Ward
      this.parryTimer = 0;
      this.parryCooldown = 0;
      this.parryMaxCooldown = 3.4;
      this.parryImmuneTimer = 0;

      // Physics
      this.x = 300;
      this.y = 300;
      this.vx = 0;
      this.vy = 0;
      this.radius = 16;
      this.facing = idx % 2 === 0 ? 1 : -1;
      this.aimAngle = this.facing === 1 ? 0 : Math.PI;
      this.onGround = false;
      this.onWall = 0; // -1 left wall, 1 right wall
      this.flapsLeft = 1; // 1 mid-air double jump by default; Bat Wings trait adds brief flying!
      this.maxFlaps = 1;
      this.dropThroughTimer = 0;
      this.portalCooldown = 0;
      this.slamGraceTimer = 0;

      // Dash
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.dashHitIds = new Set();
      this.dashDirX = 1;
      this.dashDirY = 0;
      this.afterimages = [];

      // Animation
      this.wingPhase = Math.random() * Math.PI * 2;
      this.hatTilt = 0;
      this.hatStyle = config.hatStyle || 'pointy';
      this.emoteText = '';
      this.emoteTimer = 0;
      this.team = config.team || null;
      this.isBoss = !!config.isBoss;
      this.lastAttackerId = null;
      this.lastAttackTime = 0;
      this.stats = { shotsFired: 0, shotsHit: 0, crits: 0, parries: 0, selfKills: 0, dmgDealt: 0 };
      this._pendingPhoneEvt = null;

      // Bot AI timers
      this.ai = {
        strafeDir: 1,
        decisionTimer: 0,
        flapCooldown: 0,
        fireCooldown: 0.4,
        chargeHold: 0,
        wasCharging: false
      };
    }

    addTrait(traitId) {
      const tr = window.WizBat.TRAITS[traitId];
      if (!tr) return;
      this.traits.push(traitId);
      tr.apply(this);
    }

    get activeWand() {
      if (this.activeSlot === 'chaos' && this.chaosWand && this.chaosWand.charges > 0) {
        return this.chaosWand;
      }
      return this.mainWand;
    }

    spawnAt(x, y) {
      this.x = x;
      this.y = y;
      this.vx = 0;
      this.vy = 0;
      this.hp = this.maxHp;
      this.alive = true;
      this.invulnTimer = 1.4;
      this.hurtFlash = 0;
      this.stunTimer = 0;
      this.shrinkTimer = 0;
      this.zeroGTimer = 0;
      this.burnTimer = 0;
      this.burnTick = 0;
      this.burnAttackerId = null;
      this.chillTimer = 0;
      this.poisonTimer = 0;
      this.poisonTick = 0;
      this.poisonAttackerId = null;
      this.isCharging = false;
      this.chargeTime = 0;
      this.flapsLeft = this.maxFlaps;
      this.onWall = 0;
      this.dashTimer = 0;
      this.dashCooldown = 0;
      this.parryTimer = 0;
      this.parryCooldown = 0;
      this.parryImmuneTimer = 0;
      this.portalCooldown = 0;
      this.slamGraceTimer = 0;
      this.mainWand.mana = this.mainWand.manaMax;
      this.mainWand.castTimer = 0;
      this.mainWand.rechargeTimer = 0;
      this.lastAttackerId = null;
    }

    resetForRound(spawnPos, livesCount) {
      this.roundKills = 0;
      this.roundDeaths = 0;
      this.maxLives = livesCount;
      this.lives = livesCount;
      this.chaosWand = null;
      this.activeSlot = 'main';
      this.mainWand.castIndex = 0;
      this.spawnAt(spawnPos.x, spawnPos.y);
    }

    equipChaosWand(wand) {
      this.chaosWand = wand;
      this.activeSlot = 'chaos';
      this.isCharging = false;
      this.chargeTime = 0;
    }

    swapWand() {
      if (this.chaosWand && this.chaosWand.charges > 0) {
        this.activeSlot = this.activeSlot === 'main' ? 'chaos' : 'main';
        this.isCharging = false;
        this.chargeTime = 0;
        window.WizBat.sound.playCraftClick();
        return true;
      }
      return false;
    }

    computeBotInput(game, dt) {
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
        aimAngle: this.aimAngle
      };

      const diff = (game && game.settings && game.settings.botDifficulty) || 'normal';
      const prof =
        diff === 'easy'
          ? { blockChance: 0.22, dodgeChance: 0.12, reactCd: 0.65, aimJitter: 0.24, leadX: 0.07, leadY: 0.05, fireMult: 1.45, dashChance: 0.004 }
          : diff === 'hard'
          ? { blockChance: 0.68, dodgeChance: 0.42, reactCd: 0.22, aimJitter: 0.06, leadX: 0.19, leadY: 0.13, fireMult: 0.78, dashChance: 0.014 }
          : { blockChance: 0.42, dodgeChance: 0.24, reactCd: 0.38, aimJitter: 0.14, leadX: 0.13, leadY: 0.09, fireMult: 1.05, dashChance: 0.008 };

      this.ai.decisionTimer -= dt;
      this.ai.flapCooldown -= dt;
      this.ai.fireCooldown -= dt;
      this.ai.reactCooldown = Math.max(0, (this.ai.reactCooldown || 0) - dt);
      if (!this.ai.checkedProjs) this.ai.checkedProjs = new Set();
      if (this.ai.checkedProjs.size > 40) this.ai.checkedProjs.clear();

      // Human-like reactive block / dodge: evaluate each incoming projectile ONCE with realistic failure chance!
      if (this.ai.reactCooldown <= 0 && (this.parryCooldown <= 0 || this.dashCooldown <= 0)) {
        for (const pr of game.projectiles) {
          if (pr.ownerId === this.id || pr.blackHole || this.ai.checkedProjs.has(pr.id)) continue;
          const dx = this.x - pr.x;
          const dy = this.y - pr.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 135 && dist > 18) {
            const dot = (dx * pr.vx + dy * pr.vy) / (dist * (Math.hypot(pr.vx, pr.vy) || 1));
            if (dot > 0.82) {
              this.ai.checkedProjs.add(pr.id);
              const roll = Math.random();
              if (this.parryCooldown <= 0 && roll < prof.blockChance) {
                state.parryPressed = true;
                this.ai.reactCooldown = prof.reactCd;
              } else if (this.dashCooldown <= 0 && roll < prof.blockChance + prof.dodgeChance) {
                state.dashPressed = true;
                this.ai.reactCooldown = prof.reactCd;
              } else {
                // Realistic hesitation / missed reaction
                this.ai.reactCooldown = prof.reactCd * 0.55;
              }
              break;
            }
          }
        }
      }

      let target = null;
      let bestDist = Infinity;
      for (const p of game.players) {
        if (p.id === this.id || !p.alive) continue;
        if (this.team && p.team && this.team === p.team) continue;
        const d = Math.hypot(p.x - this.x, p.y - this.y);
        if (d < bestDist) {
          bestDist = d;
          target = p;
        }
      }

      // Contest ground wands or drop beams!
      let wandGoal = null;
      if (!this.chaosWand) {
        let wd = 600;
        for (const gw of game.groundWands) {
          const d = Math.hypot(gw.x - this.x, gw.y - this.y);
          if (d < wd) { wd = d; wandGoal = gw; }
        }
        if (!wandGoal && game.wandTelegraphs) {
          for (const wt of game.wandTelegraphs) {
            const d = Math.hypot(wt.x - this.x, wt.y - this.y);
            if (d < wd) { wd = d; wandGoal = wt; }
          }
        }
      }

      if (this.ai.decisionTimer <= 0) {
        this.ai.decisionTimer = 0.42 + Math.random() * 0.55;
        this.ai.strafeDir = Math.random() < 0.5 ? -1 : 1;
      }

      // Jump / Double Jump / Wall-Jump AI (respects grounded pace & brief flight trait!)
      const worldW = window.WizBat.WORLD_W || 2700;
      const worldH = window.WizBat.WORLD_H || 1520;
      const dangerLow = this.y > worldH * 0.82;
      const nearHazard = game.arena.hazards.some(
        (hz) => this.x > hz.x - 65 && this.x < hz.x + hz.w + 65 && this.y > hz.y - 210
      );
      if (nearHazard || (game.arena.openBottom && dangerLow && !this.onGround)) {
        if (this.mods.canGlide || game.arena.openBottom) state.jumpHeld = true;
        if (this.ai.flapCooldown <= 0 && this.vy > -60 && (this.onGround || this.onWall !== 0 || this.flapsLeft > 0)) {
          state.jumpPressed = true;
          this.ai.flapCooldown = 0.24;
        }
      }

      if (game.suddenDeath && game.stormRadius > 0) {
        const cx = worldW * 0.5;
        const cy = worldH * 0.5;
        const dc = Math.hypot(this.x - cx, this.y - cy);
        if (dc > game.stormRadius - 110) {
          state.moveX = this.x < cx ? 1 : -1;
          if (this.y > cy + 40 && this.ai.flapCooldown <= 0) {
            state.jumpPressed = true;
            if (this.mods.canGlide) state.jumpHeld = true;
            this.ai.flapCooldown = 0.28;
          }
        }
      }

      if (wandGoal && state.moveX === 0) {
        state.moveX = wandGoal.x > this.x + 16 ? 1 : wandGoal.x < this.x - 16 ? -1 : 0;
        if (wandGoal.y < this.y - 36 && this.ai.flapCooldown <= 0 && (this.onGround || this.onWall !== 0 || this.flapsLeft > 0)) {
          state.jumpPressed = true;
          if (this.mods.canGlide) state.jumpHeld = true;
          this.ai.flapCooldown = 0.3;
        }
      } else if (target) {
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        const dist = Math.hypot(dx, dy);

        if (state.moveX === 0) {
          if (dist > 450) state.moveX = dx > 0 ? 1 : -1;
          else if (dist < 170) state.moveX = dx > 0 ? -1 : 1;
          else state.moveX = this.ai.strafeDir;
        }

        if ((dy < -70 || dangerLow || this.onWall !== 0) && this.ai.flapCooldown <= 0 && this.vy > -40 && (this.onGround || this.onWall !== 0 || this.flapsLeft > 0)) {
          state.jumpPressed = true;
          if (this.mods.canGlide) state.jumpHeld = true;
          this.ai.flapCooldown = 0.3 + Math.random() * 0.2;
        } else if (this.mods.canGlide && this.vy > 190) {
          state.jumpHeld = true;
        }

        const leadX = target.x + target.vx * prof.leadX;
        const leadY = target.y + target.vy * prof.leadY;
        const jitter = Math.sin(game.elapsed * 2.5 + this.id * 2) * prof.aimJitter;
        state.aimAngle = Math.atan2(leadY - this.y, leadX - this.x) + jitter;

        // Deliberate tap / charged shot cadence scaled by Bot AI Level
        const wand = this.activeWand;
        if (this.ai.wasCharging) {
          this.ai.chargeHold -= dt;
          if (this.ai.chargeHold > 0) {
            state.shootHeld = true;
          } else {
            state.shootReleased = true;
            this.ai.wasCharging = false;
            this.ai.fireCooldown = (0.45 + Math.random() * 0.45) * prof.fireMult;
          }
        } else if (
          dist < 950 &&
          this.ai.fireCooldown <= 0 &&
          window.WizBat.wandEngine.canFireWand(wand)
        ) {
          state.shootPressed = true;
          state.shootHeld = true;
          if (Math.random() < (diff === 'easy' ? 0.25 : 0.42)) {
            this.ai.wasCharging = true;
            this.ai.chargeHold = 0.35 + Math.random() * 0.25;
          } else {
            state.shootReleased = true;
            this.ai.fireCooldown = (0.44 + Math.random() * 0.42) * prof.fireMult;
          }
        }

        if (this.dashCooldown <= 0 && Math.random() < prof.dashChance) {
          state.dashPressed = true;
        }
      }

      return state;
    }
  }

  class Projectile {
    constructor(opts) {
      this.id = Math.random();
      this.ownerId = opts.ownerId;
      this.ownerColor = opts.ownerColor;
      this.spell = opts.spell;
      this.mods = opts.mods;
      this.payload = opts.payload || null;
      this.chargeFactor = opts.chargeFactor || 0;

      const om = opts.ownerMods || {
        spellSizeMult: 1,
        blastRadiusMult: 1,
        damageMult: 1,
        speedMult: 1,
        critBonus: 0,
        bounceBonus: 0,
        knockbackBonus: 1
      };

      this.x = opts.x;
      this.y = opts.y;
      this.originX = opts.x;
      this.originY = opts.y;

      const GLOBAL_DMG_SCALE = 0.62;
      const chargeSpeedScale = 1 + this.chargeFactor * 0.45;
      const chargeDmgScale = 1 + this.chargeFactor * 0.32;
      const chargeKbScale = 1 + this.chargeFactor * 0.5;

      const baseSpeed = (opts.spell.speed || 650) * (opts.mods.speedMult || 1) * (om.speedMult || 1) * chargeSpeedScale;
      this.baseSpeed = baseSpeed;
      this.vx = Math.cos(opts.angle) * baseSpeed;
      this.vy = Math.sin(opts.angle) * baseSpeed;
      this.angle = opts.angle;

      const rawDmg = Math.max(2, (opts.spell.damage || 10) + (opts.mods.damageAdd || 0));
      const shrinkDmgMult = opts.ownerShrunk ? 0.7 : 1;
      const entryDmgScale = opts.damageScale || 1;
      this.damage = Math.max(2, Math.round(rawDmg * GLOBAL_DMG_SCALE * (om.damageMult || 1) * chargeDmgScale * shrinkDmgMult * entryDmgScale));

      const baseRad = Math.max(3.5, (opts.spell.radius || 5) + (opts.mods.radiusAdd || 0));
      this.radius = Math.min(34, baseRad * (opts.mods.radiusMult || 1) * (om.spellSizeMult || 1) * (1 + this.chargeFactor * 0.2));

      this.life = (opts.spell.life || 1.2) * (opts.mods.lifeMult || 1);
      this.maxLife = this.life;
      this.age = 0;

      this.gravity = opts.spell.gravity || 0;
      this.bouncesLeft = (opts.spell.bounces || 0) + (opts.mods.bounceAdd || 0) + (om.bounceBonus || 0);
      this.pierceLeft = (opts.spell.pierce || 0) + (opts.mods.pierceAdd || 0) + (this.chargeFactor >= 0.85 ? 1 : 0);
      this.homing = (opts.spell.homing || 0) + (opts.mods.homingAdd || 0);

      const rawBlastRad = (opts.spell.explosionRadius || 0) + (opts.mods.explosionRadiusAdd || 0);
      this.explosionRadius = rawBlastRad > 0 ? Math.round(rawBlastRad * (om.blastRadiusMult || 1)) : 0;
      const rawBlastDmg = (opts.spell.explosionDamage || 0) + (opts.mods.explosionDamageAdd || 0);
      this.explosionDamage = rawBlastDmg > 0 ? Math.round(rawBlastDmg * GLOBAL_DMG_SCALE * (om.damageMult || 1) * chargeDmgScale * entryDmgScale) : 0;

      this.knockbackMult = (opts.mods.knockbackMult || 1) * (om.knockbackBonus || 1) * chargeKbScale * Math.max(1, (om.spellSizeMult || 1) * 0.85);
      this.critBonus = (opts.mods.critMultAdd || 0) + (om.critBonus || 0);
      this.spiral = !!opts.mods.spiral;
      this.fireTrail = !!opts.mods.fireTrail;
      this.splitCount = (opts.spell.splitCount || 0) + (opts.mods.splitAdd || 0);
      this.splitExplode = !!opts.spell.splitExplode;
      this.proximityMine = !!opts.spell.proximityMine;
      this.meleeCleave = !!opts.spell.meleeCleave;
      this.meleeShape = opts.spell.meleeShape || null;
      this.meleeReach = opts.spell.meleeReach
        ? Math.round(opts.spell.meleeReach * (om.spellSizeMult || 1) * (1 + this.chargeFactor * 0.22))
        : 0;
      this.anchorX = opts.x;
      this.anchorY = opts.y;
      this.swingDir = Math.cos(opts.angle) >= 0 ? 1 : -1;
      this.startAngle = opts.angle;
      this.bladeAngle = opts.angle;
      this.curReach = this.meleeReach;
      this.yankPull = !!opts.spell.yankPull;
      this.selfHurt = opts.spell.selfHurt !== undefined ? !!opts.spell.selfHurt : (this.explosionRadius > 0);
      this.statusBurn = Math.max(opts.spell.statusBurn || 0, opts.mods.statusBurn || 0);
      this.statusChill = Math.max(opts.spell.statusChill || 0, opts.mods.statusChill || 0);
      this.statusPoison = Math.max(opts.spell.statusPoison || 0, opts.mods.statusPoison || 0);
      this.spawnCloud = opts.spell.spawnCloud || null;
      this.chainLightning = opts.spell.chainLightning || 0;
      this.meteorShower = opts.spell.meteorShower || 0;
      this.shieldWall = !!opts.spell.shieldWall;
      this.shieldHp = opts.spell.shieldHp || 0;
      this.swapPlaces = !!opts.spell.swapPlaces;
      this.gravityPulse = !!opts.spell.gravityPulse;
      this.spawnDecoy = !!opts.spell.spawnDecoy;
      this.shrinkHex = !!opts.spell.shrinkHex;
      this.boomerang = !!opts.spell.boomerang;
      this.blackHole = !!opts.spell.blackHole;
      this.teleport = !!opts.spell.teleport;
      this.triggerType = opts.triggerType || opts.spell.triggerType || null;
      this.selfHurt = !!opts.spell.selfHurt || this.explosionRadius > 0;
      this.stun = opts.spell.stun || 0;
      this.color = this.chargeFactor >= 0.75 ? '#fde047' : (opts.mods.tint || opts.spell.color || '#38bdf8');

      this.parried = false;
      this.immuneIds = null;
      this.portalCooldown = 0;
      this.trail = [];
      this.hitCooldowns = new Map();
      this.fireTrailTimer = 0;
      this.bhTickTimer = 0;
      this.dead = false;
      this.triggered = false;
    }
  }

  class ArenaProp {
    constructor(x, y, kind) {
      this.x = x;
      this.y = y;
      this.kind = kind; // 'barrel' | 'crate'
      this.w = kind === 'barrel' ? 30 : 34;
      this.h = kind === 'barrel' ? 38 : 34;
      this.hp = kind === 'barrel' ? 24 : 36;
      this.maxHp = this.hp;
      this.alive = true;
      this.respawnTimer = 0;
    }
  }

  class GroundWand {
    constructor(x, y, wand) {
      this.x = x;
      this.y = y;
      this.wand = wand;
      this.bobPhase = Math.random() * Math.PI * 2;
      this.life = 28;
    }
  }

  function segmentRectHitT(x1, y1, x2, y2, r) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    let tmin = 0;
    let tmax = 1;
    if (Math.abs(dx) < 1e-8) {
      if (x1 < r.x || x1 > r.x + r.w) return null;
    } else {
      const inv = 1 / dx;
      let t1 = (r.x - x1) * inv;
      let t2 = (r.x + r.w - x1) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
    if (Math.abs(dy) < 1e-8) {
      if (y1 < r.y || y1 > r.y + r.h) return null;
    } else {
      const inv = 1 / dy;
      let t1 = (r.y - y1) * inv;
      let t2 = (r.y + r.h - y1) * inv;
      if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return null;
    }
    return tmin;
  }

  function getRampSurfaceY(plat, px) {
    if (!plat.ramp) return plat.y;
    const t = Math.max(0, Math.min(1, (px - plat.x) / Math.max(1, plat.w)));
    return plat.ramp === 'rise' ? plat.y + plat.h * (1 - t) : plat.y + plat.h * t;
  }

  function pointInsidePlatform(plat, px, py, r = 0) {
    if (plat.broken) return false;
    if (px + r <= plat.x || px - r >= plat.x + plat.w || py + r <= plat.y || py - r >= plat.y + plat.h) {
      return false;
    }
    if (!plat.ramp) return true;
    const surfY = getRampSurfaceY(plat, Math.max(plat.x, Math.min(plat.x + plat.w, px)));
    return py + r >= surfY - 2;
  }

  function segmentEdgeHitT(x1, y1, x2, y2, x3, y3, x4, y4) {
    const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
    if (Math.abs(den) < 1e-8) return null;
    const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
    const u = -((x1 - x2) * (y1 - y3) - (y1 - y2) * (x1 - x3)) / den;
    if (t >= 0 && t <= 1 && u >= 0 && u <= 1) return t;
    return null;
  }

  function segmentPlatformHitT(x1, y1, x2, y2, plat) {
    if (!plat.ramp) return segmentRectHitT(x1, y1, x2, y2, plat);
    if (pointInsidePlatform(plat, x1, y1, 0)) return 0;
    const xL = plat.x;
    const xR = plat.x + plat.w;
    const yT = plat.y;
    const yB = plat.y + plat.h;
    const edges =
      plat.ramp === 'rise'
        ? [
            [xL, yB, xR, yT],
            [xR, yT, xR, yB],
            [xL, yB, xR, yB]
          ]
        : [
            [xL, yT, xR, yB],
            [xL, yT, xL, yB],
            [xL, yB, xR, yB]
          ];
    let bestT = null;
    for (const [ax, ay, bx, by] of edges) {
      const t = segmentEdgeHitT(x1, y1, x2, y2, ax, ay, bx, by);
      if (t !== null && (bestT === null || t < bestT)) bestT = t;
    }
    return bestT;
  }

  function raycastSolidReach(ax, ay, angle, maxDist, platforms) {
    if (!platforms || platforms.length === 0 || maxDist <= 0) {
      return { dist: maxDist, hitPlat: null };
    }
    const tx = ax + Math.cos(angle) * maxDist;
    const ty = ay + Math.sin(angle) * maxDist;
    let bestT = 1;
    let hitPlat = null;
    for (const plat of platforms) {
      if (plat.oneWay || plat.broken) continue;
      const t = segmentPlatformHitT(ax, ay, tx, ty, plat);
      if (t !== null && t < bestT) {
        bestT = t;
        hitPlat = plat;
      }
    }
    return { dist: maxDist * bestT, hitPlat };
  }

  function isSegmentBlocked(ax, ay, tx, ty, platforms) {
    if (!platforms || platforms.length === 0) return false;
    for (const plat of platforms) {
      if (plat.oneWay || plat.broken) continue;
      const t = segmentPlatformHitT(ax, ay, tx, ty, plat);
      if (t !== null && t < 0.999) return true;
    }
    return false;
  }

  function updateMeleePose(pr, ownerX, ownerY, reachScale = 1, platforms = null) {
    const progress = Math.min(1, pr.age / Math.max(0.01, pr.maxLife));
    const maxReach = (pr.meleeReach || 112) * reachScale;
    pr.anchorX = ownerX;
    pr.anchorY = ownerY;
    pr.wallHitPlat = null;

    if (pr.meleeShape === 'sword' || pr.meleeShape === 'hammer') {
      const arcSpan = pr.meleeShape === 'sword' ? 2.45 : 2.15;
      const ease = 1 - Math.pow(1 - progress, 2.2);
      const startAng = pr.angle - pr.swingDir * (arcSpan * 0.5);
      pr.startAngle = startAng;
      pr.bladeAngle = startAng + pr.swingDir * arcSpan * ease;
      const clip = raycastSolidReach(ownerX, ownerY, pr.bladeAngle, maxReach, platforms);
      pr.curReach = maxReach;
      pr.bladeReach = clip.dist;
      pr.wallHitPlat = clip.hitPlat;
      pr.x = ownerX + Math.cos(pr.bladeAngle) * (Math.min(maxReach * 0.68, clip.dist));
      pr.y = ownerY + Math.sin(pr.bladeAngle) * (Math.min(maxReach * 0.68, clip.dist));
    } else {
      // Forward thrust for trident / whip: fast extension, firm hold, quick retract
      const ext =
        progress < 0.38
          ? 0.32 + (progress / 0.38) * 0.68
          : progress < 0.78
          ? 1.0
          : 1.0 - ((progress - 0.78) / 0.22) * 0.25;
      const desired = maxReach * ext;
      const clip = raycastSolidReach(ownerX, ownerY, pr.angle, desired, platforms);
      pr.curReach = clip.dist;
      pr.bladeReach = clip.dist;
      pr.wallHitPlat = clip.hitPlat;
      pr.startAngle = pr.angle;
      pr.bladeAngle = pr.angle;
      pr.x = ownerX + Math.cos(pr.angle) * pr.curReach;
      pr.y = ownerY + Math.sin(pr.angle) * pr.curReach;
    }
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq <= 0.0001) return Math.hypot(px - x1, py - y1);
    const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function doesMeleeHitCircle(pr, cx, cy, targetRad, platforms = null) {
    const ax = pr.anchorX !== undefined ? pr.anchorX : pr.x;
    const ay = pr.anchorY !== undefined ? pr.anchorY : pr.y;
    const reach = pr.curReach || pr.meleeReach || 112;

    if (pr.meleeShape === 'sword' || pr.meleeShape === 'hammer') {
      const dx = cx - ax;
      const dy = cy - ay;
      const dist = Math.hypot(dx, dy);
      if (dist > reach + targetRad) return false;
      let hitAngleOk = dist <= targetRad + 24;
      if (!hitAngleOk) {
        const hitAng = Math.atan2(dy, dx);
        let diff = hitAng - pr.bladeAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        hitAngleOk = Math.abs(diff) <= 0.85;
      }
      if (!hitAngleOk) return false;
      if (platforms && isSegmentBlocked(ax, ay, cx, cy, platforms)) return false;
      return true;
    }

    const tipX = ax + Math.cos(pr.angle) * reach;
    const tipY = ay + Math.sin(pr.angle) * reach;
    const d = distToSegment(cx, cy, ax, ay, tipX, tipY);
    if (d > (pr.radius || 18) + targetRad) return false;
    if (platforms && isSegmentBlocked(ax, ay, cx, cy, platforms)) return false;
    return true;
  }

  window.WizBat.PLAYER_PALETTES = PLAYER_PALETTES;
  window.WizBat.BatWizard = BatWizard;
  window.WizBat.Projectile = Projectile;
  window.WizBat.ArenaProp = ArenaProp;
  window.WizBat.GroundWand = GroundWand;
  window.WizBat.updateMeleePose = updateMeleePose;
  window.WizBat.doesMeleeHitCircle = doesMeleeHitCircle;
  window.WizBat.isSegmentBlocked = isSegmentBlocked;
  window.WizBat.getRampSurfaceY = getRampSurfaceY;
  window.WizBat.pointInsidePlatform = pointInsidePlatform;
})();
