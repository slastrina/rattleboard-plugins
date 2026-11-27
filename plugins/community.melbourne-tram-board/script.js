const HOST = 'https://timetableapi.ptv.vic.gov.au';

export default async function (ctx) {
  const { rows, cols } = ctx.board;
  const set = ctx.settings;
  const label = String(set.label || 'TRAM STOP').trim().slice(0, cols);
  const stop = String(set.stop || '').trim();
  const developer = String(set.devid || '').trim();
  const route = String(set.route || '').trim().toUpperCase();
  const direction = String(set.direction || '').trim();
  if (!/^\d+$/.test(stop)) return { text: 'TRAM BOARD\nSET TRAM STOP ID' };
  if (!/^\d+$/.test(developer) || !ctx.hasSecret('key')) {
    return { text: 'TRAM BOARD\nADD PTV API KEY' };
  }

  // Ask for expanded routes so the card can use the public route number, not the API ID.
  const path = '/v3/departures/route_type/1/stop/' + stop +
    '?max_results=6&expand=Route&devid=' + developer;
  const signature = ctx.hmac('sha1', ctx.secret('key'), path).toUpperCase();
  const res = await ctx.fetch(HOST + path + '&signature=' + signature);
  if (!res.ok) throw new Error('PTV returned HTTP ' + res.status);
  const data = await res.json();
  if (!Array.isArray(data.departures)) throw new Error('PTV returned no departures list');

  const upcoming = data.departures.flatMap(d => {
    const number = String(data.routes?.[d.route_id]?.route_number || '').trim().toUpperCase();
    if (!number || (route && route !== number) || (direction && direction !== String(d.direction_id))) return [];
    const estimate = Date.parse(d.estimated_departure_utc);
    const time = Number.isFinite(estimate) ? estimate : Date.parse(d.scheduled_departure_utc);
    if (!Number.isFinite(time) || time < ctx.now - (d.at_platform ? 60000 : 0)) return [];
    return [{ number, time, live: Number.isFinite(estimate), atPlatform: d.at_platform }];
  }).sort((a, b) => a.time - b.time).slice(0, Math.min(3, rows));

  if (!upcoming.length) return { text: 'TRAM BOARD\nNO DEPARTURES', color: 'green' };
  const lines = upcoming.map(d => {
    const mins = Math.max(0, Math.ceil((d.time - ctx.now) / 60000));
    const eta = d.atPlatform || mins === 0 ? 'DUE' : mins + ' MIN';
    return (d.live ? '{g}' : '{w}') + ' ' + d.number + '  ' + eta;
  });
  if (rows > lines.length && rows >= 4) lines.unshift(label);
  return { text: lines.join('\n'), align: 'left' };
}
