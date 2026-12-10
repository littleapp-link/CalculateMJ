// Settlement (找數): a greedy plan that pays everyone's net total with at most n-1 transfers (PLAN inv. 7); not guaranteed to be the global minimum. Integer cents, deterministic.
                                                                                                                                                                     

/** Greedy: the biggest debtor pays the biggest creditor until someone is square; each step squares at least one player, so n-1 steps at most. Ties go to the lowest index. */
export function settle(net                   )             {
  if (!net.every(Number.isSafeInteger) || net.reduce((n, x) => n + x, 0) !== 0) throw new RangeError('net totals must be whole cents that add up to 0');
  const left = [...net];
  const out             = [];
  for (;;) {
    let to = -1;
    let from = -1;
    left.forEach((x, i) => {
      if (x > 0 && (to < 0 || x > left[to] )) to = i;
      if (x < 0 && (from < 0 || x < left[from] )) from = i;
    });
    if (to < 0 || from < 0) return out;
    const amount = Math.min(left[to] , -left[from] );
    out.push({ from, to, amount });
    left[to]  -= amount;
    left[from]  += amount;
  }
}
