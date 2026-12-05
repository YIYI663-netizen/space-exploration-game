// main.js — Drift Survey's flight deck: boots the chart, runs the game loop,
// and wires the ship, the mission ledger and the renderer together.
// Fly with WASD/arrows, brake with Space, scan and dock with E, and click any
// world to plot a course to it.

import { buildWorld, distance } from './world.js';
import { createShip, stepShip, shipSpeed } from './ship.js';
import { createInput } from './input.js';
import {
  createMission, applyDiscovery, tradeOreForFuel, estimateHopCost,
  logDiscovery, SCAN_RANGE,
} from './survey.js';
import { drawChart, drawMinimap, syncHud, syncLog } from './render.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') ?? 7) || 7;
const shotMode = params.get('shot');

const canvas = document.getElementById('view');
const ctx = canvas.getContext('2d');
const minimap = document.getElementById('minimap');
const miniCtx = minimap.getContext('2d');
const dom = {
  fuelFill: document.getElementById('fuel-fill'),
  fuelNum: document.getElementById('fuel-num'),
  oreNum: document.getElementById('ore-num'),
  dataNum: document.getElementById('data-num'),
  surveyNum: document.getElementById('survey-num'),
  solNum: document.getElementById('sol-num'),
  logList: document.getElementById('log'),
  navName: document.getElementById('nav-name'),
  navInfo: document.getElementById('nav-info'),
  banner: document.getElementById('banner'),
  overlay: document.getElementById('overlay'),
  overlayTitle: document.getElementById('overlay-title'),
  overlayText: document.getElementById('overlay-text'),
  overlayBtn: document.getElementById('overlay-btn'),
  status: document.getElementById('status'),
};

const world = buildWorld(seed);
const ship = createShip(world.station.x + 70, world.station.y);
const mission = createMission();
let target = null;         // planet | station | cache the player clicked
let scanFx = null;         // {x, y, total, left, planet}
let playing = false;
let bannerTimer = 0;

logDiscovery(mission, 'Waypoint Anchor', 'The Kestrel-Moth undocks. Eight worlds on the chart, none of them surveyed. The Reach is waiting.');

function showBanner(text, ms = 3400) {
  dom.banner.textContent = text;
  dom.banner.classList.remove('hidden');
  bannerTimer = ms / 1000;
}

function setTarget(obj, label) {
  target = obj;
  if (!obj) {
    dom.navName.textContent = 'No course plotted';
    dom.navInfo.textContent = 'Click any world on the chart to plot a course. Thrust burns fuel; drifting is free.';
    return;
  }
  const d = Math.round(distance(ship.x, ship.y, obj.x, obj.y));
  dom.navName.textContent = label;
  dom.navInfo.textContent = `Distance ${d} km · a burn-and-coast hop costs roughly ${estimateHopCost(d)} fuel. Drift most of the way; burn late.`;
}

const input = createInput(canvas, (sx, sy) => {
  const wx = sx + camX, wy = sy + camY;
  let best = null, bestD = 90;
  for (const p of world.planets) {
    const d = distance(wx, wy, p.x, p.y);
    if (d < bestD + p.r) { best = p; bestD = d; }
  }
  if (!best && distance(wx, wy, world.station.x, world.station.y) < 80) best = world.station;
  if (best) setTarget(best, best === world.station ? 'Waypoint Anchor (home)' : `${best.name} — ${best.kind}`);
});

input.onAction((action) => {
  if (action === 'restart' && mission.over) restart();
  if (action === 'interact' && playing && !mission.over) interact();
});

function nearestPlanetInRange() {
  let best = null, bestD = Infinity;
  for (const p of world.planets) {
    const d = distance(ship.x, ship.y, p.x, p.y) - p.r;
    if (d < bestD) { best = p; bestD = d; }
  }
  return bestD <= SCAN_RANGE ? best : null;
}

function interact() {
  const nearStation = distance(ship.x, ship.y, world.station.x, world.station.y) < world.station.r + 70;
  if (nearStation) {
    const bought = tradeOreForFuel(mission);
    showBanner(bought > 0
      ? `Anchor exchange: ore traded, tanks now at ${Math.round(mission.fuel)} fuel.`
      : 'Waypoint Anchor: bring ore from the worlds and we will trade it for fuel, 1 ore for 4 fuel.');
    syncLog(dom, mission);
    return;
  }
  const p = nearestPlanetInRange();
  if (p && !p.surveyed && !scanFx) {
    scanFx = { x: p.x, y: p.y, total: 1.6, left: 1.6, planet: p };
    showBanner(`Scanning ${p.name}… hold position inside the ring.`, 1800);
  } else if (p && p.surveyed) {
    showBanner(`${p.name} is already charted. Its discovery is in the log.`);
  }
}

function finishScan() {
  const p = scanFx.planet;
  scanFx = null;
  applyDiscovery(mission, p);
  syncLog(dom, mission);
  showBanner(`Discovery at ${p.name}: ${p.found}`);
  if (mission.surveyedCount === world.planets.length) {
    mission.over = true; mission.won = true;
    endScreen(true);
  }
}

function endScreen(wonGame) {
  playing = false;
  dom.overlay.classList.remove('hidden');
  dom.overlayTitle.textContent = wonGame ? 'THE REACH IS CHARTED' : 'ADRIFT';
  dom.overlayText.textContent = wonGame
    ? `All eight worlds surveyed by sol ${1 + Math.floor(mission.elapsed / 12)}. The Kestrel-Moth returns with ${mission.data} data cores and ${mission.ore} ore aboard — and the Widow's Lantern is still lit. Some mysteries you chart; some you leave burning.`
    : 'Out of fuel and out of drift, the Kestrel-Moth goes quiet between the stars. The Anchor logs your last position and starts the long wait for a rescue tug.';
  dom.overlayBtn.textContent = 'Fly the survey again';
}

