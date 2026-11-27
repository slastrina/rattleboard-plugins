// Every run advances the tank by one frame. Colours are split-flap tile codes.
const PALETTES = { reef: [64, 65, 68], lagoon: [67, 69, 66] };
const wrap = (n, length) => ((n % length) + length) % length;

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
  return { characters: grid };
}
