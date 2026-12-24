// Snake: a snake that plays itself. Every run (every 10 seconds) it moves a couple of tiles,
// heading for the food by the shortest path it can find and otherwise for the most room. It
// grows when it eats; when it boxes itself in it flashes red and starts again. The game is
// kept in the store, so it carries on between runs.
//
// On a flip-dot board the field is much bigger (a square is 4 × 4 dots) and the snake moves
// all the time: each run plays the next ten seconds and returns them as a clip.

const COLOURS = { green: 66, blue: 67, violet: 68, orange: 64, white: 69 };
const HEAD = 65, FOOD = 63, DEAD = 63;
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];

const key = (r, c) => r * 1000 + c;

function newGame(rows, cols) {
  const r = Math.floor(rows / 2), c = Math.floor(cols / 4);
  const body = [[r, c + 2], [r, c + 1], [r, c]];
  return { rows, cols, body, food: placeFood(rows, cols, body), dead: 0, best: 0 };
}

function placeFood(rows, cols, body) {
  const taken = new Set(body.map(([r, c]) => key(r, c)));
  const free = [];
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!taken.has(key(r, c))) free.push([r, c]);
  return free.length ? free[Math.floor(Math.random() * free.length)] : null;
}

/** The squares the head can go to: on the board and not the body (the tail moves away). */
function moves(g, body) {
  const [hr, hc] = body[0];
  const blocked = new Set(body.slice(0, -1).map(([r, c]) => key(r, c)));
  return DIRS.map(([dr, dc]) => [hr + dr, hc + dc]).filter(([r, c]) => r >= 0 && c >= 0 && r < g.rows && c < g.cols && !blocked.has(key(r, c)));
}

/** First step of a shortest path from the head to the food, avoiding the body. */
function towardFood(g) {
  if (!g.food) return null;
  const blocked = new Set(g.body.slice(0, -1).map(([r, c]) => key(r, c)));
  const start = g.body[0];
  const prev = new Map([[key(...start), null]]);
  const queue = [start];
  while (queue.length) {
    const [r, c] = queue.shift();
    if (r === g.food[0] && c === g.food[1]) {
      let at = [r, c];
      while (prev.get(key(...at)) && key(...prev.get(key(...at))) !== key(...start)) at = prev.get(key(...at));
      return at;
    }
    for (const [dr, dc] of DIRS) {
      const n = [r + dr, c + dc];
      if (n[0] < 0 || n[1] < 0 || n[0] >= g.rows || n[1] >= g.cols || blocked.has(key(...n)) || prev.has(key(...n))) continue;
      prev.set(key(...n), [r, c]);
      queue.push(n);
    }
  }
  return null;
}

/** How many squares can be reached from `from` once the snake has moved there. */
function room(g, from) {
  const body = [from, ...g.body.slice(0, -1)];
  const blocked = new Set(body.slice(1).map(([r, c]) => key(r, c)));
  const seen = new Set([key(...from)]);
  const stack = [from];
  while (stack.length) {
    const [r, c] = stack.pop();
    for (const [dr, dc] of DIRS) {
      const n = [r + dr, c + dc];
      if (n[0] < 0 || n[1] < 0 || n[0] >= g.rows || n[1] >= g.cols || blocked.has(key(...n)) || seen.has(key(...n))) continue;
      seen.add(key(...n));
      stack.push(n);
    }
  }
  return seen.size;
}

/** One move; false when it's stuck. */
function step(g) {
  const options = moves(g, g.body);
  if (!options.length) return false;
  let next = towardFood(g);
  // Don't take the food path into a dead end shorter than the snake
  if (next && room(g, next) < g.body.length) next = null;
  if (!next) next = options.reduce((a, b) => (room(g, b) > room(g, a) ? b : a));
  const eats = g.food && next[0] === g.food[0] && next[1] === g.food[1];
  g.body.unshift(next);
  if (eats) g.food = placeFood(g.rows, g.cols, g.body);
  else g.body.pop();
  return true;
}

