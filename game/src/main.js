// Ember Reach — boot, the frame loop, and every action the player takes:
// fly, scan, land, dock, refuel, upgrade, collect, launch. The game state
// lives here; the other files each own one slice of it.

import { VIEW_W, VIEW_H, FUEL_MAX, FUEL_TANK_MK2, HULL_MAX, SCAN_RANGE, SCAN_RANGE_MK2, ASTEROID_DAMAGE, FLARE_DAMAGE, FLARE_EVERY_SEC, FLARE_WARN_SEC, REFUEL_RATE, ICE_NODE_FUEL, UPGRADE_ENGINE_COST, UPGRADE_TANK_COST, UPGRADE_SCANNER_COST, UPGRADE_SHIELD_COST } from './config.js';
import { buildWorld, stepWorld, siteById } from './world.js';
import { newShip, newRover, flyShip, autopilotShip, driveRover, roverInCrater } from './ship.js';
import { newAudio, playScan, playPickup, playDiscovery, playDock, playDamage, playClick, playWin, thrustHum } from './audio.js';
import { newLogbook, addLog, checkMissions, finalScore } from './logbook.js';
import { newInput, attachInput, clickedButton, wasPressed, endFrame } from './input.js';
import { render, nearestSite } from './render.js';
import { applyShot } from './shots.js';
import { saveExists, saveGame, loadGame, clearSave } from './save.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.width = VIEW_W;
  canvas.height = VIEW_H;
  canvas.style.width = Math.floor(VIEW_W * scale) + 'px';
  canvas.style.height = Math.floor(VIEW_H * scale) + 'px';
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

// One input object for the whole page: newGame must not re-attach listeners.
const sharedInput = newInput();
attachInput(sharedInput, canvas);

function newGame(seed) {
  const world = buildWorld(seed);
  const game = {
    mode: 'title',
    ctx,
    input: sharedInput,
    audio: newAudio(),
    world,
    ship: newShip(),
    rover: newRover(siteById(world, 'cinder')),
    surfaceSite: null,
    ore: 0,
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    elapsedSec: 0,
    upgrades: { engine: false, tank: false, scanner: false, shield: false },
    logbook: newLogbook(),
    dockOpen: false,
    showLog: true,
    flare: { t: FLARE_EVERY_SEC, warn: false, warnT: 0, active: false, activeT: 0 },
    toast: null,
    particles: [],
    scanPulse: null,
    score: 0,
    overReason: null,
    saveExists: saveExists(),
    saveTimer: 0,
    hitCooldown: 0,
    craterCooldown: 0,
    seed,
  };
  return game;
}

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261204;
const shot = params.get('shot');
let game = newGame(seed);

function startSurvey(fresh) {
  if (fresh) {
    clearSave();
    game = newGame(seed);
  }
  game.mode = 'space';
  addLog(game, 'Survey launched — SS Vela leaves Haven Station. The Reach is open.', 'info');
  playClick(game.audio);
}

function toast(game, text, secs) {
  game.toast = { text, t: secs || 4 };
}

function burst(game, x, y, color, n) {
  for (let i = 0; i < (n || 10); i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 120;
    game.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 0.7, r: 2 + Math.random() * 3, color });
  }
}

function damageShip(game, amount, what) {
  if (game.hitCooldown > 0) return;
  if (game.upgrades.shield) amount = Math.ceil(amount / 2);
  game.hull -= amount;
  game.hitCooldown = 1;
  playDamage(game.audio);
  burst(game, game.ship.x, game.ship.y, '#ff6b6b', 14);
  toast(game, `⚠ ${what} — hull -${amount}`, 3);
  addLog(game, `${what} — hull down to ${Math.max(0, Math.ceil(game.hull))}%.`, 'danger');
  if (game.hull <= 0) endGame(game, 'hull');
}

function endGame(game, reason) {
  game.mode = 'gameover';
  game.overReason = reason;
  game.dockOpen = false;
  thrustHum(game.audio, false);
  clearSave();
}

function winGame(game) {
  game.mode = 'win';
  game.score = finalScore(game);
  game.dockOpen = false;
  thrustHum(game.audio, false);
  playWin(game.audio);
  clearSave();
}

// ---- actions ---------------------------------------------------------------

