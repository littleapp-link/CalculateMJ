// The three-tap hand entry as a pure state machine (winner seat, then discarder seat or 自摸, then the number), plus the pad amounts and the amount adjustment.
                                        
import { claimDeltas, numberChoices, validNumber } from './engine.js';
import { DEFAULT_FU } from './riichi.js';
import { MAX_ADJUST } from './replay.js';
                                        
                                                                

                   
                                                                                                             
                                                        
                                                             
                                  
                                                                       
                                                                                                                                                  

export const start = ()        => ({ step: 'winner', done: [] });

                                                                                                                 

/** A seat card was tapped. */
export function tapSeat(e       , seat      )         {
  if (e.step === 'winner') {
    if (e.done.length === 0) return { entry: { step: 'from', winner: seat } };
    if (seat === e.discarder || e.done.some((w) => w.seat === seat)) return { entry: e };
    return { entry: { step: 'fan', winner: seat, discarder: e.discarder, done: e.done, multi: true } };
  }
  if (e.step === 'from') {
    if (seat === e.winner) return { entry: start() };
    return { entry: { step: 'fan', winner: e.winner, discarder: seat, done: [], multi: false } };
  }
  return { entry: e };
}

/** 自摸 was tapped (only after a winner is chosen). */
export const tapSelfDraw = (e       )         =>
  e.step === 'from' ? { entry: { step: 'fan', winner: e.winner, done: [], multi: false } } : { entry: e };

/** Switch 一炮多響 on or off (discard wins only). */
export const toggleMulti = (e       )         =>
  e.step === 'fan' && e.discarder !== undefined && e.done.length === 0 ? { entry: { ...e, multi: !e.multi } } : { entry: e };

/** Name or clear the 包自摸 player (自摸 only). */
export const setLiable = (e       , liable                  )         =>
  e.step === 'fan' && e.discarder === undefined ? { entry: { ...e, liable: liable === e.winner ? undefined : liable } } : { entry: e };

/** Pick the 符 (riichi). */
export const setFu = (e       , fu        )         => (e.step === 'fan' ? { entry: { ...e, fu } } : { entry: e });

const finish = (winners          , discarder                  , liable                  )            =>
  ({ type: 'win', winners, ...(discarder === undefined ? (liable === undefined ? {} : { liable }) : { discarder }) });

/** A 番 button was tapped: records the hand, or (with 一炮多響 on) keeps the winner and waits for the next one. */
export function tapFan(e       , fan        )         {
  if (e.step !== 'fan') return { entry: e };
  const winners = [...e.done, { seat: e.winner, fan, ...(e.fu === undefined || e.fu === DEFAULT_FU ? {} : { fu: e.fu }) }];
  if (e.multi && e.discarder !== undefined) return { entry: { step: 'winner', done: winners, discarder: e.discarder } };
  return { entry: start(), event: finish(winners, e.discarder, e.liable) };
}

/** 完成 while adding more winners: records the winners chosen so far. */
export const finishMulti = (e       )         =>
  e.step === 'winner' && e.done.length > 0 ? { entry: start(), event: finish(e.done, e.discarder, undefined) } : { entry: e };

/** One step back (or cancel at the first step). */
export function back(e       )        {
  if (e.step === 'fan') return e.done.length > 0 ? { step: 'winner', done: e.done, discarder: e.discarder } : { step: 'from', winner: e.winner };
  return start();
}

                                                                                                                                                 

/** The number pad: every 番 / 台 / 馬 / 翻 the rules allow, each with what the winner collects. */
export function fanChoices(rules       , dealer      , e       , streak = 0, honba = 0)              {
  if (e.step !== 'fan') return [];
  return numberChoices(rules).filter((fan) => validNumber(rules, fan, e.fu, e.discarder === undefined)).map((fan) => ({ fan, gain: gainFor(rules, dealer, e, fan, streak, honba) }));
}

/** What the winner of this entry collects for one number. */
export function gainFor(rules       , dealer      , e                                 , fan        , streak = 0, honba = 0)         {
  const claim = { winner: e.winner, fan, fu: e.fu, ...(e.discarder === undefined ? (e.liable === undefined ? {} : { liable: e.liable }) : { discarder: e.discarder }) };
  return claimDeltas(rules, { dealer, streak, honba }, claim)[e.winner] ;
}

/**
 * Tap an amount in the last-hand preview: the payer at `seat` pays `newPay` cents instead, and the difference goes to the biggest winner.
 * Returns the same win with that payment override (replace the hand with it), or null when nothing changes, the seat did not pay, or the amount is out of range.
 */
export function adjustPayment(hand            , seat      , newPay        )                   {
  const e = hand.event;
  if (e.type !== 'win' || !Number.isSafeInteger(newPay) || newPay < 0 || newPay > MAX_ADJUST) return null;
  const old = hand.deltas[seat] ;
  if (old >= 0 || -old === newPay) return null;
  return { ...e, overrides: [...(e.overrides ?? []).filter((o) => o.seat !== seat), { seat, pay: newPay }] };
}
