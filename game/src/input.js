// Keyboard + mouse input. Tracks held keys and edge-triggered presses so the
// game loop can ask "held" for movement/watering and "pressed" for actions.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouse = { x: -1, y: -1, clicked: false };
  let firstGesture = false;

  function codeOf(e) {
    return e.code;
  }

  function onKeyDown(e) {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(e.code);
    held.add(e.code);
    firstGesture = true;
  }
  function onKeyUp(e) {
    held.delete(e.code);
  }
  function onMouseDown(e) {
    const r = canvas.getBoundingClientRect();
    mouse = { x: e.clientX - r.left, y: e.clientY - r.top, clicked: true };
    firstGesture = true;
  }
  function onMouseMove(e) {
    const r = canvas.getBoundingClientRect();
    mouse.x = e.clientX - r.left;
    mouse.y = e.clientY - r.top;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);

  return {
    held(code) { return held.has(code); },
    pressed(code) { return pressed.has(code); },
    consume(code) { const p = pressed.has(code); pressed.delete(code); return p; },
    get mouse() { return mouse; },
    consumeClick() { const c = mouse.clicked; mouse.clicked = false; return c; },
    get firstGesture() { return firstGesture; },
    endFrame() { pressed.clear(); mouse.clicked = false; },
  };
}
