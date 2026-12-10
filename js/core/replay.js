// replay(game): derives scores, seats, dealer, wind and the hand list from the event log; plus add, undo, edit and remove helpers (PLAN inv. 1, 2, 3, 6).
                                        
import { claimDeltas, drawKeeps, penaltyDeltas, seatCount, seatsOf, validNumber } from './engine.js';
import { drawDeltas } from './riichi.js';
import { KONG_KINDS, kongDeltas } from './pm.js';
import { applyPull,             } from './pull.js';
import { rulesProblems } from './rules.js';
                                                                         

const isSeat = (s         )            => typeof s === 'number' && Number.isInteger(s) && s >= 0 && s <= 3;
/** Largest manual adjustment per seat, in cents (10 billion dollars): keeps every sum exact. */
export const MAX_ADJUST = 1e12;

/** Shape check for an event that may come from storage: returns problems, never throws. */
export function shapeProblems(e         )           {
  if (e === null || typeof e !== 'object') return ['an event must be an object'];
  const ev = e                           ;
  switch (ev.type) {
    case 'win': {
      const ws = ev.winners;
      if (!Array.isArray(ws) || ws.length < 1) return ['a win needs a winner'];
      const p           = [];
      if (!ws.every((w) => w !== null && typeof w === 'object' && isSeat((w                      ).seat) && Number.isInteger((w                     ).fan) && (w                   ).fan >= 0
        && ((w                    ).fu === undefined || (Number.isInteger((w                    ).fu) && (w                  ).fu >= 20 && (w                  ).fu <= 130)))) p.push('every winner needs a seat 0-3 and a whole 番');
      if (ev.discarder !== undefined && !isSeat(ev.discarder)) p.push('discarder must be a seat 0-3');
      if (ev.liable !== undefined && !isSeat(ev.liable)) p.push('liable must be a seat 0-3');
      if (ev.overrides !== undefined && !(Array.isArray(ev.overrides) && ev.overrides.every((o) => o !== null && typeof o === 'object' && isSeat((o                      ).seat)
        && Number.isSafeInteger((o                     ).pay) && (o                   ).pay >= 0 && (o                   ).pay <= MAX_ADJUST))) p.push('overrides need a seat and a payment within the allowed size');
      return p;
    }
    case 'draw': {
      const tp = ev.tenpai;
      if (tp !== undefined && !(Array.isArray(tp) && tp.every(isSeat) && new Set(tp).size === tp.length)) return ['tenpai must list different seats'];
      return ev.abort === undefined || typeof ev.abort === 'boolean' ? [] : ['abort must be true or false'];
    }
    case 'riichi': return isSeat(ev.seat) ? [] : ['riichi needs a seat'];
    case 'kong': return isSeat(ev.seat) && KONG_KINDS.includes(ev.kind         ) && (ev.from === undefined || isSeat(ev.from)) ? [] : ['a kong needs a seat and a kind'];
    case 'penalty': return isSeat(ev.offender) ? [] : ['offender must be a seat 0-3'];
    case 'fine': {
      const ok = (l         )              => Array.isArray(l) && l.every(isSeat) && new Set(l).size === l.length;
      const f = ev                                                                             ;
      if (!ok(f.payers) || !ok(f.receivers) || f.payers.length < 1 || f.payers.some((s) => (f.receivers          ).includes(s))) return ['a fine needs payers and different receivers'];
      if (!Number.isSafeInteger(f.cents) || (f.cents          ) < 1 || (f.cents          ) > 1e9) return ['a fine needs a whole amount of cents'];
      return f.reason === undefined || (typeof f.reason === 'string' && f.reason.length <= 20) ? [] : ['a reason is at most 20 characters'];
    }
    case 'adjust': {
      const d = ev.deltas;
      return Array.isArray(d) && (d.length === 3 || d.length === 4) && d.every((x) => Number.isSafeInteger(x) && Math.abs(x          ) <= MAX_ADJUST)
        ? [] : ['an adjustment needs whole amounts for every seat within the allowed size'];
    }
    case 'swap': return isSeat(ev.a) && isSeat(ev.b) && ev.a !== ev.b ? [] : ['swap needs two different seats'];
    case 'rules': return rulesProblems(ev.rules         ).map((m) => `rules: ${m}`);
    default: return ['unknown event type'];
  }
}

