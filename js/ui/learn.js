// Learn screens #/learn and #/learn/{topic}: renders the lazy content blocks; the 計數方法 table is computed by the payout engine itself.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
import { href } from '../core/route.js';
import { workedTable } from '../core/payout.js';
import { presetRules } from '../core/presets.js';
import { dollars } from '../core/money.js';
import { TOPICS,            } from '../content/learn/pages.js';
import { parseHand, tile } from '../content/learn/tiles.js';
import { select, field } from './rulefields.js';

const table = (rows            )              => h('div', { class: 'table-wrap' }, h('table', { class: 'grid' },
  h('thead', {}, h('tr', {}, ...rows[0] .map((c) => h('th', { scope: 'col' }, c)))),
  h('tbody', {}, ...rows.slice(1).map((r) => h('tr', {}, ...r.map((c) => h('td', {}, c)))))));

function calculator()              {
  let ladder                              = 'half-spicy';
  let discard                  = 'full';
  const out = h('div', {});
  const draw = ()       => {
    const rows = workedTable(presetRules(ladder)).filter((r) => r.valid);
    out.replaceChildren(table([
      [t('learn.colFan'), discard === 'full' ? t('learn.colDiscarder') : t('learn.colHalf'), t('learn.colSelf')],
      ...rows.map((r) => [t('num.fan', { n: r.fan }), discard === 'full' ? dollars(r.table) : `${dollars(r.halfDiscarder)}／${dollars(r.halfOthers[1])}`, dollars(r.selfDrawEach)]),
    ]));
  };
  draw();
  return h('section', { class: 'section' },
    field('ladder', t('learn.ladder'), select('ladder', [['half-spicy', t('preset.half-spicy')], ['full-spicy', t('preset.full-spicy')]], ladder, (v) => { ladder = v === 'full-spicy' ? v : 'half-spicy'; draw(); })),
    field('pay', t('setup.discard'), select('pay', [['full', t('setup.discardFull')], ['half', t('setup.discardHalf')]], discard, (v) => { discard = v === 'half' ? 'half' : 'full'; draw(); })),
    h('p', { class: 'muted' }, t('learn.calcNote')), out);
}

function block(b       )              {
  if ('h' in b) return h('h2', {}, b.h);
  if ('p' in b) return h('p', {}, b.p);
  if ('list' in b) return h('ul', {}, ...b.list.map((x) => h('li', {}, x)));
  if ('table' in b) return table(b.table);
  if ('calculator' in b) return calculator();
  return h('figure', { class: 'hand-figure' },
    h('div', { class: 'tiles' }, ...parseHand(b.hand).map((set) => h('span', { class: 'tile-set' }, ...set.map(tile)))),
    h('figcaption', {}, b.caption));
}

export function learnPage(id         )              {
  const topic = TOPICS.find((x) => x.id === id);
  if (!topic) {
    return h('main', { class: 'page' }, h('h1', {}, t('learn.title')),
      h('ul', { class: 'list' }, ...TOPICS.map((x) => h('li', {}, h('a', { class: 'list-item learn-item', href: href('learn', x.id) },
        h('span', { class: 'list-title' }, x.title), h('span', { class: 'muted' }, x.summary))))));
  }
  return h('main', { class: 'page learn' },
    h('p', { class: 'row' }, h('a', { href: href('learn') }, t('learn.all'))),
    h('h1', {}, topic.title), ...topic.blocks.map(block));
}
