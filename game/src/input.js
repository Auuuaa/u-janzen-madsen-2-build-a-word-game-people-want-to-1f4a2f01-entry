// Chainsmith's input: mouse, touch drag and keyboard, all feeding the same game
// functions. Click a tile to add it, click the last tile again to take it back,
// drag across tiles to spell fast. Keyboard: arrows move the focus, Space adds the
// focused tile, Backspace takes the last letter back, Enter submits, Esc clears.
import { GRID_SIZE } from './config.js';
import { PHASE_OVER, PHASE_PAUSED, PHASE_PLAY, PHASE_TITLE } from './game.js';

export function createInput(game, renderer, hooks) {
  const state = game.state;
  let focus = 0;
  let dragging = false;

  function focusTile(index) {
    focus = Math.max(0, Math.min(GRID_SIZE * GRID_SIZE - 1, index));
    const tile = document.querySelector(`.tile[data-index="${focus}"]`);
    if (tile) tile.focus();
  }

  function onKey(event) {
    const phase = state.phase;
    if (event.key === ' ' && (phase === PHASE_TITLE || phase === PHASE_OVER)) {
      event.preventDefault();
      hooks.start();
      return;
    }
    if (phase === PHASE_TITLE || phase === PHASE_OVER) return;
    if (event.key === 'p' || event.key === 'P' || event.key === 'Escape') {
      if (event.key === 'Escape' && phase === PHASE_PLAY && state.selection.length > 0) {
        game.clearSelection();
        return;
      }
      if (phase === PHASE_PLAY) game.pause();
      else if (phase === PHASE_PAUSED) game.resume();
      return;
    }
    if (phase !== PHASE_PLAY) return;
    const row = Math.floor(focus / GRID_SIZE);
    const col = focus % GRID_SIZE;
    if (event.key === 'ArrowLeft' && col > 0) { focusTile(focus - 1); event.preventDefault(); }
    else if (event.key === 'ArrowRight' && col < GRID_SIZE - 1) { focusTile(focus + 1); event.preventDefault(); }
    else if (event.key === 'ArrowUp' && row > 0) { focusTile(focus - GRID_SIZE); event.preventDefault(); }
    else if (event.key === 'ArrowDown' && row < GRID_SIZE - 1) { focusTile(focus + GRID_SIZE); event.preventDefault(); }
    else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      if (event.key === ' ') game.selectTile(focus);
      else game.submitWord();
    } else if (event.key === 'Backspace') {
      event.preventDefault();
      if (state.selection.length > 0) state.selection.pop();
    }
  }

  function bindDrag() {
    const board = document.getElementById('board');
    board.addEventListener('mousedown', (event) => {
      if (state.phase !== PHASE_PLAY) return;
      const tile = event.target.closest('.tile');
      if (!tile) return;
      dragging = true;
      game.selectTile(Number(tile.dataset.index));
    });
    board.addEventListener('mouseover', (event) => {
      if (!dragging || state.phase !== PHASE_PLAY) return;
      const tile = event.target.closest('.tile');
      if (tile) game.selectTile(Number(tile.dataset.index));
    });
    document.addEventListener('mouseup', () => { dragging = false; });
    board.addEventListener('touchstart', (event) => {
      if (state.phase !== PHASE_PLAY) return;
      const tile = event.target.closest('.tile');
      if (!tile) return;
      dragging = true;
      game.selectTile(Number(tile.dataset.index));
      event.preventDefault();
    }, { passive: false });
    board.addEventListener('touchmove', (event) => {
      if (!dragging) return;
      const touch = event.touches[0];
      const target = document.elementFromPoint(touch.clientX, touch.clientY);
      const tile = target && target.closest ? target.closest('.tile') : null;
      if (tile) game.selectTile(Number(tile.dataset.index));
      event.preventDefault();
    }, { passive: false });
    board.addEventListener('touchend', () => { dragging = false; });
  }

  function bindButtons() {
    document.getElementById('btnStart').addEventListener('click', hooks.start);
    document.getElementById('btnAgain').addEventListener('click', hooks.start);
    document.getElementById('btnSubmit').addEventListener('click', () => game.submitWord());
    document.getElementById('btnClear').addEventListener('click', () => game.clearSelection());
    document.getElementById('btnShuffle').addEventListener('click', () => game.shuffleBoard());
    document.getElementById('btnBreak').addEventListener('click', () => game.breakChain());
    document.getElementById('btnPause').addEventListener('click', () => {
      if (state.phase === PHASE_PLAY) game.pause();
      else if (state.phase === PHASE_PAUSED) game.resume();
    });
    document.getElementById('btnResume').addEventListener('click', () => game.resume());
    document.getElementById('btnQuit').addEventListener('click', () => game.toTitle());
    document.getElementById('btnHow').addEventListener('click', () => {
      document.getElementById('screenHow').classList.remove('hidden');
    });
    document.getElementById('btnHowClose').addEventListener('click', () => {
      document.getElementById('screenHow').classList.add('hidden');
    });
    document.addEventListener('keydown', onKey);
  }

  bindDrag();
  bindButtons();
  return { focusTile };
}
