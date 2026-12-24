// On a flip-dot board: the six hours as columns, as tall as the chance of rain, with drops
// falling where it's likely to be wet.
function chart(ctx, title, times, slots, wet, offset) {
  const { width: w, height: h } = ctx.board.dots;
  if (h < 40 || w < 90) return undefined;
  const back = ctx.canvas(), mid = (s, y) => back.text(s, (w - back.textWidth(s)) / 2, y);
  mid(title, 0);
  mid(times, 9);
  const step = Math.floor(w / slots.length), base = h - 9, top = 19;
  slots.forEach((s, i) => {
    const x = i * step + 2, chance = Number.isFinite(s.chance) ? s.chance : 0;
    const tall = Math.round((chance / 100) * (base - top));
    back.rect(x, base - 1, step - 4, 1).text(label(s.start, offset).slice(0, 2), x + (step - 4 - 11) / 2, h - 7);
    if (tall > 1) back.rect(x, base - tall, step - 4, tall, wet[i] === '{b}' ? 'blue' : wet[i] === '{y}' ? 'yellow' : 'green');
  });
  if (!wet.includes('{b}')) return back;
  return ctx.clip(8, { fps: 8 }, (_, f) => {
    const c = back.copy();
    wet.forEach((k, i) => {
      if (k !== '{b}') return;
      // Drops are gaps in the column, falling down it
      for (let d = 0; d < 4; d++) {
        const x = i * step + 4 + d * Math.max(2, Math.floor((step - 6) / 4)), y = top + ((f + d * 3) % 8) * 3;
        if (y < base - 2) { if (c.get(x, y)) c.set(x, y, 0).set(x, y + 1, 0); else c.set(x, y, 'blue').set(x, y + 1, 'blue'); }
      }
    });
    return c;
  });
}

const HOUR = 3600000;
const label = (time, offset) => {
  const h = new Date(time + offset * 1000).getUTCHours();
  return String(h).padStart(2, '0') + ':00';
};

export default async function (ctx) {
  const lat = Number(ctx.settings.latitude), lon = Number(ctx.settings.longitude);
  if (![lat, lon].every(Number.isFinite) || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    return { text: 'RAIN WINDOW\nCHECK COORDINATES' };
  }
  const url = 'https://api.open-meteo.com/v1/forecast?latitude=' + lat + '&longitude=' + lon +
    '&hourly=precipitation,precipitation_probability&timeformat=unixtime&timezone=auto&forecast_days=2';
  const response = await ctx.fetch(url);
  if (!response.ok) throw new Error('Open-Meteo returned HTTP ' + response.status);
  const data = await response.json();
  const hourly = data.hourly || {};
  const offset = Number(data.utc_offset_seconds) || 0;
  const slots = (hourly.time || []).map((t, i) => ({
    start: t * 1000 - HOUR, // Open-Meteo hourly precipitation describes the preceding hour.
    end: t * 1000,
    amount: hourly.precipitation?.[i],
    chance: hourly.precipitation_probability?.[i]
  })).filter(slot => slot.end > ctx.now).slice(0, 6);
  if (!slots.length) throw new Error('No hourly forecast available');

  const colours = slots.map(({ amount, chance }) =>
    !Number.isFinite(amount) || !Number.isFinite(chance) ? '{w}' :
      amount >= 0.5 || chance >= 65 ? '{b}' :
        amount > 0 || chance >= 30 ? '{y}' : '{g}');
  const start = colours.indexOf('{g}');
  let end = start + 1;
  while (end < colours.length && colours[end] === '{g}') end++;
  const title = start < 0 ? 'NO DRY WINDOW' : start === 0 ? 'DRY WINDOW NOW' : 'NEXT DRY WINDOW';
  const times = start < 0 ? 'NEXT ' + slots.length + ' HOURS' :
    label(slots[start].start, offset) + '-' + label(slots[end - 1].end, offset);
  return { text: title + '\n' + times + '\n' + colours.join(' '), link: 'https://open-meteo.com/',
    dots: ctx.board.dots ? chart(ctx, title, times, slots, colours, offset) : undefined };
}
