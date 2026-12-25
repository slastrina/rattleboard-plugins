// Lava lamp: blobs that drift, merge and part. On flaps, a still of the lamp in colour tiles
// that moves on every minute; on flip dots it flows, in a loop with no seam.

const COLOURS = { red: ["red", "orange", 63, 64], blue: ["blue", "white", 67, 69], green: ["green", "yellow", 66, 65], violet: ["violet", "red", 68, 63] };

// Each blob goes round in whole turns, so the end of the loop meets its start.
function blobs(W, H, count) {
  return Array.from({ length: count }, (_, i) => ({
    x: W * (i + 0.5) / count, y: Math.random() * 2 * Math.PI, sway: Math.random() * 2 * Math.PI,
    turns: i % 3 === 2 ? 2 : 1, r: H * (0.17 + 0.09 * Math.random()),
  }));
}
function at(list, W, H, t) {
  return list.map((b) => [b.x + Math.sin(t + b.sway) * W * 0.05, H / 2 + Math.sin(t * b.turns + b.y) * H * 0.5, b.r * b.r]);
}

export default function (ctx) {
  const { rows, cols, dots } = ctx.board, [ink, core, tile, tileCore] = COLOURS[ctx.settings.colour] || COLOURS.red;
  const heat = (list, x, y) => { let s = 0; for (let i = 0; i < list.length; i++) { const b = list[i], dx = x - b[0], dy = y - b[1]; s += b[2] / (dx * dx + dy * dy + 1); } return s; };
  // A tile is as big as 6 × 9 dots, near enough
  const lamp = at(blobs(cols * 6, rows * 9, Math.max(3, Math.round(cols / 5))), cols * 6, rows * 9, Math.random() * 6.28);
  const characters = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => { const h = heat(lamp, c * 6 + 3, r * 9 + 4.5); return h > 2.6 ? tileCore : h > 1.1 ? tile : 0; }));
  const card = { characters, color: "none" };
  if (dots) {
    const W = dots.width, H = dots.height, n = 40, list = blobs(W, H, Math.max(3, Math.min(7, Math.round(W / 24))));
    const S = W * H > 7000 ? 3 : 2;
    card.dots = ctx.clip(n, { fps: 5 }, (c, f) => {
      const now = at(list, W, H, f / n * 2 * Math.PI);
      for (let y = 0; y < H; y += S) {
        let from = 0, was = 0;
        for (let x = 0; x <= W; x += S) {
          let v = 0;
          if (x < W) { const h = heat(now, x + S / 2, y + S / 2); v = h > 2.8 ? 2 : h > 1.1 ? 1 : 0; }
          if (v !== was) { if (was) c.rect(from, y, x - from, S, was === 2 ? core : ink); from = x; was = v; }
        }
        if (was) c.rect(from, y, W - from, S, was === 2 ? core : ink);
      }
    });
  }
  return card;
}
