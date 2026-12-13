
const CACHE = 'yaqatha-v8', FONTS = 'yaqatha-fonts-v1';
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
self.addEventListener('push', e => {
  e.waitUntil((async () => {
    let t = 'يَقَظة', b = 'وقت تسجّل أكلك', kid = false;
    try {
      const c = await caches.open('yq-rem'), r = await c.match('/__rem');
      if (r) { const j = await r.json(); kid = !!j.kid; const d = new Date(), m = d.getHours() * 60 + d.getMinutes();
        const x = (j.rem || []).slice().sort((a, b2) => Math.abs(a.hm - m) - Math.abs(b2.hm - m))[0];
        if (x && Math.abs(x.hm - m) <= 30) { t = 'وقت ' + x.n; b = kid ? 'سجّل أكلك بالبطل' : 'سجّل أكلك بلُقمة'; } }
    } catch (x) {}
    await self.registration.showNotification(t, { body: b, icon: 'icon-192.png?v=2', badge: 'icon-192.png?v=2', tag: 'yq-meal', renotify: true, data: { url: 'luqma.html' }, dir: 'rtl', lang: 'ar' });
  })());
});
self.addEventListener('notificationclick', e => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(cs => {
    const c = cs.find(x => /luqma\.html/.test(x.url)) || cs[0];
    if (c) { c.focus(); return c.navigate ? c.navigate('luqma.html').catch(() => {}) : null; }
    return self.clients.openWindow('luqma.html');
  }));
});
