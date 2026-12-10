// Pure storage logic (D-016): versioned JSON for saved games, saved presets and the last setup, with a migration hook; tolerant of garbage.
import { gameProblems } from './replay.js';
import { rulesProblems,            } from './rules.js';
                                       

export const STORE_VERSION = 1;
export const MAX_NAME = 8;

/** Old shape -> next shape. Add an entry when STORE_VERSION goes up; keyed by the version it upgrades from. */
const MIGRATIONS                                                                            = {};

                                                                                                                                                                                                

const parse = (json               )          => { try { return json ? JSON.parse(json) : null; } catch { return null; } };
const isObj = (x         )                               => x !== null && typeof x === 'object' && !Array.isArray(x);

/** Reads the saved games; upgrades old versions, drops games that fail `gameProblems`, never throws. */
export function loadGames(json               )              {
  let raw = parse(json);
  if (!isObj(raw)) return { games: [], dropped: 0, future: false };
  let version = typeof raw.version === 'number' ? raw.version : 0;
  if (version > STORE_VERSION) return { games: [], dropped: 0, future: true };
  while (version < STORE_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) break;
    raw = step(raw                           );
    version += 1;
  }
  const list = Array.isArray((raw                           ).games) ? ((raw                           ).games             ) : [];
  const games = list.filter((g)            => isObj(g) && typeof g.id === 'string' && gameProblems(g                   ).length === 0);
  return { games, dropped: list.length - games.length, future: false };
}

export const saveGames = (games        )         => JSON.stringify({ version: STORE_VERSION, games });

/** Insert or replace a game by id, newest first. */
export const upsertGame = (games        , game      )         => [game, ...games.filter((g) => g.id !== game.id)];

                                                                    

export function loadPresets(json               )             {
  const raw = parse(json);
  const list = isObj(raw) && Array.isArray(raw.presets) ? (raw.presets             ) : [];
  return list.filter((p)                => isObj(p) && typeof p.id === 'string' && typeof p.name === 'string' && p.name.trim() !== '' && isObj(p.rules) && rulesProblems(p.rules                    ).length === 0);
}
export const savePresets = (presets            )         => JSON.stringify({ version: STORE_VERSION, presets });

                                                            

export function loadLastSetup(json               )                   {
  const raw = parse(json);
  if (!isObj(raw) || !Array.isArray(raw.names) || raw.names.length !== 4 || !raw.names.every((n) => typeof n === 'string') || !isObj(raw.rules)) return null;
  return rulesProblems(raw.rules                    ).length === 0 ? { names: raw.names            , rules: raw.rules                     } : null;
}
export const saveLastSetup = (s           )         => JSON.stringify(s);

/** Short unique id from the clock and a random source (both passed in so tests are exact). */
export const makeId = (now        , random              )         => now.toString(36) + Math.floor(random() * 36 ** 3).toString(36).padStart(3, '0');

/** Fisher-Yates shuffle with an injected random source: draws seats 東南西北 by position. */
export function shuffle   (items              , random              )      {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [a[i], a[j]] = [a[j] , a[i] ];
  }
  return a;
}

/** One trimmed name per seat: empty ones take the fallback, long ones are cut, repeats get a number so settlement stays readable. */
export function cleanNames(raw                   , fallback                   , count = 4)           {
  const seen = new Map                ();
  return Array.from({ length: count }, (_, i) => {
    const base = Array.from((raw[i] ?? '').trim()).slice(0, MAX_NAME).join('') || fallback[i] || `${i + 1}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    return n === 1 ? base : `${base}${n}`;
  });
}

export const newGame = (id        , names                   , rules       )       =>
  ({ id, rules: structuredClone(rules), players: names.map((name) => ({ name })), events: [] });
