// Maze: a new maze to solve by eye, from green to red, then the way through. On flaps the way
// is shown 20 seconds later; on flip dots a trail finds it, dead ends and all.

const rnd = (n) => Math.floor(Math.random() * n);

/** A maze of rows × cols rooms with one way between any two: `open` holds each room's doors. */
function build(rows, cols) {
  const open = new Uint8Array(rows * cols), seen = new Uint8Array(rows * cols), stack = [0];
  seen[0] = 1;
  while (stack.length) {
    const p = stack[stack.length - 1], r = Math.floor(p / cols), c = p % cols, ways = [];
    if (r > 0 && !seen[p - cols]) ways.push([p - cols, 1, 2]);
    if (r < rows - 1 && !seen[p + cols]) ways.push([p + cols, 2, 1]);
    if (c > 0 && !seen[p - 1]) ways.push([p - 1, 4, 8]);
    if (c < cols - 1 && !seen[p + 1]) ways.push([p + 1, 8, 4]);
    if (!ways.length) { stack.pop(); continue; }
    const [q, out, back] = ways[rnd(ways.length)];
    open[p] |= out; open[q] |= back; seen[q] = 1; stack.push(q);
  }
  return open;
}
const STEPS = (cols) => [[1, -cols], [2, cols], [4, -1], [8, 1]];

/** The steps from the first room to the last one by trying the nearest way out first: every room as it's reached, and the way through. */
function solve(open, cols) {
  const end = open.length - 1, from = new Int16Array(open.length).fill(-1), tried = [], stack = [0];
  from[0] = 0;
  while (stack.length) {
    const p = stack.pop();
    tried.push(p);
    if (p === end) break;
    for (const [bit, d] of STEPS(cols)) if (open[p] & bit && from[p + d] < 0) { from[p + d] = p; stack.push(p + d); }
  }
  const way = [end];
  while (way[0] !== 0) way.unshift(from[way[0]]);
  return { tried, from, way };
}

function onFlaps(ctx) {
  const { rows, cols } = ctx.board, R = (rows + 1) >> 1, C = (cols + 1) >> 1, h = 2 * R - 1, w = 2 * C - 1;
  const last = ctx.store.get("flaps"), again = last && last.R === R && last.C === C && !last.solved;
  const open = again ? Uint8Array.from(last.open) : build(R, C);
  const g = Array.from({ length: h }, () => Array(w).fill(67));
  open.forEach((doors, p) => {
    const r = 2 * Math.floor(p / C), c = 2 * (p % C);
    g[r][c] = 0;
    if (doors & 2) g[r + 1][c] = 0;
    if (doors & 8) g[r][c + 1] = 0;
  });
  if (again) {
    const { way } = solve(open, C), at = (p) => [2 * Math.floor(p / C), 2 * (p % C)];
    way.forEach((p, i) => {
      const [r, c] = at(p), [r2, c2] = at(way[Math.max(0, i - 1)]);
      g[r][c] = g[(r + r2) / 2][(c + c2) / 2] = 65;
    });
  }
  g[0][0] = 66; g[h - 1][w - 1] = 63;
  ctx.store.set("flaps", { R, C, open: Array.from(open), solved: !!again });
  return g;
}

function onDots(ctx) {
  const { width: W, height: H } = ctx.board.dots, S = 5, R = Math.floor((H - 1) / S), C = Math.floor((W - 1) / S);
  const open = build(R, C), { tried, from, way } = solve(open, C), x0 = (W - C * S - 1) >> 1, y0 = (H - R * S - 1) >> 1;
  const X = (p) => x0 + (p % C) * S + 1, Y = (p) => y0 + Math.floor(p / C) * S + 1;
  const base = ctx.canvas();
  base.rect(x0, y0, C * S + 1, R * S + 1, "blue").rect(x0 + 1, y0 + 1, C * S - 1, R * S - 1, 0);
  for (let p = 0; p < open.length; p++) {
    const r = Math.floor(p / C), c = p % C;
    if (c < C - 1 && !(open[p] & 8)) base.rect(x0 + (c + 1) * S, y0 + r * S, 1, S + 1, "blue");
    if (r < R - 1 && !(open[p] & 2)) base.rect(x0 + c * S, y0 + (r + 1) * S, S + 1, 1, "blue");
  }
  const end = open.length - 1, ends = (c) => c.rect(X(0), Y(0), 4, 4, "green").rect(X(end), Y(end), 4, 4, "red");
  // The trail is two dots wide with a dark dot either side, so it stands out from the thin
  // walls on a board of one colour too
  const mark = (c, p, q, ink) => c.rect(Math.min(X(p), X(q)) + 1, Math.min(Y(p), Y(q)) + 1, Math.abs(X(p) - X(q)) + 2, Math.abs(Y(p) - Y(q)) + 2, ink);
  const n = 64, still = 8, search = 48;
  let trail = base.copy(), done = 0;
  const won = base.copy();
  way.forEach((p, i) => { if (i) mark(won, p, way[i - 1], "yellow"); });
  ends(won); ends(trail);
  return ctx.clip(n, { fps: 4, loop: false }, (_, f) => {
    if (f < still) return trail.copy();
    if (f < still + search) {
      const to = Math.ceil((f - still + 1) / search * tried.length);
      for (; done < to; done++) mark(trail, tried[done], from[tried[done]], "orange");
      const c = ends(trail.copy()), p = tried[to - 1];
      return c.rect(X(p), Y(p), 4, 4, "white");
    }
    // The way through, blinking as it appears
    return f < still + search + 4 && f % 2 ? base.copy() : won.copy();
  });
}

export default function (ctx) {
  const card = { characters: onFlaps(ctx), color: "none" };
  if (ctx.board.dots) card.dots = onDots(ctx);
  return card;
}