function scanSite(game) {
  const near = nearestSite(game);
  if (!near) return;
  const range = game.upgrades.scanner ? SCAN_RANGE_MK2 : SCAN_RANGE;
  const d = Math.hypot(game.ship.x - near.x, game.ship.y - near.y);
  if (d > range || near.scanned) return;
  near.scanned = true;
  game.logbook.scannedCount++;
  const data = near.id === 'beacon' ? 20 : 12;
  game.logbook.dataTotal += data;
  game.scanPulse = { x: near.x, y: near.y, t: 0 };
  playScan(game.audio);
  addLog(game, near.discovery, 'info');
  toast(game, `✦ ${near.name} surveyed! +${data} DATA`, 4);
  if (near.id === 'beacon') playDiscovery(game.audio);
  checkMissions(game);
}

function landOnSite(game) {
  const near = nearestSite(game);
  if (!near || near.kind === 'station') return;
  const d = Math.hypot(game.ship.x - near.x, game.ship.y - near.y);
  if (d > 90) return;
  game.surfaceSite = near;
  game.rover = newRover(near);
  game.mode = 'surface';
  near.landed = true;
  playDock(game.audio);
  if (!near.scanned) {
    near.scanned = true;
    game.logbook.scannedCount++;
    game.logbook.dataTotal += 12;
    addLog(game, near.discovery, 'info');
  }
  addLog(game, `Landed on ${near.name} — rover away.`, 'info');
  toast(game, `Landed on ${near.name} — drive over the glowing crystals`, 4);
  checkMissions(game);
}

function launchFromSurface(game) {
  const padDist = Math.hypot(game.rover.x - 850, game.rover.y - 880);
  if (padDist > 90) {
    toast(game, 'Return to the landing pad (green circle) to launch', 3);
    return;
  }
  game.mode = 'space';
  game.surfaceSite = null;
  game.ship.x = game.rover.siteId ? siteById(game.world, game.rover.siteId).x + 60 : game.ship.x;
  game.ship.y = siteById(game.world, game.rover.siteId).y - 60;
  game.ship.vx = 0;
  game.ship.vy = 0;
  playDock(game.audio);
  toast(game, 'Launched — back in the black', 3);
  saveGame(game);
}

function dockAtHaven(game) {
  const haven = siteById(game.world, 'haven');
  const d = Math.hypot(game.ship.x - haven.x, game.ship.y - haven.y);
  if (d > 120) return;
  game.dockOpen = true;
  playDock(game.audio);
}

function refuel(game) {
  const max = game.upgrades.tank ? FUEL_TANK_MK2 : FUEL_MAX;
  const oreToSpend = Math.min(game.ore, 10, Math.ceil((max - game.fuel) / REFUEL_RATE));
  if (oreToSpend <= 0) return;
  game.ore -= oreToSpend;
  game.fuel = Math.min(max, game.fuel + oreToSpend * REFUEL_RATE);
  playPickup(game.audio);
  addLog(game, `Refuelled ${oreToSpend * REFUEL_RATE} fuel for ${oreToSpend} ore at Haven.`, 'info');
}

function repair(game) {
  if (game.ore < 5 || game.hull >= HULL_MAX) return;
  game.ore -= 5;
  game.hull = Math.min(HULL_MAX, game.hull + 25);
  playPickup(game.audio);
  addLog(game, 'Hull patched at Haven — 25% restored for 5 ore.', 'info');
}

function buyUpgrade(game, which, cost) {
  if (game.upgrades[which] || game.ore < cost) return;
  game.ore -= cost;
  game.upgrades[which] = true;
  playDiscovery(game.audio);
  const names = { engine: 'Engine Mk II', tank: 'Fuel Tank Mk II', scanner: 'Scanner Mk II', shield: 'Shield Plating' };
  addLog(game, `Installed ${names[which]} at Haven for ${cost} ore.`, 'info');
  toast(game, `⬢ ${names[which]} installed!`, 3);
}

