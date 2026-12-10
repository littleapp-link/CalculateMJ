// Device storage for games, my presets and the last setup: an in-memory copy is the truth for the session and is written through to localStorage.
import { loadGames, loadLastSetup, loadPresets, saveGames, saveLastSetup, savePresets, upsertGame,                                                 } from './core/store.js';
                                            
import { readKey, writeKey } from './prefs.js';
import { mergeById } from './core/backup.js';

let loaded                     = null;
let presets                    = null;
let writeOk = true;

const remember = (ok         )          => { writeOk = ok; return ok; };
const open = ()              => (loaded ??= loadGames(readKey('games')));

/** False once a write failed (private mode, full storage): the Table shows a warning (D-005 keeps data on the device). */
export const lastWriteOk = ()          => writeOk;
export const allGames = ()         => open().games;
export const storageNotes = ()                                       => ({ dropped: open().dropped, future: open().future });
export const getGame = (id        )                   => open().games.find((g) => g.id === id);

/** Saves a game; data written by a newer app is never overwritten. */
export function putGame(game      )          {
  const o = open();
  o.games = upsertGame(o.games, game);
  return o.future ? remember(false) : remember(writeKey('games', saveGames(o.games)));
}
export function deleteGame(id        )          {
  const o = open();
  o.games = o.games.filter((g) => g.id !== id);
  return o.future ? remember(false) : remember(writeKey('games', saveGames(o.games)));
}

export const myPresets = ()             => (presets ??= loadPresets(readKey('presets')));
export function putPreset(p          )          {
  presets = [...myPresets().filter((x) => x.id !== p.id), p];
  return remember(writeKey('presets', savePresets(presets)));
}
export function deletePreset(id        )          {
  presets = myPresets().filter((x) => x.id !== id);
  return remember(writeKey('presets', savePresets(presets)));
}

/** Writes an imported backup over the entries with the same ids. All or nothing: if either write fails, neither storage nor memory changes. */
export function restore(games        , mine            )          {
  const o = open();
  if (o.future) return false;
  const nextGames = mergeById(o.games, games);
  const nextPresets = mergeById(myPresets(), mine);
  const before = readKey('games');
  if (!writeKey('games', saveGames(nextGames))) return false;
  if (!writeKey('presets', savePresets(nextPresets))) { writeKey('games', before ?? saveGames(o.games)); return false; }
  o.games = nextGames;
  presets = nextPresets;
  return true;
}

// Another tab changed the saved data: read it again, so this tab never writes a stale list back.
globalThis.addEventListener?.('storage', () => { loaded = null; presets = null; });

export const lastSetup = ()                   => loadLastSetup(readKey('lastSetup'));
export const putLastSetup = (s           )          => remember(writeKey('lastSetup', saveLastSetup(s)));
