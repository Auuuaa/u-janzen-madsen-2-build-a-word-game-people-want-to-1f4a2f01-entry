[![Bounty](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Auuuaa/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![Reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/Auuuaa/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01-entry/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Chainsmith

**The word game where every word starts where the last one ended.**

A small, complete, self-contained browser word game. No install, no network — serve `game/` with any static server and open `index.html`.

## The twist

Spell words on a 4×4 board of letter tiles, like Boggle — but every word after the first **must start with the last letter of the word before it**: CAT → TIGER → RAIN → NEST… Each link in the chain raises your score multiplier, up to ×5, and rare letters (Q, Z, J, X) pay more. Chain 4 words to level up: +12 seconds and a fresh board. Stuck? Shuffle the board (3 per game) or break the chain and start over. You have 90 seconds — how long can you keep the chain alive?

## Rules

- Tap adjacent tiles (including diagonals) to spell a word of 3+ letters; a tile can't be reused inside one word.
- The first word can start with any letter. After that, the gold tiles show the letter your next word must start with.
- Score = letter values (Scrabble-style) + a long-word bonus, × the chain multiplier.
- Chain 4 words → level up, +12s, fresh board, chain restarts (score carries over).
- Shuffle redeals the board; the letter you owe stays the same. Break chain drops the multiplier to ×1.

## Controls

- **Mouse / touch:** click or drag across tiles; Submit button (or Enter) plays the word.
- **Keyboard:** arrow keys move, Space picks a tile, Backspace removes the last letter, Enter submits, Esc clears, P pauses, Space starts / plays again.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Files

- `game/index.html` — the page, layout and styling
- `game/src/config.js` — tuning numbers and colours
- `game/src/words.js` — the word list (common English words, 3–7 letters)
- `game/src/grid.js` — seeded board dealing + the solver that proves a board is playable
- `game/src/game.js` — the rules as pure state (score, chain, timer, levels)
- `game/src/render.js` — DOM painting: tiles, chain, clock, screens
- `game/src/input.js` — mouse, touch drag and keyboard input
- `game/src/shots.js` — the screenshot autopilot (plays the real rules forward)
- `game/src/main.js` — boot and the game loop
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — 3 real renders of the game (title, mid-game, game over)

## Referral

Use referral code `j8zsssgk` when signing up on [make.fun](https://make.fun).

## License

MIT — see [LICENSE](LICENSE).
