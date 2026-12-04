// The discovery log and the missions. One job: remember what the player
// found, when, and what is left to do — the record the screenshots show.

import { MISSION_DEFS, ORE_GOAL } from './config.js';

export function newLogbook() {
  return {
    entries: [], // {sol, clock, text, kind}
    missions: MISSION_DEFS.map((m) => ({ ...m, done: false })),
    oreTotal: 0,
    dataTotal: 0,
    relics: 0,
    scannedCount: 0,
    beaconRecovered: false,
  };
}

export function logTime(game) {
  const totalSec = Math.floor(game.elapsedSec);
  const sol = 1 + Math.floor(totalSec / 90);
  // Sol clock: 90 seconds of play = one sol, shown as Sol N HH:MM.
  const mins = Math.floor(totalSec / 60) % 60;
  const hrs = Math.floor(totalSec / 3600);
  return `Sol ${sol} ${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
}

export function addLog(game, text, kind) {
  const book = game.logbook;
  book.entries.unshift({ time: logTime(game), text, kind: kind || 'info' });
  if (book.entries.length > 40) book.entries.length = 40;
}

export function missionDone(game, id) {
  const m = game.logbook.missions.find((x) => x.id === id);
  if (m && !m.done) {
    m.done = true;
    addLog(game, `Mission complete — ${m.title}.`, 'mission');
    return true;
  }
  return false;
}

export function checkMissions(game) {
  const book = game.logbook;
  if (book.scannedCount >= 1) missionDone(game, 'first-light');
  if (book.scannedCount >= 7) missionDone(game, 'chart');
  if (book.oreTotal >= ORE_GOAL) missionDone(game, 'haul');
  if (book.beaconRecovered) {
    const home = game.world.sites.find((s) => s.id === 'haven');
    const d = Math.hypot(game.ship.x - home.x, game.ship.y - home.y);
    if (d < 120) missionDone(game, 'beacon');
  }
  return book.missions.every((m) => m.done);
}

// Final score: ore banked, data gathered, relics, and time left over.
export function finalScore(game) {
  const book = game.logbook;
  const timeBonus = Math.max(0, 1200 - Math.floor(game.elapsedSec));
  return game.ore + book.dataTotal * 2 + book.relics * 50 + book.scannedCount * 25 + timeBonus;
}
