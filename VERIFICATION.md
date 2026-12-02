# Bloomhollow — verification record

Entry for **best-gardening-game-20261201-2200** (opens 2026-12-02 06:00,
deadline 2026-12-03 06:00 Beijing). Rebuilt in a fresh session inside the
competition window from the prose-only spec at
`more-bounties/gardening-game-spec.txt`; no source was read or copied from
the pre-opening build.

## Play-test (Playwright, real game in desktop Chrome)

`node devtools/test.mjs` against `node serve.ts` (port 8081) — **22 passed,
0 failed**:

- title shows on load; click starts; WASD moves Wren
- plant a carrot (F); hold E waters, moisture 0 → ~91; crop grows while watered
- harvest the ripe carrot; buy a seed at the stall (24 → 20 coins);
  sell the harvest (20 → 27 coins)
- shoo an aphid with Space; clear a weed with Space
- a dry crop withers after two dry dawns; the dawn summary dismisses
  into the next day; day 4 is Summer
- P pauses/resumes; the pond refills the can; M toggles mute; R restarts
- reaching 150+ coins wins
- no console errors, page errors, failed or external requests

## Balance (greedy bot against the real game logic)

`node devtools/balance.mjs` — perfect play with instant movement wins on
**day 9** (151 coins) across seeds 7, 21, 42 and 99. A human player who has
to walk, aim and refill the can runs about 1–2 days slower, so good play
reaches the 150-coin goal around day 10–11: not won by day 8, not
impossible. Watering keeps up with drying in Summer (a bed watered to ~88
stays damp for most of the day; a second top-up covers a full Summer day).

## Screenshots

Four staged scenes (`?shot=NAME&seed=7`), 1280×800 JPEG, each under
256 KiB, all four inspected by eye: each season is unmistakable, the
calendar, coins and garden are readable, and no panel covers the garden
or the stall.

- `1-spring.jpg` — Day 1, Spring, Wren watering fresh sprouts, 24 coins
- `2-summer.jpg` — Day 5, Summer, ripe tomatoes, an aphid on one bed,
  pouch worth 25¢, 58 coins
- `3-autumn.jpg` — Day 8, Autumn, ripe pumpkins, pouch worth 97¢, 96 coins
- `4-winter.jpg` — Day 12, Winter snow, frost lettuce growing (one golden
  sprout), pouch worth 85¢, 138 coins

## Dossier

`MAKEFUN_OUTPUT_DIR=out node main.ts` run twice writes byte-identical
`out/dossier.json`: **599,105 bytes**,
sha256 `41c5eabfd68ab93a260fdbd08348759516a7ef3d283efe608b8f6bdd01cbd9a9`
(two runs, identical hashes). The `out/` directory itself is build output
and is not committed.

## Official kit check

`node cli/makefun.mjs check --kit <kit> --repo <repo> --worktree` run
twice — once with the kit as unpacked
(`~/workspace/more-bounties/gardening-kit/`, level 80) and once with a
freshly downloaded kit (same `bundle_sha256 dad04717…`, same starter and
competition files; the site reports the unpacked copy as level 80 vs the
site's level 91). Both runs agree: **4 passed, 1 failed, 15 skipped,
5 checked at submission**.

- pass: `competition_open` (now is inside the 24-hour window),
  `snapshot` (27 files, 551,675 bytes), `license_osi` (MIT),
  `entrypoint` (main.ts, node22)
- FAIL: `transcripts_present` — no transcripts uploaded yet; the bundle
  is made by the top-level agent after this rebuild session ends (see
  below), then the check is re-run with `--transcripts <bundle>`
- checked at submission (need the GitHub repo first): `repo_public`,
  `repo_owner`, `repo_created_after_open`, `commit_in_repo`,
  `duplicate_snapshot`
- skipped: `prerequisites`, `strategy_note`, `committed_secret`, and the
  whole transcript gate (`transcripts_recorded`, `thinking_wellformed`,
  `thinking_in_window`, `thinking_committed`, `thinking_reproduces`,
  `thinking_on_task`, `thinking_turns`, `thinking_priced`,
  `thinking_revised`, `thinking_fresh`, `transcripts_run_record`,
  `thinking_own_work`) — all waiting on the bundle

## Transcript bundle (top-level step, not yet done)

The rebuild session is this subagent's session
(agent `49ef9b8d-9dd9-43d1-b4c6-6edce3d8f20e`,
`~/agents/agent-49ef9b8d-9dd9-43d1-b4c6-6edce3d8f20e/sessions/49ef9b8d-9dd9-43d1-b4c6-6edce3d8f20e.jsonl`,
created 2026-12-01T22:06:05Z, after the 22:00Z opening). A
`bundle --dry-run` confirms it is discovered together with its parent
cron-worker session `fa903fe2-e095-47cf-91ae-605ba3a4de64` (created
2026-12-01T22:05:44Z, also after the opening). The user's long-running
main session `3decec86-0b62-4e17-9be1-d8f3e1858cf4` (created
2026-11-30T08:45:02Z, before the opening) must NOT be included — bundle
warns it "cannot be entered as it is" — so the bundle is made with
`--no-discover --session <the rebuild session file>`.

The bundle could not be finished in the rebuild session itself: the
CLI's own rule is that a subagent does not bundle — its usage rows are
written only once its run completes, and `muse.db` holds 0 rows for this
agent so far. After this session ends, the top-level agent runs the
documented SELECT for the two agent ids, then bundles with
`--muse-usage <file>` (plus the run-record flags bundle asks for:
`--prompt-origin scheduled` with a `--prompt-file`, `--mcp none` if no
MCP servers were used, and `--harness/--provider/--model/--effort`),
and re-runs the check with `--transcripts <bundle>` until it reports
ok true with failed empty.
