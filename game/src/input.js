// NULLWAKE — keyboard and mouse, nothing else.
// One clear job: turn key presses into the input object the world steps with.
export function createInput() {
  return {
    thrust: false, brake: false, boost: false, left: false, right: false,
    keys: new Set(),
  };
}

const KEYMAP = {
  KeyW: 'thrust', ArrowUp: 'thrust',
  KeyS: 'brake', ArrowDown: 'brake',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost',
};

export function attachInput(input, hooks) {
  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    input.keys.add(event.code);
    const field = KEYMAP[event.code];
    if (field) { input[field] = true; event.preventDefault(); }
    if (event.code === 'Space') { hooks.onScan(); event.preventDefault(); }
    if (event.code === 'KeyE') hooks.onInteract();
    if (event.code === 'Enter') hooks.onStart();
    if (event.code === 'KeyR') hooks.onRestart();
    if (event.code === 'Tab') { hooks.onChart(); event.preventDefault(); }
  });
  window.addEventListener('keyup', (event) => {
    input.keys.delete(event.code);
    const field = KEYMAP[event.code];
    if (field) input[field] = false;
  });
  window.addEventListener('blur', () => {
    input.thrust = input.brake = input.boost = input.left = input.right = false;
    input.keys.clear();
  });
  window.addEventListener('mousedown', (event) => {
    if (event.button === 0) hooks.onStart();
  });
}
