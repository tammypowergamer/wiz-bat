// Expansive 2700x1520 Multi-Room Gothic/Arcane Arenas for WIZ-BAT
window.WizBat = window.WizBat || {};

(function () {
  const BASE_W = 2000;
  const BASE_H = 1125;
  const WORLD_W = 2700;
  const WORLD_H = 1520;
  const SX = WORLD_W / BASE_W;
  const SY = WORLD_H / BASE_H;
  const SPD_SCALE = Math.sqrt(SY); // scales jump pad & updraft forces for larger vertical spans

  // Platform types:
  //  solid stone (default), oneWay: true (bridge), destructible: true (crumbling masonry with hp!),
  //  bouncy: true (crystal bumper), ramp: 'rise'|'fall' (sloped diagonal terrain),
  //  moving: { axis:'x'|'y', range, speed, phase }
  // Arena flags: openSky (no ceiling), openSides (open flanks), openBottom (Abyssal Void launch/KO)
  const RAW_ARENAS = [
    {
      id: 'ziggurat',
      name: 'Obsidian Ziggurat',
      openSky: true,
      openSides: true,
      openBottom: true,
      theme: {
        skyTop: '#0d0719',
        skyBot: '#271236',
        accent: '#f97316',
        stone: '#2e203d',
        stoneTop: '#c25e34',
        wallDetail: '#1e1429'
      },
      platforms: [
        // Hollow Pyramid Plinth + Subterranean Vault Floor
        { x: 310, y: 950, w: 390, h: 175 },
        { x: 700, y: 985, w: 600, h: 140 },
        { x: 1300, y: 950, w: 390, h: 175 },

        // Giant Sloped Lower Pyramid Flanks (skateable!)
        { x: 310, y: 740, w: 320, h: 210, ramp: 'rise' },
        { x: 1370, y: 740, w: 320, h: 210, ramp: 'fall' },

        // Inner Temple Roof (with central one-way skylight hatch!) + Destructible Vault Gates
        { x: 560, y: 710, w: 320, h: 34 },
        { x: 880, y: 710, w: 240, h: 20, oneWay: true },
        { x: 1120, y: 710, w: 320, h: 34 },
        { x: 630, y: 744, w: 32, h: 130, destructible: true, hp: 60 },
        { x: 1338, y: 744, w: 32, h: 130, destructible: true, hp: 60 },
        { x: 965, y: 905, w: 70, h: 80 },

        // Upper Sloped Buttresses climbing to the Open Peak Caldera
        { x: 580, y: 520, w: 250, h: 190, ramp: 'rise' },
        { x: 1170, y: 520, w: 250, h: 190, ramp: 'fall' },

        // Floating Sky Crown (open peak above jump pad!)
        { x: 890, y: 295, w: 220, h: 20, oneWay: true },

        // Asymmetric Flanking Floating Obelisks
        { x: 65, y: 690, w: 185, h: 34 },
        { x: 110, y: 440, w: 160, h: 22, oneWay: true },
        { x: 1750, y: 590, w: 185, h: 34 },
        { x: 1620, y: 420, w: 46, h: 46, bouncy: true }
      ],
      portals: [
        { id: 'Z1', targetId: 'Z2', x: 1000, y: 830, color: '#fb923c' },
        { id: 'Z2', targetId: 'Z1', x: 155, y: 625, color: '#fb923c' },
        { id: 'P1', targetId: 'P2', x: 1840, y: 525, color: '#38bdf8' },
        { id: 'P2', targetId: 'P1', x: 1000, y: 235, color: '#38bdf8' }
      ],
      updrafts: [
        { x: 245, y: 520, w: 70, h: 520, force: 960 },
        { x: 1685, y: 520, w: 70, h: 520, force: 960 }
      ],
      jumpPads: [
        { x: 140, y: 678, w: 66, power: 910 },
        { x: 1810, y: 578, w: 66, power: 910 },
        { x: 966, y: 698, w: 68, power: 860 }
      ],
      hazards: [],
      spawns: [
        { x: 430, y: 670 },
        { x: 1570, y: 670 },
        { x: 155, y: 620 },
        { x: 1840, y: 520 }
      ],
      wandSpots: [
        { x: 1000, y: 540 },
        { x: 1000, y: 862 },
        { x: 1000, y: 252 },
        { x: 155, y: 398 }
      ],
      props: [
        { x: 840, y: 955, kind: 'barrel' },
        { x: 1160, y: 955, kind: 'barrel' },
        { x: 755, y: 955, kind: 'crate' },
        { x: 1245, y: 955, kind: 'crate' }
      ],
      torches: [
        { x: 855, y: 665 }, { x: 1145, y: 665 },
        { x: 760, y: 935 }, { x: 1240, y: 935 },
        { x: 155, y: 645 }, { x: 1840, y: 545 }
      ]
    },

    {
      id: 'skyfleet',
      name: 'Storm-Galleon Fleet',
      openSky: true,
      openSides: true,
      openBottom: true,
      theme: {
        skyTop: '#061124',
        skyBot: '#13294b',
        accent: '#38bdf8',
        stone: '#3b2824',
        stoneTop: '#85583f',
        wallDetail: '#241816'
      },
      platforms: [
        // Lower-Left Flagship Galleon (hull + sloped stern & bow + crow's nest mast)
        { x: 120, y: 920, w: 740, h: 44 },
        { x: 120, y: 740, w: 200, h: 180, ramp: 'rise' },
        { x: 700, y: 750, w: 220, h: 170, ramp: 'fall' },
        { x: 320, y: 720, w: 380, h: 24, oneWay: true },
        { x: 495, y: 410, w: 28, h: 310 },
        { x: 400, y: 405, w: 215, h: 20, oneWay: true },

        // Higher-Right Citadel Airship (open 2-way cargo bay + one-way upper deck hatch)
        { x: 1120, y: 690, w: 730, h: 40 },
        { x: 1010, y: 520, w: 190, h: 170, ramp: 'rise' },
        { x: 1580, y: 470, w: 150, h: 22, oneWay: true },
        { x: 1730, y: 470, w: 120, h: 32 },
        { x: 1550, y: 502, w: 30, h: 105, destructible: true, hp: 55 },
        { x: 1260, y: 505, w: 230, h: 20, oneWay: true },

        // Moving Boarding Ferry & High Cloud Isles
        { x: 860, y: 560, w: 170, h: 22, moving: { axis: 'x', range: 145, speed: 1.35, phase: 0 } },
        { x: 760, y: 270, w: 290, h: 20, oneWay: true },
        { x: 1290, y: 250, w: 240, h: 20, oneWay: true },
        { x: 965, y: 380, w: 48, h: 48, bouncy: true }
      ],
      portals: [
        { id: 'S1', targetId: 'S2', x: 245, y: 855, color: '#38bdf8' },
        { id: 'S2', targetId: 'S1', x: 1730, y: 410, color: '#38bdf8' }
      ],
      updrafts: [
        { x: 920, y: 480, w: 140, h: 580, force: 960 }
      ],
      jumpPads: [
        { x: 610, y: 908, w: 68, power: 920 },
        { x: 1220, y: 678, w: 68, power: 900 }
      ],
      hazards: [],
      spawns: [
        { x: 420, y: 670 },
        { x: 1460, y: 635 },
        { x: 505, y: 350 },
        { x: 1720, y: 410 }
      ],
      wandSpots: [
        { x: 505, y: 878 },
        { x: 1410, y: 648 },
        { x: 905, y: 226 },
        { x: 1410, y: 208 }
      ],
      props: [
        { x: 430, y: 890, kind: 'barrel' },
        { x: 580, y: 890, kind: 'crate' },
        { x: 1380, y: 660, kind: 'barrel' },
        { x: 1700, y: 440, kind: 'crate' }
      ],
      torches: [
        { x: 495, y: 380 }, { x: 1715, y: 430 },
        { x: 390, y: 880 }, { x: 1280, y: 650 }
      ]
    },

    {
      id: 'observatory',
      name: 'Shattered Cosmic Ring',
      openSky: true,
      openSides: true,
      openBottom: true,
      theme: {
        skyTop: '#080a1c',
        skyBot: '#151c3d',
        accent: '#38bdf8',
        stone: '#23284d',
        stoneTop: '#5263a8',
        wallDetail: '#171b36'
      },
      platforms: [
        // Crescent Asteroid Arc at bottom (sloped wings + one-way drop hatch in center keel)
        { x: 340, y: 810, w: 360, h: 150, ramp: 'fall' },
        { x: 700, y: 955, w: 220, h: 56 },
        { x: 920, y: 955, w: 160, h: 22, oneWay: true },
        { x: 1080, y: 955, w: 220, h: 56 },
        { x: 1300, y: 810, w: 360, h: 150, ramp: 'rise' },

        // Outer Crescent Moons
        { x: 90, y: 590, w: 240, h: 32 },
        { x: 1670, y: 590, w: 240, h: 32 },

        // Hollow Central Star-Dome (generous 95px doorways + one-way floor hatch!)
        { x: 810, y: 660, w: 110, h: 32 },
        { x: 920, y: 660, w: 160, h: 20, oneWay: true },
        { x: 1080, y: 660, w: 110, h: 32 },
        { x: 810, y: 470, w: 30, h: 95, destructible: true, hp: 55 },
        { x: 1160, y: 470, w: 30, h: 95, destructible: true, hp: 55 },
        { x: 780, y: 360, w: 220, h: 110, ramp: 'rise' },
        { x: 1000, y: 360, w: 220, h: 110, ramp: 'fall' },

        // Orbiting Ricochet Crystal Asteroids + Moving Satellites
        { x: 490, y: 520, w: 54, h: 54, bouncy: true },
        { x: 1456, y: 520, w: 54, h: 54, bouncy: true },
        { x: 190, y: 290, w: 190, h: 22, moving: { axis: 'y', range: 130, speed: 1.35, phase: 0 } },
        { x: 1620, y: 290, w: 190, h: 22, moving: { axis: 'y', range: 130, speed: 1.35, phase: Math.PI } },
        { x: 720, y: 205, w: 560, h: 20, oneWay: true }
      ],
      portals: [
        { id: 'P1', targetId: 'P2', x: 1000, y: 575, color: '#38bdf8' },
        { id: 'P2', targetId: 'P1', x: 1000, y: 145, color: '#38bdf8' },
        { id: 'Q1', targetId: 'Q2', x: 210, y: 530, color: '#fbbf24' },
        { id: 'Q2', targetId: 'Q1', x: 1790, y: 530, color: '#fbbf24' }
      ],
      updrafts: [
        { x: 840, y: 710, w: 320, h: 245, force: 910 }
      ],
      jumpPads: [
        { x: 740, y: 943, w: 68, power: 910 },
        { x: 1192, y: 943, w: 68, power: 910 }
      ],
      hazards: [],
      spawns: [
        { x: 210, y: 525 },
        { x: 1790, y: 525 },
        { x: 880, y: 600 },
        { x: 1120, y: 600 }
      ],
      wandSpots: [
        { x: 1000, y: 616 },
        { x: 1000, y: 912 },
        { x: 1000, y: 162 }
      ],
      props: [
        { x: 850, y: 925, kind: 'barrel' },
        { x: 1150, y: 925, kind: 'barrel' },
        { x: 920, y: 630, kind: 'crate' },
        { x: 1080, y: 630, kind: 'crate' }
      ],
      torches: [
        { x: 1000, y: 605 }, { x: 210, y: 550 }, { x: 1790, y: 550 }, { x: 1000, y: 170 }
      ]
    },

    {
      id: 'cathedral',
      name: 'Sunken Gothic Vaults',
      openSky: true,
      openSides: true,
      theme: {
        skyTop: '#0b0718',
        skyBot: '#1d1138',
        accent: '#a855f7',
        stone: '#2a2042',
        stoneTop: '#5c4791',
        wallDetail: '#1c1530'
      },
      platforms: [
        // Open-side & open-skylight ruined cathedral with slanted flying buttresses
        { x: 60, y: 220, w: 430, h: 170, ramp: 'rise' },
        { x: 1510, y: 220, w: 430, h: 170, ramp: 'fall' },

        // Stepped asymmetric choir crypt & acid cistern (every pit has jump pad/exit!)
        { x: 60, y: 990, w: 452, h: 135 },
        { x: 700, y: 1020, w: 620, h: 105 },
        { x: 1520, y: 960, w: 420, h: 165 },

        // Left Choir Chamber (open left flank + one-way hatch + sloped ramp!)
        { x: 60, y: 710, w: 150, h: 34 },
        { x: 210, y: 710, w: 120, h: 20, oneWay: true },
        { x: 330, y: 710, w: 62, h: 34 },
        { x: 392, y: 710, w: 210, h: 140, ramp: 'fall' },
        // Right Bell-Tower Platforms (open right flank + mid catwalk)
        { x: 1570, y: 680, w: 360, h: 32 },
        { x: 1380, y: 520, w: 240, h: 20, oneWay: true },

        // Central Ruined Crypt (3 exits: left/right open arches + one-way ceiling grate!)
        { x: 710, y: 740, w: 190, h: 32 },
        { x: 900, y: 740, w: 200, h: 20, oneWay: true },
        { x: 1100, y: 740, w: 190, h: 32 },
        { x: 710, y: 772, w: 32, h: 120, destructible: true, hp: 65 },
        { x: 1258, y: 772, w: 32, h: 120, destructible: true, hp: 65 },
        { x: 830, y: 475, w: 340, h: 28 },
        { x: 770, y: 245, w: 460, h: 22, oneWay: true }
      ],
      portals: [
        { id: 'A1', targetId: 'A2', x: 115, y: 925, color: '#38bdf8' },
        { id: 'A2', targetId: 'A1', x: 1855, y: 620, color: '#38bdf8' }
      ],
      updrafts: [
        { x: 560, y: 520, w: 120, h: 480, force: 910 }
      ],
      jumpPads: [
        { x: 740, y: 1008, w: 68, power: 910 },
        { x: 1200, y: 1008, w: 68, power: 910 },
        { x: 240, y: 698, w: 64, power: 840 }
      ],
      hazards: [
        { x: 512, y: 1068, w: 188, h: 57, kind: 'acid' },
        { x: 1320, y: 1068, w: 200, h: 57, kind: 'lava' }
      ],
      spawns: [
        { x: 200, y: 650 },
        { x: 1750, y: 620 },
        { x: 500, y: 440 },
        { x: 1500, y: 440 }
      ],
      wandSpots: [
        { x: 1000, y: 432 },
        { x: 1000, y: 696 },
        { x: 1000, y: 202 }
      ],
      props: [
        { x: 840, y: 990, kind: 'barrel' },
        { x: 1160, y: 990, kind: 'barrel' },
        { x: 180, y: 680, kind: 'crate' },
        { x: 1740, y: 650, kind: 'crate' }
      ],
      torches: [
        { x: 180, y: 660 }, { x: 1760, y: 630 },
        { x: 1000, y: 425 }, { x: 1000, y: 690 }
      ]
    }
  ];

  function scaleArena(raw) {
    const r = (v) => Math.round(v);
    const platforms = raw.platforms.map((pl) => {
      // Flush ceiling or outer side wall boundaries
      if (pl.x === 0 && pl.y === 0 && pl.w === BASE_W) {
        return { x: 0, y: 0, w: WORLD_W, h: 36 };
      }
      if (pl.x === 0 && pl.w <= 40 && !pl.ramp) {
        return Object.assign({}, pl, { x: 0, y: r(pl.y * SY), w: 36, h: r(pl.h * SY) });
      }
      if (pl.x >= BASE_W - 40 && pl.w <= 40 && !pl.ramp) {
        return Object.assign({}, pl, { x: WORLD_W - 36, y: r(pl.y * SY), w: 36, h: r(pl.h * SY) });
      }
      const scaled = Object.assign({}, pl, {
        x: r(pl.x * SX),
        y: r(pl.y * SY),
        w: r(pl.w * SX),
        h: r(pl.h * SY)
      });
      if (pl.moving) {
        const axisScale = pl.moving.axis === 'x' ? SX : SY;
        scaled.moving = Object.assign({}, pl.moving, {
          range: r(pl.moving.range * axisScale)
        });
      }
      return scaled;
    });

    const scalePt = (pt) => Object.assign({}, pt, { x: r(pt.x * SX), y: r(pt.y * SY) });

    return Object.assign({}, raw, {
      platforms,
      portals: (raw.portals || []).map(scalePt),
      updrafts: (raw.updrafts || []).map((u) =>
        Object.assign({}, u, {
          x: r(u.x * SX),
          y: r(u.y * SY),
          w: r(u.w * SX),
          h: r(u.h * SY),
          force: r(u.force * SPD_SCALE)
        })
      ),
      jumpPads: (raw.jumpPads || []).map((jp) =>
        Object.assign({}, jp, {
          x: r(jp.x * SX),
          y: r(jp.y * SY),
          w: r(jp.w * SX),
          power: r(jp.power * SPD_SCALE)
        })
      ),
      hazards: (raw.hazards || []).map((hz) =>
        Object.assign({}, hz, {
          x: r(hz.x * SX),
          y: r(hz.y * SY),
          w: r(hz.w * SX),
          h: r(hz.h * SY) + 4
        })
      ),
      spawns: (raw.spawns || []).map(scalePt),
      wandSpots: (raw.wandSpots || []).map(scalePt),
      props: (raw.props || []).map(scalePt),
      torches: (raw.torches || []).map(scalePt)
    });
  }

  const ARENA_DESIGN_RULES = {
    twoExits: 'Every room/pocket should have >= 2 distinct ways in/out (doorways, one-way hatches, portals, or breakable walls + open flank).',
    minClearance: 'Walkable horizontal passages/doorways need >= 72px vertical clearance (bat diameter is 32px).',
    noBoxPerimeter: 'Avoid sealed 4-wall rectangles with flat floor hazards unless testing a gimmick.',
    cleanPlacements: 'Spawns, props (barrels/crates), and wandSpots must sit in open air outside solid stones and diagonal ramp triangles.',
    hazardRecovery: 'Open voids or hazard pits should have jump pads, updrafts, or stepped ledges nearby.'
  };

  /**
   * Validates a scaled arena against ARENA_DESIGN_RULES.
   * Arenas can opt out of individual rules for testing via `arena.allowRuleBreak = ['twoExits', ...]`.
   */
  function validateArena(arena) {
    const issues = [];
    const skip = new Set(arena.allowRuleBreak || []);
    const solids = (arena.platforms || []).filter((p) => !p.oneWay && !p.broken);

    const pointBlocked = (px, py, pad) => {
      for (const pl of solids) {
        if (px + pad <= pl.x || px - pad >= pl.x + pl.w || py + pad <= pl.y || py - pad >= pl.y + pl.h) continue;
        if (!pl.ramp) return pl;
        const t = Math.max(0, Math.min(1, (px - pl.x) / Math.max(1, pl.w)));
        const surfY = pl.ramp === 'rise' ? pl.y + pl.h * (1 - t) : pl.y + pl.h * t;
        if (py + pad > surfY + 4) return pl;
      }
      return null;
    };

    if (!skip.has('cleanPlacements')) {
      (arena.spawns || []).forEach((s, i) => {
        const hit = pointBlocked(s.x, s.y, 12);
        if (hit) issues.push(`${arena.id}: spawn[${i}] (${s.x},${s.y}) overlaps solid (${hit.x},${hit.y})`);
      });
      (arena.props || []).forEach((pr, i) => {
        const hit = pointBlocked(pr.x, pr.y - 12, 8);
        if (hit) issues.push(`${arena.id}: prop[${i}] (${pr.x},${pr.y}) overlaps solid (${hit.x},${hit.y})`);
      });
      (arena.wandSpots || []).forEach((w, i) => {
        const hit = pointBlocked(w.x, w.y, 8);
        if (hit) issues.push(`${arena.id}: wandSpot[${i}] (${w.x},${w.y}) overlaps solid (${hit.x},${hit.y})`);
      });
    }

    if (!skip.has('noBoxPerimeter')) {
      const hasFullTop = solids.some((p) => p.x === 0 && p.y === 0 && p.w >= WORLD_W - 10);
      const hasFullLeft = solids.some((p) => p.x === 0 && p.y === 0 && p.h >= WORLD_H - 10);
      const hasFullRight = solids.some((p) => p.x >= WORLD_W - 40 && p.y === 0 && p.h >= WORLD_H - 10);
      if (hasFullTop && hasFullLeft && hasFullRight && !arena.openBottom && !arena.openSky) {
        issues.push(`${arena.id}: sealed rectangular box perimeter`);
      }
    }

    if (!skip.has('minClearance')) {
      // Flag tiny tight vertical gaps (10..70px) between overlapping horizontal solid decks
      for (let i = 0; i < solids.length; i++) {
        const a = solids[i];
        if (a.ramp || a.moving) continue;
        for (let j = 0; j < solids.length; j++) {
          if (i === j) continue;
          const b = solids[j];
          if (b.ramp || b.moving) continue;
          const xOverlap = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          if (xOverlap < 55) continue;
          const gap = b.y - (a.y + a.h);
          if (gap > 8 && gap < 72) {
            issues.push(`${arena.id}: tight vertical gap ${gap}px between (${a.x},${a.y}) and (${b.x},${b.y})`);
          }
        }
      }
    }

    if (!skip.has('hazardRecovery')) {
      if ((arena.hazards && arena.hazards.length > 0) || arena.openBottom) {
        const hasRecovery = (arena.jumpPads && arena.jumpPads.length > 0) || (arena.updrafts && arena.updrafts.length > 0);
        if (!hasRecovery) issues.push(`${arena.id}: hazards/void present without jumpPads or updrafts`);
      }
    }

    return issues;
  }

  const ARENAS = RAW_ARENAS.map(scaleArena);

  window.WizBat.WORLD_W = WORLD_W;
  window.WizBat.WORLD_H = WORLD_H;
  window.WizBat.ARENAS = ARENAS;
  window.WizBat.ARENA_DESIGN_RULES = ARENA_DESIGN_RULES;
  window.WizBat.validateArena = validateArena;
})();
