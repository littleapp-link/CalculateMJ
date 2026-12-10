// Home screen: name, tagline, the "new game" button and the list of saved games to continue.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { href } from '../core/route.js';
import { replay } from '../core/replay.js';
                                             
import { mascot } from './mascot.js';
import { allGames, storageNotes } from '../storage.js';

export function homePage()              {
  const notes = storageNotes();
  const games = allGames();
  return h('main', { class: 'page home' },
    h('div', { class: 'hero' }, mascot(0, 'happy'), mascot(1), mascot(2, 'happy'), mascot(3)),
    h('h1', {}, t('app.name')),
    h('p', { class: 'lead' }, t('app.tagline')),
    notes.future && h('p', { class: 'status is-error', role: 'status' }, t('home.futureData')),
    notes.dropped > 0 && h('p', { class: 'status is-error', role: 'status' }, t('home.dropped', { n: notes.dropped })),
    h('div', { class: 'home-actions' },
      h('a', { class: 'btn btn-primary btn-link btn-big', href: href('new') }, t('home.new')),
      h('div', { class: 'row' }, h('a', { class: 'btn btn-link', href: href('learn') }, t('home.learn')), games.length > 0 && h('a', { class: 'btn btn-link', href: href('stats') }, `🏆 ${t('stats.title')}`))),
    games.length > 0 && h('section', { class: 'section' }, h('h2', {}, t('home.continue')), h('ul', { class: 'list' }, ...games.map(item))),
    h('p', { class: 'muted' }, t('app.trust')));
}

function item(g      )              {
  const link = h('a', { class: 'list-item', href: href('game', g.id) },
    h('span', { class: 'faces' }, ...g.players.map((_, i) => mascot(i))),
    h('span', { class: 'list-title' }, g.players.map((p) => p.name).join('、')),
    h('span', { class: 'muted' }, t('home.gameMeta', { n: replay(g).hands.length })));
  return h('li', {}, link);
}
