// 特別賞罰 sheet: pick a reason, how the money moves (一賠三, 三夾一, 一對一, 入獎池), the amount and the players; hands back one `fine` event.
import { h } from '../dom.js';
import { t } from '../i18n/index.js';
                                              
                                                  
import { mascot } from './mascot.js';

                                           
const KINDS                                                                        = [['one', 'fine.one'], ['all', 'fine.all'], ['pair', 'fine.pair'], ['pot', 'fine.pot']];
const REASONS = ['fine.r0', 'fine.r1', 'fine.r2']         ;

                                                                      

export function fineSheet(seats                     , onSave                                                   , onClose            )              {
  let kind       = 'one';
  let from       = seats[0] .seat;
  let to       = seats[1] .seat;
  let cents = 0;
  let reason = '';
  let bad = false;
  const box = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'fine-title', tabindex: '-1' });
  const shade = h('div', { class: 'shade', onclick: (ev) => { if (ev.target === shade) onClose(); }, onkeydown: (ev) => { if ((ev                 ).key === 'Escape') onClose(); } }, box);

  const chips =     (items                                   , on                   , pick                )              =>
    h('div', { class: 'row chips' }, ...items.map(([v, label]) => h('button', { class: on(v) ? 'btn is-picked' : 'btn', type: 'button', 'aria-pressed': on(v) ? 'true' : 'false', onclick: () => { pick(v); draw(); } }, label)));
  const people = (label        , value      , pick                   , skip       )              =>
    h('div', { class: 'field', role: 'group', 'aria-label': label }, h('span', {}, label),
      h('div', { class: 'losers' }, ...seats.filter((s) => s.seat !== skip).map((s) =>
        h('button', { class: s.seat === value ? 'btn loser is-picked' : 'btn loser', type: 'button', 'aria-pressed': s.seat === value ? 'true' : 'false', onclick: () => { pick(s.seat); draw(); } }, mascot(s.player), h('span', {}, s.name)))));

  function build()                                                   {
    if (!(cents >= 1)) return undefined;
    const others = (s      )         => seats.map((x) => x.seat).filter((x) => x !== s);
    const base = { type: 'fine'         , cents, ...(reason ? { reason } : {}) };
    if (kind === 'one') return { ...base, payers: [from], receivers: others(from) };
    if (kind === 'all') return { ...base, payers: others(to), receivers: [to] };
    if (kind === 'pair') return from === to ? undefined : { ...base, payers: [from], receivers: [to] };
    return { ...base, payers: [from], receivers: [] };
  }

  function draw()       {
    if (kind === 'pair' && from === to) to = seats.find((s) => s.seat !== from) .seat;
    box.replaceChildren(...[
      h('div', { class: 'sheet-head' }, h('h2', { id: 'fine-title' }, t('fine.title'))),
      chips(REASONS.map((k) => [t(k), t(k)]         ), (v) => reason === v, (v) => { reason = reason === v ? '' : v; }),
      chips(KINDS.map(([k, key]) => [k, t(key)]         ), (v) => kind === v, (v) => { kind = v; }),
      h('div', { class: 'field' }, h('label', { for: 'fine-amount' }, t(kind === 'one' ? 'fine.amountEach' : kind === 'all' ? 'fine.amountEach' : 'fine.amount')),
        h('input', { id: 'fine-amount', class: 'input', type: 'number', inputmode: 'decimal', min: '0', step: '0.01', value: cents ? String(cents / 100) : '', oninput: (e) => { cents = Math.round(Number((e.target                    ).value) * 100) || 0; bad = false; } })),
      kind !== 'all' && people(t(kind === 'pair' ? 'fine.payer' : 'fine.payer'), from, (s) => { from = s; }),
      (kind === 'all' || kind === 'pair') && people(t('fine.receiver'), to, (s) => { to = s; }, kind === 'pair' ? from : undefined),
      bad && h('p', { class: 'status is-error', role: 'alert' }, t('fine.bad')),
      h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: () => { const e = build(); if (e) onSave(e); else { bad = true; draw(); } } }, t('fine.save')),
      h('button', { class: 'btn btn-ghost', type: 'button', onclick: onClose }, t('table.cancel'))].filter((x)                   => !!x));
  }
  draw();
  queueMicrotask(() => box.focus());
  return shade;
}
