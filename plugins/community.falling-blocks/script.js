// Falling blocks: a stacking game that plays itself. It looks at every way to put the next
// piece down and takes the tidiest. The game is kept in the store, so it carries on from run
// to run. On flaps a piece lands every 10 seconds; on flip dots you watch them fall.

const SHAPES = [
  [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 1]],
  [[0, 1], [0, 2], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 0], [1, 0], [1, 1], [1, 2]], [[0, 2], [1, 0], [1, 1], [1, 2]],
];
// Colours 2 to 8 are red to white, as in a picture; tiles are 61 more
const INK = [6, 4, 7, 5, 2, 8, 3];

function turned(cells) {
  const t = cells.map(([r, c]) => [c, -r]), r0 = Math.min(...t.map((p) => p[0])), c0 = Math.min(...t.map((p) => p[1]));
  return t.map(([r, c]) => [r - r0, c - c0]);
}
const TURNS = SHAPES.map((s) => {
  const all = [s];
  for (let i = 0; i < 3; i++) all.push(turned(all[i]));
  const seen = new Set();
  return all.filter((cells) => { const k = JSON.stringify([...cells].sort((a, b) => a[0] - b[0] || a[1] - b[1])); return !seen.has(k) && seen.add(k); });
});

const hits = (g, cells, r, c) => cells.some(([y, x]) => r + y >= g.rows || (r + y >= 0 && g.well[r + y][c + x]));

/** The best place for a piece: few holes, a low and level stack, full rows. */
function plan(g, kind) {
  let best = null;
  for (const cells of TURNS[kind]) {
    const wide = Math.max(...cells.map((p) => p[1])) + 1;
    for (let c = 0; c + wide <= g.cols; c++) {
      let r = 0;
      if (hits(g, cells, r, c)) continue;
      while (!hits(g, cells, r + 1, c)) r++;
      const on = new Set(cells.map(([y, x]) => (r + y) * g.cols + c + x));
      let holes = 0, sum = 0, rough = 0, last = -1, full = 0;
      for (let x = 0; x < g.cols; x++) {
        let top = 0;
        for (let y = 0; y < g.rows; y++) {
          if (g.well[y][x] || on.has(y * g.cols + x)) { if (!top) top = g.rows - y; } else if (top) holes++;
        }
        sum += top;
        if (last >= 0) rough += Math.abs(top - last);
        last = top;
      }
      for (const y of new Set(cells.map((p) => r + p[0]))) if (g.well[y].every((v, x) => v || on.has(y * g.cols + x))) full++;
      const score = full * 7.6 - sum * 0.51 - holes * 3.6 - rough * 1.8 * 0.1;
      if (!best || score > best.score) best = { cells, r, c, score };
    }
  }
  return best;
}
const fresh = (rows, cols) => ({ rows, cols, well: Array.from({ length: rows }, () => Array(cols).fill(0)), lines: 0, next: Math.floor(Math.random() * 7) });
const land = (g, p, kind) => p.cells.forEach(([y, x]) => { g.well[p.r + y][p.c + x] = INK[kind]; });
function sweep(g) {
  const left = g.well.filter((row) => row.some((v) => !v)), n = g.rows - left.length;
  g.well = [...Array.from({ length: n }, () => Array(g.cols).fill(0)), ...left];
  g.lines += n;
  return n;
}
function load(ctx, key, rows, cols) {
  const g = ctx.store.get(key);
  return g && g.rows === rows && g.cols === cols ? g : fresh(rows, cols);
}

function onFlaps(ctx) {
  const { rows, cols } = ctx.board, W = Math.min(10, cols - 2);
  let g = load(ctx, "flaps", rows, W);
  const kind = g.next;
  let p = plan(g, kind);
  if (!p) { g = fresh(rows, W); p = plan(g, kind); }
  if (p) land(g, p, kind);
  const out = Array.from({ length: rows }, () => Array(cols).fill(0)), roomy = cols >= W + 12;
  const left = roomy ? 1 : (cols - W - 2) >> 1;
  g.well.forEach((row, y) => { out[y][left] = out[y][left + W + 1] = 69; row.forEach((v, x) => { out[y][left + 1 + x] = v ? v + 61 : 0; }); });
  sweep(g);
  if (roomy && rows >= 4) {
    const at = left + W + 4, top = (rows - 2) >> 1;
    [12, 9, 14, 5, 19].forEach((v, i) => { out[top][at + i] = v; });
    [...String(g.lines)].forEach((ch, i) => { out[top + 1][at + i] = ch === "0" ? 36 : 26 + Number(ch); });
  }
  g.next = Math.floor(Math.random() * 7);
  ctx.store.set("flaps", g);
  return out;
}

function onDots(ctx) {
  const { width: W, height: H } = ctx.board.dots, S = H >= 40 ? 3 : 2, rows = Math.floor(H / S), cols = 10, fps = 10;
  let g = load(ctx, "dots", rows, cols), piece = null, y = 0, flash = 0;
  const x0 = (W - cols * S) >> 1, y0 = H - rows * S;
  let stack = null;
  const box = (c, r, k, v) => c.rect(x0 + k * S, y0 + r * S, S > 2 ? S - 1 : S, S > 2 ? S - 1 : S, v);
  const redraw = () => {
    stack = ctx.canvas();
    stack.line(x0 - 2, 0, x0 - 2, H - 1, "white").line(x0 + cols * S + 1, 0, x0 + cols * S + 1, H - 1, "white");
    g.well.forEach((row, r) => row.forEach((v, k) => { if (v) box(stack, r, k, v); }));
    const room = x0 - 4, big = room >= 36 ? 2 : 1, n = String(g.lines);
    if (room >= 30) stack.text("LINES", (room - stack.textWidth("LINES")) >> 1, (H >> 1) - 10, "on").text(n, (room - stack.textWidth(n, big)) >> 1, H >> 1, "yellow", big);
    if (room >= 24) {
      const at = x0 + cols * S + 4;
      if (room >= 30) stack.text("NEXT", at + ((room - stack.textWidth("NEXT")) >> 1), (H >> 1) - 10, "on");
      SHAPES[g.next].forEach(([r, k]) => stack.rect(at + (room >> 1) - 6 + k * 4, (H >> 1) + r * 4, 3, 3, INK[g.next]));
    }
  };
  const start = () => {
    const kind = g.next, p = plan(g, kind);
    g.next = Math.floor(Math.random() * 7);
    if (!p) { g = fresh(rows, cols); redraw(); return start(); }
    piece = { ...p, kind }; y = 0;
    redraw();
  };
  start();
  const dots = ctx.clip(10 * fps, { fps, loop: false }, () => {
    if (flash && !--flash) { sweep(g); start(); }
    const c = stack.copy();
    if (flash) {
      // Full rows blink before they go
      if (flash % 2) g.well.forEach((row, r) => { if (row.every((v) => v)) c.rect(x0, y0 + r * S, cols * S, S, 0); });
      return c;
    }
    piece.cells.forEach(([r, k]) => box(c, y + r, piece.c + k, INK[piece.kind]));
    if (y < piece.r) y = Math.min(piece.r, y + (y > 3 ? 2 : 1));
    else {
      land(g, piece, piece.kind);
      if (g.well.some((row) => row.every((v) => v))) { redraw(); flash = 5; } else start();
    }
    return c;
  });
  // The next run starts with no piece in the air and no full rows
  if (flash) sweep(g);
  ctx.store.set("dots", g);
  return dots;
}

export default function (ctx) {
  const card = { characters: onFlaps(ctx), color: "none" };
  if (ctx.board.dots) card.dots = onDots(ctx);
  return card;
}
