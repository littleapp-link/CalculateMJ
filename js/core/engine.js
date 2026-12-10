// Family dispatch: the one place replay, entry and the screens ask "how many seats, which numbers, how much" for any Rules value.
import { falseWinDeltas, isValidWin, winDeltas,           } from './payout.js';
import { DEFAULT_FU, FU_CHOICES, HAN_CHOICES, chomboDeltas, fuPossible, riichiWinDeltas } from './riichi.js';
import { twWinDeltas } from './tw.js';
import { pmWinDeltas } from './pm.js';
                                        

export const seatCount = (r       )         => (r.family === 'riichi' ? r.players : 4);
export const seatsOf = (r       )         => Array.from({ length: seatCount(r) }, (_, i) => i        );

/** What the table knows when a hand is scored. */
                                                                        
                                                                                                  

/** Money (or points) per seat for one winner. Riichi sticks are handled by replay. */
export function claimDeltas(rules       , ctx         , c       )           {
  for (const s of [c.winner, c.discarder, c.liable]) if (s !== undefined && s >= seatCount(rules)) throw new RangeError('no such seat in this game');
  switch (rules.family) {
    case 'hk': return winDeltas(rules, { winner: c.winner, dealer: ctx.dealer, fan: c.fan, discarder: c.discarder, liable: c.liable });
    case 'pm': return pmWinDeltas(rules, c.winner, c.fan, c.discarder);
    case 'tw': return twWinDeltas(rules, { winner: c.winner, dealer: ctx.dealer, tai: c.fan, discarder: c.discarder, streak: ctx.streak });
    case 'riichi': return riichiWinDeltas(rules, { winner: c.winner, dealer: ctx.dealer, han: c.fan, fu: c.fu ?? DEFAULT_FU, discarder: c.discarder, honba: ctx.honba });
  }
}

/** The 番 / 台 / 翻 buttons of the pad. */
export function numberChoices(rules       )           {
  const range = (a        , b        )           => Array.from({ length: b - a + 1 }, (_, i) => a + i);
  switch (rules.family) {
    case 'hk': return range(rules.minFan, rules.cap);
    case 'tw': return range(0, rules.cap);
    case 'pm': return range(0, rules.maxHorses);
    case 'riichi': return [...HAN_CHOICES];
  }
}

/** Whether a new hand may be recorded with this number. */
export function validNumber(rules       , fan        , fu         , selfDraw = false)          {
  switch (rules.family) {
    case 'hk': return isValidWin(rules, fan);
    case 'tw': return fan <= rules.cap;
    case 'pm': return fan <= rules.maxHorses;
    case 'riichi': return HAN_CHOICES.includes(fan) && (fu === undefined || FU_CHOICES.includes(fu)) && fuPossible(fan, fu ?? DEFAULT_FU, selfDraw);
  }
}

/** 詐糊 / 詐胡 / チョンボ. */
export function penaltyDeltas(rules       , offender      , dealer      )           {
  if (offender >= seatCount(rules)) throw new RangeError('no such seat in this game');
  switch (rules.family) {
    case 'hk': return falseWinDeltas(rules, offender);
    case 'tw': return [0, 1, 2, 3].map((s) => (s === offender ? 0 - 3 * rules.falseWinCents : rules.falseWinCents));
    case 'pm': return [0, 1, 2, 3].map((s) => rules.unit * rules.falseWinUnits * (s === offender ? -3 : 1));
    case 'riichi': return chomboDeltas(rules, offender, dealer);
  }
}

/** Whether the dealer keeps the deal after a draw; `tenpai` and `abort` only matter for riichi. */
export function drawKeeps(rules       , dealer      , tenpai                 , abort         )          {
  if (rules.family === 'riichi') return abort || tenpai.includes(dealer);
  return rules.drawKeepsDealer ?? true;
}
