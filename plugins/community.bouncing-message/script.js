// Bouncing message: your words drift about like an old DVD player's screen saver, changing
// colour at every edge. On flaps they turn up somewhere new each minute. On flip dots they
// never stop, and yes, they do hit the corner.

const INKS = ["red", "yellow", "green", "blue", "violet", "orange", "white"];
const TILES = [63, 65, 66, 67, 68, 64, 69];
const CODE = {};
[..."ABCDEFGHIJKLMNOPQRSTUVWXYZ1234567890"].forEach((ch, i) => (CODE[ch] = i + 1));
Object.assign(CODE, { "!": 37, "@": 38, "#": 39, "$": 40, "(": 41, ")": 42, "-": 44, "+": 46, "&": 47, "=": 48, ";": 49, ":": 50, "'": 52, '"': 53, "%": 54, ",": 55, ".": 56, "/": 59, "?": 60, "°": 62 });

export default function (ctx) {
  const { rows, cols, dots } = ctx.board;
  const words = [...String(ctx.settings.text || "HELLO").toUpperCase()].filter((c) => c === " " || CODE[c]).join("").trim() || "HELLO";

  const line = words.slice(0, cols), w = line.length, g = Array.from({ length: rows }, () => Array(cols).fill(0));
  const wide = w + 2 <= cols, box = wide ? w + 2 : w;
  const r = Math.floor(Math.random() * rows), left = Math.floor(Math.random() * (cols - box + 1)), tile = TILES[Math.floor(Math.random() * TILES.length)];
  if (wide) g[r][left] = g[r][left + box - 1] = tile;
  [...line].forEach((ch, i) => { g[r][left + (wide ? 1 : 0) + i] = CODE[ch] || 0; });
  const card = { characters: g, color: "none" };

  if (dots) {
    const { width: W, height: H } = dots, pen = ctx.canvas();
    let scale = 3;
    while (scale > 1 && (pen.textWidth(words, scale) > W * 0.6 || 7 * scale > H * 0.5)) scale--;
    let text = words;
    while (text.length > 1 && pen.textWidth(text, scale) > W) text = text.slice(0, -1);
    // Across twice and up and down three times in one loop: both start in a corner.
    const n = 120, across = 2, down = 3, X = Math.max(0, W - pen.textWidth(text, scale)), Y = Math.max(0, H - 7 * scale);
    const swing = (f, turns, size) => { const t = (f * turns / n) % 1; return Math.round(size * (t < 0.5 ? t * 2 : 2 - t * 2)); };
    const first = Math.floor(Math.random() * INKS.length);
    card.dots = ctx.clip(n, { fps: 12 }, (c, f) => {
      const hits = Math.floor(f * across * 2 / n) + Math.floor(f * down * 2 / n);
      c.text(text, swing(f, across, X), swing(f, down, Y), INKS[(first + hits) % INKS.length], scale);
    });
  }
  return card;
}
