// Pixel art: little pictures made of colour tiles. Some are drawn from a sprite (letters for
// colours), and the rainbow, sunset and night sky are worked out for the board's size, so
// they fill any board. A different picture every time it comes round (newEachTime).
//
// On a flip-dot board the same pictures are drawn in dots and move: the heart beats, the
// invader marches, stars twinkle and the sun shines on the water.

const C = { R: 63, O: 64, Y: 65, G: 66, B: 67, V: 68, W: 69, K: 70, ".": 0 };
const RED = 63, ORANGE = 64, YELLOW = 65, GREEN = 66, BLUE = 67, VIOLET = 68, WHITE = 69;

// Six rows tall, for Standard and bigger boards.
const SPRITES = {
  heart: [".RRR...RRR.", "RRRRR.RRRRR", "RRRRRRRRRRR", ".RRRRRRRRR.", "...RRRRR...", ".....R....."],
  invader: ["..G.....G..", "...G...G...", "..GGGGGGG..", ".GG.GGG.GG.", "GGGGGGGGGGG", "G.G.....G.G"],
  chomp: [".YYYY..............", "YYYYYY........RRR..", "YYY.....W..W.RRRRR.", "YYY.....W..W.RWRWR.", "YYYYYY.......RRRRR.", ".YYYY........R.R.R."],
  mushroom: ["...RRRRR...", ".RRWRRRWRR.", "RRWWWRWWWRR", "RRRRRRRRRRR", "...WKWKW...", "...WWWWW..."],
  tree: ["....YY....", "...GGGG...", "..GGRGGG..", ".GGGGGBGG.", "....OO....", "....OO...."],
  house: [".....R.....", "...RRRRR...", ".RRRRRRRRR.", "..WWWWWWW..", "..WBWWWOW..", "..WWWWWOW.."],
  smiley: ["..YYYYY..", ".YKYYYKY.", "YYYYYYYYY", "YKYYYYYKY", ".YKKKKKY.", "..YYYYY.."],
  cat: ["O.......O", "OO.....OO", "OOOOOOOOO", "OKOOOOOKO", "OOOOWOOOO", ".OOOOOOO."],
};
// Three rows, for Compact boards.
const MINI = {
  heart: ["RR.RR", "RRRRR", ".RRR."],
  chomp: [".YY.......", "YY..W.W.W.", ".YY......."],
  invader: ["G.GGG.G", "GGGGGGG", "G.G.G.G"],
};

function blank(rows, cols) {
  return Array.from({ length: rows }, () => Array(cols).fill(0));
}

function sprite(art, rows, cols) {
  const g = blank(rows, cols);
  const w = Math.max(...art.map((r) => r.length));
  const top = Math.floor((rows - art.length) / 2), left = Math.floor((cols - w) / 2);
  art.forEach((line, r) => [...line].forEach((ch, c) => (g[top + r][left + c] = C[ch] || 0)));
  return g;
}

// Tiles are taller than they are wide: this makes circles round.
const ASPECT = 0.62;

function rainbow(rows, cols) {
  const g = blank(rows, cols);
  // Centred just below the board, one row per band straight up the middle
  const cx = (cols - 1) / 2, cy = rows, outer = rows + 0.5;
  const bands = [RED, ORANGE, YELLOW, GREEN, BLUE, VIOLET];
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const i = Math.floor(outer - Math.hypot((c - cx) * ASPECT, r - cy));
      if (i >= 0 && i < bands.length) g[r][c] = bands[i];
    }
  return g;
}

