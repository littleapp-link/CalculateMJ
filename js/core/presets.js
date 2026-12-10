// Rule templates: the only place payout numbers live (D-027, PLAN inv. 9). The user picks one at setup, then may edit any value.
                                                                                        

const HALF_SPICY_LADDER = [1, 2, 4, 8, 16, 24, 32, 48, 64, 96, 128, 192, 256, 384];
const FULL_SPICY_LADDER = HALF_SPICY_LADDER.map((_, fan) => 2 ** fan);

const hk = (preset        , ladder          )          => ({
  family: 'hk', preset, ladder: [...ladder], unit: 100, minFan: 3, cap: 10, dealerBonusFan: 0, discard: 'full',
  selfDrawPercent: 50, baoSelfDraw: true, falseWin: { kind: 'cap' }, drawKeepsDealer: false,
});

/** 台灣: 底 30, 每台 10, 詐胡 底 + 6 台 to each; the entered 台 already include 自摸. */
const tw = ()          => ({
  family: 'tw', preset: 'taiwan', base: 3000, perTai: 1000, cap: 24, dealerTai: 1, streakTai: 2, selfDrawTai: 0,
  falseWinCents: 9000, drawKeepsDealer: false, pull: false, maxPulls: 0,
});

/** 港式台牌: 底 is five 番, 拉 and 踢半 on, 詐胡 pays 30 番 to each. */
const hkTw = ()          => ({ ...tw(), preset: 'hk-taiwan', base: 1000, perTai: 200, cap: 100, falseWinCents: 6000, pull: true });

/** 雞平胡: no minimum (雞糊 is 0 番), doubling table, capped at 6 番 (D-044, thin sources). */
const chicken = ()          => ({ ...hk('chicken', FULL_SPICY_LADDER), minFan: 0, cap: 6 });

/** 廣東 推倒胡: 自摸 or 搶槓 only, 2 分 a win and 2 a 馬 (D-044). */
const guangdong = ()          => ({ ...pm(), preset: 'guangdong', horseUnits: 2, robOnly: true });

const pm = ()          => ({
  family: 'pm', preset: 'pao-ma', unit: 1000, winUnits: 2, horseUnits: 1, maxHorses: 8,
  exposedKongUnits: 3, addedKongUnits: 1, concealedKongUnits: 2, falseWinUnits: 6, drawKeepsDealer: false,
});

const riichi = (players       )              => ({
  family: 'riichi', preset: players === 4 ? 'riichi-4' : 'riichi-3', players,
  startPoints: players === 4 ? 25000 : 35000, returnPoints: players === 4 ? 30000 : 40000,
  uma: players === 4 ? [30000, 10000, -10000, -30000] : [20000, 0, -20000],
  honbaPoints: 100, stickPoints: 1000, notenPoints: players === 4 ? 3000 : 2000,
  kiriage: players === 4, tsumoLoss: true, honbaAllWinners: false, rate: 100,
});

const TEMPLATES = {
  'half-spicy': () => hk('half-spicy', HALF_SPICY_LADDER),
  'full-spicy': () => hk('full-spicy', FULL_SPICY_LADDER),
  chicken,
  guangdong,
  'pao-ma': pm,
  taiwan: tw,
  'hk-taiwan': hkTw,
  'riichi-4': () => riichi(4),
  'riichi-3': () => riichi(3),
}                                      ;

                                              
export const PRESET_IDS = Object.keys(TEMPLATES)              ;
export const DEFAULT_PRESET           = 'half-spicy';

/** A fresh copy of a template, safe to edit. */
                                                                       
                                                 
export function presetRules(id           = DEFAULT_PRESET)        {
  return TEMPLATES[id]();
}

export const familyOf = (id          )         => presetRules(id).family;

const stable = (v         )         => JSON.stringify(v, (key, x         ) =>
  key === 'preset' || (key === 'robOnly' && x === false) || (key === 'jackpotCents' && x === 0) ? undefined : x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => (a < b ? -1 : 1))) : x);

/** Same payout and house-rule values, ignoring the template label. */
export const sameRules = (a       , b       )          => stable(a) === stable(b);

/** A copy of `base` with edits applied; `preset` names the template whose values it matches exactly, else 'custom'. */
export function editRules                 (base   , edits            )    {
  const next = structuredClone({ ...base, ...edits })     ;
  next.preset = PRESET_IDS.find((id) => sameRules(next, presetRules(id))) ?? 'custom';
  return next;
}
