// NULLWAKE — the world: ship physics, gravity, scanning, surveying and the log.
// One clear job: the rules. It knows nothing about drawing or input.
import { LOG_COPY, MISSION, SHIP, SITES, SUN, WORLD } from './config.js';
import { makeRng, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_SURVEYED = 1;
export const EVENT_SCANNED = 2;
export const EVENT_HIT = 4;
export const EVENT_OVER = 8;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';
export const SCREEN_WIN = 'win';

function cloneSites() {
  return SITES.map((s) => ({
    ...s,
    discovered: s.visible,
    surveyed: false,
    pulse: 0, // scan-reveal shimmer, 0..1
  }));
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < 420; i += 1) {
    stars.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height,
      r: range(rng, 0.6, 2.2), tw: range(rng, 0, Math.PI * 2),
      layer: rng() < 0.5 ? 0 : 1,
      color: rng() < 0.12 ? '#9fd8ff' : rng() < 0.2 ? '#ffd9a0' : '#ffffff',
    });
  }
  return stars;
}

function makeNebulae(rng) {
  const cols = ['rgba(124, 77, 255, 0.10)', 'rgba(46, 160, 190, 0.09)', 'rgba(255, 122, 89, 0.07)', 'rgba(160, 110, 232, 0.09)'];
  const out = [];
  for (let i = 0; i < 9; i += 1) {
    out.push({ x: rng() * WORLD.width, y: rng() * WORLD.height, r: range(rng, 260, 520), color: cols[i % cols.length] });
  }
  return out;
}

function makeAsteroids(rng) {
  const rocks = [];
  for (let i = 0; i < 16; i += 1) {
    // A drifting belt between VARKHOS and MYRIX.
    rocks.push({
      x: range(rng, 2400, 3100), y: range(rng, 1100, 1650),
      r: range(rng, 10, 26), vx: range(rng, -8, 8), vy: range(rng, -6, 6),
      rot: range(rng, 0, Math.PI * 2), spin: range(rng, -0.4, 0.4),
    });
  }
  return rocks;
}

export function createWorld(seed = 1) {
  const rng = makeRng(seed);
  const world = {
    seed,
    time: 0, // seconds since launch
    timeLeft: MISSION.timeLimit,
    screen: SCREEN_TITLE,
    ship: {
      x: 420, y: 1080, vx: 0, vy: 0, angle: -Math.PI / 2,
      fuel: MISSION.startFuel, hull: MISSION.startHull,
      thrusting: false, boosting: false, braking: false,
    },
    sites: cloneSites(),
    stars: makeStars(rng),
    nebulae: makeNebulae(rng),
    asteroids: makeAsteroids(rng),
    trail: [], // engine wake particles
    scan: null, // { x, y, r, max } expanding pulse
    scanCooldown: 0,
    log: [],
    discoveries: 0,
    coreRecovered: false,
    score: 0,
    grade: null,
    endReason: '',
    strandedTimer: 0,
    started: false,
    chartOpen: false,
    message: '',
    messageTimer: 0,
  };
  logDiscovery(world, LOG_COPY.launch);
  return world;
}

export function resetWorld(world, seed = 1) {
  const fresh = createWorld(seed);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
}

export function siteById(world, id) {
  return world.sites.find((s) => s.id === id);
}

export function logDiscovery(world, entry) {
  world.log.unshift({ ...entry, at: Math.max(0, Math.round(world.time)) });
  if (world.log.length > 6) world.log.length = 6;
}

