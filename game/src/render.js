// render.js — everything the player sees: the star chart on the main canvas,
// the full-chart minimap, and the HUD / log panels in the page. All art is
// drawn with canvas paths at run time; there are no image assets.

function circle(ctx, x, y, r) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
}

function drawPlanetBody(ctx, p, t) {
  const { x, y, r } = p;
  const grad = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.15, x, y, r);
  grad.addColorStop(0, '#ffffff55');
  grad.addColorStop(0.25, p.hue);
  grad.addColorStop(1, '#0a1220');
  ctx.fillStyle = p.hue;
  circle(ctx, x, y, r); ctx.fill();
  ctx.fillStyle = grad;
  circle(ctx, x, y, r); ctx.fill();

  ctx.save();
  circle(ctx, x, y, r); ctx.clip();
  if (p.kind === 'Gas giant' || p.kind === 'Ice giant') {
    ctx.globalAlpha = 0.35; ctx.fillStyle = '#ffffff';
    for (let i = -2; i <= 2; i++) ctx.fillRect(x - r, y + i * r * 0.34 - 3, r * 2, 6);
    ctx.globalAlpha = 1;
    if (p.kind === 'Gas giant') { ctx.fillStyle = '#ff9d5c'; circle(ctx, x + r * 0.3, y + r * 0.2, r * 0.22); ctx.fill(); }
  } else if (p.kind === 'Ocean world') {
    ctx.globalAlpha = 0.4; ctx.strokeStyle = '#dff4ff'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.arc(x - r * 0.3 + i * 8, y - r * 0.3 + i * r * 0.3, r * 0.32, 0.4, 2.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  } else if (p.kind === 'Jungle world') {
    ctx.globalAlpha = 0.45; ctx.fillStyle = '#0d5c2e';
    circle(ctx, x - r * 0.3, y + r * 0.1, r * 0.34); ctx.fill();
    circle(ctx, x + r * 0.35, y - r * 0.25, r * 0.28); ctx.fill();
    ctx.globalAlpha = 1;
  } else if (p.kind === 'Ember world') {
    ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 2; ctx.globalAlpha = 0.8;
    ctx.beginPath();
    ctx.moveTo(x - r * 0.6, y + r * 0.2); ctx.lineTo(x - r * 0.1, y - r * 0.05); ctx.lineTo(x + r * 0.3, y + r * 0.35); ctx.lineTo(x + r * 0.62, y + r * 0.1);
    ctx.stroke(); ctx.globalAlpha = 1;
  } else if (p.kind === 'Dark world') {
    const sheen = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    sheen.addColorStop(0, 'rgba(255,255,255,0.55)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0.02)');
    sheen.addColorStop(1, 'rgba(255,255,255,0.3)');
    ctx.fillStyle = sheen; circle(ctx, x, y, r); ctx.fill();
  }
  ctx.restore();

  if (p.kind === 'Gas giant') {
    ctx.strokeStyle = 'rgba(230,200,140,0.75)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(x, y, r * 1.45, r * 0.42, -0.35, 0, Math.PI * 2); ctx.stroke();
  }
  if (p.surveyed) {
    ctx.strokeStyle = '#7be0a3'; ctx.lineWidth = 2.5;
    circle(ctx, x, y, r + 6); ctx.stroke();
  }
}

function drawStation(ctx, s, t) {
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(t * 0.15);
  ctx.strokeStyle = '#ffc857'; ctx.lineWidth = 3;
  ctx.strokeRect(-s.r, -10, s.r * 2, 20);
  ctx.beginPath(); ctx.moveTo(-s.r - 12, 0); ctx.lineTo(s.r + 12, 0); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#ffe1a1';
  circle(ctx, s.x, s.y, 6); ctx.fill();
}

function drawShip(ctx, ship, t) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 10 + Math.sin(t * 40) * 4 + (ship.boosting ? 8 : 0);
    ctx.fillStyle = ship.boosting ? '#7fd4ff' : '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 5); ctx.lineTo(-12 - flick, 0); ctx.lineTo(-12, -5);
    ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#e8f4ff';
  ctx.beginPath();
  ctx.moveTo(16, 0); ctx.lineTo(-10, 9); ctx.lineTo(-5, 0); ctx.lineTo(-10, -9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3f8fd2';
  circle(ctx, 4, 0, 3.4); ctx.fill();
  ctx.restore();
}

