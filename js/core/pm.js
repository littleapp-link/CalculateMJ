// 跑馬仔 (推倒糊) payouts: a flat win, 獎馬 bonuses and immediate 槓 payments; no 番 (PLAN inv. 1, 10). Integer cents.
                                          
                                        

                                                         
export const KONG_KINDS                      = ['exposed', 'added', 'concealed'];

const others = (seat      )         => ([0, 1, 2, 3]          ).filter((s) => s !== seat);

function collect(winner      , payers        , each        )           {
  const d = [0, 0, 0, 0];
  for (const p of payers) { d[p]  -= each; d[winner]  += each; }
  return d;
}

/** A win with `horses` 中馬: the discarder pays alone (three shares when robOnly: 搶槓), or all three pay on 自摸. */
export function pmWinDeltas(rules         , winner      , horses        , discarder       )           {
  if (discarder === winner) throw new RangeError('the discarder cannot be the winner');
  const each = rules.unit * (rules.winUnits + rules.horseUnits * Math.min(horses, rules.maxHorses));
  if (discarder === undefined) return collect(winner, others(winner), each);
  return collect(winner, [discarder], rules.robOnly ? each * 3 : each);
}

/** 槓: 明槓 is paid by the discarder alone; 加槓 and 暗槓 by all three. */
export function kongDeltas(rules         , seat      , kind          , from       )           {
  if (kind === 'exposed') {
    if (from === undefined || from === seat) throw new RangeError('an exposed kong needs the player who discarded');
    return collect(seat, [from], rules.unit * rules.exposedKongUnits);
  }
  return collect(seat, others(seat), rules.unit * (kind === 'added' ? rules.addedKongUnits : rules.concealedKongUnits));
}
