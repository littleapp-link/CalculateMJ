// App entry: sets language, shows the ads consent gate until allowed (D-008), renders the shell and re-renders on hash change.
import { h, mount } from './dom.js';
import { ENGLISH_READY, getLang, setLang, t } from './i18n/index.js';
import { savedLang, saveLang } from './prefs.js';
import { href, parseRoute,            } from './core/route.js';
import { needsConsent, showsAd } from './core/ads.js';
import { adSlot, consentGate, loadAdSense, readConsent, writeConsent } from './ui/ads.js';
import { homePage } from './ui/home.js';
import { setAwake } from './ui/wakelock.js';
import { startOffline } from './ui/offline.js';
import { applyTheme, savedTheme } from './prefs.js';

const app = document.getElementById('app') ;

/** Screens off the main task load when first opened (first-load budget); the service worker keeps them offline. */
function page(route       )                                     {
  if (route.page !== 'game') setAwake(false);
  switch (route.page) {
    case 'home':
      return homePage();
    case 'new':
      return import('./ui/setup.js').then((m) => m.setupPage());
    case 'game':
      return import('./ui/table.js').then((m) => m.tablePage(route.params[0] ?? ''));
    case 'privacy':
      return h('main', { class: 'page' }, h('h1', {}, t('privacy.title')), h('p', {}, t('privacy.body')),
        readConsent() === 'yes' && h('button', { class: 'btn', type: 'button', onclick: () => { writeConsent(null); location.reload(); } }, t('privacy.withdraw')));
    case 'log':
      return import('./ui/log.js').then((m) => m.logPage(route.params[0] ?? ''));
    case 'settle':
      return import('./ui/settle.js').then((m) => m.settlePage(route.params[0] ?? ''));
    case 'learn':
      return import('./ui/learn.js').then((m) => m.learnPage(route.params[0]));
    case 'stats':
      return import('./ui/stats.js').then((m) => m.statsPage());
    case 'settings':
      return import('./ui/settings.js').then((m) => m.settingsPage());
    case 'notFound':
      return h('main', { class: 'page' }, h('h1', {}, t('notFound.title')), h('a', { href: href('home') }, t('notFound.back')));
  }
}

/** Gate first; then the page, with the ad unit below it on AD_PLACES screens only. */
async function main(route       )                       {
  if (needsConsent(readConsent(), route.page)) return consentGate(render);
  const el = await page(route);
  if (showsAd(route.page)) el.append(adSlot(route.page));
  return el;
}

/** Only the newest navigation may draw, however long its screen took to load. */
let latest = 0;

async function render()                {
  const mine = ++latest;
  const body = await main(parseRoute(location.hash)).catch(() => h('main', { class: 'page' }, h('p', { class: 'status is-error', role: 'status' }, t('app.loadFailed'))));
  if (mine !== latest) return;
  document.documentElement.lang = getLang() === 'zh-HK' ? 'zh-Hant-HK' : 'en';
  document.title = t('app.name');
  const toggle = h('button', {
    class: 'btn btn-ghost', type: 'button', 'aria-label': t('lang.switchLabel'),
    onclick: async () => { const next = getLang() === 'en' ? 'zh-HK' : 'en'; await setLang(next); saveLang(next); render(); },
  }, t('lang.switch'));
  mount(app,
    h('header', { class: 'bar' }, h('a', { class: 'brand', href: href('home') }, t('app.name')), ENGLISH_READY && toggle, h('a', { class: 'btn btn-link gear', href: href('settings'), 'aria-label': t('settings.title') }, '⚙️')),
    body,
    h('footer', { class: 'bar muted' },
      h('a', { href: href('learn') }, t('learn.title')),
      h('a', { href: href('settings') }, t('settings.title')),
      h('a', { href: href('privacy') }, t('nav.privacy')),
      h('a', { href: 'https://littleapp.link/', rel: 'noopener noreferrer' }, t('nav.more'))));
}

window.addEventListener('hashchange', render);
// Another tab saved games: redraw the screens that hold one, so a stale copy is never written back (storage.ts has already dropped its cache).
window.addEventListener('storage', (e) => { if (e.key === 'calculatemj.games' && ['home', 'game', 'log', 'settle'].includes(parseRoute(location.hash).page)) render(); });
await setLang(ENGLISH_READY ? savedLang() : 'zh-HK').catch(() => setLang('zh-HK'));
applyTheme(savedTheme());
startOffline();
if (readConsent() === 'yes') loadAdSense();
render();
