// The editable rule values of each family, as form fields; every change goes through `commit`, which validates before accepting.
import { h } from '../dom.js';
import { t,          } from '../i18n/index.js';
                                                                 

                       
                                                   
                                                 
                     
 

const range = (from        , to        )           => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export const field = (id        , label        , control             )              => h('div', { class: 'field' }, h('label', { for: id }, label), control);

export const select = (id        , options                    , value        , onPick                     )                    =>
  h('select', { id, class: 'input', onchange: (e) => onPick((e.target                     ).value) },
    ...options.map(([v, label]) => h('option', { value: v, ...(v === value ? { selected: true } : {}) }, label)));

export function ruleFields(rules       , form      )                          {
  const { commit } = form;
  const num = (id        , value        , attrs                        , onPick                     )                   =>
    h('input', { id, class: 'input', type: 'number', inputmode: 'decimal', value: String(value), ...attrs, onchange: (e) => {
      const raw = (e.target                    ).value;
      const v = Number(raw);
      if (raw.trim() === '' || !Number.isFinite(v)) form.reject(); else onPick(v);
    } });
  const get = (key        )         => (rules                                     )[key] ;
  const int = (key        , label     , step = 1)              => field(key, t(label), num(key, get(key), { min: '0', step: String(step) }, (v) => commit({ [key]: v })));
  /** A value stored in cents, typed in dollars. */
  const money = (key        , label     )              => field(key, t(label), num(key, (get(key) ?? 0) / 100, { min: '0', step: '0.01' }, (v) => commit({ [key]: Math.round(v * 100) })));
  const check = (key        , label     )              => h('label', { class: 'check', for: key },
    h('input', { id: key, type: 'checkbox', checked: Boolean(get(key) ?? key === 'drawKeepsDealer'), onchange: (e) => commit({ [key]: (e.target                    ).checked }) }), t(label));

  switch (rules.family) {
    case 'hk': return hkFields(rules, commit, num);
    case 'tw': return [
      money('base', 'setup.twBase'), money('perTai', rules.pull ? 'setup.twPerFan' : 'setup.twPerTai'),
      int('cap', 'setup.twCap'), int('dealerTai', 'setup.dealerTai'), int('streakTai', 'setup.streakTai'), int('selfDrawTai', 'setup.selfDrawTai'),
      money('falseWinCents', 'setup.fwEach'), check('drawKeepsDealer', 'setup.drawKeeps'), money('jackpotCents', 'setup.jackpot'),
      check('pull', 'setup.pull'), rules.pull && int('maxPulls', 'setup.maxPulls'),
    ];
    case 'pm': return [
      money('unit', 'setup.pmUnit'), int('winUnits', 'setup.winUnits'), int('horseUnits', 'setup.horseUnits'), int('maxHorses', 'setup.maxHorses'), check('robOnly', 'setup.robOnly'), check('drawKeepsDealer', 'setup.drawKeeps'), money('jackpotCents', 'setup.jackpot'),
      int('exposedKongUnits', 'setup.exposedKong'), int('addedKongUnits', 'setup.addedKong'), int('concealedKongUnits', 'setup.concealedKong'), int('falseWinUnits', 'setup.falseWinUnits'),
    ];
    case 'riichi': return [
      int('startPoints', 'setup.startPoints', 1000), int('returnPoints', 'setup.returnPoints', 1000),
      // Last place is whatever makes the set add up to 0, so each of the others can be edited on its own.
      ...rules.uma.map((u, i) => field(`uma${i}`, t('setup.uma', { n: i + 1 }), i === rules.uma.length - 1
        ? h('input', { id: `uma${i}`, class: 'input', type: 'number', value: String(u / 1000), disabled: true })
        : num(`uma${i}`, u / 1000, { step: '1' }, (v) => {
          const uma = rules.uma.map((x, j) => (j === i ? Math.round(v * 1000) : x));
          uma[uma.length - 1] = 0 - uma.slice(0, -1).reduce((a, b) => a + b, 0);
          commit({ uma });
        }))),
      money('rate', 'setup.rate'), int('honbaPoints', 'setup.honba', 100), int('notenPoints', 'setup.noten', 100),
      check('kiriage', 'setup.kiriage'), check('honbaAllWinners', 'setup.honbaAll'), rules.players === 3 && check('tsumoLoss', 'setup.tsumoLoss'),
    ];
  }
}

