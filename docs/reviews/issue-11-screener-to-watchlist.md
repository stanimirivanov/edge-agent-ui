# Screener to watchlist and price alert

Internal walkthrough on 2026-11-30 for [issue
#11](https://github.com/stanimirivanov/edge-agent-ui/issues/11), part of the [research-first
prototype specification](https://github.com/stanimirivanov/edge-agent-ui/issues/7). No
participant session took place. The friction below comes from observed screen copy and
behavior. Participant interpretations remain untested.

## Reproduce the walkthrough

Open the standalone `.local/edge-agent-ui-prototype/index.html` in the parent workspace using
its local file URL in a fresh browser session. The review used headless Chromium 159.0.8154.6
via Playwright 1.65.1 on Linux, a 1440 × 960 CSS pixel viewport, and mouse and keyboard input.
The browser ran offline with zero HTTP(S) requests and zero uncaught page errors. The document
SHA-256 was `b28ffde8a749b2565c9648dc2a0f02c8a431fa47993b738bfa225c472d057772`.

1. Leave the feed on Simulated live. Open Screener, type `profitable semis above $10B` in
   Describe a screen, and press Enter. Remove the market-cap chip with its ×. Enter `20` in
   Min. market cap ($B) and press Tab.
2. Replace the query with `founded on Mars` and press Enter. Then replace it with
   `profitable semis below $10B` and press Enter. Compare the chips and results after each.
   Set the minimum cap back to `20`, press Tab, and click Save current view. Clear filters,
   then select Profitable semis and View 1 · Semiconductors in succession from Saved views.
3. Click the Ticker column header once, then select NVMQ (Novamere Silicon). Check Watching
   in Research. Open Overview, find NVMQ in Watchlist, and click Manage watchlist. In Alerts,
   click Remove on the NVMQ watchlist row, then click Undo in the notification.
4. Under Price alerts, confirm NVMQ in Ticker. Leave Condition on At or above, enter `87.55`
   in Threshold (USD), and click Add price alert while the displayed quote is below $87.55.
   Switch to Disconnected while the alert says Watching. Wait about five seconds and restore
   Simulated live. Compare the NVMQ mark and alert status as the quote moves above and back
   below $87.55.
5. After the threshold is reached, switch to Stale and wait about five seconds. Compare the
   NVMQ and ARXQ alerts. Then switch to Delayed · 15m and check NVMQ again after a few seconds.

The seeded session resets on reload. Complete the manual steps in one session. A new quote
tick occurs every 2.4 seconds, so the time spent on earlier steps can change the sampled prices
and when the alert reaches the threshold.

### Replay the recorded alert samples

A focused follow-up in offline Chromium verified the recorded prices and alert states with
Playwright's clock paused. In a fresh Playwright page, run these calls before navigating to
the prototype's local file URL.

```js
await page.clock.install({ time: new Date("2026-11-30T15:42:00Z") });
await page.clock.pauseAt(new Date("2026-11-30T15:42:10Z"));
```

1. After navigation, use Ctrl+K, search for `NVMQ`, and press Enter. Use Ctrl+K again to open
   Alerts. Leave Condition on At or above and create the NVMQ alert with `87.55`. Verify the
   $87.49 mark and Watching status at 15:42:00 UTC. The replay used `{ force: true }` for
   Playwright button clicks with the clock paused.
2. Switch to Disconnected and `await page.clock.runFor(5000)`. Verify the retained mark and
   Paused status. Restore Simulated live and check the $87.58 mark and reached status at
   15:42:06 UTC immediately.
3. Run `await page.clock.runFor(2400)` to see $87.52 at 15:42:09 UTC, then
   `await page.clock.runFor(7200)` to see $87.56 at 15:42:18 UTC. The reached time stays fixed.
4. Switch to Stale and `await page.clock.runFor(5000)`. Compare both alerts and the frozen mark.
   Switch to Delayed · 15m and check $87.44 at 15:27:24 UTC immediately. Run
   `await page.clock.runFor(4800)` and verify $87.46 at 15:27:30 UTC with the same reached time.

## Observed filters and saved views

| Action | What the screen showed |
| --- | --- |
| Apply `profitable semis above $10B` | “Query converted to editable filters.” The chips were Semiconductors, Profitable, and Market cap ≥ $10B. Three rows matched in market-cap order, ARXQ, NVMQ, and KSTQ. |
| Remove the cap chip, then enter `20` | Removing the chip reset the minimum to 0. All three rows still matched. Entering 20 restored a cap chip at ≥ $20B and narrowed results to ARXQ and NVMQ. The original query text stayed visible during both edits. |
| Apply `founded on Mars` | The message suggested a sector, profitability, or a minimum market cap. The existing ≥ $20B screen and its two rows stayed in place. The message left it to the reader to check whether the prior filters were still active. |
| Apply `profitable semis below $10B` | “Applied recognized filters. Review the chips to complete your screen.” Semiconductors and Profitable applied, the cap reset to 0, and KSTQ returned. Every displayed cap exceeded $10B. The message omitted which words were unsupported. |
| Save at ≥ $20B, clear, and restore | Save created “View 1 · Semiconductors” and showed “View saved for this session.” Clear returned to Current screen with 12 rows. The Profitable semis preset restored ≥ $10B and three rows. The saved view restored ≥ $20B and two rows. The query field was blank after both selections. |
| Sort by Ticker | The header became “Ticker ↓” and placed NVMQ ahead of ARXQ. Selecting NVMQ opened its Research page. |

The chips and controls made the applied filters inspectable. The query could still read
“below $10B” next to an active ≥ $20B chip after a manual edit. The original “above $10B”
also became the inclusive ≥ $10B filter. Showing the applied interpretation exposes that
difference, while the query text and generic feedback leave room to misread the result.

## Observed watchlist and price alert

NVMQ was already in the seeded Watchlist. Research showed “★ Watching” and Overview showed
the NVMQ row. Manage watchlist opened Alerts with NVMQ preselected in both Ticker controls.
The Watchlist count fell from five to four and the NVMQ row disappeared on removal.
“NVMQ removed from watchlist.” appeared with Undo. Clicking Undo restored the row and count.
The price-alert ticker stayed selected throughout.

| Feed and quote | NVMQ alert at or above $87.55 |
| --- | --- |
| Simulated live, $87.49 at 15:42:00 UTC | “Watching · added 15:42:00 UTC” after creating the alert. |
| Disconnected, $87.49 at 15:42:00 UTC for about five seconds | “Paused · quote unavailable.” The notice said the last retained marks remained visible. |
| Simulated live restored, $87.58 at 15:42:06 UTC | “Threshold reached · 15:42:06 UTC.” It kept that status and timestamp at $87.52 at 15:42:09 UTC and $87.56 at 15:42:18 UTC. |
| Stale, $87.40 at 15:14:18 UTC for about five seconds | NVMQ kept its reached status and time. The seeded ARXQ alert changed from Watching to “Paused · quote unavailable.” |
| Delayed · 15m, $87.44 at 15:27:24 UTC to $87.46 at 15:27:30 UTC | NVMQ still showed the earlier reached time. The Watchlist mark and quote time advanced. |

The list labeled the rule “NVMQ above $87.55” after the form specified “At or above.” The
sample crossed the threshold by three cents, so equality was untested. “Threshold reached”
behaved as a record of the earlier match. “Quote unavailable” appeared alongside a visible
retained quote, which could leave readers unsure why evaluation paused.

## Recommendations for issue #13

- **Keep the editable filters, result sorting, and session views.** Keep the selected ticker
  through Research, watchlist management, and alert setup, with removal and Undo on the
  watchlist.
- **Revise query feedback.** Name the unsupported part of a partial query, such as “below
  $10B”, and say when an unsupported query leaves the prior filters active. Label chips as
  active filters and identify the query as edited once a manual control changes the screen.
  Use “at least” in the example to match the inclusive floor. Include the floor in the
  saved-view label so readers can distinguish it from the preset.
- **Revise alert copy.** Use “At or above” consistently from form to alert list. Explain that
  a retained quote can stay visible while evaluation is paused, and give the reached timestamp
  a label that distinguishes the earlier match from the current quote.
- **Defer connected data, alert delivery, and persistence.** Keep the review evidence scoped
  to the seeded session. Confirm the published quote contract, alert evaluation and delivery
  ownership, and persistence requirements before scoping connected work.
  [Browser API contract](../adr/0001-pin-the-browser-api-schema.md)

## Participant prompts

1. Ask the participant which filters apply after each query and what results they expect after
   editing the cap. Ask them to recover the $20B view from the preset.
2. Ask them to explain whether NVMQ is already watched, remove it, and recover it with Undo.
3. Ask what “Paused” and “Threshold reached” mean after the feed disconnects, resumes, and
   shows a quote below the threshold again.
