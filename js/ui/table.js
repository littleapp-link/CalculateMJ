// Table screen #/game/{id} (the main task): seat cards around a centre compass; record a hand in three taps; the extra moves of each game (立直, 聽牌, 槓, 拉).
import { breakDue } from '../core/ads.js';
import { breakCard, readConsent } from './ads.js';
import { h } from '../dom.js';
import { t,          } from '../i18n/index.js';
import { href } from '../core/route.js';
import { addEvent, eventProblems, replaceEvent, replay, seatWind, undoLast } from '../core/replay.js';
import { adjustPayment, back, fanChoices, finishMulti, gainFor, setFu, setLiable, start, tapFan, tapSeat, tapSelfDraw, toggleMulti,                         } from '../core/entry.js';
                                              
import { numberChoices, seatsOf, validNumber } from '../core/engine.js';
import { DEFAULT_FU, FU_CHOICES } from '../core/riichi.js';
import { KONG_KINDS,               } from '../core/pm.js';
import { dollars } from '../core/money.js';
                                                                               
import { getGame, lastWriteOk, putGame } from '../storage.js';
import { mascot, moodOf } from './mascot.js';
import { fineSheet } from './fine.js';
import { setSound, soundOn } from '../prefs.js';
import { setAwake } from './wakelock.js';
import { KONG_KEYS, amount, numberLabel, summary } from './summary.js';

const WIND = ['wind.0', 'wind.1', 'wind.2', 'wind.3']                                  ;
const ROUND = ['table.round0', 'table.round1', 'table.round2', 'table.round3']                                  ;
/** Seat s sits at this spot: 東 at the bottom, then counter-clockwise (D-034). */
const POS                       = { 0: 'bottom', 1: 'right', 2: 'top', 3: 'left' };
/** Pads longer than this become a number field with shortcuts (港式台牌 runs to 100 番). */
const MAX_BUTTONS = 30;
const SHORTCUTS = [5, 10, 15, 20, 25, 30, 40, 50];

                                                                       

