// Ship and rover movement: thrust with visible drift, autopilot waypoints,
// docking, landing and launch. The ship flies on the star map; the rover
// drives on a planet surface. Both use the same fixed-step integrator.

import { SHIP, ROVER, MAP, SURFACE } from './config.js';
import { clamp, distance } from './random.js';

/** A fresh ship, parked beside Port Meridian in Aurelia. */
export function newShip() {
  return {
    x: 880, y: 430,
    vx: 0, vy: 0,
    angle: -Math.PI / 2,
    thrusting: false,
    boosting: false,
    waypoint: null, // {x, y} set by clicking the map; autopilot flies there
    dockedAt: null, // site id when docked at a station
    trail: [], // recent positions, drawn as the engine trail
    distanceFlown: 0,
  };
}

/** A fresh rover for a surface visit. */
export function newRover(site) {
  return {
    x: 200, y: SURFACE.height - 120,
    vx: 0, vy: 0,
    angle: 0,
    siteId: site.id,
    onGround: true,
  };
}

/** Integrate one fixed step of ship flight from thrust input. */
export function stepShip(ship, input, dt, upgrades) {
  const engineLevel = upgrades.engine || 0;
  const accel = (input.boost ? SHIP.boostAccel : SHIP.accel) * (1 + engineLevel * 0.18);
  const maxSpeed = (input.boost ? SHIP.boostMaxSpeed : SHIP.maxSpeed) * (1 + engineLevel * 0.12);

  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;

  // Autopilot: steer toward the waypoint when the player is not thrusting.
  if (ax === 0 && ay === 0 && ship.waypoint) {
    const dx = ship.waypoint.x - ship.x;
    const dy = ship.waypoint.y - ship.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < 26) {
      ship.waypoint = null;
    } else {
      ax = dx / d;
      ay = dy / d;
    }
  }

  const len = Math.sqrt(ax * ax + ay * ay);
  ship.thrusting = len > 0;
  ship.boosting = input.boost && len > 0;
  if (len > 0) {
    ax /= len;
    ay /= len;
    ship.vx += ax * accel * dt;
    ship.vy += ay * accel * dt;
    ship.angle = Math.atan2(ay, ax);
  }

  // Drag: the ship drifts, then settles — thrust and drift you can see.
  const drag = Math.exp(-SHIP.drag * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.sqrt(ship.vx * ship.vx + ship.vy * ship.vy);
  if (speed > maxSpeed) {
    ship.vx = (ship.vx / speed) * maxSpeed;
    ship.vy = (ship.vy / speed) * maxSpeed;
  }

  const prevX = ship.x;
  const prevY = ship.y;
  ship.x = clamp(ship.x + ship.vx * dt, 40, MAP.width - 40);
  ship.y = clamp(ship.y + ship.vy * dt, 40, MAP.height - 40);
  const moved = distance(prevX, prevY, ship.x, ship.y);
  ship.distanceFlown += moved;

  // Engine trail: keep the last 26 positions, one per step while thrusting.
  if (ship.thrusting) {
    ship.trail.push({ x: ship.x, y: ship.y, life: 1 });
    if (ship.trail.length > 26) ship.trail.shift();
  }
  for (const p of ship.trail) p.life -= dt * 2.2;
  ship.trail = ship.trail.filter((p) => p.life > 0);
  return moved;
}

/** Integrate one fixed step of rover driving on a surface. */
export function stepRover(rover, input, dt) {
  let ax = 0;
  let ay = 0;
  if (input.up) ay -= 1;
  if (input.down) ay += 1;
  if (input.left) ax -= 1;
  if (input.right) ax += 1;
  const len = Math.sqrt(ax * ax + ay * ay);
  if (len > 0) {
    ax /= len;
    ay /= len;
    rover.vx += ax * ROVER.accel * dt;
    rover.vy += ay * ROVER.accel * dt;
    rover.angle = Math.atan2(ay, ax);
  }
  const drag = Math.exp(-ROVER.drag * dt);
  rover.vx *= drag;
  rover.vy *= drag;
  const speed = Math.sqrt(rover.vx * rover.vx + rover.vy * rover.vy);
  if (speed > ROVER.maxSpeed) {
    rover.vx = (rover.vx / speed) * ROVER.maxSpeed;
    rover.vy = (rover.vy / speed) * ROVER.maxSpeed;
  }
  rover.x = clamp(rover.x + rover.vx * dt, 30, SURFACE.width - 30);
  rover.y = clamp(rover.y + rover.vy * dt, SURFACE.height - 260, SURFACE.height - 40);
}

/** True when the ship is close enough to a site to interact with it. */
export function nearSite(ship, site) {
  return distance(ship.x, ship.y, site.x, site.y) < site.radius + 70;
}

/** True when the ship is close enough to dock at a station. */
export function nearStation(ship, site) {
  return site.kind === 'station' && distance(ship.x, ship.y, site.x, site.y) < site.radius + 60;
}
