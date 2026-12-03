// Chainsmith's renderer: the game state is plain data, this file is the only one
// that touches the DOM. It builds the 4x4 board once, then repaints it from the
// state every frame: tiles, chain, clock, score, messages and the three screens.
import { GRID_SIZE, LEVEL_GOAL, MAX_MULTIPLIER } from './config.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE } from './game.js';

function el(id) {
  return document.getElementById(id);
}

export function createRenderer(game) {
  const state = game.state;
  const board = el('board');
  const tiles = [];
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const tile = document.createElement('button');
    tile.type = 'button';
    tile.className = 'tile';
    tile.dataset.index = String(i);
    // No click handler here: input.js selects tiles on mousedown (and drag), so
    // a click must add a tile exactly once — a click listener as well would add
    // it and then take it straight back again.
    board.appendChild(tile);
    tiles.push(tile);
  }

  function drawTiles() {
    const chainLetter = state.chainLetter;
    for (let i = 0; i < tiles.length; i += 1) {
      const tile = tiles[i];
      tile.textContent = state.letters[i] || '';
      const order = state.selection.indexOf(i);
      tile.classList.toggle('selected', order !== -1);
      tile.classList.toggle('hot', chainLetter !== null && state.letters[i] === chainLetter && order === -1);
      tile.setAttribute('aria-label', `Tile ${state.letters[i] || ''}${order !== -1 ? `, letter ${order + 1} of your word` : ''}`);
      const badge = tile.querySelector('.order');
      if (order !== -1) {
        if (!badge) {
          const span = document.createElement('span');
          span.className = 'order';
          span.textContent = String(order + 1);
          tile.appendChild(span);
        } else badge.textContent = String(order + 1);
      } else if (badge) badge.remove();
    }
  }

  function drawHud(best) {
    el('score').textContent = String(state.score);
    el('best').textContent = String(best);
    el('level').textContent = String(state.level);
    const seconds = Math.ceil(state.timeLeft);
    el('clock').textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    el('clock').classList.toggle('urgent', state.timeLeft <= 10 && state.phase === PHASE_PLAY);
    el('timebar').style.width = `${Math.max(0, (state.timeLeft / 90) * 100)}%`;
    el('levelDots').textContent = '●'.repeat(state.levelProgress) + '○'.repeat(LEVEL_GOAL - state.levelProgress);
    const mult = Math.min(Math.max(state.chain.length, 1), MAX_MULTIPLIER);
    el('mult').textContent = `x${state.phase === PHASE_PLAY ? mult : 1}`;
    el('chainLetter').textContent = state.chainLetter ? `→ ${state.chainLetter}` : '—';
    const hint = el('chainHint');
    hint.textContent = state.chainLetter ? `Next word starts with ${state.chainLetter}` : 'Any word starts the chain';
    hint.classList.toggle('hot-text', state.chainLetter !== null);
  }

  function drawSide() {
    el('currentWord').textContent = game.wordOfSelection() || '—';
    el('currentWord').classList.toggle('empty', state.selection.length === 0);
    const message = el('message');
    message.textContent = state.message;
    message.className = `message ${state.messageKind}`;
    el('chainList').textContent = state.chain.length === 0
      ? 'No words yet — find one to light the chain.'
      : state.chain.join('  →  ');
    el('wordsFound').textContent = String(state.wordsFound);
    el('bestChain').textContent = String(state.bestChain);
    el('btnShuffle').textContent = `Shuffle (${state.shufflesLeft})`;
    el('btnShuffle').disabled = state.shufflesLeft <= 0 || state.phase !== PHASE_PLAY;
    el('btnBreak').disabled = state.chain.length === 0 || state.phase !== PHASE_PLAY;
    el('btnSubmit').disabled = state.selection.length === 0 || state.phase !== PHASE_PLAY;
    el('btnClear').disabled = state.selection.length === 0 || state.phase !== PHASE_PLAY;
    el('btnPause').disabled = state.phase !== PHASE_PLAY && state.phase !== PHASE_PAUSED;
  }

  function drawScreens(best) {
    el('screenTitle').classList.toggle('hidden', state.phase !== PHASE_TITLE);
    el('screenPaused').classList.toggle('hidden', state.phase !== PHASE_PAUSED);
    el('screenOver').classList.toggle('hidden', state.phase !== PHASE_OVER);
    if (state.phase === PHASE_OVER) {
      el('finalScore').textContent = String(state.score);
      el('finalBest').textContent = String(Math.max(best, state.score));
      el('finalWords').textContent = String(state.wordsFound);
      el('finalChain').textContent = String(state.bestChain);
      el('finalList').textContent = state.chain.length === 0
        ? 'No words this time — the board is waiting.'
        : state.chain.join('  →  ');
      el('overTitle').textContent = state.score >= best && state.score > 0 ? 'New best score!' : 'Time up!';
    }
  }

  function draw(best) {
    drawTiles();
    drawHud(best);
    drawSide();
    drawScreens(best);
  }

  return { draw };
}
