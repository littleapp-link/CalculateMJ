// Setup screen #/new: pick a game template, name the players, edit any rule value (or save my own template), then start.
import { h } from '../dom.js';
import { t,          } from '../i18n/index.js';
import { href } from '../core/route.js';
import { DEFAULT_PRESET, PRESET_IDS, editRules, presetRules, sameRules,               } from '../core/presets.js';
import { dollars } from '../core/money.js';
import { seatCount } from '../core/engine.js';
import { rulesProblems,            } from '../core/rules.js';
import { mascot } from './mascot.js';
import { field, ruleFields } from './rulefields.js';
import { MAX_NAME, cleanNames, makeId, newGame, shuffle } from '../core/store.js';
import { deletePreset, lastSetup, myPresets, putGame, putLastSetup, putPreset } from '../storage.js';

const SEATS = ['setup.seat0', 'setup.seat1', 'setup.seat2', 'setup.seat3']                                  ;
const PRESET_KEYS = {
  'half-spicy': 'preset.half-spicy', 'full-spicy': 'preset.full-spicy', chicken: 'preset.chicken', guangdong: 'preset.guangdong', 'pao-ma': 'preset.pao-ma', taiwan: 'preset.taiwan',
  'hk-taiwan': 'preset.hk-taiwan', 'riichi-4': 'preset.riichi-4', 'riichi-3': 'preset.riichi-3',
}                                         ;
const GLYPHS                           = { 'half-spicy': '中', 'full-spicy': '發', chicken: '雞', guangdong: '粵', 'pao-ma': '馬', taiwan: '台', 'hk-taiwan': '港', 'riichi-4': '東', 'riichi-3': '三' };

const POPULAR                      = ['half-spicy', 'full-spicy', 'pao-ma'];

