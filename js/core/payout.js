// HK payout engine: pure functions from a Rules value and one hand to per-seat money changes in integer cents (PLAN inv. 1, 4, 5).
                                                   

                                 
export const SEATS                  = [0, 1, 2, 3];

/** One winning hand. No `discarder` means 自摸. `liable` (包自摸) only matters on 自摸 when Rules.baoSelfDraw is on. */
                                                                                                 

function seat(s         , what        )       {
  if (typeof s !== 'number' || !Number.isInteger(s) || s < 0 || s > 3) throw new RangeError(`${what} must be a seat 0 to 3`);
  return s        ;
}

function wholeFan(fan        )         {
  if (!Number.isInteger(fan) || fan < 0) throw new RangeError('fan must be a whole number, 0 or more');
  return fan;
}

/** Cents for `fan` (plus `bonus` 番): the 番 used is min(fan + bonus, cap), then the ladder times the unit. */
export function tableAmount(rules       , fan        , bonus = 0)         {
  const used = Math.min(wholeFan(fan) + bonus, rules.cap);
  const units = rules.ladder[used];
  if (units === undefined) throw new RangeError('fan is outside the ladder');
  return units * rules.unit;
}

/** Whether `fan` reaches the minimum to win; below it the hand is a 詐糊. */
export const isValidWin = (rules       , fan        )          => wholeFan(fan) >= rules.minFan;

/** The table amount between the winner and one payer, with the 莊家 bonus when the dealer is either of them (D-028: the bonus counts inside the cap). */
function pairAmount(rules       , w     , payer      )         {
  const bonus = w.winner === w.dealer || payer === w.dealer ? rules.dealerBonusFan : 0;
  return tableAmount(rules, w.fan, bonus);
}

/** Seats after `from`, in table order, leaving out `skip`. */
const othersAfter = (from      , skip      )         =>
  [1, 2, 3].map((k) => ((from + k) % 4)        ).filter((s) => s !== skip);

/** Money change per seat (cents) for one win. The four numbers always add up to 0. */
export function winDeltas(rules       , w     )           {
  const winner = seat(w.winner, 'winner');
  seat(w.dealer, 'dealer');
  wholeFan(w.fan);
  const d = [0, 0, 0, 0];

  if (w.discarder === undefined) {
    const shares = othersAfter(winner, winner).map((p) => ({ p, a: Math.round((pairAmount(rules, w, p) * rules.selfDrawPercent) / 100) }));
    const total = shares.reduce((n, s) => n + s.a, 0);
    // 包自摸 is a house option: the liable player pays all three shares (RESEARCH R9); only applies when the record names one.
    if (rules.baoSelfDraw && w.liable !== undefined) {
      const liable = seat(w.liable, 'liable');
      if (liable === winner) throw new RangeError('the winner cannot be the liable player');
      d[liable]  -= total;
    } else {
      for (const s of shares) d[s.p]  -= s.a;
    }
    d[winner]  += total;
    return d;
  }

  const discarder = seat(w.discarder, 'discarder');
  if (discarder === winner) throw new RangeError('the discarder cannot be the winner');
  const total = pairAmount(rules, w, discarder);
  if (rules.discard === 'full') {
    d[discarder]  -= total;
  } else {
    // 半銃 rests on one source (Wikipedia, RESEARCH R4): the discarder pays half, the other two split the other half; the total is unchanged.
    const own = Math.ceil(total / 2);
    const rest = total - own;
    const [first, second] = othersAfter(discarder, winner);
    const firstShare = Math.ceil(rest / 2);
    d[discarder]  -= own;
    d[first ]  -= firstShare;
    d[second ]  -= rest - firstShare;
  }
  d[winner]  += total;
  return d;
}

/** Cents the false winner (詐糊) pays to each other player. */
export function falseWinAmount(rules       )         {
  const f = rules.falseWin;
  return f.kind === 'cap' ? tableAmount(rules, rules.cap) : f.kind === 'fan' ? tableAmount(rules, f.fan) : f.cents;
}

/** Money change per seat for a 詐糊 (callers validate Rules with rulesProblems first): the offender pays each of the other three. Adds up to 0. */
export function falseWinDeltas(rules       , offender      )           {
  const o = seat(offender, 'offender');
  const a = falseWinAmount(rules);
  return SEATS.map((s) => (s === o ? 0 - 3 * a : a));
}

                            
              
                 
                                         
                
                                                                       
                       
                         
                                                                                                    
                        
                               
 

/** One row of the worked example (non-dealer winner and payers, so the 莊家 bonus plays no part). */
export function workedRow(rules       , fan        )            {
  const base        = { ...rules, dealerBonusFan: 0, baoSelfDraw: false };
  const win      = { winner: 0, dealer: 3, fan };
  const sd = winDeltas(base, win);
  const half = winDeltas({ ...base, discard: 'half' }, { ...win, discarder: 1 });
  return {
    fan,
    valid: isValidWin(rules, fan),
    table: tableAmount(rules, fan),
    selfDrawEach: -sd[1] ,
    selfDrawWinner: sd[0] ,
    halfDiscarder: -half[1] ,
    halfOthers: [-half[2] , -half[3] ],
  };
}

/** The worked example table, 番 0 up to the cap. */
export const workedTable = (rules       )              => Array.from({ length: rules.cap + 1 }, (_, fan) => workedRow(rules, fan));
