// 龍虎榜: lifetime totals per player name over the games saved on this device (pure; no data leaves the phone).
import { replay } from './replay.js';
import { finalResult } from './result.js';
                                       

                             
               
                
                
               
                    
                                                          
                   
                  
                    
                                                                
                
                                                          
                      
 

                                                                 

export function statsOf(games                 )               {
  const by = new Map                    ();
  const of = (name        )             => {
    let s = by.get(name);
    if (!s) by.set(name, (s = { name, games: 0, hands: 0, wins: 0, selfDraws: 0, discards: 0, penalties: 0, money: 0, biggestHand: 0 }));
    return s;
  };
  for (const game of games) {
    let st;
    try { st = replay(game); } catch { continue; }
    if (st.hands.length === 0) continue;
    const money = finalResult(st).money;
    const who = (player        )             => of(game.players[player] .name.trim() || '?');
    game.players.forEach((_, i) => { const s = who(i); s.games += 1; s.money += money[i] ; });
    for (const hand of st.hands) {
      const e = hand.event;
      const at = (seat        )             => who(hand.occupants[seat] );
      if (e.type === 'win' || e.type === 'draw') hand.occupants.forEach((_, seat) => { at(seat).hands += 1; });
      if (e.type === 'win') {
        for (const w of e.winners) { const s = at(w.seat); s.wins += 1; s.biggestHand = Math.max(s.biggestHand, hand.deltas[w.seat] ); if (e.discarder === undefined) s.selfDraws += 1; }
        if (e.discarder !== undefined) at(e.discarder).discards += 1;
      }
      if (e.type === 'penalty') at(e.offender).penalties += 1;
    }
  }
  return [...by.values()].sort((a, b) => b.money - a.money || a.name.localeCompare(b.name));
}

/** Titles: whoever leads a table with at least one of it (ties share). */
export function titlesOf(all                       )                       {
  const out = new Map                 ();
  const give = (key                           , title       )       => {
    const top = Math.max(...all.map(key));
    if (top > 0) for (const s of all) if (key(s) === top) out.set(s.name, [...(out.get(s.name) ?? []), title]);
  };
  give((s) => s.money, 'champion');
  give((s) => s.discards, 'gunner');
  give((s) => s.selfDraws, 'selfDraw');
  give((s) => s.penalties, 'faker');
  return out;
}
