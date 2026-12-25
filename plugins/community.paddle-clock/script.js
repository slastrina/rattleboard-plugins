// Paddle clock: two paddles knock a ball about, and the score is the time. On flaps the digits
// are drawn in tiles with the paddles either side; on flip dots the ball never stops. The
// rally depends only on the minute, so a run in the same minute changes nothing on the board.

const DIGITS = ["###,#.#,#.#,#.#,###", ".#.,##.,.#.,.#.,###", "###,..#,###,#..,###", "###,..#,###,..#,###", "#.#,#.#,###,..#,..#", "###,#..,###,..#,###", "###,#..,###,#.#,###", "###,..#,..#,.#.,.#.", "###,#.#,###,#.#,###", "###,#.#,###,..#,###"].map((d) => d.split(","));
const TILE = { white: 69, green: 66, yellow: 65, blue: 67 };

export default function (ctx) {
  const { rows, cols, dots } = ctx.board;
  let h = Number(ctx.local.slice(11, 13));
  const mm = ctx.local.slice(14, 16), minute = h * 60 + Number(mm);
  if (ctx.settings.hours !== "24") h = h % 12 || 12;
  const hh = ctx.settings.hours === "24" ? String(h).padStart(2, "0") : String(h), ink = TILE[ctx.settings.colour] ? ctx.settings.colour : "white", tile = TILE[ink];

  const g = Array.from({ length: rows }, () => Array(cols).fill(0));
  const code = (ch) => (ch === "0" ? 36 : 26 + Number(ch));
  const place = (k) => (minute * k) % Math.max(1, rows - 1);
  for (const [c, k] of [[0, 3], [cols - 1, 5]]) for (let i = 0; i < 2; i++) g[Math.min(rows - 1, place(k) + i)][c] = tile;
  if (rows >= 5 && cols >= 21) {
    const all = [...hh.padStart(2, " ")], top = (rows - 5) >> 1, left = (cols - 17) >> 1;
    [[all[0], 0], [all[1], 4], [mm[0], 10], [mm[1], 14]].forEach(([ch, x]) => {
      if (ch !== " ") DIGITS[Number(ch)].forEach((l, r) => [...l].forEach((p, i) => { if (p === "#") g[top + r][left + x + i] = tile; }));
    });
    g[top + 1][left + 8] = g[top + 3][left + 8] = 64;
  } else {
    const t = [...hh, ":", ...mm], left = (cols - t.length) >> 1;
    t.forEach((ch, i) => { g[(rows - 1) >> 1][left + i] = ch === ":" ? 50 : code(ch); });
    g[place(7)][minute % 2 ? 2 : cols - 3] = 64;
  }
  const card = { characters: g, color: "none" };

  if (dots) {
    const { width: W, height: H } = dots, n = 120, ball = H >= 40 ? 3 : 2, reach = Math.max(5, Math.round(H / 5));
    const inX = 4, X = W - 2 * inX - ball, Y = H - ball, phase = (minute * 0.37) % 1;
    const swing = (t) => { t = ((t % 1) + 1) % 1; return t < 0.5 ? t * 2 : 2 - t * 2; };
    const ballY = (f) => Y * swing(f * 3 / n + phase);
    // Two trips there and back a loop: the left paddle meets the ball at frames 0 and 60, the
    // right one at 30 and 90. In between they glide to where it will be.
    const paddle = (f, first) => {
      const t = (((f - first) % 60) + 60) % 60, from = f - t, k = (1 - Math.cos(Math.min(1, t / 45) * Math.PI)) / 2;
      const y = ballY(from) + (ballY(from + 60) - ballY(from)) * k;
      return Math.round(Math.max(0, Math.min(H - reach, y + ball / 2 - reach / 2)));
    };
    const back = ctx.canvas(), scale = W >= 110 && H >= 40 ? 3 : W >= 80 && H >= 22 ? 2 : 1, mid = W >> 1, y0 = Math.max(1, (H - 7 * scale) >> 1);
    for (let y = 1; y < H; y += 4) back.rect(mid, y, 1, 2, "blue");
    back.text(hh, mid - 3 * scale - back.textWidth(hh, scale), y0, ink, scale).text(mm, mid + 3 * scale + 1, y0, ink, scale);
    card.dots = ctx.clip(n, { fps: 12 }, (_, f) => {
      const c = back.copy();
      return c.rect(1, paddle(f, 0), 2, reach, "white").rect(W - 3, paddle(f, 30), 2, reach, "white")
        .rect(Math.round(inX + X * swing(f * 2 / n)), Math.round(ballY(f)), ball, ball, "orange");
    });
  }
  return card;
}
