[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Bloomhollow

A 2D gardening game for the make.fun bounty
**best-gardening-game-20261201-2200** — make the best gardening game.

Wren the gardener tends 12 beds through a 12-day year: 3 days each of
Spring, Summer, Autumn and Winter. Plant seeds, keep the beds watered,
shoo aphids, clear weeds, harvest ripe crops and sell them at the market
stall. Earn **150 coins by the end of Winter** to fund the harvest
festival — reach 150 and the year ends in a win.

## Crops

| Crop | Season | Grows in | Seed | Sells for |
| ---- | ------ | -------- | ---- | --------- |
| Amber Carrot | Spring | 2 days | 4¢ | 7¢ |
| Sun Tomato | Summer | 3 days | 6¢ | 11¢ |
| Moon Pumpkin | Autumn | 4 days | 8¢ | 16¢ |
| Frost Lettuce | Winter | 1 day | 2¢ | 4¢ |

A crop grows 1.5× as fast in its own season; in Winter everything grows
at half speed except Frost Lettuce. A bed left dry withers after two dry
dawns. Rare golden sprouts are worth triple. A small bonus is paid each
time the season turns.

## How to run

```sh
node serve.ts
# then open http://localhost:8081
```

No build step, no libraries, no network requests: every picture is drawn
in code and every sound is synthesised with the Web Audio API.

## How to play

- **W A S D** — walk
- **1–4** — pick a seed (carrot, tomato, pumpkin, lettuce)
- **F** — plant the picked seed / harvest a ripe crop
- **Hold E** — water the nearest bed (refill the can at the pond)
- **Space** — shoo an aphid / clear weeds on the nearest bed
- **B** — buy the picked seed at the market stall
- **S** — sell the whole harvest at the market stall
- **P** — pause · **M** — mute · **R** — restart

## Files

- `game/index.html` — the page, a 1280×800 canvas, one module script
- `game/src/` — the game modules, one clear job each (tuning, RNG,
  input, audio, world, crops, pests, seasons, rules, rendering, staged
  screenshot scenes)
- `shots.json` — the four screenshots and their staged scenes
- `main.ts` — the hand-in program (Node 22, standard library only)
- `serve.ts` — a tiny static server for play-testing on port 8081
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
