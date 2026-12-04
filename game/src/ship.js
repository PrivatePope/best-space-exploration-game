// The ship in space and the rover on a surface. One job each: thrust, drift
// and autopilot in space; driving and digging on the ground.

import {
  THRUST, THRUST_MK2, ROT_SPEED, DRAG, FUEL_DRAIN, AUTOPILOT_DRAIN,
  ROVER_SPEED, SURFACE_W, SURFACE_H,
} from './config.js';
import { clamp, turnToward } from './rng.js';

export function newShip() {
  return {
    x: 260, y: -190, // parked just off Haven Station
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    autopilot: null, // {x, y, label} or null
    trail: [], // engine exhaust points for the render
  };
}

export function newRover(site) {
  return {
    x: SURFACE_W / 2, y: SURFACE_H - 120,
    vx: 0, vy: 0, angle: -Math.PI / 2,
    siteId: site.id,
  };
}

// Keyboard thrust + rotation. Returns fuel burned this frame.
export function flyShip(ship, input, dt, upgrades) {
  const power = upgrades.engine ? THRUST_MK2 : THRUST;
  let burned = 0;
  ship.thrusting = false;
  if (input.up) {
    ship.vx += Math.cos(ship.angle) * power * dt;
    ship.vy += Math.sin(ship.angle) * power * dt;
    ship.thrusting = true;
    burned = FUEL_DRAIN * dt;
    ship.autopilot = null; // manual thrust cancels autopilot
  }
  if (input.left) ship.angle -= ROT_SPEED * dt;
  if (input.right) ship.angle += ROT_SPEED * dt;
  if (input.down) { // retro burn: brake hard, costs fuel too
    ship.vx *= Math.pow(0.12, dt);
    ship.vy *= Math.pow(0.12, dt);
    burned += FUEL_DRAIN * 0.6 * dt;
  }
  // Gentle drag so the ship settles instead of drifting forever.
  ship.vx *= Math.pow(1 - DRAG, dt);
  ship.vy *= Math.pow(1 - DRAG, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  const d = Math.hypot(ship.x, ship.y);
  if (d > 2100) { // the Reach has an edge; bounce the ship back in
    ship.x *= 2100 / d;
    ship.y *= 2100 / d;
    ship.vx *= -0.4;
    ship.vy *= -0.4;
  }
  // Exhaust trail for the render.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x - Math.cos(ship.angle) * 18, y: ship.y - Math.sin(ship.angle) * 18, life: 0.5 });
  }
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return burned;
}

// Autopilot: point at the target, burn toward it, coast when close.
// Returns fuel burned this frame, or 0 when it arrives.
export function autopilotShip(ship, dt, upgrades) {
  const target = ship.autopilot;
  if (!target) return 0;
  const power = upgrades.engine ? THRUST_MK2 : THRUST;
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const d = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  if (d < 46) {
    ship.autopilot = null;
    return 0;
  }
  const want = Math.atan2(dy, dx);
  ship.angle += turnToward(ship.angle, want, ROT_SPEED * 1.4 * dt);
  let burned = 0;
  // Burn only while pointed at the target and still far out; brake near it.
  const facing = Math.abs(((want - ship.angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.5;
  if (facing && (d > 260 || speed < 120)) {
    ship.vx += Math.cos(ship.angle) * power * 0.85 * dt;
    ship.vy += Math.sin(ship.angle) * power * 0.85 * dt;
    ship.thrusting = true;
    burned = AUTOPILOT_DRAIN * dt;
    ship.trail.push({ x: ship.x - Math.cos(ship.angle) * 18, y: ship.y - Math.sin(ship.angle) * 18, life: 0.5 });
  } else if (d < 260 && speed > 60) {
    ship.vx *= Math.pow(0.25, dt);
    ship.vy *= Math.pow(0.25, dt);
  } else {
    ship.thrusting = false;
  }
  ship.vx *= Math.pow(1 - DRAG, dt);
  ship.vy *= Math.pow(1 - DRAG, dt);
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  for (const p of ship.trail) p.life -= dt;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return burned;
}

// Top-down rover driving on a surface. Returns nothing; collisions with
// craters and rocks are resolved by the caller through roverHit().
export function driveRover(rover, input, dt) {
  const ax = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  const ay = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  if (ax !== 0 || ay !== 0) {
    const want = Math.atan2(ay, ax);
    rover.angle += turnToward(rover.angle, want, 7 * dt);
    rover.vx += Math.cos(rover.angle) * ROVER_SPEED * 2.4 * dt;
    rover.vy += Math.sin(rover.angle) * ROVER_SPEED * 2.4 * dt;
  }
  rover.vx *= Math.pow(0.08, dt); // ground friction
  rover.vy *= Math.pow(0.08, dt);
  const speed = Math.hypot(rover.vx, rover.vy);
  if (speed > ROVER_SPEED) {
    rover.vx *= ROVER_SPEED / speed;
    rover.vy *= ROVER_SPEED / speed;
  }
  rover.x = clamp(rover.x + rover.vx * dt, 30, SURFACE_W - 30);
  rover.y = clamp(rover.y + rover.vy * dt, 30, SURFACE_H - 30);
}

// True when the rover is sitting in a crater (hazard: it rattles the hull).
export function roverInCrater(rover, surface) {
  for (const c of surface.craters) {
    if (Math.hypot(rover.x - c.x, rover.y - c.y) < c.r * 0.55) return c;
  }
  return null;
}
