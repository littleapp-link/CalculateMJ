// 龍虎榜 #/stats: lifetime ranking from the games saved on this device, with fun titles.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { href } from '../core/route.js';
import { dollars } from '../core/money.js';
import { statsOf, titlesOf } from '../core/stats.js';
import { allGames } from '../storage.js';
import { mascot, moodOf } from './mascot.js';
import { cash } from './summary.js';

export function statsPage()              {
  const stats = statsOf(allGames());
  const titles = titlesOf(stats);
  const rows = stats.map((s, rank) => h('li', {}, h('span', { class: 'list-item stat' },
    mascot(rank, moodOf(s.money)),
    h('span', { class: 'list-title' }, `${rank + 1}. ${s.name}`,
      h('small', {}, t('stats.line', { games: s.games, wins: s.wins, self: s.selfDraws, gun: s.discards })),
      (titles.get(s.name) ?? []).length > 0 && h('small', {}, (titles.get(s.name) ?? []).map((x) => `🏅 ${t(`stats.title.${x}`                          )}`).join('  '))),
    h('b', { class: s.money > 0 ? 'is-plus' : s.money < 0 ? 'is-minus' : '' }, cash(s.money)))));
  return h('main', { class: 'page' },
    h('h1', {}, t('stats.title')),
    h('p', { class: 'row' }, h('a', { href: href('home') }, t('notFound.back'))),
    rows.length === 0 ? h('p', { class: 'muted' }, t('stats.empty')) : h('ol', { class: 'list podium' }, ...rows),
    h('p', { class: 'muted' }, t('stats.note')),
    stats.length > 0 && h('p', { class: 'muted' }, t('stats.biggest', { name: [...stats].sort((a, b) => b.biggestHand - a.biggestHand)[0] .name, amount: dollars([...stats].sort((a, b) => b.biggestHand - a.biggestHand)[0] .biggestHand) })));
}
