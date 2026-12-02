[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

# Bloomhollow

A 2D canvas gardening game. Wren the gardener tends 12 beds in 4 rows of 3
over a 12-day year — 3 days per season, Spring to Winter — and must earn
**150 coins by the end of Winter** to fund the harvest festival.

## How to play

Run the test server and open the game in a desktop browser:

```
node serve.ts
# open http://localhost:8081/game/index.html
```

Or serve the `game/` folder with any static HTTP server and open
`index.html`.

## Controls

- **WASD** — walk around the garden
- **1–4** — pick a seed (carrot, tomato, pumpkin, lettuce)
- **F** — plant the selected seed / harvest a ripe crop
- **Hold E** — water the nearest bed (the pond refills the can for free)
- **Space** — shoo an aphid / clear weeds on the nearest bed
- **B** — buy the selected seed at the market stall
- **S** — sell the whole harvest at the stall
- **P** — pause · **M** — mute · **R** — restart

## The game

Four crops, each with its own season, mature time and price: Amber Carrot
(2 days), Sun Tomato (3), Moon Pumpkin (4) and Frost Lettuce (1). A crop
only grows while its bed is wet, grows 1.5× in its own season, and withers
after two dry dawns. Aphids nibble planted beds and weeds choke empty ones.
A season-turn bonus pays a few extra coins, and about once a season a
golden sprout appears — worth triple when harvested.

All art is drawn in code and all sounds are synthesised with the Web Audio
API. No libraries, no assets, no network requests.
