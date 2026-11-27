const TERMINAL = [3, 4, 6, 7];
const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];

function localTime(time, utcOffset) {
  const d = new Date(time + utcOffset * 60000);
  const clock = [d.getUTCHours(), d.getUTCMinutes()].map(n => String(n).padStart(2, '0')).join(':');
  return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ' ' + clock;
}

export default async function (ctx) {
  const search = String(ctx.settings.search || '').trim().slice(0, 80);
  const url = 'https://ll.thespacedevs.com/2.3.0/launches/upcoming/?limit=5&mode=detailed&hide_recent_previous=true' +
    (search ? '&search=' + encodeURIComponent(search) : '');
  const response = await ctx.fetch(url);
  if (!response.ok) throw new Error('Launch Library returned HTTP ' + response.status);
  const candidates = (await response.json()).results;
  if (!Array.isArray(candidates)) throw new Error('Launch Library returned no launch list');
  const launch = candidates.find(item => !TERMINAL.includes(item.status?.id));
  if (!launch) return { text: 'LAUNCH WATCH\nNO UPCOMING MATCH' };

  const state = ({ 1: ['GO FOR LAUNCH', 'green'], 2: ['DATE UNCERTAIN', 'yellow'],
    5: ['ON HOLD', 'red'], 8: ['TIME UNCERTAIN', 'yellow'] })[launch.status?.id] || ['SCHEDULE PENDING', 'orange'];
  const start = Date.parse(launch.window_start || launch.net);
  const end = Date.parse(launch.window_end || '');
  const date = Number.isFinite(start) ? localTime(start, ctx.utcOffset) : 'TIME TBD';
  const name = String(launch.name || 'NEXT LAUNCH').split('|')[0].trim().slice(0, ctx.board.cols);
  const mission = String(launch.mission?.name || '').trim().slice(0, ctx.board.cols);
  const video = (launch.vid_urls || []).find(v => /^https:\/\//i.test(v.url || ''));
  const lines = [name, state[0], date];
  if (ctx.board.rows >= 5) {
    if (mission && mission !== name) lines.unshift(mission);
    if (end > start) lines.push('ENDS ' + localTime(end, ctx.utcOffset));
  }
  return { text: lines.join('\n'), color: state[1], link: video?.url || launch.url };
}
