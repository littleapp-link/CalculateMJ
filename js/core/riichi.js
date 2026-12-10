// Japanese riichi arithmetic: han/fu to points, ron/tsumo splits with honba, draw and chombo payments, final placement with uma and oka (PLAN inv. 1, 10). Pure integers.
                                              
                                        

/** Fu steps the pad offers. 25 is 七対子. */
export const FU_CHOICES                    = [20, 25, 30, 40, 50, 60, 70, 80, 90, 100, 110];
/** Han entry: 13 is a counted or single yakuman, 26 double, 39 triple. */
export const HAN_CHOICES                    = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 26, 39];
export const DEFAULT_FU = 30;

/** Whether a hand can have this 翻 and 符: 20 符 is 平和自摸 (2 翻 up), 25 符 is 七対子 (2 翻 up, 3 by 自摸). From 5 翻 the 符 no longer counts. */
export function fuPossible(han        , fu        , selfDraw         )          {
  if (han >= 5) return true;
  if (fu === 20) return selfDraw && han >= 2;
  if (fu === 25) return han >= (selfDraw ? 3 : 2);
  return true;
}

const up100 = (n        )         => Math.ceil(n / 100) * 100;
const zeros = (n        )           => Array.from({ length: n }, () => 0);

/** Basic points (基本点) before the dealer / payer multipliers. */
export function basePoints(rules             , han        , fu        )         {
  if (han >= 13) return 8000 * Math.floor(han / 13);
  if (han >= 11) return 6000;
  if (han >= 8) return 4000;
  if (han >= 6) return 3000;
  if (han >= 5) return 2000;
  const raw = fu * 2 ** (han + 2);
  if (rules.kiriage && raw === 1920) return 2000;
  return Math.min(raw, 2000);
}

                                                                                                                   

/** Points per seat for one win, honba included, riichi sticks not included. Adds up to 0. */
export function riichiWinDeltas(rules             , w           )           {
  const n = rules.players;
  const base = basePoints(rules, w.han, w.fu);
  const d = zeros(n);
  const dealerWins = w.winner === w.dealer;
  if (w.discarder !== undefined) {
    if (w.discarder === w.winner) throw new RangeError('the discarder cannot be the winner');
    const pay = up100(base * (dealerWins ? 6 : 4)) + rules.honbaPoints * (n - 1) * w.honba;
    d[w.discarder]  -= pay;
    d[w.winner]  += pay;
    return d;
  }
  const payers = d.map((_, s) => s).filter((s) => s !== w.winner);
  const share = (s        )         => up100(base * (dealerWins || s === w.dealer ? 2 : 1));
  // 3 players without tsumo loss: the missing fourth player's share is split between the two payers.
  const missing = n === 3 && !rules.tsumoLoss ? up100(base * (dealerWins ? 2 : 1)) : 0;
  for (const s of payers) {
    const pay = share(s) + up100(missing / 2) + rules.honbaPoints * w.honba;
    d[s]  -= pay;
    d[w.winner]  += pay;
  }
  return d;
}

/** Exhaustive draw: noten players pay `notenPoints` in total to the tenpai players. Nothing moves when everyone or no one is tenpai. */
export function drawDeltas(rules             , tenpai                 )           {
  const n = rules.players;
  const d = zeros(n);
  const ready = tenpai.length;
  if (ready === 0 || ready === n) return d;
  for (let s = 0; s < n; s++) d[s] = tenpai.includes(s        ) ? rules.notenPoints / ready : -rules.notenPoints / (n - ready);
  return d;
}

/** チョンボ: a mangan payment in reverse, as if the offender's tsumo were paid back. */
export function chomboDeltas(rules             , offender      , dealer      )           {
  const d = zeros(rules.players);
  for (let s = 0; s < rules.players; s++) {
    if (s === offender) continue;
    const pay = offender === dealer || s === dealer ? 4000 : 2000;
    d[s]  += pay;
    d[offender]  -= pay;
  }
  return d;
}

                                                                                                                                                                                                

/**
 * End of game. `net` is each player's points change since the start; `sticks` unclaimed riichi sticks go to first place.
 * Ties are ranked by starting seat order. Results and money each add up to 0 exactly (rounding goes to first place).
 */
export function finalStandings(rules             , net                   , sticks        )             {
  const points = net.map((x) => rules.startPoints + x);
  const order = points.map((_, i) => i).sort((a, b) => points[b]  - points[a]  || a - b);
  points[order[0] ]  += sticks * rules.stickPoints;
  const oka = (rules.returnPoints - rules.startPoints) * rules.players;
  const out = order.map((player, rank) => ({
    player, rank, points: points[player] ,
    result: points[player]  - rules.returnPoints + rules.uma[rank]  + (rank === 0 ? oka : 0),
    money: 0,
  }));
  for (const s of out) s.money = Math.round((s.result * rules.rate) / 1000);
  out[0] .money -= out.reduce((t, s) => t + s.money, 0);
  return out;
}
