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
  return { text: title + '\n' + times + '\n' + colours.join(' '), link: 'https://open-meteo.com/' };
}
