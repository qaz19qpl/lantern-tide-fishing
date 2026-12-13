# Lantern Tide — a dusk fishing day

![make.fun competition](https://make.fun/badge/best-fishing-game-20261213-1200.svg)
![rank](https://make.fun/badge/best-fishing-game-20261213-1200/qaz19qpl/lantern-tide-fishing/rank.svg)
![reward](https://make.fun/badge/best-fishing-game-20261213-1200/qaz19qpl/lantern-tide-fishing/reward.svg)

An original fishing game built for the
[make.fun "Make the best fishing game" bounty](https://make.fun/bounty/best-fishing-game-20261213-1200).
Referral code: `mq95vk6b` — join at [make.fun](https://make.fun) and build your own entry.

## The game

One short day on the lantern pond, from late afternoon to full dark.
Aim with the mouse, hold to charge the cast (the gold band is the sweet
spot), release, then read the bobber: nibbles are lies, the real bite
dunks it — strike in the window, then win the tension fight. Hold to
reel, release to ease, and never reel through a surge or the line snaps;
let it go slack and the hook shakes free.

- **Three spots** — Reed Shallows, Lantern Pier, Moon Channel — each with
  its own species table; rare fish wake as dusk deepens.
- **Ten species** from Pebble Minnow to the legendary Tide Singer, each
  drawn with its own colours and markings, sold at the dock by weight,
  streak and strike quality.
- **Three baits and three rods** bought in the dock shop with the day's
  coins; bait tilts the rarity table, rods widen the tension you can hold.
- **A log book** that remembers every catch and what the day was worth,
  a breeze that drifts your cast, synthesized WebAudio water and plucked
  strings, pause/mute, and a best-day record kept in localStorage.

Keyboard and mouse: mouse aims, hold/release casts, SPACE strikes and
reels, 1/2/3 change spot, Q cycles bait, B opens the shop, L the log
book, P pauses, M mutes.

## Run it

Static files, no build step, no network:

```sh
node serve.ts          # serves game/ at http://localhost:8080
```

Hand-in (copies `game/` and `screenshots/` out and writes `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/game.js` — state machine and input
- `game/src/fish-catalog.js` — species, spots, baits, rods, the weighted pick
- `game/src/scene.js` — all canvas painting: sky, water, angler, fish, panels
- `game/src/sound.js` — synthesized WebAudio, no audio files
- `main.ts` / `serve.ts` — hand-in and local server (Node 22, stdlib only)
- `screenshots/` — real renders of the game; `shots.json` says how each was staged

MIT licensed. Everything drawn and sounded by code in this repository.
