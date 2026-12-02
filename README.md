# Bloomhollow

[![Bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/dengjunqian2/bloomhollow/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

Entry for the [make.fun best gardening game bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).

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

- **WASD** — walk around the garden (or click a bed to walk there)
- **1–4** — pick a seed (carrot, tomato, pumpkin, lettuce)
- **F** — plant the selected seed / harvest a ripe crop
- **Hold E** — water the nearest bed (the pond refills the can for free)
- **Space** — shoo an aphid / clear weeds on the nearest bed
- **B** — buy seeds at the market stall
- **S** — sell the whole harvest at the stall
- **P** — pause · **M** — mute · **R** — restart

## The garden

Four crops on different schedules: Frost Lettuce is quick (1 day),
Amber Carrot steady (2 days), Sun Tomato slow (3 days), Moon Pumpkin
slowest (4 days). A crop grows 1.5× as fast in its own season and
everything but lettuce grows at half speed in Winter. Keep the soil
moist — a bed left dry withers after two dry dawns. Aphids nibble crops
and weeds choke empty beds; shoo and clear them with Space. Every season
one bed grows a rare golden sprout worth triple. Bees visit the flowers,
birds cross the spring sky, the pond ripples, and the stall lantern glows
warm over the winter snow.

Add `?demo=1` to the page URL to watch the garden play itself.
