// Warp speed: stars streaming past the window. On flaps, a star field in colour tiles with the
// ship's speed in the middle; on flip dots the stars fly at you, in a loop with no seam.

const rnd = (n) => Math.floor(Math.random() * n);
const digit = (n) => (n === 0 ? 36 : 26 + n);

export default function (ctx) {
  const { rows, cols, dots } = ctx.board, warp = 1 + rnd(9);
  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  const cx = (cols - 1) / 2, cy = (rows - 1) / 2, rays = Math.max(8, Math.round(cols * 0.75));
  for (let i = 0; i < rays; i++) {
    // Streaks along rays from the middle, longer towards the edges. Tiles are taller than wide.
    const a = (i + Math.random() * 0.7) * 2 * Math.PI / rays, start = 0.5 + Math.random() * 0.45, ink = [69, 69, 67, 65][rnd(4)];
    for (let k = start; k < Math.min(1.1, start + 0.22); k += 0.08) {
      const c = Math.round(cx + Math.cos(a) * k * cols * 0.55), r = Math.round(cy + Math.sin(a) * k * rows * 0.62);
      if (r >= 0 && c >= 0 && r < rows && c < cols) g[r][c] = ink;
    }
  }
  const words = [23, 1, 18, 16, 0, digit(warp)], left = Math.round(cx - words.length / 2 + 0.5), mid = Math.floor(cy);
  for (let c = left - 1; c <= left + words.length; c++) g[mid][c] = words[c - left] || 0;
  const card = { characters: g, color: "none" };
  if (dots) {
    const { width: W, height: H } = dots, n = 60, far = Math.hypot(W, H) / 2 + 4, count = Math.max(24, Math.round(W * H / 90));
    const stars = Array.from({ length: count }, (_, i) => ({ a: (i + Math.random()) * 2 * Math.PI / count, at: Math.random(), times: Math.random() < 0.4 ? 2 : 1, ink: ["white", "white", "blue", "yellow"][rnd(4)] }));
    const out = (t) => 3 + far * t * t * t;
    card.dots = ctx.clip(n, { fps: 15 }, (c, f) => {
      for (const s of stars) {
        const t = (s.at + f * s.times / n) % 1, r1 = out(t), r0 = out(Math.max(0, t - 0.045 * s.times)), x = Math.cos(s.a), y = Math.sin(s.a);
        const x0 = W / 2 + x * r0, y0 = H / 2 + y * r0;
        if (x0 < 0 || y0 < 0 || x0 >= W || y0 >= H) continue;
        c.line(Math.round(x0), Math.round(y0), Math.round(W / 2 + x * r1), Math.round(H / 2 + y * r1), s.ink);
      }
    });
  }
  return card;
}
