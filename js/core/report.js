// The result as lines of text (heading, totals by player, who pays whom), used for both the copied message and the shared image.
                                            

                                                                                                                                                                           

export function reportLines(names                   , money                   , transfers                     , format                                                                 , w         )           {
  const order = names.map((_, i) => i).sort((a, b) => money[b]  - money[a]  || a - b);
  return [
    w.heading,
    ...order.map((i) => w.total(names[i] , format.signed(money[i] ))),
    '',
    ...(transfers.length ? transfers.map((x) => w.transfer(names[x.from] , names[x.to] , format.plain(x.amount))) : [w.none]),
  ];
}
