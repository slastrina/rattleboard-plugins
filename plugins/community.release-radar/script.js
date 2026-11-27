const REPO = /^[a-z0-9][a-z0-9-]*\/[a-z0-9_.-]+$/i;

export default async function (ctx) {
  const configured = ctx.settings.repos;
  const lines = Array.isArray(configured) ? configured : String(configured || '').split(/\r?\n/);
  const repos = [...new Set(lines.map(line => String(line).trim().toLowerCase()).filter(Boolean))];
  if (!repos.length || repos.some(repo => repo.length > 140 || !REPO.test(repo)) || repos.length > 5) {
    return { text: 'RELEASE RADAR\nENTER 1-5 OWNER/REPO' };
  }

  const cache = ctx.store.get('releases') || {};
  const nextCache = {};
  const news = [];
  let errors = 0;
  for (const repo of repos) {
    try {
      const response = await ctx.fetch('https://api.github.com/repos/' + repo + '/releases/latest',
        { headers: { Accept: 'application/vnd.github+json' } });
      if (response.status === 404) { nextCache[repo] = null; continue; }
      if (!response.ok) throw new Error('HTTP ' + response.status);
      const item = await response.json();
      if (!item.id || !item.tag_name) throw new Error('Missing release id or tag');
      const release = { id: item.id, tag: String(item.tag_name).slice(0, 80),
        time: Date.parse(item.published_at) || 0, link: item.html_url };
      if (Object.prototype.hasOwnProperty.call(cache, repo) && cache[repo]?.id !== release.id) {
        news.push({ repo, ...release });
      }
      nextCache[repo] = release;
    } catch (error) {
      errors++;
      if (Object.prototype.hasOwnProperty.call(cache, repo)) nextCache[repo] = cache[repo];
      ctx.log(repo + ': ' + error.message);
    }
  }

  // Keep a pending list so simultaneous releases can each get an optional pop-up.
  const previous = ctx.store.get('pending') || [];
  const pending = [...previous, ...news].filter(item => repos.includes(item.repo)).slice(-10);
  const notice = ctx.settings.notify ? pending.shift() : null;
  ctx.store.set('pending', ctx.settings.notify ? pending : []);
  ctx.store.set('releases', nextCache);
  const releases = Object.entries(nextCache).filter(([, r]) => r).sort((a, b) => b[1].time - a[1].time);
  if (!releases.length && !notice) return { text: 'RELEASE RADAR\n' + (errors ? 'GITHUB UNAVAILABLE' : 'NO RELEASES FOUND') };

  const width = ctx.board.cols;
  const label = repo => repo.split('/')[1].slice(0, width);
  const page = ([repo, release]) => [label(repo), release.tag.slice(0, width),
    release.time ? new Date(release.time).toISOString().slice(0, 10) : 'LATEST RELEASE'].join('\n');
  if (notice) {
    return { text: [label(notice.repo), notice.tag.slice(0, width), 'NEW RELEASE'].join('\n'),
      id: notice.repo + '-' + notice.id, priority: 'alert', color: 'green', link: notice.link };
  }
  // One link per card, so rotate the project itself and always link to the release displayed.
  const index = Math.floor(ctx.now / 3600000) % releases.length;
  return { text: page(releases[index]), color: 'blue', link: releases[index][1].link };
}
