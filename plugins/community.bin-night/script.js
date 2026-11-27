const DAY = 86400000;
const DAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
const weekDay = day => new Date(day * DAY).getUTCDay();
const mod = (n, d) => ((n % d) + d) % d;

export default function (ctx) {
  // Do date arithmetic on local calendar days so DST changes never shift the bin cycle.
  const today = Date.parse(ctx.local.slice(0, 10) + 'T00:00:00Z') / DAY;
  const pickupDay = Number(ctx.settings.day);
  const remaining = mod(pickupDay - weekDay(today), 7);
  const pickup = today + remaining;
  const anchor = ctx.settings.recycling;
  const anchorDay = anchor ? Date.parse(anchor + 'T00:00:00Z') / DAY : null;
  if (!Number.isFinite(today) || !Number.isInteger(pickupDay) || pickupDay < 0 || pickupDay > 6) {
    return { text: 'BIN NIGHT\nSET COLLECTION DAY' };
  }
  if (anchor && (!Number.isFinite(anchorDay) || weekDay(anchorDay) !== pickupDay)) {
    return { text: 'CHECK RECYCLING\nCOLLECTION DATE' };
  }

  const recycling = anchorDay !== null && mod(pickup - anchorDay, 14) === 0;
  const organics = ctx.settings.organics === 'weekly' ||
    (ctx.settings.organics === 'alternate' && anchorDay !== null && !recycling);
  const bins = [['{r}', 'RUBBISH', 'RUB']];
  if (recycling) bins.push(['{y}', 'RECYCLING', 'REC']);
  if (organics) bins.push(['{g}', 'ORGANICS', 'ORG']);

  const title = remaining === 0 ? 'BINS TODAY' : remaining === 1 ? 'BINS TONIGHT' : 'BINS ' + DAYS[pickupDay];
  const compact = ctx.board.rows < bins.length + 1;
  const labels = compact ? bins.map(([colour, , short]) => colour + short).join(' ') :
    bins.map(([colour, name]) => colour + ' ' + name).join('\n');
  const text = title + '\n' + labels;
  const remind = ctx.settings.reminder && remaining === 1 && Number(ctx.local.slice(11, 13)) >= 18;
  return { text, id: 'collection-' + pickup, ...(remind ? { priority: 'alert' } : {}) };
}
