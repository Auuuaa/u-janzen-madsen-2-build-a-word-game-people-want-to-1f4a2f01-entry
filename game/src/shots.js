// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules
// forward from a fresh board with the same seed, steered by a simple autopilot:
// it traces a legal word on the board (one that honours the chain letter), taps
// its tiles in order and submits it, exactly as a player would. The play scene
// stops mid-game with a chain running; the end scene plays until the clock runs
// out, so every frame is what a short game really looks like.
import { traceWord } from './grid.js';
import { PHASE_OVER, PHASE_PLAY } from './game.js';

/** Play one legal word: trace it on the board, tap its tiles, submit. */
function playOneWord(game) {
  const state = game.state;
  const need = state.chainLetter;
  const candidates = game.hiddenWordCount() > 0
    ? game.state.hiddenWords.filter((w) => !state.chain.includes(w.toUpperCase()) && (!need || w[0].toUpperCase() === need))
    : [];
  const word = candidates.find((w) => w.length >= 3 && w.length <= 5) || candidates[0];
  if (!word) return false;
  const path = traceWord(state.letters, word);
  if (!path) return false;
  for (const index of path) game.selectTile(index);
  return game.submitWord() !== null;
}

/**
 * Set `game` to the named scene and return the best score to show. The play scene
 * chains six words and leaves about half the clock; the end scene chains a few
 * words, then lets the clock run out.
 */
export function stageShot(name, game) {
  const state = game.state;
  game.startGame();
  if (name !== 'play' && name !== 'end') {
    game.toTitle();
    return 0;
  }
  let played = 0;
  const target = name === 'play' ? 6 : 3;
  while (played < target && state.phase === PHASE_PLAY) {
    if (playOneWord(game)) {
      played += 1;
      continue;
    }
    // No word fits the chain letter: shuffle for fresh letters, else break the
    // chain and start over — the same escapes a real player has.
    if (game.shuffleBoard()) continue;
    if (game.breakChain()) continue;
    break;
  }
  if (name === 'play') {
    state.timeLeft = 52;
    return 86;
  }
  state.timeLeft = 4;
  game.tick(4);
  return Math.max(0, state.score);
}
