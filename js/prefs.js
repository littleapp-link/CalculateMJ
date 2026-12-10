// Per-device preferences in localStorage (key prefix 'calculatemj.'). Wrapped in try/catch: storage can throw (private mode, quota).
import { ENGLISH_READY,           } from './i18n/index.js';

const KEY = 'calculatemj.';
const get = (k        )                => { try { return localStorage.getItem(KEY + k); } catch { return null; } };
const set = (k        , v        )       => { try { localStorage.setItem(KEY + k, v); } catch { /* ignore */ } };

/** Raw string under `calculatemj.<key>`, or null when missing or storage is blocked. */
export const readKey = get;
/** Writes a raw string; false when storage is blocked or full, so the caller can tell the person. */
export function writeKey(k        , v        )          { try { localStorage.setItem(KEY + k, v); return true; } catch { return false; } }

/** Saved language, else zh-HK; a non-Chinese browser gets English only once English is ready (D-014). */
export function savedLang()       {
  const l = get('lang');
  if (l === 'en' || l === 'zh-HK') return l;
  return ENGLISH_READY && !/^zh/i.test(navigator.language) ? 'en' : 'zh-HK';
}
                                              
export const savedTheme = ()        => { const v = get('theme'); return v === 'light' || v === 'dark' ? v : 'auto'; };
/** Sets data-theme on <html> (tokens.css) and remembers the choice. */
export function applyTheme(theme       )       {
  if (theme === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = theme;
  set('theme', theme);
}
export const saveLang = (lang      )       => set('lang', lang);

/** Win sound: on unless turned off on this device. */
export const soundOn = ()          => { try { return localStorage.getItem('calculatemj.sound') !== 'off'; } catch { return true; } };
export const setSound = (on         )       => { try { localStorage.setItem('calculatemj.sound', on ? 'on' : 'off'); } catch { /* private mode: keep the default */ } };
