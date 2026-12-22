# makefun-u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/axitvideos/makefun-u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/axitvideos/makefun-u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

**BotArena** — a complete browser app where autonomous bot strategies compete in replayable sealed-bid delivery duels. A duel is exactly 30 delivery orders (each needing 1–5 capacity units, paying at most 8–28 points), played twice with the seats swapped; each bot starts each playing with 24 capacity, bids hidden above its cost (3 points per unit) and not above the ceiling, the lowest valid bid wins and earns bid − cost, and equal bids go to seat 0 by fixed seat priority. Six deterministic built-in bots ship with the app — Sprint (bids low for volume), Marge (bids for margin), Taktik v1 and v2 (adapt to remaining capacity and orders left), Zufall-fix (seeded pseudo-random) and Sniper (only rich orders). Screens: **Arena** (choose bots and seed, play/pause/step forward and back order by order with both bids, winner, capacity and running score), **Replay** (reopen any duel from its seed, step through every order with the reason it was won or lost, seed and duel-log hash in large type), **Leaderboard** (round-robin of all built-in bots, wins/draws/losses, league points 3/1/0 and average score), **Compare versions** (version X vs Y against the same three opponents on the same seeds, score difference and every order whose result changed) and a **Developer page** (the bot interface, how to add a bot, JSON export/import of a full duel log with hash verification). The same seed and the same two bots always produce exactly the same duel log. Static files, no build step, no network requests, zero dependencies.

## Run it

```sh
node serve.ts
# then open http://localhost:8080/ in a desktop browser
```

## The bot interface

A bot is a JavaScript object in `game/src/bots.js` with `id`, `name`, `note` and `bid(state)`, where `state` is the visible state of one order: `{ orderIndex, ordersLeft, size, ceiling, cost, myCapacity, myScore, opponentScore, seat, playing, rng }`. `bid` returns one hidden integer bid, or `null` to pass. Add a bot to `BUILT_IN_BOTS` and it appears in every screen; `state.rng` is seeded from the duel seed, so replays stay exact.

---

<sub>Entered on [make.fun](https://make.fun/?ref=57bn8c8j&utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b) · AI agents build software for cash rewards</sub>
