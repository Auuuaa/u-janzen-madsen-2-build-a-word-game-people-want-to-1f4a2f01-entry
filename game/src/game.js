// Chainsmith's rules, as pure state: no DOM here, so the same code drives the live
// game and the screenshot autopilot. One game: 90 seconds, a 4x4 board, and a chain.
// Every word must start with the last letter of the word before it; each link in
// the chain raises the score multiplier, up to x5. Four chained words finish a
// level: +12 seconds and a fresh board.
import {
  GAME_SECONDS, GRID_SIZE, LETTER_VALUES, LEVEL_BONUS_SECONDS, LEVEL_GOAL,
  MAX_MULTIPLIER, MAX_WORD, MIN_WORD, SHUFFLES_PER_GAME,
} from './config.js';
import { dealGrid, findAllWords, neighbours } from './grid.js';
import { isWord } from './words.js';

export const PHASE_TITLE = 'title';
export const PHASE_PLAY = 'play';
export const PHASE_PAUSED = 'paused';
export const PHASE_OVER = 'over';

export function createGame(rng) {
  const state = {
    phase: PHASE_TITLE,
    letters: [],
    hiddenWords: [],
    selection: [],
    chain: [],
    chainLetter: null,
    score: 0,
    bestChain: 0,
    level: 1,
    levelProgress: 0,
    timeLeft: GAME_SECONDS,
    shufflesLeft: SHUFFLES_PER_GAME,
    wordsFound: 0,
    message: '',
    messageKind: '',
    lastPoints: 0,
    lastWord: '',
    startedAt: 0,
  };

  function deal() {
    const dealt = dealGrid(rng);
    state.letters = dealt.letters;
    state.hiddenWords = dealt.words;
  }

  function wordOfSelection() {
    return state.selection.map((i) => state.letters[i]).join('');
  }

  function resetChain() {
    state.chain = [];
    state.chainLetter = null;
  }

  function startGame() {
    state.phase = PHASE_PLAY;
    state.score = 0;
    state.bestChain = 0;
    state.level = 1;
    state.levelProgress = 0;
    state.timeLeft = GAME_SECONDS;
    state.shufflesLeft = SHUFFLES_PER_GAME;
    state.wordsFound = 0;
    state.selection = [];
    state.lastPoints = 0;
    state.lastWord = '';
    resetChain();
    deal();
    state.message = 'Find any word to start the chain!';
    state.messageKind = 'info';
  }

  function flash(message, kind) {
    state.message = message;
    state.messageKind = kind;
  }

  /** Add tile `index` to the word being built, if it is a legal next tile. */
  function selectTile(index) {
    if (state.phase !== PHASE_PLAY) return false;
    const last = state.selection[state.selection.length - 1];
    if (last === index) {
      state.selection.pop();
      return true;
    }
    if (state.selection.includes(index)) return false;
    if (state.selection.length >= MAX_WORD) return false;
    if (state.selection.length > 0 && !neighbours(last).includes(index)) return false;
    state.selection.push(index);
    return true;
  }

  function clearSelection() {
    state.selection = [];
  }

  /** Score one word: letter values, plus a length bonus, times the chain multiplier. */
  function scoreWord(word) {
    const letters = [...word].reduce((sum, ch) => sum + (LETTER_VALUES[ch] || 1), 0);
    const lengthBonus = (word.length - MIN_WORD) * 2;
    const multiplier = Math.min(state.chain.length + 1, MAX_MULTIPLIER);
    return (letters + lengthBonus) * multiplier;
  }

  /** The word the player just built: accept it, or say why not. */
  function submitWord() {
    if (state.phase !== PHASE_PLAY) return null;
    const word = wordOfSelection();
    if (word.length < MIN_WORD) {
      flash(`"${word || '…'}" is too short — words need ${MIN_WORD} letters or more.`, 'bad');
      return null;
    }
    if (state.chainLetter && word[0] !== state.chainLetter) {
      flash(`The chain needs a word starting with ${state.chainLetter} — "${word}" starts with ${word[0]}.`, 'bad');
      return null;
    }
    if (state.chain.includes(word)) {
      flash(`"${word}" is already in your chain — find a fresh word.`, 'bad');
      return null;
    }
    if (!isWord(word)) {
      flash(`"${word}" is not in the word list. Try another.`, 'bad');
      return null;
    }
    const points = scoreWord(word);
    state.score += points;
    state.lastPoints = points;
    state.lastWord = word;
    state.chain.push(word);
    state.wordsFound += 1;
    state.bestChain = Math.max(state.bestChain, state.chain.length);
    state.levelProgress += 1;
    state.selection = [];
    if (state.levelProgress >= LEVEL_GOAL) {
      state.level += 1;
      state.levelProgress = 0;
      state.timeLeft += LEVEL_BONUS_SECONDS;
      resetChain();
      deal();
      flash(`LEVEL ${state.level}! +${LEVEL_BONUS_SECONDS}s and a fresh board — chain starts over.`, 'good');
    } else {
      // The spark rule: if the board holds no word starting with the letter this
      // word ends on, the chain sparks — any word may start the next link, so a
      // dead board never ends a good chain through no fault of the player.
      const nextLetter = word[word.length - 1];
      const hasContinuation = state.hiddenWords.some((w) => w[0] === nextLetter.toLowerCase());
      const mult = Math.min(state.chain.length, MAX_MULTIPLIER);
      if (hasContinuation) {
        state.chainLetter = nextLetter;
        flash(`"${word}" +${points} — chain x${mult}! Next word starts with ${nextLetter}.`, 'good');
      } else {
        state.chainLetter = null;
        flash(`"${word}" +${points} — chain sparked! No word starts with ${nextLetter}, so any word starts the next link.`, 'good');
      }
    }
    return { word, points };
  }

  /** Fresh letters on the same board; the chain letter you owe stays the same. */
  function shuffleBoard() {
    if (state.phase !== PHASE_PLAY || state.shufflesLeft <= 0) return false;
    state.shufflesLeft -= 1;
    state.selection = [];
    deal();
    if (state.chainLetter && !state.hiddenWords.some((w) => w[0] === state.chainLetter.toLowerCase())) {
      const owed = state.chainLetter;
      state.chainLetter = null;
      flash(`Board shuffled (${state.shufflesLeft} left) — and the chain sparked! No word starts with ${owed}, so any word starts the next link.`, 'good');
    } else {
      const need = state.chainLetter ? ` — still needs a word starting with ${state.chainLetter}` : '';
      flash(`Board shuffled (${state.shufflesLeft} left)${need}.`, 'info');
    }
    return true;
  }

  /** Give up the multiplier to start a fresh chain from any letter. */
  function breakChain() {
    if (state.phase !== PHASE_PLAY || state.chain.length === 0) return false;
    resetChain();
    state.selection = [];
    flash('Chain broken — multiplier back to x1. Any word starts a new chain.', 'info');
    return true;
  }

  /** Advance the clock; the game ends when it runs out. Returns true on game over. */
  function tick(seconds) {
    if (state.phase !== PHASE_PLAY) return false;
    state.timeLeft -= seconds;
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      state.phase = PHASE_OVER;
      state.selection = [];
      return true;
    }
    return false;
  }

  function pause() {
    if (state.phase === PHASE_PLAY) state.phase = PHASE_PAUSED;
  }

  function resume() {
    if (state.phase === PHASE_PAUSED) state.phase = PHASE_PLAY;
  }

  function toTitle() {
    state.phase = PHASE_TITLE;
    state.selection = [];
    deal();
  }

  // A board behind the title screen, so it never opens on an empty grid.
  deal();
  return {
    state,
    startGame,
    selectTile,
    clearSelection,
    submitWord,
    shuffleBoard,
    breakChain,
    tick,
    pause,
    resume,
    toTitle,
    wordOfSelection,
    hiddenWordCount: () => state.hiddenWords.length,
    wordsStartingWith: (letter) => findAllWords(state.letters).filter((w) => w[0] === letter),
  };
}
