// Money display: integer cents to dollar text ("12.5", "-8", "+3.25"), never floating-point arithmetic.
export function dollars(cents        )         {
  const abs = Math.abs(Math.round(cents));
  const frac = String(abs % 100).padStart(2, '0').replace(/0+$/, '');
  return `${cents < 0 && abs > 0 ? '-' : ''}${Math.floor(abs / 100)}${frac ? `.${frac}` : ''}`;
}

/** Like dollars() but a positive amount gets a plus sign, zero has none. */
export const signed = (cents        )         => (cents > 0 ? `+${dollars(cents)}` : dollars(cents));