function collectNode(game, node) {
  node.taken = true;
  const site = game.surfaceSite;
  if (node.kind === 'ice') {
    const max = game.upgrades.tank ? FUEL_TANK_MK2 : FUEL_MAX;
    game.fuel = Math.min(max, game.fuel + ICE_NODE_FUEL);
    toast(game, `❄ +${ICE_NODE_FUEL} FUEL — Glaciem ice refined`, 3);
    addLog(game, 'Rover melted Glaciem ice into fuel.', 'info');
  } else {
    game.ore += node.value;
    game.logbook.oreTotal += node.value;
    toast(game, `⬢ +${node.value} ORE`, 2.5);
    if (site.id === 'beacon') {
      game.logbook.relics++;
      game.logbook.beaconRecovered = true;
      addLog(game, 'Relic recovered from the Silent Beacon — bring it home to Haven.', 'mission');
      toast(game, '◈ RELIC RECOVERED — bring it home to Haven!', 5);
      playDiscovery(game.audio);
    }
  }
  playPickup(game.audio);
  burst(game, game.rover.x, game.rover.y, node.kind === 'ice' ? '#5ad1ff' : '#ffd166', 8);
  checkMissions(game);
}

// ---- per-frame update ---------------------------------------------------------

function updateSpace(game, dt) {
  game.elapsedSec += dt;
  stepWorld(game.world, dt);
  const input = game.input;

  let burned = 0;
  if (game.fuel > 0) {
    if (input.up || input.left || input.right || input.down) {
      burned = flyShip(game.ship, input, dt, game.upgrades);
    } else if (game.ship.autopilot) {
      burned = autopilotShip(game.ship, dt, game.upgrades);
    } else {
      flyShip(game.ship, input, dt, game.upgrades);
    }
  } else {
    // Out of fuel: coast on drag alone, autopilot dead.
    game.ship.autopilot = null;
    game.ship.thrusting = false;
    game.ship.vx *= Math.pow(1 - DRAG, dt);
    game.ship.vy *= Math.pow(1 - DRAG, dt);
    game.ship.x += game.ship.vx * dt;
    game.ship.y += game.ship.vy * dt;
  }
  game.fuel -= burned;
  thrustHum(game.audio, game.ship.thrusting && game.fuel > 0);

  if (game.fuel <= 0) {
    game.fuel = 0;
    if (Math.hypot(game.ship.vx, game.ship.vy) < 5) {
      endGame(game, 'fuel');
      return;
    }
  }

  // Solar flares: warn, then hit unless sheltered near a world or docked.
  const fl = game.flare;
  fl.t -= dt;
  if (fl.t <= FLARE_WARN_SEC && fl.t > 0 && !fl.warn) {
    fl.warn = true;
    fl.warnT = fl.t;
    toast(game, '⚠ SOLAR FLARE INCOMING — shelter behind a planet!', 4);
  }
  if (fl.warn) fl.warnT = Math.max(0, fl.t);
  if (fl.t <= 0) {
    fl.warn = false;
    fl.active = true;
    fl.activeT = 1.2;
    const sheltered = game.dockOpen || game.world.sites.some((s) => Math.hypot(game.ship.x - s.x, game.ship.y - s.y) < s.radius + 130);
    if (!sheltered) {
      const dmg = game.upgrades.shield ? Math.ceil(FLARE_DAMAGE / 2) : FLARE_DAMAGE;
      game.hull -= dmg;
      playDamage(game.audio);
      addLog(game, `Solar flare caught the ship in the open — hull -${dmg}.`, 'danger');
      if (game.hull <= 0) { endGame(game, 'hull'); return; }
    } else {
      addLog(game, 'Solar flare washed over the Reach — sheltered, no damage.', 'info');
    }
    fl.t = FLARE_EVERY_SEC;
  }
  if (fl.active) {
    fl.activeT -= dt;
    if (fl.activeT <= 0) fl.active = false;
  }

  // Asteroid collisions.
  game.hitCooldown = Math.max(0, game.hitCooldown - dt);
  const rocks = [...game.world.beltRocks, ...game.world.asteroids];
  for (const rock of rocks) {
    const d = Math.hypot(game.ship.x - rock.x, game.ship.y - rock.y);
    if (d < rock.r + 12) {
      damageShip(game, ASTEROID_DAMAGE, 'Asteroid strike');
      game.ship.vx = (game.ship.x - rock.x) / (d || 1) * 90;
      game.ship.vy = (game.ship.y - rock.y) / (d || 1) * 90;
      break;
    }
  }

  // Belt ore: drifting close to the belt scoops free ore.
  const belt = siteById(game.world, 'belt');
  if (belt.scanned && belt.oreLeft > 0) {
    const d = Math.hypot(game.ship.x - belt.x, game.ship.y - belt.y);
    if (d < 200 && Math.random() < dt * 0.8) {
      belt.oreLeft--;
      game.ore += 4;
      game.logbook.oreTotal += 4;
      playPickup(game.audio);
      burst(game, game.ship.x, game.ship.y, '#ffd166', 6);
      toast(game, '⬢ +4 ORE scooped from the Belt', 2);
      checkMissions(game);
    }
  }

  if (game.scanPulse) {
    game.scanPulse.t += dt;
    if (game.scanPulse.t > 1) game.scanPulse = null;
  }
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  if (game.toast) game.toast.t -= dt;

  // Win: every mission done.
  if (checkMissions(game)) {
    winGame(game);
    return;
  }

  // Autosave.
  game.saveTimer += dt;
  if (game.saveTimer > 10) {
    game.saveTimer = 0;
    saveGame(game);
  }
}

