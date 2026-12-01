// يحفظ صفحات يَقَظة على الجوال عشان تفتح بسرعة وبدون نت. بياناتك نفسها في الشيت، ونسخة منها في الجهاز
// الصفحة تفتح من المحفوظ فورًا، وتتحدث من النت بالخلفية (والصفحة نفسها تكتشف النسخة الجديدة وتحدّث)
const CACHE = 'yaqatha-v4', FONTS = 'yaqatha-fonts-v1';
const FILES = ['./', 'index.html', 'luqma.html', 'qirsh.html', 'mufakkira.html', 'manifest.json', 'icon-192.png?v=2', 'icon-512.png?v=2', 'icon-maskable.png?v=2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES))); self.skipWaiting(); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== FONTS).map(k => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET') return;
  // خطوط قوقل: من المحفوظ دايم (ما تتغير)
  if (/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname)) {
    e.respondWith(caches.open(FONTS).then(c => c.match(r).then(hit => hit || fetch(r).then(res => { if (res.ok || res.type === 'opaque') c.put(r, res.clone()); return res; }))));
    return;
  }
  if (u.origin !== location.origin) return; // Apps Script يمر مباشرة
  // طلب «بدون كاش» (فحص النسخة الجديدة): من النت، ونحدّث المحفوظ
  if (r.cache === 'no-store' || r.cache === 'reload') {
    e.respondWith(fetch(r).then(async res => { if (res.ok) { const x = await caches.open(CACHE); await x.put(u.origin + u.pathname, res.clone()); } return res; }));
    return;
  }
  // الباقي: المحفوظ فورًا، والنت يحدّثه بالخلفية. إذا ما فيه محفوظ ننتظر النت
  e.respondWith(caches.open(CACHE).then(c => c.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => {
    const net = fetch(r).then(res => { if (res.ok) c.put(r.mode === 'navigate' ? u.origin + u.pathname : r, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net.catch(() => c.match('index.html'));
  })));
});