function hkFields(rules         , commit                , num                                                                                                             )                          {
  const fw = rules.falseWin;
  const setFw = (f          )       => commit({ falseWin: f });
  const fans = (from        , to        )                     => range(from, to).map((n) => [String(n), t('num.fan', { n })]);
  const check = (id        , label        , on         , set                      )              =>
    h('label', { class: 'check', for: id }, h('input', { id, type: 'checkbox', checked: on, onchange: (e) => set((e.target                    ).checked) }), label);
  return [
    field('unit', t('setup.unit'), num('unit', rules.unit / 100, { min: '0.01', step: '0.01' }, (v) => commit({ unit: Math.round(v * 100) }))),
    field('cap', t('setup.cap'), select('cap', fans(Math.max(rules.minFan, 1), rules.ladder.length - 1), String(rules.cap), (v) => commit({ cap: Number(v) }))),
    field('minFan', t('setup.minFan'), select('minFan', fans(0, Math.min(5, rules.cap)), String(rules.minFan), (v) => commit({ minFan: Number(v) }))),
    field('discard', t('setup.discard'), select('discard', [['full', t('setup.discardFull')], ['half', t('setup.discardHalf')]], rules.discard, (v) => commit({ discard: v === 'half' ? 'half' : 'full' }))),
    field('selfDraw', t('setup.selfDraw'), num('selfDraw', rules.selfDrawPercent, { min: '0', max: '100', step: '1' }, (v) => commit({ selfDrawPercent: v }))),
    check('bao', t('setup.bao'), rules.baoSelfDraw, (v) => commit({ baoSelfDraw: v })),
    check('drawKeeps', t('setup.drawKeeps'), rules.drawKeepsDealer, (v) => commit({ drawKeepsDealer: v })),
    field('jackpot', t('setup.jackpot'), num('jackpot', (rules.jackpotCents ?? 0) / 100, { min: '0', step: '0.01' }, (v) => commit({ jackpotCents: Math.round(v * 100) }))),
    check('dealerBonus', t('setup.dealerBonus'), rules.dealerBonusFan > 0, (v) => commit({ dealerBonusFan: v ? 1 : 0 })),
    field('falseWin', t('setup.falseWin'), select('falseWin', [['cap', t('setup.fwCap')], ['fan', t('setup.fwFan')], ['cents', t('setup.fwCents')]], fw.kind,
      (v) => setFw(v === 'fan' ? { kind: 'fan', fan: rules.cap } : v === 'cents' ? { kind: 'cents', cents: rules.unit * 100 } : { kind: 'cap' }))),
    fw.kind === 'fan' && field('fwValue', t('setup.fwFanValue'), select('fwValue', fans(0, rules.ladder.length - 1), String(fw.fan), (v) => setFw({ kind: 'fan', fan: Number(v) }))),
    fw.kind === 'cents' && field('fwValue', t('setup.fwCentsValue'), num('fwValue', fw.cents / 100, { min: '0', step: '0.01' }, (v) => setFw({ kind: 'cents', cents: Math.round(v * 100) }))),
    h('details', { class: 'details' },
      h('summary', {}, t('setup.ladder')),
      h('p', { class: 'muted' }, t('setup.ladderHint')),
      h('div', { class: 'ladder-grid' }, ...rules.ladder.map((u, fan) =>
        field(`ladder${fan}`, t('num.fan', { n: fan }), num(`ladder${fan}`, u, { min: '0', step: '1' }, (v) => commit({ ladder: rules.ladder.map((x, i) => (i === fan ? v : x)) })))))),
  ];
}
