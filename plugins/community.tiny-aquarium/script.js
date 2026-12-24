// Every run advances the tank by one frame. Colours are split-flap tile codes.
//
// On a flip-dot board every run draws the next ten seconds of a livelier tank. Everything is
// worked out from the time, so each clip carries on where the last one stopped.
const PALETTES = { reef: [64, 65, 68], lagoon: [67, 69, 66] };
const wrap = (n, length) => ((n % length) + length) % length;

const FISH = ["...##....", "#.#####..", "#######o#", "#.#####..", "...##...."];
const SMALL = ["#.##.", "###o#", "#.##."];
function tank(ctx, colours) {
  const { width: w, height: h } = ctx.board.dots, FPS = 6, N = 60;
  const from = Math.floor(ctx.now / 10000) * N, ink = colours.map((c) => c - 61);
  const swim = (c, art, x, y, right, col) => art.forEach((line, r) => {
    for (let i = 0; i < line.length; i++) if (line[i] === "#") c.set(x + (right ? i : line.length - 1 - i), y + r, col);
  });
  const fish = Array.from({ length: Math.max(3, Math.floor(w / 22)) }, (_, i) => ({
    art: i % 3 === 2 ? SMALL : FISH, right: i % 2 === 0, speed: 0.6 + ((i * 7) % 5) * 0.22, x: i * 37, y: 3 + ((i * 11) % Math.max(1, h - 17)), col: ink[i % 3],
  }));
  return ctx.clip(N, { fps: FPS, loop: false }, (c, k) => {
    const t = from + k;
    // Sand, and weed that sways
    for (let x = 0; x < w; x += 2) c.set(x, h - 1, "yellow").set(x + 1, h - 1 - (wrap(x, 14) < 6 ? 1 : 0), "yellow");
    for (let p = 6; p < w; p += 17) {
      const tall = 7 + ((p * 5) % 9);
      for (let y = 0; y < tall; y++) c.set(p + Math.round(Math.sin(t / 7 + y / 2.5 + p) * (y / tall) * 2.4), h - 2 - y, "green");
    }
    // Bubbles in columns
    for (let i = 0; i < 6; i++) {
      const y = h - 3 - wrap(t * (1 + (i % 2)) + i * 23, h), x = 12 + i * Math.floor(w / 6) + Math.round(Math.sin((t + i * 9) / 4));
      c.set(x, y, "blue");
      if (i % 3 === 0) c.set(x + 1, y, "blue").set(x, y - 1, "blue").set(x + 1, y - 1, "blue");
    }
    for (const f of fish) {
      const span = w + 24, x = Math.floor(wrap((f.right ? 1 : -1) * t * f.speed + f.x, span)) - 12;
      swim(c, f.art, x, f.y + Math.round(Math.sin(t / 9 + f.x) * 1.5), f.right, f.col);
    }
    // The visitor: a jellyfish, for 30 seconds every nine minutes
    if (wrap(Math.floor(ctx.now / 10000), 54) > 50) {
      const x = w / 2 + Math.sin(t / 30) * w * 0.3, y = 8 + Math.sin(t / 12) * 4;
      c.disc(x, y, 6, 0).disc(x, y, 5, "violet").rect(x - 6, y + 2, 13, 5, 0);
      for (let i = -4; i <= 4; i += 2) for (let j = 0; j < 7; j++) c.set(x + i + Math.sin(t / 3 + j / 2 + i) * 0.9, y + 2 + j, "violet");
    }
  });
}

export default function (ctx) {
  const { rows, cols } = ctx.board;
  const frame = Math.floor(ctx.now / 10000);
  const colours = PALETTES[ctx.settings.theme] || PALETTES.reef;
  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  const floor = rows - 1;
  const put = (r, c, colour) => { if (r >= 0 && r < rows) grid[r][wrap(c, cols)] = colour; };

  for (let c = 1; c < cols; c += 5) {
    put(floor, c, 66);
    put(floor, c + 1, 66);
    if (rows > 3 && c % 2) put(floor - 1, c, 66);
  }
  for (let i = 0; i < Math.min(3, rows - 1); i++) {
    const direction = i % 2 ? -1 : 1;
    const r = Math.floor(i * floor / Math.min(3, rows - 1));
    const head = direction * frame * (i === 0 ? 2 : 1) + 4 + i * 7;
    put(r, head - 3 * direction, colours[i]);
    put(r, head - direction, colours[i]);
    put(r, head, 69);
    if (rows >= 5 && r + 1 < floor) put(r + 1, head - direction, colours[i]);
  }
  for (let i = 0; i < 3; i++) {
    const r = floor - 1 - wrap(frame + i * 2, floor);
    const c = wrap(3 + i * Math.floor(cols / 3) + wrap(frame, 2), cols);
    if (!grid[r][c]) put(r, c, 67);
  }
  // A violet jellyfish drifts through the tank for 30 seconds every nine minutes.
  if (wrap(frame, 54) > 50) {
    const c = wrap(frame, cols);
    put(0, c - 1, 68);
    put(0, c, 68);
    put(0, c + 1, 68);
    put(1, c - 1, 68);
    put(1, c + 1, 68);
  }
  return { characters: grid, dots: ctx.board.dots ? tank(ctx, colours) : undefined };
}
