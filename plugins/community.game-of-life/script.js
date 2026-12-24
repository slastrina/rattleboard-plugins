// Game of Life: Conway's cellular automaton, one generation every run (every 10 seconds). The
// edges wrap round. Cells are coloured by age, so you can see what's new (yellow) and what has
// lasted (green, then blue, then violet). When it dies out or settles into a loop it starts
// again from a random soup or a famous pattern. The board is kept in the store.
//
// On a flip-dot board the world is much bigger (a cell is 2 × 2 dots) and runs live: each run
// works out the next ten seconds as a clip, carrying on where the last one stopped.

const AGE_COLOURS = [65, 66, 66, 67, 67, 67, 68]; // 1, 2-3, 4-6, 7+
const ONE = { green: 66, yellow: 65, orange: 64, red: 63, blue: 67, violet: 68, white: 69 };
const MAX_GENERATIONS = 400;

// Patterns, as rows of "#" and "."
const PATTERNS = {
  glider: [".#.", "..#", "###"],
  "r-pentomino": [".##", "##.", ".#."],
  acorn: [".#.....", "...#...", "##..###"],
  "diehard": ["......#.", "##......", ".#...###"],
  "lightweight spaceship": [".#..#", "#....", "#...#", "####."],
  pulsar: ["..###...###..", ".............", "#....#.#....#", "#....#.#....#", "#....#.#....#", "..###...###.."],
};

function seed(rows, cols) {
  const cells = Array(rows * cols).fill(0);
  const names = Object.keys(PATTERNS).filter((n) => PATTERNS[n].length <= rows && PATTERNS[n][0].length <= cols);
  if (Math.random() < 0.35 && names.length) {
    const name = names[Math.floor(Math.random() * names.length)];
    const p = PATTERNS[name];
    const top = Math.floor((rows - p.length) / 2), left = Math.floor((cols - p[0].length) / 2);
    p.forEach((line, r) => [...line].forEach((ch, c) => ch === "#" && (cells[(top + r) * cols + left + c] = 1)));
    return { cells, name };
  }
  for (let i = 0; i < cells.length; i++) cells[i] = Math.random() < 0.32 ? 1 : 0;
  return { cells, name: "random soup" };
}

function next(cells, rows, cols) {
  const out = Array(cells.length).fill(0);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      let n = 0;
      for (let dr = -1; dr <= 1; dr++)
        for (let dc = -1; dc <= 1; dc++) {
          if (!dr && !dc) continue;
          if (cells[((r + dr + rows) % rows) * cols + ((c + dc + cols) % cols)]) n++;
        }
      const age = cells[r * cols + c];
      out[r * cols + c] = age ? (n === 2 || n === 3 ? Math.min(age + 1, 99) : 0) : n === 3 ? 1 : 0;
    }
  return out;
}

const shape = (cells) => cells.map((a) => (a ? "#" : ".")).join("");

// The bigger world: a cell a byte (its age), so a generation is quick to work out.
const CELL = 2, FPS = 5, FRAMES = 50;
function grow(a, w, h) {
  const out = new Uint8Array(w * h);
  let changed = 0;
  for (let y = 0; y < h; y++) {
    const up = (y ? y - 1 : h - 1) * w, at = y * w, down = (y + 1 < h ? y + 1 : 0) * w;
    // Three columns of three, moving along with the cell
    let left = (a[up + w - 1] ? 1 : 0) + (a[at + w - 1] ? 1 : 0) + (a[down + w - 1] ? 1 : 0);
    let mid = (a[up] ? 1 : 0) + (a[at] ? 1 : 0) + (a[down] ? 1 : 0);
    for (let x = 0; x < w; x++) {
      const r = x + 1 < w ? x + 1 : 0;
      const right = (a[up + r] ? 1 : 0) + (a[at + r] ? 1 : 0) + (a[down + r] ? 1 : 0);
      const n = left + mid + right, age = a[at + x];
      if (age ? n === 3 || n === 4 : n === 3) out[at + x] = age < 99 ? age + 1 : 99;
      if (!age !== !out[at + x]) changed++;
      left = mid;
      mid = right;
    }
  }
  return { cells: out, changed };
}
const pack = (a) => Array.from(a, (v) => String.fromCharCode(48 + Math.min(v, 9))).join("");
const unpack = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 48);

function live(ctx, one) {
  const w = Math.floor(ctx.board.dots.width / CELL), h = Math.floor(ctx.board.dots.height / CELL);
  let s = ctx.store.get("dots");
  let a = s && s.w === w && s.h === h && !s.over ? unpack(s.cells) : null;
  const gen = a ? s.gen : 0;
  if (!a) a = Uint8Array.from(seed(h, w).cells);
  let quiet = 0;
  const dots = ctx.clip(FRAMES, { fps: FPS, loop: false }, (c) => {
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i++) {
        const age = a[i];
        if (!age) continue;
        // One rect for each run of cells the same colour
        const colour = one ? one - 61 : AGE_COLOURS[Math.min(age, AGE_COLOURS.length) - 1] - 61;
        c.rect(x * CELL, y * CELL, CELL, CELL, colour);
      }
    const n = grow(a, w, h);
    a = n.cells;
    if (n.changed < 40) quiet++;
  });
  // Still lifes and blinkers are all that's left, or it has run for long enough: start again.
  ctx.store.set("dots", { w, h, cells: pack(a), gen: gen + FRAMES, over: quiet > FRAMES / 2 || gen > 1500 });
  return dots;
}

export default function (ctx) {
  const { rows, cols } = ctx.board;
  let s = ctx.store.get("life");
  if (!s || s.rows !== rows || s.cols !== cols || s.restart) {
    const fresh = seed(rows, cols);
    s = { rows, cols, cells: fresh.cells, name: fresh.name, gen: 0, seen: [], stale: 0 };
  } else {
    s.cells = next(s.cells, rows, cols);
    s.gen++;
    // Dead, looping (the same shape as one of the last 12 generations) or old: a few more
    // generations to look at it, then start again.
    const now = shape(s.cells);
    const looping = s.seen.includes(now);
    s.seen = [now, ...s.seen].slice(0, 12);
    if (!s.cells.some(Boolean) || looping || s.gen >= MAX_GENERATIONS) s.stale++;
    if (s.stale >= 4) s.restart = true;
  }
  ctx.store.set("life", s);

  const one = ONE[ctx.settings.colour];
  const grid = [];
  for (let r = 0; r < rows; r++)
    grid.push(s.cells.slice(r * cols, (r + 1) * cols).map((age) => (!age ? 0 : one || AGE_COLOURS[Math.min(age, AGE_COLOURS.length) - 1])));
  ctx.log(`${s.name}, generation ${s.gen}, ${s.cells.filter(Boolean).length} alive`);
  return { characters: grid, color: "none", dots: ctx.board.dots ? live(ctx, one) : undefined };
}
