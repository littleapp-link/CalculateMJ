// What 找數 settles: money per player at the end, for any family (拉 debts paid; riichi placed with uma and oka).
import { finalStandings,               } from './riichi.js';
import { withDebts } from './pull.js';
                                            

                                                                                                                                                                                                                                             

export function finalResult(st           )         {
  if (st.rules.family !== 'riichi') return { money: withDebts(st.scores, st.debts), pot: st.pot };
  const standings = finalStandings(st.rules, st.scores, st.sticks);
  const money = st.scores.map(() => 0);
  for (const s of standings) money[s.player] = s.money;
  return { money, pot: 0, standings };
}
