// Keyboard and mouse, one job: turn presses and clicks into game intents.
// The render registers clickable rectangles each frame (HUD buttons); input
// tests clicks against them, so buttons and canvas share one handler.

export function newInput() {
  return {
    up: false, down: false, left: false, right: false,
    keys: {}, // raw key state by code
    pressed: {}, // edge-triggered keys, consumed by the game each frame
    mouse: { x: 0, y: 0, clicked: false, down: false },
    buttons: [], // {x, y, w, h, id} rebuilt by the render every frame
  };
}

const KEYMAP = {
  KeyW: 'up', ArrowUp: 'up',
  KeyS: 'down', ArrowDown: 'down',
  KeyA: 'left', ArrowLeft: 'left',
  KeyD: 'right', ArrowRight: 'right',
};

export function attachInput(input, canvas) {
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys[e.code] = true;
    input.pressed[e.code] = true;
    const dir = KEYMAP[e.code];
    if (dir) {
      input[dir] = true;
      e.preventDefault();
    }
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    input.keys[e.code] = false;
    const dir = KEYMAP[e.code];
    if (dir) {
      // Only release the direction when no other key holds it.
      const others = Object.keys(KEYMAP).filter((k) => KEYMAP[k] === dir && input.keys[k]);
      if (others.length === 0) input[dir] = false;
    }
  });
  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener('mousedown', (e) => {
    input.mouse.down = true;
    const r = canvas.getBoundingClientRect();
    input.mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    input.mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
    input.mouse.clicked = true;
  });
  window.addEventListener('mouseup', () => { input.mouse.down = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
}

// Returns the id of the button under the mouse click this frame, or null.
export function clickedButton(input) {
  if (!input.mouse.clicked) return null;
  for (const b of input.buttons) {
    if (input.mouse.x >= b.x && input.mouse.x <= b.x + b.w &&
        input.mouse.y >= b.y && input.mouse.y <= b.y + b.h) {
      return b.id;
    }
  }
  return null;
}

// True once when the key was pressed; consumed at the end of the frame.
export function wasPressed(input, code) {
  return !!input.pressed[code];
}

export function endFrame(input) {
  input.pressed = {};
  input.mouse.clicked = false;
  // NOTE: input.buttons is NOT cleared here — render() rebuilds it at the
  // start of the next frame, and handleButtons needs last frame's list.
}
