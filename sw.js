
const CACHE = 'yaqatha-v11', FONTS = 'yaqatha-fonts-v1';
const FILES = ['./', 'index.html', 'luqma.html', 'qirsh.html', 'mufakkira.html', 'manifest.json', 'icon-192.png?v=2', 'icon-512.png?v=2', 'icon-maskable.png?v=2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONTS && k !== 'yq-rem').map(k => caches.delete(k)))));
  self.clients.claim();
});
const buildOf = t => (t.match(/name="build" content="(\d+)"/) || [])[1] || '';
function sameBuild(a, b) { return Promise.all([a.text(), b.text()]).then(([x, y]) => buildOf(x) === buildOf(y)).catch(() => true); }
const copyOf = res => res ? res.arrayBuffer().then(b => new Response(b, { status: res.status, statusText: res.statusText, headers: res.headers })) : res;
function refreshAll(c) { return Promise.all(['./', 'index.html', 'luqma.html', 'qirsh.html', 'mufakkira.html'].map(f => fetch(f, { cache: 'no-store' }).then(res => res.ok && c.put(new URL(f, self.registration.scope).href.split('?')[0], res)).catch(() => {}))); }
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
    return;
  }
  if (u.origin !== location.origin) return; 
  if (r.cache === 'no-store' || r.cache === 'reload') {
    e.respondWith(fetch(r).then(async res => { if (res.ok) { const x = await caches.open(CACHE); await x.put(u.origin + u.pathname, res.clone()); } return res; }));
    return;
  }
  if (r.mode === 'navigate') {
    e.respondWith(caches.open(CACHE).then(async c => {
      const key = u.origin + u.pathname;
      let done = false;
      const net = fetch(r).then(async res => { if (res.ok) { const old = await c.match(key), b = res.clone(), cmp = res.clone(); const w = c.put(key, b).then(() => old && sameBuild(old, cmp).then(s => s || refreshAll(c))).catch(() => {}); if (!done) e.waitUntil(w); else await w; } return res; });
      const hit = await copyOf(await c.match(r, { ignoreSearch: true }));
      if (!hit) return net.catch(() => c.match('index.html').then(copyOf));
      e.waitUntil(net.catch(() => {}));
      return Promise.race([net.catch(() => hit), new Promise(ok => setTimeout(() => ok(hit), 3000))]).then(x => { done = true; return x; });
    }));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => {
    const net = fetch(r).then(res => { if (res.ok) c.put(r.mode === 'navigate' ? u.origin + u.pathname : r, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return copyOf(hit); }
    return net.catch(() => c.match('index.html'));
  })));
});
const pad = n => (n < 10 ? '0' : '') + n;
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let list = [], kid = false, shown = {};
    const c = await caches.open('yq-rem');
    try { const r = await c.match('/__rem'); if (r) { const j = await r.json(); kid = !!j.kid; list = j.rem || []; } } catch (x) {}
    try { const r = await c.match('/__shown'); if (r) shown = await r.json(); } catch (x) {}
    let test = false;
    try { const r = await c.match('/__test'); if (r) { const j = await r.json(); test = Date.now() - (j.t || 0) < 5 * 60000; await c.delete('/__test'); } } catch (x) {}
    const d = new Date(), m = d.getHours() * 60 + d.getMinutes(), day = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    const due = list.filter(x => (!x.d || x.d === day) && m - x.hm >= -3 && m - x.hm <= 14 && !shown[day + '|' + x.hm + '|' + (x.t || x.n)]);
    const meal = x => !x.u || /luqma/.test(x.u);
    const items = due.slice(0, 3).map(x => ({ key: day + '|' + x.hm + '|' + (x.t || x.n), t: x.t || ('وقت ' + x.n), b: x.b || (kid ? 'سجّل أكلك بالبطل' : 'سجّل أكلك بلُقمة'), u: x.u || 'luqma.html', tag: meal(x) ? 'yq-meal' : 'yq-' + x.hm + '-' + (x.t || '').length }));
    if (test) items.unshift({ t: 'وصل التنبيه من السيرفر', b: 'التنبيهات شغالة، وتذكيراتك بتوصلك بوقتها', u: './', tag: 'yq-test' });
    if (!items.length) items.push({ t: 'يَقَظة', b: 'عندك تنبيه', u: './', tag: 'yq-x' });
    for (const it of items) { await self.registration.showNotification(it.t, { body: it.b, icon: 'icon-192.png?v=2', badge: 'icon-192.png?v=2', tag: it.tag, renotify: true, data: { url: it.u }, dir: 'rtl', lang: 'ar' }); if (it.key) shown[it.key] = 1; }
    Object.keys(shown).forEach(k => { if (k.slice(0, 10) < day) delete shown[k]; });
    try { await c.put('/__shown', new Response(JSON.stringify(shown), { headers: { 'Content-Type': 'application/json' } })); } catch (x) {}
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const u = (e.notification.data && e.notification.data.url) || 'luqma.html', c = cs.find(x => x.url.indexOf(u) >= 0) || cs[0];
    if (c) { c.focus(); return c.navigate ? c.navigate(u).catch(() => {}) : null; }
    return self.clients.openWindow(u);
  }));
});