// The bigger game, on squares numbered row by row, with a border of walls to keep it quick.
const SQUARE = 4, SECONDS = 10;
function live(ctx, colour) {
  const cols = Math.floor(ctx.board.dots.width / SQUARE), rows = Math.floor(ctx.board.dots.height / SQUARE), W = cols + 2;
  const at = (r, c) => (r + 1) * W + c + 1, D = [-W, W, -1, 1];
  const wall = new Uint8Array(W * (rows + 2)).fill(1);
  for (let r = 0; r < rows; r++) wall.fill(0, at(r, 0), at(r, cols));
  const fresh = () => ({ rows, cols, body: [at(rows >> 1, 5), at(rows >> 1, 4), at(rows >> 1, 3)], food: at(rows >> 1, cols - 6), dead: 0 });
  let g = ctx.store.get("live");
  if (!g || g.rows !== rows || g.cols !== cols) g = fresh();
  const busy = Uint8Array.from(wall);
  const redo = () => { busy.set(wall); for (const p of g.body) busy[p] = 1; };
  redo();
  const drop = () => { let p; do p = at(Math.floor(Math.random() * rows), Math.floor(Math.random() * cols)); while (busy[p]); return p; };
  const seen = new Int16Array(wall.length), queue = new Int16Array(wall.length);
  // Floods out from `from`: the way back to it from `to`, or how much room there is.
  const flood = (from, to) => {
    seen.fill(0);
    let head = 0, tail = 0;
    queue[tail++] = from;
    seen[from] = -1;
    while (head < tail) {
      const p = queue[head++];
      for (const d of D) {
        const n = p + d;
        if (busy[n] || seen[n]) continue;
        seen[n] = p;
        if (n === to) return { found: true };
        queue[tail++] = n;
      }
    }
    return { found: false, room: tail };
  };
  let plan = [];
  const move = () => {
    if (g.dead) { if (++g.dead > 8) { g = fresh(); redo(); plan = []; } return; }
    const tail = g.body[g.body.length - 1], head = g.body[0];
    busy[tail] = 0;
    if (!plan.length && flood(head, g.food).found) for (let p = g.food; p !== head; p = seen[p]) plan.push(p);
    let next = plan.pop();
    if (next === undefined || busy[next]) {
      plan = [];
      const open = D.map((d) => head + d).filter((p) => !busy[p]);
      let best = -1;
      for (const p of open) { const { room } = flood(p, -1); if (room > best) { best = room; next = p; } }
      if (best < 0) { busy[tail] = 1; g.dead = 1; return; }
    }
    g.body.unshift(next);
    busy[next] = 1;
    if (next === g.food) { busy[tail] = 1; plan = []; g.food = drop(); } else g.body.pop();
  };
  const fps = 2 + 2 * Math.max(1, Math.min(4, Number(ctx.settings.speed) || 2));
  const x0 = (ctx.board.dots.width - cols * SQUARE) >> 1, y0 = (ctx.board.dots.height - rows * SQUARE) >> 1;
  const box = (c, p, size, inset, ink) => c.rect(x0 + ((p % W) - 1) * SQUARE + inset, y0 + (Math.floor(p / W) - 1) * SQUARE + inset, size, size, ink);
  const dots = ctx.clip(SECONDS * fps, { fps, loop: false }, (c, i) => {
    move();
    if (!g.dead || i % 2) {
      g.body.forEach((p, k) => {
        box(c, p, 3, 0, g.dead ? "red" : k ? colour - 61 : "yellow");
        // Joined up, so it reads as one snake
        const q = g.body[k + 1];
        if (q !== undefined) {
          const ink = g.dead ? "red" : colour - 61;
          if (Math.abs(p - q) === 1) c.rect(x0 + (Math.min(p % W, q % W) - 1) * SQUARE + 3, y0 + (Math.floor(p / W) - 1) * SQUARE, 1, 3, ink);
          else c.rect(x0 + ((p % W) - 1) * SQUARE, y0 + (Math.floor(Math.min(p, q) / W) - 1) * SQUARE + 3, 3, 1, ink);
        }
      });
      box(c, g.food, 1 + (i % 2) * 2, i % 2 ? 0 : 1, "red");
    }
  });
  ctx.store.set("live", g);
  return dots;
}

export default function (ctx) {
  const { rows, cols } = ctx.board;
  const colour = COLOURS[ctx.settings.colour] || COLOURS.green;
  let g = ctx.store.get("game");
  if (!g || g.rows !== rows || g.cols !== cols) g = newGame(rows, cols);

  if (g.dead) {
    // It flashed red last time: start again
    g = { ...newGame(rows, cols), best: g.best };
  } else {
    const steps = Math.max(1, Math.min(4, Number(ctx.settings.speed) || 2));
    for (let i = 0; i < steps; i++) {
      if (!step(g) || !g.food) {
        g.dead = 1;
        break;
      }
    }
  }
  g.best = Math.max(g.best || 0, g.body.length);
  ctx.store.set("game", g);

  const grid = Array.from({ length: rows }, () => Array(cols).fill(0));
  if (g.food) grid[g.food[0]][g.food[1]] = FOOD;
  g.body.forEach(([r, c], i) => (grid[r][c] = g.dead ? DEAD : i === 0 ? HEAD : colour));
  ctx.log(`length ${g.body.length}, best ${g.best}${g.dead ? ", stuck: starting again" : ""}`);
  return { characters: grid, color: "none", dots: ctx.board.dots ? live(ctx, colour) : undefined };
}
