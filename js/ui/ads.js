// AdSense in the browser: the "Allow ads to continue" gate, the script loader (exact AdSense snippet) and the one ad unit.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { ADSENSE, ADSENSE_SRC, isTestHost, pickBreak,                            } from '../core/ads.js';
import { BREAK_CARDS } from './breakcards.js';
import { mascot } from './mascot.js';
import { href } from '../core/route.js';

const KEY = 'calculatemj.ads';

export function readConsent()          {
  try { return localStorage.getItem(KEY) === 'yes' ? 'yes' : null; } catch { return null; }
}
export function writeConsent(v         )       {
  try { if (v) localStorage.setItem(KEY, v); else localStorage.removeItem(KEY); } catch { /* storage blocked: asked again next visit */ }
}

/** Adds the AdSense snippet once: <script async src=".../adsbygoogle.js?client=ca-pub-..." crossorigin="anonymous">. */
export function loadAdSense()       {
  if (document.querySelector(`script[src="${ADSENSE_SRC}"]`)) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = ADSENSE_SRC;
  s.crossOrigin = 'anonymous';
  document.head.append(s);
}

/** Full-screen gate shown until the user allows ads. One tap; the privacy page stays readable. */
export function consentGate(onAllow            )              {
  return h('main', { class: 'page gate' },
    h('h1', {}, t('gate.title')),
    h('p', { class: 'lead' }, t('gate.body')),
    h('button', { class: 'btn btn-primary', type: 'button', onclick: () => { writeConsent('yes'); loadAdSense(); onAllow(); } }, t('gate.allow')),
    h('p', {}, h('a', { href: href('privacy') }, t('gate.privacy'))));
}

/** One responsive display unit for `place` (a screen listed in AD_PLACES). Ad blockers just leave the box empty. */
export function adSlot(place                   )              {
  const ins = h('ins', {
    class: 'adsbygoogle', 'data-ad-client': ADSENSE.client, 'data-ad-slot': ADSENSE.slot,
    'data-ad-format': 'auto', 'data-full-width-responsive': 'true', 'data-adtest': isTestHost(location.hostname) ? 'on' : undefined,
  });
  const box = h('aside', { class: 'ad-slot', 'aria-label': t('ads.label'), 'data-place': place }, h('p', { class: 'ad-label muted' }, t('ads.label')), ins);
  queueMicrotask(() => {
    try { const w = window                                          ; (w.adsbygoogle ??= []).push({}); } catch { /* blocked */ }
  });
  return box;
}

let lastCard                = null;

/** The break card (D-050): one of the cute 歇一歇 cards with the ad unit. The ad ignores taps for 1.5 s so the tap that recorded the 流局 cannot hit it; the button comes first. */
export function breakCard(onClose            , card = pickBreak(BREAK_CARDS.length, lastCard, Math.random))              {
  lastCard = card;
  const c = BREAK_CARDS[card] ;
  const ad = adSlot('break');
  ad.classList.add('ad-guard');
  setTimeout(() => ad.classList.remove('ad-guard'), 1500);
  const go = h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: onClose }, t('break.go'));
  const box = h('div', { class: `sheet break-card break-t${c.theme} break-m${c.motion}`, role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'break-title', tabindex: '-1' },
    h('p', { class: 'break-deco', 'aria-hidden': 'true' }, c.deco),
    h('div', { class: 'sheet-head' }, mascot(c.mascot, c.mood), h('h2', { id: 'break-title' }, t(c.title))),
    h('p', { class: 'sheet-ask' }, t(c.body)), go, ad);
  return h('div', { class: 'shade', onkeydown: (ev) => { if ((ev                 ).key === 'Escape') onClose(); } }, box);
}
