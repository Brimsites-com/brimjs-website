// The Brim mark of the hero: the B drawn from cells, in the logo's own four tones and proportions. It builds itself
// from the ground up once, when the page opens, then stands still, so the eye goes back to the headline and the
// command. Under the pointer it shatters, and finds its shape again.
// The mark of studio.brimsites.com, here on a light ground and without the rebuilding that repeats there.
//
// The canvas covers the whole hero so the pieces can fly over the text; it never takes a click. The box the mark
// sits in (`.bmark`) is what the pointer is read on.

/** The logo's four tones, from its top to its foot. */
const RAMP = ["#ff923a", "#ff6928", "#ff4629", "#ff2f3b"];
/** The two pale tones a cell passes through while it is being placed, on the page's white. */
const DIM = ["#ffe3d6", "#ffb394"];
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const clamp01 = (value: number): number => (value < 0 ? 0 : value > 1 ? 1 : value);

interface Cell {
  hx: number;
  hy: number;
  ox: number;
  oy: number;
  vx: number;
  vy: number;
  rot: number;
  vr: number;
  free: number;
  tone: number;
  row: number;
  ord: number;
}

const COLS = 24;
const ROWS = 33;
/** The logo is drawn 610 units wide from x = 337, and from y = 202 down. */
const UNIT = 610 / COLS;
/** The page is drawn first; then the mark takes this long to build. */
const WAIT = 0.25;
const IN = 2.6;

/** Which tone of the ramp the logo has at a point of its own drawing, or -1 where it is empty. */
function logoTone(x: number, y: number): number {
  if (x >= 760 && x <= 938 && y >= 202 && y <= 388) return 0;
  if (x < 337 || y < 303 || y > 1038) return -1;
  const edge = y < 451 ? 712 : y < 707 ? 876 : y < 942 ? 947 : 876;
  if (x > edge) return -1;
  if (x >= 509 && x <= 699 && y >= 469 && y <= 607) return -1;
  if (x >= 509 && x <= 749 && y >= 751 && y <= 885) return -1;
  if (x <= 509 && y <= 469) return 0;
  if (y >= 607 && y <= 751 && (x <= 509 || (x >= 699 && x <= 876))) return 2;
  if (y <= 751 && x <= 876) return 1;
  return 3;
}

