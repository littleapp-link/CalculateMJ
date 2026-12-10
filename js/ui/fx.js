// Win celebration: a short banner with the winner's mascot and falling tiles. It never takes a tap and removes itself.
import { h } from '../dom.js';
import { soundOn } from '../prefs.js';
import { mascot } from './mascot.js';

export function celebrate(shout        , value        , player        , name        , gain        , big         )       {
  document.querySelector('.fx')?.remove();
  const bits = Array.from({ length: big ? 24 : 14 }, (_, i) => {
    const bit = h('i', {}, ['🀄', '💰', '⭐', '🪙'][i % 4] );
    bit.style.setProperty('--x', `${(i * 37) % 100}%`);
    bit.style.setProperty('--d', `${(i % 7) * 70}ms`);
    return bit;
  });
  const box = h('div', { class: big ? 'fx is-big' : 'fx', 'aria-hidden': 'true' }, ...bits,
    h('div', { class: 'fx-card' }, h('b', { class: 'fx-shout' }, shout), h('span', { class: 'fx-value' }, value), mascot(player, 'happy'), h('span', {}, name), h('b', { class: 'fx-gain' }, gain)));
  document.body.append(box);
  navigator.vibrate?.(big ? [40, 60, 40, 60, 80] : 40);
  if (soundOn()) chime(big);
  setTimeout(() => box.remove(), big ? 2200 : 1500);
}

/** A rising run of notes made on the spot (no sound files). */
function chime(big         )       {
  try {
    const audio = new AudioContext();
    const notes = big ? [523, 659, 784, 1047, 1319, 1568] : [659, 880, 1319];
    notes.forEach((hz, i) => {
      const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * 0.09;
      osc.type = 'triangle';
      osc.frequency.value = hz;
      gain.gain.setValueAtTime(0.18, at);
      gain.gain.exponentialRampToValueAtTime(0.001, at + 0.25);
      osc.connect(gain).connect(audio.destination);
      osc.start(at);
      osc.stop(at + 0.26);
    });
    setTimeout(() => void audio.close(), 1200);
  } catch { /* no audio: the picture is enough */ }
}
