// Autosave: the survey survives a closed tab. One job: write the game state
// to localStorage and read it back. Saved under a key that names the game.

import { siteById } from './world.js';

const KEY = 'ember-reach-save-v1';

export function saveExists() {
  try {
    return !!localStorage.getItem(KEY);
  } catch {
    return false;
  }
}

export function saveGame(game) {
  try {
    const data = {
      ore: game.ore,
      fuel: game.fuel,
      hull: game.hull,
      elapsedSec: game.elapsedSec,
      upgrades: game.upgrades,
      ship: { x: game.ship.x, y: game.ship.y, vx: game.ship.vx, vy: game.ship.vy, angle: game.ship.angle },
      logbook: game.logbook,
      scanned: game.world.sites.map((s) => ({ id: s.id, scanned: s.scanned, landed: s.landed, oreLeft: s.oreLeft })),
      nodesTaken: game.world.sites
        .filter((s) => s.surface)
        .map((s) => ({ id: s.id, taken: s.surface.nodes.map((n) => n.taken) })),
    };
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage full or blocked: the game still plays, it just does not save.
  }
}

export function loadGame(game) {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return false;
    const data = JSON.parse(raw);
    game.ore = data.ore;
    game.fuel = data.fuel;
    game.hull = data.hull;
    game.elapsedSec = data.elapsedSec || 0;
    game.upgrades = { ...game.upgrades, ...data.upgrades };
    Object.assign(game.ship, data.ship);
    game.ship.autopilot = null;
    game.ship.trail = [];
    game.logbook = data.logbook;
    for (const s of data.scanned || []) {
      const site = siteById(game.world, s.id);
      if (site) {
        site.scanned = s.scanned;
        site.landed = s.landed;
        site.oreLeft = s.oreLeft;
      }
    }
    for (const nt of data.nodesTaken || []) {
      const site = siteById(game.world, nt.id);
      if (site && site.surface) {
        nt.taken.forEach((taken, i) => {
          if (site.surface.nodes[i]) site.surface.nodes[i].taken = taken;
        });
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function clearSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}