export function setupPage(random               = Math.random, now               = Date.now)              {
  const last = lastSetup();
  const defaults = (['setup.name0', 'setup.name1', 'setup.name2', 'setup.name3']         ).map((k) => t(k));
  // A built-in template is re-read by id, so corrected defaults reach returning players; edited rules are kept as they were.
  let rules        = !last ? presetRules(DEFAULT_PRESET) : PRESET_IDS.includes(last.rules.preset            ) ? presetRules(last.rules.preset            ) : structuredClone(last.rules);
  let selected = '';
  const selectedFor = (r       )         => {
    const mine = myPresets().find((p) => sameRules(p.rules, r));
    const builtIn = PRESET_IDS.find((id) => sameRules(presetRules(id), r));
    const atStake = r.family === 'hk' ? PRESET_IDS.find((id) => { const p = presetRules(id); return p.family === 'hk' && sameRules({ ...p, unit: r.unit }, r); }) : undefined;
    return builtIn ?? (mine ? `my:${mine.id}` : atStake ?? 'custom');
  };
  selected = selectedFor(rules);

  const status = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const say = (msg        , error = false)       => { status.textContent = msg; status.className = error ? 'status is-error' : 'status'; };

  const nameInputs = [0, 1, 2, 3].map((i) => h('input', { id: `name${i}`, class: 'input', type: 'text', maxlength: MAX_NAME, autocomplete: 'off', value: last?.names[i] ?? defaults[i] }));
  const draw = h('button', { class: 'btn', type: 'button', onclick: () => {
    const used = nameInputs.slice(0, seatCount(rules));
    shuffle(used.map((i) => i.value), random).forEach((v, i) => { used[i] .value = v; });
  } }, t('setup.draw'));
  const seatRows = nameInputs.map((input, i) => h('div', { class: 'seat-row' }, mascot(i), h('label', { for: `name${i}` }, t(SEATS[i] )), input));
  const templates = h('div', { class: 'templates' });
  let allGames = false;

  // 香港注碼: the name players use, then the unit it means (3番 全銃 on 半辣上 is 8 units).
  const STAKES = [['setup.stake34', 50], ['setup.stake25', 100], ['setup.stake51', 200], ['setup.stake12', 400]]         ;
  const stakes = h('div', { class: 'stakes', role: 'group', 'aria-label': t('setup.stake') });
  const stakeBox = h('div', {}, h('h2', { class: 'stake-title' }, t('setup.stakeAsk')), stakes);
  const rulesBox = h('div', {});
  const rulesLine = h('span', { class: 'rules-line' });
  const describe = (r       )         => r.family === 'riichi' ? '' : [
    r.family === 'hk' ? t('setup.sumHk', { min: r.minFan, cap: r.cap, unit: dollars(r.unit) })
      : r.family === 'tw' ? t('setup.sumTw', { base: dollars(r.base), per: dollars(r.perTai) })
      : t('setup.sumPm', { unit: dollars(r.unit), win: r.winUnits, horse: r.horseUnits }),
    t((r.drawKeepsDealer ?? true) ? 'setup.keep' : 'setup.pass')].join(' · ');
  const nameBox = h('input', { id: 'mineName', class: 'input', type: 'text', maxlength: MAX_NAME * 2, autocomplete: 'off' });
  const commit = (edits                         )       => {
    const next = editRules(rules, edits                  );
    if (rulesProblems(next).length) { say(t('setup.badValue'), true); refresh(); return; }
    rules = next; selected = selectedFor(rules); say(''); refresh();
  };
  const pick = (v        )       => {
    const mine = v.startsWith('my:') ? myPresets().find((p) => `my:${p.id}` === v) : undefined;
    rules = mine ? structuredClone(mine.rules) : presetRules(v            );
    selected = selectedFor(rules); say(''); refresh();
  };
  const template = (value        , label        )              =>
    h('button', { class: `template${selected === value ? ' is-picked' : ''}`, type: 'button', 'aria-pressed': selected === value ? 'true' : 'false', 'data-template': value, 'data-glyph': GLYPHS[value            ] ?? '★', onclick: () => pick(value) }, label);

  function refresh()       {
    // The three everyday games and the one chosen; the rest are one tap away.
    const shown = PRESET_IDS.filter((id) => allGames || POPULAR.includes(id) || id === selected);
    templates.replaceChildren(...shown.map((id) => template(id, t(PRESET_KEYS[id]))), ...myPresets().map((p) => template(`my:${p.id}`, p.name)),
      ...(allGames ? [] : [h('button', { class: 'btn more-games', type: 'button', onclick: () => { allGames = true; refresh(); } }, t('setup.moreGames'))]));
    rulesLine.textContent = describe(rules);
    stakeBox.hidden = rules.family !== 'hk';
    stakes.replaceChildren(...STAKES.map(([key, unit]) => {
      const on = rules.family === 'hk' && rules.unit === unit;
      return h('button', { class: on ? 'btn is-picked' : 'btn', type: 'button', 'aria-pressed': on ? 'true' : 'false', onclick: () => commit({ unit }) }, t(key));
    }));
    seatRows.forEach((row, i) => { row.hidden = i >= seatCount(rules); });
    rulesBox.replaceChildren(...[
      selected === 'custom' && h('p', { class: 'muted' }, t('preset.custom')),
      ...ruleFields(rules, { commit, reject: () => { say(t('setup.badValue'), true); refresh(); } }),
      field('mineName', t('setup.mineName'), nameBox),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => {
          const name = nameBox.value.trim();
          if (!name) { say(t('setup.mineNeedName'), true); return; }
          const id = makeId(now(), random);
          putPreset({ id, name, rules: structuredClone(rules) });
          selected = `my:${id}`; nameBox.value = ''; say(t('setup.mineSaved', { name })); refresh();
        } }, t('setup.saveMine')),
        selected.startsWith('my:') && h('button', { class: 'btn', type: 'button', onclick: (ev) => {
          // Two taps: the first turns the button into the confirmation.
          const b = ev.target                     ;
          if (!b.classList.contains('btn-danger')) { b.classList.add('btn-danger'); b.textContent = t('setup.deleteMineOk'); return; }
          deletePreset(selected.slice(3)); selected = selectedFor(rules); say(t('setup.mineDeleted')); refresh();
        } }, t('setup.deleteMine')))].filter((n)                   => !!n));
  }
  refresh();

  const start = h('button', { class: 'btn btn-primary', type: 'button', onclick: () => {
    const names = cleanNames(nameInputs.map((i) => i.value), defaults, seatCount(rules));
    if (rulesProblems(rules).length) { say(t('setup.errRules'), true); return; }
    const game = newGame(makeId(now(), random), names, rules);
    putGame(game);
    putLastSetup({ names: nameInputs.map((i, n) => names[n] ?? i.value), rules });
    location.hash = href('game', game.id);
  } }, t('setup.start'));

  return h('main', { class: 'page setup' },
    h('h1', {}, t('setup.title')),
    h('section', { class: 'section' }, h('h2', {}, t('setup.preset')), templates, stakeBox),
    h('section', { class: 'section' }, h('details', { class: 'details rules' }, h('summary', { class: 'btn' }, h('span', {}, t('setup.rules')), rulesLine), rulesBox)),
    h('section', { class: 'section' }, h('h2', {}, t('setup.players')), ...seatRows, draw),
    status,
    h('div', { class: 'actions' }, start));
}
