// Chainsmith tuning: every number and colour the game uses, in one place.
// The board is a 4x4 grid of letter tiles; the player chains words together,
// each new word starting with the last letter of the one before it.
export const GRID_SIZE = 4;
export const MIN_WORD = 3;
export const MAX_WORD = 7;
export const GAME_SECONDS = 90;
export const LEVEL_GOAL = 4; // chained words that finish a level
export const LEVEL_BONUS_SECONDS = 12;
export const SHUFFLES_PER_GAME = 3;
export const MAX_MULTIPLIER = 5;
export const BEST_KEY = 'chainsmith.best';
export const BEST_CHAIN_KEY = 'chainsmith.bestChain';

/** Scrabble-style letter values: rare letters pay more. */
export const LETTER_VALUES = {
  A: 1, B: 3, C: 3, D: 2, E: 1, F: 4, G: 2, H: 4, I: 1, J: 8, K: 5, L: 1,
  M: 3, N: 1, O: 1, P: 3, Q: 10, R: 1, S: 1, T: 1, U: 1, V: 4, W: 4, X: 8,
  Y: 4, Z: 10,
};

/** How often each letter appears when a fresh grid is dealt. */
export const LETTER_BAG =
  'AAAAAAAAABBCCDDDDEEEEEEEEEEEEFFGGGHHIIIIIIIIIJKLLLLMMNNNNNNOOOOOOOOPPQRRRRRRSSSSTTTTTTUUUUVVWWXYYZ';

export const PALETTE = {
  backdrop: '#14161f',
  panel: '#1e2230',
  panelEdge: '#2e3448',
  tile: '#262c3f',
  tileEdge: '#3a415c',
  tileHot: '#3a2f14',
  tileHotEdge: '#c9a227',
  selected: '#2f6f4f',
  selectedEdge: '#57c785',
  text: '#f2f4f8',
  muted: '#9aa3b5',
  accent: '#f2c94c',
  good: '#57c785',
  bad: '#e5534b',
  chain: '#7cc7ff',
};
