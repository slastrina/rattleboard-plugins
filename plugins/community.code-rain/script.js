// Code rain: characters falling down a dark screen. On flaps, a still of it in letters and
// colour tiles, a new one each time; on flip dots the columns fall, in a loop with no seam.

const GLYPHS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789$+=%";
const CODE = (ch) => (ch >= "A" && ch <= "Z" ? ch.charCodeAt(0) - 64 : ch === "0" ? 36 : ch >= "1" && ch <= "9" ? 26 + Number(ch) : { $: 40, "+": 46, "=": 48, "%": 54 }[ch]);
const INKS = { green: 66, blue: 67, red: 63, violet: 68 };
const rnd = (n) => Math.floor(Math.random() * n);

export default function (ctx) {
  const { rows, cols, dots } = ctx.board, ink = INKS[ctx.settings.colour] ? ctx.settings.colour : "green", tile = INKS[ink];
  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  for (let c = 0; c < cols; c++) {
    if (Math.random() < 0.15) continue;
    const head = rnd(rows + 2), len = 2 + rnd(rows);
    for (let r = Math.max(0, head - len); r <= head && r < rows; r++) g[r][c] = r === head ? 69 : r === head - 1 || Math.random() < 0.75 ? CODE(GLYPHS[rnd(GLYPHS.length)]) : tile;
  }
  const card = { characters: g, color: "none" };
  if (dots) {
    // Letters stay where they are and the light runs down them. A column's drop comes round
    // every `cycle` rows, once or twice a loop.
    const down = Math.floor(dots.height / 8), across = Math.floor(dots.width / 6), cycle = down + 6, n = Math.min(120, cycle * 4);
    const drops = Array.from({ length: across }, () => ({ at: rnd(cycle), times: Math.random() < 0.35 ? 2 : 1, len: 2 + rnd(Math.max(2, down - 1)), skip: Math.random() < 0.12 }));
    const letters = Array.from({ length: across * down }, () => GLYPHS[rnd(GLYPHS.length)]);
    card.dots = ctx.clip(n, { fps: 10 }, (c, f) => {
      drops.forEach((d, x) => {
        if (d.skip) return;
        const head = Math.floor(d.at + f * d.times * cycle / n) % cycle;
        for (let k = 0; k <= d.len; k++) {
          const y = (head - k + cycle) % cycle;
          if (y >= down) continue;
          // The tail thins out to a few dots, so it fades on a board of one colour too
          if (k >= d.len - 1 && k > 1) c.set(x * 6 + 1, y * 8 + 2, ink).set(x * 6 + 3, y * 8 + 5, ink);
          else c.text(k === 0 ? GLYPHS[(x * 7 + y * 3 + f) % GLYPHS.length] : letters[y * across + x], x * 6, y * 8, k === 0 ? "white" : ink);
        }
      });
    });
  }
  return card;
}
