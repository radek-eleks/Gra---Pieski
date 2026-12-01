// The placeholder palette (C8). Grids hold indexes into this list; index 0 is
// transparent. U5 replaces the colours and adds the dim entries. A sprite module
// imports nothing, so the palette lives here and not in Constants.

export const PALETTE = Object.freeze([
  { token: 'transparent', hex: null },
  { token: 'field', hex: '#2f6b3a' },
  { token: 'dogBody', hex: '#c98b4a' },
  { token: 'dogDark', hex: '#5a3a1f' },
  { token: 'dogEye', hex: '#111111' },
  { token: 'stick', hex: '#8b5a2b' },
  { token: 'thrower', hex: '#6d7b8d' },
  { token: 'throwerDark', hex: '#3e4a59' },
  { token: 'homeRing', hex: '#e8c547' },
  { token: 'text', hex: '#f2f2f2' },
  { token: 'statusBar', hex: '#111111' },
]);

// The indexes, named so a grid row reads as intent rather than as numbers.
export const INDEX = Object.freeze({
  TRANSPARENT: 0,
  FIELD: 1,
  DOG_BODY: 2,
  DOG_DARK: 3,
  DOG_EYE: 4,
  STICK: 5,
  THROWER: 6,
  THROWER_DARK: 7,
  HOME_RING: 8,
  TEXT: 9,
  STATUS_BAR: 10,
});
