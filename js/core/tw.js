// Taiwanese 16-tile payouts: each payer owes 底 + 台 × 每台, with 莊家 and 連莊拉莊 台 added on the payments the dealer is part of (PLAN inv. 1, 10). Integer cents.
                                          
                                        

                                                                                                                                                            

/** 台 the dealer adds to a payment he is part of: 莊 plus 連N拉N. */
export const dealerTai = (rules         , streak        )         => rules.dealerTai + rules.streakTai * streak;

/** What `payer` owes the winner. */
export function twAmount(rules         , w       , payer      )         {
  const own = Math.min(w.tai, rules.cap) + (w.discarder === undefined ? rules.selfDrawTai : 0);
  const extra = w.winner === w.dealer || payer === w.dealer ? dealerTai(rules, w.streak) : 0;
  return rules.base + rules.perTai * (own + extra);
}

/** Money per seat for one win: the discarder pays on 放槍, all three pay on 自摸. Adds up to 0. */
export function twWinDeltas(rules         , w       )           {
  if (w.discarder === w.winner) throw new RangeError('the discarder cannot be the winner');
  const d = [0, 0, 0, 0];
  const payers = w.discarder === undefined ? ([0, 1, 2, 3]          ).filter((s) => s !== w.winner) : [w.discarder];
  for (const p of payers) {
    const a = twAmount(rules, w, p);
    d[p]  -= a;
    d[w.winner]  += a;
  }
  return d;
}
