// Keyboard + mouse input. Tracks held keys, click-to-move targets and
// one-shot action presses (start / pause / restart / mute / fullscreen).

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set(); // keys pressed since last consume
    this.mouse = { x: 0, y: 0, down: false };
    this.moveTarget = null; // {x, y} in canvas coords, or null
    this.canvas = canvas;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) {
        event.preventDefault();
      }
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      if (!event.repeat) this.pressed.add(key);
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      this.keys.delete(key);
    });
    canvas.addEventListener('pointerdown', (event) => {
      const rect = canvas.getBoundingClientRect();
      const x = ((event.clientX - rect.left) / rect.width) * canvas.width;
      const y = ((event.clientY - rect.top) / rect.height) * canvas.height;
      this.mouse.x = x;
      this.mouse.y = y;
      this.mouse.down = true;
      this.moveTarget = { x, y };
    });
    window.addEventListener('pointerup', () => {
      this.mouse.down = false;
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
    });
  }

  // True while any of the given keys is held.
  held(...names) {
    return names.some((name) => this.keys.has(name));
  }

  // True once for a key pressed since the last call; consumes it.
  wasPressed(...names) {
    for (const name of names) {
      if (this.pressed.has(name)) {
        this.pressed.delete(name);
        return true;
      }
    }
    return false;
  }

  clearPressed() {
    this.pressed.clear();
  }

  // WASD / arrow movement vector, normalized.
  moveVector() {
    let dx = 0;
    let dy = 0;
    if (this.held('a', 'ArrowLeft')) dx -= 1;
    if (this.held('d', 'ArrowRight')) dx += 1;
    if (this.held('w', 'ArrowUp')) dy -= 1;
    if (this.held('s', 'ArrowDown')) dy += 1;
    if (dx !== 0 || dy !== 0) {
      const len = Math.hypot(dx, dy);
      return { x: dx / len, y: dy / len };
    }
    return null;
  }

  clearMoveTarget() {
    this.moveTarget = null;
  }
}
