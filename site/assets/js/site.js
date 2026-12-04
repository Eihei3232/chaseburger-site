/* Page furniture: the scroll-progress chase under the nav, the GitHub repo menu, the footer year. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);

  const year = $('year');
  if (year) year.textContent = String(new Date().getFullYear());

  // Scroll progress as a chase: the mini chaser closes the gap and catches the runner at the page end.
  const race = document.querySelector('.race');
  if (race) {
    const rc = $('rc'), rr = $('rr'), bar = $('rbar');
    const onScroll = () => {
      const h = document.documentElement;
      const p = Math.max(0, Math.min(1, h.scrollTop / ((h.scrollHeight - h.clientHeight) || 1)));
      const w = race.clientWidth - 30, cx = p * w, rx = Math.min(w, cx + 46 * (1 - p));
      rc.style.transform = `translateX(${cx.toFixed(1)}px)`;
      rr.style.transform = `translateX(${rx.toFixed(1)}px)`;
      bar.style.width = `${(cx + 15).toFixed(1)}px`;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    onScroll();
  }

  // Repo menu: data/repos.json is written on the server by tools/fetch_repos.py, so visitors never call GitHub.
  const list = $('repoList');
  if (!list) return;
  const count = $('repoCount'), sync = $('repoSync'), empty = $('repoEmpty'), ghosts = $('repoGhosts');

  const pad = (n) => String(n).padStart(2, '0');
  const day = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const when = (iso) => { const d = new Date(iso); return isNaN(d) ? '' : `${d.getMonth() + 1} 月 ${d.getDate()} 日 ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  function render(data) {
    const repos = data && Array.isArray(data.repos) ? data.repos : [];
    count.textContent = `公开仓库 ${repos.length} 道`;
    const synced = data && data.synced_at ? when(data.synced_at) : '';
    sync.textContent = synced ? `每小时从 GitHub 同步一次，上次同步：${synced}` : '每小时从 GitHub 同步一次';
    if (!repos.length) return;
    empty.hidden = true;
    ghosts.hidden = true;
    for (const r of repos) {
      const li = el('li', 'dish real');
      const url = typeof r.url === 'string' && r.url.startsWith('https://github.com/') ? r.url : null;
      const name = el(url ? 'a' : 'span', 'n', String(r.name || ''));
      if (url) name.href = url;
      li.append(name, el('span', 'dots'), el('span', 'pr', `★ ${Number(r.stars) || 0}`));
      li.append(el('p', 'desc', r.description ? String(r.description) : '还没写简介'));
      const meta = [r.language ? String(r.language) : null, r.pushed_at ? `更新于 ${day(r.pushed_at)}` : null].filter(Boolean).join(' · ');
      if (meta) li.append(el('p', 'meta', meta));
      list.append(li);
    }
    list.hidden = false;
  }

  fetch('data/repos.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
    .then(render)
    .catch(() => { sync.textContent = '暂时没拿到仓库数据，稍后再来看看。'; });
})();
