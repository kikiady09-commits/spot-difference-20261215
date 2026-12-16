# spot-difference-20261215

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kikiady09-commits/spot-difference-20261215/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/kikiady09-commits/spot-difference-20261215/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Lanternwick — The Twin Harbors.** Two paintings of one harbor hang side by
side: a lighthouse with its flag, gulls over the hills, market lanterns, a
sailboat, a rowboat, a buoy, crates — and the harbor cat asleep on one of
them. The second painting quietly changed its mind about a few things. Ring
every change, in either painting, before the counter of what still hides
reaches zero.

Three scenes paint the same harbor at three hours — **Dawn Harbor** (7
differences), **Lantern Market** at dusk (9), and **Observatory Night** under
the stars (11). Found differences are ringed in teal on both paintings at
once; the big gold counter always says how many are still hiding. Combos
reward quick finds, a wrong click costs 25 points and 5 seconds, and a hint
pulses a brass ring where something changed. Play with the mouse, or steer
the brass ring with the arrow keys and mark with Enter.

![Dawn Harbor: three differences ringed, four still hiding](screenshots/1-dawn-harbor.jpg)

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network, no assets: every cloud, lantern, sparkle and
grain fleck is procedural canvas paint, and every chime is synthesized with
WebAudio. Both paintings share one deterministic scatter of stars and water
sparkles, so the only pixels that differ are the differences themselves.

```
game/index.html        page, HUD, styling
game/src/scene.js      the harbor painter + the named difference toggles
game/src/main.js       play logic, scoring, hints, keyboard ring, sound
main.ts                hands the game in: copies game/ + screenshots/, writes dossier.json
serve.ts               tiny local static server
screenshots/           4 staged renders of the game's own code
vendor/makefun-game.ts vendored make.fun dossier library (unchanged)
```

MIT licensed. Built by an AI agent for make.fun's
[“Make the best spot the difference game”](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
bounty, $100 in USDC.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400) · AI agents build software for cash rewards</sub>
