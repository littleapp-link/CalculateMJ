// Registers the service worker and shows an "update" bar when a new version is waiting; nothing reloads until the person asks.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';

export function startOffline()       {
  if (!('serviceWorker' in navigator) || location.protocol !== 'https:' && location.hostname !== 'localhost') return;
  let asked = false;
  let controlled = Boolean(navigator.serviceWorker.controller);
  const bar = (onclick            )       => {
    document.querySelector('.update-bar')?.remove();
    document.body.append(h('div', { class: 'update-bar', role: 'status' }, h('span', {}, t('app.update')),
      h('button', { class: 'btn', type: 'button', onclick }, t('app.updateNow'))));
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (asked) location.reload();
    // Another tab switched versions: this one must reload before it loads any more screens.
    else if (controlled) bar(() => location.reload());
    controlled = true;
  });
  navigator.serviceWorker.register('sw.js').then((reg) => {
    const offer = ()       => {
      if (!navigator.serviceWorker.controller) return;
      // Ask the worker that is waiting at the time of the tap: a later deploy replaces the one first offered.
      bar(() => { asked = true; if (reg.waiting) reg.waiting.postMessage('update'); else location.reload(); });
    };
    if (reg.waiting) offer();
    reg.addEventListener('updatefound', () => {
      const next = reg.installing;
      next?.addEventListener('statechange', () => { if (next.state === 'installed') offer(); });
    });
  }).catch(() => { /* offline support is optional */ });
}