export function drawChart(ctx, view, world, ship, mission, target, scanFx, t) {
  const { camX, camY, w, h } = view;
  ctx.fillStyle = '#04070f';
  ctx.fillRect(0, 0, w, h);
  ctx.save();
  ctx.translate(-camX, -camY);

  for (const s of world.stars) {
    ctx.globalAlpha = 0.45 + 0.35 * Math.sin(t * 1.7 + s.tw);
    ctx.fillStyle = '#cfe6ff';
    circle(ctx, s.x, s.y, s.r); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(90,130,170,0.18)';
  ctx.strokeRect(0, 0, world.width, world.height);

  if (target) {
    ctx.strokeStyle = 'rgba(255,200,87,0.8)';
    ctx.setLineDash([8, 7]);
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(ship.x, ship.y); ctx.lineTo(target.x, target.y); ctx.stroke();
    ctx.setLineDash([]);
    circle(ctx, target.x, target.y, target.r + 14); ctx.stroke();
  }

  for (const c of world.caches) {
    if (c.taken) continue;
    ctx.fillStyle = '#ffd23f';
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14); ctx.restore();
    ctx.fillStyle = '#0b1524'; ctx.font = 'bold 10px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('F', c.x, c.y + 3.5);
  }

  drawStation(ctx, world.station, t);
  for (const p of world.planets) drawPlanetBody(ctx, p, t);

  if (scanFx) {
    const k = 1 - scanFx.left / scanFx.total;
    ctx.strokeStyle = `rgba(123,224,163,${1 - k})`;
    ctx.lineWidth = 3;
    circle(ctx, scanFx.x, scanFx.y, 20 + k * 110); ctx.stroke();
  }

  drawShip(ctx, ship, t);

  ctx.font = '600 13px "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  const label = (x, y, text, color) => {
    ctx.fillStyle = 'rgba(3,8,16,0.65)';
    const wText = ctx.measureText(text).width;
    ctx.fillRect(x - wText / 2 - 5, y - 11, wText + 10, 16);
    ctx.fillStyle = color; ctx.fillText(text, x, y + 1);
  };
  label(world.station.x, world.station.y - world.station.r - 12, 'WAYPOINT ANCHOR', '#ffc857');
  for (const p of world.planets) {
    label(p.x, p.y - p.r - 12, p.surveyed ? `${p.name} ✓` : p.name, p.surveyed ? '#7be0a3' : '#dceeff');
  }
  ctx.restore();
}

export function drawMinimap(ctx, world, ship, target) {
  const w = ctx.canvas.width, h = ctx.canvas.height;
  const sx = w / world.width, sy = h / world.height;
  ctx.fillStyle = '#04070f'; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = '#ffc857';
  circle(ctx, world.station.x * sx, world.station.y * sy, 3.5); ctx.fill();
  for (const p of world.planets) {
    ctx.fillStyle = p.surveyed ? '#7be0a3' : p.hue;
    circle(ctx, p.x * sx, p.y * sy, Math.max(3, p.r * sx)); ctx.fill();
  }
  if (target) {
    ctx.strokeStyle = 'rgba(255,200,87,0.9)';
    ctx.beginPath(); ctx.moveTo(ship.x * sx, ship.y * sy); ctx.lineTo(target.x * sx, target.y * sy); ctx.stroke();
  }
  ctx.fillStyle = '#ffffff';
  ctx.save();
  ctx.translate(ship.x * sx, ship.y * sy); ctx.rotate(ship.angle);
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-4, 3.5); ctx.lineTo(-4, -3.5); ctx.closePath(); ctx.fill();
  ctx.restore();
}

export function syncHud(dom, mission, surveyedTotal) {
  dom.fuelFill.style.width = `${Math.max(0, mission.fuel)}%`;
  dom.fuelFill.style.background = mission.fuel < 25 ? '#ff7a7a' : '';
  dom.fuelNum.textContent = String(Math.max(0, Math.round(mission.fuel)));
  dom.oreNum.textContent = String(mission.ore);
  dom.dataNum.textContent = String(mission.data);
  dom.surveyNum.textContent = `${mission.surveyedCount} / ${surveyedTotal}`;
  dom.solNum.textContent = String(1 + Math.floor(mission.elapsed / 12));
}

export function syncLog(dom, mission) {
  dom.logList.innerHTML = '';
  for (const entry of mission.log) {
    const li = document.createElement('li');
    const b = document.createElement('b');
    b.textContent = entry.title;
    const span = document.createElement('span');
    span.className = 'sol';
    span.textContent = ` · sol ${entry.sol}`;
    li.append(b, span, document.createElement('br'), document.createTextNode(entry.text));
    dom.logList.append(li);
  }
}