function makeMark(canvas: HTMLCanvasElement): void {
  const hero = canvas.parentElement;
  const host = hero?.querySelector<HTMLElement>(".bmark");
  const ctx = canvas.getContext("2d");
  if (!hero || !host || !ctx) return;

  let W = 0;
  let H = 0;
  let hostW = 0;
  let bx = 0;
  let by = 0;
  let pitch = 16;
  let size = 13;
  let cells: Cell[] = [];
  let clock = 0;
  let prev = 0;
  let visible = true;
  let lastShatter = -10;
  let live = true;
  const pointer = { on: false, x: 0, y: 0 };

  function build(): void {
    const inset = (pitch - size) / 2;
    cells = [];
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const tone = logoTone(337 + (c + 0.5) * UNIT, 202 + (r + 0.5) * UNIT);
        if (tone < 0) continue;
        cells.push({
          hx: bx + c * pitch + inset,
          hy: by + r * pitch + inset,
          ox: 0,
          oy: 0,
          vx: 0,
          vy: 0,
          rot: 0,
          vr: 0,
          free: 0,
          tone,
          row: r,
          ord: (ROWS - 1 - r + c / COLS) / ROWS,
        });
      }
    }
  }

  /** How much of a cell is there: the mark is built once, row by row from the ground, and then stays whole. */
  function amount(cell: Cell): number {
    if (reducedMotion) return 1;
    const t = clock - WAIT;
    if (t < 0) return 0;
    if (t < IN) return clamp01((t / IN - cell.ord * 0.85) / 0.15);
    return 1;
  }

  function box(x: number, y: number, s: number): void {
    if (ctx!.roundRect) {
      ctx!.beginPath();
      ctx!.roundRect(x, y, s, s, s * 0.2);
      ctx!.fill();
    } else {
      ctx!.fillRect(x, y, s, s);
    }
  }

  function draw(): void {
    // Only the mark's own cells are drawn: the places around and inside it stay the page's ground.
    ctx!.clearRect(0, 0, W, H);
    for (const cell of cells) {
      const a = amount(cell);
      if (a <= 0) continue;
      const s = a < 1 ? size * Math.min(1.12, 0.3 + 0.7 * a + 0.2 * Math.sin(Math.PI * a)) : size;
      const x = cell.hx + cell.ox + (size - s) / 2;
      const y = cell.hy + cell.oy + (size - s) / 2;
      ctx!.fillStyle = a < 0.4 ? DIM[0] : a < 0.8 ? DIM[1] : RAMP[cell.tone];
      if (Math.abs(cell.rot) > 0.01) {
        ctx!.save();
        ctx!.translate(x + s / 2, y + s / 2);
        ctx!.rotate(cell.rot);
        box(-s / 2, -s / 2, s);
        ctx!.restore();
      } else {
        box(x, y, s);
      }
    }
  }

  /** Moves the cells by a moment of time, and says whether any of them is still on its way. */
  function step(dt: number): boolean {
    clock += dt;
    let moving = false;
    const reach = pitch * 4;
    for (const cell of cells) {
      if (clock < cell.free) {
        // In flight: it falls a little and slows down.
        const drag = 1 - 1.8 * dt;
        cell.vy += 700 * dt;
        cell.vx *= drag;
        cell.vy *= drag;
      } else {
        // Pulled back to its place, and pushed away by the pointer while it is near.
        let ax = -70 * cell.ox - 11 * cell.vx;
        let ay = -70 * cell.oy - 11 * cell.vy;
        let pushed = false;
        if (pointer.on) {
          const dx = cell.hx + cell.ox + size / 2 - pointer.x;
          const dy = cell.hy + cell.oy + size / 2 - pointer.y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < reach) {
            const f = 2400 * (1 - d / reach) ** 2;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
            pushed = true;
          }
        }
        if (!pushed && atRest(cell)) {
          // Home: it is put exactly in its place, and no longer counts as moving.
          cell.ox = cell.oy = cell.vx = cell.vy = cell.rot = cell.vr = 0;
          continue;
        }
        cell.vx += ax * dt;
        cell.vy += ay * dt;
        cell.vr += (-60 * cell.rot - 9 * cell.vr) * dt;
      }
      moving = true;
      cell.ox += cell.vx * dt;
      cell.oy += cell.vy * dt;
      cell.rot += cell.vr * dt;
    }
    return moving;
  }

  /** Whether a cell is in its place and still, as near as the eye can tell. */
  function atRest(cell: Cell): boolean {
    return (
      Math.abs(cell.ox) < 0.05 &&
      Math.abs(cell.oy) < 0.05 &&
      Math.abs(cell.vx) < 1 &&
      Math.abs(cell.vy) < 1 &&
      Math.abs(cell.rot) < 0.003 &&
      Math.abs(cell.vr) < 0.03
    );
  }

  function shatter(x: number, y: number): void {
    if (clock - lastShatter < 0.5) return;
    lastShatter = clock;
    const reach = pitch * 14;
    for (const cell of cells) {
      const dx = cell.hx + size / 2 - x;
      const dy = cell.hy + size / 2 - y;
      const d = Math.sqrt(dx * dx + dy * dy) || 1;
      const fall = 1 / (1 + (d / reach) ** 2);
      const speed = (260 + Math.random() * 620) * (0.45 + 0.55 * fall);
      cell.vx += (dx / d) * speed + (Math.random() - 0.5) * 240;
      cell.vy += (dy / d) * speed + (Math.random() - 0.5) * 240 - 120;
      cell.vr = (Math.random() - 0.5) * 16;
      cell.free = clock + 0.45 + Math.random() * 0.4 + (ROWS - 1 - cell.row) * 0.012;
    }
  }

  function resize(): void {
    const heroBox = hero!.getBoundingClientRect();
    const hostBox = host!.getBoundingClientRect();
    const width = Math.round(hostBox.width);
    if (!width) {
      // The mark has no place on this screen (a phone or a tablet): nothing of it stays drawn.
      if (hostW) ctx!.clearRect(0, 0, W, H);
      hostW = 0;
      return;
    }
    const canvasBox = canvas.getBoundingClientRect();
    const w = Math.round(canvasBox.width);
    const h = Math.round(canvasBox.height);
    const x = hostBox.left - heroBox.left;
    const y = hostBox.top - heroBox.top;
    if (w === W && h === H && width === hostW && Math.abs(x - bx) < 0.5 && Math.abs(y - by) < 0.5) return;
    W = w;
    H = h;
    hostW = width;
    bx = x;
    by = y;
    pitch = hostBox.width / COLS;
    size = pitch * 0.84;
    build();
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw();
  }

  function loop(now: number): void {
    const dt = Math.min((now - prev) / 1000, 1 / 30);
    prev = now;
    if (visible && hostW && dt > 0) {
      // Once it is built and every cell is home, nothing is drawn again until the pointer stirs it: the frame
      // after the last movement is the one that stays.
      const moving = step(dt) || clock < WAIT + IN;
      if (moving || live) draw();
      live = moving;
    }
    requestAnimationFrame(loop);
  }

  function at(event: PointerEvent): void {
    const heroBox = hero!.getBoundingClientRect();
    pointer.x = event.clientX - heroBox.left;
    pointer.y = event.clientY - heroBox.top;
  }

  const sizes = new ResizeObserver(resize);
  sizes.observe(hero);
  sizes.observe(host);
  new IntersectionObserver((entries) => {
    visible = entries[0].isIntersecting;
  }).observe(hero);
  resize();

  if (reducedMotion) return;
  host.addEventListener("pointerenter", (event) => {
    at(event);
    pointer.on = true;
    shatter(pointer.x, pointer.y);
  });
  host.addEventListener("pointermove", (event) => {
    at(event);
    pointer.on = true;
  });
  host.addEventListener("pointerdown", (event) => {
    at(event);
    shatter(pointer.x, pointer.y);
  });
  host.addEventListener("pointerleave", () => {
    pointer.on = false;
  });
  requestAnimationFrame((now) => {
    prev = now;
    requestAnimationFrame(loop);
  });
}

document.querySelectorAll<HTMLCanvasElement>("canvas[data-mark]").forEach(makeMark);
