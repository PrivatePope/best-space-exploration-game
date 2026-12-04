// Ember Reach — tuning, names and palette. One job: every number and name the
// rest of the game agrees on, so balancing is a single-file edit.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const GAME_NAME = 'Ember Reach';
export const SHIP_NAME = 'SS Vela';
export const SYSTEM_NAME = 'The Ember Reach';

// Fuel, hull and cargo tuning.
export const FUEL_MAX = 100;
export const FUEL_TANK_MK2 = 160;
export const HULL_MAX = 100;
export const THRUST = 240; // px/s^2 at full thrust
export const THRUST_MK2 = 335;
export const FUEL_DRAIN = 1.15; // per second at full thrust
export const AUTOPILOT_DRAIN = 0.55; // per second while autopilot burns
export const ROT_SPEED = 3.4; // rad/s
export const DRAG = 0.25; // gentle space drag so the ship settles
export const SCAN_RANGE = 230;
export const SCAN_RANGE_MK2 = 390;
export const DOCK_RANGE = 90;
export const LAND_RANGE = 70;

// Economy: ore is the one resource that buys everything.
export const ORE_GOAL = 150; // mission: haul this much ore in total
export const REFUEL_RATE = 4; // fuel per ore at Haven
export const UPGRADE_ENGINE_COST = 40;
export const UPGRADE_TANK_COST = 30;
export const UPGRADE_SCANNER_COST = 25;
export const UPGRADE_SHIELD_COST = 35;

// Hazards.
export const ASTEROID_DAMAGE = 12;
export const FLARE_DAMAGE = 9;
export const FLARE_EVERY_SEC = 95; // a solar flare warning, then a hit
export const FLARE_WARN_SEC = 8;

// Surfaces: each landable world gets a rover field.
export const SURFACE_W = 1700;
export const SURFACE_H = 1000;
export const ROVER_SPEED = 210;
export const ORE_NODE_VALUE = 6;
export const ICE_NODE_FUEL = 12; // Glaciem ice warms straight into fuel

export const PALETTE = {
  space: '#070b1a',
  panel: 'rgba(8, 16, 34, 0.88)',
  panelEdge: '#2e4a7a',
  text: '#dfe9ff',
  dim: '#8fa3c8',
  accent: '#ffb454',
  ore: '#ffd166',
  fuel: '#5ad1ff',
  data: '#7dffb2',
  danger: '#ff6b6b',
  ok: '#7dffb2',
};

// The seven places worth reaching. Each has a name, a look, a discovery and a
// resource, so every stop changes the next move.
export const WORLD_DEFS = [
  {
    id: 'haven', name: 'Haven Station', kind: 'station', orbit: 0, angle: 0,
    color: '#9fd8ff', radius: 26, ring: false,
    blurb: 'Home port. Refuel, repair and buy upgrades here.',
    discovery: 'Haven Station — the last lit window in the Reach. Dock to refuel, repair and upgrade.',
    resource: 'Fuel & upgrades',
  },
  {
    id: 'cinder', name: 'Cinder', kind: 'planet', orbit: 430, angle: 0.6,
    color: '#e0643a', radius: 34, ring: false,
    blurb: 'Volcanic world. Basalt plains hide rich ore veins.',
    discovery: 'Cinder surveyed — basalt plains split by lava seams. Ore veins run hot and shallow.',
    resource: 'Ore veins',
  },
  {
    id: 'verdant', name: 'Verdant', kind: 'planet', orbit: 640, angle: 2.4,
    color: '#58c96b', radius: 40, ring: false,
    blurb: 'Jungle world. Strange spores drift over the canopy.',
    discovery: 'Verdant surveyed — a breathing jungle under a green sky. Spore samples glow in the dark.',
    resource: 'Bio samples',
  },
  {
    id: 'glaciem', name: 'Glaciem', kind: 'planet', orbit: 860, angle: 4.1,
    color: '#bfe9ff', radius: 36, ring: true,
    blurb: 'Ice world. Frozen water warms straight into fuel.',
    discovery: 'Glaciem surveyed — a frozen sea under a thin ring. Its ice refines directly into fuel.',
    resource: 'Fuel ice',
  },
  {
    id: 'ferrum', name: 'Ferrum', kind: 'planet', orbit: 1080, angle: 5.5,
    color: '#c98a4b', radius: 30, ring: false,
    blurb: 'Dead metal world. Its crust is one long ore seam.',
    discovery: 'Ferrum surveyed — a rusted world, its whole crust one long ore seam. The richest dig in the Reach.',
    resource: 'Rich ore',
  },
  {
    id: 'belt', name: 'The Shattered Belt', kind: 'belt', orbit: 1280, angle: 1.2,
    color: '#a8a29a', radius: 22, ring: false,
    blurb: 'A broken planet. Ore floats free — and so do the rocks.',
    discovery: 'The Shattered Belt surveyed — a planet that never finished. Ore drifts free between the tumbling rocks.',
    resource: 'Free ore',
  },
  {
    id: 'beacon', name: 'The Silent Beacon', kind: 'anomaly', orbit: 1520, angle: 3.3,
    color: '#c58cff', radius: 24, ring: false,
    blurb: 'Something old is broadcasting. Land and find out what.',
    discovery: 'The Silent Beacon — an ancient relay, still humming after a thousand years. Its core is a relic worth bringing home.',
    resource: 'Ancient relic',
  },
];

export const MISSION_DEFS = [
  { id: 'first-light', title: 'First Light', text: 'Scan any world in the Reach' },
  { id: 'chart', title: 'Chart the Reach', text: 'Survey all 7 sites' },
  { id: 'haul', title: 'Ore Haul', text: `Collect ${ORE_GOAL} ore in total` },
  { id: 'beacon', title: 'The Silent Beacon', text: 'Recover the relic' },
];
