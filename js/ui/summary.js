// Family-aware wording shared by the screens: amounts, hand numbers, who sat where and the one-line description of a recorded hand.
import { t,          } from '../i18n/index.js';
import { dollars, signed } from '../core/money.js';
import { DEFAULT_FU } from '../core/riichi.js';
                                              
                                              
                                                                 

export const KONG_KEYS = { exposed: 'kong.exposed', added: 'kong.added', concealed: 'kong.concealed' }                                       ;

/** Signed money with the dollar sign: +$12, -$4, $0. */
export const cash = (cents        )         => signed(cents).replace(/\d/, '$$$&');

/** A change of money (dollars) or, for riichi, of points. */
export const amount = (r       , x        )         => (r.family === 'riichi' ? `${x > 0 ? '+' : ''}${x}` : cash(x));

/** 番, 台, 馬 or 翻, whichever this game counts. */
export function numberLabel(r       , n        , fu         )         {
  if (r.family === 'riichi') {
    if (n >= 13) return t('num.yakuman', { n: Math.floor(n / 13) });
    return n >= 5 ? t('num.han', { n }) : t('num.hanFu', { n, fu: fu ?? DEFAULT_FU });
  }
  if (r.family === 'pm') return t('num.horse', { n });
  return t(r.family === 'tw' && !r.pull ? 'num.tai' : 'num.fan', { n });
}

/** Name of whoever sat in `seat` when `hand` happened. */
export const seatName = (g      , hand                               , seat      )         => g.players[hand.occupants[seat] ] .name;

/** `rules` are the ones in force when the hand was played. */
export function summary(g      , rules       , hand            )         {
  const e = hand.event;
  const n = (seat      )         => seatName(g, hand, seat);
  const winner = (w        )         => t('table.winnerFan', { name: n(w.seat), value: numberLabel(rules, w.fan, w.fu) });
  switch (e.type) {
    case 'win': {
      const winners = e.winners.map(winner).join('、');
      if (e.discarder === undefined) return e.liable === undefined ? t('table.lastSelf', { winner: winners }) : t('table.lastSelfBao', { winner: winners, liable: n(e.liable) });
      if (rules.family === 'pm' && rules.robOnly) return t('table.lastRob', { winner: winners, loser: n(e.discarder) });
      return t(e.winners.length > 1 ? 'table.lastMulti' : 'table.lastDiscard', { winner: winners, loser: n(e.discarder) });
    }
    case 'draw':
      if (e.abort) return t('table.lastAbort');
      if (rules.family !== 'riichi') return t('table.lastDraw');
      return e.tenpai?.length ? t('table.lastTenpai', { names: e.tenpai.map(n).join('、') }) : t('table.lastNoten');
    case 'riichi': return t('table.lastRiichi', { name: n(e.seat) });
    case 'kong': return e.from === undefined ? t('table.lastKong', { name: n(e.seat), kind: t(KONG_KEYS[e.kind]) }) : t('table.lastKongFrom', { name: n(e.seat), from: n(e.from) });
    case 'penalty': return t('table.lastPenalty', { name: n(e.offender) });
    case 'fine': {
      const why = e.reason ? t('table.fineReason', { reason: e.reason }) : '';
      const payers = e.payers.map(n).join('、');
      return e.receivers.length ? t('table.lastFine', { payers, to: e.receivers.map(n).join('、'), amount: dollars(e.cents), why }) : t('table.lastFinePot', { payers, amount: dollars(e.cents), why });
    }
    case 'adjust': return t('table.lastAdjust');
    case 'swap': return t('table.lastSwap', { a: n(e.a), b: n(e.b) });
    case 'rules': return t('table.lastRules');
  }
}
