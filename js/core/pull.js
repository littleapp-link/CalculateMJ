// 港式台牌 拉 / 踢半: what a loser owes stays on the table and grows ×1.5 while the same player keeps beating him; it is paid when that run ends (PLAN inv. 1, 11).
                                          

/** An unpaid amount, by player index (not seat, so a seat swap cannot move it). `count` is 拉 N. */
                                                                                 
                                                                    
                                                                                                                 

/** Whole dollars: rounded up when pulled, down when halved. */
const up = (cents        )         => Math.ceil(cents / 100) * 100;
const down = (cents        )         => Math.floor(cents / 100) * 100;

/**
 * Applies one winning hand. `charges` is what the hand itself is worth, loser -> winner.
 * Same pair again: debt = debt × 1.5 + new. Reversed pair: the old debtor pays half (踢半). Anything else: paid in full.
 * Every charge of this hand then waits on the table, until `maxPulls` cuts it (斬纜).
 */
export function applyPull(rules         , debts                 , charges                   )             {
  const next         = [];
  const paid           = [];
  for (const c of charges) {
    const same = debts.find((d) => d.from === c.from && d.to === c.to);
    const debt = same ? { from: c.from, to: c.to, amount: up(same.amount * 1.5) + c.amount, count: same.count + 1 } : { from: c.from, to: c.to, amount: c.amount, count: 1 };
    if (rules.maxPulls > 0 && debt.count >= rules.maxPulls) paid.push({ from: debt.from, to: debt.to, amount: debt.amount });
    else next.push(debt);
  }
  for (const d of debts) {
    if (charges.some((c) => c.from === d.from && c.to === d.to)) continue;
    const kicked = charges.some((c) => c.from === d.to && c.to === d.from);
    paid.push({ from: d.from, to: d.to, amount: kicked ? down(d.amount / 2) : d.amount });
  }
  return { debts: next, paid };
}

/** Scores with every unpaid debt paid: what 找數 settles. */
export function withDebts(scores                   , debts                 )           {
  const out = [...scores];
  for (const d of debts) { out[d.from]  -= d.amount; out[d.to]  += d.amount; }
  return out;
}