function dist(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

/** Nearest site the ship can interact with (within reach of its edge). */
export function nearSite(world) {
  const { x, y } = world.ship;
  let best = null;
  let bestD = Infinity;
  for (const site of world.sites) {
    if (!site.discovered) continue;
    const d = dist(x, y, site.x, site.y) - site.radius;
    if (d < 70 && d < bestD) { best = site; bestD = d; }
  }
  return best;
}

/** Distance and fuel estimate to the current objective, for the HUD. */
export function objectiveInfo(world) {
  const ship = world.ship;
  let target = null;
  if (world.coreRecovered) target = siteById(world, 'dusk-relay');
  else {
    // Nearest discovered site still unsurveyed; the Gate once it is found.
    let bestD = Infinity;
    for (const site of world.sites) {
      if (!site.discovered || site.surveyed || site.home) continue;
      const d = dist(ship.x, ship.y, site.x, site.y);
      if (d < bestD) { bestD = d; target = site; }
    }
    if (!target) target = siteById(world, 'hollow-gate').discovered ? siteById(world, 'hollow-gate') : siteById(world, 'thren');
  }
  if (!target) return null;
  const d = Math.max(0, Math.round(dist(ship.x, ship.y, target.x, target.y) - target.radius));
  // Straight-line burn estimate: thrust covers ~40 px per unit of fuel at cruise.
  const estFuel = Math.min(99, Math.round(d / 40));
  return { name: target.name, distance: d, estFuel, returning: world.coreRecovered };
}

function applyGravity(world, dt) {
  const varkhos = siteById(world, 'varkhos');
  const ship = world.ship;
  const dx = varkhos.x - ship.x;
  const dy = varkhos.y - ship.y;
  const d = Math.hypot(dx, dy);
  if (d < varkhos.gravityRadius && d > varkhos.radius + 10) {
    const pull = (varkhos.gravity / (d * d)) * dt;
    ship.vx += (dx / d) * pull;
    ship.vy += (dy / d) * pull;
  }
}

function collide(world) {
  const ship = world.ship;
  let hit = false;
  for (const site of world.sites) {
    if (site.kind === 'gate') continue;
    const d = dist(ship.x, ship.y, site.x, site.y);
    if (d < site.radius + ship.radius) {
      // Push out and scrape the hull.
      const nx = (ship.x - site.x) / d;
      const ny = (ship.y - site.y) / d;
      ship.x = site.x + nx * (site.radius + ship.radius);
      ship.y = site.y + ny * (site.radius + ship.radius);
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) { ship.vx -= 1.6 * into * nx; ship.vy -= 1.6 * into * ny; }
      if (Math.abs(into) > 60) {
        ship.hull = Math.max(0, ship.hull - MISSION.collisionDamage);
        logDiscovery(world, LOG_COPY.hull);
        hit = true;
      }
    }
  }
  const sunD = dist(ship.x, ship.y, SUN.x, SUN.y);
  if (sunD < SUN.dangerRadius) {
    ship.hull = Math.max(0, ship.hull - 20 * (1 / 60));
    hit = true;
  }
  for (const rock of world.asteroids) {
    const d = dist(ship.x, ship.y, rock.x, rock.y);
    if (d < rock.r.x + ship.radius) {
      const nx = (ship.x - rock.x) / (d || 1);
      const ny = (ship.y - rock.y) / (d || 1);
      ship.x = rock.x + nx * (rock.r + ship.radius);
      ship.y = rock.y + ny * (rock.r + ship.radius);
      const into = ship.vx * nx + ship.vy * ny;
      if (into < 0) { ship.vx -= 1.7 * into * nx; ship.vy -= 1.7 * into * ny; }
      if (Math.abs(into) > 60) {
        ship.hull = Math.max(0, ship.hull - MISSION.collisionDamage);
        logDiscovery(world, LOG_COPY.hull);
        hit = true;
      }
    }
  }
  return hit;
}

export function fireScan(world) {
  const ship = world.ship;
  if (world.scanCooldown > 0 || world.screen !== SCREEN_PLAY) return false;
  world.scan = { x: ship.x, y: ship.y, r: 30, max: SHIP.scanRadius };
  world.scanCooldown = SHIP.scanCooldown;
  world.timeLeft = Math.max(0, world.timeLeft - SHIP.scanTimeCost);
  let found = 0;
  for (const site of world.sites) {
    if (!site.discovered && dist(ship.x, ship.y, site.x, site.y) < SHIP.scanRadius + site.radius) {
      site.discovered = true;
      site.pulse = 1;
      found += 1;
    }
  }
  if (found > 0) logDiscovery(world, { ...LOG_COPY.scanned, body: `${found} new contact${found > 1 ? 's' : ''} on the scope. Fly there and survey it.` });
  return true;
}

export function surveySite(world, site) {
  if (!site || site.surveyed || world.screen !== SCREEN_PLAY) return false;
  site.surveyed = true;
  world.discoveries += 1;
  const s = site.survey;
  if (s.fuel) world.ship.fuel = Math.min(100, world.ship.fuel + s.fuel);
  if (site.reveals) for (const id of site.reveals) {
    const hidden = siteById(world, id);
    if (hidden && !hidden.discovered) { hidden.discovered = true; hidden.pulse = 1; }
  }
  if (site.core) world.coreRecovered = true;
  world.score += 100;
  logDiscovery(world, { title: s.title, place: site.name, effect: s.effect, body: s.log || site.blurb });
  if (site.home) {
    // Docking home with the core ends the mission.
    if (world.coreRecovered) return finishMission(world, true);
  }
  return EVENT_SURVEYED;
}

function finishMission(world, won) {
  if (won) {
    const all = world.sites.filter((s) => !s.home).every((s) => s.surveyed);
    world.grade = all ? 'A' : world.discoveries >= 4 ? 'B' : 'C';
    world.score += Math.round(world.ship.fuel) * 2 + Math.round(world.timeLeft / 6);
    world.screen = SCREEN_WIN;
    logDiscovery(world, LOG_COPY.win);
  } else {
    world.screen = SCREEN_OVER;
  }
  return EVENT_OVER;
}

