// JSON backup of games and my templates: strict import (any bad entry rejects the whole file, so nothing is half-restored) and merge by id.
import { STORE_VERSION, loadGames, loadPresets, savePresets,               } from './store.js';
                                       

export const BACKUP_APP = 'calculatemj';
export const MAX_BACKUP_CHARS = 5_000_000;

export const makeBackup = (games        , presets            )         => JSON.stringify({ app: BACKUP_APP, version: STORE_VERSION, games, presets });

                                                                                                        

const repeats = (list                  )          => new Set(list.map((x) => x.id)).size !== list.length;

export function parseBackup(text        )         {
  if (text.length > MAX_BACKUP_CHARS) return { error: 'format' };
  let raw         ;
  try { raw = JSON.parse(text); } catch { return { error: 'format' }; }
  const o = raw                                                                                   ;
  if (!o || o.app !== BACKUP_APP || typeof o.version !== 'number' || !Array.isArray(o.games) || !Array.isArray(o.presets)) return { error: 'format' };
  if (o.version > STORE_VERSION) return { error: 'newer' };
  let games, presets;
  try {
    games = loadGames(JSON.stringify({ version: o.version, games: o.games }));
    presets = loadPresets(savePresets(o.presets              ));
  } catch { return { error: 'damaged' }; }
  if (games.dropped > 0 || presets.length !== o.presets.length || repeats(games.games) || repeats(presets)) return { error: 'damaged' };
  return { games: games.games, presets };
}

/** Games on this device that an import would change: same id, different content. */
export const replacedBy = (current        , incoming        )         =>
  current.filter((c) => incoming.some((i) => i.id === c.id && JSON.stringify(i) !== JSON.stringify(c)));

/** Imported entries replace ones with the same id; everything else on the device stays. */
export const mergeById =                           (current     , incoming     )      => [...incoming, ...current.filter((c) => !incoming.some((i) => i.id === c.id))];

