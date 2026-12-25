// Fireworks: a new show every time it comes round. On flaps, bursts of colour tiles over a
// row of rooftops; on flip dots, rockets climb and burst over a skyline, in a loop.

const TILES = [63, 64, 65, 66, 67, 68];
const INKS = ["red", "orange", "yellow", "green", "blue", "violet"];
const rnd = (n) => Math.floor(Math.random() * n);

function tiles(rows, cols) {
  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  const put = (r, c, v) => { if (r >= 0 && c >= 0 && r < rows && c < cols) g[r][c] = v; };
  const big = rows >= 5, step = big ? 7 : 5;
  const count = Math.max(1, Math.floor(cols / step)), gap = cols / count, first = rnd(6);
  for (let i = 0; i < count; i++) {
    const r = big ? 2 + (i % 2 ? rnd(Math.max(1, rows - 5)) : 0) : 1, c = Math.floor((i + 0.5) * gap), v = TILES[(first + i) % 6];
    put(r, c, 69);
    // Tiles are taller than wide, so a burst is wider than it is high
    for (const [dr, dc] of [[0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1]]) put(r + dr, c + dc, v);
    if (big) for (const [dr, dc] of [[-2, 0], [2, 0]]) put(r + dr, c + dc, v);
  }
  return g;
}

function show(ctx) {
  const { width: W, height: H } = ctx.board.dots, n = 90, life = 24;
  const back = ctx.canvas();
  for (let x = 0; x < W; ) {
    const w = 6 + rnd(9), h = Math.round(H * (0.08 + Math.random() * 0.14));
    back.line(x, H - h, x + w - 1, H - h, "blue").line(x, H - h, x, H - 1, "blue").line(x + w - 1, H - h, x + w - 1, H - 1, "blue");
    for (let y = H - h + 2; y < H - 1; y += 2) for (let i = x + 2; i < x + w - 2; i += 2) if (Math.random() < 0.3) back.set(i, y, "yellow");
    x += w;
  }
  const count = Math.max(5, Math.round(W / 16)), first = rnd(6);
  const shots = Array.from({ length: count }, (_, i) => ({
    x: W * (0.08 + 0.84 * ((i * 0.618 + 0.2) % 1)), y: H * (0.2 + Math.random() * 0.28), from: Math.floor(i * n / count),
    r: H * (0.24 + Math.random() * 0.16), ink: INKS[(first + i) % 6], arms: 12 + 2 * rnd(4), turn: Math.random(),
  }));
  return ctx.clip(n, { fps: 12 }, (_, f) => {
    const c = back.copy();
    for (const s of shots) {
      const t = (f - s.from + n) % n;
      if (t < 10) { const y = H - (H - s.y) * Math.sqrt(t / 10); c.line(s.x, y, s.x, y + 2, "white"); continue; }
      const age = (t - 10) / life;
      if (age > 1) continue;
      const out = s.r * Math.sqrt(age), drop = age * age * H * 0.14;
      for (let ring = 1; ring <= 3; ring++) for (let a = 0; a < s.arms; a++) {
        if (age > 0.6 && (a * 5 + ring + f) % 3 === 0) continue;
        const an = (a + s.turn + ring * 0.5) * 2 * Math.PI / s.arms, d = out * ring / 3;
        c.set(Math.round(s.x + d * Math.cos(an)), Math.round(s.y + d * Math.sin(an) + drop), ring === 1 ? "white" : s.ink);
      }
    }
    return c;
  });
}

export default function (ctx) {
  const card = { characters: tiles(ctx.board.rows, ctx.board.cols), color: "none" };
  if (ctx.board.dots) card.dots = show(ctx);
  return card;
}
