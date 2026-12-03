// The letter board: a seeded shuffle that always deals a playable grid, plus the
// solver that proves it. A grid is playable when it hides at least ten words that
// start from at least ten different letters, so a chain never dead-ends at once.
import { GRID_SIZE, LETTER_BAG, MAX_WORD } from './config.js';
import { WORDS, WORD_SET } from './words.js';

/** A tiny deterministic generator: the same seed always deals the same board. */
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

/** The 8 neighbours (with diagonals) of cell `index` on the square board. */
export function neighbours(index) {
  const row = Math.floor(index / GRID_SIZE);
  const col = index % GRID_SIZE;
  const out = [];
  for (let dr = -1; dr <= 1; dr += 1) {
    for (let dc = -1; dc <= 1; dc += 1) {
      if (dr === 0 && dc === 0) continue;
      const r = row + dr;
      const c = col + dc;
      if (r >= 0 && r < GRID_SIZE && c >= 0 && c < GRID_SIZE) out.push(r * GRID_SIZE + c);
    }
  }
  return out;
}

/** Every prefix of every word: the solver prunes a walk the moment it stops being a prefix. */
const PREFIXES = new Set();
for (const word of WORDS) {
  for (let cut = 1; cut <= word.length; cut += 1) PREFIXES.add(word.slice(0, cut));
}

/** Every word the board hides: depth-first walks over adjacent, unreused tiles. */
export function findAllWords(letters) {
  const found = new Set();
  const path = [];
  const used = new Array(letters.length).fill(false);
  // The board's letters are uppercase; the word list is lowercase, so the walk
  // spells in lowercase and the found words come back lowercase.
  function walk(index, text) {
    if (text.length >= 3 && WORD_SET.has(text)) found.add(text);
    if (text.length >= MAX_WORD || !PREFIXES.has(text)) return;
    for (const next of neighbours(index)) {
      if (used[next]) continue;
      used[next] = true;
      path.push(next);
      walk(next, text + letters[next].toLowerCase());
      path.pop();
      used[next] = false;
    }
  }
  for (let start = 0; start < letters.length; start += 1) {
    used[start] = true;
    walk(start, letters[start].toLowerCase());
    used[start] = false;
  }
  return [...found];
}

/** One random letter from the weighted bag. */
function drawLetter(rng) {
  return LETTER_BAG[Math.floor(rng() * LETTER_BAG.length)];
}

/**
 * Deal a board that hides enough words from enough starting letters. The chain
 * rule means the next word must start with a letter the player did not choose,
 * so a board should hide words starting with the letters words most often end
 * on (E, S, T, R, N); the spark rule in game.js covers the rest, so a dead
 * board never ends a good chain. The caller passes its own rng, so a screenshot
 * seed and a live game never share a board.
 */
const CHAIN_LETTERS = ['e', 's', 't', 'r', 'n'];
export function dealGrid(rng) {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const letters = [];
    for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) letters.push(drawLetter(rng));
    const words = findAllWords(letters);
    const starts = new Set(words.map((w) => w[0]));
    const coversChain = CHAIN_LETTERS.every((letter) => starts.has(letter));
    if (words.length >= 12 && starts.size >= 10 && coversChain) return { letters, words };
  }
  // Extremely unlikely fallback: a hand-built board known to hide plenty of words
  // from many starting letters (CATS / READ / LION / YETS).
  const letters = ['C', 'A', 'T', 'S', 'R', 'E', 'A', 'D', 'L', 'I', 'O', 'N', 'Y', 'E', 'T', 'S'];
  return { letters, words: findAllWords(letters) };
}

/** The tiles of one word, in order, as a path a finger could trace on the board. */
export function traceWord(letters, word) {
  const used = new Array(letters.length).fill(false);
  const path = [];
  function walk(index, depth) {
    if (depth === word.length) return true;
    for (const next of depth === 0 ? [index] : neighbours(path[path.length - 1])) {
      if (used[next] || letters[next].toLowerCase() !== word[depth]) continue;
      used[next] = true;
      path.push(next);
      if (walk(next, depth + 1)) return true;
      path.pop();
      used[next] = false;
    }
    return false;
  }
  for (let start = 0; start < letters.length; start += 1) {
    if (letters[start].toLowerCase() !== word[0]) continue;
    used[start] = true;
    path.push(start);
    if (walk(start, 1)) return path;
    path.pop();
    used[start] = false;
  }
  return null;
}
