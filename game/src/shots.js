// NULLWAKE — screenshot staging: play the real rules forward from a fresh world
// with a simple autopilot, so every screenshot is a frame a real run produces.
// One clear job: the three (plus title) scenes behind ?shot=.
import { SHIP, STEP } from './config.js';
import { fireScan, stepWorld, surveySite, tryDock, siteById, nearSite, SCREEN_TITLE, SCREEN_PLAY, SCREEN_WIN, SCREEN_OVER } from './world.js';

const SAMPLE = STEP;

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Steer toward (tx, ty): turn to face it, burn when aligned, brake when close. */
function steer(world, tx, ty) {
  const ship = world.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const want = Math.atan2(dy, dx);
  const diff = wrapAngle(want - ship.angle);
  const speed = Math.hypot(ship.vx, ship.vy);
  const input = { thrust: false, brake: false, boost: false, left: false, right: false };
  if (diff > 0.08) input.right = true;
  else if (diff < -0.08) input.left = true;
  if (dist > 140 && Math.abs(diff) < 0.6) input.thrust = true;
  if (dist > 700 && Math.abs(diff) < 0.3 && ship.fuel > 45) input.boost = true;
  if (dist < 260 && speed > 130) input.brake = true;
  return { input, dist };
}

/** Fly to a site and survey it when in reach. Returns true once surveyed. */
function flyToSite(world, site, seconds) {
  const limit = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    if (world.screen !== SCREEN_PLAY) return site.surveyed;
    if (!site.discovered && world.scanCooldown <= 0) fireScan(world);
    const { input, dist } = steer(world, site.x, site.y);
    stepWorld(world, SAMPLE, input);
    if (dist - site.radius < 70) {
      if (site.home && world.coreRecovered) { tryDock(world); return true; }
      surveySite(world, site);
      if (site.surveyed) return true;
    }
    if (world.screen !== SCREEN_PLAY) return site.surveyed;
  }
  return site.surveyed;
}

function coast(world, seconds) {
  const limit = Math.floor(seconds / SAMPLE);
  for (let i = 0; i < limit; i += 1) {
    if (world.screen !== SCREEN_PLAY) return;
    stepWorld(world, SAMPLE, { thrust: false, brake: false, boost: false, left: false, right: false });
  }
}

function startRun(world) {
  world.screen = SCREEN_PLAY;
  world.started = true;
}

/**
 * Set `world` to the named scene and return the screen to draw.
 * start: title over a fresh Reach. play: mid-survey near VARKHOS with a live
 * scan pulse. slingshot: skimming VARKHOS on a bent trail. end: mission won.
 */
export function stageShot(name, world) {
  if (name === 'start' || !name) {
    // Title over a live Reach: a few seconds of drift by the home station.
    world.screen = SCREEN_PLAY;
    const relay = siteById(world, 'dusk-relay');
    world.ship.x = relay.x + 180;
    world.ship.y = relay.y - 120;
    world.ship.angle = -0.6;
    world.ship.vx = 24;
    world.ship.vy = -12;
    coast(world, 5);
    return { screen: SCREEN_TITLE, best: 0 };
  }

  if (name === 'play') {
    startRun(world);
    // THREN first: its survey reveals ISKARA and MYRIX.
    flyToSite(world, siteById(world, 'thren'), 90);
    flyToSite(world, siteById(world, 'iskara'), 90);
    // Head for VARKHOS and stop mid-slingshot with a fresh scan pulse.
    const varkhos = siteById(world, 'varkhos');
    const limit = Math.floor(60 / SAMPLE);
    for (let i = 0; i < limit; i += 1) {
      if (world.screen !== SCREEN_PLAY) break;
      const { input, dist } = steer(world, varkhos.x + 40, varkhos.y - 260);
      stepWorld(world, SAMPLE, input);
      if (dist < 420) break;
    }
    if (world.scanCooldown <= 0) fireScan(world);
    coast(world, 0.35);
    return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen, best: world.score };
  }

  if (name === 'slingshot') {
    startRun(world);
    // A slingshot is a pass, not a crossing: start the ship already inbound past
    // VARKHOS with a real velocity, burn through the pass, and hold the frame at
    // closest approach — ship and planet in one frame, the wake bending behind.
    // (The first version flew the whole map here and ended dead in the sun.)
    world.ship.x = 2000;
    world.ship.y = 420;
    world.ship.vx = 320;
    world.ship.vy = 60;
    world.ship.angle = Math.atan2(60, 320);
    const varkhos = siteById(world, 'varkhos');
    const limit = Math.floor(1.5 / SAMPLE);
    for (let i = 0; i < limit; i += 1) {
      if (world.screen !== SCREEN_PLAY) break;
      const { input } = steer(world, varkhos.x + 700, varkhos.y - 80);
      stepWorld(world, SAMPLE, input);
    }
    coast(world, 0.15);
    return { screen: world.screen === SCREEN_PLAY ? SCREEN_PLAY : world.screen, best: world.score };
  }

  if (name === 'end') {
    startRun(world);
    const order = ['thren', 'iskara', 'varkhos', 'myrix', 'hollow-gate'];
    for (const id of order) {
      const site = siteById(world, id);
      if (!flyToSite(world, site, 150) && world.screen === SCREEN_PLAY) {
        // One more attempt with a slower approach if the first pass missed.
        flyToSite(world, site, 120);
      }
      if (world.screen !== SCREEN_PLAY) break;
    }
    if (world.screen === SCREEN_PLAY && world.coreRecovered) {
      flyToSite(world, siteById(world, 'dusk-relay'), 200);
    }
    const won = world.screen === SCREEN_WIN;
    return { screen: won ? SCREEN_WIN : SCREEN_OVER, best: world.score };
  }

  return { screen: SCREEN_TITLE, best: 0 };
}

export { nearSite };
