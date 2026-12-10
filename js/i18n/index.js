// i18n core: t() with {placeholders}; zh-HK is built in and is the fallback, English is an optional lazy chunk (D-014).
import { zhHK,          } from './zh-HK.js';

                                  
                    
export const LANGS                  = ['zh-HK', 'en'];

/** v1 is zh-HK only: set to true once en.ts is complete to show the language toggle and honour a saved 'en'. */
export const ENGLISH_READY = false;

const dicts                                             = { 'zh-HK': zhHK, en: {} };
let enLoaded = false;
let current       = 'zh-HK';

/** Selects a language; en.ts loads once, on demand. zh-HK is always present, so t() never shows a raw key. */
export async function setLang(lang      )                {
  if (lang === 'en' && !enLoaded) { dicts.en = (await import('./en.js')).en; enLoaded = true; }
  current = lang;
}
export const getLang = ()       => current;

/** Translate `key`; a key missing from the chosen language falls back to zh-HK. `{name}` placeholders are filled from params, unknown ones are left as-is. Never glue two t() results into a sentence. */
export function t(key     , params                                  = {}, lang       = current)         {
  return (dicts[lang][key] ?? zhHK[key]).replace(/\{(\w+)\}/g, (m, name        ) => (name in params ? String(params[name]) : m));
}