/** Seat wind of a seat (0 東 .. 3 北): the dealer sits 東 and the others follow in seat order. */
export const seatWind = (dealer      , seat      , seats = 4)         => (seat - dealer + seats) % seats;

const zeros = (n        )           => Array.from({ length: n }, () => 0);

/** Throws unless every seat an event names exists in this game (a 3-player game has no seat 3). */
function checkSeats(n        , seats                      )       {
  if (seats.some((s) => s !== undefined && s >= n)) throw new RangeError('no such seat in this game');
}

/** Change by seat for one event under the rules in force; throws RangeError when the event is malformed. */
function eventDeltas(state           , e           )           {
  const { rules, dealer, streak, honba, sticks } = state;
  const n = seatCount(rules);
  switch (e.type) {
    case 'win': {
      if (e.winners.length < 1) throw new RangeError('a win needs a winner');
      checkSeats(n, [e.discarder, e.liable, ...e.winners.map((w) => w.seat), ...(e.overrides ?? []).map((o) => o.seat)]);
      if (new Set(e.winners.map((w) => w.seat)).size !== e.winners.length) throw new RangeError('a seat cannot win twice on one hand');
      if (e.discarder === undefined && e.winners.length !== 1) throw new RangeError('only a discard can have several winners');
      if (e.discarder !== undefined && e.winners.some((w) => w.seat === e.discarder)) throw new RangeError('the discarder cannot be a winner');
      const total = zeros(n);
      // The winner next in turn after the discarder takes the riichi sticks (and, if only one does, the honba).
      const turn = (s      )         => (s - (e.discarder ?? 0) + n) % n;
      const first = e.winners.reduce((a, b) => (turn(b.seat) < turn(a.seat) ? b : a));
      for (const w of e.winners) {
        const counts = rules.family !== 'riichi' || rules.honbaAllWinners || w === first;
        claimDeltas(rules, { dealer, streak, honba: counts ? honba : 0 }, { winner: w.seat, fan: w.fan, fu: w.fu, ...(e.discarder === undefined ? { liable: e.liable } : { discarder: e.discarder }) })
          .forEach((x, s) => { total[s]  += x; });
      }
      if (e.overrides?.length) {
        const base = [...total];
        const top = base.reduce((best, x, seat) => (x > base[best]  ? seat : best), 0);
        if (new Set(e.overrides.map((o) => o.seat)).size !== e.overrides.length) throw new RangeError('a payer can be overridden only once');
        for (const o of e.overrides) {
          if (base[o.seat]  >= 0) throw new RangeError('only a payer can pay a different amount');
          total[o.seat] = -o.pay;
          total[top]  += o.pay + base[o.seat] ;
        }
      }
      if (rules.family === 'riichi') total[first.seat]  += sticks * rules.stickPoints;
      return total;
    }
    case 'penalty':
      return penaltyDeltas(rules, e.offender, dealer);
    case 'fine': {
      if (rules.family === 'riichi') throw new RangeError('fines are for money games');
      checkSeats(n, [...e.payers, ...e.receivers]);
      const d = zeros(n);
      for (const p of e.payers) {
        if (e.receivers.length === 0) d[p]  -= e.cents;
        for (const r of e.receivers) { d[p]  -= e.cents; d[r]  += e.cents; }
      }
      return d;
    }
    case 'adjust':
      if (e.deltas.length !== n) throw new RangeError('an adjustment needs one amount per seat');
      if (e.deltas.reduce((t, x) => t + x, 0) !== 0) throw new RangeError('an adjustment must add up to 0');
      return [...e.deltas];
    case 'draw':
      checkSeats(n, e.tenpai ?? []);
      return rules.family === 'riichi' && !e.abort ? drawDeltas(rules, e.tenpai ?? []) : zeros(n);
    case 'riichi': {
      if (rules.family !== 'riichi') throw new RangeError('only riichi games have riichi sticks');
      checkSeats(n, [e.seat]);
      return zeros(n).map((_, s) => (s === e.seat ? 0 - rules.stickPoints : 0));
    }
    case 'kong':
      if (rules.family !== 'pm') throw new RangeError('only 跑馬仔 records kongs');
      checkSeats(n, [e.seat, e.from]);
      return kongDeltas(rules, e.seat, e.kind, e.from);
    case 'swap':
      checkSeats(n, [e.a, e.b]);
      return zeros(n);
    case 'rules':
      if (e.rules.family !== rules.family || seatCount(e.rules) !== n) throw new RangeError('a rule change cannot switch the game');
      if (rules.family === 'riichi' && e.rules.family === 'riichi' && sticks > 0 && e.rules.stickPoints !== rules.stickPoints) throw new RangeError('the stick value cannot change while sticks are on the table');
      return zeros(n);
  }
}

