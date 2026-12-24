// Sun and moon: sunrise and sunset from the sunrise equation, and the moon's phase from its
// age in the synodic month. Everything is worked out here; nothing is fetched. The corner
// colour follows the moon: violet when new, blue as a crescent, green at a quarter, yellow
// when gibbous and white when full. A flip-dot board draws the moon as it looks tonight (the
// other way up south of the equator), with a few stars.

const RAD = Math.PI / 180;
const J1970 = 2440587.5;
const J2000 = 2451545.0;
const SYNODIC = 29.530588853;
const NEW_MOON = 2451550.1; // 6 Jan 2000 18:14 UTC, as a Julian day

const julian = (ms) => ms / 86400000 + J1970;
const fromJulian = (j) => (j - J1970) * 86400000;

/** Sunrise and sunset (ms since 1970) for the date `ymd` at a place, or why there are none. */
function sun(ymd, lat, lon) {
  const n = Math.ceil(julian(Date.parse(ymd + "T12:00:00Z")) - J2000 + 0.0008);
  const jStar = n - lon / 360;
  const m = (357.5291 + 0.98560028 * jStar) % 360;
  const c = 1.9148 * Math.sin(m * RAD) + 0.02 * Math.sin(2 * m * RAD) + 0.0003 * Math.sin(3 * m * RAD);
  const lambda = (m + c + 180 + 102.9372) % 360;
  const transit = J2000 + jStar + 0.0053 * Math.sin(m * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const sinDec = Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD);
  const cosDec = Math.cos(Math.asin(sinDec));
  const cosW = (Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * sinDec) / (Math.cos(lat * RAD) * cosDec);
  if (cosW > 1) return { none: "Sun stays down" };
  if (cosW < -1) return { none: "Sun stays up" };
  const w = Math.acos(cosW) / RAD;
  return { rise: fromJulian(transit - w / 360), set: fromJulian(transit + w / 360) };
}

const PHASES = [
  [1.84, "New moon", "violet"],
  [5.53, "Waxing crescent", "blue"],
  [9.22, "First quarter", "green"],
  [12.91, "Waxing gibbous", "yellow"],
  [16.61, "Full moon", "white"],
  [20.3, "Waning gibbous", "yellow"],
  [23.99, "Last quarter", "green"],
  [27.68, "Waning crescent", "blue"],
  [SYNODIC, "New moon", "violet"],
];

function moon(ms) {
  const age = (((julian(ms) - NEW_MOON) % SYNODIC) + SYNODIC) % SYNODIC;
  const [, name, color] = PHASES.find(([upTo]) => age < upTo);
  const lit = Math.round(((1 - Math.cos((2 * Math.PI * age) / SYNODIC)) / 2) * 100);
  return { name, color, lit, turn: age / SYNODIC };
}

/** The moon at `turn` (0 new, 0.5 full), lit from the right as it waxes, or the left. */
function drawMoon(ctx, turn, south, lines) {
  const { width: w, height: h } = ctx.board.dots;
  if (h < 40 || w < 120) return undefined;
  const r = Math.min(22, h / 2 - 2), cx = r + 4, cy = h / 2 - 0.5, k = Math.cos(2 * Math.PI * turn);
  const back = ctx.canvas();
  const seas = [[-0.35, -0.3, 0.26], [0.15, -0.42, 0.18], [0.3, -0.05, 0.2], [-0.4, 0.22, 0.22], [0.1, 0.5, 0.12]];
  for (let y = -Math.floor(r); y <= r; y++) {
    const half = Math.sqrt(Math.max(0, r * r - y * y));
    for (let x = Math.ceil(-half); x <= half; x++) {
      const side = (south ? -x : x) * (turn < 0.5 ? 1 : -1);
      if (side < half * k) continue;
      // The seas are speckled, turned with the moon
      const u = ((south ? -x : x) / r), v = ((south ? -y : y) / r);
      const sea = seas.some(([a, b, s]) => (u - a) * (u - a) + (v - b) * (v - b) < s * s);
      if (!sea || (x + y) % 2 === 0) back.set(cx + x, cy + y, "white");
    }
  }
  // The dark side's edge
  back.circle(cx, cy, r, "white");
  const left = 2 * r + 9, room = w - left, top = Math.max(0, Math.floor((h - lines.length * 9 + 2) / 2));
  lines.forEach(([s, col], i) => back.text(s, left + (room - back.textWidth(s)) / 2, top + i * 9, col));
  const stars = [[2, 3], [2 * r + 5, 4], [3, h - 5], [2 * r + 6, h - 7], [w - 4, h - 3]];
  return ctx.clip(6, { fps: 1.5 }, (_, f) => {
    const c = back.copy();
    stars.forEach(([x, y], i) => i !== f && c.set(x, y, "white"));
    return c;
  });
}

export default function (ctx) {
  const lat = Number(ctx.settings.latitude);
  const lon = Number(ctx.settings.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) return "Set your latitude and longitude";
  const h24 = String(ctx.settings.clock) === "24";
  // Times on this board's clock: UTC plus its offset.
  const clock = (ms) => {
    const d = new Date(ms + ctx.utcOffset * 60000);
    const h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, "0");
    return h24 ? `${String(h).padStart(2, "0")}:${m}` : `${h % 12 || 12}:${m} ${h < 12 ? "AM" : "PM"}`;
  };
  const s = sun(ctx.local.slice(0, 10), lat, lon);
  const m = moon(ctx.now);
  const sunLine = s.none ? [s.none] : [`Rise ${clock(s.rise)}`, `Set ${clock(s.set)}`];
  const lines = ctx.board.rows >= 5 ? [...sunLine, "", m.name, `${m.lit}% lit`] : s.none ? [s.none, m.name] : [`Sun ${clock(s.rise).replace(/ [AP]M/, "")}-${clock(s.set).replace(/ [AP]M/, "")}`, m.name, `${m.lit}% lit`];
  let dots;
  if (ctx.board.dots) {
    const short = s.none ? s.none.split(" ") : [`Rise ${clock(s.rise)}`, `Set ${clock(s.set)}`];
    dots = drawMoon(ctx, m.turn, lat < 0, [...short.map((t) => [t, "yellow"]), ...m.name.split(" ").map((t) => [t, "on"]), [`${m.lit}% lit`, "on"]]);
  }
  return { text: lines.join("\n"), color: m.color, dots };
}
