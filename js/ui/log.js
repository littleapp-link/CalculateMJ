// History screen #/game/{id}/log: every recorded hand, newest first; edit or delete any hand and everything after it is recalculated by replay.
import { h } from '../dom.js';
import { t,          } from '../i18n/index.js';
import { href } from '../core/route.js';
import { replay } from '../core/replay.js';
                                              
import { numberChoices, seatCount, seatsOf } from '../core/engine.js';
import { DEFAULT_FU, FU_CHOICES } from '../core/riichi.js';
import { draftOf, tryRemove, tryReplace, winOf,               } from '../core/edit.js';
                                                                    
import { getGame, putGame } from '../storage.js';
import { KONG_KINDS,               } from '../core/pm.js';
import { mascot } from './mascot.js';
import { KONG_KEYS, amount, numberLabel, seatName, summary } from './summary.js';

const ROUND = ['table.round0', 'table.round1', 'table.round2', 'table.round3']                                  ;

export function logPage(id        )              {
  let game = getGame(id);
  if (!game) return h('main', { class: 'page' }, h('h1', {}, t('game.missing')), h('a', { href: href('home') }, t('notFound.back')));
  let editing                    ;
  let confirming                    ;
  let error = '';
  const root = h('main', { class: 'page' });
  let lock = 0;
  /** A tap right after the confirm button appears is ignored, so a double-tap cannot delete a hand by accident. */
  root.addEventListener('click', (ev) => { if (performance.now() < lock) { ev.stopPropagation(); ev.preventDefault(); } }, true);

  const save = (r                                    , msg     )       => {
    if ('error' in r) { error = t(msg); render(); return; }
    game = r.game; putGame(game); editing = undefined; confirming = undefined; error = ''; render();
  };

  const seatSelect = (id        , g      , hand            , value        , onPick                   )                    =>
    h('select', { id, class: 'input', onchange: (e) => onPick(Number((e.target                     ).value)        ) },
      ...g.players.map((_, i) => i        ).map((s) => h('option', { value: String(s), ...(s === value ? { selected: true } : {}) }, seatName(g, hand, s))));
  const field = (id        , label        , control             )              => h('div', { class: 'field' }, h('label', { for: id }, label), control);

  function winEditor(g      , hand            , index        )              {
    const e = hand.event                                       ;
    const rules = replay(g, index).rules;
    let draft           = draftOf(e);
    const box = h('div', { class: 'editor' });
    const fans = (current        )           => [...new Set([...numberChoices(rules), current])].sort((a, b) => a - b);
    const draw = ()       => {
      const rows = draft.winners.map((w, i) => h('div', { class: 'row' },
        field(`w${i}`, t('log.winner'), seatSelect(`w${i}`, g, hand, w.seat, (s) => { draft.winners[i] .seat = s; })),
        field(`f${i}`, t('log.fan'), h('select', { id: `f${i}`, class: 'input', onchange: (ev) => { draft.winners[i] .fan = Number((ev.target                     ).value); } },
          ...fans(w.fan).map((n) => h('option', { value: String(n), ...(n === w.fan ? { selected: true } : {}) }, numberLabel({ ...rules }, n, w.fu))))),
        rules.family === 'riichi' && field(`u${i}`, t('log.fu'), h('select', { id: `u${i}`, class: 'input', onchange: (ev) => { draft.winners[i] .fu = Number((ev.target                     ).value); draw(); } },
          ...FU_CHOICES.map((n) => h('option', { value: String(n), ...(n === (w.fu ?? DEFAULT_FU) ? { selected: true } : {}) }, t('num.fu', { n }))))),
        draft.kind === 'discard' && draft.winners.length > 1 && h('button', { class: 'btn', type: 'button', onclick: () => { draft.winners.splice(i, 1); draw(); } }, t('log.removeWinner'))));
      box.replaceChildren(...[
        field('kind', t('log.kind'), h('select', { id: 'kind', class: 'input', onchange: (ev) => { draft = { ...draft, kind: (ev.target                     ).value === 'self' ? 'self' : 'discard' }; if (draft.kind === 'self') draft.winners = draft.winners.slice(0, 1); draw(); } },
          h('option', { value: 'discard', ...(draft.kind === 'discard' ? { selected: true } : {}) }, t(rules.family === 'pm' && rules.robOnly ? 'log.kindRob' : 'log.kindDiscard')),
          h('option', { value: 'self', ...(draft.kind === 'self' ? { selected: true } : {}) }, t('log.kindSelf')))),
        ...rows,
        draft.kind === 'discard' && draft.winners.length < seatCount(rules) - 1 && h('button', { class: 'btn', type: 'button', onclick: () => { const free = seatsOf(rules).find((x) => x !== draft.discarder && !draft.winners.some((w) => w.seat === x)) ?? 0; draft.winners.push({ seat: free, fan: numberChoices(rules)[0]  }); draw(); } }, t('log.addWinner')),
        draft.kind === 'discard' && field('disc', t(rules.family === 'pm' && rules.robOnly ? 'log.robbed' : 'log.discarder'), seatSelect('disc', g, hand, draft.discarder, (s) => { draft.discarder = s; })),
        draft.kind === 'self' && rules.family === 'hk' && rules.baoSelfDraw && field('liable', t('log.liable'), h('select', { id: 'liable', class: 'input', onchange: (ev) => { const v = (ev.target                     ).value; if (v === '') delete draft.liable; else draft.liable = Number(v)        ; } },
          h('option', { value: '' }, t('table.baoNone')),
          ...seatsOf(rules).map((s) => h('option', { value: String(s), ...(draft.liable === s ? { selected: true } : {}) }, seatName(g, hand, s))))),
      ].filter((n)                   => !!n));
    };
    draw();
    return h('div', {}, box, h('div', { class: 'row' },
      h('button', { class: 'btn btn-primary', type: 'button', onclick: () => save(tryReplace(g, index, winOf(draft)), 'log.invalid') }, t('log.save')),
      h('button', { class: 'btn', type: 'button', onclick: () => { editing = undefined; render(); } }, t('table.cancel'))));
  }

  function simpleEditor(g      , hand            , index        )              {
    const e = hand.event;
    let a       = e.type === 'penalty' ? e.offender : e.type === 'swap' ? e.a : 0;
    let b       = e.type === 'swap' ? e.b : 0;
    const build = ()            => (e.type === 'penalty' ? { type: 'penalty', offender: a } : { type: 'swap', a, b });
    return h('div', {},
      e.type === 'penalty' ? field('s1', t('log.offender'), seatSelect('s1', g, hand, a, (s) => { a = s; }))
        : h('div', { class: 'row' }, field('s1', t('log.swapA'), seatSelect('s1', g, hand, a, (s) => { a = s; })), field('s2', t('log.swapB'), seatSelect('s2', g, hand, b, (s) => { b = s; }))),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-primary', type: 'button', onclick: () => save(tryReplace(g, index, build()), 'log.invalid') }, t('log.save')),
        h('button', { class: 'btn', type: 'button', onclick: () => { editing = undefined; render(); } }, t('table.cancel'))));
  }

  const footer = (g      , index        , build                 )              => h('div', { class: 'row' },
    h('button', { class: 'btn btn-primary', type: 'button', onclick: () => save(tryReplace(g, index, build()), 'log.invalid') }, t('log.save')),
    h('button', { class: 'btn', type: 'button', onclick: () => { editing = undefined; render(); } }, t('table.cancel')));

  /** 流局 (riichi), 立直 and 槓. */
  function moveEditor(g      , hand            , index        )              {
    const e = hand.event;
    if (e.type === 'draw') {
      let tenpai         = [...(e.tenpai ?? [])];
      let abort = e.abort === true;
      const check = (id        , label        , on         , set                      )              =>
        h('label', { class: 'check', for: id }, h('input', { id, type: 'checkbox', checked: on, onchange: (ev) => set((ev.target                    ).checked) }), label);
      return h('div', { class: 'editor' },
        ...g.players.map((_, i) => i        ).map((s) => check(`tp${s}`, t('log.tenpai', { name: seatName(g, hand, s) }), tenpai.includes(s), (v) => { tenpai = v ? [...tenpai, s] : tenpai.filter((x) => x !== s); })),
        check('abort', t('table.abort'), abort, (v) => { abort = v; }),
        footer(g, index, () => (abort ? { type: 'draw', abort: true } : { type: 'draw', tenpai })));
    }
    if (e.type === 'riichi') {
      let seat = e.seat;
      return h('div', { class: 'editor' }, field('s1', t('table.riichi'), seatSelect('s1', g, hand, seat, (s) => { seat = s; })), footer(g, index, () => ({ type: 'riichi', seat })));
    }
    const k = e                                        ;
    let kind           = k.kind;
    let seat = k.seat;
    let from       = k.from ?? 0;
    return h('div', { class: 'editor' },
      field('kk', t('log.kind'), h('select', { id: 'kk', class: 'input', onchange: (ev) => { kind = (ev.target                     ).value            ; } },
        ...KONG_KINDS.map((x) => h('option', { value: x, ...(x === kind ? { selected: true } : {}) }, t(KONG_KEYS[x]))))),
      field('s1', t('log.konger'), seatSelect('s1', g, hand, seat, (s) => { seat = s; })),
      field('s2', t('log.kongFrom'), seatSelect('s2', g, hand, from, (s) => { from = s; })),
      footer(g, index, () => (kind === 'exposed' ? { type: 'kong', seat, kind, from } : { type: 'kong', seat, kind })));
  }

  function row(g      , hand            )              {
    const i = hand.index;
    const rules = replay(g, i).rules;
    const type = hand.event.type;
    const move = type === 'riichi' || type === 'kong' || (type === 'draw' && rules.family === 'riichi');
    const editable = move || type === 'win' || type === 'penalty' || type === 'swap';
    return h('li', { class: 'hand' },
      h('div', { class: 'hand-head' }, h('span', { class: 'hand-no' }, String(i + 1)),
        hand.event.type === 'win' && mascot(hand.occupants[hand.event.winners[0] .seat] , 'happy'),
        h('span', { class: 'muted' }, rules.family !== 'pm' && t(ROUND[hand.roundWind] ), '　', t('log.dealer', { name: seatName(g, hand, hand.dealer) }))),
      h('p', { class: 'hand-title' }, summary(g, rules, hand)),
      h('details', { class: 'hand-more', open: editing === i || confirming === i },
        h('summary', {}, t('log.detail')),
      h('ul', { class: 'last-amounts' }, ...seatsOf(rules).map((s) => h('li', {}, h('span', { class: 'amount' }, h('span', {}, seatName(g, hand, s)),
        h('span', { class: hand.deltas[s]  > 0 ? 'is-plus' : hand.deltas[s]  < 0 ? 'is-minus' : '' }, amount(rules, hand.deltas[s] )))))),
      editing === i ? (type === 'win' ? winEditor(g, hand, i) : move ? moveEditor(g, hand, i) : simpleEditor(g, hand, i))
        : h('div', { class: 'row' },
          editable && h('button', { class: 'btn', type: 'button', onclick: () => { editing = i; confirming = undefined; error = ''; render(); } }, t('log.edit')),
          confirming === i
            ? h('button', { class: 'btn btn-danger', type: 'button', onclick: () => save(tryRemove(g, i), 'log.invalidDelete') }, t('log.confirmDelete'))
            : h('button', { class: 'btn', type: 'button', onclick: () => { confirming = i; editing = undefined; error = ''; lock = performance.now() + 500; render(); } }, t('log.delete')),
          confirming === i && h('button', { class: 'btn', type: 'button', onclick: () => { confirming = undefined; render(); } }, t('table.cancel')))));
  }

  function render()       {
    const g = game ;
    const st = replay(g);
    const nodes                          = [
      h('h1', {}, t('log.title')),
      h('p', { class: 'row' }, h('a', { href: href('game', g.id) }, t('log.back')), h('a', { href: href('settle', g.id) }, t('table.settle'))),
      h('p', { class: 'muted' }, t('log.note')),
      error !== '' && h('p', { class: 'status is-error', role: 'status' }, error),
      st.hands.length === 0 ? h('p', { class: 'muted' }, t('log.empty')) : h('ol', { class: 'list hands' }, ...[...st.hands].reverse().map((hand) => row(g, hand))),
    ];
    root.replaceChildren(...nodes.filter((n)                   => !!n));
  }
  render();
  return root;
}