export function tablePage(id        )              {
  let game = getGame(id);
  if (!game) { setAwake(false); return h('main', { class: 'page' }, h('h1', {}, t('game.missing')), h('a', { href: href('home') }, t('notFound.back'))); }
  setAwake(true);
  let entry        = start();
  let mode       = 'play';
  let first                  ;
  let tenpai         = [];
  let kongKind           = 'exposed';
  let adjusting                  ;
  let moreOpen = false;
  let fineOpen = false;
  let breakOpen = false;
  const root = h('main', { class: 'page table' });

  let lock = 0;
  /** True for the one draw that follows a record, so the money floats up once. */
  let fresh = false;
  let notice = '';
  /** A tap right after a record is ignored for a moment, so a double-tap cannot hit the next panel's first button (a stray 流局). */
  root.addEventListener('click', (ev) => { if (performance.now() < lock) { ev.stopPropagation(); ev.preventDefault(); } }, true);
  const reset = ()       => { entry = start(); mode = 'play'; first = undefined; tenpai = []; adjusting = undefined; };
  const commit = (next      )       => {
    try { replay(next); } catch { notice = t('table.invalid'); render(); return; }
    game = next; putGame(game); notice = ''; reset(); lock = performance.now() + 350; fresh = true; render(); fresh = false;
  };
  const record = (e           )       => {
    if (eventProblems(replay(game ), e).length) { notice = t('table.invalid'); render(); return; }
    commit(addEvent(game , e));
    if (e.type === 'win') party(e);
    if (e.type === 'draw' && readConsent() === 'yes' && breakDue(game .events.filter((x) => x.type === 'draw').length)) { breakOpen = true; render(); }
  };
  const party = (e                                     )       => {
    const hand = replay(game ).hands.at(-1) ;
    const w = e.winners[0] ;
    const player = hand.occupants[w.seat] ;
    const rules = replay(game , hand.index).rules;
    const big = rules.family === 'hk' ? w.fan >= rules.cap : rules.family === 'riichi' && w.fan >= 5;
    const gain = hand.deltas[w.seat] ;
    import('./fx.js').then((fx) => fx.celebrate(t(big ? 'fx.max' : e.discarder === undefined ? 'fx.self' : 'fx.win'), numberLabel(rules, w.fan, w.fu), player, game .players[player] .name, gain > 0 ? amount(rules, gain) : '', big)).catch(() => {});
  };
  const apply = (r        )       => { entry = r.entry; if (r.event) record(r.event); else render(); };
  const name = (g      , st                         , seat      )         => g.players[st.occupants[seat] ] .name;
  const button = (label        , onclick            , cls = 'btn', extra                                   = {})                    =>
    h('button', { class: cls, type: 'button', onclick, ...extra }, label);

  function seatTap(seat      )       {
    if (mode === 'penalty') { record({ type: 'penalty', offender: seat }); return; }
    if (mode === 'riichi') { record({ type: 'riichi', seat }); return; }
    if (mode === 'tenpai') { tenpai = tenpai.includes(seat) ? tenpai.filter((s) => s !== seat) : [...tenpai, seat]; render(); return; }
    if (mode === 'swap' || (mode === 'kong' && kongKind === 'exposed')) {
      if (first === undefined) { first = seat; render(); } else if (first === seat) { first = undefined; render(); }
      else record(mode === 'swap' ? { type: 'swap', a: first, b: seat } : { type: 'kong', seat: first, kind: 'exposed', from: seat });
      return;
    }
    if (mode === 'kong') { record({ type: 'kong', seat, kind: kongKind }); return; }
    adjusting = undefined;
    // The sheet appears under the finger: ignore a double tap.
    lock = performance.now() + 300;
    apply(tapSeat(entry, seat));
  }

  /** At the number step the hint says who won from whom. */
  function fanHint(g      , st           , e                                 )         {
    const winner = name(g, st, e.winner);
    return e.discarder === undefined ? t('table.hintFanSelf', { winner }) : t(st.rules.family === 'pm' && st.rules.robOnly ? 'table.hintFanRob' : 'table.hintFanFrom', { winner, loser: name(g, st, e.discarder) });
  }

  function hint(g      , st           )         {
    if (mode === 'swap') return t('table.hintSwap');
    if (mode === 'penalty') return t('table.hintPenalty');
    if (mode === 'riichi') return t('table.hintRiichi');
    if (mode === 'tenpai') return t('table.hintTenpai');
    if (mode === 'kong') return t(kongKind !== 'exposed' ? 'table.hintKong' : first === undefined ? 'table.hintKong' : 'table.hintKongFrom');
    if (entry.step === 'winner') return entry.done.length ? t('table.hintMore') : t('table.hintWinner');
    return entry.step === 'from' ? t(st.rules.family === 'pm' && st.rules.robOnly ? 'table.hintFromRob' : 'table.hintFrom') : fanHint(g, st, entry);
  }

  /** Step 3: the number pad (with 符 for riichi, 一炮多響 and 包自摸 where they apply). */
  function pad(g      , st           , e                                 )                {
    const rules = st.rules;
    const out                = [];
    if (rules.family === 'riichi') {
      const sel = h('select', { id: 'fu', class: 'input', onchange: (ev) => apply(setFu(e, Number((ev.target                     ).value))) },
        ...FU_CHOICES.filter((n) => n !== 20 || e.discarder === undefined).map((n) => h('option', { value: String(n), ...(n === (e.fu ?? DEFAULT_FU) ? { selected: true } : {}) }, t('num.fu', { n }))));
      out.push(h('div', { class: 'field' }, h('label', { for: 'fu' }, t('log.fu')), sel));
    }
    const choices = numberChoices(rules);
    const tier = (fan        )         => (fan >= choices.at(-1)  ? 2 : fan >= choices[Math.floor(choices.length / 2)]  ? 1 : 0);
    const fanButton = (fan        , gain        )              => h('button', { class: 'fan-btn', type: 'button', 'data-fan': fan, 'data-tier': tier(fan), 'data-cap': rules.family === 'hk' && fan === rules.cap ? t('table.capMark') : undefined, onclick: () => { lock = performance.now() + 300; notice = ''; apply(tapFan(e, fan)); } },
      h('span', {}, rules.family === 'riichi' && fan < 5 ? t('num.han', { n: fan }) : numberLabel(rules, fan)), h('span', { class: 'fan-amt' }, amount(rules, gain)));
    if (numberChoices(rules).length <= MAX_BUTTONS) {
      out.push(h('div', { class: 'fan-pad' }, ...fanChoices(rules, st.dealer, e, st.streak, st.honba).map((c) => fanButton(c.fan, c.gain))));
    } else {
      const input = h('input', { id: 'number', class: 'input', type: 'number', inputmode: 'numeric', min: '0', step: '1' });
      out.push(h('div', { class: 'fan-pad' }, ...SHORTCUTS.filter((n) => validNumber(rules, n)).map((n) => fanButton(n, gainFor(rules, st.dealer, e, n, st.streak, st.honba)))),
        h('div', { class: 'field' }, h('label', { for: 'number' }, t('table.otherNumber')), input),
        button(t('table.adjustOk'), () => {
          const n = Number(input.value);
          if (input.value.trim() !== '' && Number.isInteger(n) && n >= 0 && validNumber(rules, n)) { notice = ''; apply(tapFan(e, n)); } else { notice = t('table.adjustBad'); render(); }
        }, 'btn btn-primary'));
    }
    if (e.discarder !== undefined && e.done.length === 0)
      out.push(h('label', { class: 'check', for: 'multi' }, h('input', { id: 'multi', type: 'checkbox', checked: e.multi, onchange: () => apply(toggleMulti(e)) }), t('table.multi')));
    if (e.discarder === undefined && rules.family === 'hk' && rules.baoSelfDraw) {
      const chip = (label        , seat       )              => button(label, () => apply(setLiable(e, seat)), e.liable === seat ? 'btn is-picked' : 'btn', { 'aria-pressed': e.liable === seat ? 'true' : 'false' });
      out.push(h('div', { class: 'field', role: 'group', 'aria-label': t('table.bao') }, h('span', {}, t('table.bao')),
        h('div', { class: 'row' }, chip(t('table.baoNone')), ...seatsOf(rules).filter((s) => s !== e.winner).map((s) => chip(name(g, st, s), s)))));
    }
    out.push(button(t('table.back'), () => { entry = back(e); render(); }));
    return out;
  }

  function panel(g      , st           )                {
    const cancel = button(t('table.cancel'), () => { reset(); render(); });
    if (mode === 'tenpai') return [button(t('table.tenpaiDone'), () => record({ type: 'draw', tenpai }), 'btn btn-primary'), button(t('table.abort'), () => record({ type: 'draw', abort: true })), cancel];
    if (mode === 'kong') return [...KONG_KINDS.map((k) => button(t(KONG_KEYS[k]), () => { kongKind = k; first = undefined; render(); }, k === kongKind ? 'btn is-picked' : 'btn', { 'aria-pressed': k === kongKind ? 'true' : 'false' })), cancel];
    if (mode !== 'play') return [cancel];
    if (entry.step === 'winner' && entry.done.length > 0) return [button(t('table.done'), () => apply(finishMulti(entry)), 'btn btn-primary'), cancel];
    if (entry.step !== 'winner') return [];
    const family = st.rules.family;
    return [
      family === 'riichi' && button(t('table.riichi'), () => { mode = 'riichi'; render(); }),
      family === 'pm' && button(t('table.kong'), () => { mode = 'kong'; kongKind = 'exposed'; render(); }),
      button(t('table.draw'), () => { if (family === 'riichi') { mode = 'tenpai'; render(); } else record({ type: 'draw' }); }),
      button(t('table.undo'), () => { adjusting = undefined; notice = ''; game = undoLast(g); putGame(game); render(); }, 'btn', g.events.length === 0 ? { disabled: true } : {}),
      button(t('table.more'), () => { moreOpen = !moreOpen; render(); }, 'btn', { 'aria-expanded': moreOpen ? 'true' : 'false' }),
    ].filter((x)                         => !!x);
  }

  /** Pops up once a winner is tapped: 自摸 or who lost, then how many. */
  function sheet(g      , st           )                      {
    if (mode !== 'play' || entry.step === 'winner') return false;
    const e = entry;
    // Leaving the sheet never throws away 一炮多響 winners already entered.
    const close = ()       => { if (e.step === 'fan' && e.done.length) entry = back(e); else reset(); notice = ''; render(); };
    const winner = st.occupants[e.winner] ;
    const body = e.step === 'fan' ? pad(g, st, e) : [
      button(t('table.selfDraw'), () => { lock = performance.now() + 300; apply(tapSelfDraw(e)); }, 'btn btn-primary btn-big'),
      h('div', { class: 'losers' }, ...seatsOf(st.rules).filter((s) => s !== e.winner).map((s) =>
        h('button', { class: 'btn loser', type: 'button', 'data-from': s, onclick: () => seatTap(s) }, mascot(st.occupants[s] , 'sad'), h('span', {}, name(g, st, s))))),
      button(t('table.cancel'), close, 'btn btn-ghost'),
    ];
    const box = h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'sheet-title', tabindex: '-1' },
      h('div', { class: 'sheet-head' }, mascot(winner, 'happy'), h('h2', { id: 'sheet-title' }, t('table.sheetWin', { name: name(g, st, e.winner) })),
        e.step === 'fan' && e.discarder !== undefined && mascot(st.occupants[e.discarder] , 'sad')),
      h('p', { class: 'sheet-ask', role: 'status' }, hint(g, st)),
      notice && h('p', { class: 'status is-error', role: 'alert' }, notice), ...body);
    const shade = h('div', { class: 'shade', onclick: (ev) => { if (ev.target === shade) close(); }, onkeydown: (ev) => { if ((ev                 ).key === 'Escape') close(); } }, box);
    // A redraw of an open sheet (一炮多響, 包自摸, 符) keeps its place and does not slide in again.
    const open = root.querySelector('.sheet');
    const top = open?.scrollTop ?? 0;
    const held = open?.contains(document.activeElement) ? document.activeElement?.id : '';
    if (open) box.classList.add('is-still');
    queueMicrotask(() => { box.scrollTop = top; ((held && box.querySelector             (`#${held}`)) || box).focus({ preventScroll: true }); });
    return shade;
  }

  function lastHand(g      , st           , last            )              {
    const rules = replay(g, last.index).rules;
    // 拉 keeps money on the table, so there is no single payment to correct.
    const adjustable = last.event.type === 'win' && rules.family !== 'riichi' && !(rules.family === 'tw' && rules.pull);
    const adjustForm = (()                      => {
      if (adjusting === undefined) return false;
      const seat = adjusting;
      const input = h('input', { id: 'adjust', class: 'input', type: 'number', inputmode: 'decimal', min: '0', step: '0.01', value: dollars(-last.deltas[seat] ) });
      const msg = h('p', { class: 'status is-error', role: 'status' });
      return h('div', { class: 'adjust' },
        h('label', { for: 'adjust' }, t('table.adjustTitle', { name: name(g, last, seat) })), input,
        h('div', { class: 'row' },
          button(t('table.adjustOk'), () => {
            const cents = Math.round(Number(input.value) * 100);
            const ev = input.value.trim() === '' ? null : adjustPayment(last, seat, cents);
            if (ev) commit(replaceEvent(g, last.index, ev)); else if (input.value.trim() === '' || !Number.isFinite(cents) || cents < 0) msg.textContent = t('table.adjustBad'); else { adjusting = undefined; render(); }
          }, 'btn btn-primary'),
          button(t('table.cancel'), () => { adjusting = undefined; render(); })), msg);
    })();
    return h('section', { class: 'last' },
      h('p', { class: 'last-title' }, summary(g, rules, last)),
      adjustable && last.deltas.some((d) => d < 0) && h('p', { class: 'muted' }, t('table.adjustHint')),
      h('ul', { class: 'last-amounts' }, ...seatsOf(st.rules).map((s) => {
        const d = last.deltas[s] ;
        const label = h('span', {}, name(g, last, s));
        return h('li', {}, adjustable && d < 0
          ? h('button', { class: 'amount', type: 'button', onclick: () => { adjusting = s; render(); } }, label, h('span', { class: 'is-minus' }, amount(rules, d)))
          : h('span', { class: 'amount' }, label, h('span', { class: d > 0 ? 'is-plus' : d < 0 ? 'is-minus' : '' }, amount(rules, d))));
      })),
      adjustForm);
  }

  function compass(g      , st           )              {
    const rules = st.rules;
    const hands = st.hands.filter((x) => x.event.type === 'win' || x.event.type === 'draw').length;
    if (rules.family === 'riichi') return h('div', { class: 'compass' },
      h('span', { class: 'compass-round' }, t('table.kyoku', { wind: t(WIND[st.roundWind] ), n: st.dealer + 1 })),
      h('span', { class: 'muted' }, t('table.honba', { n: st.honba })), h('span', { class: 'muted' }, t('table.sticks', { n: st.sticks })));
    return h('div', { class: 'compass' },
      h('span', { class: 'compass-round' }, rules.family === 'pm' ? t('table.dealerName', { name: name(g, st, st.dealer) }) : t(ROUND[st.roundWind] )),
      h('span', { class: 'muted' }, t('table.handNo', { n: hands + 1 })),
      st.pot > 0 && h('span', { class: 'compass-pot' }, `🪙 ${t('settle.pot')} $${dollars(st.pot)}`));
  }

  function render()       {
    const g = game ;
    const st = replay(g);
    const rules = st.rules;
    const last = st.hands.at(-1);
    // Players who have declared 立直 in the hand being played.
    const declared = new Set        ();
    for (const x of st.hands) {
      if (x.event.type === 'win' || x.event.type === 'draw' || x.event.type === 'penalty') declared.clear();
      else if (x.event.type === 'riichi') declared.add(x.occupants[x.event.seat] );
    }
    const seatCard = (seat      )              => {
      const score = st.scores[st.occupants[seat] ] ;
      const picked = first === seat
        || tenpai.includes(seat) || (entry.step !== 'winner' ? entry.winner === seat : entry.done.some((w) => w.seat === seat));
      return h('button', { class: `seat${picked ? ' is-picked' : ''}${seat === st.dealer ? ' is-dealer' : ''}${score > 0 && score === Math.max(...st.scores) ? ' is-leader' : ''}`, type: 'button', 'data-pos': POS[seat], 'data-seat': seat, 'aria-pressed': picked ? 'true' : 'false', onclick: () => seatTap(seat) },
        // The mascot belongs to the player, so it follows them through a seat swap; its face shows how the last hand went.
        mascot(st.occupants[seat] , moodOf(last ? last.deltas[last.occupants.indexOf(st.occupants[seat] )] ?? 0 : 0)),
        fresh && last && last.deltas[seat] !== 0 && h('span', { class: `float ${last.deltas[seat]  > 0 ? 'is-plus' : 'is-minus'}`, 'aria-hidden': 'true' }, amount(rules, last.deltas[seat] )),
        h('span', { class: 'seat-name' }, name(g, st, seat)),
        h('span', { class: 'seat-tags' }, rules.family !== 'pm' && h('span', { class: 'tag' }, t(WIND[seatWind(st.dealer, seat, st.occupants.length)] )),
          declared.has(st.occupants[seat] ) && h('span', { class: 'tag tag-role' }, t('table.riichi')),
          seat === st.dealer && h('span', { class: 'tag tag-dealer' }, st.streak > 0 ? t('table.streak', { n: st.streak }) : t('table.dealer'))),
        rules.family === 'riichi'
          ? h('span', { class: 'seat-score' }, String(rules.startPoints + score))
          : h('span', { class: `seat-score ${score > 0 ? 'is-plus' : score < 0 ? 'is-minus' : ''}` }, amount(rules, score)));
    };
    const debts = st.debts.length > 0 && h('section', { class: 'last' }, h('p', { class: 'last-title' }, t('table.debts')),
      h('ul', { class: 'list' }, ...st.debts.map((d) => h('li', {}, t('table.debt', { from: g.players[d.from] .name, to: g.players[d.to] .name, amount: dollars(d.amount), n: d.count })))));
    const more = moreOpen && mode === 'play' && entry.step === 'winner' && entry.done.length === 0 && h('div', { class: 'more' },
      button(t('table.penalty'), () => { mode = 'penalty'; moreOpen = false; render(); }),
      rules.family !== 'riichi' && button(t('table.fine'), () => { fineOpen = true; moreOpen = false; render(); }),
      button(t('table.swap'), () => { mode = 'swap'; moreOpen = false; render(); }),
      button(`${soundOn() ? '🔊' : '🔇'} ${t('table.sound')}`, () => { setSound(!soundOn()); render(); }, 'btn', { 'aria-pressed': soundOn() ? 'true' : 'false' }));

    root.replaceChildren(...[
      notice && h('p', { class: 'status is-error', role: 'status' }, notice),
      !lastWriteOk() && h('p', { class: 'status is-error', role: 'status' }, t('table.saveFailed')),
      h('p', { class: 'hint', role: 'status', 'aria-live': 'polite' }, mode === 'play' && entry.step !== 'winner' ? t('table.sheetWin', { name: name(g, st, entry.winner) }) : hint(g, st)),
      h('div', { class: 'felt' }, ...seatsOf(rules).map(seatCard), compass(g, st)),
      h('div', { class: 'panel' }, ...panel(g, st)),
      sheet(g, st), breakOpen && breakCard(() => { breakOpen = false; render(); }), fineOpen && fineSheet(seatsOf(rules).map((s) => ({ seat: s, name: name(g, st, s), player: st.occupants[s]  })), (e) => { fineOpen = false; record(e); }, () => { fineOpen = false; render(); }), more,
      h('p', { class: 'row nav' }, h('a', { class: 'btn btn-link', href: href('log', g.id) }, `📜 ${t('table.history')}`), h('a', { class: 'btn btn-link', href: href('settle', g.id) }, `💰 ${t('table.settle')}`)),
      debts, last && lastHand(g, st, last),
    ].filter((n)                   => !!n));
  }
  render();
  return root;
}
