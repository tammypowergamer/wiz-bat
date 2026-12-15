// Noita-inspired Spell Library & Whacky Chaos Wand Generator for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  const SPELLS = {
    // ================= PROJECTILES =================
    spark_bolt: {
      id: 'spark_bolt',
      name: 'Spark Bolt',
      short: 'Spark',
      category: 'projectile',
      icon: '✦',
      color: '#38bdf8',
      mana: 5,
      castDelay: 0.11,
      recharge: 0.02,
      spread: 2.0,
      recoil: 4,
      damage: 14,
      speed: 720,
      radius: 6.5,
      life: 1.55,
      gravity: 16,
      bounces: 0,
      sound: 'spark',
      desc: 'Ultra-snappy low-mana rapid arcane bolt (~9 dmg scaled). Fast, accurate, minimal recoil.'
    },
    bouncing_burst: {
      id: 'bouncing_burst',
      name: 'Bouncing Burst',
      short: 'Bounce',
      category: 'projectile',
      icon: '◉',
      color: '#4ade80',
      mana: 13,
      castDelay: 0.25,
      recharge: 0.08,
      spread: 2.5,
      recoil: 28,
      damage: 22,
      speed: 510,
      radius: 7.5,
      life: 2.7,
      gravity: 110,
      bounces: 5,
      bounceSpeedMult: 1.08,
      sound: 'bounce',
      desc: 'Bank-shot orb that ricochets up to 5 times, gaining speed per bounce.'
    },
    magic_missile: {
      id: 'magic_missile',
      name: 'Magic Missile',
      short: 'Missile',
      category: 'projectile',
      icon: '🚀',
      color: '#fb923c',
      mana: 34,
      castDelay: 0.5,
      recharge: 0.24,
      spread: 2,
      recoil: 195,
      damage: 32,
      speed: 370,
      radius: 9.5,
      life: 2.2,
      gravity: 20,
      bounces: 0,
      explosionRadius: 78,
      explosionDamage: 28,
      selfHurt: true,
      chargeSpell: true,
      sound: 'missile',
      desc: 'CHARGE: Heavy explosive rocket with huge knockback & rocket-jump recoil!'
    },
    sawblade: {
      id: 'sawblade',
      name: 'Giga Sawblade',
      short: 'Saw',
      category: 'projectile',
      icon: '☸',
      color: '#e2e8f0',
      mana: 20,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 3,
      recoil: 65,
      damage: 26,
      speed: 395,
      radius: 10.5,
      life: 2.4,
      gravity: 50,
      bounces: 3,
      boomerang: true,
      selfHurt: true,
      sound: 'saw',
      desc: 'Razor disc that boomerangs back! Deals massive damage—watch your head!'
    },
    lightning_arc: {
      id: 'lightning_arc',
      name: 'Lightning Bolt',
      short: 'Bolt',
      category: 'projectile',
      icon: '⚡',
      color: '#fde047',
      mana: 32,
      castDelay: 0.44,
      recharge: 0.18,
      spread: 2,
      recoil: 145,
      damage: 28,
      speed: 650,
      radius: 7.5,
      life: 1.15,
      gravity: 0,
      bounces: 0,
      explosionRadius: 56,
      explosionDamage: 16,
      stun: 0.24,
      sound: 'lightning',
      desc: 'High-speed electric lance that explodes in a stunning shockwave.'
    },
    slime_bomb: {
      id: 'slime_bomb',
      name: 'Slime Bomb',
      short: 'Slime',
      category: 'projectile',
      icon: '🧪',
      color: '#a3e635',
      mana: 18,
      castDelay: 0.32,
      recharge: 0.1,
      spread: 5,
      recoil: 50,
      damage: 16,
      speed: 360,
      radius: 9.5,
      life: 2.2,
      gravity: 410,
      bounces: 1,
      splitCount: 4,
      sound: 'bounce',
      desc: 'Lobbed alchemy glob that bursts into 4 bouncing slime droplets.'
    },
    laser_lance: {
      id: 'laser_lance',
      name: 'Plasma Lance',
      short: 'Laser',
      category: 'projectile',
      icon: '━',
      color: '#22d3ee',
      mana: 16,
      castDelay: 0.24,
      recharge: 0.1,
      spread: 0,
      recoil: 75,
      damage: 30,
      speed: 840,
      radius: 5.5,
      life: 1.05,
      gravity: 0,
      bounces: 0,
      pierce: 2,
      chargeSpell: true,
      sound: 'laser',
      desc: 'CHARGE: Pinpoint plasma beam that pierces through targets.'
    },
    pollen_swarm: {
      id: 'pollen_swarm',
      name: 'Pollen Wisps',
      short: 'Pollen',
      category: 'projectile',
      icon: '✿',
      color: '#f9a8d4',
      mana: 16,
      castDelay: 0.28,
      recharge: 0.08,
      spread: 16,
      recoil: 16,
      damage: 12,
      speed: 225,
      radius: 6.5,
      life: 2.7,
      gravity: -8,
      bounces: 1,
      homing: 250,
      count: 2,
      sound: 'spark',
      desc: 'Releases 2 floating arcane wisps that gently drift toward nearby foes.'
    },
    black_hole: {
      id: 'black_hole',
      name: 'Mini Black Hole',
      short: 'Void',
      category: 'projectile',
      icon: '⬤',
      color: '#a855f7',
      mana: 40,
      castDelay: 0.52,
      recharge: 0.25,
      spread: 0,
      recoil: 105,
      damage: 10,
      speed: 160,
      radius: 15,
      life: 3.1,
      gravity: 0,
      bounces: 0,
      pierce: 99,
      blackHole: true,
      chargeSpell: true,
      sound: 'blackhole',
      desc: 'CHARGE: Drifting singularity that violently pulls foes & spells inward!'
    },
    teleport_bolt: {
      id: 'teleport_bolt',
      name: 'Teleport Bolt',
      short: 'Warp',
      category: 'projectile',
      icon: '◈',
      color: '#c084fc',
      mana: 18,
      castDelay: 0.26,
      recharge: 0.1,
      spread: 1,
      recoil: 10,
      damage: 12,
      speed: 580,
      radius: 6.5,
      life: 0.95,
      gravity: 0,
      bounces: 0,
      teleport: true,
      sound: 'teleport',
      desc: 'Warps your wizard bat directly to wherever this bolt lands!'
    },
    dynamite: {
      id: 'dynamite',
      name: 'Dynamite Stick',
      short: 'TNT',
      category: 'projectile',
      icon: '✸',
      color: '#f97316',
      mana: 22,
      castDelay: 0.36,
      recharge: 0.12,
      spread: 2,
      recoil: 40,
      damage: 14,
      speed: 375,
      radius: 8,
      life: 1.15,
      gravity: 390,
      bounces: 2,
      bounceSpeedMult: 0.72,
      explosionRadius: 76,
      explosionDamage: 28,
      selfHurt: true,
      sound: 'missile',
      desc: 'Lobbed bouncing explosive! Detonates on direct hit or when its 1.15s fuse burns out.'
    },
    cluster_bomb: {
      id: 'cluster_bomb',
      name: 'Cluster Bomb',
      short: 'Clust',
      category: 'projectile',
      icon: '✹',
      color: '#ef4444',
      mana: 28,
      castDelay: 0.44,
      recharge: 0.16,
      spread: 3,
      recoil: 70,
      damage: 16,
      speed: 340,
      radius: 9.5,
      life: 1.35,
      gravity: 400,
      bounces: 1,
      bounceSpeedMult: 0.68,
      explosionRadius: 68,
      explosionDamage: 22,
      splitCount: 3,
      splitExplode: true,
      selfHurt: true,
      sound: 'missile',
      desc: 'Explosive shell that bursts into 3 bouncing mini-bombs that also detonate!'
    },
    arcane_mine: {
      id: 'arcane_mine',
      name: 'Proximity Mine',
      short: 'Mine',
      category: 'projectile',
      icon: '✴',
      color: '#f43f5e',
      mana: 24,
      castDelay: 0.38,
      recharge: 0.12,
      spread: 2,
      recoil: 18,
      damage: 12,
      speed: 280,
      radius: 9,
      life: 7.5,
      gravity: 140,
      bounces: 1,
      bounceSpeedMult: 0.4,
      explosionRadius: 86,
      explosionDamage: 34,
      proximityMine: true,
      selfHurt: true,
      sound: 'bounce',
      desc: 'Floats & arms after 0.35s for 7.5s—explodes violently when any bat gets close!'
    },
    nuke_orb: {
      id: 'nuke_orb',
      name: 'Mini-Nuke',
      short: 'Nuke',
      category: 'projectile',
      icon: '☢',
      color: '#facc15',
      mana: 42,
      castDelay: 0.58,
      recharge: 0.26,
      spread: 0,
      recoil: 205,
      damage: 24,
      speed: 255,
      radius: 12,
      life: 2.5,
      gravity: 25,
      bounces: 0,
      explosionRadius: 134,
      explosionDamage: 46,
      selfHurt: true,
      chargeSpell: true,
      sound: 'missile',
      builds: ['boom'],
      desc: 'CHARGE: Slow, devastating arcane warhead with massive blast radius & wall-shattering force!'
    },
    energy_blade: {
      id: 'energy_blade',
      name: 'Arcane Cleave',
      short: 'Cleave',
      category: 'projectile',
      icon: '⚔',
      color: '#fb7185',
      mana: 14,
      castDelay: 0.2,
      recharge: 0.04,
      spread: 0,
      recoil: -130, // Negative recoil -> lunges forward!
      damage: 28,
      speed: 340,
      radius: 22,
      life: 0.16,
      gravity: 0,
      bounces: 0,
      pierce: 3,
      meleeCleave: true,
      sound: 'saw',
      builds: ['melee', 'def'],
      desc: 'Wide close-range slash that lunges forward & cleaves enemy shots out of the air!'
    },
    shock_slam: {
      id: 'shock_slam',
      name: 'Seismic Slam',
      short: 'Slam',
      category: 'projectile',
      icon: '❖',
      color: '#f43f5e',
      mana: 22,
      castDelay: 0.32,
      recharge: 0.08,
      spread: 0,
      recoil: -80,
      damage: 16,
      speed: 220,
      radius: 18,
      life: 0.11,
      gravity: 0,
      bounces: 0,
      explosionRadius: 86,
      explosionDamage: 24,
      selfHurt: false,
      meleeCleave: true,
      sound: 'missile',
      builds: ['melee', 'boom'],
      desc: 'Point-blank shockwave ring that launches nearby foes away without hurting you!'
    },
    arcane_ward: {
      id: 'arcane_ward',
      name: 'Barrier Orb',
      short: 'Ward',
      category: 'projectile',
      icon: '⛨',
      color: '#4ade80',
      mana: 24,
      castDelay: 0.45,
      recharge: 0.22,
      spread: 0,
      recoil: 10,
      damage: 10,
      speed: 105,
      radius: 18,
      life: 4.5,
      gravity: 0,
      bounces: 1,
      shieldHp: 3,
      shieldWall: true,
      sound: 'bounce',
      builds: ['def'],
      desc: 'Deploys a slow hovering arcane barrier that absorbs up to 3 enemy spells!'
    },
    swap_bolt: {
      id: 'swap_bolt',
      name: 'Soul Switch',
      short: 'Swap⇄',
      category: 'projectile',
      icon: '⇄',
      color: '#e879f9',
      mana: 18,
      castDelay: 0.32,
      recharge: 0.12,
      spread: 1,
      recoil: 10,
      damage: 6,
      speed: 520,
      radius: 8,
      life: 1.5,
      gravity: 0,
      bounces: 1,
      swapPlaces: true,
      sound: 'teleport',
      builds: ['def', 'melee', 'snipe'],
      desc: 'WEIRD SPELL: Swaps your exact position & momentum with whichever bat it hits!'
    },
    gravity_pulse: {
      id: 'gravity_pulse',
      name: 'Anti-Grav Bomb',
      short: 'ZeroG',
      category: 'projectile',
      icon: '◓',
      color: '#a78bfa',
      mana: 22,
      castDelay: 0.38,
      recharge: 0.14,
      spread: 3,
      recoil: 45,
      damage: 8,
      speed: 350,
      radius: 9,
      life: 1.2,
      gravity: 220,
      bounces: 1,
      gravityPulse: true,
      sound: 'blackhole',
      builds: ['def', 'boom'],
      desc: 'WEIRD SPELL: Detonates a Zero-G repulsion wave that flings bats & spells skyward!'
    },
    decoy_bat: {
      id: 'decoy_bat',
      name: 'Mirage Decoy',
      short: 'Decoy',
      category: 'projectile',
      icon: '❂',
      color: '#67e8f9',
      mana: 20,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 4,
      recoil: 15,
      damage: 14,
      speed: 240,
      radius: 10,
      life: 0.25,
      gravity: 0,
      bounces: 0,
      spawnDecoy: true,
      sound: 'teleport',
      builds: ['def', 'spam'],
      desc: 'WEIRD SPELL: Launches a holographic Bat Decoy that baits homing shots & explodes if hit!'
    },
    shrink_ray: {
      id: 'shrink_ray',
      name: 'Hex: Shrink Ray',
      short: 'Shrink',
      category: 'projectile',
      icon: '▾',
      color: '#c084fc',
      mana: 22,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 1,
      recoil: 20,
      damage: 10,
      speed: 560,
      radius: 7,
      life: 1.4,
      gravity: 0,
      bounces: 0,
      shrinkHex: true,
      sound: 'laser',
      builds: ['snipe', 'def'],
      desc: 'WEIRD SPELL: Shrinks hit bats for 4.5s! Tiny hitbox, -30% dmg & +35% knockback taken!'
    },

    // ================= MELEE WEAPONS =================
    sword_slice: {
      id: 'sword_slice',
      name: 'Sword Slice',
      short: 'Sword',
      category: 'projectile',
      icon: '†',
      color: '#fda4af',
      mana: 12,
      castDelay: 0.22,
      recharge: 0.04,
      spread: 0,
      recoil: -135,
      damage: 22,
      speed: 340,
      radius: 24,
      life: 0.24,
      gravity: 0,
      bounces: 0,
      pierce: 3,
      meleeCleave: true,
      meleeShape: 'sword',
      meleeReach: 112,
      sound: 'saw',
      builds: ['melee'],
      desc: 'MELEE: Wide top-to-down sword swipe (~3.5 bat lengths) that cleaves enemy shots & steps forward.'
    },
    trident_poke: {
      id: 'trident_poke',
      name: 'Trident Poke',
      short: 'Trident',
      category: 'projectile',
      icon: 'Ψ',
      color: '#38bdf8',
      mana: 15,
      castDelay: 0.25,
      recharge: 0.06,
      spread: 0,
      recoil: -175,
      damage: 24,
      speed: 580,
      radius: 19,
      life: 0.22,
      gravity: 0,
      bounces: 0,
      pierce: 3,
      stun: 0.16,
      meleeCleave: true,
      meleeShape: 'trident',
      meleeReach: 126,
      sound: 'laser',
      builds: ['melee', 'snipe'],
      desc: 'MELEE: Long lunging trident thrust (~4 bat lengths)! Pierces, stops at walls & staggers foes.'
    },
    warhammer_smash: {
      id: 'warhammer_smash',
      name: 'Runic Hammer',
      short: 'Hammer',
      category: 'projectile',
      icon: '⚒',
      color: '#fb923c',
      mana: 22,
      castDelay: 0.36,
      recharge: 0.1,
      spread: 0,
      recoil: -75,
      damage: 34,
      speed: 280,
      radius: 26,
      life: 0.23,
      gravity: 0,
      bounces: 0,
      stun: 0.3,
      meleeCleave: true,
      meleeShape: 'hammer',
      meleeReach: 108,
      sound: 'missile',
      builds: ['melee', 'boom'],
      desc: 'MELEE: Heavy top-to-down hammer smash (~3.4 bat lengths)! Stuns 0.3s & launches bats into walls.'
    },
    crimson_whip: {
      id: 'crimson_whip',
      name: 'Blood Whip',
      short: 'Whip',
      category: 'projectile',
      icon: '〜',
      color: '#e11d48',
      mana: 16,
      castDelay: 0.26,
      recharge: 0.06,
      spread: 0,
      recoil: -45,
      damage: 19,
      speed: 500,
      radius: 18,
      life: 0.22,
      gravity: 0,
      bounces: 0,
      yankPull: true,
      statusBurn: 2.5,
      meleeShape: 'whip',
      meleeReach: 135,
      sound: 'saw',
      builds: ['melee', 'def'],
      desc: 'MELEE: Long snapping fire-whip (~4+ bat lengths) that burns & YANKS foes toward you!'
    },

    // ================= AOE & ELEMENTAL / STATUS SPELLS =================
    fireball_aoe: {
      id: 'fireball_aoe',
      name: 'Firestorm Nova',
      short: 'FireAoE',
      category: 'projectile',
      icon: '🔥',
      color: '#f97316',
      mana: 26,
      castDelay: 0.38,
      recharge: 0.14,
      spread: 2,
      recoil: 85,
      damage: 18,
      speed: 380,
      radius: 9,
      life: 1.6,
      gravity: 90,
      bounces: 0,
      explosionRadius: 98,
      explosionDamage: 24,
      statusBurn: 3.4,
      selfHurt: true,
      sound: 'missile',
      builds: ['boom', 'spam'],
      desc: 'AOE + BURN: Erupts in a wide 98px fire nova that ignites all bats hit!'
    },
    frost_nova: {
      id: 'frost_nova',
      name: 'Glacial Nova',
      short: 'Frost',
      category: 'projectile',
      icon: '❄',
      color: '#67e8f9',
      mana: 24,
      castDelay: 0.36,
      recharge: 0.12,
      spread: 1,
      recoil: 40,
      damage: 14,
      speed: 420,
      radius: 8.5,
      life: 1.6,
      gravity: 30,
      bounces: 1,
      explosionRadius: 112,
      explosionDamage: 16,
      statusChill: 3.4,
      selfHurt: false,
      sound: 'bounce',
      builds: ['def', 'snipe'],
      desc: 'AOE + FROST: Shatters into a 112px icy blast that slows enemy movement by 38%!'
    },
    poison_cloud: {
      id: 'poison_cloud',
      name: 'Venom Cloud',
      short: 'Venom',
      category: 'projectile',
      icon: '☣',
      color: '#84cc16',
      mana: 22,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 4,
      recoil: 25,
      damage: 10,
      speed: 330,
      radius: 8.5,
      life: 1.4,
      gravity: 220,
      bounces: 1,
      spawnCloud: 'poison',
      sound: 'bounce',
      builds: ['def', 'boom'],
      desc: 'AOE + POISON: Spawns a lingering 95px toxic cloud (4.8s) that poisons foes & halves healing!'
    },
    storm_cloud: {
      id: 'storm_cloud',
      name: 'Thunder Cloud',
      short: 'Storm☁',
      category: 'projectile',
      icon: '⚡',
      color: '#fde047',
      mana: 26,
      castDelay: 0.38,
      recharge: 0.14,
      spread: 2,
      recoil: 20,
      damage: 10,
      speed: 350,
      radius: 9,
      life: 1.15,
      gravity: 0,
      bounces: 1,
      spawnCloud: 'storm',
      sound: 'lightning',
      builds: ['def', 'snipe'],
      desc: 'AOE CLOUD: Hovers for 4.8s (105px) and periodically zaps & stuns bats underneath!'
    },
    frost_cloud: {
      id: 'frost_cloud',
      name: 'Blizzard Mist',
      short: 'Mist❄',
      category: 'projectile',
      icon: '❄',
      color: '#67e8f9',
      mana: 22,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 3,
      recoil: 20,
      damage: 10,
      speed: 320,
      radius: 9,
      life: 1.25,
      gravity: 60,
      bounces: 1,
      spawnCloud: 'frost',
      sound: 'bounce',
      builds: ['def', 'spam'],
      desc: 'AOE CLOUD: Lingering 108px freezing mist (5.0s) that chills & slows any bat inside!'
    },
    fire_cloud: {
      id: 'fire_cloud',
      name: 'Inferno Cloud',
      short: 'Ember☁',
      category: 'projectile',
      icon: '🔥',
      color: '#f97316',
      mana: 24,
      castDelay: 0.36,
      recharge: 0.12,
      spread: 4,
      recoil: 30,
      damage: 12,
      speed: 340,
      radius: 9,
      life: 1.2,
      gravity: 110,
      bounces: 1,
      spawnCloud: 'fire',
      sound: 'missile',
      builds: ['boom', 'spam'],
      desc: 'AOE CLOUD: Billowing 100px flame cloud (4.5s) that scorches & ignites bats with Burn!'
    },
    chain_zap: {
      id: 'chain_zap',
      name: 'Chain Lightning',
      short: 'Chain⚡',
      category: 'projectile',
      icon: '⚡',
      color: '#fde047',
      mana: 26,
      castDelay: 0.34,
      recharge: 0.12,
      spread: 1,
      recoil: 50,
      damage: 20,
      speed: 620,
      radius: 7,
      life: 1.2,
      gravity: 0,
      bounces: 0,
      chainLightning: 2,
      stun: 0.18,
      sound: 'lightning',
      builds: ['snipe', 'spam'],
      desc: 'ELEMENTAL: Arcs lightning across up to 2 nearby enemies within 190px & shocks them!'
    },
    meteor_rain: {
      id: 'meteor_rain',
      name: 'Meteor Shower',
      short: 'Meteor',
      category: 'projectile',
      icon: '☄',
      color: '#fb7185',
      mana: 36,
      castDelay: 0.48,
      recharge: 0.22,
      spread: 2,
      recoil: 60,
      damage: 14,
      speed: 460,
      radius: 8,
      life: 0.9,
      gravity: 110,
      bounces: 0,
      meteorShower: 3,
      statusBurn: 3.0,
      chargeSpell: true,
      sound: 'missile',
      builds: ['boom'],
      desc: 'CHARGE SKY-STRIKE: Calls down 3 fiery exploding meteors over the target area!'
    },

    // ================= TRIGGERS =================
    spark_trigger: {
      id: 'spark_trigger',
      name: 'Spark w/ Trigger',
      short: 'Trig✦',
      category: 'trigger',
      icon: '⚡✦',
      color: '#fbbf24',
      mana: 12,
      castDelay: 0.1,
      recharge: 0,
      spread: 2,
      recoil: 35,
      damage: 10,
      speed: 820,
      radius: 6,
      life: 1.2,
      gravity: 30,
      bounces: 0,
      triggerType: 'hit',
      sound: 'spark',
      desc: 'On impact, casts the NEXT spell block right from the hit point!'
    },
    timer_orb: {
      id: 'timer_orb',
      name: 'Timer Orb',
      short: 'Timer',
      category: 'trigger',
      icon: '⏱',
      color: '#f59e0b',
      mana: 12,
      castDelay: 0.12,
      recharge: 0,
      spread: 4,
      recoil: 30,
      damage: 8,
      speed: 580,
      radius: 7,
      life: 0.44,
      gravity: 90,
      bounces: 2,
      triggerType: 'timer',
      sound: 'bounce',
      desc: 'Flies 0.44s then casts the NEXT spell block mid-air! Great with Multicasts.'
    },

    // ================= MULTICASTS =================
    double_spell: {
      id: 'double_spell',
      name: 'Double Spell',
      short: 'x2',
      category: 'multicast',
      icon: '♊',
      color: '#4ade80',
      mana: 4,
      castDelay: 0,
      recharge: 0,
      spread: 6,
      drawCount: 2,
      desc: 'Casts the next 2 spells simultaneously. Modifiers before it buff both!'
    },
    triple_spell: {
      id: 'triple_spell',
      name: 'Triple Spell',
      short: 'x3',
      category: 'multicast',
      icon: '⁂',
      color: '#22c55e',
      mana: 8,
      castDelay: 0.02,
      recharge: 0,
      spread: 11,
      drawCount: 3,
      desc: 'Casts the next 3 spells at once in a tight volley.'
    },
    quad_scatter: {
      id: 'quad_scatter',
      name: 'Quad Scatter',
      short: 'x4',
      category: 'multicast',
      icon: '❖',
      color: '#10b981',
      mana: 10,
      castDelay: -0.04,
      recharge: 0,
      spread: 28,
      drawCount: 4,
      desc: 'Shotgun-blasts the next 4 spells! Slight cast delay speedup.'
    },
    bifurcated: {
      id: 'bifurcated',
      name: 'Forked Cast',
      short: 'Fork',
      category: 'multicast',
      icon: '⑂',
      color: '#34d399',
      mana: 3,
      castDelay: 0,
      recharge: 0,
      spread: 0,
      drawCount: 2,
      formationAngles: [-0.34, 0.34],
      desc: 'Fires 2 spells in a crisp ±20° V-fork pattern.'
    },
    behind_back: {
      id: 'behind_back',
      name: 'Back-to-Back',
      short: 'Fwd/Bk',
      category: 'multicast',
      icon: '⇄',
      color: '#2dd4bf',
      mana: 2,
      castDelay: -0.02,
      recharge: 0,
      spread: 0,
      drawCount: 2,
      formationAngles: [0, Math.PI],
      desc: 'Fires 1 spell forward and 1 spell behind you at the same time!'
    },

    // ================= MODIFIERS =================
    dmg_plus: {
      id: 'dmg_plus',
      name: 'Damage Plus',
      short: '+Dmg',
      category: 'modifier',
      icon: '⚔',
      color: '#f43f5e',
      mana: 8,
      castDelay: 0.02,
      recharge: 0,
      mod: { damageAdd: 7, tint: '#fb7185' },
      desc: 'Adds +7 damage and crimson glow to the next cast block.'
    },
    speed_up: {
      id: 'speed_up',
      name: 'Speed Up',
      short: 'Fast',
      category: 'modifier',
      icon: '»',
      color: '#38bdf8',
      mana: 4,
      castDelay: -0.03,
      recharge: 0,
      mod: { speedMult: 1.65 },
      desc: 'Boosts projectile speed by 65% and trims cast delay.'
    },
    homing: {
      id: 'homing',
      name: 'Homing',
      short: 'Home',
      category: 'modifier',
      icon: '◎',
      color: '#c084fc',
      mana: 16,
      castDelay: 0.03,
      recharge: 0,
      mod: { homingAdd: 560, tint: '#d8b4fe' },
      desc: 'Spells aggressively curve toward the nearest enemy wizard bat!'
    },
    piercing: {
      id: 'piercing',
      name: 'Piercing Shot',
      short: 'Pierce',
      category: 'modifier',
      icon: '⇶',
      color: '#818cf8',
      mana: 14,
      castDelay: 0.04,
      recharge: 0,
      mod: { pierceAdd: 3, damageAdd: -2 },
      desc: 'Projectiles slice right through bats to hit multiple times.'
    },
    bouncy: {
      id: 'bouncy',
      name: 'Bouncy Spells',
      short: '+Bnc',
      category: 'modifier',
      icon: '⤴',
      color: '#4ade80',
      mana: 5,
      castDelay: 0,
      recharge: 0,
      mod: { bounceAdd: 5, lifeMult: 1.4 },
      desc: 'Adds +5 wall bounces and longer lifetime to the next cast.'
    },
    explosive: {
      id: 'explosive',
      name: 'Explosive Blast',
      short: 'Boom',
      category: 'modifier',
      icon: '💥',
      color: '#fb923c',
      mana: 18,
      castDelay: 0.06,
      recharge: 0.05,
      mod: { explosionRadiusAdd: 54, explosionDamageAdd: 11 },
      desc: 'Turns any spell into an explosive blast on impact!'
    },
    heavy_shot: {
      id: 'heavy_shot',
      name: 'Heavy Shot',
      short: 'Heavy',
      category: 'modifier',
      icon: '◆',
      color: '#a78bfa',
      mana: 12,
      castDelay: 0.05,
      recharge: 0,
      mod: { damageAdd: 11, speedMult: 0.65, knockbackMult: 2.0, radiusAdd: 3, chargeSpell: true },
      desc: '+11 damage & massive knockback (turns cast into Charge Shot), slower projectile speed.'
    },
    orbit_arc: {
      id: 'orbit_arc',
      name: 'Spiral Arc',
      short: 'Spiral',
      category: 'modifier',
      icon: '🌀',
      color: '#e879f9',
      mana: 6,
      castDelay: 0,
      recharge: 0,
      mod: { spiral: true, damageAdd: 3, lifeMult: 1.25 },
      desc: 'Sends projectiles weaving in a chaotic corkscrew spiral (+3 dmg).'
    },
    fire_trail: {
      id: 'fire_trail',
      name: 'Fire Trail',
      short: 'Fire',
      category: 'modifier',
      icon: '🔥',
      color: '#f97316',
      mana: 10,
      castDelay: 0,
      recharge: 0,
      mod: { fireTrail: true, statusBurn: 2.8 },
      desc: 'Leaves burning embers & inflicts Burn DoT on hit!'
    },
    frost_mod: {
      id: 'frost_mod',
      name: 'Frost Touch',
      short: 'Chill',
      category: 'modifier',
      icon: '❄',
      color: '#67e8f9',
      mana: 8,
      castDelay: 0,
      recharge: 0,
      mod: { statusChill: 3.0, tint: '#67e8f9' },
      desc: 'Infuses spells with Frost — slows hit bats by 38% for 3s!'
    },
    venom_mod: {
      id: 'venom_mod',
      name: 'Venom Tip',
      short: 'Poison',
      category: 'modifier',
      icon: '☣',
      color: '#84cc16',
      mana: 8,
      castDelay: 0,
      recharge: 0,
      mod: { statusPoison: 3.6, tint: '#a3e635' },
      desc: 'Coats spells in Venom — deals Poison DoT & cuts enemy healing by 50%!'
    },
    chaos_split: {
      id: 'chaos_split',
      name: 'Chaos Split',
      short: 'Split',
      category: 'modifier',
      icon: '✶',
      color: '#f472b6',
      mana: 14,
      castDelay: 0.03,
      recharge: 0,
      mod: { splitAdd: 3 },
      desc: 'On impact, shatters into 3 ricocheting mini-sparks!'
    },
    giant_mod: {
      id: 'giant_mod',
      name: 'Giant Magic',
      short: 'Giant',
      category: 'modifier',
      icon: '◉',
      color: '#f59e0b',
      mana: 15,
      castDelay: 0.06,
      recharge: 0.04,
      mod: { radiusMult: 1.85, damageAdd: 6, explosionRadiusAdd: 24, explosionDamageAdd: 6, knockbackMult: 1.4 },
      desc: 'Enlarges spells by 85%, adds +6 dmg & mini shockwave!'
    },
    crit_focus: {
      id: 'crit_focus',
      name: 'Sniper Focus',
      short: 'Crit',
      category: 'modifier',
      icon: '⌖',
      color: '#fde047',
      mana: 10,
      castDelay: 0.04,
      recharge: 0,
      mod: { speedMult: 1.45, critMultAdd: 0.35, damageAdd: 4, chargeSpell: true },
      desc: 'Pinpoint high-velocity Charge Shot with +35% airborne/direct Crit bonus!'
    },

    // ================= UTILITY / NOITA TECH =================
    chainsaw: {
      id: 'chainsaw',
      name: 'Chainsaw',
      short: 'Saw⚡',
      category: 'utility',
      icon: '⚙',
      color: '#f472b6',
      mana: 10,
      castDelay: -10, // Magical property: zeroes current cast delay!
      zeroCastDelay: true,
      recharge: -0.18,
      spread: 0,
      recoil: 10,
      damage: 22,
      speed: 440,
      radius: 14,
      life: 0.08,
      gravity: 0,
      bounces: 0,
      isProjectileToo: true,
      sound: 'chainsaw',
      desc: 'Close slash that ZEROES cast delay & cuts recharge by 0.18s! Watch your mana!'
    },
    add_mana: {
      id: 'add_mana',
      name: 'Add Mana',
      short: '+Mana',
      category: 'utility',
      icon: '💧',
      color: '#60a5fa',
      mana: -35,
      castDelay: 0.07,
      recharge: 0,
      drawsNext: true,
      desc: 'Instantly restores +35 Mana when cast! Pair with Chainsaw or Multicasts.'
    },
    reduce_recharge: {
      id: 'reduce_recharge',
      name: 'Quick-Cycle',
      short: 'Fast↻',
      category: 'utility',
      icon: '⏩',
      color: '#f472b6',
      mana: 2,
      castDelay: -0.14,
      recharge: -0.26,
      drawsNext: true,
      desc: 'Low-cost cycling mod: slashes cast delay (-0.14s) and wand recharge time (-0.26s).'
    },

    // ================= PRE-BUILT NOITA COMBO ATTACKS =================
    combo_trig_tnt: {
      id: 'combo_trig_tnt',
      name: 'Spark ➔ TNT',
      short: 'TrigTNT',
      category: 'trigger',
      rarity: 'rare',
      triggerType: 'hit',
      comboPayload: ['dynamite'],
      icon: '⚡✸',
      color: '#fb923c',
      mana: 34,
      castDelay: 0.44,
      recharge: 0.2,
      spread: 3,
      recoil: 55,
      damage: 10,
      speed: 550,
      radius: 7,
      life: 1.4,
      gravity: 0,
      bounces: 0,
      sound: 'spark',
      builds: ['boom', 'snipe'],
      desc: 'RARE COMBO: Fast bolt that drops a toned Dynamite Stick payload right on impact!'
    },
    combo_timer_saws: {
      id: 'combo_timer_saws',
      name: 'Timer ➔ Dual Saws',
      short: 'TimSaw',
      category: 'trigger',
      rarity: 'rare',
      triggerType: 'timer',
      comboPayload: ['sawblade', 'sawblade'],
      icon: '◔☸',
      color: '#e2e8f0',
      mana: 36,
      castDelay: 0.46,
      recharge: 0.22,
      spread: 5,
      recoil: 60,
      damage: 9,
      speed: 440,
      radius: 8,
      life: 0.34,
      gravity: 0,
      bounces: 1,
      sound: 'portal',
      builds: ['melee', 'boom'],
      desc: 'RARE COMBO: Launches a timer orb that bursts after 0.34s into twin bouncing Sawblades!'
    },
    combo_trig_rand: {
      id: 'combo_trig_rand',
      name: 'Chaos Trigger Bolt',
      short: 'Rand⚡',
      category: 'trigger',
      rarity: 'epic',
      triggerType: 'hit',
      randPayload: true,
      icon: '🎲⚡',
      color: '#e879f9',
      mana: 30,
      castDelay: 0.4,
      recharge: 0.16,
      spread: 4,
      recoil: 45,
      damage: 11,
      speed: 530,
      radius: 7.5,
      life: 1.5,
      gravity: 0,
      bounces: 1,
      sound: 'spark',
      builds: ['spam', 'boom', 'def'],
      desc: 'EPIC COMBO: Bolt infused with a Random Spell payload that triggers on impact!'
    },
    combo_storm_lance: {
      id: 'combo_storm_lance',
      name: 'Storm Lance',
      short: 'StmLnc',
      category: 'projectile',
      rarity: 'rare',
      icon: '⚡━',
      color: '#38bdf8',
      mana: 30,
      castDelay: 0.42,
      recharge: 0.18,
      spread: 0,
      recoil: 85,
      damage: 18,
      speed: 720,
      radius: 6,
      life: 1.05,
      gravity: 0,
      bounces: 0,
      pierce: 2,
      chainLightning: 1,
      chargeSpell: true,
      sound: 'laser',
      builds: ['snipe'],
      desc: 'RARE COMBO (CHARGE): Piercing Plasma Lance that arcs Chain Lightning to nearby foes!'
    },

    // ================= INFUSED TRIGGER & NOITA TRAY MODS =================
    mod_rand_boom: {
      id: 'mod_rand_boom',
      name: 'Volatile Infusion',
      short: '+Boom⚡',
      category: 'modifier',
      rarity: 'epic',
      icon: '🎲✸',
      color: '#f97316',
      mana: 14,
      castDelay: 0.1,
      recharge: 0.04,
      mod: { infusedTrigger: 'rand_boom', damageAdd: 2 },
      builds: ['boom'],
      desc: 'EPIC INFUSED MOD: 36% chance per shot to drop a random explosive on hit!'
    },
    mod_rand_spell: {
      id: 'mod_rand_spell',
      name: 'Chaos Trigger Mod',
      short: '+Rand⚡',
      category: 'modifier',
      rarity: 'rare',
      icon: '🎲✦',
      color: '#e879f9',
      mana: 12,
      castDelay: 0.08,
      recharge: 0.02,
      mod: { infusedTrigger: 'rand_spell' },
      builds: ['spam', 'def', 'boom'],
      desc: 'RARE INFUSED MOD: 42% chance per shot to cast a random payload spell on hit!'
    },
    mod_twin_cast: {
      id: 'mod_twin_cast',
      name: 'Twin Split Mod',
      short: '2×Cast',
      category: 'modifier',
      rarity: 'epic',
      icon: '⑂',
      color: '#34d399',
      mana: 18,
      castDelay: 0.1,
      recharge: 0.06,
      mod: { extraCopies: 1, spreadAdd: 11, damageAdd: -2 },
      builds: ['spam', 'melee', 'boom'],
      desc: 'EPIC MOD: Splits every Attack into 2 wider shots (+18 MP, slightly slower cycle)!'
    },
    mod_rapid_loop: {
      id: 'mod_rapid_loop',
      name: 'Overclock Loop',
      short: 'Loop⚡',
      category: 'modifier',
      rarity: 'rare',
      icon: '⏩💧',
      color: '#60a5fa',
      mana: -7,
      castDelay: -0.06,
      recharge: -0.08,
      mod: { speedMult: 1.14, castDelayMult: 0.78 },
      builds: ['spam', 'snipe', 'melee'],
      desc: 'RARE MOD: Restores +7 Mana per shot & trims cast cooldowns by 22%!'
    }
  };

  const SPELL_LIST = Object.values(SPELLS);
  const BY_CATEGORY = {
    projectile: SPELL_LIST.filter((s) => s.category === 'projectile'),
    modifier: SPELL_LIST.filter((s) => s.category === 'modifier'),
    multicast: SPELL_LIST.filter((s) => s.category === 'multicast'),
    trigger: SPELL_LIST.filter((s) => s.category === 'trigger'),
    utility: SPELL_LIST.filter((s) => s.category === 'utility')
  };

  function pickRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
  }

  const BUILD_META = {
    spam:  { id: 'spam',  label: 'SPAM',  title: 'Spammer',    color: '#38bdf8' },
    def:   { id: 'def',   label: 'DEF',   title: 'Defense',    color: '#4ade80' },
    boom:  { id: 'boom',  label: 'BOOM',  title: 'Explosives', color: '#f97316' },
    snipe: { id: 'snipe', label: 'SNIPE', title: 'Sniper',     color: '#fde047' },
    melee: { id: 'melee', label: 'MELEE', title: 'Melee',      color: '#fb7185' }
  };

  // Tag spells with build archetypes so drafting leans naturally toward a playstyle
  const SPELL_BUILD_TAGS = {
    spark_bolt: ['spam', 'snipe'],
    bouncing_burst: ['def', 'spam'],
    magic_missile: ['boom'],
    sawblade: ['melee', 'boom'],
    lightning_arc: ['snipe'],
    slime_bomb: ['boom', 'def'],
    laser_lance: ['snipe'],
    pollen_swarm: ['spam', 'def'],
    black_hole: ['def', 'boom'],
    teleport_bolt: ['melee', 'def'],
    dynamite: ['boom'],
    cluster_bomb: ['boom'],
    arcane_mine: ['def', 'boom'],
    nuke_orb: ['boom'],
    energy_blade: ['melee', 'def'],
    shock_slam: ['melee', 'boom'],
    sword_slice: ['melee'],
    trident_poke: ['melee', 'snipe'],
    warhammer_smash: ['melee', 'boom'],
    crimson_whip: ['melee', 'def'],
    fireball_aoe: ['boom', 'spam'],
    frost_nova: ['def', 'snipe'],
    poison_cloud: ['def', 'boom'],
    storm_cloud: ['def', 'snipe'],
    frost_cloud: ['def', 'spam'],
    fire_cloud: ['boom', 'spam'],
    chain_zap: ['snipe', 'spam'],
    meteor_rain: ['boom'],
    frost_mod: ['def', 'snipe'],
    venom_mod: ['spam', 'boom'],
    arcane_ward: ['def'],
    swap_bolt: ['def', 'melee', 'snipe'],
    gravity_pulse: ['def', 'boom'],
    decoy_bat: ['def', 'spam'],
    shrink_ray: ['snipe', 'def'],
    spark_trigger: ['snipe', 'boom'],
    timer_orb: ['boom', 'def'],
    double_spell: ['spam'],
    triple_spell: ['spam', 'boom'],
    quad_scatter: ['spam', 'melee'],
    bifurcated: ['melee', 'spam'],
    behind_back: ['def', 'melee'],
    dmg_plus: ['snipe', 'melee'],
    speed_up: ['snipe', 'spam'],
    homing: ['spam', 'melee'],
    piercing: ['snipe', 'melee'],
    bouncy: ['def', 'spam'],
    explosive: ['boom'],
    heavy_shot: ['boom', 'melee'],
    orbit_arc: ['def', 'spam'],
    fire_trail: ['boom', 'melee'],
    chaos_split: ['spam', 'boom'],
    giant_mod: ['boom', 'melee'],
    crit_focus: ['snipe'],
    chainsaw: ['spam', 'melee'],
    add_mana: ['spam'],
    reduce_recharge: ['spam', 'snipe'],
    combo_trig_tnt: ['boom', 'snipe'],
    combo_timer_saws: ['melee', 'boom'],
    combo_trig_rand: ['spam', 'boom', 'def'],
    combo_storm_lance: ['snipe'],
    mod_rand_boom: ['boom'],
    mod_rand_spell: ['spam', 'def', 'boom'],
    mod_twin_cast: ['spam', 'melee', 'boom'],
    mod_rapid_loop: ['spam', 'snipe', 'melee']
  };
  for (const [id, tags] of Object.entries(SPELL_BUILD_TAGS)) {
    if (SPELLS[id]) SPELLS[id].builds = tags;
  }

  function isAttackSpell(sp) {
    return !!sp && (sp.category === 'projectile' || sp.category === 'trigger' || sp.isProjectileToo);
  }

  function inferPlayerBuild(player) {
    if (!player) return null;
    const scores = { spam: 0, def: 0, boom: 0, snipe: 0, melee: 0 };
    if (player.archetype && scores[player.archetype] !== undefined) {
      scores[player.archetype] += 2.5;
    }
    const allIds = [];
    if (player.mainWand) {
      if (Array.isArray(player.mainWand.attackSlots)) allIds.push(...player.mainWand.attackSlots);
      if (Array.isArray(player.mainWand.modSlots)) allIds.push(...player.mainWand.modSlots);
      if (Array.isArray(player.mainWand.slots)) allIds.push(...player.mainWand.slots);
    }
    for (const sid of allIds) {
      const sp = sid && SPELLS[sid];
      if (sp && sp.builds) {
        for (const b of sp.builds) scores[b] = (scores[b] || 0) + 1;
      }
    }
    let best = player.archetype || null;
    let bestScore = 0;
    for (const [k, v] of Object.entries(scores)) {
      if (v > bestScore) { bestScore = v; best = k; }
    }
    return best;
  }

  const SPELL_RARITIES = {
    // Epic chases
    black_hole: 'epic', meteor_rain: 'epic', nuke_orb: 'epic',
    triple_spell: 'epic', quad_spell: 'epic', chaos_split: 'epic',
    combo_trig_rand: 'epic', mod_rand_boom: 'epic', mod_twin_cast: 'epic',
    // Rare upgrades & pre-built combos
    tri_bolt: 'rare', fireball_aoe: 'rare', frost_nova: 'rare', chain_zap: 'rare',
    shield_orb: 'rare', homing: 'rare', piercing: 'rare', giant_mod: 'rare',
    explosive: 'rare', double_spell: 'rare', add_mana: 'rare', chainsaw: 'rare',
    combo_trig_tnt: 'rare', combo_timer_saws: 'rare', combo_storm_lance: 'rare',
    mod_rand_spell: 'rare', mod_rapid_loop: 'rare'
  };

  function getSpellRarity(sp) {
    if (!sp) return 'common';
    return sp.rarity || SPELL_RARITIES[sp.id] || 'common';
  }

  function rollRarityForRound(roundNumber) {
    const r = Math.random();
    if (roundNumber <= 2) {
      return r < 0.72 ? 'common' : r < 0.96 ? 'rare' : 'epic';
    }
    if (roundNumber <= 4) {
      return r < 0.48 ? 'common' : r < 0.84 ? 'rare' : 'epic';
    }
    return r < 0.26 ? 'common' : r < 0.68 ? 'rare' : 'epic';
  }

  function rollBucketDraftChoices(bucket, player, roundNumber = 1) {
    const build = inferPlayerBuild(player);
    const poolAll =
      bucket === 'attack'
        ? SPELL_LIST.filter((s) => isAttackSpell(s))
        : SPELL_LIST.filter((s) => !isAttackSpell(s));

    const picks = [];
    const used = new Set();

    const pickFromTier = (tier, preferBuild) => {
      const tierPool = poolAll.filter((s) => !used.has(s.id) && getSpellRarity(s) === tier);
      const fallbackPool = tierPool.length
        ? tierPool
        : poolAll.filter((s) => !used.has(s.id) && getSpellRarity(s) !== 'epic');
      const pool = fallbackPool.length ? fallbackPool : poolAll.filter((s) => !used.has(s.id));
      if (pool.length === 0) return pickRandom(poolAll);
      if (preferBuild && build) {
        const buildMatches = pool.filter((s) => s.builds && s.builds.includes(build));
        if (buildMatches.length > 0 && Math.random() < 0.68) {
          return pickRandom(buildMatches);
        }
      }
      return pickRandom(pool);
    };

    for (let i = 0; i < 3; i++) {
      const targetTier = rollRarityForRound(roundNumber || 1);
      const cand = pickFromTier(targetTier, i === 0);
      used.add(cand.id);
      picks.push(cand.id);
    }
    return picks;
  }

  // Generate 3 draft options, leaning 1-2 cards toward the player's build archetype!
  function rollDraftChoices(roundNumber, player) {
    const picks = [];
    const used = new Set();
    const build = inferPlayerBuild(player);
    const buildSpells = build ? SPELL_LIST.filter((s) => s.builds && s.builds.includes(build)) : [];

    const pools = [
      // Slot 1: Build-aligned spell (68%) or Projectile/Trigger
      () => {
        if (buildSpells.length && Math.random() < 0.68) return pickRandom(buildSpells);
        return Math.random() < 0.72 ? pickRandom(BY_CATEGORY.projectile) : pickRandom(BY_CATEGORY.trigger);
      },
      // Slot 2: Modifier (preferring build modifiers 55%)
      () => {
        if (build) {
          const bMods = BY_CATEGORY.modifier.filter((s) => s.builds && s.builds.includes(build));
          if (bMods.length && Math.random() < 0.55) return pickRandom(bMods);
        }
        return pickRandom(BY_CATEGORY.modifier);
      },
      // Slot 3: Multicast, Utility, or Trigger (preferring build synergy 45%)
      () => {
        if (build) {
          const bTech = [...BY_CATEGORY.multicast, ...BY_CATEGORY.utility, ...BY_CATEGORY.trigger].filter(
            (s) => s.builds && s.builds.includes(build)
          );
          if (bTech.length && Math.random() < 0.48) return pickRandom(bTech);
        }
        const r = Math.random();
        if (r < 0.45) return pickRandom(BY_CATEGORY.multicast);
        if (r < 0.75) return pickRandom(BY_CATEGORY.utility);
        return pickRandom(BY_CATEGORY.trigger);
      }
    ];

    for (let i = 0; i < pools.length; i++) {
      let candidate = pools[i]();
      let tries = 0;
      while (used.has(candidate.id) && tries < 12) {
        candidate = pickRandom(SPELL_LIST);
        tries++;
      }
      used.add(candidate.id);
      picks.push(candidate.id);
    }
    return picks;
  }

  // 5 Distinct Build Archetypes — Signature Starter Trait, Custom Base Stats, 1 Attack + 1 Shared Mod!
  const STARTER_KITS = [
    {
      id: 'spam',
      title: 'Spammer',
      icon: '⚡',
      color: '#38bdf8',
      starterTrait: 'arcane_well',
      hp: 95,
      moveSpeedMult: 1.06,
      attackSlots: ['spark_bolt'],
      modSlots: ['reduce_recharge'],
      slots: ['reduce_recharge', 'spark_bolt'],
      manaMax: 64,
      manaRegen: 28,
      castDelay: 0.16,
      rechargeTime: 0.22,
      spread: 2
    },
    {
      id: 'def',
      title: 'Defense',
      icon: '⛨',
      color: '#4ade80',
      starterTrait: 'thorns_ward',
      hp: 115,
      moveSpeedMult: 0.96,
      attackSlots: ['bouncing_burst'],
      modSlots: ['frost_mod'],
      slots: ['frost_mod', 'bouncing_burst'],
      manaMax: 56,
      manaRegen: 23,
      castDelay: 0.2,
      rechargeTime: 0.34,
      spread: 2
    },
    {
      id: 'boom',
      title: 'Explosives',
      icon: '✸',
      color: '#f97316',
      starterTrait: 'rocket_bat',
      hp: 105,
      moveSpeedMult: 1.0,
      attackSlots: ['dynamite'],
      modSlots: ['fire_trail'],
      slots: ['fire_trail', 'dynamite'],
      manaMax: 60,
      manaRegen: 21,
      castDelay: 0.24,
      rechargeTime: 0.44,
      spread: 2
    },
    {
      id: 'snipe',
      title: 'Sniper',
      icon: '⌖',
      color: '#fde047',
      starterTrait: 'deadeye',
      hp: 96,
      moveSpeedMult: 1.04,
      attackSlots: ['laser_lance'],
      modSlots: ['speed_up'],
      slots: ['speed_up', 'laser_lance'],
      manaMax: 66,
      manaRegen: 24,
      castDelay: 0.22,
      rechargeTime: 0.38,
      spread: 0
    },
    {
      id: 'melee',
      title: 'Melee',
      icon: '⚔',
      color: '#fb7185',
      starterTrait: 'long_dash',
      hp: 105,
      moveSpeedMult: 1.08,
      attackSlots: ['sword_slice'],
      modSlots: ['dmg_plus'],
      slots: ['dmg_plus', 'sword_slice'],
      manaMax: 52,
      manaRegen: 24,
      castDelay: 0.18,
      rechargeTime: 0.34,
      spread: 1
    }
  ];

  // Single-Shot Power Wands that drop mid-round (from stronger tactical shots up to a Black Hole!)
  const WHACKY_TEMPLATES = [
    {
      name: 'Overcharged Rail-Staff',
      tier: 'strong',
      color: '#22d3ee',
      charges: 1,
      manaMax: 240,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 0,
      slots: ['crit_focus', 'dmg_plus', 'speed_up', 'laser_lance']
    },
    {
      name: 'Twin Ricochet Cannon',
      tier: 'strong',
      color: '#4ade80',
      charges: 1,
      manaMax: 240,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 4,
      slots: ['bouncy', 'dmg_plus', 'double_spell', 'bouncing_burst', 'spark_bolt']
    },
    {
      name: 'Homing Saw-Reaper',
      tier: 'strong',
      color: '#e2e8f0',
      charges: 1,
      manaMax: 240,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 2,
      slots: ['homing', 'heavy_shot', 'sawblade']
    },
    {
      name: 'Alchemist Scatter-Staff',
      tier: 'strong',
      color: '#a3e635',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 12,
      slots: ['bouncy', 'triple_spell', 'slime_bomb', 'slime_bomb', 'bouncing_burst']
    },
    {
      name: 'Storm-Caller Rod',
      tier: 'epic',
      color: '#fde047',
      charges: 1,
      manaMax: 280,
      manaRegen: 90,
      castDelay: 0.22,
      rechargeTime: 0.4,
      spread: 3,
      slots: ['speed_up', 'spark_trigger', 'triple_spell', 'lightning_arc', 'spark_bolt', 'lightning_arc']
    },
    {
      name: 'Warp-Blast Ambush Staff',
      tier: 'epic',
      color: '#c084fc',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 2,
      slots: ['behind_back', 'teleport_bolt', 'explosive', 'laser_lance']
    },
    {
      name: 'Colossus Rocket Wand',
      tier: 'epic',
      color: '#fb923c',
      charges: 1,
      manaMax: 280,
      manaRegen: 90,
      castDelay: 0.25,
      rechargeTime: 0.4,
      spread: 1,
      slots: ['giant_mod', 'heavy_shot', 'magic_missile']
    },
    {
      name: 'Cluster Satchel Staff',
      tier: 'epic',
      color: '#ef4444',
      charges: 1,
      manaMax: 280,
      manaRegen: 90,
      castDelay: 0.24,
      rechargeTime: 0.4,
      spread: 6,
      slots: ['double_spell', 'cluster_bomb', 'dynamite']
    },
    {
      name: 'Minefield Trap-Rod',
      tier: 'strong',
      color: '#f43f5e',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.22,
      rechargeTime: 0.4,
      spread: 18,
      slots: ['triple_spell', 'arcane_mine', 'arcane_mine', 'arcane_mine']
    },
    {
      name: 'Mini-Nuke Relic',
      tier: 'epic',
      color: '#facc15',
      charges: 1,
      manaMax: 300,
      manaRegen: 90,
      castDelay: 0.25,
      rechargeTime: 0.4,
      spread: 0,
      slots: ['speed_up', 'nuke_orb']
    },
    {
      name: 'Void Singularity Staff',
      tier: 'blackhole',
      color: '#a855f7',
      charges: 1,
      manaMax: 300,
      manaRegen: 90,
      castDelay: 0.25,
      rechargeTime: 0.4,
      spread: 0,
      slots: ['giant_mod', 'double_spell', 'black_hole', 'pollen_swarm']
    },
    {
      name: 'Body-Swap Ambush Rod',
      tier: 'epic',
      color: '#e879f9',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.2,
      rechargeTime: 0.4,
      spread: 0,
      slots: ['speed_up', 'swap_bolt']
    },
    {
      name: 'Chaos Hex Staff',
      tier: 'strong',
      color: '#c084fc',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.22,
      rechargeTime: 0.4,
      spread: 8,
      slots: ['double_spell', 'shrink_ray', 'gravity_pulse']
    },
    {
      name: 'Mirage Swarm Rod',
      tier: 'strong',
      color: '#67e8f9',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.22,
      rechargeTime: 0.4,
      spread: 22,
      slots: ['triple_spell', 'decoy_bat', 'decoy_bat', 'swap_bolt']
    },
    {
      name: 'Blizzard Storm-Staff',
      tier: 'epic',
      color: '#67e8f9',
      charges: 1,
      manaMax: 280,
      manaRegen: 90,
      castDelay: 0.24,
      rechargeTime: 0.4,
      spread: 4,
      slots: ['giant_mod', 'double_spell', 'frost_nova', 'chain_zap']
    },
    {
      name: 'Plague & Brimstone Rod',
      tier: 'epic',
      color: '#84cc16',
      charges: 1,
      manaMax: 280,
      manaRegen: 90,
      castDelay: 0.24,
      rechargeTime: 0.4,
      spread: 8,
      slots: ['double_spell', 'poison_cloud', 'fireball_aoe']
    },
    {
      name: 'Meteor Apocalypse Wand',
      tier: 'epic',
      color: '#fb7185',
      charges: 1,
      manaMax: 300,
      manaRegen: 90,
      castDelay: 0.25,
      rechargeTime: 0.4,
      spread: 0,
      slots: ['speed_up', 'meteor_rain']
    },
    {
      name: 'Gladiator War-Arsenal',
      tier: 'strong',
      color: '#fb7185',
      charges: 1,
      manaMax: 260,
      manaRegen: 90,
      castDelay: 0.18,
      rechargeTime: 0.38,
      spread: 4,
      slots: ['venom_mod', 'triple_spell', 'trident_poke', 'sword_slice', 'warhammer_smash']
    },
    {
      name: 'Elemental Tempest Staff',
      tier: 'epic',
      color: '#fde047',
      charges: 1,
      manaMax: 290,
      manaRegen: 90,
      castDelay: 0.22,
      rechargeTime: 0.4,
      spread: 14,
      slots: ['triple_spell', 'storm_cloud', 'frost_cloud', 'fire_cloud']
    }
  ];

  function createStarterWand(playerIdx, kitId) {
    const kit = (kitId && STARTER_KITS.find((k) => k.id === kitId)) || STARTER_KITS[playerIdx % STARTER_KITS.length];
    return {
      name: 'Crafted Wand',
      kitId: kit.id,
      isChaos: false,
      isBucketWand: true,
      fireMode: 'single', // 'single' (cycle C1->C2) | 'volley' (all attacks together)
      charges: Infinity,
      color: kit.color || '#c084fc',
      manaMax: kit.manaMax,
      mana: kit.manaMax,
      manaRegen: kit.manaRegen,
      castDelay: kit.castDelay,
      rechargeTime: kit.rechargeTime,
      spread: kit.spread,
      attackSlots: kit.attackSlots.slice(),
      modSlots: kit.modSlots.slice(),
      slots: kit.slots.slice(),
      castIndex: 0,
      castTimer: 0,
      rechargeTimer: 0
    };
  }

  function createRandomChaosWand(roundNumber = 1) {
    const r = Math.max(1, Number(roundNumber) || 1);
    // Scales from 1.28x in R1 up to 1.98x in R6+ so contested drops stay deadly late-game!
    const chaosDmgMult = +(1.28 + Math.min(5, r - 1) * 0.14).toFixed(2);
    const bonusMods = ['damage_plus', 'crit_plus', 'homing', 'piercing', 'explosion_mod', 'speed_up'];

    if (Math.random() < 0.72) {
      const tpl = pickRandom(WHACKY_TEMPLATES);
      const slots = tpl.slots.slice();
      if (r >= 2) slots.unshift(pickRandom(bonusMods));
      if (r >= 4) slots.unshift('damage_plus');
      const isHeavy = slots.some((id) => id === 'nuke_orb' || id === 'black_hole' || id === 'cluster_bomb' || id === 'meteor_mod');
      const maxCharges = isHeavy ? 3 : (Math.random() < 0.5 ? 4 : 5);
      return {
        name: tpl.name,
        isChaos: true,
        charges: maxCharges,
        maxCharges,
        chaosDmgMult,
        color: tpl.color,
        manaMax: Math.max(320, tpl.manaMax || 280),
        mana: Math.max(320, tpl.manaMax || 280),
        manaRegen: Math.max(120, tpl.manaRegen || 90),
        castDelay: Math.min(0.24, tpl.castDelay || 0.2),
        rechargeTime: Math.min(0.45, tpl.rechargeTime || 0.4),
        spread: tpl.spread,
        slots,
        castIndex: 0,
        castTimer: 0,
        rechargeTimer: 0
      };
    }

    const adj = ['Relic', 'Arcane', 'Doom', 'Eldritch', 'Overcharged', 'Mythic', 'Rift'];
    const noun = ['Lance', 'Scepter', 'Cannon', 'Rod', 'Broom', 'Staff'];
    const mod1 = pickRandom(bonusMods);
    const mod2 = pickRandom(BY_CATEGORY.modifier).id;
    const p1 = pickRandom(BY_CATEGORY.projectile).id;
    const p2 = pickRandom(BY_CATEGORY.projectile).id;
    const p3 = pickRandom(BY_CATEGORY.projectile).id;
    const slots = Math.random() < 0.5
      ? ['damage_plus', mod1, 'triple_spell', p1, p2, p3]
      : ['giant_mod', mod1, mod2, 'spark_trigger', 'double_spell', p1, p2];
    const maxCharges = Math.random() < 0.5 ? 4 : 5;
    return {
      name: `${pickRandom(adj)} ${pickRandom(noun)}`,
      isChaos: true,
      charges: maxCharges,
      maxCharges,
      chaosDmgMult,
      color: '#fbbf24',
      manaMax: 360,
      mana: 360,
      manaRegen: 140,
      castDelay: 0.18,
      rechargeTime: 0.36,
      spread: 3,
      slots,
      castIndex: 0,
      castTimer: 0,
      rechargeTimer: 0
    };
  }

  window.WizBat.SPELLS = SPELLS;
  window.WizBat.SPELL_LIST = SPELL_LIST;
  window.WizBat.BY_CATEGORY = BY_CATEGORY;
  window.WizBat.BUILD_META = BUILD_META;
  window.WizBat.STARTER_KITS = STARTER_KITS;
  window.WizBat.inferPlayerBuild = inferPlayerBuild;
  window.WizBat.isAttackSpell = isAttackSpell;
  window.WizBat.getSpellRarity = getSpellRarity;
  window.WizBat.rollDraftChoices = rollDraftChoices;
  window.WizBat.rollBucketDraftChoices = rollBucketDraftChoices;
  window.WizBat.createStarterWand = createStarterWand;
  window.WizBat.createRandomChaosWand = createRandomChaosWand;

  // ================= BAT TRAITS (PASSIVES & GLOBAL MODIFIERS) =================
  const TRAITS = {
    vitality: {
      id: 'vitality',
      name: 'Titan Vitality',
      icon: '♥',
      color: '#4ade80',
      tag: '+35 HP',
      builds: ['def', 'melee'],
      desc: '+35 Max HP and stronger heart aura.',
      apply(player) {
        player.maxHp += 35;
        player.hp = player.maxHp;
      }
    },
    giant_magic: {
      id: 'giant_magic',
      name: 'Giant Magic',
      icon: '◉',
      color: '#f59e0b',
      tag: 'BIG SPELLS',
      builds: ['boom', 'melee'],
      desc: '+40% projectile size, +24% blast radius & +6% spell damage!',
      apply(player) {
        player.mods.spellSizeMult *= 1.4;
        player.mods.blastRadiusMult *= 1.24;
        player.mods.damageMult *= 1.06;
      }
    },
    arcane_well: {
      id: 'arcane_well',
      name: 'Arcane Reservoir',
      icon: '💧',
      color: '#38bdf8',
      tag: '+MANA',
      builds: ['spam', 'boom'],
      desc: '+32 Max Mana & +35% faster Mana regeneration.',
      apply(player) {
        player.mainWand.manaMax += 32;
        player.mainWand.manaRegen = Math.round(player.mainWand.manaRegen * 1.35);
      }
    },
    spell_power: {
      id: 'spell_power',
      name: 'Arcane Might',
      icon: '⚔',
      color: '#fb7185',
      tag: '+16% DMG',
      builds: ['snipe', 'melee'],
      desc: '+16% damage to ALL cast spells & explosions.',
      apply(player) {
        player.mods.damageMult *= 1.16;
      }
    },
    glass_cannon: {
      id: 'glass_cannon',
      name: 'Glass Cannon',
      icon: '☠',
      color: '#f43f5e',
      tag: '+28% DMG / -20 HP',
      builds: ['snipe', 'boom'],
      desc: 'High-risk +28% spell damage, but -20 Max HP!',
      apply(player) {
        player.mods.damageMult *= 1.28;
        player.maxHp = Math.max(55, player.maxHp - 20);
        player.hp = player.maxHp;
      }
    },
    vampiric: {
      id: 'vampiric',
      name: 'Vampiric Fangs',
      icon: '✦',
      color: '#e11d48',
      tag: 'LIFESTEAL',
      builds: ['melee', 'spam'],
      desc: 'Heal for 25% of all spell damage you deal to enemies.',
      apply(player) {
        player.mods.lifesteal += 0.25;
      }
    },
    hyper_velocity: {
      id: 'hyper_velocity',
      name: 'Rail-Cast',
      icon: '»',
      color: '#22d3ee',
      tag: '+35% SPD',
      builds: ['snipe'],
      desc: '+35% projectile velocity & +15% bonus Skill Crit damage!',
      apply(player) {
        player.mods.speedMult *= 1.35;
        player.mods.critBonus += 0.15;
      }
    },
    reflective_shield: {
      id: 'reflective_shield',
      name: 'Reflective Shield',
      icon: '↩',
      color: '#fde047',
      tag: 'REFLECT',
      builds: ['def', 'snipe'],
      desc: 'Shield reflects blocked shots back toward your aim at 1.45x speed & damage (+0.06s window, -25% CD)!',
      apply(player) {
        player.mods.shieldReflect = true;
        player.mods.parryCooldownMult *= 0.75;
        player.mods.parryWindowBonus += 0.06;
      }
    },
    mana_shield: {
      id: 'mana_shield',
      name: 'Mana-Absorbing Shield',
      icon: '💧',
      color: '#38bdf8',
      tag: 'SIPHON MP',
      builds: ['def', 'spam', 'boom'],
      desc: 'Blocking attacks siphons 35% of the blocked shot\'s power back as Mana (6–24 MP) & +0.08s Shield window!',
      apply(player) {
        player.mods.shieldManaAbsorb = Math.min(0.75, (player.mods.shieldManaAbsorb || 0) + 0.35);
        player.mods.parryWindowBonus += 0.08;
      }
    },
    parry_shield: {
      id: 'parry_shield',
      name: 'Parry Shield',
      icon: '⛨',
      color: '#4ade80',
      tag: 'DEFLECT + IMMUNE',
      builds: ['def', 'melee'],
      desc: 'Deflects incoming shots away from you & grants full immunity to the deflected attack (-30% CD, +0.08s window)!',
      apply(player) {
        player.mods.shieldParry = true;
        player.mods.parryCooldownMult *= 0.7;
        player.mods.parryWindowBonus += 0.08;
      }
    },
    extra_wings: {
      id: 'extra_wings',
      name: 'Bat Wings (Flight)',
      icon: '▲',
      color: '#a78bfa',
      tag: 'BRIEF FLIGHT',
      builds: ['melee', 'snipe'],
      desc: 'Unlocks brief winged flight (+2 mid-air flaps & slow glide when holding Jump)!',
      apply(player) {
        player.maxFlaps += 2;
        player.mods.canGlide = true;
        player.mods.moveSpeedMult *= 1.08;
      }
    },
    rocket_bat: {
      id: 'rocket_bat',
      name: 'Blast Armor',
      icon: '🚀',
      color: '#fb923c',
      tag: '-55% SELF DMG',
      builds: ['boom', 'def'],
      desc: 'Take 55% less self-damage & +35% recoil rocket-jump boost.',
      apply(player) {
        player.mods.selfDamageMult *= 0.45;
        player.mods.recoilMult *= 1.35;
      }
    },
    bouncy_aura: {
      id: 'bouncy_aura',
      name: 'Ricochet Aura',
      icon: '⤴',
      color: '#34d399',
      tag: '+2 BOUNCE',
      builds: ['def', 'spam'],
      desc: 'Global spell modifier: ALL projectiles gain +2 wall bounces!',
      apply(player) {
        player.mods.bounceBonus += 2;
      }
    },
    echo_cast: {
      id: 'echo_cast',
      name: 'Shadow Echo',
      icon: '♊',
      color: '#c084fc',
      tag: '28% ECHO',
      builds: ['spam'],
      desc: 'Global spell modifier: 28% chance each cast fires a bonus echo shot!',
      apply(player) {
        player.mods.echoChance = Math.min(0.85, player.mods.echoChance + 0.28);
      }
    },
    quick_hands: {
      id: 'quick_hands',
      name: 'Quick-Hands',
      icon: '⚡',
      color: '#38bdf8',
      tag: 'FAST CHARGE',
      builds: ['snipe', 'spam'],
      desc: 'Focus Charge builds 55% faster & wand cycle recharge is 35% quicker!',
      apply(player) {
        player.mods.chargeSpeedMult *= 1.55;
        player.mainWand.rechargeTime = Math.max(0.18, player.mainWand.rechargeTime * 0.65);
      }
    },
    heavy_impact: {
      id: 'heavy_impact',
      name: 'Heavy Impact',
      icon: '💥',
      color: '#f97316',
      tag: '+45% KNOCKBACK',
      builds: ['melee', 'boom'],
      desc: 'All spells hit +45% harder on knockback & deal +12 Wall-Slam damage!',
      apply(player) {
        player.mods.knockbackBonus *= 1.45;
        player.mods.wallSlamBonus += 12;
      }
    },
    demolitionist: {
      id: 'demolitionist',
      name: 'Demolitionist',
      icon: '✸',
      color: '#ef4444',
      tag: '+35% BLAST',
      builds: ['boom'],
      desc: '+30% Explosion Radius & +10% Explosion Damage on all bombs & rockets!',
      apply(player) {
        player.mods.blastRadiusMult *= 1.3;
        player.mods.damageMult *= 1.1;
      }
    },
    brawler_plating: {
      id: 'brawler_plating',
      name: 'Brawler Plating',
      icon: '⚔',
      color: '#fb7185',
      tag: '+25 HP / DASH CD',
      builds: ['melee'],
      desc: '+25 Max HP, 35% shorter Dash cooldown & Dashing into foes deals +12 dmg!',
      apply(player) {
        player.maxHp += 25;
        player.hp = player.maxHp;
        player.mods.dashCooldownMult *= 0.65;
        player.mods.dashDamage += 12;
      }
    },
    long_dash: {
      id: 'long_dash',
      name: 'Longer Dash',
      icon: '💨',
      color: '#38bdf8',
      tag: 'LONG DASH',
      builds: ['snipe', 'melee', 'def'],
      desc: '+56% Dash distance (+30% duration, +20% speed) & -20% Dash cooldown!',
      apply(player) {
        player.mods.dashDurationMult *= 1.3;
        player.mods.dashSpeedMult *= 1.2;
        player.mods.dashCooldownMult *= 0.8;
      }
    },
    iframe_dash: {
      id: 'iframe_dash',
      name: 'I-Frame Dash',
      icon: '👻',
      color: '#c084fc',
      tag: 'PHASE I-FRAME',
      builds: ['def', 'snipe', 'spam'],
      desc: 'Dash grants Invulnerability Frames (+0.08s grace) to phase straight through shots & blasts! (-15% CD)',
      apply(player) {
        player.mods.dashIframe = true;
        player.mods.dashCooldownMult *= 0.85;
      }
    },
    block_dash: {
      id: 'block_dash',
      name: 'Block Dash',
      icon: '🛡',
      color: '#22d3ee',
      tag: 'DASH BLOCK',
      builds: ['def', 'melee'],
      desc: 'Dashing intercepts & cleanly blocks all incoming projectiles & melee strikes! (-20% CD)',
      apply(player) {
        player.mods.dashBlock = true;
        player.mods.dashCooldownMult *= 0.8;
      }
    },
    damage_dash: {
      id: 'damage_dash',
      name: 'Damage Dash',
      icon: '☄',
      color: '#fb7185',
      tag: '+24 DASH DMG',
      builds: ['melee', 'boom'],
      desc: 'Dashing through foes deals 24 impact damage, heavy knockback & 0.25s Stun! (-15% CD)',
      apply(player) {
        player.mods.dashDamage += 24;
        player.mods.dashStun = Math.max(player.mods.dashStun || 0, 0.25);
        player.mods.dashKnockbackBonus *= 1.25;
        player.mods.dashCooldownMult *= 0.85;
      }
    },
    thorns_ward: {
      id: 'thorns_ward',
      name: 'Arcane Bastion',
      icon: '⛨',
      color: '#4ade80',
      tag: 'BASTION',
      builds: ['def'],
      desc: '+20 Max HP, +0.10s Shield window, -20% Shield CD & taking hits restores +12 Mana!',
      apply(player) {
        player.maxHp += 20;
        player.hp = player.maxHp;
        player.mods.parryWindowBonus += 0.1;
        player.mods.parryCooldownMult *= 0.8;
        player.mods.manaOnHit += 12;
      }
    },
    reflex_shield: {
      id: 'reflex_shield',
      name: 'Reflexive Ward',
      icon: '✚',
      color: '#38bdf8',
      tag: '-45% SHIELD CD',
      builds: ['def', 'melee'],
      desc: '-45% Shield cooldown & blocking attacks with Shield heals +12 HP!',
      apply(player) {
        player.mods.parryCooldownMult *= 0.55;
        player.mods.parryHeal += 12;
      }
    },
    deadeye: {
      id: 'deadeye',
      name: 'Deadeye Sight',
      icon: '⌖',
      color: '#fde047',
      tag: '+25% CRIT',
      builds: ['snipe'],
      desc: '+25% bonus damage on Skill Crits & +20% Focus Charge projectile speed!',
      apply(player) {
        player.mods.critBonus += 0.25;
        player.mods.speedMult *= 1.2;
      }
    }
  };

  const TRAIT_LIST = Object.values(TRAITS);

  function getStarterKitInfo(kitIdOrIdx) {
    const kit = typeof kitIdOrIdx === 'number'
      ? STARTER_KITS[kitIdOrIdx % STARTER_KITS.length]
      : (STARTER_KITS.find((k) => k.id === kitIdOrIdx) || STARTER_KITS[0]);
    const simPlayer = {
      maxHp: kit.hp || 100,
      hp: kit.hp || 100,
      maxFlaps: 1,
      mods: {
        moveSpeedMult: kit.moveSpeedMult || 1,
        parryWindowBonus: 0,
        parryCooldownMult: 1,
        manaOnHit: 0,
        selfDamageMult: 1,
        recoilMult: 1,
        critBonus: 0,
        speedMult: 1,
        dashBlock: false,
        dashCooldownMult: 1
      },
      mainWand: {
        manaMax: kit.manaMax,
        manaRegen: kit.manaRegen,
        rechargeTime: kit.rechargeTime
      }
    };
    const tr = kit.starterTrait && TRAITS[kit.starterTrait] ? TRAITS[kit.starterTrait] : null;
    if (tr) tr.apply(simPlayer);
    return {
      kit,
      trait: tr,
      hp: simPlayer.maxHp,
      manaMax: simPlayer.mainWand.manaMax,
      manaRegen: simPlayer.mainWand.manaRegen,
      spdPct: Math.round((simPlayer.mods.moveSpeedMult || 1) * 100)
    };
  }

  function rollTraitChoices(player) {
    const build = inferPlayerBuild(player);
    const owned = new Set((player && player.traits) || []);
    let pool = TRAIT_LIST.filter((t) => !owned.has(t.id));
    if (pool.length < 3) pool = TRAIT_LIST.slice();
    const picks = [];

    // Slot 1: Guaranteed build-synergy trait when a build is active!
    if (build) {
      const synergetic = pool.filter((t) => t.builds && t.builds.includes(build));
      if (synergetic.length > 0) {
        const chosen = pickRandom(synergetic);
        picks.push(chosen.id);
        pool.splice(pool.indexOf(chosen), 1);
      }
    }

    while (picks.length < 3 && pool.length > 0) {
      const idx = Math.floor(Math.random() * pool.length);
      picks.push(pool.splice(idx, 1)[0].id);
    }
    return picks;
  }

  window.WizBat.TRAITS = TRAITS;
  window.WizBat.TRAIT_LIST = TRAIT_LIST;
  window.WizBat.rollTraitChoices = rollTraitChoices;
  window.WizBat.getStarterKitInfo = getStarterKitInfo;
})();