/** Rule-level problems with a new event (e.g. fewer 番 than the minimum); replay itself does not enforce them so old events survive rule changes. */
export function eventProblems(state           , e           )           {
  const p = shapeProblems(e);
  if (p.length) return p;
  if (e.type === 'win' && e.winners.some((w) => !validNumber(state.rules, w.fan, w.fu, e.discarder === undefined))) p.push('this hand value is not allowed');
  if (e.type === 'win' && e.discarder !== undefined && e.liable !== undefined) p.push('包自摸 only applies to 自摸');
  if (e.type === 'riichi') {
    // One stick per seat per hand: look back to the last event that ended a hand.
    for (let i = state.hands.length - 1; i >= 0; i--) {
      const past = state.hands[i] .event;
      if (past.type === 'win' || past.type === 'draw' || past.type === 'penalty') break;
      if (past.type === 'riichi' && state.hands[i] .occupants[past.seat] === state.occupants[e.seat]) { p.push('this player has already declared riichi'); break; }
    }
  }
  try { eventDeltas(state, e); } catch (err) { p.push((err         ).message); }
  return p;
}

/** 拉: turns what the hand is worth into debts, and returns only the money actually paid now (by seat). */
function pulled(st           , worth          , e                                     )           {
  if (st.rules.family !== 'tw') return worth;
  const player = (seat        )         => st.occupants[seat] ;
  const charges           = [];
  if (e.discarder === undefined) {
    const winner = e.winners[0] .seat;
    worth.forEach((x, seat) => { if (seat !== winner) charges.push({ from: player(seat), to: player(winner), amount: -x }); });
  } else for (const w of e.winners) charges.push({ from: player(e.discarder), to: player(w.seat), amount: worth[w.seat]  });
  const r = applyPull(st.rules, st.debts, charges);
  st.debts = r.debts;
  const paid = worth.map(() => 0);
  for (const p of r.paid) { paid[st.occupants.indexOf(p.from)]  -= p.amount; paid[st.occupants.indexOf(p.to)]  += p.amount; }
  return paid;
}

const initial = (game      )            => {
  const seats = seatsOf(game.rules);
  return { rules: structuredClone(game.rules), scores: seats.map(() => 0), occupants: [...seats], dealer: 0, roundWind: 0, passes: 0, streak: 0, honba: 0, sticks: 0, debts: [], pot: 0, hands: [] };
};

