// Settlement screen #/game/{id}/settle: each player's net total and the fewest payments that square everyone up.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { href } from '../core/route.js';
import { replay } from '../core/replay.js';
import { dollars } from '../core/money.js';
import { settle } from '../core/settle.js';
import { finalResult } from '../core/result.js';
import { getGame } from '../storage.js';
import { reportLines } from '../core/report.js';
import { mascot, moodOf } from './mascot.js';
import { cash } from './summary.js';
import { shareImage } from './share.js';

const coin = ()              => h('span', { class: 'avatar', 'aria-hidden': 'true' }, '🪙');

export function settlePage(id        )              {
  const game = getGame(id);
  if (!game) return h('main', { class: 'page' }, h('h1', {}, t('game.missing')), h('a', { href: href('home') }, t('notFound.back')));
  const st = replay(game);
  const name = (i        )         => game.players[i] .name;
  const { money, standings, pot } = finalResult(st);
  // An unwon 獎池 is settled as one more account that receives, so the transfers still add up.
  const potAt = game.players.length;
  const transfers = settle(pot > 0 ? [...money, pot] : money);
  const label = (i        )         => (i === potAt ? t('settle.pot') : game.players[i] .name);
  const lines = reportLines([...game.players.map((x) => x.name), t('settle.pot')], pot > 0 ? [...money, pot] : money, transfers, { signed: cash, plain: dollars }, {
    heading: t('app.name'),
    total: (n, amount) => t('settle.line', { name: n, amount }),
    transfer: (from, to, amount) => t('settle.transfer', { from, to, amount }),
    none: t('settle.none'),
  });
  const status = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const share = h('section', { class: 'section' },
    h('div', { class: 'row' },
      h('button', { class: 'btn', type: 'button', onclick: async () => {
        try { await navigator.clipboard.writeText(lines.join('\n')); status.textContent = t('settle.copied'); }
        catch { status.textContent = t('settle.copyFailed'); }
      } }, t('settle.copy')),
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => { shareImage(lines).catch(() => { status.textContent = t('settle.shareFailed'); }); } }, t('settle.share'))),
    status);
  return h('main', { class: 'page' },
    h('h1', {}, t('settle.title')),
    h('p', { class: 'row' }, h('a', { href: href('game', id) }, t('log.back')), h('a', { href: href('log', id) }, t('table.history'))),
    st.debts.length > 0 && h('p', { class: 'muted' }, t('settle.debts')),
    pot > 0 && h('p', { class: 'muted' }, t('settle.potLeft', { amount: dollars(pot) })),
    standings && h('section', { class: 'section' }, h('h2', {}, t('settle.standings')),
      h('ol', { class: 'list' }, ...standings.map((s) => h('li', {}, h('span', { class: 'list-item' }, h('span', { class: 'list-title' }, name(s.player)),
        h('span', {}, t('settle.points', { points: s.points, result: `${s.result > 0 ? '+' : ''}${s.result / 1000}` }))))))),
    h('section', { class: 'section' }, h('h2', {}, t('settle.totals')),
      h('ol', { class: 'list podium' }, ...money.map((s, i) => ({ s, i })).sort((a, b) => b.s - a.s).map(({ s, i }) =>
        h('li', {}, h('span', { class: s > 0 && s === Math.max(...money) ? 'list-item is-champion' : 'list-item' }, mascot(i, moodOf(s)),
          h('span', { class: 'list-title' }, name(i), s > 0 && s === Math.max(...money) && h('small', {}, `👑 ${t('home.champion')}`),
            s < 0 && s === Math.min(...money) && h('small', {}, t('settle.comeback'))),
          h('b', { class: s > 0 ? 'is-plus' : s < 0 ? 'is-minus' : '' }, cash(s))))))),
    h('section', { class: 'section' }, h('h2', {}, t('settle.transfers')),
      transfers.length === 0 ? h('p', { class: 'muted' }, t('settle.none'))
        : h('ul', { class: 'list' }, ...transfers.map((x) => h('li', {}, h('span', { class: 'list-item pay' }, (x.from === potAt ? coin() : mascot(x.from, 'sad')), h('span', { class: 'pay-text' }, t('settle.transfer', { from: label(x.from), to: label(x.to), amount: dollars(x.amount) })), h('span', { class: 'coin', 'aria-hidden': 'true' }, `➜ 🪙 $${dollars(x.amount)}`), (x.to === potAt ? coin() : mascot(x.to, 'happy'))))))),
    share);
}
