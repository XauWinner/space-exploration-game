// Rendering: everything the player sees, drawn on one canvas.
// Star map, planet surfaces, the ship and rover, the HUD, the panels and
// every screen. No images are loaded: planets, terrain and the ship are all
// drawn from the site palettes in planets.js, so every place reads as itself.

import { VIEW, MAP, PALETTE, FONT, FONT_MONO, SURFACE, ROVER } from './config.js';
import { mulberry32, clamp } from './random.js';
import { SITES, SYSTEMS } from './planets.js';
import { scanRange } from './scan.js';
import { UPGRADES } from './upgrades.js';
import { MARKET } from './config.js';

/** Bottom action bar: fixed rectangles main.js hit-tests against clicks. */
export const HUD_BUTTONS = [
  { id: 'scan', label: 'SCAN [Space]', x: 20, y: 664, w: 150, h: 40 },
  { id: 'land', label: 'LAND [L]', x: 180, y: 664, w: 150, h: 40 },
  { id: 'trade', label: 'TRADE', x: 340, y: 664, w: 110, h: 40 },
  { id: 'upgrades', label: 'UPGRADES', x: 460, y: 664, w: 130, h: 40 },
  { id: 'log', label: 'LOG', x: 600, y: 664, w: 90, h: 40 },
  { id: 'pause', label: 'PAUSE [P]', x: 700, y: 664, w: 120, h: 40 },
  { id: 'mute', label: 'SOUND: ON', x: 830, y: 664, w: 130, h: 40 },
];

/** Trade panel buttons, relative to the panel drawn by drawTradePanel. */
export function tradeButtons() {
  return [
    { id: 'buy-fuel', label: 'BUY 25 FUEL — 50cr', x: 430, y: 300, w: 220, h: 34 },
    { id: 'buy-energy', label: 'BUY 25 ENERGY — 25cr', x: 660, y: 300, w: 220, h: 34 },
    { id: 'buy-oxygen', label: 'BUY 25 OXYGEN — 25cr', x: 430, y: 344, w: 220, h: 34 },
    { id: 'buy-repair', label: 'REPAIR 25 HULL — 50cr', x: 660, y: 344, w: 220, h: 34 },
    { id: 'sell', label: 'SELL ALL CARGO', x: 430, y: 388, w: 450, h: 34 },
    { id: 'close', label: 'CLOSE [Esc]', x: 430, y: 432, w: 450, h: 34 },
  ];
}

/** Upgrade panel buttons: one buy button per upgrade line, on the right. */
export function upgradeButtons(levels) {
  return UPGRADES.map((def, i) => ({
    id: `upgrade-${def.id}`,
    label: (levels[def.id] || 0) >= def.levels.length
      ? 'MAXED'
      : `BUY — ${def.levels[levels[def.id] || 0].cost}cr`,
    x: 700, y: 236 + i * 62, w: 180, h: 44,
  })).concat([{ id: 'close', label: 'CLOSE [Esc]', x: 400, y: 556, w: 480, h: 36 }]);
}

/** Log panel tabs and close button. */
export function logButtons() {
  const tabs = ['all', 'planets', 'lifeforms', 'minerals', 'artifacts'];
  return tabs.map((tab, i) => ({
    id: `tab-${tab}`, label: tab.toUpperCase(), x: 330 + i * 118, y: 142, w: 108, h: 30,
  })).concat([{ id: 'close', label: 'CLOSE [Esc]', x: 330, y: 640, w: 620, h: 34 }]);
}

/** Seeded starfield, generated once: 240 stars + 5 nebula blobs. */
const starRng = mulberry32(20261204);
const STARS = [];
for (let i = 0; i < 240; i++) {
  STARS.push({
    x: starRng() * MAP.width, y: starRng() * MAP.height,
    r: 0.6 + starRng() * 1.8, a: 0.25 + starRng() * 0.75, tw: starRng() * Math.PI * 2,
  });
}
const NEBULAE = [];
for (let i = 0; i < 6; i++) {
  NEBULAE.push({
    x: starRng() * MAP.width, y: starRng() * MAP.height,
    r: 260 + starRng() * 320,
    color: ['#1b2a6b', '#5b2a6b', '#0e4a4a', '#3d1f66'][i % 4],
  });
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, alpha) {
  ctx.fillStyle = `rgba(13, 21, 38, ${alpha === undefined ? 0.92 : alpha})`;
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.stroke();
}

