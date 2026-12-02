// Keyboard + mouse state, in canvas coordinates.
// ORBITGUARD's own code, written for this entry.

/** Live input state. The game reads it every frame; main.js writes it. */
export const input = {
  /** Mouse position in canvas pixels (null until the mouse first moves over the canvas). */
  mouseX: null,
  mouseY: null,
  /** Whether the primary mouse button is held. */
  mouseDown: false,
  /** Keys currently held, by `event.key` (lowercased for letters). */
  keys: new Set(),
  /** True while the pointer is over the canvas. */
  overCanvas: false,

  /** True while ArrowLeft or A is held. */
  get left() {
    return this.keys.has('arrowleft') || this.keys.has('a');
  },
  /** True while ArrowRight or D is held. */
  get right() {
    return this.keys.has('arrowright') || this.keys.has('d');
  },
  /** True while Space is held. */
  get fire() {
    return this.keys.has(' ') || this.mouseDown;
  },
};

/** Attach listeners to `canvas`. Coordinates are converted to canvas pixels. */
export function bindInput(canvas, onPress) {
  const toCanvas = (e) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * canvas.width,
      y: ((e.clientY - r.top) / r.height) * canvas.height,
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.overCanvas = true;
  });
  canvas.addEventListener('mouseenter', () => {
    input.overCanvas = true;
  });
  canvas.addEventListener('mouseleave', () => {
    input.overCanvas = false;
  });
  canvas.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const p = toCanvas(e);
    input.mouseX = p.x;
    input.mouseY = p.y;
    input.mouseDown = true;
    onPress('mouse');
  });
  window.addEventListener('mouseup', (e) => {
    if (e.button === 0) input.mouseDown = false;
  });
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    if (k === ' ' || k.startsWith('arrow')) e.preventDefault();
    if (!e.repeat) {
      input.keys.add(k);
      onPress(k);
    }
  });
  window.addEventListener('keyup', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key.toLowerCase();
    input.keys.delete(k);
  });
  window.addEventListener('blur', () => {
    input.keys.clear();
    input.mouseDown = false;
  });
}
