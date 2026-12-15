// Authentic Noita-style Wand Execution & Wrapping Engine for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  function emptyModState() {
    return {
      damageAdd: 0,
      speedMult: 1,
      homingAdd: 0,
      pierceAdd: 0,
      bounceAdd: 0,
      lifeMult: 1,
      explosionRadiusAdd: 0,
      explosionDamageAdd: 0,
      knockbackMult: 1,
      radiusAdd: 0,
      radiusMult: 1,
      critMultAdd: 0,
      spiral: false,
      fireTrail: false,
      statusBurn: 0,
      statusChill: 0,
      statusPoison: 0,
      splitAdd: 0,
      chargeSpell: false,
      tint: null
    };
  }

  function mergeMod(base, delta) {
    const out = Object.assign({}, base);
    if (!delta) return out;
    if (delta.damageAdd) out.damageAdd += delta.damageAdd;
    if (delta.speedMult) out.speedMult *= delta.speedMult;
    if (delta.homingAdd) out.homingAdd += delta.homingAdd;
    if (delta.pierceAdd) out.pierceAdd += delta.pierceAdd;
    if (delta.bounceAdd) out.bounceAdd += delta.bounceAdd;
    if (delta.lifeMult) out.lifeMult *= delta.lifeMult;
    if (delta.explosionRadiusAdd) out.explosionRadiusAdd += delta.explosionRadiusAdd;
    if (delta.explosionDamageAdd) out.explosionDamageAdd += delta.explosionDamageAdd;
    if (delta.knockbackMult) out.knockbackMult *= delta.knockbackMult;
    if (delta.radiusAdd) out.radiusAdd += delta.radiusAdd;
    if (delta.radiusMult) out.radiusMult *= delta.radiusMult;
    if (delta.critMultAdd) out.critMultAdd += delta.critMultAdd;
    if (delta.spiral) out.spiral = true;
    if (delta.fireTrail) out.fireTrail = true;
    if (delta.statusBurn) out.statusBurn = Math.max(out.statusBurn, delta.statusBurn);
    if (delta.statusChill) out.statusChill = Math.max(out.statusChill, delta.statusChill);
    if (delta.statusPoison) out.statusPoison = Math.max(out.statusPoison, delta.statusPoison);
    if (delta.splitAdd) out.splitAdd += delta.splitAdd;
    if (delta.chargeSpell) out.chargeSpell = true;
    if (delta.tint) out.tint = delta.tint;
    return out;
  }

  function getActiveDeck(wand) {
    const SPELLS = window.WizBat.SPELLS;
    if (wand && wand.isBucketWand && Array.isArray(wand.attackSlots)) {
      return wand.attackSlots
        .map((id, i) => (id && SPELLS[id] ? { slotIdx: i, spell: SPELLS[id] } : null))
        .filter(Boolean);
    }
    const deck = [];
    for (let i = 0; i < (wand.slots ? wand.slots.length : 0); i++) {
      const id = wand.slots[i];
      if (id && SPELLS[id]) {
        deck.push({ slotIdx: i, spell: SPELLS[id] });
      }
    }
    return deck;
  }

  function pickPayloadSpells(kind, dryRun) {
    const SPELLS = window.WizBat.SPELLS;
    const pool =
      kind === 'rand_boom'
        ? ['dynamite', 'cluster_bomb', 'slime_bomb']
        : ['spark_bolt', 'bouncing_burst', 'fireball_aoe', 'frost_nova', 'dynamite', 'chain_zap', 'sawblade'];
    if (dryRun) return [SPELLS[pool[0]]];
    const id = pool[Math.floor(Math.random() * pool.length)];
    return SPELLS[id] ? [SPELLS[id]] : [SPELLS.spark_bolt];
  }

  function compileBucketCastBlock(wand, dryRun = false) {
    const SPELLS = window.WizBat.SPELLS;
    const attacks = (wand.attackSlots || []).map((id) => (id && SPELLS[id] ? SPELLS[id] : null)).filter(Boolean);
    if (attacks.length === 0) return null;

    const modsList = (wand.modSlots || []).map((id) => (id && SPELLS[id] ? SPELLS[id] : null)).filter(Boolean);

    let sharedMods = emptyModState();
    let extraCopies = 1;
    let castDelayMult = 1;
    let modMana = 0;
    let modCastDelay = 0;
    let modRecharge = 0;
    let zeroCastDelay = false;
    let extraSpread = wand.spread || 0;
    let formationAngles = null;
    const infusedTriggers = [];
    const playedSounds = new Set();

    for (const msp of modsList) {
      modMana += msp.mana || 0;
      if (msp.zeroCastDelay) zeroCastDelay = true;
      else modCastDelay += msp.castDelay || 0;
      modRecharge += msp.recharge || 0;
      extraSpread += msp.spread || 0;
      if (msp.mod) {
        sharedMods = mergeMod(sharedMods, msp.mod);
        if (msp.mod.extraCopies) extraCopies += msp.mod.extraCopies;
        if (msp.mod.spreadAdd) extraSpread += msp.mod.spreadAdd;
        if (msp.mod.castDelayMult) castDelayMult *= msp.mod.castDelayMult;
        if (msp.mod.infusedTrigger) infusedTriggers.push(msp.mod.infusedTrigger);
      }
      if (msp.category === 'multicast') {
        extraCopies += Math.max(1, (msp.drawCount || 2) - 1);
        if (msp.formationAngles) formationAngles = msp.formationAngles;
      }
    }

    const isVolley = wand.fireMode === 'volley' && attacks.length > 1;
    let selectedAttacks;
    let reachedEnd;

    if (isVolley) {
      selectedAttacks = attacks;
      reachedEnd = true;
      if (!dryRun) wand.castIndex = 0;
    } else {
      const idx = (wand.castIndex || 0) % attacks.length;
      selectedAttacks = [attacks[idx]];
      const nextIdx = idx + 1;
      reachedEnd = nextIdx >= attacks.length;
      if (!dryRun) wand.castIndex = reachedEnd ? 0 : nextIdx;
    }

    let manaCost = modMana;
    let castDelay = wand.castDelay + modCastDelay;
    let rechargeDelta = modRecharge;
    let recoil = 0;
    const projectiles = [];

    for (let aIdx = 0; aIdx < selectedAttacks.length; aIdx++) {
      const sp = selectedAttacks[aIdx];
      manaCost += sp.mana || 0;
      if (sp.zeroCastDelay) zeroCastDelay = true;
      else castDelay += sp.castDelay || 0;
      rechargeDelta += sp.recharge || 0;
      recoil += sp.recoil || 0;
      if (sp.sound) playedSounds.add(sp.sound);

      const volleyOffset =
        selectedAttacks.length > 1 ? (aIdx - (selectedAttacks.length - 1) * 0.5) * 0.13 : 0;

      // Resolve pre-bundled Noita combo payloads + any Infused Trigger mods from tray
      let payloadEntries = null;
      let resolvedTriggerType = sp.triggerType || null;
      const payloadSpells = [];

      if (Array.isArray(sp.comboPayload)) {
        for (const pid of sp.comboPayload) {
          if (SPELLS[pid]) payloadSpells.push(SPELLS[pid]);
        }
      }
      if (sp.randPayload) {
        payloadSpells.push(...pickPayloadSpells('rand_spell', dryRun || !!wand._analyzing));
      }
      const triggerChance = infusedTriggers.includes('rand_boom') ? 0.36 : 0.42;
      if (infusedTriggers.length > 0 && (dryRun || wand._analyzing || Math.random() < triggerChance)) {
        for (const trigKind of infusedTriggers) {
          payloadSpells.push(...pickPayloadSpells(trigKind, dryRun || !!wand._analyzing));
        }
        if (!resolvedTriggerType) resolvedTriggerType = 'hit';
      }

      if (payloadSpells.length > 0) {
        payloadEntries = payloadSpells.map((psp, pIdx) => ({
          spell: psp,
          mods: emptyModState(),
          damageScale: 0.74,
          angleOffset: payloadSpells.length > 1 ? (pIdx - (payloadSpells.length - 1) * 0.5) * 0.32 : 0,
          spreadDeg: 10,
          payload: null
        }));
      }

      const copyCount = Math.min(3, extraCopies);
      const copyDmgScale = copyCount <= 1 ? 1 : copyCount === 2 ? 0.74 : 0.6;
      const volleyDmgScale =
        !isVolley || selectedAttacks.length <= 1
          ? 1
          : selectedAttacks.length === 2
          ? 0.74
          : selectedAttacks.length === 3
          ? 0.62
          : 0.54;
      const entryDmgScale = +(copyDmgScale * volleyDmgScale).toFixed(3);
      const copies = (sp.count || 1) * copyCount;
      for (let k = 0; k < copies; k++) {
        const formAngle =
          formationAngles && formationAngles[k % formationAngles.length]
            ? formationAngles[k % formationAngles.length]
            : copies > 1
            ? (k - (copies - 1) * 0.5) * 0.1
            : 0;
        projectiles.push({
          spell: sp,
          mods: Object.assign({}, sharedMods),
          damageScale: entryDmgScale,
          angleOffset: volleyOffset + formAngle,
          spreadDeg: extraSpread + (copies > 1 ? 6 : 0),
          payload: payloadEntries,
          triggerType: resolvedTriggerType
        });
      }
    }

    const finalCastDelay = zeroCastDelay
      ? 0.05
      : Math.max(0.06, castDelay * castDelayMult * (isVolley ? 1.24 : 1));
    const finalRecharge = reachedEnd ? Math.max(0.1, (wand.rechargeTime + rechargeDelta) * (isVolley ? 1.25 : 1)) : 0;

    return {
      projectiles,
      manaCost,
      castDelay: finalCastDelay,
      rechargeTime: finalRecharge,
      reachedEnd,
      wrapped: false,
      isVolley,
      recoil: Math.min(420, recoil),
      playedSounds: Array.from(playedSounds)
    };
  }

  /**
   * Evaluates one Noita cast block from `wand` starting at `wand.castIndex`.
   * Returns { projectiles: [...], castDelay, rechargeDelta, manaCost, recoil, wrapped, playedSounds }
   * Each entry in `projectiles` is { spell, mods, angleOffset, spreadDeg, payload }
   * where `payload` (for triggers) is another array of projectile entries!
   */
  function compileCastBlock(wand, dryRun = false) {
    if (wand && wand.isBucketWand && Array.isArray(wand.attackSlots)) {
      return compileBucketCastBlock(wand, dryRun);
    }
    const deck = getActiveDeck(wand);
    if (deck.length === 0) return null;

    let idx = wand.castIndex % deck.length;
    const usedInCast = new Set();
    let wrapped = false;
    let manaCost = 0;
    let castDelay = wand.castDelay;
    let zeroCastDelay = false;
    let rechargeDelta = 0;
    let recoil = 0;
    let extraSpread = wand.spread || 0;
    const playedSounds = new Set();

    function drawCard(allowWrap) {
      if (idx >= deck.length) {
        if (allowWrap && !wrapped) {
          idx = 0;
          wrapped = true;
        } else {
          return null;
        }
      }
      if (usedInCast.has(idx)) {
        return null;
      }
      const card = deck[idx];
      usedInCast.add(idx);
      idx++;
      if (idx >= deck.length && !wrapped) {
        // Reached end of wand naturally
      }
      return card;
    }

    function resolveDraw(count, inheritedMods, formationAngles, depth, allowWrap, inPayload = false) {
      if (depth > 8) return [];
      const results = [];
      let currentMods = Object.assign({}, inheritedMods);

      for (let i = 0; i < count; i++) {
        const card = drawCard(allowWrap);
        if (!card) break;

        const sp = card.spell;
        manaCost += sp.mana || 0;
        if (!inPayload) {
          if (sp.zeroCastDelay) {
            zeroCastDelay = true;
          } else {
            castDelay += sp.castDelay || 0;
          }
        }
        rechargeDelta += sp.recharge || 0;
        extraSpread += sp.spread || 0;

        const formAngle = formationAngles && formationAngles[i % formationAngles.length]
          ? formationAngles[i % formationAngles.length]
          : 0;

        if (sp.category === 'modifier') {
          currentMods = mergeMod(currentMods, sp.mod);
          // Modifiers draw 1 more card to apply to
          const sub = resolveDraw(1, currentMods, formationAngles ? [formAngle] : null, depth + 1, true, inPayload);
          results.push(...sub);
        } else if (sp.category === 'multicast') {
          const sub = resolveDraw(
            sp.drawCount || 2,
            currentMods,
            sp.formationAngles || null,
            depth + 1,
            true,
            inPayload
          );
          results.push(...sub);
        } else if (sp.category === 'utility') {
          if (sp.isProjectileToo) {
            recoil += sp.recoil || 0;
            if (sp.sound) playedSounds.add(sp.sound);
            results.push({
              spell: sp,
              mods: Object.assign({}, currentMods),
              angleOffset: formAngle,
              spreadDeg: extraSpread,
              payload: null
            });
          }
          if (sp.drawsNext) {
            const sub = resolveDraw(1, currentMods, formationAngles ? [formAngle] : null, depth + 1, true, inPayload);
            results.push(...sub);
          }
        } else if (sp.category === 'trigger') {
          recoil += sp.recoil || 0;
          if (sp.sound) playedSounds.add(sp.sound);
          // Triggers compile the NEXT 1 block as their payload!
          // Classic Noita: payload spells don't add castDelay to the carrier cast & start with fresh modifiers.
          const payload = resolveDraw(1, emptyModState(), null, depth + 1, true, true);
          results.push({
            spell: sp,
            mods: Object.assign({}, currentMods),
            angleOffset: formAngle,
            spreadDeg: extraSpread,
            payload
          });
        } else if (sp.category === 'projectile') {
          if (!inPayload) recoil += sp.recoil || 0;
          if (sp.sound) playedSounds.add(sp.sound);
          const subCount = sp.count || 1;
          for (let k = 0; k < subCount; k++) {
            results.push({
              spell: sp,
              mods: Object.assign({}, currentMods),
              angleOffset: formAngle,
              spreadDeg: extraSpread + (subCount > 1 ? 10 : 0),
              payload: null
            });
          }
        }
      }
      return results;
    }

    const projectiles = resolveDraw(1, emptyModState(), null, 0, false);

    // Did we finish the deck?
    const reachedEnd = idx >= deck.length || wrapped;

    if (!dryRun) {
      if (reachedEnd) {
        wand.castIndex = 0;
      } else {
        wand.castIndex = idx;
      }
    }

    const finalCastDelay = zeroCastDelay ? 0.03 : Math.max(0.035, castDelay);
    const finalRecharge = reachedEnd ? Math.max(0.08, wand.rechargeTime + rechargeDelta) : 0;

    return {
      projectiles,
      manaCost,
      castDelay: finalCastDelay,
      rechargeTime: finalRecharge,
      reachedEnd,
      wrapped,
      recoil: Math.min(420, recoil),
      playedSounds: Array.from(playedSounds)
    };
  }

  function updateWand(wand, dt) {
    if (!wand) return;
    wand.mana = Math.min(wand.manaMax, wand.mana + wand.manaRegen * dt);
    if (wand.castTimer > 0) wand.castTimer = Math.max(0, wand.castTimer - dt);
    if (wand.rechargeTimer > 0) wand.rechargeTimer = Math.max(0, wand.rechargeTimer - dt);
  }

  function canFireWand(wand) {
    if (!wand) return false;
    if (wand.castTimer > 0 || wand.rechargeTimer > 0) return false;
    if (wand.isChaos && wand.charges <= 0) return false;
    if (getActiveDeck(wand).length === 0) return false;
    const preview = compileCastBlock(wand, true);
    if (!preview) return false;
    const needed = Math.min(wand.manaMax, Math.max(0, preview.manaCost));
    return preview.manaCost <= 0 || wand.mana >= needed;
  }

  /**
   * Attempts to fire the wand. Mana naturally gates firing cadence as it regenerates.
   * `opts.chargeFactor` (0..1) scales skillshot damage, velocity, knockback & tightens spread!
   */
  function tryFireWand(wand, owner, originX, originY, aimAngle, spawnFn, opts = {}) {
    if (!canFireWand(wand)) return null;

    const chargeFactor = Math.max(0, Math.min(1, opts.chargeFactor || 0));

    // Commit the cast!
    const block = compileCastBlock(wand, false);
    if (!block) return null;

    wand.mana = Math.max(0, Math.min(wand.manaMax, wand.mana - Math.min(wand.manaMax, block.manaCost)));

    wand.castTimer = block.castDelay;
    if (block.reachedEnd) {
      wand.rechargeTimer = Math.max(block.castDelay, block.rechargeTime);
    }

    if (wand.isChaos && isFinite(wand.charges)) {
      wand.charges = Math.max(0, wand.charges - 1);
    }

    // Spawn all compiled projectiles with Focus Charge scaling!
    const echoChance = (owner && owner.mods && owner.mods.echoChance) || 0;
    for (const p of block.projectiles) {
      const spreadScale = 1 - chargeFactor * 0.85;
      const spreadRad = ((Math.random() - 0.5) * 2 * (p.spreadDeg || 0) * spreadScale * Math.PI) / 180;
      const fireAngle = aimAngle + (p.angleOffset || 0) + spreadRad;
      spawnFn(p, originX, originY, fireAngle, chargeFactor);
      if (echoChance > 0 && Math.random() < echoChance) {
        spawnFn(p, originX, originY, fireAngle + (Math.random() - 0.5) * 0.18, chargeFactor * 0.6);
      }
    }

    return block;
  }

  /**
   * Simulates a full wand cycle for the Forge UI so players can see how their spells link together!
   */
  function analyzeWand(wand) {
    const deck = getActiveDeck(wand);
    if (deck.length === 0) {
      return { casts: [], summary: 'Empty wand — slot a projectile!' };
    }
    const clone = Object.assign({}, wand, {
      attackSlots: Array.isArray(wand.attackSlots) ? wand.attackSlots.slice() : undefined,
      modSlots: Array.isArray(wand.modSlots) ? wand.modSlots.slice() : undefined,
      slots: Array.isArray(wand.slots) ? wand.slots.slice() : [],
      castIndex: 0,
      _analyzing: true
    });

    const casts = [];
    let guard = 0;
    while (guard < 12) {
      const block = compileCastBlock(clone, false);
      if (!block) break;
      casts.push(block);
      guard++;
      if (block.reachedEnd || clone.castIndex === 0) break;
    }

    function describeProj(p) {
      const m = [];
      if (p.mods.homingAdd > 0) m.push('Homing');
      if (p.mods.damageAdd > 0) m.push('+Dmg');
      if (p.mods.radiusMult > 1.1) m.push('Giant');
      if (p.mods.critMultAdd > 0) m.push('Crit');
      if (p.mods.explosionRadiusAdd > 0) m.push('Boom');
      if (p.mods.pierceAdd > 0) m.push('Pierce');
      if (p.mods.bounceAdd > 0) m.push('Bounce');
      if (p.mods.speedMult > 1.1) m.push('Fast');
      if (p.mods.knockbackMult > 1.3) m.push('Heavy');
      if (p.mods.spiral) m.push('Spiral');
      if (p.mods.fireTrail) m.push('Fire');
      if (p.mods.splitAdd > 0) m.push('Split');
      const prefix = m.length ? m.join('+') + ' ' : '';
      let base = prefix + p.spell.short;
      if (p.payload && p.payload.length > 0) {
        base += ' ➔ [' + p.payload.map(describeProj).join(', ') + ']';
      }
      return base;
    }

    const parts = casts.map((c, idx) => {
      const txt = c.projectiles.length
        ? c.projectiles.map(describeProj).join(' + ')
        : '(Utility)';
      const tag = c.isVolley ? 'VOLLEY' : `C${idx + 1}`;
      return `${tag}: ${txt}${c.wrapped ? ' ↻WRAP' : ''}`;
    });

    const totalCycleTime = casts.reduce((acc, c) => acc + Math.max(c.castDelay, c.rechargeTime), 0);
    const totalMana = casts.reduce((acc, c) => acc + c.manaCost, 0);

    return {
      casts,
      cycleTime: totalCycleTime,
      cycleMana: totalMana,
      summary: parts.join('  |  ')
    };
  }

  function nextBlockIsCharge(wand) {
    if (!wand) return false;
    const preview = compileCastBlock(wand, true);
    if (!preview || !preview.projectiles) return false;
    return preview.projectiles.some((p) => (p.spell && p.spell.chargeSpell) || (p.mods && p.mods.chargeSpell));
  }

  window.WizBat.wandEngine = {
    updateWand,
    canFireWand,
    tryFireWand,
    nextBlockIsCharge,
    analyzeWand,
    getActiveDeck
  };
})();
