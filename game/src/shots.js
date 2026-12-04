// Staged states for the maker's screenshots (?shot=...). Each one sets the
// live game to a real, playable moment — the same code path as playing, with
// progress filled in — so the screenshots are true renders of the game.
//   ?shot=map     — mid-flight on the star map, planets, HUD, log open
//   ?shot=surface — the rover on Cinder's surface, ore nodes glowing
//   ?shot=haul    — docked at Haven with a full ore hold, shop open
//   ?shot=log     — the discovery log, beacon found, missions nearly done

import { addLog, missionDone } from './logbook.js';
import { siteById } from './world.js';

function fillLog(game, lines) {
  for (const line of lines) addLog(game, line, 'info');
}

export function applyShot(game, shot) {
  const book = game.logbook;
  if (shot === 'map') {
    game.mode = 'space';
    game.showLog = true;
    // Parked where the frame holds Ember, Haven, Cinder and Verdant at once.
    game.ship.x = 100;
    game.ship.y = 100;
    game.ship.vx = 24;
    game.ship.vy = 18;
    game.ship.angle = 2.61;
    game.ship.thrusting = true;
    game.ship.autopilot = { x: -472, y: 433, label: 'Verdant' };
    game.ore = 87;
    game.fuel = 72;
    game.hull = 94;
    book.oreTotal = 87;
    const cinder = siteById(game.world, 'cinder');
    const verdant = siteById(game.world, 'verdant');
    cinder.scanned = true;
    verdant.scanned = true;
    book.scannedCount = 2;
    book.dataTotal = 24;
    fillLog(game, [
      'Verdant surveyed — a breathing jungle under a green sky. Spore samples glow in the dark.',
      'Cinder surveyed — basalt plains split by lava seams. Ore veins run hot and shallow.',
      'Landed on Cinder — rover collected 24 ore from surface veins.',
      'Haven Station — refuelled 40 fuel for 10 ore.',
    ]);
    missionDone(game, 'first-light');
    game.toast = { text: '✦ DISCOVERY — Verdant surveyed! +12 DATA', t: 99 };
    return true;
  }
  if (shot === 'surface') {
    const site = siteById(game.world, 'cinder');
    game.mode = 'surface';
    game.surfaceSite = site;
    game.rover.x = 850;
    game.rover.y = 500;
    game.rover.angle = 0.4;
    game.ore = 63;
    game.fuel = 58;
    game.hull = 88;
    book.oreTotal = 63;
    book.dataTotal = 24;
    site.scanned = true;
    book.scannedCount = 2;
    // A couple of nodes already collected, most still glowing.
    site.surface.nodes[0].taken = true;
    site.surface.nodes[1].taken = true;
    fillLog(game, [
      'Cinder surveyed — basalt plains split by lava seams. Ore veins run hot and shallow.',
      'Landed on Cinder — rover away, 6 ore veins on the scanner.',
      'Rover collected 12 ore from surface veins.',
    ]);
    missionDone(game, 'first-light');
    game.toast = { text: '⬢ +6 ORE — surface vein collected', t: 99 };
    game.showLog = false;
    return true;
  }
  if (shot === 'haul') {
    game.mode = 'space';
    game.dockOpen = true;
    game.showLog = false;
    const haven = siteById(game.world, 'haven');
    game.ship.x = haven.x + 40;
    game.ship.y = haven.y + 30;
    game.ship.vx = 0;
    game.ship.vy = 0;
    game.ore = 148;
    game.fuel = 41;
    game.hull = 76;
    book.oreTotal = 148;
    book.dataTotal = 48;
    book.scannedCount = 4;
    for (const id of ['cinder', 'verdant', 'glaciem', 'ferrum']) siteById(game.world, id).scanned = true;
    game.upgrades.engine = true;
    fillLog(game, [
      'Ferrum surveyed — a rusted world, its whole crust one long ore seam.',
      'Glaciem surveyed — a frozen sea under a thin ring. Its ice refines directly into fuel.',
      'Verdant surveyed — a breathing jungle under a green sky.',
      'Cinder surveyed — basalt plains split by lava seams.',
      'Ore hold full — 148 ore. Time to spend it at Haven.',
    ]);
    missionDone(game, 'first-light');
    // No toast here: the dock panel covers the banner spot.
    game.toast = null;
    return true;
  }
  if (shot === 'log') {
    game.mode = 'space';
    game.showLog = true;
    game.ship.x = -420;
    game.ship.y = 640;
    game.ship.vx = 30;
    game.ship.vy = 20;
    game.ship.angle = 0.9;
    game.ore = 96;
    game.fuel = 64;
    game.hull = 100;
    book.oreTotal = 152;
    book.dataTotal = 61;
    book.relics = 1;
    book.beaconRecovered = true;
    book.scannedCount = 7;
    for (const site of game.world.sites) site.scanned = true;
    missionDone(game, 'first-light');
    missionDone(game, 'chart');
    missionDone(game, 'haul');
    fillLog(game, [
      'The Silent Beacon — an ancient relay, still humming after a thousand years. Its core is a relic worth bringing home.',
      'Mission complete — Ore Haul.',
      'Mission complete — Chart the Reach.',
      'The Shattered Belt surveyed — a planet that never finished. Ore drifts free between the tumbling rocks.',
      'Ferrum surveyed — a rusted world, its whole crust one long ore seam.',
      'Glaciem surveyed — a frozen sea under a thin ring. Its ice refines directly into fuel.',
    ]);
    game.toast = { text: '◈ RELIC RECOVERED — bring it home to Haven!', t: 99 };
    return true;
  }
  return false;
}
