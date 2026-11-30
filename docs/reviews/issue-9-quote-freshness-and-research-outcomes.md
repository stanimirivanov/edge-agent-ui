# Quote freshness and Research outcomes

Internal walkthrough on 2026-11-30 for [issue
#9](https://github.com/stanimirivanov/edge-agent-ui/issues/9), part of the [research-first
prototype specification](https://github.com/stanimirivanov/edge-agent-ui/issues/7). No
participant session took place. The confusion risks below come from observed screen copy and
behavior. Participant interpretations remain untested.

## Reproduce the walkthrough

Open a fresh copy of the standalone `.local/edge-agent-ui-prototype/index.html` in the parent
workspace using its local file URL. The review used headless Chromium 159.0.8154.6 via
Playwright 1.65.1 on Linux, a 1440 × 960 CSS pixel viewport, and mouse and keyboard input. The
browser ran offline with zero HTTP(S) requests and zero uncaught page errors. The document
SHA-256 was `b28ffde8a749b2565c9648dc2a0f02c8a431fa47993b738bfa225c472d057772`.

1. From the Overview watchlist, select NVMQ (Novamere Silicon). Compare the price and quote
   timestamp before and after about five seconds and check that the Research artifact remains
   expired. Open Inspect provenance and close the dialog with Escape.
2. Use the toolbar feed control to select Delayed · 15m, then Stale. Wait about five seconds in
   each mode. Restore Simulated live, note the latest mark, and select Disconnected. Wait again
   and compare with the preceding live mark.
3. Restore Simulated live. Press Ctrl+K, type `ARXQ`, and press Enter to open Aurora Lattice.
   Open Inspect provenance and close the dialog with Escape. Press Ctrl+K, type `LUMQ`, and
   press Enter to open Lumen Foundry. Open Inspect provenance and close the dialog with Escape.
   On LUMQ, use the outcome selector to stage Not observed. Repeat the feed switches and
   compare Projection checked with the quote timestamp in each mode.

The seeded session resets on reload. The exact quote prices and times sampled below depend on
the time taken between inputs.

## Observed market freshness

| Feed on NVMQ | Chart quote over about five seconds | Visible cue |
| --- | --- | --- |
| Simulated live | 15:42:00 → 15:42:06 UTC, $87.49 → $87.58 | The toolbar names the live simulation and the quote stamp advances with the feed. |
| Delayed · 15m | 15:27:06 → 15:27:12 UTC, $87.41 → $87.49 | The initial mark was exactly 15 simulated minutes behind the preceding live mark. The notice explains the lag while quotes continue to update. |
| Stale | 15:14:12 UTC and $87.39 throughout | Switching to Stale loaded an older snapshot. The notice says price updates are paused and the last retained mark is in use. |
| Disconnected | 15:42:18 UTC and $87.56 throughout | After switching directly from live, the last received mark remained visible and froze. The notice says the feed is disconnected. |

The page-level “As of” and the chart and Key statistics header stamps tracked the same quote
time. The Fundamentals sample stayed at 12:17:00 UTC. The NVMQ Research artifact remained expired
with the same decision cutoff and retained evidence time in all four modes, including when the
live price changed.

## Observed Research states

| Scenario | What the screen showed |
| --- | --- |
| Published, ARXQ / RQ-018 | The card described a five-session ranking. The decision cutoff was 15:10:00 UTC and latest retained evidence was 15:08:30 UTC. Inspect provenance named the seeded daily-bar cohort and repeated the evidence time. |
| Expired, NVMQ / RQ-019 | The card said an expiry fact ended the Research artifact’s active lifecycle and its original evidence and cutoff remained available. It showed the same 15:10:00 UTC cutoff and 15:08:30 UTC evidence time. Inspect provenance displayed the request ID, the seeded daily-bar cohort, the 15:08:30 UTC evidence timestamp, and the illustrative five-session horizon. The card gave no effective expiry time. |
| Abstention, LUMQ / RQ-021 | The card described a terminal outcome due to insufficient admitted evidence history. It showed the 15:10:00 UTC cutoff and put “Insufficient history” under “Latest retained evidence”. Inspect provenance reused the published-style claim about the seeded daily-bar cohort and the five-session decision horizon and gave an evidence time of 15:08:30 UTC. The dialog left the reason for the Abstention unexplained and made the available evidence unclear. |
| Not observed, LUMQ / RQ-021 | The display said the Projection had yet to observe the request. It showed “Requested at” at 15:09:57 UTC and “Projection checked”, with no decision cutoff, retained evidence time, or provenance action. The status persisted across all four feed modes. |

The cutoff is the time boundary for evidence admission. The retained evidence timestamp dates
the latest evidence kept for that decision. A new market mark leaves both times fixed and an
expired Research artifact stays expired. An Abstention records a terminal Research outcome with
a reason. Not observed reports what the Projection has seen for the request and leaves the
owner’s outcome unknown.

In Not observed, “Projection checked” and the second, unlabeled time in the card header matched
the displayed quote timestamp throughout. Both advanced from 15:42:27 to 15:42:33 UTC in live
mode, then jumped back to 15:27:33 UTC on selecting Delayed and resumed advancing. Both froze at
15:14:39 UTC in Stale and at 15:42:45 UTC in Disconnected. The tied clocks could suggest that
changing the market feed checks or pauses the Projection.

## Recommendations for issue #13

- **Keep the feed controls, state notices, and request-scoped card.** The same ticker can show a
  changing quote beside a stable Research state. Put the feed state and “Quote as of” beside the
  price, especially when the last quote may look recent after disconnection.
- **Revise the Research timestamps.** Label the existing 15:10:00 UTC value “Decision cutoff”
  once and keep “Latest retained evidence” next to it. Use a separately labeled “Expired at”
  only when the owner supplies the effective expiry time. The current header says “Decision” and
  repeats the cutoff, which could be read as a publication or expiry timestamp.
- **Revise the Abstention reason and provenance together.** Show “Reason · Insufficient history”
  separately from any evidence timestamp. Use provenance specific to the Abstention, including
  the evidence and policy behind the reason when available. Keep the terminal outcome visually
  distinct from the Projection state, which currently shares its warning treatment and location.
- **Revise the Projection label and timestamp.** Use “Projection has not observed this request”
  with copy that leaves the owner outcome unknown. Show a separately sourced “Projection checked
  at” only when a lookup time is available and drop the duplicate header stamp. Keep the
  Projection clock independent of market-feed controls in the simulation.
- **Defer connected data until its contract is available.** Research outcome, lifecycle, and
  decision provenance come from owner facts. The Projection supplies observation status, and
  market time comes from the quote source. Before mapping these facts into the UI, confirm which
  timestamps and provenance fields the backend publishes and permits the browser to display.
  [Browser API contract](../adr/0001-pin-the-browser-api-schema.md)

## Participant prompts

1. On NVMQ, ask “Which price is current in this simulation, and what time is it from?” Switch to
   Delayed, Stale, and Disconnected. Ask what changed in the quote and the Research state after
   each switch.
2. With ARXQ and NVMQ, ask “What does each time tell you? When did the NVMQ Research artifact
   expire?” Observe whether the reader uses the decision cutoff or notices the missing expiry
   time.
3. On LUMQ, ask “What happened to the request, and what evidence was available?” Open provenance
   on Abstention, then select Not observed and ask “What can you conclude about the request now?
   What does Projection checked mean when the feed changes?”
