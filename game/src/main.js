// Boot and the one loop: the clock ticks in real time, the renderer repaints the
// state, and the best score survives between visits in local storage.
//
// ?seed=N fixes the dealt boards. ?shot=start|play|end (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady
// for a screenshot.
import { BEST_CHAIN_KEY, BEST_KEY } from './config.js';
import { createRandom } from './grid.js';
import { createGame, PHASE_OVER, PHASE_PLAY } from './game.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const game = createGame(createRandom(seed));
const renderer = createRenderer(game);

function readBest(key) {
  try {
    return Number.parseInt(window.localStorage.getItem(key) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(key, value) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Storage can be off (private windows): the best then lasts this visit only.
  }
}

let best = readBest(BEST_KEY);
let bestChain = readBest(BEST_CHAIN_KEY);

function runShot(name) {
  const shotBest = stageShot(name, game);
  let painted = 0;
  function paint() {
    renderer.draw(Math.max(best, shotBest));
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  createInput(game, renderer, {
    start: () => {
      game.startGame();
      document.getElementById('screenHow').classList.add('hidden');
    },
  });
  let last = performance.now();
  let wasOver = false;

  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min((now - last) / 1000, 0.25);
    last = now;
    if (game.state.phase === PHASE_PLAY) {
      if (game.tick(dt) && !wasOver) {
        wasOver = true;
        if (game.state.score > best) {
          best = game.state.score;
          saveBest(BEST_KEY, best);
        }
        if (game.state.bestChain > bestChain) {
          bestChain = game.state.bestChain;
          saveBest(BEST_CHAIN_KEY, bestChain);
        }
      }
    } else if (game.state.phase !== PHASE_OVER) {
      wasOver = false;
    }
    renderer.draw(best);
  }

  document.getElementById('status').textContent =
    'Chainsmith. Find words on the board; each new word starts with the last letter of the one before it.';
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && game.state.phase === PHASE_PLAY) game.pause();
  });
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
