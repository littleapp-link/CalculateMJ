// Service worker: precaches the whole app (list and version are filled in by tools/build.mjs) so it works offline; ad requests are never touched.
const VERSION = '6095749a8233';
const FILES = ["./icon.svg","./index.html","./js/content/learn/pages.js","./js/content/learn/tiles.js","./js/core/ads.js","./js/core/backup.js","./js/core/edit.js","./js/core/engine.js","./js/core/entry.js","./js/core/money.js","./js/core/payout.js","./js/core/pm.js","./js/core/presets.js","./js/core/pull.js","./js/core/replay.js","./js/core/report.js","./js/core/result.js","./js/core/riichi.js","./js/core/route.js","./js/core/rules.js","./js/core/settle.js","./js/core/stats.js","./js/core/store.js","./js/core/tw.js","./js/core/types.js","./js/dom.js","./js/i18n/en.js","./js/i18n/index.js","./js/i18n/zh-HK.js","./js/main.js","./js/prefs.js","./js/storage.js","./js/ui/ads.js","./js/ui/breakcards.js","./js/ui/fine.js","./js/ui/fx.js","./js/ui/home.js","./js/ui/learn.js","./js/ui/log.js","./js/ui/mascot.js","./js/ui/offline.js","./js/ui/rulefields.js","./js/ui/settings.js","./js/ui/settle.js","./js/ui/setup.js","./js/ui/share.js","./js/ui/stats.js","./js/ui/summary.js","./js/ui/table.js","./js/ui/wakelock.js","./manifest.webmanifest","./mascots.svg","./styles.css","./tokens.css"];
const CACHE = `calculatemj-${VERSION}`;

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES.map((f) => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', (event) => {
  event.waitUntil(caches.keys()
    .then((keys) => Promise.all(keys.filter((k) => k.startsWith('calculatemj-') && k !== CACHE).map((k) => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('message', (event) => { if (event.data === 'update') self.skipWaiting(); });
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== self.location.origin) return;
  event.respondWith(caches.open(CACHE).then(async (cache) =>
    (await cache.match(event.request.mode === 'navigate' ? './index.html' : event.request, { ignoreSearch: true })) ?? fetch(event.request)));
});
