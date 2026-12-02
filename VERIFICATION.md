# Bloomhollow — verification record

Entry built fresh in this session from the prose spec only
(`~/workspace/more-bounties/gardening-game-spec.txt`). No file was read or
copied from the earlier build directories or any GitHub bloomhollow
repository. The only kit file copied is `vendor/makefun-game.ts`
(unchanged) plus the kit starter's MIT LICENSE text.

## Play-test (Playwright, real game in Chromium, tools/playtest.mjs)

Run after the polish pass: **23 passed, 0 failed** (2026-12-02 ~23:05
Beijing). Checks covered: title shows on load; click starts; WASD moves;
plant a carrot; hold E waters (moisture 0 → 73–77, can drains);
the crop grows; carrot matures naturally in Spring and harvests into the
pouch; buy a seed at the stall (coins −4); sell the harvest (coins rise by
the pouch value — a golden sprout tripled one carrot to 21 coins);
shoo an aphid; clear a weed; a dry crop withers at dawn (summary shows
withered: 1, bed emptied); summary dismisses to the next day; day 4 is
Summer; pond refills the can (20 → 100); key 2 selects tomato; P pauses
and resumes; M mutes and unmutes; reaching 150 coins wins; R restarts the
year (day 1, 24 coins). No console errors, page errors, failed requests or
external requests in any run.

## Screenshots (real renders of this game's code, seed 7)

| file | size | dimensions |
| --- | --- | --- |
| screenshots/1-spring.jpg | 66,334 B | 1280×800 JPEG |
| screenshots/2-summer.jpg | 65,349 B | 1280×800 JPEG |
| screenshots/3-autumn.jpg | 68,696 B | 1280×800 JPEG |
| screenshots/4-winter.jpg | 68,325 B | 1280×800 JPEG |

All four under the 256 KiB cap, long side 1280, short side 800. Each shows
its season, the calendar, the coins and a readable garden. Spring: Day 1,
Wren watering fresh sprouts, 8 coins. Summer: ripe tomatoes, an aphid on
one bed, pouch 2 tomatoes / sell 22c. Autumn: ripe pumpkins (one golden),
pouch fuller / sell 59c, 96 coins. Winter: snow, frost lettuce growing,
138 coins.

## Hand-in program

`MAKEFUN_OUTPUT_DIR=/tmp/out1 node main.ts` and `.../out2` both wrote
`dossier.json` of **430,525 bytes**, sha256
`fe541d3de3e3474115f05470e2b047a8bda0083bb08bd08fdbc17b81c5985f11`
— **byte-identical across both runs** (whole output trees identical too).
Dossier text is 69,488 bytes (cap 163,840); no source file was left out.

## Balance

Simulated with the real state/crops modules and a perfect-watering bot
(tools/balance-sim.mjs): the ceiling wins on **day 9**; a real player
loses time to walking, can refills and Summer drying, so good play lands
around day 10–11. Growth is 50 wet-seconds per mature day (carrot ~67 s
in Spring, tomato ~100 s in Summer, pumpkin ~133 s in Autumn, lettuce
~50 s in Winter). Summer drying is 3.6 moisture/s against 60/s watering,
so watering keeps up.

## Notes

- `serve.ts` serves on port 8081 as specified. During testing port 8081
  was already held by another process on this machine, so play-testing and
  screenshots used an identical test server on port 8082
  (tools/serve-test.mjs); serve.ts itself is untouched.
- `git init` done in the repo directory; nothing committed.
- Not submitted, no GitHub repo created, no transcripts bundled — the
  parent agent handles bundling and the official check.