function restart() {
  location.search = `?seed=${seed}`;
}

dom.overlayBtn.addEventListener('click', () => {
  if (mission.over) { restart(); return; }
  dom.overlay.classList.add('hidden');
  playing = true;
});

function stageShot(mode) {
  // Deterministic scenes for the maker's screenshots: the same game state a
  // player reaches by flying, arranged so each shot shows a different stage.
  dom.overlay.classList.add('hidden');
  playing = true;
  const [kharis, anvil, ondine, threnody, vesperine] = world.planets;
  // Discoveries are applied in flight order with the clock advanced between
  // them, so the log's sol stamps read like a real voyage.
  if (mode === 'cruise') {
    mission.elapsed = 9; applyDiscovery(mission, kharis);
    mission.elapsed = 25; applyDiscovery(mission, anvil);
    ship.x = 1090; ship.y = 545; ship.vx = 120; ship.vy = 48; ship.angle = 0.35; ship.thrusting = true;
    mission.fuel = 71; mission.elapsed = 38;
    setTarget(threnody, 'Threnody — Ice giant');
  } else if (mode === 'discovery') {
    mission.elapsed = 12; applyDiscovery(mission, kharis);
    mission.elapsed = 30; applyDiscovery(mission, ondine);
    mission.elapsed = 55; applyDiscovery(mission, threnody);
    ship.x = vesperine.x - 95; ship.y = vesperine.y - 40; ship.angle = 0.5;
    mission.fuel = 54; mission.elapsed = 74;
    scanFx = { x: vesperine.x, y: vesperine.y, total: 1.6, left: 0.9, planet: vesperine };
    setTarget(vesperine, 'Vesperine — Jungle world');
    showBanner('Scanning Vesperine… hold position inside the ring.', 60000);
  } else if (mode === 'chart') {
    const sols = [14, 30, 47, 63, 82, 101];
    world.planets.slice(0, 6).forEach((p, i) => { mission.elapsed = sols[i]; applyDiscovery(mission, p); });
    const lantern = world.planets[6];
    ship.x = lantern.x - 190; ship.y = lantern.y + 90; ship.vx = 60; ship.vy = -22; ship.angle = -0.3;
    mission.fuel = 38; mission.elapsed = 128;
    setTarget(lantern, "Widow's Lantern — Gas giant");
  }
  syncLog(dom, mission);
}

let camX = 0, camY = 0;
function updateCamera() {
  camX = Math.max(0, Math.min(world.width - canvas.width, ship.x - canvas.width / 2));
  camY = Math.max(0, Math.min(world.height - canvas.height, ship.y - canvas.height / 2));
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (playing && !mission.over) {
    mission.elapsed += dt;
    const burn = stepShip(ship, input.keys, dt);
    mission.fuel -= burn;
    if (mission.fuel <= 0) {
      mission.fuel = 0;
      ship.thrusting = false;
      if (shipSpeed(ship) < 5 && distance(ship.x, ship.y, world.station.x, world.station.y) > 160) {
        mission.over = true; endScreen(false);
      }
    }
    // Clamp to the chart.
    ship.x = Math.max(20, Math.min(world.width - 20, ship.x));
    ship.y = Math.max(20, Math.min(world.height - 20, ship.y));

    if (scanFx) {
      scanFx.left -= dt;
      const p = scanFx.planet;
      if (distance(ship.x, ship.y, p.x, p.y) - p.r > SCAN_RANGE + 30) {
        scanFx = null;
        showBanner('Scan lost — you drifted out of range.');
      } else if (scanFx.left <= 0) finishScan();
    }
    for (const c of world.caches) {
      if (!c.taken && distance(ship.x, ship.y, c.x, c.y) < c.r + 20) {
        c.taken = true;
        mission.fuel = Math.min(100, mission.fuel + c.fuel);
        logDiscovery(mission, 'Fuel cache', `A drifting cache, stencilled with a smiling moth: +${c.fuel} fuel.`);
        syncLog(dom, mission);
        showBanner(`Fuel cache recovered: +${c.fuel} fuel.`);
      }
    }
    if (bannerTimer > 0) { bannerTimer -= dt; if (bannerTimer <= 0) dom.banner.classList.add('hidden'); }
  }

  updateCamera();
  drawChart(ctx, { camX, camY, w: canvas.width, h: canvas.height }, world, ship, mission, target, scanFx, t);
  drawMinimap(miniCtx, world, ship, target);
  syncHud(dom, mission, world.planets.length);
  requestAnimationFrame(frame);
}

if (shotMode && shotMode !== 'start') stageShot(shotMode);
else {
  dom.overlayText.textContent = 'The Veil Reach: eight worlds, one small ship, and a fuel gauge that does not forgive. Burn to leave Waypoint Anchor, drift the long dark between worlds, scan each planet up close, and trade the ore you find for the fuel to go further. Survey all eight to win — run dry out in the black and the survey ends.';
}
syncLog(dom, mission);
updateCamera();
requestAnimationFrame(frame);

// A handle for the maker's own play-tests and screenshot runs.
window.__driftSurvey = { world, ship, mission, setTarget };
