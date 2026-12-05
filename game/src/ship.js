// ship.js — the survey ship Kestrel-Moth: position, velocity and heading.
// Movement is thrust-and-drift: burns cost fuel, coasting is free, and the
// brake is expensive — so a route is a decision, not a formality.

export const THRUST_ACCEL = 150;      // px per second^2
export const BOOST_MULT = 1.9;        // shift-key boost multiplier
export const THRUST_BURN = 2.4;       // fuel per second while thrusting
export const BOOST_BURN = 5.2;        // fuel per second while boosting
export const BRAKE_BURN = 3.4;        // fuel per second while braking
export const DRAG = 0.06;             // gentle space drag per second

export function createShip(x, y) {
  return { x, y, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false, boosting: false, braking: false };
}

/**
 * Advance the ship one step. `input` is {up, down, left, right, boost, brake}.
 * Fuel is spent by the caller through the returned burn amount, so this file
 * stays a pure motion model.
 */
export function stepShip(ship, input, dt) {
  let burn = 0;
  const turn = 2.6 * dt;
  if (input.left) ship.angle -= turn;
  if (input.right) ship.angle += turn;

  const wantsThrust = input.up || input.boost;
  ship.thrusting = false;
  ship.boosting = false;
  if (input.up) {
    const accel = THRUST_ACCEL * (input.boost ? BOOST_MULT : 1);
    ship.vx += Math.cos(ship.angle) * accel * dt;
    ship.vy += Math.sin(ship.angle) * accel * dt;
    burn += (input.boost ? BOOST_BURN : THRUST_BURN) * dt;
    ship.thrusting = true;
    ship.boosting = !!input.boost;
  }
  if (input.down) { // retro burn: half thrust backwards
    ship.vx -= Math.cos(ship.angle) * THRUST_ACCEL * 0.5 * dt;
    ship.vy -= Math.sin(ship.angle) * THRUST_ACCEL * 0.5 * dt;
    burn += THRUST_BURN * 0.6 * dt;
    ship.thrusting = true;
  }
  ship.braking = !!input.brake;
  if (input.brake) {
    const damp = Math.max(0, 1 - 2.2 * dt);
    ship.vx *= damp; ship.vy *= damp;
    burn += BRAKE_BURN * dt;
  }
  const dragK = Math.max(0, 1 - DRAG * dt);
  ship.vx *= dragK; ship.vy *= dragK;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  return burn;
}

export function shipSpeed(ship) {
  return Math.hypot(ship.vx, ship.vy);
}