function updateSurface(game, dt) {
  game.elapsedSec += dt;
  const input = game.input;
  driveRover(game.rover, input, dt);
  const surf = game.surfaceSite.surface;

  // Collect nodes by driving over them.
  for (const node of surf.nodes) {
    if (!node.taken && Math.hypot(game.rover.x - node.x, game.rover.y - node.y) < 30) {
      collectNode(game, node);
    }
  }
  // Craters rattle the hull.
  game.craterCooldown = Math.max(0, game.craterCooldown - dt);
  const crater = roverInCrater(game.rover, surf);
  if (crater && game.craterCooldown <= 0) {
    game.craterCooldown = 2;
    const dmg = game.upgrades.shield ? 2 : 4;
    game.hull -= dmg;
    playDamage(game.audio);
    toast(game, `Crater! Hull -${dmg}`, 2);
    if (game.hull <= 0) { endGame(game, 'hull'); return; }
  }
  if (game.toast) game.toast.t -= dt;
  for (const p of game.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
}

// ---- input routing --------------------------------------------------------------

function handleButtons(game) {
  const id = clickedButton(game.input);
  if (!id) return false;
  switch (id) {
    case 'start': startSurvey(true); return true;
    case 'continue':
      if (loadGame(game)) {
        game.mode = 'space';
        playClick(game.audio);
      }
      return true;
    case 'resume':
      game.mode = 'space';
      return true;
    case 'mute':
      game.audio.muted = !game.audio.muted;
      thrustHum(game.audio, false);
      return true;
    case 'log-toggle':
      game.showLog = !game.showLog;
      playClick(game.audio);
      return true;
    case 'scan': scanSite(game); return true;
    case 'land': landOnSite(game); return true;
    case 'dock': dockAtHaven(game); return true;
    case 'refuel': refuel(game); return true;
    case 'repair': repair(game); return true;
    case 'up-engine': buyUpgrade(game, 'engine', UPGRADE_ENGINE_COST); return true;
    case 'up-tank': buyUpgrade(game, 'tank', UPGRADE_TANK_COST); return true;
    case 'up-scanner': buyUpgrade(game, 'scanner', UPGRADE_SCANNER_COST); return true;
    case 'up-shield': buyUpgrade(game, 'shield', UPGRADE_SHIELD_COST); return true;
    case 'close-dock': game.dockOpen = false; playClick(game.audio); return true;
    default: return true;
  }
}

function handleKeys(game) {
  const input = game.input;
  if (wasPressed(input, 'KeyM')) {
    game.audio.muted = !game.audio.muted;
    thrustHum(game.audio, false);
  }
  if (game.mode === 'title') return;
  if (wasPressed(input, 'KeyP') || wasPressed(input, 'Escape')) {
    if (game.mode === 'paused') game.mode = 'space';
    else if (game.mode === 'space' || game.mode === 'surface') game.mode = 'paused';
    playClick(game.audio);
    return;
  }
  if (game.mode === 'paused') return;
  if (game.mode === 'gameover' || game.mode === 'win') return;
  if (wasPressed(input, 'KeyL')) game.showLog = !game.showLog;
  if (game.mode === 'surface') {
    // On the ground the only key that matters is E: launch from the pad.
    if (wasPressed(input, 'KeyE')) launchFromSurface(game);
    return;
  }
  if (game.dockOpen) {
    if (wasPressed(input, 'KeyE')) { game.dockOpen = false; playClick(game.audio); }
    return;
  }
  if (wasPressed(input, 'Space')) scanSite(game);
  if (wasPressed(input, 'KeyE')) {
    const near = nearestSite(game);
    if (near && near.id === 'haven' && Math.hypot(game.ship.x - near.x, game.ship.y - near.y) < 120) dockAtHaven(game);
    else landOnSite(game);
  }
}

// Mouse: clicking a world sets autopilot; clicking empty space sets a waypoint.
// Clicking a site on the minimap flies there too.
function handleMouse(game) {
  if (game.mode !== 'space' || game.dockOpen) return;
  const input = game.input;
  if (!input.mouse.clicked) return;
  // Minimap (bottom-right, 168x168 at VIEW_W-182, VIEW_H-182).
  if (input.mouse.x >= VIEW_W - 182 && input.mouse.y >= VIEW_H - 182) {
    const scale = 168 / 3600;
    const cx = VIEW_W - 14 - 84;
    const cy = VIEW_H - 14 - 84;
    const wx = (input.mouse.x - cx) / scale;
    const wy = (input.mouse.y - cy) / scale;
    let best = null;
    let bd = Infinity;
    for (const site of game.world.sites) {
      const d = Math.hypot(wx - site.x, wy - site.y);
      if (d < bd) { bd = d; best = site; }
    }
    if (best && bd < 160) {
      game.ship.autopilot = { x: best.x, y: best.y, label: best.name };
      playClick(game.audio);
    }
    return;
  }
  // Button clicks were already handled; a click here is on the map itself.
  const camX = game.ship.x - VIEW_W / 2;
  const camY = game.ship.y - VIEW_H / 2;
  const wx = input.mouse.x + camX;
  const wy = input.mouse.y + camY;
  let target = null;
  for (const site of game.world.sites) {
    if (Math.hypot(wx - site.x, wy - site.y) < site.radius + 24) {
      target = { x: site.x, y: site.y, label: site.name };
      break;
    }
  }
  if (!target) target = { x: wx, y: wy, label: 'waypoint' };
  game.ship.autopilot = target;
  playClick(game.audio);
}

// ---- the loop -----------------------------------------------------------------

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;

  const input = game.input;
  if (game.mode === 'space') updateSpace(game, dt);
  else if (game.mode === 'surface') updateSurface(game, dt);

  const buttonHit = handleButtons(game);
  // A click on a button must not also set an autopilot waypoint.
  if (!buttonHit) handleMouse(game);
  handleKeys(game);
  render(game);
  endFrame(input);
  requestAnimationFrame(frame);
}