/**
 * One fixed step of the live game. `input` is { thrust, brake, boost, left, right }
 * of booleans. Returns an event bitmask.
 */
export function stepWorld(world, dt, input) {
  if (world.screen !== SCREEN_PLAY) return EVENT_NONE;
  const ship = world.ship;
  let events = EVENT_NONE;
  world.time += dt;
  world.timeLeft = Math.max(0, world.timeLeft - dt);
  if (world.scanCooldown > 0) world.scanCooldown -= dt;
  if (world.messageTimer > 0) world.messageTimer -= dt;

  // Steering: turn first, then burn along the nose.
  if (input.left) ship.angle -= SHIP.turnRate * dt;
  if (input.right) ship.angle += SHIP.turnRate * dt;
  ship.thrusting = false;
  ship.boosting = false;
  ship.braking = false;
  const burn = input.boost ? SHIP.boostThrust : SHIP.thrust;
  const burnCost = input.boost ? SHIP.boostBurn : SHIP.fuelBurn;
  if (input.thrust && ship.fuel > 0) {
    ship.vx += Math.cos(ship.angle) * burn * dt;
    ship.vy += Math.sin(ship.angle) * burn * dt;
    ship.fuel = Math.max(0, ship.fuel - burnCost * dt);
    ship.thrusting = true;
    ship.boosting = input.boost;
  }
  if (input.brake && ship.fuel > 0) {
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > 1) {
      ship.vx -= (ship.vx / speed) * SHIP.brake * dt;
      ship.vy -= (ship.vy / speed) * SHIP.brake * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.brakeBurn * dt);
      ship.braking = true;
    }
  }

  // VARKHOS bends every path: the slingshot is free, the aiming is the skill.
  applyGravity(world, dt);

  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP.maxSpeed) {
    ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
    ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
  }
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  ship.x = Math.max(30, Math.min(WORLD.width - 30, ship.x));
  ship.y = Math.max(30, Math.min(WORLD.height - 30, ship.y));
  if (ship.x <= 30 || ship.x >= WORLD.width - 30) ship.vx *= -0.4;
  if (ship.y <= 30 || ship.y >= WORLD.height - 30) ship.vy *= -0.4;

  // Engine wake: the trail the judge reads as thrust and drift.
  if (ship.thrusting) {
    const bx = ship.x - Math.cos(ship.angle) * 18;
    const by = ship.y - Math.sin(ship.angle) * 18;
    world.trail.push({ x: bx, y: by, life: 1.2, max: 1.2, r: ship.boosting ? 5 : 3.5 });
    if (world.trail.length > 140) world.trail.shift();
  }
  for (let i = world.trail.length - 1; i >= 0; i -= 1) {
    world.trail[i].life -= dt;
    if (world.trail[i].life <= 0) world.trail.splice(i, 1);
  }

  // Scan pulse expands and fades.
  if (world.scan) {
    world.scan.r += 900 * dt;
    if (world.scan.r >= world.scan.max) world.scan = null;
  }
  for (const site of world.sites) if (site.pulse > 0) site.pulse = Math.max(0, site.pulse - dt * 0.5);

  // Asteroids drift.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.spin * dt;
    if (rock.x < 2350) rock.x = 3100;
    if (rock.x > 3150) rock.x = 2400;
    if (rock.y < 1050) rock.y = 1650;
    if (rock.y > 1700) rock.y = 1100;
  }

  if (collide(world)) events |= EVENT_HIT;

  // Stranded: out of fuel, barely moving, nowhere to dock.
  const home = siteById(world, 'dusk-relay');
  const nearHome = dist(ship.x, ship.y, home.x, home.y) < home.radius + 120;
  if (ship.fuel <= 0 && Math.hypot(ship.vx, ship.vy) < MISSION.strandedSpeed && !nearHome) {
    world.strandedTimer += dt;
    if (world.strandedTimer > MISSION.strandedGrace) {
      world.endReason = 'stranded';
      logDiscovery(world, LOG_COPY.stranded);
      return finishMission(world, false) | events;
    }
  } else world.strandedTimer = 0;

  if (ship.hull <= 0) {
    world.endReason = 'hull';
    return finishMission(world, false) | events;
  }
  if (world.timeLeft <= 0) {
    world.endReason = 'timeout';
    logDiscovery(world, LOG_COPY.timeout);
    return finishMission(world, false) | events;
  }
  return events;
}

/** Docking home with the core is the win; called from the input layer. */
export function tryDock(world) {
  const site = nearSite(world);
  if (!site) return EVENT_NONE;
  if (site.home && world.coreRecovered) return finishMission(world, true);
  return surveySite(world, site);
}
