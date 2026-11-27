const HOUR = 3600000;
const HOST = 'https://air-quality-api.open-meteo.com';

function tile(pm) {
  if (!Number.isFinite(pm) || pm < 0) return '{w}';
  if (pm < 10) return '{g}';
  if (pm < 25) return '{y}';
  if (pm < 50) return '{o}';
  return '{r}';
}

export default async function (ctx) {
  const latitude = ctx.settings.latitude, longitude = ctx.settings.longitude;
  if (!Number.isFinite(latitude) || Math.abs(latitude) > 90 ||
      !Number.isFinite(longitude) || Math.abs(longitude) > 180) {
    return { text: 'AIR OUTSIDE\nCHECK LOCATION' };
  }
  const url = HOST + '/v1/air-quality?latitude=' + latitude + '&longitude=' + longitude +
    '&hourly=pm2_5&timeformat=unixtime&timezone=auto&forecast_days=2';
  const response = await ctx.fetch(url);
  if (!response.ok) throw new Error('Air quality API returned HTTP ' + response.status);
  const data = await response.json();
  const { time, pm2_5: readings } = data.hourly || {};
  if (!Array.isArray(time) || !Array.isArray(readings)) throw new Error('No hourly PM2.5 forecast');

  // Use the six hourly timestamps starting with the current local forecast hour.
  const offset = (Number(data.utc_offset_seconds) || 0) * 1000;
  const first = Math.floor((ctx.now + offset) / HOUR) * HOUR - offset;
  const forecast = new Map(time.map((seconds, i) => [seconds * 1000, readings[i]]));
  const slots = Array.from({ length: 6 }, (_, i) => forecast.get(first + i * HOUR));
  const pm = slots[0];
  const value = Number.isFinite(pm) && pm >= 0 ? 'PM2.5 ' + Math.round(pm) + ' UG/M3' : 'PM2.5 NO DATA';
  const local = new Date(first + offset);
  const at = String(local.getUTCHours()).padStart(2, '0') + ':' +
    String(local.getUTCMinutes()).padStart(2, '0');
  // Drop spacing on narrow boards; the tiles still represent six individual hours.
  const strip = slots.map(tile).join(ctx.board.cols >= 11 ? ' ' : '');
  const lines = ['AT ' + at, value, strip];
  if (ctx.board.rows >= 4) lines.unshift('AIR OUTSIDE');
  if (ctx.board.rows <= 2) {
    lines.splice(0, 1);
    if (ctx.board.cols < value.length) lines[0] = Number.isFinite(pm) && pm >= 0 ? 'PM ' + Math.round(pm) : 'NO DATA';
  }
  return { text: lines.join('\n'), link: 'https://open-meteo.com/en/docs/air-quality-api' };
}