// Test hook: lets automated play-tests read the live state (and lets a
// player peek at the numbers). No network, no secrets — just the game.
window.__emberReach = () => ({
  mode: game.mode,
  ore: game.ore,
  fuel: Math.round(game.fuel),
  hull: Math.round(game.hull),
  scanned: game.logbook.scannedCount,
  data: game.logbook.dataTotal,
  relics: game.logbook.relics,
  oreTotal: game.logbook.oreTotal,
  logEntries: game.logbook.entries.length,
  missionsDone: game.logbook.missions.filter((m) => m.done).length,
  dockOpen: game.dockOpen,
  shipX: Math.round(game.ship.x),
  shipY: Math.round(game.ship.y),
  shipAngle: game.ship.angle,
  autopilot: game.ship.autopilot ? game.ship.autopilot.label : null,
  rover: game.mode === 'surface' ? { x: Math.round(game.rover.x), y: Math.round(game.rover.y) } : null,
  nodes: game.mode === 'surface' && game.surfaceSite
    ? game.surfaceSite.surface.nodes.map((n) => ({ x: n.x, y: n.y, taken: n.taken, kind: n.kind }))
    : null,
  score: game.score,
});

// A staged screenshot state starts the game straight into the moment.
if (shot && applyShot(game, shot)) {
  game.saveExists = false;
  // Keep the toast on screen for the screenshot.
  if (game.toast) game.toast.t = 99;
} else if (shot) {
  game.mode = 'space';
}

requestAnimationFrame(frame);