function sunset(rows, cols) {
  const g = blank(rows, cols);
  const horizon = Math.max(1, Math.round(rows * 0.6));
  const sky = [VIOLET, RED, ORANGE, ORANGE, YELLOW];
  const cx = (cols - 1) / 2, radius = Math.max(1.2, horizon * 0.75);
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      if (r < horizon) {
        const sun = Math.hypot((c - cx) * ASPECT, (r - horizon + 0.3) * 1.0) <= radius;
        g[r][c] = sun ? YELLOW : sky[Math.min(sky.length - 1, Math.floor((r / horizon) * (sky.length - 1)))];
      } else {
        // The sun's path on the water, narrowing towards you
        const path = Math.abs(c - cx) <= Math.max(0.5, radius / ASPECT / (1 + (r - horizon)) / 2);
        g[r][c] = path && (r + c) % 2 === 0 ? YELLOW : path ? ORANGE : BLUE;
      }
    }
  return g;
}

function nightSky(rows, cols) {
  const g = blank(rows, cols);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (Math.random() < 0.08) g[r][c] = Math.random() < 0.8 ? WHITE : YELLOW;
  // A crescent moon in a corner
  const mr = Math.min(1, rows - 1), mc = cols - 4;
  const moon = rows >= 5 ? [".YY", "YY.", "YY.", ".YY"] : [".Y", "Y.", ".Y"].slice(0, rows);
  moon.forEach((line, r) => [...line].forEach((ch, c) => {
    if (mr + r < rows && mc + c < cols) g[mr + r][mc + c] = ch === "Y" ? YELLOW : 0;
  }));
  return g;
}

// ---------------------------------------------------------------- the same, in dots

