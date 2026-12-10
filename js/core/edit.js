// History editing as pure functions: draft <-> win event, and edit/delete of any hand that is checked by replaying the candidate game before it is accepted (inv. 1, 2).
                                        
import { eventProblems, removeEvent, replaceEvent, replay } from './replay.js';
                                                          

                                                    

/** What the edit form holds for a win: a discard win (one or more winners) or a 自摸 (one winner, optional 包自摸 player). */
                                                                                                         

export const draftOf = (e          )           => ({
  kind: e.discarder === undefined ? 'self' : 'discard',
  winners: e.winners.map((w) => ({ ...w })),
  discarder: e.discarder ?? 0,
  ...(e.liable === undefined ? {} : { liable: e.liable }),
});

/** The win event for a draft: 自摸 keeps only the first winner and no discarder; a discard drops any liable player. Payment overrides are dropped on purpose (D-035). */
export function winOf(d          )           {
  if (d.kind === 'self') return { type: 'win', winners: d.winners.slice(0, 1).map((w) => ({ ...w })), ...(d.liable === undefined ? {} : { liable: d.liable }) };
  return { type: 'win', winners: d.winners.map((w) => ({ ...w })), discarder: d.discarder };
}

                                                            

/** Every hand from `from` on must still be a hand the app would accept now (minimum 番, shape, liable and overrides) under the rules in force at that point; returns the first problem. */
function laterProblem(game      , from        )                     {
  for (let i = from; i < game.events.length; i++) {
    const problems = eventProblems(replay(game, i), game.events[i] );
    if (problems.length) return problems[0];
  }
  return undefined;
}

/** Replaces the hand at `index`; refused (with the reason) when the new hand is invalid at that point or would stop a later hand from replaying. */
export function tryReplace(game      , index        , e           )             {
  if (!Number.isInteger(index) || index < 0 || index >= game.events.length) return { error: 'no such hand' };
  let before;
  try { before = replay(game, index); } catch (err) { return { error: (err         ).message }; }
  const problems = eventProblems(before, e);
  if (problems.length) return { error: problems[0]  };
  const next = replaceEvent(game, index, e);
  try { replay(next); } catch (err) { return { error: (err         ).message }; }
  const later = laterProblem(next, index + 1);
  return later ? { error: later } : { game: next };
}

/** Deletes the hand at `index`; refused when a later hand would no longer replay (for example a payment override whose payer changed). */
export function tryRemove(game      , index        )             {
  if (!Number.isInteger(index) || index < 0 || index >= game.events.length) return { error: 'no such hand' };
  const next = removeEvent(game, index);
  try { replay(next); } catch (err) { return { error: (err         ).message }; }
  const later = laterProblem(next, index);
  return later ? { error: later } : { game: next };
}