/** Replays the first `upTo` events (all by default). Pure and deterministic: the same game always gives the same state. */
export function replay(game      , upTo         = game.events.length)            {
  const bad = rulesProblems(game.rules);
  if (bad.length) throw new RangeError(`game rules: ${bad.join('; ')}`);
  const st = initial(game);
  const n = seatCount(game.rules);
  game.events.slice(0, Math.max(0, Math.min(upTo, game.events.length))).forEach((e, index) => {
    const shape = shapeProblems(e);
    if (shape.length) throw new RangeError(`hand ${index + 1}: ${shape.join('; ')}`);
    let deltas = eventDeltas(st, e);
    const before = { dealer: st.dealer, roundWind: st.roundWind, honba: st.honba, occupants: [...st.occupants] };
    let kept                 = null;
    if (e.type === 'win') kept = e.winners.some((w) => w.seat === st.dealer);
    else if (e.type === 'draw') kept = drawKeeps(st.rules, st.dealer, e.tenpai ?? [], e.abort === true);
    if (st.rules.family === 'tw' && st.rules.pull && e.type === 'win') deltas = pulled(st, deltas, e);
    if (st.rules.family !== 'riichi') {
      const jp = (st.rules                             ).jackpotCents ?? 0;
      if (e.type === 'draw' && jp > 0) deltas = deltas.map((x) => x - jp);
      if (e.type === 'win' && st.pot > 0) deltas[e.winners[0] .seat]  += st.pot;
    }
    deltas.forEach((x, seat) => { st.scores[st.occupants[seat] ]  += x; });
    if (st.rules.family === 'riichi') {
      if (e.type === 'riichi') st.sticks += 1;
      if (e.type === 'win') { st.sticks = 0; st.honba = kept ? st.honba + 1 : 0; }
      if (e.type === 'draw') st.honba += 1;
    }
    if (st.rules.family === 'pm') {
      // 跑馬仔 has no 圈: the winner deals next (富貴莊: the discarder when several win).
      if (e.type === 'win') {
        const next = e.winners.length > 1 ? e.discarder  : e.winners[0] .seat;
        st.streak = next === st.dealer ? st.streak + 1 : 0;
        st.dealer = next;
        kept = next === before.dealer;
      } else if (e.type === 'draw' && kept === false) {
        st.dealer = ((st.dealer + 1) % n)        ;
        st.streak = 0;
      }
    } else if (kept === true) st.streak += 1;
    else if (kept === false) {
      st.passes += 1;
      st.streak = 0;
      st.dealer = (st.passes % n)        ;
      st.roundWind = Math.floor(st.passes / n) % 4;
    }
    if (e.type === 'swap') {
      [st.occupants[e.a], st.occupants[e.b]] = [st.occupants[e.b] , st.occupants[e.a] ];
    }
    if (e.type === 'rules') {
      st.rules = structuredClone(e.rules);
      // Switching 拉 off pays what was waiting, so no money disappears.
      if (st.debts.length && !(st.rules.family === 'tw' && st.rules.pull)) {
        const due = zeros(n);
        for (const d of st.debts) { due[st.occupants.indexOf(d.from)]  -= d.amount; due[st.occupants.indexOf(d.to)]  += d.amount; }
        due.forEach((x, seat) => { deltas[seat] = x; st.scores[st.occupants[seat] ]  += x; });
        st.debts = [];
      }
    }
    st.pot = st.rules.family === 'riichi' ? 0 : 0 - st.scores.reduce((a, x) => a + x, 0);
    const rec             = { index, event: structuredClone(e), deltas, ...before, dealerKept: kept };
    st.hands.push(rec);
  });
  return st;
}

/** Money per seat (cents) at the current state: the score of whoever sits there. */
export const seatScores = (st           )           => st.occupants.map((p) => st.scores[p] );

export const addEvent = (game      , e           )       => ({ ...game, events: [...game.events, e] });
export const undoLast = (game      )       => ({ ...game, events: game.events.slice(0, -1) });
export const replaceEvent = (game      , index        , e           )       => {
  if (!Number.isInteger(index) || index < 0 || index >= game.events.length) throw new RangeError('no such hand');
  return { ...game, events: game.events.map((old, i) => (i === index ? e : old)) };
};
export const removeEvent = (game      , index        )       => {
  if (!Number.isInteger(index) || index < 0 || index >= game.events.length) throw new RangeError('no such hand');
  return { ...game, events: game.events.filter((_, i) => i !== index) };
};

/** Problems that stop a stored game from replaying (empty = fine). The storage layer calls this before opening a game. */
export function gameProblems(game      )           {
  if (game === null || typeof game !== 'object' || rulesProblems(game.rules).length) return ['a game needs usable rules'];
  if (!Array.isArray(game.players) || game.players.length !== seatCount(game.rules) || !game.players.every((p) => p && typeof p.name === 'string')) return ['a game needs one named player per seat'];
  if (!Array.isArray(game.events)) return ['a game needs an event list'];
  try { replay(game); return []; } catch (err) { return [(err         ).message]; }
}
