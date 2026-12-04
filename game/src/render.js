// NULLWAKE — every pixel: starfield, planets, ship, scan pulse, HUD, log, minimap.
// One clear job: draw the world state. It never changes the rules.
import { CONTROLS, GAME_NAME, GAME_SUBTITLE, GAME_TAGLINE, SUN, VIEW, WORLD } from './config.js';
import { nearSite, objectiveInfo, SCREEN_OVER, SCREEN_TITLE, SCREEN_WIN } from './world.js';

const FONT = "'Courier New', ui-monospace, monospace";

function cameraFor(world) {
  const ship = world.ship;
  const x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
  const y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
  return { x, y };
}

function drawStars(ctx, world, cam) {
  for (const s of world.stars) {
    const px = s.x - cam.x * (s.layer === 0 ? 0.35 : 0.6);
    const py = s.y - cam.y * (s.layer === 0 ? 0.35 : 0.6);
    const sx = ((px % WORLD.width) + WORLD.width) % WORLD.width;
    const sy = ((py % WORLD.height) + WORLD.height) % WORLD.height;
    if (sx < -5 || sx > VIEW.width + 5 || sy < -5 || sy > VIEW.height + 5) continue;
    const a = 0.45 + 0.4 * Math.sin(world.time * 1.6 + s.tw);
    ctx.globalAlpha = Math.max(0.15, Math.min(1, a));
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawNebulae(ctx, world, cam) {
  for (const n of world.nebulae) {
    const sx = n.x - cam.x;
    const sy = n.y - cam.y;
    if (sx < -n.r || sx > VIEW.width + n.r || sy < -n.r || sy > VIEW.height + n.r) continue;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, n.r);
    g.addColorStop(0, n.color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, n.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSun(ctx, cam) {
  const sx = SUN.x - cam.x;
  const sy = SUN.y - cam.y;
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, SUN.radius * 2.2);
  g.addColorStop(0, 'rgba(255, 170, 80, 0.85)');
  g.addColorStop(0.35, 'rgba(255, 122, 60, 0.28)');
  g.addColorStop(1, 'rgba(255, 122, 60, 0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, SUN.radius * 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb35c';
  ctx.beginPath();
  ctx.arc(sx, sy, SUN.radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 179, 92, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(sx, sy, SUN.dangerRadius, 0, Math.PI * 2);
  ctx.setLineDash([6, 8]);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#ffd9a0';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('HELIOS STAR — KEEP CLEAR', sx, sy + SUN.dangerRadius + 18);
}

function drawPlanet(ctx, site, cam, time) {
  const sx = site.x - cam.x;
  const sy = site.y - cam.y;
  const r = site.radius;
  if (sx < -r - 80 || sx > VIEW.width + r + 80 || sy < -r - 80 || sy > VIEW.height + r + 80) return;
  const hidden = !site.discovered;
  ctx.save();
  if (hidden) ctx.globalAlpha = 0.25;
  if (site.kind === 'giant') {
    // VARKHOS: banded gas giant with a gravity ring.
    const g = ctx.createRadialGradient(sx - r * 0.3, sy - r * 0.3, r * 0.1, sx, sy, r);
    g.addColorStop(0, '#e8705a');
    g.addColorStop(0.55, '#a83a2c');
    g.addColorStop(1, '#5e1f18');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 205, 170, 0.35)';
    ctx.lineWidth = 7;
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.ellipse(sx, sy + i * r * 0.32, r * 1.05, r * 0.16, 0.08 * i, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = 'rgba(255, 120, 90, 0.4)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([4, 10]);
    ctx.beginPath();
    ctx.arc(sx, sy, site.gravityRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    // Gravity label, kept clear of the top HUD strip.
    if (sy - site.gravityRadius > 110) {
      ctx.fillStyle = 'rgba(255, 150, 120, 0.85)';
      ctx.font = `11px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('GRAVITY FIELD — SLINGSHOT', sx, sy - site.gravityRadius + 16);
    }
  } else if (site.kind === 'gate') {
    // THE HOLLOW GATE: an ancient ring, lit when surveyed.
    const lit = site.surveyed;
    ctx.strokeStyle = lit ? '#ffd97a' : '#8a7a55';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = lit ? 'rgba(255, 217, 122, 0.9)' : 'rgba(160, 140, 100, 0.5)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 0.72, 0, Math.PI * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 1.6);
    g.addColorStop(0, lit ? 'rgba(255, 217, 122, 0.5)' : 'rgba(120, 110, 80, 0.18)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r * 1.6, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = '#fff3c4';
      ctx.font = `bold 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('◈ CORE RECOVERED ◈', sx, sy + 6);
    }
  } else if (site.kind === 'station') {
    // DUSK RELAY: a broken ring station.
    ctx.strokeStyle = '#8fd8ff';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(sx, sy, r, Math.PI * 0.15, Math.PI * 1.25);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(sx, sy, r, Math.PI * 1.45, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = '#cfeeff';
    ctx.beginPath();
    ctx.arc(sx, sy, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1020';
    ctx.beginPath();
    ctx.arc(sx, sy, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(143, 216, 255, 0.6)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([3, 6]);
    ctx.beginPath();
    ctx.arc(sx, sy, r + 22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    // Planets and moons: shaded disc, surface marks, atmosphere rim.
    const g = ctx.createRadialGradient(sx - r * 0.35, sy - r * 0.35, r * 0.1, sx, sy, r);
    g.addColorStop(0, site.color);
    g.addColorStop(1, '#0a0a14');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
    if (site.id === 'thren') {
      for (let i = 0; i < 5; i += 1) ctx.fillRect(sx - r + i * r * 0.42, sy - r * 0.5, 8, r * 1.1);
    } else if (site.id === 'iskara') {
      ctx.strokeStyle = 'rgba(220, 255, 250, 0.7)';
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i += 1) {
        ctx.beginPath();
        ctx.moveTo(sx - r, sy - r * 0.5 + i * r * 0.4);
        ctx.lineTo(sx + r, sy - r * 0.2 + i * r * 0.3);
        ctx.stroke();
      }
    } else if (site.id === 'myrix') {
      ctx.fillStyle = 'rgba(220, 190, 255, 0.5)';
      for (let i = 0; i < 6; i += 1) {
        ctx.beginPath();
        ctx.arc(sx - r * 0.6 + i * r * 0.24, sy + Math.sin(i * 1.7) * r * 0.3, 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
    ctx.strokeStyle = site.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  // Surveyed tick.
  if (site.surveyed) {
    ctx.fillStyle = '#7dffb0';
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('✓ SURVEYED', sx, sy + r + 20);
  } else if (site.discovered && site.pulse > 0) {
    ctx.fillStyle = `rgba(125, 255, 176, ${site.pulse})`;
    ctx.font = `bold 13px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('? NEW CONTACT', sx, sy + r + 20);
  }
  // Name label. Hidden worlds stay nameless until found — no cut-off "???" text.
  if (!hidden) {
    ctx.fillStyle = '#e8ecf5';
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(site.name, sx, sy - r - 12);
  }
  ctx.restore();
}

function drawAsteroids(ctx, world, cam) {
  ctx.fillStyle = '#6a6258';
  for (const rock of world.asteroids) {
    const sx = rock.x - cam.x;
    const sy = rock.y - cam.y;
    if (sx < -40 || sx > VIEW.width + 40 || sy < -40 || sy > VIEW.height + 40) continue;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(rock.rot);
    ctx.beginPath();
    ctx.moveTo(-rock.r, -rock.r * 0.4);
    ctx.lineTo(-rock.r * 0.3, -rock.r);
    ctx.lineTo(rock.r * 0.8, -rock.r * 0.5);
    ctx.lineTo(rock.r, rock.r * 0.4);
    ctx.lineTo(rock.r * 0.2, rock.r);
    ctx.lineTo(-rock.r * 0.7, rock.r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawTrail(ctx, world, cam) {
  for (const p of world.trail) {
    const a = p.life / p.max;
    ctx.globalAlpha = a * 0.8;
    ctx.fillStyle = '#5db8ff';
    ctx.beginPath();
    ctx.arc(p.x - cam.x, p.y - cam.y, p.r * a + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world, cam) {
  const ship = world.ship;
  const sx = ship.x - cam.x;
  const sy = ship.y - cam.y;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(ship.angle);
  // Hull: a slim survey skiff, nose first.
  ctx.fillStyle = '#dfe8ff';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(-12, -10);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, 10);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2b6cb0';
  ctx.beginPath();
  ctx.arc(2, 0, 4, 0, Math.PI * 2);
  ctx.fill();
  // Engine flame while burning.
  if (ship.thrusting) {
    const len = ship.boosting ? 30 : 18;
    ctx.fillStyle = ship.boosting ? '#ffd97a' : '#5db8ff';
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-12 - len, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Velocity vector: the drift you can see.
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > 30) {
    ctx.strokeStyle = 'rgba(125, 255, 176, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + (ship.vx / speed) * 46, sy + (ship.vy / speed) * 46);
    ctx.stroke();
  }
}

function drawScan(ctx, world, cam) {
  if (!world.scan) return;
  const sx = world.scan.x - cam.x;
  const sy = world.scan.y - cam.y;
  const a = Math.max(0, 1 - world.scan.r / world.scan.max);
  ctx.strokeStyle = `rgba(93, 184, 255, ${0.75 * a + 0.15})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(sx, sy, world.scan.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = `rgba(93, 184, 255, ${0.3 * a})`;
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(sx, sy, world.scan.r * 0.85, 0, Math.PI * 2);
  ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, label, value) {
  ctx.fillStyle = 'rgba(10, 14, 28, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.max(0, Math.min(1, frac))), h - 4);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = `bold 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(`${label} ${value}`, x + 6, y + h - 5);
}

function fmtTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, world) {
  const ship = world.ship;
  // Left column: FUEL / HULL / TIME.
  ctx.textAlign = 'left';
  bar(ctx, 16, 16, 250, 22, ship.fuel / 100, ship.fuel < 25 ? '#ff5d5d' : '#5db8ff', 'FUEL', `${Math.round(ship.fuel)}/100`);
  bar(ctx, 16, 44, 250, 22, ship.hull / 100, ship.hull < 30 ? '#ff5d5d' : '#7dffb0', 'HULL', `${Math.round(ship.hull)}/100`);
  ctx.fillStyle = 'rgba(10, 14, 28, 0.72)';
  ctx.fillRect(16, 72, 250, 26);
  ctx.fillStyle = world.timeLeft < 60 ? '#ff5d5d' : '#ffd97a';
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillText(`TIME ${fmtTime(world.timeLeft)}`, 24, 91);
  const speed = Math.round(Math.hypot(ship.vx, ship.vy));
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText(`VEL ${speed} m/s  ·  ${ship.boosting ? 'BOOST' : ship.thrusting ? 'THRUST' : ship.braking ? 'BRAKE' : 'COAST'}`, 24, 116);
  if (world.strandedTimer > 0) {
    ctx.fillStyle = '#ff5d5d';
    ctx.font = `bold 15px ${FONT}`;
    ctx.fillText('⚠ FUEL EMPTY — DRIFTING, NO STATION IN REACH', 24, 140);
  }

  // Top right: objective with distance and fuel estimate.
  const obj = objectiveInfo(world);
  if (obj) {
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(10, 14, 28, 0.72)';
    ctx.fillRect(VIEW.width - 316, 16, 300, 64);
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 13px ${FONT}`;
    ctx.fillText(world.coreRecovered ? '◈ RETURN TO DUSK RELAY' : `◎ OBJECTIVE: ${obj.name}`, VIEW.width - 24, 36);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = `13px ${FONT}`;
    ctx.fillText(`DIST ${obj.distance}  ·  EST FUEL ${obj.estFuel}`, VIEW.width - 24, 58);
    ctx.fillStyle = '#c8d2e8';
    ctx.fillText(`DISCOVERIES ${world.discoveries}  ·  CORE ${world.coreRecovered ? '✓' : '✗'}`, VIEW.width - 24, 74);
  }

  // Right: discovery log.
  const lx = VIEW.width - 300;
  const ly = 96;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
  ctx.fillRect(lx, ly, 284, 300);
  ctx.strokeStyle = 'rgba(93, 184, 255, 0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(lx, ly, 284, 300);
  ctx.fillStyle = '#5db8ff';
  ctx.font = `bold 14px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('DISCOVERY LOG', lx + 12, ly + 22);
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `12px ${FONT}`;
  let y = ly + 46;
  for (const entry of world.log.slice(0, 5)) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 12px ${FONT}`;
    ctx.fillText(`${String(entry.at).padStart(3, '0')}s  ${entry.title}`, lx + 12, y);
    y += 16;
    ctx.fillStyle = '#e8ecf5';
    ctx.font = `12px ${FONT}`;
    ctx.fillText(`${entry.place} — ${entry.effect}`, lx + 12, y);
    y += 26;
  }
  if (world.log.length === 0) {
    ctx.fillStyle = '#8a94a8';
    ctx.fillText('No discoveries yet. Press SPACE to scan.', lx + 12, y);
  }

  // Bottom bar: controls + context prompt.
  ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
  ctx.fillRect(0, VIEW.height - 30, VIEW.width, 30);
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(CONTROLS, 16, VIEW.height - 11);
  const near = nearSite(world);
  if (near && !near.surveyed) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#7dffb0';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText(`[E] SURVEY ${near.name}`, VIEW.width - 16, VIEW.height - 11);
  } else if (near && near.surveyed && near.home && world.coreRecovered) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 14px ${FONT}`;
    ctx.fillText('[E] DOCK — DELIVER THE CORE', VIEW.width - 16, VIEW.height - 11);
  }

  drawMinimap(ctx, world);
}

function drawMinimap(ctx, world) {
  const mw = 210;
  const mh = 140;
  const mx = VIEW.width - mw - 16;
  const my = VIEW.height - mh - 46;
  ctx.fillStyle = 'rgba(8, 12, 26, 0.78)';
  ctx.fillRect(mx, my, mw, mh);
  ctx.strokeStyle = 'rgba(93, 184, 255, 0.5)';
  ctx.strokeRect(mx, my, mw, mh);
  const kx = mw / WORLD.width;
  const ky = mh / WORLD.height;
  for (const site of world.sites) {
    if (!site.discovered) continue;
    ctx.fillStyle = site.surveyed ? '#7dffb0' : site.color;
    ctx.beginPath();
    ctx.arc(mx + site.x * kx, my + site.y * ky, site.kind === 'giant' ? 7 : 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx + world.ship.x * kx, my + world.ship.y * ky, 3, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `10px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText('VEIL REACH — STAR CHART', mx + 4, my + 12);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5db8ff';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(GAME_NAME, VIEW.width / 2, 215);
  ctx.fillStyle = '#ffd97a';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText(GAME_SUBTITLE, VIEW.width / 2, 257);
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `italic 17px ${FONT}`;
  ctx.fillText(GAME_TAGLINE, VIEW.width / 2, 295);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('Find the Corridor Core. Bring it home before the storm. Fuel is the route.', VIEW.width / 2, 345);
  ctx.fillStyle = '#7dffb0';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW.width / 2, 405);
  ctx.fillStyle = '#8a94a8';
  ctx.font = `13px ${FONT}`;
  ctx.fillText(CONTROLS, VIEW.width / 2, 445);
  ctx.fillText('Survey 3 sites, recover the Core at THE HOLLOW GATE, dock at DUSK RELAY.', VIEW.width / 2, 471);
}

function drawEnd(ctx, world, won) {
  ctx.fillStyle = won ? 'rgba(6, 20, 12, 0.72)' : 'rgba(24, 6, 8, 0.72)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = won ? '#7dffb0' : '#ff5d5d';
  ctx.font = `bold 52px ${FONT}`;
  ctx.fillText(won ? 'MISSION COMPLETE' : 'MISSION LOST', VIEW.width / 2, 220);
  if (won) {
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillText(`EXPLORATION GRADE ${world.grade}`, VIEW.width / 2, 272);
  } else {
    ctx.fillStyle = '#e8ecf5';
    ctx.font = `20px ${FONT}`;
    const reason = world.endReason === 'stranded' ? 'Out of fuel, adrift beyond reach.'
      : world.endReason === 'hull' ? 'The hull gave out among the rocks.'
      : 'The stellar storm swallowed the Reach.';
    ctx.fillText(reason, VIEW.width / 2, 272);
  }
  ctx.fillStyle = '#e8ecf5';
  ctx.font = `18px ${FONT}`;
  ctx.fillText(`SCORE ${world.score}   ·   DISCOVERIES ${world.discoveries}   ·   FUEL LEFT ${Math.round(world.ship.fuel)}   ·   TIME LEFT ${fmtTime(world.timeLeft)}`, VIEW.width / 2, 330);
  if (won) {
    // The log on the win screen: proof the discoveries happened.
    ctx.font = `14px ${FONT}`;
    let y = 372;
    for (const entry of world.log.slice(0, 3)) {
      ctx.fillStyle = '#ffd97a';
      ctx.fillText(`${entry.title} — ${entry.place} · ${entry.effect}`, VIEW.width / 2, y);
      y += 24;
    }
  }
  ctx.fillStyle = '#7dffb0';
  ctx.font = `bold 18px ${FONT}`;
  ctx.fillText('PRESS R TO FLY AGAIN', VIEW.width / 2, won ? 470 : 400);
}

function drawChart(ctx, world) {
  ctx.fillStyle = 'rgba(4, 6, 16, 0.9)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#5db8ff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillText('VEIL REACH — FULL STAR CHART  (TAB TO CLOSE)', VIEW.width / 2, 48);
  const ox = 140;
  const oy = 90;
  const kw = (VIEW.width - 280) / WORLD.width;
  const kh = (VIEW.height - 180) / WORLD.height;
  for (const site of world.sites) {
    if (!site.discovered) continue;
    const sx = ox + site.x * kw;
    const sy = oy + site.y * kh;
    ctx.fillStyle = site.surveyed ? '#7dffb0' : site.color;
    ctx.beginPath();
    ctx.arc(sx, sy, site.kind === 'giant' ? 12 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8ecf5';
    ctx.font = `bold 14px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(site.name + (site.surveyed ? ' ✓' : ''), sx + 14, sy + 5);
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(ox + world.ship.x * kw, oy + world.ship.y * kh, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8d2e8';
  ctx.font = `13px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText('Undiscovered sites stay hidden until a scan pulse or a clue reveals them.', VIEW.width / 2, VIEW.height - 40);
}

/** Draw one frame. `screen` overrides the world screen for staged shots. */
export function render(ctx, world) {
  ctx.fillStyle = '#04060f';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cam = cameraFor(world);
  drawNebulae(ctx, world, cam);
  drawStars(ctx, world, cam);
  drawSun(ctx, cam);
  for (const site of world.sites) drawPlanet(ctx, site, cam, world.time);
  drawAsteroids(ctx, world, cam);
  drawScan(ctx, world, cam);
  drawTrail(ctx, world, cam);
  drawShip(ctx, world, cam);
  if (world.screen === SCREEN_TITLE) drawTitle(ctx, world);
  else if (world.screen === SCREEN_WIN) drawEnd(ctx, world, true);
  else if (world.screen === SCREEN_OVER) drawEnd(ctx, world, false);
  else drawHud(ctx, world);
  if (world.chartOpen && world.screen === 'play') drawChart(ctx, world);
  if (world.messageTimer > 0 && world.message) {
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd97a';
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillText(world.message, VIEW.width / 2, 150);
  }
}

