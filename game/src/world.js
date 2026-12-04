// Builds the Ember Reach itself: the star, the seven sites on their orbits,
// the asteroid belt, the background starfield, and one rover surface per
// landable world. Everything comes from the seed, so the map is the same
// every run and every screenshot.

import { WORLD_DEFS, SURFACE_W, SURFACE_H, ORE_NODE_VALUE } from './config.js';
import { mulberry32, range } from './rng.js';

export function buildWorld(seed) {
  const rng = mulberry32(seed);

  const star = { x: 0, y: 0, radius: 74, name: 'Ember', color: '#ffb454' };

  const sites = WORLD_DEFS.map((def) => {
    const site = {
      ...def,
      x: 0,
      y: 0,
      orbitSpeed: def.orbit === 0 ? 0 : 0.014 / Math.sqrt(def.orbit / 400),
      scanned: false,
      landed: false,
      oreLeft: def.kind === 'planet' ? 5 : def.kind === 'belt' ? 8 : 0,
      // Surface flavour, drawn when the rover lands.
      surface: null,
    };
    if (def.id === 'haven') {
      site.x = 210;
      site.y = -150;
    } else {
      site.x = Math.cos(def.angle) * def.orbit;
      site.y = Math.sin(def.angle) * def.orbit;
    }
    return site;
  });

  // The belt is a ring of tumbling rocks around its orbit, not one body.
  const beltRocks = [];
  for (let i = 0; i < 90; i++) {
    const a = rng() * Math.PI * 2;
    const r = 1280 + range(rng, -70, 70);
    beltRocks.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      r: range(rng, 5, 15),
      spin: range(rng, -1, 1),
      angle: rng() * Math.PI * 2,
      drift: range(rng, 0.008, 0.02) * (rng() < 0.5 ? 1 : -1),
    });
  }

  // Loose drifting asteroids scattered between the orbits, for hazards.
  const asteroids = [];
  for (let i = 0; i < 46; i++) {
    const a = rng() * Math.PI * 2;
    const r = range(rng, 300, 1650);
    asteroids.push({
      x: Math.cos(a) * r,
      y: Math.sin(a) * r,
      r: range(rng, 7, 18),
      spin: range(rng, -0.8, 0.8),
      angle: rng() * Math.PI * 2,
      vx: range(rng, -6, 6),
      vy: range(rng, -6, 6),
    });
  }

  // Background stars in three parallax layers.
  const stars = [];
  for (let layer = 0; layer < 3; layer++) {
    for (let i = 0; i < 90 - layer * 20; i++) {
      stars.push({
        x: range(rng, -2200, 2200),
        y: range(rng, -2200, 2200),
        r: range(rng, 0.6, 1.4 + layer * 0.5),
        layer,
        tw: range(rng, 0, Math.PI * 2),
      });
    }
  }

  // Nebula blobs: big soft colour washes so the map reads as a place.
  const nebulae = [];
  const nebColors = ['#3a2a6e', '#173a5e', '#5e2a3a', '#1d4a3a'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: range(rng, -1800, 1800),
      y: range(rng, -1800, 1800),
      r: range(rng, 260, 520),
      color: nebColors[i % nebColors.length],
    });
  }

  // One rover surface per landable site: ore nodes, craters, ice patches.
  for (const site of sites) {
    if (site.kind !== 'planet' && site.kind !== 'anomaly' && site.kind !== 'belt') continue;
    const srng = mulberry32(seed + site.name.length * 977 + 13);
    const nodes = [];
    const nodeCount = site.id === 'ferrum' ? 9 : site.id === 'beacon' ? 3 : 6;
    for (let i = 0; i < nodeCount; i++) {
      nodes.push({
        x: range(srng, 90, SURFACE_W - 90),
        y: range(srng, 90, SURFACE_H - 90),
        taken: false,
        kind: site.id === 'glaciem' ? 'ice' : 'ore',
        value: site.id === 'ferrum' ? ORE_NODE_VALUE + 4 : ORE_NODE_VALUE,
      });
    }
    const craters = [];
    for (let i = 0; i < 7; i++) {
      craters.push({
        x: range(srng, 80, SURFACE_W - 80),
        y: range(srng, 80, SURFACE_H - 80),
        r: range(srng, 26, 58),
      });
    }
    const rocks = [];
    for (let i = 0; i < 26; i++) {
      rocks.push({
        x: range(srng, 40, SURFACE_W - 40),
        y: range(srng, 40, SURFACE_H - 40),
        r: range(srng, 6, 16),
      });
    }
    site.surface = { nodes, craters, rocks, ground: site.color };
  }

  return { seed, star, sites, beltRocks, asteroids, stars, nebulae };
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id);
}

// Advance orbits, belt rocks and drifting asteroids by dt seconds.
export function stepWorld(world, dt) {
  for (const site of world.sites) {
    if (site.orbit === 0 || site.id === 'haven') continue;
    site.angle += site.orbitSpeed * dt;
    site.x = Math.cos(site.angle) * site.orbit;
    site.y = Math.sin(site.angle) * site.orbit;
  }
  for (const rock of world.beltRocks) {
    const a = Math.atan2(rock.y, rock.x) + rock.drift * dt;
    const r = Math.hypot(rock.x, rock.y);
    rock.x = Math.cos(a) * r;
    rock.y = Math.sin(a) * r;
    rock.angle += rock.spin * dt;
  }
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.angle += rock.spin * dt;
    const d = Math.hypot(rock.x, rock.y);
    if (d > 1900) {
      rock.x *= -0.96;
      rock.y *= -0.96;
    }
  }
}
