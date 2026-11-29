// Clash of Embers — keyboard and mouse input.
// One clear job: turn raw DOM events into a small per-player action state the
// combat code reads once per frame. Edge-triggered presses (jump, attacks)
// are consumed by the game loop so one key press is one move.

export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.pressed = new Set();
    this.mouse = { x: 0, y: 0, clicked: false, down: false };
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) e.preventDefault();
      if (!e.repeat) this.pressed.add(e.code);
      this.keys.add(e.code);
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.code));
    window.addEventListener('blur', () => { this.keys.clear(); this.pressed.clear(); });

    const toGame = (e) => {
      const r = canvas.getBoundingClientRect();
      return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
    };
    canvas.addEventListener('mousemove', (e) => { const p = toGame(e); this.mouse.x = p.x; this.mouse.y = p.y; });
    canvas.addEventListener('mousedown', (e) => { const p = toGame(e); this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.down = true; this.mouse.clicked = true; });
    window.addEventListener('mouseup', () => { this.mouse.down = false; });
  }

  down(code) { return this.keys.has(code); }
  wasPressed(code) { return this.pressed.has(code); }

  // Read one player's held directions and freshly pressed actions this frame.
  player(map) {
    return {
      left: this.down(map.left),
      right: this.down(map.right),
      jump: this.wasPressed(map.jump),
      block: this.down(map.block),
      jab: this.wasPressed(map.jab),
      kick: this.wasPressed(map.kick),
      special: this.wasPressed(map.special),
    };
  }

  // Call at the end of every frame so edge presses do not repeat.
  endFrame() {
    this.pressed.clear();
    this.mouse.clicked = false;
  }
}