/** Sprites in blocks of k × k dots; `lift` moves it, `art` may differ by frame. */
function blocks(c, art, k, lift = 0) {
  const w = Math.max(...art.map((r) => r.length));
  const x0 = (c.width - w * k) >> 1, y0 = ((c.height - art.length * k) >> 1) + lift;
  art.forEach((line, r) => {
    for (let i = 0; i < line.length; ) {
      let j = i;
      while (j < line.length && line[j] === line[i]) j++;
      if (line[i] !== "." && line[i] !== "K") c.rect(x0 + i * k, y0 + r * k, (j - i) * k, k, C[line[i]] - 61);
      i = j;
    }
  });
}
function spriteDots(ctx, name, art) {
  const { width, height } = ctx.board.dots;
  const k = Math.max(1, Math.floor(Math.min(width / Math.max(...art.map((r) => r.length)), (height - 2) / art.length)));
  const step = (art2) => ctx.clip(2, { fps: 2 }, (c, i) => blocks(c, i ? art2 : art, k));
  switch (name) {
    case "heart":
      // Lub-dub, then a rest
      return ctx.clip(8, { fps: 6 }, (c, i) => blocks(c, art, i === 0 || i === 2 ? k : Math.max(1, k - 1)));
    case "invader":
      return art.length >= 6 ? step(["..G.....G..", "G..G...G..G", "G.GGGGGGG.G", "GGG.GGG.GGG", ".GGGGGGGGG.", "..G.....G.."]) : step(art);
    case "chomp":
      return art.length >= 6 ? step([".YYYY..............", "YYYYYY........RRR..", "YYYYYY.W..W..RRRRR.", "YYYYYY.W..W..RWRWR.", "YYYYYY.......RRRRR.", ".YYYY........RR.RR."]) : step([".YY.......", "YYY..W.W.W", ".YY......."]);
    default:
      // Bobs up and down a little
      return ctx.clip(8, { fps: 4 }, (c, i) => blocks(c, art, k, [0, 0, -1, -1, 0, 0, 1, 1][i]));
  }
}
function rainbowDots(ctx) {
  const { width: w, height: h } = ctx.board.dots;
  const cx = (w - 1) / 2, band = Math.max(1, Math.floor(h / 8));
  // It grows from the left, then stays
  const full = ctx.canvas();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = Math.floor((h - 0.5 - Math.hypot(x - cx, y - h)) / band);
      if (i >= 0 && i < 6) full.set(x, y, i + 2);
    }
  const n = 16;
  return ctx.clip(n, { fps: 10, loop: false }, (c, f) => {
    const to = Math.ceil(((f + 1) / n) * w), copy = full.copy();
    return copy.rect(to, 0, w - to, h, 0);
  });
}
function sunsetDots(ctx) {
  const { width: w, height: h } = ctx.board.dots;
  const sea = Math.round(h * 0.62), cx = (w - 1) / 2, r = sea * 0.62;
  const back = ctx.canvas();
  // Bands of cloud, thinner towards the horizon, with the sun going down behind the sea
  for (let y = 3; y < sea; y += 3 + Math.floor((sea - y) / 6)) for (let x = 0; x < w; x++) if ((x * 7 + y * 13) % 31 > 8) back.set(x, y, y < sea * 0.35 ? "violet" : y < sea * 0.7 ? "red" : "orange");
  back.disc(cx, sea - r * 0.25, r + 2, 0).disc(cx, sea - r * 0.25, r, "yellow").rect(0, sea, w, h - sea, 0);
  back.rect(0, sea, w, 1, "orange");
  return ctx.clip(12, { fps: 4 }, (_, f) => {
    const c = back.copy();
    for (let y = sea + 2; y < h; y += 2) {
      const half = Math.max(2, r * (1 - ((y - sea) / (h - sea)) * 0.6)), wob = Math.sin((f / 12) * 2 * Math.PI + y) * 3;
      c.line(cx - half + wob, y, cx + half + wob, y, (y >> 1) % 2 ? "yellow" : "orange");
      for (let x = (y * 5 + f) % 12; x < w; x += 12) if (Math.abs(x - cx) > half + 4) c.set(x, y, "blue").set(x + 1, y, "blue");
    }
    return c;
  });
}
function nightDots(ctx) {
  const { width: w, height: h } = ctx.board.dots;
  const stars = Array.from({ length: Math.round((w * h) / 110) }, () => [Math.floor(Math.random() * w), Math.floor(Math.random() * h), Math.floor(Math.random() * 12), Math.random() < 0.15]);
  const r = h * 0.24, mx = w - r * 1.9, my = h * 0.36;
  return ctx.clip(12, { fps: 3 }, (c, f) => {
    for (const [x, y, on, big] of stars) {
      const t = (f + on) % 12;
      if (t > 1) c.set(x, y, "white");
      if (big && t === 5) c.set(x - 1, y, "white").set(x + 1, y, "white").set(x, y - 1, "white").set(x, y + 1, "white");
    }
    c.disc(mx, my, r + 2, 0).disc(mx, my, r, "yellow").disc(mx + r * 0.55, my - r * 0.2, r * 0.85, 0);
    // A shooting star, once a round
    if (f < 5) c.line(w * 0.15 + f * 9, h * 0.12 + f * 3, w * 0.15 + f * 9 + 7, h * 0.12 + f * 3 + 2, "white");
  });
}
const IN_DOTS = { rainbow: rainbowDots, sunset: sunsetDots, "night sky": nightDots };

const DRAWN = { rainbow, sunset, "night sky": nightSky };

export default function (ctx) {
  const { rows, cols } = ctx.board;
  const fits = (art) => art.length <= rows && Math.max(...art.map((r) => r.length)) <= cols;
  const sprites = rows >= 6 ? SPRITES : MINI;
  const names = [...Object.keys(sprites).filter((k) => fits(sprites[k])), ...Object.keys(DRAWN)];
  const recent = ctx.store.get("recent") || [];
  let pool = names.filter((n) => !recent.includes(n));
  if (!pool.length) pool = names;
  const name = pool[Math.floor(Math.random() * pool.length)];
  ctx.store.set("recent", [name, ...recent].slice(0, Math.min(4, names.length - 1)));
  const characters = DRAWN[name] ? DRAWN[name](rows, cols) : sprite(sprites[name], rows, cols);
  ctx.log(`picture: ${name}`);
  const dots = !ctx.board.dots ? undefined : IN_DOTS[name] ? IN_DOTS[name](ctx) : spriteDots(ctx, name, sprites[name]);
  return { characters, color: "none", dots };
}
