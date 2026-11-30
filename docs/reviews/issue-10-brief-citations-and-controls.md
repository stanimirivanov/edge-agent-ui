# Brief citations and controls

Internal walkthrough on 2026-11-30 for [issue
#10](https://github.com/stanimirivanov/edge-agent-ui/issues/10), part of the [research-first
prototype specification](https://github.com/stanimirivanov/edge-agent-ui/issues/7). No
participant session took place. The confusion risks below come from observed screen copy and
behavior. Participant interpretations remain untested.

## Reproduce the walkthrough

Open the standalone `.local/edge-agent-ui-prototype/index.html` in the parent workspace using
its local file URL in a fresh browser session. The review used headless Chromium 159.0.8154.6
via Playwright 1.65.1 on Linux, a 1440 × 960 CSS pixel viewport, and mouse and keyboard input.
The browser ran offline with zero HTTP(S) requests and zero uncaught page errors. The document
SHA-256 was `b28ffde8a749b2565c9648dc2a0f02c8a431fa47993b738bfa225c472d057772`.

1. From Overview, leave the feed on Simulated live. Press Ctrl+K, type `ARXQ`, and press Enter
   to open Research for Aurora Lattice. Click Generate Brief and immediately press Enter on
   the focused Stop button. Wait about two seconds, then press Enter on Generate Brief again.
2. Wait for the Brief to finish. Note the Brief timestamp and session price claim. Wait for
   the chart quote to advance, then click Session price sample and compare the dialog with
   the captured claim. Close it with Escape. Repeat for Quarterly earnings and Simulation
   account exposure.
3. In Research, find “Aurora Lattice posts a quarterly update” under Company news. Compare
   the story’s timestamp and EPS figures with the Brief’s Quarterly earnings claim and
   dialog. Click the story’s Source item button and compare the dialogs. Press Escape, then
   check Q2 '26 and Q3 '26 in Fundamentals under Earnings per share.
4. Click the “3 reviewed sources” disclosure to collapse it. Press Tab to reach Dismiss and
   Enter to activate it. Press Enter on Undo dismissal and check the disclosure state.
   Reopen Session price sample and compare its timestamp and claim with the earlier dialog.
5. Close the source dialog with Escape. Click Paper order in the toolbar, check the draft,
   then close it with Escape.

The seeded session resets on reload. The sampled quote and Brief times depend on the time
taken between inputs.

## Observed generation and controls

| Action | What the screen did |
| --- | --- |
| Generate Brief | “Reviewing 3 synthetic source items…” and two placeholders appeared. The header still said “On demand” and focus moved to Stop. |
| Stop, then generate again | “Brief stopped.” appeared and focus returned to Generate Brief. No result appeared during a 1.8-second wait. The second request completed in about 1.4 seconds with three claims already expanded and focus on “3 reviewed sources · 15:42:03 UTC”. |
| Collapse | The disclosure retained focus and kept its label and time. It hid all three claims and their citation buttons. The Brief header and Dismiss stayed visible. |
| Dismiss | The card and its timestamp stayed visible. “Brief dismissed.” and Undo dismissal replaced the disclosure and its contents. Focus went directly to the inline Undo dismissal button. |
| Undo dismissal | One Enter restored the same claims and timestamps immediately, with focus on the disclosure. The Brief reopened expanded even though it had been collapsed before dismissal. |

“Reviewing 3 synthetic source items…” names the work underway and gives the total. The
placeholders show activity without tracking progress through the three items. “On demand”
remains visible during review and after Stop. For completed content, “3 reviewed sources”
could read as a count of supporting links even though the disclosure also hides the claims.
“Dismiss” leaves the card in place and “Undo dismissal” restores the captured Brief but
reopens it. Inline undo required one action and was already focused in this walkthrough.
Whether a reader can predict those effects from the labels remains untested.

## Observed source trace

| Citation dialog | Timestamp shown | Captured claim |
| --- | --- | --- |
| Quarterly earnings | 14:59:00 UTC | Latest seeded earnings per share were $1.29, down from $1.32 in the prior period. |
| Session price sample | 15:42:03 UTC | ARXQ was marked at $129.01 versus a previous close of $126.20. |
| Simulation account exposure | 15:42:03 UTC | The account held 38 shares marked at $129.01 per share. |

Each citation opened its titled dialog with “ARXQ · Synthetic source” and an item timestamp.
The dialog repeated the claim verbatim and exposed the captured item's ticker, title, and
time. Focus went to Close dialog and Escape returned it to the originating citation.

The Company news story “Aurora Lattice posts a quarterly update” showed ARXQ at 14:59:00 UTC
and the same seeded EPS figures, $1.29 latest and $1.32 prior. Its Source item button opened
the same Quarterly earnings dialog, with identical wording and timestamp. Fundamentals
listed $1.32 for Q2 '26 and $1.29 for Q3 '26. Company news gives readers a separate path to
the same synthetic item, and Fundamentals lets them check the figures by quarter. All
three surfaces use the prototype’s seeded data.

The Brief header and disclosure both showed 15:42:03 UTC, which matched the captured price
and exposure items. Both Brief timestamps use the quote tick sampled when generation
finishes. The earnings item carried its own earlier timestamp. As the chart moved
from $129.01 at 15:42:03 UTC to $128.98 at 15:42:06 UTC, the price claim and its dialog stayed
at $129.01 for 15:42:03 UTC. The same capture was still there after undo. The repeated, unlabeled
Brief time could be read as a freshness time for all three items.

## Observed Paper order boundary

The ticket stayed closed through generation, Stop, the citations, collapse, dismissal, and
undo. Clicking the separate toolbar Paper order button opened an ARXQ draft with “PAPER
TRADING · DRY-RUN ONLY” and a Review paper order action. Escape closed the draft and returned
focus to Paper order with the Brief still visible. The walkthrough ended before order review
or submission.

## Recommendations for issue #13

- **Keep on-demand generation, Stop, inline undo, and separate Paper order entry.** Preserve
  the focus handoffs within the Brief, including returning from a citation to its trigger.
- **Revise the disclosure and dismissal copy.** Use “Show Brief and sources” and “Hide Brief
  and sources” for the disclosure, with the source count alongside. Label the dismissal action
  “Dismiss Brief” and preserve the prior expanded or collapsed state on undo.
- **Revise the time and source labels.** Show the captured quote tick once as “Quote as of”
  and retain a separately labeled time for each source. Show generation time only if the
  application records it independently. Use item-specific values or a source excerpt that
  a reader can inspect alongside the claim.
- **Defer connected Brief evidence until its contract is defined.** Keep synthetic evidence
  in the prototype and use owner-published source data and access rules for any connected
  citation. [Browser API contract](../adr/0001-pin-the-browser-api-schema.md)

## Participant prompts

1. Ask “What is happening now, and what do you expect after Stop?” Ask the participant to
   generate a Brief again and find the evidence behind the price claim after the quote changes.
2. Ask “What do these two timestamps tell you?” Compare the Brief and the earnings source.
   Ask what the source dialog lets the participant verify.
3. Ask what will happen before collapse, dismissal, and undo. After undo, ask how the
   participant would start a paper order from the screen.