function text(ctx, str, x, y, size, color, align, font) {
  ctx.fillStyle = color || PALETTE.text;
  ctx.font = `${size}px ${font || FONT}`;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

function bar(ctx, x, y, w, h, frac, color, label, valueText) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  const f = clamp(frac, 0, 1);
  ctx.fillStyle = f < 0.22 ? PALETTE.red : color;
  if (f > 0) {
    roundRect(ctx, x + 1, y + 1, Math.max(4, (w - 2) * f), h - 2, 3);
    ctx.fill();
  }
  // Labels sit half on the fill, half off it: stroke them dark, fill light.
  ctx.font = `11px ${FONT_MONO}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#04060f';
  ctx.strokeText(label, x + 6, y + h / 2 + 0.5);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(label, x + 6, y + h / 2 + 0.5);
  ctx.textAlign = 'right';
  ctx.strokeText(valueText, x + w - 6, y + h / 2 + 0.5);
  ctx.fillStyle = PALETTE.text;
  ctx.fillText(valueText, x + w - 6, y + h / 2 + 0.5);
}

export function drawButton(ctx, b, enabled, active) {
  ctx.fillStyle = active ? PALETTE.accent : enabled ? '#1a2742' : '#141a28';
  ctx.strokeStyle = active ? PALETTE.accent : PALETTE.panelEdge;
  ctx.lineWidth = 1.5;
  roundRect(ctx, b.x, b.y, b.w, b.h, 8);
  ctx.fill();
  ctx.stroke();
  text(ctx, b.label, b.x + b.w / 2, b.y + b.h / 2 + 0.5, 13, active ? '#04060f' : enabled ? PALETTE.text : PALETTE.muted, 'center', FONT_MONO);
}

/** Label anchor for a site: centred on the site, clamped inside the frame,
 *  and flipped above the site when it would run off the bottom edge (a label
 *  under a planet near the action bar is invisible). Returns the label's
 *  screen-centre x, its offset from the site centre, and the sub-label's
 *  offset; null when the site itself is off-frame and needs no label. */
function labelAnchor(site, lw, camX, camY) {
  const screenX = site.x - (camX || 0);
  const screenY = site.y - (camY || 0);
  if (screenX < -site.radius || screenX > VIEW.width + site.radius
    || screenY < -site.radius || screenY > VIEW.height + site.radius) return null;
  const cx = clamp(screenX, lw / 2 + 4, VIEW.width - lw / 2 - 4);
  const flip = screenY + site.radius + 28 > VIEW.height - 4 && screenY - site.radius - 28 >= 72;
  const ly = flip ? -site.radius - 18 : site.radius + 18;
  return { cx, lx: cx - screenX, ly, sub: flip ? ly - 20 : ly + 20 };
}

/** One planet, drawn from its palette: sphere, bands, craters, ring, glow. */
export function drawPlanet(ctx, site, time, discovered, scanned, camX, camY) {
  const c = site.colors;
  ctx.save();
  ctx.translate(site.x, site.y);
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(0, 0, site.radius * 0.6, 0, 0, site.radius * 1.5);
  glow.addColorStop(0, c.glow + '55');
  glow.addColorStop(1, c.glow + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius * 1.5, 0, Math.PI * 2);
  ctx.fill();
  // Body.
  const body = ctx.createRadialGradient(-site.radius * 0.35, -site.radius * 0.35, site.radius * 0.1, 0, 0, site.radius);
  body.addColorStop(0, c.land);
  body.addColorStop(0.55, c.base);
  body.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks, seeded per planet so each world keeps its face.
  const rng = mulberry32(site.seed * 7919 + 13);
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
  ctx.clip();
  for (let i = 0; i < 7; i++) {
    const a = rng() * Math.PI * 2;
    const d = rng() * site.radius * 0.7;
    const r = site.radius * (0.12 + rng() * 0.3);
    ctx.fillStyle = rng() > 0.5 ? c.sea + 'aa' : c.atmo + '66';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * d, Math.sin(a) * d, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Banding on the big worlds.
  if (site.radius >= 60) {
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = i % 2 === 0 ? c.atmo + '44' : c.sea + '33';
      ctx.fillRect(-site.radius, i * site.radius * 0.32, site.radius * 2, site.radius * 0.14);
    }
  }
  // Terminator shadow.
  ctx.fillStyle = 'rgba(2,4,10,0.35)';
  ctx.beginPath();
  ctx.arc(site.radius * 0.25, site.radius * 0.2, site.radius * 0.95, -0.6, Math.PI * 0.9);
  ctx.fill();
  ctx.restore();
  // Ring on the gas giant and the dead moon.
  if (site.id === 'stormspire' || site.id === 'hollowmoon') {
    ctx.strokeStyle = c.atmo + '88';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, site.radius * 1.7, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Undiscovered: dim + question mark; discovered: name tag.
  if (!discovered) {
    ctx.fillStyle = 'rgba(4,6,15,0.55)';
    ctx.beginPath();
    ctx.arc(0, 0, site.radius, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '?', 0, 1, 30, PALETTE.muted, 'center', FONT_MONO);
  } else {
    ctx.fillStyle = 'rgba(4,6,15,0.72)';
    const label = site.kind === 'station' ? `⬡ ${site.name}` : site.name;
    ctx.font = `12px ${FONT_MONO}`;
    const lw = ctx.measureText(label).width + 16;
    const anchor = labelAnchor(site, lw, camX, camY);
    if (anchor) {
      roundRect(ctx, anchor.lx - lw / 2, anchor.ly - 10, lw, 20, 5);
      ctx.fill();
      text(ctx, label, anchor.lx, anchor.ly, 12, scanned ? PALETTE.text : PALETTE.muted, 'center', FONT_MONO);
      if (site.yields.artifact && !site.artifactTaken) {
        text(ctx, '◆ ECHO HERE', anchor.lx, anchor.sub, 11, PALETTE.gold, 'center', FONT_MONO);
      }
    }
  }
  ctx.restore();
}

/** The survey ship Kestrel: a dart silhouette with a gold stripe, drawn at angle. */
export function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  // Engine trail.
  for (const p of ship.trail) {
    ctx.fillStyle = `rgba(79,216,255,${(p.life * 0.5).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(p.x - ship.x, p.y - ship.y, 3 + p.life * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flick = 14 + Math.sin(time * 40) * 5;
    ctx.fillStyle = ship.boosting ? '#ffd76a' : '#4fd8ff';
    ctx.beginPath();
    ctx.moveTo(-12, 5);
    ctx.lineTo(-12 - flick, 0);
    ctx.lineTo(-12, -5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-10, 10);
  ctx.lineTo(-6, 0);
  ctx.lineTo(-10, -10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.gold;
  ctx.fillRect(-2, -2, 10, 4);
  ctx.fillStyle = '#2b3d63';
  ctx.beginPath();
  ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** Draw the star map: nebulae, stars, system zones, lock walls, sites, ship. */
export function drawMap(ctx, state, time) {
  const { ship, scanner } = state;
  // Deep space.
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, PALETTE.space1);
  bg.addColorStop(1, PALETTE.space0);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const camX = clamp(ship.x - VIEW.width / 2, 0, MAP.width - VIEW.width);
  const camY = clamp(ship.y - VIEW.height / 2, 0, MAP.height - VIEW.height);
  ctx.save();
  ctx.translate(-camX, -camY);
  for (const n of NEBULAE) {
    const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    g.addColorStop(0, n.color + '30');
    g.addColorStop(1, n.color + '00');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(n.x, n.y, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const s of STARS) {
    const tw = 0.6 + 0.4 * Math.sin(time * 1.5 + s.tw);
    ctx.fillStyle = `rgba(232,240,255,${(s.a * tw).toFixed(2)})`;
    ctx.fillRect(s.x, s.y, s.r, s.r);
  }
  // System zones.
  for (const sys of SYSTEMS) {
    const open = state.discoveries >= sys.needs;
    ctx.strokeStyle = open ? sys.color + '55' : sys.color + '22';
    ctx.setLineDash([10, 8]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sys.cx, sys.cy, sys.radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, sys.name, sys.cx, sys.cy - sys.radius - 14, 13, open ? sys.color : PALETTE.muted, 'center', FONT_MONO);
    if (!open) {
      text(ctx, `LOCKED — ${sys.needs} DISCOVERIES TO OPEN`, sys.cx, sys.cy - sys.radius + 8, 11, PALETTE.muted, 'center', FONT_MONO);
    }
  }
  // Scanner range ring.
  ctx.strokeStyle = 'rgba(79,216,255,0.18)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(ship.x, ship.y, scanRange(state.upgrades), 0, Math.PI * 2);
  ctx.stroke();
  // Waypoint line.
  if (ship.waypoint) {
    ctx.strokeStyle = PALETTE.accent;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(ship.x, ship.y);
    ctx.lineTo(ship.waypoint.x, ship.waypoint.y);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.accent;
    ctx.beginPath();
    ctx.arc(ship.waypoint.x, ship.waypoint.y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Sites.
  for (const site of SITES) {
    const discovered = state.knownIds.has(site.id);
    const sys = SYSTEMS.find((s) => s.id === site.system);
    const inOpenSystem = state.discoveries >= sys.needs;
    if (!inOpenSystem) {
      // Locked systems show only a dim marker, not the worlds.
      ctx.fillStyle = 'rgba(147,163,196,0.25)';
      ctx.beginPath();
      ctx.arc(site.x, site.y, 4, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    if (site.kind === 'station') {
      drawStation(ctx, site, time, discovered, camX, camY);
    } else if (site.kind === 'beacon') {
      drawBeacon(ctx, site, time, discovered, camX, camY);
    } else {
      drawPlanet(ctx, site, time, discovered, state.scannedIds.has(site.id), camX, camY);
    }
  }
  // Scan pulse.
  if (scanner.pulse) {
    ctx.strokeStyle = `rgba(79,216,255,${(1 - scanner.pulse.radius / scanner.pulse.maxRadius).toFixed(2)})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(scanner.pulse.x, scanner.pulse.y, scanner.pulse.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  drawShip(ctx, ship, time);
  ctx.restore();
  // Map edge hint.
  text(ctx, 'WASD / ARROWS — THRUST    SHIFT — BOOST    CLICK MAP — AUTOPILOT', 20, 648, 12, PALETTE.muted, 'left', FONT_MONO);
}

function drawStation(ctx, site, time, discovered, camX, camY) {
  ctx.save();
  ctx.translate(site.x, site.y);
  ctx.rotate(Math.sin(time * 0.4) * 0.05);
  ctx.strokeStyle = site.colors.atmo;
  ctx.lineWidth = 3;
  ctx.strokeRect(-26, -10, 52, 20);
  ctx.fillStyle = '#c8ccd4';
  ctx.fillRect(-26, -10, 52, 20);
  ctx.fillStyle = '#2b3d63';
  ctx.fillRect(-8, -18, 16, 36);
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const label = `⬡ ${site.name}`;
  ctx.font = `12px ${FONT_MONO}`;
  const lw = ctx.measureText(label).width + 16;
  const anchor = labelAnchor(site, lw, camX, camY);
  if (anchor) {
    const ax = anchor.cx + (camX || 0);
    ctx.fillStyle = 'rgba(4,6,15,0.72)';
    roundRect(ctx, ax - lw / 2, site.y + anchor.ly - 10, lw, 20, 5);
    ctx.fill();
    text(ctx, label, ax, site.y + anchor.ly, 12, PALETTE.text, 'center', FONT_MONO);
    text(ctx, 'TRADE + UPGRADES', ax, site.y + anchor.sub, 10, PALETTE.gold, 'center', FONT_MONO);
  }
}

function drawBeacon(ctx, site, time, discovered, camX, camY) {
  ctx.save();
  ctx.translate(site.x, site.y);
  const pulse = 0.6 + 0.4 * Math.sin(time * 2.2);
  const glow = ctx.createRadialGradient(0, 0, 6, 0, 0, 90 + pulse * 30);
  glow.addColorStop(0, `rgba(255,215,106,${(0.5 * pulse).toFixed(2)})`);
  glow.addColorStop(1, 'rgba(255,215,106,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, 120, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(22, 10);
  ctx.lineTo(-22, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = PALETTE.gold;
  ctx.beginPath();
  ctx.arc(0, 0, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  const label = '◆ THE BEACON';
  ctx.font = `12px ${FONT_MONO}`;
  const lw = ctx.measureText(label).width + 16;
  const anchor = labelAnchor(site, lw, camX, camY);
  if (anchor) {
    const ax = anchor.cx + (camX || 0);
    ctx.fillStyle = 'rgba(4,6,15,0.72)';
    roundRect(ctx, ax - lw / 2, site.y + anchor.ly - 10, lw, 20, 5);
    ctx.fill();
    text(ctx, label, ax, site.y + anchor.ly, 12, PALETTE.gold, 'center', FONT_MONO);
  }
}

/** Planet surface view: sky, terrain, rover, collectibles, hazards. */
/** Planet surface view: sky, mid-ground, terrain, rover, collectibles, hazards.
 *  The camera is zoomed (SURFACE.zoom) and follows the rover, so the rover
 *  fills the frame instead of a thin strip of ground under a big empty sky;
 *  a parallax ridge and mesas give the view depth. */
export function drawSurface(ctx, state, time) {
  const site = state.surface.site;
  const rover = state.surface.rover;
  const c = site.colors;
  const surf = site.surface;
  const Z = SURFACE.zoom;
  const vw = VIEW.width / Z;
  const camX = clamp(rover.x - vw / 2, 0, SURFACE.width - vw);
  const camY = rover.y - 520 / Z; // the rover sits at screen y 520
  // Sky.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, surf.sky);
  sky.addColorStop(0.7, c.base + '44');
  sky.addColorStop(1, surf.ground);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // Stars in the thin sky.
  const rng = mulberry32(site.seed * 31 + 7);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = `rgba(232,240,255,${(0.2 + rng() * 0.5).toFixed(2)})`;
    ctx.fillRect(rng() * VIEW.width, rng() * 300, 2, 2);
  }
  // Distant planet in the sky.
  ctx.fillStyle = c.atmo + '66';
  ctx.beginPath();
  ctx.arc(VIEW.width - 220, 110, 54, 0, Math.PI * 2);
  ctx.fill();
  // Mid-ground: a distant ridge and flat-topped mesas, parallax 0.45, so the
  // surface reads as deep ground instead of a flat strip. They sit behind the
  // foreground terrain, which covers everything below its own top edge.
  const parX = camX * 0.45;
  const ridgeRng = mulberry32(site.seed * 57 + 5);
  const ridgePts = [];
  for (let px = -700; px <= 3600; px += 130) ridgePts.push([px - parX, 290 + ridgeRng() * 60]);
  ctx.fillStyle = surf.groundDark;
  ctx.beginPath();
  ctx.moveTo(ridgePts[0][0], ridgePts[0][1]);
  for (const [x, y] of ridgePts) ctx.lineTo(x, y);
  ctx.lineTo(ridgePts[ridgePts.length - 1][0], VIEW.height);
  ctx.lineTo(ridgePts[0][0], VIEW.height);
  ctx.closePath();
  ctx.fill();
  const mesaRng = mulberry32(site.seed * 91 + 11);
  ctx.fillStyle = surf.ground;
  for (let i = 0; i < 3; i++) {
    const mx = mesaRng() * 3000 - parX;
    const mw = 140 + mesaRng() * 90;
    const my = 280 + mesaRng() * 40;
    ctx.beginPath();
    ctx.moveTo(mx - mw / 2, VIEW.height);
    ctx.lineTo(mx - mw / 2 + 18, my);
    ctx.lineTo(mx + mw / 2 - 18, my);
    ctx.lineTo(mx + mw / 2, VIEW.height);
    ctx.closePath();
    ctx.fill();
  }
  // World layer, zoomed.
  ctx.save();
  ctx.scale(Z, Z);
  ctx.translate(-camX, -camY);
  // Terrain: rolling ground with seeded hills. The fill runs past the bottom
  // of the world so the zoomed camera never shows sky below the ground.
  ctx.fillStyle = surf.ground;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE.height + 120);
  const trng = mulberry32(site.seed * 101 + 3);
  const hills = [];
  for (let x = 0; x <= SURFACE.width; x += 110) hills.push(40 + trng() * 60);
  for (let x = 0; x <= SURFACE.width; x += 110) {
    ctx.lineTo(x, SURFACE.height - 150 - hills[x / 110]);
  }
  ctx.lineTo(SURFACE.width, SURFACE.height + 120);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = surf.groundDark;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE.height + 120);
  for (let x = 0; x <= SURFACE.width; x += 110) {
    ctx.lineTo(x, SURFACE.height - 60 - hills[x / 110] * 0.4);
  }
  ctx.lineTo(SURFACE.width, SURFACE.height + 120);
  ctx.closePath();
  ctx.fill();
  // Hazard zones.
  for (const hz of state.surface.hazards) {
    const flick = 0.5 + 0.3 * Math.sin(time * 6 + hz.x);
    ctx.fillStyle = hz.kind === 'lava' ? `rgba(255,90,40,${flick.toFixed(2)})` : `rgba(200,140,255,${flick.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(hz.x, SURFACE.height - 90, hz.r, 26, 0, 0, Math.PI * 2);
    ctx.fill();
    // Hazard label, clamped inside the frame: a hazard near the edge would
    // otherwise draw its warning half off-screen.
    const hzScreenX = clamp((hz.x - camX) * Z, 70, VIEW.width - 70);
    text(ctx, hz.kind === 'lava' ? '▲ LAVA' : '◌ SPORES', hzScreenX / Z + camX, SURFACE.height - 130, 11, '#ffb454', 'center', FONT_MONO);
  }
  // Collectible nodes.
  let nearNode = false;
  for (const node of state.surface.nodes) {
    if (node.taken) continue;
    const bob = Math.sin(time * 3 + node.x) * 3;
    if (node.kind === 'mineral') {
      ctx.fillStyle = '#9ecfff';
      ctx.beginPath();
      ctx.moveTo(node.x, node.y + bob - 12);
      ctx.lineTo(node.x + 8, node.y + bob + 6);
      ctx.lineTo(node.x - 8, node.y + bob + 6);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'rare') {
      ctx.fillStyle = PALETTE.violet;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y + bob - 16);
      ctx.lineTo(node.x + 9, node.y + bob);
      ctx.lineTo(node.x, node.y + bob + 12);
      ctx.lineTo(node.x - 9, node.y + bob);
      ctx.closePath();
      ctx.fill();
    } else if (node.kind === 'lifeform') {
      ctx.fillStyle = PALETTE.green;
      ctx.beginPath();
      ctx.arc(node.x, node.y + bob, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0d2b1e';
      ctx.beginPath();
      ctx.arc(node.x - 3, node.y + bob - 2, 2, 0, Math.PI * 2);
      ctx.arc(node.x + 3, node.y + bob - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    } else if (node.kind === 'artifact') {
      const pulse = 0.6 + 0.4 * Math.sin(time * 2.5);
      ctx.fillStyle = `rgba(255,215,106,${pulse.toFixed(2)})`;
      ctx.beginPath();
      ctx.moveTo(node.x, node.y + bob - 18);
      ctx.lineTo(node.x + 10, node.y + bob);
      ctx.lineTo(node.x, node.y + bob + 14);
      ctx.lineTo(node.x - 10, node.y + bob);
      ctx.closePath();
      ctx.fill();
      // Artifact label, clamped inside the frame like the hazard warnings.
      const artScreenX = clamp((node.x - camX) * Z, 70, VIEW.width - 70);
      text(ctx, '◆ ANCIENT ECHO', artScreenX / Z + camX, node.y + bob - 30, 11, PALETTE.gold, 'center', FONT_MONO);
    }
    // The collect hint is drawn once, above the rover — not per node, and
    // never down by the footer hint. Same radius the game actually collects at.
    const d = Math.hypot(rover.x - node.x, rover.y - node.y);
    if (d < ROVER.collectRadius) nearNode = true;
  }
  // The rover.
  ctx.save();
  ctx.translate(rover.x, rover.y);
  ctx.rotate(rover.angle * 0.12);
  ctx.fillStyle = '#dfe8ff';
  roundRect(ctx, -18, -10, 36, 16, 5);
  ctx.fill();
  ctx.fillStyle = PALETTE.accent;
  ctx.fillRect(6, -14, 10, 8);
  ctx.fillStyle = '#2b3d63';
  ctx.beginPath();
  ctx.arc(-10, 8, 5, 0, Math.PI * 2);
  ctx.arc(10, 8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.restore();
  // [E] COLLECT hint above the rover (screen space, away from the footer).
  if (nearNode) {
    ctx.font = `12px ${FONT_MONO}`;
    const hw = ctx.measureText('[E] COLLECT').width + 16;
    const sx = clamp((rover.x - camX) * Z, hw / 2 + 4, VIEW.width - hw / 2 - 4);
    const sy = 520 - 66;
    ctx.fillStyle = 'rgba(4,6,15,0.72)';
    roundRect(ctx, sx - hw / 2, sy - 10, hw, 20, 5);
    ctx.fill();
    text(ctx, '[E] COLLECT', sx, sy, 12, PALETTE.text, 'center', FONT_MONO);
  }
  // Surface header + oxygen warning (below the HUD top bar).
  panel(ctx, 16, 76, 560, 54, 0.85);
  text(ctx, `◈ ${site.name.toUpperCase()} — SURFACE`, 30, 94, 15, PALETTE.text, 'left', FONT_MONO);
  text(ctx, site.tagline, 30, 116, 12, PALETTE.muted, 'left');
  if (surf.hazard !== 'none') {
    text(ctx, `⚠ ${surf.hazardName}`, 600, 102, 12, '#ffb454', 'left', FONT_MONO);
  }
  text(ctx, 'L / [Esc] — RETURN TO SHIP', 1264, 102, 12, PALETTE.muted, 'right', FONT_MONO);
  text(ctx, 'WASD — DRIVE    E — COLLECT', 20, 648, 12, PALETTE.muted, 'left', FONT_MONO);
}

/** Top HUD: resource bars, credits, cargo, artifacts, mission, clock.
 *  On a surface the mission strip is hidden (the surface header owns that row). */
export function drawHUD(ctx, state, surfaceMode) {
  const res = state.resources;
  panel(ctx, 12, 10, 1256, 58, 0.88);
  bar(ctx, 24, 24, 170, 18, res.fuel / 100, '#4fd8ff', 'FUEL', `${Math.floor(res.fuel)}`);
  bar(ctx, 204, 24, 170, 18, res.energy / 100, '#ffd76a', 'ENERGY', `${Math.floor(res.energy)}`);
  bar(ctx, 384, 24, 170, 18, res.oxygen / 100, '#7ce38b', 'OXYGEN', `${Math.floor(res.oxygen)}`);
  bar(ctx, 564, 24, 170, 18, res.hull / 100, '#ff8a7a', 'HULL', `${Math.floor(res.hull)}`);
  text(ctx, `◈ ${res.credits} cr`, 760, 33, 16, PALETTE.gold, 'left', FONT_MONO);
  text(ctx, `▣ CARGO ${res.cargo}/${state.cargoCap}`, 880, 33, 13, PALETTE.text, 'left', FONT_MONO);
  text(ctx, `◆ ECHOES ${res.artifacts}/3`, 1020, 33, 13, PALETTE.gold, 'left', FONT_MONO);
  text(ctx, `DISC ${state.discoveries}`, 1140, 33, 13, PALETTE.accent, 'left', FONT_MONO);
  // Mission strip (map view only — the surface header owns that row).
  if (!surfaceMode) {
    const mission = state.mission;
    panel(ctx, 12, 76, 360, 62, 0.85);
    if (mission) {
      text(ctx, `MISSION ${state.missionIndex + 1}/7 — ${mission.title.toUpperCase()}`, 24, 94, 12, PALETTE.accent, 'left', FONT_MONO);
      text(ctx, mission.brief, 24, 116, 12, PALETTE.text, 'left');
    } else {
      text(ctx, 'ALL MISSIONS COMPLETE — THE BEACON AWAITS', 24, 105, 12, PALETTE.gold, 'left', FONT_MONO);
    }
  }
  // Action bar.
  for (const b of HUD_BUTTONS) {
    const label = b.id === 'mute' ? (state.muted ? 'SOUND: OFF' : 'SOUND: ON')
      : b.id === 'land' ? (state.view === 'surface' ? 'LAUNCH [L]' : 'LAND [L]')
      : b.label;
    const enabled = b.id !== 'land' || state.view === 'surface' || state.nearInteractable;
    drawButton(ctx, { ...b, label }, enabled, b.id === 'land' && (state.view === 'surface' || state.nearInteractable));
  }
  // Latest finds ticker (map view): the log's newest entries, always visible.
  if (!surfaceMode && state.log.entries.length > 0) {
    const recent = state.log.entries.slice(0, 2);
    panel(ctx, 980, 592, 288, 62, 0.85);
    text(ctx, 'LATEST FINDS', 994, 606, 11, PALETTE.accent, 'left', FONT_MONO);
    recent.forEach((e, i) => {
      text(ctx, `◆ ${e.title}`, 994, 626 + i * 16, 11, PALETTE.text, 'left', FONT_MONO);
    });
  }
}

/** Discovery toasts, drawn last so they sit above the map — but never over a
 *  panel: while trade/upgrades/log is open, toasts stay hidden (they are
 *  queued in main.js and released when the panel closes). */
export function drawToasts(ctx, state) {
  if (state.phase === 'trade' || state.phase === 'upgrades' || state.phase === 'log') return;
  let ty = 150;
  for (const toast of state.toasts) {
    const alpha = clamp(toast.life / 1.2, 0, 1);
    ctx.fillStyle = `rgba(13,21,38,${(0.92 * alpha).toFixed(2)})`;
    ctx.strokeStyle = `rgba(79,216,255,${alpha.toFixed(2)})`;
    const w = 520;
    roundRect(ctx, (VIEW.width - w) / 2, ty, w, 34, 8);
    ctx.fill();
    ctx.stroke();
    text(ctx, toast.text, VIEW.width / 2, ty + 18, 13, PALETTE.text, 'center', FONT_MONO);
    ty += 42;
  }
}

/** Trade panel at a station: buy supplies, sell cargo. */
export function drawTradePanel(ctx, state) {
  dim(ctx);
  panel(ctx, 400, 200, 480, 300, 0.97);
  text(ctx, `⬡ ${state.dockedSite.name.toUpperCase()} — TRADE`, 640, 228, 16, PALETTE.gold, 'center', FONT_MONO);
  text(ctx, `Credits: ${state.resources.credits} cr   Cargo: ${state.resources.cargo} (${state.resources.minerals} mineral, ${state.resources.rare} rare)`, 640, 256, 12, PALETTE.text, 'center', FONT_MONO);
  text(ctx, `Fuel ${Math.floor(state.resources.fuel)}/100 · Energy ${Math.floor(state.resources.energy)}/100 · Oxygen ${Math.floor(state.resources.oxygen)}/100 · Hull ${Math.floor(state.resources.hull)}/100`, 640, 278, 12, PALETTE.muted, 'center', FONT_MONO);
  for (const b of tradeButtons()) {
    const enabled = b.id === 'close' || (b.id === 'sell' ? state.resources.cargo > 0 : state.resources.credits >= 25);
    drawButton(ctx, b, enabled, false);
  }
  text(ctx, 'Prices: fuel 2cr · energy 1cr · oxygen 1cr · hull 2cr · mineral sells 8cr · rare sells 42cr', 640, 480, 11, PALETTE.muted, 'center', FONT_MONO);
}

/** Upgrade panel: five systems, three levels each, real costs. */
export function drawUpgradePanel(ctx, state) {
  dim(ctx);
  panel(ctx, 360, 180, 560, 420, 0.97);
  text(ctx, 'SHIP UPGRADES — KESTREL', 640, 208, 16, PALETTE.accent, 'center', FONT_MONO);
  text(ctx, `Credits: ${state.resources.credits} cr`, 640, 230, 13, PALETTE.gold, 'center', FONT_MONO);
  UPGRADES.forEach((def, i) => {
    const level = state.upgrades[def.id] || 0;
    const y = 236 + i * 62;
    text(ctx, `${def.icon}  ${def.name}`, 390, y + 8, 13, PALETTE.text, 'left', FONT_MONO);
    text(ctx, def.blurb, 390, y + 26, 11, PALETTE.muted, 'left');
    text(ctx, '●'.repeat(level) + '○'.repeat(3 - level), 390, y + 42, 12, PALETTE.accent, 'left', FONT_MONO);
    const next = level < 3 ? def.levels[level] : null;
    text(ctx, next ? next.effect : 'MAX LEVEL', 690, y + 42, 11, PALETTE.muted, 'right');
  });
  for (const b of upgradeButtons(state.upgrades)) {
    const isClose = b.id === 'close';
    const id = b.id.replace('upgrade-', '');
    const cost = isClose ? 0 : (state.upgrades[id] || 0) >= 3 ? null : UPGRADES.find((u) => u.id === id).levels[state.upgrades[id] || 0].cost;
    const enabled = isClose || (cost !== null && state.resources.credits >= cost);
    drawButton(ctx, b, enabled, false);
  }
}

/** Discovery log panel with tabs. */
export function drawLogPanel(ctx, state) {
  dim(ctx);
  panel(ctx, 300, 100, 680, 580, 0.97);
  text(ctx, 'DISCOVERY LOG — CODEX OF THE VEIL REACH', 640, 120, 15, PALETTE.accent, 'center', FONT_MONO);
  for (const b of logButtons()) {
    const active = b.id === `tab-${state.logTab}`;
    drawButton(ctx, b, true, active);
  }
  const entries = state.logEntries;
  let y = 192;
  if (entries.length === 0) {
    text(ctx, 'Nothing logged yet. Scan a world, land on it, and the codex fills itself.', 640, 230, 13, PALETTE.muted, 'center');
  }
  for (const e of entries.slice(0, 11)) {
    const color = { common: '#93a3c4', uncommon: '#7ce38b', rare: '#4fd8ff', legendary: '#ffd76a' }[e.rarity] || '#93a3c4';
    text(ctx, `◆ ${e.title}`, 330, y, 13, color, 'left', FONT_MONO);
    const detail = e.detail.length > 82 ? `${e.detail.slice(0, 82)}…` : e.detail;
    text(ctx, `${e.site} — ${detail}`, 330, y + 18, 11, PALETTE.muted, 'left');
    if (e.reward) text(ctx, e.reward, 950, y + 9, 11, PALETTE.gold, 'right', FONT_MONO);
    y += 38;
  }
  const c = state.log.counts;
  text(ctx, `Planets ${c.planets} · Lifeforms ${c.lifeforms} · Minerals ${c.minerals} · Artifacts ${c.artifacts} · Systems ${c.systems}`, 640, 622, 12, PALETTE.text, 'center', FONT_MONO);
}

function dim(ctx) {
  ctx.fillStyle = 'rgba(2,4,10,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
}

/** Title screen: the game, the hook, the best run. */
export function drawTitle(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  g.addColorStop(0, '#0a1024');
  g.addColorStop(1, '#04060f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  for (const s of STARS.slice(0, 120)) {
    ctx.fillStyle = `rgba(232,240,255,${s.a.toFixed(2)})`;
    ctx.fillRect((s.x % VIEW.width), (s.y % VIEW.height), s.r, s.r);
  }
  // A hero planet.
  const pg = ctx.createRadialGradient(880, 300, 20, 880, 300, 150);
  pg.addColorStop(0, '#57b06a');
  pg.addColorStop(0.6, '#2f7d4f');
  pg.addColorStop(1, '#0a0f1e');
  ctx.fillStyle = pg;
  ctx.beginPath();
  ctx.arc(880, 300, 150, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(124,227,139,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(880, 300, 210, 50, -0.3, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'NEBULA FRONTIER', 120, 210, 58, PALETTE.text, 'left', FONT);
  text(ctx, 'ECHOES OF THE ANCIENTS', 122, 262, 26, PALETTE.accent, 'left', FONT_MONO);
  text(ctx, 'Survey ship Kestrel answers a signal no one sent —', 122, 320, 16, PALETTE.muted, 'left');
  text(ctx, 'and is stranded in the unmapped Veil Reach.', 122, 344, 16, PALETTE.muted, 'left');
  text(ctx, 'Chart 3 systems. Recover the 3 Ancient Echoes.', 122, 380, 16, PALETTE.text, 'left');
  text(ctx, 'Decode the Beacon — or run dry among the stars.', 122, 404, 16, PALETTE.text, 'left');
  drawButton(ctx, { id: 'play', label: '▶  LAUNCH EXPEDITION', x: 120, y: 450, w: 340, h: 54 }, true, true);
  drawButton(ctx, { id: 'howto', label: 'HOW TO PLAY', x: 480, y: 450, w: 200, h: 54 }, true, false);
  if (state.bestScore > 0) {
    text(ctx, `BEST RUN: ${state.bestScore} points · ${state.codex.discovered.length} worlds in your codex`, 122, 540, 13, PALETTE.gold, 'left', FONT_MONO);
  }
  text(ctx, 'WASD thrust · SPACE scan · L land · click map to autopilot · trade at stations', 122, 580, 12, PALETTE.muted, 'left', FONT_MONO);
  text(ctx, 'A complete original game — no network, no account, just the Reach.', 122, 606, 12, PALETTE.muted, 'left', FONT_MONO);
}

export function titleButtons() {
  return [
    { id: 'play', label: 'LAUNCH', x: 120, y: 450, w: 340, h: 54 },
    { id: 'howto', label: 'HOW TO PLAY', x: 480, y: 450, w: 200, h: 54 },
  ];
}

/** Tutorial overlay on first launch. */
export function drawTutorial(ctx) {
  dim(ctx);
  panel(ctx, 340, 110, 600, 500, 0.98);
  text(ctx, 'HOW TO PLAY', 640, 140, 20, PALETTE.accent, 'center', FONT_MONO);
  const lines = [
    ['THRUST', 'WASD / arrow keys. SHIFT boosts (burns fuel).'],
    ['AUTOPILOT', 'Click anywhere on the star map to fly there.'],
    ['SCAN', 'SPACE or the SCAN button. Costs energy, reveals worlds.'],
    ['LAND', 'Fly close to a planet and press L. Drive the rover,'],
    ['', 'collect minerals, lifeforms and Echoes with E.'],
    ['OXYGEN', 'The rover’s air drains — return to the ship in time.'],
    ['TRADE', 'Dock at a station (fly close) to buy fuel and sell cargo.'],
    ['UPGRADES', 'Spend credits on engine, scanner, cargo, shield, oxygen.'],
    ['WIN', 'Recover all 3 Ancient Echoes, then land on the Beacon.'],
    ['LOSE', 'Hull 0 — or fuel 0 with no credits to buy more.'],
    ['PAUSE', 'P or Esc. M mutes. Your codex persists between runs.'],
  ];
  let y = 176;
  for (const [k, v] of lines) {
    if (k) text(ctx, k, 380, y, 13, PALETTE.accent, 'left', FONT_MONO);
    text(ctx, v, k ? 470 : 380, y, 13, PALETTE.text, 'left');
    y += 28;
  }
  drawButton(ctx, { id: 'close', label: 'GOT IT — FLY', x: 490, y: 540, w: 300, h: 44 }, true, true);
}

export function tutorialButtons() {
  return [{ id: 'close', label: 'GOT IT', x: 490, y: 540, w: 300, h: 44 }];
}

/** Pause menu. */
export function drawPause(ctx, state) {
  dim(ctx);
  panel(ctx, 440, 220, 400, 280, 0.97);
  text(ctx, 'PAUSED', 640, 252, 22, PALETTE.text, 'center', FONT_MONO);
  text(ctx, `Score so far: ${state.score} · Discoveries: ${state.discoveries}`, 640, 284, 13, PALETTE.muted, 'center', FONT_MONO);
  drawButton(ctx, { id: 'resume', label: 'RESUME [P]', x: 490, y: 310, w: 300, h: 44 }, true, true);
  drawButton(ctx, { id: 'restart', label: 'RESTART RUN', x: 490, y: 366, w: 300, h: 44 }, true, false);
  drawButton(ctx, { id: 'quit', label: 'QUIT TO TITLE', x: 490, y: 422, w: 300, h: 44 }, true, false);
}

export function pauseButtons() {
  return [
    { id: 'resume', label: 'RESUME', x: 490, y: 310, w: 300, h: 44 },
    { id: 'restart', label: 'RESTART', x: 490, y: 366, w: 300, h: 44 },
    { id: 'quit', label: 'QUIT', x: 490, y: 422, w: 300, h: 44 },
  ];
}

/** Victory / defeat screen with the run's numbers and a restart. */
export function drawEnd(ctx, state) {
  dim(ctx);
  const won = state.phase === 'victory';
  panel(ctx, 340, 150, 600, 420, 0.97);
  text(ctx, won ? '★ THE SIGNAL ANSWERS ★' : '✕ LOST IN THE REACH', 640, 190, 26, won ? PALETTE.gold : PALETTE.red, 'center', FONT_MONO);
  text(ctx, won
    ? 'The Beacon opens. A hundred thousand years of silence'
    : state.loseReason || 'The Kestrel is gone.', 640, 228, 14, PALETTE.text, 'center');
  text(ctx, won ? 'ends in one word: WELCOME.' : 'The Reach keeps its secrets — this time.', 640, 252, 14, PALETTE.text, 'center');
  const c = state.log.counts;
  text(ctx, `SCORE  ${state.score}`, 640, 300, 20, PALETTE.gold, 'center', FONT_MONO);
  text(ctx, `Discoveries ${state.discoveries} · Planets ${c.planets} · Lifeforms ${c.lifeforms}`, 640, 334, 13, PALETTE.text, 'center', FONT_MONO);
  text(ctx, `Minerals ${c.minerals} · Artifacts ${c.artifacts}/3 · Scans ${state.scanner.totalScans} · Time ${Math.floor(state.elapsed)}s`, 640, 358, 13, PALETTE.text, 'center', FONT_MONO);
  if (state.score > state.bestScore) {
    text(ctx, 'NEW BEST RUN!', 640, 390, 14, PALETTE.green, 'center', FONT_MONO);
  } else {
    text(ctx, `Best run: ${state.bestScore}`, 640, 390, 13, PALETTE.muted, 'center', FONT_MONO);
  }
  drawButton(ctx, { id: 'again', label: '↻  FLY AGAIN', x: 490, y: 430, w: 300, h: 48 }, true, true);
  drawButton(ctx, { id: 'title', label: 'TITLE SCREEN', x: 490, y: 490, w: 300, h: 44 }, true, false);
}

export function endButtons() {
  return [
    { id: 'again', label: 'FLY AGAIN', x: 490, y: 430, w: 300, h: 48 },
    { id: 'title', label: 'TITLE', x: 490, y: 490, w: 300, h: 44 },
  ];
}

