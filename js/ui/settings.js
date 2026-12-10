// Settings #/settings: theme, and JSON backup export / import (a bad file changes nothing).
import { h } from '../dom.js';
import { t,          } from '../i18n/index.js';
import { MAX_BACKUP_CHARS, makeBackup, parseBackup, replacedBy } from '../core/backup.js';
                                                 
                                             
import { applyTheme, savedTheme,            } from '../prefs.js';
import { allGames, myPresets, restore } from '../storage.js';
import { field, select } from './rulefields.js';
import { download } from './share.js';

const ERRORS = { format: 'settings.badFile', newer: 'settings.newer', damaged: 'settings.damaged' }                                       ;

export function settingsPage()              {
  const status = h('p', { class: 'status', role: 'status', 'aria-live': 'polite' });
  const say = (msg        , error = false)       => { status.textContent = msg; status.className = error ? 'status is-error' : 'status'; };
  const picker = h('input', { id: 'backupFile', type: 'file', accept: 'application/json,.json', hidden: true, onchange: async () => {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    const parsed = file.size > MAX_BACKUP_CHARS ? { error: 'format'          } : parseBackup(await file.text().catch(() => ''));
    if ('error' in parsed) { say(t(ERRORS[parsed.error]), true); return; }
    const replaced = replacedBy(allGames(), parsed.games);
    if (!replaced.length) { apply(parsed.games, parsed.presets); return; }
    say('');
    confirm.replaceChildren(
      h('p', { class: 'status is-error' }, t('settings.replace', { names: replaced.map((g) => g.players.map((p) => p.name).join('、')).join('；') })),
      h('div', { class: 'row' },
        h('button', { class: 'btn btn-danger', type: 'button', onclick: () => apply(parsed.games, parsed.presets) }, t('settings.replaceOk')),
        h('button', { class: 'btn', type: 'button', onclick: () => confirm.replaceChildren() }, t('table.cancel'))));
  } });
  const confirm = h('div', {});
  function apply(games        , presets            )       {
    confirm.replaceChildren();
    if (!restore(games, presets)) { say(t('table.saveFailed'), true); return; }
    say(t('settings.imported', { games: games.length, presets: presets.length }));
  }
  return h('main', { class: 'page' },
    h('h1', {}, t('settings.title')),
    field('theme', t('settings.theme'), select('theme', [['auto', t('settings.themeAuto')], ['light', t('settings.themeLight')], ['dark', t('settings.themeDark')]], savedTheme(), (v) => applyTheme(v         ))),
    h('section', { class: 'section' }, h('h2', {}, t('settings.backup')), h('p', { class: 'muted' }, t('settings.backupNote')),
      h('div', { class: 'row' },
        h('button', { class: 'btn', type: 'button', onclick: () => download(new Blob([makeBackup(allGames(), myPresets())], { type: 'application/json' }), 'calculatemj-backup.json') }, t('settings.export')),
        h('button', { class: 'btn', type: 'button', onclick: () => picker.click() }, t('settings.import'))),
      picker, confirm, status));
}
