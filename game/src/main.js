// NULLWAKE — the game loop and screen flow.
// One clear job: own the frame, the clock and the transitions between screens.
import { STEP, VIEW } from './config.js';
import { createInput, attachInput } from './input.js';
import { render } from './render.js';
import { createWorld, resetWorld, stepWorld, fireScan, tryDock, SCREEN_PLAY, SCREEN_TITLE } from './world.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fitCanvas() {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
}

function readSeed() {
  const params = new URLSearchParams(window.location.search);
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return Number.isFinite(seed) ? seed : 1;
}

function readShot() {
  const params = new URLSearchParams(window.location.search);
  return params.get('shot');
}

export function main() {
  fitCanvas();
  const world = createWorld(readSeed());
  const input = createInput();
  const shot = readShot();
  if (shot) {
    // A staged screenshot: play the real rules forward, then hold one frame.
    const staged = stageShot(shot, world);
    world.screen = staged.screen;
    render(ctx, world);
    return;
  }

  attachInput(input, {
    onScan: () => { if (world.screen === SCREEN_PLAY) fireScan(world); },
    onInteract: () => { if (world.screen === SCREEN_PLAY) tryDock(world); },
    onStart: () => {
      if (world.screen === SCREEN_TITLE) {
        world.screen = SCREEN_PLAY;
        world.started = true;
        status.textContent = 'Mission started. Find the Corridor Core and return to Dusk Relay.';
      }
    },
    onRestart: () => { resetWorld(world, readSeed()); },
    onChart: () => { if (world.screen === SCREEN_PLAY) world.chartOpen = !world.chartOpen; },
  });

  let last = performance.now();
  let acc = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    acc += dt;
    while (acc >= STEP) {
      stepWorld(world, STEP, input);
      acc -= STEP;
    }
    render(ctx, world);
    requestAnimationFrame(frame);
  }
  render(ctx, world);
  requestAnimationFrame(frame);
}

main();
