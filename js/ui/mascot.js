// A player's mascot: one of four animals from public/mascots.svg with a mood; decoration only, the name is always shown as text beside it.
import { h } from '../dom.js';

                                         
export const moodOf = (amount        )       => (amount > 0 ? 'happy' : amount < 0 ? 'sad' : 'n');

export function mascot(player        , mood       = 'n')              {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 64 64');
  for (const id of [`p${player % 4}`, `f-${mood}`]) {
    const use = document.createElementNS(NS, 'use');
    use.setAttribute('href', `mascots.svg#${id}`);
    svg.append(use);
  }
  return h('span', { class: 'avatar', 'data-player': player, 'data-mood': mood, 'aria-hidden': 'true' }, svg);
}
