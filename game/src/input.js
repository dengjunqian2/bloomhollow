// Keyboard and mouse input: the game polls `held` keys each frame and
// consumes `pressed` keys once, so a tap and a hold are different things.
export function createInput(canvas) {
  const held = new Set();
  const pressed = new Set();
  let mouseX = 0;
  let mouseY = 0;
  let clicked = false;

  const keyName = (e) => e.code;

  window.addEventListener('keydown', (e) => {
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) pressed.add(keyName(e));
    held.add(keyName(e));
  });
  window.addEventListener('keyup', (e) => held.delete(keyName(e)));
  window.addEventListener('blur', () => {
    held.clear();
    pressed.clear();
  });

  canvas.addEventListener('mousemove', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 800;
  });
  canvas.addEventListener('mousedown', (e) => {
    const r = canvas.getBoundingClientRect();
    mouseX = ((e.clientX - r.left) / r.width) * 1280;
    mouseY = ((e.clientY - r.top) / r.height) * 800;
    clicked = true;
  });

  return {
    held,
    wasPressed(code) {
      return pressed.has(code);
    },
    get mouse() {
      return { x: mouseX, y: mouseY };
    },
    get clicked() {
      return clicked;
    },
    // Call at the end of each frame: a press counts for exactly one frame.
    endFrame() {
      pressed.clear();
      clicked = false;
    },
  };
}
